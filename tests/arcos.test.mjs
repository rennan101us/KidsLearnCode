import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  draw,
  svg,
  cycle,
  dirs,
  fields,
  presets,
  preset,
  states,
} from '../src/engine/animation/Arcos.js'

test('Arcos: catálogo e configurações exportadas correspondem à base modular', () => {
  const out = JSON.parse(
    readFileSync(
      new URL('../assets/characters/arcos/modelos.json', import.meta.url),
    ),
  )
  assert.deepEqual(
    out,
    presets.map((_, i) => preset(i)),
  )
  assert.equal(out.length, 8)
  for (const cfg of out)
    for (const [key, options] of Object.entries(fields))
      assert.ok(options[cfg[key] + 1])
})
test('Arcos: quatro direções, poses e camadas', () => {
  for (const i of presets.keys())
    for (const dir of dirs)
      for (const [state, [count]] of Object.entries(states)) {
        for (let k = 0; k < count; k++) {
          const body = draw(i, dir, state, k / count)
          assert.doesNotMatch(body, /NaN|undefined|Infinity/)
          for (const part of [
            'head',
            'top',
            'torso',
            'arm1',
            'arm-1',
            'leg1',
            'leg-1',
            'hair-top',
            'hair-back',
          ])
            assert.ok(body.includes('data-part="' + part + '"'), part)
          assert.equal(body.includes('data-part="eye"'), dir !== 'north')
          assert.equal(
            body.includes('data-part="glasses"'),
            i === 3 && dir !== 'north',
          )
        }
      }
})
test('Arcos: cabelos e roupas independentes, espelhamento e ciclos', () => {
  for (let hair = 0; hair < 8; hair++)
    for (let top = 0; top < 8; top++) {
      const cfg = { ...preset(3), hair, top }
      for (const state of Object.keys(states)) {
        const east = draw(cfg, 'east', state, 0)
        assert.equal(
          east.replace('scale(1 1)', 'scale(-1 1)'),
          draw(cfg, 'west', state, 0),
        )
        assert.equal(
          east === draw(cfg, 'east', state, 0.125),
          state === 'riding',
        )
      }
    }
})

test('Arcos: SVGs editáveis com camadas únicas e gradientes locais', () => {
  for (const name of ['azul', 'amarelo', '01', '02', '03', '04', '05', '06']) {
    const art = readFileSync(
      new URL(
        '../assets/characters/arcos/modelos/' + name + '.svg',
        import.meta.url,
      ),
      'utf8',
    )
    const ids = Array.from(art.matchAll(/ id="([^"]+)"/g), (match) => match[1])
    assert.equal(new Set(ids).size, ids.length)
    for (const part of ['hair-top', 'sleeve', 'top', 'shoe', 'avatar'])
      assert.ok(ids.some((id) => id.startsWith('arcos-' + part + '-')))
    checkPaint(art)
  }
})

