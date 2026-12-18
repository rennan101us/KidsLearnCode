import { draw, svg, skins, colors, shirts, shorts, shoes, islandHatColors, islandNeckColors, islandWaistColors, islandBadgeColors, islandWristColors } from '../engine/animation/Arcos.js';
import { playerFields } from '../engine/animation/ArcosPlayer.js';
import { CLOTH_PALETTES, HAIR_COLORS, EYE_COLORS, SKIN_TONES } from '../engine/animation/AvatarConfig.js';

const cloth = CLOTH_PALETTES.map(p => p.primary);
const EYEDROPPER_ICON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" class="cc-picker-icon" aria-hidden="true"><path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z"/></svg>`;

const RESET_ICON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" class="cc-picker-icon" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>`;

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

function getContrastColor(hex) {
  if (typeof hex !== 'string' || !/^#[a-f0-9]{6}$/i.test(hex)) return '#5c3c26';
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? '#5c3c26' : '#ffffff';
}

const iconCache = new Map();
const ICON_CACHE_MAX = 900;

const ICON_CACHE_DEPS = {
  hair: ['color', 'colorHex'],
  eyes: ['eyesHex'],
  cheek: ['cheekHex', 'skin', 'skinHex'],
  mouth: ['mouthHex'],
  nose: ['noseHex', 'skin', 'skinHex'],
  glasses: ['glassesHex', 'lensHex', 'opacity'],
  hat: ['hatHex', 'hair'],
  neckwear: ['neckwearHex'],
  bag: ['bagHex'],
  top: ['topHex', 'trimHex'],
  trousers: ['bottom', 'bottomHex'],
  laces: ['shoe', 'shoeHex', 'lacesHex'],
  waist: ['waistHex'],
  badge: ['badgeHex'],
  wrists: ['wristsHex'],
};

function getIconCacheKey(key, index, option) {
  const deps = ICON_CACHE_DEPS[key];
  if (!deps) return key + '|' + index + '|' + JSON.stringify(option);
  let out = key + '|' + index;
  for (let i = 0; i < deps.length; i++) {
    const dep = deps[i];
    if (dep === 'hair' && key === 'hat' && index !== 1) continue;
    out += '|' + (option[dep] ?? '');
  }
  return out;
}

export function showOptionIcon(button, key, index, option, name) {
  const cacheKey = getIconCacheKey(key, index, option);
  const cached = iconCache.get(cacheKey);
  if (cached !== undefined) {
    if (cached === '') {
      const empty = document.createElement('span');
      empty.className = 'cc-empty-option';
      empty.textContent = name;
      button.append(empty);
    } else {
      const tpl = document.createElement('template');
      tpl.innerHTML = cached;
      button.append(tpl.content.firstElementChild);
    }
    return;
  }
  const dir = key === 'laces' ? 'east' : key === 'bag' && index === 1 ? 'north' : 'south';
  const markup = svg(draw(option, dir, 'idle', 0, { isolated: true }), 256, 256, `cc-${key}-${index}`);
  const template = document.createElement('template');
  template.innerHTML = markup;
  const icon = template.content.firstElementChild;
  icon.setAttribute('class', 'cc-preview-icon');
  icon.setAttribute('aria-hidden', 'true');

  const layerNames = key === 'laces' && index >= 5 ? ['footwear-profile'] : iconParts[key];
  const selector = layerNames.map(part => `[data-part="${part}"]`).join(',');
  let parts = Array.from(icon.querySelectorAll(selector)).filter(part => part.childElementCount);
  if (key === 'laces' || key === 'cheek' || key === 'wrists') parts = parts.slice(-1);
  if (!parts.length) {
    const empty = document.createElement('span');
    empty.className = 'cc-empty-option';
    empty.textContent = name;
    button.append(empty);
    iconCache.set(cacheKey, '');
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
  if (iconCache.size >= ICON_CACHE_MAX) iconCache.delete(iconCache.keys().next().value);
  iconCache.set(cacheKey, icon.outerHTML);
}

export function renderArcosOptions(creator, container) {
  const cfg = creator.currentConfig;
  const look = cfg.arcos;
  if (!look) return;

  const refresh = () => {
    const scroll = container.scrollTop;
    creator.renderCategoryContent();
    container.scrollTop = scroll;
  };

  const panel = document.createElement('div');
  panel.className = 'cc-options-stack';
  container.append(panel);
  if (['top', 'bottom', 'shoes', 'glasses'].includes(creator.currentCategory) && !creator.npcEditMode) {
    const hint = document.createElement('div');
    hint.className = 'cc-section-title';
    hint.textContent = 'Mais modelos no Empório do Cromos';
    panel.append(hint);
  }

  function optionGroup(build) {
    const groupEl = document.createElement('div');
    groupEl.className = 'cc-option-group';
    panel.append(groupEl);
    build(groupEl);
    return groupEl;
  }

  function choices(key, parent = panel) {
    const [title, ...names] = playerFields[key];
    const heading = document.createElement('div');
    heading.className = 'cc-section-title';
    heading.textContent = title;
    const grid = document.createElement('div');
    grid.className = 'cc-items-grid';
    parent.append(heading, grid);
    names.forEach((name, i) => {
      if (!creator.isArcosOptionAvailable(key, i)) return;
      const option = { ...look, [key]: i };
      if (key === 'top') { delete option.topHex; delete option.trimHex; }
      if (key === 'eyes' || key === 'nose') option.glasses = 0;
      const btn = document.createElement('button');
      btn.className = 'cc-item-card' + (look[key] === i ? ' active' : '');
      btn.title = name;
      btn.setAttribute('aria-pressed', String(look[key] === i));
      btn.setAttribute('aria-label', name);
      btn.dataset[key] = i;
      grid.append(btn);
      showOptionIcon(btn, key, i, option, name);
      btn.onclick = () => {
        look[key] = i;
        if (key === 'top') { delete look.topHex; delete look.trimHex; }
        refresh();
      };
    });
  }

  function palette(key, label, initial, values = cloth, indexed = [], parent = panel, isPrimary = false) {
    const wrapper = document.createElement('div');
    wrapper.className = isPrimary ? 'cc-primary-palette' : 'cc-color-block';

    const heading = document.createElement('div');
    heading.className = (isPrimary ? 'cc-section-title' : 'cc-color-title') + ' cc-has-reset';
    const headingText = document.createElement('span');
    headingText.textContent = label;
    heading.append(headingText);

    const group = document.createElement('div');
    group.className = 'cc-swatches-grid';
    wrapper.append(heading, group);
    parent.append(wrapper);

    const field = key + 'Hex';

    // Restaura a cor original: para peças/feições volta à cor padrão do item;
    // para paletas indexadas (pele, cabelo, calça, calçado) volta ao visual inicial.
    const original = creator.arcosOriginal || {};
    const isOriginal = indexed.length
      ? look[field] === original[field] && look[key] === original[key]
      : !look[field];
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'cc-color-reset';
    resetBtn.title = 'Restaurar cor original';
    resetBtn.setAttribute('aria-label', 'Restaurar cor original: ' + label);
    resetBtn.disabled = isOriginal;
    resetBtn.innerHTML = RESET_ICON_SVG;
    resetBtn.onclick = () => {
      if (indexed.length) {
        if (original[field]) look[field] = original[field];
        else delete look[field];
        if (original[key] !== undefined) look[key] = original[key];
      } else {
        delete look[field];
      }
      refresh();
    };
    heading.append(resetBtn);

    const selected = look[field] || indexed[look[key]] || initial || '#ffffff';
    const selectedLower = selected.toLowerCase();
    const swatches = Array.from(new Set([...indexed, ...values]));
    let matchedPreset = false;

    for (const value of swatches) {
      const isSelected = selectedLower === value.toLowerCase();
      if (isSelected) matchedPreset = true;
      const btn = document.createElement('button');
      btn.className = 'cc-swatch' + (isSelected ? ' active' : '');
      btn.style.background = value;
      btn.title = label + ' ' + value;
      btn.setAttribute('aria-label', label + ' ' + value);
      btn.onclick = () => {
        const i = indexed.indexOf(value);
        if (i >= 0) { look[key] = i; delete look[field]; }
        else look[field] = value;
        refresh();
      };
      group.append(btn);
    }

    const pickerWrap = document.createElement('label');
    pickerWrap.className = 'cc-swatch cc-swatch-picker' + (!matchedPreset ? ' active' : '');
    pickerWrap.style.background = selected;
    pickerWrap.style.color = getContrastColor(selected);
    pickerWrap.title = label + ' personalizada (conta-gotas)';
    pickerWrap.innerHTML = EYEDROPPER_ICON_SVG;

    const picker = document.createElement('input');
    picker.type = 'color';
    picker.className = 'cc-swatch-picker-input';
    picker.setAttribute('aria-label', label + ' personalizada');
    picker.value = selected;
    picker.oninput = () => {
      look[field] = picker.value;
      pickerWrap.style.background = picker.value;
      pickerWrap.style.color = getContrastColor(picker.value);
    };
    picker.onchange = refresh;

    pickerWrap.append(picker);
    group.append(pickerWrap);
  }

  switch (creator.currentCategory) {
    case 'skin':
    case 'head':
    case 'hair':
      optionGroup(g => {
        palette('skin', 'Tom de pele', '#f6dab9', SKIN_TONES.map(p => p.color), skins.map(p => p[0]), g, true);
      });
      optionGroup(g => {
        choices('hair', g);
        palette('color', 'Cor do cabelo', '#9c441c', HAIR_COLORS.map(p => p.color), colors.map(p => p[1]), g);
      });
      break;
    case 'face':
      optionGroup(g => {
        choices('eyes', g);
        if (look.eyes !== 2) palette('eyes', 'Cor dos olhos', '#622d16', EYE_COLORS.map(p => p.color), [], g);
        palette('brow', 'Cor da sobrancelha', '#5c3c26', [...colors.map(p => p[1]), ...HAIR_COLORS.map(p => p.color)], [], g);
      });
      optionGroup(g => {
        choices('nose', g);
        palette('nose', 'Cor do nariz', '#e66d36', cloth, [], g);
      });
      optionGroup(g => {
        choices('mouth', g);
        palette('mouth', 'Cor da boca', '#702518', cloth, [], g);
      });
      optionGroup(g => {
        choices('cheek', g);
        if (look.cheek !== 2) palette('cheek', 'Cor das bochechas', '#eb673a', cloth, [], g);
      });
      break;
    case 'top':
      optionGroup(g => {
        choices('top', g);
        palette('top', 'Cor da roupa', shirts[look.top][0], cloth, [], g);
        palette('trim', 'Detalhes', shirts[look.top][2], cloth, [], g);
      });
      break;
    case 'bottom':
      optionGroup(g => {
        choices('trousers', g);
        palette('bottom', 'Cor da peça', '#064556', cloth, shorts, g);
      });
      break;
    case 'shoes':
      optionGroup(g => {
        choices('laces', g);
        palette('shoe', 'Cor do calçado', '#753718', cloth, shoes, g);
        if (look.laces === 1) palette('laces', 'Cadarços', '#fff5df', cloth, [], g);
        if (look.laces >= 2) palette('laces', 'Detalhes do calçado', '#e5be8d', cloth, [], g);
      });
      break;
    case 'glasses':
      optionGroup(g => {
        choices('hat', g);
        if (look.hat) palette('hat', 'Cor do adereço de cabeça', islandHatColors[look.hat - 4] || (look.hat === 3 ? '#e998be' : '#8d4940'), cloth, [], g);
      });
      optionGroup(g => {
        choices('neckwear', g);
        if (look.neckwear) palette('neckwear', 'Cor do adereço de pescoço', islandNeckColors[look.neckwear - 4] || (look.neckwear === 3 ? '#403242' : '#d08648'), cloth, [], g);
      });
      optionGroup(g => {
        choices('waist', g);
        if (look.waist) palette('waist', 'Cor do cinto ou avental', islandWaistColors[look.waist - 1], cloth, [], g);
      });
      optionGroup(g => {
        choices('badge', g);
        if (look.badge) palette('badge', 'Cor do broche', islandBadgeColors[look.badge - 1], cloth, [], g);
      });
      optionGroup(g => {
        choices('wrists', g);
        if (look.wrists) palette('wrists', 'Cor dos punhos', islandWristColors[look.wrists - 1], cloth, [], g);
      });
      optionGroup(g => {
        choices('bag', g);
        if (look.bag) palette('bag', 'Cor da bolsa', '#9c6444', cloth, [], g);
      });
      optionGroup(g => {
        choices('glasses', g);
        if (look.glasses) {
          palette('glasses', 'Armação', '#104054', cloth, [], g);
          palette('lens', 'Lentes', '#18334a', cloth, [], g);
          const sliderBlock = document.createElement('div');
          sliderBlock.className = 'cc-color-block';
          const heading = document.createElement('div');
          heading.className = 'cc-color-title';
          heading.textContent = 'Intensidade das lentes';
          const range = document.createElement('input');
          range.type = 'range';
          range.className = 'cc-range-input';
          range.title = 'Intensidade das lentes';
          range.value = look.opacity * 100;
          range.oninput = () => { look.opacity = range.value / 100; look.lensHex ||= '#18334a'; };
          range.onchange = refresh;
          sliderBlock.append(heading, range);
          g.append(sliderBlock);
        }
      });
      break;
  }
}
