#!/usr/bin/env node
/**
 * export-npc-assets.mjs - KidsLearnCode
 *
 * Lê `src/data/npcAppearances.json` (mesclado com os padrões oficiais de MASTER_NPC_CONFIGS)
 * e gera os 34 arquivos SVG finais:
 *   - 17 SVGs de corpo inteiro em `assets/characters/visual-atual/<slug>.svg`
 *   - 17 carimbos circulares de rosto em `assets/characters/stamps/<id>.svg`
 *
 * Uso:
 *   npm run export:npcs
 *   node tools/export-npc-assets.mjs --dry-run
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { draw, svg } from '../src/engine/animation/Arcos.js';
import { playerLook } from '../src/engine/animation/ArcosPlayer.js';
import {
  MASTER_NPC_CONFIGS,
  NPC_ASSET_SLUGS,
  applyNpcAppearanceOverrides
} from '../src/engine/animation/NPCAppearanceGenerator.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const DATA_PATH = path.join(ROOT, 'src', 'data', 'npcAppearances.json');
const VISUAL_DIR = path.join(ROOT, 'assets', 'characters', 'visual-atual');
const STAMPS_DIR = path.join(ROOT, 'assets', 'characters', 'stamps');
const DRY_RUN = process.argv.includes('--dry-run');

function extractDefsAndBody(fullSvg) {
  const defsMatch = fullSvg.match(/<defs>([\s\S]*?)<\/defs>/);
  const defsInner = defsMatch ? defsMatch[1] : '';
  const bodyStart = fullSvg.indexOf('</defs>');
  const bodyEnd = fullSvg.lastIndexOf('</svg>');
  const bodyInner = (bodyStart !== -1 && bodyEnd !== -1)
    ? fullSvg.slice(bodyStart + '</defs>'.length, bodyEnd)
    : '';
  return { defsInner, bodyInner };
}

function buildStampSvg(id, name, look) {
  const rendered = svg(draw(look, 'south', 'idle', 0), 256, 256, id);
  const { defsInner, bodyInner } = extractDefsAndBody(rendered);

  // Mantém semente determinística para textura sutil de carimbo
  let seed = 0;
  for (let i = 0; i < id.length; i++) seed = (seed * 31 + id.charCodeAt(i)) % 997;

  const stampPath = path.join(STAMPS_DIR, `${id}.svg`);
  const existing = fs.existsSync(stampPath) ? fs.readFileSync(stampPath, 'utf8') : null;

  // Se o carimbo já existir, preserva sua moldura/cor de tinta exata e substitui apenas os gradientes e o avatar Arcos
  if (existing && existing.includes('<g transform="translate(-29.36 -2.56) scale(0.62)">')) {
    const paintSplit = existing.indexOf(`<linearGradient id="${id}-paint-`);
    const radialSplit = existing.indexOf(`<radialGradient id="${id}-paint-`);
    const firstPaint = [paintSplit, radialSplit].filter(n => n !== -1).sort((a, b) => a - b)[0];
    const endDefs = existing.indexOf('</defs>');
    const avatarWrapStart = existing.indexOf('<g transform="translate(-29.36 -2.56) scale(0.62)">');
    const ringStart = existing.lastIndexOf('<g fill="none"><circle cx="50" cy="50" r="47"');

    if (firstPaint !== undefined && endDefs !== -1 && avatarWrapStart !== -1 && ringStart !== -1) {
      const beforePaints = existing.slice(0, firstPaint);
      const betweenDefsAndAvatar = existing.slice(endDefs, avatarWrapStart);
      const afterAvatar = existing.slice(ringStart);
      return `${beforePaints}${defsInner}${betweenDefsAndAvatar}<g transform="translate(-29.36 -2.56) scale(0.62)">${bodyInner}</g></g>${afterAvatar}`;
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="${name}"><title>Carimbo · ${name}</title><defs><clipPath id="${id}-stamp-clip"><circle cx="50" cy="50" r="41.8"/></clipPath><filter id="${id}-stamp-grain" x="-6%" y="-6%" width="112%" height="112%"><feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="${seed}" result="noise"/><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.35 -0.62" in="noise" result="specks"/><feComposite in="SourceGraphic" in2="specks" operator="out"/></filter>${defsInner}</defs><circle cx="50" cy="50" r="49" fill="#fff0d0"/><g filter="url(#${id}-stamp-grain)"><g clip-path="url(#${id}-stamp-clip)"><g transform="translate(-29.36 -2.56) scale(0.62)">${bodyInner}</g></g><g fill="none"><circle cx="50" cy="50" r="47" stroke="#0e9aa7" stroke-width="3.8"/><circle cx="50" cy="50" r="42.7" stroke="#0e9aa7" stroke-width="1.5"/></g></g></svg>`;
}

function main() {
  let overridesCount = 0;
  if (fs.existsSync(DATA_PATH)) {
    const raw = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
    if (raw && raw.characters && typeof raw.characters === 'object') {
      const applied = applyNpcAppearanceOverrides(raw.characters);
      overridesCount = applied.length;
    }
  }

  if (!DRY_RUN) {
    fs.mkdirSync(VISUAL_DIR, { recursive: true });
    fs.mkdirSync(STAMPS_DIR, { recursive: true });
  }

  let writtenVisuals = 0;
  let writtenStamps = 0;

  for (const [id, profile] of Object.entries(MASTER_NPC_CONFIGS)) {
    const slug = NPC_ASSET_SLUGS[id];
    if (!slug || !profile?.arcos) continue;
    const look = playerLook(profile.arcos);

    const visualSvg = svg(draw(look, 'south', 'idle', 0), 256, 256, slug);
    const stampSvg = buildStampSvg(id, profile.name || slug, look);

    const visualPath = path.join(VISUAL_DIR, `${slug}.svg`);
    const stampPath = path.join(STAMPS_DIR, `${id}.svg`);

    if (!DRY_RUN) {
      fs.writeFileSync(visualPath, visualSvg, 'utf8');
      fs.writeFileSync(stampPath, stampSvg, 'utf8');
    }
    writtenVisuals++;
    writtenStamps++;
  }

  console.log(
    `[export-npc-assets] ${DRY_RUN ? '(dry-run) ' : ''}Overrides aplicados: ${overridesCount} | Corpo inteiro: ${writtenVisuals} SVGs em assets/characters/visual-atual/ | Carimbos: ${writtenStamps} SVGs em assets/characters/stamps/`
  );
}

main();
