/**
 * export-character-svgs.mjs
 * Gera arquivos SVG vetoriais fiéis ao renderizador atual (ModularAvatarRenderer.js)
 * para todos os NPCs Mestres e Heróis do KidsLearnCode.
 *
 * Uso: node scripts/export-character-svgs.mjs
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { DEFAULT_AVATAR_CONFIG } from '../src/engine/animation/AvatarConfig.js';
import { PLAYABLE_HEROES, VILLAGE_NPCS } from '../src/engine/CharacterRegistry.js';
import { SkeletonRig } from '../src/engine/animation/SkeletonRig.js';
import {
  SVG_HEADS,
  SVG_EYES,
  SVG_NOSES,
  SVG_MOUTHS,
  SVG_BLUSHES,
  getHeadSvgContent,
  getHeadBackSvgContent,
  getEyeSvgContent,
  getNoseSvgContent,
  getMouthSvgContent,
  getBlushSvgContent
} from '../src/engine/animation/CharacterSvgAssets.js';
import { SVG_TOPS } from '../src/engine/animation/SvgAssetCatalog.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const OUT_DIR = path.join(ROOT_DIR, 'assets', 'characters', 'visual-atual');
const NPCS_DIR = path.join(OUT_DIR, 'npcs');
const HEROIS_DIR = path.join(OUT_DIR, 'herois');

const HAIR_CLIP_Y = {
  head_12: 430,
  head_14: 455,
  head_15: 430
};

function radToDeg(rad) {
  return (rad * 180) / Math.PI;
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function slugify(str) {
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/**
 * Converte um documento SVG completo em um <svg> aninhado seguro,
 * com namespace único para IDs internos (clipPath, mask, filter, gradient).
 */
function embedSvg(rawSvg, x, y, width, height, idPrefix) {
  if (!rawSvg) return '';
  let cleaned = rawSvg
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
    .trim();

  // Extrai viewBox original se existir
  const svgOpenMatch = cleaned.match(/<svg\b([^>]*)>/i);
  if (!svgOpenMatch) return '';

  const attrs = svgOpenMatch[1];
  const vbMatch = attrs.match(/\bviewBox=["']([^"']+)["']/i);
  const viewBox = vbMatch ? vbMatch[1] : `0 0 ${width} ${height}`;

  // Extrai conteúdo interno e remove atributos proprietários sem namespace (ex: serif:id, affinity:id)
  let inner = cleaned
    .replace(/^<svg\b[^>]*>/i, '')
    .replace(/<\/svg>\s*$/i, '')
    .replace(/\s+(?:serif|affinity):[a-zA-Z0-9_-]+="[^"]*"/g, '')
    .trim();

  // Namespaceia IDs internos para evitar colisões ao compor múltiplos SVGs
  if (idPrefix) {
    const ids = new Set();
    for (const m of inner.matchAll(/\bid="([^"]+)"/g)) {
      ids.add(m[1]);
    }
    for (const id of ids) {
      const safeId = `${idPrefix}_${id}`;
      const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      inner = inner
        .replace(new RegExp(`\\bid="${escaped}"`, 'g'), `id="${safeId}"`)
        .replace(new RegExp(`url\\(#${escaped}\\)`, 'g'), `url(#${safeId})`)
        .replace(new RegExp(`(xlink:)?href="#${escaped}"`, 'g'), `$1href="#${safeId}"`);
    }
  }

  return `<svg x="${x}" y="${y}" width="${width}" height="${height}" viewBox="${viewBox}" overflow="visible">${inner}</svg>`;
}

