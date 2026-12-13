import { PLAYABLE_HEROES } from './CharacterRegistry.js';
import { ModularAvatarRenderer } from './animation/ModularAvatarRenderer.js';
import { DEFAULT_AVATAR_CONFIG } from './animation/AvatarConfig.js';
import { MASTER_NPC_CONFIGS } from './animation/NPCAppearanceGenerator.js';

export class Player {
  constructor(x = 320, y = 320, heroId = 'custom_avatar') {
    this.x = x;
    this.y = y;
    this.baseSpeed = 200; // Normal walk speed in px/s
    this.sprintSpeed = 320; // Sprint speed (+60%) with Shift
    this.speed = this.baseSpeed;
    this.width = 64;
    this.height = 64;
    this.scale = 1.0;

    // Modular Cutout Avatar support
    this.modularAvatarRenderer = new ModularAvatarRenderer();
    this.customAvatarConfig = null;

    // Character identity
    this.heroId = heroId;
    this.heroData = {
      id: 'custom_avatar',
      name: 'Aventureiro',
      species: 'human',
      gender: 'neutral',
      archetype: 'adventurer'
    };
    this.dragonManager = null;

    // Movement & Animation States
    this.isMoving = false;
    this.isSprinting = false;
    this.isCrafting = false;
    this.isCelebrating = false;
    this.isMounted = false;
    this.isDialogueActive = false;
    this.isFainting = false;
    this.clothingState = 'intact'; // 'intact' | 'torn' | 'undressed'
    this.hitFlashTimer = 0;
    this.invulnTimer = 0;
    this.isSlidingOnIce = false;
    this.iceSlideDir = null;
    this.direction = 'south'; // 4-way: 'south', 'east', 'north', 'west'

    // Crafting timer & cloud poof effect
    this.craftTimer = 0;
    this.celebrateTimer = 0;
    this._preCelebrateDirection = null;
    this.poofParticles = [];

    // Feet collision box (relative to player tile origin px, py)
    this.collider = {
      offsetX: 18,
      offsetY: 48,
      width: 28,
      height: 16
    };

    // Smooth movement input keys (WASD / Arrows / Flight Q/E)
    this.keys = {
      w: false,
      a: false,
      s: false,
      d: false,
      q: false,
      e: false,
      ArrowUp: false,
      ArrowLeft: false,
      ArrowDown: false,
      ArrowRight: false
    };

    // Strict 4-way direction stack (most recent active cardinal direction has priority, no diagonal)
    this.moveStack = [];
    this.analogDir = null;
    this.analogSprint = false;

    // Animation frame timing
    this.animTimer = 0;
    this.currentFrame = 0;
  }

  takeWildDragonHit() {
    if (this.isFainting || this.invulnTimer > 0) {
      return { ignored: true, clothingState: this.clothingState, fainted: false };
    }
    this.hitFlashTimer = 0.55;
    this.invulnTimer = 1.25;

    if (this.clothingState === 'intact') {
      this.clothingState = 'torn';
      return { ignored: false, clothingState: 'torn', fainted: false };
    }
    if (this.clothingState === 'torn') {
      this.clothingState = 'undressed';
      return { ignored: false, clothingState: 'undressed', fainted: false };
    }
    // 3º golpe a pé: jogador desmaia!
    this.isFainting = true;
    this.resetKeys();
    return { ignored: false, clothingState: 'undressed', fainted: true };
  }

  restoreClothing() {
    this.clothingState = 'intact';
    this.isFainting = false;
    this.hitFlashTimer = 0;
  }

  setHero(heroId) {
    if (heroId === 'custom_avatar') {
      this.heroId = 'custom_avatar';
      this.heroData = {
        id: 'custom_avatar',
        name: this.customAvatarConfig?.name || 'Aventureiro',
        species: 'human',
        gender: this.customAvatarConfig?.gender || 'neutral',
        archetype: 'adventurer',
        passive: { id: 'creative_spirit', name: 'Espírito Criativo', desc: 'Avatar exclusivo com animação procedural por recorte 2D.' }
      };
      return;
    }

    const found = PLAYABLE_HEROES.find(h => h.id === heroId);
    if (found) {
      this.heroId = heroId;
      this.heroData = found;
    }
  }

  setCustomAvatar(config) {
    if (!config) return;
    this.customAvatarConfig = { ...DEFAULT_AVATAR_CONFIG, ...config };
    this.setHero('custom_avatar');
  }

  setCrafting(active = true) {
    this.isCrafting = active;
    if (active) {
      this.isMoving = false;
      this.craftTimer = 0;
      this.spawnCraftPoof();
    }
  }

  setCelebrating(active = true) {
    if (active) {
      if (!this.isCelebrating) {
        this._preCelebrateDirection = this.direction;
      }
      this.isCelebrating = true;
      this.celebrateTimer = 0;
      this.direction = 'south';
    } else {
      this.isCelebrating = false;
      this.celebrateTimer = 0;
      if (this._preCelebrateDirection && !this.isMoving) {
        this.direction = this._preCelebrateDirection;
      }
      this._preCelebrateDirection = null;
    }
  }

  spawnCraftPoof() {
    this.poofParticles = [];
    for (let i = 0; i < 6; i++) {
      this.poofParticles.push({
        x: (Math.random() - 0.5) * 30,
        y: -15 + (Math.random() - 0.5) * 20,
        r: 8 + Math.random() * 8,
        alpha: 0.9,
        life: 0,
        maxLife: 0.5 + Math.random() * 0.4
      });
    }
  }

