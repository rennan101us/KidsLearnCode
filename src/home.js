/**
 * KidsLearnCode — Home Page Controller
 * - Reutiliza o FirebaseClient e o modal "Passaporte da Ilha Lua"
 * - Encaminha a sessão liberada para o jogo e mantém a home ao voltar pelo histórico
 * - Suporta Login, Cadastro (com ECA + AnimalIslandDatePicker), Confirmação de E-mail,
 *   Recuperação de Senha e Ativação via Pix (AbacatePay) / Cupom
 */

import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  firebaseAuth
} from './config/firebase.js';
import { FirebaseClient, translateFirebaseAuthError } from './engine/FirebaseClient.js';
import { AnimalIslandDatePicker } from './ui/AnimalIslandDatePicker.js';
import { TurnstileWidget } from './ui/TurnstileWidget.js';

let goingToGame = false;

async function redirectToGame({ replace = Boolean(history.state?.homeAuthMode) } = {}) {
  if (goingToGame) return;
  goingToGame = true;
  const url = new URL(window.location.href);
  url.pathname = url.pathname.endsWith('.html') ? '/play.html' : '/play';
  url.searchParams.delete('login');
  url.hash = '';
  const destination = url.pathname + url.search;
  try {
    if (typeof window.pageTransition === 'function') {
      // Keep the home entry when access skips the dialog.
      await window.pageTransition(() => {}, destination, 'forward', { replace });
    } else if (replace) {
      window.location.replace(destination);
    } else {
      window.location.assign(destination);
    }
  } catch (error) {
    console.error('[HomePage] Erro na transição ao abrir o jogo, usando navegação direta:', error);
    try {
      if (replace) window.location.replace(destination);
      else window.location.assign(destination);
    } catch (navError) {
      goingToGame = false;
      console.error('[HomePage] Erro ao abrir o jogo:', navError);
    }
  }
}

window.addEventListener('pageshow', (event) => {
  if (event.persisted) goingToGame = false;
});

class HomePageController {
  constructor() {
    this.firebaseClient = new FirebaseClient();
    this.mode = 'login';
    this.calculatedAge = null;
    this.calculatedDateStr = '';
    this.appliedCouponState = null;
    this.resendCooldownUntil = 0;
    this.toastTimer = null;
  }

