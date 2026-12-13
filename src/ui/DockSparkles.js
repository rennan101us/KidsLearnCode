export function spawnDockSparkles(clientX, clientY, primaryColor = '#19c8b9', container = document.body, options = {}) {
  const isHomepage = options?.preset === 'homepage';
  const colors = isHomepage
    ? [primaryColor, '#f59e0b', '#3dd4c6', '#fef08a', '#fdfbf7', '#fb923c']
    : [primaryColor, '#f59e0b', '#3dd4c6', '#fdfbf7'];
  const bounds = options?.bounds;
  let scale = 1;
  let aspectX = 1;
  let count = isHomepage ? 14 : 8;

  if (bounds && bounds.width > 0 && bounds.height > 0) {
    const w = Math.min(bounds.width, 320);
    const h = Math.min(bounds.height, 96);
    scale = Math.max(0.55, Math.min(1.55, Math.sqrt(w * h) / 72));
    aspectX = Math.max(1, Math.min(1.45, (w / Math.max(h, 24)) * 0.45 + 0.55));
    count = isHomepage
      ? Math.max(12, Math.min(18, Math.round(13 * scale)))
      : Math.max(6, Math.min(12, Math.round(8 * scale)));
  }

  if (isHomepage) {
    const ringScale = Math.max(0.95, Math.min(1.45, scale * 1.15));
    const ring = document.createElement('div');
    ring.className = 'home-click-ring';
    ring.setAttribute('aria-hidden', 'true');
    ring.style.left = `${clientX}px`;
    ring.style.top = `${clientY}px`;
    ring.style.setProperty('--ring-size', `${Math.round(86 * ringScale)}px`);
    container.append(ring);
    setTimeout(() => ring.remove(), 660);

    const innerFlash = document.createElement('div');
    innerFlash.className = 'home-click-flash';
    innerFlash.setAttribute('aria-hidden', 'true');
    innerFlash.style.left = `${clientX}px`;
    innerFlash.style.top = `${clientY}px`;
    container.append(innerFlash);
    setTimeout(() => innerFlash.remove(), 420);
  }

  const baseSize = isHomepage
    ? Math.max(10, Math.min(19, Math.round(13 * Math.max(0.9, scale))))
    : Math.max(5, Math.min(14, Math.round(9 * scale)));

  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    const isStar = isHomepage && i % 2 === 0;
    p.className = isHomepage
      ? (isStar ? 'home-click-sparkle home-click-star' : 'home-click-sparkle')
      : 'ac-dock-sparkle';
    p.setAttribute('aria-hidden', 'true');

    const angle = (Math.PI * 2 * i) / count + (Math.random() * 0.36 - 0.18);
    const dist = isHomepage
      ? (44 + Math.random() * 48) * Math.max(0.9, scale)
      : (22 + Math.random() * 24) * scale;
    const size = isHomepage
      ? Math.round(baseSize * (0.78 + Math.random() * 0.5))
      : baseSize;

    p.style.left = `${clientX}px`;
    p.style.top = `${clientY}px`;
    if (bounds || isHomepage) {
      p.style.width = `${size}px`;
      p.style.height = `${size}px`;
    }
    p.style.background = colors[i % colors.length];
    p.style.setProperty('--dx', `${(Math.cos(angle) * dist * aspectX).toFixed(1)}px`);
    p.style.setProperty('--dy', `${(Math.sin(angle) * dist - (isHomepage ? 8 : 0)).toFixed(1)}px`);

    if (isHomepage) {
      const durationMs = 740 + Math.round(Math.random() * 180);
      const rotDeg = Math.round((Math.random() * 140 - 70));
      p.style.setProperty('--rot', `${rotDeg}deg`);
      p.style.animationDuration = `${durationMs}ms`;
      container.append(p);
      setTimeout(() => p.remove(), durationMs + 40);
    } else {
      container.append(p);
      setTimeout(() => p.remove(), 500);
    }
  }
}
