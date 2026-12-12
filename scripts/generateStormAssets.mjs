#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const CENARIO_DIR = path.join(ROOT, 'assets/ilha-lua/cenario');
const MANIFEST_PATH = path.join(ROOT, 'assets/ilha-lua/manifesto.json');

const C = {
  outline: '#16202e',
  slateDark: '#1e293b',
  slateMid: '#2f3e52',
  slateBase: '#3e4f65',
  slateLight: '#546881',
  slateHi: '#6b819c',
  mossDark: '#1b433e',
  mossMid: '#275d56',
  mossHi: '#397d73',
  foam: '#e0f2fe',
  foamSoft: '#7dd3fc',
  copperDark: '#7c2d12',
  copperMid: '#b45309',
  copperHi: '#f59e0b',
  ironDark: '#1e293b',
  ironMid: '#475569',
  ironHi: '#94a3b8',
  ironGleam: '#e2e8f0',
  cyanGlow: '#38bdf8',
  cyanBright: '#bae6fd',
  amberGlow: '#fbbf24'
};

function wrapSvg(w, h, title, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
  <title>${title}</title>
${body}
</svg>\n`;
}

function writeAsset(filename, content) {
  fs.writeFileSync(path.join(CENARIO_DIR, filename), content, 'utf8');
}

// 1. Storm Ground Base & Path & Moss Variations (seamless 64x64)
const groundPattern = `
  <rect x="0" y="0" width="64" height="64" fill="${C.slateBase}"/>
  <path d="M2 10 Q14 7 26 11 L24 26 Q12 29 3 25 Z" fill="${C.slateLight}" opacity="0.45"/>
  <path d="M36 6 Q50 5 60 11 L58 24 Q46 27 35 22 Z" fill="${C.slateMid}" opacity="0.55"/>
  <path d="M8 36 Q20 33 30 39 L28 55 Q16 58 6 53 Z" fill="${C.slateMid}" opacity="0.5"/>
  <path d="M38 38 Q52 35 61 41 L59 56 Q48 59 37 54 Z" fill="${C.slateLight}" opacity="0.4"/>
  <ellipse cx="18" cy="18" rx="4.5" ry="1.8" fill="${C.slateHi}" opacity="0.35"/>
  <ellipse cx="48" cy="48" rx="5" ry="2" fill="${C.slateHi}" opacity="0.3"/>
  <circle cx="32" cy="30" r="1.4" fill="${C.slateDark}" opacity="0.45"/>
  <circle cx="11" cy="50" r="1.2" fill="${C.slateDark}" opacity="0.4"/>
  <circle cx="54" cy="20" r="1.3" fill="${C.slateDark}" opacity="0.4"/>
`;

writeAsset('tile_ground_storm_stone.svg', wrapSvg(64, 64, 'Pedra Úmida da Tempestade', groundPattern));

writeAsset('tile_ground_storm_moss.svg', wrapSvg(64, 64, 'Ardósia com Musgo Marinho', `
${groundPattern}
  <path d="M6 12 Q18 6 28 15 Q24 24 12 22 Q4 20 6 12 Z" fill="${C.mossMid}" opacity="0.72"/>
  <path d="M10 13 Q17 9 23 15 Q19 19 12 18 Z" fill="${C.mossHi}" opacity="0.55"/>
  <path d="M38 38 Q50 32 58 42 Q55 53 42 52 Q34 48 38 38 Z" fill="${C.mossMid}" opacity="0.68"/>
  <path d="M42 40 Q49 36 54 43 Q50 48 43 47 Z" fill="${C.mossHi}" opacity="0.5"/>
`));

writeAsset('tile_ground_storm_path.svg', wrapSvg(64, 64, 'Caminho de Ardósia e Cobre', `
  <rect x="0" y="0" width="64" height="64" fill="${C.slateMid}"/>
  <rect x="3" y="3" width="27" height="27" rx="5" fill="${C.slateLight}" stroke="${C.slateDark}" stroke-width="1.8"/>
  <rect x="34" y="3" width="27" height="27" rx="5" fill="${C.slateBase}" stroke="${C.slateDark}" stroke-width="1.8"/>
  <rect x="3" y="34" width="27" height="27" rx="5" fill="${C.slateBase}" stroke="${C.slateDark}" stroke-width="1.8"/>
  <rect x="34" y="34" width="27" height="27" rx="5" fill="${C.slateLight}" stroke="${C.slateDark}" stroke-width="1.8"/>
  <rect x="7" y="7" width="12" height="4" rx="2" fill="${C.slateHi}" opacity="0.5"/>
  <rect x="38" y="38" width="12" height="4" rx="2" fill="${C.slateHi}" opacity="0.5"/>
  <circle cx="32" cy="32" r="3.5" fill="${C.copperMid}" stroke="${C.outline}" stroke-width="1.4"/>
  <circle cx="32" cy="32" r="1.4" fill="${C.copperHi}"/>
`));

// Irregular organic coastline edges & corners (over transparent water backdrop)
writeAsset('tile_ground_storm_stone_edge.svg', wrapSvg(64, 64, 'Borda Costeira de Ardósia', `
  <defs><clipPath id="st_edge_clip"><path d="M0 18 Q16 13 32 18 T64 18 V64 H0 Z"/></clipPath></defs>
  <path d="M0 24 Q16 19 32 24 T64 24 V30 Q48 25 32 30 T0 30 Z" fill="${C.foam}" opacity="0.38"/>
  <path d="M0 16 Q16 11 32 16 T64 16 V64 H0 Z" fill="${C.outline}"/>
  <path d="M0 18 Q16 13 32 18 T64 18 V64 H0 Z" fill="${C.slateDark}"/>
  <g clip-path="url(#st_edge_clip)">
    <g transform="translate(0, 4)">${groundPattern}</g>
  </g>
  <path d="M0 18 Q16 13 32 18 T64 18" fill="none" stroke="${C.mossHi}" stroke-width="2.5" opacity="0.75"/>
`));

writeAsset('tile_ground_storm_stone_outer_corner.svg', wrapSvg(64, 64, 'Canto Externo Costeiro de Ardósia', `
  <defs><clipPath id="st_oc_clip"><path d="M64 18 Q36 18 24 28 Q16 38 18 64 H64 Z"/></clipPath></defs>
  <path d="M64 16 Q34 16 22 26 Q14 36 16 64 H64 Z" fill="${C.outline}"/>
  <path d="M64 18 Q36 18 24 28 Q16 38 18 64 H64 Z" fill="${C.slateDark}"/>
  <g clip-path="url(#st_oc_clip)">${groundPattern}</g>
  <path d="M64 18 Q36 18 24 28 Q16 38 18 64" fill="none" stroke="${C.mossHi}" stroke-width="2.5" opacity="0.75"/>
`));

writeAsset('tile_ground_storm_stone_inner_corner.svg', wrapSvg(64, 64, 'Canto Interno Costeiro de Ardósia', `
  <defs><clipPath id="st_ic_clip"><path d="M18 0 Q18 18 0 18 V64 H64 V0 Z"/></clipPath></defs>
  <path d="M16 0 Q16 16 0 16 V64 H64 V0 Z" fill="${C.outline}"/>
  <path d="M18 0 Q18 18 0 18 V64 H64 V0 Z" fill="${C.slateDark}"/>
  <g clip-path="url(#st_ic_clip)">${groundPattern}</g>
  <path d="M18 0 Q18 18 0 18" fill="none" stroke="${C.mossHi}" stroke-width="2.5" opacity="0.75"/>
`));

// 2. Modular 2-tile-tall Storm Slate Cliff Kit (Zelda/Minish Cap style)
function slateWallStrata(x0, w) {
  return `
    <rect x="${x0}" y="0" width="${w}" height="64" fill="${C.slateDark}"/>
    <rect x="${x0 + 2}" y="0" width="${Math.max(4, w - 4)}" height="64" fill="${C.slateMid}"/>
    <path d="M${x0 + 2} 14 L${x0 + w * 0.45} 18 L${x0 + w - 2} 12" fill="none" stroke="${C.outline}" stroke-width="2"/>
    <path d="M${x0 + 2} 36 L${x0 + w * 0.6} 32 L${x0 + w - 2} 38" fill="none" stroke="${C.outline}" stroke-width="2"/>
    <path d="M${x0 + 2} 52 L${x0 + w * 0.35} 55 L${x0 + w - 2} 50" fill="none" stroke="${C.outline}" stroke-width="1.8"/>
    <line x1="${x0 + Math.round(w * 0.32)}" y1="0" x2="${x0 + Math.round(w * 0.32)}" y2="64" stroke="${C.outline}" stroke-width="1.6" opacity="0.65"/>
    <line x1="${x0 + Math.round(w * 0.68)}" y1="0" x2="${x0 + Math.round(w * 0.68)}" y2="64" stroke="${C.outline}" stroke-width="1.6" opacity="0.65"/>
    <rect x="${x0 + 4}" y="18" width="${Math.max(3, Math.round(w * 0.22))}" height="12" rx="2" fill="${C.slateLight}" opacity="0.45"/>
    <rect x="${x0 + Math.round(w * 0.4)}" y="36" width="${Math.max(3, Math.round(w * 0.24))}" height="12" rx="2" fill="${C.slateLight}" opacity="0.4"/>
  `;
}

// Top half of 2-tile-tall cliff
writeAsset('tile_cliff_storm_top.svg', wrapSvg(64, 64, 'Penhasco da Tempestade (Topo)', `
  ${slateWallStrata(0, 64)}
  <rect x="0" y="0" width="64" height="14" fill="${C.slateBase}"/>
  <path d="M0 12 Q16 17 32 12 T64 12 L64 16 Q48 21 32 16 T0 16 Z" fill="${C.outline}"/>
  <path d="M0 8 Q16 13 32 8 T64 8 L64 12 Q48 17 32 12 T0 12 Z" fill="${C.mossMid}"/>
  <path d="M0 5 Q16 10 32 5 T64 5" fill="none" stroke="${C.slateHi}" stroke-width="2" opacity="0.7"/>
`));

// Base half of 2-tile-tall cliff
writeAsset('tile_cliff_storm_base.svg', wrapSvg(64, 64, 'Penhasco da Tempestade (Base)', `
  ${slateWallStrata(0, 64)}
  <rect x="0" y="54" width="64" height="10" fill="${C.slateDark}"/>
  <path d="M0 56 Q16 53 32 56 T64 56 V64 H0 Z" fill="${C.outline}"/>
`));

// Left / Right cliff corners (Top & Base)
writeAsset('tile_cliff_storm_left_top.svg', wrapSvg(64, 64, 'Penhasco da Tempestade (Esq. Topo)', `
  ${slateWallStrata(10, 54)}
  <rect x="10" y="0" width="54" height="14" fill="${C.slateBase}"/>
  <path d="M10 12 Q28 17 46 12 T64 12 L64 16 Q46 21 28 16 T10 16 Z" fill="${C.outline}"/>
  <path d="M10 8 Q28 13 46 8 T64 8 L64 12 Q46 17 28 12 T10 12 Z" fill="${C.mossMid}"/>
  <rect x="8" y="0" width="4" height="64" fill="${C.outline}"/>
`));

writeAsset('tile_cliff_storm_left_base.svg', wrapSvg(64, 64, 'Penhasco da Tempestade (Esq. Base)', `
  ${slateWallStrata(10, 54)}
  <rect x="10" y="54" width="54" height="10" fill="${C.outline}"/>
  <rect x="8" y="0" width="4" height="64" fill="${C.outline}"/>
`));

writeAsset('tile_cliff_storm_right_top.svg', wrapSvg(64, 64, 'Penhasco da Tempestade (Dir. Topo)', `
  ${slateWallStrata(0, 54)}
  <rect x="0" y="0" width="54" height="14" fill="${C.slateBase}"/>
  <path d="M0 12 Q18 17 36 12 T54 12 L54 16 Q36 21 18 16 T0 16 Z" fill="${C.outline}"/>
  <path d="M0 8 Q18 13 36 8 T54 8 L54 12 Q36 17 18 12 T0 12 Z" fill="${C.mossMid}"/>
  <rect x="52" y="0" width="4" height="64" fill="${C.outline}"/>
`));

writeAsset('tile_cliff_storm_right_base.svg', wrapSvg(64, 64, 'Penhasco da Tempestade (Dir. Base)', `
  ${slateWallStrata(0, 54)}
  <rect x="0" y="54" width="54" height="10" fill="${C.outline}"/>
  <rect x="52" y="0" width="4" height="64" fill="${C.outline}"/>
`));

// Coastal South Cliffs (over animated ocean with foam line)
writeAsset('tile_cliff_storm_coast_s.svg', wrapSvg(64, 64, 'Falésia Costeira Tempestuosa (Sul)', `
  ${slateWallStrata(0, 64)}
  <rect x="0" y="0" width="64" height="10" fill="${C.slateBase}"/>
  <path d="M0 9 Q16 13 32 9 T64 9 L64 13 Q48 17 32 13 T0 13 Z" fill="${C.mossMid}"/>
  <rect x="0" y="48" width="64" height="16" fill="none"/>
  <path d="M0 49 Q16 45 32 49 T64 49 V55 Q48 59 32 55 T0 55 Z" fill="${C.outline}"/>
  <path d="M0 53 Q16 49 32 53 T64 53 V58 Q48 61 32 58 T0 58 Z" fill="${C.foam}" opacity="0.82"/>
`));

writeAsset('tile_cliff_storm_coast_sw.svg', wrapSvg(64, 64, 'Falésia Costeira Tempestuosa (SO)', `
  ${slateWallStrata(10, 54)}
  <rect x="10" y="0" width="54" height="10" fill="${C.slateBase}"/>
  <path d="M10 9 Q28 13 46 9 T64 9 L64 13 Q46 17 28 13 T10 13 Z" fill="${C.mossMid}"/>
  <rect x="8" y="0" width="4" height="54" fill="${C.outline}"/>
  <path d="M8 50 Q28 46 46 50 T64 50 V55 Q46 59 28 55 T8 55 Z" fill="${C.outline}"/>
  <path d="M8 53 Q28 49 46 53 T64 53 V58 Q46 61 28 58 T8 58 Z" fill="${C.foam}" opacity="0.82"/>
`));

writeAsset('tile_cliff_storm_coast_se.svg', wrapSvg(64, 64, 'Falésia Costeira Tempestuosa (SE)', `
  ${slateWallStrata(0, 54)}
  <rect x="0" y="0" width="54" height="10" fill="${C.slateBase}"/>
  <path d="M0 9 Q18 13 36 9 T54 9 L54 13 Q36 17 18 13 T0 13 Z" fill="${C.mossMid}"/>
  <rect x="52" y="0" width="4" height="54" fill="${C.outline}"/>
  <path d="M0 50 Q18 46 36 50 T56 50 V55 Q36 59 18 55 T0 55 Z" fill="${C.outline}"/>
  <path d="M0 53 Q18 49 36 53 T56 53 V58 Q36 61 18 58 T0 58 Z" fill="${C.foam}" opacity="0.82"/>
`));

// Plateau Rims (North, West, East, NW, NE)
writeAsset('tile_cliff_storm_rim_n.svg', wrapSvg(64, 64, 'Borda Norte de Platô Tempestuoso', `
  <rect x="0" y="20" width="64" height="44" fill="${C.slateBase}"/>
  <path d="M0 16 Q16 12 32 16 T64 16 V24 Q48 20 32 24 T0 24 Z" fill="${C.outline}"/>
  <path d="M0 20 Q16 16 32 20 T64 20 V26 Q48 22 32 26 T0 26 Z" fill="${C.mossMid}"/>
`));

writeAsset('tile_cliff_storm_rim_w.svg', wrapSvg(64, 64, 'Borda Oeste de Platô Tempestuoso', `
  <rect x="14" y="0" width="50" height="64" fill="${C.slateBase}"/>
  <rect x="8" y="0" width="6" height="64" fill="${C.outline}"/>
  <rect x="12" y="0" width="5" height="64" fill="${C.mossMid}"/>
`));

writeAsset('tile_cliff_storm_rim_e.svg', wrapSvg(64, 64, 'Borda Leste de Platô Tempestuoso', `
  <rect x="0" y="0" width="50" height="64" fill="${C.slateBase}"/>
  <rect x="50" y="0" width="6" height="64" fill="${C.outline}"/>
  <rect x="47" y="0" width="5" height="64" fill="${C.mossMid}"/>
`));

writeAsset('tile_cliff_storm_rim_nw.svg', wrapSvg(64, 64, 'Canto NO de Platô Tempestuoso', `
  <path d="M12 64 V24 Q12 16 20 16 H64 V64 Z" fill="${C.slateBase}"/>
  <path d="M10 64 V24 Q10 14 20 14 H64" fill="none" stroke="${C.outline}" stroke-width="5"/>
  <path d="M14 64 V25 Q14 19 21 19 H64" fill="none" stroke="${C.mossMid}" stroke-width="4"/>
`));

writeAsset('tile_cliff_storm_rim_ne.svg', wrapSvg(64, 64, 'Canto NE de Platô Tempestuoso', `
  <path d="M0 16 H44 Q52 16 52 24 V64 H0 Z" fill="${C.slateBase}"/>
  <path d="M0 14 H44 Q54 14 54 24 V64" fill="none" stroke="${C.outline}" stroke-width="5"/>
  <path d="M0 19 H43 Q50 19 50 25 V64" fill="none" stroke="${C.mossMid}" stroke-width="4"/>
`));

// 3. Sea Rocks, Iron Reefs, Breakable Storm Rocks, Iron Veins & Wind-Swept Pine
writeAsset('nature_sea_rock_storm.svg', wrapSvg(64, 64, 'Rochedo Marinho Tempestuoso', `
  <ellipse cx="32" cy="52" rx="25" ry="9" fill="${C.foam}" opacity="0.55"/>
  <ellipse cx="32" cy="51" rx="21" ry="6.5" fill="${C.foamSoft}" opacity="0.45"/>
  <path d="M12 50 L20 20 L30 12 L42 22 L52 50 Q32 57 12 50 Z" fill="${C.slateDark}" stroke="${C.outline}" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M20 20 L30 12 L34 48 L18 48 Z" fill="${C.slateMid}"/>
  <path d="M25 16 L30 12 L31 36 L24 38 Z" fill="${C.slateLight}" opacity="0.7"/>
  <path d="M18 40 Q26 35 34 42 Q26 46 18 40 Z" fill="${C.mossMid}" opacity="0.8"/>
`));

writeAsset('nature_sea_iron_reef.svg', wrapSvg(64, 64, 'Recife de Ferro no Mar', `
  <ellipse cx="32" cy="53" rx="26" ry="9" fill="${C.foam}" opacity="0.6"/>
  <path d="M10 50 L17 24 L27 10 L39 18 L48 14 L54 50 Q32 57 10 50 Z" fill="${C.slateDark}" stroke="${C.outline}" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M17 24 L27 10 L35 48 L15 48 Z" fill="${C.slateMid}"/>
  <!-- Gleaming metallic iron veins -->
  <polygon points="22,30 29,21 34,27 28,36" fill="${C.ironHi}" stroke="${C.outline}" stroke-width="1.5"/>
  <polygon points="24,29 28,23 30,27" fill="${C.ironGleam}"/>
  <polygon points="39,28 46,20 50,32 42,36" fill="${C.ironHi}" stroke="${C.outline}" stroke-width="1.5"/>
  <polygon points="41,27 45,22 47,29" fill="${C.ironGleam}"/>
  <polygon points="29,40 36,35 41,44 33,47" fill="${C.copperHi}" stroke="${C.copperDark}" stroke-width="1.3" opacity="0.9"/>
`));

writeAsset('nature_rock_storm_boulder.svg', wrapSvg(64, 64, 'Rocha de Ardósia Quebrável', `
  <ellipse cx="32" cy="54" rx="22" ry="7" fill="#0f172a" opacity="0.35"/>
  <path d="M12 48 L16 24 L30 14 L48 22 L53 46 Q32 56 12 48 Z" fill="${C.slateMid}" stroke="${C.outline}" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M16 24 L30 14 L34 38 L16 44 Z" fill="${C.slateLight}"/>
  <path d="M22 22 L30 16 L32 28 L22 30 Z" fill="${C.slateHi}" opacity="0.65"/>
  <path d="M30 22 L38 34 L34 44" fill="none" stroke="${C.outline}" stroke-width="2" stroke-linecap="round"/>
`));

writeAsset('nature_rock_storm.svg', wrapSvg(64, 64, 'Pedra de Ardósia', `
  <ellipse cx="32" cy="52" rx="16" ry="5.5" fill="#0f172a" opacity="0.32"/>
  <path d="M18 48 L22 32 L34 26 L46 34 L48 48 Q32 54 18 48 Z" fill="${C.slateMid}" stroke="${C.outline}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M22 32 L34 26 L36 44 L22 46 Z" fill="${C.slateLight}"/>
`));

writeAsset('nature_iron_vein_boulder.svg', wrapSvg(64, 64, 'Veio de Minério de Ferro', `
  <ellipse cx="32" cy="54" rx="23" ry="7.5" fill="#0f172a" opacity="0.36"/>
  <path d="M11 49 L16 22 L32 13 L49 23 L54 47 Q32 56 11 49 Z" fill="${C.slateDark}" stroke="${C.outline}" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M16 22 L32 13 L35 42 L15 46 Z" fill="${C.slateMid}"/>
  <!-- Rich metallic iron ore chunks -->
  <polygon points="18,34 27,22 34,29 28,41" fill="${C.ironHi}" stroke="${C.outline}" stroke-width="1.6"/>
  <polygon points="21,32 27,24 30,29" fill="${C.ironGleam}"/>
  <polygon points="36,24 46,22 49,33 39,35" fill="${C.ironHi}" stroke="${C.outline}" stroke-width="1.6"/>
  <polygon points="39,25 45,24 46,29" fill="${C.ironGleam}"/>
  <polygon points="31,40 41,37 45,46 34,48" fill="${C.copperHi}" stroke="${C.copperDark}" stroke-width="1.4"/>
`));

writeAsset('nature_tree_storm_pine.svg', wrapSvg(128, 128, 'Pinheiro Retorcido da Tempestade', `
  <ellipse cx="66" cy="112" rx="34" ry="11" fill="#0f172a" opacity="0.32"/>
  <path d="M58 112 Q60 92 66 76 L76 76 Q71 92 72 112 Z" fill="#4a3728" stroke="${C.outline}" stroke-width="2.6"/>
  <!-- Wind-swept foliage tiers tilted slightly east -->
  <path d="M26 88 Q62 72 104 82 L88 58 Q56 54 34 66 Z" fill="${C.mossDark}" stroke="${C.outline}" stroke-width="2.6" stroke-linejoin="round"/>
  <path d="M32 68 Q66 52 102 62 L84 38 Q56 34 38 48 Z" fill="${C.mossMid}" stroke="${C.outline}" stroke-width="2.6" stroke-linejoin="round"/>
  <path d="M40 48 Q68 32 96 42 L74 14 Q58 22 40 48 Z" fill="${C.mossHi}" stroke="${C.outline}" stroke-width="2.6" stroke-linejoin="round"/>
  <path d="M52 38 Q68 28 84 34" fill="none" stroke="#6ee7b7" stroke-width="2" opacity="0.35" stroke-linecap="round"/>
`));

// 4. Electric Circuit Puzzle Kit (Copper & Iron Lamp Posts, Power Source, Generator, Bridges)
writeAsset('struct_storm_power_source.svg', wrapSvg(64, 64, 'Fonte de Energia Tesla', `
  <ellipse cx="32" cy="56" rx="22" ry="7" fill="#0f172a" opacity="0.38"/>
  <rect x="14" y="42" width="36" height="14" rx="5" fill="${C.ironDark}" stroke="${C.outline}" stroke-width="2.4"/>
  <rect x="18" y="45" width="28" height="6" rx="2" fill="${C.copperMid}"/>
  <!-- Copper coils -->
  <rect x="21" y="24" width="22" height="19" rx="3" fill="${C.ironMid}" stroke="${C.outline}" stroke-width="2.2"/>
  <line x1="21" y1="29" x2="43" y2="29" stroke="${C.copperHi}" stroke-width="2.5"/>
  <line x1="21" y1="35" x2="43" y2="35" stroke="${C.copperHi}" stroke-width="2.5"/>
  <!-- Glowing power orb -->
  <circle cx="32" cy="16" r="11" fill="${C.cyanGlow}" opacity="0.35"/>
  <circle cx="32" cy="16" r="7.5" fill="${C.amberGlow}" stroke="${C.copperDark}" stroke-width="2"/>
  <circle cx="30" cy="14" r="2.8" fill="#fef9c3"/>
  <!-- 4 directional emitter stubs -->
  <rect x="29" y="2" width="6" height="5" rx="1.5" fill="${C.copperHi}" stroke="${C.outline}" stroke-width="1.2"/>
  <rect x="29" y="55" width="6" height="6" rx="1.5" fill="${C.copperHi}" stroke="${C.outline}" stroke-width="1.2"/>
  <rect x="4" y="29" width="8" height="6" rx="1.5" fill="${C.copperHi}" stroke="${C.outline}" stroke-width="1.2"/>
  <rect x="52" y="29" width="8" height="6" rx="1.5" fill="${C.copperHi}" stroke="${C.outline}" stroke-width="1.2"/>
`));

// Base pedestal for rotatable lamp posts (center at 32,32 so 90/180/270 rotation aligns cleanly!)
const lampBase = `
  <circle cx="32" cy="32" r="15" fill="${C.ironDark}" stroke="${C.outline}" stroke-width="2.4"/>
  <circle cx="32" cy="32" r="10.5" fill="${C.ironMid}" stroke="${C.copperDark}" stroke-width="1.6"/>
  <circle cx="32" cy="32" r="6" fill="${C.slateLight}" stroke="${C.outline}" stroke-width="1.5"/>
  <circle cx="30" cy="30" r="2.2" fill="${C.ironGleam}" opacity="0.7"/>
`;

// Straight Lamp Post (rotation 0 = North & South)
writeAsset('struct_storm_lamp_straight.svg', wrapSvg(64, 64, 'Poste Condutor Reto', `
  <rect x="27" y="2" width="10" height="60" rx="4" fill="${C.copperMid}" stroke="${C.outline}" stroke-width="2.2"/>
  <rect x="30" y="4" width="4" height="56" rx="2" fill="${C.copperHi}"/>
  ${lampBase}
`));

// Corner Lamp Post (rotation 0 = North & East)
writeAsset('struct_storm_lamp_corner.svg', wrapSvg(64, 64, 'Poste Condutor em Curva', `
  <path d="M32 4 V32 H60" fill="none" stroke="${C.outline}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M32 4 V32 H60" fill="none" stroke="${C.copperMid}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M32 5 V32 H59" fill="none" stroke="${C.copperHi}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  ${lampBase}
`));

// Tee Lamp Post (rotation 0 = North, East & West)
writeAsset('struct_storm_lamp_tee.svg', wrapSvg(64, 64, 'Poste Condutor em T', `
  <path d="M4 32 H60 M32 4 V32" fill="none" stroke="${C.outline}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M4 32 H60 M32 4 V32" fill="none" stroke="${C.copperMid}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M5 32 H59 M32 5 V32" fill="none" stroke="${C.copperHi}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  ${lampBase}
`));

// Storm Generator (2x2 = 128x128)
writeAsset('struct_storm_generator.svg', wrapSvg(128, 128, 'Gerador Elétrico da Tempestade', `
  <ellipse cx="64" cy="112" rx="52" ry="12" fill="#0f172a" opacity="0.38"/>
  <!-- Heavy iron chassis -->
  <rect x="16" y="48" width="96" height="62" rx="12" fill="${C.ironDark}" stroke="${C.outline}" stroke-width="3.2"/>
  <rect x="22" y="54" width="84" height="46" rx="8" fill="${C.ironMid}" stroke="${C.outline}" stroke-width="2"/>
  <!-- Twin copper coil drums -->
  <rect x="28" y="34" width="26" height="58" rx="6" fill="${C.copperDark}" stroke="${C.outline}" stroke-width="2.6"/>
  <line x1="29" y1="44" x2="53" y2="44" stroke="${C.copperHi}" stroke-width="3.2"/>
  <line x1="29" y1="54" x2="53" y2="54" stroke="${C.copperHi}" stroke-width="3.2"/>
  <line x1="29" y1="64" x2="53" y2="64" stroke="${C.copperHi}" stroke-width="3.2"/>
  <line x1="29" y1="74" x2="53" y2="74" stroke="${C.copperHi}" stroke-width="3.2"/>

  <rect x="74" y="34" width="26" height="58" rx="6" fill="${C.copperDark}" stroke="${C.outline}" stroke-width="2.6"/>
  <line x1="75" y1="44" x2="99" y2="44" stroke="${C.copperHi}" stroke-width="3.2"/>
  <line x1="75" y1="54" x2="99" y2="54" stroke="${C.copperHi}" stroke-width="3.2"/>
  <line x1="75" y1="64" x2="99" y2="64" stroke="${C.copperHi}" stroke-width="3.2"/>
  <line x1="75" y1="74" x2="99" y2="74" stroke="${C.copperHi}" stroke-width="3.2"/>

  <!-- Central dome / power core -->
  <rect x="54" y="24" width="20" height="32" rx="4" fill="${C.ironMid}" stroke="${C.outline}" stroke-width="2.4"/>
  <circle cx="64" cy="22" r="13" fill="${C.slateLight}" stroke="${C.outline}" stroke-width="2.6"/>
  <circle cx="64" cy="22" r="7" fill="${C.cyanGlow}" opacity="0.65"/>
  <circle cx="61" cy="19" r="3" fill="#ffffff" opacity="0.8"/>
  <!-- Front gauge -->
  <circle cx="64" cy="76" r="10" fill="${C.slateDark}" stroke="${C.copperHi}" stroke-width="2.2"/>
  <line x1="64" y1="76" x2="69" y2="71" stroke="${C.amberGlow}" stroke-width="2.2" stroke-linecap="round"/>
`));

// Electric Bridges (OFF = locked pylon in water, ON = walkable glowing energy bridge)
writeAsset('struct_storm_bridge_off.svg', wrapSvg(64, 64, 'Ponte Elétrica Desligada', `
  <rect x="6" y="18" width="52" height="28" rx="6" fill="${C.ironDark}" opacity="0.65" stroke="${C.outline}" stroke-width="2" stroke-dasharray="5 4"/>
  <rect x="24" y="24" width="16" height="16" rx="4" fill="${C.slateMid}" stroke="${C.outline}" stroke-width="2"/>
  <circle cx="32" cy="32" r="4" fill="#ef4444" stroke="${C.outline}" stroke-width="1.2"/>
`));

writeAsset('struct_storm_bridge_on.svg', wrapSvg(64, 64, 'Ponte Elétrica Energizada', `
  <rect x="0" y="6" width="64" height="52" rx="4" fill="${C.ironDark}" stroke="${C.outline}" stroke-width="2.2"/>
  <rect x="2" y="10" width="60" height="44" rx="3" fill="${C.slateMid}"/>
  <!-- Copper rails -->
  <rect x="0" y="8" width="64" height="5" fill="${C.copperMid}" stroke="${C.outline}" stroke-width="1.2"/>
  <rect x="0" y="51" width="64" height="5" fill="${C.copperMid}" stroke="${C.outline}" stroke-width="1.2"/>
  <!-- Glowing energy slats -->
  <rect x="8" y="16" width="10" height="32" rx="2" fill="${C.cyanGlow}" opacity="0.72"/>
  <rect x="27" y="16" width="10" height="32" rx="2" fill="${C.cyanGlow}" opacity="0.72"/>
  <rect x="46" y="16" width="10" height="32" rx="2" fill="${C.cyanGlow}" opacity="0.72"/>
  <line x1="4" y1="32" x2="60" y2="32" stroke="${C.cyanBright}" stroke-width="2.2" opacity="0.85"/>
`));

// Register all new Storm assets in manifesto.json
const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));

const newEntries = [
  ['tile_ground_storm_moss', 'Ardósia com Musgo Marinho', [1, 1], [0, 0, 64, 64]],
  ['tile_ground_storm_path', 'Caminho de Ardósia e Cobre', [1, 1], [0, 0, 64, 64]],
  ['tile_cliff_storm_top', 'Penhasco da Tempestade (Topo)', [1, 1], [0, 0, 64, 64]],
  ['tile_cliff_storm_base', 'Penhasco da Tempestade (Base)', [1, 1], [0, 0, 64, 64]],
  ['tile_cliff_storm_left_top', 'Penhasco da Tempestade (Canto Esq. Topo)', [1, 1], [8, 0, 56, 64]],
  ['tile_cliff_storm_left_base', 'Penhasco da Tempestade (Canto Esq. Base)', [1, 1], [8, 0, 56, 64]],
  ['tile_cliff_storm_right_top', 'Penhasco da Tempestade (Canto Dir. Topo)', [1, 1], [0, 0, 56, 64]],
  ['tile_cliff_storm_right_base', 'Penhasco da Tempestade (Canto Dir. Base)', [1, 1], [0, 0, 56, 64]],
  ['tile_cliff_storm_coast_s', 'Falésia Costeira Tempestuosa (Sul)', [1, 1], [0, 0, 64, 58]],
  ['tile_cliff_storm_coast_sw', 'Falésia Costeira Tempestuosa (SO)', [1, 1], [8, 0, 56, 58]],
  ['tile_cliff_storm_coast_se', 'Falésia Costeira Tempestuosa (SE)', [1, 1], [0, 0, 56, 58]],
  ['tile_cliff_storm_rim_n', 'Borda Norte de Platô Tempestuoso', [1, 1], [0, 14, 64, 50]],
  ['tile_cliff_storm_rim_w', 'Borda Oeste de Platô Tempestuoso', [1, 1], [8, 0, 56, 64]],
  ['tile_cliff_storm_rim_e', 'Borda Leste de Platô Tempestuoso', [1, 1], [0, 0, 56, 64]],
  ['tile_cliff_storm_rim_nw', 'Canto NO de Platô Tempestuoso', [1, 1], [10, 14, 54, 50]],
  ['tile_cliff_storm_rim_ne', 'Canto NE de Platô Tempestuoso', [1, 1], [0, 14, 54, 50]],
  ['nature_sea_rock_storm', 'Rochedo Marinho Tempestuoso', [1, 1], [10, 12, 44, 46]],
  ['nature_sea_iron_reef', 'Recife de Ferro no Mar', [1, 1], [10, 10, 44, 48]],
  ['nature_rock_storm_boulder', 'Rocha de Ardósia Quebrável', [1, 1], [12, 14, 42, 42]],
  ['nature_rock_storm', 'Pedra de Ardósia', [1, 1], [18, 26, 30, 28]],
  ['nature_iron_vein_boulder', 'Veio de Minério de Ferro', [1, 1], [11, 13, 43, 43]],
  ['nature_tree_storm_pine', 'Pinheiro Retorcido da Tempestade', [2, 2], [26, 14, 78, 100]],
  ['struct_storm_power_source', 'Fonte de Energia Tesla', [1, 1], [4, 2, 56, 58]],
  ['struct_storm_lamp_straight', 'Poste Condutor Reto', [1, 1], [16, 2, 32, 60]],
  ['struct_storm_lamp_corner', 'Poste Condutor em Curva', [1, 1], [16, 4, 44, 44]],
  ['struct_storm_lamp_tee', 'Poste Condutor em T', [1, 1], [4, 4, 56, 44]],
  ['struct_storm_generator', 'Gerador Elétrico da Tempestade', [2, 2], [16, 10, 96, 102]],
  ['struct_storm_bridge_off', 'Ponte Elétrica Desligada', [1, 1], [6, 18, 52, 28]],
  ['struct_storm_bridge_on', 'Ponte Elétrica Energizada', [1, 1], [0, 6, 64, 52]]
];

for (const [id, nome, grade, areaVisivelPx] of newEntries) {
  manifest[id] = {
    nome,
    cenario: [{
      variante: id,
      arquivo: `cenario/${id}.svg`,
      grade,
      areaVisivelPx
    }]
  };
}

fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log(`Generated & registered ${newEntries.length} Storm Archipelago SVG assets!`);
