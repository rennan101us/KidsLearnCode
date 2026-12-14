import { draw, fields, preset, states, svg } from './Arcos.js';

export const playerFields = {
  ...fields,
  glasses: ['Óculos', 'Sem óculos', 'Redondos', 'Retangulares'],
  trousers: ['Modelo', 'Shorts', 'Calça'],
  laces: ['Modelo', 'Sapato', 'Tênis'],
};

// Only known choices and literal colours may reach inline SVG from a saved profile.
export function playerLook(saved = {}) {
  const look = preset(0);
  for (const [key, labels] of Object.entries(playerFields)) {
    const n = saved[key];
    look[key] = Number.isInteger(n) && n >= 0 && n < labels.length - 1 ? n : 0;
  }
  for (const key of ['skin','color','eyes','nose','mouth','cheek','top','trim','bottom','shoe','laces','glasses','lens']) {
    const value = saved[key + 'Hex'];
    if (typeof value === 'string' && /^#[a-f0-9]{6}$/i.test(value)) look[key + 'Hex'] = value;
  }
  look.opacity = Number.isFinite(saved.opacity) ? Math.max(0, Math.min(1, saved.opacity)) : 0;
  return look;
}

export function randomLook() {
  return Object.fromEntries(Object.entries(playerFields).map(([key, labels]) =>
    [key, Math.floor(Math.random() * (labels.length - 1))]));
}

// Share decoded frames between the creator, passport and game. Keep the last
// ready pose on screen while the browser decodes the next vector frame.
const frames = new Map();
const lastReady = new Map();
export function renderArcos(ctx, x, y, direction, state, time, saved, scale) {
  const pose = state === 'run' ? 'walk' : Object.hasOwn(states, state) ? state : 'idle';
  const [count, duration] = states[pose];
  const frame = duration ? Math.floor(time * (state === 'run' ? 1.5 : 1) / duration * count) % count : 0;
  const look = playerLook(saved);
  const id = JSON.stringify(look);
  const key = [id, direction, pose, frame].join(':');
  let img = frames.get(key);
  if (!img) {
    img = new Image();
    const url = URL.createObjectURL(new Blob([svg(draw(look, direction, pose, frame / count))], {type:'image/svg+xml'}));
    img.onload = img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
    if (frames.size >= 320) frames.delete(frames.keys().next().value);
    frames.set(key, img);
  }
  if (img.complete && img.naturalWidth) {
    if (!lastReady.has(id) && lastReady.size >= 32) lastReady.delete(lastReady.keys().next().value);
    lastReady.set(id, img);
  } else img = lastReady.get(id);
  if (!img) return;
  const s = scale * 265 / 224;
  ctx.save();
  ctx.translate(x, y);
  if (pose !== 'riding') {
    ctx.fillStyle = 'rgba(60,35,20,.16)';
    ctx.beginPath();
    ctx.ellipse(0, 261 * scale, 46 * scale, 8 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const jump = state === 'celebrate' ? Math.abs(Math.sin(time * 6)) * 15 : 0;
  ctx.drawImage(img, -128*s, -(18+jump)*s, 256*s, 256*s);
  ctx.restore();
}
