import { GLACIAL_WELL, GLACIAL_WELL_LESSON_ID, buildFixedStructure } from './FixedWorldStructures.js';
import { buildLuaPier, LUA_PIER_LESSON_ID } from './WhaleDock.js';

/**
 * LiveLuaWorldExecutor.js - Takuna (Ilha Lua)
 * Executa os efeitos das missões-chave de Lua diretamente no TileMap em tempo real
 * (ex.: laço 'for' construindo a ponte sobre o rio tábua por tábua, aquecimento do ninho,
 * resfriamento de comporta de lava e ativação dos 4 Cristais no Altar Lunar).
 */

export class LiveLuaWorldExecutor {
  constructor() {
    this.activeTimers = [];
  }

  clearPending() {
    for (const t of this.activeTimers) clearTimeout(t);
    this.activeTimers = [];
  }

  getFacingOffset(direction = 'south') {
    switch (direction) {
      case 'north': return { dx: 0, dy: -1 };
      case 'east': return { dx: 1, dy: 0 };
      case 'west': return { dx: -1, dy: 0 };
      default: return { dx: 0, dy: 1 };
    }
  }

  /**
   * Executa a transformação ao vivo correspondente a uma lição-chave concluída.
   * Retorna { triggered: boolean, description?: string }.
   */
  executeForLesson(lessonId, { tileMap, overworldJSON, player, soundFX, onStep, onComplete } = {}) {
    if (!lessonId || !tileMap || !player) return { triggered: false };

    const tileSize = tileMap.tileSize || 64;
    const baseTx = Math.floor((player.x + 32) / tileSize);
    const baseTy = Math.floor((player.y + 32) / tileSize);
    const dir = this.getFacingOffset(player.direction || 'south');

    // 1. Cais do Barnabé no ponto oficial da margem (o jogador insere ali no propósito)
    if (lessonId === LUA_PIER_LESSON_ID) {
      buildLuaPier(tileMap, overworldJSON);
      soundFX?.playPop?.(1.25);
      onStep?.({ lessonId, step: 1, total: 1 });
      onComplete?.({ lessonId });
      return { triggered: true, description: 'Seu código construiu o cais de madeira da Ilha Lua! O Baleio já pode atracar.' };
    }
    // 3. Comporta de Lava do Arquimedes (resfria magma próximo em basalto transitável)
    if (lessonId === 'arquimedes_03_lava') {
      const cooled = [];
      for (let dy = -3; dy <= 3; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          const tx = baseTx + dx;
          const ty = baseTy + dy;
          const cell = tileMap.getTile('ground', tx, ty);
          if (cell && (cell.tileId === 'magma-animated' || cell.tileId === 'magma-stylized')) {
            cooled.push({ tx, ty });
          }
        }
      }
      cooled.slice(0, 6).forEach((pos, idx) => {
        const timer = setTimeout(() => {
          tileMap.setTile('ground', pos.tx, pos.ty, 'tile_ground_basalt', true, pos.tx, pos.ty, 0, false);
          tileMap.invalidateSpatialCaches();
          soundFX?.playPop?.(0.95 + idx * 0.08);
          if (idx === Math.min(cooled.length, 6) - 1) onComplete?.({ lessonId, cooled });
        }, idx * 180);
        this.activeTimers.push(timer);
      });
      return {
        triggered: cooled.length > 0,
        description: 'Seu código resfriou a lava próxima em pedra de basalto firme!'
      };
    }

    // 4. Poço do Pingo: constrói o poço no local oficial da vila glacial.
    if (lessonId === GLACIAL_WELL_LESSON_ID) {
      buildFixedStructure(tileMap, GLACIAL_WELL, overworldJSON);
      soundFX?.playPop?.(1.15);
      onStep?.({ lessonId, step: 1, total: 1 });
      onComplete?.({ lessonId, tx: GLACIAL_WELL.tx, ty: GLACIAL_WELL.ty });
      return { triggered: true, description: 'Seu código construiu o poço de pedra da Ilha Glacial!' };
    }

    // 6. Script Mestre da Lua Plena (Ato 5 — acende os 4 Cristais e desperta Astra)
    if (lessonId === 'takuna_final_harmony') {
      const timer = setTimeout(() => {
        soundFX?.playPop?.(1.4);
        onComplete?.({ lessonId, awakenedDragonId: 'dragon_mythic_lua' });
      }, 300);
      this.activeTimers.push(timer);
      return {
        triggered: true,
        description: 'Os 4 Cristais ressoam em luz estelar — Astra desperta para encerrar o Eclipse de Takuna!'
      };
    }

    return { triggered: false };
  }
}

export default LiveLuaWorldExecutor;
