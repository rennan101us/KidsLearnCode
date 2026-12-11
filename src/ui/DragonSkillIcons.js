/**
 * DragonSkillIcons.js
 * 40 ícones vetoriais SVG exclusivos (4 habilidades x 10 dragões oficiais),
 * desenhados para refletir o visual e o VFX de cada skill no padrão Animal Island UI.
 * Sem emojis e sem IDs de gradiente globais (seguro para renderização simultânea na HUD e em modais).
 */

const wrapSvg = (inner, size = 32, extraClass = '') => {
  const cls = extraClass ? `dragon-skill-custom-svg ${extraClass}` : 'dragon-skill-custom-svg';
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
};

export const DRAGON_SKILL_ICONS = {
  // =========================================================================
  // 1. ZEPHYRA — Ar / Vento (#38bdf8 / #fef08a / #0284c7)
  // =========================================================================
  zephyr_s1: `
    <!-- Lâmina de Vento: crescente cortante de ar ciano com rastros -->
    <path d="M8 27C10.5 16 18.5 8 29 7C25.5 14 23.5 21 15 28.5C12.2 29 9.5 28.5 8 27Z" fill="#bae6fd" stroke="#0369a1" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M11.5 24.5C14.5 17 20 11.5 27 9.5C23.5 15 20.5 20.5 14.5 25.5C13.2 25.6 12.2 25.2 11.5 24.5Z" fill="#38bdf8"/>
    <path d="M16 20.5C18.5 15.5 22 12 26 10.5" stroke="#fef9c3" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M6 15C9 12.5 12 11 15 10.5" stroke="#0ea5e9" stroke-width="1.7" stroke-linecap="round"/>
    <path d="M21 27C24 25.5 27 23.5 29.5 20.5" stroke="#38bdf8" stroke-width="1.7" stroke-linecap="round"/>
    <circle cx="29" cy="14" r="1.4" fill="#fef08a" stroke="#0369a1" stroke-width="0.9"/>
  `,

  zephyr_s2: `
    <!-- Vendaval Propulsor: cone de rajada direcional com anéis de pressão -->
    <path d="M5 18L28 8.5C29.5 13 29.5 23 28 27.5L5 18Z" fill="#e0f2fe" stroke="#0369a1" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M6 15.5H20.5C22.4 15.5 23.8 14.2 23.8 12.6C23.8 11.2 22.6 10.2 21.3 10.4" stroke="#0284c7" stroke-width="2" stroke-linecap="round"/>
    <path d="M5 18.5H26.5C28.4 18.5 29.8 19.7 29.8 21.2C29.8 22.6 28.6 23.7 27.1 23.5" stroke="#38bdf8" stroke-width="2.1" stroke-linecap="round"/>
    <path d="M9 22.5H19.5C21 22.5 22.2 23.5 22.2 24.8C22.2 26 21.1 26.9 19.9 26.8" stroke="#0369a1" stroke-width="1.8" stroke-linecap="round"/>
    <ellipse cx="26" cy="18" rx="2.6" ry="7.5" fill="none" stroke="#fef08a" stroke-width="1.6"/>
  `,

  zephyr_s3: `
    <!-- Ciclone Devastador: funil de tornado espiralado com partículas -->
    <ellipse cx="18" cy="9.5" rx="11.5" ry="3.4" fill="#bae6fd" stroke="#0369a1" stroke-width="1.8"/>
    <path d="M8.5 12.2C11.5 14.2 24.5 14.2 27.5 12.2L24.5 17.2C21.5 18.8 14.5 18.8 11.5 17.2L8.5 12.2Z" fill="#38bdf8" stroke="#0369a1" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M11.8 17.5C14.5 19 21.5 19 24.2 17.5L21.6 23C19.5 24 16.5 24 14.4 23L11.8 17.5Z" fill="#7dd3fc" stroke="#0369a1" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M14.8 23.2L21.2 23.2L18.5 29.5C18.2 30.2 17.4 30.2 17.1 29.5L14.8 23.2Z" fill="#e0f2fe" stroke="#0369a1" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M11 9.5C14.5 10.6 21.5 10.6 25 9.5" stroke="#fef9c3" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M5.5 17.5L8.2 16.2L7.2 19Z" fill="#fef08a" stroke="#0369a1" stroke-width="0.9"/>
    <path d="M28.5 21L31.2 19.6L30 22.5Z" fill="#fef08a" stroke="#0369a1" stroke-width="0.9"/>
  `,

  zephyr_s4: `
    <!-- Salto Aéreo: asa emplumada ascendente com anel de escudo eólico -->
    <circle cx="18" cy="18" r="12.5" fill="#e0f2fe" fill-opacity="0.55" stroke="#38bdf8" stroke-width="1.6" stroke-dasharray="5 3"/>
    <path d="M9 24.5C9.5 16 15.5 9.5 27.5 8C25.5 13 22 15.2 18.5 16C21.5 16.2 24 15.4 25.5 14.5C23.5 19 19.5 21 15.5 21.5C18.5 22 21 21.5 22.5 20.5C20 24.5 15 26 9 24.5Z" fill="#fef9c3" stroke="#0369a1" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M11.5 22.5C14.5 17 19 13 24.5 10.5" stroke="#38bdf8" stroke-width="1.7" stroke-linecap="round"/>
    <path d="M12 28.5C15.5 26.8 20.5 26.8 24 28.5" stroke="#0284c7" stroke-width="1.8" stroke-linecap="round"/>
  `,

  // =========================================================================
  // 2. VOLT — Elétrico (#818cf8 / #22d3ee / #312e81)
  // =========================================================================
  volt_s1: `
    <!-- Centelha Rápida: dardo elétrico diagonal veloz com faíscas ciano -->
    <path d="M26.5 6.5L11.5 17.5H18L10 29.5L26.5 17.5H19.5L26.5 6.5Z" fill="#22d3ee" stroke="#312e81" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M22.5 10.5L14.5 17H19.5L14.2 24.8L22.5 18H17.8L22.5 10.5Z" fill="#e0f2fe"/>
    <path d="M7.5 11.5L10.5 13M26.5 24.5L29.5 26M9.5 22L6.5 23.5" stroke="#818cf8" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="28" cy="11.5" r="1.5" fill="#fef08a" stroke="#312e81" stroke-width="0.9"/>
  `,

  volt_s2: `
    <!-- Descarga Terrestre: pulso de raio atingindo e rachando rocha no solo -->
    <path d="M7 27.5L11 22L16 24.5L21 21.5L29 27.5H7Z" fill="#c7d2fe" stroke="#312e81" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M19.5 5.5L12.5 15.5H17.8L15 23.5L24 13.5H18.5L19.5 5.5Z" fill="#22d3ee" stroke="#312e81" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M14.5 24L10 27.5M18 24.5L22.5 27.5M17.5 24.5V29.5" stroke="#06b6d4" stroke-width="1.7" stroke-linecap="round"/>
    <path d="M6.5 19.5L9.5 18.5M26.5 18.5L29.5 19.5" stroke="#818cf8" stroke-width="1.7" stroke-linecap="round"/>
  `,

  volt_s3: `
    <!-- Tempestade de Raios: nuvem carregada com múltiplos raios descendo -->
    <path d="M10.5 17.5H26C28.5 17.5 30.2 15.7 30.2 13.5C30.2 11.5 28.7 9.8 26.6 9.6C25.8 7 23.3 5.5 20.5 5.5C17.8 5.5 15.6 7 14.8 9.2C14.2 9 13.6 8.9 13 8.9C10.2 8.9 8 11 8 13.6C8 15.8 9.2 17.5 10.5 17.5Z" fill="#6366f1" stroke="#312e81" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M12.5 11.5C14.5 10.2 17 10 19.5 10.8" stroke="#c7d2fe" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M13 17.5L9.5 24H13L11 30L16.5 22.5H13.2L15.2 17.5Z" fill="#22d3ee" stroke="#312e81" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M22.5 17.5L19.2 24.5H22.8L20.5 30.5L26.8 22.5H23.2L25 17.5Z" fill="#fef08a" stroke="#312e81" stroke-width="1.4" stroke-linejoin="round"/>
  `,

  volt_s4: `
    <!-- Piscar Relâmpago: rastro de teleporte com anel elétrico protetor -->
    <circle cx="18" cy="18" r="12" fill="#e0e7ff" fill-opacity="0.7" stroke="#6366f1" stroke-width="1.8"/>
    <path d="M9 12L12 10L10.5 14M27 24L24 26L25.5 22" stroke="#22d3ee" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M8.5 18H16M11 14H15M11 22H15" stroke="#818cf8" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M23.5 9.5L16.5 18H21.2L18 26.5L27 17H22.2L23.5 9.5Z" fill="#22d3ee" stroke="#312e81" stroke-width="1.6" stroke-linejoin="round"/>
  `,

  // =========================================================================
  // 3. SOL — Luz Solar (#fbbf24 / #f97316 / #9a3412)
  // =========================================================================
  solar_s1: `
    <!-- Raio da Aurora: feixe solar dourado perfurante com brilho estelar -->
    <path d="M6.5 29.5L24.5 11.5L28 8L24.5 15.5L10.5 29.5H6.5Z" fill="#fde047" stroke="#b45309" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M9.5 26.5L23.5 12.5" stroke="#fffbeb" stroke-width="2" stroke-linecap="round"/>
    <path d="M25.5 5.5L26.8 9.2L30.5 10.5L26.8 11.8L25.5 15.5L24.2 11.8L20.5 10.5L24.2 9.2L25.5 5.5Z" fill="#fbbf24" stroke="#9a3412" stroke-width="1.4" stroke-linejoin="round"/>
    <circle cx="11.5" cy="14" r="1.6" fill="#f97316"/>
    <circle cx="23" cy="24.5" r="1.4" fill="#fbbf24"/>
  `,

  solar_s2: `
    <!-- Onda de Calor: coluna térmica laranja-ouro evaporando ondulações -->
    <path d="M7 28.5C11 26.5 14 26.5 18 28.5C22 30.2 25 30.2 29 28.5" stroke="#ea580c" stroke-width="2" stroke-linecap="round"/>
    <path d="M11 24C9.2 21 12.8 18 11 14.5C9.4 11.5 12 9 13 7.5" stroke="#f97316" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M18 24.5C16 21 20 17.5 18 13.5C16.4 10.2 18.8 7.5 19.5 6" stroke="#fbbf24" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M25 24C23.2 21 26.8 18 25 14.5C23.4 11.5 26 9 27 7.5" stroke="#f97316" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="18" cy="15.5" r="3.5" fill="#fef08a" fill-opacity="0.7" stroke="#b45309" stroke-width="1.3"/>
  `,

  solar_s3: `
    <!-- Supernova Solar: explosão estelar radiante com coroa solar -->
    <path d="M18 4L20.8 11.5L28 7.5L24.2 14.8L32 18L24.2 21.2L28 28.5L20.8 24.5L18 32L15.2 24.5L8 28.5L11.8 21.2L4 18L11.8 14.8L8 7.5L15.2 11.5L18 4Z" fill="#f97316" stroke="#9a3412" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="18" cy="18" r="7" fill="#fbbf24" stroke="#b45309" stroke-width="1.5"/>
    <circle cx="18" cy="18" r="3.6" fill="#fffbeb"/>
  `,

  solar_s4: `
    <!-- Clarão Protetor: barreira circular de luz solar ofuscante -->
    <circle cx="18" cy="18" r="11.5" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
    <circle cx="18" cy="18" r="8" fill="#fde047" stroke="#f59e0b" stroke-width="1.4" stroke-dasharray="3 2"/>
    <path d="M18 9L19.8 15.5L26 18L19.8 20.5L18 27L16.2 20.5L10 18L16.2 15.5L18 9Z" fill="#fffbeb" stroke="#b45309" stroke-width="1.3" stroke-linejoin="round"/>
  `,

  // =========================================================================
  // 4. TERRAN — Terra / Rocha (#78716c / #84cc16 / #44403c)
  // =========================================================================
  terran_s1: `
    <!-- Garras de Pedra: três riscos pesados de garras de granito com lascas -->
    <path d="M8.5 11.5C12.5 13 16 17.5 18 24.5C14.5 21 11 17 8.5 11.5Z" fill="#a8a29e" stroke="#44403c" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M14.5 7.5C19.5 10.5 23.2 16 25 25C21 20.5 17.5 15 14.5 7.5Z" fill="#d6d3d1" stroke="#44403c" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M22.5 8.5C26 11.5 28.5 16 29.2 22.5C26.2 18.8 24 14.5 22.5 8.5Z" fill="#a8a29e" stroke="#44403c" stroke-width="1.7" stroke-linejoin="round"/>
    <polygon points="8,25 11.5,24 10,28.5" fill="#78716c" stroke="#44403c" stroke-width="1.3"/>
    <polygon points="24,27 28,25.5 27.5,29.5" fill="#84cc16" stroke="#3f6212" stroke-width="1.2"/>
  `,

  terran_s2: `
    <!-- Impacto Sísmico: bloco de rocha esmagando o solo com fissuras radiais -->
    <polygon points="12,8 24,8 27.5,14.5 23,21.5 13,21.5 8.5,14.5" fill="#a8a29e" stroke="#44403c" stroke-width="1.8" stroke-linejoin="round"/>
    <polygon points="12,8 24,8 21,13 14.5,13" fill="#d6d3d1"/>
    <path d="M10.5 14.5L14.5 13L16 17" stroke="#57534e" stroke-width="1.3" stroke-linecap="round"/>
    <path d="M6 26.5H30" stroke="#57534e" stroke-width="2" stroke-linecap="round"/>
    <path d="M18 22V29.5M12.5 23.5L8 29M23.5 23.5L28 29" stroke="#78716c" stroke-width="1.9" stroke-linecap="round"/>
    <path d="M14.5 9.5C16.5 8.8 19.5 8.8 21.5 9.8" stroke="#84cc16" stroke-width="2" stroke-linecap="round"/>
  `,

  terran_s3: `
    <!-- Terremoto Rochoso: estacas afiadas de rocha brotando com musgo -->
    <polygon points="5.5,29 10.5,15.5 15,29" fill="#78716c" stroke="#44403c" stroke-width="1.7" stroke-linejoin="round"/>
    <polygon points="21,29 25.5,14 30.5,29" fill="#78716c" stroke="#44403c" stroke-width="1.7" stroke-linejoin="round"/>
    <polygon points="11.5,29.5 18,6.5 24.5,29.5" fill="#a8a29e" stroke="#44403c" stroke-width="1.9" stroke-linejoin="round"/>
    <polygon points="18,6.5 18,29.5 24.5,29.5" fill="#78716c" fill-opacity="0.45"/>
    <path d="M14.5 22L17.5 18.5L20 21.5" stroke="#84cc16" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M5 29.5H31" stroke="#44403c" stroke-width="2" stroke-linecap="round"/>
  `,

  terran_s4: `
    <!-- Carapaça Blindada: escudo/carapaça pétrea facetada com detalhes em musgo -->
    <path d="M18 6L28.5 10.5V19C28.5 25 23.8 29 18 31C12.2 29 7.5 25 7.5 19V10.5L18 6Z" fill="#a8a29e" stroke="#44403c" stroke-width="1.9" stroke-linejoin="round"/>
    <path d="M18 6V31M7.5 15.5L18 19.5L28.5 15.5" stroke="#57534e" stroke-width="1.5"/>
    <path d="M18 9.5L24.5 12.2V18.2C24.5 22.2 21.5 25.2 18 26.8C14.5 25.2 11.5 22.2 11.5 18.2V12.2L18 9.5Z" fill="#d6d3d1" fill-opacity="0.5"/>
    <path d="M11 11.5L15 10.2M21 24.5L24.5 22" stroke="#84cc16" stroke-width="2.1" stroke-linecap="round"/>
  `,

  // =========================================================================
  // 5. IGNIS — Fogo Vulcânico (#ef4444 / #f97316 / #7f1d1d)
  // =========================================================================
  ignis_s1: `
    <!-- Presas de Brasa: mandíbula/presas incandescentes envoltas em chamas -->
    <path d="M8 14C8 8.5 13 6 18 6C23 6 28 8.5 28 14" stroke="#f97316" stroke-width="2.2" stroke-linecap="round"/>
    <polygon points="10,11.5 13.5,22.5 16.5,11.5" fill="#fef08a" stroke="#991b1b" stroke-width="1.7" stroke-linejoin="round"/>
    <polygon points="19.5,11.5 22.5,22.5 26,11.5" fill="#fef08a" stroke="#991b1b" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M12.5 27.5L15.5 21.5L18 26L20.5 21.5L23.5 27.5" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="8" cy="24" r="1.5" fill="#f97316"/>
    <circle cx="28" cy="23.5" r="1.5" fill="#fbbf24"/>
  `,

  ignis_s2: `
    <!-- Bafo de Magma: jato cone de lava derretida com gotas incandescentes -->
    <path d="M6 21C11 16 17 10 28.5 8.5C27.5 16 24.5 22.5 16 26.5C11.5 28 7.5 25.5 6 21Z" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M9 21C13 17 18 13.5 25.5 12C24 17.5 21 21.5 15 24C12 24.8 9.8 23.4 9 21Z" fill="#f97316"/>
    <path d="M12.5 20.5C15.2 18 18.5 16 22.5 15" stroke="#fef08a" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="28.5" cy="20" r="2" fill="#f97316" stroke="#7f1d1d" stroke-width="1.2"/>
    <circle cx="24" cy="26.5" r="1.6" fill="#fbbf24" stroke="#7f1d1d" stroke-width="1.1"/>
  `,

  ignis_s3: `
    <!-- Erupção Vulcânica: coluna vulcânica de fogo e magma com rochas -->
    <path d="M7 30L12.5 20H23.5L29 30H7Z" fill="#57534e" stroke="#292524" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M14 20C12 15.5 13 11 18 6.5C23 11 24 15.5 22 20H14Z" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M15.8 20C14.8 16.5 15.6 13.5 18 10.5C20.4 13.5 21.2 16.5 20.2 20H15.8Z" fill="#fef08a"/>
    <path d="M15 20L13.5 25.5M21 20L22.5 25.5" stroke="#f97316" stroke-width="2" stroke-linecap="round"/>
    <circle cx="9.5" cy="12" r="1.8" fill="#f97316" stroke="#7f1d1d" stroke-width="1.1"/>
    <circle cx="26.5" cy="11" r="1.8" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.1"/>
  `,

  ignis_s4: `
    <!-- Explosão de Cinzas: nuvem escura de fumaça e cinzas com brasas e arco evasivo -->
    <path d="M11 25.5H25C28 25.5 30 23.3 30 20.6C30 18.2 28.2 16.2 25.8 15.9C25 12.6 22 10.5 18.6 10.5C15.5 10.5 12.8 12.4 11.8 15.2C8.8 15.5 6.5 17.8 6.5 20.6C6.5 23.3 8.5 25.5 11 25.5Z" fill="#78716c" stroke="#44403c" stroke-width="1.8" stroke-linejoin="round"/>
    <circle cx="14" cy="18.5" r="1.8" fill="#f97316"/>
    <circle cx="21.5" cy="17" r="2" fill="#fef08a"/>
    <circle cx="18.5" cy="21.5" r="1.5" fill="#ef4444"/>
    <path d="M9 11.5C12.5 7.5 20 6.5 26 9" stroke="#f97316" stroke-width="1.9" stroke-linecap="round"/>
    <path d="M23.5 6.5L27 9.2L23 11" stroke="#f97316" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  `,

  // =========================================================================
  // 6. SYLVA — Natureza (#10b981 / #f472b6 / #065f46)
  // =========================================================================
  sylva_s1: `
    <!-- Chicote de Cipó: cipó verde curvado com espinhos e flores rosa -->
    <path d="M7.5 27.5C11 24.5 12.5 19.5 16.5 16C20.5 12.5 25.5 12 28 8.5" stroke="#059669" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M7.5 27.5C11 24.5 12.5 19.5 16.5 16C20.5 12.5 25.5 12 28 8.5" stroke="#34d399" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M13 18.5L10.5 15.5M18.5 14.5L21 17.5M23.5 11.5L22 8" stroke="#065f46" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="27.5" cy="9" r="3" fill="#f472b6" stroke="#9d174d" stroke-width="1.3"/>
    <circle cx="27.5" cy="9" r="1.1" fill="#fef08a"/>
    <path d="M12.5 25.5C16.5 26 21.5 23.5 25 19.5" stroke="#6ee7b7" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="3 3"/>
  `,

  sylva_s2: `
    <!-- Raízes Vivas: raízes esmeralda brotando e entrelaçando do solo -->
    <path d="M6 29H30" stroke="#7a583e" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M11 29C11 21 15 16 14 9.5C16.5 11.5 17.5 15 17 19.5" stroke="#059669" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M25 29C25 21 21 16.5 22 10.5C19.5 12.5 18.8 16 19.2 20" stroke="#10b981" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M18 29V15.5" stroke="#047857" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M18 15.5C18 11.5 21.5 9.5 23.5 11.5C21.5 14 19.5 15.5 18 15.5Z" fill="#34d399" stroke="#065f46" stroke-width="1.3"/>
    <path d="M14 17.5C11 16 9.5 13 11.5 11.5C13.8 13 14.5 15.5 14 17.5Z" fill="#6ee7b7" stroke="#065f46" stroke-width="1.3"/>
  `,

  sylva_s3: `
    <!-- Fúria da Floresta: turbilhão de pétalas afiadas rosa e vinhas -->
    <circle cx="18" cy="18" r="11.5" stroke="#10b981" stroke-width="2" stroke-dasharray="7 4"/>
    <circle cx="18" cy="18" r="6.5" stroke="#059669" stroke-width="1.8" stroke-dasharray="5 3"/>
    <path d="M18 6.5C20.5 9 20.5 12.5 18 14C15.5 12.5 15.5 9 18 6.5Z" fill="#f472b6" stroke="#9d174d" stroke-width="1.3"/>
    <path d="M29.5 18C27 20.5 23.5 20.5 22 18C23.5 15.5 27 15.5 29.5 18Z" fill="#f472b6" stroke="#9d174d" stroke-width="1.3"/>
    <path d="M18 29.5C15.5 27 15.5 23.5 18 22C20.5 23.5 20.5 27 18 29.5Z" fill="#f472b6" stroke="#9d174d" stroke-width="1.3"/>
    <path d="M6.5 18C9 15.5 12.5 15.5 14 18C12.5 20.5 9 20.5 6.5 18Z" fill="#f472b6" stroke="#9d174d" stroke-width="1.3"/>
    <circle cx="18" cy="18" r="2.6" fill="#fef08a" stroke="#065f46" stroke-width="1.2"/>
  `,

  sylva_s4: `
    <!-- Manto de Folhas: redemoinho protetor de folhas caindo -->
    <path d="M9.5 17C9.5 10.5 14.5 7 21.5 7.5C20.5 14.5 16.5 19.5 9.5 17Z" fill="#34d399" stroke="#065f46" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M11.5 15.5L19 9.5" stroke="#065f46" stroke-width="1.3" stroke-linecap="round"/>
    <path d="M26.5 19C26.5 25.5 21.5 29 14.5 28.5C15.5 21.5 19.5 16.5 26.5 19Z" fill="#10b981" stroke="#065f46" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M24.5 20.5L17 26.5" stroke="#d1fae5" stroke-width="1.3" stroke-linecap="round"/>
    <path d="M8 23.5C10 27 14 29 18 29" stroke="#f472b6" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M28 12.5C26 9 22 7 18 7" stroke="#6ee7b7" stroke-width="1.8" stroke-linecap="round"/>
  `,

  // =========================================================================
  // 7. CORALIS — Água Marinha (#06b6d4 / #f43f5e / #0e7490)
  // =========================================================================
  coralis_s1: `
    <!-- Jato de Bolhas: esferas d'água pressurizadas com brilho especular -->
    <circle cx="22.5" cy="14" r="7" fill="#67e8f9" stroke="#0e7490" stroke-width="1.8"/>
    <path d="M19.2 11.2C20.2 10 22 9.6 23.5 10.2" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
    <circle cx="12" cy="22.5" r="4.8" fill="#22d3ee" stroke="#0e7490" stroke-width="1.7"/>
    <circle cx="10.8" cy="21" r="1.2" fill="#ffffff"/>
    <circle cx="24" cy="26" r="3.2" fill="#a5f3fc" stroke="#0e7490" stroke-width="1.5"/>
    <circle cx="10" cy="12" r="2.2" fill="#fda4af" stroke="#be123c" stroke-width="1.2"/>
  `,

  coralis_s2: `
    <!-- Torrente dos Recifes: onda marinha curva com espuma e detalhes corais -->
    <path d="M6.5 26.5C8 15 15 8.5 23.5 9.5C26.5 9.8 28.5 12.2 27.5 15C26.5 17.5 23.5 17.8 22 16C20.8 14.5 21.8 12.8 23.2 13C20.2 12.8 17.5 15.5 17.8 19.2C18.2 22.8 22.5 24.2 29.5 24.5V27.5H6.5V26.5Z" fill="#06b6d4" stroke="#0e7490" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M11 23C11.8 17 15.5 13 20.5 12.5" stroke="#cffafe" stroke-width="2" stroke-linecap="round"/>
    <circle cx="27" cy="11.5" r="1.6" fill="#fb7185" stroke="#be123c" stroke-width="1"/>
    <circle cx="29.5" cy="17.5" r="1.4" fill="#cffafe" stroke="#0e7490" stroke-width="1"/>
  `,

  coralis_s3: `
    <!-- Maelstrom Oceânico: redemoinho/turbilhão espiral de água -->
    <circle cx="18" cy="18" r="12" fill="#cffafe" stroke="#0e7490" stroke-width="1.7"/>
    <path d="M18 8.5C23.5 8.5 27.5 12.8 27.5 18C27.5 22.8 23.5 26 19 26C14.8 26 11.8 23 11.8 19C11.8 15.6 14.4 13.2 17.5 13.2C20.2 13.2 22 15.2 22 17.6C22 19.6 20.4 21 18.6 21C17 21 16 19.8 16.2 18.4" stroke="#0284c7" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="18" cy="18" r="2.2" fill="#0e7490"/>
    <circle cx="10.5" cy="11.5" r="1.6" fill="#fb7185"/>
    <circle cx="26" cy="25" r="1.6" fill="#22d3ee"/>
  `,

  coralis_s4: `
    <!-- Mergulho Rápido: mergulho submerso com coroa de splash e gotículas -->
    <path d="M18 7.5V21.5M18 21.5L13.5 17M18 21.5L22.5 17" stroke="#0284c7" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="18" cy="25.5" rx="11" ry="3.8" fill="#a5f3fc" stroke="#0e7490" stroke-width="1.7"/>
    <path d="M10 23.5L7.5 19.5M26 23.5L28.5 19.5M14 22.5L12.5 19.5M22 22.5L23.5 19.5" stroke="#06b6d4" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="9" cy="15" r="1.5" fill="#fb7185"/>
    <circle cx="27" cy="15" r="1.5" fill="#67e8f9" stroke="#0e7490" stroke-width="0.9"/>
  `,

  // =========================================================================
  // 8. GLACIUS — Gelo Glacial (#bae6fd / #38bdf8 / #0369a1)
  // =========================================================================
  glacius_s1: `
    <!-- Lança de Gelo: estalactite/lança cristalina diagonal com rastro gelado -->
    <polygon points="29,7 22,20.5 15.5,14" fill="#e0f2fe" stroke="#0369a1" stroke-width="1.8" stroke-linejoin="round"/>
    <polygon points="29,7 22,20.5 18.8,17.2" fill="#7dd3fc"/>
    <path d="M18.8 17.2L8.5 27.5" stroke="#0284c7" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M11.5 19.5L7.5 23.5M16.5 24.5L12.5 28.5" stroke="#bae6fd" stroke-width="1.7" stroke-linecap="round"/>
    <circle cx="11" cy="12" r="1.5" fill="#7dd3fc" stroke="#0369a1" stroke-width="0.9"/>
  `,

  glacius_s2: `
    <!-- Sopro Congelante: jato glacial em cone com cristais e flocos de neve -->
    <path d="M6 18L27.5 8.5C29.2 13 29.2 23 27.5 27.5L6 18Z" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M8.5 18L22 13.5M8.5 18L22 22.5M8.5 18H24.5" stroke="#38bdf8" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M23.5 12V16M21.5 14H25.5" stroke="#0369a1" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M23.5 20V24M21.5 22H25.5" stroke="#0369a1" stroke-width="1.6" stroke-linecap="round"/>
    <polygon points="18,16 20,18 18,20 16,18" fill="#ffffff" stroke="#0369a1" stroke-width="1.2"/>
  `,

  glacius_s3: `
    <!-- Nevasca Absoluta: floco de neve monumental cercado por cacos de gelo -->
    <path d="M18 5.5V30.5M7.2 11.8L28.8 24.2M28.8 11.8L7.2 24.2" stroke="#0284c7" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M15.2 8.5L18 11.2L20.8 8.5M15.2 27.5L18 24.8L20.8 27.5" stroke="#38bdf8" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M8.8 15.5L12.5 14.8L11.5 11.2M27.2 20.5L23.5 21.2L24.5 24.8" stroke="#38bdf8" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M24.5 11.2L23.5 14.8L27.2 15.5M11.5 24.8L12.5 21.2L8.8 20.5" stroke="#38bdf8" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
    <polygon points="18,13.5 21.8 15.8 21.8 20.2 18 22.5 14.2 20.2 14.2 15.8" fill="#e0f2fe" stroke="#0369a1" stroke-width="1.6"/>
  `,

  glacius_s4: `
    <!-- Escudo Glacial: barreira hexagonal translúcida de cristal de gelo -->
    <polygon points="18,6 28.5,12 28.5,24 18,30 7.5,24 7.5,12" fill="#bae6fd" stroke="#0369a1" stroke-width="1.9" stroke-linejoin="round"/>
    <polygon points="18,9.8 25,13.8 25,22.2 18,26.2 11,22.2 11,13.8" fill="#e0f2fe" stroke="#38bdf8" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M18 6V30M7.5 12L28.5 24M28.5 12L7.5 24" stroke="#ffffff" stroke-opacity="0.7" stroke-width="1.3"/>
    <polygon points="18,14.5 21,18 18,21.5 15,18" fill="#38bdf8" stroke="#0369a1" stroke-width="1.2"/>
  `,

  // =========================================================================
  // 9. NOX — Sombra Abissal (#312e81 / #06b6d4 / #1e1b4b)
  // =========================================================================
  nox_s1: `
    <!-- Orbe da Penumbra: esfera sombria índigo com aura ciano neon -->
    <circle cx="18" cy="18" r="11.5" fill="#06b6d4" fill-opacity="0.22" stroke="#06b6d4" stroke-width="1.6" stroke-dasharray="4 3"/>
    <circle cx="18" cy="18" r="8.2" fill="#312e81" stroke="#1e1b4b" stroke-width="1.8"/>
    <path d="M13.5 14.5C15 12 18.2 11.2 21 12.2" stroke="#22d3ee" stroke-width="2" stroke-linecap="round"/>
    <circle cx="20.5" cy="19.5" r="2.2" fill="#22d3ee"/>
    <circle cx="9" cy="11" r="1.4" fill="#22d3ee"/>
    <circle cx="27" cy="25" r="1.4" fill="#818cf8"/>
  `,

  nox_s2: `
    <!-- Maré Negra: onda escura abissal com pontos bioluminescentes ciano -->
    <path d="M6 25.5C9 15 15.5 9.5 23.5 10.5C26.5 10.8 28 13.2 26.8 15.5C25.5 17.8 22.8 17.6 21.8 15.8C19 16 17.5 18.5 18.5 21.5C19.5 24.2 24 24.8 30 24.8V28H6V25.5Z" fill="#312e81" stroke="#1e1b4b" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M10.5 23C11.5 17.5 15.2 13.8 19.5 13.2" stroke="#22d3ee" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="14" cy="24" r="1.5" fill="#22d3ee"/>
    <circle cx="22.5" cy="22.5" r="1.4" fill="#22d3ee"/>
    <circle cx="26.5" cy="12" r="1.5" fill="#67e8f9"/>
  `,

  nox_s3: `
    <!-- Chamado das Profundezas: tentáculos sombrios emergindo de portal escuro -->
    <ellipse cx="18" cy="28" rx="11.5" ry="3.2" fill="#1e1b4b" stroke="#06b6d4" stroke-width="1.5"/>
    <path d="M11.5 27.5C9.5 21 7.5 17 10.5 11.5C12 14.5 13 18.5 14 27.5Z" fill="#312e81" stroke="#1e1b4b" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M16 28C15.5 19.5 16.5 11.5 19 7C21.5 12 21 20 20.5 28Z" fill="#4338ca" stroke="#1e1b4b" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M22.5 27.5C23.5 19.5 26 16.5 26.5 11.5C29 15.5 27 21.5 25 27.5Z" fill="#312e81" stroke="#1e1b4b" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="18.8" cy="14" r="1.3" fill="#22d3ee"/>
    <circle cx="10.8" cy="17.5" r="1.2" fill="#22d3ee"/>
    <circle cx="25.8" cy="18" r="1.2" fill="#22d3ee"/>
  `,

  nox_s4: `
    <!-- Névoa Bioluminescente: nuvem de tinta abissal com partículas neon -->
    <path d="M10.5 25.5H25.5C28.2 25.5 30 23.5 30 21C30 18.6 28.2 16.7 25.8 16.4C25 13 22 10.8 18.4 10.8C15 10.8 12.2 12.8 11.4 15.8C8.6 16.2 6.5 18.4 6.5 21C6.5 23.5 8.2 25.5 10.5 25.5Z" fill="#312e81" stroke="#1e1b4b" stroke-width="1.8" stroke-linejoin="round"/>
    <circle cx="13.5" cy="19.5" r="2" fill="#22d3ee"/>
    <circle cx="20.5" cy="16.5" r="1.7" fill="#67e8f9"/>
    <circle cx="23.5" cy="21.5" r="1.4" fill="#22d3ee"/>
    <circle cx="17" cy="22" r="1.1" fill="#a5f3fc"/>
    <path d="M9.5 11.5C13 8 22 7.5 26.5 11" stroke="#06b6d4" stroke-width="1.7" stroke-linecap="round" stroke-dasharray="3 3"/>
  `,

  // =========================================================================
  // 10. ASTRA — Arcano / Estelar (#a855f7 / #fbbf24 / #38bdf8 / #4c1d95)
  // =========================================================================
  astra_s1: `
    <!-- Feixe Estelar: raio cósmico violeta-dourado com estrela de 4 pontas -->
    <path d="M6.5 29.5L23 13L27.5 8.5L23.5 16L10.5 29.5H6.5Z" fill="#c084fc" stroke="#4c1d95" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M9.5 26.5L22.5 13.5" stroke="#fef08a" stroke-width="2" stroke-linecap="round"/>
    <path d="M25 5.5L26.4 9.6L30.5 11L26.4 12.4L25 16.5L23.6 12.4L19.5 11L23.6 9.6L25 5.5Z" fill="#fbbf24" stroke="#4c1d95" stroke-width="1.4" stroke-linejoin="round"/>
    <circle cx="12" cy="13.5" r="1.5" fill="#38bdf8"/>
    <circle cx="24" cy="25" r="1.5" fill="#e879f9"/>
  `,

  astra_s2: `
    <!-- Eclipse Elemental: lua crescente eclipsando anel solar com aura arcana -->
    <circle cx="18" cy="18" r="11.5" fill="#ede9fe" stroke="#7c3aed" stroke-width="1.6" stroke-dasharray="5 3"/>
    <circle cx="19" cy="18" r="7.5" fill="#fbbf24" stroke="#b45309" stroke-width="1.6"/>
    <path d="M20.5 11.2C16.6 11.2 13.5 14.3 13.5 18.2C13.5 22.1 16.6 25.2 20.5 25.2C17.2 24.4 15.8 21.5 15.8 18.2C15.8 14.9 17.2 12 20.5 11.2Z" fill="#4c1d95"/>
    <circle cx="16.2" cy="18" r="6.2" fill="#4c1d95" stroke="#38bdf8" stroke-width="1.4"/>
    <circle cx="24" cy="11" r="1.5" fill="#38bdf8"/>
    <circle cx="11" cy="25" r="1.4" fill="#fbbf24"/>
  `,

  astra_s3: `
    <!-- Meteoro Lunar: meteoro de cristal lunar caindo com cauda estelar -->
    <path d="M15.5 20.5L29 7M13.5 16L24 6.5M20 22.5L29.5 12" stroke="#a855f7" stroke-width="2" stroke-linecap="round"/>
    <path d="M16 19.5L27 8.5" stroke="#fef08a" stroke-width="1.8" stroke-linecap="round"/>
    <polygon points="13,15.5 19,17 20.5,23 15.5,28.5 9.5,27 8,21" fill="#e0e7ff" stroke="#4c1d95" stroke-width="1.8" stroke-linejoin="round"/>
    <polygon points="13,15.5 19,17 15.5,22 9.5,20.5" fill="#c084fc"/>
    <circle cx="14.5" cy="22" r="1.8" fill="#fbbf24"/>
  `,

  astra_s4: `
    <!-- Dobra Temporal: ampulheta/portal temporal curvo com anéis arcanos -->
    <circle cx="18" cy="18" r="12" fill="#fae8ff" fill-opacity="0.7" stroke="#a855f7" stroke-width="1.7"/>
    <path d="M12.5 10H23.5L18 18L23.5 26H12.5L18 18L12.5 10Z" fill="#fbbf24" stroke="#4c1d95" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M11 10H25M11 26H25" stroke="#4c1d95" stroke-width="2" stroke-linecap="round"/>
    <path d="M7.5 14C8.5 10 12 7.5 16 7" stroke="#38bdf8" stroke-width="1.7" stroke-linecap="round"/>
    <path d="M28.5 22C27.5 26 24 28.5 20 29" stroke="#e879f9" stroke-width="1.7" stroke-linecap="round"/>
  `
};

