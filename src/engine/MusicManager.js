/**
 * MusicManager - Gerenciador de Trilhas Musicais (.wav) com Crossfade Suave
 *
 * Suporta:
 * - Música de fundo temática por ilha (4 ilhas)
 * - Música de batalha contra dragões selvagens por ilha (4 trilhas)
 * - Música de batalha contra NPCs Heróis por arquétipo (4 trilhas) + mapeamento individual por ID de NPC
 * - Fanfarras de Vitória e Derrota com retorno automático à música da ilha
 * - Fallback silencioso caso algum arquivo .wav ainda não tenha sido colocado em public/audio/music/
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
  // Mapeamento individual pronto para sobrescrever qualquer NPC específico (Heróis ou Mestres)
  npcIndividualOverrides: {
    // Exemplo futuro:
    // npc_bull_blacksmith: 'audio/music/battle_npc_brutus.wav',
    // npc_chameleon_magician: 'audio/music/battle_npc_cromos.wav',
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
    this.currentTrackUrl = null;
    this.currentTrackKey = null;
    this.currentIslandId = 'ilha_lua';
    this.inBattle = false;

    this.activeAudio = null;
    this.fadingOutAudios = new Set();
    this.missingUrls = new Set();
    this.pendingTrack = null;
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
      if (this.unlocked) return;
      this.unlocked = true;
      if (this.pendingTrack) {
        const { key, url, options } = this.pendingTrack;
        this.pendingTrack = null;
        this._playUrl(key, url, options);
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, Number(val) || 0));
    this._saveSettings();
    if (this.activeAudio && !this.isMuted) {
      this.activeAudio.volume = this.volume;
    }
  }

  setMuted(muted) {
    this.isMuted = !!muted;
    this._saveSettings();
    if (this.activeAudio) {
      this.activeAudio.volume = this.isMuted ? 0 : this.volume;
    }
  }

  toggleMute() {
    this.setMuted(!this.isMuted);
    return this.isMuted;
  }

  /**
   * Toca a música temática da ilha atual (com crossfade suave).
   */
  playIslandTheme(islandId = 'ilha_lua', crossfadeMs = 950) {
    const normalizedId = MUSIC_MANIFEST.islands[islandId] ? islandId : 'ilha_lua';
    this.currentIslandId = normalizedId;
    if (this.inBattle) return; // Não interrompe música de batalha

    const url = MUSIC_MANIFEST.islands[normalizedId];
    this._playUrl(`island:${normalizedId}`, url, { loop: true, crossfadeMs });
  }

  /**
   * Toca a música de batalha contra dragão selvagem da ilha especificada.
   */
  playWildBattleTheme(islandId = null, crossfadeMs = 420) {
    const targetIsland = islandId || this.currentIslandId || 'ilha_lua';
    const normalizedId = MUSIC_MANIFEST.wildBattles[targetIsland] ? targetIsland : 'ilha_lua';
    this.inBattle = true;
    this._clearFanfareTimer();

    const url = MUSIC_MANIFEST.wildBattles[normalizedId];
    this._playUrl(`battle_wild:${normalizedId}`, url, { loop: true, crossfadeMs });
  }

  /**
   * Resolve e toca o tema de batalha de um NPC (verifica override individual -> arquétipo -> fallback da ilha).
   */
  playNpcBattleTheme(npcId, islandId = null, crossfadeMs = 420) {
    this.inBattle = true;
    this._clearFanfareTimer();

    const url = this.resolveNpcBattleUrl(npcId, islandId);
    this._playUrl(`battle_npc:${npcId || 'generic'}`, url, { loop: true, crossfadeMs });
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
   * Toca fanfarra de Vitória ou Derrota e retorna automaticamente à música da ilha.
   */
  playBattleResult(victory = true, returnDelayMs = 4200) {
    this.inBattle = false;
    this._clearFanfareTimer();

    const key = victory ? 'fanfare:victory' : 'fanfare:defeat';
    const url = victory ? MUSIC_MANIFEST.fanfares.victory : MUSIC_MANIFEST.fanfares.defeat;

    const audio = this._playUrl(key, url, {
      loop: false,
      crossfadeMs: 260,
      onEnded: () => {
        if (!this.inBattle) {
          this.playIslandTheme(this.currentIslandId, 900);
        }
      }
    });

    // Fallback de segurança caso o .wav da fanfarra não exista ainda
    if (!audio) {
      this._fanfareTimer = setTimeout(() => {
        if (!this.inBattle) {
          this.playIslandTheme(this.currentIslandId, 900);
        }
      }, returnDelayMs);
    }
  }

  /**
   * Encerra a batalha (ex: fuga) e volta suavemente para a música da ilha.
   */
  returnToIslandTheme(crossfadeMs = 800) {
    this.inBattle = false;
    this._clearFanfareTimer();
    this.playIslandTheme(this.currentIslandId, crossfadeMs);
  }

  stop(fadeOutMs = 500) {
    this._clearFanfareTimer();
    if (this.activeAudio) {
      this._fadeOutAndDispose(this.activeAudio, fadeOutMs);
      this.activeAudio = null;
    }
    this.currentTrackKey = null;
    this.currentTrackUrl = null;
  }

  _clearFanfareTimer() {
    if (this._fanfareTimer) {
      clearTimeout(this._fanfareTimer);
      this._fanfareTimer = null;
    }
  }

  _playUrl(key, url, { loop = true, crossfadeMs = 800, onEnded = null } = {}) {
    if (!url) return null;
    if (this.currentTrackKey === key && this.activeAudio && !this.activeAudio.paused) {
      return this.activeAudio;
    }

    if (this.missingUrls.has(url)) {
      this.currentTrackKey = key;
      this.currentTrackUrl = url;
      if (this.activeAudio) {
        this._fadeOutAndDispose(this.activeAudio, Math.min(400, crossfadeMs));
        this.activeAudio = null;
      }
      return null;
    }

    if (!this.unlocked) {
      this.pendingTrack = { key, url, options: { loop, crossfadeMs, onEnded } };
      this.currentTrackKey = key;
      this.currentTrackUrl = url;
      return null;
    }

    const previousAudio = this.activeAudio;
    const nextAudio = new Audio(url);
    nextAudio.loop = loop;
    nextAudio.preload = 'auto';
    nextAudio.volume = 0;

    let failed = false;
    nextAudio.addEventListener('error', () => {
      if (failed) return;
      failed = true;
      this.missingUrls.add(url);
      if (this.activeAudio === nextAudio) {
        this.activeAudio = null;
      }
      console.info(`[MusicManager] Trilha .wav não encontrada (fallback silencioso): ${url}`);
    });

    if (onEnded) {
      nextAudio.addEventListener('ended', onEnded, { once: true });
    }

    this.activeAudio = nextAudio;
    this.currentTrackKey = key;
    this.currentTrackUrl = url;

    if (previousAudio && previousAudio !== nextAudio) {
      this._fadeOutAndDispose(previousAudio, crossfadeMs);
    }

    const playPromise = nextAudio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          if (failed || this.activeAudio !== nextAudio) return;
          this._fadeIn(nextAudio, crossfadeMs);
        })
        .catch(() => {
          // Autoplay bloqueado pelo navegador: agenda para o próximo gesto
          if (!failed && this.activeAudio === nextAudio) {
            this.unlocked = false;
            this.pendingTrack = { key, url, options: { loop, crossfadeMs, onEnded } };
          }
        });
    } else {
      this._fadeIn(nextAudio, crossfadeMs);
    }

    return nextAudio;
  }

  _fadeIn(audio, durationMs) {
    const targetVol = this.isMuted ? 0 : this.volume;
    if (durationMs <= 0 || targetVol === 0) {
      audio.volume = targetVol;
      return;
    }
    const start = performance.now();
    const step = (now) => {
      if (this.activeAudio !== audio) return;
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
