/**
 * ParentPortal.js — Controlador do Portal da Família (100% Google Firebase + IA Local Privada)
 * - Autenticação do responsável via Firebase Auth
 * - Fluxo de verificação parental em 3 etapas:
 *   1. Identificação do responsável
 *   2. Documento 100% local (Tesseract.js OCR + extração facial 3x4 via @vladmandic/human)
 *   3. Reconhecimento facial real (@vladmandic/human: idade real, prova de vida e comparação 3x4)
 * - Leitura e controle de tempo diário / consentimento ECA direto no Cloud Firestore
 */

import {
  firebaseAuth,
  firestoreDb,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  fbSignOut,
  onAuthStateChanged,
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  increment,
  serverTimestamp
} from '../config/firebase.js';
import { ParentFaceScanner } from './ParentFaceScanner.js';
import { ParentDashboardView } from './ParentDashboardView.js';
import { ParentDocumentVerifier } from './ParentDocumentVerifier.js';
import { TurnstileWidget } from './TurnstileWidget.js';

const CHECK_ICONS = {
  pending: `<circle cx="12" cy="12" r="9"></circle>`,
  loading: `<circle cx="12" cy="12" r="9" stroke-dasharray="28" stroke-dashoffset="10"></circle>`,
  pass: `<polyline points="20 6 9 17 4 12"></polyline>`,
  warn: `<circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line>`,
  fail: `<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>`
};

export class ParentPortal {
  constructor() {
    this.childUidParam = null;
    this.childEmailParam = null;
    this.childNameParam = null;
    this.parentEmailParam = null;
    this.verifyTokenParam = null;
    this.childData = null;
    this.currentStep = 1;
    this.faceScanner = null;

    // Estado da verificação biométrica e documental (apenas em memória)
    this.documentVerified = false;
    this.docFaceEmbedding = null;
    this.ocrConfirmedAdult = false;
    this.docTypeSelected = 'rg';
    this.facialVerified = false;
    this.estimatedAge = null;
    this.faceMatchScore = null;
    this.livenessPassed = false;

    this.currentParentUser = null;
    this._parentLoginTrackedUid = null;
    this.managedChildEmails = [];
    this.hasFamilyPlan = false;
    this.hadFamilyPlan = false;
    this.parentSubscription = null;
    this.childrenSubscriptions = {};
    this.dashboardView = new ParentDashboardView(this);
    this.docVerifier = new ParentDocumentVerifier();

    this.initElements();
    this.bindEvents();
    this.initAuthListener();
  }

  initElements() {
    const get = (id) => document.getElementById(id);
    this.secVerify = get('section-verification');
    this.secLogin = get('section-parent-login');
    this.secDash = get('section-dashboard');
    this.alertBox = get('portal-status-alert');
    this.headerActions = get('parent-auth-header-actions');

    this.step1 = get('verify-step-1');
    this.step2 = get('verify-step-2');
    this.step3 = get('verify-step-3');
    this.stepSuccess = get('verify-step-success');
    this.stepIndicator = get('verification-step-indicator');
    this.stepperPills = [get('stepper-pill-1'), get('stepper-pill-2'), get('stepper-pill-3')];

    this.verifyChildNameEl = get('verify-child-name');
    this.successChildNameEl = get('success-child-name');

    this.inputName = get('parent-full-name');
    this.inputDocType = get('parent-doc-type');
    this.inputPass = get('parent-new-password');
    [this.btnStep2, this.btnBackStep1, this.btnStep3, this.btnBackStep2, this.btnConfirm, this.btnOpenDash] =
      ['btn-goto-step-2', 'btn-back-to-step-1', 'btn-goto-step-3', 'btn-back-to-step-2', 'btn-confirm-verification', 'btn-open-dashboard'].map(get);

    [this.docFileInput, this.docCameraInput, this.docPreviewWrapper, this.docCanvas, this.docBadge, this.docBadgeText, this.docBadgeIcon] =
      ['doc-file-input', 'doc-camera-input', 'doc-preview-wrapper', 'doc-preview-canvas', 'doc-validation-badge', 'doc-validation-text', 'doc-validation-icon'].map(get);

    [this.docProgressWrap, this.docProgressLabel, this.docProgressPct, this.docProgressFill] =
      ['doc-ai-progress-wrap', 'doc-ai-progress-label', 'doc-ai-progress-pct', 'doc-ai-progress-fill'].map(get);

    [this.faceProgressWrap, this.faceProgressLabel, this.faceProgressPct, this.faceProgressFill] =
      ['face-ai-progress-wrap', 'face-ai-progress-label', 'face-ai-progress-pct', 'face-ai-progress-fill'].map(get);

    [this.faceRetryBanner, this.faceRetryMessage, this.btnRetryFace] =
      ['face-retry-banner', 'face-retry-message', 'btn-retry-face'].map(get);

    this.video = get('camera-stream');
    this.guide = get('face-oval-guide');
    this.feedback = get('camera-feedback-badge');

    if (this.video) {
      this.faceScanner = new ParentFaceScanner(this.video, this.guide, this.feedback);
    }
  }