  showToast(message, durationMs = 4500) {
    const el = document.getElementById('home-toast');
    if (!el || !message) return;
    el.innerText = message;
    el.classList.add('visible');
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      el.classList.remove('visible');
    }, durationMs);
  }

  ensureAuthReady({ timeoutMs = 0 } = {}) {
    if (!this.authReady) {
      this.authReady = this.firebaseClient.init().catch((err) => {
        console.warn('[HomePage] Firebase init warning:', err);
        return { success: false, user: null, error: err?.message };
      });
    }
    if (timeoutMs > 0) {
      return Promise.race([
        this.authReady,
        new Promise((resolve) => window.setTimeout(() => resolve({ timedOut: true }), timeoutMs))
      ]);
    }
    return this.authReady;
  }

  async init() {
    this.cacheDom();
    this.bindAuthModalEvents();
    this.firebaseClient.onAuthChange((_user, _profile, event) => {
      if (event === 'PASSWORD_RECOVERY') {
        this.showNewPasswordView();
        this.showToast('Digite sua nova senha de acesso à Ilha Lua.', 5000);
      }
    });

    const params = new URLSearchParams(location.search);
    const needsImmediateAuth =
      params.get('payment') === 'success' ||
      params.get('login') === '1' ||
      Boolean(history.state?.homeAuthMode);

    if (needsImmediateAuth) {
      this.ensureAuthReady();
    } else if ('requestIdleCallback' in window) {
      window.requestIdleCallback(() => this.ensureAuthReady(), { timeout: 1500 });
    } else {
      window.setTimeout(() => this.ensureAuthReady(), 1200);
    }

    this.bindTriggers();

    if (params.get('payment') === 'success') {
      await this.ensureAuthReady();
      const { user } = this.firebaseClient;
      if (user && !user.isGuest) redirectToGame({ replace: true });
    }
  }

  cacheDom() {
    this.modal = document.getElementById('auth-modal');
    this.closeBtn = document.getElementById('btn-close-auth');
    this.formContainer = document.getElementById('auth-form-container');
    this.confirmationNotice = document.getElementById('auth-confirmation-notice');
    this.paymentContainer = document.getElementById('auth-payment-container');
    this.familyContainer = document.getElementById('auth-family-container');
    this.resetContainer = document.getElementById('auth-reset-container');
    this.newPasswordContainer = document.getElementById('auth-new-password-container');
    this.appliedFamilyCouponState = null;

    this.authTitle = document.getElementById('auth-modal-title');
    this.emailLabel = document.getElementById('auth-email-label');
    this.modeSwitch = document.getElementById('home-auth-switch');
    this.modeSwitchPrompt = document.getElementById('home-auth-switch-prompt');
    this.modeSwitchButton = document.getElementById('btn-switch-auth-mode');
    this.emailInput = document.getElementById('auth-email');
    this.passwordInput = document.getElementById('auth-password');
    this.rememberCheckbox = document.getElementById('auth-remember-credentials');
    this.rememberCheckbox?.addEventListener('change', () => {
      if (!this.rememberCheckbox.checked) {
        try { localStorage.removeItem('kidslearncode_saved_login'); } catch {}
      }
    });
    this.confirmPasswordContainer = document.getElementById('auth-confirm-password-container');
    this.confirmPasswordInput = document.getElementById('auth-confirm-password');
    this.passwordMatchMsg = document.getElementById('auth-password-match-msg');
    this.authFormError = document.getElementById('auth-form-error');
    this.ageContainer = document.getElementById('auth-age-verification-container');
    this.birthdateInput = document.getElementById('auth-birthdate-input');
    this.btnOpenDatePicker = document.getElementById('btn-open-datepicker');
    this.ageCalcBadge = document.getElementById('auth-age-calc-badge');
    this.parentEmailContainer = document.getElementById('auth-parent-email-container');
    this.parentEmailInput = document.getElementById('auth-parent-email');
    this.parentConsentCheckbox = document.getElementById('auth-parent-consent-checkbox');
    this.submitBtn = document.getElementById('btn-submit-auth');
    this.submitBtnLabel = document.getElementById('btn-submit-auth-label');
    this.turnstile = new TurnstileWidget('auth-turnstile-container', { action: 'login' });
  }

  getTurnstileAction(mode = this.mode) {
    if (mode === 'signup') return 'signup';
    if (mode === 'parent') return 'parent_login';
    return 'login';
  }

  bindTriggers() {
    document.querySelectorAll('[data-open-auth]').forEach((btn) => {
      btn.addEventListener('click', (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        this.requestAccess(btn.dataset.openAuth, btn);
      });
    });

    window.addEventListener('popstate', () => {
      const mode = history.state?.homeAuthMode;
      if (mode) this.requestAccess(mode);
      else this.closeAuthModal({ fromHistory: true });
    });

    if (history.state?.homeAuthMode) this.requestAccess(history.state.homeAuthMode);
    else if (new URLSearchParams(location.search).get('login') === '1') this.requestAccess('login');
  }

  async requestAccess(mode, trigger) {
    const entry = history.state;
    if (mode !== 'parent' && mode !== 'family') {
      await this.ensureAuthReady({ timeoutMs: 2500 });
    }
    if (goingToGame || this.modal?.open) return;
    if (!trigger && entry !== history.state) return;

    if (mode === 'family') {
      if (trigger) {
        history.pushState({ ...history.state, homeAuthMode: mode }, '');
        trigger.focus({ preventScroll: true });
      }
      this.openFamilyPackModal();
      return;
    }

    if (mode !== 'parent' && this.firebaseClient._pendingSessionConflict) {
      const activeSession = this.firebaseClient._pendingSessionConflict.profile?.activeSession || null;
      const shouldTakeover = await this._promptSessionTakeover(activeSession);
      if (!shouldTakeover) {
        await this.firebaseClient.cancelSessionTakeover?.();
        return;
      }
      const takeoverRes = await this.firebaseClient.confirmSessionTakeover();
      if (takeoverRes?.success) {
        if (takeoverRes.requiresConfirmation) {
          this.showConfirmationView({
            targetEmail: takeoverRes.confirmTarget || this.firebaseClient.user?.email || '',
            isMinor: Boolean(takeoverRes.isMinor),
            parentEmail: takeoverRes.parentEmail || null
          });
        } else if (takeoverRes.requiresPayment) {
          this.showPaymentView();
        } else {
          redirectToGame();
        }
        return;
      }
      this.showToast(takeoverRes?.error || 'Não foi possível reconectar sua sessão.', 4500);
    }

    const { user, profile } = this.firebaseClient;
    const signedIn = mode !== 'parent' && user && !user.isGuest;
    const needsConfirmation = signedIn && !user.emailVerified && !this.firebaseClient.isAdminUser(user, profile);
    const needsPayment = signedIn && this.firebaseClient.needsPaymentActivation(user, profile);
    if (signedIn && !needsConfirmation && !needsPayment) {
      redirectToGame();
      return;
    }

    if (trigger) {
      history.pushState({ ...history.state, homeAuthMode: mode }, '');
      trigger.focus({ preventScroll: true });
    }
    if (needsConfirmation) {
      this.showConfirmationView({
        targetEmail: user.email,
        isMinor: Boolean(profile?.isMinor),
        parentEmail: profile?.parentEmail || null
      });
    } else if (needsPayment) {
      this.showPaymentView();
    } else {
      this.openAuthModal(mode);
    }
  }

  openAuthModal(targetMode = 'login') {
    if (this.confirmationNotice) this.confirmationNotice.style.display = 'none';
    if (this.paymentContainer) this.paymentContainer.style.display = 'none';
    if (this.familyContainer) this.familyContainer.style.display = 'none';
    if (this.resetContainer) this.resetContainer.style.display = 'none';
    if (this.newPasswordContainer) this.newPasswordContainer.style.display = 'none';
    if (this.formContainer) this.formContainer.style.display = 'flex';

    this.setMode(targetMode);

    if (this.emailInput) this.emailInput.value = '';

    if (this.passwordInput) this.passwordInput.value = '';
    if (this.confirmPasswordInput) this.confirmPasswordInput.value = '';
    if (this.birthdateInput) this.birthdateInput.value = '';
    if (this.ageCalcBadge) this.ageCalcBadge.style.display = 'none';
    this.calculatedAge = null;
    this.calculatedDateStr = '';
    this.showAuthFormError('');

    if (targetMode !== 'signup') {
      this.loadSavedCredentials();
    } else if (this.rememberCheckbox) {
      this.rememberCheckbox.checked = false;
    }

    this.showAuthDialog();
    this.turnstile?.mount(this.getTurnstileAction(targetMode));
    this.emailInput?.focus();
  }

  loadSavedCredentials() {
    try {
      const raw = localStorage.getItem('kidslearncode_saved_login');
      if (!raw) {
        if (this.rememberCheckbox) this.rememberCheckbox.checked = false;
        return;
      }
      const parsed = JSON.parse(decodeURIComponent(escape(atob(raw))));
      if (parsed && typeof parsed.email === 'string') {
        if (this.emailInput) this.emailInput.value = parsed.email;
        if (this.passwordInput && typeof parsed.password === 'string') {
          this.passwordInput.value = parsed.password;
        }
        if (this.rememberCheckbox) this.rememberCheckbox.checked = true;
      }
    } catch {
      if (this.rememberCheckbox) this.rememberCheckbox.checked = false;
    }
  }

  persistSavedCredentials(email, password = '') {
    try {
      if (this.rememberCheckbox?.checked && email) {
        const encoded = btoa(unescape(encodeURIComponent(JSON.stringify({ email, password }))));
        localStorage.setItem('kidslearncode_saved_login', encoded);
      } else {
        localStorage.removeItem('kidslearncode_saved_login');
      }
    } catch {}
  }

  showAuthDialog() {
    if (!this.modal) return;
    if (!this.modal.open) {
      this.modal.showModal();
      const toast = document.getElementById('home-toast');
      if (toast) this.modal.append(toast);
      document.body.style.overflow = 'hidden';
    }
    this.closeBtn?.focus();
  }

  closeAuthModal({ fromHistory = false } = {}) {
    if (!this.modal?.open) return;
    this.modal.close();
    if (!fromHistory && history.state?.homeAuthMode) history.back();
  }

  setMode(mode) {
    this.mode = mode;
    const signingUp = mode === 'signup';
    const parentLogin = mode === 'parent';
    this.authTitle.textContent = parentLogin ? 'Portal dos Pais' : signingUp ? 'Crie sua conta na Ilha Lua' : 'Sua conta na Ilha Lua';
    this.emailLabel.textContent = parentLogin ? 'E-mail do responsável' : 'E-mail';
    this.modeSwitch.hidden = parentLogin;
    this.modeSwitchPrompt.textContent = signingUp ? 'Já tem uma conta?' : 'Primeira vez na Ilha Lua?';
    this.modeSwitchButton.textContent = signingUp ? 'Fazer login' : 'Criar conta';
    this.passwordInput.autocomplete = signingUp ? 'new-password' : 'current-password';
    document.getElementById('auth-login-extras').style.display = signingUp ? 'none' : 'flex';
    this.confirmPasswordContainer.style.display = signingUp ? 'flex' : 'none';
    this.ageContainer.style.display = signingUp ? 'flex' : 'none';
    this.submitBtnLabel.textContent = this.submitLabel;
    if (!signingUp) this.confirmPasswordInput.value = '';
    this.updateAgeVisibility();
    this.updatePasswordMatchFeedback();
    this.showAuthFormError('');
    if (this.modal?.open) {
      this.turnstile?.setAction(this.getTurnstileAction(mode));
    }
  }

  get submitLabel() {
    if (this.mode === 'parent') return 'Entrar no portal';
    return this.mode === 'signup' ? 'Criar conta' : 'Entrar';
  }

  updateAgeVisibility() {
    const isMinor = this.calculatedAge === null || this.calculatedAge < 18;
    if (this.parentEmailContainer) {
      this.parentEmailContainer.style.display = isMinor ? 'flex' : 'none';
    }
  }

  showAuthFormError(msg) {
    if (this.authFormError) {
      if (msg) {
        this.authFormError.innerText = msg;
        this.authFormError.style.display = 'block';
      } else {
        this.authFormError.innerText = '';
        this.authFormError.style.display = 'none';
      }
    }
  }

  updatePasswordMatchFeedback() {
    if (this.mode !== 'signup' || !this.passwordMatchMsg || !this.confirmPasswordInput) {
      if (this.passwordMatchMsg) this.passwordMatchMsg.style.display = 'none';
      return;
    }
    const pass = this.passwordInput?.value || '';
    const confirm = this.confirmPasswordInput.value || '';
    if (!confirm) {
      this.passwordMatchMsg.style.display = 'none';
      this.confirmPasswordInput.style.borderColor = 'var(--animal-border, #c4b89e)';
      return;
    }
    if (pass !== confirm) {
      this.passwordMatchMsg.style.display = 'block';
      this.passwordMatchMsg.style.background = '#fee2e2';
      this.passwordMatchMsg.style.color = '#991b1b';
      this.passwordMatchMsg.style.border = '1.5px solid #f87171';
      this.passwordMatchMsg.innerText = 'As senhas digitadas não coincidem.';
      this.confirmPasswordInput.style.borderColor = '#ef4444';
    } else {
      this.passwordMatchMsg.style.display = 'block';
      this.passwordMatchMsg.style.background = '#e6f9f6';
      this.passwordMatchMsg.style.color = '#0f8e83';
      this.passwordMatchMsg.style.border = '1.5px solid #19c8b9';
      this.passwordMatchMsg.innerText = 'As senhas coincidem!';
      this.confirmPasswordInput.style.borderColor = '#19c8b9';
    }
  }

  openFamilyPackModal() {
    this.mode = 'family';
    if (this.authTitle) this.authTitle.textContent = 'Assinatura Família — 4 Acessos';
    if (this.formContainer) this.formContainer.style.display = 'none';
    if (this.confirmationNotice) this.confirmationNotice.style.display = 'none';
    if (this.paymentContainer) this.paymentContainer.style.display = 'none';
    if (this.resetContainer) this.resetContainer.style.display = 'none';
    if (this.newPasswordContainer) this.newPasswordContainer.style.display = 'none';
    if (this.familyContainer) this.familyContainer.style.display = 'flex';

    this.appliedFamilyCouponState = null;
    const priceEl = document.getElementById('family-payment-price');
    const submitLabelEl = document.getElementById('label-submit-family-pack');
    const couponFeedback = document.getElementById('family-coupon-feedback');
    const errEl = document.getElementById('family-form-error');
    if (priceEl) priceEl.innerText = 'R$ 49,90/mês';
    if (submitLabelEl) submitLabelEl.innerText = 'Pagar Assinatura Família (R$ 49,90/mês via Pix)';
    if (couponFeedback) couponFeedback.style.display = 'none';
    if (errEl) errEl.style.display = 'none';

    const currentUser = firebaseAuth.currentUser;
    const buyerEmailEl = document.getElementById('family-buyer-email');
    if (buyerEmailEl && currentUser?.email && !buyerEmailEl.value) {
      buyerEmailEl.value = currentUser.email;
    }

    this.showAuthDialog();
    buyerEmailEl?.focus();
  }

  showConfirmationView({ targetEmail = '', isMinor = false, parentEmail = null } = {}) {
    if (this.formContainer) this.formContainer.style.display = 'none';
    if (this.familyContainer) this.familyContainer.style.display = 'none';
    if (this.resetContainer) this.resetContainer.style.display = 'none';
    if (this.newPasswordContainer) this.newPasswordContainer.style.display = 'none';
    if (this.paymentContainer) this.paymentContainer.style.display = 'none';
    if (this.confirmationNotice) this.confirmationNotice.style.display = 'flex';

    const cleanParent = parentEmail ? String(parentEmail).trim().toLowerCase() : null;
    const routedToParent = Boolean(cleanParent && (isMinor || cleanParent));
    const displayTarget = routedToParent ? cleanParent : (targetEmail || 'seu e-mail');

    const titleEl = document.getElementById('auth-confirm-title');
    const badgeEl = document.getElementById('auth-confirm-target-badge');
    const targetTextEl = document.getElementById('auth-confirm-target-text');
    const msgEl = document.getElementById('auth-confirm-message');
    const instEl = document.getElementById('auth-confirm-instruction');
    const labelCheck = document.getElementById('label-confirm-check');
    const btnResend = document.getElementById('btn-confirm-resend');
    const parentBox = document.getElementById('auth-parent-invite-box');
    const parentText = document.getElementById('auth-parent-invite-text');

    if (titleEl) titleEl.innerText = routedToParent ? 'Autorização do Responsável' : 'Confirmação de E-mail';
    if (badgeEl && targetTextEl) {
      badgeEl.style.display = 'inline-flex';
      targetTextEl.innerText = routedToParent ? `${displayTarget} (responsável)` : displayTarget;
    }
    if (msgEl) {
      msgEl.innerText = routedToParent
        ? 'Peça ao responsável para abrir o link enviado e concluir a autorização no Portal dos Pais.'
        : 'Abra sua caixa de entrada e clique no link enviado para ativar sua conta.';
    }
    if (instEl) {
      instEl.innerText = 'Depois de confirmar, clique no botão abaixo para entrar na Ilha Lua.';
    }
    if (labelCheck) {
      labelCheck.innerText = routedToParent ? 'O responsável já confirmou' : 'Já confirmei meu e-mail';
    }
    if (btnResend) {
      btnResend.innerText = routedToParent ? 'Reenviar para o responsável' : 'Reenviar link de confirmação';
    }
    if (parentBox && parentText) {
      if (routedToParent) {
        parentBox.style.display = 'block';
        parentText.innerText = 'ECA (Lei 8.069/90): Para menores de 18 anos, a autorização é enviada ao e-mail do responsável.';
      } else {
        parentBox.style.display = 'none';
      }
    }

    this.showAuthDialog();
  }

  showPaymentView() {
    if (this.formContainer) this.formContainer.style.display = 'none';
    if (this.resetContainer) this.resetContainer.style.display = 'none';
    if (this.newPasswordContainer) this.newPasswordContainer.style.display = 'none';
    if (this.confirmationNotice) this.confirmationNotice.style.display = 'none';

    const subInfo = this.firebaseClient?.getSubscriptionInfo?.();
    const isMinor = this.firebaseClient?.isMinorUser?.() === true;
    const isExpired = Boolean(subInfo?.expired);
    const parentEmail = String(this.firebaseClient?.profile?.parentEmail || '').trim().toLowerCase();

    const payTitleEl = document.getElementById('auth-payment-title');
    const payDescEl = document.getElementById('auth-payment-desc');
    const minorNoticeEl = document.getElementById('auth-payment-minor-notice');
    const minorTextEl = document.getElementById('auth-payment-minor-text');
    const priceBoxEl = document.getElementById('auth-payment-price-box');
    const payBtnEl = document.getElementById('btn-pay-pix');
    const payLabelEl = document.getElementById('label-pay-pix');

    if (isExpired) {
      if (payTitleEl) payTitleEl.innerText = 'Sua assinatura de 30 dias expirou';
      if (isMinor) {
        if (payDescEl) {
          payDescEl.innerText = 'Seu progresso, dragões e ilha estão salvos com segurança! Para continuar jogando, peça ao seu responsável para renovar a assinatura.';
        }
        if (minorNoticeEl) minorNoticeEl.style.display = 'flex';
        if (minorTextEl) {
          minorTextEl.innerText = parentEmail
            ? `O responsável (${parentEmail}) pode renovar a assinatura em segundos pelo Portal dos Pais.`
            : 'Seu responsável pode renovar a assinatura em poucos segundos pelo Portal dos Pais.';
        }
        if (priceBoxEl) priceBoxEl.style.display = 'none';
        if (payBtnEl) payBtnEl.style.display = 'none';
      } else {
        if (payDescEl) {
          payDescEl.innerText = 'Seu progresso, dragões e ilha estão salvos com segurança! Renove sua assinatura mensal via Pix para continuar sua aventura.';
        }
        if (minorNoticeEl) minorNoticeEl.style.display = 'none';
        if (priceBoxEl) priceBoxEl.style.display = 'flex';
        if (payBtnEl) payBtnEl.style.display = 'flex';
        if (payLabelEl) payLabelEl.innerText = 'Renovar Assinatura via Pix (R$ 15,90)';
      }
    } else {
      if (payTitleEl) payTitleEl.innerText = 'Ativar Assinatura Individual';
      if (payDescEl) {
        payDescEl.innerText = 'Conclua a assinatura mensal via Pix (AbacatePay) para liberar o acesso completo. Se tiver cupom de desconto, aplique direto na tela do Pix.';
      }
      if (minorNoticeEl) minorNoticeEl.style.display = 'none';
      if (priceBoxEl) priceBoxEl.style.display = 'flex';
      if (payBtnEl) payBtnEl.style.display = 'flex';
      if (payLabelEl) payLabelEl.innerText = 'Pagar com Pix (AbacatePay)';
    }

    if (this.paymentContainer) this.paymentContainer.style.display = 'flex';
    this.showAuthDialog();
  }

  showNewPasswordView() {
    if (this.formContainer) this.formContainer.style.display = 'none';
    if (this.resetContainer) this.resetContainer.style.display = 'none';
    if (this.confirmationNotice) this.confirmationNotice.style.display = 'none';
    if (this.paymentContainer) this.paymentContainer.style.display = 'none';
    if (this.newPasswordContainer) this.newPasswordContainer.style.display = 'flex';
    this.showAuthDialog();
  }

  bindAuthModalEvents() {
    this.closeBtn?.addEventListener('click', () => this.closeAuthModal());
    this.modal?.addEventListener('click', (e) => {
      if (e.target === this.modal) this.closeAuthModal();
    });
    this.modal?.addEventListener('cancel', (event) => {
      event.preventDefault();
      this.closeAuthModal();
    });
    this.modal?.addEventListener('close', () => {
      if (this.modal.open) return;
      document.body.style.overflow = '';
      document.body.append(document.getElementById('home-toast'));
    });

    this.modeSwitchButton.addEventListener('click', () => {
      if (this.submitBtn.disabled) return;
      const mode = this.mode === 'signup' ? 'login' : 'signup';
      if (history.state?.homeAuthMode) {
        history.replaceState({ ...history.state, homeAuthMode: mode }, '');
      }
      this.passwordInput.value = '';
      this.setMode(mode);
      this.emailInput.focus();
    });

    this.passwordInput?.addEventListener('input', () => this.updatePasswordMatchFeedback());
    this.confirmPasswordInput?.addEventListener('input', () => this.updatePasswordMatchFeedback());

    // Toggle password visibility
    const togglePass = document.getElementById('btn-toggle-auth-password');
    const eyeOpen = document.getElementById('icon-eye-open-password');
    const eyeOff = document.getElementById('icon-eye-off-password');
    togglePass?.addEventListener('click', () => {
      if (!this.passwordInput) return;
      const hidden = this.passwordInput.type === 'password';
      this.passwordInput.type = hidden ? 'text' : 'password';
      if (eyeOpen) eyeOpen.style.display = hidden ? 'none' : 'block';
      if (eyeOff) eyeOff.style.display = hidden ? 'block' : 'none';
    });

    const toggleConfirm = document.getElementById('btn-toggle-auth-confirm-password');
    const eyeOpenC = document.getElementById('icon-eye-open-confirm');
    const eyeOffC = document.getElementById('icon-eye-off-confirm');
    toggleConfirm?.addEventListener('click', () => {
      if (!this.confirmPasswordInput) return;
      const hidden = this.confirmPasswordInput.type === 'password';
      this.confirmPasswordInput.type = hidden ? 'text' : 'password';
      if (eyeOpenC) eyeOpenC.style.display = hidden ? 'none' : 'block';
      if (eyeOffC) eyeOffC.style.display = hidden ? 'block' : 'none';
    });

    // DatePicker ECA
    if (this.birthdateInput && this.btnOpenDatePicker) {
      new AnimalIslandDatePicker({
        inputElement: this.birthdateInput,
        triggerButton: this.btnOpenDatePicker,
        onDateChange: ({ isValid, age, dateStr }) => {
          if (isValid && age !== null && age >= 0 && age <= 120) {
            this.calculatedAge = age;
            this.calculatedDateStr = dateStr;
            if (this.ageCalcBadge) {
              this.ageCalcBadge.innerText = `${age} ${age === 1 ? 'ano' : 'anos'}`;
              this.ageCalcBadge.style.display = 'inline-block';
            }
          } else {
            this.calculatedAge = null;
            this.calculatedDateStr = '';
            if (this.ageCalcBadge) this.ageCalcBadge.style.display = 'none';
          }
          this.updateAgeVisibility();
        }
      });
    }

    // Submit Login / Signup
    this.formContainer?.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (this.submitBtn.disabled) return;
      this.showAuthFormError('');
      const email = this.emailInput?.value.trim() || '';
      const password = this.passwordInput?.value || '';
      const confirmPass = this.confirmPasswordInput?.value || '';

      if (!email || !this.emailInput.validity.valid) {
        this.showAuthFormError('Digite um e-mail válido, como nome@exemplo.com.');
        this.emailInput.focus();
        return;
      }
      if (!password) {
        this.showAuthFormError('Digite sua senha.');
        this.passwordInput.focus();
        return;
      }

      let extraData = {};
      if (this.mode === 'signup') {
        if (password.length < 6) {
          this.showAuthFormError('Use pelo menos 6 caracteres na senha.');
          this.passwordInput.focus();
          return;
        }
        if (password !== confirmPass) {
          this.updatePasswordMatchFeedback();
          this.showAuthFormError('Digite a mesma senha nos dois campos.');
          this.confirmPasswordInput.focus();
          return;
        }
        if (this.calculatedAge === null || this.calculatedAge < 4 || this.calculatedAge > 120) {
          this.showAuthFormError('Digite sua data de nascimento no formato dia/mês/ano.');
          this.birthdateInput.focus();
          return;
        }
        const isMinor = this.calculatedAge < 18;
        let parentEmail = '';
        let parentConsent = false;
        if (isMinor) {
          parentEmail = this.parentEmailInput?.value.trim() || '';
          if (parentEmail.length < 6 || !parentEmail.includes('@') || !parentEmail.includes('.')) {
            this.showAuthFormError('Digite um e-mail válido do responsável.');
            this.parentEmailInput.focus();
            return;
          }
          if (parentEmail.toLowerCase() === email.toLowerCase()) {
            this.showAuthFormError('O e-mail do responsável deve ser diferente do e-mail da criança.');
            this.parentEmailInput.focus();
            return;
          }
          parentConsent = Boolean(this.parentConsentCheckbox?.checked);
          if (!parentConsent) {
            this.showAuthFormError('Peça ao responsável para marcar a autorização.');
            this.parentConsentCheckbox.focus();
            return;
          }
        }
        extraData = {
          age: this.calculatedAge,
          birthDate: this.calculatedDateStr,
          isOver18: !isMinor,
          parentEmail: isMinor ? parentEmail : null,
          parentConsent
        };
      }

      this.submitBtn.disabled = true;
      if (this.submitBtnLabel) this.submitBtnLabel.innerText = 'Verificando…';

      const captchaAction = this.getTurnstileAction(this.mode);
      const captchaCheck = await this.turnstile.verify(captchaAction);
      if (!captchaCheck.success) {
        this.submitBtn.disabled = false;
        this.submitBtnLabel.textContent = this.submitLabel;
        this.showAuthFormError(captchaCheck.error || 'Confirme a verificação de segurança.');
        return;
      }

      if (this.submitBtnLabel) this.submitBtnLabel.innerText = 'Conectando…';

      if (this.mode === 'parent') {
        const entry = history.state;
        try {
          await signInWithEmailAndPassword(firebaseAuth, email.toLowerCase(), password);
          this.persistSavedCredentials(email, password);
          if (this.modal.open && this.mode === 'parent' && history.state === entry) {
            await window.pageTransition(() => {}, '/parent-portal.html');
          }
        } catch (error) {
          this.turnstile?.reset();
          if (this.modal.open && this.mode === 'parent' && history.state === entry) {
            this.showAuthFormError(translateFirebaseAuthError(error));
          }
        } finally {
          this.submitBtn.disabled = false;
          this.submitBtnLabel.textContent = this.submitLabel;
        }
        return;
      }

      const res = this.mode === 'signup'
        ? await this.firebaseClient.signUp(email, password, 'Aventureiro', extraData)
        : await this.firebaseClient.signIn(email, password);

      this.submitBtn.disabled = false;
      this.submitBtnLabel.textContent = this.submitLabel;

      if (res.sessionConflict) {
        const shouldTakeover = await this._promptSessionTakeover(res.activeSession);
        if (!shouldTakeover) {
          await this.firebaseClient.cancelSessionTakeover?.();
          return;
        }
        this.submitBtn.disabled = true;
        this.submitBtnLabel.textContent = 'Conectando...';
        const takeoverRes = await this.firebaseClient.confirmSessionTakeover();
        this.submitBtn.disabled = false;
        this.submitBtnLabel.textContent = this.submitLabel;
        if (takeoverRes.success) {
          if (this.mode !== 'signup') {
            this.persistSavedCredentials(email, password);
          }
          if (takeoverRes.requiresConfirmation) {
            this.showConfirmationView({
              targetEmail: takeoverRes.confirmTarget || email,
              isMinor: Boolean(takeoverRes.isMinor),
              parentEmail: takeoverRes.parentEmail || null
            });
            this.showToast(takeoverRes.message || 'Confirme seu e-mail para continuar.', 5500);
          } else if (takeoverRes.requiresPayment) {
            this.showPaymentView();
          } else {
            redirectToGame();
          }
        } else {
          this.showAuthFormError(takeoverRes.error || 'Falha ao assumir a sessão.');
        }
        return;
      }

      if (res.success) {
        if (this.mode !== 'signup') {
          this.persistSavedCredentials(email, password);
        }
        if (res.requiresConfirmation) {
          this.showConfirmationView({
            targetEmail: res.confirmTarget || email,
            isMinor: Boolean(res.isMinor),
            parentEmail: res.parentEmail || null
          });
          this.showToast(res.message || 'Confirme seu e-mail para continuar.', 5500);
        } else if (res.requiresPayment) {
          this.showPaymentView();
        } else {
          redirectToGame();
        }
      } else {
        this.turnstile?.reset();
        this.showAuthFormError(res.error || 'Falha ao autenticar.');
      }
    });

    // Confirmation check & resend
    const btnConfirmCheck = document.getElementById('btn-confirm-check');
    const labelConfirmCheck = document.getElementById('label-confirm-check');
    btnConfirmCheck?.addEventListener('click', async () => {
      const isParentRouted = Boolean(this.firebaseClient?.profile?.parentEmail);
      btnConfirmCheck.disabled = true;
      if (labelConfirmCheck) labelConfirmCheck.innerText = 'Verificando...';
      const check = await this.firebaseClient.checkEmailVerification();
      btnConfirmCheck.disabled = false;
      if (labelConfirmCheck) {
        labelConfirmCheck.innerText = isParentRouted ? 'O responsável já confirmou' : 'Já confirmei meu e-mail';
      }
      if (check.verified) {
        if (check.requiresPayment) {
          this.showToast('E-mail confirmado! Ative seu Passaporte.', 4500);
          this.showPaymentView();
        } else {
          redirectToGame();
        }
      } else {
        this.showToast(check.error || 'Confirmação ainda não detectada. Verifique sua caixa de entrada.', 5000);
      }
    });

    const btnConfirmResend = document.getElementById('btn-confirm-resend');
    btnConfirmResend?.addEventListener('click', async () => {
      const now = Date.now();
      if (now < this.resendCooldownUntil) {
        this.showToast(`Aguarde ${Math.ceil((this.resendCooldownUntil - now) / 1000)}s para reenviar.`);
        return;
      }
      btnConfirmResend.disabled = true;
      const res = await this.firebaseClient.resendVerificationEmail();
      btnConfirmResend.disabled = false;
      if (res.success) {
        this.resendCooldownUntil = Date.now() + 30000;
        this.showToast(res.message || 'Link reenviado com sucesso!');
      } else {
        this.showToast(res.error || 'Não foi possível reenviar o link.');
      }
    });

    document.getElementById('btn-confirm-back')?.addEventListener('click', () => {
      if (this.confirmationNotice) this.confirmationNotice.style.display = 'none';
      if (this.formContainer) this.formContainer.style.display = 'flex';
    });

    // Forgot Password
    document.getElementById('btn-forgot-password')?.addEventListener('click', () => {
      if (this.formContainer) this.formContainer.style.display = 'none';
      if (this.resetContainer) {
        this.resetContainer.style.display = 'flex';
        const resetEmail = document.getElementById('auth-reset-email');
        if (resetEmail && this.emailInput?.value) resetEmail.value = this.emailInput.value;
        resetEmail?.focus();
      }
    });

    document.getElementById('btn-back-from-reset')?.addEventListener('click', () => {
      if (this.resetContainer) this.resetContainer.style.display = 'none';
      if (this.formContainer) this.formContainer.style.display = 'flex';
    });

    const submitResetBtn = document.getElementById('btn-submit-reset');
    submitResetBtn?.addEventListener('click', async () => {
      const resetEmail = document.getElementById('auth-reset-email')?.value.trim() || '';
      const statusBox = document.getElementById('auth-reset-status-box');
      if (!resetEmail || !resetEmail.includes('@')) {
        this.showToast('Informe um e-mail válido.');
        return;
      }
      submitResetBtn.disabled = true;
      const res = await this.firebaseClient.resetPassword(resetEmail);
      submitResetBtn.disabled = false;
      if (statusBox) {
        statusBox.style.display = 'block';
        statusBox.style.background = res.success ? '#e6f9f6' : '#fee2e2';
        statusBox.style.color = res.success ? '#0f8e83' : '#991b1b';
        statusBox.style.border = res.success ? '1px solid #19c8b9' : '1px solid #f87171';
        statusBox.innerText = res.success
          ? `Link de recuperação enviado para ${resetEmail}.`
          : (res.error || 'Erro ao enviar link.');
      }
    });

    // Payment & Coupon
    const btnApplyCoupon = document.getElementById('btn-apply-coupon');
    const couponInput = document.getElementById('auth-coupon-input');
    const couponFeedback = document.getElementById('auth-coupon-feedback');
    const paymentPriceEl = document.getElementById('auth-payment-price');
    const btnPayPix = document.getElementById('btn-pay-pix');
    const labelPayPix = document.getElementById('label-pay-pix');

    btnApplyCoupon?.addEventListener('click', async () => {
      const code = (couponInput?.value || '').trim();
      if (!code) {
        this.showToast('Digite um código de cupom.');
        return;
      }
      btnApplyCoupon.disabled = true;
      const res = await this.firebaseClient.validateCoupon(code);
      btnApplyCoupon.disabled = false;
      if (res.success && res.valid) {
        this.appliedCouponState = res;
        const formatted = res.isFree
          ? 'GRÁTIS (100% OFF)'
          : `R$ ${(res.finalPriceCents / 100).toFixed(2).replace('.', ',')}`;
        if (paymentPriceEl) paymentPriceEl.innerText = formatted;
        if (labelPayPix) {
          labelPayPix.innerText = res.isFree ? 'Ativar Acesso Gratuito' : `Pagar ${formatted} via Pix`;
        }
        if (couponFeedback) {
          couponFeedback.style.display = 'block';
          couponFeedback.style.background = '#e6f9f6';
          couponFeedback.style.color = '#0f8e83';
          couponFeedback.style.border = '1px solid #19c8b9';
          couponFeedback.innerText = res.isFree
            ? `Cupom ${res.code} aplicado! Acesso gratuito liberado.`
            : `Cupom ${res.code} aplicado (${res.discountPercent}% OFF).`;
        }
      } else {
        this.appliedCouponState = null;
        if (paymentPriceEl) paymentPriceEl.innerText = 'R$ 15,90/mês';
        if (labelPayPix) labelPayPix.innerText = 'Pagar com Pix (AbacatePay)';
        if (couponFeedback) {
          couponFeedback.style.display = 'block';
          couponFeedback.style.background = '#fee2e2';
          couponFeedback.style.color = '#991b1b';
          couponFeedback.style.border = '1px solid #f87171';
          couponFeedback.innerText = res.error || 'Cupom inválido ou expirado.';
        }
      }
    });

    btnPayPix?.addEventListener('click', async () => {
      btnPayPix.disabled = true;
      const couponCode = this.appliedCouponState?.code || (couponInput?.value || '').trim();
      const res = await this.firebaseClient.startAbacatePayCheckout(couponCode);
      btnPayPix.disabled = false;
      if (res.success) {
        if (res.isFree || res.paid) {
          redirectToGame();
        } else if (res.checkoutUrl) {
          window.location.href = res.checkoutUrl;
        }
      } else {
        this.showToast(res.error || 'Erro ao iniciar pagamento Pix.');
      }
    });

    document.getElementById('btn-payment-signout')?.addEventListener('click', async () => {
      await this.firebaseClient.signOut();
      this.closeAuthModal();
      this.showToast('Você saiu da conta.');
    });

    // Assinatura Família: cupom e checkout dos 4 e-mails
    const btnApplyFamilyCoupon = document.getElementById('btn-apply-family-coupon');
    const familyCouponInput = document.getElementById('family-coupon-input');
    const familyCouponFeedback = document.getElementById('family-coupon-feedback');
    const familyPriceEl = document.getElementById('family-payment-price');
    const familySubmitLabel = document.getElementById('label-submit-family-pack');
    const familySubmitBtn = document.getElementById('btn-submit-family-pack');
    const familyErrorEl = document.getElementById('family-form-error');

    const showFamilyErr = (msg) => {
      if (!familyErrorEl) return;
      familyErrorEl.innerText = msg || '';
      familyErrorEl.style.display = msg ? 'block' : 'none';
    };

    btnApplyFamilyCoupon?.addEventListener('click', async () => {
      const code = (familyCouponInput?.value || '').trim();
      if (!code) {
        this.showToast('Digite um código de cupom.');
        return;
      }
      btnApplyFamilyCoupon.disabled = true;
      const res = await this.firebaseClient.validateCoupon(code, 'family');
      btnApplyFamilyCoupon.disabled = false;
      if (res.success && res.valid) {
        this.appliedFamilyCouponState = res;
        const formatted = res.isFree
          ? 'GRÁTIS (100% OFF)'
          : `R$ ${(res.finalPriceCents / 100).toFixed(2).replace('.', ',')}/mês`;
        if (familyPriceEl) familyPriceEl.innerText = formatted;
        if (familySubmitLabel) {
          familySubmitLabel.innerText = res.isFree
            ? 'Ativar Assinatura Família Gratuita'
            : `Pagar Assinatura Família (${formatted} via Pix)`;
        }
        if (familyCouponFeedback) {
          familyCouponFeedback.style.display = 'block';
          familyCouponFeedback.style.background = '#e6f9f6';
          familyCouponFeedback.style.color = '#0f8e83';
          familyCouponFeedback.style.border = '1px solid #19c8b9';
          familyCouponFeedback.innerText = res.isFree
            ? `Cupom ${res.code} aplicado! Assinatura Família liberada gratuitamente.`
            : `Cupom ${res.code} aplicado (${res.discountPercent}% OFF).`;
        }
      } else {
        this.appliedFamilyCouponState = null;
        if (familyPriceEl) familyPriceEl.innerText = 'R$ 49,90/mês';
        if (familySubmitLabel) familySubmitLabel.innerText = 'Pagar Assinatura Família (R$ 49,90/mês via Pix)';
        if (familyCouponFeedback) {
          familyCouponFeedback.style.display = 'block';
          familyCouponFeedback.style.background = '#fee2e2';
          familyCouponFeedback.style.color = '#991b1b';
          familyCouponFeedback.style.border = '1px solid #f87171';
          familyCouponFeedback.innerText = res.error || 'Cupom inválido ou expirado.';
        }
      }
    });

    this.familyContainer?.addEventListener('submit', async (event) => {
      event.preventDefault();
      showFamilyErr('');
      const buyerEmail = (document.getElementById('family-buyer-email')?.value || '').trim().toLowerCase();
      const buyerPass = (document.getElementById('family-buyer-password')?.value || '').trim();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!emailRegex.test(buyerEmail)) {
        showFamilyErr('Digite um e-mail válido para o responsável/comprador.');
        return;
      }
      if (!firebaseAuth.currentUser && buyerPass.length < 6) {
        showFamilyErr('Digite uma senha de pelo menos 6 caracteres para sua conta de responsável.');
        return;
      }

      const rawEmails = [1, 2, 3, 4]
        .map((n) => (document.getElementById(`family-child-email-${n}`)?.value || '').trim().toLowerCase())
        .filter(Boolean);

      if (rawEmails.length === 0) {
        showFamilyErr('Informe pelo menos 1 e-mail de filho ou amigo para liberar o acesso.');
        return;
      }
      const invalidEmail = rawEmails.find((em) => !emailRegex.test(em));
      if (invalidEmail) {
        showFamilyErr(`O e-mail "${invalidEmail}" parece inválido. Verifique e tente novamente.`);
        return;
      }
      const uniqueEmails = Array.from(new Set(rawEmails));
      if (uniqueEmails.length !== rawEmails.length) {
        showFamilyErr('Remova e-mails repetidos na lista dos 4 acessos.');
        return;
      }

      if (familySubmitBtn) familySubmitBtn.disabled = true;
      if (familySubmitLabel) familySubmitLabel.innerText = 'Preparando Assinatura Família...';

      try {
        // Autentica ou cria a conta do responsável no Firebase Auth
        const signedEmail = (firebaseAuth.currentUser?.email || '').toLowerCase();
        if (!firebaseAuth.currentUser || signedEmail !== buyerEmail) {
          try {
            await signInWithEmailAndPassword(firebaseAuth, buyerEmail, buyerPass);
          } catch (authErr) {
            if (authErr?.code === 'auth/user-not-found' || authErr?.code === 'auth/invalid-credential') {
              try {
                await createUserWithEmailAndPassword(firebaseAuth, buyerEmail, buyerPass);
              } catch (createErr) {
                throw new Error(translateFirebaseAuthError(createErr));
              }
            } else {
              throw new Error(translateFirebaseAuthError(authErr));
            }
          }
        }

        const couponCode = this.appliedFamilyCouponState?.code || (familyCouponInput?.value || '').trim();
        const res = await this.firebaseClient.startAbacatePayCheckout(couponCode, {
          planType: 'family',
          familyEmails: uniqueEmails
        });

        if (!res.success) {
          throw new Error(res.error || 'Erro ao iniciar pagamento Pix da Assinatura Família.');
        }

        if (res.isFree || res.paid) {
          this.showToast(`Assinatura Família ativada para ${uniqueEmails.length} conta(s)! Redirecionando para o Portal da Família...`, 4500);
          window.setTimeout(() => {
            window.location.href = '/parent-portal.html?payment=family_success';
          }, 900);
        } else if (res.checkoutUrl || res.url) {
          window.location.href = res.checkoutUrl || res.url;
        }
      } catch (err) {
        showFamilyErr(err?.message || 'Não foi possível concluir a Assinatura Família.');
      } finally {
        if (familySubmitBtn) familySubmitBtn.disabled = false;
        if (familySubmitLabel && !this.appliedFamilyCouponState?.isFree) {
          const priceText = familyPriceEl?.innerText || 'R$ 49,90/mês';
          familySubmitLabel.innerText = `Pagar Assinatura Família (${priceText} via Pix)`;
        }
      }
    });
  }

  _promptSessionTakeover(activeSession = null) {
    return new Promise((resolve) => {
      const existing = document.getElementById('home-session-conflict-modal');
      if (existing) existing.remove();

      const deviceLabel = activeSession?.platform
        ? ` (${activeSession.platform})`
        : (activeSession?.deviceType === 'mobile' ? ' (Mobile)' : '');

      const overlay = document.createElement('dialog');
      overlay.id = 'home-session-conflict-modal';
      overlay.setAttribute('role', 'alertdialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.style.cssText = 'position:fixed;inset:0;margin:0;padding:16px;border:0;width:100vw;height:100dvh;max-width:none;max-height:none;z-index:100050;background:rgba(40,28,14,0.68);display:flex;align-items:center;justify-content:center;font-family:Nunito,Outfit,sans-serif;box-sizing:border-box;';

      overlay.innerHTML = `
        <div style="width:min(410px,92vw);background:#fdfbf7;border:3px solid #7a583e;border-radius:22px;box-shadow:0 8px 0 0 #5c3c26;overflow:hidden;text-align:center;">
          <div style="padding:12px 16px;background:#19c8b9;border-bottom:3px solid #0f8e83;color:#fdfbf7;display:flex;align-items:center;justify-content:center;gap:8px;font-weight:900;font-size:0.95rem;">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
              <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
              <line x1="8" y1="21" x2="16" y2="21"></line>
              <line x1="12" y1="17" x2="12" y2="21"></line>
            </svg>
            <span>Conta Ativa em Outro Aparelho</span>
          </div>
          <div style="padding:20px;display:flex;flex-direction:column;gap:16px;">
            <p style="margin:0;font-size:0.92rem;font-weight:700;color:#794f27;line-height:1.5;">
              Sua conta está ativa em outro aparelho${deviceLabel}. Deseja desconectar o aparelho anterior e continuar aqui?
            </p>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <button type="button" id="btn-home-session-cancel" style="flex:1 1 110px;padding:10px 14px;border-radius:50px;border:2px solid #c4b89e;background:#f7f3df;color:#794f27;font-family:Nunito,Outfit,sans-serif;font-weight:800;font-size:0.86rem;box-shadow:0 3px 0 0 #a8997d;cursor:pointer;">
                Cancelar
              </button>
              <button type="button" id="btn-home-session-confirm" style="flex:1.4 1 170px;padding:10px 14px;border-radius:50px;border:2px solid #0f8e83;background:#19c8b9;color:#fdfbf7;font-family:Nunito,Outfit,sans-serif;font-weight:800;font-size:0.86rem;box-shadow:0 4px 0 0 #0b6e66;cursor:pointer;">
                Desconectar anterior e entrar
              </button>
            </div>
          </div>
        </div>
      `;

      let resolved = false;
      const cleanup = (accepted) => {
        if (resolved) return;
        resolved = true;
        try { if (overlay.open) overlay.close(); } catch (_) {}
        overlay.remove();
        resolve(accepted);
      };

      overlay.addEventListener('cancel', (e) => {
        e.preventDefault();
        cleanup(false);
      });
      overlay.querySelector('#btn-home-session-cancel')?.addEventListener('click', () => cleanup(false));
      overlay.querySelector('#btn-home-session-confirm')?.addEventListener('click', () => cleanup(true));
      document.body.appendChild(overlay);
      if (typeof overlay.showModal === 'function') {
        overlay.showModal();
      }
    });
  }
}

