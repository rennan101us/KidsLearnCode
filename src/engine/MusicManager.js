/**
 * MusicManager - Gerenciador Definitivo de Trilhas Musicais (.wav) via Web Audio API
 *
 * Por que Web Audio API (AudioContext + AudioBufferSourceNode + GainNode):
 * - Uma vez desbloqueado no 1º gesto do usuário, NUNCA mais sofre bloqueio de autoplay
 *   ao viajar entre ilhas, entrar em batalha ou retornar após fanfarras.
 * - Loop 100% contínuo sem falhas (gapless) e cache em memória de cada .wav decodificado.
 * - Pausa real com retomada exata: guarda o offset da música da ilha ao entrar em batalha
 *   e retoma exatamente de onde parou ao sair da batalha.
 */

export const MUSIC_MANIFEST = {
  islands: {
    ilha_lua: 'audio/music/island_ilha_lua.wav?v=no_cymbal_1',
    ilha_glacial: 'audio/music/island_ilha_glacial.wav',
    ilha_vulcanica: 'audio/music/island_ilha_vulcanica.wav',
    ilha_tempestade: 'audio/music/island_ilha_tempestade.wav',
    ocean_swim: 'audio/music/ocean_swim.wav'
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
  bossBattles: {
    kreka: 'audio/music/battle_boss_kreka.wav?v=vsco2_orch_1'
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
    this.ctx = null;
    this.masterGain = null;
    this.volume = 0.45;
    this.isMuted = false;

    this.currentIslandId = 'ilha_lua';
    this.inBattle = false;

    // Cache de AudioBuffers decodificados e promises em andamento
    this.bufferCache = new Map();
    this.loadingPromises = new Map();
    this.missingUrls = new Set();

    // Estado do deck da ilha (com pause/resume por offset)
    this.islandNode = null;
    this.islandGain = null;
    this.islandTrackId = null;
    this.islandStartedAt = 0;
    this.islandPausedOffset = 0;
    this._islandRequestSeq = 0;

    // Estado do deck de batalha / fanfarra
    this.battleNode = null;
    this.battleGain = null;
    this.battleTrackKey = null;
    this._battleRequestSeq = 0;
    this._fanfareTimer = null;

    this._loadSettings();
    this._bindAutoplayUnlock();
  }

  _ensureContext() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.isMuted || this.cinematicMuted ? 0 : this.volume, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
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
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        ...existing,
        bgmVolume: this.volume,
        bgmMuted: this.isMuted,
        ...extra
      }));
    } catch (_) {}
  }

  _isLoadingScreenVisible() {
    if (typeof document === 'undefined') return false;
    const loadingScreen = document.getElementById('loading-screen');
    return Boolean(loadingScreen && loadingScreen.style.display !== 'none');
  }

  _bindAutoplayUnlock() {
    if (typeof window === 'undefined') return;
    const unlock = () => {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const resumeAndPlay = () => {
        if (this._isLoadingScreenVisible()) return;
        if (this.inBattle) {
          if (!this.battleNode && this.battleTrackKey) {
            if (this.battleTrackKey.startsWith('battle_wild:')) {
              this.playWildBattleTheme(this.battleTrackKey.split(':')[1], 300);
            } else if (this.battleTrackKey.startsWith('battle_npc:')) {
              this.playNpcBattleTheme(this.battleTrackKey.split(':')[1], this.currentIslandId, 300);
            }
          }
        } else if (!this.islandNode) {
          this.playIslandTheme(this.currentIslandId, 650);
        }
      };
      if (ctx.state === 'suspended') {
        ctx.resume().then(resumeAndPlay).catch(() => {});
      } else {
        resumeAndPlay();
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
  }

  async _loadBuffer(url) {
    if (!url || this.missingUrls.has(url)) return null;
    if (this.bufferCache.has(url)) return this.bufferCache.get(url);
    if (this.loadingPromises.has(url)) return this.loadingPromises.get(url);

    const ctx = this._ensureContext();
    if (!ctx) return null;

    const promise = fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((arr) => ctx.decodeAudioData(arr))
      .then((decoded) => {
        this.bufferCache.set(url, decoded);
        this.loadingPromises.delete(url);
        return decoded;
      })
      .catch(() => {
        this.missingUrls.add(url);
        this.loadingPromises.delete(url);
        return null;
      });

    this.loadingPromises.set(url, promise);
    return promise;
  }

  _stopNodeWithFade(node, gainNode, fadeMs = 450) {
    if (!node) return;
    const ctx = this.ctx;
    try {
      if (ctx && gainNode && fadeMs > 0) {
        const now = ctx.currentTime;
        const dur = fadeMs / 1000;
        gainNode.gain.cancelScheduledValues(now);
        gainNode.gain.setValueAtTime(gainNode.gain.value, now);
        gainNode.gain.linearRampToValueAtTime(0.0001, now + dur);
        node.stop(now + dur + 0.02);
      } else {
        node.stop();
      }
    } catch (_) {}
  }

  // Temporary mix change only. Never persist this in the player's settings.
  setCinematicMuted(active) {
    this.cinematicMuted = active;
    if (this.masterGain && this.ctx) {
      const gain = this.masterGain.gain;
      gain.cancelScheduledValues(this.ctx.currentTime);
      gain.setTargetAtTime(active || this.isMuted ? 0 : this.volume, this.ctx.currentTime, active ? 0.025 : 0.16);
    }
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, Number(val) || 0));
    this._saveSettings();
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.isMuted || this.cinematicMuted ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
  }

  setMuted(muted) {
    this.isMuted = !!muted;
    this._saveSettings();
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.isMuted || this.cinematicMuted ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
  }

  toggleMute() {
    this.setMuted(!this.isMuted);
    return this.isMuted;
  }

  /**
   * Toca a música temática da ilha atual em loop contínuo (com crossfade suave).
   */
  async playIslandTheme(islandId = 'ilha_lua', crossfadeMs = 850) {
    const normalizedId = MUSIC_MANIFEST.islands[islandId] ? islandId : 'ilha_lua';
    const isSameIsland = this.islandTrackId === normalizedId;
    this.currentIslandId = normalizedId;
    if (this.inBattle || this._isLoadingScreenVisible()) return;

    // Se já está tocando a mesma ilha, mantém sem reiniciar
    if (isSameIsland && this.islandNode) return;

    const url = MUSIC_MANIFEST.islands[normalizedId];
    const reqSeq = ++this._islandRequestSeq;
    const buffer = await this._loadBuffer(url);

    // Abortou ou entrou em batalha ou tela de carregamento ainda visível ou mudou de ilha enquanto carregava
    if (!buffer || reqSeq !== this._islandRequestSeq || this.inBattle || this._isLoadingScreenVisible()) return;

    const ctx = this._ensureContext();
    if (!ctx) return;

    // Crossfade out da ilha anterior
    if (this.islandNode) {
      this._stopNodeWithFade(this.islandNode, this.islandGain, crossfadeMs);
      this.islandNode = null;
      this.islandGain = null;
    }

    const offset = isSameIsland ? (this.islandPausedOffset % buffer.duration) : 0;
    if (!isSameIsland) this.islandPausedOffset = 0;

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(1.0, now + Math.max(0.05, crossfadeMs / 1000));

    src.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, offset);

    this.islandNode = src;
    this.islandGain = gain;
    this.islandTrackId = normalizedId;
    this.islandStartedAt = now - offset;
  }

  _pauseIslandForBattle(fadeMs = 320) {
    if (!this.islandNode || !this.ctx) return;
    const buf = this.islandNode.buffer;
    if (buf && buf.duration > 0) {
      this.islandPausedOffset = (this.ctx.currentTime - this.islandStartedAt) % buf.duration;
    }
    this._stopNodeWithFade(this.islandNode, this.islandGain, fadeMs);
    this.islandNode = null;
    this.islandGain = null;
  }

  _resumeIslandAfterBattle(fadeMs = 800) {
    if (this.inBattle) return;
    this.playIslandTheme(this.currentIslandId, fadeMs);
  }

  /**
   * Toca a música de batalha contra dragão selvagem da ilha especificada (em loop contínuo).
   */
  playWildBattleTheme(islandId = null, crossfadeMs = 360) {
    const targetIsland = islandId || this.currentIslandId || 'ilha_lua';
    const normalizedId = MUSIC_MANIFEST.wildBattles[targetIsland] ? targetIsland : 'ilha_lua';
    const key = `battle_wild:${normalizedId}`;
    if (this.inBattle && this.battleTrackKey === key && this.battleNode) return;

    this.inBattle = true;
    this._clearFanfareTimer();
    this._pauseIslandForBattle(crossfadeMs);

    const url = MUSIC_MANIFEST.wildBattles[normalizedId];
    this._playBattleUrl(key, url, { loop: true, crossfadeMs });
  }

  /**
   * Toca o tema de batalha de um NPC (em loop contínuo).
   */
  playNpcBattleTheme(npcId, islandId = null, crossfadeMs = 360) {
    const key = `battle_npc:${npcId || 'generic'}`;
    if (this.inBattle && this.battleTrackKey === key && this.battleNode) return;

    this.inBattle = true;
    this._clearFanfareTimer();
    this._pauseIslandForBattle(crossfadeMs);

    const url = this.resolveNpcBattleUrl(npcId, islandId);
    this._playBattleUrl(key, url, { loop: true, crossfadeMs });
  }

  /**
   * Toca o tema épico de batalha contra um Chefe (ex: 'kreka') em loop contínuo.
   */
  playBossTheme(bossId = 'kreka', crossfadeMs = 420) {
    const url = MUSIC_MANIFEST.bossBattles?.[bossId] || MUSIC_MANIFEST.bossBattles?.kreka;
    if (!url) return;
    const key = `battle_boss:${bossId}`;
    if (this.inBattle && this.battleTrackKey === key && this.battleNode) return;

    this.inBattle = true;
    this._clearFanfareTimer();
    this._pauseIslandForBattle(crossfadeMs);
    this._playBattleUrl(key, url, { loop: true, crossfadeMs });
  }

  /**
   * Encerra o tema de Chefe com fade suave (opcionalmente retomando a trilha da ilha).
   */
  stopBossTheme(resumeIsland = true, fadeMs = 650) {
    if (resumeIsland) {
      this.returnToIslandTheme(fadeMs);
      return;
    }
    this.inBattle = false;
    this._clearFanfareTimer();
    this._battleRequestSeq++;
    if (this.battleNode) {
      this._stopNodeWithFade(this.battleNode, this.battleGain, fadeMs);
      this.battleNode = null;
      this.battleGain = null;
      this.battleTrackKey = null;
    }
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

    this._playBattleUrl(key, url, {
      loop: false,
      crossfadeMs: 200,
      onEnded: () => {
        if (!this.inBattle) {
          this.battleNode = null;
          this.battleGain = null;
          this.battleTrackKey = null;
          this._resumeIslandAfterBattle(800);
        }
      },
      onMissing: () => {
        this._fanfareTimer = setTimeout(() => {
          if (!this.inBattle) this._resumeIslandAfterBattle(800);
        }, returnDelayMs);
      }
    });
  }

  /**
   * Encerra a batalha (ex: fuga) e retoma suavemente a música da ilha.
   */
  returnToIslandTheme(crossfadeMs = 700) {
    this.inBattle = false;
    this._clearFanfareTimer();
    this._battleRequestSeq++;
    if (this.battleNode) {
      this._stopNodeWithFade(this.battleNode, this.battleGain, Math.min(400, crossfadeMs));
      this.battleNode = null;
      this.battleGain = null;
      this.battleTrackKey = null;
    }
    this._resumeIslandAfterBattle(crossfadeMs);
  }

  stop(fadeOutMs = 450) {
    this._clearFanfareTimer();
    this._islandRequestSeq++;
    this._battleRequestSeq++;
    if (this.battleNode) {
      this._stopNodeWithFade(this.battleNode, this.battleGain, fadeOutMs);
      this.battleNode = null;
      this.battleGain = null;
      this.battleTrackKey = null;
    }
    if (this.islandNode) {
      this._stopNodeWithFade(this.islandNode, this.islandGain, fadeOutMs);
      this.islandNode = null;
      this.islandGain = null;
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

  async _playBattleUrl(key, url, { loop = true, crossfadeMs = 320, onEnded = null, onMissing = null } = {}) {
    const reqSeq = ++this._battleRequestSeq;
    this.battleTrackKey = key;

    const buffer = await this._loadBuffer(url);
    if (reqSeq !== this._battleRequestSeq) return;
    if (!buffer) {
      if (this.battleNode) {
        this._stopNodeWithFade(this.battleNode, this.battleGain, 250);
        this.battleNode = null;
        this.battleGain = null;
      }
      onMissing?.();
      return;
    }

    const ctx = this._ensureContext();
    if (!ctx) return;

    if (this.battleNode) {
      this._stopNodeWithFade(this.battleNode, this.battleGain, crossfadeMs);
      this.battleNode = null;
      this.battleGain = null;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = loop;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(1.0, now + Math.max(0.04, crossfadeMs / 1000));

    src.connect(gain);
    gain.connect(this.masterGain);
    if (onEnded) {
      src.onended = () => {
        if (this.battleNode === src) onEnded();
      };
    }
    src.start(now, 0);

    this.battleNode = src;
    this.battleGain = gain;
  }
}

export const musicManager = new MusicManager();
