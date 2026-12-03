(() => {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const pendingNavigationKey = 'page-transition-destination';
  let navigationOverlay;
  const documentReady = new Promise((resolve) => {
    if (document.readyState === 'complete') resolve();
    else document.addEventListener('DOMContentLoaded', resolve, { once: true });
  });

  function createOverlay(phase, vertical = false) {
    const overlay = document.createElement('div');
    overlay.className = 'page-transition-fallback';
    if (vertical) overlay.classList.add('page-transition-vertical');
    overlay.dataset.phase = phase;
    overlay.setAttribute('aria-hidden', 'true');
    document.body.append(overlay);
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

  window.pageTransition = async (change, destination) => {
    const overlay = motion.matches ? createOverlay('cover') : null;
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
            sessionStorage.setItem(pendingNavigationKey, destination);
          } catch {
            // Same-origin navigation can still use the referrer on arrival.
          }
        }
        try {
          location.replace(destination);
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

  // The outgoing half already ran for a transition that covered an async change.
  window.addEventListener('pageswap', (event) => {
    if (navigationOverlay) event.viewTransition?.skipTransition();
  });

  // Some navigations skip the native snapshot, including restored history entries.
  let returningFromCache = false;
  window.addEventListener('pagehide', (event) => {
    returningFromCache = event.persisted;
    navigationOverlay?.remove();
    navigationOverlay = null;
  });

  window.addEventListener('onpagereveal' in window ? 'pagereveal' : 'pageshow', async (event) => {
    const restored = returningFromCache || event.persisted;
    returningFromCache = false;
    let covered = false;
    try {
      covered = sessionStorage.getItem(pendingNavigationKey) === location.pathname + location.search;
      if (covered) sessionStorage.removeItem(pendingNavigationKey);
    } catch {
      // Storage can be unavailable in some browser contexts.
    }
    if (covered) event.viewTransition?.skipTransition();
    if ((!covered && event.viewTransition) || !motion.matches) return;

    const navigation = performance.getEntriesByType('navigation')[0];
    const sameOriginReferrer = document.referrer && new URL(document.referrer).origin === location.origin;
    if (!covered && !restored && navigation?.type !== 'back_forward' &&
        (navigation?.type !== 'navigate' || !sameOriginReferrer)) return;

    if (!covered) {
      await reveal(createOverlay('reveal'));
      return;
    }

    const overlay = createOverlay('hold', true);
    await documentReady;
    // Keep the reveal above the login dialog, which is in the browser's top layer.
    if (overlay.showPopover) {
      overlay.popover = 'manual';
      overlay.showPopover();
    }
    await reveal(overlay);
  });
})();
