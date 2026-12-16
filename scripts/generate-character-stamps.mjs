/**
 * generate-character-stamps.mjs
 * Gera carimbos vetoriais circulares (estilo assets/Dragon/stamps/*.svg)
 * com o visual Arcos atualizado de todos os 9 Mestres e 8 Heróis da Ilha Lua.
 *
 * Uso: node scripts/generate-character-stamps.mjs
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { MASTER_NPC_CONFIGS } from '../src/engine/animation/NPCAppearanceGenerator.js';
import { draw, svg } from '../src/engine/animation/Arcos.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT_DIR, 'assets', 'characters', 'stamps');

function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  }
  return h >>> 0;
}

function createRng(seedStr) {
  let h = hashSeed(seedStr);
  return function () {
    h += 0x6D2B79F5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildInkMask(id, rng) {
  const parts = ['<rect x="0" y="0" width="100" height="100" fill="#fff"/>'];
  // Edge wear ellipses around the outer stamp ring (r ~ 40..49)
  for (let i = 0; i < 64; i++) {
    const angle = rng() * Math.PI * 2;
    const radius = 40 + rng() * 9.2;
    const cx = (50 + Math.cos(angle) * radius).toFixed(1);
    const cy = (50 + Math.sin(angle) * radius).toFixed(1);
    const rx = (0.5 + rng() * 1.35).toFixed(2);
    const ry = (0.38 + rng() * 0.85).toFixed(2);
    const rot = Math.floor(rng() * 180);
    const op = (0.48 + rng() * 0.46).toFixed(2);
    parts.push(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${cx} ${cy})" fill="#000" opacity="${op}"/>`);
  }
  // Subtle interior paper grain specks
  for (let i = 0; i < 95; i++) {
    const angle = rng() * Math.PI * 2;
    const radius = Math.sqrt(rng()) * 39.5;
    const cx = (50 + Math.cos(angle) * radius).toFixed(1);
    const cy = (50 + Math.sin(angle) * radius).toFixed(1);
    const r = (0.28 + rng() * 0.68).toFixed(2);
    const op = (0.22 + rng() * 0.36).toFixed(2);
    parts.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="#000" opacity="${op}"/>`);
  }
  return `<mask id="${id}-stamp-ink-mask">${parts.join('')}</mask>`;
}

function buildBackdropDots(rng, accentColor) {
  const parts = [];
  for (let i = 0; i < 24; i++) {
    const angle = rng() * Math.PI * 2;
    const radius = 14 + rng() * 26;
    const cx = (50 + Math.cos(angle) * radius).toFixed(1);
    const cy = (50 + Math.sin(angle) * radius).toFixed(1);
    const r = (0.36 + rng() * 0.62).toFixed(2);
    const op = (0.24 + rng() * 0.42).toFixed(2);
    parts.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${accentColor}" opacity="${op}"/>`);
  }
  return parts.join('');
}

function generateStampSvg(id, profile) {
  const rng = createRng(`stamp:${id}`);
  const noiseSeed = (hashSeed(id) % 900) + 100;
  const ringColor = '#0e9aa7';

  // Render Arcos character in front idle pose
  const rawArcos = svg(draw(profile.arcos, 'south', 'idle', 0), 256, 256, id);
  const defsMatch = rawArcos.match(/<defs>([\s\S]*?)<\/defs>/);
  const arcosDefs = defsMatch ? defsMatch[1] : '';
  const arcosBody = rawArcos
    .replace(/^<svg\b[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '')
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<defs>[\s\S]*?<\/defs>/, '');

  const inkMask = buildInkMask(id, rng);
  const backdropDots = buildBackdropDots(rng, ringColor);

  // Frame head + hat + collar centered in (50, 50) within r=41.8 clip
  const scale = 0.62;
  const tx = (50 - 128 * scale).toFixed(2);
  const ty = (52 - 88 * scale).toFixed(2);

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="${profile.name}">`,
    `<title>Carimbo · ${profile.name}</title>`,
    `<defs>`,
    `<clipPath id="${id}-stamp-clip"><circle cx="50" cy="50" r="41.8"/></clipPath>`,
    `<filter id="${id}-stamp-grain" x="-6%" y="-6%" width="112%" height="112%">`,
    `<feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="${noiseSeed}" result="noise"/>`,
    `<feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.35 -0.62" in="noise" result="specks"/>`,
    `<feComposite in="SourceGraphic" in2="specks" operator="out"/>`,
    `</filter>`,
    inkMask,
    arcosDefs,
    `</defs>`,
    `<circle cx="50" cy="50" r="49" fill="#fff0d0"/>`,
    `<g mask="url(#${id}-stamp-ink-mask)" filter="url(#${id}-stamp-grain)">`,
    `<g clip-path="url(#${id}-stamp-clip)">`,
    backdropDots,
    `<g transform="translate(${tx} ${ty}) scale(${scale})">${arcosBody}</g>`,
    `</g>`,
    `<g fill="none">`,
    `<circle cx="50" cy="50" r="47" stroke="${ringColor}" stroke-width="3.8"/>`,
    `<circle cx="50" cy="50" r="42.7" stroke="${ringColor}" stroke-width="1.5"/>`,
    `</g>`,
    `</g>`,
    `</svg>`,
  ].join('');
}

const EXTRA_HERO_STAMPS = {
  hero_misty: {
    name: 'Misty',
    arcos: {
      skin: 1,
      hair: 1,
      color: 1,
      eyes: 2,
      nose: 0,
      cheek: 0,
      mouth: 0,
      glasses: 0,
      top: 1,
      bottom: 0,
      shoe: 0,
      hat: 3,
      neckwear: 0,
      bag: 2,
      trousers: 0,
      laces: 1,
      waist: 0,
      badge: 0,
      wrists: 0,
    },
  },
};

fs.mkdirSync(OUT_DIR, { recursive: true });

let count = 0;
for (const [id, profile] of Object.entries({ ...MASTER_NPC_CONFIGS, ...EXTRA_HERO_STAMPS })) {
  if (!profile?.arcos) {
    throw new Error(`Missing Arcos profile for ${id}`);
  }
  const markup = generateStampSvg(id, profile);
  if (markup.includes('NaN') || markup.includes('undefined')) {
    throw new Error(`Invalid SVG output for ${id}`);
  }
  const outPath = path.join(OUT_DIR, `${id}.svg`);
  fs.writeFileSync(outPath, markup, 'utf8');
  count++;
}

console.log(`Generated ${count} character stamps in ${path.relative(ROOT_DIR, OUT_DIR)}/`);
