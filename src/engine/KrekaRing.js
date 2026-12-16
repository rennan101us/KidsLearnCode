// Coordenadas em tiles do mapa oficial, em mar aberto mais ao norte do Altar da Lua.
// Arena 2x maior em raio (4x mais área) para liberdade de voo e combate colossal.
export const ring = { x: 39.5, y: -72.5, rx: 13.5, ry: 10.5 };
export const vertices = Array.from({length:8}, (_,i) => {
  const angle = i * Math.PI / 4;
  return [Math.sin(angle), -Math.cos(angle)];
});

// Distância normalizada até a face mais próxima do octógono.
export function octagonDistance(x,y) {
  const a = Math.abs(x), b = Math.abs(y);
  return Math.max(a,b) + (Math.SQRT2-1)*Math.min(a,b);
}

export function ringDistance(x,y,size=64) {
  return octagonDistance((x/size-ring.x)/ring.rx,(y/size-ring.y)/ring.ry);
}

// Caixas de colisão da base dos 8 pilares do anel de Kreka (funcionam como troncos de árvores)
export function getKrekaPillarColliders(size = 64) {
  const halfW = 0.44 * size; // ~28px
  const topH = 0.31 * size;  // ~20px acima da base
  const totalH = 0.38 * size; // ~24px de altura da base
  return vertices.map(([vx, vy]) => {
    const px = (ring.x + vx * ring.rx) * size;
    const py = (ring.y + vy * ring.ry) * size;
    return { x: px - halfW, y: py - topH, w: halfW * 2, h: totalH };
  });
}

export function pillar(color) {
  return `<ellipse cy="0" rx="39" ry="9" fill="#112c50" opacity=".65"/>
    <path d="M-31 0v-11l9-7v-54l-6-7 10-10 8 7 10-21 10 21 8-7 10 10-6 7v54l9 7V0L0 6Z" fill="#241e48" stroke="#161a39" stroke-width="3"/>
    <path fill="#645393" d="M-22-72L0-78 22-72 15-66H-15ZM-31-11L-18-20H18L31-11 0-5Z"/>
    <path fill="#42366e" d="M-16-65H16V-23L0-19-16-23Z"/>
    <path fill="#988ac1" d="M-22-70L-17-66V-25L-22-21ZM-10-82L0-103V-86Z"/>
    <path fill="${color}" d="M-29-9L0-4 29-9 0 0Z M-21-74L0-80 21-74 0-76Z"/>
    <path transform="translate(0 -45) scale(.87)" fill="${color}" d="M0-26L3-9Q8-7 9-2L16 0L9 2L7 6L11 13L5 8L2 9L0 27L-2 9L-5 8L-11 13L-7 6L-9 2L-16 0L-9-2Q-8-7-3-9Z"/>
    <ellipse cy="-45" rx="5" ry="6" fill="#241e48"/>
    <path d="M-40 0Q-28 10 0 8T40 0M-27 11Q-10 16 14 13" fill="none" stroke="#99deff" stroke-width="3"/>`;
}

const sprites = new Map();
export function drawRing(ctx,game,time) {
  const size=game.tileMap.tileSize || 64;
  const {astraAwakened,krekaDefeated}=game.storyManager;
  const color=krekaDefeated?'#6fffe0':astraAwakened?'#ff465d':'#d5afff';
  if (!sprites.has(color)) {
    const img=new Image();
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="252" viewBox="-45 -108 90 126">${pillar(color)}</svg>`);
    sprites.set(color,img);
  }
  const img=sprites.get(color);
  ctx.save();
  ctx.scale(size,size);
  ctx.translate(ring.x,ring.y);
  ctx.beginPath();
  for(const [x,y] of vertices)ctx.lineTo(x*ring.rx,y*ring.ry);
  ctx.closePath();
  ctx.fillStyle='#25144935';
  ctx.fill();
  ctx.strokeStyle=color;
  ctx.lineWidth=.045;
  ctx.setLineDash([.3,.14]);
  ctx.lineDashOffset=-time*.35;
  ctx.stroke();
  if(img.naturalWidth)for(const [x,y] of vertices)
    ctx.drawImage(img,x*ring.rx-.703125,y*ring.ry-1.6875,1.40625,1.96875);
  ctx.restore();
}
