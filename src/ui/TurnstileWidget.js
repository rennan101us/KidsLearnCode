/**
 * Reusable Cloudflare Turnstile controller for KidsLearnCode (Takuna).
 * - Loads Turnstile script lazily once (explicit render mode).
 * - Fetches public siteKey from GET /api/verify-captcha.
 * - Validates tokens server-side via POST /api/verify-captcha before Firebase Auth.
 * - Fail-closed in production; supports local static-server bypass on localhost/127.0.0.1.
 * - Styled in Animal Island UI (warm parchment, earth-brown, zero emojis).
 */

const TURNSTILE_SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const CLOUDFLARE_TEST_SITEKEY = '1x00000000000000000000AA';
const STYLE_ELEMENT_ID = 'klc-turnstile-styles';

let cachedConfigPromise = null;
let cachedScriptPromise = null;

function isLocalhost() {
  if (typeof window === 'undefined') return false;
  const host = String(window.location?.hostname || '').toLowerCase();
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

function ensureStyles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ELEMENT_ID)) return;

  const style = document.createElement('style');
  style.id = STYLE_ELEMENT_ID;
  style.textContent = `
    .klc-turnstile-wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      margin: 12px 0 10px;
      padding: 10px 12px;
      background: #fdfbf7;
      border: 2px solid #d8ccb4;
      border-radius: 16px;
      box-sizing: border-box;
      width: 100%;
    }
    .klc-turnstile-header {
      display: flex;
      align-items: center;
      gap: 6px;
      width: 100%;
      justify-content: center;
      font-family: 'Nunito', 'Outfit', sans-serif;
      font-size: 0.8rem;
      font-weight: 800;
      color: #794f27;
      letter-spacing: 0.01em;
    }
    .klc-turnstile-header svg {
      width: 15px;
      height: 15px;
      color: #0f8e83;
      flex-shrink: 0;
    }
    .klc-turnstile-slot {
      width: 100%;
      min-height: 65px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .klc-turnstile-status {
      font-family: 'Nunito', 'Outfit', sans-serif;
      font-size: 0.78rem;
      font-weight: 700;
      color: #8a7b66;
      text-align: center;
      line-height: 1.35;
    }
    .klc-turnstile-status.is-error {
      color: #b91c1c;
    }
    .klc-turnstile-status.is-ok {
      color: #0f8e83;
    }
    .klc-turnstile-retry {
      margin-top: 4px;
      padding: 6px 14px;
      border: 2px solid #0f8e83;
      border-radius: 50px;
      background: #e6f9f6;
      color: #0f8e83;
      font-family: 'Nunito', 'Outfit', sans-serif;
      font-size: 0.78rem;
      font-weight: 800;
      cursor: pointer;
    }
    .klc-turnstile-retry:hover {
      background: #d1f4ee;
    }
  `;
  document.head.appendChild(style);
}

async function fetchCaptchaConfig() {
  if (cachedConfigPromise) return cachedConfigPromise;

  cachedConfigPromise = (async () => {
    try {
      const res = await fetch('/api/verify-captcha', {
        method: 'GET',
        headers: { Accept: 'application/json' }
      });
      const contentType = String(res.headers.get('content-type') || '');
      if (!res.ok || !contentType.includes('application/json')) {
        if (isLocalhost()) {
          return { enabled: false, siteKey: null, localBypass: true };
        }
        return { enabled: false, siteKey: null, localBypass: false, error: 'Falha ao carregar configuração anti-bot.' };
      }
      const data = await res.json();
      if (data?.enabled && data?.siteKey) {
        return { enabled: true, siteKey: String(data.siteKey).trim(), localBypass: false };
      }
      if (isLocalhost()) {
        return { enabled: true, siteKey: CLOUDFLARE_TEST_SITEKEY, localBypass: true };
      }
      return { enabled: false, siteKey: null, localBypass: false, error: 'Verificação anti-bot não configurada.' };
    } catch (_) {
      if (isLocalhost()) {
        return { enabled: false, siteKey: null, localBypass: true };
      }
      return { enabled: false, siteKey: null, localBypass: false, error: 'Não foi possível conectar ao serviço anti-bot.' };
    }
  })();

  return cachedConfigPromise;
}