  syncCollider(assetLoader) {
    if (!assetLoader) return;
    const meta = assetLoader.getTileMetadata(this.heroId);
    if (meta) {
      if (meta.scale !== undefined) this.scale = meta.scale;
      if (meta.collider) {
        this.collider.offsetX = meta.collider.x ?? 18;
        this.collider.offsetY = meta.collider.y ?? 48;
        this.collider.width = meta.collider.w ?? 28;
        this.collider.height = meta.collider.h ?? 16;
      }
    }
  }

  setScale(scale) {
    this.scale = Math.max(0.2, Math.min(5.0, scale));
  }

  setSpawn(x, y) {
    this.x = x;
    this.y = y;
    this.isMoving = false;
    this.isCrafting = false;
  }

  resetKeys() {
    for (const k in this.keys) {
      this.keys[k] = false;
    }
    this.moveStack = [];
    this.analogDir = null;
    this.analogSprint = false;
    this.isMoving = false;
    this.isSprinting = false;
  }

  /**
   * Entrada direcional do analógico virtual mobile (4 direções cardeais + sprint na borda externa)
   * @param {'north'|'south'|'east'|'west'|null} direction
   * @param {boolean} isSprinting
   */
  setAnalogInput(direction, isSprinting = false) {
    this.analogDir = direction || null;
    this.analogSprint = Boolean(direction && isSprinting);
  }

  getCardinalDirection(k) {
    if (k === 'w' || k === 'arrowup') return 'north';
    if (k === 's' || k === 'arrowdown') return 'south';
    if (k === 'a' || k === 'arrowleft') return 'west';
    if (k === 'd' || k === 'arrowright') return 'east';
    return null;
  }

  handleKeyDown(key) {
    if (!key) return;
    const raw = (typeof key === 'string' ? key : key.key || '');
    const k = raw.toLowerCase();
    if (['w', 'a', 's', 'd', 'q', 'e'].includes(k)) this.keys[k] = true;
    if (raw === 'ArrowUp' || k === 'arrowup') { this.keys['ArrowUp'] = true; this.keys['w'] = true; }
    if (raw === 'ArrowLeft' || k === 'arrowleft') { this.keys['ArrowLeft'] = true; this.keys['a'] = true; }
    if (raw === 'ArrowDown' || k === 'arrowdown') { this.keys['ArrowDown'] = true; this.keys['s'] = true; }
    if (raw === 'ArrowRight' || k === 'arrowright') { this.keys['ArrowRight'] = true; this.keys['d'] = true; }

    const dir = this.getCardinalDirection(k);
    if (dir) {
      const idx = this.moveStack.indexOf(dir);
      if (idx !== -1) this.moveStack.splice(idx, 1);
      this.moveStack.push(dir);
    }
  }

  handleKeyUp(key) {
    if (!key) return;
    const raw = (typeof key === 'string' ? key : key.key || '');
    const k = raw.toLowerCase();
    if (['w', 'a', 's', 'd', 'q', 'e'].includes(k)) this.keys[k] = false;
    if (raw === 'ArrowUp' || k === 'arrowup') { this.keys['ArrowUp'] = false; this.keys['w'] = false; }
    if (raw === 'ArrowLeft' || k === 'arrowleft') { this.keys['ArrowLeft'] = false; this.keys['a'] = false; }
    if (raw === 'ArrowDown' || k === 'arrowdown') { this.keys['ArrowDown'] = false; this.keys['s'] = false; }
    if (raw === 'ArrowRight' || k === 'arrowright') { this.keys['ArrowRight'] = false; this.keys['d'] = false; }

    const dir = this.getCardinalDirection(k);
    if (dir) {
      let stillHeld = false;
      if (dir === 'north' && (this.keys.w || this.keys.ArrowUp)) stillHeld = true;
      if (dir === 'south' && (this.keys.s || this.keys.ArrowDown)) stillHeld = true;
      if (dir === 'west' && (this.keys.a || this.keys.ArrowLeft)) stillHeld = true;
      if (dir === 'east' && (this.keys.d || this.keys.ArrowRight)) stillHeld = true;

      if (!stillHeld) {
        const idx = this.moveStack.indexOf(dir);
        if (idx !== -1) this.moveStack.splice(idx, 1);
      }
    }
  }

  getFeetBox(px = this.x, py = this.y) {
    const s = this.scale || 1.0;
    const colW = (this.collider.width || 28) * s;
    const colH = (this.collider.height || 16) * s;
    return {
      x: px + 32 - (colW / 2),
      y: py + 64 - colH,
      w: colW,
      h: colH
    };
  }

  update(deltaTime, tileMap, assetLoader, npcManager = null, multiplayerClient = null) {
    const dt = Math.min(deltaTime / 1000, 0.1);
    this.animTimer += dt;
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);

    // Se estiver sentado no banco ou deitado na cama, qualquer tecla WASD ou analógico levanta suavemente
    if (this.restPose) {
      if (this.moveStack.length > 0 || this.analogDir) {
        if (this._restReturnPos) {
          this.x = this._restReturnPos.x;
          this.y = this._restReturnPos.y;
        }
        this.restPose = null;
        this.restOrientation = null;
        this.restSortBaseY = null;
        this._restReturnPos = null;
      } else {
        this.isMoving = false;
        return;
      }
    }

    // Se estiver em diálogo com NPC ou desmaiando, trava o movimento imediatamente
    if (this.isDialogueActive || this.isFainting) {
      this.isMoving = false;
      this.moveStack = [];
      return;
    }

