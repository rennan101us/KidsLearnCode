import { mkdirSync } from 'node:fs'
// Run with node scripts/build-arcos.mjs. Coordinates relative to the centre line.
import { writeFileSync, readFileSync } from 'node:fs'
const root = new URL('../assets/characters/arcos/', import.meta.url)
mkdirSync(new URL('strips/', root), { recursive: true })
const write = (name, data) => writeFileSync(new URL(name, root), data + '\n')
import {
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
  preset,
  states,
  presets,
} from '../src/engine/animation/Arcos.js'
const variants = ['azul', 'amarelo']
const round = (str) =>
  str.replace(/-?\d+\.\d{4,}/g, (n) => String(+Number(n).toFixed(2)))
let sheet = ''
for (const [v, name] of variants.entries()) {
  for (const [j, dir] of dirs.entries()) {
    sheet += move(j * 256, v * 256, draw(v, dir, 'idle'))
    for (const state of Object.keys(states)) {
      const { art, frames } = cycle(v, state, [dir])
      if (frames.length > 1) {
        const strip = frames.map((frame, k) => move(256 * k, 0, frame)).join('')
        write(
          `strips/${name}-${state}-${dir}.svg`,
          svg(round(strip), 256 * frames.length),
        )
      }
      write(`${name}-${state}-${dir}.svg`, svg(art))
    }
  }
}
write('turnaround.svg', svg(sheet, 1024, 512))
const dragon = (layer) =>
  readFileSync(
    new URL(
      '../../Dragon/dragon_land_forest/flying_side_layers/' + layer + '_1.svg',
      root,
    ),
    'utf8',
  )
    .replace(/^.*?<svg[^>]*>/s, '')
    .replace('</svg>', '')
write(
  'forest.svg',
  svg(
    dragon('back') +
      group('translate(106 77) scale(.84)', draw(0, 'east', 'riding')) +
      dragon('front'),
    440,
    440,
  ),
)
const cards = Object.keys(states)
  .map(
    (state, i) =>
      `<section><h2>${['Repouso', 'Caminhada', 'Montaria'][i]}</h2><div>${dirs.map((d) => `<img alt="${state} ${d}" src="azul-${state}-${d}.svg">`).join('')}</div></section>`,
  )
  .join('')
write(
  'index.html',
  `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Arcos · Estudo de movimento</title>
<style>body{max-width:900px;margin:32px auto;padding:0 4%;background:#fbf6e8;color:#164749;font:16px system-ui}h1{font-size:30px}h2{font-size:18px}section{background:#fffdf7;padding:14px 3%;border-radius:24px;margin:16px 0}div{display:grid;grid-template-columns:repeat(4,1fr);text-align:center}img{width:100%}button{border:none;background:#145655;color:white;padding:12px 20px;border-radius:24px;font:inherit;cursor:pointer}aside img{max-width:440px;display:block;margin:auto}</style>
<h1>Arcos · Estudo de movimento</h1><p><a href="studio.html">Personalizar os oito modelos</a></p><button>Trocar protagonista</button><p></p><div><b>Frente</b><b>Direita</b><b>Costas</b><b>Esquerda</b></div>${cards}<aside><h2>Encaixe na sela · Forest</h2><img src="forest.svg" alt="Protagonista de azul montado"></aside>
<script>document.querySelector('button').onclick=()=>document.querySelectorAll('section img').forEach(img=>img.src=img.src.replace(/(azul|amarelo)-/,(_,a)=>a==='azul'?'amarelo-':'azul-'))</script></html>`,
)

const guide = Object.entries(slots)
  .map(([name, [x, y, w, h]]) =>
    move(
      x,
      y,
      rect(-w / 2, -h / 2, w, h, 1, '#008b8840') + dot(0, 0, 0.6, '#124b49'),
      name,
    ),
  )
  .join('')
write(
  'profile-guide.svg',
  svg(
    group(
      'translate(384 384) scale(5)',
      path('#ffdbb7', sideSkull) +
        guide +
        '<path d="M-65 0H60M0 -63V48" stroke="#724b38" stroke-width=".25" stroke-dasharray="1 1"/>',
    ),
    768,
    640,
  ),
)
const lineup = presets
  .map((_, i) =>
    dirs.map((d, j) => move(256 * j, 256 * i, draw(i, d, 'idle'))).join(''),
  )
  .join('')
write('catalogo.svg', svg(round(lineup), 1024, 2048))
const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8')
write(
  'studio.html',
  read('./arcos-studio.html').replace(
    '/* SOURCE */',
    () =>
      read('../src/engine/animation/ArcosMaterials.js') +
      '\n' +
      read('../src/engine/animation/Arcos.js').replace(
        /^import[^;]*?from ['"]\.\/ArcosMaterials\.js['"];?/,
        '',
      ),
  ),
)
write(
  'modelos.json',
  JSON.stringify(
    presets.map((_, i) => preset(i)),
    null,
    2,
  ),
)
mkdirSync(new URL('modelos/', root), { recursive: true })
for (const [i, name] of [
  'azul',
  'amarelo',
  '01',
  '02',
  '03',
  '04',
  '05',
  '06',
].entries()) {
  const views = dirs.map((dir, j) => move(j * 256, 0, draw(i, dir, 'idle')))
  write('modelos/' + name + '.svg', svg(round(views.join('')), 1024, 256))
}
