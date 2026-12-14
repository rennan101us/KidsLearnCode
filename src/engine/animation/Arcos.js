import {
  materials,
  resolveMaterials,
  pilotLocks,
  pilotShoes,
  pilotShirt,
} from './ArcosMaterials.js'
// As primeiras três opções mantêm os índices usados pelos avatares salvos.
const noseVariants = [
  ['Gota', 'M0 -6Q2 -3 3 0Q5 5 0 5Q-5 5 -3 0Z', 'M-3 -6Q0 -4 4 -1Q7 3 3 5Q0 6 -3 4Z', 'M-1 -2Q0 -4 1 -2Q2 0 -1 0Z', 'M-1 -3Q2 -2 3 0Q1 1 -1 0Z'],
  ['Triângulo suave', 'M-5 0Q-5 -2 -3 -2H3Q5 -2 5 0L2 4Q0 6 -2 4Z', 'M-3 -4Q2 -4 6 0Q7 2 4 4L-3 4Z', 'M-3 -1Q0 -2 3 -1L1 1H-2Z', 'M-1 -2Q2 -2 4 0L-1 1Z'],
  ['Arrebitado', 'M-5 1Q-3 3 -2 -1Q0 -4 2 -1Q3 3 5 1Q5 5 0 5Q-5 5 -5 1Z', 'M-3 -5Q-1 -1 2 -1Q5 -1 6 -4Q8 -3 7 0Q6 4 2 4Q-1 4 -3 2Z', 'M-2 0Q0 -2 2 0Q0 2 -2 0Z', 'M2 0Q4 0 6 -2Q6 1 3 2Z'],
  ['Oval largo', 'M-7 1Q-7 -2 0 -2Q7 -2 7 1Q7 5 0 5Q-7 5 -7 1Z', 'M-3 -3Q2 -4 5 -2Q8 0 6 3Q3 6 -3 4Z', 'M-4 0Q0 -2 3 0Q0 2 -4 1Z', 'M0 -2Q3 -3 5 -1Q5 1 1 0Z'],
  ['Coração', 'M0 -1Q-4 -6 -6 -2Q-8 1 0 6Q8 1 6 -2Q4 -6 0 -1Z', 'M-3 -3Q0 -5 2 -2Q6 -6 7 -1Q8 2 2 5L-3 3Z', 'M-5 -1Q-4 -3 -2 -2L-3 0Z', 'M3 -2Q5 -4 5 -1L4 0Z'],
  ['Pinguinho', 'M0 -2Q3 -2 3 1Q3 4 0 4Q-3 4 -3 1Q-3 -2 0 -2Z', 'M-2 -2Q3 -3 4 0Q5 3 2 4L-2 3Z', 'M-1 -1Q1 -2 1 0Q0 1 -1 0Z', 'M0 -1Q2 -2 2 0Q1 1 0 0Z'],
  ['Ponte reta', 'M-1 -7Q0 -8 1 -7L3 2Q3 5 0 5Q-3 5 -3 2Z', 'M-3 -8Q-1 -8 0 -6L6 0Q8 3 4 4L-3 4Z', 'M-1 -5H0L1 0H-1Z', 'M-1 -5L4 0L1 -1L-1 -3Z'],
  ['Pontinha curva', 'M-2 -6Q2 -7 2 -2Q2 0 4 1Q5 5 1 6Q-3 6 -3 2Q0 0 -2 -6Z', 'M-3 -7Q3 -7 5 -3Q9 3 4 6Q1 7 0 4Q4 4 3 0Q1 -3 -3 -3Z', 'M0 -4Q1 -2 0 0L-1 -2Z', 'M0 -5Q4 -4 5 -1L3 -2Z'],
]

const dirs = ['south', 'east', 'north', 'west']
const svg = (body, w = 256, h = 256, prefix = 'arcos') => {
  let n = 0
  const art = body.replace(
    /<g ([^>]*?)data-part="([^"]+)"/g,
    (_, attrs, key) =>
      `<g id="${prefix}-${key}-${++n}" ${attrs}data-part="${key}"`,
  )
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><title>Arcos · Personagens</title>${resolveMaterials(art, prefix)}</svg>`
}
const group = (transform, content, name = '') =>
  `<g transform="${transform}" data-part="${name}">${content}</g>`
const move = (x, y, body, name) => group(`translate(${x} ${y})`, body, name)
const path = (fill, d) => `<path fill="${fill}" d="${d}"/>`
const rect = (x, y, w, h, r, c) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const line = (d, c, w) =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`
// As opções começam após os oito estilos originais, preservando as escolhas salvas.
const roundEyeVariants = [
  { radius: 7.1, iris: 3.8, glow: 1.1 },
  { radius: 11.2, iris: 3.8, glow: 1.1 },
  { radius: 10.8, iris: 7.4, glow: 1.7 },
  { radius: 9.8, iris: 6.4, glow: 1.8, secondGlow: 1.1 },
  { radius: 9.6, iris: 5.6, glow: 1.25, lashes: true },
]
const ink = '#462112'
// Local coordinates relative to the animated head. Width and height are
// the maximum drawing area of each part, including its stroke.
const slots = {
  ear: [-10, 8, 22, 24],
  eye: [25, 0, 20, 22],
  nose: [41, 8, 10, 10],
  cheek: [16, 17, 13, 9],
  mouth: [34, 21, 14, 15],
}
function place(name, art, w, h) {
  const [x, y, mw, mh] = slots[name]
  const k = Math.min(1, mw / w, mh / h)
  return group(`translate(${x} ${y}) scale(${k})`, art, name)
}
const sideSkull =
  'M-42 0C-42 -28 -23 -42 2 -42Q39 -42 41 -11Q42 -6 42 7L42 16Q41 37 17 39L-7 39Q-42 36 -42 0Z'
const skins = [
  ['#ffbf89', '#ea9059'],
  ['#efa36e', '#d57849'],
  ['#a95331', '#80391f'],
  ['#ffc28c', '#e68c57'],
  ['#f4a66a', '#db7943'],
  ['#c16a38', '#98401c'],
  ['#eaa364', '#cc7341'],
  ['#bc6133', '#913b20'],
]
const islandHairColors = [
  ['Castanho escuro', '#3d2314', '#241208', '#795033'],
  ['Preto ônix', '#1f242b', '#101317', '#566270'],
  ['Castanho médio', '#684022', '#452611', '#aa7449'],
  ['Loiro dourado', '#f3c457', '#c49429', '#ffe7a0'],
  ['Cinza prata', '#94a3b8', '#64748b', '#dce8f3'],
  ['Platinado', '#faeed1', '#c9ba9b', '#fff9eb'],
  ['Lavanda', '#a855f7', '#7e22ce', '#d6a4ff'],
  ['Ruivo acobreado', '#c65326', '#832714', '#ffab65'],
  ['Azul oceano', '#72acec', '#365cac', '#a5dafe'],
  ['Canela', '#77422b', '#492519', '#ae6641'],
  ['Avelã', '#b66132', '#74341b', '#e9954b'],
  ['Ameixa escura', '#392e40', '#201728', '#65516c'],
  ['Mel', '#ffda78', '#de9139', '#fff4b9'],
  ['Cacau', '#513930', '#2c1917', '#906353'],
  ['Lilás', '#c793ee', '#834cb4', '#f3d5ff'],
  ['Prata quente', '#cdc4c9', '#897989', '#fff5f1'],
  ['Marfim', '#ffe2c2', '#cc9575', '#fff9ed'],
  ['Grafite', '#382d3e', '#191421', '#715a72'],
  ['Baunilha', '#ffe19b', '#e19a51', '#fff8d5'],
  ['Prata lunar', '#d1c5dc', '#84759e', '#fff6fa'],
  ['Castanha', '#904828', '#532719', '#d88a4e'],
]
const islandHairStart = 8
// A posição identifica o corte nos avatares salvos.
const islandHaircuts = [
  ['Rabo baixo de mestre', 'elder'],
  ['Neve fofa', 'snow'],
  ['Ondas de marinheiro', 'sailor'],
  ['Sol de praia', 'surf'],
  ['Trança de rastreadora', 'braid'],
  ['Topete de bambu', 'builder'],
  ['Juba selvagem', 'hunt'],
  ['Asas de erudito', 'scholar'],
  ['Meia-noite', 'night'],
  ['Ondas de cobre', 'copper'],
  ['Cachos de ferro', 'smith'],
  ['Ondas de veludo', 'velvet'],
  ['Mechas de lilás', 'prism'],
  ['Plumas do vendaval', 'wind'],
  ['Véu dourado', 'sun'],
  ['Mechas arcanas', 'mage'],
  ['Ondas lunares', 'moon'],
  ['Franja de viajante', 'traveler'],
]
const islandHairLooks = [
  ['Bambu', 5, 20], ['Brutus', 10, 13], ['Flora', 9, 7],
  ['Barnabé', 2, 13], ['Pingo', 1, 8], ['Cromos', 12, 14],
  ['Kai', 3, 12], ['Dr. Arquimedes', 7, 15], ['Mestre Casco', 0, 16],
  ['Ragnar', 6, 9], ['Lyra', 4, 10], ['Vlad', 8, 17],
  ['Carmilla', 11, 11], ['Zephyr', 13, 12], ['Astra', 14, 18],
  ['Merlin', 15, 19], ['Luna', 16, 14], ['Aventureiro Padrão', 17, 9],
]
const islandColorStart = 8
const colors = [
  ['#602a17', '#9c441c', '#c46026'],
  ['#59202e', '#862e3a', '#af4450'],
  ['#2c1713', '#40221c', '#553129'],
  ['#863516', '#c3531c', '#eb782a'],
  ['#211b35', '#362e50', '#494168'],
  ['#783013', '#a94216', '#ca5a20'],
  ['#45231c', '#57332c', '#734339'],
  ['#281327', '#401f39', '#572943'],
  ...islandHairColors.map(([, base, shade, light]) => [shade, base, light]),
]
// Na ordem do catálogo dos Mestres, dos Heróis e do Aventureiro.
const islandClothes = [
  ['Bambu', 'Tricô de carpinteiro', 10, '#c2410c', '#fed7aa', 2, '#78350f', 2, '#78350f', { glasses: 1, glassesHex: '#5c3c26', hat: 4, waist: 1 }],
  ['Brutus', 'Colete de forja', 14, '#78350f', '#fed7aa', 2, '#334155', 2, '#451a03', { waist: 2, wrists: 1 }],
  ['Flora', 'Túnica botânica', 16, '#059669', '#fef08a', 5, '#064e3b', 2, '#78350f', { hat: 5 }],
  ['Barnabé', 'Camiseta náutica', 3, '#1e3a8a', '#93c5fd', 0, '#172554', 3, '#78350f', { hat: 6, hatHex: '#93c5fd', neckwear: 1, neckwearHex: '#93c5fd' }],
  ['Pingo', 'Tricô dos icebergs', 10, '#0891b2', '#fef08a', 2, '#164e63', 5, '#ea580c', { neckwear: 4, neckwearHex: '#fef08a' }],
  ['Cromos', 'Blusa da oficina de cores', 4, '#a572c5', '#fbcfe8', 2, '#4c1d95', 1, '#19c8b9', { glasses: 1, glassesHex: '#d97706', badge: 1 }],
  ['Kai', 'Camiseta da onda dourada', 0, '#ea580c', '#fde047', 3, '#287bbb', 3, '#78350f', { hat: 12, neckwear: 5 }],
  ['Dr. Arquimedes', 'Robe acadêmico', 8, '#312e81', '#38bdf8', 2, '#1e1b4b', 2, '#0f172a', { glasses: 1, glassesHex: '#d97706', neckwear: 6 }],
  ['Mestre Casco', 'Robe cerimonial', 10, '#059669', '#fef08a', 2, '#064e3b', 3, '#78350f', { neckwear: 7 }],
  ['Ragnar', 'Couro do caçador', 14, '#78350f', '#fed7aa', 2, '#451a03', 6, '#3d2314', { neckwear: 8, neckwearHex: '#fed7aa' }],
  ['Lyra', 'Capa de trilha', 8, '#78350f', '#fed7aa', 0, '#463b47', 6, '#66402e', { hat: 8, badge: 3 }],
  ['Vlad', 'Casaca escarlate', 15, '#3b2942', '#a34153', 2, '#0f172a', 2, '#0f172a', { neckwear: 9 }],
  ['Carmilla', 'Vestido das sombras', 4, '#704378', '#dca2d3', 5, '#4c1d95', 2, '#1e1b4b', { hat: 9, neckwear: 10 }],
  ['Zephyr', 'Camiseta dos ventos', 2, '#1e3a8a', '#93c5fd', 2, '#172554', 1, '#1e3a8a', { neckwear: 11 }],
  ['Astra', 'Túnica celeste', 8, '#0891b2', '#fef08a', 5, '#164e63', 6, '#164e63', { hat: 10, wrists: 2 }],
  ['Merlin', 'Manto das constelações', 8, '#4c326c', '#86dcef', 2, '#1e1b4b', 2, '#0f172a', { glasses: 1, glassesHex: '#d97706', badge: 4 }],
  ['Luna', 'Vestido da lua crescente', 4, '#7c3aed', '#fbcfe8', 5, '#4c1d95', 1, '#a855f7', { hat: 11 }],
  ['Aventureiro', 'Camisa do aventureiro', 2, '#429a78', '#ffffff', 0, '#2563eb', 1, '#ea580c', { lacesHex: '#ffffff' }],
]
const islandTopStart = 22
const shirts = [
  ['#00afa9', '#058a87', '#6dd8c5'],
  ['#ffbf1c', '#e99a16', '#ffda49'],
  ['#f8ad15', '#de8211', '#146c70'],
  ['#379784', '#24766c', '#ffedc6'],
  ['#ee634f', '#d74435', '#ffdea6'],
  ['#9eda93', '#72ad76', '#96ce89'],
  ['#813146', '#5b2035', '#a74854'],
  ['#ffdc8c', '#efb660', '#ffe8ad'],
  ['#bb5039', '#7b3326', '#f5c88e'],
  ['#567d62', '#345845', '#ebce8d'],
  ['#86739f', '#59496d', '#ebc17c'],
  ['#4e334b', '#271c30', '#e88ab1'],
  ['#414345', '#20222c', '#ddac65'],
  ['#63558e', '#392956', '#ffcf80'],
  ['#278779', '#155c58', '#f5d068'],
  ['#dd6858', '#983e42', '#ffe2af'],
  ['#a87c6b', '#6d423e', '#f5ddbd'],
  ['#405781', '#243452', '#a8e5a3'],
  ['#824462', '#4c2d49', '#fff0cf'],
  ['#c68e48', '#80562d', '#f9d697'],
  ['#df8caa', '#9b4e73', '#fff0d9'],
  ['#5962a2', '#333668', '#83e5cf'],
  ...islandClothes.map(([, , , color, trim]) => [color, mix(color, '#291927', .38), trim]),
]
const shorts = ['#064556', '#2b3852', '#b34620', '#e3b170']
const shoes = ['#753718', '#e4931b', '#cf3925', '#f37850']
const presets = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [1, 1, 1, 0, 0, 0, 0, 0, 1, 0, 0],
  [2, 2, 2, 0, 0, 0, 1, 0, 2, 0, 1],
  [3, 3, 3, 0, 0, 1, 2, 1, 3, 2, 0],
  [4, 4, 4, 0, 0, 0, 3, 0, 4, 1, 2],
  [5, 5, 5, 0, 0, 0, 1, 0, 5, 1, 1],
  [6, 6, 6, 1, 1, 1, 3, 0, 6, 3, 0],
  [7, 7, 7, 0, 0, 0, 0, 0, 7, 0, 3],
]
const fields = {
  skin: [
    'Pele',
    'Pêssego',
    'Damasco',
    'Cacau',
    'Mel claro',
    'Dourado',
    'Canela',
    'Mel',
    'Bronze',
  ],
  hair: [
    'Cabelo',
    'Topete',
    'Mechas baixas',
    'Coque crespo',
    'Franja lateral',
    'Longo',
    'Cachos',
    'Rente',
    'Tranças',
    ...islandHaircuts.map(([name]) => name),
  ],
  color: [
    'Cor do cabelo',
    'Castanho',
    'Ameixa',
    'Café',
    'Cobre',
    'Índigo',
    'Ruivo',
    'Chocolate',
    'Berinjela',
    ...islandHairColors.map(([name]) => name),
  ],
  eyes: [
    'Olhos', 'Redondos', 'Semicerrados', 'Arcos', 'Amendoados',
    'Cílios', 'Rímel gótico', 'Brilho de estrela', 'Ovais',
    'Redondos miúdos', 'Redondos surpresos', 'Íris grandes',
    'Brilho duplo', 'Redondos com cílios',
  ],
  nose: ['Nariz', 'Arco', 'Botão', 'Botão brilhante', ...noseVariants.map(([name]) => name)],
  cheek: ['Bochechas', 'Risquinhos', 'Sardas', 'Lisas'],
  mouth: [
    'Boca', 'Aberta', 'Dentinho', 'Dois dentes', 'Sorriso',
    'Dentes afiados', 'Uma presa à mostra', 'Duas presas à mostra', 'Sorriso de canto',
  ],
  glasses: ['Óculos', 'Sem óculos', 'Redondos'],
  top: [
    'Roupa',
    'Broto verde',
    'Broto amarelo',
    'Faixa azul',
    'Listras',
    'Gola coral',
    'Jardineira',
    'Capuz',
    'Flor',
    'Casaco de lona',
    'Colete de campo',
    'Pulôver de tricô',
    'Moletom Coração',
    'Jaqueta Rebite',
    'Vestido Constelação',
    'Regata Solar',
    'Casaco Puffer',
    'Cardigan',
    'Camiseta Pixel',
    'Jaqueta College',
    'Poncho de Trilha',
    'Vestido Polo',
    'Regata Arcade',
    ...islandClothes.map(([, name]) => name),
  ],
  bottom: ['Short', 'Petróleo', 'Marinho', 'Ferrugem', 'Areia'],
  shoe: ['Sapatos', 'Castanhos', 'Mostarda', 'Vermelhos', 'Salmão'],
}
const preset = (i) =>
  Object.fromEntries(Object.keys(fields).map((key, j) => [key, presets[i][j]]))