const ELEMENT_FALLBACK_MAP = {
  wind: { attack: 'zephyr_s1', terrain: 'zephyr_s2', ultimate: 'zephyr_s3', dodge: 'zephyr_s4' },
  electric: { attack: 'volt_s1', terrain: 'volt_s2', ultimate: 'volt_s3', dodge: 'volt_s4' },
  solar: { attack: 'solar_s1', terrain: 'solar_s2', ultimate: 'solar_s3', dodge: 'solar_s4' },
  earth: { attack: 'terran_s1', terrain: 'terran_s2', ultimate: 'terran_s3', dodge: 'terran_s4' },
  fire: { attack: 'ignis_s1', terrain: 'ignis_s2', ultimate: 'ignis_s3', dodge: 'ignis_s4' },
  nature: { attack: 'sylva_s1', terrain: 'sylva_s2', ultimate: 'sylva_s3', dodge: 'sylva_s4' },
  water: { attack: 'coralis_s1', terrain: 'coralis_s2', ultimate: 'coralis_s3', dodge: 'coralis_s4' },
  ice: { attack: 'glacius_s1', terrain: 'glacius_s2', ultimate: 'glacius_s3', dodge: 'glacius_s4' },
  shadow: { attack: 'nox_s1', terrain: 'nox_s2', ultimate: 'nox_s3', dodge: 'nox_s4' },
  stellar: { attack: 'astra_s1', terrain: 'astra_s2', ultimate: 'astra_s3', dodge: 'astra_s4' }
};

