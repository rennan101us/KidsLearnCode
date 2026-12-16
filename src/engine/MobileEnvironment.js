/**
 * MobileEnvironment.js - KidsLearnCode
 * Detecta smartphones (mantendo desktop e tablets grandes intactos),
 * gerencia tela cheia (Android Fullscreen API + orientação paisagem),
 * suporte PWA no iOS Safari ("Adicionar à Tela Inicial") e bloqueio
 * de orientação vertical (Portrait) dentro do jogo.
 *
 * Padrão Animal Island UI: zero emojis, SVGs inline, suporte a ?mobile=1 para testes no PC.
 */

export class MobileEnvironment {
  constructor(options = {}) {
    this.onOrientationChange = options.onOrientationChange || null;
    this.onFullscreenChange = options.onFullscreenChange || null;

    this.IOS_BANNER_DISMISSED_KEY = 'kidslearn_ios_pwa_banner_dismissed_v1';

    this.isForcedByQuery = this._checkQueryOverride();
    this.isIos = this._detectIos();
    this.isIosSafari = this._detectIosSafari();
    this.isStandalone = this._detectStandalone();
    this.isMobile = this._detectSmartphone();
    this.isPortrait = false;
    this.isFullscreen = false;

    this._fullscreenAutoRequested = false;
    this._boundUpdate = () => this.updateLayoutState();
    this._boundFullscreenChange = () => this._syncFullscreenState();

    this._applyBodyClasses();
    if (this.isMobile) {
      this._initMobileLifecycle();
    }
  }

  _checkQueryOverride() {
    try {
      const params = new URLSearchParams(window.location.search);
      const val = params.get('mobile');
      return val === '1' || val === 'true';
    } catch (_) {
      return false;
    }
  }

  _detectIos() {
    const ua = navigator.userAgent || '';
    return /iPhone|iPod/i.test(ua);
  }

  _detectIosSafari() {
    if (!this.isIos) return false;
    const ua = navigator.userAgent || '';
    const isWebKit = /WebKit/i.test(ua);
    const isOtherIosBrowser = /CriOS|FxiOS|OPiOS|EdgiOS/i.test(ua);
    return isWebKit && !isOtherIosBrowser;
  }

  _detectStandalone() {
    try {
      if (window.navigator.standalone === true) return true;
      if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
      if (window.matchMedia && window.matchMedia('(display-mode: fullscreen)').matches) return true;
    } catch (_) {}
    return false;
  }

