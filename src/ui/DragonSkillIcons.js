/**
 * DragonSkillIcons.js
 * 40 ícones vetoriais SVG exclusivos (4 habilidades x 10 dragões oficiais),
 * desenhados no estilo flat-shaded cel-art do jogo (alinhado a assets/Dragon/stamps/*.svg
 * e ao sistema Animal Island UI), com medalhão elemental suave e silhueta única de alta leitura.
 * Sem emojis, sem contornos ruidosos e sem IDs de gradiente globais.
 */

const wrapSvg = (inner, size = 40, extraClass = '') => {
  const cls = extraClass ? `dragon-skill-custom-svg ${extraClass}` : 'dragon-skill-custom-svg';
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
};

/**
 * Medalhão elemental flat-shaded (viewBox 64x64) com topo iluminado e base sombreada.
 * Em skills Supremas (isUltimate = true), adiciona dois brilhos estelares dourados discretos.
 */
const medallion = (bg, shade, gloss, isUltimate = false) => `
  <rect x="2" y="2" width="60" height="60" rx="16" fill="${bg}"/>
  <path d="M2 45V46C2 54.84 9.16 62 18 62H46C54.84 62 62 54.84 62 46V45C50 51.5 14 51.5 2 45Z" fill="${shade}"/>
  <path d="M18 5H46C52.4 5 57.3 8.9 58.6 13.8C46.5 9.8 17.5 9.8 5.4 13.8C6.7 8.9 11.6 5 18 5Z" fill="${gloss}"/>
  ${isUltimate
    ? '<path d="M11.5 8L12.8 11.1L15.9 12.4L12.8 13.7L11.5 16.8L10.2 13.7L7.1 12.4L10.2 11.1Z" fill="#fde047"/><path d="M52.5 8.5L53.5 11L56 12L53.5 13L52.5 15.5L51.5 13L49 12L51.5 11Z" fill="#fde047"/>'
    : ''}
`;