function initHomeWhatsAppFab() {
  const fab = document.getElementById('home-whatsapp-fab');
  const planos = document.getElementById('planos');
  const faq = document.getElementById('faq');
  const footer = document.querySelector('.home-footer');
  if (!fab || (!planos && !faq)) return;

  const isSectionVisible = (el) => {
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    return rect.top <= window.innerHeight * 0.85 && rect.bottom >= window.innerHeight * 0.15;
  };

  const updateVisibility = () => {
    const inTargetSections = isSectionVisible(planos) || isSectionVisible(faq);
    const footerInView = footer ? footer.getBoundingClientRect().top < window.innerHeight - 40 : false;
    fab.classList.toggle('is-visible', inTargetSections && !footerInView);
  };

  updateVisibility();
  window.addEventListener('scroll', updateVisibility, { passive: true });
  window.addEventListener('resize', updateVisibility, { passive: true });
}

function initHomeMobileMenu() {
  const header = document.querySelector('.home-header');
  const toggleBtn = document.getElementById('btn-home-menu-toggle');
  const menu = document.getElementById('home-header-menu');
  if (!header || !toggleBtn || !menu) return;

  const setOpen = (open) => {
    header.classList.toggle('is-menu-open', open);
    toggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggleBtn.setAttribute('aria-label', open ? 'Fechar menu de navegação' : 'Abrir menu de navegação');
  };

  toggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setOpen(!header.classList.contains('is-menu-open'));
  });

  menu.querySelectorAll('a, button').forEach((item) => {
    item.addEventListener('click', () => setOpen(false));
  });

  document.addEventListener('click', (e) => {
    if (!header.classList.contains('is-menu-open')) return;
    if (!header.contains(e.target)) {
      setOpen(false);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && header.classList.contains('is-menu-open')) {
      setOpen(false);
      toggleBtn.focus();
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 768 && header.classList.contains('is-menu-open')) {
      setOpen(false);
    }
  }, { passive: true });
}

function bootHomePage() {
  const controller = new HomePageController();
  controller.init();
  initHomeWhatsAppFab();
  initHomeMobileMenu();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootHomePage);
} else {
  bootHomePage();
}
