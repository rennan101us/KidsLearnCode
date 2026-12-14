export const NPC_ARTWORKS = {
  bambu: {
    url: new URL('../../../assets/characters/npcs/bambu.svg', import.meta.url),
    width: 240, top: 9, ground: 418,
    cycleDistance: 44, stride: 59, lift: 24, bounce: 3.2,
    armSwing: 0.33, frontalSwing: 0.09, lateralSway: 2.6, lean: 0.032,
    feet: { frontal: [[153, 289], [87, 288]], profile: [[138, 289], [121, 288]] },
    shoulders: { frontal: [[173, 216], [68, 216]], profile: [[134, 216], [115, 216]] },
    sole: { frontal: 28, profile: 38 },
    waist: 265, neck: 187, blinkTop: 97, blinkHeight: 58, lipY: 159
  },
  brutus: {
    url: new URL('../../../assets/characters/npcs/brutus.svg', import.meta.url),
    width: 250, top: 8, ground: 427,
    cycleDistance: 50, stride: 65, lift: 20, bounce: 2.5,
    armSwing: 0.27, frontalSwing: 0.07, lateralSway: 3.2, lean: 0.022,
    feet: { frontal: [[165, 308], [86, 308]], profile: [[146, 308], [126, 308]] },
    shoulders: { frontal: [[177, 198], [74, 198]], profile: [[145, 201], [124, 201]] },
    sole: { frontal: 33, profile: 40 },
    waist: 262, neck: 174, blinkTop: 103, blinkHeight: 39, lipY: 153,
    armsBehindBody: true
  },
  flora: {
    url: new URL('../../../assets/characters/npcs/flora.svg', import.meta.url),
    width: 280, top: 7, ground: 421,
    cycleDistance: 41, stride: 54, lift: 25, bounce: 3.6,
    armSwing: 0.32, frontalSwing: 0.095, lateralSway: 2.9, lean: 0.027,
    feet: { frontal: [[166, 329], [114, 329]], profile: [[150, 325], [132, 325]] },
    shoulders: { frontal: [[181, 235], [105, 235]], profile: [[160, 235], [139, 233]] },
    sole: { frontal: 24, profile: 36 },
    waist: 264, neck: 186, blinkTop: 119, blinkHeight: 41, lipY: 167,
    armsBehindBody: true,
    capePivotY: 204,
    hairPivots: [[104, 82], [102, 87], [154, 116], [102, 87]]
  }
};
const HEIGHT = 432;
const DIRECTIONS = { south: 0, east: 1, north: 2, west: 3 };
const SVG_DIRECTIONS = ['sul', 'leste', 'norte', 'oeste'];
const LAYERS = [
  'braco-atras', 'perna-atras', 'perna-frente', 'corpo', 'braco-frente',
  'cabeca', 'piscada', 'boca-fechada', 'boca-aberta'
];
const CAPE_LAYER = LAYERS.length;
const BACK_HAIR_LAYER = CAPE_LAYER + 1;
const BLINK_DURATION = 0.16;
const TWO_PI = 2 * Math.PI;
const STANCE = 0.59;

function getStep(cycle) {
  if (cycle < STANCE) return { reach: 1 - 2 * cycle / STANCE, lift: 0 };
  const swing = (cycle - STANCE) / (1 - STANCE);
  return {
    reach: -Math.cos(Math.PI * swing),
    lift: Math.sin(Math.PI * swing) ** 1.3
  };
}

const atlasCache = new Map();

