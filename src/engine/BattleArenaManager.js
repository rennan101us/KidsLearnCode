import { DRAGON_CATALOG, getDragonSpriteLayout, getDragonMountLayout, isBattleMovementLocked } from './DragonManager.js';
import { soundFX } from './SoundFX.js';
import { musicManager } from './MusicManager.js';

/**
 * Mapeamento temático dos Heróis NPCs (char_*) para seus dragões companheiros.
 * Apenas Heróis participam de batalhas de NPC; artesãos/moradores permanecem pacíficos.
 */
export const HERO_DRAGON_LOADOUTS = {
  char_wolf_hunter_m: { dragonId: 'dragon_land_boulder', level: 8, title: 'Guardião da Floresta', intro: 'Vamos ver se o seu dragão aguenta o ritmo da mata!', defeatLine: 'Firme do começo ao fim. Vocês dois formam uma baita dupla.' },
  char_wolf_hunter_f: { dragonId: 'dragon_land_forest', level: 8, title: 'Rastreadora Selvagem', intro: 'Na floresta, quem pisca perde o passo. Vamos lá!', defeatLine: 'Uau, que agilidade! Adorei o duelo.' },
  char_bat_vampire_m: { dragonId: 'dragon_water_abyss', level: 12, title: 'Guardião das Sombras', intro: 'Vamos ver se você enxerga no escuro...', defeatLine: 'Hmph... Você não recuou diante das sombras. Interessante.' },
  char_bat_vampire_f: { dragonId: 'dragon_water_frost', level: 12, title: 'Dama da Meia-Noite', intro: 'Permita-me testar sua elegância sob o frio da noite.', defeatLine: 'Um duelo encantador. Seu dragão aqueceu o luar.' },
  char_eagle_archer_m: { dragonId: 'dragon_fly_zephyr', level: 10, title: 'Vigia dos Ventos', intro: 'Segura firme — ninguém acompanha o vento lá de cima!', defeatLine: 'Caramba, você é rápido mesmo! Mandou bem!' },
  char_eagle_archer_f: { dragonId: 'dragon_fly_storm', level: 11, title: 'Vigia das Alturas', intro: 'Foco total. Cada movimento conta.', defeatLine: 'Precisão impecável. Vitória merecida.' },
  char_cat_mage_m: { dragonId: 'dragon_fly_solar', level: 14, title: 'Arcanista Solar', intro: 'Aha! Hora de testar minhas fórmulas na prática!', defeatLine: 'Fascinante! Sua estratégia furou todos os meus cálculos!' },
  char_cat_witch_f: { dragonId: 'dragon_mythic_lua', level: 15, title: 'Mística Lunar', intro: 'Pelo poder do luar, que comece nosso duelo estelar!', defeatLine: 'Kyaa! As estrelas brilharam pra você hoje! Que luta linda!' }
};

export function isHeroNpcId(npcId) {
  if (!npcId || typeof npcId !== 'string') return false;
  return Boolean(HERO_DRAGON_LOADOUTS[npcId]) || npcId.startsWith('char_');
}

export function getHeroDragonLoadout(npcId) {
  if (!npcId) return null;
  if (HERO_DRAGON_LOADOUTS[npcId]) return HERO_DRAGON_LOADOUTS[npcId];
  if (npcId.startsWith('char_')) {
    return {
      dragonId: 'dragon_land_magma',
      level: 9,
      title: 'Herói da Ilha',
      intro: 'Aceito o desafio! Vamos batalhar na arena!',
      defeatLine: 'Bela batalha! Você me venceu com mérito.'
    };
  }
  return null;
}

export class BattleArenaManager {
  constructor() {
    this.active = false;
    this.phase = 'idle'; // 'idle' | 'intro' | 'fighting' | 'ending'
    this.phaseTimer = 0;
    this.elapsedTime = 0;

    // Arena rectangle in world coordinates (14 x 10 tiles = 896 x 640 px)
    this.arenaWidth = 14 * 64;
    this.arenaHeight = 10 * 64;
    this.bounds = null; // { minX, minY, maxX, maxY, width, height, centerX, centerY }
    this.openProgress = 0;

    // Combatants
    this.opponentType = null; // 'wild' | 'npc_hero'
    this.opponentWild = null;
    this.opponentNpc = null;
    this.opponentDragon = null; // Live combat dragon entity for NPC Hero

    // Player physics knockback & hit-flash inside battle
    this.playerKnockbackVx = 0;
    this.playerKnockbackVy = 0;
    this.playerRecoilX = 0;
    this.playerRecoilY = 0;
    this.playerDragonHitFlash = 0;
    this._lastPlayerBarrierSfxMs = 0;
    this._lastOpponentBarrierSfxMs = 0;

    // Hitstop (freeze-frame impact pause)
    this.hitstopTimer = 0;

    // VFX: telegraphs, hit impact bursts, barrier sparks, dust trails
    this.telegraphs = [];
    this.hitBursts = [];
    this.barrierSparks = [];

    // Battle result & banner state
    this.result = null; // 'victory' | 'defeat' | null
    this.banner = null; // { title, subtitle, tone, timer, maxTimer }

    // Cooldown for defeated Hero NPCs (90 seconds before rematch)
    this.npcCooldowns = new Map();

    // Callbacks hooked by main.js
    this.onBattleStart = null;
    this.onBattleEnd = null;
    this.onBannerChange = null;
    this.onToast = null;

    // Dramatic Last-Hit Slow-Mo + Camera Zoom (~0.9s, 1.45x zoom, 0.22x timeScale)
    this.lastHitCinematic = {
      active: false,
      timer: 0,
      duration: 0.9,
      targetX: 0,
      targetY: 0,
      targetZoom: 1.45,
      baseZoom: 1.0,
      timeScale: 0.22
    };
  }

  isActive() {
    return this.active;
  }

  isFighting() {
    return this.active && this.phase === 'fighting';
  }

  isNpcOnCooldown(npcId) {
    const until = this.npcCooldowns.get(npcId) || 0;
    return Date.now() < until;
  }

  getNpcCooldownRemainingSec(npcId) {
    const until = this.npcCooldowns.get(npcId) || 0;
    return Math.max(0, Math.ceil((until - Date.now()) / 1000));
  }

  triggerHitstop(durationSec = 0.055) {
    this.hitstopTimer = Math.max(this.hitstopTimer, Math.min(0.18, durationSec));
  }