function getLensRgba(hexOrRgb, alpha) {
  if (hexOrRgb && hexOrRgb.startsWith('#')) {
    let hex = hexOrRgb.slice(1);
    if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
    const num = parseInt(hex, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(2)})`;
  }
  return hexOrRgb;
}

function renderLegClothingAndShoeSvg(bottomColor, shoeColor, shoeTrim, bottomStyle, shoesStyle, side) {
  const parts = [];

  // 1. Calça / Shorts
  if (bottomStyle === 'pants_cargo') {
    parts.push(`<rect x="-85" y="0" width="170" height="440" rx="12" fill="${bottomColor}" />`);
    const bx = side === 'left' ? -95 : 55;
    parts.push(`<rect x="${bx}" y="150" width="40" height="100" fill="#1d4ed8" />`);
  } else if (bottomStyle === 'skinny_jeans') {
    parts.push(`<rect x="-75" y="0" width="150" height="435" rx="10" fill="${bottomColor}" />`);
  } else if (bottomStyle === 'wide_leg') {
    parts.push(`<rect x="-98" y="0" width="196" height="445" rx="14" fill="${bottomColor}" />`);
  } else if (bottomStyle === 'calca_jogger') {
    parts.push(`<rect x="-88" y="0" width="176" height="420" rx="14" fill="${bottomColor}" />`);
    parts.push(`<rect x="-75" y="415" width="150" height="25" rx="6" fill="#1e293b" />`);
  } else if (bottomStyle === 'shorts_bermuda') {
    parts.push(`<rect x="-85" y="0" width="170" height="250" rx="10" fill="${bottomColor}" />`);
  } else if (bottomStyle === 'shorts_esporte') {
    parts.push(`<rect x="-85" y="0" width="170" height="140" rx="10" fill="${bottomColor}" />`);
    const sx = side === 'left' ? -85 : 71;
    parts.push(`<rect x="${sx}" y="0" width="14" height="140" fill="#ffffff" />`);
  } else if (bottomStyle === 'shorts_praia') {
    parts.push(`<rect x="-86" y="0" width="172" height="135" rx="12" fill="${bottomColor}" />`);
  } else if (bottomStyle === 'saia_longa' || bottomStyle === 'skirt_pleated') {
    // Saias deixam as pernas livres
  } else {
    // shorts_denim
    parts.push(`<rect x="-85" y="0" width="170" height="150" rx="8" fill="${bottomColor}" />`);
  }

  // 2. Calçado / Sapato
  if (shoesStyle === 'boots_hunter') {
    parts.push(`<rect x="-85" y="370" width="170" height="180" rx="20" fill="${shoeColor}" />`);
    parts.push(`<rect x="-45" y="410" width="90" height="20" fill="#f59e0b" />`);
    parts.push(`<rect x="-90" y="525" width="180" height="25" fill="#0f172a" />`);
  } else if (shoesStyle === 'sandals_beach') {
    parts.push(`<rect x="-85" y="510" width="170" height="40" rx="15" fill="${shoeColor}" />`);
    parts.push(`<path d="M-65 510 L0 430 L65 510" fill="none" stroke="#ffffff" stroke-width="14" />`);
  } else {
    // sneakers_classic
    parts.push(`<rect x="-80" y="420" width="160" height="130" rx="25" fill="${shoeColor}" />`);
    parts.push(`<rect x="-85" y="515" width="170" height="35" fill="${shoeTrim}" />`);
    parts.push(`<circle cx="0" cy="450" r="20" fill="${shoeTrim}" />`);
  }

  return parts.join('\n      ');
}

function renderTorsoBottomSvg(cfg, topDef) {
  const topStyle = cfg.topStyle || 'top_tee';
  const bottomColor = cfg.bottomColor || '#2563eb';
  const bottomStyle = cfg.bottomStyle || 'shorts_denim';
  const isDress =
    topStyle === 'top_cupcake_dress' ||
    topDef.baseId === 'top_cupcake_dress' ||
    (topDef.id && topDef.id.startsWith('top_cupcake_dress'));

  if (isDress) return '';

  const parts = [];
  if (bottomStyle === 'skirt_pleated') {
    parts.push(`<polygon points="-195,190 195,190 260,360 -260,360" fill="${bottomColor}" />`);
    for (const px of [-130, -65, 0, 65, 130]) {
      parts.push(
        `<line x1="${px * 0.8}" y1="200" x2="${px * 1.25}" y2="360" stroke="rgba(255,255,255,0.35)" stroke-width="6" />`
      );
    }
  } else if (bottomStyle === 'saia_longa') {
    parts.push(`<polygon points="-195,190 195,190 290,480 -290,480" fill="${bottomColor}" />`);
    parts.push(
      `<path d="M-280 470 Q0 490 280 470" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="8" />`
    );
  } else if (bottomStyle === 'pants_cargo') {
    parts.push(`<polygon points="-195,190 195,190 185,320 -185,320" fill="${bottomColor}" />`);
    parts.push(`<rect x="-150" y="205" width="300" height="22" fill="#1e293b" />`);
  } else if (bottomStyle === 'calca_jogger') {
    parts.push(`<polygon points="-195,190 195,190 185,320 -185,320" fill="${bottomColor}" />`);
    parts.push(
      `<path d="M-30 210 L0 235 L30 210" fill="none" stroke="rgba(255,255,255,0.6)" stroke-width="6" />`
    );
  } else if (bottomStyle === 'skinny_jeans' || bottomStyle === 'wide_leg') {
    parts.push(`<polygon points="-195,190 195,190 185,320 -185,320" fill="${bottomColor}" />`);
    parts.push(`<circle cx="0" cy="215" r="8" fill="#f59e0b" />`);
  } else if (bottomStyle === 'shorts_bermuda') {
    parts.push(`<polygon points="-195,190 195,190 185,330 -185,330" fill="${bottomColor}" />`);
    parts.push(
      `<line x1="-180" y1="315" x2="180" y2="315" stroke="rgba(255,255,255,0.35)" stroke-width="5" />`
    );
  } else if (bottomStyle === 'shorts_esporte') {
    parts.push(`<polygon points="-195,190 195,190 180,300 -180,300" fill="${bottomColor}" />`);
    parts.push(`<rect x="-195" y="190" width="16" height="110" fill="#ffffff" />`);
    parts.push(`<rect x="179" y="190" width="16" height="110" fill="#ffffff" />`);
  } else if (bottomStyle === 'shorts_praia') {
    parts.push(`<polygon points="-195,190 195,190 180,295 -180,295" fill="${bottomColor}" />`);
    parts.push(
      `<rect x="-190" y="192" width="380" height="18" fill="none" stroke="#ffffff" stroke-width="4" />`
    );
  } else {
    // shorts_denim
    parts.push(`<polygon points="-195,190 195,190 180,310 -180,310" fill="${bottomColor}" />`);
    parts.push(
      `<line x1="-175" y1="300" x2="175" y2="300" stroke="rgba(255,255,255,0.35)" stroke-width="6" />`
    );
  }

  return parts.join('\n      ');
}

function renderTopSvg(cfg, topDef, idPrefix) {
  const topStyle = cfg.topStyle || 'top_tee';
  const primary = cfg.topColorPrimary || topDef.primaryColor || '#19c8b9';
  const secondary = cfg.topColorSecondary || topDef.secondaryColor || '#ffffff';

  const topPath =
    (topDef.sleeveType === 'none' ? topDef.fullPath : topDef.torsoPath) ||
    topDef.torsoPath ||
    topDef.fullPath ||
    `assets/Tops/${topDef.folder || 'Tee'}/${topDef.id}_torso.svg`;

  const absTopPath = path.join(ROOT_DIR, topPath);
  let rawSvg = topDef.torsoSvgContent || topDef.svgContent || '';
  if (!rawSvg && fs.existsSync(absTopPath)) {
    rawSvg = fs.readFileSync(absTopPath, 'utf8');
  }

  const isDress =
    topStyle === 'top_cupcake_dress' ||
    topDef.baseId === 'top_cupcake_dress' ||
    (topDef.id && topDef.id.startsWith('top_cupcake_dress'));
  const isCropTop =
    topStyle === 'top_crop_top' ||
    topDef.baseId === 'top_crop_top' ||
    (topDef.id && topDef.id.startsWith('top_crop_top')) ||
    topDef.sleeveType === 'none';

  const scaleX = 4.1;
  const scaleY =
    isDress || isCropTop || topStyle.includes('sweater') || (topDef.id && topDef.id.includes('sweater'))
      ? 4.1
      : 4.8;
  const fullW = topDef.w * scaleX;
  const fullH = topDef.h * scaleY;

  if (rawSvg) {
    let tinted = rawSvg;
    if (topDef.primaryColor && primary && topDef.primaryColor.toLowerCase() !== primary.toLowerCase()) {
      tinted = tinted.replace(new RegExp(topDef.primaryColor, 'gi'), primary);
    }
    if (
      topDef.secondaryColor &&
      secondary &&
      topDef.secondaryColor.toLowerCase() !== secondary.toLowerCase()
    ) {
      tinted = tinted.replace(new RegExp(topDef.secondaryColor, 'gi'), secondary);
    }
    return embedSvg(tinted, -fullW / 2, -280, fullW, fullH, `${idPrefix}_top`);
  }

  return '';
}

function renderGlassesSvg(cfg) {
  if (!cfg.glassesStyle || cfg.glassesStyle === 'none') return '';

  const frameColor = cfg.glassesColor || '#5c3c26';
  const lensBase =
    cfg.glassesLensColor || (cfg.glassesStyle === 'sunglasses_cool' ? '#0f172a' : '#ffffff');
  const opacityPct =
    cfg.glassesLensOpacity !== undefined && cfg.glassesLensOpacity !== null
      ? Number(cfg.glassesLensOpacity)
      : 85;
  const lensAlpha = Math.max(0, Math.min(100, opacityPct)) / 100;
  const lensFill = getLensRgba(lensBase, lensAlpha);

  const parts = [];
  switch (cfg.glassesStyle) {
    case 'square_frame': {
      for (const gx of [-175, 185]) {
        parts.push(
          `<rect x="${gx - 90}" y="-15" width="180" height="140" rx="16" fill="${lensFill}" stroke="${frameColor}" stroke-width="16" />`
        );
      }
      parts.push(`<line x1="-85" y1="45" x2="95" y2="45" stroke="${frameColor}" stroke-width="16" />`);
      break;
    }
    case 'monoculo': {
      parts.push(
        `<circle cx="185" cy="55" r="95" fill="${lensFill}" stroke="${frameColor}" stroke-width="16" />`
      );
      parts.push(
        `<path d="M185 150 Q160 240 110 310" fill="none" stroke="${frameColor}" stroke-width="8" />`
      );
      break;
    }
    case 'sunglasses_cool': {
      for (const gx of [-175, 185]) {
        parts.push(
          `<rect x="${gx - 90}" y="-20" width="180" height="150" rx="36" fill="${lensFill}" stroke="${frameColor}" stroke-width="16" />`
        );
      }
      parts.push(`<line x1="-80" y1="55" x2="90" y2="55" stroke="${frameColor}" stroke-width="16" />`);
      break;
    }
    case 'round_wire':
    default: {
      for (const gx of [-175, 185]) {
        parts.push(
          `<circle cx="${gx}" cy="55" r="100" fill="${lensFill}" stroke="${frameColor}" stroke-width="16" />`
        );
      }
      parts.push(`<line x1="-75" y1="55" x2="85" y2="55" stroke="${frameColor}" stroke-width="16" />`);
      break;
    }
  }
  return parts.join('\n      ');
}

/**
 * Monta o conteúdo interno SVG (no espaço 2500x2500 do ModularAvatarRenderer)
 * para um personagem na pose idle frontal (south).
 */
function buildCharacterGroupSvg(cfg, idPrefix) {
  const rig = new SkeletonRig();
  const pose = rig.evaluate('idle', 'south', 0);

  const skin = cfg.skinTone || '#ffd0a8';
  const hair = cfg.hairColor || '#3d2314';
  const headId = cfg.headStyle || 'head_01';
  const headDef = SVG_HEADS.find(h => h.id === headId) || SVG_HEADS[0];

  const topStyle = cfg.topStyle || 'top_tee';
  const topDef = SVG_TOPS.find(t => t.id === topStyle || t.baseId === topStyle) || SVG_TOPS[0];
  const primary = cfg.topColorPrimary || topDef.primaryColor || '#19c8b9';
  const hasSleeves = topDef.sleeveType && topDef.sleeveType !== 'none';

  const bottomColor = cfg.bottomColor || '#2563eb';
  const bottomStyle = cfg.bottomStyle || 'shorts_denim';
  const shoeColor = cfg.shoesColor || '#ea580c';
  const shoeTrim = cfg.shoesTrim || '#ffffff';
  const shoesStyle = cfg.shoesStyle || 'sneakers_classic';

  const rootDeg = radToDeg(pose.root.rot);
  const headDeg = radToDeg(pose.head.rot);
  const armLDeg = radToDeg(pose.arm_l.rot);
  const armRDeg = radToDeg(pose.arm_r.rot);
  const legLDeg = radToDeg(pose.hip_l.rot + pose.leg_l.rot);
  const legRDeg = radToDeg(pose.hip_r.rot + pose.leg_r.rot);
  const liftL = pose.hip_l && pose.hip_l.y !== undefined ? (pose.hip_l.y - 6) * 15 : 0;
  const liftR = pose.hip_r && pose.hip_r.y !== undefined ? (pose.hip_r.y - 6) * 15 : 0;

  // Dimensões do head SVG
  const headParts = (headDef.viewBox || '0 0 970 823').split(' ').map(Number);
  const [hvx, hvy, hvw, hvh] =
    headParts.length === 4 ? headParts : [0, 0, headParts[0], headParts[1]];
  const hcx = headDef.cx !== undefined ? headDef.cx : hvw / 2;
  const hcy = headDef.cy !== undefined ? headDef.cy : 350;

  // 0. Back Hair
  const backHairRaw = getHeadBackSvgContent(headId, hair);
  const backHairSvg = backHairRaw
    ? embedSvg(backHairRaw, hvx - hcx, hvy - hcy, hvw, hvh, `${idPrefix}_backhair`)
    : '';

  // 4. Head Front
  const headFrontRaw = getHeadSvgContent(headId, skin, hair, false);
  const headFrontSvg = embedSvg(
    headFrontRaw,
    hvx - hcx,
    hvy - hcy,
    hvw,
    hvh,
    `${idPrefix}_head`
  );

  // Face features
  let blushSvg = '';
  if (cfg.cheeksShape && cfg.cheeksShape !== 'none') {
    const blushDef = SVG_BLUSHES.find(b => b.id === cfg.cheeksShape) || SVG_BLUSHES[0];
    const [, , bvw, bvh] = blushDef.viewBox.split(' ').map(Number);
    blushSvg = embedSvg(
      getBlushSvgContent(cfg.cheeksShape),
      -bvw * 2.2,
      135 - (bvh * 2.2) / 2,
      bvw * 4.4,
      bvh * 4.4,
      `${idPrefix}_blush`
    );
  }

  const eyeId = cfg.eyeShape || 'olhos_1';
  const eyeColor = cfg.eyeColor || '#8C501D';
  const eyeDef = SVG_EYES.find(e => e.id === eyeId) || SVG_EYES[0];
  const [, , evw, evh] = eyeDef.viewBox.split(' ').map(Number);
  const eyesSvg = embedSvg(
    getEyeSvgContent(eyeId, eyeColor),
    -evw * 2.4,
    15 - (evh * 2.4) / 2,
    evw * 4.8,
    evh * 4.8,
    `${idPrefix}_eyes`
  );

  const noseId = cfg.noseShape || 'nariz_1';
  const noseDef = SVG_NOSES.find(n => n.id === noseId) || SVG_NOSES[0];
  const [, , nvw, nvh] = noseDef.viewBox.split(' ').map(Number);
  const noseSvg = embedSvg(
    getNoseSvgContent(noseId),
    -nvw * 2.4,
    110 - (nvh * 2.4) / 2,
    nvw * 4.8,
    nvh * 4.8,
    `${idPrefix}_nose`
  );

  const mouthId = cfg.mouthShape || 'boca_1';
  const mouthDef = SVG_MOUTHS.find(m => m.id === mouthId) || SVG_MOUTHS[0];
  const [, , mvw, mvh] = mouthDef.viewBox.split(' ').map(Number);
  const mouthSvg = embedSvg(
    getMouthSvgContent(mouthId),
    -mvw * 2.4,
    225 - (mvh * 2.4) / 2,
    mvw * 4.8,
    mvh * 4.8,
    `${idPrefix}_mouth`
  );

  const glassesSvg = renderGlassesSvg(cfg);

  const hairClipY = HAIR_CLIP_Y[headId];
  const clipDef =
    hairClipY !== undefined
      ? `<defs><clipPath id="${idPrefix}_hair_clip"><rect x="-1500" y="-900" width="3000" height="${900 + hairClipY}" /></clipPath></defs>`
      : '';
  const clipAttr = hairClipY !== undefined ? ` clip-path="url(#${idPrefix}_hair_clip)"` : '';

  const sleeveL = hasSleeves
    ? topDef.sleeveType === 'long'
      ? `<path d="M0 0C55 15 75 55 50 95L-205 385C-225 405 -265 395 -285 365C-300 335 -290 300 -265 285L-20 0C-10 -5 0 0 0 0Z" fill="${primary}" />`
      : `<path d="M0 0C55 15 75 55 50 95L-130 240C-150 255 -185 245 -200 220C-210 195 -195 165 -170 150L-20 0C-10 -5 0 0 0 0Z" fill="${primary}" />`
    : '';

  const sleeveR = hasSleeves
    ? topDef.sleeveType === 'long'
      ? `<path d="M0 0C-55 15 -75 55 -50 95L205 385C225 405 265 395 285 365C300 335 290 300 265 285L20 0C10 -5 0 0 0 0Z" fill="${primary}" />`
      : `<path d="M0 0C-55 15 -75 55 -50 95L130 240C150 255 185 245 200 220C210 195 195 165 170 150L20 0C10 -5 0 0 0 0Z" fill="${primary}" />`
    : '';

  return `${clipDef}
  <g id="${idPrefix}_character">
    <!-- Sombra no chão -->
    <ellipse cx="1250" cy="2140" rx="${420 * pose.shadow.scale}" ry="${130 * pose.shadow.scale}" fill="rgba(0, 0, 0, 0.22)" />

    <!-- 0. Cabelo Traseiro -->
    <g id="${idPrefix}_back_hair_layer" transform="translate(1250, 760) rotate(${headDeg})">
      ${backHairSvg}
    </g>

    <!-- 1. Pernas e Pés -->
    <g id="${idPrefix}_legs_layer">
      <g transform="translate(1145, ${1600 + liftL}) rotate(${legLDeg})">
        <path d="M-80 70C-80 0 80 0 80 70L60 440C60 465 -70 465 -70 440L-80 70Z" fill="${skin}" />
        <path d="M-75 430C-75 390 65 390 65 430C75 475 70 535 20 548C-20 550 -80 530 -75 430Z" fill="${skin}" />
        ${renderLegClothingAndShoeSvg(bottomColor, shoeColor, shoeTrim, bottomStyle, shoesStyle, 'left')}
      </g>
      <g transform="translate(1355, ${1600 + liftR}) rotate(${legRDeg})">
        <path d="M-80 70C-80 0 80 0 80 70L70 440C70 465 -60 465 -60 440L-80 70Z" fill="${skin}" />
        <path d="M-65 430C-65 390 75 390 75 430C80 475 75 535 30 548C-10 550 -70 530 -65 430Z" fill="${skin}" />
        ${renderLegClothingAndShoeSvg(bottomColor, shoeColor, shoeTrim, bottomStyle, shoesStyle, 'right')}
      </g>
    </g>

    <!-- 2. Pescoço, Tronco e Parte Inferior -->
    <g id="${idPrefix}_torso_layer" transform="translate(1250, 1450) rotate(${rootDeg})">
      <rect x="-120" y="-370" width="240" height="180" fill="${skin}" />
      <path d="M-100 -280C-50 -290 50 -290 100 -280C160 -250 200 -130 205 10C215 130 180 245 90 275C40 290 -40 290 -90 275C-180 245 -215 130 -205 10C-200 -130 -160 -250 -100 -280Z" fill="${skin}" />
      ${renderTorsoBottomSvg(cfg, topDef)}
    </g>

    <!-- 3. Braços e Mangas -->
    <g id="${idPrefix}_arms_layer" transform="translate(1250, 1450) rotate(${rootDeg})">
      <g transform="translate(-130, -255) rotate(${armLDeg})">
        <path d="M0 0C35 10 50 50 30 85L-230 395C-250 417 -285 407 -300 380C-315 353 -305 320 -278 305L-28 10C-20 3 -10 0 0 0Z" fill="${skin}" />
        <circle cx="-300" cy="405" r="62" fill="${skin}" />
        ${sleeveL}
      </g>
      <g transform="translate(130, -255) rotate(${armRDeg})">
        <path d="M0 0C-35 10 -50 50 -30 85L230 395C250 417 285 407 300 380C315 353 305 320 278 305L28 10C20 3 10 0 0 0Z" fill="${skin}" />
        <circle cx="300" cy="405" r="62" fill="${skin}" />
        ${sleeveR}
      </g>
    </g>

    <!-- 4. Cabeça, Feições e Óculos -->
    <g id="${idPrefix}_head_layer" transform="translate(1250, 760) rotate(${headDeg})">
      <g${clipAttr}>
        ${headFrontSvg}
        ${blushSvg}
        ${eyesSvg}
        ${noseSvg}
        ${mouthSvg}
        ${glassesSvg}
      </g>
    </g>

    <!-- 4.1 Pescoço Frontal -->
    <g id="${idPrefix}_neck_front_layer" transform="translate(1250, 1450) rotate(${rootDeg})">
      <rect x="-120" y="-370" width="240" height="180" fill="${skin}" />
    </g>

    <!-- 4.2 Camisa / Top na Frente do Pescoço -->
    <g id="${idPrefix}_top_front_layer" transform="translate(1250, 1450) rotate(${rootDeg})">
      ${renderTopSvg(cfg, topDef, idPrefix)}
    </g>
  </g>`;
}

function buildStandaloneSvg(entry, idPrefix) {
  const groupContent = buildCharacterGroupSvg(entry.avatarConfig, idPrefix);
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="550 180 1400 2140" width="560" height="856">
  <title>${escapeXml(entry.name)} (${escapeXml(entry.id)})</title>
  <desc>${escapeXml(entry.role || '')}</desc>
${groupContent}
</svg>
`;
}

