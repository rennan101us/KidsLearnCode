/**
 * MusicManager - Gerenciador de Trilhas Musicais (.wav) com Loop Contínuo, Pause/Resume e Crossfade
 *
 * Comportamento:
 * - Música da ilha fica sempre em loop contínuo.
 * - Ao entrar em batalha, PAUSA a música da ilha (mantendo posição) e toca a música da batalha em loop.
 * - Enquanto estiver na arena (inclusive ao trocar de dragão), a música de batalha continua em loop sem parar.
 * - Ao terminar a batalha (vitória/derrota), toca a fanfarra e RETOMA a música da ilha exatamente de onde pausou.
 * - Ao recarregar a página, desbloqueia e inicia a música da ilha atual no primeiro gesto do usuário (click/tecla/toque).
 */

export const MUSIC_MANIFEST = {
  islands: {
    ilha_lua: 'audio/music/island_ilha_lua.wav',
    ilha_glacial: 'audio/music/island_ilha_glacial.wav',
    ilha_vulcanica: 'audio/music/island_ilha_vulcanica.wav',
    ilha_tempestade: 'audio/music/island_ilha_tempestade.wav'
  },
  wildBattles: {
    ilha_lua: 'audio/music/battle_wild_ilha_lua.wav',
    ilha_glacial: 'audio/music/battle_wild_ilha_glacial.wav',
    ilha_vulcanica: 'audio/music/battle_wild_ilha_vulcanica.wav',
    ilha_tempestade: 'audio/music/battle_wild_ilha_tempestade.wav'
  },
  npcArchetypes: {
    wolf_hunter: 'audio/music/battle_npc_wolf_hunter.wav',
    bat_vampire: 'audio/music/battle_npc_bat_vampire.wav',
    eagle_archer: 'audio/music/battle_npc_eagle_archer.wav',
    cat_mage: 'audio/music/battle_npc_cat_mage.wav'
  },
  npcIndividualOverrides: {
    // Mapeamento individual pronto para sobrescrever qualquer NPC específico (Heróis ou Mestres)
  },
  fanfares: {
    victory: 'audio/music/fanfare_victory.wav',
    defeat: 'audio/music/fanfare_defeat.wav'
  }
};

const NPC_ID_TO_ARCHETYPE = {
  char_wolf_hunter_m: 'wolf_hunter',
  char_wolf_hunter_f: 'wolf_hunter',
  char_bat_vampire_m: 'bat_vampire',
  char_bat_vampire_f: 'bat_vampire',
  char_eagle_archer_m: 'eagle_archer',
  char_eagle_archer_f: 'eagle_archer',
  char_cat_mage_m: 'cat_mage',
  char_cat_witch_f: 'cat_mage'
};

const STORAGE_KEY = 'klc_audio_settings_v1';

export class MusicManager {
  constructor() {
    this.volume = 0.45;
    this.isMuted = false;

    this.currentIslandId = 'ilha_lua';
    this.inBattle = false;

    // Deck dedicado da ilha (fica em loop e é apenas pausado durante batalhas)
    this.islandAudio = null;
    this.islandTrackId = null;

    // Deck dedicado de batalha / fanfarra
    this.battleAudio = null;
    this.battleTrackKey = null;

    this.fadingOutAudios = new Set();
    this.missingUrls = new Set();
    this.unlocked = false;
    this._fanfareTimer = null;

    this._loadSettings();
    this._bindAutoplayUnlock();
  }

