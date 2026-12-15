import { draw, fields, islandClothes, islandHairLooks, islandHairStart, islandColorStart, islandTopStart, preset, states, svg } from './Arcos.js';

export const playerFields = {
  ...fields,
  glasses: ['Óculos', 'Sem óculos', 'Redondos', 'Retangulares', 'Ovais', 'Óculos escuros'],
  hat: ['Cabeça', 'Sem adereço', 'Boina', 'Faixa com laço', 'Presilhas duplas',
    'Lápis de carpinteiro', 'Presilha de Flora', 'Quepe náutico', 'Gorro com pompom',
    'Fita de Lyra', 'Laço de meia-lua', 'Asinha dourada', 'Coroa lunar', 'Óculos de surf no cabelo'],
  neckwear: ['Pescoço', 'Sem adereço', 'Lenço', 'Gravata-borboleta', 'Gargantilha com rebites',
    'Cachecol de Pingo', 'Colar de concha', 'Gola rúnica', 'Colar de contas',
    'Ombreira de pelúcia e lenço', 'Gola alta com broche de morcego', 'Gola de renda', 'Lenço com pena'],
  bag: ['Bolsas', 'Sem bolsa', 'Mochila', 'Bolsa tiracolo'],
  trousers: ['Modelo', 'Shorts', 'Calça', 'Calça cargo', 'Bermuda dobrada', 'Bermuda xadrez', 'Saia Plissada', 'Shorts-Saia', 'Calça Ampla'],
  laces: ['Modelo', 'Sapato', 'Tênis', 'Bota de trilha', 'Sandália', 'Coturno plataforma', 'Botas de neve', 'Botas altas'],
  waist: ['Cintos e aventais', 'Sem acessório', 'Cinto de carpinteiro', 'Avental de forja'],
  badge: ['Broches e emblemas', 'Sem acessório', 'Paleta de tintas', 'Ovo de dragão', 'Folha dourada', 'Estrela ciano'],
  wrists: ['Pulso e antebraço', 'Sem acessório', 'Braçadeiras de couro', 'Punhos dourados'],
};

export const stylePresets = [
  {
    label: 'Emo · Coração Partido',
    look: { ...preset(4), top: 11, trousers: 1, laces: 4, hat: 3, neckwear: 3,
      bottomHex: '#483649', shoeHex: '#373044', hair: 4, colorHex: '#332331', eyesHex: '#935070',
      lacesHex: '#e88ab1', cheek: 2 },
  },
  {
    label: 'Punk · Rebite e Xadrez',
    look: { ...preset(3), top: 12, trousers: 4, laces: 4, neckwear: 3, bag: 2,
      bottomHex: '#a63e42', shoeHex: '#303238', bagHex: '#7c503e', hair: 0, colorHex: '#35736a',
      lacesHex: '#ddac65', eyes: 1, cheek: 1 },
  },
];

export const islandOutfits = islandClothes.map(([
  label, , , , , trousers, bottomHex, laces, shoeHex, accessories,
], index) => ({
  label,
  clothes: { top: islandTopStart + index, trousers, bottomHex, laces, shoeHex, ...accessories },
}));

const adventurerOutfit = islandOutfits.find(({ label }) => label === 'Aventureiro');
const [, adventurerHair, adventurerHairColor] = islandHairLooks.find(([label]) => label === 'Aventureiro Padrão');
export const defaultAdventurerLook = {
  ...adventurerOutfit.clothes,
  mouth: 3,
  hair: islandHairStart + adventurerHair,
  color: islandColorStart + adventurerHairColor,
};

const FIELD_KEYS = Object.keys(playerFields);
const HEX_KEYS = [
  'skin', 'color', 'eyes', 'brow', 'nose', 'mouth', 'cheek', 'top', 'trim', 'bottom',
  'shoe', 'laces', 'glasses', 'lens', 'hat', 'neckwear', 'bag', 'waist', 'badge', 'wrists',
];
const HEX_RE = /^#[a-f0-9]{6}$/i;