function buildCatalogSheetSvg(npcs, heroes) {
  const cols = 5;
  const cardW = 300;
  const cardH = 420;
  const gap = 24;
  const padX = 40;
  const headerH = 95;
  const sectionHeaderH = 56;

  const npcRows = Math.ceil(npcs.length / cols);
  const heroRows = Math.ceil(heroes.length / cols);

  const totalW = padX * 2 + cols * cardW + (cols - 1) * gap;
  const npcsSectionY = headerH + 20;
  const heroesSectionY = npcsSectionY + sectionHeaderH + npcRows * (cardH + gap) + 24;
  const totalH = heroesSectionY + sectionHeaderH + heroRows * (cardH + gap) + 40;

  const renderSection = (items, startY, sectionTitle, badgeColor, badgeText) => {
    const out = [];
    out.push(`
  <g transform="translate(${padX}, ${startY})">
    <rect x="0" y="0" width="10" height="34" rx="5" fill="${badgeColor}" />
    <text x="22" y="25" font-family="Nunito, Outfit, -apple-system, BlinkMacSystemFont, sans-serif" font-size="26" font-weight="800" fill="#794f27">${escapeXml(sectionTitle)}</text>
  </g>`);

    items.forEach((item, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = padX + col * (cardW + gap);
      const y = startY + sectionHeaderH + row * (cardH + gap);
      const prefix = `sheet_${slugify(item.id)}`;
      const charGroup = buildCharacterGroupSvg(item.avatarConfig, prefix);

      // Escala o viewBox (550 180 1400 2140) dentro de 260x300
      out.push(`
  <g transform="translate(${x}, ${y})">
    <rect x="0" y="0" width="${cardW}" height="${cardH}" rx="20" fill="#fdfbf7" stroke="#c4b89e" stroke-width="2.5" />
    <rect x="14" y="14" width="${cardW - 28}" height="312" rx="14" fill="#f7f3df" />
    <svg x="20" y="18" width="${cardW - 40}" height="304" viewBox="550 180 1400 2140">
      ${charGroup}
    </svg>
    <rect x="14" y="14" width="76" height="24" rx="12" fill="${badgeColor}" />
    <text x="52" y="30" text-anchor="middle" font-family="Nunito, Outfit, sans-serif" font-size="11" font-weight="800" fill="#ffffff">${escapeXml(badgeText)}</text>
    <text x="${cardW / 2}" y="356" text-anchor="middle" font-family="Nunito, Outfit, sans-serif" font-size="17" font-weight="800" fill="#794f27">${escapeXml(item.name)}</text>
    <text x="${cardW / 2}" y="378" text-anchor="middle" font-family="Nunito, Outfit, sans-serif" font-size="10.5" font-weight="600" fill="#8a7b66">${escapeXml((item.role || '').length > 44 ? (item.role || '').slice(0, 41) + '...' : (item.role || ''))}</text>
    <text x="${cardW / 2}" y="399" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" fill="#a08f78">${escapeXml(item.id)}</text>
  </g>`);
    });

    return out.join('\n');
  };

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${totalW} ${totalH}" width="${totalW}" height="${totalH}">
  <title>Catálogo Visual Atual — NPCs e Heróis (KidsLearnCode)</title>
  <rect x="0" y="0" width="${totalW}" height="${totalH}" fill="#f8f8f0" />
  <rect x="0" y="0" width="${totalW}" height="${headerH}" fill="#7a583e" />
  <text x="${padX}" y="46" font-family="Nunito, Outfit, -apple-system, BlinkMacSystemFont, sans-serif" font-size="30" font-weight="900" fill="#fdfbf7">KidsLearnCode — Visual Atual de NPCs e Heróis</text>
  <text x="${padX}" y="74" font-family="Nunito, Outfit, -apple-system, BlinkMacSystemFont, sans-serif" font-size="15" font-weight="600" fill="#f7f3df">Exportado diretamente do ModularAvatarRenderer (9 NPCs Mestres + 8 Heróis da Ilha + Herói Padrão)</text>
${renderSection(npcs, npcsSectionY, 'NPCs Mestres da Ilha Lua (9)', '#19c8b9', 'NPC')}
${renderSection(heroes, heroesSectionY, 'Heróis da Ilha & Avatar Padrão (9)', '#ea580c', 'HERÓI')}
</svg>
`;
}

function main() {
  fs.mkdirSync(NPCS_DIR, { recursive: true });
  fs.mkdirSync(HEROIS_DIR, { recursive: true });

  const npcs = VILLAGE_NPCS.map(n => ({
    id: n.id,
    name: n.name,
    role: n.role,
    avatarConfig: n.avatarConfig
  }));

  const heroes = [
    ...PLAYABLE_HEROES.map(h => ({
      id: h.id,
      name: h.name,
      role: h.role,
      avatarConfig: h.avatarConfig
    })),
    {
      id: 'hero_default',
      name: 'Aventureiro (Padrão)',
      role: 'Avatar Inicial do Jogador',
      avatarConfig: DEFAULT_AVATAR_CONFIG
    }
  ];

  const generated = [];

  for (const npc of npcs) {
    const shortName = slugify(npc.name.split(',')[0]);
    const fileName = `${npc.id}_${shortName}.svg`;
    const filePath = path.join(NPCS_DIR, fileName);
    const svg = buildStandaloneSvg(npc, slugify(npc.id));
    fs.writeFileSync(filePath, svg, 'utf8');
    generated.push(filePath);
  }

  for (const hero of heroes) {
    const shortName = slugify(hero.name.split(',')[0].split('(')[0]);
    const fileName = `${hero.id}_${shortName}.svg`;
    const filePath = path.join(HEROIS_DIR, fileName);
    const svg = buildStandaloneSvg(hero, slugify(hero.id));
    fs.writeFileSync(filePath, svg, 'utf8');
    generated.push(filePath);
  }

  const catalogPath = path.join(OUT_DIR, 'catalogo-completo.svg');
  fs.writeFileSync(catalogPath, buildCatalogSheetSvg(npcs, heroes), 'utf8');
  generated.push(catalogPath);

  console.log(`Exportados ${generated.length} arquivos SVG em ${OUT_DIR}:`);
  for (const p of generated) {
    console.log(' -', path.relative(ROOT_DIR, p));
  }
}

main();
