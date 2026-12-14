import { draw, svg, preset, skins, colors, shirts, shorts, shoes, islandHairLooks, islandHairStart, islandColorStart, islandHatColors, islandNeckColors, islandWaistColors, islandBadgeColors, islandWristColors } from '../engine/animation/Arcos.js';
import { playerFields, playerLook, stylePresets, islandOutfits } from '../engine/animation/ArcosPlayer.js';
import { CLOTH_PALETTES, HAIR_COLORS, EYE_COLORS, SKIN_TONES } from '../engine/animation/AvatarConfig.js';

const cloth = CLOTH_PALETTES.map(p => p.primary);
const iconParts = {
  hair: ['hair-back', 'hair-top'],
  eyes: ['eye'],
  cheek: ['cheek'],
  mouth: ['mouth'],
  nose: ['nose'],
  glasses: ['glasses'],
  hat: ['beret', 'hairband', 'cross-clips', 'island-hat'],
  neckwear: ['neckwear', 'stud-collar', 'island-neck'],
  bag: ['backpack', 'satchel'],
  top: ['sleeve', 'top', 'canvas-jacket', 'field-vest', 'knit', 'emo-hoodie', 'punk-jacket'],
  trousers: ['trouser-leg', 'waistband'],
  laces: ['ankle'],
  waist: ['island-waist'],
  badge: ['island-badge'],
  wrists: ['island-wrists'],
};

function showOptionIcon(button, key, index, option, name) {
  const dir = key === 'laces' ? 'east' : key === 'bag' && index === 1 ? 'north' : 'south';
  const markup = svg(draw(option, dir, 'idle', 0, { isolated: key !== 'model' }), 256, 256, `cc-${key}-${index}`);
  const template = document.createElement('template');
  template.innerHTML = markup;
  const icon = template.content.firstElementChild;
  icon.setAttribute('class', 'cc-preview-icon');
  icon.setAttribute('aria-hidden', 'true');
  if (key === 'model') {
    button.append(icon);
    return;
  }

  const layerNames = key === 'laces' && index >= 5 ? ['footwear-profile'] : iconParts[key];
  const selector = layerNames.map(part => `[data-part="${part}"]`).join(',');
  let parts = Array.from(icon.querySelectorAll(selector)).filter(part => part.childElementCount);
  if (key === 'laces' || key === 'cheek' || key === 'wrists') parts = parts.slice(-1);
  if (!parts.length) {
    const empty = document.createElement('span');
    empty.className = 'cc-empty-option';
    empty.textContent = name;
    button.append(empty);
    return;
  }

  // Prune sibling artwork while retaining the layer transforms and gradient definitions.
  const layers = new Set(parts);
  const ancestors = new Set();
  for (const part of parts) {
    for (let parent = part.parentElement; parent && parent !== icon; parent = parent.parentElement) {
      ancestors.add(parent);
    }
  }
  function trim(node) {
    for (const child of Array.from(node.children)) {
      if (layers.has(child) || child.localName === 'defs') continue;
      if (ancestors.has(child)) trim(child);
      else child.remove();
    }
  }
  trim(icon);
  button.append(icon);
  const { x, y, width, height } = icon.getBBox();
  const size = Math.max(width, height) * 1.32;
  icon.setAttribute('viewBox', `${x + (width - size) / 2} ${y + (height - size) / 2} ${size} ${size}`);
}

