// Some navigations skip the native snapshot, including restored history entries.
let returningFromCache = false;
window.addEventListener('pagehide', (event) => {
  returningFromCache = event.persisted;
});

window.addEventListener('onpagereveal' in window ? 'pagereveal' : 'pageshow', (event) => {
  const restored = returningFromCache || event.persisted;
  returningFromCache = false;
  if (event.viewTransition || !matchMedia('(prefers-reduced-motion: no-preference)').matches) return;

  const navigation = performance.getEntriesByType('navigation')[0];
  const sameOriginReferrer = document.referrer && new URL(document.referrer).origin === location.origin;
  if (!restored && navigation?.type !== 'back_forward' &&
      (navigation?.type !== 'navigate' || !sameOriginReferrer)) return;

  const overlay = document.createElement('div');
  overlay.className = 'page-transition-fallback';
  overlay.setAttribute('aria-hidden', 'true');
  document.body.append(overlay);
  overlay.addEventListener('animationend', () => overlay.remove(), { once: true });
  overlay.addEventListener('animationcancel', () => overlay.remove(), { once: true });
});