// Only known choices and literal colours may reach inline SVG from a saved profile.
export function playerLook(saved = {}) {
  const look = preset(0);
  for (const key of FIELD_KEYS) {
    const labels = playerFields[key];
    const n = saved[key];
    look[key] = Number.isInteger(n) && n >= 0 && n < labels.length - 1 ? n : 0;
  }
  for (const key of HEX_KEYS) {
    const value = saved[key + 'Hex'];
    if (typeof value === 'string' && HEX_RE.test(value)) look[key + 'Hex'] = value;
  }
  look.opacity = Number.isFinite(saved.opacity) ? Math.max(0, Math.min(1, saved.opacity)) : 0;
  return look;
}

function lookCacheId(saved) {
  if (!saved || typeof saved !== 'object') return 'default';
  let out = '';
  for (let i = 0; i < FIELD_KEYS.length; i++) {
    const k = FIELD_KEYS[i];
    out += (saved[k] ?? 0) + ',';
  }
  for (let i = 0; i < HEX_KEYS.length; i++) {
    const v = saved[HEX_KEYS[i] + 'Hex'];
    out += (v || '') + ',';
  }
  return out + (saved.opacity ?? 0);
}

export function randomLook() {
  return Object.fromEntries(Object.entries(playerFields).map(([key, labels]) =>
    [key, Math.floor(Math.random() * (labels.length - 1))]));
}

// Runtime frame cadence: keeps blink window (t in [0.73, 0.78) hits 12/16 = 0.75)
// and smooth walk cycle while cutting rasterized frames by >3x compared to export cadence.
const RUNTIME_STATES = {
  idle: [16, states.idle[1]],
  walk: [12, states.walk[1]],
  riding: [1, 0],
  celebrate: [16, states.celebrate[1]],
};

// Share pre-rasterized bitmap frames between the creator, passport and game.
// Storing offscreen <canvas> bitmaps avoids re-rasterizing complex SVG gradients every frame.
const MAX_CACHED_FRAMES = 2400;
const MAX_CONCURRENT_DECODES = 8;
const MAX_DECODES_PER_TICK = 4;
const frames = new Map();
const pendingFrames = new Set();
const lastReady = new Map();
let decodeTickTime = 0;
let decodesThisTick = 0;

function touchLRU(map, key, value, maxSize) {
  if (map.has(key)) map.delete(key);
  else if (map.size >= maxSize) map.delete(map.keys().next().value);
  map.set(key, value);
}

function scheduleFrameDecode(key, saved, canonicalDir, pose, progress, bitmapSize, force = false) {
  if (pendingFrames.has(key) || frames.has(key)) return;
  if (!force && pendingFrames.size >= MAX_CONCURRENT_DECODES) return;
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (now - decodeTickTime > 12) {
    decodeTickTime = now;
    decodesThisTick = 0;
  }
  if (!force && decodesThisTick >= MAX_DECODES_PER_TICK) return;
  decodesThisTick++;
  pendingFrames.add(key);

  const look = playerLook(saved);
  const img = new Image();
  const url = URL.createObjectURL(
    new Blob([svg(draw(look, canonicalDir, pose, progress))], { type: 'image/svg+xml' }),
  );
  img.onload = () => {
    URL.revokeObjectURL(url);
    pendingFrames.delete(key);
    if (typeof document !== 'undefined') {
      const canvas = document.createElement('canvas');
      canvas.width = bitmapSize;
      canvas.height = bitmapSize;
      const bctx = canvas.getContext('2d');
      if (bctx) {
        bctx.drawImage(img, 0, 0, bitmapSize, bitmapSize);
        touchLRU(frames, key, canvas, MAX_CACHED_FRAMES);
        return;
      }
    }
    touchLRU(frames, key, img, MAX_CACHED_FRAMES);
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    pendingFrames.delete(key);
  };
  img.src = url;
}

// Retrato síncrono (SVG data URL) enquadrado na cabeça do Arcos, para cabeçalho e perfis.
export function arcosHeadPortrait(saved) {
  const look = playerLook(saved);
  const markup = svg(draw(look, 'south', 'idle', 0), 256, 256, 'arcos-portrait')
    .replace('width="256" height="256" viewBox="0 0 256 256"', 'width="128" height="128" viewBox="62 16 132 132"');
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup);
}

