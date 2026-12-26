/**
 * PlayerHousing.js - Takuna (Ilha Lua)
 * Moradia do jogador: área amarela -> tenda -> tenda reforçada -> casa.
 * A estrutura fica sempre no mesmo lote: o da casa atual, ao norte da
 * praça (19-22 x -11..-8, entre as jardineiras e atrás da caixa de
 * correio). É a estrutura que o código já tratava como casa do jogador
 * (isPlayerHouse inclui struct_cromos_shop, porta frontal em 20,-8).
 * O estágio mora no storyProgress (housingStage); os interiores são
 * cenas separadas (player_tent / player_tent_reinforced / house), então
 * o interior salvo da casa nunca é apagado pelo caminho da tenda.
 */

export const HOUSING_PLOT = { tx: 19, ty: -11, w: 4, h: 4 };
export const HOUSING_TENT_ROOT = { tx: HOUSING_PLOT.tx + 1, ty: HOUSING_PLOT.ty + 1 };
export const HOUSING_STAGES = ['none', 'tent', 'tent_reinforced', 'house'];

const STAGE_STRUCTURE = {
  tent: { tileId: 'prop_tent_adventurer', tx: HOUSING_TENT_ROOT.tx, ty: HOUSING_TENT_ROOT.ty, gridW: 2, gridH: 2 },
  tent_reinforced: { tileId: 'prop_tent_adventurer', tx: HOUSING_TENT_ROOT.tx, ty: HOUSING_TENT_ROOT.ty, gridW: 2, gridH: 2 },
  house: { tileId: 'prop_house_cottage', tx: HOUSING_PLOT.tx, ty: HOUSING_PLOT.ty, gridW: 4, gridH: 3 }
};

export function normalizeHousingStage(stage) {
  return HOUSING_STAGES.includes(stage) ? stage : null;
}

/** Estágio derivado das missões do Bambu (fonte dos upgrades). */
export function housingStageForLessons(completedLessons) {
  const done = completedLessons instanceof Set ? completedLessons : new Set(completedLessons || []);
  if (done.has('bambu_06_cottage')) return 'house';
  if (done.has('bambu_05_tent')) return 'tent_reinforced';
  return null;
}

/**
 * Estágio derivado estritamente das missões (critério de Rennan,
 * 26/12/2026): casa só com a última missão do Bambu concluída e tenda
 * reforçada só com a missão 5 — sem exceção por save antigo. Save com
 * housingStage 'house'/'tent_reinforced' sem a missão volta ao estágio
 * que as missões dizem (o interior salvo não é apagado). Quem já tinha
 * passado do tutorial "volta para a tenda" até a última missão.
 */
export function migrateHousingStage({ savedStage, completedLessons, tutorialCompleted }) {
  const fromLessons = housingStageForLessons(completedLessons);
  if (fromLessons) return fromLessons;
  const saved = normalizeHousingStage(savedStage);
  // Tenda colocada é evidência física válida; casa/reforço salvos sem a
  // missão correspondente não são — a estrutura deriva das missões.
  if (saved === 'tent') return 'tent';
  const done = completedLessons instanceof Set ? completedLessons : new Set(completedLessons || []);
  if (tutorialCompleted || done.has('bambu_01_chair')) return 'tent';
  return 'none';
}

export function housingSceneForStage(stage) {
  if (stage === 'tent') return 'player_tent';
  if (stage === 'tent_reinforced') return 'player_tent_reinforced';
  if (stage === 'house') return 'house';
  return null;
}

/**
 * Área amarela só depois de ganhar a tenda no Bambu 1 (propósito
 * pendente), até inserir no lote. Antes disso o lote fica limpo.
 */
export function shouldShowHousingPlot(stage, pendingPurposes = []) {
  if (stage && stage !== 'none') return false;
  return (pendingPurposes || []).some(e => e?.kind === 'lesson' && e?.id === 'bambu_01_chair');
}

/**
 * Cena de entrada pela porta frontal da moradia do jogador, ou null.
 * Só a frente (sul) entra; laterais e costas não.
 */
export function housingFrontDoorScene({ stage, playerTx, playerTy, cellNorth }) {
  if (!cellNorth) return null;
  const rx = cellNorth.rootX ?? playerTx;
  const ry = cellNorth.rootY ?? (playerTy - 1);
  const cellStage = cellNorth.extraProps?.playerHousing ||
    (isHousingPlotTile(rx, ry) ? stage : null);
  const scene = housingSceneForStage(cellStage);
  if (!scene) return null;
  const front = cellStage === 'house'
    ? (playerTx === rx + 1 && (playerTy - 1) === ry + 2)
    : ((playerTx === rx || playerTx === rx + 1) && (playerTy - 1) === ry + 1);
  return front ? scene : null;
}

export function isHousingPlotTile(tx, ty) {
  return tx >= HOUSING_PLOT.tx && tx < HOUSING_PLOT.tx + HOUSING_PLOT.w &&
    ty >= HOUSING_PLOT.ty && ty < HOUSING_PLOT.ty + HOUSING_PLOT.h;
}