const pair = (f) => f(-1) + f(1)
const mirror = (i, body) => group('scale(' + i + ' 1)', body)
// Blend two palette entries once, then paint with an opaque solid.
function mix(a, b, t = 0.5) {
  return (
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.round(
          parseInt(a.slice(i, i + 2), 16) * (1 - t) +
            parseInt(b.slice(i, i + 2), 16) * t,
        )
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}
// Pingo: a franja central desce entre os olhos. De perfil ela se
// projeta à frente e a massa lateral se abre em direção à nuca.
// Sombra curta projetada pela franja sobre a testa e as mechas inferiores.
function raisedLock(m, d) {
  return `<g opacity=".32" transform="translate(0 2.5)">${path(m.root, d)}</g>` + path(m.strand, d)
}

function snowHair(side, back, m) {
  const tuft = d => path(m.strand, d)
  const light = d => `<path fill="${m.highlight}" opacity=".48" d="${d}"/>`
  const crest = side
    ? tuft('M-32 -34Q-42 -36 -37 -44Q-33 -41 -23 -45Q-9 -52 6 -50Q1 -55 5 -58Q14 -58 19 -51Q25 -54 25 -57Q33 -54 29 -40Z')
    : tuft('M-21 -32Q-37 -42 -29 -53Q-24 -47 -12 -49Q-4 -60 5 -57Q11 -56 16 -50Q24 -49 26 -55Q35 -52 30 -34Z')
  let hair
  if (side) {
    hair = path(m.forelock,'M-15 30Q-39 31 -48 18L-41 18Q-52 17 -55 7Q-48 9 -44 3Q-57 0 -58 -13Q-48 -8 -40 -23C-29 -58 39 -60 45 -25L40 -6L31 -22L14 -16Q9 -3 6 6Q-3 -3 -13 3Q-24 12 -15 30') +
      tuft('M-54 4C-35 5 -38 -22 -10 -18L6 -10Q-11 13 -30 12L-26 8Q-43 15 -54 4') +
      crest + tuft('M-57 -13C-37 -6 -43 -43 -6 -47Q19 -52 31 -38Q18 -14 -9 -5L-5 -12Q-24 4 -36 -3L-27 -12Q-48 1 -57 -13') +
      raisedLock(m, 'M3 -39C27 -65 67 -44 46 -6Q45 -22 36 -25L32 -15Q24 -31 3 -39') +
      raisedLock(m, 'M31 -46C41 -24 15 -26 10 2Q1 -9 10 -25Q-7 -8 -25 -14Q-4 -45 31 -46') +
      light('M35 -42Q46 -41 46 -27L42 -33L42 -30ZM-35 -24Q-26 -42 1 -43Q-16 -38 -20 -30L-21 -34ZM10 -33Q16 -40 22 -39Q19 -32 10 -33')
  } else {
    hair = path(m.forelock,'M-38 5Q-49 5 -51 0L-46 -2Q-58 -3 -56 -17Q-48 -11 -45 -24C-39 -57 39 -57 45 -24Q49 -12 56 -15Q58 -4 47 -2L52 0Q50 5 38 5' +
      (back ? 'Q38 41 0 40Q-39 40 -43 11' : 'L32 3Q28 -24 15 -21L-13 -23Q-28 -18 -32 6Z')) +
      crest + tuft('M-55 -16Q-45 -10 -42 -31Q-39 -49 -11 -50Q15 -56 33 -44Q46 -43 44 -30Q43 -16 55 -15Q53 -3 39 -4Q21 -35 0 -29Q-30 -25 -37 -4Q-53 -3 -55 -16')
    hair += tuft('M-30 -51Q-26 -44 -6 -49Q-19 -36 -30 -41Q-34 -45 -30 -51M4 -46Q23 -45 26 -53Q32 -43 17 -41Z')
    if (back) {
      hair += tuft('M-43 -18Q-40 3 -48 4Q-39 10 -28 6L-32 13Q-17 16 -11 6Q-8 20 2 26Q11 20 17 8Q25 15 34 12L30 6Q43 11 49 4Q40 -2 39 -23Q-2 -54 -43 -18') +
        tuft('M-34 -31Q-18 -53 18 -42Q35 -38 41 -12Q32 -11 24 -18Q17 -8 3 -4L6 -12Q-12 0 -26 -5L-21 -12Q-33 -9 -43 -13Z')
    } else {
      hair += tuft('M4 -43C32 -45 41 -31 37 2Q33 -7 25 -13Q13 -25 4 -43') +
        tuft('M8 -45C-22 -48 -37 -32 -37 -4Q-24 -7 -13 -24Q-15 -17 -12 -14Q-3 -31 8 -45') +
        raisedLock(m, 'M14 -48C-6 -49 -19 -23 -4 -4Q1 -11 8 -15Q18 -22 14 -36Q21 -27 25 -28Q22 -41 14 -45') +
        light('M-28 -22Q-23 -37 -8 -39Q-20 -30 -28 -22M-6 -22Q-5 -33 6 -38Q4 -28 -6 -22M21 -37Q31 -34 32 -25Z')
    }
  }
  return { under: '', over: group('', hair, 'hair-top') }
}

// Os contornos são próprios de cada vista. A nuca e os comprimentos ficam
// atrás do corpo de frente e de perfil, e sobre a cabeça na vista traseira.
function layeredHair(cut, side, back, m) {
  const shade = d => path(m.forelock, d)
  const tuft = d => path(m.strand, d)
  const gleam = d => `<path fill="${m.highlight}" opacity=".74" d="${d}"/>`
  const reflect = art => group('scale(-1 1)', art)
  let rear = ''
  let cap = ''
  if (cut === 'hunt') {
    const mane = shade('M-9 -37Q-32 -50 -50 -34Q-45 -28 -38 -28Q-53 -20 -61 -9Q-52 -11 -43 -6Q-53 0 -55 8Q-46 7 -40 13L-47 18Q-37 29 -26 28Q-28 32 -34 34Q-19 42 -6 34Z')
    const spikes = tuft('M-5 -38Q-28 -55 -54 -33Q-42 -34 -35 -26Q-51 -21 -59 -10Q-37 -16 -28 -5Q-13 -13 -5 -38') +
      tuft('M-4 -36Q-32 -29 -46 -49Q-31 -44 -24 -48Q-16 -51 -4 -46Q-18 -53 -18 -62Q4 -60 14 -46Q18 -57 23 -62Q36 -50 28 -35Z') +
      gleam('M-40 -45Q-26 -40 -14 -44L-20 -39ZM-12 -58Q-2 -57 5 -50Q-8 -54 -12 -58')
    rear = side ? '' : mane + reflect(mane)
    if (back) {
      cap = shade('M-44 -15Q-31 -58 18 -43Q49 -40 44 1Q44 36 13 36L4 42L-5 35Q-43 41 -44 -15') +
        reflect(spikes) + tuft('M-4 -41Q-31 -38 -47 -49Q-48 -33 -37 -26L-51 -28Q-42 -9 -22 -10Q-21 -3 -30 1Q-5 7 4 -12Q19 -2 38 -6L28 -18Q47 -17 54 -27Q28 -26 16 -42Z') +
        tuft('M-39 -14Q-29 6 -49 13Q-32 21 -16 10Q-11 20 -20 27Q-3 29 7 13Q26 25 44 11Q28 11 23 -8Q6 -1 -4 -25Q-15 -8 -39 -14Z')
    } else if (side) {
      cap = shade('M-12 31Q-26 35 -41 23L-33 22Q-51 17 -55 4L-46 4L-62 -6Q-55 -16 -44 -20L-52 -32Q-40 -47 -13 -45Q15 -59 39 -38L43 -15Q31 -28 12 -20Q5 -15 1 -2Q-24 -4 -10 31') +
        spikes + tuft('M-60 -7Q-41 -7 -30 -29L11 -36Q-7 -6 -27 -8L-21 -5Q-43 4 -60 -7') +
        raisedLock(m, 'M-47 8Q-26 4 -8 -19Q-10 7 -31 12L-26 16Q-40 14 -47 8') +
        raisedLock(m, 'M8 -44Q31 -45 38 -56Q56 -47 49 -32Q48 -21 58 -21Q54 -10 42 -10Q43 -29 28 -30Q14 -30 9 -11L6 -18Q-6 -4 -23 -8Q-2 -18 8 -44') +
        gleam('M-13 -14Q0 -21 7 -35L5 -24ZM24 -40Q39 -42 40 -46L36 -38Z')
    } else {
      cap = shade('M-39 7C-64 -50 41 -71 46 -12L37 5Q26 -29 5 -27Q-27 -26 -39 7') +
        spikes + tuft('M13 -34Q38 -35 42 -47Q54 -35 43 -26Q48 -18 55 -19Q53 -8 40 -9Q45 0 38 6Q35 -14 13 -34') +
        raisedLock(m, 'M4 -45C-23 -56 -21 -14 -47 -20Q-43 -11 -29 -11L-35 -4Q-17 -4 -9 -24Q-4 -31 9 -26Q21 -27 30 -12Q34 -46 15 -46Q10 -47 4 -40Z') +
        gleam('M-32 -17Q-23 -18 -16 -30Q-19 -18 -32 -17M11 -36Q21 -37 25 -24Z')
    }
  } else if (cut === 'wind') {
    const sweep = shade('M-14 -42Q-37 -38 -55 -26L-45 -20Q-54 -8 -63 -12Q-58 1 -45 2L-55 9Q-50 16 -37 16Q-36 24 -43 23Q-34 34 -20 30L-25 36Q-8 41 4 31L4 -42Z')
    rear = side ? '' : sweep + reflect(sweep)
    const breeze = tuft('M14 -48Q-6 -55 -22 -59Q-19 -53 -12 -51Q-35 -43 -46 -50Q-45 -41 -34 -38Q-40 -29 -57 -29Q-51 -20 -41 -19Q-45 -10 -61 -11Q-44 7 -19 -12L-26 -5Q-4 -11 14 -48')
    if (back) {
      cap = shade('M-44 -7Q-41 -52 4 -49Q48 -46 46 -4Q45 31 14 37L8 42L-2 36Q-40 37 -44 -7') +
        reflect(breeze) + tuft('M-42 -31Q-33 -27 -24 -43Q-21 -49 -15 -52L-16 -45Q-1 -55 19 -49Q13 -44 12 -39Q38 -32 47 -14L36 -14Q38 3 54 4Q40 14 24 6L31 16Q13 18 1 8Q2 17 10 22Q-11 21 -21 5L-21 13Q-41 4 -39 -13L-49 -10Q-48 -24 -42 -31') +
        gleam('M-24 -25Q-17 -42 -1 -43L-9 -36L-4 -37ZM14 -33Q30 -29 33 -18Z')
    } else if (side) {
      cap = shade('M-18 29Q-30 34 -42 20L-35 19Q-51 17 -56 6L-44 4L-55 -13Q-43 -51 7 -49Q44 -50 46 -20Q20 -37 6 -2Q-21 2 -18 29') +
        breeze + tuft('M-60 -1Q-34 2 -13 -24L18 -33Q-6 8 -33 6Q-26 11 -21 10Q-46 16 -60 -1') +
        raisedLock(m, 'M11 -39Q26 -42 33 -56C58 -48 57 -21 45 -5Q44 -31 26 -32Z') +
        raisedLock(m, 'M34 -42C7 -65 -9 -27 -48 -27Q-33 -17 -21 -22Q-29 -15 -43 -12C-6 -2 5 -32 22 -31Q12 -27 8 -10Q35 -23 34 -42') +
        gleam('M-28 -24Q-13 -29 3 -41Q12 -47 24 -43Q6 -41 -13 -25L-10 -31ZM37 -44Q47 -37 45 -24Z')
    } else {
      cap = shade('M-37 5Q-56 -42 -6 -47Q44 -54 45 -9L35 4Q25 -30 10 -28Q-14 -10 -37 5') +
        breeze + tuft('M12 -37Q25 -36 27 -52Q37 -48 33 -35Q36 -23 51 -23Q45 -15 37 -15L43 -8Q23 -13 12 -37') +
        raisedLock(m, 'M24 -31C18 -70 -6 -53 -19 -35Q-28 -28 -49 -26Q-35 -19 -25 -21Q-32 -13 -44 -12C-9 -4 5 -39 14 -37Q20 -37 24 -31') +
        gleam('M-32 -25Q-14 -31 -5 -40Q0 -44 9 -44Q-6 -31 -18 -27L-15 -31Z')
    }
  } else if (cut === 'braid') {
    const plait = Array.from({length:6}, (_,i) => {
      const scale = 1.2 - .08*i
      return group(`translate(${i%2 ? 2 : -2} ${i*9}) scale(${i%2 ? scale : -scale} ${scale})`,
        shade('M-10 -8Q-22 10 3 15Q19 0 -10 -8') +
        tuft('M-10 -8Q-18 3 4 12Q13 0 -10 -8'))
    }).reverse().join('')
    const braid = group('translate(-31 15) rotate(17)', move(0,56,
      shade('M0 -6Q-21 8 -5 26L-3 20Q13 23 8 4Z') +
      tuft('M-2 -2Q-14 7 -7 19Q-6 12 2 6Z') + rect(-7,-5,14,6,3,m.highlight)) + plait)
    rear = back ? '' : braid
    if (back) {
      cap = shade('M-43 -8C-49 -61 41 -64 44 -15Q54 6 39 18Q29 42 -2 40Q-47 40 -43 -8') +
        tuft('M-1 -45Q-43 -52 -46 -14Q-55 3 -25 12Q-36 13 -39 10Q-22 32 23 12Q-13 4 -1 -45') +
        tuft('M1 -45C36 -55 55 -6 34 12Q12 16 0 19C-9 9 -9 -23 1 -45') +
        tuft('M-39 -6Q-44 9 -24 16Q-15 26 23 16Q11 34 -14 32Q-48 27 -39 -6') +
        gleam('M-36 -19Q-32 -36 -12 -41Q-28 -30 -27 -25ZM10 -42Q27 -39 33 -23L23 -32Z') + reflect(braid)
    } else if (side) {
      cap = shade('M-13 31C-49 29 -58 -9 -37 -34Q-12 -63 28 -44L40 -19Q23 -30 6 -11Q-21 2 -13 31') +
        tuft('M-8 -41C-44 -51 -61 -11 -42 6Q-48 21 -19 24Q-28 16 -21 4Z') +
        raisedLock(m, 'M12 -39C36 -72 66 -27 44 -4Q45 -24 27 -24Z') +
        raisedLock(m, 'M25 -34C25 -60 -7 -57 -23 -38C-32 -24 -32 -4 -47 -10Q-31 8 -8 -7Q4 -14 9 -25Q7 -16 1 -10Q15 -15 17 -30Q20 -34 25 -34') +
        gleam('M-27 -16Q-14 -49 11 -45Q-4 -41 -11 -31L-11 -36ZM30 -41Q41 -42 44 -27Z')
    } else {
      cap = shade('M-44 4Q-55 -48 1 -45Q46 -48 44 3Q28 -27 8 -29Q-16 -16 -44 4') +
        raisedLock(m, 'M6 -39Q29 -69 46 -23Q50 -11 40 0Q37 -17 23 -20Q11 -23 6 -39') +
        tuft('M35 -17Q43 4 31 19Q42 21 42 6Q45 -7 35 -17') +
        raisedLock(m, 'M10 -32Q7 -60 -13 -53C-36 -48 -58 -24 -47 -6Q-41 4 -32 -3C-9 -8 -7 -36 10 -32') +
        gleam('M-39 -13Q-30 -39 -10 -40Q-25 -34 -27 -24L-27 -28Z')
    }
  } else {
    const dark = cut === 'velvet'
    const lengths = dark
      ? shade('M-15 -35C-61 -43 -33 -6 -58 8Q-71 15 -66 31Q-64 21 -56 23C-84 57 -49 62 -57 71Q-50 74 -44 68Q-48 84 -16 80L4 89L6 -29Z') +
        tuft('M-19 -24C-52 -18 -31 7 -53 22Q-67 31 -62 48Q-53 28 -39 28C-61 48 -42 61 -53 65Q-36 68 -34 46C-27 29 -12 21 -19 -24') +
        gleam('M-52 25Q-36 9 -37 1Q-31 15 -52 25')
      : shade('M-9 -34C-53 -46 -38 7 -58 24Q-71 38 -53 54C-69 75 -31 76 -49 89Q-33 92 -29 80Q-23 98 4 89L4 -31Z') +
        tuft('M-20 -32C-54 -17 -31 7 -55 25Q-72 35 -58 51C-64 36 -36 42 -36 18C-27 44 -69 44 -57 66Q-53 73 -45 72C-62 58 -25 57 -21 42Q-9 18 -20 -32') +
        gleam('M-53 32Q-40 17 -40 8Q-36 18 -53 32M-55 67Q-53 56 -41 49Z')
    rear = side ? move(-6,0,lengths) : lengths + reflect(lengths)
    if (side) rear += shade('M-45 -6Q-54 37 -22 54L-10 32Z')
    if (dark) {
      const curl = tuft('M-28 -30Q-37 -36 -49 -41Q-51 -33 -45 -33Q-64 -34 -63 -12Q-57 -22 -49 -18C-68 -6 -38 8 -61 19Q-37 23 -38 1Z')
      rear += curl + (side ? '' : reflect(curl))
    }
    if (back) {
      cap = shade('M-43 -4C-52 -62 51 -64 44 -2L39 61Q10 84 -39 63Z') +
        (dark ? tuft('M-30 -36Q-52 -28 -34 -2C-19 18 -58 39 -27 61Q-32 47 -18 37C-3 19 -18 -10 -5 -40Z') +
          tuft('M30 -36C56 -13 23 7 38 24Q52 45 31 59Q37 49 26 36Q13 20 11 -37Z') +
          tuft('M-6 -45C-43 -34 -3 2 -12 21Q-27 55 5 70C-3 48 32 44 17 13Q7 -4 21 -29Q19 -47 -6 -45')
          : tuft('M-8 -44C-54 -47 -36 -6 -34 9C-32 36 -58 36 -34 71Q-27 50 -15 39C-1 16 -31 -4 -8 -44') +
            tuft('M2 -42C41 -58 53 -11 35 11Q25 26 38 45Q50 66 27 85Q33 68 15 55C-12 26 17 -4 2 -42') +
            tuft('M-4 -42C-36 -9 -1 8 -15 36Q-36 68 -2 84Q-7 68 11 54C29 32 -1 21 12 -9Q22 -34 -4 -42')) +
        gleam('M-18 -21Q-15 -35 -2 -37L-8 -29L-7 -33ZM1 -36Q16 -37 16 -23Z')
    } else if (side) {
      cap = shade('M-9 38Q-56 39 -49 -6Q-47 -58 21 -46L41 -21Q23 -30 6 -13Q-20 5 -9 38')
      if (dark) {
        cap += raisedLock(m, 'M6 -36C28 -77 74 -35 43 -6C50 -34 23 -20 6 -36') +
          tuft('M26 -35C25 -58 -6 -58 -17 -43Q-46 -49 -52 -24Q-44 -32 -36 -27C-66 -16 -39 10 -59 21Q-36 23 -35 -1Q-27 -13 -15 -9Q2 -8 9 -26Q15 -35 26 -35') +
          raisedLock(m, 'M18 -46C-7 -51 -8 -17 -40 -16Q-22 -8 -9 -17Q-14 -8 -21 -6Q-3 -4 7 -21Q8 -13 3 -6C17 -11 10 -32 24 -34Z') +
          gleam('M-17 -24Q-4 -45 12 -42L2 -38L4 -41ZM28 -42Q44 -45 47 -28Q41 -37 28 -42')
      } else {
        cap += raisedLock(m, 'M13 -38C28 -65 51 -46 50 -29Q48 -18 56 -17Q47 -9 37 -17Q30 -29 13 -38') +
          tuft('M23 -35C18 -63 -28 -56 -43 -26Q-53 -8 -44 13Q-40 23 -49 34Q-24 23 -32 4C-40 -13 -14 -3 2 -19Q10 -34 23 -35') +
          raisedLock(m, 'M18 -46C-19 -51 -7 -15 -35 -8Q-2 -4 10 -26Q14 -34 23 -34Z') +
          gleam('M-21 -19Q-11 -41 8 -42L-1 -36L0 -39ZM28 -43Q42 -42 44 -28Z') +
          tuft('M-16 -9C-10 9 -30 13 -18 32Q-12 40 -20 50Q-3 41 -11 25Q-16 20 -7 8Q-4 -4 -16 -9')
      }
    } else {
      cap = shade('M-43 4Q-51 -49 3 -44Q50 -49 45 -7L37 1Q25 -33 3 -30Q-21 -29 -43 4')
      if (dark) {
        cap += raisedLock(m, 'M6 -37C25 -79 64 -34 39 -10Q38 -32 24 -26Q12 -25 6 -37') +
          tuft('M4 -42C-18 -54 -18 -34 -39 -38Q-55 -39 -54 -21Q-45 -34 -32 -25C-46 -22 -60 -13 -57 1Q-49 -10 -37 -8Q-12 -5 4 -42') +
          raisedLock(m, 'M13 -32C16 -59 -10 -66 -18 -35Q-29 -11 -42 -16C-8 0 -13 -39 13 -32') +
          gleam('M-16 -28Q-9 -50 4 -43Q-8 -41 -16 -28')
      } else {
        cap += raisedLock(m, 'M4 -37C12 -65 37 -59 40 -29Q43 -14 53 -16Q43 -3 29 -15C22 -21 24 -37 4 -37') +
          raisedLock(m, 'M8 -33C7 -66 -31 -58 -35 -33Q-39 -17 -50 -17C-19 1 -10 -36 8 -33') +
          gleam('M-33 -23Q-25 -44 -10 -42Q-23 -34 -24 -29L-24 -33ZM14 -44Q26 -46 32 -32Z')
        cap += raisedLock(m, 'M-38 -15C-32 10 -53 17 -43 31Q-38 40 -47 52C-21 35 -45 27 -35 15Q-26 1 -38 -15')
      }
    }
  }
  if (back && cut === 'copper') {
    cap += tuft('M-35 -9C-40 -31 -22 -52 0 -43C24 -56 41 -29 38 -6Q32 -29 21 -29Q25 -20 20 -14Q14 -36 0 -38Q-13 -38 -19 -17Q-21 -21 -20 -29Q-29 -27 -35 -9') +
      gleam('M-28 -22Q-24 -35 -11 -35L-17 -30L-17 -32ZM7 -36Q19 -38 26 -28L18 -31Z')
  }
  if (cut === 'velvet') {
    cap += gleam(back ? 'M-23 -24Q-19 -38 -3 -40L-10 -34L-8 -35ZM5 -38Q14 -37 17 -27L11 -31Z'
      : 'M15 -41Q24 -49 34 -37L28 -39L29 -36Z')
  }
  return { under: group('', rear, 'hair-back'), over: group('', cap, 'hair-top') }
}

// Cada desenho tem uma franja própria de frente e de perfil. As mechas
// laterais continuam na nuca, sem deslocar a raiz quando a cabeça gira.
function islandHairArt(index, side, back, m) {
  const [, cut] = islandHaircuts[index]
  if (cut === 'snow') return snowHair(side, back, m)
  if (['hunt', 'wind', 'braid', 'velvet', 'copper'].includes(cut))
    return layeredHair(cut, side, back, m)

  const base = d => path(m.forelock, d)
  const tuft = d => path(m.strand, d)
  const light = d => `<path fill="${m.highlight}" opacity=".65" d="${d}"/>`
  const lock = (d, shine) => raisedLock(m, d) + (shine ? light(shine) : '')
  const mirror = art => group('scale(-1 1)', art)
  const pair = art => art + mirror(art)
  let rear = ''
  let cap = base(back
    ? 'M-47 -7C-48 -64 47 -64 47 -7Q47 36 19 36Q1 43 -22 36Q-47 28 -47 -7'
    : side
      ? 'M-12 31Q-54 26 -47 -14C-43 -55 32 -62 44 -21L42 -11Q28 -29 13 -21Q6 -14 3 -4Q-20 -8 -12 31'
      : 'M-39 5C-65 -65 65 -65 39 5Q29 -29 2 -29Q-26 -27 -39 5')
  const ruffle = tuft('M-6 -36Q-26 -57 -44 -36Q-53 -27 -45 -16Q-46 -9 -55 -11Q-54 2 -43 4Q-48 8 -51 7Q-46 13 -38 9Q-33 -28 -6 -29Z')
  const feather = tuft('M6 -43Q-23 -49 -46 -38Q-46 -33 -35 -31Q-42 -23 -57 -25Q-54 -13 -43 -11Q-49 -4 -57 -5Q-49 7 -36 2Q-34 -23 6 -36')
  const collar = base('M-19 -29Q-61 -22 -48 4L-54 8Q-49 17 -40 16Q-43 22 -48 22Q-41 29 -30 29Q-27 26 -23 19Q-23 6 -19 -29Z')
  const low = tuft('M-44 -20Q-53 2 -37 9Q-40 14 -46 15Q-36 26 -23 18Q-17 30 -4 26Q-12 20 -6 10L-4 -28Z')
  const temple = tuft('M-42 -23Q-55 -10 -46 -3L-51 -2Q-44 6 -35 3Q-30 -17 -7 -22Z')
  switch (cut) {
    case 'builder':
      rear = side ? collar : pair(collar)
      cap += (side ? ruffle + temple : pair(ruffle)) +
        tuft('M15 -31Q16 -51 26 -54Q28 -48 25 -43C16 -64 -12 -66 -29 -49Q-10 -54 -11 -40Z')
      if (back) {
        cap += pair(low) + lock('M-3 -50C-31 -56 -44 -30 -43 -13Q-38 -22 -29 -21Q-32 -3 -12 6Q-21 -9 -13 -19Q4 1 28 -9Q15 -12 17 -26Q30 -14 42 -18Q38 -42 -3 -50',
          'M-30 -31Q-27 -43 -11 -45L-19 -40L-18 -42ZM1 -41Q14 -41 19 -27Z')
      } else if (side) {
        cap += lock('M12 -43Q35 -52 46 -30Q52 -17 43 -6Q43 -29 19 -22Z') +
          lock('M44 -34C36 -69 11 -55 -2 -38Q-19 -16 -39 -28Q-33 -9 -13 -12Q-22 -2 -33 -3Q-13 11 6 -9Q21 -39 32 -35Q39 -34 44 -26Z',
            'M-20 -20Q-2 -20 11 -43Q5 -22 -20 -20M18 -45Q30 -55 39 -38Z')
      } else {
        cap += lock('M9 -36C21 -59 44 -48 45 -32Q48 -26 55 -29Q53 -13 36 -18Q29 -35 14 -26Z') +
          lock('M13 -30C8 -63 -15 -46 -27 -38Q-42 -44 -52 -29Q-56 -23 -54 -12Q-46 -21 -39 -18Q-38 -8 -29 -5Q-33 -16 -17 -20Q-12 -11 -4 -8Q-11 -31 13 -30',
            'M-38 -28Q-28 -31 -16 -39Q-19 -31 -38 -28M-7 -34Q1 -46 8 -35Z')
      }
      break
    case 'smith':
      rear = side ? collar : pair(collar)
      cap += (side ? ruffle + temple : pair(ruffle)) +
        tuft('M-7 -38Q-6 -54 -19 -52Q-6 -64 9 -53Q18 -55 17 -61Q29 -55 19 -41Z')
      if (back) {
        cap += pair(low) + tuft('M-35 -31Q-10 -54 3 -40Q30 -54 39 -19Q47 -6 32 6L32 -3Q22 16 5 9Q-11 21 -27 9Q-15 6 -16 -2Q-44 5 -35 -31')
      } else if (side) {
        cap += lock('M-46 -23Q-33 -54 -6 -44Q12 -56 29 -47Q55 -51 48 -25Q57 -20 49 -9Q44 -25 34 -23Q29 -40 17 -26Q12 -7 -9 -8L-6 -13Q-27 1 -44 -11Q-33 -13 -31 -22Z',
          'M-27 -21Q-12 -21 -7 -39Q-4 -20 -27 -21M26 -42Q38 -48 43 -32Z')
      } else {
        cap += lock('M-7 -32Q5 -51 22 -45Q43 -50 46 -27Q49 -15 37 -8Q34 -27 22 -23Q15 -38 -7 -27') +
          lock('M5 -30C-4 -60 -32 -49 -36 -30Q-39 -17 -55 -20Q-46 -7 -32 -13Q-37 -8 -42 -9Q-17 0 -14 -23Q-11 -37 5 -30',
            'M-33 -20Q-26 -25 -24 -34Q-19 -26 -33 -20M-12 -40Q-4 -47 2 -35Z')
      }
      break
    case 'sailor':
      rear = side ? collar : pair(collar)
      if (back) cap += pair(low) + tuft('M-41 -15Q-29 -59 13 -44Q41 -39 43 -8Q28 10 8 2Q-12 15 -35 -1Z')
      else if (side) cap += temple + lock('M-39 -20Q-33 -48 6 -48C25 -58 42 -33 52 -44Q56 -31 45 -27Q54 -17 43 -9Q42 -31 26 -24L17 -15Q17 -23 12 -25Q-3 -6 -25 -12Q-12 -18 -13 -26Z','M-18 -30Q-1 -46 19 -41L3 -37L8 -41Z')
      else cap += lock('M-44 -4Q-55 -35 -24 -42Q-17 -50 -4 -45C18 -56 26 -35 44 -43Q46 -34 37 -29Q48 -22 39 -6Q34 -23 21 -20L25 -24Q2 -22 -13 -36Q-10 -18 -32 -15Z','M-6 -40Q5 -47 29 -35Q12 -36 -6 -40M-35 -23Q-31 -35 -21 -36Z')
      break
    case 'prism':
      cap += (side ? feather + temple : pair(feather)) +
        tuft('M-7 -39Q-23 -49 -13 -61Q-11 -51 -4 -52Q8 -68 22 -57Q13 -57 10 -42Z')
      if (back) cap += pair(low) + tuft('M-45 -24Q-16 -55 2 -45Q31 -48 46 -24Q38 -12 29 -15Q31 -3 42 1Q17 6 7 -9Q4 4 14 11Q-16 9 -21 -9Q-25 -3 -39 -5Z')
      else if (side) cap += lock('M-45 -14Q-23 -19 -11 -42Q12 -53 25 -43Q39 -47 45 -54Q51 -46 46 -37Q57 -22 43 -7Q46 -28 29 -23Q25 -11 12 -8Q16 -15 14 -24Q-3 2 -27 -7L-17 -15Q-35 -8 -45 -14','M-12 -18Q-2 -25 2 -39Q6 -23 -12 -18M20 -37Q34 -42 42 -30Z')
      else cap += lock('M-47 -12Q-33 -16 -32 -31Q-25 -60 -2 -45Q27 -52 41 -28L48 -28Q47 -14 34 -9Q35 -20 23 -24L26 -12Q13 -14 7 -30Q12 -18 2 -3Q-12 -14 -10 -32Q-21 -7 -47 -12','M-34 -19Q-26 -21 -20 -34Q-19 -23 -34 -19M3 -40Q20 -42 26 -26L14 -35L16 -31Z')
      break
    case 'surf':
      cap += (side ? feather + temple : pair(feather)) +
        tuft('M-12 -42Q-13 -53 -24 -56Q-11 -62 1 -53Q7 -63 17 -62L13 -46Z')
      if (back) cap += pair(low) + tuft('M-42 -14Q-23 -59 8 -44Q30 -49 45 -17Q43 -3 28 -5L35 6Q8 1 5 -12Q1 3 11 10Q-19 8 -22 -12L-27 -3Z')
      else if (side) cap += lock('M-46 -28Q-23 -25 -3 -46Q14 -53 24 -43Q44 -55 48 -38Q54 -22 44 -7L35 -26Q29 -18 16 -16L21 -28Q7 -8 -22 -8L-11 -18Q-36 -12 -46 -28','M-29 -23Q-15 -25 3 -40Q-7 -23 -29 -23M28 -39Q42 -46 45 -30Z')
      else cap += lock('M-44 -22Q-22 -24 -23 -40Q-9 -55 6 -41Q32 -60 42 -19L35 -6L24 -24Q21 -16 12 -12Q14 -25 7 -28Q6 -18 -9 -14L-6 -24Q-27 -7 -44 -22','M-24 -24Q-21 -36 -9 -40ZM13 -40Q27 -45 33 -29Z')
      break
    case 'scholar':
    case 'mage': {
      const mage = cut === 'mage'
      const silver = mage
        ? tuft('M6 -38Q-25 -58 -51 -29Q-40 -33 -35 -26Q-49 -12 -60 -20Q-55 -6 -41 -6Q-45 -1 -53 0Q-40 11 -33 2Q-31 -26 6 -31')
        : tuft('M0 -41Q-47 -54 -41 -27Q-44 -15 -55 -17Q-47 -5 -41 -10Q-42 -1 -53 1Q-41 9 -35 1Q-30 -23 0 -31')
      cap += (side ? silver + temple : pair(silver)) +
        (mage ? tuft('M0 -42Q8 -46 7 -60Q16 -59 15 -49Q23 -51 22 -62Q33 -49 22 -39Z')
          : pair(tuft('M-4 -38C-32 -30 -49 -44 -36 -54Q-33 -44 -14 -49Z')))
      if (back) {
        cap += pair(low) + tuft('M-40 -30Q-25 -49 -4 -44Q31 -58 46 -20Q41 -11 33 -12Q34 -1 45 3Q27 12 13 -3L20 11Q3 10 -6 -7Q-12 -1 -10 8Q-36 3 -40 -30')
        if (mage) cap += lock('M-3 -45Q-27 -41 -29 -6Q-17 -9 -12 -19Q-17 0 12 12Q3 -5 7 -20Q17 -8 30 -11Q18 -44 -3 -45')
      } else if (side) {
        cap += lock(mage ? 'M22 -39C39 -62 65 -28 44 -5Q46 -27 21 -23Z' : 'M16 -35C29 -54 49 -44 48 -29Q47 -20 55 -18Q46 -8 36 -19Q29 -33 16 -26Z') +
          lock(mage ? 'M27 -30C35 -62 2 -57 -15 -37Q-27 -19 -52 -23Q-42 -12 -28 -13L-35 -6Q-7 -2 6 -21L1 -10Q17 -18 17 -29Z'
            : 'M25 -29C25 -58 2 -56 -17 -38Q-34 -24 -50 -33Q-38 -12 -19 -16L-31 -8C4 -6 6 -36 25 -29',
          'M-25 -21Q-13 -23 4 -42Q1 -33 -12 -25L-9 -31ZM28 -40Q43 -41 44 -26Z')
      } else {
        cap += lock('M5 -32Q20 -60 38 -35Q39 -18 51 -15Q42 -6 31 -15Q23 -32 5 -32') +
          lock(mage ? 'M17 -29C13 -66 -14 -53 -27 -35Q-39 -22 -51 -29Q-49 -18 -36 -18L-47 -12Q-26 -4 -9 -18L-16 -7Q3 -10 6 -30Z'
            : 'M9 -33Q6 -57 -14 -50C-29 -45 -31 -19 -49 -26Q-41 -10 -26 -15L-34 -9Q-14 -5 -6 -26Q-1 -36 9 -33',
          'M-32 -21Q-17 -29 -15 -40Q-12 -30 -32 -21M-6 -43Q0 -48 5 -39Z')
      }
      break
    }
    case 'night':
      rear = side ? collar : pair(collar)
      cap += side ? feather + temple : pair(tuft('M0 -34Q-19 -49 -42 -41Q-38 -37 -42 -33Q-43 -19 -59 -16Q-49 -4 -39 -6Q-41 2 -51 3Q-39 8 -35 -2Q-30 -23 0 -29Z'))
      if (back) cap += pair(low) + tuft('M-39 -30Q-18 -53 0 -44Q26 -54 42 -20Q29 -2 40 4Q22 7 14 -3Q13 9 19 12Q3 11 -6 -1Q-16 9 -25 6L-22 -2Q-36 -6 -39 -30')
      else if (side) cap += lock('M14 -40C38 -69 67 -35 43 -5Q44 -30 17 -25Z') +
        lock('M22 -31C23 -61 -10 -53 -27 -35Q-40 -19 -56 -24Q-44 -10 -28 -13L-38 -7Q-6 -2 6 -22Q2 -12 -6 -8Q9 -9 14 -27Z','M-30 -21Q-6 -33 -5 -42Q-3 -28 -30 -21M29 -42Q45 -43 46 -28Z')
      else cap += lock('M2 -31C7 -59 33 -55 40 -29Q42 -15 53 -16Q43 -3 28 -11Q30 -4 35 -1Q22 -3 20 -18Q18 -31 2 -31') +
        lock('M5 -30Q-1 -56 -22 -49Q-33 -46 -49 -48L-43 -39Q-48 -23 -57 -23Q-48 -11 -33 -15L-44 -7Q-17 -4 -10 -23Q-6 -33 5 -30','M-35 -23Q-24 -26 -16 -39Q-15 -27 -35 -23M9 -40Q21 -51 31 -31Z')
      break
    case 'elder': {
      const pony = base('M-6 -8C-38 -12 -41 17 -28 31Q-16 46 -37 49Q-8 65 3 37Q7 22 0 12Z') +
        tuft('M-6 -6C-32 -6 -37 14 -24 30Q-19 37 -23 43Q-9 40 -17 21Q-7 24 -6 36Q9 16 -6 -6') +
        light('M-26 17Q-30 3 -12 0Q-22 6 -26 17')
      rear = move(side ? -38 : back ? 7 : -34, -15, pony)
      if (back) {
        cap = base('M-43 -5Q-51 -55 0 -49Q50 -47 43 6Q38 36 0 40Q-40 37 -43 -5') +
          pair(tuft('M0 -48Q-52 -49 -45 -7Q-40 14 -13 19L-22 10Q-6 16 4 10Z')) +
          move(12,-16,pony + dot(-5,0,9,m.strand))
        rear = ''
      } else if (side) {
        cap = base('M-17 16Q-50 20 -47 -16Q-37 -51 18 -46Q39 -44 41 -23Q17 -33 9 -20L1 2L-6 -7Z') +
          lock('M-45 -19Q-42 -40 -14 -46C12 -60 46 -49 42 -25Q30 -40 6 -23Q-16 -7 -45 -19','M-35 -25Q-9 -42 12 -43L-4 -36L-3 -40Z') +
          lock('M-43 -14Q-13 -8 11 -29Q1 -5 -20 -4Q-39 -4 -43 -14')
      } else {
        cap = base('M-38 4Q-55 -44 -8 -48Q39 -55 43 -17L39 6L30 -15Q29 -36 0 -30Q-24 -37 -30 -14Z') +
          lock('M-45 -14Q-46 -39 -21 -44C-4 -58 19 -55 23 -30Q4 -37 -18 -21Q-33 -12 -45 -14','M-32 -27Q-10 -50 11 -41Q-7 -40 -32 -27') +
          lock('M13 -46Q43 -54 44 -11Q34 -16 30 -25L21 -30Z')
      }
      break
    }
    case 'sun':
    case 'moon': {
      const lunar = cut === 'moon'
      const fall = lunar
        ? base('M-15 -39C-54 -49 -38 -5 -56 14Q-76 35 -53 55Q-60 84 -24 83L-7 94L6 79L8 -32Z') +
          tuft('M-30 -25C-58 -9 -33 2 -55 17Q-72 30 -57 45Q-61 31 -45 27C-25 21 -43 1 -30 -25') +
          tuft('M-23 -20C-36 -3 -13 19 -43 36Q-65 58 -40 75Q-48 61 -29 51C-4 36 -10 15 -23 -20') +
          light('M-56 27Q-45 20 -44 12Q-40 21 -56 27M-46 55Q-42 42 -30 40Z')
        : base('M-6 -43C-57 -48 -36 5 -54 28Q-72 43 -61 61Q-58 46 -51 45Q-65 90 -14 96L6 91L6 -35Z') +
          tuft('M-25 -28C-52 -7 -23 6 -51 36Q-74 62 -41 86C-57 42 -12 44 -25 -28') +
          tuft('M-11 -23C-6 43 -63 64 -21 92Q-32 71 -14 53Q7 24 -11 -23') +
          light('M-51 62Q-52 50 -35 31L-39 43L-40 40Z')
      rear = side ? move(-4,0,fall) : fall + mirror(fall)
      if (back) {
        cap = base('M-42 -9Q-39 -53 5 -47Q48 -45 44 -6L38 63Q0 100 -34 67Z') +
          pair(tuft(lunar ? 'M2 -48C-27 -59 -49 -31 -39 -8Q-24 10 -37 28Q-49 51 -26 66Q-33 48 -18 34Q-6 17 -17 -6Q-8 -8 2 -48'
            : 'M3 -48C-45 -47 -35 -16 -41 8Q-34 0 -32 -6Q-38 46 -48 56Q-36 57 -32 46Q-36 64 -19 80Q-30 57 -10 39L5 -18Z')) +
          lock(lunar ? 'M-4 -46Q-32 -37 -16 -6C7 25 -35 31 -4 72Q-3 57 11 48C36 23 8 -2 24 -27Q15 -49 -4 -46'
            : 'M-3 -46Q-26 -33 -14 4C-3 47 -32 51 -4 91Q-7 75 8 64Q28 52 16 11Q11 -7 19 -33Q14 -44 -3 -46',
          'M-12 -29Q-9 -40 5 -36L1 -32L0 -34Z')
      } else {
        if (side) {
          // A lateral cobre o crânio até a nuca e se sobrepõe ao comprimento atrás do corpo.
          cap = base('M-41 24C-53 4 -57 -36 -19 -46Q15 -59 40 -34L42 -14Q24 -32 8 -13L1 1C-19 -6 -3 34 -20 51Q-18 38 -24 33Q-31 45 -45 48Q-34 36 -41 24Z') +
            tuft(lunar
              ? 'M-45 26C-55 9 -51 -26 -26 -40Q1 -55 23 -38Q9 -14 -14 -6C-30 4 -19 28 -40 40Q-33 26 -38 13Z'
              : 'M-53 39C-43 14 -61 -27 -25 -43Q4 -55 22 -39Q7 -14 -10 -10C-32 3 -19 33 -48 53C-37 40 -43 16 -53 39Z') +
            light(lunar ? 'M-43 0Q-44 -20 -27 -28Q-37 -17 -43 0' : 'M-44 19Q-47 -7 -32 -21Q-41 -5 -44 19')
        }
        cap += side
          ? lock(lunar ? 'M11 -40C36 -61 48 -28 58 -24Q54 -10 39 -15L30 -27L24 -19Z'
            : 'M18 -40C34 -55 46 -43 49 -24L55 -18Q40 -9 34 -24L25 -27Z')
          : lock(lunar ? 'M-4 -35Q15 -60 32 -38Q48 -22 56 -26Q55 -8 35 -8L40 0Q21 -1 14 -22Z'
            : 'M0 -36Q18 -59 35 -34Q42 -19 51 -20Q46 -7 34 -11Q22 -32 7 -30Z')
        if (lunar) {
          cap += move(side ? 9 : 0,0,lock('M12 -31Q4 -61 -18 -48Q-38 -39 -46 -54Q-51 -39 -38 -33Q-47 -22 -61 -26Q-57 -10 -36 -11L-46 -4Q-23 3 -11 -20Q-9 -14 -13 -9Q-1 -12 2 -30Z',
            'M-39 -18Q-24 -21 -14 -37Q-17 -20 -39 -18M-12 -41Q-4 -48 6 -37Z'))
        } else {
          cap += move(side ? 10 : 0,0,lock('M9 -32C7 -59 -23 -59 -37 -30Q-42 -19 -53 -21Q-45 -9 -33 -13Q-35 -8 -42 -7Q-20 -6 -10 -24Q-4 -35 9 -32',
            'M-35 -21Q-25 -42 -8 -44L-20 -35L-19 -39Z'))
        }
      }
      break
    }
    case 'traveler':
      rear = side ? collar : pair(collar)
      if (back) cap += pair(low) + tuft('M-43 -20Q-28 -49 -7 -43Q13 -56 40 -32L47 -12Q37 0 19 -8Q20 -2 30 3Q13 13 -4 -4L-1 5Q-22 2 -24 -12L-32 -3Z')
      else {
        cap += (side ? temple : pair(temple)) + tuft('M-41 -19Q-56 -23 -48 -33Q-36 -29 -23 -41Q-4 -52 -20 -57Q4 -62 15 -46Q39 -45 45 -20Z')
        cap += side
          ? lock('M-42 -28C-16 -17 -8 -52 21 -48Q41 -60 46 -47L38 -42Q55 -34 43 -9Q42 -28 31 -27Q24 -17 11 -14L16 -24Q-2 1 -28 -8L-19 -15Q-35 -14 -42 -28','M-22 -21Q-5 -25 3 -39Q3 -25 -22 -21M21 -41L36 -46L30 -40Z')
          : lock('M-44 -13Q-26 -13 -23 -34Q-14 -53 9 -37Q26 -54 42 -29L49 -25Q51 -13 38 -9Q33 -27 15 -25L18 -16Q6 -18 4 -29Q-11 -8 -29 -9L-24 -15Z','M-22 -20Q-18 -37 -4 -37L-12 -32L-12 -34ZM13 -34Q24 -42 34 -29Z')
      }
      break
  }
  if (cut === 'moon') {
    const curl = lock('M-34 -27C-48 -10 -28 6 -50 18Q-68 29 -58 47Q-61 32 -45 30C-18 22 -36 7 -28 -8Z',
      'M-55 30Q-42 23 -41 14Q-36 24 -55 30')
    if (side) cap += tuft('M-41 -28C-54 -9 -41 8 -58 20Q-69 32 -61 45Q-62 32 -48 30C-24 26 -47 0 -32 -15Z')
    else if (back) cap += pair(curl)
    else rear += pair(curl)
  }
  if (!back && cut === 'sun') {
    const tendril = tuft('M-38 -18C-33 6 -54 19 -43 44C-43 24 -23 9 -38 -18')
    cap += side ? move(16,0,tendril) : pair(tendril)
  }
  if (back && ['smith', 'sailor', 'night', 'traveler'].includes(cut)) {
    cap += cut === 'sailor'
      ? lock('M-39 -21Q-24 -53 15 -41Q36 -39 41 -19Q12 -1 -10 -14L-5 -9Q-33 -7 -39 -21')
      : tuft('M-40 -15Q-39 -30 -21 -39Q-8 -52 5 -45Q23 -47 36 -31Q44 -23 38 -12Q29 -20 19 -19Q22 -12 32 -10Q9 -4 2 -20Q-4 -11 -17 -10L-13 -17Q-25 -11 -40 -15')
  }
  if (side && ['builder', 'smith', 'sailor', 'night', 'traveler'].includes(cut)) {
    cap = base('M-41 -15Q-58 9 -46 18Q-37 29 -16 31Q-25 29 -23 17Z') + cap
  }
  return { under: group('', rear, 'hair-back'), over: group('', cap, 'hair-top') }
}

function hairParts(style, palette, side, back, shade, skin, m, isolated) {
  if (style >= islandHairStart) return islandHairArt(style - islandHairStart, side, back, m)
  const [dark, base, lit] = palette
  const mid = mix(dark, base),
    high = mix(base, lit)
  const sheen = mix(high, lit, 0.35)
  const rear =
    path(m.hair, 'M-48 1C-52 -66 51 -67 48 1C48 28 29 39 0 39S-47 28 -48 1') +
    path(
      mix(dark, mid),
      'M-47 3C-51 -53 26 -71 47 -12Q50 26 12 33Q-33 33 -47 3',
    ) +
    path(m.forelock, 'M-46 -10C-35 -53 36 -66 48 -4C49 32 -28 23 -46 -10') +
    path(m.root, 'M-38 -29C-10 -68 49 -43 47 -1C30 20 -28 0 -38 -29') +
    path(m.strand, 'M-22 -43C6 -57 40 -38 44 -16C36 0 -13 -19 -22 -43')
  const nape = path(
    m.hair,
    'M-11 38Q-16 38 -21 34L-18 38C-38 30 -47 18 -49 2C-55 -31 -29 -50 -5 -48Q20 -51 34 -32C13 -29 4 -13 0 6L-11 8Q-18 28 -11 38',
  )
  const swept =
    path(
      m.hair,
      'M-46 8C-61 -64 54 -75 47 3L39 -5C15 -6 4 -20 0 -31C-10 -16 -33 -10 -40 3L-41 7Z',
    ) +
    path(m.forelock, 'M-47 0C-56 -28 -29 -50 0 -49C-2 -25 -33 -17 -47 0') +
    path(
      m.root,
      'M-47 -6C-54 -23 -27 -52 -2 -48Q-12 -27 -30 -21Q-43 -16 -47 -6',
    ) +
    path(m.strand, 'M-40 -28Q-26 -47 -8 -48Q-12 -26 -40 -28') +
    path(m.forelock, 'M-6 -47C11 -59 50 -35 47 0C23 -5 2 -20 -6 -47') +
    path(m.strand, 'M-6 -47C15 -59 48 -32 47 -7Q11 -14 -6 -47') +
    path(m.highlight, 'M-6 -47C10 -57 40 -39 46 -17C31 -8 2 -25 -6 -47') +
    path(sheen, 'M-5 -47Q24 -57 41 -28Q11 -25 -5 -47')
  const sideCap =
    nape +
    path(
      m.forelock,
      'M-49 8C-58 -32 -15 -63 23 -40C23 -22 5 -20 0 4Q-15 -9 -30 10Q-42 15 -49 8',
    ) +
    path(
      m.root,
      'M-49 -4C-47 -39 -15 -62 24 -39Q17 -21 -12 -14Q-38 -13 -49 -4',
    ) +
    path(m.strand, 'M-46 -15C-38 -43 -11 -58 19 -42Q9 -30 -22 -24Z') +
    path(m.highlight, 'M-38 -31Q-23 -48 8 -46C-4 -36 -24 -29 -38 -31') +
    path(m.hair, 'M21 -42Q46 -36 43 -12Q29 -15 21 -42') +
    path(m.forelock, 'M22 -42Q41 -36 43 -15C38 -25 29 -23 22 -42')
  // A curl turns back into its neighbour. Vary the inner bend with the tilt.
  const curl = (x, y, k, a = 0) =>
    group(
      `translate(${x} ${y}) rotate(${a}) scale(${k})`,
      path(
        mix(dark, mid),
        'M-16 1C-20 -17 5 -23 14 -9C24 6 7 20 -8 13Q-15 10 -16 1',
      ) +
        path(
          m.root,
          'M-17 -1C-16 -22 17 -22 16 -2C15 11 3 16 -8 10Q4 11 3 4Q-1 -5 -8 -2Q-15 1 -17 -1',
        ) +
        path(
          m.strand,
          'M-16 0C-19 -14 6 -25 15 -7C10 -12 2 -8 7 -1C12 7 2 12 -4 9C5 6 1 -5 -7 -3Q-13 1 -16 0',
        ) +
        path(
          m.highlight,
          a > 0
            ? 'M-15 -6Q-7 -22 10 -13Q-1 -15 -3 -8Q-10 -9 -15 -6'
            : 'M-16 -4Q-12 -17 3 -16Q-4 -13 -5 -6Q-11 -8 -16 -4',
        ),
    )
  let under = '',
    over = '',
    fringe = ''
  if (style === 0) {
    // Alinhar a linha dos olhos do piloto (y 164) com o pivô da cabeça.
    over = group(
      'scale(.48) translate(-161 -164)',
      pilotLocks(m, side, back),
      'forelock',
    )
    if (!side && !back)
      fringe =
        'M-40 3Q-34 -9 -24 -18L-25 -13L-9 -24L-12 -14Q9 -20 17 -32Q28 -18 38 -10L25 -40L-32 -32Z'
  } else if (style === 3) {
    const copper =
      path(
        m.hair,
        'M-47 -25Q-40 -23 -35 -27Q-43 -33 -39 -42Q-35 -36 -18 -40Q-16 -43 -26 -50C-10 -54 7 -47 16 -40Q24 -40 27 -45Q34 -42 33 -35C42 -34 51 -25 49 -15Q32 -16 25 -28C17 -15 8 -11 -7 -13L-3 -20C-17 -8 -45 -5 -47 -25',
      ) +
      path(
        m.forelock,
        'M23 -35Q47 -38 49 -15Q31 -18 23 -35M11 -35Q-5 -10 -23 -9Q-15 -16 -19 -21Q-33 -15 -47 -25Q-35 -20 -24 -31Z',
      ) +
      path(
        m.strand,
        'M-26 -50C-5 -54 9 -46 20 -36Q5 -33 -26 -50M25 -34Q42 -36 49 -15C40 -19 38 -30 25 -34',
      ) +
      path(m.highlight, 'M-26 -50Q-5 -54 11 -42Q-6 -49 -18 -46Z') +
      path(
        m.strand,
        'M-39 -42C-30 -34 -9 -48 17 -36Q7 -23 -21 -25Q-41 -24 -39 -42',
      ) +
      path(
        m.highlight,
        'M-39 -42C-26 -32 -9 -48 13 -37C-11 -42 -24 -20 -39 -42',
      ) +
      path(m.strand, 'M-47 -25C-27 -18 -15 -41 10 -35C-8 -29 -24 -6 -47 -25') +
      path(mix(mid, base), 'M-24 -11Q-18 -28 11 -35Q-3 -18 -24 -11') +
      path(m.strand, 'M-8 -13C-1 -19 4 -29 21 -36C19 -23 10 -12 -8 -13') +
      path(m.highlight, 'M-17 -19C-11 -33 10 -38 21 -36Q-6 -29 -17 -19') +
      path(m.forelock, 'M16 -36Q23 -38 27 -45Q34 -40 28 -30Q25 -34 16 -36')
    const tuft = group('translate(0 -3) scale(1 1.06)', copper, 'forelock')
    if (back) {
      over =
        path(
          m.hair,
          'M-44 -9Q-46 -44 0 -43Q48 -45 46 -4Q47 21 23 32L25 27L3 39L-3 34L-7 38Q-45 28 -44 -9',
        ) +
        mirror(-1, tuft) +
        path(
          m.forelock,
          'M-22 -36Q0 -37 23 -25Q41 -13 40 5Q22 24 2 19Q-26 13 -22 -36',
        ) +
        path(m.hair, 'M-23 -32C-16 -11 -6 -1 25 2Q17 -14 -23 -32') +
        path(m.strand, 'M-23 -33C-8 -32 16 -25 25 -3C4 -4 -20 -15 -23 -33') +
        path(m.highlight, 'M-23 -33Q4 -30 16 -16Q-11 -18 -23 -33')
    } else if (side) {
      over =
        nape +
        path(
          m.forelock,
          'M-49 4Q-49 -41 16 -34Q13 -16 0 -8L-2 4Q-9 -8 -25 -2Q-33 3 -32 17Q-42 18 -49 4',
        ) +
        path(m.hair, 'M0 -9Q18 -15 24 -32Q39 -20 40 -9Q49 -29 21 -37H-1Z') +
        group('translate(-4 0) scale(.96 1)', tuft)
    } else {
      fringe =
        'M-39 -10Q-32 -12 -26 -16L-28 -11L-10 -20L-13 -13Q10 -16 21 -29L39 -7L28 -36L-33 -28Z'
      over =
        path(
          m.hair,
          'M-40 3Q-56 -30 -13 -38Q50 -50 41 4Q37 -12 19 -29L-34 -14Z',
        ) + tuft
    }
  } else if (style === 1 || style === 7) {
    const leaf =
      path(m.hair, 'M0 0C-24 -1 -29 18 -23 33Q0 28 2 7Z') +
      path(m.forelock, 'M-22 33Q-14 11 1 5Q-3 29 -22 33') +
      path(m.strand, 'M1 0C-16 -8 -33 7 -33 20Q-14 26 1 0') +
      path(m.highlight, 'M-32 20Q-29 1 -4 0Q-25 8 -32 20')
    const braid =
      [0, 1, 2]
        .map((i) =>
          move(
            -i * 4,
            11 + i * 14,
            path(m.hair, 'M-9 -7Q-3 -16 8 -8Q16 3 1 12Q-17 9 -9 -7') +
              path(m.forelock, 'M-10 6Q-15 -1 -5 -9Q9 -9 9 3L1 10Q-2 6 -10 6') +
              path(m.strand, 'M-10 4Q-13 -5 -5 -9L6 -6Q4 2 -10 4') +
              path(m.highlight, 'M-10 1Q-9 -7 -4 -7L2 -6Q-6 -4 -10 1'),
          ),
        )
        .join('') +
      path(m.hair, 'M-18 44Q-32 64 -16 64Q-5 62 -6 48Z') +
      line('M-20 44q7 5 15 5', '#ce4537', 5) +
      line('M-20 43q7 5 15 5', '#ff896e', 3.5)
    const tail =
      style === 7
        ? group('scale(1 1.08)', braid)
        : group('scale(1.06 1.13)', leaf)
    under = side
      ? move(-32, 21, tail)
      : pair((i) => mirror(i, move(-34, 21, tail)))
    over = back ? rear : side ? sideCap : swept
    fringe = 'M-40 -6Q-12 -11 0 -29Q15 -9 39 -6L30 -29L-8 -39Z'
    if (back && style === 7)
      over += path(
        m.forelock,
        'M0 -48Q-8 -27 -46 -12Q-24 -11 0 -30Q23 -9 45 -11Q9 -24 0 -48',
      )
  } else if (style === 2) {
    const puff = group(
      'translate(' + (side ? -23 : 0) + ' -43) scale(1.13 .91)',
      dot(0, 0, 25, m.hair) +
        [
          [-23, 6, 0.77],
          [-21, -6, 0.82],
          [-10, -13, 0.76],
          [3, -15, 0.78],
          [18, -10, 0.85],
          [24, 3, 0.8],
          [10, 7, 0.92],
          [-8, 4, 1],
        ]
          .map((a) => curl(...a))
          .join(''),
    )
    const band = path(
      '#f9ba24',
      side
        ? 'M-42 -21Q-30 -48 1 -47Q-26 -40 -42 -21'
        : 'M-34 -27Q0 -61 34 -27Q0 -48 -34 -27',
    )
    under = back ? '' : puff
    over = back
      ? rear + path('#ffbe2a', 'M-33 -30Q0 -9 33 -30Q0 -17 -33 -30') + puff
      : (side ? sideCap : swept) + band
    if (!back) {
      const tendril = path(
        m.hair,
        'M-41 -12Q-32 -8 -38 0Q-44 5 -38 9Q-32 14 -39 18Q-44 21 -38 25Q-34 30 -41 32Q-37 28 -42 25Q-49 19 -42 14Q-39 12 -44 8Q-50 2 -44 -4Z',
      )
      over += side
        ? move(41, -2, tendril)
        : pair(
            (i) =>
              mirror(i, tendril) +
              mirror(i, curl(9, -27, 0.62) + curl(27, -21, 0.56)),
          )
    }
    if (!back && !side)
      over += band + path('#ffcf48', 'M-32 -29Q0 -59 32 -29Q0 -53 -32 -29')
  } else if (style === 4) {
    const long = path(
      m.hair,
      'M-46 -8Q-42 -52 0 -51Q46 -51 47 -5C44 66 72 104 41 103Q30 110 0 106Q-32 111 -43 104C-68 100 -45 60 -46 -8',
    )
    const flow = pair((i) =>
      mirror(
        i,
        path(
          m.forelock,
          'M-42 -12C-42 49 -68 99 -38 103C-50 90 -31 25 -42 -12',
        ) + path(m.root, 'M-44 27C-44 55 -57 87 -46 97C-50 82 -39 53 -44 27'),
      ),
    )
    if (back) {
      over =
        long +
        flow +
        path(
          m.forelock,
          'M-33 -30Q0 -55 33 -30C28 67 50 110 20 105Q-4 99 -27 105C-45 108 -22 62 -33 -30',
        ) +
        path(
          m.strand,
          'M-24 -36Q0 -57 24 -36C17 44 43 105 0 102C-43 106 -16 37 -24 -36',
        ) +
        path(m.highlight, 'M-36 -32C-14 -61 26 -57 41 -26Q15 -2 -36 -32') +
        pair((i) =>
          mirror(
            i,
            path(
              m.hair,
              'M-23 8C-20 51 -39 97 -17 105Q-26 99 -22 71Q-16 35 -23 8',
            ),
          ),
        )
    } else if (side) {
      under =
        path(m.hair, 'M-47 -10C-37 43 -77 104 -18 108Q-14 75 -8 6Z') +
        path(m.forelock, 'M-42 4C-47 53 -65 100 -34 104Q-46 94 -34 4Z') +
        path(m.strand, 'M-35 -2C-22 38 -54 104 -21 105Q-27 74 -10 3Z')
      over =
        nape +
        path(
          m.strand,
          'M-47 0C-54 -68 39 -76 46 -16L15 -15L12 -24L10 -14Q2 -11 -2 -4Q-25 -16 -47 0',
        ) +
        path(m.highlight, 'M-47 -13C-41 -50 -4 -64 23 -45Q-3 -24 -47 -13') +
        path(m.highlight, 'M-44 -23Q-28 -57 11 -50Q-11 -48 -44 -23') +
        path(m.forelock, 'M24 -39Q32 -27 29 -16L33 -16Z')
    } else {
      under = long + flow
      over =
        path(
          m.forelock,
          'M-47 0C-51 -73 52 -73 47 0L38 -14L18 -13L15 -25L14 -13H-14L-16 -25L-19 -14L-38 -13Z',
        ) +
        path(
          m.strand,
          'M-43 -14C-38 -53 -3 -58 16 -51C5 -50 -7 -48 -13 -43Q-23 -32 -23 -15Z',
        ) +
        path(m.highlight, 'M-42 -17Q-36 -51 1 -54Q-6 -35 -42 -17') +
        path(m.root, 'M-14 -14Q-14 -50 0 -53Q12 -51 14 -14Z') +
        path(m.strand, 'M-14 -18Q-11 -50 0 -53Q10 -48 13 -18Z') +
        path(m.root, 'M18 -14Q17 -40 9 -51Q29 -45 34 -14Z') +
        path(
          m.hair,
          'M-32 -14Q-32 -27 -25 -34Q-30 -22 -30 -14ZM31 -14Q30 -24 26 -30Q32 -25 33 -14Z',
        )
    }
    fringe = 'M-38 -21H38V-12H-38Z'
  } else if (style === 5) {
    const mass =
      dot(0, 0, 52, m.hair) +
      [
        [0, -45, 1.12],
        [-22, -39, 1],
        [-40, -27, 1.1],
        [-51, -7, 0.97],
        [-49, 14, 1.06],
        [-36, 33, 1.05],
        [-16, 38, 1],
        [4, 41, 1],
        [28, 36, 1.13],
        [47, 20, 1],
        [51, -3, 0.92],
        [42, -24, 1.04],
        [23, -40, 0.98],
      ]
        .map((a, i) => curl(...a, i * 32))
        .join('')
    under = side ? group('translate(-16 0) scale(.88 1)', mass) : mass
    over = back
      ? mass +
        curl(1, 14, 1.48, 65) +
        curl(-20, -7, 1.54, -25) +
        curl(20, -13, 1.35, 23) +
        curl(-3, -29, 1.18)
      : side
        ? curl(-32, 9, 1.26, 120) +
          curl(-25, -16, 1.25, -40) +
          curl(-9, -28, 1.22) +
          curl(10, -39, 1.05) +
          curl(30, -31, 0.87, 29)
        : curl(-41, -10, 0.8, -45) +
          curl(-30, -25, 0.95) +
          curl(-11, -30, 1.06, -38) +
          curl(10, -41, 0.9) +
          curl(29, -30, 0.93, 48) +
          curl(41, -12, 0.77, 57)
  } else {
    over = back ? path(shade, 'M-42 0Q0 -43 42 0Q43 37 0 39Q-43 37 -42 0Z') : ''
    over += path(
      mix(dark, shade, 0.65),
      back
        ? 'M-42 -5Q0 10 42 -5L40 10Q0 28 -40 10Z'
        : side
          ? 'M-42 -5L31 -29L25 -15L-1 -8L-2 6L-14 -2L-40 7Z'
          : 'M-42 1Q-41 -30 -32 -17L-36 4ZM42 1Q41 -30 32 -17L36 4Z',
    )
    over += path(
      m.strand,
      back
        ? 'M-42 0C-47 -60 47 -60 42 0Q0 23 -42 0'
        : side
          ? 'M-43 -3Q-40 -47 1 -46Q30 -46 39 -21L29 -24L27 -18L23 -23Z'
          : 'M-42 -2Q-40 -46 0 -46Q40 -46 42 -2L34 -20H-18L-21 -26L-22 -20H-34Z',
    )
  }
  if (style === 6)
    over += path(
      mix(base, lit, 0.45),
      side
        ? 'M-39 -10Q-22 -58 20 -38Q-10 -29 -39 -10'
        : 'M-39 -15Q-26 -55 16 -42Q-11 -42 -39 -15',
    )
  const contact =
    !isolated && !back && fringe
      ? path(
          mix(shade, skin, 0.34),
          side ? 'M-1 -9Q16 -12 22 -27L33 -30L17 -35Z' : fringe,
        )
      : ''
  return {
    under: group('', under, 'hair-back'),
    over: group('', contact + over, 'hair-top'),
  }
}
function headParts(cfg, side, back, blink, m, isolated) {
  const [skin, shade] = cfg.skinPalette
  const palette = cfg.hairPalette
  const { under, over } = hairParts(
    cfg.hair,
    palette,
    side,
    back,
    shade,
    skin,
    m,
    isolated,
  )
  const skull = path(
    m.face,
    side
      ? cfg.hair === 0
        ? 'M-24 -12Q-15 -40 24 -38Q40 -35 41 4L42 16Q41 37 17 39L-7 39Q-15 36 -24 -12Z'
        : sideSkull
      : 'M-42 0C-42 -32 -22 -41 0 -41S42 -32 42 0Q46 39 0 39Q-46 39 -42 0',
  )
  const jaw = path(
    m.rim,
    side
      ? cfg.hair === 0
        ? 'M-8 31Q1 37 17 36Q34 36 40 26Q35 40 13 39L-7 39Z'
        : 'M-17 29Q-6 37 17 36Q34 36 40 26Q35 40 13 39L-7 39Q-14 39 -17 35'
      : 'M-41 11Q-36 36 0 36Q36 36 41 11Q38 39 0 39Q-38 39 -41 11',
  )
  const ear =
    dot(0, 0, 12, m.ear) +
    path(
      mix(skin, shade, 0.45),
      'M-11 -4Q-10 9 6 7L9 -6Q14 11 0 12Q-14 10 -11 -4',
    ) +
    (back ? '' : path(shade, 'M-7 -4Q0 -9 6 4Q0 -2 -1 4Q-1 -3 -7 -4'))
  const ears = side
    ? place('ear', ear, 24, 24)
    : pair((i) => mirror(i, move(-43, 8, ear)))
  if (back) return { under: '', head: skull + ears + under + over }
  const closed = blink || cfg.eyes === 2
  const eye = (i) => {
    const irisX = side ? 3 : -i * 1.2
    const round = roundEyeVariants[cfg.eyes - 8]
    if (round) {
      const edge = round.radius - 1
      const outerLashes = mirror(side ? -1 : i,
        blink
          ? line('M7 -2Q11 -3 12 -6M6 -3Q8 -5 8.5 -7', ink, 1.5)
          : line('M7 -5Q11 -6 12.5 -9M5 -7Q8 -8.5 8.5 -11', ink, 1.6),
      )
      if (blink) {
        const blinkLid = line(`M-${edge} 1Q0 -${edge + 1} ${edge} 1`, ink, 2.4)
        return blinkLid + (round.lashes ? outerLashes : '')
      }
      const offset = side ? Math.min(2.3, edge - round.iris - .5) : irisX * .8
      const highlights = dot(offset - round.iris * .37, -round.iris * .42, round.glow, '#fff9e8') +
        (round.secondGlow ? dot(offset + round.iris * .39, round.iris * .36, round.secondGlow, '#fff9e8') : '')
      return dot(0, 0, round.radius, ink) + dot(0, 0, edge, m.white) +
        dot(offset, 0, round.iris, m.iris) + highlights +
        (round.lashes ? outerLashes : '')
    }
    const iris = dot(irisX, 0, 6, m.iris)
    const lid = 'M-9 1Q0 -12 9 1'
    const goth = cfg.eyes === 5
    const makeup = goth ? '#291a31' : ink
    const outer = (art) => mirror(side ? -1 : i, art)
    const lashes = cfg.eyes === 4
      ? outer(line('M7 -3q4 -1 5 -5M8 -1q4 0 6 -3', makeup, 1.6))
      : goth
        ? outer(path(makeup, 'M6 -3Q11 -5 14 -10Q14 -2 9 2L6 3Z') +
            line('M8 2l4 3M6 4l2 3', makeup, 1.4))
        : ''
    if (closed) return line(lid, makeup, goth ? 3.1 : 2.6) + lashes

    if (cfg.eyes >= 3 && cfg.eyes <= 5) {
      const squint = goth ? 'M-11 -2Q0 -11 11 -2Q5 8 0 8Q-6 8 -11 -2Z'
        : 'M-11 0Q0 -15 11 0Q0 14 -11 0Z'
      const white = goth ? 'M-9 -1Q0 -7 9 -1Q4 6 0 6Q-5 6 -9 -1Z'
        : 'M-9.5 0Q0 -12 9.5 0Q0 11 -9.5 0Z'
      return path(makeup, squint) + path(m.white, white) +
        dot(irisX, 0, goth ? 4 : 4.8, m.iris) +
        dot(irisX - 1.4, -1.8, 1.1, '#fff7df') + lashes
    }
    if (cfg.eyes === 6)
      return dot(0, 0, 10, ink) + dot(0, 0, 8.6, m.white) + iris +
        move(irisX, -0.5, path('#fff3bb', 'M0 -5Q1 -1 5 0Q1 1 0 5Q-1 1 -5 0Q-1 -1 0 -5Z'))
    if (cfg.eyes === 7)
      return path(ink, 'M-8 0C-8 -15 8 -15 8 0S-8 15 -8 0Z') +
        path(m.white, 'M-6.5 0C-6.5 -12 6.5 -12 6.5 0S-6.5 12 -6.5 0Z') +
        dot(side ? 1.9 : irisX, 1.2, 4.8, m.iris) +
        dot(side ? 0.7 : irisX - 1.2, -0.9, 1.3, '#fff7df')

    const open =
      cfg.eyes === 1
        ? path(ink, 'M-11 -1H11A11 13 0 0 1 -11 -1') +
          path('#fff8e7', 'M-10 0H10A10 11 0 0 1 -10 0') +
          dot(side ? 4 : 0, 2.5, 5.6, cfg.eyesHex ? m.iris : ink) +
          line('M-11 -1H11', ink, 2)
        : dot(0, 0, 10.5, ink) + dot(0, 0, 9.7, m.white) + iris
    return open
  }
  const brow = path(
    mix(palette[0], skin, side ? 0.24 : 0.61),
    'M-6 -15Q-1 -21 6 -15Q6 -13 4 -14Q0 -16 -5 -14Z',
  )
  const cheek = [
    line('M-3 2l2 -4M2 2l2 -4', cfg.cheekHex || m.cheek, 2),
    dot(-4, 0, 1.4, cfg.cheekHex || '#ac4923') +
      dot(0, 3, 1.5, cfg.cheekHex || '#ac4923') +
      dot(4, -1, 1.3, cfg.cheekHex || '#ac4923'),
    '',
  ][cfg.cheek]
  const noseVariant = noseVariants[cfg.nose - 3]
  const noseColor = cfg.noseHex || '#e66d36'
  const noseLight = mix(noseColor, '#fff1c7', .35)
  const nose = noseVariant
    ? path(noseColor, noseVariant[side ? 2 : 1]) +
      path(noseLight, noseVariant[side ? 4 : 3])
    : cfg.nose
      ? dot(0, 0, 4, cfg.noseHex || '#e66d36') + dot(-1, -1, 2, cfg.noseHex ? mix(cfg.noseHex, '#fff1c7', .35) : '#ff9650')
      : side
        ? path(cfg.noseHex || '#eb673a', 'M-1 -3Q5 -5 5 0Q5 4 -1 4Z') +
          path(cfg.noseHex ? mix(cfg.noseHex, '#fff1c7', .35) : '#ff945e', 'M-1 -3Q5 -5 5 0L-1 2Z')
        : line('M-3 2Q0 -7 3 2', cfg.noseHex || m.cheek, 2.5)
  const teeth =
    cfg.mouth === 1
      ? rect(-3, -5, 6, 4, 1.5, '#fff9ea')
      : cfg.mouth === 2
        ? pair((i) => rect(i * 3 - 2.8, -5, 5.6, 6, 1, '#fff9ea'))
        : ''
  const lip = cfg.mouthHex || '#702518'
  const mouthFill = cfg.mouthHex || m.mouth
  const enamel = '#fff4de'
  let mouth
  switch (cfg.mouth) {
    case 3:
      mouth = line('M-9 -3Q0 9 9 -3', lip, 2)
      break
    case 4:
      mouth = path(mouthFill, 'M-11 -5Q0 -8 11 -5Q9 8 0 8Q-9 8 -11 -5Z') +
        path(m.tongue, 'M-7 4Q0 1 7 4Q0 10 -7 4Z') +
        path(enamel, 'M-10 -5Q0 -7 10 -5L8 0L5 -3L2 2L-1 -2L-4 2L-7 -2L-9 0Z')
      break
    case 5:
    case 6: {
      const fang =
        path('#6f3933', 'M2.6 .25Q5 -.4 7.4 -1.4L5.85 6.25Q5.15 7.6 4.55 6.3Z') +
        path(enamel, 'M3.5 .25Q5.1 -.25 6.5 -.85L5.2 6.05Z')
      const fangs = cfg.mouth === 5 ? fang : pair((i) => mirror(i, fang))
      mouth = fangs + line('M-10 -3Q0 4 10 -3', lip, 2.3)
      break
    }
    case 7:
      mouth = path(mouthFill, 'M-10 1Q1 3 10 -6Q12 -1 7 4Q0 9 -10 1Z') +
        line('M7 -6Q10 -8 12 -5', lip, 1.5)
      break
    default:
      mouth = path(mouthFill, 'M-11 -6Q0 -3 11 -6C10 13 -10 13 -11 -6') +
        path(m.tongue, 'M-8 4Q0 -3 8 4Q0 12 -8 4') + teeth
  }
  const face = side
    ? place('eye', group('scale(.73 .96)', eye(1)), cfg.eyes >= 3 ? 22 : 19, cfg.eyes >= 3 ? 24 : 21) +
      move(25, 0, brow) +
      place('cheek', cheek, 10, 9) +
      place('nose', nose, 10, 10) +
      place('mouth', mouth, 22, 15)
    : pair(
        (i) =>
          move(
            20 * i,
            0,
            eye(i) + (isolated || (cfg.hair === 0 && i < 0) ? '' : brow),
            'eye',
          ) + move(29 * i, 18, cheek, 'cheek'),
      ) +
      move(0, 8, nose, 'nose') +
      move(0, 22, mouth, 'mouth')
  const frame = cfg.glassesHex || '#104054'
  const shape = cfg.glasses === 4 ? 'rect x="-15" y="-9" width="30" height="18" rx="7"' : cfg.glasses === 3 ? 'ellipse rx="14" ry="10"' : cfg.glasses === 2 ? 'rect x="-14" y="-12" width="28" height="24" rx="6"' : 'circle r="14"'
  const rim = `<${shape} fill="${cfg.lensHex || (cfg.glasses === 4 ? '#1e293b' : 'none')}" fill-opacity="${cfg.opacity || (cfg.glasses === 4 ? .9 : 0)}" stroke="${frame}" stroke-width="2.2"/>` +
    (cfg.glasses === 4 ? line('M-8 2l7 -6M-3 3l5 -4', '#8ea4bd', 1.1) : '')
  const glasses = side
    ? line('M-8 -2H14', frame, 2) +
      group('translate(25 0) scale(.8 1)', rim)
    : line('M-43 -1H-34M-6 0Q0 -4 6 0M34 -1H43', frame, 2) +
      pair((i) => move(i * 20, 0, rim))
  return {
    under,
    head:
      (side ? '' : ears) +
      skull +
      jaw +
      over +
      (side ? ears : '') +
      face +
      (cfg.glasses ? group('', glasses, 'glasses') : ''),
  }
}
function outerwear(top, side, back, m, ride) {
  const [fabric, shadow, trim] = m.shirtPalette
  const half = side ? 23 : 30
  const center = side ? 14 : 0
  const hem = top === 8 ? 185 : 179
  const body = path(m.cloth,
    `M-${half} 137Q-23 125 -11 123Q0 120 13 123Q23 126 ${half} 137
     L${half + 2} ${hem - 6}Q${half} ${hem} 0 ${hem}Q-${half} ${hem} -${half + 2} ${hem - 6}Z`)
  const highlight = path(m.cotton,
    `M-${half - 4} 138Q-12 125 7 128Q-2 143 ${half - 3} ${hem - 12}Q-8 ${hem - 4} -${half - 4} 138Z`)
  const band = line(`M-${half - 2} ${hem - 5}Q0 ${hem} ${half - 2} ${hem - 5}`, shadow, 3)
  if (top === 13 || top === 20) {
    const polo = top === 20
    const dressHem = ride ? 194 : 207
    const skirt = path(m.cloth,
      `M-18 157Q0 164 18 157L${side ? 25 : 38} ${dressHem}Q0 ${dressHem + 9} ${side ? -25 : -38} ${dressHem}Z`)
    const pleats = [-.7, -.35, 0, .35, .7].map(t =>
      line(`M${t * 16} 162L${t * (side ? 19 : 31)} ${dressHem}`, shadow, 1.5)).join('')
    const bodice = path(m.cotton,
      'M-18 126Q0 119 18 126L14 161Q0 167 -14 161Z')
    const belt = line('M-16 158Q0 164 16 158', trim, 3)
    const stars = back ? '' : [-8, 0, 8].map((x, i) =>
      move(side ? 10 : x, 139 + (i % 2) * 8,
        path(trim, 'M0 -3L1 -1L3 0L1 1L0 3L-1 1L-3 0L-1 -1Z'))).join('')
    const collar = path(trim, 'M-14 123L0 131L14 123L9 137L0 133L-9 137Z')
    const poloHem = line(`M${side ? -21 : -33} ${dressHem - 8}Q0 ${dressHem + 1} ${side ? 21 : 33} ${dressHem - 8}`, trim, 3)
    return group('', skirt + pleats + bodice + belt +
      (polo ? collar + poloHem : stars), 'top')
  }
  if (top === 14 || top === 21) {
    const tank = path(m.cloth, side
      ? 'M-9 124H5Q10 141 19 145L23 176Q0 183 -22 176L-17 145Q-10 141 -9 124Z'
      : 'M-19 124H-10Q0 143 10 124H19Q17 144 24 148L26 176Q0 184 -26 176L-24 148Q-17 144 -19 124Z')
    const edge = line('M-20 174Q0 180 20 174', trim, 3)
    const arcade = back ? '' : move(side ? 8 : 0, 153,
      path(trim, 'M-10 -5H10L13 5Q9 8 5 3H-5Q-9 8 -13 5Z') +
      line('M-8 0h5M-5.5 -2.5v5', shadow, 1.4) +
      dot(5, 0, 1.25, shadow) + dot(8, -1.7, 1.25, shadow))
    const sun = back ? '' : move(side ? 8 : 0, 153, dot(0, 0, 4.5, trim) +
      line('M-9 0h2M7 0h2M0 -9v2M0 7v2', trim, 1.6))
    return group('', tank + edge + (top === 21 ? arcade : sun), 'top')
  }
  if (top === 15) {
    const puffs = path(m.cotton, side
      ? 'M-22 133Q-26 128 -17 125L-7 126L-8 171Q-15 178 -22 170Z'
      : 'M-29 143Q-29 130 -21 125L-16 128L-16 169Q-22 176 -28 170ZM16 128L21 125Q29 130 29 143L28 170Q22 176 16 169Z')
    const ribs = [132, 145, 159, 173].map(y =>
      line(`M-22 ${y}Q0 ${y+5} 22 ${y}`, shadow, 1.3)).join('')
    return group('', body + puffs + ribs +
      (back ? '' : line('M0 130V177', trim, 2) + rect(0, 144, 3, 5, 1, trim)), 'top')
  }
  if (top === 16) {
    return group('', body + path(shadow, 'M-7 123L-1 131L-4 170L-12 177L-18 132Z') +
      path(trim, 'M-8 125L0 133L8 125L13 175L0 179L-13 175Z') +
      line('M-5 136L0 143L5 136', m.hem, 2) +
      [151, 160, 169].map(y => dot(3, y, 1.7, trim)).join(''), 'top')
  }
  if (top === 17) {
    const pixel = back ? '' : move(side ? 8 : 0, 149,
      path(trim, 'M-9 -8H-5V-4H5V-8H9V0H12V8H6V5H-6V8H-12V0H-9Z') +
      rect(-6, -1, 3, 3, .5, shadow) + rect(3, -1, 3, 3, .5, shadow))
    return group('', body + pixel, 'top')
  }
  if (top === 18) {
    const stripe = path(trim, 'M-23 130Q0 139 23 130V136Q0 145 -23 136Z') +
      path(trim, 'M-25 159Q0 166 25 159V165Q0 172 -25 165Z')
    const badge = move(side ? 9 : 10, 148, path(m.hem, 'M0 -7L5 5H-5Z') +
      line('M0 -3V1', trim, 1.7))
    return group('', body + stripe + (back ? '' : badge), 'top')
  }
  if (top === 19) {
    const drape = path(m.cloth,
      `M-26 128Q0 118 26 128L${side ? 30 : 34} 180Q0 189 ${side ? -30 : -34} 180Z`)
    const edge = path(trim, 'M-25 130Q0 140 25 130L28 177Q0 186 -28 177Z')
    const opening = back ? '' : path(shadow, 'M0 137Q4 151 0 181H-4Q0 153 -4 137Z')
    return group('', drape + edge + opening, 'top')
  }
  if (top === 11) {
    const heart = 'M0 8C-3 5 -11 0 -9 -5Q-6 -10 0 -4Q6 -10 9 -5C11 0 3 6 0 8Z'
    const decoration = back
      ? move(0, 146, line('M-12 3Q0 6 12 3', trim, 2) + dot(0, -3, 2, trim))
      : move(side ? 12 : 0, 149, path(trim, heart) + line('M0 -4l-2 4 3 1-2 4', shadow, 1.4))
    return group('', body + highlight + band +
      path(m.sleeve, 'M-21 132Q-21 117 0 121Q21 117 21 132Q0 142 -21 132Z') +
      line('M-17 130Q0 137 17 130', shadow, 2.2) + decoration, 'emo-hoodie')
  }
  if (top === 12) {
    const lapel = back
      ? path(shadow, 'M-24 138Q0 150 24 138L26 142Q0 156 -26 142Z')
      : path(shadow, `M${center - 18} 128L${center - 3} 160L${center + 13} 127L${center + 16} 139L${center + 7} 142L${center + 10} 147L${center - 2} 164L${center - 16} 143Z`) +
        line(`M${center - 2} 160l5 16`, trim, 1.8)
    const patch = move(side ? -9 : back ? 0 : -17, back ? 158 : 148,
      rect(-7, -6, 14, 12, 2, trim) +
      path(shadow, 'M2 -5L-4 1H0L-2 5L5 -1H1Z'))
    return group('', body + highlight + band + lapel + patch +
      (back ? '' : [0, 5, 10].map(offset => dot(center - 13 + offset, 132, 1.65, trim)).join('')), 'punk-jacket')
  }
  if (top === 10) {
    return group('', body + highlight + band +
      line('M-14 125Q0 133 14 125', m.hem, 5) +
      Array.from({ length: 5 }, (_, i) => line(`M${i * 8 - 16} 144q2 9 0 19`, mix(fabric, shadow, .3), 1.4)).join(''),
    'knit')
  }
  const panel = back
    ? line('M-19 139Q0 146 19 139', shadow, 1.7)
    : path(trim, `M${center - 11} 124L${center} 139L${center + 7} 125L${center + 2} 146Z`) +
      line(`M${center} 139V${hem - 5}`, shadow, 2.4) +
      [147, 157, 167].map(y => dot(center + 3, y, 1.65, trim)).join('')
  const pocket = move(side ? -9 : 18, 156,
    path(shadow, 'M-6 -3H6V7Q0 10 -6 7Z') +
    path(m.cotton, 'M-5 -2H5V6Q0 8 -5 6Z') +
    line('M-5 -1H5', trim, 1.3))
  return group('', body + highlight + band + panel + (back ? '' : pocket),
    top === 8 ? 'canvas-jacket' : 'field-vest')
}

const islandHatColors = ['#e9ad55', '#538254', '#7cb9e3', '#38859a', '#ba725b', '#714d90', '#e6b655', '#edc675', '#293445']
const islandNeckColors = ['#f7de9e', '#f2d9a2', '#64cfea', '#b67e43', '#ead2ad', '#252439', '#312741', '#8bc7eb']
const islandWaistColors = ['#a46739', '#71482e']
const islandBadgeColors = ['#efbe80', '#f0c55c', '#dbc370', '#58cce8']
const islandWristColors = ['#673b29', '#e8b94f']
const star = 'M0 -8L2 -2L8 0L2 2L0 8L-2 2L-8 0L-2 -2Z'
const leaf = 'M-9 6Q-8 -6 9 -7Q9 5 -9 6Z'
const crescent = 'M4 -8C-10 -8 -10 10 4 8Q-4 3 4 -8Z'

function islandHat(index, cfg, side, back) {
  const color = cfg.hatHex || islandHatColors[index]
  const dark = mix(color, '#2c2034', .45)
  const light = mix(color, '#fff4d9', .53)
  if (index === 8) {
    const lens = path(dark, 'M-11 -4Q0 -9 11 -4L8 6Q0 9 -8 6Z') +
      line('M-6 -3L1 -5', light, 1.6)
    const glasses = back ? line('M-23 -30Q0 -37 23 -30', color, 3)
      : side ? move(28, -28, group('rotate(-12) scale(.86 1)', lens)) +
        line('M-12 -24Q10 -34 24 -30', color, 3)
      : move(0, -29, line('M-17 -2H17', color, 4) + move(-13, 0, lens) + move(13, 0, lens))
    return group('', glasses, 'island-hat')
  }
  if (index === 2 || index === 3) {
    const cap = index === 2
      ? path('#fff1d7', 'M-30 -43Q-29 -62 0 -61Q28 -62 30 -43Z') +
        path(color, 'M-31 -46Q0 -40 31 -46V-39Q0 -31 -31 -39Z') +
        path(dark, side ? 'M5 -40Q26 -42 43 -40Q46 -32 14 -33Z' : back ? '' : 'M-23 -39Q0 -34 23 -39Q14 -27 -23 -34Z')
      : path(color, 'M-32 -35Q-31 -62 -3 -64Q25 -66 33 -35Z') +
        path(dark, 'M-34 -39Q0 -33 34 -39V-31Q0 -25 -34 -31Z') +
        dot(0, -66, 6, light) + line('M-22 -43Q-15 -57 -6 -60', light, 2)
    if (index === 3) return group('', cap, 'island-hat')
    const anchor = back ? '' : move(side ? 14 : 0, -54,
      line('M0 -4V5M-3 0H3M-6 2Q-5 7 0 7Q5 7 6 2', '#315678', 1.7) +
      dot(0, -5, 1.7, '#315678'))
    const tie = back || side
      ? path(color, 'M-25 -40Q-33 -34 -38 -24L-31 -26L-32 -21Q-22 -25 -19 -37Z')
      : ''
    return group(side ? 'translate(3 -8) scale(1.13 1)' : 'translate(0 -10) scale(1.19 1)',
      cap + anchor + tie, 'island-hat')
  }
  const ribbon = path(color, 'M0 0Q-13 -11 -14 -3L-12 7L0 3L12 7L14 -4Q11 -10 0 0Z') + dot(0, 1, 3, dark)
  const art = [
    group('rotate(-58)', rect(-12,-2,23,4,1,color) + path('#efd8a7','M11 -2L17 0L11 2Z') + rect(-13,-2,4,4,1,'#e4908c')),
    path(color, leaf) + path(dark, 'M-3 5Q2 -4 11 -2Q9 7 -3 5Z') + dot(1, -3, 5.4, '#fff1cb') + dot(1, -3, 2, '#e4ad52'),
    '', '', ribbon + path(light,'M-3 3L-9 15L-3 11L0 15L4 4Z'),
    ribbon + path('#efe8f7', crescent),
    path(color,'M-10 6Q-12 -3 11 -10L8 -3L12 -4Q9 2 -4 7Z') + line('M-7 5L7 -5',light,1.4),
    path(color,'M-15 0Q0 -11 15 0L12 4Q0 -4 -12 4Z') +
      move(-7,-3,path(color,crescent)) +
      path(color,'M5 -10L12 -1L5 8L-2 -1Z') + path('#a68add','M5 -6L9 -1L5 4L1 -1Z'),
  ][index]
  return move(side ? -32 : back ? -22 : 33, index === 0 ? 0 : -22, art, 'island-hat')
}

function islandNeck(index, cfg, side, back) {
  const color = cfg.neckwearHex || islandNeckColors[index]
  const dark = mix(color, '#291d34', .42)
  const light = mix(color, '#fff4d4', .55)
  const band = path(color, 'M-16 -4Q0 1 16 -4L13 8Q0 12 -13 8Z')
  const art = [
    band + (back ? '' : path(color,'M4 4H13L12 27L3 24Z') + line('M4 22l8 3',dark,2)),
    line('M-14 -3Q0 22 14 -3',dark,2) + (back ? '' : path(color,'M-5 10Q0 7 5 10Q5 17 0 21Q-5 17 -5 10Z') + line('M0 11V17',light,1.3)),
    path(dark,'M-17 -4L0 2L17 -4L18 9L0 17L-18 9Z') + (back ? '' : path(color,star)),
    [-12,-8,-4,0,4,8,12].map(x=>dot(x,12-Math.abs(x)*.9,2.5,color)).join(''),
    path(color,'M-23 -2Q-17 -8 -11 -4Q0 2 11 -4Q17 -8 23 -2L27 12Q20 16 14 14Q9 19 3 15Q0 19 -5 15Q-14 17 -18 13Q-24 16 -27 11Z') +
      (back ? '' : path(dark,'M-7 7Q0 12 8 7L4 21L-3 17Z')),
    path(color,'M-24 -8L0 4L24 -8L17 15L0 11L-17 15Z') +
      (back ? '' : path('#dfdbe7','M-9 5Q-5 1 -2 6L0 3L2 6Q5 1 9 5L6 10L0 8L-6 10Z')),
    band + [-12,-8,-4,0,4,8,12].map(x=>dot(x,8+(12-Math.abs(x))*.25,2.2,light)).join(''),
    path(color,'M-23 -4Q0 0 18 -6L23 6Q3 17 -15 9L-20 21L-25 17Z') +
      (back ? '' : path(light,'M8 4Q14 -4 20 -2Q18 5 8 4Z')),
  ][index]
  return move(side ? 1 : 0,124,group(side ? 'scale(.9 1)' : '',art),'island-neck')
}

function islandTorsoAccessories(cfg, side, back) {
  let art = ''
  if (cfg.waist) {
    const leather = cfg.waistHex || islandWaistColors[cfg.waist - 1]
    const dark = mix(leather, '#30202d', .43)
    const belt = path(dark, 'M-23 160Q0 166 23 160V167Q0 173 -23 167Z')
    const buckle = back ? '' : rect(side ? 13 : -4, 161, 8, 7, 1.5, '#edb653')
    const pouch = move(side ? -12 : 12, 169, rect(-9,-1,18,18,3,leather) +
      group('rotate(16)', rect(-5,-14,5,15,1,'#ecc285') + line('M-5 -11h2M-5 -8h2M-5 -5h2',dark,1)) +
      line('M-8 4H8',dark,1.3))
    const apron = path(leather, 'M-15 139Q0 146 15 139L25 199Q0 205 -25 199Z') +
      line('M-13 140L-17 126M13 140L17 126',dark,3) +
      path(dark,'M-14 178Q0 182 14 178V191Q0 196 -14 191Z')
    art += group(side ? 'scale(.79 1)' : '',
      (back ? '' : cfg.waist === 2 ? apron : pouch) + belt + buckle,'island-waist')
  }
  if (cfg.badge && !back) {
    const color = cfg.badgeHex || islandBadgeColors[cfg.badge - 1]
    const dark = mix(color, '#352331', .44)
    const badges = [
      path(color,'M-8 3C-15 -8 8 -11 9 -3Q10 0 5 1Q1 2 4 5Q1 10 -8 3Z') +
        dot(-6,-2,2,'#e45762') + dot(-1,-5,2,'#4ba998') + dot(5,-4,1.8,'#7665c7'),
      path(color,'M0 -9Q7 -5 7 2Q5 10 0 9Q-7 9 -7 2Q-6 -5 0 -9Z') + line('M-2 -4l3 4-3 2',dark,1.5),
      path(color,leaf) + line('M-7 5L6 -5',dark,1.5), path(color,star) + dot(0,0,2,'#fff1cf'),
    ]
    art += move(side ? 14 : -13, 148, badges[cfg.badge - 1], 'island-badge')
  }
  return art
}

function hatArt(cfg, side, back) {
  if (!cfg.hat) return ''
  if (cfg.hat >= 4) return islandHat(cfg.hat - 4, cfg, side, back)
  const color = cfg.hatHex || (cfg.hat === 3 ? '#e998be' : '#8d4940')
  const shade = mix(color, '#312034', .42)
  const light = mix(color, '#ffe4b0', .25)
  if (cfg.hat === 3) {
    return move(side ? -22 : back ? -24 : 26, back ? -16 : -28,
      group('rotate(-28)', line('M-9 -4H9M-9 4H9', shade, 5) +
        line('M-8 -5H8M-8 3H8', light, 2.5)), 'cross-clips')
  }
  if (cfg.hat === 2) {
    return group('', path(shade, 'M-37 -29Q-12 -50 37 -35L40 -28Q3 -42 -36 -22Z') +
      path(light, 'M-36 -29Q-9 -47 37 -35L39 -31Q2 -43 -36 -25Z') +
      move(side ? -32 : back ? 9 : 37, -29,
        path(color, 'M0 0Q-17 -15 -17 -4Q-16 2 0 3Q15 -8 14 -1Q15 7 0 6Z') +
        dot(0, 2, 3.5, shade)), 'hairband')
  }
  const position = side ? -12 : back ? 8 : -9
  const height = [-46, -42, -47, -46, -48, -47, -41, -45][cfg.hair] ?? -46
  return move(position, height, group('rotate(-12)',
    path(shade, 'M-28 9Q-39 1 -26 -9Q0 -20 23 -8Q38 1 24 11Q0 17 -28 9Z') +
    path(color, 'M-28 6Q-36 -2 -23 -9Q-1 -17 20 -8Q31 -4 28 4Q5 14 -28 6Z') +
    path(light, 'M-24 -7Q2 -18 24 -6Q17 -2 4 -4Q-11 -7 -24 -7Z') +
    line('M-21 10Q4 17 22 10', shade, 3) +
    line('M0 -13l2 -4', shade, 2.8)), 'beret')
}

function neckwear(cfg, side, back) {
  if (!cfg.neckwear) return ''
  if (cfg.neckwear >= 4) return islandNeck(cfg.neckwear - 4, cfg, side, back)
  const color = cfg.neckwearHex || (cfg.neckwear === 3 ? '#403242' : '#d08648')
  const shade = mix(color, '#402333', .42)
  const light = mix(color, '#ffe4b0', .31)
  // De lado, a faixa envolve o pescoço inteiro (centrado nele); a parte pendente fica à frente.
  const wrap = side ? 'scale(.9 1)' : ''
  const bandX = side ? 1 : 0
  const hangX = side ? 8 : 0
  if (cfg.neckwear === 3) {
    return move(bandX, 124, group(wrap,
      path(shade, 'M-13 -3Q0 1 13 -3V4Q0 9 -13 4Z') +
      line('M-11 0Q0 5 11 0', color, 3) +
      [-8, 0, 8].map(x => dot(x, x === 0 ? 4 : 2.5, 1.6, '#f3d8aa')).join('')), 'stud-collar')
  }
  const band = move(bandX, 124, group(wrap,
    path(color, 'M-14 -2Q0 3 14 -2L13 7Q0 12 -14 6Z') +
    path(light, 'M-13 -1Q0 3 13 -1L12 2Q0 6 -13 3Z')))
  const hang = back ? '' : move(hangX, 124, cfg.neckwear === 1
    ? path(shade, 'M-8 6Q3 3 10 6L8 20L1 26L-7 17Z') +
      path(color, 'M-7 7Q3 4 9 7L5 18L1 22Z')
    : group(side ? 'scale(.6 1)' : '',
      path(shade, 'M0 8Q-14 0 -15 5L-14 17Q-7 18 0 12Q7 18 14 17L15 5Q14 0 0 8Z') +
      path(light, 'M-13 6Q-8 4 -3 9Q-8 10 -13 8ZM13 6Q8 4 3 9Q8 10 13 8Z') +
      rect(-3, 6, 6, 8, 2, color)))
  return group('', band + hang, 'neckwear')
}

function bagArt(cfg, side, back) {
  if (!cfg.bag) return { rear: '', front: '' }
  const color = cfg.bagHex || '#9c6444'
  const shade = mix(color, '#321e2b', .44)
  const light = mix(color, '#ffdfab', .28)
  const buckle = '#f4ce86'
  if (cfg.bag === 1) {
    const pack = rect(-23, 133, 46, 42, 13, shade) +
      rect(-21, 131, 42, 40, 12, color) +
      path(light, 'M-20 144Q-17 131 -5 132H12Q21 134 20 145Q0 151 -20 144Z') +
      rect(-12, 151, 24, 15, 5, shade) + rect(-10, 151, 20, 12, 4, color) +
      rect(-2, 142, 4, 6, 1, buckle)
    const straps = back ? '' : side ? line('M-9 133Q0 146 -4 167', shade, 5)
      : pair(i => line(`M${i * 16} 130Q${i * 21} 151 ${i * 17} 168`, shade, 4))
    return {
      rear: side ? move(-27, 0, group('scale(.72 1)', pack), 'pack-side') : '',
      front: group('', back ? pack : straps, 'backpack'),
    }
  }
  const strap = side ? 'M2 132L-13 171' : back ? 'M21 132L-24 170' : 'M-19 132L23 172'
  const pouch = rect(-16, -9, 32, 23, 6, shade) +
    rect(-15, -9, 30, 20, 5, color) +
    path(light, 'M-15 -6Q0 -12 15 -6L12 1Q0 5 -12 1Z') +
    rect(-3, 0, 6, 6, 1.5, buckle)
  return { rear: '', front: group('', line(strap, shade, 4) +
    move(side ? -15 : back ? -23 : 23, 174, pouch), 'satchel') }
}

// A camada externa fica atrás dos braços na frente e cobre os ombros nas costas.
function islandMantle(style, side, m, ride, swing) {
  const [fabric, , trim] = m.shirtPalette
  const hem = ride ? 181 : style === 'hunter' ? 184 : style === 'trail' ? 188 : 213
  const drift = side ? -19 - swing : swing
  const width = style === 'hunter' ? 27 : 35
  const left = (side ? -28 : -width) + drift
  const right = (side ? 6 : width) + drift
  const collar = style === 'vampire' ? 'M-23 132L-27 112Q0 122 27 112L23 132Z' : ''
  const outer = style === 'vampire' ? '#782737' : style === 'hunter' ? '#806044' : fabric
  const lining = mix(outer, '#24182e', .55)
  const flap = path(lining,
    `M-18 125Q0 120 19 125Q${right - 9} 147 ${right} ${hem}Q${drift} ${hem + 13} ${left} ${hem}Q-34 153 -18 125Z`)
  const folds = path(outer,
    `M-16 130Q-7 121 4 128Q${drift - 4} 161 ${drift - 5} ${hem + 4}Q${left + 8} ${hem + 3} ${left + 3} ${hem - 2}Q-27 156 -16 130Z`) +
    line(`M${left + 3} ${hem - 2}Q${drift} ${hem + 9} ${right - 3} ${hem - 2}`, style === 'vampire' ? '#aa4751' : trim, 1.8)
  const stars = style === 'wizard' ? [
    [-16, 152], [8, 164], [-10, 178], [15, 189], [-20, 197],
  ].filter(([, y]) => y < hem - 4).map(([x, y]) => move(x + drift, y,
    group('scale(.35)', path(trim, star)))).join('') : ''
  return group('', flap + folds + stars +
    (collar ? group(side ? 'translate(-7 0) scale(.72 1)' : '', path(outer, collar) +
      line('M-25 113Q0 124 25 113', lining, 2)) : '') +
    (style === 'hunter' ? line('M-16 128Q0 140 16 128', '#e6cc9b', 5) : ''),
    'island-mantle')
}

const islandMantles = { 9: 'hunter', 10: 'trail', 11: 'vampire', 15: 'wizard' }

function scarfTrail(cfg, side, ride, swing) {
  const index = cfg.neckwear - 4
  if (index !== 0 && index !== 7) return ''
  const color = cfg.neckwearHex || islandNeckColors[index]
  const end = (ride ? -45 : -37) - swing
  const hem = index === 0 ? 163 : 170
  return group(side ? 'translate(-9 0)' : '',
    path(color, `M-11 124C-21 132 ${end + 4} 132 ${end} ${hem}L${end + 4} ${hem - 3}L${end + 9} ${hem + 2}Q${end + 12} 143 -4 134Z`) +
    line(`M-12 130Q${end + 10} 138 ${end + 5} ${hem - 3}`, mix(color, '#40283a', .26), 1.6),
    'island-neck')
}

function islandGarment(index, side, back, m, ride) {
  const [fabric, shadow, trim] = m.shirtPalette
  const light = mix(fabric, '#fff0d5', .25)
  const gold = '#e4b96d'
  const lineTrim = d => line(d, trim, 2)
  const belt = path('#654132', 'M-24 161Q0 166 24 161L23 169Q0 175 -23 169Z') +
    (back ? '' : rect(-5, 161, 10, 9, 2, gold) + rect(-2.5, 163, 5, 4, 1, shadow))
  const stitch = d => line(d, light, 1.4)
  const sprig = move(0, 150, path(trim, leaf) + line('M-7 6L6 -4', shadow, 1.2))
  const flake = move(0, 151, line('M-10 0H10M0 -10V10M-7 -7L7 7M-7 7L7 -7M-8 -2l2 2-2 2M8 -2l-2 2 2 2M-2 -8l2 2 2-2M-2 8l2-2 2 2', trim, 1.7))
  const hem = ride ? 190 : index === 7 ? 211 : index === 15 ? 205 : 194
  const robe = path(m.cloth, `M-17 124Q0 132 17 124Q27 141 22 161L32 ${hem}Q17 ${hem + 5} 4 ${hem + 3}L0 ${hem - 5}L-4 ${hem + 3}Q-17 ${hem + 5} -32 ${hem}L-22 161Q-27 141 -17 124Z`) +
    path(shadow, `M18 138Q16 157 22 169L31 ${hem}L15 ${hem + 3}L10 175Z`) +
    lineTrim(`M-28 ${hem - 5}Q-14 ${hem - 1} -5 ${hem - 3}L0 ${hem - 10}L5 ${hem - 3}Q18 ${hem - 1} 28 ${hem - 5}`)
  const placket = path(shadow, `M-6 132H6L5 ${hem - 6}L0 ${hem - 13}L-5 ${hem - 6}Z`) +
    lineTrim(`M-6 134L-5 ${hem - 8}M6 134L5 ${hem - 8}`)
  const collar = path(trim, 'M-20 124Q-10 128 0 137Q10 128 20 124L24 133L8 142L0 138L-8 142L-24 133Z')
  const front = [
    // Bambu e Brutus compartilham o couro do ofício, com cortes diferentes.
    () => path('#734129', 'M-19 126H-13L-9 146H9L13 126H19L15 148L20 171Q0 178 -20 171L-15 148Z') +
      rect(-11, 151, 22, 15, 4, '#a65f39') + line('M-8 155H8', gold, 1.4),
    () => line('M-21 129L-14 157M21 129L14 157', '#81563f', 5) +
      dot(-11, 147, 2.6, gold) + dot(11, 147, 2.6, gold),
    () => robe + collar + sprig + belt + lineTrim('M-24 149q8 -8 13 -2M24 149q-8 -8 -13 -2'),
    () => path(trim, 'M-24 125Q-12 132 0 138Q12 132 24 125L20 141L9 145L0 141L-9 145L-20 141Z') +
      path(m.cloth, 'M-24 125Q0 134 24 125L21 133Q0 141 -21 133Z') +
      path(trim, 'M-3 138H3L11 155L4 154L0 145L-4 155L-10 152Z'),
    () => flake + lineTrim('M-21 164Q0 170 21 164') + stitch('M-17 161l4 2 4-1 4 2 5-1 5 1 4-2 4 1 4-2'),
    () => path(trim, 'M0 135Q-14 126 -14 138Q-14 147 0 141Q14 147 14 138Q14 126 0 135Z') +
      dot(0, 138, 3, fabric) + lineTrim('M0 144V170') + dot(0, 152, 1.8, trim) + dot(0, 160, 1.8, trim),
    () => move(0, 151, path(trim, 'M-18 7Q-14 -3 -6 -5Q5 -10 9 -2Q2 -4 2 1Q4 7 17 2Q9 13 -4 8Q-11 5 -18 7Z')) +
      lineTrim('M-20 167Q0 172 20 167'),
    () => robe + placket + path('#2588bd', 'M-24 124L0 137L24 124L28 136L0 150L-28 136Z') +
      lineTrim('M-24 136L0 147L24 136') + move(0, 138, path('#f6cb7f', star)),
    () => robe + belt + move(0, 150, dot(0, 0, 9, trim) +
      line('M-7 2L0 -6L7 2L0 8ZM-5 -4L5 6M5 -4L-5 6', '#9d7041', 1.1)),
    () => line('M-20 132L17 173', '#a66d46', 5) + rect(-5, 147, 12, 7, 2, gold) + belt,
    () => robe + path('#846042', 'M-27 135Q-20 121 0 126Q20 121 27 135L23 146Q0 151 -23 146Z') +
      lineTrim('M-23 145Q0 150 23 145') + belt,
    () => path(shadow, 'M-24 130L0 140L24 130L19 176Q0 181 -19 176Z') +
      path('#7c3046', 'M-15 131L0 150L15 131L9 155L0 161L-9 155Z') + belt,
    () => path(shadow, 'M-20 135L0 143L20 135L12 166L0 176L-12 166Z') +
      lineTrim('M-18 143L18 143M-16 150L16 150M-14 157L14 157M-11 164L11 164'),
    () => path(shadow, 'M-22 142L0 151L22 142L18 177H-18Z') +
      lineTrim('M-20 142L0 151L20 142M-15 159H-7M7 159H15') +
      dot(0, 151, 2.4, trim),
    () => robe + placket + collar + belt + lineTrim('M-21 153L-13 158M21 153L13 158'),
    () => robe + placket + path(shadow, 'M-26 126L0 140L26 126L30 138L0 152L-30 138Z') +
      lineTrim('M-26 136L0 150L26 136'),
    () => path('#4a2d67', 'M-21 137L-10 139L0 148L10 139L21 137L16 168L0 175L-16 168Z') +
      lineTrim('M-20 138L0 150L20 138') + belt + move(0, 155, path(gold, crescent)),
    () => collar + lineTrim('M1 139V149') + dot(3, 144, 1.4, trim) + dot(3, 149, 1.4, trim),
  ][index]
  const skirtHem = ride ? 194 : 207
  const overskirt = path(shadow,
    `M-17 166Q0 172 17 166L31 ${skirtHem}Q14 ${skirtHem + 5} 0 181Q-14 ${skirtHem + 5} -31 ${skirtHem}Z`) +
    lineTrim(`M-28 ${skirtHem - 2}Q-16 ${skirtHem + 2} 0 182Q16 ${skirtHem + 2} 28 ${skirtHem - 2}`)
  const longTunics = [2, 7, 8, 10, 14, 15]
  const rear = longTunics.includes(index)
    ? robe + belt + lineTrim('M-21 130Q0 140 21 130')
    : index === 0 || index === 1
      ? line('M-17 128L17 168M17 128L-17 168', '#81563f', 4)
      : index === 3 ? path(trim, 'M-22 125H22L19 145Q0 150 -19 145Z') + line('M-18 142Q0 147 18 142', fabric, 2)
      : lineTrim('M-21 167Q0 173 21 167')
  // Os painéis acompanham a largura do tronco e viram junto dele.
  return group(side ? 'translate(3 0) scale(.74 1)' : '', back ? rear : (index === 12 ? overskirt : '') + front(), 'island-garment')
}

function outfit(top, side, back, m, ride) {
  const islandIndex = top - islandTopStart
  const island = islandClothes[islandIndex]
  if (island) {
    const [, , base] = island
    return group('', outfit(base, side, back, m, ride) + islandGarment(islandIndex, side, back, m, ride), 'top')
  }
  if (top >= 8) return outerwear(top, side, back, m, ride)
  const [shirt, shadow, trim] = m.shirtPalette
  const deep = mix(shadow, '#4b241e', 0.17)
  const sprout =
    path('#82ad39', 'M0 5C-6 4 -8 1 -7 -5Q0 -5 0 5') +
    path('#b3d54a', 'M0 4Q0 -4 7 -5Q8 1 0 4') +
    line('M0 5v1', '#567737', 1)
  const bib = '#273756'
  // A mesma camiseta recebe gola, listras, jardineira ou capuz em camadas.
  const cloth = mix(shadow, shirt, 0.65)
  const seam = mix(shadow, deep, 0.55)
  const body = group(
    'scale(.5) translate(-161 0)',
    pilotShirt(m, side, back),
    'fabric',
  )
  if (side)
    return group(
      '',
      body +
        (top <= 2
          ? path('#b3d54a', 'M20 143Q22 146 21 148Q19 147 20 143')
          : '') +
        (top === 3
          ? path(
              trim,
              'M-11 139L19 142L21 150L-13 147ZM-19 159L24 161L26 169L-21 167Z',
            )
          : '') +
        (top === 5
          ? path(
              m.denim,
              'M-20 157L-7 127L1 128L-13 158H12V128L17 133L21 147L27 181H-22Z',
            )
          : '') +
        (top === 6 ? path(m.cloth, 'M-20 142Q-36 119 -10 121L15 131Z') : '') +
        (top === 4
          ? path(trim, 'M11 127L15 129Q21 134 21 139Q15 140 11 127')
          : '') +
        (top === 7
          ? [-16, -6, 4, 14, 24].map((x) => dot(x, 176, 5, shirt)).join('')
          : ''),
      'top',
    )
  const folds =
    path(
      mix(cloth, shadow),
      'M-26 166Q-23 161 -14 160Q-23 162 -25 172ZM25 154Q23 160 19 163Q25 161 26 165Z',
    ) + path(mix(cloth, shirt), 'M-25 173Q-21 162 -12 163Q-21 165 -25 173')
  let chest = body + (top === 5 || top < 3 ? '' : folds)
  if (top === 3) {
    chest +=
      path(
        mix(trim, shadow, 0.18),
        'M-25 139Q1 144 25 139V147Q0 152 -25 147ZM-25 158Q0 162 25 158L26 166Q0 171 -26 166',
      ) +
      path(
        trim,
        'M-21 140Q0 144 25 139V147Q0 152 -17 148ZM-21 158Q3 162 25 158L26 166Q0 170 -19 167Z',
      )
  }
  if (top === 2) chest += path(trim, 'M-13 125Q0 133 13 125Q9 137 -8 133Z')
  if (!side && !back && top <= 3) chest += move(8, 145, sprout, 'badge')
  if (top === 4 && !back)
    chest += side
      ? path(trim, 'M12 126Q20 126 24 138Q13 139 12 126')
      : pair((i) =>
          mirror(
            i,
            path('#f6ba8c', 'M0 130Q-10 148 -20 129L-12 125Z') +
              path('#ffebc6', 'M0 130Q-10 144 -20 128L-12 124Q-8 129 0 130'),
          ),
        )
  if (top === 5) {
    chest +=
      path(bib, 'M-25 157Q0 161 25 157L26 184Q0 188 -26 184Z') +
      path('#314563', 'M-24 158Q3 165 24 158L24 181Q-15 184 -24 158')
    const strap = back
      ? 'M-19 128L10 159H19L-12 125Z'
      : 'M-20 128L-17 151H-10L-13 125Z'
    if (side)
      chest += path(
        bib,
        'M-25 158L-12 127L-3 126L-19 157L13 158L11 126L19 129L20 143L25 144V173H-25Z',
      )
    else
      chest += pair((i) =>
        mirror(
          i,
          (back
            ? ''
            : path(mix(shadow, bib), 'M-20 129L-19 150L-13 149L-16 128Z')) +
            path(bib, strap) +
            path(
              '#384e6b',
              back
                ? 'M-17 127L12 159H16L-13 126Z'
                : 'M-19 127L-16 147H-12L-14 126Z',
            ),
        ),
      )
    if (!side && !back)
      chest +=
        path('#304464', 'M-18 144Q0 146 18 144L23 174Q4 181 -23 174Z') +
        path('#354a67', 'M-17 145Q0 148 18 145L21 171Q-12 173 -17 145') +
        pair(
          (i) =>
            dot(i * 13, 149, 4, '#192c47') +
            dot(i * 13, 148, 3.4, '#ca8226') +
            dot(i * 13, 147, 2.6, '#f8bd4c'),
        ) +
        path('#243758', 'M-10 156H10V166Q0 177 -10 166Z') +
        path('#48617e', 'M-10 155H10V164Q0 175 -10 164Z') +
        rect(-10, 155, 20, 2, 1, '#5a7490')
  }
  if (top === 6) {
    if (back)
      chest +=
        path(deep, 'M-26 125Q0 113 26 125Q25 145 0 149Q-24 145 -26 125') +
        path(shirt, 'M-26 123Q0 130 26 123Q19 142 0 144Q-19 142 -26 123') +
        path(trim, 'M-25 123Q0 129 25 123Q3 137 -25 123')
    else if (side)
      chest +=
        path(deep, 'M-25 145C-45 146 -40 116 -14 121L19 131Z') +
        path(shirt, 'M-36 139Q-42 116 -9 122L17 131C-18 125 -23 135 -36 139') +
        path(trim, 'M-36 134C-36 123 -24 118 -10 124C-19 124 -31 128 -36 134')
    else
      chest +=
        path(deep, 'M-23 131Q-28 115 0 123Q30 116 23 131Q0 146 -23 131') +
        path(
          shirt,
          'M-24 128Q-20 115 -11 120Q0 129 11 120Q20 115 24 128Q0 141 -24 128',
        ) +
        path(
          trim,
          'M-23 126Q-18 122 -8 126Q-1 130 8 126Q18 122 23 126Q0 137 -23 126',
        ) +
        pair(
          (i) =>
            dot(5 * i, 133, 2, deep) +
            line(`M${5 * i} 133l${i} 10`, '#fed592', 1.5) +
            dot(6 * i, 143, 1.6, '#fed592'),
        ) +
        path(deep, 'M-12 155H12L19 170Q0 173 -19 170Z') +
        path(cloth, 'M-12 155H12Q13 161 18 169Q0 172 -18 169Q-13 161 -12 155') +
        path(shirt, 'M-11 155H11Q12 161 16 167Q-7 170 -11 155') +
        pair((i) =>
          mirror(i, path(trim, 'M11 155L12 155L18 168Q13 163 11 155')),
        ) +
        path(seam, 'M-27 173Q0 176 27 173V177Q0 181 -27 177Z')
  }
  if (top === 7) {
    for (let x = -21; x <= 21; x += 10.5) chest += dot(x, 176, 5.5, shirt)
    chest +=
      path(shirt, 'M-27 176L-26 168Q0 173 26 168L27 176Z') +
      path(shadow, 'M-26 168Q0 172 26 168V169Q0 173 -26 169Z')
    if (!side && !back)
      chest += move(
        0,
        145,
        line('M0 3V20', '#669447', 2) +
          move(0, 16, sprout) +
          Array.from({ length: 5 }, (_, i) =>
            group('rotate(' + 72 * i + ')', dot(0, -5, 4, '#f26c42')),
          ).join('') +
          dot(0, 0, 3, '#ffcb39'),
      )
  }
  return group(side ? 'scale(.88 1)' : '', chest, 'top')
}
function sleeve(top, m, length) {
  const [, shadow, trim] = m.shirtPalette
  if ([13, 14, 19, 21].includes(top)) return ''
  if ([8, 10, 11, 12, 15, 16, 18].includes(top)) {
    const end = length - 9
    const stripes = top === 11
      ? [13, 24].map(y => line(`M-9 ${y}Q0 ${y + 3} 9 ${y}`, trim, 3.6)).join('')
      : ''
    return group('', path(m.sleeve,
      `M-10 ${end}L-12 1C-12 -13 11 -13 12 1L10 ${end}Q0 ${end + 3} -10 ${end}Z`) + stripes +
      path(m.hem, `M-10 ${end - 5}Q0 ${end - 3} 10 ${end - 5}V${end}Q0 ${end + 3} -10 ${end}Z`), 'sleeve')
  }
  if (top === 9) return path(m.hem, 'M-11 3Q-8 -13 10 -7L11 1Q0 -5 -10 7Z')
  const edge = top === 3 ? shadow : trim
  const cuff =
    top === 7
      ? [-7, 0, 7].map((x) => dot(x, 18, 3.8, trim)).join('')
      : path(
          mix(edge, shadow, 0.34),
          'M-11.5 16Q0 14 11.5 16L12 20Q0 18 -12 20Z',
        ) +
        path(
          top === 3 ? edge : m.hem,
          'M-10 16Q0 14 11.5 16L12 19Q0 17 -10 19Z',
        )
  const fabric = path(
    m.sleeve,
    'M-11 18L-10 0C-9 -14 10 -12 10 1L12 19Q0 16 -11 18',
  )
  return group(
    '',
    fabric +
      (top === 3 ? path(trim, 'M-10 7Q0 5 11 7L11 14Q0 12 -10 14Z') : '') +
      cuff,
    'sleeve',
  )
}
// No perfil leste, a origem é o tornozelo. O calcanhar fica atrás dele
// e a biqueira aponta para a direita. O corpo inteiro espelha a vista oeste.
function profileFootwear(cfg, m) {
  const detail = cfg.lacesHex || '#e5be8d'
  const sole = path(m.sole, 'M-11 6Q5 9 23 5L24 10Q23 14 17 14H-6Q-12 14 -12 10Z')

  switch (cfg.laces) {
    case 4:
      return group('',
        path(m.sole, 'M-11 4H23V10Q22 14 17 14H-7Q-12 14 -12 9Z') +
        path(m.leather, 'M-10 -20Q-2 -24 8 -20L10 -7Q14 -4 18 -4Q24 -3 24 4Q22 8 14 8H-11Z') +
        path(m.welt, 'M-10 7Q10 9 23 5L23 7Q10 11 -10 9Z') +
        line('M-6 -17V3', m.sole, 1.6) +
        line('M5 -16l4 1M6 -11l4 1M8 -6l4 1', detail, 2) +
        line('M-7 11v2M0 11v2M7 11v2M14 11v2', m.welt, 1.2), 'platform-boot')
    case 2:
      return group('', sole +
        path(m.leather, 'M-11 -13Q-5 -18 8 -15L10 -5Q14 -2 18 -2Q24 -1 23 6Q16 10 -11 8Z') +
        path(m.welt, 'M-10 -13Q-2 -17 8 -15L9 -11Q0 -12 -10 -9Z') +
        path(m.sole, 'M-11 0L-5 2L-4 8H-11Z') +
        line('M7 -9l4 2M9 -5l4 2', detail, 2) +
        line('M-8 8Q5 10 21 7', m.welt, 1.6), 'trail-boot')
    case 3:
      return group('', sole +
        path(m.palm, 'M-10 4Q-10 -5 5 -3L19 0Q24 1 23 7Q12 11 -10 7Z') +
        path(m.leather, 'M-11 6L-10 -3Q-8 -5 -6 -2L-6 8ZM5 8L7 -5Q11 -6 14 -3L12 9Z') +
        rect(6, 0, 6, 4, 1, detail), 'sandal')
    default: {
      const sneaker = cfg.laces === 1
      return group('', sole +
        path(m.leather, 'M-11 7L-10 -8Q-5 -12 4 -10Q9 -9 14 -4Q22 -4 24 2Q25 7 18 9H-8Z') +
        path(m.welt, 'M-11 7Q5 10 24 5L23 8Q7 12 -11 9Z') +
        path(m.sole, 'M-10 -3Q-7 -4 -5 1L-5 7H-11Z') +
        (sneaker
          ? line('M4 -8l4 2M7 -5l4 2M10 -3l4 2', cfg.lacesHex || '#fff5df', 2)
          : line('M-6 -7Q2 -11 9 -6L15 -3', m.welt, 1.7)), sneaker ? 'sneaker' : 'shoe')
    }
  }
}

function footwear(cfg, back, m) {
  if (![2, 3, 4].includes(cfg.laces)) return ''
  const width = 17
  const detail = cfg.lacesHex || '#e5be8d'
  const sole = rect(-width, 7, width * 2, 7, 4, m.sole)
  if (cfg.laces === 4) {
    return group('', rect(-width, 5, width * 2, 10, 3, m.sole) +
      path(m.leather, `M-13 -21Q0 -24 13 -21L14 -4Q${width} -4 ${width} 6Q${width} 10 0 8H-${width}L-13 -3Z`) +
      line(`M-${width - 3} 8H${width - 3}`, detail, 2) +
      (back ? line('M0 -18V-9', detail, 2) :
        [ -16, -11, -6 ].map(y => line(`M-3 ${y}h10`, detail, 2)).join('')), 'platform-boot')
  }
  if (cfg.laces === 2) {
    return group('', sole +
      path(m.leather, `M-14 -17Q0 -20 13 -17L14 0Q${width} -2 ${width} 6Q${width} 11 0 10H-${width}L-13 0Z`) +
      line('M-13 -14Q0 -11 13 -14', detail, 2.4) +
      (back ? '' : rect(-3, -5, 6, 5, 1, detail)), 'trail-boot')
  }
  return group('', sole +
    rect(-width + 1, -4, width * 2 - 2, 13, 6, m.palm) +
    path(m.leather, `M-${width - 2} 4Q0 -15 ${width - 2} 4L${width - 3} 8Q0 -3 -${width - 3} 8Z`) +
    (back ? '' : line('M-7 3Q0 -2 7 3', detail, 2)), 'sandal')
}

function skirtArt(style, side, back, ride, sway, color, m) {
  const flare = (style === 5 ? 34 : 28) * (side ? .76 : 1)
  const hem = ride ? 200 : style === 5 ? 215 : 203
  const shift = side ? sway : 0
  const shadow = mix(color, ink, .32)
  const trim = mix(color, '#fff2d4', .38)
  const hemLeft = shift - flare
  const hemRight = shift + flare
  const panel = path(m.denim,
    `M-18 172Q0 178 18 172L${hemRight} ${hem}Q${shift} ${hem + 8} ${hemLeft} ${hem}Z`)
  const folds = style === 5
    ? [-.75, -.4, 0, .4, .75].map(t =>
      line(`M${t * 15} 178Q${t * flare * .7} 195 ${shift + t * flare} ${hem + 1}`, shadow, 1.4)).join('')
    : back ? '' : line(`M-2 178L${shift - 7} ${hem + 2}`, shadow, 2)
  return group('', panel + folds +
    line('M-17 174Q0 179 17 174', shadow, 2.5) +
    line(`M${hemLeft + 2} ${hem - 2}Q${shift} ${hem + 6} ${hemRight - 2} ${hem - 2}`, trim, 1.5),
    'trouser-leg')
}

function draw(config, dir, state, t = 0, { isolated = false } = {}) {
  const source = typeof config === 'number' ? preset(config) : config
  const cfg = { ...source }
  const tint = (c) => mix(c, '#32152a', 0.32)
  cfg.skinPalette = cfg.skinHex ? [cfg.skinHex, tint(cfg.skinHex)] : skins[cfg.skin]
  cfg.hairPalette = cfg.colorHex
    ? [tint(cfg.colorHex), cfg.colorHex, mix(cfg.colorHex, '#ffdfae', 0.24)]
    : colors[cfg.color]
  const [skin, shade] = cfg.skinPalette
  const shirt = [...shirts[cfg.top]]
  if (cfg.topHex) {
    shirt[0] = cfg.topHex
    shirt[1] = tint(cfg.topHex)
  }
  if (cfg.trimHex) shirt[2] = cfg.trimHex
  const navy = cfg.bottomHex || shorts[cfg.bottom]
  const dress = cfg.top === 13 || cfg.top === 20
  const skirt = cfg.trousers === 5 || cfg.trousers === 6
  const m = materials(
    cfg,
    cfg.skinPalette,
    cfg.hairPalette,
    shirt,
    navy,
    cfg.shoeHex || shoes[cfg.shoe],
    mix,
  )
  m.shirtPalette = shirt
  const side = ['east', 'west'].includes(dir),
    back = dir === 'north',
    ride = state === 'riding',
    walk = state === 'walk'
  const phase = 2 * Math.PI * t,
    s = Math.sin(phase),
    c = Math.cos(phase)
  const dy = ride ? 0 : walk ? -3 * s * s : 1.4 * Math.sin(phase * 2)
  const blink = state === 'idle' && t >= 0.73 && t < 0.78
  const { under, head } = headParts(cfg, side, back, blink, m, isolated)
  const headX = ride && side ? 9 : 0
  const headY = ride ? 80 : 80 + dy * 1.45
  const tilt = ride ? (side ? 5 : 0) : walk ? 0.85 * c : 1.1 * s
  const rotateHead = (art) => group(`rotate(${tilt} 0 35) scale(1.04)`, art)
  const face = move(ride && side ? 9 : 0, headY, rotateHead(head + hatArt(cfg, side, back)), 'head')
  const islandTop = islandClothes[cfg.top - islandTopStart]
  const arm = (i) => {
    const rot = side
      ? ride
        ? -54
        : walk
          ? i * 34 * c
          : 6
      : -i * (ride ? 15 : 32 + (walk ? 4 * c * i : 2 * s))
    const length = side ? 44 : 45 + (walk ? i * c * (back ? -5 : 5) : 0)
    const hand = move(
      0,
      length,
      mirror(
        i,
        path(
          mix(skin, shade, 0.68),
          'M-9 -12C-16 -1 -11 11 0 11C13 11 15 -3 9 -12Z',
        ) +
          path(mix(skin, shade, 0.4), 'M-9 -12C-19 6 4 15 12 -1L9 -12Z') +
          path(m.palm, 'M-9 -14L-12 -3C-10 5 8 8 12 -2L9 -14Z') +
          path(
            mix(skin, shade, 0.34),
            'M-9 -11C-4 -8 -5 -1 -11 0Q-16 -3 -9 -11Z',
          ),
      ),
      'hand',
    )
    const parts =
      rect(-9, 0, 18, length, 9, m.arm) +
      mirror(
        i,
        path(
          mix(skin, shade, 0.24),
          `M-9 19L-9 ${length - 9}Q-6 ${length - 18} -7 19Z`,
        ),
      ) +
      path(mix(skin, shade, 0.3), 'M-9 16H9V24Q-1 20 -9 25Z') +
      path(mix(skin, shade, 0.68), 'M-9 17H9V21Q0 19 -9 22Z') +
      sleeve(islandTop?.[2] ?? cfg.top, m, length) +
      (islandTop?.[2] === 4 ? group('', path(m.sleeve,
        'M-12 3Q-13 -13 0 -11Q13 -11 13 4L11 18Q0 23 -11 18Z') +
        line('M-10 17Q0 22 10 17', m.shirtPalette[2], 2), 'sleeve') : '') +
      (cfg.wrists ? move(0,length - 14,
        rect(-9,-3,18,8,2,cfg.wristsHex || islandWristColors[cfg.wrists - 1]) +
        line('M-7 -1H7','#ffe6ad',1.1),'island-wrists') : '') +
      hand
    return group(
      `translate(${side ? 0 : 19 * i} ${136 + dy}) rotate(${rot})`,
      parts,
      'arm' + i,
    )
  }
  const leg = (i) => {
    const x = side ? 0 : 14 * i
    // A perna em balanço avança enquanto o pé de apoio recua em relação ao corpo.
    const stride = side ? -i * s : i * s
    const lift = walk ? Math.max(0, stride) * (side ? 16 : 11) : 0
    const footX = ride
      ? side
        ? 19
        : i * 36
      : x + (side && walk ? i * c * 24 : 0)
    const footY = ride ? 224 : 230 - lift
    const kneeX = ride
      ? side
        ? 27
        : i * 35
      : (x + footX) / 2 + (side ? lift * 0.85 : 0)
    const kneeY = ride ? 192 : 207 + dy - lift * 0.6
    const color = side && i < 0 ? shade : skin
    const limb =
      line(`M${x} 184L${kneeX} ${kneeY}L${footX} ${footY}`, color, 18) +
      path(
        side && i < 0 ? color : m.palm,
        `M${x - 8} 185L${kneeX - 8} ${kneeY}L${footX - 8} ${footY}h16L${kneeX + 8} ${kneeY}L${x + 8} 185Z`,
      )
    const pants =
      side && !ride
        ? move(
            (footX - x) * 0.26,
            -lift * 0.35,
            path(mix(skin, shade, 0.7), 'M-9 193H9V200L-9 201Z') +
              path(m.denim, 'M-16 175H16L18 195Q0 197 -18 195Z') +
              path(
                mix(navy, ink, 0.18),
                'M-16 178Q-5 193 18 192V195Q0 197 -18 195Z',
              ) +
              (cfg.top === 5
                ? rect(-18, 191, 36, 5, 1, mix(navy, '#8799b4', 0.35))
                : ''),
            'short',
          )
        : !ride && !side
          ? move(
              x,
              -lift * 0.3,
              (isolated ? '' : path(mix(skin, shade, 0.66), 'M-9 193H9V200Q0 198 -9 201Z')) +
                path(m.denim, 'M-12 174H12L13 195Q2 198 -13 195Z') +
                path(
                  mix(navy, '#bdd7e1', 0.06),
                  'M-9 181H8L11 193Q-6 195 -9 181',
                ) +
                path(
                  mix(navy, ink, 0.23),
                  'M-12 178Q-4 193 13 192V195Q2 198 -13 195Z',
                ) +
                (cfg.top === 5
                  ? rect(-13, 191, 26, 5, 1, mix(navy, '#8799b4', 0.35))
                  : ''),
              'short',
            )
          : line(
              `M${x} 178L${ride ? (x + kneeX) * 0.5 : x + (footX - x) * 0.23} ${ride ? kneeY : 189}`,
              navy,
              23,
            )
    const shoeX = side ? footX : footX + i * 3.5
    const pitch = ride ? -5 : -i * c * lift * .95
    const bootConfig = cfg.laces >= 5 ? { ...cfg, laces: 2 } : cfg
    const shoe = side
      ? group(`rotate(${pitch})`, profileFootwear(bootConfig, m), 'ankle')
      : footwear(bootConfig, back, m) || group(
        'scale(.49) translate(-123 -462)',
        pilotShoes(m, false) + (cfg.laces === 1 && !back
          ? move(123, 454, line('M-10 0H10M-10 7H10', cfg.lacesHex || '#fff5df', 4))
          : ''),
        'shoe',
      )
    const track = `M${x} 181L${kneeX} ${kneeY}L${footX} ${footY - 5}`
    const fullLeg = line(track, mix(navy, ink, .24), 22) +
      line(track, m.denim, 19)
    const cargoPocket = move(kneeX + (side ? 1 : i * 4), kneeY - 8,
      rect(-6, -5, 12, 12, 3, mix(navy, ink, .32)) +
      rect(-5, -4, 10, 9, 2, navy) +
      line('M-4 -2H4', mix(navy, '#fff5da', .28), 1.5))
    const bermuda = line(
      `M${x} 184L${kneeX} ${kneeY}`, m.denim, 23) +
      move(kneeX, kneeY, line('M-9 0Q0 3 9 0', mix(navy, '#fff5da', .3), 3)) +
      (cfg.top === islandTopStart + 6
        ? move(kneeX, kneeY - 8, line('M-8 0Q-4 -5 0 0T8 0M-8 -6Q-4 -11 0 -6T8 -6', '#7dcef0', 1.8))
        : '')
    const tartan = line(`M${x} 184L${kneeX} ${kneeY - 1}`, m.denim, 23) +
      line(`M${x - 6} 185L${kneeX - 6} ${kneeY - 2}M${x + 2} 185L${kneeX + 2} ${kneeY - 2}`, mix(navy, ink, .6), 2.5) +
      [.28, .61, .86].map(t => move(x + (kneeX - x) * t, 184 + (kneeY - 184) * t,
        line('M-9 0H9', mix(navy, '#ffdeab', .36), 1.5))).join('')
    const plainLeg = cfg.trousers
      ? line(`M${x} 181L${kneeX} ${kneeY}L${footX} ${footY - 5}`, navy, 21) +
        line(`M${x - 4} 184L${kneeX - 4} ${kneeY}L${footX - 4} ${footY - 7}`, mix(navy, '#fff5da', .14), 7)
      : limb
    const wideLeg = path(m.denim,
      `M${x - 10} 179H${x + 10}L${kneeX + 11} ${kneeY}L${footX + 14} ${footY - 2}
        Q${footX} ${footY + 2} ${footX - 14} ${footY - 2}L${kneeX - 11} ${kneeY}Z`) +
      line(`M${x - 6} 185L${kneeX - 6} ${kneeY}L${footX - 8} ${footY - 4}`, mix(navy, '#fff3db', .23), 1.5)
    let dressedLeg
    if (isolated) {
      const options = [pants, plainLeg + pants, fullLeg + cargoPocket, bermuda, tartan, '', '', wideLeg]
      dressedLeg = group('', options[cfg.trousers || 0], 'trouser-leg')
    } else {
      dressedLeg = dress || cfg.trousers === 5 ? limb
        : cfg.trousers === 6 ? limb + pants
        : cfg.trousers === 7 ? wideLeg
        : cfg.trousers === 4 ? limb + group('', tartan, 'tartan')
        : cfg.trousers === 2 ? fullLeg + cargoPocket
        : cfg.trousers === 3 ? limb + bermuda
        : plainLeg + pants
    }
    const shaft = cfg.laces >= 5
      ? group('', path(m.leather,'M-10 2L-11 -23Q0 -26 10 -23L10 2Z') +
        line('M-9 -22Q0 -24 9 -22',cfg.lacesHex || (cfg.laces === 5 ? '#fff0d6' : '#b0875d'),cfg.laces === 5 ? 5 : 2),
        'boot-shaft')
      : ''
    return group('', dressedLeg + move(shoeX, footY, shaft + shoe, side && shaft ? 'footwear-profile' : ''), 'leg' + i)
  }
  const bag = bagArt(cfg, side, back)
  const waist = rect(side ? -18 : -25, 170, side ? 36 : 50, 20, 5, m.denim)
  const torso = move(
    0,
    dy,
    rect(-10, 109, 20, 23, 5, m.neck) +
      path(m.neck, 'M-10 110H10V123Q0 126 -10 123Z') +
      (skirt && (!dress || isolated)
        ? skirtArt(cfg.trousers, side, back, ride, walk ? 4 * s : 0, navy, m)
        : isolated ? group('', waist, 'waistband') : dress ? '' : waist) +
      outfit(cfg.top, side, back, m, ride) +
      (cfg.top === 6
        ? ''
        : path(m.neck, 'M-10 120H10V126Q0 133 -10 126Z') +
          path(mix(shade, skin, 0.18), 'M-10 120H10V123Q-3 126 -10 123Z')) +
      bag.front + islandTorsoAccessories(cfg, side, back) + neckwear(cfg, side, back),
    'torso',
  )
  const mantleStyle = islandMantles[cfg.top - islandTopStart]
  const mantle = mantleStyle
    ? move(0, dy, islandMantle(mantleStyle, side, m, ride, walk ? 5 * s : 0))
    : ''
  const scarf = scarfTrail(cfg, side, ride, walk ? 4 * s : 0)
  const scarfLayer = scarf ? move(0, dy, scarf) : ''
  const body = side
    ? leg(-1) + arm(-1) + leg(1) + torso + arm(1)
    : leg(-1) +
      leg(1) +
      (ride ? torso + arm(-1) + arm(1) : arm(-1) + arm(1) + torso)
  return group(
    'translate(128 0) scale(' + (dir === 'west' ? -1 : 1) + ' 1)',
    move(headX, headY, rotateHead(under)) + (bag.rear ? move(0, dy, bag.rear) : '') + (back ? body + mantle + scarfLayer : mantle + scarfLayer + body) + face,
    'avatar',
  )
}
const states = { idle: [48, 4.2], walk: [24, Math.PI / 4], riding: [1, 0] }
// Uma sequência compartilhada pelo estúdio e pelo exportador de arquivos.
// Um grupo por instante mantém as quatro vistas no mesmo passo.
function cycle(config, mode, directions = dirs) {
  const [count, duration] = states[mode]
  const frames = Array.from({ length: count }, (_, k) =>
    directions
      .map((d, i) => {
        const pose = draw(config, d, mode, k / count)
        return directions.length === 1 ? pose : move(i * 256, 0, pose)
      })
      .join(''),
  )
  if (count === 1) return { art: frames[0], frames }
  const art = frames
    .map((frame, k) => {
      const times = Array.from(new Set([0, k / count, (k + 1) / count, 1]))
      const values = times.map((t) => Number(t === k / count))
      return `<g opacity="${values[0]}"><animate attributeName="opacity" calcMode="discrete" dur="${duration}s" repeatCount="indefinite" keyTimes="${times.join(';')}" values="${values.join(';')}"/>${frame}</g>`
    })
    .join('\n')
  return { art, frames }
}
export {
  skins, colors, shirts, shorts, shoes,
  islandHairLooks, islandHairStart, islandColorStart,
  islandClothes, islandTopStart, islandHatColors, islandNeckColors, islandWaistColors, islandBadgeColors, islandWristColors,
  cycle,
  dirs,
  svg,
  move,
  slots,
  sideSkull,
  path,
  dot,
  rect,
  group,
  draw,
  fields,
  preset,
  states,
  presets,
}
