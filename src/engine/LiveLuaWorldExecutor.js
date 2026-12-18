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

    // 1. Ponte do Barnabé (Loop 'para' constrói 4 segmentos ao vivo sobre o rio ou à frente)
    if (lessonId === LUA_PIER_LESSON_ID) {
      buildLuaPier(tileMap, overworldJSON);
      soundFX?.playPop?.(1.25);
      onStep?.({ lessonId, step: 1, total: 1 });
      onComplete?.({ lessonId });
      return { triggered: true, description: 'Seu código construiu o cais de madeira da Ilha Lua! O Baleio já pode atracar.' };
    }
    if (lessonId === 'barnabe_04_bridge_v') {
      const tileId = 'struct_bridge_wood_vert';
      const stepDx = 0;
      const stepDy = dir.dy !== 0 ? dir.dy : 1;

      const placements = [];
      for (let i = 1; i <= 4; i++) {
        placements.push({ tx: baseTx + stepDx * i, ty: baseTy + stepDy * i });
      }

      placements.forEach((pos, idx) => {
        const timer = setTimeout(() => {
          tileMap.setTile('solid', pos.tx, pos.ty, tileId, true, pos.tx, pos.ty, 0, false, { enabled: false });
          tileMap.invalidateSpatialCaches();
          soundFX?.playPop?.(1.0 + idx * 0.12);
          onStep?.({ lessonId, step: idx + 1, total: placements.length, tx: pos.tx, ty: pos.ty, tileId });
          if (idx === placements.length - 1) onComplete?.({ lessonId, placements });
        }, idx * 220);
        this.activeTimers.push(timer);
      });

      return {
        triggered: true,
        description: 'Seu código Lua construiu a ponte de madeira ao vivo sobre o caminho!'
      };
    }

    // 2. Ninho Incubador do Mestre Casco (materializa o ninho aquecido à frente do herói)
    if (lessonId === 'casco_01_incubator') {
      const tx = baseTx + dir.dx;
      const ty = baseTy + dir.dy;
      tileMap.setTile('solid', tx, ty, 'prop_dragon_incubator', true, tx, ty, 0, false);
      tileMap.invalidateSpatialCaches();
      soundFX?.playPop?.(1.25);
      onComplete?.({ lessonId, tx, ty, tileId: 'prop_dragon_incubator' });
      return {
        triggered: true,
        description: 'O Ninho Incubador surgiu aquecido diante de você!'
      };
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

    // 4. Cachoeira do Pingo (Ato 2 — descongela/cria fluxo de água à frente)
    if (lessonId === 'pingo_04_waterfall') {
      const tx = baseTx + dir.dx;
      const ty = baseTy + dir.dy;
      tileMap.setTile('decor', tx, ty, 'tile_animated_waterfall_topo', true, tx, ty, 0, false);
      tileMap.setTile('decor', tx, ty + 1, 'tile_animated_waterfall_corpo', true, tx, ty + 1, 0, false);
      tileMap.setTile('decor', tx, ty + 2, 'tile_animated_waterfall_base', true, tx, ty + 2, 0, false);
      tileMap.invalidateSpatialCaches();
      soundFX?.playPop?.(1.15);
      onComplete?.({ lessonId, tx, ty });
      return {
        triggered: true,
        description: 'A cachoeira glacial descongelou e voltou a fluir ao vivo!'
      };
    }

    // 5. Infraestrutura do Kai (Ato 4 — Poste, Escada e Rampa ao vivo)
    if (lessonId === 'kai_01_lantern_post' || lessonId === 'kai_03_stairs_wood' || lessonId === 'kai_04_ramp_stone') {
      const tx = baseTx + dir.dx;
      const ty = baseTy + dir.dy;
      if (lessonId === 'kai_01_lantern_post') {
        tileMap.setTile('solid', tx, ty, 'struct_lantern_post', true, tx, ty, 0, false);
      } else if (lessonId === 'kai_03_stairs_wood') {
        tileMap.setTile('ground', tx, ty, 'struct_stairs_wood_north', true, tx, ty, 0, false);
      } else {
        tileMap.setTile('ground', tx, ty, 'struct_ramp_stone_east', true, tx, ty, 0, false);
      }
      tileMap.invalidateSpatialCaches();
      soundFX?.playPop?.(1.2);
      onComplete?.({ lessonId, tx, ty });
      return {
        triggered: true,
        description: 'Estrutura de infraestrutura construída ao vivo pelo seu código Lua!'
      };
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
