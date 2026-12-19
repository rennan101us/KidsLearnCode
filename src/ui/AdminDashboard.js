/**
 * AdminDashboard.js — Controlador do Painel Administrativo (Google Firebase)
 * - Acesso restrito exclusivamente aos admins autorizados (rennancr93@gmail.com e breno25@gmail.com)
 * - Visualização unificada de contas de Filhos/Jogadores e Pais/Responsáveis
 * - Estatísticas, progresso, logins, status de pagamento, plano (Individual / Família)
 * - Ativação/Desativação independente por conta + liberação manual de pagamento (com propagação no Plano Família)
 */

import {
  firebaseAuth,
  firestoreDb,
  FIREBASE_CONFIG,
  initializeApp,
  deleteApp,
  getAuth,
  createUserWithEmailAndPassword,
  updateProfile,
  deleteDoc,
  BOOTSTRAP_ADMIN_EMAILS,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  fbSignOut,
  onAuthStateChanged,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  addDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  increment,
  Timestamp
} from '../config/firebase.js';
import { TurnstileWidget } from './TurnstileWidget.js';

const AUTHORIZED_ADMIN_EMAILS = new Set(
  (BOOTSTRAP_ADMIN_EMAILS || ['rennancr93@gmail.com', 'breno25@gmail.com']).map((e) => String(e).toLowerCase().trim())
);

function getCurrentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function formatBRL(cents) {
  return (Number(cents || 0) / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

function toJsDate(ts) {
  if (!ts) return null;
  if (typeof ts.toDate === 'function') return ts.toDate();
  if (typeof ts === 'number' || typeof ts === 'string') return new Date(ts);
  if (ts.seconds) return new Date(ts.seconds * 1000);
  return null;
}

function formatDateTime(ts) {
  const d = toJsDate(ts);
  if (!d || isNaN(d.getTime())) return 'Nunca';
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isFamilyPlanName(plan) {
  const s = String(plan || '').toLowerCase();
  return s.includes('family') || s.includes('familia') || s.includes('família');
}

function normalizePlanKind(plan) {
  if (!plan) return 'none';
  if (isFamilyPlanName(plan)) return 'family';
  const s = String(plan).toLowerCase();
  if (s === 'free' || s === 'pending' || s === 'none') return 'none';
  return 'individual';
}

function formatPlanLabel(planKind, isPaid, isAdmin) {
  if (isAdmin) return 'Admin (Livre)';
  if (!isPaid) return 'Não Pago';
  if (planKind === 'family') return 'Família';
  return 'Individual';
}

async function hashEmailSha256(email) {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean || typeof crypto === 'undefined' || !crypto.subtle) return '';
  const bytes = new TextEncoder().encode(clean);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

class AdminDashboard {
  constructor() {
    this.players = [];
    this.accounts = [];
    this.paymentsById = new Map();
    this.familyGrantsByEmail = new Map();
    this.familyGrantsByBuyer = new Map();
    this.selectedAccount = null;
    this.selectedMonthKey = getCurrentMonthKey();

    this.loginSection = document.getElementById('admin-login-section');
    this.dashSection = document.getElementById('admin-dashboard-section');
    this.alertBox = document.getElementById('admin-alert');
    this.btnRefresh = document.getElementById('btn-admin-refresh');
    this.btnLogout = document.getElementById('btn-admin-logout');
    this.monthSelect = document.getElementById('admin-month-select');
    this.yearSelect = document.getElementById('admin-year-select');
    this.searchInput = document.getElementById('admin-search-input');
    this.roleFilter = document.getElementById('admin-filter-role');
    this.tbody = document.getElementById('admin-players-tbody');
    this.detailModal = document.getElementById('player-detail-modal');
    this.turnstile = new TurnstileWidget('admin-turnstile-container', { action: 'admin_login' });

    this.initMonthPickerControls();

    this.bindEvents();
    this.initAuth();
  }

  initMonthPickerControls() {
    const nowYear = new Date().getFullYear();
    if (this.yearSelect) {
      this.yearSelect.innerHTML = '';
      for (let y = nowYear - 3; y <= nowYear + 2; y++) {
        const opt = document.createElement('option');
        opt.value = String(y);
        opt.textContent = String(y);
        this.yearSelect.appendChild(opt);
      }
    }
    this.syncMonthPickerUI();
  }

  syncMonthPickerUI() {
    const [year, month] = String(this.selectedMonthKey || getCurrentMonthKey()).split('-');
    if (this.monthSelect && month) this.monthSelect.value = month;
    if (this.yearSelect && year) {
      if (!Array.from(this.yearSelect.options).some((o) => o.value === year)) {
        const opt = document.createElement('option');
        opt.value = year;
        opt.textContent = year;
        this.yearSelect.appendChild(opt);
      }
      this.yearSelect.value = year;
    }
  }

  shiftSelectedMonth(delta) {
    const [yStr, mStr] = String(this.selectedMonthKey || getCurrentMonthKey()).split('-');
    const d = new Date(Number(yStr), Number(mStr) - 1 + delta, 1);
    this.selectedMonthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    this.syncMonthPickerUI();
    this.loadMonthlyRevenue();
  }

  showAlert(msg, isError = false) {
    if (!this.alertBox) return;
    this.alertBox.style.display = 'block';
    this.alertBox.className = `alert-box ${isError ? 'alert-error' : 'alert-ok'}`;
    this.alertBox.textContent = msg;
  }

  hideAlert() {
    if (this.alertBox) this.alertBox.style.display = 'none';
  }

  // Confirmação dentro da página (substitui o confirm() nativo do navegador)
  askConfirm(message, confirmLabel = 'Confirmar') {
    return new Promise((resolve) => {
      const modal = document.getElementById('admin-confirm-modal');
      const msgEl = document.getElementById('admin-confirm-message');
      const okBtn = document.getElementById('btn-admin-confirm-ok');
      const cancelBtn = document.getElementById('btn-admin-confirm-cancel');
      if (!modal || !msgEl || !okBtn || !cancelBtn) return resolve(false);
      msgEl.textContent = message;
      okBtn.textContent = confirmLabel;
      modal.style.display = 'flex';
      const done = (value) => {
        modal.style.display = 'none';
        okBtn.onclick = null;
        cancelBtn.onclick = null;
        resolve(value);
      };
      okBtn.onclick = () => done(true);
      cancelBtn.onclick = () => done(false);
    });
  }

  bindEvents() {
    const emailInput = document.getElementById('admin-email');
    const rememberCheckbox = document.getElementById('admin-remember-me');
    try {
      const savedEmail = localStorage.getItem('kidslearn_admin_saved_email');
      if (savedEmail && emailInput && !emailInput.value) {
        emailInput.value = savedEmail;
      }
    } catch (_) {}

    document.getElementById('admin-login-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      this.hideAlert();
      const email = emailInput?.value.trim().toLowerCase() || '';
      const password = document.getElementById('admin-password')?.value || '';
      const submitBtn = document.getElementById('btn-admin-login-submit');
      if (submitBtn) submitBtn.disabled = true;
      try {
        if (!AUTHORIZED_ADMIN_EMAILS.has(email)) {
          throw new Error('Acesso negado: apenas contas de administrador autorizadas podem entrar neste painel.');
        }
        const captchaCheck = await this.turnstile.verify('admin_login');
        if (!captchaCheck.success) {
          throw new Error(captchaCheck.error || 'Confirme a verificação de segurança antes de entrar.');
        }
        try {
          if (rememberCheckbox?.checked) {
            localStorage.setItem('kidslearn_admin_saved_email', email);
          } else {
            localStorage.removeItem('kidslearn_admin_saved_email');
          }
        } catch (_) {}
        await signInWithEmailAndPassword(firebaseAuth, email, password);
      } catch (err) {
        this.turnstile?.reset();
        const code = err?.code || '';
        let msg = err?.message || 'E-mail ou senha inválidos.';
        if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
          msg = 'E-mail ou senha incorretos. Se não lembrar a senha, clique em "Lembrar / Redefinir senha".';
        } else if (code === 'auth/too-many-requests') {
          msg = 'Muitas tentativas seguidas. Aguarde alguns instantes ou redefina sua senha.';
        } else if (code === 'auth/network-request-failed') {
          msg = 'Falha de conexão com o Firebase. Verifique sua internet e tente novamente.';
        }
        this.showAlert(msg, true);
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    document.getElementById('btn-admin-forgot-password')?.addEventListener('click', async () => {
      this.hideAlert();
      const email = emailInput?.value.trim().toLowerCase() || '';
      if (!email) {
        this.showAlert('Digite seu e-mail de administrador no campo acima para receber o link de redefinição de senha.', true);
        emailInput?.focus();
        return;
      }
      if (!AUTHORIZED_ADMIN_EMAILS.has(email)) {
        this.showAlert('Apenas contas de administrador autorizadas podem solicitar redefinição por este painel.', true);
        return;
      }
      const btn = document.getElementById('btn-admin-forgot-password');
      if (btn) btn.disabled = true;
      try {
        const res = await fetch('/api/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        });
        const contentType = String(res.headers.get('content-type') || '');
        if (contentType.includes('application/json')) {
          const data = await res.json();
          if (!res.ok || !data?.success) {
            throw new Error(data?.error || 'Não foi possível enviar o e-mail de redefinição.');
          }
          this.showAlert(data.message || `Link de redefinição de senha enviado para ${email}! Verifique sua caixa de entrada.`);
        } else {
          await sendPasswordResetEmail(firebaseAuth, email);
          this.showAlert(`Link de redefinição de senha enviado para ${email}! Verifique sua caixa de entrada.`);
        }
      } catch (err) {
        this.showAlert(err?.message || 'Não foi possível enviar o e-mail de redefinição.', true);
      } finally {
        if (btn) btn.disabled = false;
      }
    });

    this.btnLogout?.addEventListener('click', async () => {
      await fbSignOut(firebaseAuth);
    });

    this.btnRefresh?.addEventListener('click', () => this.loadAllData());

    const onMonthDropdownChange = () => {
      const y = this.yearSelect?.value || String(new Date().getFullYear());
      const m = this.monthSelect?.value || String(new Date().getMonth() + 1).padStart(2, '0');
      this.selectedMonthKey = `${y}-${m}`;
      this.loadMonthlyRevenue();
    };
    this.monthSelect?.addEventListener('change', onMonthDropdownChange);
    this.yearSelect?.addEventListener('change', onMonthDropdownChange);
    document.getElementById('btn-month-prev')?.addEventListener('click', () => this.shiftSelectedMonth(-1));
    document.getElementById('btn-month-next')?.addEventListener('click', () => this.shiftSelectedMonth(1));
    document.getElementById('btn-month-today')?.addEventListener('click', () => {
      this.selectedMonthKey = getCurrentMonthKey();
      this.syncMonthPickerUI();
      this.loadMonthlyRevenue();
    });

    this.searchInput?.addEventListener('input', () => this.renderAccountsTable());
    this.roleFilter?.addEventListener('change', () => this.renderAccountsTable());

    document.getElementById('btn-close-detail-modal')?.addEventListener('click', () => {
      if (this.detailModal) this.detailModal.style.display = 'none';
      this.selectedAccount = null;
    });

    document.getElementById('form-register-payment')?.addEventListener('submit', (e) => this.handleRegisterPayment(e));
    document.getElementById('btn-mark-paid')?.addEventListener('click', () => this.handleSetPaymentStatus(true));
    document.getElementById('btn-mark-unpaid')?.addEventListener('click', () => this.handleSetPaymentStatus(false));
    document.getElementById('btn-save-detail-limit')?.addEventListener('click', () => this.handleSaveDailyLimit());
    document.getElementById('btn-reset-save')?.addEventListener('click', () => this.handleResetSave());
    document.getElementById('btn-convert-to-parent')?.addEventListener('click', () => this.handleConvertToParent());
    document.getElementById('btn-toggle-ban')?.addEventListener('click', () => {
      if (this.selectedAccount) this.handleToggleAccountActive(this.selectedAccount);
    });
  }

  initAuth() {
    onAuthStateChanged(firebaseAuth, async (user) => {
      if (!user) {
        this.setAuthenticatedView(false);
        return;
      }

      const emailLower = String(user.email || '').trim().toLowerCase();
      if (!AUTHORIZED_ADMIN_EMAILS.has(emailLower)) {
        await fbSignOut(firebaseAuth).catch(() => {});
        this.setAuthenticatedView(false);
        this.showAlert('Acesso negado: esta conta não possui permissão de administrador.', true);
        return;
      }

      try {
        // Garante que o perfil do admin autorizado reflita role='admin' quando existir
        const userRef = doc(firestoreDb, 'users', user.uid);
        const snap = await getDoc(userRef).catch(() => null);
        if (snap?.exists() && snap.data()?.role !== 'admin') {
          await updateDoc(userRef, { role: 'admin', updatedAt: serverTimestamp() }).catch(() => {});
        }

        this.hideAlert();
        this.setAuthenticatedView(true);
        await this.loadAllData();
      } catch (err) {
        this.showAlert(err?.message || 'Erro ao verificar permissão de administrador.', true);
        this.setAuthenticatedView(false);
      }
    });
  }

  setAuthenticatedView(isAdmin) {
    if (this.loginSection) this.loginSection.style.display = isAdmin ? 'none' : 'block';
    if (this.dashSection) this.dashSection.style.display = isAdmin ? 'block' : 'none';
    if (this.btnRefresh) this.btnRefresh.style.display = isAdmin ? 'inline-flex' : 'none';
    if (this.btnLogout) this.btnLogout.style.display = isAdmin ? 'inline-flex' : 'none';
    if (!isAdmin) {
      this.turnstile?.setAction('admin_login');
    }
  }

  async loadAllData() {
    const syncLabel = document.getElementById('admin-last-sync');
    if (syncLabel) syncLabel.textContent = 'Sincronizando...';

    try {
      await Promise.all([
        this.loadAccounts(),
        this.loadMonthlyRevenue()
      ]);
      if (syncLabel) {
        syncLabel.textContent = `Atualizado às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
      }
    } catch (err) {
      this.showAlert(`Erro ao carregar dados: ${err?.message || err}`, true);
    }
  }

  async loadAccounts() {
    const [usersSnap, parentsSnap, paymentsSnap, grantsSnap] = await Promise.all([
      getDocs(collection(firestoreDb, 'users')),
      getDocs(collection(firestoreDb, 'parent_profiles')).catch(() => null),
      getDocs(collection(firestoreDb, 'payments')).catch(() => null),
      getDocs(collection(firestoreDb, 'family_grants')).catch(() => null)
    ]);

    this.paymentsById = new Map();
    if (paymentsSnap) {
      paymentsSnap.forEach((d) => {
        const data = { id: d.id, ...d.data() };
        this.paymentsById.set(d.id, data);
      });
    }

    this.familyGrantsByEmail = new Map();
    this.familyGrantsByBuyer = new Map();
    if (grantsSnap) {
      grantsSnap.forEach((d) => {
        const g = { id: d.id, ...d.data() };
        const em = String(g.email || '').trim().toLowerCase();
        if (em) this.familyGrantsByEmail.set(em, g);
        const buyerEmail = String(g.buyerEmail || '').trim().toLowerCase();
        if (buyerEmail) {
          if (!this.familyGrantsByBuyer.has(buyerEmail)) this.familyGrantsByBuyer.set(buyerEmail, []);
          this.familyGrantsByBuyer.get(buyerEmail).push(g);
        }
      });
    }

    // 1. Carrega todas as contas de jogadores / filhos (/users)
    const rawPlayers = [];
    const childrenByParentEmail = new Map();
    const userByEmail = new Map();

    usersSnap.forEach((d) => {
      const data = { id: d.id, ...d.data() };
      rawPlayers.push(data);
      const emailLower = String(data.email || '').trim().toLowerCase();
      if (emailLower) userByEmail.set(emailLower, data);
      const pEmail = String(data.parentEmail || '').trim().toLowerCase();
      if (pEmail) {
        if (!childrenByParentEmail.has(pEmail)) childrenByParentEmail.set(pEmail, []);
        childrenByParentEmail.get(pEmail).push(data);
      }
    });

    this.players = rawPlayers.filter((p) => p.role !== 'parent').map((p) => {
      const emailLower = String(p.email || '').trim().toLowerCase();
      const isAdmin = AUTHORIZED_ADMIN_EMAILS.has(emailLower);
      const payDoc = this.paymentsById.get(p.id);
      const grantDoc = emailLower ? this.familyGrantsByEmail.get(emailLower) : null;

      const payActive = payDoc?.status === 'active' || payDoc?.status === 'paid';
      const subActive = p.subscription?.status === 'active';
      const grantActive = grantDoc?.status === 'active';
      const isPaid = Boolean(payActive || subActive || grantActive);

      let planKind = 'none';
      if (grantActive || isFamilyPlanName(payDoc?.plan) || isFamilyPlanName(p.subscription?.plan)) {
        planKind = 'family';
      } else if (isPaid) {
        planKind = normalizePlanKind(payDoc?.plan || p.subscription?.plan || 'individual');
        if (planKind === 'none') planKind = 'individual';
      }

      const isChild = Boolean(p.isMinor || p.parentEmail);
      return {
        ...p,
        collection: 'users',
        accountType: isAdmin ? 'admin' : (isChild ? 'child' : 'player'),
        isAdmin,
        isPaid,
        planKind,
        planLabel: formatPlanLabel(planKind, isPaid, isAdmin),
        loginCount: Number(p.loginCount || (p.lastOnline ? 1 : 0)),
        lastLoginTs: p.lastLoginAt || p.lastOnline || null,
        linkedParentEmail: p.parentEmail ? String(p.parentEmail).trim().toLowerCase() : '',
        linkedChildren: []
      };
    });

    // 2. Carrega todas as contas de pais (/parent_profiles) + pais inferidos via parentEmail / family_grants
    const parentAccounts = [];
    const seenParentEmails = new Set();

    if (parentsSnap) {
      parentsSnap.forEach((d) => {
        const data = { id: d.id, ...d.data() };
        const emailLower = String(data.email || '').trim().toLowerCase();
        if (emailLower) seenParentEmails.add(emailLower);

        const linkedChildren = emailLower ? (childrenByParentEmail.get(emailLower) || []) : [];
        const managedEmails = Array.isArray(data.managedChildEmails) ? data.managedChildEmails : [];
        const grantsForBuyer = emailLower ? (this.familyGrantsByBuyer.get(emailLower) || []) : [];

        const payDoc = this.paymentsById.get(d.id);
        const payActive = payDoc?.status === 'active' || payDoc?.status === 'paid';
        const subActive = data.subscription?.status === 'active';
        const hasActiveFamilyGrant = grantsForBuyer.some((g) => g.status === 'active');
        const isPaid = Boolean(payActive || subActive || hasActiveFamilyGrant);

        let planKind = 'none';
        if (hasActiveFamilyGrant || isFamilyPlanName(payDoc?.plan) || isFamilyPlanName(data.subscription?.plan)) {
          planKind = 'family';
        } else if (isPaid) {
          planKind = 'individual';
        }

        const totalChildMinutes = linkedChildren.reduce((acc, c) => acc + Number(c.totalPlaytimeMinutes || 0), 0);
        const totalChildChallenges = linkedChildren.reduce((acc, c) => acc + Number(c.challengesCompleted || 0), 0);

        parentAccounts.push({
          ...data,
          id: d.id,
          collection: 'parent_profiles',
          accountType: 'parent',
          isAdmin: false,
          nickname: data.displayName || data.nickname || (emailLower ? emailLower.split('@')[0] : 'Responsável'),
          email: emailLower,
          banned: Boolean(data.banned),
          isPaid,
          planKind,
          planLabel: formatPlanLabel(planKind, isPaid, false),
          loginCount: Number(data.loginCount || (data.lastOnline ? 1 : 0)),
          lastLoginTs: data.lastLoginAt || data.lastOnline || data.updatedAt || null,
          totalPlaytimeMinutes: totalChildMinutes,
          playtimeTodayMinutes: linkedChildren.reduce((acc, c) => acc + Number(c.playtimeTodayMinutes || 0), 0),
          challengesCompleted: totalChildChallenges,
          linkedChildren,
          managedChildEmails: managedEmails
        });
      });
    }

    // Pais referenciados em filhos ou family_grants que ainda não têm doc em parent_profiles
    const inferredParentEmails = new Set([
      ...childrenByParentEmail.keys(),
      ...this.familyGrantsByBuyer.keys()
    ]);

    for (const pEmail of inferredParentEmails) {
      if (!pEmail || seenParentEmails.has(pEmail)) continue;
      // Se o e-mail já existe em users como conta de jogador, não duplica se não quiser; ainda assim mostra como vínculo parental
      const linkedChildren = childrenByParentEmail.get(pEmail) || [];
      const grantsForBuyer = this.familyGrantsByBuyer.get(pEmail) || [];
      const hasActiveFamilyGrant = grantsForBuyer.some((g) => g.status === 'active');
      const existingUser = userByEmail.get(pEmail);
      const inferredUid = grantsForBuyer.find((g) => g.buyerUid)?.buyerUid || existingUser?.id || null;
      const payDoc = inferredUid ? this.paymentsById.get(inferredUid) : null;
      const isPaid = Boolean(hasActiveFamilyGrant || payDoc?.status === 'active' || payDoc?.status === 'paid');
      const planKind = (hasActiveFamilyGrant || isFamilyPlanName(payDoc?.plan)) ? 'family' : (isPaid ? 'individual' : 'none');

      parentAccounts.push({
        id: inferredUid || `parent_email:${pEmail}`,
        hasDoc: Boolean(inferredUid),
        inferredParent: !inferredUid,
        collection: 'parent_profiles',
        accountType: 'parent',
        isAdmin: false,
        nickname: pEmail.split('@')[0],
        email: pEmail,
        banned: false,
        isPaid,
        planKind,
        planLabel: formatPlanLabel(planKind, isPaid, false),
        loginCount: 0,
        lastLoginTs: null,
        totalPlaytimeMinutes: linkedChildren.reduce((acc, c) => acc + Number(c.totalPlaytimeMinutes || 0), 0),
        playtimeTodayMinutes: linkedChildren.reduce((acc, c) => acc + Number(c.playtimeTodayMinutes || 0), 0),
        challengesCompleted: linkedChildren.reduce((acc, c) => acc + Number(c.challengesCompleted || 0), 0),
        linkedChildren,
        managedChildEmails: grantsForBuyer.map((g) => g.email).filter(Boolean)
      });
    }

    this.accounts = [...this.players, ...parentAccounts];
    this.accounts.sort((a, b) => {
      const da = toJsDate(a.lastLoginTs)?.getTime() || 0;
      const db = toJsDate(b.lastLoginTs)?.getTime() || 0;
      return db - da;
    });

    this.computePlayerKPIs();
    this.renderAccountsTable();

    // Atualiza modal aberto se houver uma conta selecionada
    if (this.selectedAccount) {
      const refreshed = this.accounts.find((x) => x.id === this.selectedAccount.id && x.collection === this.selectedAccount.collection);
      if (refreshed) this.openAccountDetail(refreshed);
    }
  }

  async loadMonthlyRevenue() {
    const monthKey = this.selectedMonthKey || getCurrentMonthKey();
    let totalCents = 0;
    let paidCount = 0;

    try {
      let paymentsList = Array.from(this.paymentsById.values());
      if (paymentsList.length === 0) {
        const snap = await getDocs(collection(firestoreDb, 'payments')).catch(() => null);
        if (snap) {
          paymentsList = [];
          snap.forEach((d) => {
            const p = { id: d.id, ...d.data() };
            this.paymentsById.set(d.id, p);
            paymentsList.push(p);
          });
        }
      }

      for (const p of paymentsList) {
        if (String(p.status || '').toLowerCase() !== 'paid') continue;
        let pMonth = p.monthKey;
        if (!pMonth) {
          const dt = toJsDate(p.paidAt || p.createdAt || p.updatedAt);
          if (dt && !isNaN(dt.getTime())) {
            pMonth = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
          }
        }
        if (pMonth === monthKey) {
          totalCents += Number(p.amountCents || 0);
          paidCount++;
        }
      }
    } catch (err) {
      try {
        const aggSnap = await getDoc(doc(firestoreDb, 'analytics_monthly', monthKey));
        if (aggSnap.exists()) {
          totalCents = Number(aggSnap.data().revenueCents || 0);
          paidCount = Number(aggSnap.data().paymentCount || 0);
        }
      } catch (_) {}
    }

    const revEl = document.getElementById('kpi-monthly-revenue');
    const countEl = document.getElementById('kpi-monthly-payments-count');
    if (revEl) revEl.textContent = formatBRL(totalCents);
    if (countEl) countEl.textContent = `${paidCount} pagamento${paidCount === 1 ? '' : 's'} aprovado${paidCount === 1 ? '' : 's'} em ${monthKey}`;
  }

  computePlayerKPIs() {
    const nowMs = Date.now();
    const sixMinAgo = nowMs - 6 * 60 * 1000;
    const oneDayAgo = nowMs - 24 * 60 * 60 * 1000;
    const sevenDaysAgo = nowMs - 7 * 24 * 60 * 60 * 1000;

    let activeToday = 0;
    let activeWeek = 0;
    let onlineNow = 0;
    let totalMinutes = 0;
    let totalChallenges = 0;
    let paidSubscribers = 0;

    for (const p of this.players) {
      const lastMs = toJsDate(p.lastOnline || p.lastLoginAt)?.getTime() || 0;
      if (lastMs >= oneDayAgo) activeToday++;
      if (lastMs >= sevenDaysAgo) activeWeek++;
      if (p.isOnline && lastMs >= sixMinAgo) onlineNow++;
      totalMinutes += Number(p.totalPlaytimeMinutes || 0);
      totalChallenges += Number(p.challengesCompleted || 0);
      if (p.isPaid) paidSubscribers++;
    }

    const parentsCount = this.accounts.filter((a) => a.accountType === 'parent').length;
    const total = this.players.length;
    const avgMin = total > 0 ? Math.round(totalMinutes / total) : 0;
    const totalHours = (totalMinutes / 60).toFixed(1);

    document.getElementById('kpi-total-players').textContent = `${total} (+${parentsCount} pais)`;
    document.getElementById('kpi-paid-subscribers').textContent = `${paidSubscribers} jogador${paidSubscribers === 1 ? '' : 'es'} pago${paidSubscribers === 1 ? '' : 's'}`;
    document.getElementById('kpi-active-today-week').textContent = `${activeToday} / ${activeWeek}`;
    document.getElementById('kpi-online-now').textContent = String(onlineNow);
    document.getElementById('kpi-total-playtime').textContent = `${totalHours}h`;
    document.getElementById('kpi-avg-playtime').textContent = `Média: ${avgMin} min/jogador`;
    document.getElementById('kpi-challenges-total').textContent = String(totalChallenges);
  }

  renderAccountsTable() {
    if (!this.tbody) return;
    const term = (this.searchInput?.value || '').trim().toLowerCase();
    const filter = this.roleFilter?.value || 'all';

    const filtered = this.accounts.filter((acc) => {
      if (filter === 'child' && acc.accountType !== 'child' && acc.accountType !== 'player') return false;
      if (filter === 'parent' && acc.accountType !== 'parent') return false;
      if (filter === 'admin' && !acc.isAdmin) return false;
      if (filter === 'banned' && !acc.banned) return false;
      if (filter === 'paid' && !acc.isPaid) return false;
      if (filter === 'unpaid' && (acc.isPaid || acc.isAdmin)) return false;
      if (filter === 'individual' && acc.planKind !== 'individual') return false;
      if (filter === 'family' && acc.planKind !== 'family') return false;

      if (!term) return true;
      const childrenText = (acc.linkedChildren || []).map((c) => `${c.nickname || ''} ${c.email || ''}`).join(' ');
      const hay = `${acc.nickname || ''} ${acc.email || ''} ${acc.planLabel || ''} ${acc.linkedParentEmail || ''} ${childrenText}`.toLowerCase();
      return hay.includes(term);
    });

    if (filtered.length === 0) {
      this.tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--text-muted);">Nenhuma conta encontrada com este filtro.</td></tr>';
      return;
    }

    this.tbody.innerHTML = filtered.map((acc) => {
      let typeBadge = '<span class="badge badge-soft">Jogador</span>';
      if (acc.isAdmin) typeBadge = '<span class="badge badge-gold">Admin</span>';
      else if (acc.accountType === 'parent') typeBadge = '<span class="badge badge-wood" style="background:#efe6d4;color:#794f27;">Pai / Responsável</span>';
      else if (acc.accountType === 'child') typeBadge = '<span class="badge badge-mint">Filho</span>';

      const linkLine = acc.accountType === 'parent'
        ? `${(acc.linkedChildren || []).length} filho(s) vinculado(s)${acc.managedChildEmails?.length ? ` • ${acc.managedChildEmails.length} e-mail(s) na lista` : ''}`
        : (acc.linkedParentEmail ? `Responsável: ${acc.linkedParentEmail}` : (acc.dailyLimitMinutes > 0 ? `Limite: ${acc.dailyLimitMinutes}m/dia` : 'Conta independente'));

      const progressHtml = acc.accountType === 'parent'
        ? `<div class="mono" style="font-size:0.8rem;">${(acc.linkedChildren || []).length} filho(s) • ${acc.challengesCompleted || 0} desafios</div>`
        : `<div class="mono" style="font-size:0.8rem;">Nv.${acc.level || 1} • ${acc.xp || 0} XP • ${acc.gold || 0}g</div>
           <div class="mono" style="font-size:0.74rem;color:var(--text-muted);">${acc.dragonsCount || 0} dragões • ${acc.challengesCompleted || 0} desafios</div>`;

      const payBadge = acc.isAdmin
        ? '<span class="badge badge-gold">Admin (Livre)</span>'
        : (acc.isPaid
            ? `<span class="badge badge-mint">Pago • ${escapeHtml(acc.planLabel)}</span>`
            : '<span class="badge badge-orange">Não Pago</span>');

      const statusBadge = acc.banned
        ? '<span class="badge badge-orange">Desativada</span>'
        : '<span class="badge badge-mint">Ativa</span>';

      const toggleBtnLabel = acc.banned ? 'Ativar' : 'Desativar';
      const toggleBtnClass = acc.banned ? 'btn-mint' : 'btn-orange';
      const disableToggle = acc.isAdmin || acc.inferredParent;

      return `
        <tr>
          <td>
            <div style="font-weight:800;">${escapeHtml(acc.nickname || 'Conta')} ${typeBadge}</div>
            <div class="mono" style="font-size:0.75rem;color:var(--text-muted);">${escapeHtml(acc.email || 'Sem e-mail')}</div>
            <div style="font-size:0.73rem;color:var(--text-muted);margin-top:2px;">${escapeHtml(linkLine)}</div>
          </td>
          <td>${progressHtml}</td>
          <td>
            <div class="mono" style="font-size:0.8rem;">${acc.loginCount || 0} login${acc.loginCount === 1 ? '' : 's'}</div>
            <div class="mono" style="font-size:0.74rem;color:var(--text-muted);">Último: ${formatDateTime(acc.lastLoginTs)}</div>
            <div class="mono" style="font-size:0.73rem;color:var(--text-muted);">${acc.playtimeTodayMinutes || 0}m hoje / ${acc.totalPlaytimeMinutes || 0}m total</div>
          </td>
          <td>${payBadge}</td>
          <td>${statusBadge}</td>
          <td>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button
                type="button"
                class="pill-btn ${toggleBtnClass} btn-quick-toggle-ban"
                data-key="${escapeHtml(acc.collection)}::${escapeHtml(acc.id)}"
                style="padding:5px 11px;font-size:0.74rem;"
                ${disableToggle ? 'disabled title="Conta sem perfil próprio ou Admin"' : ''}
              >
                ${toggleBtnLabel}
              </button>
              <button
                type="button"
                class="pill-btn btn-wood btn-open-player-detail"
                data-key="${escapeHtml(acc.collection)}::${escapeHtml(acc.id)}"
                style="padding:5px 12px;font-size:0.74rem;"
              >
                Gerenciar
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    this.tbody.querySelectorAll('.btn-open-player-detail').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [col, id] = (btn.dataset.key || '').split('::');
        const account = this.accounts.find((x) => x.collection === col && x.id === id);
        if (account) this.openAccountDetail(account);
      });
    });

    this.tbody.querySelectorAll('.btn-quick-toggle-ban').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [col, id] = (btn.dataset.key || '').split('::');
        const account = this.accounts.find((x) => x.collection === col && x.id === id);
        if (account) this.handleToggleAccountActive(account);
      });
    });
  }

  async openAccountDetail(account) {
    this.selectedAccount = account;
    if (this.detailModal) this.detailModal.style.display = 'flex';

    const typeLabel = account.isAdmin
      ? 'Admin'
      : (account.accountType === 'parent' ? 'Pai / Responsável' : (account.accountType === 'child' ? 'Filho' : 'Jogador'));

    document.getElementById('detail-player-title').textContent = `${account.nickname || 'Conta'} (${typeLabel})`;
    document.getElementById('detail-player-email').textContent = `${account.email || 'Sem e-mail'} • ID: ${account.id}`;
    document.getElementById('detail-stat-level').textContent = account.accountType === 'parent'
      ? `${(account.linkedChildren || []).length} filho(s)`
      : `Nv.${account.level || 1} (${account.xp || 0} XP)`;
    document.getElementById('detail-stat-gold').textContent = account.accountType === 'parent' ? '-' : `${account.gold || 0}`;
    document.getElementById('detail-stat-dragons').textContent = account.accountType === 'parent' ? '-' : `${account.dragonsCount || 0}`;
    document.getElementById('detail-stat-challenges').textContent = `${account.challengesCompleted || 0}`;
    document.getElementById('detail-stat-logins').textContent = `${account.loginCount || 0} • ${formatDateTime(account.lastLoginTs)}`;
    document.getElementById('detail-stat-plan').textContent = account.isAdmin
      ? 'Admin (Livre)'
      : `${account.isPaid ? 'Pago' : 'Não Pago'} (${account.planLabel})`;

    // Vínculos familiares
    const linksBox = document.getElementById('detail-family-links-box');
    const linksContent = document.getElementById('detail-family-links-content');
    if (linksBox && linksContent) {
      if (account.accountType === 'parent') {
        const childrenHtml = (account.linkedChildren || []).length > 0
          ? account.linkedChildren.map((c) => `<li><strong>${escapeHtml(c.nickname || 'Filho')}</strong> (${escapeHtml(c.email || '')}) — Nv.${c.level || 1}, ${c.totalPlaytimeMinutes || 0}m jogados</li>`).join('')
          : '<li>Nenhum filho cadastrado com este e-mail de responsável ainda.</li>';
        const managedHtml = (account.managedChildEmails || []).length > 0
          ? `<div style="margin-top:8px;"><strong>E-mails na lista do Plano Família:</strong> ${account.managedChildEmails.map(escapeHtml).join(', ')}</div>`
          : '';
        linksContent.innerHTML = `<ul style="margin:0;padding-left:18px;">${childrenHtml}</ul>${managedHtml}`;
        linksBox.style.display = 'block';
      } else if (account.linkedParentEmail) {
        linksContent.innerHTML = `Responsável vinculado: <strong class="mono">${escapeHtml(account.linkedParentEmail)}</strong>`;
        linksBox.style.display = 'block';
      } else {
        linksBox.style.display = 'none';
      }
    }

    const planSelect = document.getElementById('detail-plan-select');
    if (planSelect) {
      planSelect.value = account.planKind === 'family' || account.accountType === 'parent' ? 'family_pack' : 'individual';
    }

    const limitRow = document.getElementById('detail-limit-row');
    const resetBtn = document.getElementById('btn-reset-save');
    if (limitRow) limitRow.style.display = account.accountType === 'parent' ? 'none' : 'flex';
    if (resetBtn) resetBtn.style.display = account.accountType === 'parent' ? 'none' : 'inline-flex';

    const limitInput = document.getElementById('detail-daily-limit');
    if (limitInput) limitInput.value = Number(account.dailyLimitMinutes || 0);

    const convertBox = document.getElementById('detail-convert-box');
    if (convertBox) {
      const canConvert = account.accountType !== 'parent' && !account.isAdmin && !account.inferredParent;
      convertBox.style.display = canConvert ? 'block' : 'none';
      if (canConvert) {
        const nickInput = document.getElementById('convert-child-nickname');
        if (nickInput && !nickInput.value) nickInput.value = account.nickname || '';
      }
    }

    const btnBan = document.getElementById('btn-toggle-ban');
    if (btnBan) {
      btnBan.textContent = account.banned ? 'Ativar Conta' : 'Desativar Conta';
      btnBan.disabled = Boolean(account.isAdmin || account.inferredParent);
    }

    if (!account.inferredParent) {
      await this.loadPlayerPayments(account.id);
    } else {
      const listEl = document.getElementById('detail-payments-list');
      if (listEl) listEl.innerHTML = '<span style="color:var(--text-muted);">Esta conta de responsável ainda não fez login no Portal dos Pais (vínculo apenas por e-mail).</span>';
    }
  }

  async loadPlayerPayments(uid) {
    const listEl = document.getElementById('detail-payments-list');
    if (!listEl) return;
    listEl.textContent = 'Carregando histórico de pagamentos...';

    try {
      const q = query(
        collection(firestoreDb, 'payments'),
        where('userId', '==', uid),
        orderBy('paidAt', 'desc')
      );
      const snap = await getDocs(q);
      const items = [];
      snap.forEach((d) => items.push({ id: d.id, ...d.data() }));

      const directDoc = this.paymentsById.get(uid);
      if (directDoc && !items.some((x) => x.id === uid)) {
        items.unshift(directDoc);
      }

      if (items.length === 0) {
        listEl.innerHTML = '<span style="color:var(--text-muted);">Nenhum pagamento registrado para este usuário.</span>';
        return;
      }

      listEl.innerHTML = items.map((pay) => {
        const isPaid = pay.status === 'paid' || pay.status === 'active';
        const statusClass = isPaid ? 'badge-mint' : (pay.status === 'pending' ? 'badge-gold' : 'badge-orange');
        const statusLabel = isPaid ? 'Pago' : (pay.status === 'pending' ? 'Pendente' : 'Inativo/Estornado');
        const planText = isFamilyPlanName(pay.plan) ? 'Família' : 'Individual';
        return `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border-bottom:1px solid #e7decb;gap:10px;flex-wrap:wrap;">
            <div>
              <strong class="mono">${formatBRL(pay.amountCents)}</strong>
              <span style="color:var(--text-muted);font-size:0.78rem;"> • Plano ${planText} (${escapeHtml(pay.method || pay.billingId || 'manual')})</span>
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="mono" style="font-size:0.75rem;color:var(--text-muted);">${formatDateTime(pay.paidAt || pay.activatedAt)}</span>
              <span class="badge ${statusClass}">${statusLabel}</span>
            </div>
          </div>
        `;
      }).join('');
    } catch (err) {
      const qFallback = query(collection(firestoreDb, 'payments'), where('userId', '==', uid));
      const snap = await getDocs(qFallback);
      const items = [];
      snap.forEach((d) => items.push({ id: d.id, ...d.data() }));
      const directDoc = this.paymentsById.get(uid);
      if (directDoc && !items.some((x) => x.id === uid)) items.unshift(directDoc);

      if (items.length === 0) {
        listEl.innerHTML = '<span style="color:var(--text-muted);">Nenhum pagamento registrado para este usuário.</span>';
        return;
      }
      listEl.innerHTML = items.map((pay) => `
        <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #e7decb;">
          <strong class="mono">${formatBRL(pay.amountCents)}</strong>
          <span>${isFamilyPlanName(pay.plan) ? 'Família' : 'Individual'} • ${escapeHtml(pay.status || 'paid')}</span>
        </div>
      `).join('');
    }
  }

  async handleSetPaymentStatus(markAsPaid) {
    const acc = this.selectedAccount;
    if (!acc) return;

    const selectedPlan = document.getElementById('detail-plan-select')?.value || 'individual';
    const isFamily = isFamilyPlanName(selectedPlan);
    const planLabel = isFamily ? 'Família' : 'Individual';
    const actionText = markAsPaid
      ? `MARCAR COMO PAGO (${planLabel}) e liberar acesso`
      : 'MARCAR COMO NÃO PAGO (pendente)';

    if (!(await this.askConfirm(`Confirmar ${actionText} para ${acc.nickname || acc.email}?`))) return;

    try {
      const nowIso = new Date().toISOString();
      const targetCol = acc.collection === 'parent_profiles' ? 'parent_profiles' : 'users';

      if (markAsPaid) {
        const subPayload = {
          status: 'active',
          plan: isFamily ? 'family_pack' : 'individual',
          activatedByAdmin: true,
          activatedAt: nowIso
        };

        if (!acc.inferredParent) {
          await setDoc(doc(firestoreDb, 'payments', acc.id), {
            uid: acc.id,
            userId: acc.id,
            userEmail: acc.email || '',
            userNickname: acc.nickname || 'Conta',
            status: 'active',
            plan: isFamily ? 'family_pack' : 'individual',
            method: 'admin_manual',
            billingId: 'admin_override',
            amountCents: isFamily ? 8990 : 2990,
            activatedAt: nowIso,
            paidAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          }, { merge: true });

          await setDoc(doc(firestoreDb, targetCol, acc.id), {
            subscription: subPayload,
            updatedAt: serverTimestamp()
          }, { merge: true });
        }

        // Se for conta de Pai no Plano Família, libera automaticamente todos os filhos vinculados e e-mails gerenciados
        if (acc.accountType === 'parent' && isFamily) {
          const childEmails = new Set([
            ...(acc.linkedChildren || []).map((c) => String(c.email || '').trim().toLowerCase()),
            ...(acc.managedChildEmails || []).map((em) => String(em || '').trim().toLowerCase())
          ].filter(Boolean));

          for (const child of (acc.linkedChildren || [])) {
            await setDoc(doc(firestoreDb, 'payments', child.id), {
              uid: child.id,
              userId: child.id,
              userEmail: child.email || '',
              userNickname: child.nickname || 'Aventureiro',
              status: 'active',
              plan: 'family_pack',
              method: 'admin_family_parent',
              billingId: 'admin_family_override',
              amountCents: 0,
              activatedAt: nowIso,
              paidAt: serverTimestamp(),
              updatedAt: serverTimestamp()
            }, { merge: true });

            await updateDoc(doc(firestoreDb, 'users', child.id), {
              subscription: subPayload,
              updatedAt: serverTimestamp()
            }).catch(() => {});
          }

          for (const em of childEmails) {
            const emailHash = await hashEmailSha256(em);
            if (!emailHash) continue;
            await setDoc(doc(firestoreDb, 'family_grants', emailHash), {
              email: em,
              emailHash,
              status: 'active',
              plan: 'family_pack',
              buyerUid: acc.inferredParent ? '' : acc.id,
              buyerEmail: acc.email || '',
              billingId: 'admin_family_override',
              activatedAt: nowIso,
              updatedAt: serverTimestamp()
            }, { merge: true });
          }
        }

        this.showAlert(
          acc.accountType === 'parent' && isFamily
            ? `Pagamento (${planLabel}) liberado para ${acc.email} e todos os filhos vinculados!`
            : `Pagamento (${planLabel}) marcado como PAGO para ${acc.nickname || acc.email}. Acesso liberado!`
        );
      } else {
        const pendingSub = {
          status: 'pending',
          plan: 'free',
          currentPeriodEnd: null
        };

        if (!acc.inferredParent) {
          await setDoc(doc(firestoreDb, targetCol, acc.id), {
            subscription: pendingSub,
            updatedAt: serverTimestamp()
          }, { merge: true });

          await setDoc(doc(firestoreDb, 'payments', acc.id), {
            status: 'inactive',
            updatedAt: serverTimestamp()
          }, { merge: true });
        }

        if (acc.email) {
          const emailHash = await hashEmailSha256(acc.email);
          if (emailHash && this.familyGrantsByEmail.has(acc.email)) {
            await setDoc(doc(firestoreDb, 'family_grants', emailHash), {
              status: 'inactive',
              updatedAt: serverTimestamp()
            }, { merge: true });
          }
        }

        this.showAlert(`Conta ${acc.nickname || acc.email} marcada como NÃO PAGA (pendente).`);
      }

      await this.loadAllData();
    } catch (err) {
      this.showAlert(`Erro ao atualizar status de pagamento: ${err?.message || err}`, true);
    }
  }

  async handleRegisterPayment(e) {
    e.preventDefault();
    const acc = this.selectedAccount;
    if (!acc || acc.inferredParent) return;

    const amountBrl = Number(document.getElementById('pay-amount-brl')?.value || 0);
    const amountCents = Math.round(amountBrl * 100);
    const plan = document.getElementById('pay-plan')?.value || 'individual';
    const method = document.getElementById('pay-method')?.value || 'pix';
    const status = document.getElementById('pay-status')?.value || 'paid';

    if (amountCents <= 0) return;

    const monthKey = getCurrentMonthKey();
    const isFamily = isFamilyPlanName(plan);
    try {
      await addDoc(collection(firestoreDb, 'payments'), {
        userId: acc.id,
        userEmail: acc.email || '',
        userNickname: acc.nickname || 'Aventureiro',
        amountCents,
        currency: 'BRL',
        plan,
        method,
        status,
        monthKey,
        paidAt: serverTimestamp(),
        createdAt: serverTimestamp()
      });

      if (status === 'paid') {
        const nowIso = new Date().toISOString();
        const targetCol = acc.collection === 'parent_profiles' ? 'parent_profiles' : 'users';
        await setDoc(doc(firestoreDb, 'payments', acc.id), {
          uid: acc.id,
          userId: acc.id,
          userEmail: acc.email || '',
          userNickname: acc.nickname || 'Aventureiro',
          status: 'active',
          plan: isFamily ? 'family_pack' : 'individual',
          method,
          amountCents,
          activatedAt: nowIso,
          paidAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        }, { merge: true });

        await setDoc(doc(firestoreDb, targetCol, acc.id), {
          subscription: {
            status: 'active',
            plan: isFamily ? 'family_pack' : 'individual',
            currentPeriodEnd: Timestamp.fromMillis(Date.now() + 365 * 24 * 60 * 60 * 1000)
          },
          updatedAt: serverTimestamp()
        }, { merge: true });

        await setDoc(doc(firestoreDb, 'analytics_monthly', monthKey), {
          monthKey,
          revenueCents: increment(amountCents),
          paymentCount: increment(1),
          updatedAt: serverTimestamp()
        }, { merge: true });
      }

      document.getElementById('pay-amount-brl').value = '';
      this.showAlert('Pagamento registrado com sucesso!');
      await Promise.all([
        this.loadPlayerPayments(acc.id),
        this.loadAllData()
      ]);
    } catch (err) {
      this.showAlert(`Erro ao registrar pagamento: ${err?.message || err}`, true);
    }
  }

  async handleSaveDailyLimit() {
    if (!this.selectedAccount || this.selectedAccount.accountType === 'parent') return;
    const dailyLimitMinutes = Math.max(0, Number(document.getElementById('detail-daily-limit')?.value || 0));
    try {
      await updateDoc(doc(firestoreDb, 'users', this.selectedAccount.id), {
        dailyLimitMinutes,
        updatedAt: serverTimestamp()
      });
      this.selectedAccount.dailyLimitMinutes = dailyLimitMinutes;
      this.showAlert(`Limite diário de ${this.selectedAccount.nickname} atualizado para ${dailyLimitMinutes || 'Ilimitado'} min.`);
      await this.loadAccounts();
    } catch (err) {
      this.showAlert(`Erro ao atualizar limite: ${err?.message || err}`, true);
    }
  }

  async handleResetSave() {
    if (!this.selectedAccount || this.selectedAccount.accountType === 'parent') return;
    if (!(await this.askConfirm(`ATENÇÃO: Isso vai zerar todo o progresso, nível, moedas e inventário de ${this.selectedAccount.nickname}, desconectar a sessão dele e fazê-lo recomeçar da cutscene de introdução no próximo login. Deseja continuar?`, 'Resetar Progresso'))) return;
    try {
      const resetNonce = Date.now();
      // Save limpo de primeiro login: sem história/escolha, onboarding e tutorial
      // falsos — é isso que faz o próximo login abrir na cutscene de introdução.
      await setDoc(doc(firestoreDb, 'game_saves', this.selectedAccount.id), {
        userId: this.selectedAccount.id,
        resetNonce,
        savedAt: resetNonce,
        map: null,
        mapDiff: null,
        player: {
          level: 1,
          xp: 0,
          gold: 0,
          onboardingCompleted: false,
          tutorialCompleted: false,
          clothingState: 'naked'
        },
        inventory: { items: [], slots: Array(20).fill(null), questItems: [], eggs: [], gold: 0 },
        dragons: { owned: [], party: [], storage: [], activeDragonId: null },
        codingProgress: { completedLessons: [], unlockedAssets: [], unlockedRecipes: [], playerXP: 0, playerGold: 0 },
        luaPuzzles: { solvedIds: [], efficiencyStars: [] },
        unlockedFeatures: [],
        ownedOutfits: [],
        placedObjects: [],
        indoorMaps: {},
        storyProgress: null,
        farming: null,
        customAvatar: null,
        activeHero: 'char_wolf_hunter_m',
        updatedAt: serverTimestamp()
      });
      await updateDoc(doc(firestoreDb, 'users', this.selectedAccount.id), {
        level: 1,
        xp: 0,
        gold: 0,
        dragonsCount: 0,
        challengesCompleted: 0,
        customAvatar: null,
        // Derruba a sessão online do jogador: sem isso, o autosave da sessão
        // aberta sobrescreve o reset e ele nunca volta para a cutscene.
        // heartbeatAt 0 evita o modal de conflito de sessão no próximo login.
        activeSession: {
          sessionId: `admin-reset-${resetNonce}`,
          deviceType: 'admin',
          platform: 'Reset Admin',
          heartbeatAt: 0,
          updatedAt: resetNonce
        },
        isOnline: false,
        updatedAt: serverTimestamp()
      });
      this.showAlert(`Progresso de ${this.selectedAccount.nickname} resetado. No próximo login ele recomeça da cutscene de introdução.`);
      await this.loadAccounts();
    } catch (err) {
      this.showAlert(`Erro ao resetar progresso: ${err?.message || err}`, true);
    }
  }

  async handleConvertToParent() {
    const acc = this.selectedAccount;
    if (!acc || acc.accountType === 'parent' || acc.isAdmin || acc.inferredParent) return;

    const parentName = document.getElementById('convert-parent-name')?.value.trim() || '';
    const childNickname = document.getElementById('convert-child-nickname')?.value.trim() || 'Aventureiro';
    const childEmail = document.getElementById('convert-child-email')?.value.trim().toLowerCase() || '';
    const childPassword = document.getElementById('convert-child-password')?.value || '';
    const parentEmail = String(acc.email || '').trim().toLowerCase();

    if (!childEmail.includes('@') || childEmail === parentEmail) {
      this.showAlert('Informe um e-mail válido para o filho, diferente do e-mail do pai.', true);
      return;
    }
    if (childPassword.length < 6) {
      this.showAlert('A senha inicial do filho precisa ter pelo menos 6 caracteres.', true);
      return;
    }

    const ok = await this.askConfirm(
      `Converter ${parentEmail} em Pai/Responsável e criar a conta do filho ${childNickname} (${childEmail}) vinculada, já verificada e liberada pelo pagamento do pai (Plano Família ativo), sem pagar de novo? O progresso de jogador de ${acc.nickname || parentEmail} será descartado e o filho começa do zero.`,
      'Converter e Criar Filho'
    );
    if (!ok) return;

    const btn = document.getElementById('btn-convert-to-parent');
    if (btn) btn.disabled = true;
    let secondaryApp = null;
    try {
      const nowIso = new Date().toISOString();
      const subPayload = {
        status: 'active',
        plan: 'family_pack',
        activatedByAdmin: true,
        activatedAt: nowIso
      };

      // 1) Cria o login do filho num app Firebase secundário, sem derrubar a sessão do admin
      secondaryApp = initializeApp(FIREBASE_CONFIG, `admin-create-child-${Date.now()}`);
      const secondaryAuth = getAuth(secondaryApp);
      const cred = await createUserWithEmailAndPassword(secondaryAuth, childEmail, childPassword);
      const childUid = cred.user.uid;
      await updateProfile(cred.user, { displayName: childNickname }).catch(() => {});
      await fbSignOut(secondaryAuth).catch(() => {});

      // 2) Perfil do filho: menor vinculado ao pai, já ativo pelo Plano Família
      await setDoc(doc(firestoreDb, 'users', childUid), {
        email: childEmail,
        nickname: childNickname,
        heroId: 'char_wolf_hunter_m',
        role: 'player',
        banned: false,
        x: 320,
        y: 320,
        level: 1,
        xp: 0,
        gold: 100,
        dragonsCount: 0,
        challengesCompleted: 0,
        isMinor: true,
        age: null,
        birthDate: null,
        parentEmail,
        parentConsent: true,
        parentLocked: false,
        dailyLimitMinutes: 120,
        playtimeTodayMinutes: 0,
        totalPlaytimeMinutes: 0,
        subscription: subPayload,
        isOnline: false,
        loginCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      // 3) Verificação já aprovada pelo responsável (conta criada pelo admin a pedido do pai)
      await setDoc(doc(firestoreDb, 'email_verifications', childUid), {
        uid: childUid,
        email: childEmail,
        parentEmail,
        verified: true,
        parentVerified: true,
        verifiedByAdmin: true,
        updatedAt: serverTimestamp()
      }, { merge: true });

      // 4) Acesso do filho liberado pelo pagamento do pai, sem cobrança nova
      await setDoc(doc(firestoreDb, 'payments', childUid), {
        uid: childUid,
        userId: childUid,
        userEmail: childEmail,
        userNickname: childNickname,
        status: 'active',
        plan: 'family_pack',
        method: 'admin_family_parent',
        billingId: 'admin_family_override',
        amountCents: 0,
        activatedAt: nowIso,
        paidAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      }, { merge: true });

      const emailHash = await hashEmailSha256(childEmail);
      if (emailHash) {
        await setDoc(doc(firestoreDb, 'family_grants', emailHash), {
          email: childEmail,
          emailHash,
          status: 'active',
          plan: 'family_pack',
          buyerUid: acc.id,
          buyerEmail: parentEmail,
          billingId: 'admin_family_override',
          activatedAt: nowIso,
          updatedAt: serverTimestamp()
        }, { merge: true });
      }

      // 5) Conta do pai: perfil de responsável com o pagamento já feito valendo como Família ativo
      await setDoc(doc(firestoreDb, 'parent_profiles', acc.id), {
        email: parentEmail,
        displayName: parentName,
        managedChildEmails: [childEmail],
        subscription: subPayload,
        banned: false,
        updatedAt: serverTimestamp()
      }, { merge: true });

      await setDoc(doc(firestoreDb, 'payments', acc.id), {
        uid: acc.id,
        userId: acc.id,
        userEmail: parentEmail,
        status: 'active',
        plan: 'family_pack',
        updatedAt: serverTimestamp()
      }, { merge: true });

      // 6) Remove o perfil de jogador do pai (progresso descartado; filho começa do zero).
      // Se a exclusão for negada pelas regras, marca role='parent' para sair da lista de jogadores.
      try {
        await deleteDoc(doc(firestoreDb, 'game_saves', acc.id));
        await deleteDoc(doc(firestoreDb, 'users', acc.id));
      } catch (_) {
        await setDoc(doc(firestoreDb, 'users', acc.id), {
          role: 'parent',
          isOnline: false,
          activeSession: {
            sessionId: `admin-convert-${Date.now()}`,
            deviceType: 'admin',
            platform: 'Conversao Admin',
            heartbeatAt: 0,
            updatedAt: Date.now()
          },
          updatedAt: serverTimestamp()
        }, { merge: true }).catch(() => {});
      }

      const passInput = document.getElementById('convert-child-password');
      if (passInput) passInput.value = '';
      this.showAlert(`${parentEmail} agora é Pai/Responsável e o filho ${childNickname} (${childEmail}) foi criado vinculado, verificado e liberado pelo Plano Família, sem pagar de novo.`);
      if (this.detailModal) this.detailModal.style.display = 'none';
      this.selectedAccount = null;
      await this.loadAccounts();
    } catch (err) {
      this.showAlert(`Erro ao converter conta: ${err?.message || err}`, true);
    } finally {
      if (secondaryApp) await deleteApp(secondaryApp).catch(() => {});
      if (btn) btn.disabled = false;
    }
  }

  async handleToggleAccountActive(account) {
    if (!account || account.isAdmin || account.inferredParent) return;
    const nextBanned = !account.banned;
    const label = nextBanned ? 'DESATIVAR' : 'ATIVAR';
    if (!(await this.askConfirm(`Deseja ${label} a conta de ${account.nickname || account.email}? (Esta ação é independente do pagamento.)`))) return;
    try {
      const targetCol = account.collection === 'parent_profiles' ? 'parent_profiles' : 'users';
      await setDoc(doc(firestoreDb, targetCol, account.id), {
        banned: nextBanned,
        updatedAt: serverTimestamp()
      }, { merge: true });
      account.banned = nextBanned;
      this.showAlert(`Conta ${nextBanned ? 'desativada' : 'ativada'} com sucesso.`);
      await this.loadAccounts();
    } catch (err) {
      this.showAlert(`Erro ao atualizar status da conta: ${err?.message || err}`, true);
    }
  }
}

if (typeof window !== 'undefined') {
  const bootAdminDashboard = () => {
    if (!window.adminDashboard) {
      window.adminDashboard = new AdminDashboard();
    }
  };
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', bootAdminDashboard);
  } else {
    bootAdminDashboard();
  }
}
