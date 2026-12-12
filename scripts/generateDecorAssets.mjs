#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const CENARIO_DIR = path.join(ROOT, 'assets/ilha-lua/cenario');
const ICONES_DIR = path.join(ROOT, 'assets/ilha-lua/icones');
const MANIFEST_PATH = path.join(ROOT, 'assets/ilha-lua/manifesto.json');

const ASSETS = [
  // ================= EXTERIOR ILHA LUA (5) =================
  {
    id: 'prop_park_bench',
    nome: 'Banco de Praça de Madeira',
    grade: [2, 1],
    w: 128, h: 64,
    areaVisivelPx: [8, 12, 112, 48],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="64" viewBox="0 0 128 64" role="img">
  <title>wooden park bench</title>
  <ellipse cx="64" cy="56" rx="52" ry="6" fill="#513d3f" opacity=".24"/>
  <!-- Iron legs & side frames -->
  <path d="M16 26 V54 M22 26 V54 M106 26 V54 M112 26 V54" stroke="#3c5063" stroke-width="4" stroke-linecap="round"/>
  <!-- Backrest oak planks -->
  <rect x="14" y="14" width="100" height="9" rx="3" fill="#c77341" stroke="#713c38" stroke-width="2.2"/>
  <path d="M18 17 H110" stroke="#eda65a" stroke-width="1.6" stroke-linecap="round"/>
  <rect x="14" y="25" width="100" height="9" rx="3" fill="#c77341" stroke="#713c38" stroke-width="2.2"/>
  <path d="M18 28 H110" stroke="#eda65a" stroke-width="1.6" stroke-linecap="round"/>
  <!-- Seat plank -->
  <path d="M12 37 H116 L120 46 H8 Z" fill="#d9874e" stroke="#713c38" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M14 40 H114" stroke="#f5be78" stroke-width="1.6" stroke-linecap="round"/>
  <rect x="10" y="45" width="108" height="4" rx="1.5" fill="#995334" stroke="#713c38" stroke-width="1.8"/>
  <!-- Curved iron armrests -->
  <path d="M14 28 Q8 32 12 40" fill="none" stroke="#3c5063" stroke-width="3.2" stroke-linecap="round"/>
  <path d="M114 28 Q120 32 116 40" fill="none" stroke="#3c5063" stroke-width="3.2" stroke-linecap="round"/>
</svg>`
  },
  {
    id: 'struct_stone_fountain',
    nome: 'Fonte de Pedra da Praça',
    grade: [2, 2],
    w: 128, h: 128,
    areaVisivelPx: [8, 12, 112, 108],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128" role="img">
  <title>stone plaza fountain</title>
  <ellipse cx="64" cy="112" rx="54" ry="12" fill="#513d3f" opacity=".24"/>
  <!-- Outer stone basin -->
  <path d="M12 82 Q64 66 116 82 V100 Q64 120 12 100 Z" fill="#697e97" stroke="#3c5063" stroke-width="2.6" stroke-linejoin="round"/>
  <path d="M22 96 Q64 108 106 96" fill="none" stroke="#3c5063" stroke-width="1.6"/>
  <ellipse cx="64" cy="82" rx="52" ry="18" fill="#bbd0d0" stroke="#3c5063" stroke-width="2.6"/>
  <!-- Sparkling pool water -->
  <ellipse cx="64" cy="83" rx="43" ry="13" fill="#19c8b9" stroke="#0f8e83" stroke-width="2"/>
  <ellipse cx="64" cy="84" rx="34" ry="8" fill="#3dd4c6" opacity=".65"/>
  <path d="M36 86 Q48 82 60 86 M72 88 Q84 85 94 87" fill="none" stroke="#e0f7fa" stroke-width="2" stroke-linecap="round"/>
  <!-- Center stone pedestal -->
  <path d="M54 54 H74 L78 82 H50 Z" fill="#697e97" stroke="#3c5063" stroke-width="2.4" stroke-linejoin="round"/>
  <!-- Upper bowl -->
  <path d="M36 48 Q64 40 92 48 L84 60 Q64 66 44 60 Z" fill="#829ab5" stroke="#3c5063" stroke-width="2.4" stroke-linejoin="round"/>
  <ellipse cx="64" cy="48" rx="28" ry="8" fill="#bbd0d0" stroke="#3c5063" stroke-width="2.2"/>
  <ellipse cx="64" cy="48" rx="21" ry="5" fill="#19c8b9"/>
  <!-- Top finial -->
  <path d="M58 26 Q64 18 70 26 L72 48 H56 Z" fill="#9fb5c9" stroke="#3c5063" stroke-width="2.2" stroke-linejoin="round"/>
  <!-- Cascading water arcs -->
  <path d="M64 22 Q46 28 42 46 M64 22 Q82 28 86 46" fill="none" stroke="#e0f7fa" stroke-width="3" stroke-linecap="round"/>
  <path d="M40 52 Q30 66 32 82 M88 52 Q98 66 96 82" fill="none" stroke="#e0f7fa" stroke-width="3.2" stroke-linecap="round" opacity=".9"/>
  <circle cx="32" cy="83" r="3.5" fill="#e0f7fa"/>
  <circle cx="96" cy="83" r="3.5" fill="#e0f7fa"/>
  <circle cx="64" cy="19" r="4" fill="#e0f7fa"/>
</svg>`
  },
  {
    id: 'prop_mailbox_wood',
    nome: 'Caixa de Correio da Vila',
    grade: [1, 1],
    w: 64, h: 64,
    areaVisivelPx: [14, 10, 36, 50],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64" role="img">
  <title>village mailbox</title>
  <ellipse cx="32" cy="56" rx="14" ry="4" fill="#513d3f" opacity=".25"/>
  <!-- Wooden post -->
  <rect x="28" y="30" width="8" height="26" rx="2" fill="#c77341" stroke="#713c38" stroke-width="2"/>
  <path d="M30 32 V54" stroke="#eda65a" stroke-width="1.3" stroke-linecap="round"/>
  <!-- Mailbox body -->
  <path d="M16 20 Q16 10 26 10 H42 Q50 10 50 20 V34 H16 Z" fill="#db5b58" stroke="#713c38" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M18 19 Q18 12 26 12 H40" fill="none" stroke="#f28d8a" stroke-width="1.8" stroke-linecap="round"/>
  <!-- Front door plate -->
  <path d="M16 20 Q16 12 24 12 Q32 12 32 20 V34 H16 Z" fill="#f8f3e3" stroke="#713c38" stroke-width="2"/>
  <rect x="19" y="18" width="10" height="3" rx="1" fill="#713c38"/>
  <!-- Little red/gold flag on side -->
  <path d="M44 26 V15 H52 V20 H46" fill="#f59e0b" stroke="#713c38" stroke-width="1.8" stroke-linejoin="round"/>
  <!-- Tiny flower tuft at base -->
  <circle cx="24" cy="54" r="3" fill="#45a853"/>
  <circle cx="40" cy="54" r="3" fill="#45a853"/>
</svg>`
  },
  {
    id: 'struct_floral_arch',
    nome: 'Arco Floral de Jardim',
    grade: [2, 2],
    w: 128, h: 128,
    areaVisivelPx: [8, 8, 112, 114],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128" role="img">
  <title>floral garden arch</title>
  <ellipse cx="22" cy="118" rx="14" ry="4" fill="#513d3f" opacity=".24"/>
  <ellipse cx="106" cy="118" rx="14" ry="4" fill="#513d3f" opacity=".24"/>
  <!-- Timber arch posts & curved top -->
  <rect x="16" y="44" width="12" height="74" rx="3" fill="#c77341" stroke="#713c38" stroke-width="2.4"/>
  <rect x="100" y="44" width="12" height="74" rx="3" fill="#c77341" stroke="#713c38" stroke-width="2.4"/>
  <path d="M16 50 C16 10 112 10 112 50 L100 50 C100 22 28 22 28 50 Z" fill="#c77341" stroke="#713c38" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M22 48 C22 18 106 18 106 48" fill="none" stroke="#eda65a" stroke-width="2" stroke-linecap="round"/>
  <!-- Lush green climbing vines -->
  <path d="M14 96 Q24 84 18 70 Q28 56 22 40 Q38 14 64 14 Q90 14 106 40 Q100 56 110 70 Q104 84 114 96" fill="none" stroke="#2a7243" stroke-width="11" stroke-linecap="round"/>
  <path d="M14 96 Q24 84 18 70 Q28 56 22 40 Q38 14 64 14 Q90 14 106 40 Q100 56 110 70 Q104 84 114 96" fill="none" stroke="#45a853" stroke-width="7" stroke-linecap="round"/>
  <!-- Bright blossoms along the arch -->
  <circle cx="20" cy="64" r="5" fill="#f472b6" stroke="#713c38" stroke-width="1.4"/>
  <circle cx="28" cy="36" r="5.5" fill="#fde047" stroke="#713c38" stroke-width="1.4"/>
  <circle cx="48" cy="18" r="5.5" fill="#f472b6" stroke="#713c38" stroke-width="1.4"/>
  <circle cx="64" cy="14" r="6" fill="#3dd4c6" stroke="#0f8e83" stroke-width="1.4"/>
  <circle cx="80" cy="18" r="5.5" fill="#fde047" stroke="#713c38" stroke-width="1.4"/>
  <circle cx="100" cy="36" r="5.5" fill="#f472b6" stroke="#713c38" stroke-width="1.4"/>
  <circle cx="108" cy="64" r="5" fill="#3dd4c6" stroke="#0f8e83" stroke-width="1.4"/>
  <circle cx="18" cy="90" r="4.5" fill="#fde047" stroke="#713c38" stroke-width="1.4"/>
  <circle cx="110" cy="90" r="4.5" fill="#f472b6" stroke="#713c38" stroke-width="1.4"/>
</svg>`
  },
  {
    id: 'prop_garden_planter',
    nome: 'Vaso de Jardim Florido',
    grade: [1, 1],
    w: 64, h: 64,
    areaVisivelPx: [10, 12, 44, 46],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64" role="img">
  <title>garden flower planter</title>
  <ellipse cx="32" cy="56" rx="22" ry="5" fill="#513d3f" opacity=".24"/>
  <!-- Terracotta planter box -->
  <path d="M12 36 H52 L48 54 H16 Z" fill="#c7643b" stroke="#713c38" stroke-width="2.2" stroke-linejoin="round"/>
  <rect x="10" y="32" width="44" height="6" rx="2.5" fill="#de7c4f" stroke="#713c38" stroke-width="2.2"/>
  <path d="M14 35 H50" stroke="#f5b084" stroke-width="1.4" stroke-linecap="round"/>
  <!-- Lush foliage -->
  <ellipse cx="22" cy="28" rx="10" ry="9" fill="#2a7243" stroke="#214b34" stroke-width="1.8"/>
  <ellipse cx="42" cy="28" rx="10" ry="9" fill="#2a7243" stroke="#214b34" stroke-width="1.8"/>
  <ellipse cx="32" cy="24" rx="13" ry="11" fill="#45a853" stroke="#214b34" stroke-width="1.8"/>
  <ellipse cx="30" cy="20" rx="7" ry="5" fill="#79cf69"/>
  <!-- Blooming flowers -->
  <circle cx="21" cy="24" r="4.2" fill="#f472b6" stroke="#713c38" stroke-width="1.2"/>
  <circle cx="32" cy="17" r="4.6" fill="#fde047" stroke="#713c38" stroke-width="1.2"/>
  <circle cx="43" cy="24" r="4.2" fill="#3dd4c6" stroke="#0f8e83" stroke-width="1.2"/>
  <circle cx="32" cy="28" r="3.6" fill="#f8f3e3" stroke="#713c38" stroke-width="1.2"/>
</svg>`
  },

  // ================= INTERIOR CASA (9) =================
  {
    id: 'prop_cozy_sofa',
    nome: 'Sofá Aconchegante',
    grade: [2, 1],
    w: 128, h: 64,
    areaVisivelPx: [8, 10, 112, 50],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="64" viewBox="0 0 128 64" role="img">
  <title>cozy living room sofa</title>
  <ellipse cx="64" cy="57" rx="54" ry="6" fill="#513d3f" opacity=".25"/>
  <!-- Wooden feet -->
  <rect x="14" y="48" width="8" height="8" rx="2" fill="#995334" stroke="#713c38" stroke-width="2"/>
  <rect x="106" y="48" width="8" height="8" rx="2" fill="#995334" stroke="#713c38" stroke-width="2"/>
  <!-- Plush backrest -->
  <rect x="16" y="10" width="96" height="28" rx="9" fill="#db5b58" stroke="#713c38" stroke-width="2.4"/>
  <path d="M24 14 H104" stroke="#f08986" stroke-width="2" stroke-linecap="round"/>
  <line x1="64" y1="12" x2="64" y2="36" stroke="#a43f50" stroke-width="2"/>
  <!-- Seat cushions -->
  <rect x="16" y="31" width="96" height="19" rx="6" fill="#e56b67" stroke="#713c38" stroke-width="2.4"/>
  <path d="M18 45 H110" stroke="#a43f50" stroke-width="4" stroke-linecap="round"/>
  <line x1="64" y1="32" x2="64" y2="49" stroke="#a43f50" stroke-width="2"/>
  <!-- Side armrests -->
  <rect x="8" y="22" width="16" height="28" rx="7" fill="#c94b49" stroke="#713c38" stroke-width="2.4"/>
  <rect x="104" y="22" width="16" height="28" rx="7" fill="#c94b49" stroke="#713c38" stroke-width="2.4"/>
  <!-- Cozy cream & teal throw pillows -->
  <rect x="26" y="20" width="16" height="14" rx="4" transform="rotate(-8 34 27)" fill="#f8f3e3" stroke="#713c38" stroke-width="1.8"/>
  <rect x="86" y="20" width="16" height="14" rx="4" transform="rotate(8 94 27)" fill="#19c8b9" stroke="#0f8e83" stroke-width="1.8"/>
</svg>`
  },
  {
    id: 'prop_dining_table',
    nome: 'Mesa de Jantar Rústica',
    grade: [2, 1],
    w: 128, h: 64,
    areaVisivelPx: [8, 10, 112, 50],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="64" viewBox="0 0 128 64" role="img">
  <title>rustic dining table</title>
  <ellipse cx="64" cy="56" rx="54" ry="6" fill="#513d3f" opacity=".24"/>
  <!-- Table legs -->
  <rect x="16" y="34" width="8" height="22" rx="2" fill="#995334" stroke="#713c38" stroke-width="2"/>
  <rect x="104" y="34" width="8" height="22" rx="2" fill="#995334" stroke="#713c38" stroke-width="2"/>
  <rect x="26" y="38" width="6" height="14" rx="1.5" fill="#7c4228" stroke="#713c38" stroke-width="1.6"/>
  <rect x="96" y="38" width="6" height="14" rx="1.5" fill="#7c4228" stroke="#713c38" stroke-width="1.6"/>
  <!-- Tabletop -->
  <rect x="10" y="16" width="108" height="24" rx="6" fill="#c77341" stroke="#713c38" stroke-width="2.4"/>
  <path d="M14 20 H114" stroke="#eda65a" stroke-width="2" stroke-linecap="round"/>
  <rect x="12" y="34" width="104" height="6" rx="2" fill="#995334" stroke="#713c38" stroke-width="1.8"/>
  <!-- Woven cream table runner -->
  <rect x="46" y="16" width="36" height="24" fill="#f8f3e3" stroke="#c4b89e" stroke-width="1.6"/>
  <path d="M46 21 H82 M46 35 H82" stroke="#19c8b9" stroke-width="2"/>
  <!-- Cozy teapot & teacup -->
  <ellipse cx="60" cy="26" rx="7" ry="5.5" fill="#19c8b9" stroke="#0f8e83" stroke-width="1.6"/>
  <circle cx="60" cy="21" r="2" fill="#f59e0b"/>
  <circle cx="73" cy="29" r="3.5" fill="#f8f3e3" stroke="#713c38" stroke-width="1.4"/>
</svg>`
  },
  {
    id: 'prop_round_rug',
    nome: 'Tapete Redondo Aconchegante',
    grade: [2, 2],
    w: 128, h: 128,
    areaVisivelPx: [8, 16, 112, 96],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128" role="img">
  <title>cozy woven round rug</title>
  <!-- Soft outer woven cream rug -->
  <ellipse cx="64" cy="64" rx="56" ry="44" fill="#f8f3e3" stroke="#c4b89e" stroke-width="3"/>
  <!-- Mint-teal ring -->
  <ellipse cx="64" cy="64" rx="45" ry="35" fill="#19c8b9" stroke="#0f8e83" stroke-width="2"/>
  <!-- Inner warm cream ring -->
  <ellipse cx="64" cy="64" rx="34" ry="26" fill="#fdfbf7" stroke="#dfd2b5" stroke-width="1.8"/>
  <!-- Coral medallion center -->
  <ellipse cx="64" cy="64" rx="20" ry="15" fill="#db5b58" stroke="#a43f50" stroke-width="2"/>
  <!-- Golden crescent star center -->
  <path d="M64 54 L67 61 L74 64 L67 67 L64 74 L61 67 L54 64 L61 61 Z" fill="#f59e0b" stroke="#713c38" stroke-width="1.2" stroke-linejoin="round"/>
  <!-- Decorative stitch dashes -->
  <ellipse cx="64" cy="64" rx="50" ry="39" fill="none" stroke="#713c38" stroke-width="1.5" stroke-dasharray="5 5" opacity=".45"/>
</svg>`
  },
  {
    id: 'prop_bookshelf_wood',
    nome: 'Estante de Livros',
    grade: [1, 2],
    w: 64, h: 128,
    areaVisivelPx: [6, 10, 52, 112],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="128" viewBox="0 0 64 128" role="img">
  <title>wooden bookshelf</title>
  <ellipse cx="32" cy="120" rx="26" ry="5" fill="#513d3f" opacity=".25"/>
  <!-- Frame -->
  <rect x="8" y="14" width="48" height="104" rx="5" fill="#995334" stroke="#713c38" stroke-width="2.6"/>
  <rect x="6" y="10" width="52" height="8" rx="3" fill="#c77341" stroke="#713c38" stroke-width="2.4"/>
  <path d="M10 13 H54" stroke="#eda65a" stroke-width="1.6" stroke-linecap="round"/>
  <!-- 3 Recessed shelves -->
  <rect x="13" y="22" width="38" height="24" rx="2" fill="#5a3222"/>
  <rect x="13" y="52" width="38" height="24" rx="2" fill="#5a3222"/>
  <rect x="13" y="82" width="38" height="26" rx="2" fill="#5a3222"/>
  <!-- Shelf 1 books -->
  <rect x="15" y="27" width="6" height="19" rx="1" fill="#db5b58" stroke="#713c38" stroke-width="1.2"/>
  <rect x="21" y="25" width="7" height="21" rx="1" fill="#19c8b9" stroke="#0f8e83" stroke-width="1.2"/>
  <rect x="28" y="29" width="6" height="17" rx="1" fill="#f59e0b" stroke="#713c38" stroke-width="1.2"/>
  <rect x="35" y="26" width="7" height="20" rx="1" fill="#6366f1" stroke="#312e81" stroke-width="1.2"/>
  <rect x="43" y="30" width="6" height="16" rx="1" fill="#45a853" stroke="#214b34" stroke-width="1.2"/>
  <!-- Shelf 2 books + golden globe -->
  <rect x="15" y="56" width="7" height="20" rx="1" fill="#f59e0b" stroke="#713c38" stroke-width="1.2"/>
  <rect x="22" y="58" width="6" height="18" rx="1" fill="#db5b58" stroke="#713c38" stroke-width="1.2"/>
  <circle cx="40" cy="65" r="7" fill="#3dd4c6" stroke="#0f8e83" stroke-width="1.4"/>
  <path d="M35 74 H45" stroke="#f59e0b" stroke-width="2.4" stroke-linecap="round"/>
  <!-- Shelf 3 books -->
  <rect x="16" y="86" width="8" height="22" rx="1" fill="#19c8b9" stroke="#0f8e83" stroke-width="1.2"/>
  <rect x="24" y="89" width="7" height="19" rx="1" fill="#f8f3e3" stroke="#713c38" stroke-width="1.2"/>
  <rect x="32" y="85" width="8" height="23" rx="1" fill="#a855f7" stroke="#581c87" stroke-width="1.2"/>
  <rect x="41" y="90" width="7" height="18" rx="1" fill="#db5b58" stroke="#713c38" stroke-width="1.2"/>
</svg>`
  },
  {
    id: 'prop_fireplace_lit',
    nome: 'Lareira de Pedra Acesa',
    grade: [2, 2],
    w: 128, h: 128,
    areaVisivelPx: [10, 8, 108, 114],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128" role="img">
  <title>cozy lit stone fireplace</title>
  <!-- Warm hearth floor glow -->
  <ellipse cx="64" cy="114" rx="52" ry="12" fill="#f97316" opacity=".28"/>
  <!-- Chimney stack -->
  <rect x="36" y="8" width="56" height="44" rx="4" fill="#697e97" stroke="#3c5063" stroke-width="2.6"/>
  <path d="M38 22 H90 M38 36 H90 M56 8 V22 M74 22 V36 M52 36 V50" stroke="#3c5063" stroke-width="1.6"/>
  <!-- Main hearth body -->
  <rect x="16" y="48" width="96" height="68" rx="6" fill="#829ab5" stroke="#3c5063" stroke-width="2.6"/>
  <!-- Wooden mantel shelf -->
  <rect x="12" y="42" width="104" height="12" rx="4" fill="#c77341" stroke="#713c38" stroke-width="2.4"/>
  <path d="M16 46 H112" stroke="#eda65a" stroke-width="1.8" stroke-linecap="round"/>
  <!-- Cute candle & picture on mantel -->
  <rect x="24" y="30" width="6" height="12" rx="1.5" fill="#f8f3e3" stroke="#713c38" stroke-width="1.4"/>
  <ellipse cx="27" cy="27" rx="2.5" ry="3.5" fill="#facc15"/>
  <rect x="92" y="28" width="14" height="14" rx="2" fill="#f8f3e3" stroke="#713c38" stroke-width="1.6"/>
  <circle cx="99" cy="35" r="3.5" fill="#19c8b9"/>
  <!-- Dark firebox opening -->
  <path d="M36 116 V76 Q36 60 64 60 Q92 60 92 76 V116 Z" fill="#1e120d" stroke="#3c5063" stroke-width="2.6"/>
  <!-- Burning logs -->
  <rect x="44" y="102" width="40" height="8" rx="3" fill="#713c38" stroke="#2d150c" stroke-width="1.6"/>
  <!-- Crackling cel-shaded fire -->
  <path d="M46 104 Q44 82 64 68 Q84 82 82 104 Z" fill="#ea580c"/>
  <path d="M52 104 Q52 86 64 76 Q76 86 76 104 Z" fill="#f59e0b"/>
  <path d="M57 104 Q58 92 64 85 Q70 92 71 104 Z" fill="#fef08a"/>
  <!-- Stone hearth base -->
  <rect x="12" y="110" width="104" height="8" rx="3" fill="#bbd0d0" stroke="#3c5063" stroke-width="2.2"/>
</svg>`
  },
  {
    id: 'prop_wardrobe_wood',
    nome: 'Guarda-Roupas de Carvalho',
    grade: [1, 2],
    w: 64, h: 128,
    areaVisivelPx: [6, 10, 52, 112],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="128" viewBox="0 0 64 128" role="img">
  <title>oak wardrobe</title>
  <ellipse cx="32" cy="120" rx="26" ry="5" fill="#513d3f" opacity=".25"/>
  <!-- Feet -->
  <rect x="10" y="112" width="8" height="8" rx="2" fill="#713c38"/>
  <rect x="46" y="112" width="8" height="8" rx="2" fill="#713c38"/>
  <!-- Main body -->
  <rect x="8" y="16" width="48" height="98" rx="4" fill="#c77341" stroke="#713c38" stroke-width="2.6"/>
  <!-- Crown top -->
  <path d="M6 18 Q32 8 58 18 V22 H6 Z" fill="#d9874e" stroke="#713c38" stroke-width="2.4" stroke-linejoin="round"/>
  <!-- Double doors -->
  <rect x="12" y="26" width="18" height="64" rx="2" fill="#b86535" stroke="#713c38" stroke-width="1.8"/>
  <rect x="34" y="26" width="18" height="64" rx="2" fill="#b86535" stroke="#713c38" stroke-width="1.8"/>
  <!-- Mirror pane on right door -->
  <rect x="37" y="30" width="12" height="44" rx="2" fill="#bae6fd" stroke="#713c38" stroke-width="1.4"/>
  <path d="M39 38 L47 32 M39 48 L47 42" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>
  <!-- Brass door knobs -->
  <circle cx="27" cy="60" r="2.2" fill="#f59e0b" stroke="#713c38" stroke-width="1"/>
  <circle cx="37" cy="60" r="2.2" fill="#f59e0b" stroke="#713c38" stroke-width="1"/>
  <!-- Bottom drawer -->
  <rect x="12" y="94" width="40" height="16" rx="2" fill="#b86535" stroke="#713c38" stroke-width="1.8"/>
  <rect x="26" y="100" width="12" height="3.5" rx="1.5" fill="#f59e0b" stroke="#713c38" stroke-width="1"/>
</svg>`
  },
  {
    id: 'prop_indoor_plant',
    nome: 'Planta em Vaso de Cerâmica',
    grade: [1, 1],
    w: 64, h: 64,
    areaVisivelPx: [14, 6, 36, 54],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64" role="img">
  <title>potted indoor plant</title>
  <ellipse cx="32" cy="57" rx="15" ry="4" fill="#513d3f" opacity=".24"/>
  <!-- Cream & teal ceramic pot -->
  <path d="M19 36 H45 L41 55 H23 Z" fill="#f8f3e3" stroke="#713c38" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M20 43 H44" stroke="#19c8b9" stroke-width="4"/>
  <rect x="17" y="32" width="30" height="5" rx="2" fill="#fdfbf7" stroke="#713c38" stroke-width="2"/>
  <!-- Lush indoor leaves -->
  <path d="M32 32 Q16 24 14 14 Q26 14 32 26 Z" fill="#2a7243" stroke="#214b34" stroke-width="1.8" stroke-linejoin="round"/>
  <path d="M32 32 Q48 24 50 14 Q38 14 32 26 Z" fill="#2a7243" stroke="#214b34" stroke-width="1.8" stroke-linejoin="round"/>
  <path d="M32 32 Q20 12 32 6 Q44 12 32 32 Z" fill="#45a853" stroke="#214b34" stroke-width="1.8" stroke-linejoin="round"/>
  <path d="M32 10 V28" stroke="#79cf69" stroke-width="1.8" stroke-linecap="round"/>
</svg>`
  },
  {
    id: 'prop_table_lamp',
    nome: 'Abajur de Mesa Aconchegante',
    grade: [1, 1],
    w: 64, h: 64,
    areaVisivelPx: [14, 8, 36, 52],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64" role="img">
  <title>cozy nightstand table lamp</title>
  <ellipse cx="32" cy="57" rx="16" ry="4" fill="#513d3f" opacity=".24"/>
  <!-- Warm lamp glow halo -->
  <circle cx="32" cy="22" r="20" fill="#fde047" opacity=".24"/>
  <!-- Small wooden nightstand -->
  <rect x="17" y="34" width="30" height="22" rx="3" fill="#c77341" stroke="#713c38" stroke-width="2.2"/>
  <rect x="21" y="39" width="22" height="10" rx="2" fill="#b86535" stroke="#713c38" stroke-width="1.6"/>
  <circle cx="32" cy="44" r="2" fill="#f59e0b"/>
  <!-- Lamp stem -->
  <rect x="30" y="25" width="4" height="10" fill="#f59e0b" stroke="#713c38" stroke-width="1.4"/>
  <!-- Glowing lampshade -->
  <path d="M22 12 H42 L47 26 H17 Z" fill="#fef08a" stroke="#713c38" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M23 15 H41" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity=".8"/>
</svg>`
  },
  {
    id: 'prop_kitchen_stove',
    nome: 'Fogão e Bancada de Cozinha',
    grade: [2, 1],
    w: 128, h: 64,
    areaVisivelPx: [8, 8, 112, 52],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="64" viewBox="0 0 128 64" role="img">
  <title>cozy kitchen stove counter</title>
  <ellipse cx="64" cy="57" rx="54" ry="5" fill="#513d3f" opacity=".25"/>
  <!-- Wooden counter body -->
  <rect x="10" y="20" width="108" height="36" rx="4" fill="#c77341" stroke="#713c38" stroke-width="2.4"/>
  <!-- Stone countertop -->
  <rect x="8" y="16" width="112" height="10" rx="3" fill="#bbd0d0" stroke="#3c5063" stroke-width="2.2"/>
  <!-- Left oven door (cast iron) -->
  <rect x="18" y="30" width="42" height="22" rx="3" fill="#475569" stroke="#1e293b" stroke-width="2"/>
  <rect x="24" y="35" width="30" height="11" rx="2" fill="#f97316" stroke="#1e293b" stroke-width="1.5"/>
  <path d="M28 43 Q39 36 50 43" fill="#fef08a"/>
  <!-- Right cabinet doors -->
  <rect x="68" y="30" width="20" height="22" rx="2" fill="#b86535" stroke="#713c38" stroke-width="1.8"/>
  <rect x="92" y="30" width="20" height="22" rx="2" fill="#b86535" stroke="#713c38" stroke-width="1.8"/>
  <circle cx="84" cy="41" r="2" fill="#f59e0b"/>
  <circle cx="96" cy="41" r="2" fill="#f59e0b"/>
  <!-- Simmering copper pot on stove -->
  <rect x="26" y="8" width="24" height="12" rx="4" fill="#ea580c" stroke="#713c38" stroke-width="2"/>
  <ellipse cx="38" cy="8" rx="12" ry="3.5" fill="#f59e0b" stroke="#713c38" stroke-width="1.8"/>
  <path d="M34 3 Q36 0 38 3 M42 4 Q44 1 46 4" fill="none" stroke="#f8f3e3" stroke-width="1.8" stroke-linecap="round"/>
  <!-- Wooden cutting board on right -->
  <rect x="76" y="12" width="26" height="8" rx="2" fill="#eda65a" stroke="#713c38" stroke-width="1.6"/>
</svg>`
  }
];

const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));

for (const a of ASSETS) {
  fs.writeFileSync(path.join(CENARIO_DIR, `${a.id}.svg`), a.svg + '\n');
  fs.writeFileSync(path.join(ICONES_DIR, `${a.id}.svg`), a.svg + '\n');
  manifest[a.id] = {
    nome: a.nome,
    icone: `icones/${a.id}.svg`,
    areaVisivelIconePx: [0, 0, a.w, a.h],
    cenario: [
      {
        variante: a.id,
        arquivo: `cenario/${a.id}.svg`,
        grade: a.grade,
        areaVisivelPx: a.areaVisivelPx
      }
    ]
  };
}

fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n');
console.log(`Generated ${ASSETS.length} cenario SVGs, ${ASSETS.length} icones SVGs, and registered all in manifesto.json!`);