function checkPaint(art) {
  assert.match(art, /<linearGradient /)
  assert.match(art, /<radialGradient /)
  assert.doesNotMatch(
    art,
    /<(image|filter|script)\b|NaN|undefined|url\(#paint-/,
  )
  const ids = new Set([...art.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]))
  for (const [, id] of art.matchAll(/url\(#([^)]+)\)/g))
    assert.ok(ids.has(id), id)
}

test('Arcos: ciclos reutilizam gradientes e mantêm as quatro vistas', () => {
  const cfg = { ...preset(4), color: 3, top: 6, glasses: 1 }
  for (const state of Object.keys(states)) {
    const { art, frames } = cycle(cfg, state)
    assert.equal(frames.length, states[state][0])
    const sheet = svg(art, 1024, 256, 'ciclo')
    checkPaint(sheet)
    assert.equal(sheet.match(/data-part="avatar"/g).length, frames.length * 4)
    assert.equal(
      sheet.match(/<animate /g)?.length || 0,
      frames.length === 1 ? 0 : frames.length,
    )
    assert.equal(
      sheet.match(/Gradient id=/g).length,
      svg(frames[0]).match(/Gradient id=/g).length,
    )
  }
})

test('Arcos: as mechas longas aparecem atrás do tronco e as paletas podem ser trocadas', () => {
  const art = draw(preset(4), 'south', 'idle')
  assert.match(art, /data-part="hair-back"><path/)
  for (const hair of presets.keys()) {
    const config = { ...preset(0), hair, color: hair, skin: hair, top: hair }
    const original = svg(draw(config, 'east', 'idle'))
    const changed = svg(
      draw({ ...config, color: (hair + 1) % 8 }, 'east', 'idle'),
    )
    checkPaint(original)
    checkPaint(changed)
    assert.notEqual(original, changed)
    assert.deepEqual(
      original.match(/ d="[^"]+"/g),
      changed.match(/ d="[^"]+"/g),
    )
  }
})

import { playerLook, randomLook } from '../src/engine/animation/ArcosPlayer.js'

test('Arcos preserva modelos e escolhas ao reabrir o criador', () => {
  for (const i of presets.keys()) {
    const cfg = playerLook(preset(i))
    for (const dir of dirs) assert.equal(draw(cfg, dir, 'idle'), draw(i, dir, 'idle'))
  }
  const cfg = playerLook({ ...randomLook(), trousers: 1, laces: 1, glasses: 2,
    colorHex: '#51b1b2', skinHex: '#613123', lensHex: '#654942', opacity: .45 })
  assert.deepEqual(playerLook(JSON.parse(JSON.stringify(cfg))), cfg)
  for (const dir of dirs) for (const pose of Object.keys(states)) {
    assert.doesNotMatch(svg(draw(cfg, dir, pose)), /undefined|NaN/)
  }
})

test('Arcos filtra opções inválidas e cores recebidas de outros jogadores', () => {
  const cfg = playerLook({hair: 99, mouth: -1, glasses: 1, glassesHex: '" onload="x', opacity: 2})
  assert.equal(cfg.hair, 0)
  assert.equal(cfg.mouth, 0)
  assert.equal(cfg.opacity, 1)
  assert.doesNotMatch(svg(draw(cfg, 'south', 'idle')), /onload/)
})

test('Arcos combina peças novas sem alterar o visual dos avatares já salvos', () => {
  const original = playerLook({ hair: 4, top: 3 })
  assert.deepEqual([original.hat, original.neckwear, original.bag], [0, 0, 0])
  assert.doesNotMatch(draw(original, 'north', 'idle'), /data-part="(?:beret|neckwear|backpack)"/)

  const outfit = playerLook({ hair: 4, top: 8, trousers: 2, laces: 2,
    hat: 1, neckwear: 2, bag: 1, glasses: 3, hatHex: '#ba592f', bagHex: '#365a7b' })
  assert.deepEqual(playerLook(JSON.parse(JSON.stringify(outfit))), outfit)
  for (const dir of dirs) {
    for (const pose of Object.keys(states)) {
      const art = svg(draw(outfit, dir, pose, .25))
      for (const part of ['canvas-jacket', 'trail-boot', 'beret', 'neckwear', 'backpack']) {
        assert.ok(art.includes(`data-part="${part}"`), `${dir} ${pose} ${part}`)
      }
      assert.doesNotMatch(art, /undefined|NaN/)
    }
  }
})

test('Arcos avança o pé suspenso e recua o pé de apoio ao andar de perfil', () => {
  function footAt(dir, time, leg) {
    const art = draw(0, dir, 'walk', time)
    const facing = art.match(/scale\((-?1) 1\)/)[1]
    const point = art.match(new RegExp(
      `data-part="leg${leg}"><path d="M[^L]+L[^L]+L(-?[\\d.]+) ([\\d.]+)"`,
    ))
    assert.ok(point, `Pé da perna ${leg} em ${dir}`)
    return { x: Number(point[1]) * Number(facing), y: Number(point[2]) }
  }

  for (const [dir, forward] of [['east', 1], ['west', -1]]) {
    for (const [swing, start, end] of [[-1, .125, .375], [1, .625, .875]]) {
      const lifted = footAt(dir, start, swing)
      const planted = footAt(dir, start, -swing)
      const liftedEnd = footAt(dir, end, swing)
      const plantedEnd = footAt(dir, end, -swing)
      assert.ok(lifted.y < planted.y)
      assert.ok(liftedEnd.y < plantedEnd.y)
      assert.ok((liftedEnd.x - lifted.x) * forward > 0)
      assert.ok((plantedEnd.x - planted.x) * forward < 0)
    }
  }
})

import { playerFields } from '../src/engine/animation/ArcosPlayer.js'
import { ARCOS_CLOTHING_FIELDS, isWardrobeOptionAvailable, restrictWardrobe, starterWardrobe, randomOwnedLook, WARDROBE_VERSION } from '../src/engine/animation/ArcosWardrobe.js'
import { CromosShopModal, SHOP_CATALOG } from '../src/ui/CromosShopModal.js'

test('Cromos vende todos os modelos atuais e o jogador só usa as peças iniciais ou compradas', () => {
  const game = { storyManager: { storyHero: 'misty' }, blocklySystem: { playerGold: 500, playerXP: 0, completedLessons: new Set() } }
  const shop = new CromosShopModal(game)
  assert.equal(shop.getOwnedClothes().size, 4)
  for (const key of ARCOS_CLOTHING_FIELDS) {
    for (let i = 0; i < playerFields[key].length - 1; i++) {
      if (i === 0 && !['top', 'trousers', 'laces'].includes(key)) continue
      assert.ok(SHOP_CATALOG.outfits.some(item => item.id === `arcos_${key}_${i}`))
    }
  }
  const restricted = restrictWardrobe({ top: 20, trousers: 4, laces: 6, hat: 2, glasses: 4 }, shop.getOwnedClothes(), 'misty')
  assert.equal(restricted.top, starterWardrobe('misty').top)
  assert.equal(restricted.trousers, 0)
  assert.equal(restricted.laces, 0)
  assert.equal(restricted.hat, 0)
  assert.equal(restricted.glasses, 1)
  const purchased = shop.buyOrEquipOutfit('arcos_hat_1')
  assert.equal(purchased.success, true)
  assert.equal(game.blocklySystem.playerGold, 500 - purchased.price)
  assert.equal(isWardrobeOptionAvailable('hat', 1, shop.getOwnedClothes()), true)
  for (let i = 0; i < 30; i++) {
    const look = randomOwnedLook(randomLook(), shop.getOwnedClothes(), 'misty')
    for (const key of ARCOS_CLOTHING_FIELDS) assert.equal(isWardrobeOptionAvailable(key, look[key], shop.getOwnedClothes()), true)
  }
  const saved = shop.exportState()
  const restored = new CromosShopModal(game)
  restored.importState(saved, WARDROBE_VERSION)
  assert.ok(restored.getOwnedClothes().has('arcos_hat_1'))
  restored.importState(['arcos_top_0', 'arcos_top_39', 'arcos_laces_1', 'arcos_top_5'], 1)
  assert.equal(restored.getOwnedClothes().has('arcos_top_39'), false)
  assert.equal(restored.getOwnedClothes().has('arcos_top_5'), true)
})