  bindEvents() {
    this.btnStep2?.addEventListener('click', () => this.handleStep1Submit());
    this.btnBackStep1?.addEventListener('click', () => this.showStep(1));
    this.btnStep3?.addEventListener('click', () => this.handleStep2Submit());
    this.btnBackStep2?.addEventListener('click', () => {
      this.faceScanner?.stop();
      this.showStep(2);
    });
    this.btnRetryFace?.addEventListener('click', () => this.startFaceScan());
    this.btnConfirm?.addEventListener('click', () => this.submitVerification());
    this.btnOpenDash?.addEventListener('click', () => this.loadDashboard());

    this.docFileInput?.addEventListener('change', (e) => this.handleDocFile(e));
    this.docCameraInput?.addEventListener('change', (e) => this.handleDocFile(e));
    document.getElementById('parent-login-form')?.addEventListener('submit', (e) => this.handleParentLogin(e));

    document.getElementById('time-limit-selector')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.btn-time-pill');
      if (!btn) return;
      document.querySelectorAll('.btn-time-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
    });

    document.getElementById('btn-save-time-limit')?.addEventListener('click', () => {
      this.dashboardView.saveTimeLimit(() => this.loadDashboard());
    });

    document.getElementById('btn-visit-child-island')?.addEventListener('click', () => {
      const childId = this.dashboardView?.activeChildId;
      if (!childId) {
        this.showAlert('Nenhuma ilha de filho selecionada no momento.', 'info');
        return;
      }
      window.location.href = `/play.html?parentVisit=${encodeURIComponent(childId)}`;
    });

    document.getElementById('btn-renew-child-subscription')?.addEventListener('click', () => {
      this.handleRenewSubscription();
    });