  updateHitstop(dt) {
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return true;
    }
    return false;
  }

  /**
   * Ensures the player has a living dragon mounted when entering battle (if they own any alive dragon).
   */
  _autoPreparePlayerDragon(player, dragonManager) {
    if (!player || !dragonManager) return;
    const party = dragonManager.dragonParty || [];
    let active = dragonManager.getActiveDragon();

    // If active dragon is fainted, try to pick first alive dragon in party
    if (!active || (active.hp !== undefined && active.hp <= 0)) {
      const aliveIdx = party.findIndex(d => d && (d.hp === undefined || d.hp > 0));
      if (aliveIdx !== -1) {
        dragonManager.activeSlotIndex = aliveIdx;
        active = party[aliveIdx];
      }
    }

    if (active && (active.hp === undefined || active.hp > 0)) {
      if (!dragonManager.isMounted()) {
        dragonManager.mode = 'mounted';
        dragonManager.state = 'combat';
        player.isMounted = true;
        dragonManager.x = player.x;
        dragonManager.y = player.y;
        dragonManager.flightAltitude = 0;
        dragonManager.targetFlightAltitude = 0;
        dragonManager.spawnSummonParticles(player.x, player.y, active);
      } else {
        dragonManager.state = 'combat';
      }
      dragonManager.triggerCombatActivity(12.0);
    }
  }

  _buildArenaBounds(ax, ay, bx, by) {
    const centerX = (ax + bx) / 2;
    const centerY = (ay + by) / 2;
    const halfW = this.arenaWidth / 2;
    const halfH = this.arenaHeight / 2;
    this.bounds = {
      minX: centerX - halfW,
      maxX: centerX + halfW,
      minY: centerY - halfH,
      maxY: centerY + halfH,
      width: this.arenaWidth,
      height: this.arenaHeight,
      centerX,
      centerY
    };
  }

  startWildBattle(wildEntity, player, dragonManager, camera = null) {
    if (this.active || !wildEntity || !player || !dragonManager?.getActiveDragon?.() || isBattleMovementLocked(player, dragonManager)) return false;
    if (wildEntity.fsmState === 'respawning' || (wildEntity.hp !== undefined && wildEntity.hp <= 0)) return false;

    this.active = true;
    this.phase = 'intro';
    this.phaseTimer = 0.75;
    this.elapsedTime = 0;
    this.openProgress = 0;
    this.result = null;
    this.opponentType = 'wild';
    this.opponentWild = wildEntity;
    this.opponentNpc = null;
    this.opponentDragon = null;

    this.telegraphs = [];
    this.hitBursts = [];
    this.barrierSparks = [];
    this.playerKnockbackVx = 0;
    this.playerKnockbackVy = 0;
    this.playerRecoilX = 0;
    this.playerRecoilY = 0;
    this.playerDragonHitFlash = 0;

    // Ensure wild dragon combat fields exist
    if (wildEntity.maxHp === undefined) wildEntity.maxHp = 100 + (wildEntity.level || 1) * 18;
    if (wildEntity.hp === undefined || wildEntity.hp <= 0) wildEntity.hp = wildEntity.maxHp;
    if (!wildEntity.skillCooldowns) wildEntity.skillCooldowns = [0.6, 2.2, 5.5, 3.0];
    wildEntity.knockbackVx = wildEntity.knockbackVx || 0;
    wildEntity.knockbackVy = wildEntity.knockbackVy || 0;
    wildEntity.hitFlashTimer = 0;
    wildEntity.recoilX = 0;
    wildEntity.recoilY = 0;
    wildEntity.fsmState = 'chase';
    wildEntity.stateTimer = 999;
    wildEntity.emote = { type: 'battle', timer: 2.5 };

    this._buildArenaBounds(player.x + 32, player.y + 32, wildEntity.x + 32, wildEntity.y + 32);
    this._autoPreparePlayerDragon(player, dragonManager);

    // Push combatants safely inside margins
    const pClamp = this.clampPositionToArena(player.x, player.y, 48);
    player.x = pClamp.x;
    player.y = pClamp.y;
    const wClamp = this.clampPositionToArena(wildEntity.x, wildEntity.y, 56);
    wildEntity.x = wClamp.x;
    wildEntity.y = wClamp.y;

    this._setBanner('BATALHA!', `${wildEntity.name || 'Dragão Selvagem'} (Nv. ${wildEntity.level || 1})`, 'battle', 1.35);
    soundFX.playBattleStart();
    musicManager.playWildBattleTheme();
    if (camera?.shake) camera.shake(0.28, 7);

    this.onBattleStart?.({
      opponentType: 'wild',
      opponentName: wildEntity.name || 'Dragão Selvagem',
      opponentLevel: wildEntity.level || 1
    });
    return true;
  }

  startNpcHeroBattle(npcEntity, player, dragonManager, camera = null) {
    if (this.active || !npcEntity || !player || !dragonManager?.getActiveDragon?.() || isBattleMovementLocked(player, dragonManager)) return false;
    const loadout = getHeroDragonLoadout(npcEntity.id);
    if (!loadout) return false;

    const catalogDragon = DRAGON_CATALOG.find(d => d.id === loadout.dragonId) || DRAGON_CATALOG[0];
    const playerLvl = dragonManager?.getActiveDragon()?.level || 5;
    // Scale Hero NPC dragon level reasonably around loadout & player level
    const battleLevel = Math.max(loadout.level, Math.min(loadout.level + 6, Math.round((loadout.level + playerLvl) * 0.55)));
    const maxHp = Math.round(140 + battleLevel * 24);

    this.active = true;
    this.phase = 'intro';
    this.phaseTimer = 0.85;
    this.elapsedTime = 0;
    this.openProgress = 0;
    this.result = null;
    this.opponentType = 'npc_hero';
    this.opponentWild = null;
    this.opponentNpc = npcEntity;

    // Lock NPC wander AI during battle
    npcEntity.inBattle = true;
    npcEntity.state = 'battle';

    this.opponentDragon = {
      id: catalogDragon.id,
      name: catalogDragon.name,
      element: catalogDragon.element,
      category: catalogDragon.category,
      color: catalogDragon.color,
      secondaryColor: catalogDragon.secondaryColor,
      catalog: catalogDragon,
      skills: catalogDragon.skills || [],
      level: battleLevel,
      hp: maxHp,
      maxHp,
      energy: 100,
      maxEnergy: 100,
      x: npcEntity.x,
      y: npcEntity.y,
      direction: player.x < npcEntity.x ? 'west' : 'east',
      flightAltitude: catalogDragon.category === 'fly' ? 14 : 0,
      targetAltitude: catalogDragon.category === 'fly' ? 14 : 0,
      animTimer: 0,
      hitFlashTimer: 0,
      recoilX: 0,
      recoilY: 0,
      knockbackVx: 0,
      knockbackVy: 0,
      isDodging: false,
      dodgeTimer: 0,
      skillCooldowns: [0.5, 1.8, 4.5, 2.5],
      aiTimer: 0.4,
      strafeDir: Math.random() < 0.5 ? 1 : -1,
      strafeTimer: 1.5,
      isTelegraphing: false,
      heroName: npcEntity.name || 'Herói',
      loadout
    };

    this.telegraphs = [];
    this.hitBursts = [];
    this.barrierSparks = [];
    this.playerKnockbackVx = 0;
    this.playerKnockbackVy = 0;
    this.playerRecoilX = 0;
    this.playerRecoilY = 0;
    this.playerDragonHitFlash = 0;

    this._buildArenaBounds(player.x + 32, player.y + 32, npcEntity.x + 32, npcEntity.y + 32);
    this._autoPreparePlayerDragon(player, dragonManager);

    const pClamp = this.clampPositionToArena(player.x, player.y, 48);
    player.x = pClamp.x;
    player.y = pClamp.y;
    const oClamp = this.clampPositionToArena(this.opponentDragon.x, this.opponentDragon.y, 56);
    this.opponentDragon.x = oClamp.x;
    this.opponentDragon.y = oClamp.y;
    npcEntity.x = oClamp.x;
    npcEntity.y = oClamp.y;

    // Preload Sakuga VFX for opponent dragon
    dragonManager?.sakugaVfx?.preloadDragon?.(catalogDragon);
    dragonManager?.spawnSummonParticles?.(oClamp.x, oClamp.y, catalogDragon);

    this._setBanner('DUELO DE HERÓIS!', `${npcEntity.name} & ${catalogDragon.name.split(',')[0]} (Nv. ${battleLevel})`, 'battle', 1.55);
    soundFX.playBattleStart();
    musicManager.playNpcBattleTheme(npcEntity?.tileId || npcEntity?.id);
    if (camera?.shake) camera.shake(0.32, 8);

    this.onBattleStart?.({
      opponentType: 'npc_hero',
      opponentName: npcEntity.name,
      opponentDragonName: catalogDragon.name,
      opponentLevel: battleLevel
    });
    return true;
  }

  /**
   * Starts the special Guardian Trial battle against Astra (dragon_mythic_lua) at the Moon Altar spot.
   * Auto-heals the player's active dragon before the test and scales Astra's level to the player (+2, min 12).
   */
  startAstraTrialBattle(spawnPos, player, dragonManager, camera = null) {
    if (this.active || !player || !dragonManager?.getActiveDragon?.() || isBattleMovementLocked(player, dragonManager)) return false;
    const catalogDragon = DRAGON_CATALOG.find(d => d.id === 'dragon_mythic_lua') || DRAGON_CATALOG[0];

    // Auto-heal player's active dragon (or first dragon in party) before the Guardian Test
    const activeDrag = dragonManager?.getActiveDragon?.() || dragonManager?.dragonParty?.[0] || null;
    if (activeDrag) {
      activeDrag.maxHp = activeDrag.maxHp || 110;
      activeDrag.hp = activeDrag.maxHp;
      activeDrag.energy = activeDrag.maxEnergy || 100;
    }

    const playerLvl = activeDrag?.level || 10;
    const battleLevel = Math.max(12, playerLvl + 2);
    const maxHp = Math.round(160 + battleLevel * 26);

    const sx = spawnPos?.x ?? player.x;
    const sy = spawnPos?.y ?? (player.y - 128);

    this.active = true;
    this.phase = 'intro';
    this.phaseTimer = 0.85;
    this.elapsedTime = 0;
    this.openProgress = 0;
    this.result = null;
    this.opponentType = 'astra_trial';
    this.opponentWild = null;
    this.opponentNpc = null;

    this.opponentDragon = {
      id: catalogDragon.id,
      name: catalogDragon.name || 'Astra, Guardiã da Lua',
      element: catalogDragon.element || 'Lunar',
      category: catalogDragon.category || 'fly',
      color: catalogDragon.color || '#19c8b9',
      secondaryColor: catalogDragon.secondaryColor || '#f59e0b',
      catalog: catalogDragon,
      skills: catalogDragon.skills || [],
      level: battleLevel,
      hp: maxHp,
      maxHp,
      energy: 100,
      maxEnergy: 100,
      x: sx,
      y: sy,
      direction: 'south',
      flightAltitude: 18,
      targetAltitude: 18,
      animTimer: 0,
      hitFlashTimer: 0,
      recoilX: 0,
      recoilY: 0,
      knockbackVx: 0,
      knockbackVy: 0,
      isDodging: false,
      dodgeTimer: 0,
      skillCooldowns: [0.6, 2.0, 4.8, 2.8],
      aiTimer: 0.45,
      strafeDir: Math.random() < 0.5 ? 1 : -1,
      strafeTimer: 1.5,
      isTelegraphing: false,
      heroName: 'Astra',
      loadout: { title: 'Guardiã da Lua' }
    };

    this.telegraphs = [];
    this.hitBursts = [];
    this.barrierSparks = [];
    this.playerKnockbackVx = 0;
    this.playerKnockbackVy = 0;
    this.playerRecoilX = 0;
    this.playerRecoilY = 0;
    this.playerDragonHitFlash = 0;

    this._buildArenaBounds(player.x + 32, player.y + 32, sx + 32, sy + 32);
    this._autoPreparePlayerDragon(player, dragonManager);

    const pClamp = this.clampPositionToArena(player.x, player.y, 48);
    player.x = pClamp.x;
    player.y = pClamp.y;
    const oClamp = this.clampPositionToArena(this.opponentDragon.x, this.opponentDragon.y, 56);
    this.opponentDragon.x = oClamp.x;
    this.opponentDragon.y = oClamp.y;

    dragonManager?.ensureDragonSpritesLoaded?.('dragon_mythic_lua');
    dragonManager?.sakugaVfx?.preloadDragon?.(catalogDragon);
    dragonManager?.spawnSummonParticles?.(oClamp.x, oClamp.y, catalogDragon);

    this._setBanner('TESTE DA GUARDIÃ!', `Astra — Guardiã da Lua (Nv. ${battleLevel})`, 'battle', 1.6);
    soundFX.playBattleStart();
    musicManager.playNpcBattleTheme?.('astra_trial');
    if (camera?.shake) camera.shake(0.32, 8);

    this.onBattleStart?.({
      opponentType: 'astra_trial',
      opponentName: 'Astra — Guardiã da Lua',
      opponentDragonName: catalogDragon.name,
      opponentLevel: battleLevel
    });
    return true;
  }

  _setBanner(title, subtitle = '', tone = 'battle', duration = 1.4) {
    this.banner = { title, subtitle, tone, timer: duration, maxTimer: duration };
    this.onBannerChange?.(this.banner);
  }

  getOpponentEntity() {
    if (!this.active) return null;
    return this.opponentType === 'wild' ? this.opponentWild : this.opponentDragon;
  }

  getOpponentDisplayInfo() {
    if (!this.active) return null;
    if (this.opponentType === 'wild' && this.opponentWild) {
      const w = this.opponentWild;
      return {
        name: (w.name || 'Dragão Selvagem').split(',')[0],
        subtitle: `Dragão Selvagem • Nv. ${w.level || 1}`,
        hp: Math.max(0, Math.round(w.hp ?? 0)),
        maxHp: Math.max(1, Math.round(w.maxHp || 100)),
        energy: Math.max(0, Math.round(w.energy ?? 100)),
        maxEnergy: Math.max(1, Math.round(w.maxEnergy || 100)),
        color: w.color || '#ef4444',
        element: w.element || 'Selvagem'
      };
    }
    if ((this.opponentType === 'npc_hero' || this.opponentType === 'astra_trial') && this.opponentDragon) {
      const d = this.opponentDragon;
      const isAstra = this.opponentType === 'astra_trial';
      return {
        name: isAstra ? 'Astra — Guardiã da Lua' : `${d.heroName} & ${d.name.split(',')[0]}`,
        subtitle: `${d.loadout?.title || (isAstra ? 'Guardiã da Lua' : 'Herói')} • Nv. ${d.level || 1}`,
        hp: Math.max(0, Math.round(d.hp ?? 0)),
        maxHp: Math.max(1, Math.round(d.maxHp || 100)),
        energy: Math.max(0, Math.round(d.energy ?? 100)),
        maxEnergy: Math.max(1, Math.round(d.maxEnergy || 100)),
        color: d.color || '#f59e0b',
        element: d.element || (isAstra ? 'Lunar' : 'Herói')
      };
    }
    return null;
  }

  clampPositionToArena(x, y, margin = 44) {
    if (!this.bounds) return { x, y, hitEdge: false, edgeNormalX: 0, edgeNormalY: 0 };
    const minX = this.bounds.minX + margin;
    const maxX = this.bounds.maxX - margin - 64;
    const minY = this.bounds.minY + margin;
    const maxY = this.bounds.maxY - margin - 64;

    let nx = x;
    let ny = y;
    let hitEdge = false;
    let edgeNormalX = 0;
    let edgeNormalY = 0;

    if (nx < minX) { nx = minX; hitEdge = true; edgeNormalX = 1; }
    else if (nx > maxX) { nx = maxX; hitEdge = true; edgeNormalX = -1; }

    if (ny < minY) { ny = minY; hitEdge = true; edgeNormalY = 1; }
    else if (ny > maxY) { ny = maxY; hitEdge = true; edgeNormalY = -1; }

    return { x: nx, y: ny, hitEdge, edgeNormalX, edgeNormalY };
  }

  getCameraTarget(viewportWidth = 1280, viewportHeight = 720, player = null) {
    if (!this.active || !this.bounds) return null;
    const padX = 150;
    const padY = 175;
    const zoomX = viewportWidth / (this.bounds.width + padX);
    const zoomY = viewportHeight / (this.bounds.height + padY);
    const idealZoom = Math.max(0.72, Math.min(1.18, Math.min(zoomX, zoomY)));

    let targetX = this.bounds.centerX;
    let targetY = this.bounds.centerY;
    const opp = this.getOpponentEntity();
    if (player && opp) {
      const midX = ((player.x + 32) + (opp.x + 32)) * 0.5;
      const midY = ((player.y + 32) + (opp.y + 32)) * 0.5;
      // Blend 75% arena center + 25% live combatant midpoint for subtle dynamic tracking
      targetX = this.bounds.centerX * 0.75 + midX * 0.25;
      targetY = this.bounds.centerY * 0.75 + midY * 0.25;
    }

    return { x: targetX, y: targetY, zoom: idealZoom };
  }

  applyKnockbackToPlayer(kx, ky, strength = 220) {
    const len = Math.hypot(kx, ky) || 1;
    const speed = Math.max(120, Math.min(720, strength * 3.1));
    this.playerKnockbackVx = (kx / len) * speed;
    this.playerKnockbackVy = (ky / len) * speed;
    this.playerRecoilX = (kx / len) * 9;
    this.playerRecoilY = (ky / len) * 9;
  }

  applyKnockbackToEntity(entity, kx, ky, strength = 220) {
    if (!entity) return;
    const len = Math.hypot(kx, ky) || 1;
    const speed = Math.max(120, Math.min(760, strength * 3.2));
    entity.knockbackVx = (kx / len) * speed;
    entity.knockbackVy = (ky / len) * speed;
    entity.recoilX = (kx / len) * 10;
    entity.recoilY = (ky / len) * 10;
  }

  triggerPlayerDragonHitFlash(duration = 0.34) {
    this.playerDragonHitFlash = Math.max(this.playerDragonHitFlash, duration);
  }

  spawnHitBurst(x, y, color = '#fef08a', isHeavy = false, isSuper = false) {
    const count = isSuper ? 14 : (isHeavy ? 10 : 7);
    const sparks = [];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = (isHeavy ? 170 : 120) + Math.random() * (isSuper ? 160 : 95);
      sparks.push({
        x: 0,
        y: 0,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        len: (isHeavy ? 14 : 9) + Math.random() * 8
      });
    }
    this.hitBursts.push({
      x,
      y,
      color,
      accent: isSuper ? '#fef08a' : '#ffffff',
      isHeavy,
      isSuper,
      life: 0,
      maxLife: isSuper ? 0.36 : (isHeavy ? 0.30 : 0.22),
      maxRadius: isSuper ? 68 : (isHeavy ? 52 : 36),
      rotation: Math.random() * Math.PI,
      sparks
    });
  }

  spawnBarrierSpark(x, y, nx = 0, ny = 0) {
    for (let i = 0; i < 8; i++) {
      const baseAng = Math.atan2(ny, nx);
      const ang = baseAng + (Math.random() - 0.5) * 1.8;
      const spd = 85 + Math.random() * 145;
      this.barrierSparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 3 + Math.random() * 3.5,
        color: i % 2 === 0 ? '#ef4444' : '#fca5a5',
        life: 0,
        maxLife: 0.32 + Math.random() * 0.16
      });
    }
  }

  addTelegraph({ tiles, color = '#ef4444', duration = 0.55, isUltimate = false, caster = null, onExecute = null }) {
    if (!tiles || tiles.length === 0) return;
    soundFX.playSkillTelegraph();
    this.telegraphs.push({
      tiles,
      color,
      timer: duration,
      maxTimer: duration,
      isUltimate,
      caster,
      onExecute
    });
  }

  /**
   * Called when the player casts a skill in battle — lets Hero NPCs reactively dodge ultimates
   * and lets player skills hit the Hero NPC's dragon!
   */
  onPlayerSkillCast(skill, slotIndex, affectedTiles, player, dragonManager, camera) {
    if (!this.active || this.phase !== 'fighting') return;
    if ((this.opponentType !== 'npc_hero' && this.opponentType !== 'astra_trial') || !this.opponentDragon) return;

    const opp = this.opponentDragon;
    if (opp.hp <= 0) return;

    // Reactive tactical dodge by Hero NPC against heavy/ultimate skills if Slot 4 is unlocked & ready
    const isHeavyOrUlt = slotIndex === 2 || skill?.type === 'ultimate' || slotIndex === 1;
    const oppLvl = opp.level || 1;
    const dodgeSkill = opp.skills?.[3];
    const dodgeUnlockLvl = dodgeSkill?.unlockLevel ?? 4;
    if (isHeavyOrUlt && dodgeSkill && oppLvl >= dodgeUnlockLvl && !opp.isDodging && (opp.skillCooldowns[3] || 0) <= 0 && !opp.isTelegraphing) {
      const willBeHit = affectedTiles.some(t => Math.hypot((opp.x + 32) - t.x, (opp.y + 32) - t.y) < 62);
      if (willBeHit && Math.random() < (slotIndex === 2 ? 0.65 : 0.32)) {
        opp.isDodging = true;
        opp.dodgeTimer = 0.72;
        opp.skillCooldowns[3] = Math.max(1.5, dodgeSkill.cooldown || 5.0);
        // Dash perpendicular to player attack
        const dx = (opp.x + 32) - (player.x + 32);
        const dy = (opp.y + 32) - (player.y + 32);
        const perpX = -dy;
        const perpY = dx;
        const len = Math.hypot(perpX, perpY) || 1;
        const dirSign = Math.random() < 0.5 ? 1 : -1;
        opp.knockbackVx = (perpX / len) * 260 * dirSign;
        opp.knockbackVy = (perpY / len) * 260 * dirSign;

        dragonManager?.sakugaVfx?.spawnSkillEffect?.({
          element: opp.skills?.[3]?.element || opp.catalog?.skills?.[0]?.element || 'wind',
          skillType: 'dodge',
          level: opp.level || 8,
          emission: { x: opp.x + 32, y: opp.y + 28 },
          affectedTiles: [],
          dir: opp.direction,
          dragon: opp
        });
        dragonManager?.damageNumbers?.push({
          x: opp.x + 32,
          y: opp.y - 20,
          text: 'ESQUIVOU!',
          color: '#38bdf8',
          alpha: 1.0,
          life: 0,
          maxLife: 0.9
        });
        return;
      }
    }

    // Check if player's skill AoE hits the Hero NPC's dragon
    if (opp.isDodging) return;

    const activeDragon = dragonManager?.getActiveDragon();
    if (!activeDragon) return;

    const hitTile = affectedTiles.find(t => Math.hypot((opp.x + 32) - t.x, (opp.y + 32) - t.y) < 58);
    if (!hitTile) return;

    const level = activeDragon.level || 1;
    const baseDmg = skill.baseDamage || 25;
    const rawDmg = Math.floor(baseDmg * (1 + (level - 1) * 0.22));
    const elMult = dragonManager.getElementalMultiplier(activeDragon.element, opp.element);
    const effectiveDmg = Math.max(4, Math.round(rawDmg * elMult));

    opp.hp = Math.max(0, opp.hp - effectiveDmg);
    opp.hitFlashTimer = 0.34;

    const dir = player.direction || 'south';
    let kx = 0, ky = 1;
    if (dir === 'north') { kx = 0; ky = -1; }
    else if (dir === 'south') { kx = 0; ky = 1; }
    else if (dir === 'east') { kx = 1; ky = 0; }
    else if (dir === 'west') { kx = -1; ky = 0; }

    const isHeavy = slotIndex === 1 || slotIndex === 2 || skill.type === 'ultimate' || skill.type === 'terrain';
    const isSuper = elMult > 1.0;
    const kbForce = skill.knockback || (slotIndex === 2 ? 240 : (slotIndex === 1 ? 165 : 75));
    this.applyKnockbackToEntity(opp, kx, ky, kbForce);

    this.spawnHitBurst(opp.x + 32, opp.y + 24, activeDragon.color || '#f59e0b', isHeavy, isSuper);
    soundFX.playHitImpact(isHeavy, isSuper);

    if (camera?.shake) {
      camera.shake(isHeavy ? 0.32 : 0.18, isSuper ? 12 : (isHeavy ? 9 : 5), kx, ky);
    }

    dragonManager.damageNumbers.push({
      x: opp.x + 32,
      y: opp.y - 18,
      text: isSuper ? `SUPER! -${effectiveDmg}` : `-${effectiveDmg}`,
      color: isSuper ? '#f59e0b' : (activeDragon.color || '#38bdf8'),
      alpha: 1.0,
      life: 0,
      maxLife: 1.05,
      isBig: isHeavy || isSuper
    });

    if (opp.hp <= 0) {
      this.triggerHitstop(0.14);
      if (camera?.shake) camera.shake(0.42, 14, kx, ky);
      this.handleOpponentDefeated(player, dragonManager, camera);
    } else {
      this.triggerHitstop(isSuper || isHeavy ? 0.095 : 0.05);
    }
  }

  triggerLastHitCinematic(targetX, targetY, camera = null, { duration = 0.9, targetZoom = 1.45, timeScale = 0.22 } = {}) {
    const baseZoom = (camera && typeof camera.zoom === 'number' && camera.zoom > 0) ? camera.zoom : 1.0;
    this.lastHitCinematic = {
      active: true,
      timer: duration,
      duration,
      targetX: Number(targetX) || 0,
      targetY: Number(targetY) || 0,
      targetZoom: Math.max(baseZoom, targetZoom),
      baseZoom,
      timeScale
    };
  }

  getTimeScale() {
    if (this.lastHitCinematic?.active && this.lastHitCinematic.timer > 0) {
      return this.lastHitCinematic.timeScale;
    }
    return 1.0;
  }

  updateLastHitCinematic(rawDt, camera) {
    const cin = this.lastHitCinematic;
    if (!cin || !cin.active) return;
    const dt = Math.min(0.05, Math.max(0, rawDt || 0));
    cin.timer -= dt;
    const elapsed = cin.duration - Math.max(0, cin.timer);
    const progress = Math.min(1, elapsed / Math.max(0.01, cin.duration));

    let zoomFactor = 0;
    if (progress < 0.35) {
      const t = progress / 0.35;
      zoomFactor = 1 - Math.pow(1 - t, 3);
    } else if (progress < 0.72) {
      zoomFactor = 1;
    } else {
      const t = (progress - 0.72) / 0.28;
      zoomFactor = Math.max(0, 1 - t * t);
    }

    if (camera) {
      camera.zoom = cin.baseZoom + (cin.targetZoom - cin.baseZoom) * zoomFactor;
      if (zoomFactor > 0.05) {
        const viewW = camera.viewportWidth / camera.zoom;
        const viewH = camera.viewportHeight / camera.zoom;
        const desiredX = cin.targetX - viewW / 2;
        const desiredY = cin.targetY - viewH / 2;
        camera.x += (desiredX - camera.x) * Math.min(1, dt * 10);
        camera.y += (desiredY - camera.y) * Math.min(1, dt * 10);
      }
    }

    if (cin.timer <= 0) {
      cin.active = false;
      if (camera) camera.zoom = cin.baseZoom;
    }
  }

  /**
   * Called by DragonManager when a wild dragon inside this arena is defeated.
   */
  handleOpponentDefeated(player, dragonManager, camera = null) {
    if (!this.active || this.phase === 'ending') return;

    const targetEntity = (this.opponentType === 'npc_hero' || this.opponentType === 'astra_trial') ? this.opponentDragon : this.opponentWild;
    if (targetEntity) {
      this.triggerLastHitCinematic(targetEntity.x + 32, targetEntity.y + 32, camera);
    }

    this.phase = 'ending';
    this.phaseTimer = 1.85;
    this.result = 'victory';
    this.telegraphs = [];

    if (this.opponentType === 'astra_trial' && this.opponentDragon) {
      dragonManager?.addExperienceToActive?.(180);
      dragonManager?.spawnCartoonPoof?.(this.opponentDragon.x + 32, this.opponentDragon.y + 32);
      this._setBanner('TESTE SUPERADO!', 'Astra reconhece a sua força! (+180 XP)', 'victory', 1.8);
    } else if (this.opponentType === 'npc_hero' && this.opponentNpc && this.opponentDragon) {
      this.npcCooldowns.set(this.opponentNpc.id, Date.now() + 90_000);
      dragonManager?.addExperienceToActive?.(120);
      dragonManager?.spawnCartoonPoof?.(this.opponentDragon.x + 32, this.opponentDragon.y + 32);
      this._setBanner('VITÓRIA!', `${this.opponentNpc.name} foi derrotado! (+120 XP)`, 'victory', 1.75);
    } else if (this.opponentType === 'wild' && this.opponentWild) {
      this._setBanner('VITÓRIA!', `${(this.opponentWild.name || 'Dragão Selvagem').split(',')[0]} derrotado!`, 'victory', 1.65);
    }
    soundFX.playBattleVictory();
    musicManager.playBattleResult(true);
  }

  /**
   * Called when player's active dragon reaches 0 HP or player faints on foot.
   * Auto-switches to next alive dragon in party; only ends in defeat if none remain.
   */
  handlePlayerDragonDefeated(player, dragonManager, camera = null) {
    if (!this.active || this.phase === 'ending') return false;

    if (player) {
      this.triggerLastHitCinematic(player.x + 32, player.y + 32, camera);
    }

    const party = dragonManager?.dragonParty || [];
    const nextIdx = party.findIndex((d, idx) => idx !== dragonManager.activeSlotIndex && d && (d.hp === undefined || d.hp > 0));

    if (nextIdx !== -1) {
      const fallen = party[dragonManager.activeSlotIndex];
      if (fallen) fallen.hp = 0;

      dragonManager.activeSlotIndex = nextIdx;
      const nextDragon = party[nextIdx];
      if (nextDragon.hp === undefined || nextDragon.hp <= 0) {
        nextDragon.hp = nextDragon.maxHp || 100;
      }
      dragonManager.mode = 'mounted';
      dragonManager.state = 'combat';
      dragonManager.invulnerableTimer = 1.6;
      dragonManager.skillCooldowns = [0, 0, 0, 0];
      dragonManager.skillMaxCooldowns = [0, 0, 0, 0];
      if (player) {
        player.isMounted = true;
        player.invulnerableTimer = 1.6;
      }
      this.telegraphs = [];
      this.playerKnockbackVx = 0;
      this.playerKnockbackVy = 0;

      dragonManager.spawnSummonParticles(player.x, player.y, nextDragon);
      soundFX.playSuccess();
      this._setBanner('TROCA DE DRAGÃO!', `${nextDragon.name.split(',')[0]} entrou na arena!`, 'battle', 1.35);
      this.onToast?.(`Seu dragão caiu! ${nextDragon.name.split(',')[0]} assumiu a batalha!`, 3200);
      return true;
    }

    // No dragons left alive -> Defeat
    this.phase = 'ending';
    this.phaseTimer = 1.9;
    this.result = 'defeat';
    this.telegraphs = [];
    this._setBanner('DERROTA!', 'Todos os seus dragões ficaram sem forças...', 'defeat', 1.8);
    soundFX.playBattleDefeat();
    musicManager.playBattleResult(false);
    return false;
  }

  handlePlayerFaintedOnFoot() {
    if (!this.active || this.phase === 'ending') return;
    this.phase = 'ending';
    this.phaseTimer = 1.6;
    this.result = 'defeat';
    this.telegraphs = [];
    this._setBanner('DERROTA!', 'Você desmaiou na arena!', 'defeat', 1.55);
    soundFX.playBattleDefeat();
    musicManager.playBattleResult(false);
  }

  cancelIfMovementLocked(player, dragonManager) {
    if (!this.active || !isBattleMovementLocked(player, dragonManager)) return false;
    return this.fleeBattle(player, dragonManager);
  }

  fleeBattle(player, dragonManager) {
    if (!this.active) return false;
    this.result = 'flee';
    this.banner = null;
    this.onBannerChange?.(null);
    if (dragonManager) {
      dragonManager.outOfCombatTimer = 0;
      dragonManager.state = dragonManager.isMounted?.() ? 'mounted' : 'follow';
    }
    musicManager.returnToIslandTheme();
    if (this.opponentWild) {
      this.opponentWild.fsmState = 'idle';
      this.opponentWild.stateTimer = 5.0;
      this.opponentWild.hp = this.opponentWild.maxHp || 100;
      this.opponentWild.fleeGraceUntil = performance.now() + 5000;
    }
    this._finishBattle(player, dragonManager);
    return true;
  }

  _finishBattle(player, dragonManager) {
    const finalResult = this.result;
    const oppType = this.opponentType;
    const npcRef = this.opponentNpc;
    const loadout = this.opponentDragon?.loadout || null;

    if (npcRef) {
      npcRef.inBattle = false;
      npcRef.state = 'idle';
      npcRef.stateTimer = 2.0;
    }

    if (this.opponentWild && finalResult === 'defeat') {
      // Reset wild dragon aggro so it doesn't immediately re-trap the player
      this.opponentWild.fsmState = 'idle';
      this.opponentWild.stateTimer = 4.0;
      this.opponentWild.hp = this.opponentWild.maxHp || 100;
    }

    if (finalResult === 'defeat' && dragonManager) {
      // Restore 35% HP to first dragon so player can recover after losing
      const firstDragon = dragonManager.dragonParty?.[0];
      if (firstDragon) {
        firstDragon.hp = Math.max(Math.round((firstDragon.maxHp || 100) * 0.35), firstDragon.hp || 0);
        dragonManager.activeSlotIndex = 0;
      }
      if (dragonManager.isMounted()) {
        dragonManager.mode = 'follow';
        dragonManager.state = 'follow';
      }
      if (player) player.isMounted = false;
    }

    this.active = false;
    this.phase = 'idle';
    this.bounds = null;
    this.opponentType = null;
    this.opponentWild = null;
    this.opponentNpc = null;
    this.opponentDragon = null;
    this.telegraphs = [];
    this.playerKnockbackVx = 0;
    this.playerKnockbackVy = 0;

    // Limpa TODAS as partículas de combate, ações pendentes, efeitos Sakuga VFX e textos de dano ao encerrar a batalha
    this.hitstopTimer = 0;
    if (this.lastHitCinematic) {
      this.lastHitCinematic.active = false;
      this.lastHitCinematic.timer = 0;
    }
    if (player) {
      player.isFainting = false;
    }
    if (dragonManager) {
      if (Array.isArray(dragonManager.combatParticles)) dragonManager.combatParticles.length = 0;
      if (Array.isArray(dragonManager.pendingTerrainActions)) dragonManager.pendingTerrainActions.length = 0;
      if (Array.isArray(dragonManager.damageNumbers)) dragonManager.damageNumbers.length = 0;
      if (Array.isArray(dragonManager.particles)) dragonManager.particles.length = 0;
      if (Array.isArray(dragonManager.projectiles)) dragonManager.projectiles.length = 0;
      if (dragonManager.sakugaVfx) {
        if (typeof dragonManager.sakugaVfx.clear === 'function') {
          dragonManager.sakugaVfx.clear();
        } else if (Array.isArray(dragonManager.sakugaVfx.activeEffects)) {
          dragonManager.sakugaVfx.activeEffects.length = 0;
        }
      }
    }

    try {
      this.onBattleEnd?.({
        result: finalResult,
        opponentType: oppType,
        npc: npcRef,
        defeatLine: loadout?.defeatLine || null
      });
    } catch (endErr) {
      console.error('[BattleArenaManager] Erro em onBattleEnd (recuperado):', endErr);
    }
  }

  /**
   * Main per-frame update (runs when not in hitstop; visual FX decay even during hitstop).
   */
  updateVisualsDuringHitstop(dt) {
    if (this.playerDragonHitFlash > 0) {
      this.playerDragonHitFlash = Math.max(0, this.playerDragonHitFlash - dt);
    }
    this.playerRecoilX *= Math.pow(0.001, dt);
    this.playerRecoilY *= Math.pow(0.001, dt);

    const opp = this.getOpponentEntity();
    if (opp) {
      if (opp.hitFlashTimer > 0) opp.hitFlashTimer = Math.max(0, opp.hitFlashTimer - dt);
      opp.recoilX = (opp.recoilX || 0) * Math.pow(0.001, dt);
      opp.recoilY = (opp.recoilY || 0) * Math.pow(0.001, dt);
    }

    // Update hit bursts
    for (let i = this.hitBursts.length - 1; i >= 0; i--) {
      const b = this.hitBursts[i];
      b.life += dt;
      for (const sp of b.sparks) {
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= Math.pow(0.08, dt);
        sp.vy *= Math.pow(0.08, dt);
      }
      if (b.life >= b.maxLife) this.hitBursts.splice(i, 1);
    }

    // Update barrier sparks
    for (let i = this.barrierSparks.length - 1; i >= 0; i--) {
      const s = this.barrierSparks[i];
      s.life += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= Math.pow(0.15, dt);
      s.vy *= Math.pow(0.15, dt);
      if (s.life >= s.maxLife) this.barrierSparks.splice(i, 1);
    }

    // Banner countdown
    if (this.banner) {
      this.banner.timer -= dt;
      if (this.banner.timer <= 0) {
        this.banner = null;
        this.onBannerChange?.(null);
      }
    }
  }

  update(dt, player, dragonManager, tileMap, camera) {
    if (this.cancelIfMovementLocked(player, dragonManager)) return;
    this.updateVisualsDuringHitstop(dt);
    if (!this.active) return;

    this.elapsedTime += dt;
    this.openProgress = Math.min(1, this.openProgress + dt * 3.8);

    // Keep combat state alive in DragonManager
    dragonManager?.triggerCombatActivity?.(6.0);

    // Phase state machine
    if (this.phase === 'intro') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.phase = 'fighting';
      }
    } else if (this.phase === 'ending') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this._finishBattle(player, dragonManager);
        return;
      }
    }

    // Apply player knockback velocity + clamp to arena bounds
    if (player) {
      if (Math.hypot(this.playerKnockbackVx, this.playerKnockbackVy) > 8) {
        const stepX = this.playerKnockbackVx * dt;
        const stepY = this.playerKnockbackVy * dt;
        const nextX = player.x + stepX;
        const nextY = player.y + stepY;
        const blocked = dragonManager?.isDragonPositionBlocked?.(nextX, nextY, tileMap, { category: dragonManager?.getActiveDragon()?.category || 'land', flightAltitude: dragonManager?.flightAltitude || 0 });
        if (!blocked) {
          player.x = nextX;
          player.y = nextY;
        }
        // Dust trail during knockback
        if (Math.random() < 0.55) {
          dragonManager?.combatParticles?.push({
            x: player.x + 32 + (Math.random() - 0.5) * 18,
            y: player.y + 48 + (Math.random() - 0.5) * 10,
            vx: -this.playerKnockbackVx * 0.15,
            vy: -this.playerKnockbackVy * 0.15 - 12,
            color: '#e7dcc8',
            size: 5 + Math.random() * 4,
            life: 0,
            maxLife: 0.35,
            alpha: 0.75,
            type: 'poof_cloud'
          });
        }
        const damp = Math.pow(0.0025, dt);
        this.playerKnockbackVx *= damp;
        this.playerKnockbackVy *= damp;
      } else {
        this.playerKnockbackVx = 0;
        this.playerKnockbackVy = 0;
      }

      const clampedP = this.clampPositionToArena(player.x, player.y, 26);
      if (clampedP.hitEdge) {
        player.x = clampedP.x;
        player.y = clampedP.y;
        const knockSpeed = Math.hypot(this.playerKnockbackVx, this.playerKnockbackVy);
        if (knockSpeed > 90) {
          // Bounce off red barrier with sparks & shake!
          this.playerKnockbackVx = clampedP.edgeNormalX !== 0 ? clampedP.edgeNormalX * knockSpeed * 0.35 : this.playerKnockbackVx * 0.5;
          this.playerKnockbackVy = clampedP.edgeNormalY !== 0 ? clampedP.edgeNormalY * knockSpeed * 0.35 : this.playerKnockbackVy * 0.5;
          this.spawnBarrierSpark(player.x + 32 - clampedP.edgeNormalX * 26, player.y + 32 - clampedP.edgeNormalY * 26, clampedP.edgeNormalX, clampedP.edgeNormalY);
          const now = Date.now();
          if (now - this._lastPlayerBarrierSfxMs > 280) {
            this._lastPlayerBarrierSfxMs = now;
            soundFX.playBarrierBounce();
            camera?.shake?.(0.14, 5, clampedP.edgeNormalX, clampedP.edgeNormalY);
          }
        }
      }
    }

    // Update telegraphs (execute when timer hits 0)
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const tg = this.telegraphs[i];
      tg.timer -= dt;
      if (tg.timer <= 0) {
        this.telegraphs.splice(i, 1);
        if (this.phase === 'fighting' && typeof tg.onExecute === 'function') {
          tg.onExecute();
        }
      }
    }

    // Update Hero NPC / Astra Trial Dragon AI & Physics
    if ((this.opponentType === 'npc_hero' || this.opponentType === 'astra_trial') && this.opponentDragon) {
      this._updateHeroNpcDragon(dt, player, dragonManager, tileMap, camera);
    }

    // Clamp Wild Dragon inside arena during battle
    if (this.opponentType === 'wild' && this.opponentWild && this.opponentWild.hp > 0) {
      this._applyOpponentKnockbackAndClamp(this.opponentWild, dt, tileMap, dragonManager, camera);
    }

    // Check if player's active dragon fell to 0 HP
    if (this.phase === 'fighting' && dragonManager && player) {
      const active = dragonManager.getActiveDragon();
      if (active && active.hp !== undefined && active.hp <= 0) {
        this.handlePlayerDragonDefeated(player, dragonManager);
      }
    }
  }

  _applyOpponentKnockbackAndClamp(entity, dt, tileMap, dragonManager, camera) {
    if (!entity) return;
    if (Math.hypot(entity.knockbackVx || 0, entity.knockbackVy || 0) > 8) {
      const nextX = entity.x + entity.knockbackVx * dt;
      const nextY = entity.y + entity.knockbackVy * dt;
      const blocked = dragonManager?.isDragonPositionBlocked?.(nextX, nextY, tileMap, { category: entity.category || 'land', flightAltitude: entity.flightAltitude || 0 });
      if (!blocked) {
        entity.x = nextX;
        entity.y = nextY;
      }
      if (Math.random() < 0.55) {
        dragonManager?.combatParticles?.push({
          x: entity.x + 32 + (Math.random() - 0.5) * 18,
          y: entity.y + 48 + (Math.random() - 0.5) * 10,
          vx: -(entity.knockbackVx || 0) * 0.15,
          vy: -(entity.knockbackVy || 0) * 0.15 - 12,
          color: '#e7dcc8',
          size: 5 + Math.random() * 4,
          life: 0,
          maxLife: 0.35,
          alpha: 0.75,
          type: 'poof_cloud'
        });
      }
      const damp = Math.pow(0.0025, dt);
      entity.knockbackVx *= damp;
      entity.knockbackVy *= damp;
    } else {
      entity.knockbackVx = 0;
      entity.knockbackVy = 0;
    }

    const clamped = this.clampPositionToArena(entity.x, entity.y, 26);
    if (clamped.hitEdge) {
      entity.x = clamped.x;
      entity.y = clamped.y;
      const knockSpeed = Math.hypot(entity.knockbackVx || 0, entity.knockbackVy || 0);
      if (knockSpeed > 90) {
        entity.knockbackVx = clamped.edgeNormalX !== 0 ? clamped.edgeNormalX * knockSpeed * 0.35 : entity.knockbackVx * 0.5;
        entity.knockbackVy = clamped.edgeNormalY !== 0 ? clamped.edgeNormalY * knockSpeed * 0.35 : entity.knockbackVy * 0.5;
        this.spawnBarrierSpark(entity.x + 32 - clamped.edgeNormalX * 26, entity.y + 32 - clamped.edgeNormalY * 26, clamped.edgeNormalX, clamped.edgeNormalY);
        const now = Date.now();
        if (now - this._lastOpponentBarrierSfxMs > 280) {
          this._lastOpponentBarrierSfxMs = now;
          soundFX.playBarrierBounce();
          camera?.shake?.(0.14, 5, clamped.edgeNormalX, clamped.edgeNormalY);
        }
      }
    }
  }

  _updateHeroNpcDragon(dt, player, dragonManager, tileMap, camera) {
    const opp = this.opponentDragon;
    if (!opp || opp.hp <= 0) return;

    opp.animTimer += dt;
    opp.energy = Math.min(opp.maxEnergy, opp.energy + 18 * dt);
    opp.flightAltitude += ((opp.targetAltitude || 0) - (opp.flightAltitude || 0)) * Math.min(1, 5 * dt);

    if (opp.isDodging) {
      opp.dodgeTimer -= dt;
      if (opp.dodgeTimer <= 0) opp.isDodging = false;
    }
    for (let i = 0; i < 4; i++) {
      if (opp.skillCooldowns[i] > 0) opp.skillCooldowns[i] = Math.max(0, opp.skillCooldowns[i] - dt);
    }

    this._applyOpponentKnockbackAndClamp(opp, dt, tileMap, dragonManager, camera);

    // Sync NPC entity coordinates to mounted dragon
    if (this.opponentNpc) {
      this.opponentNpc.x = opp.x;
      this.opponentNpc.y = opp.y;
      this.opponentNpc.direction = opp.direction;
    }

    if (this.phase !== 'fighting' || !player) return;

    const dx = (player.x + 32) - (opp.x + 32);
    const dy = (player.y + 32) - (opp.y + 32);
    const dist = Math.hypot(dx, dy);

    // Face player
    if (!opp.isTelegraphing) {
      opp.direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'east' : 'west') : (dy > 0 ? 'south' : 'north');
    }

    // Tactical spacing & aggressive pursuit when not telegraphing
    if (!opp.isTelegraphing && !opp.isDodging) {
      opp.strafeTimer -= dt;
      if (opp.strafeTimer <= 0) {
        opp.strafeTimer = 1.2 + Math.random() * 1.4;
        opp.strafeDir = Math.random() < 0.5 ? 1 : -1;
      }

      const speed = opp.category === 'fly' ? 128 : 108;
      let moveX = 0;
      let moveY = 0;
      if (dist > 220) {
        moveX = (dx / (dist || 1)) * speed;
        moveY = (dy / (dist || 1)) * speed;
      } else if (dist < 110) {
        // Keep mid-range pressure while strafing
        moveX = (-dx / (dist || 1)) * speed * 0.55 + (-dy / (dist || 1)) * speed * 0.65 * opp.strafeDir;
        moveY = (-dy / (dist || 1)) * speed * 0.55 + (dx / (dist || 1)) * speed * 0.65 * opp.strafeDir;
      } else {
        // Strafe to align cardinally with player
        const alignX = Math.abs(dx) < Math.abs(dy) ? Math.sign(dx) * speed * 0.75 : (-dy / (dist || 1)) * speed * 0.5 * opp.strafeDir;
        const alignY = Math.abs(dy) < Math.abs(dx) ? Math.sign(dy) * speed * 0.75 : (dx / (dist || 1)) * speed * 0.5 * opp.strafeDir;
        moveX = alignX;
        moveY = alignY;
      }

      const wOpts = { category: opp.category || 'land', flightAltitude: opp.flightAltitude || 0 };
      if (!dragonManager?.isDragonPositionBlocked?.(opp.x + moveX * dt, opp.y, tileMap, wOpts)) {
        opp.x += moveX * dt;
      }
      if (!dragonManager?.isDragonPositionBlocked?.(opp.x, opp.y + moveY * dt, tileMap, wOpts)) {
        opp.y += moveY * dt;
      }
      const clamped = this.clampPositionToArena(opp.x, opp.y, 26);
      opp.x = clamped.x;
      opp.y = clamped.y;
    }

    // Aggressive skill selection whenever ready and in range!
    opp.aiTimer -= dt;
    if (opp.aiTimer <= 0 && !opp.isTelegraphing && !opp.isDodging) {
      const chosenSlot = this._pickEnemySkillSlot(opp, dist, true);
      if (chosenSlot !== -1) {
        this.castEnemyDragonSkill(opp, chosenSlot, player, dragonManager, camera, true);
        opp.aiTimer = 0.75 + Math.random() * 0.45;
      } else {
        opp.aiTimer = 0.25;
      }
    }
  }

  _pickEnemySkillSlot(entity, distToPlayer, isHero = false) {
    const skills = entity.skills || entity.catalog?.skills || [];
    const cds = entity.skillCooldowns || [0, 0, 0, 0];
    const energy = entity.energy ?? 100;
    const entityLevel = entity.level || 1;
    const isUnlocked = (sk, idx) => {
      if (!sk) return false;
      const req = sk.unlockLevel ?? (idx === 0 ? 1 : (idx === 1 ? 3 : (idx === 2 ? 6 : 4)));
      return entityLevel >= req;
    };

    // Priority: Ultimate (slot 2) -> Heavy Terrain (slot 1) -> Basic Attack (slot 0), respeitando nível e custo/cooldown reais
    const candidates = [];
    if (isUnlocked(skills[2], 2) && (cds[2] || 0) <= 0 && energy >= (skills[2].energyCost || 30) && distToPlayer <= 340) {
      candidates.push({ slot: 2, weight: isHero ? 50 : 35 });
    }
    if (isUnlocked(skills[1], 1) && (cds[1] || 0) <= 0 && energy >= (skills[1].energyCost || 15) && distToPlayer <= 290) {
      candidates.push({ slot: 1, weight: 40 });
    }
    if (isUnlocked(skills[0], 0) && (cds[0] || 0) <= 0 && energy >= (skills[0].energyCost || 8) && distToPlayer <= 250) {
      candidates.push({ slot: 0, weight: 30 });
    }
    if (candidates.length === 0) return -1;

    const totalW = candidates.reduce((s, c) => s + c.weight, 0);
    let r = Math.random() * totalW;
    for (const c of candidates) {
      r -= c.weight;
      if (r <= 0) return c.slot;
    }
    return candidates[0].slot;
  }

  /**
   * Shared skill caster for BOTH Wild Dragons and Hero NPC Dragons!
   * Creates a readable ground telegraph, then fires the real Sakuga VFX + damage + knockback + hitstop + shake!
   */
  castEnemyDragonSkill(caster, slotIndex, player, dragonManager, camera, isHero = false) {
    if (!caster || !player || !dragonManager) return false;
    const skills = caster.skills || caster.catalog?.skills || [];
    const skill = skills[slotIndex] || skills[0];
    if (!skill) return false;
    soundFX.playDragonSkill(skill);

    const dx = (player.x + 32) - (caster.x + 32);
    const dy = (player.y + 32) - (caster.y + 32);
    const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'east' : 'west') : (dy > 0 ? 'south' : 'north');
    caster.direction = dir;

    const tileSize = 64;
    const startX = Math.floor((caster.x + 32) / tileSize) * tileSize + tileSize / 2;
    const startY = Math.floor((caster.y + 32) / tileSize) * tileSize + tileSize / 2;

    let vx = 0, vy = 0;
    if (dir === 'north') vy = -1;
    else if (dir === 'south') vy = 1;
    else if (dir === 'east') vx = 1;
    else if (dir === 'west') vx = -1;

    const affectedTiles = [];
    if (slotIndex === 0) {
      // Fast 3-tile line attack
      for (let d = 1; d <= 3; d++) {
        affectedTiles.push({ x: startX + vx * d * tileSize, y: startY + vy * d * tileSize, dist: d });
      }
    } else if (slotIndex === 1) {
      // Heavy 3-wide × 3-long cone/wave
      for (let d = 1; d <= 3; d++) {
        for (let w = -1; w <= 1; w++) {
          const px = vx !== 0 ? startX + vx * d * tileSize : startX + w * tileSize;
          const py = vy !== 0 ? startY + vy * d * tileSize : startY + w * tileSize;
          affectedTiles.push({ x: px, y: py, dist: d });
        }
      }
    } else {
      // Ultimate: 4-long × 3-wide massive blast
      for (let d = 1; d <= 4; d++) {
        for (let w = -1; w <= 1; w++) {
          const px = vx !== 0 ? startX + vx * d * tileSize : startX + w * tileSize;
          const py = vy !== 0 ? startY + vy * d * tileSize : startY + w * tileSize;
          affectedTiles.push({ x: px, y: py, dist: d });
        }
      }
    }

    // Usa o cooldown real e o custo de energia real de cada skill (sem reduzir artificialmente)
    if (!caster.skillCooldowns) caster.skillCooldowns = [0, 0, 0, 0];
    caster.skillCooldowns[slotIndex] = Math.max(1.0, skill.cooldown || 2.5);
    caster.energy = Math.max(0, (caster.energy ?? 100) - (skill.energyCost || 12));
    caster.isTelegraphing = true;

    const telegraphDuration = slotIndex === 2 ? 0.70 : (slotIndex === 1 ? 0.56 : 0.45);
    const isHeavy = slotIndex >= 1;
    const isUltimate = slotIndex === 2;

    this.addTelegraph({
      tiles: affectedTiles,
      color: isUltimate ? '#dc2626' : (caster.color || '#ef4444'),
      duration: telegraphDuration,
      isUltimate,
      caster,
      onExecute: () => {
        caster.isTelegraphing = false;
        if ((caster.hp !== undefined && caster.hp <= 0) || caster.fsmState === 'respawning') return;

        // Spawn real Sakuga VFX!
        const emission = {
          x: caster.x + 32 + vx * 24,
          y: caster.y + 28 + vy * 24 - (caster.flightAltitude || 0)
        };
        dragonManager.sakugaVfx?.spawnSkillEffect?.({
          element: skill.element || 'fire',
          skillType: skill.type || (slotIndex === 2 ? 'ultimate' : (slotIndex === 1 ? 'terrain' : 'attack')),
          level: caster.level || 5,
          emission,
          affectedTiles,
          dir,
          dragon: caster
        });

        // Subtle cast shake
        camera?.shake?.(isUltimate ? 0.25 : 0.14, isUltimate ? 6 : 3, vx, vy);

        // Check if player is inside affected tiles
        const hitPlayer = affectedTiles.some(t => Math.hypot((player.x + 32) - t.x, (player.y + 32) - t.y) < 52);
        if (!hitPlayer) return;

        if (dragonManager.isDodging) {
          dragonManager.damageNumbers.push({
            x: player.x + 32,
            y: player.y - 22,
            text: 'ESQUIVA PERFEITA!',
            color: '#19c8b9',
            alpha: 1.0,
            life: 0,
            maxLife: 1.0
          });
          soundFX.playPop(1.35);
          return;
        }

        const active = dragonManager.getActiveDragon();
        const isPlayerMounted = Boolean(player.isMounted && dragonManager.isMounted() && active);
        const dmgScale = isUltimate ? 1.55 : (slotIndex === 1 ? 1.2 : 0.85);
        const baseDmg = Math.floor((10 + (caster.level || 1) * 2.4) * dmgScale);

        if (isPlayerMounted) {
          const mult = dragonManager.getElementalMultiplier(caster.element, active.element);
          const dmg = Math.max(4, Math.round(baseDmg * mult));
          active.hp = Math.max(0, active.hp - dmg);

          const isSuper = mult > 1.0;
          const kbStrength = isUltimate ? 245 : (slotIndex === 1 ? 175 : 85);
          this.applyKnockbackToPlayer(vx, vy, kbStrength);
          this.triggerPlayerDragonHitFlash(0.36);
          this.spawnHitBurst(player.x + 32, player.y + 24, caster.color || '#ef4444', isHeavy, isSuper);
          soundFX.playHitImpact(isHeavy, isSuper);
          camera?.shake?.(isHeavy ? 0.34 : 0.20, isSuper ? 13 : (isHeavy ? 9 : 6), vx, vy);
          this.triggerHitstop(active.hp <= 0 ? 0.14 : (isHeavy || isSuper ? 0.09 : 0.05));

          dragonManager.damageNumbers.push({
            x: player.x + 32,
            y: player.y - 22,
            text: isSuper ? `CRÍTICO! -${dmg}` : `-${dmg}`,
            color: '#ef4444',
            alpha: 1.0,
            life: 0,
            maxLife: 1.05,
            isBig: isHeavy || isSuper
          });

          if (active.hp <= 0) {
            this.handlePlayerDragonDefeated(player, dragonManager);
          }
        } else if (typeof player.takeWildDragonHit === 'function') {
          const hitRes = player.takeWildDragonHit();
          if (!hitRes.ignored) {
            this.applyKnockbackToPlayer(vx, vy, isHeavy ? 180 : 100);
            this.spawnHitBurst(player.x + 32, player.y + 24, '#ef4444', isHeavy, false);
            soundFX.playHitImpact(isHeavy, false);
            camera?.shake?.(0.24, 8, vx, vy);
            this.triggerHitstop(hitRes.fainted ? 0.14 : 0.06);

            dragonManager.damageNumbers.push({
              x: player.x + 32,
              y: player.y - 18,
              text: hitRes.fainted ? 'DESMAIOU!' : (hitRes.clothingState === 'torn' ? 'RASGOU!' : 'SEM ROUPA!'),
              color: '#ef4444',
              alpha: 1.0,
              life: 0,
              maxLife: 1.2
            });
            if (hitRes.fainted) {
              this.handlePlayerFaintedOnFoot();
              dragonManager.onPlayerFaint?.(player, caster);
            } else {
              dragonManager.onPlayerHit?.(player, hitRes, caster);
            }
          }
        }
      }
    });

    return true;
  }

  /**
   * Renders the pulsing red battle arena border, outside dimming, and ground skill telegraphs.
   */
  renderArenaFloor(ctx) {
    if (!this.active || !this.bounds) return;

    const b = this.bounds;
    const pulse = 0.5 + 0.5 * Math.sin(this.elapsedTime * 5.2);
    const scaleAnim = 0.92 + 0.08 * Math.min(1, this.openProgress);
    const w = b.width * scaleAnim;
    const h = b.height * scaleAnim;
    const x = b.centerX - w / 2;
    const y = b.centerY - h / 2;

    ctx.save();

    // 1. Subtle dark red vignette outside the arena rectangle (highlights locked zone)
    ctx.fillStyle = `rgba(32, 8, 12, ${0.32 * this.openProgress})`;
    const pad = 2600;
    ctx.beginPath();
    ctx.rect(x - pad, y - pad, w + pad * 2, h + pad * 2);
    ctx.rect(x, y, w, h);
    ctx.fill('evenodd');

    // 2. Ground Skill Telegraphs inside arena (readable danger zones)
    for (const tg of this.telegraphs) {
      const prog = 1 - Math.max(0, tg.timer / tg.maxTimer);
      const blink = 0.72 + 0.28 * Math.sin(this.elapsedTime * 28);
      for (const tile of tg.tiles) {
        const tx = tile.x - 30;
        const ty = tile.y - 30;
        const ts = 60;

        // Outer danger frame
        ctx.fillStyle = tg.isUltimate
          ? `rgba(220, 38, 38, ${0.18 + prog * 0.28})`
          : `rgba(239, 68, 68, ${0.14 + prog * 0.24})`;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(tx, ty, ts, ts, 10);
        else ctx.rect(tx, ty, ts, ts);
        ctx.fill();

        // Expanding inner charge square (shows exact moment of impact!)
        const innerSize = ts * Math.min(1, 0.22 + prog * 0.78);
        const offset = (ts - innerSize) / 2;
        ctx.fillStyle = tg.isUltimate
          ? `rgba(251, 146, 60, ${0.28 + prog * 0.36})`
          : `rgba(248, 113, 113, ${0.22 + prog * 0.30})`;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(tx + offset, ty + offset, innerSize, innerSize, 8);
        else ctx.rect(tx + offset, ty + offset, innerSize, innerSize);
        ctx.fill();

        ctx.strokeStyle = `rgba(239, 68, 68, ${(0.55 + prog * 0.45) * blink})`;
        ctx.lineWidth = tg.isUltimate ? 2.8 : 2.0;
        ctx.strokeRect(tx + 1, ty + 1, ts - 2, ts - 2);
      }
    }

    // 3. Red Glowing Arena Border (double-layered energy barrier)
    ctx.shadowColor = 'rgba(239, 68, 68, 0.85)';
    ctx.shadowBlur = 14 + pulse * 10;
    ctx.strokeStyle = `rgba(220, 38, 38, ${0.88 + pulse * 0.12})`;
    ctx.lineWidth = 6;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, 18);
    else ctx.rect(x, y, w, h);
    ctx.stroke();

    // Inner bright crimson-rose laser line
    ctx.shadowBlur = 0;
    ctx.strokeStyle = `rgba(254, 202, 202, ${0.55 + pulse * 0.35})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([18, 10]);
    ctx.lineDashOffset = -this.elapsedTime * 55;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x + 5, y + 5, w - 10, h - 10, 14);
    else ctx.rect(x + 5, y + 5, w - 10, h - 10);
    ctx.stroke();
    ctx.setLineDash([]);

    // 4. Corner Battle Markers (4 glowing red emblems)
    const corners = [
      [x, y],
      [x + w, y],
      [x, y + h],
      [x + w, y + h]
    ];
    for (const [cx, cy] of corners) {
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(cx, cy, 9 + pulse * 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fee2e2';
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * Renders the Hero NPC mounted on their dragon inside the battle arena (with hit-flash & recoil!).
   */
  renderHeroNpcOpponent(ctx, dragonManager, npcManager) {
    if (!this.active || (this.opponentType !== 'npc_hero' && this.opponentType !== 'astra_trial') || !this.opponentDragon) return;
    const opp = this.opponentDragon;
    if (opp.hp <= 0) return;

    const alt = opp.flightAltitude || 0;
    const bounce = Math.sin(opp.animTimer * 6) * 4;
    const hitJitter = opp.hitFlashTimer > 0 ? Math.sin(opp.hitFlashTimer * 95) * 4 : 0;
    const drawX = Math.round(opp.x + (opp.recoilX || 0) + hitJitter);
    const drawY = Math.round(opp.y + bounce - alt + (opp.recoilY || 0));
    const dir = opp.direction || 'south';
    const isWest = dir === 'west';

    ctx.save();

    // 1. Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
    ctx.beginPath();
    ctx.ellipse(drawX + 32, opp.y + 54, 24, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Telegraph charging aura under dragon
    if (opp.isTelegraphing) {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(drawX + 32, opp.y + 52, 34 + Math.sin(this.elapsedTime * 24) * 4, 16, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Dodge shimmer
    if (opp.isDodging) {
      ctx.globalAlpha = 0.55;
    }

    // Hit-flash blink (solid white/red pulse)
    const isFlashFrame = opp.hitFlashTimer > 0 && (Math.floor(opp.hitFlashTimer * 28) % 2 === 0);
    if (isFlashFrame) {
      ctx.filter = 'brightness(3.2) contrast(1.2) saturate(0.2)';
    }

    // 2. Render opponent dragon sprite
    const spriteSet = dragonManager?.dragonSpriteFrames?.[opp.id];
    const mountLayout = getDragonMountLayout(opp.id, dir);
    if (spriteSet) {
      let frames = spriteSet.flying_side || spriteSet.flying;
      if (dir === 'north' && spriteSet.flying_north?.length) frames = spriteSet.flying_north;
      else if (dir === 'south' && spriteSet.flying_south?.length) frames = spriteSet.flying_south;
      const frameImg = frames?.[Math.floor((opp.animTimer * 10) % frames.length)];
      if (frameImg && frameImg.complete && frameImg.naturalWidth > 0) {
        ctx.save();
        ctx.translate(drawX + 32, drawY + 28);
        if (isWest) ctx.scale(-1, 1);
        const sp = getDragonSpriteLayout(opp.id, dir, true);
        ctx.drawImage(frameImg, sp.left, sp.top, sp.width, sp.height);
        ctx.restore();
      }
    } else {
      ctx.fillStyle = opp.color || '#ef4444';
      ctx.beginPath();
      ctx.arc(drawX + 32, drawY + 28, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Render Hero NPC seated on the dragon's saddle
    if (this.opponentNpc && npcManager?.avatarRenderer) {
      const avatarScale = 0.355;
      const seatX = Math.round(drawX + 32 + (mountLayout?.x || 0));
      const seatY = Math.round(drawY + 28 + (mountLayout?.y || -10) - (265 * avatarScale) + 28);
      ctx.save();
      npcManager.avatarRenderer.render(
        ctx,
        seatX,
        seatY,
        dir,
        'idle',
        opp.animTimer,
        this.opponentNpc.avatarConfig,
        avatarScale
      );
      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * Renders hit-impact bursts (comic shockwave + sparks) and red barrier sparks in world space.
   */
  renderArenaOverlay(ctx) {
    // 1. Hit bursts
    for (const b of this.hitBursts) {
      const p = Math.min(1, b.life / b.maxLife);
      const inv = 1 - p;
      ctx.save();
      ctx.translate(b.x, b.y);

      // Expanding impact shockwave ring
      ctx.strokeStyle = b.isSuper ? `rgba(250, 204, 21, ${inv * 0.95})` : `rgba(255, 255, 255, ${inv * 0.9})`;
      ctx.lineWidth = (b.isHeavy ? 5 : 3) * inv;
      ctx.beginPath();
      ctx.arc(0, 0, 8 + b.maxRadius * (1 - inv * inv), 0, Math.PI * 2);
      ctx.stroke();

      // Core impact flash star (first 45% of life)
      if (p < 0.45) {
        const starScale = 1 - (p / 0.45);
        const rays = b.isSuper ? 8 : 6;
        const outerR = (b.isHeavy ? 34 : 22) * (0.6 + starScale * 0.5);
        const innerR = outerR * 0.36;
        ctx.save();
        ctx.rotate(b.rotation);
        ctx.fillStyle = b.accent;
        ctx.globalAlpha = starScale;
        ctx.beginPath();
        for (let i = 0; i < rays * 2; i++) {
          const r = i % 2 === 0 ? outerR : innerR;
          const a = (i * Math.PI) / rays;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // High-speed directional impact streaks
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.isHeavy ? 3.2 : 2.2;
      ctx.lineCap = 'round';
      ctx.globalAlpha = inv;
      for (const sp of b.sparks) {
        const len = Math.hypot(sp.vx, sp.vy) || 1;
        const dx = (sp.vx / len) * sp.len * inv;
        const dy = (sp.vy / len) * sp.len * inv;
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y);
        ctx.lineTo(sp.x - dx, sp.y - dy);
        ctx.stroke();
      }

      ctx.restore();
    }

    // 2. Barrier collision sparks
    for (const s of this.barrierSparks) {
      const inv = 1 - Math.min(1, s.life / s.maxLife);
      ctx.save();
      ctx.globalAlpha = inv;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * inv, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

export default BattleArenaManager;