// struct_cromos_shop é a estrutura atual da casa ao norte da praça:
// ela sai do lote enquanto o estágio não é a casa expandida.
const HOUSING_TILE_IDS = new Set(['prop_tent_adventurer', 'prop_house_cottage', 'house-1', 'struct_cromos_shop']);
// Lote sul usado só na primeira versão desta branch; limpa resíduo dele.
const LEGACY_PLOT = { tx: 19, ty: 1, w: 4, h: 3 };

/**
 * Garante que o lote mostra a estrutura do estágio (ou nada, em 'none').
 * Só mexe em células de moradia dentro do lote; objetos do jogador em
 * outro lugar e o interior salvo da casa ficam intactos.
 */
export function syncHousingStructure(tileMap, stage) {
  if (!tileMap?.layers?.solid) return false;
  const want = STAGE_STRUCTURE[stage] || null;
  let changed = false;
  for (let dy = 0; dy < LEGACY_PLOT.h; dy++) {
    for (let dx = 0; dx < LEGACY_PLOT.w; dx++) {
      const tx = LEGACY_PLOT.tx + dx;
      const ty = LEGACY_PLOT.ty + dy;
      const cell = tileMap.getTile('solid', tx, ty);
      if (cell?.extraProps?.playerHousing) {
        tileMap.layers.solid.delete(tileMap.getKey(tx, ty));
        changed = true;
      }
    }
  }
  for (let dy = 0; dy < HOUSING_PLOT.h; dy++) {
    for (let dx = 0; dx < HOUSING_PLOT.w; dx++) {
      const tx = HOUSING_PLOT.tx + dx;
      const ty = HOUSING_PLOT.ty + dy;
      const cell = tileMap.getTile('solid', tx, ty);
      if (!cell || !HOUSING_TILE_IDS.has(cell.tileId)) continue;
      const rootCell = tileMap.getTile('solid', cell.rootX ?? tx, cell.rootY ?? ty);
      const isWanted = want && cell.tileId === want.tileId &&
        cell.rootX === want.tx && cell.rootY === want.ty &&
        rootCell?.extraProps?.playerHousing === stage;
      if (!isWanted) {
        tileMap.layers.solid.delete(tileMap.getKey(tx, ty));
        changed = true;
      }
    }
  }
  if (want) {
    const root = tileMap.getTile('solid', want.tx, want.ty);
    // Pegada inteira presente? Saves antigos podem ter só a raiz (a
    // sincronização apagava as células não-raiz, que não têm extraProps)
    // e aí a porta frontal não existia para entrar.
    let footprintComplete = Boolean(root && root.tileId === want.tileId &&
      root.extraProps?.playerHousing === stage);
    for (let dy = 0; footprintComplete && dy < want.gridH; dy++) {
      for (let dx = 0; dx < want.gridW; dx++) {
        const cell = tileMap.getTile('solid', want.tx + dx, want.ty + dy);
        if (!cell || cell.tileId !== want.tileId ||
            cell.rootX !== want.tx || cell.rootY !== want.ty) {
          footprintComplete = false;
          break;
        }
      }
    }
    if (!footprintComplete) {
      const extraProps = { ...(root?.extraProps || {}), playerHousing: stage, placedByPlayer: true };
      delete extraProps.constructionSite;
      tileMap.placeMultiTile('solid', want.tx, want.ty,
        { id: want.tileId, gridW: want.gridW, gridH: want.gridH },
        0, false, null, null, extraProps);
      changed = true;
    }
  }
  if (changed) tileMap.invalidateSpatialCaches?.();
  return changed;
}

/** Área amarela no chão enquanto a tenda não foi colocada. */
export function drawHousingPlot(ctx, tileSize = 64, timeMs = 0) {
  const x = HOUSING_PLOT.tx * tileSize;
  const y = HOUSING_PLOT.ty * tileSize;
  const w = HOUSING_PLOT.w * tileSize;
  const h = HOUSING_PLOT.h * tileSize;
  const pulse = 0.5 + 0.5 * Math.sin(timeMs / 320);
  ctx.save();
  ctx.fillStyle = `rgba(250, 204, 21, ${0.22 + pulse * 0.14})`;
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 10]);
  ctx.lineDashOffset = -(timeMs / 40) % 24;
  if (typeof ctx.roundRect === 'function') {
    ctx.beginPath();
    ctx.roundRect(x + 4, y + 4, w - 8, h - 8, 18);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
    ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
  }
  ctx.setLineDash([]);
  ctx.font = '900 15px Nunito, Outfit, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = 'Área da sua tenda';
  const labelW = ctx.measureText(label).width + 28;
  ctx.fillStyle = '#fef9c3';
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x + w / 2 - labelW / 2, y - 18, labelW, 30, 15);
  else ctx.rect(x + w / 2 - labelW / 2, y - 18, labelW, 30);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#854d0e';
  ctx.fillText(label, x + w / 2, y - 2);
  ctx.restore();
}