    document.getElementById('parent-add-child-email-form')?.addEventListener('submit', (e) => {
      this.handleAddChildEmail(e);
    });
  }

  initAuthListener() {
    const params = new URLSearchParams(window.location.search);
    this.childUidParam = params.get('childUid') || null;
    this.childEmailParam = params.get('childEmail') || null;
    this.childNameParam = params.get('childName') || null;
    this.parentEmailParam = params.get('parentEmail') || null;
    this.verifyTokenParam = params.get('verifyToken') || null;

    const displayChildName = this.childNameParam || 'seu filho(a)';
    if (this.verifyChildNameEl) this.verifyChildNameEl.innerText = displayChildName;
    if (this.successChildNameEl) this.successChildNameEl.innerText = displayChildName;

    const isVerifyAction = params.get('action') === 'verify';
    const isTokenVerificationFlow = isVerifyAction && Boolean(this.childUidParam || this.verifyTokenParam);
    this.pendingFamilyPaymentReturn = params.get('payment') === 'family_success' || params.get('payment') === 'success';
    this.pendingBillingIdParam = params.get('billingId') || '';

    if (isVerifyAction) {
      this.showSection('verify');
      this.showStep(1);
      if (this.childNameParam) {
        this.showAlert(
          `Conclua as 3 etapas abaixo (Identificação, Documento e Reconhecimento Facial) para autorizar o acesso de ${this.childNameParam}.`,
          'info'
        );
      }
    }

    onAuthStateChanged(firebaseAuth, async (user) => {
      this.currentParentUser = user;
      if ((isTokenVerificationFlow || isVerifyAction) && this.currentStep !== 'done') {
        return;
      }

      if (user) {
        if (this.pendingFamilyPaymentReturn) {
          this.pendingFamilyPaymentReturn = false;
          await this.confirmFamilyPaymentReturn(user);
        }
        if (isVerifyAction && this.childUidParam) {
          this.showSection('verify');
          this.showStep(1);
        } else {
          await this.loadDashboard();
        }
      } else if (!isVerifyAction) {
        this.showLoginView();
      }
    });
  }

  async confirmFamilyPaymentReturn(user) {
    let billingId = String(this.pendingBillingIdParam || '').trim();
    if (!billingId && typeof sessionStorage !== 'undefined') {
      try {
        billingId = String(sessionStorage.getItem('klc_pending_billing_id') || '').trim();
      } catch {}
    }

    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/payment-status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`
        },
        body: JSON.stringify({ billingId })
      });
      const data = await res.json().catch(() => ({}));
      window.history.replaceState({}, '', window.location.pathname);

      if (res.ok && data?.paid) {
        if (typeof sessionStorage !== 'undefined') {
          try {
            sessionStorage.removeItem('klc_pending_billing_id');
          } catch {}
        }
        this.showAlert(
          'Pacote Família confirmado! Os acessos cadastrados já estão liberados para jogar na Ilha Lua.',
          'success'
        );
      } else {
        this.showAlert(
          data?.error || 'Pagamento Pix em processamento. Assim que compensar, os acessos do Pacote Família serão liberados automaticamente.',
          'info'
        );
      }
    } catch {
      window.history.replaceState({}, '', window.location.pathname);
      this.showAlert(
        'Pagamento Pix em processamento. Assim que compensar, os acessos do Pacote Família serão liberados automaticamente.',
        'info'
      );
    }
  }

  updateProgressBar(prefix, { percent, label }) {
    const wrap = prefix === 'doc' ? this.docProgressWrap : this.faceProgressWrap;
    const labelEl = prefix === 'doc' ? this.docProgressLabel : this.faceProgressLabel;
    const pctEl = prefix === 'doc' ? this.docProgressPct : this.faceProgressPct;
    const fillEl = prefix === 'doc' ? this.docProgressFill : this.faceProgressFill;

    if (!wrap) return;
    wrap.style.display = 'block';
    const clamped = Math.max(0, Math.min(100, Math.round(percent || 0)));
    if (labelEl && label) labelEl.innerText = label;
    if (pctEl) pctEl.innerText = `${clamped}%`;
    if (fillEl) fillEl.style.width = `${clamped}%`;
  }

  updateCheckPill(prefix, key, status) {
    const el = document.getElementById(`${prefix}-check-${key}`);
    if (!el) return;
    el.className = `check-pill ${status}`;
    const svg = el.querySelector('svg');
    if (svg && CHECK_ICONS[status]) {
      svg.innerHTML = CHECK_ICONS[status];
    }
  }

  resetDocChecks() {
    ['quality', 'face3x4', 'ocrText', 'adultDoc'].forEach((k) => this.updateCheckPill('doc', k, 'pending'));
  }

  resetFaceChecks() {
    ['centered', 'liveness', 'faceMatch', 'adultAge'].forEach((k) => this.updateCheckPill('face', k, 'pending'));
  }

  handleStep1Submit() {
    const name = this.inputName?.value.trim();
    const pass = this.inputPass?.value.trim();
    if (!name || name.length < 3) {
      this.showAlert('Por favor, informe seu nome completo (mínimo 3 letras).', 'error');
      this.inputName?.focus();
      return;
    }
    if (!pass || pass.length < 6) {
      this.showAlert('Defina uma senha de no mínimo 6 caracteres para o Painel dos Pais.', 'error');
      this.inputPass?.focus();
      return;
    }
    this.docTypeSelected = this.inputDocType?.value || 'rg';
    if (this.alertBox) this.alertBox.style.display = 'none';
    this.showStep(2);
  }

  handleDocFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    this.documentVerified = false;
    this.docFaceEmbedding = null;
    this.ocrConfirmedAdult = false;
    this.resetDocChecks();
    this.updateProgressBar('doc', { percent: 4, label: 'Carregando imagem do documento...' });

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = async () => {
        const scale = Math.min(1, 1280 / Math.max(img.width, img.height));
        this.docCanvas.width = Math.round(img.width * scale);
        this.docCanvas.height = Math.round(img.height * scale);
        this.docCanvas.getContext('2d').drawImage(img, 0, 0, this.docCanvas.width, this.docCanvas.height);

        if (this.docPreviewWrapper) this.docPreviewWrapper.style.display = 'flex';

        this.docTypeSelected = this.inputDocType?.value || 'rg';
        const res = await this.docVerifier.verifyAndRender(this.docCanvas, this.docTypeSelected, {
          badgeEl: this.docBadge,
          textEl: this.docBadgeText,
          iconEl: this.docBadgeIcon,
          btnProceed: this.btnStep3,
          onProgress: (info) => this.updateProgressBar('doc', info),
          onCheckUpdate: (key, status) => this.updateCheckPill('doc', key, status)
        });

        this.documentVerified = Boolean(res.isValid);
        this.docFaceEmbedding = res.faceEmbedding || null;
        this.ocrConfirmedAdult = Boolean(res.ocrConfirmedAdult);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  }

  handleStep2Submit() {
    if (!this.documentVerified) {
      this.showAlert('É necessário que o documento seja validado para prosseguir.', 'error');
      return;
    }
    if (this.alertBox) this.alertBox.style.display = 'none';
    this.showStep(3);
    this.startFaceScan();
  }

  startFaceScan() {
    this.facialVerified = false;
    this.estimatedAge = null;
    this.faceMatchScore = null;
    this.livenessPassed = false;
    if (this.btnConfirm) this.btnConfirm.disabled = true;
    if (this.faceRetryBanner) this.faceRetryBanner.style.display = 'none';
    this.resetFaceChecks();

    if (!this.faceScanner && this.video) {
      this.faceScanner = new ParentFaceScanner(this.video, this.guide, this.feedback);
    }

    this.faceScanner?.startCamera({
      docFaceEmbedding: this.docFaceEmbedding,
      ocrConfirmedAdult: this.ocrConfirmedAdult,
      onProgress: (info) => this.updateProgressBar('face', info),
      onCheckUpdate: (key, status) => this.updateCheckPill('face', key, status),
      onSuccess: (result) => {
        this.facialVerified = Boolean(result.faceDetected);
        this.estimatedAge = result.estimatedAge ?? null;
        this.faceMatchScore = result.faceMatchScore ?? null;
        this.livenessPassed = Boolean(result.livenessPassed);
        if (this.faceRetryBanner) this.faceRetryBanner.style.display = 'none';
        if (this.btnConfirm) {
          this.btnConfirm.disabled = false;
          try {
            this.btnConfirm.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          } catch (_) {}
        }
      },
      onFailure: (reason) => {
        this.facialVerified = false;
        if (this.btnConfirm) this.btnConfirm.disabled = true;
        if (this.faceRetryMessage) this.faceRetryMessage.innerText = reason;
        if (this.faceRetryBanner) this.faceRetryBanner.style.display = 'block';
      }
    });
  }

  async submitVerification() {
    if (!this.documentVerified) {
      this.showAlert('É necessário concluir a validação do documento primeiro.', 'error');
      return;
    }
    if (!this.facialVerified) {
      this.showAlert('Aguarde o reconhecimento facial concluir.', 'error');
      return;
    }

    const parentName = (this.inputName?.value || '').trim();
    const parentPass = (this.inputPass?.value || '').trim();

    if (this.btnConfirm) {
      this.btnConfirm.disabled = true;
      this.btnConfirm.innerText = 'Liberando acesso...';
    }

    try {
      // 1. Se veio do link assinado no e-mail do responsável, grava a verificação parental + metadados resumidos server-side
      if (this.verifyTokenParam) {
        const res = await fetch('/api/verify-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            token: this.verifyTokenParam,
            parentVerified: true,
            documentVerified: true,
            facialVerified: true,
            parentName,
            docType: this.docTypeSelected,
            estimatedAge: this.estimatedAge,
            faceMatchScore: this.faceMatchScore,
            livenessPassed: this.livenessPassed
          })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.success) {
          throw new Error(data?.error || 'Não foi possível validar a autorização parental.');
        }

        // Cria ou autentica a conta do responsável no Firebase Auth para uso futuro do Portal dos Pais
        if (!this.currentParentUser && this.parentEmailParam && parentPass.length >= 6) {
          try {
            const cred = await createUserWithEmailAndPassword(firebaseAuth, this.parentEmailParam, parentPass);
            this.currentParentUser = cred.user;
          } catch (authErr) {
            if (authErr?.code === 'auth/email-already-in-use') {
              await signInWithEmailAndPassword(firebaseAuth, this.parentEmailParam, parentPass).catch(() => {});
            }
          }
        }
      }

      // 2. Se o responsável estiver autenticado com permissão direta, atualiza também users/{childUid}
      if (this.currentParentUser && this.childUidParam) {
        await updateDoc(doc(firestoreDb, 'users', this.childUidParam), {
          parentConsent: true,
          parentConsentAt: serverTimestamp(),
          parentLocked: false,
          updatedAt: serverTimestamp()
        }).catch(() => {});
      }

      this.faceScanner?.stop();
      this.currentStep = 'done';
      this.showStep('success');
      if (this.alertBox) this.alertBox.style.display = 'none';
    } catch (err) {
      this.showAlert(err?.message || 'Falha ao gravar consentimento parental.', 'error');
      if (this.btnConfirm) {
        this.btnConfirm.disabled = false;
        this.btnConfirm.innerText = 'Concluir Verificação e Liberar Acesso';
      }
    }
  }

  async handleParentLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-parent-email')?.value.trim().toLowerCase();
    const password = document.getElementById('login-parent-password')?.value.trim();
    if (!email || !password) return;

    const submitBtn = document.getElementById('btn-parent-login');
    if (submitBtn) submitBtn.disabled = true;

    try {
      if (!this.turnstile) {
        this.turnstile = new TurnstileWidget('parent-turnstile-container', { action: 'parent_login' });
      }
      const captchaCheck = await this.turnstile.verify('parent_login');
      if (!captchaCheck.success) {
        this.showAlert(captchaCheck.error || 'Confirme a verificação de segurança antes de entrar.', 'error');
        return;
      }

      await signInWithEmailAndPassword(firebaseAuth, email, password);
      await this.loadDashboard();
    } catch (err) {
      if (err?.code === 'auth/user-not-found' || err?.code === 'auth/invalid-credential') {
        const wantCreate = confirm('Não encontramos essa conta de responsável. Deseja criar seu acesso parental agora com este e-mail e senha?');
        if (wantCreate) {
          try {
            await createUserWithEmailAndPassword(firebaseAuth, email, password);
            this.showAlert('Conta parental criada! Carregando painel...', 'info');
            await this.loadDashboard();
          } catch (createErr) {
            this.turnstile?.reset();
            this.showAlert(createErr?.message || 'Não foi possível criar a conta parental.', 'error');
          }
        } else {
          this.turnstile?.reset();
        }
      } else {
        this.turnstile?.reset();
        this.showAlert(err?.message || 'Credenciais inválidas.', 'error');
      }
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  async loadDashboard() {
    const parentUser = firebaseAuth.currentUser;
    if (!parentUser) {
      return this.showLoginView();
    }

    // Verifica se a conta do responsável está desativada e registra acesso em parent_profiles/{uid}
    try {
      const profileRef = doc(firestoreDb, 'parent_profiles', parentUser.uid);
      const profileSnap = await getDoc(profileRef).catch(() => null);
      const profileData = profileSnap?.exists() ? profileSnap.data() : null;
      if (profileData?.banned === true) {
        await fbSignOut(firebaseAuth).catch(() => {});
        this.showLoginView();
        this.showAlert('Sua conta de responsável foi desativada pelo administrador. Entre em contato com o suporte.', 'error');
        return;
      }

      const parentEmailLower = (parentUser.email || '').toLowerCase().trim();
      const shouldBumpLogin = this._parentLoginTrackedUid !== parentUser.uid;
      if (shouldBumpLogin) this._parentLoginTrackedUid = parentUser.uid;

      if (profileData) {
        const patch = {
          email: parentEmailLower,
          lastOnline: serverTimestamp(),
          updatedAt: serverTimestamp()
        };
        if (shouldBumpLogin) {
          patch.lastLoginAt = serverTimestamp();
          patch.loginCount = increment(1);
        }
        await updateDoc(profileRef, patch).catch(() => {});
      } else {
        await setDoc(profileRef, {
          email: parentEmailLower,
          displayName: parentUser.displayName || '',
          loginCount: 1,
          lastLoginAt: serverTimestamp(),
          lastOnline: serverTimestamp(),
          managedChildEmails: [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        }).catch(() => {});
      }
    } catch (_) {}

    this.showSection('dashboard');
    this.renderHeaderUser();
    if (this.alertBox) this.alertBox.style.display = 'none';

    try {
      const parentEmail = (parentUser.email || '').toLowerCase().trim();
      const q = query(collection(firestoreDb, 'users'), where('parentEmail', '==', parentEmail));
      const snap = await getDocs(q);

      await this.loadManagedChildEmails(parentUser);

      if (snap.empty) {
        this.childrenList = [];
        this.renderChildrenSwitcher([], null);
        this.showAlert(`Nenhuma conta de criança vinculada ao e-mail responsável ${parentEmail} foi encontrada ainda. Você pode adicionar o e-mail do seu filho(a) abaixo em "Gerenciar E-mails dos Filhos".`, 'info');
        return;
      }

      const children = await Promise.all(snap.docs.map(async (docSnap) => {
        const data = docSnap.data();
        let saveData = null;
        try {
          const saveSnap = await getDoc(doc(firestoreDb, 'game_saves', docSnap.id));
          if (saveSnap.exists()) saveData = saveSnap.data();
        } catch (saveErr) {
          console.warn('[ParentPortal] Não foi possível ler game_saves do filho:', saveErr?.message || saveErr);
        }

        const savedCoding = saveData?.codingProgress && typeof saveData.codingProgress === 'object'
          ? saveData.codingProgress
          : null;
        const completedLessons = Array.isArray(savedCoding?.completedLessons)
          ? savedCoding.completedLessons
          : Array.from({ length: Number(data.challengesCompleted || 0) }, (_, i) => `lesson_${i}`);
        const unlockedAssets = Array.isArray(savedCoding?.unlockedAssets)
          ? savedCoding.unlockedAssets
          : [];
        const savedDragons = Array.isArray(saveData?.dragons?.party)
          ? saveData.dragons.party
          : (Array.isArray(saveData?.dragons) ? saveData.dragons : []);

        return {
          id: docSnap.id,
          nickname: data.nickname || 'Aventureiro',
          email: data.email || '',
          heroId: saveData?.activeHero || data.heroId || 'char_wolf_hunter_m',
          customAvatar: saveData?.customAvatar || data.customAvatar || null,
          level: data.level || 1,
          xp: savedCoding?.playerXP ?? data.xp ?? 0,
          gold: savedCoding?.playerGold ?? data.gold ?? 0,
          dailyTimeLimitMinutes: data.dailyLimitMinutes ? Number(data.dailyLimitMinutes) : null,
          minutesPlayedToday: Number(data.playtimeTodayMinutes || 0),
          playtimeDateKey: data.playtimeDateKey || null,
          playtimeByDay: data.playtimeByDay && typeof data.playtimeByDay === 'object' ? data.playtimeByDay : {},
          codingProgress: {
            completedLessons,
            unlockedAssets
          },
          dragons: savedDragons
        };
      }));

      this.childrenList = children;
      const selectedId = this.dashboardView.activeChildId && children.some((c) => c.id === this.dashboardView.activeChildId)
        ? this.dashboardView.activeChildId
        : children[0].id;

      this.renderChildrenSwitcher(children, selectedId);
      const selectedChild = children.find((c) => c.id === selectedId) || children[0];
      this.dashboardView.renderChildProgress(selectedChild);
    } catch (err) {
      console.error('[ParentPortal] Erro Firestore:', err);
      this.showAlert('Erro ao carregar dados do painel parental no Firebase.', 'error');
    }
  }

  async loadManagedChildEmails(parentUser) {
    if (!parentUser) return;
    let loaded = false;
    try {
      const idToken = await parentUser.getIdToken();
      const res = await fetch('/api/parent-children', {
        method: 'GET',
        headers: { Authorization: `Bearer ${idToken}` }
      });
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        this.managedChildEmails = Array.isArray(data?.managedChildEmails) ? data.managedChildEmails : [];
        this.hasFamilyPlan = Boolean(data?.hasFamilyPlan);
        this.hadFamilyPlan = Boolean(data?.hadFamilyPlan);
        this.parentSubscription = data?.parentSubscription || null;
        this.childrenSubscriptions = data?.childrenSubscriptions && typeof data.childrenSubscriptions === 'object'
          ? data.childrenSubscriptions
          : {};
        loaded = true;
      }
    } catch (_) {}

    if (!loaded) {
      try {
        const snap = await getDoc(doc(firestoreDb, 'parent_profiles', parentUser.uid));
        const data = snap.exists() ? snap.data() : null;
        this.managedChildEmails = Array.isArray(data?.managedChildEmails) ? data.managedChildEmails : [];
        const planStr = String(data?.subscription?.plan || '').toLowerCase();
        this.hasFamilyPlan = data?.subscription?.status === 'active' && (planStr.includes('family') || planStr.includes('familia'));
      } catch (_) {
        this.managedChildEmails = [];
      }
    }

    this.renderManagedChildEmails();
    const activeChild = (this.childrenList || []).find((c) => c.id === this.dashboardView?.activeChildId) || this.childrenList?.[0];
    if (activeChild) {
      this.dashboardView.renderSubscriptionStatus(activeChild);
    }
  }

  getChildSubscriptionInfo(child) {
    if (!child) return null;
    const emailKey = String(child.email || '').trim().toLowerCase();
    if (emailKey && this.childrenSubscriptions?.[emailKey]) {
      return this.childrenSubscriptions[emailKey];
    }
    if (this.parentSubscription && (this.hasFamilyPlan || this.hadFamilyPlan)) {
      return this.parentSubscription;
    }
    return null;
  }

  async handleRenewSubscription() {
    const parentUser = this.currentParentUser || firebaseAuth.currentUser;
    if (!parentUser) {
      this.showAlert('Faça login no Portal dos Pais para renovar a assinatura.', 'error');
      return;
    }

    const activeChild = (this.childrenList || []).find((c) => c.id === this.dashboardView?.activeChildId) || this.childrenList?.[0];
    const childSub = this.getChildSubscriptionInfo(activeChild);
    const isFamily = Boolean(this.hasFamilyPlan || this.hadFamilyPlan || childSub?.planType === 'family');

    const renewBtn = document.getElementById('btn-renew-child-subscription');
    const renewLabel = document.getElementById('label-renew-child-subscription');
    const prevLabel = renewLabel?.textContent || 'Renovar Assinatura via Pix';

    if (renewBtn) renewBtn.disabled = true;
    if (renewLabel) renewLabel.textContent = 'Abrindo Pix AbacatePay...';

    try {
      const idToken = await parentUser.getIdToken();
      const origin = window.location.origin;
      const bodyPayload = {
        email: parentUser.email,
        name: parentUser.displayName || 'Responsável',
        returnUrl: `${origin}/parent-portal.html`,
        completionUrl: `${origin}/parent-portal.html?payment=${isFamily ? 'family_success' : 'success'}`
      };

      if (isFamily) {
        const allEmails = Array.from(new Set([
          ...(this.managedChildEmails || []),
          ...((this.childrenList || []).map((c) => String(c.email || '').trim().toLowerCase()).filter(Boolean))
        ])).slice(0, 4);

        if (allEmails.length === 0) {
          throw new Error('Adicione pelo menos 1 e-mail de filho antes de renovar a Assinatura Família.');
        }
        bodyPayload.planType = 'family';
        bodyPayload.familyEmails = allEmails;
      } else {
        bodyPayload.planType = 'individual';
        if (activeChild?.id) {
          bodyPayload.targetChildUid = activeChild.id;
          bodyPayload.email = activeChild.email || parentUser.email;
        }
      }

      const res = await fetch('/api/abacatepay-checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`
        },
        body: JSON.stringify(bodyPayload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success || !data?.url) {
        throw new Error(data?.error || 'Não foi possível iniciar a renovação via Pix.');
      }

      if (data.billingId && typeof sessionStorage !== 'undefined') {
        try {
          sessionStorage.setItem('klc_pending_billing_id', String(data.billingId));
        } catch {}
      }
      window.location.href = data.url;
    } catch (err) {
      this.showAlert(err?.message || 'Erro ao iniciar renovação via Pix.', 'error');
      if (renewBtn) renewBtn.disabled = false;
      if (renewLabel) renewLabel.textContent = prevLabel;
    }
  }

  renderManagedChildEmails() {
    const listEl = document.getElementById('parent-managed-emails-list');
    const badgeEl = document.getElementById('parent-children-slots-badge');
    const hintEl = document.getElementById('parent-children-plan-hint');
    const emails = Array.isArray(this.managedChildEmails) ? this.managedChildEmails : [];

    if (badgeEl) {
      badgeEl.textContent = `${emails.length} / 4 vagas`;
    }
    if (hintEl) {
      hintEl.textContent = this.hasFamilyPlan
        ? 'Assinatura Família ativa (até 4 filhos).'
        : 'Até 4 contas vinculadas.';
    }
    if (!listEl) return;

    if (emails.length === 0) {
      listEl.innerHTML = '<p style="margin: 6px 0 0; font-size: 0.85rem; color: #8a7b66; font-weight: 700;">Nenhum e-mail adicionado.</p>';
      return;
    }

    const linkedSet = new Set((this.childrenList || []).map((c) => String(c.email || '').toLowerCase()));
    listEl.innerHTML = emails.map((em) => {
      const clean = String(em || '').toLowerCase();
      const isLinked = linkedSet.has(clean);
      const statusText = isLinked ? 'Conta vinculada' : 'Aguardando cadastro do filho';
      const statusStyle = isLinked
        ? 'background: #e6f9f6; color: #0f8e83; border: 1.5px solid #19c8b9;'
        : 'background: #fef3c7; color: #92400e; border: 1.5px solid #f59e0b;';
      const safeEmail = clean.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      return `
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; padding: 10px 14px; border-radius: 14px; background: #fdfbf7; border: 1.5px solid #d9cbb3;">
          <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
            <strong style="color: #794f27; font-size: 0.9rem;">${safeEmail}</strong>
            <span style="font-size: 0.75rem; font-weight: 800; padding: 3px 10px; border-radius: 50px; ${statusStyle}">${statusText}</span>
          </div>
          <button type="button" class="portal-btn portal-btn-wood btn-remove-managed-child" data-email="${safeEmail}" style="padding: 6px 14px; font-size: 0.78rem;">
            Remover
          </button>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('.btn-remove-managed-child').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetEmail = btn.dataset.email;
        if (targetEmail) this.handleRemoveChildEmail(targetEmail);
      });
    });
  }

  async handleAddChildEmail(e) {
    e.preventDefault();
    const parentUser = firebaseAuth.currentUser;
    if (!parentUser) return;

    const input = document.getElementById('parent-child-email-input');
    const submitBtn = document.getElementById('btn-parent-add-child-email');
    const email = String(input?.value || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.showAlert('Informe um e-mail válido para o filho(a).', 'error');
      return;
    }
    const parentEmail = String(parentUser.email || '').trim().toLowerCase();
    if (parentEmail && email === parentEmail) {
      this.showAlert('O e-mail do filho(a) deve ser diferente do seu e-mail de responsável.', 'error');
      return;
    }

    if (submitBtn) submitBtn.disabled = true;
    try {
      let ok = false;
      let resultMsg = '';
      try {
        const idToken = await parentUser.getIdToken();
        const res = await fetch('/api/parent-children', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`
          },
          body: JSON.stringify({ email })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data?.error || 'Não foi possível adicionar este e-mail.');
        }
        this.managedChildEmails = Array.isArray(data?.managedChildEmails) ? data.managedChildEmails : this.managedChildEmails;
        this.hasFamilyPlan = Boolean(data?.hasFamilyPlan);
        resultMsg = data?.linkedExistingAccount
          ? `E-mail ${email} vinculado à conta existente do filho(a) com sucesso!`
          : `E-mail ${email} adicionado! Assim que o filho(a) se cadastrar com esse e-mail, a conta aparecerá aqui.`;
        ok = true;
      } catch (apiErr) {
        if (apiErr?.message && !String(apiErr.message).includes('Failed to fetch')) {
          throw apiErr;
        }
        // Fallback local direto no Firestore
        const next = Array.from(new Set([...(this.managedChildEmails || []), email]));
        if (next.length > 4) throw new Error('Limite máximo de 4 e-mails de filhos atingido.');
        await setDoc(doc(firestoreDb, 'parent_profiles', parentUser.uid), {
          email: (parentUser.email || '').toLowerCase().trim(),
          managedChildEmails: next,
          updatedAt: serverTimestamp()
        }, { merge: true });
        this.managedChildEmails = next;
        resultMsg = `E-mail ${email} salvo na sua lista de filhos.`;
        ok = true;
      }

      if (ok) {
        if (input) input.value = '';
        this.showAlert(resultMsg, 'success');
        await this.loadDashboard();
      }
    } catch (err) {
      this.showAlert(err?.message || 'Erro ao adicionar e-mail do filho(a).', 'error');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  async handleRemoveChildEmail(email) {
    const parentUser = firebaseAuth.currentUser;
    if (!parentUser || !email) return;
    if (!confirm(`Remover o e-mail ${email} da sua lista de filhos?`)) return;

    try {
      let ok = false;
      try {
        const idToken = await parentUser.getIdToken();
        const res = await fetch('/api/parent-children', {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`
          },
          body: JSON.stringify({ email })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.error || 'Erro ao remover e-mail.');
        this.managedChildEmails = Array.isArray(data?.managedChildEmails) ? data.managedChildEmails : [];
        ok = true;
      } catch (apiErr) {
        if (apiErr?.message && !String(apiErr.message).includes('Failed to fetch')) throw apiErr;
        const next = (this.managedChildEmails || []).filter((x) => x !== email);
        await updateDoc(doc(firestoreDb, 'parent_profiles', parentUser.uid), {
          managedChildEmails: next,
          updatedAt: serverTimestamp()
        });
        this.managedChildEmails = next;
        ok = true;
      }

      if (ok) {
        this.renderManagedChildEmails();
        this.showAlert(`E-mail ${email} removido da lista.`, 'info');
      }
    } catch (err) {
      this.showAlert(err?.message || 'Erro ao remover e-mail do filho(a).', 'error');
    }
  }

  renderChildrenSwitcher(children, activeId) {
    const switcher = document.getElementById('dash-children-switcher');
    if (!switcher) return;
    if (!Array.isArray(children) || children.length <= 1) {
      switcher.style.display = 'none';
      switcher.innerHTML = '';
      return;
    }

    switcher.style.display = 'flex';
    switcher.innerHTML = children.map((c) => {
      const label = (c.customAvatar?.name && String(c.customAvatar.name).trim()) || c.nickname || c.email;
      const isAct = c.id === activeId;
      return `<button type="button" class="child-switcher-pill ${isAct ? 'active' : ''}" data-child-id="${c.id}" role="tab" aria-selected="${isAct ? 'true' : 'false'}">${label}</button>`;
    }).join('');

    switcher.querySelectorAll('.child-switcher-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextId = btn.dataset.childId;
        const found = (this.childrenList || []).find((c) => c.id === nextId);
        if (!found) return;
        this.renderChildrenSwitcher(this.childrenList, found.id);
        this.dashboardView.renderChildProgress(found);
      });
    });
  }

  showStep(step) {
    this.currentStep = step;
    [this.step1, this.step2, this.step3, this.stepSuccess].forEach((el, idx) => {
      if (el) el.style.display = (step === (idx === 3 ? 'success' : idx + 1)) ? 'block' : 'none';
    });

    // Atualiza Stepper Animal Island
    const numericStep = step === 'success' ? 4 : Number(step) || 1;
    this.stepperPills.forEach((pill, idx) => {
      if (!pill) return;
      const stepNum = idx + 1;
      pill.classList.remove('active', 'done');
      if (stepNum < numericStep) pill.classList.add('done');
      else if (stepNum === numericStep) pill.classList.add('active');
    });

    const titles = {
      1: 'Etapa 1 de 3: Identificação do Responsável',
      2: 'Etapa 2 de 3: Conferência Privada de Documento',
      3: 'Etapa 3 de 3: Reconhecimento Facial',
      success: 'Verificação Concluída'
    };
    if (this.stepIndicator) this.stepIndicator.innerText = titles[step] || '';
  }

  showSection(section) {
    [this.secVerify, this.secLogin, this.secDash].forEach((el, i) => {
      if (el) el.style.display = section === ['verify', 'login', 'dashboard'][i] ? 'block' : 'none';
    });
  }

  showLoginView() {
    this.dashboardView?.stopAvatarPreview?.();
    this.showSection('login');
    if (this.headerActions) this.headerActions.innerHTML = '';
    if (!this.turnstile) {
      this.turnstile = new TurnstileWidget('parent-turnstile-container', { action: 'parent_login' });
    }
    this.turnstile.mount('parent_login');
  }

  renderHeaderUser() {
    if (!this.headerActions) return;
    this.headerActions.innerHTML = `<button type="button" id="btn-parent-logout" class="portal-btn portal-btn-wood" style="padding: 8px 20px; font-size: 0.82rem;">Sair</button>`;
    document.getElementById('btn-parent-logout')?.addEventListener('click', async () => {
      await fbSignOut(firebaseAuth).catch(() => {});
      this.showLoginView();
    });
  }

  showAlert(message, type = 'info') {
    if (this.alertBox) {
      this.alertBox.style.display = 'block';
      this.alertBox.innerText = message;
      this.alertBox.className = `portal-alert alert-${type}`;
    }
  }
}

// Inicialização resiliente a top-level await em src/config/firebase.js
function bootParentPortal() {
  if (!window.parentPortal) {
    window.parentPortal = new ParentPortal();
  }
}

if (typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', bootParentPortal, { once: true });
  } else {
    bootParentPortal();
  }
}