function loadTurnstileScript() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window indisponível'));
  }
  if (window.turnstile && typeof window.turnstile.render === 'function') {
    return Promise.resolve(window.turnstile);
  }
  if (cachedScriptPromise) return cachedScriptPromise;

  cachedScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-klc-turnstile="true"]');
    const finish = () => {
      if (window.turnstile && typeof window.turnstile.render === 'function') {
        resolve(window.turnstile);
      } else {
        cachedScriptPromise = null;
        reject(new Error('API do Turnstile não inicializou.'));
      }
    };

    if (existing) {
      existing.addEventListener('load', finish, { once: true });
      existing.addEventListener('error', () => {
        cachedScriptPromise = null;
        reject(new Error('Falha ao carregar script do Cloudflare Turnstile.'));
      }, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = TURNSTILE_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.dataset.klcTurnstile = 'true';
    script.onload = finish;
    script.onerror = () => {
      cachedScriptPromise = null;
      reject(new Error('Falha ao carregar script do Cloudflare Turnstile.'));
    };
    document.head.appendChild(script);
  });

  return cachedScriptPromise;
}

export class TurnstileWidget {
  constructor(containerOrId, { action = 'login', theme = 'light', language = 'pt-BR', size = 'flexible' } = {}) {
    this.containerRef = containerOrId;
    this.action = action;
    this.theme = theme;
    this.language = language;
    this.size = size;

    this.widgetId = null;
    this.token = '';
    this.localBypass = false;
    this.loadError = '';
    this._mountSeq = 0;
    this._slotEl = null;
    this._statusEl = null;
  }

  getContainer() {
    if (typeof this.containerRef === 'string') {
      return document.getElementById(this.containerRef);
    }
    return this.containerRef || null;
  }