export function renderArcosOptions(creator, container) {
  const cfg = creator.currentConfig;
  const look = cfg.arcos;
  const refresh = () => {
    const scroll = container.scrollTop;
    creator.renderCategoryContent();
    container.scrollTop = scroll;
  };
  if (creator.currentCategory === 'skin') {
    const row = document.createElement('div');
    row.className = 'cc-direction-pills';
    row.style.gridTemplateColumns = '1fr 1fr';
    row.innerHTML = ['Arcos', 'Clássico'].map((name, i) =>
      `<button class="cc-dir-btn ${!!look === !i ? 'active' : ''}" data-mode="${name}">${name}</button>`).join('');
    row.onclick = e => {
      const mode = e.target.dataset.mode;
      if (!mode) return;
      if (mode === 'Arcos') cfg.arcos = look || creator.arcosDraft || playerLook();
      else {
        if (look) creator.arcosDraft = look;
        delete cfg.arcos;
      }
      refresh();
    };
    container.prepend(row);
  }
  if (!look) return;
  const panel = document.createElement('div');
  container.append(panel);
  function section(title, grid) {
    const heading = document.createElement('div');
    heading.className = 'cc-section-title';
    heading.style.marginTop = '18px';
    heading.textContent = title;
    const group = document.createElement('div');
    group.className = grid ? 'cc-items-grid' : 'cc-swatches-grid';
    panel.append(heading, group);
    return group;
  }
  function choices(key, models = false) {
    const [title, ...names] = models ? ['Começar com um modelo','Azul','Amarelo','01','02','03','04','05','06', ...stylePresets.map(style => style.label)] : playerFields[key];
    const group = section(title, true);
    names.forEach((name, i) => {
      const option = models ? (stylePresets[i - 8]?.look || preset(i)) : { ...look, [key]: i };
      if (key === 'top') { delete option.topHex; delete option.trimHex; }
      if (key === 'eyes' || key === 'nose') option.glasses = 0;
      const btn = document.createElement('button');
      btn.className = 'cc-item-card' + (!models && look[key] === i ? ' active' : '');
      btn.title = name;
      if (!models) btn.setAttribute('aria-pressed', String(look[key] === i));
      btn.setAttribute('aria-label', name);
      btn.dataset[key] = i;
      group.append(btn);
      showOptionIcon(btn, key, i, option, name);
      btn.onclick = () => {
        if (models) cfg.arcos = playerLook(option);
        else {
          look[key] = i;
          if (key === 'top') { delete look.topHex; delete look.trimHex; }
        }
        refresh();
      };
    });
  }
  function islandChoices() {
    const group = section('Trajes dos Mestres e Heróis', true);
    islandOutfits.forEach(({ label, clothes }, i) => {
      const option = { ...look };
      const colorsToReset = ['top', 'trim', 'bottom', 'shoe', 'laces', 'hat', 'neckwear',
        'bag', 'glasses', 'lens', 'waist', 'badge', 'wrists'];
      colorsToReset.forEach(key => delete option[key + 'Hex']);
      Object.assign(option, { hat: 0, neckwear: 0, bag: 0, glasses: 0, opacity: 0,
        waist: 0, badge: 0, wrists: 0 }, clothes);
      const button = document.createElement('button');
      button.className = 'cc-item-card';
      button.title = label;
      button.setAttribute('aria-label', label);
      button.dataset.islandOutfit = i;
      group.append(button);
      showOptionIcon(button, 'model', i + 100, option, label);
      button.onclick = () => {
        cfg.arcos = playerLook(option);
        refresh();
      };
    });
  }

  function islandHairChoices() {
    const group = section('Cabelos dos Mestres e Heróis', true);
    islandHairLooks.forEach(([label, style, color], i) => {
      const option = { ...look, hair: islandHairStart + style, color: islandColorStart + color };
      delete option.colorHex;
      const button = document.createElement('button');
      const active = look.hair === option.hair && look.color === option.color && !look.colorHex;
      button.className = 'cc-item-card' + (active ? ' active' : '');
      button.title = label;
      button.setAttribute('aria-label', label);
      button.setAttribute('aria-pressed', String(active));
      button.dataset.islandHair = i;
      group.append(button);
      showOptionIcon(button, 'hair', i + 100, option, label);
      button.onclick = () => {
        cfg.arcos = playerLook(option);
        refresh();
      };
    });
  }

  function palette(key, label, initial, values = cloth, indexed = []) {
    const group = section(label, false);
    const field = key+'Hex';
    const selected = look[field] || indexed[look[key]] || initial;
    for (const value of new Set([...indexed, ...values])) {
      const btn = document.createElement('button');
      btn.className = 'cc-swatch' + (selected === value ? ' active' : '');
      btn.style.background = value;
      btn.title = label + ' ' + value;
      btn.onclick = () => {
        const i = indexed.indexOf(value);
        if (i >= 0) { look[key] = i; delete look[field]; }
        else look[field] = value;
        refresh();
      };
      group.append(btn);
    }
    const picker = document.createElement('input');
    picker.type = 'color';
    picker.className = 'cc-swatch';
    picker.title = label + ' personalizada';
    picker.setAttribute('aria-label', picker.title);
    picker.value = selected;
    picker.oninput = () => { look[field] = picker.value; };
    picker.onchange = refresh;
    group.append(picker);
  }
  switch (creator.currentCategory) {
    case 'skin':
      palette('skin','Tom de pele',null,SKIN_TONES.map(p => p.color),skins.map(p => p[0]));
      choices('model', true);
      break;
    case 'head':
    case 'hair':
      islandHairChoices();
      palette('color','Cor do cabelo',null,HAIR_COLORS.map(p => p.color),colors.map(p => p[1]));
      choices('hair');
      break;
    case 'face':
      choices('eyes');
      if (look.eyes !== 2) palette('eyes','Cor dos olhos','#622d16',EYE_COLORS.map(p => p.color));
      choices('nose');
      palette('nose','Cor do nariz','#e66d36');
      choices('mouth');
      palette('mouth','Cor da boca','#702518');
      choices('cheek');
      if (look.cheek !== 2) palette('cheek','Cor das bochechas','#eb673a');
      break;
    case 'top':
      islandChoices();
      choices('top');
      palette('top','Cor da roupa',shirts[look.top][0]);
      palette('trim','Detalhes',shirts[look.top][2]);
      break;
    case 'bottom':
      choices('trousers');
      palette('bottom','Cor da peça',null,cloth,shorts);
      break;
    case 'shoes':
      choices('laces');
      palette('shoe','Cor do calçado',null,cloth,shoes);
      if (look.laces === 1) palette('laces','Cadarços','#fff5df');
      if (look.laces >= 2) palette('laces','Detalhes do calçado','#e5be8d');
      break;
    case 'glasses':
      choices('hat');
      if (look.hat) palette('hat','Cor do adereço de cabeça',islandHatColors[look.hat - 4] || (look.hat === 3 ? '#e998be' : '#8d4940'));
      choices('neckwear');
      if (look.neckwear) palette('neckwear','Cor do adereço de pescoço',islandNeckColors[look.neckwear - 4] || (look.neckwear === 3 ? '#403242' : '#d08648'));
      choices('waist');
      if (look.waist) palette('waist','Cor do cinto ou avental',islandWaistColors[look.waist - 1]);
      choices('badge');
      if (look.badge) palette('badge','Cor do broche',islandBadgeColors[look.badge - 1]);
      choices('wrists');
      if (look.wrists) palette('wrists','Cor dos punhos',islandWristColors[look.wrists - 1]);
      choices('bag');
      if (look.bag) palette('bag','Cor da bolsa','#9c6444');
      choices('glasses');
      if (look.glasses) {
        palette('glasses','Armação','#104054');
        palette('lens','Lentes','#18334a');
        const group = section('Intensidade das lentes', false);
        const range = document.createElement('input');
        range.type = 'range';
        range.title = 'Intensidade das lentes';
        range.value = look.opacity * 100;
        range.oninput = () => { look.opacity = range.value / 100; look.lensHex ||= '#18334a'; };
        range.onchange = refresh;
        group.append(range);
      }
  }
}
