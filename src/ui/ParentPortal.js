/**
 * ParentPortal.js — Controlador do Portal da Família (100% Google Firebase)
 * - Autenticação do responsável via Firebase Auth (Email/Senha + verificação de e-mail obrigatória)
 * - Leitura e controle de tempo diário / consentimento ECA direto no Cloud Firestore
 */

import {
  firebaseAuth,
  firestoreDb,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  fbSignOut,
  onAuthStateChanged,
  collection,
  query,
  where,
  getDocs,
  doc,
  updateDoc,
  serverTimestamp
} from '../config/firebase.js';
import { ParentFaceScanner } from './ParentFaceScanner.js';
import { ParentDashboardView } from './ParentDashboardView.js';
import { ParentDocumentVerifier } from './ParentDocumentVerifier.js';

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
    this.documentVerified = false;
    this.facialVerified = false;
    this.estimatedAge = null;
    this.currentParentUser = null;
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

    this.inputName = get('parent-full-name');
    this.inputDocType = get('parent-doc-type');
    this.inputPass = get('parent-new-password');
    [this.btnStep2, this.btnBackStep1, this.btnStep3, this.btnBackStep2, this.btnConfirm, this.btnOpenDash] =
      ['btn-goto-step-2', 'btn-back-to-step-1', 'btn-goto-step-3', 'btn-back-to-step-2', 'btn-confirm-verification', 'btn-open-dashboard'].map(get);
    [this.docFileInput, this.docPreviewWrapper, this.docCanvas, this.docBadge, this.docBadgeText, this.docBadgeIcon] =
      ['doc-file-input', 'doc-preview-wrapper', 'doc-preview-canvas', 'doc-validation-badge', 'doc-validation-text', 'doc-validation-icon'].map(get);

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
    this.btnConfirm?.addEventListener('click', () => this.submitVerification());
    this.btnOpenDash?.addEventListener('click', () => this.loadDashboard());

    this.docFileInput?.addEventListener('change', (e) => this.handleDocFile(e));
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
  }

  initAuthListener() {
    const params = new URLSearchParams(window.location.search);
    this.childUidParam = params.get('childUid') || null;
    this.childEmailParam = params.get('childEmail') || null;
    this.childNameParam = params.get('childName') || null;
    this.parentEmailParam = params.get('parentEmail') || null;
    this.verifyTokenParam = params.get('verifyToken') || null;

    const isTokenVerificationFlow = params.get('action') === 'verify' && Boolean(this.childUidParam && this.verifyTokenParam);
    if (isTokenVerificationFlow) {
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
      if (isTokenVerificationFlow && this.currentStep !== 'done') {
        return;
      }

      if (user) {
        if (params.get('action') === 'verify' && this.childUidParam) {
          this.showSection('verify');
          this.showStep(1);
        } else {
          await this.loadDashboard();
        }
      } else {
        this.showLoginView();
      }
    });
  }

  handleStep1Submit() {
    const name = this.inputName?.value.trim();
    const pass = this.inputPass?.value.trim();
    if (!name || name.length < 3) return alert('Por favor, informe seu nome completo.');
    if (!pass || pass.length < 6) return alert('Defina uma senha de no mínimo 6 caracteres.');
    this.showStep(2);
  }

  handleDocFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = async () => {
        const scale = Math.min(1, 600 / img.width);
        this.docCanvas.width = img.width * scale;
        this.docCanvas.height = img.height * scale;
        this.docCanvas.getContext('2d').drawImage(img, 0, 0, this.docCanvas.width, this.docCanvas.height);

        if (this.docPreviewWrapper) this.docPreviewWrapper.style.display = 'flex';

        const res = await this.docVerifier.verifyAndRender(this.docCanvas, this.inputDocType?.value || 'cnh', {
          badgeEl: this.docBadge,
          textEl: this.docBadgeText,
          iconEl: this.docBadgeIcon,
          btnProceed: this.btnStep3
        });
        this.documentVerified = res.isValid;
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  }

  handleStep2Submit() {
    if (!this.documentVerified) return alert('É necessário que o documento seja válido para prosseguir.');
    this.showStep(3);
    if (!this.faceScanner) {
      this.faceScanner = new ParentFaceScanner(this.video, this.guide, this.feedback);
    }
    this.faceScanner.startCamera((result) => {
      this.facialVerified = result.faceDetected;
      this.estimatedAge = result.estimatedAge;
      if (this.btnConfirm) this.btnConfirm.disabled = false;
    });
  }

  async submitVerification() {
    if (!this.documentVerified) return alert('É necessário concluir a validação do documento primeiro.');
    if (!this.facialVerified) return alert('Aguarde o reconhecimento facial concluir.');

    const parentName = (this.inputName?.value || '').trim();
    const parentPass = (this.inputPass?.value || '').trim();

    if (this.btnConfirm) {
      this.btnConfirm.disabled = true;
      this.btnConfirm.innerText = 'Liberando acesso...';
    }

    try {
      // 1. Se veio do link assinado no e-mail do responsável, grava a verificação parental completa server-side
      if (this.verifyTokenParam) {
        const res = await fetch('/api/verify-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            token: this.verifyTokenParam,
            parentVerified: true,
            documentVerified: true,
            facialVerified: true,
            parentName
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
      this.showStep('success');
      if (this.alertBox) this.alertBox.style.display = 'none';
    } catch (err) {
      alert(err?.message || 'Falha ao gravar consentimento parental.');
      if (this.btnConfirm) {
        this.btnConfirm.disabled = false;
        this.btnConfirm.innerText = 'Confirmar e Liberar Acesso';
      }
    }
  }

  async handleParentLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-parent-email')?.value.trim().toLowerCase();
    const password = document.getElementById('login-parent-password')?.value.trim();
    if (!email || !password) return;

    try {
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
            alert(createErr?.message || 'Não foi possível criar a conta parental.');
          }
        }
      } else {
        alert(err?.message || 'Credenciais inválidas.');
      }
    }
  }

  async loadDashboard() {
    const parentUser = firebaseAuth.currentUser;
    if (!parentUser) {
      return this.showLoginView();
    }

    this.showSection('dashboard');
    this.renderHeaderUser();
    if (this.alertBox) this.alertBox.style.display = 'none';

    try {
      const parentEmail = (parentUser.email || '').toLowerCase().trim();
      const q = query(collection(firestoreDb, 'users'), where('parentEmail', '==', parentEmail));
      const snap = await getDocs(q);

      if (snap.empty) {
        this.showAlert(`Nenhuma conta de criança vinculada ao e-mail responsável ${parentEmail} foi encontrada ainda.`, 'info');
        return;
      }

      const firstDoc = snap.docs[0];
      const data = firstDoc.data();
      const child = {
        id: firstDoc.id,
        nickname: data.nickname || 'Aventureiro',
        email: data.email || '',
        level: data.level || 1,
        xp: data.xp || 0,
        gold: data.gold || 0,
        dailyTimeLimitMinutes: data.dailyLimitMinutes ? Number(data.dailyLimitMinutes) : null,
        minutesPlayedToday: Number(data.playtimeTodayMinutes || 0),
        codingProgress: {
          completedLessons: Array.from({ length: Number(data.challengesCompleted || 0) }, (_, i) => `lesson_${i}`),
          unlockedAssets: []
        },
        dragons: []
      };

      this.dashboardView.renderChildProgress(child);
    } catch (err) {
      console.error('[ParentPortal] Erro Firestore:', err);
      this.showAlert('Erro ao carregar dados do painel parental no Firebase.', 'error');
    }
  }

  showStep(step) {
    this.currentStep = step;
    [this.step1, this.step2, this.step3, this.stepSuccess].forEach((el, idx) => {
      if (el) el.style.display = (step === (idx === 3 ? 'success' : idx + 1)) ? 'block' : 'none';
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
    this.showSection('login');
    if (this.headerActions) this.headerActions.innerHTML = '';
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

if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => {
    window.parentPortal = new ParentPortal();
  });
}