async function loadAtlas({ url, width, capePivotY, hairPivots }) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url.pathname}: HTTP ${response.status}`);

  const source = await response.text();
  const svg = new DOMParser().parseFromString(source, 'image/svg+xml').documentElement;
  const defs = svg.querySelector('defs');
  if (!defs) throw new Error(`${url.pathname}: camadas ausentes`);

  // Reaproveita as camadas do SVG editável numa única textura para o Canvas.
  const layers = [...LAYERS];
  if (capePivotY || hairPivots) layers.push('capa', 'cabelo-atras');
  const sheetWidth = width * layers.length;
  const sheetHeight = HEIGHT * SVG_DIRECTIONS.length;
  const cells = SVG_DIRECTIONS.map((direction, row) =>
    layers.map((layer, column) => {
      const id = `${direction}-${layer}`;
      if (!defs.querySelector(`[id="${id}"]`)) return '';
      return `<use href="#${id}" x="${column * width}" y="${row * HEIGHT}"/>`;
    }).join('')
  ).join('');
  const markup = `<svg xmlns="http://www.w3.org/2000/svg" width="${sheetWidth}" height="${sheetHeight}" viewBox="0 0 ${sheetWidth} ${sheetHeight}">${defs.outerHTML}${cells}</svg>`;
  const atlasUrl = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml' }));
  try {
    const image = new Image();
    image.src = atlasUrl;
    await image.decode();
    // Rasteriza uma vez. drawImage passa a copiar os recortes da textura.
    const canvas = document.createElement('canvas');
    canvas.width = sheetWidth;
    canvas.height = sheetHeight;
    canvas.getContext('2d').drawImage(image, 0, 0);
    return canvas;
  } finally {
    URL.revokeObjectURL(atlasUrl);
  }
}

export class NpcArtworkRenderer {
  constructor(artwork) {
    this.artwork = artwork;
    this.nextBlink = null;
  }

  getBlink(now) {
    if (this.nextBlink === null || now >= this.nextBlink + BLINK_DURATION) {
      this.nextBlink = now + 2 + Math.random() * 4;
    }
    const elapsed = now - this.nextBlink;
    if (elapsed < 0) return 0;

    const close = elapsed / 0.065;
    const open = (BLINK_DURATION - elapsed) / 0.075;
    return Math.min(1, close, open);
  }

  drawLayer(ctx, row, column) {
    const { width } = this.artwork;
    ctx.drawImage(this.atlas, column * width, row * HEIGHT, width, HEIGHT, 0, 0, width, HEIGHT);
  }

  drawPart(ctx, row, column, x, y, angle, shiftX = 0, shiftY = 0) {
    ctx.save();
    ctx.translate(x + shiftX, y + shiftY);
    ctx.rotate(angle);
    ctx.translate(-x, -y);
    this.drawLayer(ctx, row, column);
    ctx.restore();
  }

  drawLeg(ctx, row, column, x, y, step, stride, soleHalfWidth, weight, shiftX, shiftY) {
    const length = this.artwork.ground - y;
    const angle = -Math.asin(step.reach * stride * weight / length);
    const height = length - step.lift * this.artwork.lift * weight - shiftY;
    const soleContact = length * Math.cos(angle) + soleHalfWidth * Math.abs(Math.sin(angle));
    ctx.save();
    ctx.translate(x + shiftX, y + shiftY);
    // Compensa o arco da perna para manter a bota de apoio na altura do chão.
    ctx.scale(1, height / soleContact);
    ctx.rotate(angle);
    ctx.translate(-x, -y);
    this.drawLayer(ctx, row, column);
    ctx.restore();
  }

  render(ctx, x, y, direction, state, time, scale, animation) {
    const art = this.artwork;
    const width = art.width;
    const centerX = width / 2;
    if (!this.atlas) {
      if (!atlasCache.has(art) && typeof document !== 'undefined') {
        const entry = {};
        atlasCache.set(art, entry);
        loadAtlas(art).then(sheet => { entry.sheet = sheet; }).catch(error => {
          console.warn('Não foi possível carregar o SVG do NPC.', error);
        });
      }
      this.atlas = atlasCache.get(art)?.sheet;
      if (!this.atlas) return false;
    }

    const row = DIRECTIONS[direction] ?? DIRECTIONS.south;
    const profile = row === DIRECTIONS.east || row === DIRECTIONS.west;
    const mirror = row === DIRECTIONS.west ? -1 : 1;
    const view = profile ? 'profile' : 'frontal';
    const [[farHipX, farHipY], [nearHipX, nearHipY]] = art.feet[view];
    const [[farArmX, farArmY], [nearArmX, nearArmY]] = art.shoulders[view];
    const pivotX = pivot => centerX + (pivot - centerX) * mirror;
    const walking = state === 'walk' || state === 'run';
    const weight = animation?.walkWeight ?? (walking ? 1 : 0);
    const cycle = animation?.walkCycle ?? (time * (state === 'run' ? 2.1 : 1.55)) % 1;
    const angle = cycle * TWO_PI;
    const push = Math.sin(angle);
    const armSwing = Math.cos(angle - 0.27) * weight;
    const settle = Math.sin(time * 2.7) * (1 - weight);
    const hipY = -art.bounce * (1 - Math.cos(2 * (angle - 0.35))) * weight;
    const hipX = profile ? 0 : push * weight * art.lateralSway;
    const bodyY = hipY + settle * 0.75;
    const bodyTilt = weight * (profile ? (art.lean + push * 0.012) * mirror : push * 0.035);
    const size = scale * 265 / (art.ground - art.top);
    const blink = this.getBlink(performance.now() / 1000);
    const mouth = animation?.mouth ?? 0;

    ctx.save();
    ctx.translate(x, y + 265 * scale);
    ctx.scale(size, size);
    ctx.translate(-centerX, -art.ground);

    const capeAngle = -Math.sin(angle - 0.5) * 0.047 * weight * mirror;
    if (art.capePivotY && row !== DIRECTIONS.north) {
      this.drawPart(ctx, row, CAPE_LAYER, centerX, art.capePivotY, bodyTilt + capeAngle, hipX, bodyY);
    }

    const armTurn = armSwing * (profile ? art.armSwing * mirror : art.frontalSwing);
    const armLift = profile ? 0 : armSwing * 2.2;
    this.drawPart(ctx, row, 0, pivotX(farArmX), farArmY, bodyTilt - armTurn, hipX, bodyY - armLift);
    const stride = profile ? art.stride * mirror : 4;
    const soleHalfWidth = art.sole[view];
    this.drawLeg(ctx, row, 1, pivotX(farHipX), farHipY, getStep((cycle + 0.5) % 1), stride, soleHalfWidth, weight, hipX, hipY);
    this.drawLeg(ctx, row, 2, pivotX(nearHipX), nearHipY, getStep(cycle), profile ? stride : -stride, soleHalfWidth, weight, hipX, hipY);
    const sleeveBehindBody = art.armsBehindBody && !profile;
    if (!sleeveBehindBody) this.drawPart(ctx, row, 3, centerX, art.waist, bodyTilt, hipX, bodyY);
    this.drawPart(ctx, row, 4, pivotX(nearArmX), nearArmY, bodyTilt + armTurn, hipX, bodyY + armLift);
    if (sleeveBehindBody) this.drawPart(ctx, row, 3, centerX, art.waist, bodyTilt, hipX, bodyY);
    if (art.capePivotY && row === DIRECTIONS.north) {
      this.drawPart(ctx, row, CAPE_LAYER, centerX, art.capePivotY, bodyTilt + capeAngle, hipX, bodyY);
    }

    ctx.save();
    ctx.translate(centerX + hipX + bodyTilt * 48, art.neck + bodyY - settle * 0.5);
    ctx.rotate(bodyTilt * 0.3 - push * weight * 0.014);
    ctx.translate(-centerX, -art.neck);
    if (art.hairPivots) {
      const [hairX, hairY] = art.hairPivots[row];
      const sway = -Math.sin(angle - 0.75) * 0.055 * weight * mirror;
      this.drawPart(ctx, row, BACK_HAIR_LAYER, pivotX(hairX), hairY, sway);
    }
    this.drawLayer(ctx, row, 5);

    if (row !== DIRECTIONS.north) {
      if (blink > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, art.blinkTop, width, art.blinkHeight * blink);
        ctx.clip();
        this.drawLayer(ctx, row, 6);
        ctx.restore();
      }

      if (mouth > 0.08) {
        ctx.save();
        ctx.translate(0, art.lipY);
        ctx.scale(1, mouth);
        ctx.translate(0, -art.lipY);
        this.drawLayer(ctx, row, 8);
        ctx.restore();
      } else {
        this.drawLayer(ctx, row, 7);
      }
    }

    ctx.restore();
    ctx.restore();
    return true;
  }
}