export const DRAGON_SKILL_ICONS = {
  // =========================================================================
  // 1. ZEPHYRA — Ar / Vento (Céu claro, ciano e detalhes dourado-creme)
  // =========================================================================
  zephyr_s1: `
    ${medallion('#dcf4ff', '#bce6fb', '#f2fbff')}
    <!-- Lâmina de Vento: grande crescente afiado diagonal de ar ciano -->
    <path d="M14 48C17 28 31 14 51 12C45 27 38 41 22 51C18 52.5 15 50.8 14 48Z" fill="#0284c7"/>
    <path d="M15.5 46.5C19 28.5 32 16 49.5 13.5C42.5 25.5 35.5 37.5 21.5 48.2C18.5 49 16.5 48.2 15.5 46.5Z" fill="#38bdf8"/>
    <path d="M22 40.5C27 28 35.5 19.5 47.5 15.5C41 23 34.5 32 25.5 41.5C23.8 42.2 22.5 41.8 22 40.5Z" fill="#e0f2fe"/>
    <path d="M10 25C15 21 20.5 18.5 26 17.5C21 20.5 16.5 23.8 12.5 27.5C10.5 27.5 9.6 26.2 10 25Z" fill="#0ea5e9"/>
    <path d="M36 49.5C41.5 47 46.5 43.5 50.5 38.5C48.5 44.5 44.2 49.2 38.5 51.8C36.5 52 35.5 50.8 36 49.5Z" fill="#7dd3fc"/>
    <path d="M49 27L51 30.5L54.5 32.5L51 34.5L49 38L47 34.5L43.5 32.5L47 30.5Z" fill="#fde047"/>
  `,

  zephyr_s2: `
    ${medallion('#dcf4ff', '#bce6fb', '#f2fbff')}
    <!-- Vendaval Propulsor: 3 faixas grossas de rajada direcional -->
    <path d="M10 24H37C41.5 24 44.5 21 44.5 17C44.5 13.2 41.6 10.5 38 10.5C35.2 10.5 33 12.2 32.4 14.5C35 13.6 38.2 14.6 38.2 17C38.2 18.8 36.8 19.8 34.8 19.8H10C8.2 19.8 7 20.8 7 22C7 23.2 8.2 24 10 24Z" fill="#0284c7"/>
    <path d="M9 34.5H47.5C52.5 34.5 56 37.8 56 42.2C56 46.4 52.6 49.5 48.5 49.5C45.4 49.5 43 47.6 42.4 45C45.2 46 49 45 49 42.2C49 40 47.4 39 45 39H9C7 39 5.5 37.8 5.5 36.7C5.5 35.5 7 34.5 9 34.5Z" fill="#38bdf8"/>
    <path d="M13 31.5H46C48 31.5 49.5 30.2 49.5 28.5C49.5 26.8 48 25.5 46 25.5H13C11.2 25.5 10 26.8 10 28.5C10 30.2 11.2 31.5 13 31.5Z" fill="#0ea5e9"/>
    <path d="M15 29.2H42.5C43.6 29.2 44.5 28.5 44.5 27.7C44.5 26.9 43.6 26.2 42.5 26.2H15C13.9 26.2 13 26.9 13 27.7C13 28.5 13.9 29.2 15 29.2Z" fill="#e0f2fe"/>
    <path d="M17 47.5H33C35.2 47.5 37 49 37 51C37 53 35.2 54.5 33 54.5C31.2 54.5 29.8 53.6 29.2 52.2C31 52.6 32.5 52 32.5 50.8C32.5 49.8 31.6 49.2 30.2 49.2H17C15.5 49.2 14.5 48.5 14.5 48.3C14.5 47.8 15.5 47.5 17 47.5Z" fill="#0369a1"/>
    <path d="M47 22L55 28.5L47 35L49.5 28.5Z" fill="#fde047"/>
  `,

  zephyr_s3: `
    ${medallion('#d4f1ff', '#a8ddf8', '#eefaff', true)}
    <!-- Ciclone Devastador: funil de tornado em camadas sólidas espiraladas -->
    <ellipse cx="32" cy="18.5" rx="20" ry="6.2" fill="#0284c7"/>
    <ellipse cx="32" cy="17.2" rx="18" ry="4.5" fill="#7dd3fc"/>
    <ellipse cx="32" cy="16.5" rx="12" ry="2.2" fill="#f0f9ff"/>
    <path d="M15 23.5C21 27.5 43 27.5 49 23.5L44.5 32.8C39 36 25 36 19.5 32.8L15 23.5Z" fill="#0ea5e9"/>
    <path d="M18.5 25.5C23.5 28.2 39 28.5 45.5 25.5L43 30.5C38 33 25 33 20.8 30.5L18.5 25.5Z" fill="#38bdf8"/>
    <path d="M21 34.5C25.5 37.5 38.5 37.5 43 34.5L39 43.2C35.5 45.2 28.5 45.2 25 43.2L21 34.5Z" fill="#0284c7"/>
    <path d="M23.5 36C27 38 36 38.2 40.5 36L38 41.2C35 42.8 28.5 42.8 25.8 41.2L23.5 36Z" fill="#7dd3fc"/>
    <path d="M26 44.5C28.8 46.2 35.2 46.2 38 44.5L33.5 55.2C32.8 56.8 31.2 56.8 30.5 55.2L26 44.5Z" fill="#0369a1"/>
    <path d="M28.5 45.5L35 45.5L32.2 53L28.5 45.5Z" fill="#bae6fd"/>
    <path d="M10 35L15.5 32.5L13.5 38Z" fill="#fde047"/>
    <path d="M49 41L54.5 38.5L52.5 44Z" fill="#fde047"/>
  `,

  zephyr_s4: `
    ${medallion('#fff3cf', '#fae1a5', '#fffbef')}
    <!-- Salto Aéreo: asa emplumada ascendente com arco eólico -->
    <path d="M14 51C22 55 42 55 50 51C42 48.5 22 48.5 14 51Z" fill="#38bdf8"/>
    <path d="M17 44C17.5 27 29 14 50 11C46.5 20.5 40 25 33.5 26.8C39 27.2 44 25.8 47.5 23.8C44 32 36.5 36 29.5 37.2C34.5 38.2 39 37.2 42 35.5C37.5 43.5 28 47 17 44Z" fill="#0284c7"/>
    <path d="M19 42.5C20 27.5 30 16.5 47.5 13.5C44 21 38.5 24.8 32 26.5C37.5 26.8 41.8 25.8 44.5 24.5C41.2 31.2 34.8 34.8 28.2 36C33 36.8 36.8 36.2 39 35C35.2 41.2 27.5 44.5 19 42.5Z" fill="#ffffff"/>
    <path d="M20.5 40.5C23.5 30 31.5 21 43.5 16.5C37.5 23 31.5 30.5 24 41.5Z" fill="#bae6fd"/>
    <path d="M12 22L14 25.5L17.5 27.5L14 29.5L12 33L10 29.5L6.5 27.5L10 25.5Z" fill="#f59e0b"/>
  `,

  // =========================================================================
  // 2. VOLT — Elétrico (Índigo real do dragão #594198 + ciano elétrico #34d7e3)
  // =========================================================================
  volt_s1: `
    ${medallion('#e6e2fa', '#cfc7f4', '#f5f3ff')}
    <!-- Centelha Rápida: grande raio geométrico ciano com núcleo branco -->
    <path d="M45 8L18 32H31L21 56L48 30H35L45 8Z" fill="#382663"/>
    <path d="M43.5 10.5L21 31H32.5L24 52.5L45.5 31H34L43.5 10.5Z" fill="#22d3ee"/>
    <path d="M39 16.5L26.5 29.5H34.5L28.5 44.5L40.5 32.5H32.5L39 16.5Z" fill="#ecfeff"/>
    <path d="M13 17L17.5 20.5L12.5 22.5Z" fill="#594198"/>
    <path d="M51 42L46.5 45.5L51.5 47.5Z" fill="#594198"/>
  `,

  volt_s2: `
    ${medallion('#e6e2fa', '#cfc7f4', '#f5f3ff')}
    <!-- Descarga Terrestre: raio vertical partindo rocha no solo ao meio -->
    <path d="M9 51L15 39L26 42L29 53H9Z" fill="#594198"/>
    <path d="M11 50L16 41L24.5 43.2L26.5 50H11Z" fill="#818cf8"/>
    <path d="M55 51L49 39L38 42L35 53H55Z" fill="#594198"/>
    <path d="M53 50L48 41L39.5 43.2L37.5 50H53Z" fill="#818cf8"/>
    <path d="M35.5 8L21.5 29H31.5L27 49.5L44 26H33.5L35.5 8Z" fill="#0891b2"/>
    <path d="M34.5 11L24 27.5H32.8L29.2 44.5L41.2 27.5H32.2L34.5 11Z" fill="#22d3ee"/>
    <path d="M33.5 16L27.5 26.5H33L31 37.5L37.5 28H32.5L33.5 16Z" fill="#fef08a"/>
  `,

  volt_s3: `
    ${medallion('#dcd6f7', '#c1b6f0', '#f1eeff', true)}
    <!-- Tempestade de Raios: nuvem carregada roxa com 2 raios brilhantes -->
    <path d="M18 33H47C51.8 33 55 29.6 55 25.4C55 21.5 52 18.4 48 18C46.5 13 41.8 9.8 36.2 9.8C31.2 9.8 27 12.6 25.4 16.8C24.2 16.4 23 16.2 21.8 16.2C16.4 16.2 12 20.2 12 25.2C12 29.6 14.5 33 18 33Z" fill="#382663"/>
    <path d="M19 30.8H46.5C50.2 30.8 52.8 28.2 52.8 25C52.8 21.8 50.3 19.5 47 19.2C45.6 14.8 41.5 12 36.4 12C32 12 28.4 14.4 27 18.2C25.8 17.8 24.4 17.6 23 17.6C18.4 17.6 14.8 20.8 14.8 24.8C14.8 28.4 16.6 30.8 19 30.8Z" fill="#594198"/>
    <path d="M23 19.5C27 16.5 34 15.8 40 17.5C35.5 18.5 28.5 19.2 23 19.5Z" fill="#9c75d4"/>
    <path d="M24 32L17 44.5H23.5L19.5 56L31 41.5H24.5L28 32Z" fill="#22d3ee"/>
    <path d="M24.5 34.5L20 43H24.8L22.2 51L28.5 42.5H24L26.5 34.5Z" fill="#ecfeff"/>
    <path d="M40.5 32L34 44.5H40.5L36.5 56L48 41.5H41.5L45 32Z" fill="#fbbf24"/>
    <path d="M41 34.5L36.8 43H41.4L39 51L45.2 42.5H40.8L43.2 34.5Z" fill="#fef9c3"/>
  `,

  volt_s4: `
    ${medallion('#fff3cf', '#fae1a5', '#fffbef')}
    <!-- Piscar Relâmpago: rastro veloz de teleporte com raio elétrico -->
    <circle cx="32" cy="32" r="22" fill="#594198" fill-opacity="0.16"/>
    <path d="M10 24H27L24 29H10C8.5 29 7.5 27.9 7.5 26.5C7.5 25.1 8.5 24 10 24Z" fill="#818cf8"/>
    <path d="M13 33H25L22.5 38H13C11.5 38 10.5 36.9 10.5 35.5C10.5 34.1 11.5 33 13 33Z" fill="#594198"/>
    <path d="M16 42H24L22 46.5H16C14.8 46.5 14 45.5 14 44.2C14 43 14.8 42 16 42Z" fill="#818cf8"/>
    <path d="M45 12L25 32H35L28 52L51 29H40L45 12Z" fill="#382663"/>
    <path d="M43.5 15L28.5 30.8H36.8L31.5 47.5L47.5 30.5H38.5L43.5 15Z" fill="#22d3ee"/>
    <path d="M40.5 20.5L32.5 29.8H37.8L34.5 40.5L43 31.5H37.8L40.5 20.5Z" fill="#ecfeff"/>
  `,

  // =========================================================================
  // 3. SOL — Luz Solar (Dourado vibrante, laranja quente e creme luminoso)
  // =========================================================================
  solar_s1: `
    ${medallion('#fff2c6', '#fde093', '#fffbeb')}
    <!-- Raio da Aurora: feixe solar diagonal terminando em estrela brilhante -->
    <path d="M11 53L39 20L46 27L18 53H11Z" fill="#f97316"/>
    <path d="M14 51L40 22L44 26L18.5 51H14Z" fill="#fbbf24"/>
    <path d="M17 48.5L39.5 24.5L41.5 26.5L19 48.5Z" fill="#fffbeb"/>
    <path d="M44 8L47.5 18.5L58 22L47.5 25.5L44 36L40.5 25.5L30 22L40.5 18.5Z" fill="#ea580c"/>
    <path d="M44 11.5L46.8 19.2L54.5 22L46.8 24.8L44 32.5L41.2 24.8L33.5 22L41.2 19.2Z" fill="#fde047"/>
    <circle cx="44" cy="22" r="4" fill="#fffbeb"/>
  `,

  solar_s2: `
    ${medallion('#ffedd5', '#fed7aa', '#fff7ed')}
    <!-- Onda de Calor: 3 línguas térmicas subindo sobre solo escaldante -->
    <path d="M10 52C16 48 24 48 32 51C40 54 48 54 54 50V55C48 58 40 58 32 55C24 52 16 52 10 56V52Z" fill="#c2410c"/>
    <path d="M18 45C14 38 22 32 18 24C15.5 19.5 18.5 15 22 13C20.5 18.5 25 22 24 29C23.2 34.5 26 39 23 45H18Z" fill="#f97316"/>
    <path d="M30 46C25 37 35 29 30 19C27.5 14 31 9.5 35 7.5C33.2 14.5 39.5 19.5 38 28.5C37 35 40.5 40 36.5 46H30Z" fill="#ea580c"/>
    <path d="M31.5 44.5C28 37.5 35.5 31 32 22C30.5 18.2 32.5 14.8 34.5 13C33.8 18 37.5 22 36.2 29C35.2 34.5 37.5 39 35 44.5H31.5Z" fill="#fde047"/>
    <path d="M44 45C40 38 48 32 44 24C41.5 19.5 44.5 15 48 13C46.5 18.5 51 22 50 29C49.2 34.5 52 39 49 45H44Z" fill="#f97316"/>
  `,

  solar_s3: `
    ${medallion('#ffedc2', '#fdd47a', '#fffbeb', true)}
    <!-- Supernova Solar: explosão estelar de 8 pontas com núcleo radiante -->
    <path d="M32 6L37.5 19.5L51 13L44.5 26.5L58 32L44.5 37.5L51 51L37.5 44.5L32 58L26.5 44.5L13 51L19.5 37.5L6 32L19.5 26.5L13 13L26.5 19.5Z" fill="#ea580c"/>
    <path d="M32 12L36.2 22.2L46.5 17.5L41.8 27.8L52 32L41.8 36.2L46.5 46.5L36.2 41.8L32 52L27.8 41.8L17.5 46.5L22.2 36.2L12 32L22.2 27.8L17.5 17.5L27.8 22.2Z" fill="#fbbf24"/>
    <circle cx="32" cy="32" r="11.5" fill="#fde047"/>
    <circle cx="32" cy="32" r="6.8" fill="#fffbeb"/>
  `,

  solar_s4: `
    ${medallion('#fff3cf', '#fae1a5', '#fffbef')}
    <!-- Clarão Protetor: escudo circular solar com estrela central -->
    <circle cx="32" cy="32" r="22" fill="#d97706"/>
    <circle cx="32" cy="32" r="18.5" fill="#fbbf24"/>
    <circle cx="32" cy="32" r="13.5" fill="#fef08a"/>
    <path d="M32 14L35.5 27L48.5 32L35.5 37L32 50L28.5 37L15.5 32L28.5 27Z" fill="#fffbeb"/>
    <circle cx="32" cy="32" r="4.5" fill="#f97316"/>
    <circle cx="32" cy="32" r="2.2" fill="#fffbeb"/>
  `,

  // =========================================================================
  // 4. TERRAN — Terra / Rocha (Granito quente #78716c + musgo #84cc16)
  // =========================================================================
  terran_s1: `
    ${medallion('#ebe7e0', '#d6cfc2', '#f7f5f0')}
    <!-- Garras de Pedra: 3 riscos pesados de garras de granito + lasca -->
    <path d="M12 19C20 22 27 31 30 46C22 38 16 30 12 19Z" fill="#57534e"/>
    <path d="M14.5 21.5C20.5 24.5 25.5 31.5 28 42.5C22.5 36.2 18 30 14.5 21.5Z" fill="#a8a29e"/>
    <path d="M23 11C34 16 42 27 45 48C35.5 38 28.5 26 23 11Z" fill="#44403c"/>
    <path d="M26 14C34.5 18.8 40.5 28 43 44C35.5 35.8 30 25.5 26 14Z" fill="#d6d3d1"/>
    <path d="M39 14C46.5 19.5 52 28.5 54 42C47.5 34.5 42.5 25.5 39 14Z" fill="#57534e"/>
    <path d="M41.5 17C47 21.5 51 28.5 52.5 38.5C47.5 32.5 43.8 25.5 41.5 17Z" fill="#a8a29e"/>
    <polygon points="12,48 20,46 16,54" fill="#78716c"/>
    <polygon points="44,49 53,46 51,54" fill="#84cc16"/>
  `,

  terran_s2: `
    ${medallion('#ebe7e0', '#d6cfc2', '#f7f5f0')}
    <!-- Impacto Sísmico: grande bloco de rocha esmagando o solo com fissuras -->
    <polygon points="20,10 44,10 52,24 44,39 20,39 12,24" fill="#44403c"/>
    <polygon points="21.5,12.5 42.5,12.5 49.5,24 42.5,36.5 21.5,36.5 14.5,24" fill="#78716c"/>
    <polygon points="21.5,12.5 42.5,12.5 37,22 25,22" fill="#d6d3d1"/>
    <polygon points="14.5,24 25,22 21.5,36.5" fill="#a8a29e"/>
    <path d="M22 14C27 12.2 37 12.2 42 14.5C39 17.5 25 17.5 22 14Z" fill="#84cc16"/>
    <path d="M10 46H54V51H10Z" fill="#57534e"/>
    <path d="M32 39L28 55H36L32 39Z" fill="#44403c"/>
    <path d="M21 43L12 54L18 55L25 45Z" fill="#78716c"/>
    <path d="M43 43L52 54L46 55L39 45Z" fill="#78716c"/>
  `,

  terran_s3: `
    ${medallion('#e3dfd7', '#cbc4b6', '#f6f4ef', true)}
    <!-- Terremoto Rochoso: 3 estacas pontiagudas de rocha brotando com musgo -->
    <polygon points="8,53 18,26 27,53" fill="#57534e"/>
    <polygon points="18,26 18,53 27,53" fill="#44403c"/>
    <polygon points="37,53 46,24 56,53" fill="#57534e"/>
    <polygon points="46,24 46,53 56,53" fill="#44403c"/>
    <polygon points="18,54 32,10 46,54" fill="#a8a29e"/>
    <polygon points="32,10 32,54 46,54" fill="#78716c"/>
    <polygon points="24,54 32,20 32,54" fill="#d6d3d1"/>
    <path d="M24 38L31 31L39 37L34 42L27 42Z" fill="#84cc16"/>
    <rect x="8" y="51" width="48" height="5" rx="2.5" fill="#44403c"/>
  `,

  terran_s4: `
    ${medallion('#fff3cf', '#fae1a5', '#fffbef')}
    <!-- Carapaça Blindada: escudo pétreo facetado com detalhes em musgo -->
    <path d="M32 9L52 17.5V34C52 45 43.2 52.8 32 56C20.8 52.8 12 45 12 34V17.5L32 9Z" fill="#44403c"/>
    <path d="M32 12.2L49 19.5V33.5C49 42.8 41.5 49.5 32 52.5C22.5 49.5 15 42.8 15 33.5V19.5L32 12.2Z" fill="#78716c"/>
    <path d="M32 12.2L49 19.5V33.5C49 42.8 41.5 49.5 32 52.5V12.2Z" fill="#57534e"/>
    <path d="M32 17L43 21.8V32.5C43 39.2 38 44.2 32 46.5C26 44.2 21 39.2 21 32.5V21.8L32 17Z" fill="#a8a29e"/>
    <path d="M32 17L21 21.8V32.5C21 39.2 26 44.2 32 46.5V17Z" fill="#d6d3d1"/>
    <path d="M18 22C21.5 19.5 26 18.5 29 19.2C27.5 22.5 22.5 24 18 22Z" fill="#84cc16"/>
    <path d="M37 42.5C41 41 44.5 38 46.5 34.5C46 39 42.5 43.2 37 42.5Z" fill="#84cc16"/>
  `,

  // =========================================================================
  // 5. IGNIS — Fogo Vulcânico (Obsidiana #3b3943 + magma #ef4444 / #f97316 / #ffd19a)
  // =========================================================================
  ignis_s1: `
    ${medallion('#fee2e2', '#fecaca', '#fff5f5')}
    <!-- Presas de Brasa: mandíbula incandescente mordendo com chama -->
    <path d="M11 22C13 13 21.5 10 32 10C42.5 10 51 13 53 22C47 18.5 39.5 17 32 17C24.5 17 17 18.5 11 22Z" fill="#b91c1c"/>
    <path d="M15 19L23 41L30 19Z" fill="#f97316"/>
    <path d="M17.8 20L23 36.5L27.5 20Z" fill="#fef08a"/>
    <path d="M34 19L41 41L49 19Z" fill="#f97316"/>
    <path d="M36.5 20L41 36.5L46.2 20Z" fill="#fef08a"/>
    <path d="M18 52L24 38L32 47L40 38L46 52C41.5 54.5 22.5 54.5 18 52Z" fill="#ef4444"/>
    <path d="M23 51L26.5 43.5L32 49.5L37.5 43.5L41 51Z" fill="#fbbf24"/>
  `,

  ignis_s2: `
    ${medallion('#fee2e2', '#fecaca', '#fff5f5')}
    <!-- Bafo de Magma: grande jato curvo de lava derretida com gotas -->
    <path d="M9 39C18 26 30 16 53 13C51 29 44 42 27 49C18 52 11 47 9 39Z" fill="#b91c1c"/>
    <path d="M12.5 39C20.5 28.5 31 20 49.5 17.5C47 30.5 40.5 40.5 26 45.8C19.5 47.8 14.2 44.5 12.5 39Z" fill="#f97316"/>
    <path d="M18 38.5C24.5 31.5 32.5 25.5 44 23.5C41.5 31.8 36 38.5 25.5 41.8C21.5 42.5 19 41 18 38.5Z" fill="#fde047"/>
    <circle cx="52" cy="39" r="4.5" fill="#ef4444"/>
    <circle cx="51" cy="38" r="2" fill="#fde047"/>
    <circle cx="43" cy="50" r="3.5" fill="#f97316"/>
  `,

  ignis_s3: `
    ${medallion('#ffd9d9', '#f9b8b8', '#fff3f3', true)}
    <!-- Erupção Vulcânica: vulcão de obsidiana cuspindo coluna de fogo -->
    <path d="M10 55L21 34H43L54 55H10Z" fill="#2d2b35"/>
    <path d="M21 34L32 34L27 55H10L21 34Z" fill="#4e4a55"/>
    <path d="M25 34L22 46L26 45L28 34Z" fill="#f97316"/>
    <path d="M39 34L42 46L38 45L36 34Z" fill="#ef4444"/>
    <path d="M22 34C18 24 22 14 32 7C42 14 46 24 42 34H22Z" fill="#ef4444"/>
    <path d="M26 34C23.5 26 26 18.5 32 13C38 18.5 40.5 26 38 34H26Z" fill="#f97316"/>
    <path d="M28.5 34C27.2 28.5 28.8 23.5 32 19.5C35.2 23.5 36.8 28.5 35.5 34H28.5Z" fill="#fef08a"/>
    <circle cx="15" cy="21" r="3.2" fill="#f97316"/>
    <circle cx="49" cy="19" r="3.2" fill="#ef4444"/>
  `,

  ignis_s4: `
    ${medallion('#fff3cf', '#fae1a5', '#fffbef')}
    <!-- Explosão de Cinzas: nuvem de fumaça estilizada com brasas e arco evasivo -->
    <path d="M17 48H47C52.5 48 56 44 56 39C56 34.5 52.5 30.8 48 30.4C46.5 24 40.8 20 34 20C28 20 23 23.8 21.4 29C15.8 29.5 11.5 33.8 11.5 39C11.5 44 13.8 48 17 48Z" fill="#57534e"/>
    <path d="M19 45.5H46C50.2 45.5 53 42.5 53 38.8C53 35.2 50.2 32.5 46.5 32.2C45 27 40.2 23.5 34.4 23.5C29.4 23.5 25.2 26.6 23.8 31C19.2 31.4 15.5 34.8 15.5 38.8C15.5 42.5 17 45.5 19 45.5Z" fill="#78716c"/>
    <circle cx="24" cy="36" r="3.8" fill="#f97316"/>
    <circle cx="38" cy="33" r="4.2" fill="#fde047"/>
    <circle cx="32" cy="41.5" r="3" fill="#ef4444"/>
    <path d="M15 21C22 12 36 10 47 15.5L45 11L53 16.8L43.5 20L45.5 17C36 13.5 24 15 18 22.5Z" fill="#ea580c"/>
  `,

  // =========================================================================
  // 6. SYLVA — Natureza (Verde-menta esmeralda #10b981 + flores rosa #f472b6)
  // =========================================================================
  sylva_s1: `
    ${medallion('#dcfce7', '#bbf7d0', '#f0fdf4')}
    <!-- Chicote de Cipó: cipó grosso em S com espinhos e flor rosa na ponta -->
    <path d="M12 50C17 44 19 34 27 27C34 21 42 20 48 15" stroke="#047857" stroke-width="8.5" stroke-linecap="round"/>
    <path d="M12 50C17 44 19 34 27 27C34 21 42 20 48 15" stroke="#34d399" stroke-width="4" stroke-linecap="round"/>
    <path d="M21 34L14 28L23 30Z" fill="#065f46"/>
    <path d="M31 27L37 33L28 31Z" fill="#065f46"/>
    <circle cx="48" cy="16" r="8" fill="#ec4899"/>
    <circle cx="48" cy="16" r="5.5" fill="#f472b6"/>
    <circle cx="48" cy="16" r="2.6" fill="#fef08a"/>
    <path d="M22 48C30 49 40 44 46 37" stroke="#6ee7b7" stroke-width="3" stroke-linecap="round"/>
  `,

  sylva_s2: `
    ${medallion('#dcfce7', '#bbf7d0', '#f0fdf4')}
    <!-- Raízes Vivas: raízes esmeralda brotando do solo com folhas -->
    <rect x="8" y="49" width="48" height="6" rx="3" fill="#7a583e"/>
    <path d="M18 50C18 35 25 27 23 16C28 20 30 27 29 36L24 50Z" fill="#059669"/>
    <path d="M46 50C46 35 39 27 41 17C36 21 34 28 35 36L40 50Z" fill="#10b981"/>
    <path d="M28.5 50V26H35.5V50Z" fill="#047857"/>
    <path d="M32 27C32 18 39 14 45 17C41.5 23 37 26.5 32 27Z" fill="#34d399"/>
    <path d="M25 31C18 28 15 22 19 18C24 21 26 26.5 25 31Z" fill="#6ee7b7"/>
    <circle cx="32" cy="23" r="3.5" fill="#f472b6"/>
  `,

  sylva_s3: `
    ${medallion('#d1fae5', '#a7f3d0', '#ecfdf5', true)}
    <!-- Fúria da Floresta: redemoinho de 4 grandes pétalas rosa com folhas -->
    <circle cx="32" cy="32" r="21" fill="#10b981" fill-opacity="0.18"/>
    <path d="M32 9C38 15 38 23 32 27C26 23 26 15 32 9Z" fill="#ec4899"/>
    <path d="M32 12C35.5 16.5 35.5 21.5 32 24.5C28.5 21.5 28.5 16.5 32 12Z" fill="#f9a8d4"/>
    <path d="M55 32C49 38 41 38 37 32C41 26 49 26 55 32Z" fill="#ec4899"/>
    <path d="M52 32C47.5 35.5 42.5 35.5 39.5 32C42.5 28.5 47.5 28.5 52 32Z" fill="#f9a8d4"/>
    <path d="M32 55C26 49 26 41 32 37C38 41 38 49 32 55Z" fill="#ec4899"/>
    <path d="M32 52C28.5 47.5 28.5 42.5 32 39.5C35.5 42.5 35.5 47.5 32 52Z" fill="#f9a8d4"/>
    <path d="M9 32C15 26 23 26 27 32C23 38 15 38 9 32Z" fill="#ec4899"/>
    <path d="M12 32C16.5 28.5 21.5 28.5 24.5 32C21.5 35.5 16.5 35.5 12 32Z" fill="#f9a8d4"/>
    <circle cx="32" cy="32" r="7" fill="#059669"/>
    <circle cx="32" cy="32" r="4" fill="#fde047"/>
  `,

  sylva_s4: `
    ${medallion('#fff3cf', '#fae1a5', '#fffbef')}
    <!-- Manto de Folhas: duas folhas grandes abraçando em proteção -->
    <path d="M13 33C13 18 24 11 39 12C37 27 28 38 13 33Z" fill="#059669"/>
    <path d="M16 31C16.5 20 25 14.5 36 15C34.5 26 27.5 34.5 16 31Z" fill="#34d399"/>
    <path d="M18 29L33 17" stroke="#065f46" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M51 31C51 46 40 53 25 52C27 37 36 26 51 31Z" fill="#047857"/>
    <path d="M48 33C47.5 44 39 49.5 28 49C29.5 38 36.5 29.5 48 33Z" fill="#10b981"/>
    <path d="M46 35L31 47" stroke="#a7f3d0" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="46" cy="18" r="4" fill="#f472b6"/>
    <circle cx="18" cy="46" r="3.5" fill="#f472b6"/>
  `,

  // =========================================================================
  // 7. CORALIS — Água Marinha (Turquesa #52b8bd + coral rosa #f08ca0)
  // =========================================================================
  coralis_s1: `
    ${medallion('#daf7f9', '#b2ebef', '#effcfd')}
    <!-- Jato de Bolhas: bolha principal grande brilhante + bolhas de apoio -->
    <circle cx="39" cy="24" r="14" fill="#0e7490"/>
    <circle cx="39" cy="24" r="11.5" fill="#22d3ee"/>
    <circle cx="37.5" cy="22.5" r="9" fill="#67e8f9"/>
    <path d="M33 17.5C35.2 15.2 38.8 14.5 41.8 15.8" stroke="#ffffff" stroke-width="3.4" stroke-linecap="round"/>
    <circle cx="20" cy="41" r="9.5" fill="#0e7490"/>
    <circle cx="20" cy="41" r="7.5" fill="#52b8bd"/>
    <circle cx="17.5" cy="38.2" r="2.2" fill="#ffffff"/>
    <circle cx="43" cy="47" r="6" fill="#06b6d4"/>
    <circle cx="41.5" cy="45.5" r="1.8" fill="#ffffff"/>
    <circle cx="16" cy="21" r="4.5" fill="#f08ca0"/>
  `,

  coralis_s2: `
    ${medallion('#daf7f9', '#b2ebef', '#effcfd')}
    <!-- Torrente dos Recifes: onda marinha curvada com espuma e coral -->
    <path d="M9 49C11.5 25 25 13 42 15C48.5 15.8 52.5 20.5 50.5 26C48.5 31 42.5 31.5 39.5 28C37 25 39 21.5 42 22C36 21.5 30.5 26.8 31.2 34C32 41 40 43.8 54 44.5V52H9V49Z" fill="#0e7490"/>
    <path d="M12 47.5C14.2 27.5 26 16.5 41 18.2C45.8 18.8 48.8 22 47.5 25.5C46 28.8 42.2 28.8 40 26.5C38.5 24.8 39.5 22.8 41.5 22.8C34.5 21.5 28.5 27.5 29.2 35.5C30 43.2 38.5 46.2 51.5 46.8V49.5H12V47.5Z" fill="#22d3ee"/>
    <path d="M18 42C19.5 30.5 26.5 23 36.5 21.5" stroke="#ecfeff" stroke-width="3.6" stroke-linecap="round"/>
    <circle cx="50" cy="19" r="3.6" fill="#f08ca0"/>
    <circle cx="53" cy="31" r="3" fill="#cffafe"/>
  `,

  coralis_s3: `
    ${medallion('#cff4f7', '#a2e5eb', '#ecfcfd', true)}
    <!-- Maelstrom Oceânico: espiral espessa de redemoinho marinho -->
    <circle cx="32" cy="32" r="22" fill="#0e7490"/>
    <circle cx="32" cy="32" r="19" fill="#52b8bd"/>
    <path d="M32 15C42 15 49 22.5 49 32C49 40.5 42 46.5 33.8 46.5C26.2 46.5 20.8 41 20.8 33.8C20.8 27.6 25.6 23.2 31.2 23.2C36 23.2 39.2 26.8 39.2 31.2C39.2 34.8 36.4 37.4 33 37.4C30.2 37.4 28.4 35.2 28.8 32.8" stroke="#ecfeff" stroke-width="4.4" stroke-linecap="round"/>
    <circle cx="32" cy="32" r="4" fill="#0e7490"/>
    <circle cx="18" cy="19" r="3.2" fill="#f08ca0"/>
    <circle cx="47" cy="45" r="3.2" fill="#f08ca0"/>
  `,

  coralis_s4: `
    ${medallion('#fff3cf', '#fae1a5', '#fffbef')}
    <!-- Mergulho Rápido: gota mergulhando com coroa de splash -->
    <ellipse cx="32" cy="47" rx="20" ry="7" fill="#0e7490"/>
    <ellipse cx="32" cy="46" rx="17" ry="5" fill="#67e8f9"/>
    <path d="M32 10C37.5 19.5 42 25.5 42 31.5C42 37 37.5 41.5 32 41.5C26.5 41.5 22 37 22 31.5C22 25.5 26.5 19.5 32 10Z" fill="#0284c7"/>
    <path d="M32 14C35.8 21.2 39 26 39 30.8C39 34.8 35.8 38 32 38C28.2 38 25 34.8 25 30.8C25 26 28.2 21.2 32 14Z" fill="#22d3ee"/>
    <path d="M29 27C28.5 29.5 29.5 32 31.5 33.5" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M16 42L10 34L19 37Z" fill="#06b6d4"/>
    <path d="M48 42L54 34L45 37Z" fill="#06b6d4"/>
    <circle cx="15" cy="27" r="3" fill="#f08ca0"/>
    <circle cx="49" cy="27" r="3" fill="#22d3ee"/>
  `,

  // =========================================================================
  // 8. GLACIUS — Gelo Glacial (Cristal azul-gelo #38bdf8 / #e0f2fe / #0369a1)
  // =========================================================================
  glacius_s1: `
    ${medallion('#e2f4ff', '#bfe4fc', '#f5fbff')}
    <!-- Lança de Gelo: estalactite cristalina facetada diagonal -->
    <polygon points="53,11 36,39 25,28" fill="#0369a1"/>
    <polygon points="50,14 35.5,36 28,28.5" fill="#7dd3fc"/>
    <polygon points="50,14 31.8,32.2 28,28.5" fill="#f0f9ff"/>
    <path d="M30 34L12 52" stroke="#0284c7" stroke-width="5.5" stroke-linecap="round"/>
    <path d="M30 34L12 52" stroke="#bae6fd" stroke-width="2.2" stroke-linecap="round"/>
    <polygon points="18,19 22,23 18,27 14,23" fill="#38bdf8"/>
    <polygon points="44,44 48,48 44,52 40,48" fill="#7dd3fc"/>
  `,

  glacius_s2: `
    ${medallion('#e2f4ff', '#bfe4fc', '#f5fbff')}
    <!-- Sopro Congelante: jato glacial em cone com cristais de gelo -->
    <path d="M9 32L49 14C52.5 22.5 52.5 41.5 49 50L9 32Z" fill="#0284c7"/>
    <path d="M13 32L46.5 17C49.5 24 49.5 40 46.5 47L13 32Z" fill="#bae6fd"/>
    <path d="M16 32L44 25L44 39L16 32Z" fill="#f0f9ff"/>
    <polygon points="41,20 46,25 41,30 36,25" fill="#0284c7"/>
    <polygon points="41,22 44,25 41,28 38,25" fill="#ffffff"/>
    <polygon points="41,34 46,39 41,44 36,39" fill="#0284c7"/>
    <polygon points="41,36 44,39 41,42 38,39" fill="#ffffff"/>
    <polygon points="29,28 33,32 29,36 25,32" fill="#38bdf8"/>
  `,

  glacius_s3: `
    ${medallion('#d8f0ff', '#aedcf9', '#f0f9ff', true)}
    <!-- Nevasca Absoluta: grande floco de neve geométrico com cristal central -->
    <path d="M32 9V55M12 20.5L52 43.5M52 20.5L12 43.5" stroke="#0369a1" stroke-width="5.2" stroke-linecap="round"/>
    <path d="M32 10.5V53.5M13.5 21.2L50.5 42.8M50.5 21.2L13.5 42.8" stroke="#7dd3fc" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M26 14L32 19.5L38 14M26 50L32 44.5L38 50" stroke="#0284c7" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M15 27.5L22 26L20 19M49 36.5L42 38L44 45" stroke="#0284c7" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M44 19L42 26L49 27.5M20 45L22 38L15 36.5" stroke="#0284c7" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
    <polygon points="32,22 41,27 41,37 32,42 23,37 23,27" fill="#0369a1"/>
    <polygon points="32,25 38,28.5 38,35.5 32,39 26,35.5 26,28.5" fill="#f0f9ff"/>
  `,

  glacius_s4: `
    ${medallion('#fff3cf', '#fae1a5', '#fffbef')}
    <!-- Escudo Glacial: barreira hexagonal de cristal de gelo facetada -->
    <polygon points="32,9 52,20.5 52,43.5 32,55 12,43.5 12,20.5" fill="#0369a1"/>
    <polygon points="32,12.5 49,22.2 49,41.8 32,51.5 15,41.8 15,22.2" fill="#7dd3fc"/>
    <polygon points="32,12.5 49,22.2 49,41.8 32,51.5" fill="#38bdf8"/>
    <polygon points="32,18 44,25 44,39 32,46 20,39 20,25" fill="#e0f2fe"/>
    <polygon points="32,23 39,32 32,41 25,32" fill="#0284c7"/>
    <polygon points="32,26 36,32 32,38 28,32" fill="#ffffff"/>
  `,

  // =========================================================================
  // 9. NOX — Sombra Abissal (Índigo profundo #312e81 + neon ciano #22d3ee)
  // =========================================================================
  nox_s1: `
    ${medallion('#dedcf7', '#c5c1ee', '#f0effc')}
    <!-- Orbe da Penumbra: esfera sombria abissal com anel e núcleo neon -->
    <circle cx="32" cy="32" r="22" fill="#06b6d4" fill-opacity="0.22"/>
    <circle cx="32" cy="32" r="16.5" fill="#1e1b4b"/>
    <circle cx="32" cy="32" r="13.5" fill="#312e81"/>
    <path d="M23 25C26 20.5 32 19 37.5 21" stroke="#22d3ee" stroke-width="3.6" stroke-linecap="round"/>
    <circle cx="36" cy="35" r="4.5" fill="#22d3ee"/>
    <circle cx="35" cy="34" r="2" fill="#ecfeff"/>
    <circle cx="15" cy="18" r="3" fill="#22d3ee"/>
    <circle cx="49" cy="46" r="3" fill="#818cf8"/>
  `,

  nox_s2: `
    ${medallion('#dedcf7', '#c5c1ee', '#f0effc')}
    <!-- Maré Negra: onda abissal escura com pontos bioluminescentes -->
    <path d="M9 48C13 26 26 15 43 17C49 17.8 52 22.5 49.5 27.5C47 32 41.5 31.5 39.5 28C34 28.5 31 33.5 33 39.5C35 45 43 46 55 46V52H9V48Z" fill="#1e1b4b"/>
    <path d="M12.5 47C16 28.5 27 19 41.5 20.5C46 21 48.2 24 46.5 27C44.8 29.8 41.2 29.5 39.5 27C33.5 27.2 29.5 33 31.5 40C33.5 46.5 42 48 52.5 48.2V50H12.5V47Z" fill="#312e81"/>
    <path d="M18 42C20 31.5 27 24.5 35.5 23.5" stroke="#22d3ee" stroke-width="3.4" stroke-linecap="round"/>
    <circle cx="24" cy="44" r="3" fill="#22d3ee"/>
    <circle cx="41" cy="42" r="2.8" fill="#67e8f9"/>
    <circle cx="49" cy="20" r="3.2" fill="#22d3ee"/>
  `,

  nox_s3: `
    ${medallion('#d5d2f5', '#b9b4ec', '#ecebfa', true)}
    <!-- Chamado das Profundezas: 3 tentáculos sombrios emergindo de portal neon -->
    <ellipse cx="32" cy="51" rx="22" ry="6.5" fill="#1e1b4b"/>
    <ellipse cx="32" cy="50" rx="18" ry="4" fill="#06b6d4"/>
    <ellipse cx="32" cy="50" rx="13" ry="2.5" fill="#1e1b4b"/>
    <path d="M19 50C15 37 11 29 17 18C21 24 23 32 25 50Z" fill="#312e81"/>
    <path d="M27.5 50.5C26.5 34 28.5 20 33.5 11C38.5 20.5 38 35 36.5 50.5Z" fill="#4338ca"/>
    <path d="M40 50C42 35 47 29 48 19C53 26.5 49 38 45 50Z" fill="#312e81"/>
    <circle cx="33" cy="24" r="2.8" fill="#22d3ee"/>
    <circle cx="18" cy="30" r="2.4" fill="#22d3ee"/>
    <circle cx="46.5" cy="31" r="2.4" fill="#22d3ee"/>
  `,

  nox_s4: `
    ${medallion('#fff3cf', '#fae1a5', '#fffbef')}
    <!-- Névoa Bioluminescente: nuvem de tinta abissal com pontos neon -->
    <path d="M17 48H47C52.5 48 56 44 56 39C56 34.2 52.4 30.5 47.6 30C46 23.5 40.4 19 33.6 19C27.2 19 21.8 23 20.2 28.8C14.8 29.4 10.8 33.8 10.8 39C10.8 44 13.4 48 17 48Z" fill="#1e1b4b"/>
    <path d="M19 45.2H46C50.2 45.2 53 42.2 53 38.6C53 35 50.2 32.2 46.2 31.8C44.8 26.5 40 22.5 34 22.5C28.8 22.5 24.4 25.8 23 30.5C18.5 31 14.5 34.5 14.5 38.6C14.5 42.2 16.5 45.2 19 45.2Z" fill="#312e81"/>
    <circle cx="24" cy="36.5" r="4" fill="#22d3ee"/>
    <circle cx="37" cy="31.5" r="3.5" fill="#67e8f9"/>
    <circle cx="43" cy="40" r="2.8" fill="#22d3ee"/>
    <circle cx="31" cy="41" r="2.2" fill="#a5f3fc"/>
    <path d="M18 16C25 11.5 39 11.5 46 16" stroke="#06b6d4" stroke-width="3.2" stroke-linecap="round"/>
  `,

  // =========================================================================
  // 10. ASTRA — Arcano / Estelar (Violeta cósmico #7c3aed + ouro lunar #fbbf24)
  // =========================================================================
  astra_s1: `
    ${medallion('#efe5ff', '#dcc7fd', '#f9f5ff')}
    <!-- Feixe Estelar: cometa violeta-dourado com estrela de 4 pontas -->
    <path d="M10 54L38 21L46 28L18 54H10Z" fill="#6d28d9"/>
    <path d="M13.5 51.5L39 23L43.5 27L18.5 51.5H13.5Z" fill="#a855f7"/>
    <path d="M17 48.5L39.5 25L41.5 27L19 48.5Z" fill="#fef08a"/>
    <path d="M44 8L47.8 18.2L58 22L47.8 25.8L44 36L40.2 25.8L30 22L40.2 18.2Z" fill="#d97706"/>
    <path d="M44 11.5L46.8 19.2L54.5 22L46.8 24.8L44 32.5L41.2 24.8L33.5 22L41.2 19.2Z" fill="#fde047"/>
    <circle cx="44" cy="22" r="3.6" fill="#fffbeb"/>
    <circle cx="19" cy="22" r="3" fill="#38bdf8"/>
  `,

  astra_s2: `
    ${medallion('#efe5ff', '#dcc7fd', '#f9f5ff')}
    <!-- Eclipse Elemental: lua crescente eclipsando disco solar dourado -->
    <circle cx="32" cy="32" r="22" fill="#7c3aed" fill-opacity="0.16"/>
    <circle cx="36" cy="32" r="15" fill="#d97706"/>
    <circle cx="36" cy="32" r="12.5" fill="#fbbf24"/>
    <circle cx="28" cy="32" r="13.5" fill="#4c1d95"/>
    <path d="M28 19.5C21.5 20.5 16.5 25.8 16.5 32C16.5 38.2 21.5 43.5 28 44.5C23.5 42 21.2 37.5 21.2 32C21.2 26.5 23.5 22 28 19.5Z" fill="#c084fc"/>
    <circle cx="47" cy="18" r="3.2" fill="#38bdf8"/>
    <circle cx="17" cy="46" r="2.8" fill="#fbbf24"/>
  `,

  astra_s3: `
    ${medallion('#e6d8ff', '#ceb5fc', '#f7f1ff', true)}
    <!-- Meteoro Lunar: cristal lunar caindo com cauda estelar -->
    <path d="M27 36L52 11M22 28L42 10M35 41L54 22" stroke="#7c3aed" stroke-width="5" stroke-linecap="round"/>
    <path d="M28 35L49 14" stroke="#fde047" stroke-width="3.6" stroke-linecap="round"/>
    <polygon points="22,26 34,29 37,41 27,52 15,49 12,37" fill="#4c1d95"/>
    <polygon points="22.8,29 32,31.2 34.2,40.2 26.5,48.8 17.5,46.5 15.2,37.5" fill="#c084fc"/>
    <polygon points="22.8,29 32,31.2 26.5,39 17.5,36.8" fill="#e0e7ff"/>
    <circle cx="25" cy="40" r="3.6" fill="#fde047"/>
  `,

  astra_s4: `
    ${medallion('#fff3cf', '#fae1a5', '#fffbef')}
    <!-- Dobra Temporal: ampulheta dourada limpa cercada por arcos temporais -->
    <circle cx="32" cy="32" r="22" fill="#7c3aed" fill-opacity="0.14"/>
    <path d="M20 15H44L32 32L44 49H20L32 32L20 15Z" fill="#4c1d95"/>
    <path d="M23.5 17.5H40.5L32 29.8L23.5 17.5Z" fill="#fbbf24"/>
    <path d="M23.5 46.5H40.5L32 34.2L23.5 46.5Z" fill="#fde047"/>
    <rect x="17" y="12.5" width="30" height="4.8" rx="2.4" fill="#4c1d95"/>
    <rect x="17" y="46.7" width="30" height="4.8" rx="2.4" fill="#4c1d95"/>
    <path d="M12 24C14 16 20 11 28 10" stroke="#38bdf8" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M52 40C50 48 44 53 36 54" stroke="#a855f7" stroke-width="3.4" stroke-linecap="round"/>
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
 * @param {object|number} [dragon] Dragão dono da skill (opcional; aceita tamanho numérico por retrocompatibilidade)
 * @param {object} [options] { size?: number, className?: string }
 * @returns {string} Markup SVG inline pronto para inserção no DOM
 */
export function getDragonSkillIconSvg(skill, dragon = null, options = {}) {
  let resolvedDragon = dragon;
  let resolvedOptions = options;
  if (typeof dragon === 'number') {
    resolvedOptions = { ...options, size: options.size || dragon };
    resolvedDragon = null;
  }

  const size = resolvedOptions.size || 40;
  const className = resolvedOptions.className || '';
  const skillId = typeof skill === 'string' ? skill : skill?.id;

  if (skillId && DRAGON_SKILL_ICONS[skillId]) {
    return wrapSvg(DRAGON_SKILL_ICONS[skillId], size, className);
  }

  const elemKey = resolveElementKey(typeof skill === 'object' ? skill : null, resolvedDragon);
  const typeKey = (typeof skill === 'object' && skill?.type) || 'attack';
  const fallbackId = ELEMENT_FALLBACK_MAP[elemKey]?.[typeKey] || ELEMENT_FALLBACK_MAP[elemKey]?.attack || 'solar_s1';
  return wrapSvg(DRAGON_SKILL_ICONS[fallbackId], size, className);
}