function resolveElementKey(skill, dragon) {
  const raw = String(skill?.element || dragon?.element || '').toLowerCase();
  if (ELEMENT_FALLBACK_MAP[raw]) return raw;
  if (raw.includes('vento') || raw.includes('ar')) return 'wind';
  if (raw.includes('elétr') || raw.includes('eletr') || raw.includes('trov')) return 'electric';
  if (raw.includes('solar') || raw.includes('luz')) return 'solar';
  if (raw.includes('terra') || raw.includes('rocha')) return 'earth';
  if (raw.includes('fogo') || raw.includes('lava') || raw.includes('magma')) return 'fire';
  if (raw.includes('natur') || raw.includes('flor')) return 'nature';
  if (raw.includes('gelo') || raw.includes('glac')) return 'ice';
  if (raw.includes('água') || raw.includes('agua') || raw.includes('ocean') || raw.includes('mar')) return 'water';
  if (raw.includes('sombr') || raw.includes('abis')) return 'shadow';
  if (raw.includes('estel') || raw.includes('arcan') || raw.includes('lua')) return 'stellar';
  return 'solar';
}

/**
 * Retorna o HTML do ícone SVG exclusivo para uma habilidade de dragão.
 * @param {object|string} skill Objeto da skill (com .id, .type, .element) ou skillId string
 * @param {object} [dragon] Dragão dono da skill (opcional, usado no fallback)
 * @param {object} [options] { size?: number, className?: string }
 * @returns {string} Markup SVG inline pronto para inserção no DOM
 */
export function getDragonSkillIconSvg(skill, dragon = null, options = {}) {
  const size = options.size || 32;
  const className = options.className || '';
  const skillId = typeof skill === 'string' ? skill : skill?.id;

  if (skillId && DRAGON_SKILL_ICONS[skillId]) {
    return wrapSvg(DRAGON_SKILL_ICONS[skillId], size, className);
  }

  const elemKey = resolveElementKey(typeof skill === 'object' ? skill : null, dragon);
  const typeKey = (typeof skill === 'object' && skill?.type) || 'attack';
  const fallbackId = ELEMENT_FALLBACK_MAP[elemKey]?.[typeKey] || ELEMENT_FALLBACK_MAP[elemKey]?.attack || 'solar_s1';
  return wrapSvg(DRAGON_SKILL_ICONS[fallbackId], size, className);
}
