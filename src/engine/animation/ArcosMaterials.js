// Paletas e curvas das três vistas de docs/art/arcos/azul-piloto*.svg.
const ramps = {
  face: [
    'radialGradient',
    'cx=".51" cy=".57" r=".56"',
    ['#ffc589', '#febf82', '#febc7e', '#f7a267'],
  ],
  rim: [
    'linearGradient',
    'x1="0" y1="0" x2="0" y2="1"',
    ['#fda568', '#f6975d', '#f99153'],
  ],
  ear: [
    'radialGradient',
    'cx=".32" cy=".27" r=".85"',
    ['#ffcd96', '#ffb778', '#f6a065'],
  ],
  neck: [
    'linearGradient',
    'x1="0" y1="0" x2="0" y2="1"',
    ['#be562c', '#ed8547', '#fda764'],
  ],
  arm: [
    'linearGradient',
    'x1="0" y1="0" x2="0" y2="1"',
    ['#f59a64', '#ffbf84', '#ffc285', '#ffb773', '#f4995b'],
  ],
  palm: [
    'radialGradient',
    'cx=".50" cy=".44" r=".64"',
    ['#ffc889', '#ffc183', '#ffb877', '#f99a5c'],
  ],
  cheek: [
    'linearGradient',
    'x1="0" y1="0" x2="0" y2="1"',
    ['#ff7650', '#fc5939'],
  ],
  mouth: [
    'linearGradient',
    'x1="0" y1="0" x2="0" y2="1"',
    ['#471409', '#692315', '#85271a'],
  ],
  tongue: [
    'linearGradient',
    'x1="0" y1="0" x2="0" y2="1"',
    ['#ff7450', '#f75534'],
  ],
  white: [
    'radialGradient',
    'cx=".47" cy=".38" r=".66"',
    ['#fffef1', '#fff9e9', '#fbf0de'],
  ],
  iris: [
    'linearGradient',
    'x1="0" y1="0" x2="0" y2="1"',
    ['#4d220e', '#622d16', '#70371b'],
  ],
  hair: [
    'radialGradient',
    'cx=".49" cy=".37" r=".7"',
    ['#7b361a', '#6a2e16', '#51200f'],
  ],
  root: [
    'linearGradient',
    'x1="0" y1="0" x2="0" y2="1"',
    ['#903e1e', '#6b2e17', '#532111'],
  ],
  strand: [
    'linearGradient',
    'x1=".33" y1="0" x2=".5" y2="1"',
    ['#b3572d', '#9c4925', '#783217'],
  ],
  highlight: [
    'radialGradient',
    'cx=".42" cy=".38" r=".72"',
    ['#c06637', '#b6572b', '#a64823'],
  ],
  forelock: [
    'linearGradient',
    'x1="0" y1="0" x2="0" y2="1"',
    ['#a14a23', '#873b1b', '#662b14'],
  ],
  sleeve: [
    'radialGradient',
    'cx=".47" cy=".38" r=".66"',
    ['#1eb9a9', '#1bb1a0', '#14a99b', '#098a82'],
  ],
  cotton: [
    'radialGradient',
    'cx=".48" cy=".38" r=".69"',
    ['#1db4a4', '#1db1a1', '#21b1a1', '#19ac9d'],
  ],
  cloth: [
    'radialGradient',
    'cx=".42" cy=".75" r=".64"',
    ['#22b2a6', '#1da699', '#12988e'],
  ],
  hem: [
    'linearGradient',
    'x1="0" y1="0" x2="0" y2="1"',
    ['#2cbcae', '#54cfbd', '#68d2be'],
  ],
  rib: [
    'linearGradient',
    'x1="0" y1="0" x2="0" y2="1"',
    ['#117d77', '#299e90', '#4bbaaa'],
  ],
  denim: [
    'radialGradient',
    'cx=".46" cy=".62" r=".63"',
    ['#1b5966', '#164f5c', '#0e424e', '#08343d'],
  ],
  leather: [
    'radialGradient',
    'cx=".46" cy=".38" r=".65"',
    ['#934c28', '#894223', '#753317', '#552610'],
  ],
  sole: [
    'radialGradient',
    'cx=".43" cy=".14" r=".8"',
    ['#60331e', '#492515', '#381b0e'],
  ],
  welt: [
    'linearGradient',
    'x1="0" y1="0" x2="1" y2="0"',
    ['#a65524', '#dd843c', '#cb702e', '#9c4517'],
  ],
}
export function pilotLocks(m, side, back) {
  if (side)
    return `<path fill="${m.hair}" d="M128 239L126 231Q96 221 83 206L86 216C48 194 37 142 55 120L31 122Q48 83 85 72L52 50Q84 32 130 42L113 18Q165 15 197 49Q199 41 196 22Q233 40 229 72C253 78 260 109 242 130Q239 110 226 94Q215 120 186 132Q180 145 168 157L166 178L147 197L149 235Q137 233 128 239"/>
<path fill="${m.root}" d="M227 73Q266 87 242 130Q239 105 223 94Z"/>
<path fill="${m.strand}" d="M196 22Q230 39 229 72L195 52Q201 37 196 22"/>
<path fill="#7d3114" d="M196 22Q211 36 206 58L197 50Z" opacity="0.6"/>
<path fill="${m.strand}" d="M113 18C154 14 210 44 228 72L134 48Z"/>
<path fill="#783217" d="M113 18Q154 32 167 50L130 42Z" opacity="0.63"/>
<path fill="${m.root}" d="M52 50Q103 20 228 72L133 83Z"/>
<path fill="${m.strand}" d="M52 50Q88 27 195 52L228 72Q120 72 52 50"/>
<path fill="${m.root}" d="M32 122Q52 71 108 71L159 90Q101 119 32 122"/>
<path fill="${m.forelock}" d="M105 107Q133 65 228 72Q194 118 105 107"/>
<path fill="${m.strand}" d="M143 108Q162 72 228 72Q189 107 143 108"/>
<path fill="${m.root}" d="M165 108Q226 83 229 72Q218 127 157 141Q193 123 203 99Z" opacity="0.7"/>
<path fill="${m.highlight}" d="M103 49Q155 28 228 72Q170 73 103 49"/>
<path fill="${m.highlight}" d="M143 108C164 61 204 61 228 72Q214 88 192 87L147 86L156 95Z" opacity="0.48"/>`
  if (back)
    return `<path fill="${m.hair}" d="M139 233Q81 219 70 167L59 159Q49 135 65 114H50Q62 87 93 79Q79 48 114 22Q114 44 118 53Q143 14 195 18L179 43Q220 32 253 50Q239 57 226 70Q268 73 286 108L252 111Q274 136 252 161L246 165Q230 215 174 233V227L157 240L139 227Z"/>
<path fill="${m.root}" d="M50 114Q65 84 93 79L88 109Z"/>
<path fill="${m.root}" d="M226 70Q270 74 286 108L252 111Q273 136 251 159Q238 182 204 172L183 166Q140 159 128 136Q125 152 142 178Q99 155 103 85Z"/>
<path fill="${m.strand}" d="M94 80Q73 49 114 22L116 66Z"/>
<path fill="${m.strand}" d="M116 57C134 24 171 15 195 18Q177 41 174 55L115 76Z"/>
<path fill="${m.root}" d="M114 73Q100 111 128 136Q125 152 143 180C104 166 73 118 94 80Z"/>
<path fill="${m.forelock}" d="M115 73C164 38 232 40 253 50L225 70Q193 71 183 83L221 130Q136 122 115 73"/>
<path fill="${m.highlight}" d="M115 73Q195 20 253 50Q216 51 190 74Z"/>
<path fill="${m.strand}" d="M115 73C171 51 218 90 221 125Q130 115 115 73"/>
<path fill="#c56335" d="M115 73Q156 55 180 74Q202 86 213 101Q147 105 115 73" opacity="0.3"/>`
  return `<path fill="${m.hair}" d="M78 172Q70 154 63 157Q47 137 66 111Q53 108 38 109Q53 77 93 70Q77 57 61 50Q92 31 144 47L123 18Q170 14 202 54Q210 43 205 22Q244 44 225 79Q256 86 269 116L252 113Q274 131 254 159Q246 160 243 171L234 144Q210 122 196 94Q178 120 137 132Q141 116 149 104Q126 126 107 134L111 118Q82 146 78 172"/>
<path fill="${m.root}" d="M77 169Q66 148 89 123L127 92Q114 121 87 149Z"/>
<path fill="${m.root}" d="M201 78Q257 90 269 116Q247 109 230 119Q240 136 255 144Q245 145 240 158Q202 109 201 78"/>
<path fill="${m.strand}" d="M205 22Q242 45 225 79L200 76Q211 52 205 22"/>
<path fill="${m.dark}" d="M205 22Q219 55 201 75Q212 46 205 22"/>
<path fill="${m.strand}" d="M123 18Q172 13 202 54L205 72Q169 61 143 46Q132 28 123 18"/>
<path fill="${m.dark}" d="M123 18Q153 28 166 52L142 45Z" opacity="0.63"/>
<path fill="${m.strand}" d="M62 50C109 25 173 46 205 72Q143 61 95 75Q77 57 62 50"/>
<path fill="${m.root}" d="M62 50Q106 47 135 70L93 70Q77 57 62 50"/>
<path fill="${m.highlight}" d="M62 50Q124 23 205 72L162 63Q109 40 62 50"/>
<path fill="${m.root}" d="M38 109Q63 64 133 70Q105 93 92 111Q61 107 38 109"/>
<path fill="${m.base}" d="M39 107Q64 67 125 71Q80 79 39 107" opacity="0.45"/>
<path fill="${m.forelock}" d="M107 134Q109 83 205 72Q173 103 107 134"/>
<path fill="${m.strand}" d="M92 103C113 70 135 61 205 72Q161 102 92 103"/>
<path fill="${m.root}" d="M92 103Q106 82 160 83Q148 92 145 98Z"/>
<path fill="${m.forelock}" d="M137 132C148 87 178 78 205 72Q200 112 137 132"/>
<path fill="${m.strand}" d="M142 116Q161 71 205 72Q181 99 142 116"/>
<path fill="${m.dark}" d="M137 132Q173 115 198 87Q182 116 137 132" opacity="0.46"/>
<path fill="${m.highlight}" d="M115 77Q153 54 205 72Q164 85 115 77"/>
<path fill="${m.lit}" d="M119 76Q149 58 184 68Q136 71 119 76" opacity="0.43"/>`
}
export function pilotShirt(m, side) {
  if (side)
    return `<path fill="${m.cloth}" d="M115 351C125 309 130 275 141 253Q161 242 193 262Q207 285 216 351Q217 357 212 357Q161 361 118 356Q113 355 115 351"/>
<path fill="${m.cotton}" d="M147 256L193 262Q205 281 212 328Q175 310 147 256"/>
<path fill="${m.shadow}" d="M135 303C132 240 182 256 182 306L178 355H135Z" opacity="0.42"/>

<path fill="${m.shadow}" d="M141 255Q145 244 182 254L196 269Z" opacity="0.7"/>
<path fill="${m.rib}" d="M141 253Q141 245 150 247Q190 250 194 264Z"/>`
  return `<path fill="${m.cloth}" d="M105 350C110 327 117 295 115 261C128 245 190 245 207 260Q208 311 217 349Q217 354 211 354Q160 364 111 354Q105 353 105 350"/>
<path fill="${m.cotton}" d="M115 261Q152 243 207 261Q205 304 214 327C202 342 119 335 115 261"/>
<path fill="${m.shadow}" d="M107 345Q105 351 119 353Q161 360 215 350Q204 361 136 358Q100 356 107 345" opacity="0.24"/>
<path fill="${m.shadow}" d="M114 261Q149 234 208 261Q170 278 114 261" opacity="0.62"/>
<path fill="${m.rib}" d="M134 251Q160 244 189 251C184 275 136 272 134 251"/>`
}
export function pilotShoes(m, side) {
  if (side)
    return `<path fill="${m.sole}" d="M128 473Q127 479 130 486Q133 491 139 491H212Q224 490 223 473Z"/>
<path fill="${m.leather}" d="M130 475L130 458Q130 447 139 447L203 448Q222 448 221 466V475Z"/>
<path fill="#9c4b23" d="M147 448H201Q217 447 220 460Q183 469 147 448" opacity="0.44"/>
<path fill="${m.welt}" d="M129 472Q176 474 222 472L223 478H128Z"/>`
  return `<path fill="${m.sole}" d="M87 473Q88 470 91 470H156Q160 470 160 474V480Q159 490 150 491H97Q86 491 87 481Z"/>
<path fill="${m.leather}" d="M88 474L89 461Q89 448 102 447L146 448Q157 448 158 460L159 475Z"/>
<path fill="#ad6338" d="M91 457Q93 448 104 449H143C141 457 126 464 106 463Q95 462 91 457" opacity="0.22"/>
<path fill="#6a2f14" d="M89 468Q125 473 158 462V474H88Z" opacity="0.3"/>
<path fill="${m.welt}" d="M87 472Q123 473 159 472V478Q124 479 87 478Z"/>`
}
// Cada prancha recebe apenas as tintas usadas. A chave inclui os tons para
// distinguir personagens sem duplicar definições em cada quadro do ciclo.
const paints = new Map()
function paint(name, colors = ramps[name][2]) {
  const [kind, attrs] = ramps[name]
  const key = name + '-' + colors.map((c) => c.slice(1)).join('')
  if (!paints.has(key)) {
    const stops = colors
      .map(
        (c, i) =>
          `<stop offset="${(i / (colors.length - 1)).toFixed(3)}" stop-color="${c}"/>`,
      )
      .join('')
    paints.set(key, (id) => `<${kind} id="${id}" ${attrs}>${stops}</${kind}>`)
  }
  return 'url(#paint-' + key + ')'
}
export function resolveMaterials(art, prefix) {
  const defs = new Map()
  const body = art.replace(/url\(#paint-([a-zA-Z0-9-]+)\)/g, (_, key) => {
    if (!defs.has(key)) {
      const id = prefix + '-paint-' + defs.size
      defs.set(key, { id, xml: paints.get(key)(id) })
    }
    return 'url(#' + defs.get(key).id + ')'
  })
  if (!defs.size) return body
  return (
    '<defs>' +
    Array.from(defs.values(), (d) => d.xml).join('') +
    '</defs>' +
    body
  )
}
export function materials(
  cfg,
  skinColors,
  hairColors,
  shirtColors,
  pants,
  shoe,
  mix,
) {
  const [skin, shade] = skinColors
  const [dark, base, lit] = hairColors
  const [fabric, shadow, trim] = shirtColors
  const warm = (c, t) => mix(c, '#ffe3b6', t)
  const deep = (c, t) => mix(c, '#24121d', t)
  const tone = (index, name, ...colors) =>
    index === 0 ? paint(name) : paint(name, colors)
  return {
    face: tone(
      (cfg.skinHex || cfg.skin),
      'face',
      warm(skin, 0.18),
      skin,
      mix(skin, shade, 0.12),
      mix(skin, shade, 0.66),
    ),
    rim: tone((cfg.skinHex || cfg.skin), 'rim', mix(skin, shade, 0.6), shade, deep(shade, 0.08)),
    ear: tone((cfg.skinHex || cfg.skin), 'ear', warm(skin, 0.24), skin, mix(skin, shade, 0.7)),
    neck: tone(
      (cfg.skinHex || cfg.skin),
      'neck',
      deep(shade, 0.28),
      shade,
      mix(shade, skin, 0.5),
    ),
    arm: tone((cfg.skinHex || cfg.skin), 'arm', shade, skin, warm(skin, 0.1), skin, shade),
    palm: tone(
      (cfg.skinHex || cfg.skin),
      'palm',
      warm(skin, 0.17),
      skin,
      mix(skin, shade, 0.14),
      shade,
    ),
    hair: tone(
      (cfg.colorHex || cfg.color),
      'hair',
      mix(base, dark, 0.62),
      dark,
      deep(dark, 0.24),
    ),
    root: tone(
      (cfg.colorHex || cfg.color),
      'root',
      mix(base, dark, 0.32),
      dark,
      deep(dark, 0.21),
    ),
    strand: tone(
      (cfg.colorHex || cfg.color),
      'strand',
      mix(base, lit, 0.43),
      base,
      mix(dark, base, 0.33),
    ),
    highlight: tone((cfg.colorHex || cfg.color), 'highlight', lit, mix(lit, base, 0.41), base),
    forelock: tone((cfg.colorHex || cfg.color), 'forelock', base, mix(base, dark, 0.5), dark),
    sleeve: tone(
      (cfg.trimHex || cfg.topHex || cfg.top),
      'sleeve',
      warm(fabric, 0.13),
      fabric,
      mix(fabric, shadow, 0.23),
      shadow,
    ),
    cotton: tone(
      (cfg.trimHex || cfg.topHex || cfg.top),
      'cotton',
      warm(fabric, 0.13),
      warm(fabric, 0.04),
      fabric,
      mix(fabric, shadow, 0.15),
    ),
    cloth: tone((cfg.trimHex || cfg.topHex || cfg.top), 'cloth', fabric, mix(shadow, fabric, 0.56), shadow),
    hem: tone((cfg.trimHex || cfg.topHex || cfg.top), 'hem', mix(shadow, trim, 0.48), trim, warm(trim, 0.1)),
    rib: tone((cfg.trimHex || cfg.topHex || cfg.top), 'rib', shadow, mix(trim, shadow, 0.48), trim),
    denim: tone(
      (cfg.bottomHex || cfg.bottom),
      'denim',
      warm(pants, 0.1),
      pants,
      deep(pants, 0.14),
      deep(pants, 0.34),
    ),
    leather: tone(
      (cfg.shoeHex || cfg.shoe),
      'leather',
      warm(shoe, 0.2),
      shoe,
      deep(shoe, 0.12),
      deep(shoe, 0.39),
    ),
    sole: tone(
      (cfg.shoeHex || cfg.shoe),
      'sole',
      deep(shoe, 0.33),
      deep(shoe, 0.58),
      deep(shoe, 0.74),
    ),
    welt: tone(
      (cfg.shoeHex || cfg.shoe),
      'welt',
      deep(shoe, 0.06),
      warm(shoe, 0.48),
      warm(shoe, 0.22),
      deep(shoe, 0.23),
    ),
    white: paint('white'),
    iris: cfg.eyesHex ? paint('iris', [deep(cfg.eyesHex, .45), cfg.eyesHex, warm(cfg.eyesHex, .16)]) : paint('iris'),
    cheek: paint('cheek'),
    mouth: paint('mouth'),
    tongue: paint('tongue'),
    dark,
    base,
    lit,
    shadow,
  }
}
