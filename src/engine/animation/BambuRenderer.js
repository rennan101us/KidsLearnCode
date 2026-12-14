const SVG_URL = new URL('../../../assets/characters/npcs/bambu.svg', import.meta.url);
const WIDTH = 240;
const HEIGHT = 432;
const GROUND_Y = 418;
const DIRECTIONS = { south: 0, east: 1, north: 2, west: 3 };
const SVG_DIRECTIONS = ['sul', 'leste', 'norte', 'oeste'];
const LAYERS = [
  'braco-atras', 'perna-atras', 'perna-frente', 'corpo', 'braco-frente',
  'cabeca', 'piscada', 'boca-fechada', 'boca-aberta'
];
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

let atlas;
let atlasLoading;

async function loadAtlas() {
  const response = await fetch(SVG_URL);
  if (!response.ok) throw new Error(`Bambu SVG: HTTP ${response.status}`);

  const source = await response.text();
  const svg = new DOMParser().parseFromString(source, 'image/svg+xml').documentElement;
  const defs = svg.querySelector('defs');
  if (!defs) throw new Error('Bambu SVG: camadas ausentes');

  // Reaproveita as camadas do SVG editável numa única textura para o Canvas.
  const sheetWidth = WIDTH * LAYERS.length;
  const sheetHeight = HEIGHT * SVG_DIRECTIONS.length;
  const cells = SVG_DIRECTIONS.map((direction, row) =>
    LAYERS.map((layer, column) => {
      const id = `${direction}-${layer}`;
      if (!defs.querySelector(`[id="${id}"]`)) return '';
      return `<use href="#${id}" x="${column * WIDTH}" y="${row * HEIGHT}"/>`;
    }).join('')
  ).join('');
  const markup = `<svg xmlns="http://www.w3.org/2000/svg" width="${sheetWidth}" height="${sheetHeight}" viewBox="0 0 ${sheetWidth} ${sheetHeight}">${defs.outerHTML}${cells}</svg>`;
  const url = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml' }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    // Rasteriza uma vez. drawImage passa a copiar os recortes da textura.
    const canvas = document.createElement('canvas');
    canvas.width = sheetWidth;
    canvas.height = sheetHeight;
    canvas.getContext('2d').drawImage(image, 0, 0);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export class BambuRenderer {
  constructor() {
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
    ctx.drawImage(atlas, column * WIDTH, row * HEIGHT, WIDTH, HEIGHT, 0, 0, WIDTH, HEIGHT);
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
    const length = GROUND_Y - y;
    const angle = -Math.asin(step.reach * stride * weight / length);
    const height = length - step.lift * 24 * weight - shiftY;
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
    if (!atlas) {
      if (!atlasLoading && typeof document !== 'undefined') {
        atlasLoading = loadAtlas().then(sheet => { atlas = sheet; }).catch(error => {
          console.warn('Não foi possível carregar o SVG do Bambu.', error);
        });
      }
      return false;
    }

    const row = DIRECTIONS[direction] ?? DIRECTIONS.south;
    const profile = row === DIRECTIONS.east || row === DIRECTIONS.west;
    const mirror = row === DIRECTIONS.west ? -1 : 1;
    const profileX = pivot => 120 + (pivot - 120) * mirror;
    const walking = state === 'walk' || state === 'run';
    const weight = animation?.walkWeight ?? (walking ? 1 : 0);
    const cycle = animation?.walkCycle ?? (time * (state === 'run' ? 2.1 : 1.55)) % 1;
    const angle = cycle * TWO_PI;
    const push = Math.sin(angle);
    const armSwing = Math.cos(angle - 0.27) * weight;
    const settle = Math.sin(time * 2.7) * (1 - weight);
    const hipY = -3.2 * (1 - Math.cos(2 * (angle - 0.35))) * weight;
    const hipX = profile ? 0 : push * weight * 2.6;
    const bodyY = hipY + settle * 0.75;
    const bodyTilt = weight * (profile ? (0.032 + push * 0.012) * mirror : push * 0.035);
    const size = scale * 265 / (GROUND_Y - 9);
    const blink = this.getBlink(performance.now() / 1000);
    const mouth = animation?.mouth ?? 0;

    ctx.save();
    ctx.translate(x, y + 265 * scale);
    ctx.scale(size, size);
    ctx.translate(-120, -GROUND_Y);

    const armTurn = armSwing * (profile ? 0.33 * mirror : 0.09);
    const armLift = profile ? 0 : armSwing * 2.2;
    this.drawPart(ctx, row, 0, profile ? profileX(134) : 173, 216, bodyTilt - armTurn, hipX, bodyY - armLift);
    const stride = profile ? 59 * mirror : 4;
    const soleHalfWidth = profile ? 38 : 28;
    this.drawLeg(ctx, row, 1, profile ? profileX(138) : 153, 289, getStep((cycle + 0.5) % 1), stride, soleHalfWidth, weight, hipX, hipY);
    this.drawLeg(ctx, row, 2, profile ? profileX(121) : 87, 288, getStep(cycle), profile ? stride : -stride, soleHalfWidth, weight, hipX, hipY);
    this.drawPart(ctx, row, 3, 120, 265, bodyTilt, hipX, bodyY);
    this.drawPart(ctx, row, 4, profile ? profileX(115) : 68, 216, bodyTilt + armTurn, hipX, bodyY + armLift);

    ctx.save();
    ctx.translate(120 + hipX + bodyTilt * 48, 187 + bodyY - settle * 0.5);
    ctx.rotate(bodyTilt * 0.3 - push * weight * 0.014);
    ctx.translate(-120, -187);
    this.drawLayer(ctx, row, 5);

    if (row !== DIRECTIONS.north) {
      if (blink > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 97, WIDTH, 58 * blink);
        ctx.clip();
        this.drawLayer(ctx, row, 6);
        ctx.restore();
      }

      if (mouth > 0.08) {
        ctx.save();
        ctx.translate(0, 159);
        ctx.scale(1, mouth);
        ctx.translate(0, -159);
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
