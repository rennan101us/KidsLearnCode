import { draw, svg, preset, skins, colors, shirts, shorts, shoes } from '../engine/animation/Arcos.js';
import { playerFields, playerLook, stylePresets } from '../engine/animation/ArcosPlayer.js';
import { CLOTH_PALETTES, HAIR_COLORS, EYE_COLORS, SKIN_TONES } from '../engine/animation/AvatarConfig.js';

const cloth = CLOTH_PALETTES.map(p => p.primary);
const crops = {
  hair: '56 0 144 144', eyes: '90 45 76 76', nose: '110 70 36 36',
  cheek: '79 78 40 40', mouth: '109 83 38 38', glasses: '74 27 108 108',
  top: '83 106 90 90', trousers: '90 163 76 76', laces: '91 187 74 74',
  hat: '68 0 120 120', neckwear: '95 108 66 55', bag: '80 110 96 94',
};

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
      const crop = crops[key] || '0 0 256 256';
      const direction = key === 'bag' && i === 1 ? 'north' : 'south';
      btn.innerHTML = svg(draw(option, direction, 'idle'), 256, 256, 'cc-'+key+i)
        .replace('width="256" height="256" viewBox="0 0 256 256"', 'width="66" height="66" viewBox="'+crop+'"');
      btn.onclick = () => {
        if (models) cfg.arcos = playerLook(option);
        else {
          look[key] = i;
          if (key === 'top') { delete look.topHex; delete look.trimHex; }
        }
        refresh();
      };
      group.append(btn);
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
      if (look.hat) palette('hat','Cor do adereço de cabeça',look.hat === 3 ? '#e998be' : '#8d4940');
      choices('neckwear');
      if (look.neckwear) palette('neckwear','Cor do adereço de pescoço',look.neckwear === 3 ? '#403242' : '#d08648');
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
