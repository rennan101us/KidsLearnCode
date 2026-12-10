export function spawnDockSparkles(clientX, clientY, primaryColor = '#19c8b9', container = document.body, options = {}) {
  const colors = [primaryColor, '#f59e0b', '#3dd4c6', '#fdfbf7'];
  const bounds = options?.bounds;
  let scale = 1;
  let aspectX = 1;
  let count = 8;

  if (bounds && bounds.width > 0 && bounds.height > 0) {
    const w = Math.min(bounds.width, 320);
    const h = Math.min(bounds.height, 96);
    scale = Math.max(0.55, Math.min(1.55, Math.sqrt(w * h) / 72));
    aspectX = Math.max(1, Math.min(1.45, (w / Math.max(h, 24)) * 0.45 + 0.55));
    count = Math.max(6, Math.min(12, Math.round(8 * scale)));
  }

  const particleSize = Math.max(5, Math.min(14, Math.round(9 * scale)));

  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'ac-dock-sparkle';
    p.setAttribute('aria-hidden', 'true');
    const angle = (Math.PI * 2 * i) / count + (Math.random() * 0.4 - 0.2);
    const dist = (22 + Math.random() * 24) * scale;
    p.style.left = `${clientX}px`;
    p.style.top = `${clientY}px`;
    if (bounds) {
      p.style.width = `${particleSize}px`;
      p.style.height = `${particleSize}px`;
    }
    p.style.background = colors[i % colors.length];
    p.style.setProperty('--dx', `${(Math.cos(angle) * dist * aspectX).toFixed(1)}px`);
    p.style.setProperty('--dy', `${(Math.sin(angle) * dist).toFixed(1)}px`);
    container.append(p);
    setTimeout(() => p.remove(), 500);
  }
}