  _loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed.bgmVolume === 'number') {
          this.volume = Math.max(0, Math.min(1, parsed.bgmVolume));
        }
        if (typeof parsed.bgmMuted === 'boolean') {
          this.isMuted = parsed.bgmMuted;
        }
      }
    } catch (_) {}
  }

  _saveSettings(extra = {}) {
    try {
      const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      const next = {
        ...existing,
        bgmVolume: this.volume,
        bgmMuted: this.isMuted,
        ...extra
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (_) {}
  }

  _bindAutoplayUnlock() {
    if (typeof window === 'undefined') return;
    const unlock = () => {
      if (this.unlocked) {
        // Garante que se a trilha ativa ainda não começou a tocar, ela inicie agora
        this._ensureActiveTrackPlaying();
        return;
      }
      this.unlocked = true;
      this._ensureActiveTrackPlaying();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
  }

  _ensureActiveTrackPlaying() {
    if (this.inBattle) {
      if (this.battleAudio && this.battleAudio.paused) {
        this.battleAudio.volume = this.isMuted ? 0 : this.volume;
        this.battleAudio.play().catch(() => {});
      }
    } else {
      if (!this.islandAudio || this.islandTrackId !== this.currentIslandId) {
        this.playIslandTheme(this.currentIslandId, 700);
      } else if (this.islandAudio.paused) {
        this.islandAudio.volume = this.isMuted ? 0 : this.volume;
        this.islandAudio.play().catch(() => {});
      }
    }
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, Number(val) || 0));
    this._saveSettings();
    const effective = this.isMuted ? 0 : this.volume;
    if (this.inBattle && this.battleAudio) {
      this.battleAudio.volume = effective;
    } else if (!this.inBattle && this.islandAudio && !this.islandAudio.paused) {
      this.islandAudio.volume = effective;
    }
  }

  setMuted(muted) {
    this.isMuted = !!muted;
    this._saveSettings();
    const effective = this.isMuted ? 0 : this.volume;
    if (this.battleAudio) this.battleAudio.volume = effective;
    if (this.islandAudio) this.islandAudio.volume = this.inBattle ? 0 : effective;
  }

  toggleMute() {
    this.setMuted(!this.isMuted);
    return this.isMuted;
  }

  /**
   * Toca a música temática da ilha atual em loop contínuo (com crossfade suave).
   */
  playIslandTheme(islandId = 'ilha_lua', crossfadeMs = 900) {
    const normalizedId = MUSIC_MANIFEST.islands[islandId] ? islandId : 'ilha_lua';
    this.currentIslandId = normalizedId;
    if (this.inBattle) return; // Não interrompe música de batalha

    const url = MUSIC_MANIFEST.islands[normalizedId];
    if (!url || this.missingUrls.has(url)) return;

    // Se já é a música desta ilha, apenas garante que está tocando em loop
    if (this.islandAudio && this.islandTrackId === normalizedId) {
      this.islandAudio.loop = true;
      if (this.islandAudio.paused && this.unlocked) {
        this.islandAudio.play().then(() => {
          this._fadeIn(this.islandAudio, Math.min(600, crossfadeMs), () => !this.inBattle && this.islandAudio === this.islandAudio);
        }).catch(() => {});
      }
      return;
    }

    const prevIsland = this.islandAudio;
    const nextAudio = new Audio(url);
    nextAudio.loop = true;
    nextAudio.preload = 'auto';
    nextAudio.volume = 0;

    nextAudio.addEventListener('error', () => {
      this.missingUrls.add(url);
      if (this.islandAudio === nextAudio) {
        this.islandAudio = null;
        this.islandTrackId = null;
      }
    });

    this.islandAudio = nextAudio;
    this.islandTrackId = normalizedId;

    if (prevIsland && prevIsland !== nextAudio) {
      this._fadeOutAndDispose(prevIsland, crossfadeMs);
    }

    if (!this.unlocked) return;

    const p = nextAudio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        if (this.islandAudio === nextAudio && !this.inBattle) {
          this._fadeIn(nextAudio, crossfadeMs, () => this.islandAudio === nextAudio && !this.inBattle);
        }
      }).catch(() => {
        this.unlocked = false;
      });
    } else {
      this._fadeIn(nextAudio, crossfadeMs, () => this.islandAudio === nextAudio && !this.inBattle);
    }
  }

  /**
   * Pausa a música da ilha (mantendo a posição) para iniciar a batalha.
   */
  _pauseIslandForBattle(fadeMs = 350) {
    const audio = this.islandAudio;
    if (!audio || audio.paused) return;
    const startVol = audio.volume;
    if (fadeMs <= 0 || startVol <= 0.001) {
      audio.volume = 0;
      audio.pause();
      return;
    }
    const start = performance.now();
    const step = (now) => {
      if (!this.inBattle || this.islandAudio !== audio) return;
      const t = Math.min(1, (now - start) / fadeMs);
      audio.volume = Math.max(0, startVol * (1 - t));
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        audio.pause();
      }
    };
    requestAnimationFrame(step);
  }

  /**
   * Retoma a música da ilha exatamente de onde pausou (em loop contínuo).
   */
  _resumeIslandAfterBattle(fadeMs = 800) {
    if (this.inBattle) return;
    if (this.islandAudio && this.islandTrackId === this.currentIslandId) {
      this.islandAudio.loop = true;
      this.islandAudio.volume = 0;
      const p = this.islandAudio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (!this.inBattle && this.islandAudio) {
            this._fadeIn(this.islandAudio, fadeMs, () => !this.inBattle);
          }
        }).catch(() => {});
      } else {
        this._fadeIn(this.islandAudio, fadeMs, () => !this.inBattle);
      }
    } else {
      this.playIslandTheme(this.currentIslandId, fadeMs);
    }
  }

  /**
   * Toca a música de batalha contra dragão selvagem da ilha especificada (em loop contínuo).
   */
  playWildBattleTheme(islandId = null, crossfadeMs = 380) {
    const targetIsland = islandId || this.currentIslandId || 'ilha_lua';
    const normalizedId = MUSIC_MANIFEST.wildBattles[targetIsland] ? targetIsland : 'ilha_lua';
    const key = `battle_wild:${normalizedId}`;
    if (this.inBattle && this.battleTrackKey === key && this.battleAudio && !this.battleAudio.paused) {
      return;
    }
    this.inBattle = true;
    this._clearFanfareTimer();
    this._pauseIslandForBattle(crossfadeMs);

    const url = MUSIC_MANIFEST.wildBattles[normalizedId];
    this._playBattleUrl(key, url, { loop: true, crossfadeMs });
  }

  /**
   * Toca o tema de batalha de um NPC (em loop contínuo).
   */
  playNpcBattleTheme(npcId, islandId = null, crossfadeMs = 380) {
    const key = `battle_npc:${npcId || 'generic'}`;
    if (this.inBattle && this.battleTrackKey === key && this.battleAudio && !this.battleAudio.paused) {
      return;
    }
    this.inBattle = true;
    this._clearFanfareTimer();
    this._pauseIslandForBattle(crossfadeMs);

    const url = this.resolveNpcBattleUrl(npcId, islandId);
    this._playBattleUrl(key, url, { loop: true, crossfadeMs });
  }

  resolveNpcBattleUrl(npcId, islandId = null) {
    if (npcId && MUSIC_MANIFEST.npcIndividualOverrides[npcId]) {
      return MUSIC_MANIFEST.npcIndividualOverrides[npcId];
    }
    const archetype = npcId ? NPC_ID_TO_ARCHETYPE[npcId] : null;
    if (archetype && MUSIC_MANIFEST.npcArchetypes[archetype]) {
      return MUSIC_MANIFEST.npcArchetypes[archetype];
    }
    const targetIsland = islandId || this.currentIslandId || 'ilha_lua';
    return MUSIC_MANIFEST.wildBattles[targetIsland] || MUSIC_MANIFEST.wildBattles.ilha_lua;
  }

  /**
   * Toca fanfarra de Vitória ou Derrota e RETOMA a música da ilha ao terminar.
   */
  playBattleResult(victory = true, returnDelayMs = 4000) {
    this.inBattle = false;
    this._clearFanfareTimer();

    const key = victory ? 'fanfare:victory' : 'fanfare:defeat';
    const url = victory ? MUSIC_MANIFEST.fanfares.victory : MUSIC_MANIFEST.fanfares.defeat;

    const audio = this._playBattleUrl(key, url, {
      loop: false,
      crossfadeMs: 220,
      onEnded: () => {
        if (!this.inBattle) {
          this.battleAudio = null;
          this.battleTrackKey = null;
          this._resumeIslandAfterBattle(850);
        }
      }
    });

    if (!audio) {
      this._fanfareTimer = setTimeout(() => {
        if (!this.inBattle) {
          this._resumeIslandAfterBattle(850);
        }
      }, returnDelayMs);
    }
  }

  /**
   * Encerra a batalha (ex: fuga) e retoma suavemente a música da ilha.
   */
  returnToIslandTheme(crossfadeMs = 700) {
    this.inBattle = false;
    this._clearFanfareTimer();
    if (this.battleAudio) {
      this._fadeOutAndDispose(this.battleAudio, Math.min(450, crossfadeMs));
      this.battleAudio = null;
      this.battleTrackKey = null;
    }
    this._resumeIslandAfterBattle(crossfadeMs);
  }

  stop(fadeOutMs = 500) {
    this._clearFanfareTimer();
    if (this.battleAudio) {
      this._fadeOutAndDispose(this.battleAudio, fadeOutMs);
      this.battleAudio = null;
      this.battleTrackKey = null;
    }
    if (this.islandAudio) {
      this._fadeOutAndDispose(this.islandAudio, fadeOutMs);
      this.islandAudio = null;
      this.islandTrackId = null;
    }
    this.inBattle = false;
  }

  _clearFanfareTimer() {
    if (this._fanfareTimer) {
      clearTimeout(this._fanfareTimer);
      this._fanfareTimer = null;
    }
  }

  _playBattleUrl(key, url, { loop = true, crossfadeMs = 350, onEnded = null } = {}) {
    if (!url || this.missingUrls.has(url)) {
      if (this.battleAudio) {
        this._fadeOutAndDispose(this.battleAudio, 300);
        this.battleAudio = null;
      }
      this.battleTrackKey = key;
      return null;
    }

    const prev = this.battleAudio;
    const nextAudio = new Audio(url);
    nextAudio.loop = loop;
    nextAudio.preload = 'auto';
    nextAudio.volume = 0;

    let failed = false;
    nextAudio.addEventListener('error', () => {
      if (failed) return;
      failed = true;
      this.missingUrls.add(url);
      if (this.battleAudio === nextAudio) {
        this.battleAudio = null;
      }
    });

    if (onEnded) {
      nextAudio.addEventListener('ended', onEnded, { once: true });
    }

    this.battleAudio = nextAudio;
    this.battleTrackKey = key;

    if (prev && prev !== nextAudio) {
      this._fadeOutAndDispose(prev, crossfadeMs);
    }

    const p = nextAudio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        if (!failed && this.battleAudio === nextAudio) {
          this._fadeIn(nextAudio, crossfadeMs, () => this.battleAudio === nextAudio);
        }
      }).catch(() => {
        this.unlocked = false;
      });
    } else {
      this._fadeIn(nextAudio, crossfadeMs, () => this.battleAudio === nextAudio);
    }

    return nextAudio;
  }

  _fadeIn(audio, durationMs, shouldContinue) {
    const targetVol = this.isMuted ? 0 : this.volume;
    if (durationMs <= 0 || targetVol === 0) {
      audio.volume = targetVol;
      return;
    }
    const start = performance.now();
    const step = (now) => {
      if (!shouldContinue()) return;
      const t = Math.min(1, (now - start) / durationMs);
      audio.volume = (this.isMuted ? 0 : this.volume) * t;
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  _fadeOutAndDispose(audio, durationMs) {
    if (!audio) return;
    this.fadingOutAudios.add(audio);
    const startVol = audio.volume;
    if (durationMs <= 0 || startVol <= 0.001) {
      audio.pause();
      audio.src = '';
      this.fadingOutAudios.delete(audio);
      return;
    }
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / durationMs);
      audio.volume = Math.max(0, startVol * (1 - t));
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        audio.pause();
        audio.src = '';
        this.fadingOutAudios.delete(audio);
      }
    };
    requestAnimationFrame(step);
  }
}

export const musicManager = new MusicManager();
