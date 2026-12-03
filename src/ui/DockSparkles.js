export function spawnDockSparkles(clientX, clientY, primaryColor = '#19c8b9', container = document.body) {
  const colors = [primaryColor, '#f59e0b', '#3dd4c6', '#fdfbf7'];
  for (let i = 0; i < 8; i++) {
    const p = document.createElement('div');
    p.className = 'ac-dock-sparkle';
    p.setAttribute('aria-hidden', 'true');
    const angle = (Math.PI * 2 * i) / 8 + (Math.random() * 0.4 - 0.2);
    const dist = 24 + Math.random() * 26;
    p.style.left = `${clientX}px`;
    p.style.top = `${clientY}px`;
    p.style.background = colors[i % colors.length];
    p.style.setProperty('--dx', `${(Math.cos(angle) * dist).toFixed(1)}px`);
    p.style.setProperty('--dy', `${(Math.sin(angle) * dist).toFixed(1)}px`);
    container.append(p);
    setTimeout(() => p.remove(), 500);
  }
}