    // Se estiver craftando, atualiza as partículas de poof de construção
    if (this.isCrafting) {
      this.craftTimer += dt;
      for (const p of this.poofParticles) {
        p.life += dt;
        p.y -= 12 * dt;
        p.alpha = Math.max(0, 1 - (p.life / p.maxLife));
      }
      if (this.craftTimer > 0.6) {
        this.spawnCraftPoof();
        this.craftTimer = 0;
      }
      return;
    }

    if (this.isCelebrating) {
      this.celebrateTimer += dt;
      if ((this.moveStack.length > 0 || this.analogDir) && this.celebrateTimer > 0.18) {
        this.isCelebrating = false;
        this._preCelebrateDirection = null;
      }
    }

    // Sistema de Velocidade Dinâmica Conforme Montaria & Terreno (Água vs Terra vs Voo)
    const activeDragon = this.dragonManager?.getActiveDragon();
    const isMounted = this.isMounted && !!activeDragon;
    this.isSprinting = isMounted || Boolean(this.analogSprint && this.analogDir);

    if (isMounted) {
      const category = activeDragon.category;
      const flightAlt = this.dragonManager.flightAltitude || 0;
      const onWater = tileMap ? tileMap.isWaterAt(this.x + 32, this.y + 56, assetLoader) : false;

      let speedMult = activeDragon.mountSpeedMultiplier || 1.8;

      if (category === 'water') {
        // Dragão aquático: rápido e ágil na água (2.0x), mas lento na terra (0.72x) e sem poder voar
        speedMult = onWater ? 2.0 : 0.72;
      } else if (category === 'fly') {
        // Dragão voador: ágil em voo (2.0x), mas lento na terra quando pousado (0.75x) e não nada
        speedMult = flightAlt > 10 ? 2.0 : 0.75;
      } else if (category === 'land') {
        // Dragão terrestre: ágil e robusto na terra (1.75x), não nada e não voa
        speedMult = 1.75;
      } else if (category === 'mythic') {
        // Dragão mítico (Astra): supremo em todos os terrenos e no ar (2.1x)
        speedMult = 2.1;
      }

      this.speed = this.baseSpeed * speedMult;
    } else {
      let speed = (this.analogSprint && this.analogDir) ? this.sprintSpeed : this.baseSpeed;
      if (this.tallGrassSystem && typeof this.tallGrassSystem.getSpeedMultiplier === 'function') {
        speed *= this.tallGrassSystem.getSpeedMultiplier();
      }
      this.speed = speed;
    }

    // Limpa direções que não estão mais pressionadas
    this.moveStack = this.moveStack.filter(dir => {
      if (dir === 'north') return this.keys.w || this.keys.ArrowUp;
      if (dir === 'south') return this.keys.s || this.keys.ArrowDown;
      if (dir === 'west') return this.keys.a || this.keys.ArrowLeft;
      if (dir === 'east') return this.keys.d || this.keys.ArrowRight;
      return false;
    });

    let activeDir = null;
    if (this.moveStack.length > 0) {
      activeDir = this.moveStack[this.moveStack.length - 1];
    } else if (this.analogDir) {
      activeDir = this.analogDir;
    }

    // Mecânica de Gelo Deslizável (estilo Ice Path de Pokémon Silver) — ativa a pé e montado no chão (não voando)!
    const isAirborne = isMounted && (this.dragonManager?.flightAltitude || 0) > 10;
    let onIceTile = false;
    if (!isAirborne && tileMap) {
      const ts = tileMap.tileSize || 64;
      const footTx = Math.floor((this.x + 32) / ts);
      const footTy = Math.floor((this.y + 52) / ts);
      const groundCell = tileMap.getTile('ground', footTx, footTy);
      onIceTile = Boolean(groundCell && groundCell.tileId === 'tile_ground_ice');
    }

    if (onIceTile) {
      if (this.isSlidingOnIce && this.iceSlideDir) {
        activeDir = this.iceSlideDir;
      } else if (activeDir) {
        this.isSlidingOnIce = true;
        this.iceSlideDir = activeDir;
      }
      if (this.isSlidingOnIce) {
        this.speed = this.baseSpeed * 1.35;
      }
    } else {
      this.isSlidingOnIce = false;
      this.iceSlideDir = null;
    }

    const prevXForIce = this.x;
    const prevYForIce = this.y;

    let vx = 0;
    let vy = 0;

    // Movimento estritamente 4-Way (NUNCA diagonal)
    if (activeDir === 'north') {
      vy = -1;
      this.direction = 'north';
    } else if (activeDir === 'south') {
      vy = 1;
      this.direction = 'south';
    } else if (activeDir === 'west') {
      vx = -1;
      this.direction = 'west';
    } else if (activeDir === 'east') {
      vx = 1;
      this.direction = 'east';
    }

