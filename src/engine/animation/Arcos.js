import {
  materials,
  resolveMaterials,
  pilotLocks,
  pilotShoes,
  pilotShirt,
} from './ArcosMaterials.js'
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
const colors = [
  ['#602a17', '#9c441c', '#c46026'],
  ['#59202e', '#862e3a', '#af4450'],
  ['#2c1713', '#40221c', '#553129'],
  ['#863516', '#c3531c', '#eb782a'],
  ['#211b35', '#362e50', '#494168'],
  ['#783013', '#a94216', '#ca5a20'],
  ['#45231c', '#57332c', '#734339'],
  ['#281327', '#401f39', '#572943'],
]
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
  ],
  eyes: [
    'Olhos', 'Redondos', 'Semicerrados', 'Arcos', 'Amendoados',
    'Cílios', 'Rímel gótico', 'Brilho de estrela', 'Ovais',
    'Redondos miúdos', 'Redondos surpresos', 'Íris grandes',
    'Brilho duplo', 'Redondos com cílios',
  ],
  nose: ['Nariz', 'Arco', 'Botão'],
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
function hairParts(style, palette, side, back, shade, skin, m, isolated) {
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
  const nose = cfg.nose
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
      const outline = '#6f3933'
      const fangs = cfg.mouth === 5
        ? path(outline, 'M-2.8 .25Q0 .75 2.8 .25L.7 7Q0 8.4 -.7 7Z') +
          path(enamel, 'M-1.9 .55Q0 .9 1.9 .55L0 6.8Z')
        : pair((i) => mirror(i,
          path(outline, 'M2.6 .25Q5 -.4 7.4 -1.4L5.85 6.25Q5.15 7.6 4.55 6.3Z') +
          path(enamel, 'M3.5 .25Q5.1 -.25 6.5 -.85L5.2 6.05Z')))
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
  const shape = cfg.glasses === 3 ? 'ellipse rx="14" ry="10"' : cfg.glasses === 2 ? 'rect x="-14" y="-12" width="28" height="24" rx="6"' : 'circle r="14"'
  const rim = `<${shape} fill="${cfg.lensHex || 'none'}" fill-opacity="${cfg.opacity || 0}" stroke="${frame}" stroke-width="2.2"/>`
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

function hatArt(cfg, side, back) {
  if (!cfg.hat) return ''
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
  const height = [-46, -42, -47, -46, -48, -47, -41, -45][cfg.hair]
  return move(position, height, group('rotate(-12)',
    path(shade, 'M-28 9Q-39 1 -26 -9Q0 -20 23 -8Q38 1 24 11Q0 17 -28 9Z') +
    path(color, 'M-28 6Q-36 -2 -23 -9Q-1 -17 20 -8Q31 -4 28 4Q5 14 -28 6Z') +
    path(light, 'M-24 -7Q2 -18 24 -6Q17 -2 4 -4Q-11 -7 -24 -7Z') +
    line('M-21 10Q4 17 22 10', shade, 3) +
    line('M0 -13l2 -4', shade, 2.8)), 'beret')
}

function neckwear(cfg, side, back) {
  if (!cfg.neckwear) return ''
  const color = cfg.neckwearHex || (cfg.neckwear === 3 ? '#403242' : '#d08648')
  const shade = mix(color, '#402333', .42)
  const light = mix(color, '#ffe4b0', .31)
  const x = side ? 11 : 0
  if (cfg.neckwear === 3) {
    return move(x, 124, group('',
      path(shade, 'M-13 -3Q0 1 13 -3V4Q0 9 -13 4Z') +
      line('M-11 0Q0 5 11 0', color, 3) +
      [-8, 0, 8].map(x => dot(x, x === 0 ? 4 : 2.5, 1.6, '#f3d8aa')).join('')), 'stud-collar')
  }
  return move(x, 124, group('',
    path(color, 'M-14 -2Q0 3 14 -2L13 7Q0 12 -14 6Z') +
    path(light, 'M-13 -1Q0 3 13 -1L12 2Q0 6 -13 3Z') +
    (back ? '' : cfg.neckwear === 1
      ? path(shade, 'M-8 6Q3 3 10 6L8 20L1 26L-7 17Z') +
        path(color, 'M-7 7Q3 4 9 7L5 18L1 22Z')
      : path(shade, 'M0 8Q-14 0 -15 5L-14 17Q-7 18 0 12Q7 18 14 17L15 5Q14 0 0 8Z') +
        path(light, 'M-13 6Q-8 4 -3 9Q-8 10 -13 8ZM13 6Q8 4 3 9Q8 10 13 8Z') +
        rect(-3, 6, 6, 8, 2, color)), 'neckwear'))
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

function outfit(top, side, back, m, ride) {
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
      sleeve(cfg.top, m, length) +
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
    const shoe = side
      ? group(`rotate(${pitch})`, profileFootwear(cfg, m), 'ankle')
      : footwear(cfg, back, m) || group(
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
      move(kneeX, kneeY, line('M-9 0Q0 3 9 0', mix(navy, '#fff5da', .3), 3))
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
    return group('', dressedLeg + move(shoeX, footY, shoe), 'leg' + i)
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
      bag.front + neckwear(cfg, side, back),
    'torso',
  )
  const body = side
    ? leg(-1) + arm(-1) + leg(1) + torso + arm(1)
    : leg(-1) +
      leg(1) +
      (ride ? torso + arm(-1) + arm(1) : arm(-1) + arm(1) + torso)
  return group(
    'translate(128 0) scale(' + (dir === 'west' ? -1 : 1) + ' 1)',
    move(headX, headY, rotateHead(under)) + (bag.rear ? move(0, dy, bag.rear) : '') + body + face,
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
