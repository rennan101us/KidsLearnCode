/**
 * LuaDragonPuzzleManager - KidsLearnCode
 * Gerencia o modo de puzzle programável em Lua para comandar o dragão nos 3 tipos de desafios:
 *  - Ice Sliding (Ilha Glacial): deslizar no gelo montado no dragão até a saída
 *  - Move Boulders (Ilha Vulcânica): mover o dragão para empurrar rochas na lava formando a ponte
 *  - Connect Lightning (Ilha Tempestuosa): mover o dragão até os postes/fontes e girar os raios elétricos
 */

import { soundFX } from './SoundFX.js';

const STORAGE_KEY_SOLVED = 'kidslearncode_solved_lua_puzzles_v1';
const STORAGE_KEY_STARS = 'kidslearncode_lua_puzzle_stars_v1';

const DIR_VECTORS = {
  up: { dx: 0, dy: -1, facing: 'north', luaFn: 'mover_cima' },
  down: { dx: 0, dy: 1, facing: 'south', luaFn: 'mover_baixo' },
  left: { dx: -1, dy: 0, facing: 'west', luaFn: 'mover_esquerda' },
  right: { dx: 1, dy: 0, facing: 'east', luaFn: 'mover_direita' }
};

export class LuaDragonPuzzleManager {
  constructor(game) {
    this.game = game;
    this.puzzles = [];
    this.solvedIds = new Set();
    this.efficiencyStars = new Set();
    this.activePuzzle = null;
    this.isRunning = false;
    this.activeBlockId = null;
    this.activeStepLabel = '';
    this.statusMessage = '';
    this.statusKind = 'info'; // 'info' | 'running' | 'success' | 'retry'

    // Controle de entrada/saída e cooldown para evitar re-entrada imediata
    this.reentryCooldowns = new Map(); // puzzleId -> timestamp ms
    this.lastFirmTile = null; // { tx, ty } fora de gelo
    this.entryPlayerPos = null; // { x, y, direction }
    this.entryDragonState = null; // { mode, x, y, direction, flightAltitude }
    this.dragonGridPos = { tx: 0, ty: 0 };
    this.dragonVisualPos = { x: 0, y: 0 };
    this.dragonAnim = null; // { fromX, fromY, toX, toY, elapsed, duration, resolve }

    // Snapshots para reset determinístico
    this.initialSnapshot = null;

    // Abort token para cancelar execução em andamento
    this._runToken = 0;

    // UI callback registrado pelo painel
    this.ui = null;

    this._loadSolvedFromStorage();
  }

  _getStorageKeys() {
    const uid = this.game?.supabaseClient?.user?.id;
    const suffix = uid ? `_${uid}` : '';
    return {
      solved: `${STORAGE_KEY_SOLVED}${suffix}`,
      stars: `${STORAGE_KEY_STARS}${suffix}`
    };
  }