    if (vx !== 0 || vy !== 0) {
      this.isMoving = true;

      const moveDistX = vx * this.speed * dt;
      const moveDistY = vy * this.speed * dt;

      const nextX = this.x + moveDistX;
      const nextY = this.y + moveDistY;

      // Movimento 4-way direto com teste de colisão
      if (!this.checkCollision(nextX, nextY, tileMap, assetLoader, npcManager, multiplayerClient)) {
        this.x = nextX;
        this.y = nextY;
      } else if (this.isSlidingOnIce) {
        // Bateu numa rocha ou parede durante o deslize no gelo -> para limpo (estilo Pokémon Silver!)
        this.isSlidingOnIce = false;
        this.iceSlideDir = null;
      }
    } else {
      this.isMoving = false;
    }
  }

  checkCollision(testPlayerX, testPlayerY, tileMap, assetLoader, npcManager = null, multiplayerClient = null) {
    if (!tileMap || !assetLoader) return false;

    const activeDragon = this.dragonManager?.getActiveDragon();
    const isMounted = this.isMounted && !!activeDragon;
    const isMountedFly = isMounted && this.dragonManager?.canActiveDragonFly();
    const isMountedWater = isMounted && (activeDragon.category === 'water' || activeDragon.category === 'mythic');
    const flightAlt = isMountedFly ? (this.dragonManager.flightAltitude || 0) : 0;

    // Se voo alto (>= 60), sobrevoa todos os colisores de terreno e obstáculos do mapa (montanhas, rochas, árvores)
    if (flightAlt >= 60) {
      return false;
    }

    const feet = this.getFeetBox(testPlayerX, testPlayerY);

    // Bloqueio estrito das paredes internas de Diorama (Casa do Jogador e Tendas) — impossível atravessar paredes!
    const indoorMgr = (typeof window !== 'undefined') ? window.game?.indoorSceneManager : null;
    if (indoorMgr?.isIndoor && indoorMgr?.activeSceneMeta?.isDiorama) {
      const ts = tileMap.tileSize || 64;
      const corners = [
        [feet.x, feet.y],
        [feet.x + feet.w, feet.y],
        [feet.x, feet.y + feet.h],
        [feet.x + feet.w, feet.y + feet.h]
      ];
      for (const [cx, cy] of corners) {
        if (indoorMgr.isWorldPointBlockedByIndoorWall(cx, cy, ts)) {
          return true;
        }
      }
    }

    // Bloqueio estrito de caminhar sobre lava/magma a pé (apenas dragões de fogo/voadores/míticos podem cruzar magma!)
    const isFireMount = isMounted && (
      activeDragon.element === 'Fogo' || activeDragon.element === 'fire' ||
      activeDragon.category === 'mythic' || activeDragon.id?.includes('fire') ||
      activeDragon.id?.includes('pyro') || activeDragon.id?.includes('ignis') || activeDragon.id?.includes('magma')
    );
    if (!isFireMount && !(isMountedFly && flightAlt >= 15)) {
      const fCx = feet.x + feet.w * 0.5;
      const fCy = feet.y + feet.h * 0.5;
      if (tileMap.isMagmaAt(fCx, fCy, assetLoader)) {
        return true;
      }
    }

    // Prevenção de colisão física contra NPCs vivos que passeiam pela ilha (apenas fora de interiores!)
    if (!indoorMgr?.isIndoor && npcManager && typeof npcManager.getEntities === 'function' && flightAlt < 30) {
      const curFeet = this.getFeetBox(this.x, this.y);
      const npcs = npcManager.getEntities();
      for (const npc of npcs) {
        if (!npc) continue;
        const nFeet = (typeof npc.getFeetBox === 'function') 
          ? npc.getFeetBox() 
          : { x: npc.x + 20, y: npc.y + 48, w: 24, h: 14 };

        const isOverlapping = (
          feet.x < nFeet.x + nFeet.w &&
          feet.x + feet.w > nFeet.x &&
          feet.y < nFeet.y + nFeet.h &&
          feet.y + feet.h > nFeet.y
        );

        if (isOverlapping) {
          // Se já estiver em contato, permite movimentos que aumentem o distanciamento (escape inteligente)
          const curDist = Math.hypot(curFeet.x - nFeet.x, curFeet.y - nFeet.y);
          const newDist = Math.hypot(feet.x - nFeet.x, feet.y - nFeet.y);
          if (newDist >= curDist) {
            continue; // Afastando-se do NPC: permitido!
          }
          return true; // Bloqueia avanço contra o NPC
        }
      }
    }

    // Prevenção de colisão física contra outros Jogadores Remotos e Bots (quando ambos estão na mesma faixa de altitude ou no chão)
    if (multiplayerClient && flightAlt < 30) {
      const curFeet = this.getFeetBox(this.x, this.y);
      const remoteList = (multiplayerClient.remotePlayers && multiplayerClient.remotePlayers.size > 0)
        ? Array.from(multiplayerClient.remotePlayers.values())
        : (multiplayerClient.simulatedBots || []);

      for (const rp of remoteList) {
        if (!rp || rp.x === undefined || rp.y === undefined) continue;
        const rpAlt = rp.isMounted ? (rp.flightAltitude || 0) : 0;
        // Se o outro jogador estiver voando alto (>= 30), é possível passar por baixo dele
        if (rpAlt >= 30) continue;

        const rpScale = rp.scale || 1.0;
        const rpColW = 28 * rpScale;
        const rpColH = 16 * rpScale;
        const rpFeet = {
          x: rp.x + 32 - (rpColW / 2),
          y: rp.y + 64 - rpColH,
          w: rpColW,
          h: rpColH
        };

        const isOverlapping = (
          feet.x < rpFeet.x + rpFeet.w &&
          feet.x + feet.w > rpFeet.x &&
          feet.y < rpFeet.y + rpFeet.h &&
          feet.y + feet.h > rpFeet.y
        );

        if (isOverlapping) {
          // Permite se afastar caso já estejam sobrepostos no spawn ou por LERP
          const curDist = Math.hypot(curFeet.x - rpFeet.x, curFeet.y - rpFeet.y);
          const newDist = Math.hypot(feet.x - rpFeet.x, feet.y - rpFeet.y);
          if (newDist >= curDist) {
            continue;
          }
          return true;
        }
      }
    }

    const tileSize = tileMap.tileSize;

    // A Baleia Guardiã gigante ancorada nos cais é sólida: não permite nadar através dela nem voar rasante dentro do corpo dela
    if (flightAlt < 30 && typeof tileMap.isRectOverGiantWhale === 'function') {
      if (tileMap.isRectOverGiantWhale(feet.x, feet.y, feet.w, feet.h)) {
        const curFeetBox = this.getFeetBox(this.x, this.y);
        if (!tileMap.isRectOverGiantWhale(curFeetBox.x, curFeetBox.y, curFeetBox.w, curFeetBox.h)) {
          return true;
        }
      }
    }

    const padding = 4;
    const startTileX = Math.floor(feet.x / tileSize) - padding;
    const endTileX = Math.ceil((feet.x + feet.w) / tileSize) + padding;
    const startTileY = Math.floor(feet.y / tileSize) - padding;
    const endTileY = Math.ceil((feet.y + feet.h) / tileSize) + padding;

    // Determina camadas a checar conforme a altitude de voo
    let layersToCheck = ['colliders', 'solid', 'characters', 'decor', 'ground', 'overhead'];
    if (flightAlt >= 30) {
      // Voo médio: sobrevoa montanhas, sólidos terrestres, construções e árvores
      layersToCheck = ['colliders'];
    } else if (flightAlt >= 15) {
      // Voo rasante: sobrevoa água e arbustos (ground e decor)
      layersToCheck = ['colliders', 'solid', 'characters'];
    }

    for (const layerName of layersToCheck) {
      const layer = tileMap.layers[layerName];
      if (!layer || layer.size === 0) continue;

      for (let ty = startTileY; ty <= endTileY; ty++) {
        for (let tx = startTileX; tx <= endTileX; tx++) {
          const cell = layer.get(tileMap.getKey(tx, ty));
          if (!cell) continue;

          // Se for um tile de água ou magma na camada 'ground', mas estiver coberto por cais, ponte ou plataforma, permite caminhar normalmente
          if (layerName === 'ground') {
            const gId = (cell.tileId || '').toLowerCase();
            const isGroundWater = gId === 'water-wind-waker' || gId === 'water-animated' || gId.includes('water') || gId.includes('ocean') || gId.includes('river');
            if (isGroundWater && !tileMap.isWaterAt(tx * tileSize + 32, ty * tileSize + 32, assetLoader)) {
              continue;
            }
            const isGroundMagma = gId === 'magma-animated' || gId === 'magma-stylized' || gId.includes('magma') || gId.includes('lava');
            if (isGroundMagma && !tileMap.isMagmaAt(tx * tileSize + 32, ty * tileSize + 32, assetLoader)) {
              continue;
            }
          }

          // Se montado em dragão aquático, ignora colisores e tiles de água para nadar livremente (exceto a Baleia Guardiã gigante!)
          if (isMountedWater) {
            const isWhaleStruct = String(cell.tileId || '').startsWith('struct_barnabe_ferry');
            if (!isWhaleStruct) {
              const isWaterTile = cell.tileId === 'water-animated' || 
                (cell.tileId && (cell.tileId.includes('water') || cell.tileId.includes('ocean') || cell.tileId.includes('river')));
              const isCellOnWater = tileMap.isWaterAt(tx * tileSize + 32, ty * tileSize + 32, assetLoader);
              if (isWaterTile || isCellOnWater) {
                continue; // Dragão aquático ignora colisão na água
              }
            }
          }

          // Se montado em dragão de fogo, voador ou mítico, ignora colisão sobre magma
          const isFireDragon = isMounted && (activeDragon.element === 'Fogo' || activeDragon.element === 'fire' || activeDragon.category === 'mythic' || activeDragon.id?.includes('fire') || activeDragon.id?.includes('pyro') || activeDragon.id?.includes('ignis'));
          if (isFireDragon || isMountedFly) {
            const isMagmaTile = cell.tileId === 'magma-animated' || cell.tileId === 'magma-stylized' || (cell.tileId && cell.tileId.includes('magma'));
            const isCellOnMagma = tileMap.isMagmaAt(tx * tileSize + 32, ty * tileSize + 32, assetLoader);
            if (isMagmaTile || isCellOnMagma) {
              continue; // Dragão de fogo ou voador atravessa magma livremente
            }
          }

          const meta = assetLoader ? assetLoader.getTileMetadata(cell.tileId) : null;

          // Ignora tiles estáticos de personagens para que o player não colida com as posições âncora de NPCs/Heróis dinâmicos
          const lowerId = (cell.tileId || '').toLowerCase();
          if (
            layerName === 'characters' ||
            cell.isCharacter ||
            meta?.isCharacter ||
            lowerId.startsWith('char_') ||
            lowerId.startsWith('npc_') ||
            lowerId.startsWith('hero_') ||
            lowerId.startsWith('char-') ||
            lowerId.startsWith('npc-') ||
            lowerId.startsWith('hero-')
          ) {
            continue;
          }

          const isInvisibleCollider = (cell.tileId && cell.tileId.startsWith('invisible-collider')) || (cell.tileId && cell.tileId.includes('invisible'));
          if (cell.isRoot === false && !isInvisibleCollider) continue;

          let col = cell.collider || meta?.collider;

          // Fallback robusto garantido para qualquer variante de colisor invisível
          if (isInvisibleCollider && (!col || !col.enabled)) {
            if (cell.tileId === 'invisible-collider-top') col = { enabled: true, x: 0, y: 0, w: 64, h: 20 };
            else if (cell.tileId === 'invisible-collider-bottom') col = { enabled: true, x: 0, y: 44, w: 64, h: 20 };
            else if (cell.tileId === 'invisible-collider-left') col = { enabled: true, x: 0, y: 0, w: 20, h: 64 };
            else if (cell.tileId === 'invisible-collider-right') col = { enabled: true, x: 44, y: 0, w: 20, h: 64 };
            else if (cell.tileId === 'invisible-collider-corner-tl') col = { enabled: true, x: 0, y: 0, w: 64, h: 20, boxes: [{ x: 0, y: 0, w: 64, h: 20 }, { x: 0, y: 20, w: 20, h: 44 }] };
            else if (cell.tileId === 'invisible-collider-corner-tr') col = { enabled: true, x: 0, y: 0, w: 64, h: 20, boxes: [{ x: 0, y: 0, w: 64, h: 20 }, { x: 44, y: 20, w: 20, h: 44 }] };
            else if (cell.tileId === 'invisible-collider-corner-bl') col = { enabled: true, x: 0, y: 44, w: 64, h: 20, boxes: [{ x: 0, y: 44, w: 64, h: 20 }, { x: 0, y: 0, w: 20, h: 44 }] };
            else if (cell.tileId === 'invisible-collider-corner-br') col = { enabled: true, x: 0, y: 44, w: 64, h: 20, boxes: [{ x: 0, y: 44, w: 64, h: 20 }, { x: 44, y: 0, w: 20, h: 44 }] };
            else if (cell.tileId === 'invisible-collider-2x2') col = { enabled: true, x: 0, y: 0, w: 128, h: 128 };
            else col = { enabled: true, x: 0, y: 0, w: 64, h: 64 };
          }

          if (!col || !col.enabled) continue;

          const rotation = cell.rotation || 0;
          const isRotated90or270 = (rotation === 90 || rotation === 270);
          const baseGridW = meta.gridW || 1;
          const baseGridH = meta.gridH || 1;
          const totalW = (isRotated90or270 ? baseGridH : baseGridW) * tileSize;
          const totalH = (isRotated90or270 ? baseGridW : baseGridH) * tileSize;

          const boxesToTest = (Array.isArray(col.boxes) && col.boxes.length > 0)
            ? col.boxes
            : [{ x: col.x || 0, y: col.y || 0, w: col.w || tileSize, h: col.h || tileSize }];

          for (const b of boxesToTest) {
            let relX = b.x || 0;
            let relY = b.y || 0;
            let boxW = b.w || tileSize;
            let boxH = b.h || tileSize;

            if (rotation === 90) {
              relX = totalH - ((b.y || 0) + (b.h || tileSize));
              relY = b.x || 0;
              boxW = b.h || tileSize;
              boxH = b.w || tileSize;
            } else if (rotation === 180) {
              relX = totalW - ((b.x || 0) + (b.w || tileSize));
              relY = totalH - ((b.y || 0) + (b.h || tileSize));
            } else if (rotation === 270) {
              relX = b.y || 0;
              relY = totalW - ((b.x || 0) + (b.w || tileSize));
              boxW = b.h || tileSize;
              boxH = b.w || tileSize;
            }

            const worldBoxX = tx * tileSize + relX;
            const worldBoxY = ty * tileSize + relY;

            if (
              feet.x < worldBoxX + boxW &&
              feet.x + feet.w > worldBoxX &&
              feet.y < worldBoxY + boxH &&
              feet.y + feet.h > worldBoxY
            ) {
              return true;
            }
          }
        }
      }
    }
    return false;
  }

  render(ctx, assetLoader, showColliders = false, isReflection = false) {
    if (!assetLoader) return;
    if (this.x === undefined || isNaN(this.x)) this.x = 320;
    if (this.y === undefined || isNaN(this.y)) this.y = 320;
    const s = (!this.scale || isNaN(this.scale)) ? 1.0 : this.scale;
    const dir = this.direction || 'south';

    const renderW = this.width * s;
    const renderH = this.height * s;

    const alt = (this.isMounted && this.dragonManager) ? (this.dragonManager.flightAltitude || 0) : 0;
    const bounce = (this.isMounted && this.dragonManager) ? Math.sin(this.dragonManager.floatTimer * (alt > 10 ? 8 : 4)) * (alt > 10 ? 6 : 4) : 0;
    const drawX = Math.round(this.x);
    const drawY = Math.round(this.y + bounce - alt);

    // 1. Sombra circular nos pés (omitida em reflexos ou quando montado no dragão)
    if (!this.isMounted && this.heroId !== 'custom_avatar' && !isReflection) {
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath();
      ctx.ellipse(Math.round(this.x + 32 * s), Math.round(this.y + 60 * s), Math.round(16 * s), Math.round(6 * s), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Se for Avatar Modular (Customizável ou Herói com AvatarConfig), renderiza via Modular Cutout Engine
    const heroAvatarCfg = this.customAvatarConfig || MASTER_NPC_CONFIGS[this.heroId];
    const isModular = (this.heroId === 'custom_avatar' || !!this.customAvatarConfig || !!MASTER_NPC_CONFIGS[this.heroId]);

    if (isModular && this.modularAvatarRenderer) {
      let animState = 'idle';
      let renderDir = dir;
      let animTime = this.animTimer;
      if (this.isCrafting) {
        animState = 'craft';
      } else if (this.restPose === 'sitting') {
        animState = 'riding';
        renderDir = 'south';
      } else if (this.restPose === 'lying') {
        animState = 'idle';
        renderDir = 'south';
      } else if (this.isCelebrating && !this.isMoving && !this.isMounted) {
        animState = 'celebrate';
        renderDir = 'south';
        animTime = this.celebrateTimer;
      } else if (this.isMounted) {
        animState = 'riding';
      } else if (this.isSprinting && this.isMoving) {
        animState = 'run';
      } else if (this.isMoving) {
        animState = 'walk';
      }

      const avatarScale = 0.33 * s;
      const targetX = drawX + (32 * s);
      const targetY = drawY + (60 * s) - (265 * avatarScale);

      let renderAvatarCfg = heroAvatarCfg || DEFAULT_AVATAR_CONFIG;
      if (this.clothingState === 'undressed') {
        renderAvatarCfg = {
          ...renderAvatarCfg,
          topStyle: 'top_sleeveless',
          topColorPrimary: '#f5efe2',
          topColorSecondary: '#e2d8c3',
          bottomStyle: 'shorts_praia',
          bottomColor: '#e2d8c3'
        };
      }

      const shouldRotateLying = this.restPose === 'lying' && this.restOrientation === 'horizontal';
      if (shouldRotateLying) {
        ctx.save();
        ctx.translate(drawX + 32 * s, drawY + 38 * s);
        ctx.rotate(-Math.PI / 2);
        ctx.translate(-(drawX + 32 * s), -(drawY + 38 * s));
      }
      this.modularAvatarRenderer.render(
        ctx,
        targetX,
        targetY + (this.restPose === 'sitting' ? 4 * s : (this.restPose === 'lying' && !shouldRotateLying ? 6 * s : 0)),
        renderDir,
        animState,
        animTime,
        renderAvatarCfg,
        avatarScale
      );
      if (shouldRotateLying) {
        ctx.restore();
      }

      // Efeito visual de roupa rasgada (1º golpe) e flash vermelho ao levar dano
      if (!isReflection) {
        if (this.clothingState === 'torn') {
          ctx.save();
          ctx.strokeStyle = '#7a583e';
          ctx.lineWidth = 2;
          const cx = drawX + 32 * s;
          const cy = drawY + 34 * s;
          ctx.beginPath();
          ctx.moveTo(cx - 8 * s, cy - 3 * s);
          ctx.lineTo(cx - 2 * s, cy + 2 * s);
          ctx.lineTo(cx + 5 * s, cy - 2 * s);
          ctx.stroke();
          ctx.restore();
        }
        if (this.hitFlashTimer > 0) {
          ctx.save();
          const pulse = Math.min(0.6, (this.hitFlashTimer / 0.55) * 0.65);
          ctx.fillStyle = `rgba(239, 68, 68, ${pulse.toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(drawX + 32 * s, drawY + 34 * s, 22 * s, 30 * s, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Efeito de Nuvem Poof de Construção no Workbench estilo Animal Crossing
      if (this.isCrafting && this.poofParticles.length > 0 && !isReflection) {
        ctx.save();
        for (const p of this.poofParticles) {
          ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
          ctx.strokeStyle = `rgba(229, 216, 184, ${p.alpha})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(this.x + 32 * s + p.x, this.y + 20 * s + p.y, p.r * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      if (showColliders && !isReflection) {
        ctx.save();
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2;
        ctx.fillStyle = 'rgba(16, 185, 129, 0.35)';
        const feet = this.getFeetBox();
        ctx.fillRect(feet.x, feet.y, feet.w, feet.h);
        ctx.strokeRect(feet.x, feet.y, feet.w, feet.h);
        ctx.restore();
      }
      return;
    }

    // 3. Determina o frame recortado transparente da pasta frames (para Heróis fixos)
    // Mapeamento de linhas: south=0, east=1, north=2, west=3
    const isLegacyCelebrating = this.isCelebrating && !this.isMoving && !this.isMounted;
    const rowMap = { south: 0, east: 1, north: 2, west: 3 };
    const row = isLegacyCelebrating ? 0 : (rowMap[dir] ?? 0);
    let col = 0;

    if (this.isCrafting || isLegacyCelebrating) {
      col = 7; // Coluna de Crafting / Braços erguidos
    } else if (this.isSprinting && this.isMoving) {
      col = 5 + (Math.floor(this.animTimer * 12) % 2); // Run cols 5, 6
    } else if (this.isMoving) {
      col = 2 + (Math.floor(this.animTimer * 8) % 3); // Walk cols 2, 3, 4
    } else {
      col = Math.floor(this.animTimer * 3) % 2; // Idle cols 0, 1
    }

    let flipX = false;
    let targetRow = row;
    let sprite = null;

    // Check if hero has dedicated Walk_Down / Walk_Up animations (char_wolf_hunter_m)
    if (this.heroId === 'char_wolf_hunter_m' && !this.isCrafting && !isLegacyCelebrating) {
      if (dir === 'south' || (dir === 'north' && !this.isMoving && row === 0)) {
        if (this.isMoving) {
          const fps = this.isSprinting ? 18 : 12;
          const frameNum = (Math.floor(this.animTimer * fps) % 17) + 1;
          const frameIdx = String(frameNum).padStart(3, '0');
          sprite = assetLoader.getImage(`assets/characters/char_wolf_hunter_m/Walk_Down/sprite_${frameIdx}.png`);
        } else {
          // Idle facing south
          sprite = assetLoader.getImage(`assets/characters/char_wolf_hunter_m/Walk_Down/sprite_001.png`);
        }
      } else if (dir === 'north') {
        if (this.isMoving) {
          const fps = this.isSprinting ? 18 : 12;
          const frameNum = (Math.floor(this.animTimer * fps) % 15) + 1;
          const frameIdx = String(frameNum).padStart(3, '0');
          sprite = assetLoader.getImage(`assets/characters/char_wolf_hunter_m/Walk_Up/sprite_${frameIdx}.png`);
        } else {
          // Idle facing north
          sprite = assetLoader.getImage(`assets/characters/char_wolf_hunter_m/Walk_Up/sprite_001.png`);
        }
      }
    }

    if (!sprite) {
      let frameUrl = `assets/characters/${this.heroId}/frames/wolf_hunter_r${row}_c${col}.png`;
      sprite = assetLoader.getImage(frameUrl);

      // Se a direção for 'west' e não houver frame específico de west (row 3), usa o frame de 'east' (row 1) espelhado
      if (!sprite && dir === 'west') {
        const eastUrl = `assets/characters/${this.heroId}/frames/wolf_hunter_r1_c${col}.png`;
        sprite = assetLoader.getImage(eastUrl);
        if (sprite) {
          flipX = true;
        }
      }
    }

    if (!sprite) {
      sprite = assetLoader.getImage(`assets/characters/${this.heroId}/portrait.jpg`);
    }

    const finalDrawY = Math.round(drawY);

    if (sprite) {
      if (flipX) {
        ctx.save();
        ctx.translate(drawX + renderW / 2, finalDrawY + renderH);
        ctx.scale(-1, 1);
        ctx.drawImage(sprite, -renderW / 2, -renderH, renderW, renderH);
        ctx.restore();
      } else {
        ctx.drawImage(sprite, drawX, finalDrawY, renderW, renderH);
      }
    } else {
      // Fallback
      ctx.save();
      ctx.fillStyle = '#10b981';
      ctx.fillRect(drawX, finalDrawY, renderW, renderH);
      ctx.restore();
    }

    // 3. Efeito de Nuvem Poof de Construção no Workbench estilo Animal Crossing
    if (this.isCrafting && this.poofParticles.length > 0) {
      ctx.save();
      for (const p of this.poofParticles) {
        ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
        ctx.strokeStyle = `rgba(229, 216, 184, ${p.alpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.x + 32 * s + p.x, this.y + 20 * s + p.y, p.r * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Colisor se ativado
    if (showColliders) {
      ctx.save();
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2;
      ctx.fillStyle = 'rgba(16, 185, 129, 0.35)';
      const feet = this.getFeetBox();
      ctx.fillRect(feet.x, feet.y, feet.w, feet.h);
      ctx.strokeRect(feet.x, feet.y, feet.w, feet.h);
      ctx.restore();
    }
  }

  /**
   * Renderiza o Cavaleiro encaixado exatamente no socket da sela do dragão
   * @param {CanvasRenderingContext2D} ctx 
   * @param {AssetLoader} assetLoader 
   * @param {number} centerX - Centro X do socket do dragão
   * @param {number} centerY - Centro Y do socket do dragão
   * @param {string} dir - 'south' | 'north' | 'east' | 'west'
   * @param {number} scaleMultiplier - Escala relativa da sela
   */
  renderAsRider(ctx, assetLoader, centerX, centerY, dir = 'south', scaleMultiplier = 0.95) {
    if (!assetLoader) return;
    const s = (this.scale || 1.0) * scaleMultiplier;
    const renderW = this.width * s;
    const renderH = this.height * s;

    // 1. Modular Cutout Avatar (Custom Avatar or Hero with Modular Appearance)
    const heroAvatarCfg = this.customAvatarConfig || MASTER_NPC_CONFIGS[this.heroId];
    const isModular = (this.heroId === 'custom_avatar' || !!this.customAvatarConfig || !!MASTER_NPC_CONFIGS[this.heroId]);

    if (isModular && this.modularAvatarRenderer) {
      const avatarScale = 0.315 * s;
      const targetX = centerX;
      const targetY = centerY + (20 * s) - (265 * avatarScale);

      this.modularAvatarRenderer.render(
        ctx,
        targetX,
        targetY,
        dir,
        'riding',
        this.animTimer || 0,
        heroAvatarCfg || DEFAULT_AVATAR_CONFIG,
        avatarScale
      );
      return;
    }

    // 2. Fixed Hero Sprites (Wolf Hunter, etc.) in static riding posture
    const rowMap = { south: 0, east: 1, north: 2, west: 3 };
    const row = rowMap[dir] ?? 0;
    const col = 0; // Static seated frame
    let flipX = false;
    let sprite = null;

    if (this.heroId === 'char_wolf_hunter_m') {
      if (dir === 'south') {
        sprite = assetLoader.getImage('assets/characters/char_wolf_hunter_m/Walk_Down/sprite_001.png');
      } else if (dir === 'north') {
        sprite = assetLoader.getImage('assets/characters/char_wolf_hunter_m/Walk_Up/sprite_001.png');
      }
    }

    if (!sprite) {
      let frameUrl = `assets/characters/${this.heroId}/frames/wolf_hunter_r${row}_c${col}.png`;
      sprite = assetLoader.getImage(frameUrl);
      if (!sprite && dir === 'west') {
        const eastUrl = `assets/characters/${this.heroId}/frames/wolf_hunter_r1_c${col}.png`;
        sprite = assetLoader.getImage(eastUrl);
        if (sprite) flipX = true;
      }
    }

    if (!sprite) {
      sprite = assetLoader.getImage(`assets/characters/${this.heroId}/portrait.jpg`);
    }

    const drawX = Math.round(centerX - renderW / 2);
    const drawY = Math.round(centerY - renderH / 2);

    if (sprite) {
      if (flipX) {
        ctx.save();
        ctx.translate(drawX + renderW, drawY);
        ctx.scale(-1, 1);
        ctx.drawImage(sprite, 0, 0, renderW, renderH);
        ctx.restore();
      } else {
        ctx.drawImage(sprite, drawX, drawY, renderW, renderH);
      }
    }
  }
}