  _renderShell(container) {
    ensureStyles();
    container.innerHTML = '';
    container.classList.add('klc-turnstile-wrap');

    const header = document.createElement('div');
    header.className = 'klc-turnstile-header';
    header.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
        <path d="m9 12 2 2 4-4"></path>
      </svg>
      <span>Verificação de segurança</span>
    `;

    const slot = document.createElement('div');
    slot.className = 'klc-turnstile-slot';

    const status = document.createElement('div');
    status.className = 'klc-turnstile-status';
    status.setAttribute('aria-live', 'polite');

    container.appendChild(header);
    container.appendChild(slot);
    container.appendChild(status);

    this._slotEl = slot;
    this._statusEl = status;
  }

  _setStatus(text, type = '') {
    if (!this._statusEl) return;
    this._statusEl.textContent = text || '';
    this._statusEl.className = 'klc-turnstile-status' + (type ? ` is-${type}` : '');
  }

  _showRetryButton() {
    if (!this._slotEl) return;
    this._slotEl.innerHTML = '';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'klc-turnstile-retry';
    btn.textContent = 'Recarregar verificação';
    btn.addEventListener('click', () => {
      cachedConfigPromise = null;
      cachedScriptPromise = null;
      this.mount(this.action);
    });
    this._slotEl.appendChild(btn);
  }

  async mount(actionOverride) {
    if (actionOverride) {
      this.action = actionOverride;
    }

    const container = this.getContainer();
    if (!container) return false;

    const seq = ++this._mountSeq;
    this.token = '';
    this.loadError = '';
    this.destroy();
    this._renderShell(container);
    this._setStatus('Carregando verificação anti-bot...');

    const config = await fetchCaptchaConfig();
    if (seq !== this._mountSeq) return false;

    if (config.localBypass && !config.siteKey) {
      this.localBypass = true;
      this._slotEl.style.minHeight = 'auto';
      this._setStatus('Ambiente local: verificação anti-bot simulada.', 'ok');
      return true;
    }

    if (!config.enabled || !config.siteKey) {
      this.localBypass = false;
      this.loadError = config.error || 'Verificação anti-bot indisponível no momento.';
      this._setStatus(this.loadError, 'error');
      this._showRetryButton();
      return false;
    }

    this.localBypass = Boolean(config.localBypass);

    try {
      const turnstile = await loadTurnstileScript();
      if (seq !== this._mountSeq) return false;

      this._setStatus('');
      this.widgetId = turnstile.render(this._slotEl, {
        sitekey: config.siteKey,
        action: this.action,
        theme: this.theme,
        language: this.language,
        size: this.size,
        callback: (token) => {
          this.token = String(token || '');
          this.loadError = '';
          this._setStatus('');
        },
        'expired-callback': () => {
          this.token = '';
          this._setStatus('Verificação expirada. Confirme novamente.', 'error');
        },
        'timeout-callback': () => {
          this.token = '';
          this._setStatus('Tempo esgotado na verificação. Tente novamente.', 'error');
        },
        'error-callback': () => {
          this.token = '';
          this.loadError = 'Não foi possível concluir a verificação anti-bot.';
          this._setStatus(this.loadError, 'error');
        }
      });
      return true;
    } catch (_) {
      if (seq !== this._mountSeq) return false;
      if (isLocalhost()) {
        this.localBypass = true;
        this._slotEl.style.minHeight = 'auto';
        this._setStatus('Ambiente local offline: verificação simulada.', 'ok');
        return true;
      }
      this.loadError = 'Não foi possível carregar a verificação anti-bot. Desative bloqueadores ou recarregue.';
      this._setStatus(this.loadError, 'error');
      this._showRetryButton();
      return false;
    }
  }

  async setAction(nextAction) {
    if (!nextAction || nextAction === this.action) {
      if (this.widgetId === null && !this.localBypass) {
        return this.mount(nextAction || this.action);
      }
      return true;
    }
    return this.mount(nextAction);
  }

  getToken() {
    if (this.widgetId !== null && window.turnstile && typeof window.turnstile.getResponse === 'function') {
      try {
        const live = window.turnstile.getResponse(this.widgetId);
        if (live) return String(live);
      } catch (_) {
        // fallback para token em cache
      }
    }
    return this.token || '';
  }

  reset() {
    this.token = '';
    if (this.widgetId !== null && window.turnstile && typeof window.turnstile.reset === 'function') {
      try {
        window.turnstile.reset(this.widgetId);
      } catch (_) {
        // ignora se o widget já foi removido
      }
    }
  }

  destroy() {
    this.token = '';
    if (this.widgetId !== null && window.turnstile && typeof window.turnstile.remove === 'function') {
      try {
        window.turnstile.remove(this.widgetId);
      } catch (_) {
        // ignora
      }
    }
    this.widgetId = null;
  }

  async verify(actionOverride) {
    const action = actionOverride || this.action || 'login';

    if (this.localBypass && isLocalhost()) {
      return { success: true, bypassed: true };
    }

    const token = this.getToken();
    if (!token) {
      return {
        success: false,
        error: this.loadError || 'Confirme a verificação de segurança antes de continuar.'
      };
    }

    try {
      const res = await fetch('/api/verify-captcha', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, action })
      });
      const contentType = String(res.headers.get('content-type') || '');
      if (!contentType.includes('application/json')) {
        if (isLocalhost()) {
          return { success: true, bypassed: true };
        }
        this.reset();
        return {
          success: false,
          error: 'Não foi possível validar a verificação de segurança. Tente novamente.'
        };
      }
      const data = await res.json();
      if (!res.ok || !data?.success) {
        this.reset();
        return {
          success: false,
          error: data?.error || 'Verificação de segurança inválida ou expirada. Tente novamente.'
        };
      }
      return { success: true, data };
    } catch (_) {
      this.reset();
      return {
        success: false,
        error: 'Erro de conexão ao validar a verificação de segurança. Tente novamente.'
      };
    }
  }
}