// Prévia do personalizador: mantém o último quadro visível enquanto o novo visual é rasterizado
// (evita piscar/sumir) e pré-aquece os quadros da pose atual em pequenos lotes.
const stickyLast = new Map();
let stickyAny = null;
let stickyId = null;
let prewarmToken = 0;

export function resetArcosPreview() {
  stickyLast.clear();
  stickyAny = null;
  stickyId = null;
  prewarmToken++;
}

function prewarmPose(id, saved, canonicalDir, pose, count, start, bitmapSize) {
  const token = ++prewarmToken;
  const snapshot = { ...saved };
  let i = 0;
  const step = () => {
    if (token !== prewarmToken) return;
    for (let n = 0; n < 2 && i < count; n++, i++) {
      const f = (start + i) % count;
      scheduleFrameDecode(`${id}:${canonicalDir}:${pose}:${f}:${bitmapSize}`, snapshot, canonicalDir, pose, f / count, bitmapSize, true);
    }
    if (i < count) setTimeout(step, 0);
  };
  step();
}

export function renderArcos(ctx, x, y, direction, state, time, saved, scale, sticky = false) {
  const pose = state === 'run' ? 'walk' : Object.hasOwn(RUNTIME_STATES, state) ? state : 'idle';
  const [count, duration] = RUNTIME_STATES[pose];
  const frame = duration ? Math.floor(time * (state === 'run' ? 1.5 : 1) / duration * count) % count : 0;
  // West is an exact horizontal mirror of east in Arcos.js; reuse east bitmaps to cut cache usage by 25%.
  const isWest = direction === 'west';
  const canonicalDir = isWest ? 'east' : direction;
  const bitmapSize = scale > 0.6 ? 256 : 160;
  const id = lookCacheId(saved);
  const key = `${id}:${canonicalDir}:${pose}:${frame}:${bitmapSize}`;

  let bitmap = frames.get(key);
  let bitmapDir = canonicalDir;
  if (bitmap) {
    // Refresh LRU recency on hit
    frames.delete(key);
    frames.set(key, bitmap);
    touchLRU(lastReady, `${id}:${canonicalDir}`, { bitmap, dir: canonicalDir }, 512);
    touchLRU(lastReady, id, { bitmap, dir: canonicalDir }, 256);
    if (sticky) {
      stickyLast.set(`${canonicalDir}:${pose}`, bitmap);
      stickyAny = bitmap;
    }
  } else {
    scheduleFrameDecode(key, saved, canonicalDir, pose, frame / count, bitmapSize, sticky);
    // Prioriza sempre um frame já pronto da MESMA direção canônica (evita flick para outra direção ao andar)
    const sameDirEntry = lastReady.get(`${id}:${canonicalDir}`);
    if (sameDirEntry?.bitmap) {
      bitmap = sameDirEntry.bitmap;
      bitmapDir = sameDirEntry.dir;
    } else {
      const idleFallback = frames.get(`${id}:${canonicalDir}:idle:0:${bitmapSize}`);
      if (idleFallback) {
        bitmap = idleFallback;
        bitmapDir = canonicalDir;
      } else {
        const anyEntry = lastReady.get(id);
        if (anyEntry?.bitmap) {
          bitmap = anyEntry.bitmap;
          bitmapDir = anyEntry.dir;
        }
      }
    }
    if (!bitmap && sticky) {
      bitmap = stickyLast.get(`${canonicalDir}:${pose}`) || stickyAny;
      bitmapDir = canonicalDir;
    }
  }
  if (sticky && stickyId !== `${id}:${canonicalDir}:${pose}`) {
    stickyId = `${id}:${canonicalDir}:${pose}`;
    if (count > 1) prewarmPose(id, saved, canonicalDir, pose, count, frame, bitmapSize);
  }
  if (!bitmap) return;

  const s = scale * 265 / 224;
  ctx.save();
  ctx.translate(x, y);
  if (pose !== 'riding') {
    ctx.fillStyle = 'rgba(60,35,20,.16)';
    ctx.beginPath();
    ctx.ellipse(0, 261 * scale, 46 * scale, 8 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (isWest && bitmapDir === 'east') ctx.scale(-1, 1);
  ctx.drawImage(bitmap, -128 * s, -18 * s, 256 * s, 256 * s);
  ctx.restore();
}
