(() => {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const pendingNavigationKey = 'page-transition-destination';
  let navigationOverlay;
  const documentReady = new Promise((resolve) => {
    if (document.readyState !== 'loading') resolve();
    else document.addEventListener('DOMContentLoaded', resolve, { once: true });
  });

  function createOverlay(phase, direction) {
    const overlay = document.createElement('div');
    overlay.className = 'page-transition-fallback';
    overlay.dataset.direction = direction;
    overlay.dataset.phase = phase;
    overlay.setAttribute('aria-hidden', 'true');
    document.body.append(overlay);
    // Keep the wipe above native dialogs, including the home auth dialog.
    if (overlay.showPopover) {
      overlay.popover = 'manual';
      overlay.showPopover();
    }
    return overlay;
  }

  async function waitForAnimation(overlay) {
    await Promise.allSettled(overlay.getAnimations().map((animation) => animation.finished));
  }

  async function reveal(overlay) {
    if (!overlay) return;
    overlay.dataset.phase = 'reveal';
    await waitForAnimation(overlay);
    overlay.remove();
  }

  window.pageTransition = async (change, destination, direction = 'forward', { replace = true } = {}) => {
    const overlay = motion.matches ? createOverlay('cover', direction) : null;
    try {
      if (overlay) {
        await waitForAnimation(overlay);
        overlay.dataset.phase = 'hold';
        overlay.getAnimations();
      }
      await change();
      if (destination) {
        if (overlay) {
          navigationOverlay = overlay;
          try {
            sessionStorage.setItem(pendingNavigationKey, JSON.stringify({ destination, direction }));
          } catch {
            // Same-origin navigation can still use the referrer on arrival.
          }
        }
        try {
          if (replace) location.replace(destination);
          else location.assign(destination);
        } catch (error) {
          navigationOverlay = null;
          try { sessionStorage.removeItem(pendingNavigationKey); } catch {}
          throw error;
        }
      }
    } finally {
      if (!destination || navigationOverlay !== overlay) await reveal(overlay);
    }
  };

  let returningFromCache = false;
  window.addEventListener('pagehide', (event) => {
    returningFromCache = event.persisted;
    navigationOverlay?.remove();
    navigationOverlay = null;
  });

  window.addEventListener('pageshow', async (event) => {
    const restored = returningFromCache || event.persisted;
    returningFromCache = false;
    let pending;
    try {
      const saved = JSON.parse(sessionStorage.getItem(pendingNavigationKey));
      if (saved?.destination === location.pathname + location.search) {
        pending = saved;
        sessionStorage.removeItem(pendingNavigationKey);
      }
    } catch {
      // Storage can be unavailable in some browser contexts.
    }
    if (!motion.matches) return;

    const timing = performance.getEntriesByType('navigation')[0];
    const activation = window.navigation?.activation;
    const traversing = restored || timing?.type === 'back_forward' ||
      activation?.navigationType === 'traverse';
    const referrer = document.referrer && new URL(document.referrer);
    const sameOriginReferrer = referrer?.origin === location.origin;
    if (!pending && !traversing && (timing?.type !== 'navigate' || !sameOriginReferrer)) return;

    const returningToHome = /^\/(?:index\.html)?$/.test(location.pathname) &&
      /^\/play(?:\.html)?\/?$/.test(referrer?.pathname);
    const returningToGame = /^\/play(?:\.html)?$/.test(location.pathname) &&
      /^\/admin-dashboard(?:\.html)?$/.test(referrer?.pathname);
    const goingBack = traversing && (!activation?.from ||
      activation.entry.index < activation.from.index);
    const isReturn = traversing ? goingBack : returningToHome || returningToGame;
    const direction = pending?.direction ?? (isReturn ? 'back' : 'forward');

    await documentReady;
    const overlay = createOverlay(pending ? 'hold' : 'arrival', direction);
    if (pending) {
      await reveal(overlay);
    } else {
      await waitForAnimation(overlay);
      overlay.remove();
    }
  });
})();