  /**
   * Detecta exclusivamente smartphones (exclui desktop e tablets grandes como iPad/Galaxy Tab).
   * Critério: ?mobile=1 OU (pointer: coarse + menor lado da tela <= 520px) OU UA de smartphone.
   */
  _detectSmartphone() {
    if (this.isForcedByQuery) return true;

    const ua = navigator.userAgent || '';
    const isPhoneUA = /iPhone|iPod|Windows Phone|Android.*Mobile/i.test(ua);
    const isTabletUA = /iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua));
    if (isTabletUA && !isPhoneUA) {
      return false;
    }

    const coarsePointer = Boolean(
      window.matchMedia && window.matchMedia('(pointer: coarse)').matches
    );
    const hasTouch = (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window;
    const minScreenSide = Math.min(
      window.screen?.width || window.innerWidth,
      window.screen?.height || window.innerHeight
    );
    const minViewportSide = Math.min(window.innerWidth, window.innerHeight);
    const isPhoneSized = Math.min(minScreenSide, minViewportSide) <= 520;

    if (isPhoneUA) return true;
    if (coarsePointer && hasTouch && isPhoneSized) return true;
    return false;
  }

  _applyBodyClasses() {
    const body = document.body;
    const html = document.documentElement;
    if (!body) return;

    body.classList.toggle('is-mobile-device', this.isMobile);
    html.classList.toggle('is-mobile-device', this.isMobile);
    body.classList.toggle('is-ios-device', this.isIos);
    body.classList.toggle('is-ios-safari', this.isIosSafari);
    body.classList.toggle('is-standalone-pwa', this.isStandalone);
  }

  _initMobileLifecycle() {
    // 1. Listeners de resize e orientação
    window.addEventListener('resize', this._boundUpdate, { passive: true });
    window.addEventListener('orientationchange', this._boundUpdate, { passive: true });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', this._boundUpdate, { passive: true });
    }
    document.addEventListener('fullscreenchange', this._boundFullscreenChange);
    document.addEventListener('webkitfullscreenchange', this._boundFullscreenChange);

    // 2. Bind dos botões mobile de Tela Cheia e Banner PWA iOS
    this._bindMobileOverlays();

    // 3. No Android (onde Fullscreen API existe), solicita tela cheia + landscape no primeiro toque
    if (!this.isIos && !this.isStandalone && this.canUseFullscreenApi()) {
      const autoEnterFullscreen = () => {
        if (this._fullscreenAutoRequested) return;
        this._fullscreenAutoRequested = true;
        this.requestFullscreenAndLandscape();
      };
      window.addEventListener('pointerdown', autoEnterFullscreen, { once: true, passive: true });
    }

    // 4. Exibe o banner educativo de PWA para iOS Safari se não estiver em standalone
    this._maybeShowIosPwaBanner();

    // 5. Bloqueia zoom nativo de gesto do iOS Safari no canvas do jogo e mapa expandido
    const preventNativeGesture = (e) => {
      if (e.target && (e.target.id === 'game-canvas' || e.target.id === 'expanded-map-canvas')) {
        e.preventDefault();
      }
    };
    document.addEventListener('gesturestart', preventNativeGesture, { passive: false });
    document.addEventListener('gesturechange', preventNativeGesture, { passive: false });

    // 6. Checagem inicial de orientação e altura de viewport
    this.updateLayoutState();

    // 7. Observa abertura de modais/mapa mundi para ocultar HUDs sobrepostos no mobile
    this._setupModalStateObserver();
  }

  _hasVisibleBlockingModal() {
    const selectors = [
      '#expanded-map-modal.active',
      '#backpack-modal.state-expanded',
      '.crafting-modal',
      '.hero-selection-modal',
      '#cromos-shop-modal',
      '.cromos-shop-modal',
      '#character-creator-modal',
      '.cc-modal-overlay',
      '.character-creator-overlay',
      '#first-time-name-modal',
      '.klc-passport-overlay',
      '.ac-dialogue-modal',
      '.modal-backdrop',
      '#lua-grimoire-modal',
      '.lua-grimoire-modal',
      '#lua-dragon-puzzle-panel',
      '.ldp-panel',
      '.lua-puzzle-modal',
      '#farm-lua-automation-panel',
      '.farm-lua-modal',
      '#lunar-altar-modal-overlay',
      '#ferry-port-modal',
      '#mailbox-objective-modal',
      '#kreka-victory-modal',
      '#kreka-rematch-modal',
      '#session-conflict-modal',
      '#session-kicked-modal'
    ];
    for (const sel of selectors) {
      const nodes = document.querySelectorAll(sel);
      for (const el of nodes) {
        if (!el || !el.isConnected) continue;
        if (sel === '#expanded-map-modal.active' || sel === '#backpack-modal.state-expanded') {
          return true;
        }
        const style = window.getComputedStyle(el);
        if (style.display !== 'none' && style.visibility !== 'hidden' && parseFloat(style.opacity || '1') > 0.05) {
          return true;
        }
      }
    }
    return false;
  }

  syncModalOpenState() {
    if (!this.isMobile || !document.body) return;
    const hasOpen = this._hasVisibleBlockingModal();
    document.body.classList.toggle('mobile-modal-open', hasOpen);
  }

  _setupModalStateObserver() {
    if (this._modalObserver || !document.body) return;
    let rafId = null;
    const scheduleSync = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        this.syncModalOpenState();
      });
    };
    this._modalObserver = new MutationObserver(scheduleSync);
    this._modalObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ['style', 'class', 'hidden'],
      childList: true,
      subtree: true
    });
    this.syncModalOpenState();
  }

  canUseFullscreenApi() {
    const docEl = document.documentElement;
    return Boolean(
      docEl &&
      (docEl.requestFullscreen || docEl.webkitRequestFullscreen) &&
      !this.isIos
    );
  }

  async requestFullscreenAndLandscape() {
    if (!this.isMobile) return false;
    try {
      const docEl = document.documentElement;
      if (!this.isFullscreen) {
        if (docEl.requestFullscreen) {
          await docEl.requestFullscreen({ navigationUI: 'hide' });
        } else if (docEl.webkitRequestFullscreen) {
          docEl.webkitRequestFullscreen();
        }
      }
    } catch (_) {
      // Ignora rejeição silenciosamente (restrição de gesto ou navegador sem suporte)
    }

    try {
      if (window.screen?.orientation?.lock) {
        await window.screen.orientation.lock('landscape');
      }
    } catch (_) {
      // Nem todos os navegadores permitem orientation.lock fora de fullscreen
    }

    this._syncFullscreenState();
    this.updateLayoutState();
    return this.isFullscreen;
  }

  async toggleFullscreen() {
    if (this.isIosSafari && !this.isStandalone) {
      this.showIosPwaBanner(true);
      return false;
    }

    if (this.isFullscreen) {
      try {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        }
      } catch (_) {}
      this._syncFullscreenState();
      return false;
    }

    return this.requestFullscreenAndLandscape();
  }

  _syncFullscreenState() {
    this.isFullscreen = Boolean(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      this.isStandalone
    );
    document.body?.classList.toggle('is-mobile-fullscreen', this.isFullscreen);

    const fsBtn = document.getElementById('btn-mobile-fullscreen');
    if (fsBtn) {
      fsBtn.classList.toggle('active', this.isFullscreen);
      fsBtn.setAttribute(
        'aria-label',
        this.isFullscreen ? 'Sair da Tela Cheia' : 'Entrar em Tela Cheia'
      );
    }

    if (typeof this.onFullscreenChange === 'function') {
      this.onFullscreenChange(this.isFullscreen);
    }
  }

  _isAuthModalVisible() {
    const authModal = document.getElementById('auth-modal');
    if (!authModal) return false;
    const style = window.getComputedStyle(authModal);
    return style.display !== 'none' && style.visibility !== 'hidden';
  }

  updateLayoutState() {
    if (!this.isMobile) return;

    const vw = window.visualViewport?.width || window.innerWidth;
    const vh = window.visualViewport?.height || window.innerHeight;
    document.documentElement.style.setProperty('--mobile-vw', `${Math.round(vw)}px`);
    document.documentElement.style.setProperty('--mobile-vh', `${Math.round(vh)}px`);

    const nowPortrait = vh > vw;
    const allowPortraitForAuth = this._isAuthModalVisible();
    const shouldBlockPortrait = nowPortrait && !allowPortraitForAuth;

    this.isPortrait = shouldBlockPortrait;
    document.body?.classList.toggle('is-mobile-portrait', shouldBlockPortrait);
    document.body?.classList.toggle('is-mobile-landscape', !shouldBlockPortrait);

    const rotateOverlay = document.getElementById('mobile-rotate-overlay');
    if (rotateOverlay) {
      rotateOverlay.style.display = shouldBlockPortrait ? 'flex' : 'none';
      rotateOverlay.setAttribute('aria-hidden', shouldBlockPortrait ? 'false' : 'true');
    }

    if (typeof this.onOrientationChange === 'function') {
      this.onOrientationChange({ isPortrait: shouldBlockPortrait, width: vw, height: vh });
    }
  }

  _bindMobileOverlays() {
    const fsBtn = document.getElementById('btn-mobile-fullscreen');
    if (fsBtn && !fsBtn.dataset.mobileBound) {
      fsBtn.dataset.mobileBound = '1';
      fsBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.toggleFullscreen();
      });
    }

    const rotateFsBtn = document.getElementById('btn-mobile-rotate-landscape');
    if (rotateFsBtn && !rotateFsBtn.dataset.mobileBound) {
      rotateFsBtn.dataset.mobileBound = '1';
      rotateFsBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.requestFullscreenAndLandscape();
      });
    }

    const closeBannerBtn = document.getElementById('btn-close-ios-pwa-banner');
    if (closeBannerBtn && !closeBannerBtn.dataset.mobileBound) {
      closeBannerBtn.dataset.mobileBound = '1';
      closeBannerBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.dismissIosPwaBanner();
      });
    }
  }

  _maybeShowIosPwaBanner() {
    if (!this.isIosSafari || this.isStandalone) return;
    try {
      if (localStorage.getItem(this.IOS_BANNER_DISMISSED_KEY) === '1') return;
    } catch (_) {}
    this.showIosPwaBanner(false);
  }

  showIosPwaBanner(force = false) {
    const banner = document.getElementById('mobile-ios-pwa-banner');
    if (!banner) return;
    if (!force && (!this.isIosSafari || this.isStandalone)) return;
    banner.style.display = 'flex';
    banner.setAttribute('aria-hidden', 'false');
  }

  dismissIosPwaBanner() {
    const banner = document.getElementById('mobile-ios-pwa-banner');
    if (banner) {
      banner.style.display = 'none';
      banner.setAttribute('aria-hidden', 'true');
    }
    try {
      localStorage.setItem(this.IOS_BANNER_DISMISSED_KEY, '1');
    } catch (_) {}
  }
}
