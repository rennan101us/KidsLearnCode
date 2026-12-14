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
  hair: islandHairStart + adventurerHair,
  color: islandColorStart + adventurerHairColor,
};

// Only known choices and literal colours may reach inline SVG from a saved profile.
export function playerLook(saved = {}) {
  const look = preset(0);
  for (const [key, labels] of Object.entries(playerFields)) {
    const n = saved[key];
    look[key] = Number.isInteger(n) && n >= 0 && n < labels.length - 1 ? n : 0;
  }
  for (const key of ['skin','color','eyes','nose','mouth','cheek','top','trim','bottom','shoe','laces','glasses','lens','hat','neckwear','bag','waist','badge','wrists']) {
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