  _loadSolvedFromStorage() {
    try {
      const keys = this._getStorageKeys();
      const raw = localStorage.getItem(keys.solved);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) {
          arr.forEach(id => {
            if (typeof id === 'string' && id) this.solvedIds.add(id);
          });
        }
      }
      const rawStars = localStorage.getItem(keys.stars);
      if (rawStars) {
        const arrS = JSON.parse(rawStars);
        if (Array.isArray(arrS)) {
          arrS.forEach(id => {
            if (typeof id === 'string' && id) this.efficiencyStars.add(id);
          });
        }
      }
    } catch (_) {
      // Ignore storage errors
    }
  }

  _saveSolvedToStorage() {
    try {
      const keys = this._getStorageKeys();
      localStorage.setItem(keys.solved, JSON.stringify(Array.from(this.solvedIds)));
      localStorage.setItem(keys.stars, JSON.stringify(Array.from(this.efficiencyStars)));
    } catch (_) {
      // Ignore storage errors
    }
  }

  exportState() {
    return {
      solvedIds: Array.from(this.solvedIds),
      efficiencyStars: Array.from(this.efficiencyStars)
    };
  }

  importState(state) {
    this.solvedIds.clear();
    this.efficiencyStars.clear();
    if (state && typeof state === 'object') {
      if (Array.isArray(state.solvedIds)) {
        state.solvedIds.forEach(id => {
          if (typeof id === 'string' && id) this.solvedIds.add(id);
        });
      }
      if (Array.isArray(state.efficiencyStars)) {
        state.efficiencyStars.forEach(id => {
          if (typeof id === 'string' && id) this.efficiencyStars.add(id);
        });
      }
    } else {
      this._loadSolvedFromStorage();
    }
    this._saveSolvedToStorage();
  }

  getStats() {
    return {
      solvedCount: this.solvedIds.size,
      efficiencyStarsCount: this.efficiencyStars.size,
      solvedIds: Array.from(this.solvedIds),
      efficiencyStars: Array.from(this.efficiencyStars)
    };
  }

  isSolved(puzzleId) {
    return this.solvedIds.has(puzzleId);
  }

  isActive() {
    return Boolean(this.activePuzzle);
  }

  /**
   * Descobre todos os puzzles do mapa atual (Ice Sliding, Volcano Boulders, Storm Circuits).
   */
  scanPuzzles(tileMap) {
    if (!tileMap || !tileMap.layers) {
      this.puzzles = [];
      return;
    }

    const found = [];
    const ground = tileMap.layers.ground;
    const solid = tileMap.layers.solid;

    // -------------------------------------------------------------------------
    // 1. ICE SLIDING CLUSTERS (Ilha Glacial)
    // -------------------------------------------------------------------------
    if (ground) {
      const iceKeys = new Set();
      for (const [k, cell] of ground.entries()) {
        if (cell && cell.tileId === 'tile_ground_ice') {
          iceKeys.add(k);
        }
      }

      const visited = new Set();
      let iceIdx = 1;
      for (const startKey of iceKeys) {
        if (visited.has(startKey)) continue;
        const queue = [startKey];
        visited.add(startKey);
        const tiles = [];
        while (queue.length > 0) {
          const cur = queue.shift();
          const [tx, ty] = cur.split(',').map(Number);
          tiles.push({ tx, ty, key: cur });
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nk = `${tx + dx},${ty + dy}`;
            if (iceKeys.has(nk) && !visited.has(nk)) {
              visited.add(nk);
              queue.push(nk);
            }
          }
        }

        if (tiles.length < 15) continue;

        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        const iceSet = new Set();
        for (const t of tiles) {
          if (t.tx < minX) minX = t.tx;
          if (t.tx > maxX) maxX = t.tx;
          if (t.ty < minY) minY = t.ty;
          if (t.ty > maxY) maxY = t.ty;
          iceSet.add(t.key);
        }

        found.push({
          id: `ice_${minX}_${minY}`,
          type: 'ice',
          title: `Desafio do Gelo Deslizante #${iceIdx++}`,
          subtitle: 'Monte no dragão e programe os deslizes até a saída firme.',
          island: 'ilha_glacial',
          bounds: { minX: minX - 2, maxX: maxX + 2, minY: minY - 2, maxY: maxY + 2 },
          coreBounds: { minX, maxX, minY, maxY },
          iceSet,
          exitTiles: [],
          parBlocks: 4,
          rewardXP: 85,
          rewardGold: 45
        });
      }
    }

    // -------------------------------------------------------------------------
    // 2. VOLCANIC BOULDER PUZZLES (Ilha Vulcânica)
    // -------------------------------------------------------------------------
    if (solid) {
      const volcMap = new Map();
      for (const [k, cell] of solid.entries()) {
        if (!cell || !cell.puzzleGroup || !String(cell.puzzleGroup).startsWith('volc_')) continue;
        const [tx, ty] = k.split(',').map(Number);
        if (!volcMap.has(cell.puzzleGroup)) {
          volcMap.set(cell.puzzleGroup, { boulders: [], totems: [] });
        }
        const entry = volcMap.get(cell.puzzleGroup);
        if (cell.tileId === 'struct_volcanic_push_boulder') {
          entry.boulders.push({ tx, ty, key: k });
        } else if (cell.tileId === 'struct_volcanic_reset_totem') {
          entry.totems.push({ tx, ty, key: k, cell });
        }
      }

      let volcIdx = 1;
      for (const [groupId, data] of volcMap.entries()) {
        if (data.boulders.length === 0) continue;
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const b of data.boulders) {
          if (b.tx < minX) minX = b.tx;
          if (b.tx > maxX) maxX = b.tx;
          if (b.ty < minY) minY = b.ty;
          if (b.ty > maxY) maxY = b.ty;
        }
        for (const t of data.totems) {
          if (t.tx < minX) minX = t.tx;
          if (t.tx > maxX) maxX = t.tx;
          if (t.ty < minY) minY = t.ty;
          if (t.ty > maxY) maxY = t.ty;
        }

        // Expande a moldura para cobrir a fenda de lava vizinha
        found.push({
          id: `volcano_${groupId}`,
          type: 'volcano',
          puzzleGroup: groupId,
          title: `Desafio das Rochas Vulcânicas #${volcIdx++}`,
          subtitle: 'Comande o dragão para empurrar todas as rochas na lava e formar a ponte.',
          island: 'ilha_vulcanica',
          bounds: { minX: minX - 4, maxX: maxX + 4, minY: minY - 4, maxY: maxY + 4 },
          coreBounds: { minX, maxX, minY, maxY },
          boulderCoords: data.boulders.map(b => [b.tx, b.ty]),
          totemCoords: data.totems.map(t => [t.tx, t.ty]),
          parBlocks: 5,
          rewardXP: 95,
          rewardGold: 55
        });
      }

      // -----------------------------------------------------------------------
      // 3. STORM LIGHTNING CIRCUITS (Ilha Tempestuosa)
      // -----------------------------------------------------------------------
      const stormMap = new Map();
      for (const [k, cell] of solid.entries()) {
        if (!cell || cell.isRoot === false) continue;
        const gId = cell.puzzleGroup;
        if (!gId || !String(gId).startsWith('storm_')) continue;
        const [tx, ty] = k.split(',').map(Number);
        if (!stormMap.has(gId)) {
          stormMap.set(gId, { sources: [], pillars: [], gens: [], bridgeGroups: new Set(), hasLighthouse: false });
        }
        const entry = stormMap.get(gId);
        if (cell.tileId === 'struct_storm_power_source') {
          entry.sources.push({ tx, ty, key: k });
        } else if (cell.tileId === 'struct_thunder_pillar') {
          entry.pillars.push({ tx, ty, key: k });
        } else if (cell.tileId === 'struct_storm_generator') {
          entry.gens.push({ tx, ty, key: k, bridgeGroup: cell.bridgeGroup || null });
          if (cell.bridgeGroup) entry.bridgeGroups.add(cell.bridgeGroup);
        } else if (cell.tileId === 'struct_storm_lighthouse') {
          entry.gens.push({ tx, ty, key: k, bridgeGroup: null, isLighthouse: true });
          entry.hasLighthouse = true;
        }
      }

      let stormIdx = 1;
      for (const [groupId, data] of stormMap.entries()) {
        if (data.pillars.length === 0 && data.sources.length === 0) continue;
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        const allPts = [...data.sources, ...data.pillars, ...data.gens];
        for (const p of allPts) {
          if (p.tx < minX) minX = p.tx;
          if (p.tx > maxX) maxX = p.tx;
          if (p.ty < minY) minY = p.ty;
          if (p.ty > maxY) maxY = p.ty;
        }

        const isLighthouse = data.hasLighthouse || groupId === 'storm_lighthouse_circuit';
        found.push({
          id: `storm_${groupId}`,
          type: 'storm',
          puzzleGroup: groupId,
          title: isLighthouse
            ? 'Circuito do Farol da Tempestade'
            : `Circuito Elétrico #${stormIdx++}`,
          subtitle: isLighthouse
            ? 'Mova o dragão até os postes e gire os raios para acender o Farol Principal.'
            : 'Mova o dragão até os postes e gire os raios para energizar os geradores.',
          island: 'ilha_tempestade',
          bounds: { minX: minX - 2, maxX: maxX + 3, minY: minY - 2, maxY: maxY + 3 },
          coreBounds: { minX, maxX, minY, maxY },
          sources: data.sources,
          pillars: data.pillars,
          gens: data.gens,
          bridgeGroups: Array.from(data.bridgeGroups),
          isLighthouse,
          parBlocks: isLighthouse ? 6 : 5,
          rewardXP: isLighthouse ? 140 : 105,
          rewardGold: isLighthouse ? 80 : 60
        });
      }
    }

    this.puzzles = found;
  }

  /**
   * Chamado a cada frame no Play Mode para detectar entrada automática e animar o dragão.
   */
  update(dtSec) {
    const game = this.game;
    if (!game || game.mode !== 'play' || !game.player || !game.tileMap) return;
    if (game.indoorSceneManager?.isInIndoorScene()) {
      if (this.activePuzzle) this.exitPuzzle({ silent: true });
      return;
    }
    if (game.ferryVoyage?.active) return;

    // Escaneia puzzles caso ainda não tenham sido descobertos
    if (this.puzzles.length === 0 && game.tileMap.layers?.ground?.size > 0) {
      this.scanPuzzles(game.tileMap);
    }

    // Se há puzzle ativo, atualiza interpolação de movimento do dragão
    if (this.activePuzzle) {
      this._updateDragonAnim(dtSec);
      return;
    }

    // Não dispara durante diálogos ou modais de código abertos
    if (game.player.isDialogueActive) return;

    const ts = game.tileMap.tileSize || 64;
    const ptx = Math.floor((game.player.x + 32) / ts);
    const pty = Math.floor((game.player.y + 40) / ts);
    const iceTy = Math.floor((game.player.y + 52) / ts);
    const groundCell = game.tileMap.getTile('ground', ptx, iceTy);
    const isOnIce = groundCell?.tileId === 'tile_ground_ice';

    if (!isOnIce && groundCell && !game.tileMap.isWaterAt(ptx * ts + 32, iceTy * ts + 32, game.assetLoader) && !game.tileMap.isMagmaAt(ptx * ts + 32, iceTy * ts + 32, game.assetLoader)) {
      this.lastFirmTile = { tx: ptx, ty: iceTy };
    }

    const isAirborne = game.dragonManager?.isMounted?.() && (game.dragonManager.flightAltitude || 0) > 8;
    const inBattle = game.battleArena?.isActive();

    const now = Date.now();

    for (const puzzle of this.puzzles) {
      if (this.solvedIds.has(puzzle.id)) continue;
      const cdUntil = this.reentryCooldowns.get(puzzle.id) || 0;
      if (now < cdUntil) continue;

      if (puzzle.type === 'ice') {
        if (isOnIce && puzzle.iceSet.has(`${ptx},${iceTy}`)) {
          this.enterPuzzle(puzzle);
          return;
        }
      } else if (inBattle || isAirborne) {
        continue;
      } else if (puzzle.type === 'volcano') {
        // Verifica se ainda há rochas neste grupo
        const remaining = this._countVolcanicBoulders(puzzle.puzzleGroup);
        if (remaining === 0) {
          this.solvedIds.add(puzzle.id);
          this._saveSolvedToStorage();
          continue;
        }
        // Dispara ao se aproximar a até 2 tiles de qualquer rocha ou totem do puzzle
        let near = false;
        for (const [bx, by] of puzzle.boulderCoords) {
          if (Math.hypot(ptx - bx, pty - by) <= 2.2) { near = true; break; }
        }
        if (!near) {
          for (const [tx, ty] of puzzle.totemCoords) {
            if (Math.hypot(ptx - tx, pty - ty) <= 2.0) { near = true; break; }
          }
        }
        if (near) {
          this.enterPuzzle(puzzle);
          return;
        }
      } else if (puzzle.type === 'storm') {
        // Verifica se o circuito já está resolvido
        if (this._isStormPuzzleSolved(puzzle)) {
          this.solvedIds.add(puzzle.id);
          this._saveSolvedToStorage();
          continue;
        }
        let near = false;
        const targets = [...puzzle.sources, ...puzzle.pillars];
        for (const pt of targets) {
          // Pilares têm base em pt.ty + 1
          const py = pt.ty + (puzzle.pillars.includes(pt) ? 1 : 0);
          if (Math.hypot(ptx - pt.tx, pty - py) <= 2.3) { near = true; break; }
        }
        if (near) {
          this.enterPuzzle(puzzle);
          return;
        }
      }
    }
  }

  /**
   * Entra no modo de puzzle Lua: trava WASD, prepara dragão, tira snapshot e abre painel.
   */
  enterPuzzle(puzzle) {
    const game = this.game;
    if (!game || !puzzle || this.activePuzzle) return;

    const ts = game.tileMap.tileSize || 64;
    const player = game.player;
    const dm = game.dragonManager;

    // O gelo monta automaticamente o jogador em seu dragão, independentemente do modo atual.
    // Os demais puzzles ainda exigem um dragão solto para ser comandado à distância.
    const activeDragon = dm?.getActiveDragon?.();
    const canEnter = Boolean(activeDragon && (puzzle.type === 'ice' || dm.mode === 'follow'));
    if (!canEnter) {
      const now = Date.now();
      this.reentryCooldowns.set(puzzle.id, now + 3500);
      if (!this._lastFreeDragonWarnAt || now - this._lastFreeDragonWarnAt > 3200) {
        this._lastFreeDragonWarnAt = now;
        const msg = !activeDragon
          ? 'Você precisa de um dragão para ativar este puzzle!'
          : (dm.mode === 'mounted'
            ? 'Desmonte e deixe seu dragão solto (seguindo você) para iniciar este puzzle!'
            : 'Solte seu dragão para iniciar este puzzle!');
        game.showToast?.(msg, 3400);
      }
      return;
    }

    if (puzzle.type === 'ice' && game.battleArena?.isActive()) {
      game.battleArena.fleeBattle(player, dm);
    }
    this.activePuzzle = puzzle;
    this.isRunning = false;
    this.activeBlockId = null;
    this._runToken++;

    // Zera teclas pressionadas do jogador para travar movimento suavemente
    if (player.keys) {
      Object.keys(player.keys).forEach(k => { player.keys[k] = false; });
    }
    if (Array.isArray(player.moveStack)) player.moveStack.length = 0;
    player.isSlidingOnIce = false;
    player.iceSlideDir = null;

    // Salva posição original do jogador e do dragão
    this.entryPlayerPos = {
      x: player.x,
      y: player.y,
      direction: player.direction || 'south'
    };

    this.entryDragonState = dm ? {
      mode: dm.mode,
      x: dm.x,
      y: dm.y,
      direction: dm.direction || 'south',
      flightAltitude: dm.flightAltitude || 0,
      targetFlightAltitude: dm.targetFlightAltitude || 0
    } : null;

    this._ensureDragonAvailable();

    const ptx = Math.floor((player.x + 32) / ts);
    const pty = Math.floor((player.y + (puzzle.type === 'ice' ? 52 : 40)) / ts);

    if (puzzle.type === 'ice') {
      // Coloca o jogador + dragão montado na borda de entrada (último tile firme ou entrada do gelo)
      const startTile = (this.lastFirmTile && Math.hypot(this.lastFirmTile.tx - ptx, this.lastFirmTile.ty - pty) <= 2.5)
        ? { ...this.lastFirmTile }
        : { tx: ptx, ty: pty };

      // Calcula tiles de saída (tiles firmes adjacentes ao gelo, longe da entrada)
      puzzle.exitTiles = this._computeIceExitTiles(puzzle, startTile);

      this.dragonGridPos = { tx: startTile.tx, ty: startTile.ty };
      this.dragonVisualPos = { x: startTile.tx * ts, y: startTile.ty * ts };

      // Monta no dragão no chão para atravessar o gelo juntos
      if (dm) {
        dm.mode = 'mounted';
        dm.flightAltitude = 0;
        dm.targetFlightAltitude = 0;
        dm.puzzleControlActive = true;
        dm.x = this.dragonVisualPos.x;
        dm.y = this.dragonVisualPos.y;
      }
      player.x = this.dragonVisualPos.x;
      player.y = this.dragonVisualPos.y;
      player.isMounted = true;
    } else {
      // Volcano & Storm: herói fica parado na entrada, dragão se move sozinho!
      if (dm) {
        if (dm.mode === 'mounted') {
          dm.mode = 'follow';
          player.isMounted = false;
        }
        dm.flightAltitude = 0;
        dm.targetFlightAltitude = 0;
        dm.puzzleControlActive = true;
      }

      // Escolhe um tile inicial limpo e caminhável para o dragão próximo ao jogador
      const startTile = this._findBestDragonStartTile(ptx, pty, puzzle);
      this.dragonGridPos = { tx: startTile.tx, ty: startTile.ty };
      this.dragonVisualPos = { x: startTile.tx * ts, y: startTile.ty * ts };
      if (dm) {
        dm.x = this.dragonVisualPos.x;
        dm.y = this.dragonVisualPos.y;
        dm.targetX = dm.x;
        dm.targetY = dm.y;
        dm.state = 'idle';
      }
    }

    // Captura snapshot do estado inicial para resets determinísticos
    this.initialSnapshot = this._captureSnapshot(puzzle);

    this.statusKind = 'info';
    this.statusMessage = puzzle.subtitle;

    soundFX?.playPop?.(1.15);
    this.ui?.open(puzzle, this);
  }

  /**
   * Sai do modo puzzle (cancelando ou após concluir).
   */
  exitPuzzle({ solved = false, silent = false } = {}) {
    const game = this.game;
    const puzzle = this.activePuzzle;
    if (!puzzle) return;

    this._runToken++;
    this.isRunning = false;
    this.dragonAnim = null;
    this.activeBlockId = null;

    const dm = game?.dragonManager;
    const player = game?.player;

    if (!solved) {
      // Restaura o estado do puzzle (rochas/postes) se o jogador desistiu no meio
      this._restoreSnapshot(puzzle, this.initialSnapshot);

      // Recoloca jogador fora da área de gatilho para evitar re-entrada imediata
      if (player) {
        if (puzzle.type === 'ice' && this.lastFirmTile) {
          const ts = game.tileMap.tileSize || 64;
          player.x = this.lastFirmTile.tx * ts;
          player.y = this.lastFirmTile.ty * ts;
        } else if (this.entryPlayerPos) {
          player.x = this.entryPlayerPos.x;
          player.y = this.entryPlayerPos.y;
        }
      }

      // Cooldown de 4 segundos para o jogador poder se afastar tranquilamente
      this.reentryCooldowns.set(puzzle.id, Date.now() + 4000);

      if (dm && this.entryDragonState) {
        dm.mode = this.entryDragonState.mode;
        dm.x = this.entryDragonState.x;
        dm.y = this.entryDragonState.y;
        dm.direction = this.entryDragonState.direction;
        dm.flightAltitude = this.entryDragonState.flightAltitude || 0;
        dm.targetFlightAltitude = this.entryDragonState.targetFlightAltitude || 0;
        dm.puzzleControlActive = false;
        if (player) {
          player.isMounted = (dm.mode === 'mounted');
          if (player.isMounted) {
            dm.x = player.x;
            dm.y = player.y;
          }
        }
      }
    } else {
      // Resolvido! Libera o dragão de volta ao controle normal
      if (dm) {
        dm.puzzleControlActive = false;
        if (puzzle.type === 'ice' && player) {
          // Herói e dragão chegaram juntos no outro lado do gelo!
          player.x = this.dragonVisualPos.x;
          player.y = this.dragonVisualPos.y;
          dm.x = player.x;
          dm.y = player.y;
        } else if (player) {
          // No Volcano/Storm, mantém o dragão no modo follow retornando ao herói
          dm.mode = 'follow';
          player.isMounted = false;
        }
      }
    }

    this.activePuzzle = null;
    this.initialSnapshot = null;
    this.ui?.close();

    if (!silent && !solved) {
      game?.showToast?.('Você saiu do modo puzzle. Controles WASD restaurados!', 2600);
    }
  }

  /**
   * Reseta o puzzle atual (dragão, rochas, postes) mantendo os blocos do jogador intactos.
   */
  resetCurrentPuzzle({ silent = false } = {}) {
    if (!this.activePuzzle) return;
    this._runToken++;
    this.isRunning = false;
    this.dragonAnim = null;
    this.activeBlockId = null;

    this._restoreSnapshot(this.activePuzzle, this.initialSnapshot);
    this.statusKind = 'info';
    this.statusMessage = 'Puzzle reiniciado! Ajuste sua função Lua e clique em Executar.';
    this.ui?.updateExecutionState({
      isRunning: false,
      activeBlockId: null,
      statusKind: this.statusKind,
      statusMessage: this.statusMessage
    });

    if (!silent) {
      soundFX?.playPop?.(0.95);
    }
  }

  /**
   * Executa a lista de blocos montada pelo jogador de forma determinística.
   * Cada bloco tem formato:
   *  - { id, type: 'move', dir: 'up'|'down'|'left'|'right', steps: number }
   *  - { id, type: 'rotate', times: number }
   *  - { id, type: 'repeat', count: number, children: [...] }
   */
  async executeBlocks(blocks) {
    if (!this.activePuzzle) return;
    const puzzle = this.activePuzzle;

    if (!Array.isArray(blocks) || blocks.length === 0) {
      this.statusKind = 'retry';
      this.statusMessage = 'Adicione pelo menos um bloco dentro da função comandar_dragao()!';
      this.ui?.updateExecutionState({
        isRunning: false,
        activeBlockId: null,
        statusKind: this.statusKind,
        statusMessage: this.statusMessage
      });
      return;
    }

    // Execução determinística: restaura o início do puzzle antes de rodar a função completa
    this._runToken++;
    const myToken = this._runToken;
    this._restoreSnapshot(puzzle, this.initialSnapshot);

    this.isRunning = true;
    this.statusKind = 'running';
    this.statusMessage = 'Executando comandar_dragao()...';
    this.ui?.updateExecutionState({
      isRunning: true,
      activeBlockId: null,
      statusKind: this.statusKind,
      statusMessage: this.statusMessage
    });

    // Conta blocos usados para avaliar a Meta de Eficiência (Par de Blocos)
    const usedBlockCount = this.countBlocks(blocks);
    const execState = { stepsExecuted: 0, maxSteps: 140, bumped: false, solvedEarly: false };
    await this._runBlockTree(blocks, myToken, execState);

    if (this._runToken !== myToken || !this.activePuzzle) return;

    this.isRunning = false;
    this.activeBlockId = null;

    if (execState.solvedEarly || this._checkPuzzleSolved(puzzle)) {
      await this._handlePuzzleSolved(puzzle, myToken, usedBlockCount);
      return;
    }

    // Não resolveu ainda: mantém blocos intactos, mostra feedback amigável e aguarda ou reseta suavemente
    this.statusKind = 'retry';
    this.statusMessage = execState.bumped
      ? 'O dragão encontrou um obstáculo ou não completou o objetivo. Ajuste os blocos e tente de novo!'
      : 'Quase lá! A função terminou antes de concluir o puzzle. Ajuste os blocos e clique em Executar.';
    this.ui?.updateExecutionState({
      isRunning: false,
      activeBlockId: null,
      statusKind: this.statusKind,
      statusMessage: this.statusMessage
    });

    // Pequena pausa para o jogador ver onde o dragão parou, depois reseta ao início
    await this._sleep(1150, myToken);
    if (this._runToken !== myToken || !this.activePuzzle || this.isRunning) return;
    this._restoreSnapshot(puzzle, this.initialSnapshot);
  }

  countBlocks(blocks = []) {
    let total = 0;
    for (const b of blocks) {
      total += 1;
      if (Array.isArray(b.children) && b.children.length > 0) {
        total += this.countBlocks(b.children);
      }
    }
    return total;
  }

  evaluateSensor(sensorName) {
    const tileMap = this.game?.tileMap;
    if (!tileMap) return false;
    const { tx, ty } = this.dragonGridPos;

    if (sensorName === 'rocha_a_frente') {
      const facing = this.game?.dragonManager?.direction || 'east';
      const fMap = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] };
      const [fdx, fdy] = fMap[facing] || [1, 0];
      const frontCell = tileMap.getTile('solid', tx + fdx, ty + fdy);
      if (frontCell && frontCell.tileId === 'struct_volcanic_push_boulder') return true;
      // Também verifica adjacentes imediatos para experiência amigável
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const c = tileMap.getTile('solid', tx + dx, ty + dy);
        if (c && c.tileId === 'struct_volcanic_push_boulder') return true;
      }
      return false;
    }

    if (sensorName === 'poste_desligado') {
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0, -2]]) {
        const c = tileMap.getTile('solid', tx + dx, ty + dy);
        if (c && c.tileId === 'struct_thunder_pillar') {
          return !c.powered;
        }
      }
      return false;
    }

    return false;
  }

  async _runBlockTree(blocks, token, state) {
    const puzzle = this.activePuzzle;
    if (!puzzle || !Array.isArray(blocks)) return;

    for (const b of blocks) {
      if (this._runToken !== token || !this.activePuzzle || state.solvedEarly || state.stepsExecuted >= state.maxSteps) {
        return;
      }

      if (b.type === 'repeat') {
        const count = Math.max(1, Math.min(20, parseInt(b.count, 10) || 1));
        const children = Array.isArray(b.children) ? b.children : [];
        for (let i = 0; i < count; i++) {
          await this._runBlockTree(children, token, state);
          if (this._runToken !== token || !this.activePuzzle || state.solvedEarly || state.stepsExecuted >= state.maxSteps) {
            return;
          }
        }
      } else if (b.type === 'if_sensor') {
        this.activeBlockId = b.id;
        const condResult = this.evaluateSensor(b.sensor);
        this.ui?.updateExecutionState({
          isRunning: true,
          activeBlockId: b.id,
          statusKind: 'running',
          statusMessage: `Verificando if ${b.sensor}() -> ${condResult ? 'true' : 'false'}`
        });
        await this._sleep(160, token);
        if (this._runToken !== token || !this.activePuzzle) return;
        if (condResult && Array.isArray(b.children) && b.children.length > 0) {
          await this._runBlockTree(b.children, token, state);
        }
      } else if (b.type === 'move') {
        state.stepsExecuted++;
        const dirInfo = DIR_VECTORS[b.dir] || DIR_VECTORS.right;
        const steps = puzzle.type === 'ice' ? 1 : Math.max(1, Math.min(25, parseInt(b.steps, 10) || 1));
        this.activeBlockId = b.id;
        this.ui?.updateExecutionState({
          isRunning: true,
          activeBlockId: b.id,
          statusKind: 'running',
          statusMessage: puzzle.type === 'ice' ? `Executando ${dirInfo.luaFn}()...` : `Executando ${dirInfo.luaFn}(${steps})...`
        });
        const res = await this._executeMoveStep(b.dir, steps, token);
        if (this._runToken !== token || !this.activePuzzle) return;
        if (res.bumped) state.bumped = true;
      } else if (b.type === 'rotate') {
        state.stepsExecuted++;
        const times = Math.max(1, Math.min(4, parseInt(b.times, 10) || 1));
        this.activeBlockId = b.id;
        this.ui?.updateExecutionState({
          isRunning: true,
          activeBlockId: b.id,
          statusKind: 'running',
          statusMessage: times > 1 ? `Executando girar_raio(${times})...` : 'Executando girar_raio()...'
        });
        const res = await this._executeRotateStep(times, token);
        if (this._runToken !== token || !this.activePuzzle) return;
        if (res.missed) state.bumped = true;
      }

      if (this._checkPuzzleSolved(puzzle)) {
        state.solvedEarly = true;
        return;
      }
    }
  }

  _flattenBlocks(blocks, out = []) {
    const MAX_STEPS = 140;
    for (const b of blocks) {
      if (out.length >= MAX_STEPS) break;
      if (b.type === 'repeat') {
        const count = Math.max(1, Math.min(20, parseInt(b.count, 10) || 1));
        const children = Array.isArray(b.children) ? b.children : [];
        for (let i = 0; i < count; i++) {
          this._flattenBlocks(children, out);
          if (out.length >= MAX_STEPS) break;
        }
      } else if (b.type === 'move') {
        const dirInfo = DIR_VECTORS[b.dir] || DIR_VECTORS.right;
        const steps = this.activePuzzle?.type === 'ice'
          ? 1
          : Math.max(1, Math.min(25, parseInt(b.steps, 10) || 1));
        out.push({
          kind: 'move',
          blockId: b.id,
          dir: b.dir,
          steps,
          label: this.activePuzzle?.type === 'ice'
            ? `Executando ${dirInfo.luaFn}()...`
            : `Executando ${dirInfo.luaFn}(${steps})...`
        });
      } else if (b.type === 'rotate') {
        const times = Math.max(1, Math.min(4, parseInt(b.times, 10) || 1));
        out.push({
          kind: 'rotate',
          blockId: b.id,
          times,
          label: times > 1 ? `Executando girar_raio(${times})...` : 'Executando girar_raio()...'
        });
      }
    }
    return out;
  }

  async _executeMoveStep(dir, steps, token) {
    const puzzle = this.activePuzzle;
    const game = this.game;
    const tileMap = game.tileMap;
    const ts = tileMap.tileSize || 64;
    const vec = DIR_VECTORS[dir] || DIR_VECTORS.right;

    this._setDragonDirection(vec.facing);

    if (puzzle.type === 'ice') {
      // Desliza no gelo até bater em obstáculo ou pisar em tile firme (não-gelo)!
      let movedAny = false;
      let maxSlide = 48;
      while (maxSlide-- > 0) {
        if (this._runToken !== token) return { bumped: false };
        const nx = this.dragonGridPos.tx + vec.dx;
        const ny = this.dragonGridPos.ty + vec.dy;

        if (!this._isTileWalkableForDragon(nx, ny, { allowIce: true })) {
          if (!movedAny) {
            game.camera?.shake?.(0.14, 4, vec.dx, vec.dy);
            soundFX?.playPop?.(0.5);
            return { bumped: true };
          }
          // Bateu no obstáculo após deslizar — para no tile atual
          soundFX?.playPop?.(0.68);
          return { bumped: false };
        }

        await this._animateDragonToTile(nx, ny, 0.115, token);
        if (this._runToken !== token) return { bumped: false };
        movedAny = true;

        // Se chegou em um tile firme (não é gelo), para de deslizar!
        const gCell = tileMap.getTile('ground', nx, ny);
        if (!gCell || gCell.tileId !== 'tile_ground_ice') {
          soundFX?.playPop?.(1.05);
          return { bumped: false };
        }
      }
      return { bumped: false };
    }

    // Volcano & Storm: anda `steps` tiles, empurrando rochas se for Volcano
    let bumped = false;
    for (let s = 0; s < steps; s++) {
      if (this._runToken !== token) return { bumped };
      const nx = this.dragonGridPos.tx + vec.dx;
      const ny = this.dragonGridPos.ty + vec.dy;

      // Caso Volcano: verifica se há rocha empurrável no tile alvo
      if (puzzle.type === 'volcano') {
        const solidCell = tileMap.getTile('solid', nx, ny);
        if (solidCell && solidCell.tileId === 'struct_volcanic_push_boulder') {
          const pushed = game.tryPushVolcanicBoulder(nx, ny, vec.dx, vec.dy);
          if (pushed) {
            await this._animateDragonToTile(nx, ny, 0.21, token);
            if (this._runToken !== token) return { bumped };
            continue;
          } else {
            game.camera?.shake?.(0.16, 4.5, vec.dx, vec.dy);
            soundFX?.playPop?.(0.48);
            bumped = true;
            break;
          }
        }
      }

      if (!this._isTileWalkableForDragon(nx, ny, { allowIce: true })) {
        game.camera?.shake?.(0.15, 4, vec.dx, vec.dy);
        soundFX?.playPop?.(0.5);
        bumped = true;
        break;
      }

      await this._animateDragonToTile(nx, ny, 0.175, token);
      if (this._runToken !== token) return { bumped };
    }

    return { bumped };
  }

  async _executeRotateStep(times, token) {
    const game = this.game;
    const tileMap = game.tileMap;
    const target = this._findAdjacentStormTarget(this.dragonGridPos.tx, this.dragonGridPos.ty);

    if (!target) {
      game.camera?.shake?.(0.15, 4, 0, 1);
      soundFX?.playPop?.(0.45);
      return { missed: true };
    }

    // Vira o dragão para o poste
    const dx = target.tx - this.dragonGridPos.tx;
    const dy = target.ty - this.dragonGridPos.ty;
    if (Math.abs(dx) >= Math.abs(dy)) {
      this._setDragonDirection(dx >= 0 ? 'east' : 'west');
    } else {
      this._setDragonDirection(dy >= 0 ? 'south' : 'north');
    }

    for (let i = 0; i < times; i++) {
      if (this._runToken !== token) return { missed: false };
      game.rotateStormLampAt(target.rootX, target.rootY, target.cell);

      // Partículas elétricas no poste
      const ts = tileMap.tileSize || 64;
      const cx = target.rootX * ts + 32;
      const cy = target.rootY * ts + 32;
      for (let p = 0; p < 10; p++) {
        tileMap.groundParticles.push({
          x: cx + (Math.random() - 0.5) * 24,
          y: cy + (Math.random() - 0.5) * 24,
          vx: (Math.random() - 0.5) * 70,
          vy: (Math.random() - 0.5) * 70,
          color: p % 2 === 0 ? '#38bdf8' : '#fde047',
          size: 3 + Math.random() * 2.5,
          life: 0,
          maxLife: 0.42
        });
      }

      await this._sleep(290, token);
    }

    return { missed: false };
  }

  async _handlePuzzleSolved(puzzle, token, usedBlockCount = 99) {
    const game = this.game;
    const isFirstTime = !this.solvedIds.has(puzzle.id);
    this.solvedIds.add(puzzle.id);
    this._saveSolvedToStorage();

    const parLimit = puzzle.parBlocks || 5;
    const earnedEfficiencyStar = usedBlockCount <= parLimit;
    if (earnedEfficiencyStar) {
      this.efficiencyStars.add(puzzle.id);
      this._saveSolvedToStorage();
    }
    const baseXP = puzzle.rewardXP || 90;
    const baseGold = puzzle.rewardGold || 50;
    const finalXP = earnedEfficiencyStar ? Math.round(baseXP * 1.5) : baseXP;
    const finalGold = earnedEfficiencyStar ? Math.round(baseGold * 1.5) : baseGold;

    this.statusKind = 'success';
    this.statusMessage = earnedEfficiencyStar
      ? `Estrela de Eficiência! Resolvido em ${usedBlockCount}/${parLimit} blocos (+50% bônus)!`
      : 'Excelente! Sua função Lua resolveu o desafio!';
    this.ui?.updateExecutionState({
      isRunning: false,
      activeBlockId: null,
      statusKind: 'success',
      statusMessage: this.statusMessage
    });

    if (earnedEfficiencyStar) {
      soundFX?.playFanfare?.();
    } else {
      soundFX?.playPop?.(1.55);
    }

    if (isFirstTime && game?.grantReward) {
      const ts = game.tileMap?.tileSize || 64;
      game.grantReward({
        xp: finalXP,
        gold: finalGold,
        items: [],
        alreadyCreditedCurrency: false,
        originWorldPos: {
          x: this.dragonVisualPos.x + ts * 0.5,
          y: this.dragonVisualPos.y + ts * 0.3
        }
      });
    }

    game?.triggerAutoSave?.();

    await this._sleep(1350, token);
    if (this._runToken !== token) return;

    this.exitPuzzle({ solved: true, silent: true });
    const starText = earnedEfficiencyStar ? ' (Estrela de Eficiência +50%!)' : '';
    game?.showToast?.(`Puzzle concluído com Lua${starText} +${finalXP} XP e +${finalGold} Moedas!`, 4500);
  }

  // ---------------------------------------------------------------------------
  // VERIFICAÇÃO DE VITÓRIA & SNAPSHOTS
  // ---------------------------------------------------------------------------

  _checkPuzzleSolved(puzzle) {
    if (!puzzle) return false;
    if (puzzle.type === 'ice') {
      const key = `${this.dragonGridPos.tx},${this.dragonGridPos.ty}`;
      if (puzzle.exitTiles.some(t => t.key === key)) return true;
      // Fallback: se chegou em qualquer tile firme (não-gelo) a >= 4 tiles do ponto de entrada
      const gCell = this.game.tileMap?.getTile('ground', this.dragonGridPos.tx, this.dragonGridPos.ty);
      if (gCell && gCell.tileId !== 'tile_ground_ice' && this.initialSnapshot?.dragonStart) {
        const dist = Math.abs(this.dragonGridPos.tx - this.initialSnapshot.dragonStart.tx)
          + Math.abs(this.dragonGridPos.ty - this.initialSnapshot.dragonStart.ty);
        if (dist >= 4) return true;
      }
      return false;
    }
    if (puzzle.type === 'volcano') {
      return this._isVolcanicBridgeComplete(puzzle);
    }
    if (puzzle.type === 'storm') {
      return this._isStormPuzzleSolved(puzzle);
    }
    return false;
  }

  _countVolcanicBoulders(groupId) {
    const solid = this.game?.tileMap?.layers?.solid;
    if (!solid) return 0;
    let count = 0;
    for (const cell of solid.values()) {
      if (cell && cell.tileId === 'struct_volcanic_push_boulder' && cell.puzzleGroup === groupId) {
        count++;
      }
    }
    return count;
  }

  /**
   * Valida se os blocos de basalto resfriado (tile_ground_basalt_cooled) deste puzzle
   * realmente formam uma ponte contínua conectando DOIS lados da lava que antes eram separados.
   */
  _isVolcanicBridgeComplete(puzzle) {
    const tileMap = this.game?.tileMap;
    const ground = tileMap?.layers?.ground;
    if (!ground || !puzzle?.puzzleGroup) return false;

    const ts = tileMap.tileSize || 64;
    const bridgeSet = new Set();
    const bridgeCoords = [];

    for (const [k, cell] of ground.entries()) {
      if (cell && cell.tileId === 'tile_ground_basalt_cooled' && cell.puzzleGroup === puzzle.puzzleGroup) {
        bridgeSet.add(k);
        const [tx, ty] = k.split(',').map(Number);
        bridgeCoords.push([tx, ty, k]);
      }
    }

    // Sem nenhum tile de ponte criado, nunca está resolvido
    if (bridgeCoords.length === 0) return false;

    const isFirmShore = (tx, ty) => {
      const k = `${tx},${ty}`;
      if (bridgeSet.has(k)) return false;
      const g = ground.get(k);
      if (!g) return false;
      if (tileMap.isMagmaAt(tx * ts + 32, ty * ts + 32, this.game.assetLoader)) return false;
      if (tileMap.isWaterAt(tx * ts + 32, ty * ts + 32, this.game.assetLoader)) return false;
      if (tileMap.layers.solid?.has(k) || tileMap.layers.colliders?.has(k)) return false;
      return true;
    };

    // Verifica se dois tiles de margem eram desconectados sem usar a ponte (BFS local de até 48 passos)
    const areShoresConnectedWithoutBridge = (start, goal) => {
      const visited = new Set([`${start[0]},${start[1]}`]);
      const queue = [[start[0], start[1], 0]];
      const goalKey = `${goal[0]},${goal[1]}`;
      while (queue.length > 0) {
        const [cx, cy, dist] = queue.shift();
        if (dist >= 16) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx + dx;
          const ny = cy + dy;
          const nk = `${nx},${ny}`;
          if (nk === goalKey) return true;
          if (visited.has(nk)) continue;
          if (!isFirmShore(nx, ny)) continue;
          visited.add(nk);
          queue.push([nx, ny, dist + 1]);
        }
      }
      return false;
    };

    // Agrupa os tiles de ponte em componentes conectados ortogonalmente
    const seenBridge = new Set();
    for (const [bx, by, bk] of bridgeCoords) {
      if (seenBridge.has(bk)) continue;
      const comp = [];
      const q = [[bx, by, bk]];
      seenBridge.add(bk);
      while (q.length > 0) {
        const [cx, cy, ck] = q.shift();
        comp.push([cx, cy]);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nk = `${cx + dx},${cy + dy}`;
          if (bridgeSet.has(nk) && !seenBridge.has(nk)) {
            seenBridge.add(nk);
            q.push([cx + dx, cy + dy, nk]);
          }
        }
      }

      // Coleta todas as margens firmes adjacentes a este componente de ponte
      const shores = [];
      const shoreKeys = new Set();
      for (const [cx, cy] of comp) {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const sx = cx + dx;
          const sy = cy + dy;
          const sk = `${sx},${sy}`;
          if (!shoreKeys.has(sk) && isFirmShore(sx, sy)) {
            shoreKeys.add(sk);
            shores.push([sx, sy]);
          }
        }
      }

      // Se a ponte conecta pelo menos duas margens que não eram conectadas sem a ponte -> RESOLVIDO!
      for (let i = 0; i < shores.length; i++) {
        for (let j = i + 1; j < shores.length; j++) {
          if (!areShoresConnectedWithoutBridge(shores[i], shores[j])) {
            return true;
          }
        }
      }
    }

    return false;
  }

  _isStormPuzzleSolved(puzzle) {
    const tileMap = this.game?.tileMap;
    if (!tileMap || typeof tileMap.recomputeStormCircuits !== 'function') return false;
    const { bridgeGroups, lighthousePowered } = tileMap.recomputeStormCircuits();
    if (puzzle.isLighthouse) {
      return Boolean(lighthousePowered || this.game.stormLighthouseLit);
    }
    if (puzzle.bridgeGroups && puzzle.bridgeGroups.length > 0) {
      return puzzle.bridgeGroups.every(bg => {
        const info = bridgeGroups?.[bg];
        return (info && info.total > 0 && info.powered >= info.total)
          || this.game.stormPoweredBridges?.has(bg);
      });
    }
    return false;
  }

  _captureSnapshot(puzzle) {
    const tileMap = this.game.tileMap;
    const snap = {
      dragonStart: { ...this.dragonGridPos },
      boulders: [],
      cooledBasalt: [],
      stormCells: []
    };

    if (puzzle.type === 'volcano' && tileMap?.layers) {
      for (const [k, c] of tileMap.layers.solid.entries()) {
        if (c && c.tileId === 'struct_volcanic_push_boulder' && c.puzzleGroup === puzzle.puzzleGroup) {
          snap.boulders.push({ key: k, cell: { ...c } });
        }
      }
      for (const [k, c] of tileMap.layers.ground.entries()) {
        if (c && c.tileId === 'tile_ground_basalt_cooled' && c.puzzleGroup === puzzle.puzzleGroup) {
          snap.cooledBasalt.push({ key: k, cell: { ...c } });
        }
      }
    }

    if (puzzle.type === 'storm' && tileMap?.layers) {
      for (const [k, c] of tileMap.layers.solid.entries()) {
        if (!c || c.isRoot === false || c.puzzleGroup !== puzzle.puzzleGroup) continue;
        if (c.tileId === 'struct_thunder_pillar' || c.tileId === 'struct_storm_power_source') {
          snap.stormCells.push({
            key: k,
            beamDir: c.beamDir,
            beamDirs: Array.isArray(c.beamDirs) ? [...c.beamDirs] : null,
            rotation: c.rotation || 0
          });
        }
      }
    }

    return snap;
  }

  _restoreSnapshot(puzzle, snap) {
    if (!puzzle || !snap) return;
    const game = this.game;
    const tileMap = game.tileMap;
    const ts = tileMap?.tileSize || 64;

    // Restaura posição do dragão
    this.dragonGridPos = { ...snap.dragonStart };
    this.dragonVisualPos = { x: snap.dragonStart.tx * ts, y: snap.dragonStart.ty * ts };
    this.dragonAnim = null;

    if (game.dragonManager) {
      game.dragonManager.x = this.dragonVisualPos.x;
      game.dragonManager.y = this.dragonVisualPos.y;
      game.dragonManager.targetX = this.dragonVisualPos.x;
      game.dragonManager.targetY = this.dragonVisualPos.y;
      game.dragonManager.state = puzzle.type === 'ice' ? 'mounted' : 'idle';
    }
    if (puzzle.type === 'ice' && game.player) {
      game.player.x = this.dragonVisualPos.x;
      game.player.y = this.dragonVisualPos.y;
    }

    if (puzzle.type === 'volcano' && tileMap?.layers) {
      // Restaura lavas resfriadas criadas durante a tentativa
      const originalCooledKeys = new Set(snap.cooledBasalt.map(item => item.key));
      for (const [k, c] of Array.from(tileMap.layers.ground.entries())) {
        if (c && c.tileId === 'tile_ground_basalt_cooled' && c.puzzleGroup === puzzle.puzzleGroup && !originalCooledKeys.has(k)) {
          const [x, y] = k.split(',').map(Number);
          tileMap.layers.ground.set(k, {
            tileId: c.originLavaTileId || 'magma-stylized',
            isRoot: true,
            rootX: x,
            rootY: y,
            rotation: 0,
            flipX: false
          });
        }
      }
      // Remove rochas atuais do grupo e recoloca as originais
      for (const [k, c] of Array.from(tileMap.layers.solid.entries())) {
        if (c && c.tileId === 'struct_volcanic_push_boulder' && c.puzzleGroup === puzzle.puzzleGroup) {
          tileMap.layers.solid.delete(k);
        }
      }
      for (const item of snap.boulders) {
        tileMap.layers.solid.set(item.key, { ...item.cell });
      }
      tileMap.invalidateSpatialCaches();
    }

    if (puzzle.type === 'storm' && tileMap?.layers) {
      for (const item of snap.stormCells) {
        const cell = tileMap.layers.solid.get(item.key);
        if (!cell) continue;
        if (item.beamDirs) {
          cell.beamDirs = [...item.beamDirs];
        } else if (item.beamDir !== undefined) {
          cell.beamDir = item.beamDir;
        }
        cell.rotation = item.rotation;
      }
      if (typeof tileMap.recomputeStormCircuits === 'function') {
        tileMap.recomputeStormCircuits();
      }
    }
  }

  // ---------------------------------------------------------------------------
  // HELPERS DE GEOMETRIA, COLISÃO E ANIMAÇÃO
  // ---------------------------------------------------------------------------

  _ensureDragonAvailable() {
    const dm = this.game?.dragonManager;
    if (!dm) return;
    const active = dm.getActiveDragon?.();
    if (active) {
      if (dm.mode === 'none') {
        dm.setMode?.('follow');
      }
      return;
    }

    const party = dm.getParty?.() || dm.dragonParty || [];
    if (party.length > 0 && party[0]?.id) {
      dm.setActiveDragon?.(party[0].id);
      dm.setMode?.('follow');
    }
  }

  _computeIceExitTiles(puzzle, entryTile) {
    const tileMap = this.game.tileMap;
    const ts = tileMap.tileSize || 64;
    const candidates = new Map();

    for (const iceKey of puzzle.iceSet) {
      const [ix, iy] = iceKey.split(',').map(Number);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = ix + dx;
        const ny = iy + dy;
        const nk = `${nx},${ny}`;
        if (puzzle.iceSet.has(nk) || candidates.has(nk)) continue;
        if (!this._isTileWalkableForDragon(nx, ny, { allowIce: false })) continue;
        const dist = Math.abs(nx - entryTile.tx) + Math.abs(ny - entryTile.ty);
        candidates.set(nk, { tx: nx, ty: ny, key: nk, dist });
      }
    }

    const all = Array.from(candidates.values());
    // Considera saída qualquer tile firme na borda oposta/distante (>= 4 tiles de Manhattan da entrada)
    const far = all.filter(c => c.dist >= 4);
    if (far.length > 0) return far;

    // Fallback: metade mais distante dos tiles de borda
    all.sort((a, b) => b.dist - a.dist);
    return all.slice(0, Math.max(1, Math.ceil(all.length / 2)));
  }

  _findBestDragonStartTile(ptx, pty, puzzle) {
    const offsets = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
    for (const [dx, dy] of offsets) {
      const tx = ptx + dx;
      const ty = pty + dy;
      if (this._isTileWalkableForDragon(tx, ty, { allowIce: true })) {
        return { tx, ty };
      }
    }
    return { tx: ptx, ty: pty };
  }

  _isTileWalkableForDragon(tx, ty, { allowIce = true } = {}) {
    const game = this.game;
    const tileMap = game?.tileMap;
    if (!tileMap) return false;
    const ts = tileMap.tileSize || 64;
    const k = tileMap.getKey(tx, ty);

    const gCell = tileMap.layers.ground?.get(k);
    if (!gCell) return false;
    if (!allowIce && gCell.tileId === 'tile_ground_ice') return false;

    if (tileMap.layers.colliders?.has(k)) return false;

    const sCell = tileMap.layers.solid?.get(k);
    if (sCell) {
      // Pontes e pisos passáveis no solid (se houver) têm collider.enabled === false
      if (!(sCell.collider && sCell.collider.enabled === false)) {
        return false;
      }
    }

    const cx = tx * ts + ts * 0.5;
    const cy = ty * ts + ts * 0.5;
    if (tileMap.isWaterAt(cx, cy, game.assetLoader)) return false;
    if (tileMap.isMagmaAt(cx, cy, game.assetLoader)) return false;

    return true;
  }

  _findAdjacentStormTarget(dtx, dty) {
    const tileMap = this.game?.tileMap;
    if (!tileMap?.layers?.solid) return null;

    const dir = this.game.dragonManager?.direction || 'south';
    const facingVec = dir === 'north' ? [0, -1] : dir === 'east' ? [1, 0] : dir === 'west' ? [-1, 0] : [0, 1];

    let best = null;
    const seen = new Set();

    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const tx = dtx + dx;
        const ty = dty + dy;
        const cell = tileMap.getTile('solid', tx, ty);
        if (!cell) continue;
        if (cell.tileId !== 'struct_thunder_pillar' && cell.tileId !== 'struct_storm_power_source') continue;

        const rootX = cell.rootX ?? tx;
        const rootY = cell.rootY ?? ty;
        const rKey = `${rootX},${rootY}`;
        if (seen.has(rKey)) continue;
        seen.add(rKey);

        const rootCell = tileMap.getTile('solid', rootX, rootY) || cell;
        // Calcula distância ao tile mais próximo ocupado pelo objeto (pilares ocupam rootY e rootY+1)
        const baseY = rootCell.tileId === 'struct_thunder_pillar' ? (rootY + 1) : rootY;
        const distTop = Math.hypot(dtx - rootX, dty - rootY);
        const distBase = Math.hypot(dtx - rootX, dty - baseY);
        const minDist = Math.min(distTop, distBase);
        if (minDist > 1.55) continue;

        // Pequeno bônus para o poste na direção para a qual o dragão está olhando
        const dot = (rootX - dtx) * facingVec[0] + (baseY - dty) * facingVec[1];
        const score = minDist - (dot > 0 ? 0.25 : 0);

        if (!best || score < best.score) {
          best = { rootX, rootY, tx: rootX, ty: baseY, cell: rootCell, score };
        }
      }
    }

    return best;
  }

  _setDragonDirection(facing) {
    if (this.game?.dragonManager) {
      this.game.dragonManager.direction = facing;
    }
    if (this.activePuzzle?.type === 'ice' && this.game?.player) {
      this.game.player.direction = facing;
    }
  }

  _animateDragonToTile(tx, ty, durationSec, token) {
    const ts = this.game?.tileMap?.tileSize || 64;
    const toX = tx * ts;
    const toY = ty * ts;
    const fromX = this.dragonVisualPos.x;
    const fromY = this.dragonVisualPos.y;

    return new Promise(resolve => {
      if (this._runToken !== token) {
        resolve();
        return;
      }
      this.dragonGridPos = { tx, ty };
      this.dragonAnim = {
        fromX,
        fromY,
        toX,
        toY,
        elapsed: 0,
        duration: Math.max(0.06, durationSec),
        token,
        resolve
      };
    });
  }

  _updateDragonAnim(dtSec) {
    const game = this.game;
    const dm = game?.dragonManager;
    const player = game?.player;

    if (this.dragonAnim) {
      const a = this.dragonAnim;
      a.elapsed += Math.min(0.08, Math.max(0, dtSec || 0.016));
      const t = Math.min(1, a.elapsed / a.duration);
      // Ease-in-out suave
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

      this.dragonVisualPos.x = a.fromX + (a.toX - a.fromX) * eased;
      this.dragonVisualPos.y = a.fromY + (a.toY - a.fromY) * eased;

      if (t >= 1) {
        this.dragonVisualPos.x = a.toX;
        this.dragonVisualPos.y = a.toY;
        const done = a.resolve;
        this.dragonAnim = null;
        done?.();
      }
    }

    if (dm) {
      dm.x = this.dragonVisualPos.x;
      dm.y = this.dragonVisualPos.y;
      dm.targetX = this.dragonVisualPos.x;
      dm.targetY = this.dragonVisualPos.y;
      dm.state = this.dragonAnim ? 'follow' : (this.activePuzzle?.type === 'ice' ? 'mounted' : 'idle');
    }
    if (this.activePuzzle?.type === 'ice' && player) {
      player.x = this.dragonVisualPos.x;
      player.y = this.dragonVisualPos.y;
    }
  }

  _sleep(ms, token) {
    return new Promise(resolve => {
      setTimeout(() => {
        if (this._runToken === token) resolve();
        else resolve();
      }, ms);
    });
  }

  // ---------------------------------------------------------------------------
  // CÂMERA & OVERLAYS NO MUNDO
  // ---------------------------------------------------------------------------

  getCameraTarget(canvasWidth, canvasHeight) {
    if (!this.activePuzzle || !this.game?.tileMap) return null;
    const ts = this.game.tileMap.tileSize || 64;
    const b = this.activePuzzle.bounds;
    const panelWidth = this.ui?.getPanelWidth?.() || 400;

    const availW = Math.max(280, canvasWidth - panelWidth);
    const availH = Math.max(240, canvasHeight);

    const worldW = Math.max(ts * 6, (b.maxX - b.minX + 1) * ts);
    const worldH = Math.max(ts * 5, (b.maxY - b.minY + 1) * ts);

    const zoomX = (availW * 0.86) / worldW;
    const zoomY = (availH * 0.82) / worldH;
    const targetZoom = Math.max(0.36, Math.min(1.05, Math.min(zoomX, zoomY)));

    const centerWorldX = ((b.minX + b.maxX + 1) * 0.5) * ts;
    const centerWorldY = ((b.minY + b.maxY + 1) * 0.5) * ts;

    // Desloca o foco da câmera para a direita para centralizar o puzzle na área livre à esquerda do painel
    const offsetWorldX = (panelWidth * 0.5) / targetZoom;

    return {
      x: centerWorldX + offsetWorldX,
      y: centerWorldY,
      zoom: targetZoom
    };
  }

  /**
   * Desenha grade sutil de tiles, contador de passos e marcadores de objetivo no chão do puzzle.
   */
  renderFloorOverlay(ctx) {
    if (!this.activePuzzle || !this.game?.tileMap) return;
    const ts = this.game.tileMap.tileSize || 64;
    const b = this.activePuzzle.bounds;
    const now = performance.now() * 0.001;

    ctx.save();

    // 1. Grade sutil sobre toda a área do puzzle
    ctx.strokeStyle = 'rgba(255, 251, 240, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let x = b.minX; x <= b.maxX + 1; x++) {
      const wx = x * ts;
      ctx.moveTo(wx, b.minY * ts);
      ctx.lineTo(wx, (b.maxY + 1) * ts);
    }
    for (let y = b.minY; y <= b.maxY + 1; y++) {
      const wy = y * ts;
      ctx.moveTo(b.minX * ts, wy);
      ctx.lineTo((b.maxX + 1) * ts, wy);
    }
    ctx.stroke();

    // 2. Moldura suave da área do puzzle
    ctx.strokeStyle = 'rgba(25, 200, 185, 0.58)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.strokeRect(
      b.minX * ts,
      b.minY * ts,
      (b.maxX - b.minX + 1) * ts,
      (b.maxY - b.minY + 1) * ts
    );
    ctx.setLineDash([]);

    // 3. Destaque do tile atual do dragão + régua de contagem de passos (para Volcano & Storm)
    const dtx = this.dragonGridPos.tx;
    const dty = this.dragonGridPos.ty;
    ctx.fillStyle = 'rgba(25, 200, 185, 0.24)';
    ctx.fillRect(dtx * ts + 2, dty * ts + 2, ts - 4, ts - 4);
    ctx.strokeStyle = '#19c8b9';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(dtx * ts + 2, dty * ts + 2, ts - 4, ts - 4);

    if (this.activePuzzle.type !== 'ice' && !this.isRunning) {
      ctx.font = '800 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (const [dx, dy] of dirs) {
        for (let step = 1; step <= 8; step++) {
          const tx = dtx + dx * step;
          const ty = dty + dy * step;
          if (tx < b.minX || tx > b.maxX || ty < b.minY || ty > b.maxY) break;
          const cx = tx * ts + ts * 0.5;
          const cy = ty * ts + ts * 0.5;
          ctx.fillStyle = 'rgba(121, 79, 39, 0.72)';
          ctx.beginPath();
          ctx.arc(cx, cy, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fdfbf7';
          ctx.fillText(String(step), cx, cy + 0.5);
        }
      }
    }

    // 4. Marcadores de chegada para Ice Sliding
    if (this.activePuzzle.type === 'ice' && Array.isArray(this.activePuzzle.exitTiles)) {
      const pulse = 0.55 + 0.35 * Math.sin(now * 4.2);
      for (const ex of this.activePuzzle.exitTiles) {
        const x = ex.tx * ts;
        const y = ex.ty * ts;
        ctx.fillStyle = `rgba(25, 200, 185, ${0.22 + pulse * 0.18})`;
        ctx.fillRect(x + 4, y + 4, ts - 8, ts - 8);
        ctx.strokeStyle = `rgba(25, 200, 185, ${0.7 + pulse * 0.3})`;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(x + 4, y + 4, ts - 8, ts - 8);

        // Ícone vetorial de bandeira/alvo simples
        ctx.fillStyle = '#fdfbf7';
        ctx.beginPath();
        ctx.arc(x + ts * 0.5, y + ts * 0.5, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 5. Destaque dourado no poste adjacente ao dragão (Storm)
    if (this.activePuzzle.type === 'storm') {
      const adj = this._findAdjacentStormTarget(dtx, dty);
      if (adj) {
        const pulse = 0.5 + 0.5 * Math.sin(now * 5.0);
        const cx = adj.tx * ts + ts * 0.5;
        const cy = adj.ty * ts + ts * 0.5;
        ctx.strokeStyle = `rgba(245, 158, 11, ${0.65 + pulse * 0.35})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(cx, cy, ts * 0.44 + pulse * 3, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.restore();
  }
}
