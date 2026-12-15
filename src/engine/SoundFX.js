/**
 * SoundFX - Gerenciador de Efeitos Sonoros Táteis Procedurais (Web Audio API)
 * Gera sons instantâneos, leves e satisfatórios sem dependência de carregamento de arquivos de áudio externos.
 */

export class SoundFX {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.volume = 0.75;
    this.isMuted = false;
    this.skillWavOverrides = new Map();
    this._noiseBuffer = null;
    this._loadSettings();
  }

  _loadSettings() {
    try {
      const raw = localStorage.getItem('klc_audio_settings_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed.sfxVolume === 'number') {
          this.volume = Math.max(0, Math.min(1, parsed.sfxVolume));
        }
        if (typeof parsed.sfxMuted === 'boolean') {
          this.isMuted = parsed.sfxMuted;
        }
      }
    } catch (_) {}
  }

  _saveSettings() {
    try {
      const existing = JSON.parse(localStorage.getItem('klc_audio_settings_v1') || '{}');
      localStorage.setItem('klc_audio_settings_v1', JSON.stringify({
        ...existing,
        sfxVolume: this.volume,
        sfxMuted: this.isMuted
      }));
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
      this.masterGain.gain.setValueAtTime(this.isMuted || this.cinematicMuted ? 0 : this.volume, this.ctx.currentTime);
    }
  }

  setMuted(muted) {
    this.isMuted = !!muted;
    this._saveSettings();
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.isMuted || this.cinematicMuted ? 0 : this.volume, this.ctx.currentTime);
    }
  }

  toggleMute() {
    this.setMuted(!this.isMuted);
    return this.isMuted;
  }

  registerSkillWav(skillId, wavUrl) {
    if (skillId && wavUrl) {
      this.skillWavOverrides.set(skillId, wavUrl);
    }
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        this.ctx = new AudioContext();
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

  _getOut() {
    return this.masterGain || this.ctx?.destination;
  }

  _getNoiseBuffer(ctx) {
    if (this._noiseBuffer && this._noiseBuffer.sampleRate === ctx.sampleRate) {
      return this._noiseBuffer;
    }
    const len = ctx.sampleRate * 1.2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this._noiseBuffer = buf;
    return buf;
  }

  // 1. Som de "Pop" suave para passar o mouse pelos 20 bolsos circulares da Bolsa
  playPop(pitchMultiplier = 1.0) {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      const startFreq = 480 * pitchMultiplier;
      const endFreq = 960 * pitchMultiplier;

      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.038);

      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.05);
    } catch (e) {
      // Ignora erro se áudio não estiver desbloqueado pelo navegador
    }
  }

  // 1b. Clique tátil aconchegante da Home Page (batida macia + brilho marimba)
  playHomeClick() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;

      // Camada 1: batida tátil quente (low-mid thump)
      const bodyOsc = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      bodyOsc.type = 'triangle';
      bodyOsc.frequency.setValueAtTime(340, now);
      bodyOsc.frequency.exponentialRampToValueAtTime(190, now + 0.055);
      bodyGain.gain.setValueAtTime(0.18, now);
      bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      bodyOsc.connect(bodyGain);
      bodyGain.connect(ctx.destination);
      bodyOsc.start(now);
      bodyOsc.stop(now + 0.08);

      // Camada 2: brilho cristalino suave (chime ascendente)
      const chimeOsc = ctx.createOscillator();
      const chimeGain = ctx.createGain();
      chimeOsc.type = 'sine';
      chimeOsc.frequency.setValueAtTime(660, now + 0.012);
      chimeOsc.frequency.exponentialRampToValueAtTime(1046, now + 0.095);
      chimeGain.gain.setValueAtTime(0.001, now);
      chimeGain.gain.linearRampToValueAtTime(0.15, now + 0.018);
      chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      chimeOsc.connect(chimeGain);
      chimeGain.connect(ctx.destination);
      chimeOsc.start(now);
      chimeOsc.stop(now + 0.15);
    } catch (e) {
      // Ignora erro se áudio não estiver desbloqueado
    }
  }

  // 2. Som de "Pick Up" ao iniciar o arrasto de um bloco de código
  playPickUp() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(540, now + 0.04);

      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.055);
    } catch (e) {}
  }

  // 3. Som de "Snap" tátil e ressonante de madeira ao encaixar blocos de quebra-cabeça
  playSnap() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;

      // Click oscilador rápido
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(800, now);
      osc1.frequency.exponentialRampToValueAtTime(220, now + 0.035);
      gain1.gain.setValueAtTime(0.35, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.045);

      // Ressonância suave de madeira logo em seguida (+20ms)
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(440, now + 0.015);
      osc2.frequency.exponentialRampToValueAtTime(660, now + 0.06);
      gain2.gain.setValueAtTime(0.25, now + 0.015);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.015);
      osc2.stop(now + 0.085);
    } catch (e) {}
  }

  // 4. Som cintilante de sucesso ao fabricar item com código validado
  playSuccess() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6 (Acorde Maior)

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const noteStart = now + idx * 0.055;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, noteStart);

        gain.gain.setValueAtTime(0.28, noteStart);
        gain.gain.exponentialRampToValueAtTime(0.001, noteStart + 0.18);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(noteStart);
        osc.stop(noteStart + 0.2);
      });
    } catch (e) {}
  }

  // 5. Som suave de abrir/expandir ou recolher a gaveta do inventário
  playDrawerToggle(expanding = true) {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      if (expanding) {
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.exponentialRampToValueAtTime(620, now + 0.085);
      } else {
        osc.frequency.setValueAtTime(560, now);
        osc.frequency.exponentialRampToValueAtTime(300, now + 0.085);
      }

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    } catch (e) {}
  }

  // 6. Som tátil de madeira + pop ao posicionar um objeto do inventário no mundo
  playPlaceObject() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;

      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(220, now);
      osc1.frequency.exponentialRampToValueAtTime(110, now + 0.06);
      gain1.gain.setValueAtTime(0.32, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.075);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(520, now + 0.02);
      osc2.frequency.exponentialRampToValueAtTime(780, now + 0.08);
      gain2.gain.setValueAtTime(0.22, now + 0.02);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.02);
      osc2.stop(now + 0.095);
    } catch (e) {}
  }

  // 7. Som alegre ao guardar um objeto do mundo de volta na mochila
  playStashInBag() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const notes = [440, 587.33, 880]; // A4 -> D5 -> A5
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.038;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.22, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.12);
      });
    } catch (e) {}
  }

  // 8. Som suave de bloqueio/aviso quando item não pode ser posicionado
  playErrorBuzz() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      [0, 0.075].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(190, now + offset);
        osc.frequency.exponentialRampToValueAtTime(140, now + offset + 0.055);
        gain.gain.setValueAtTime(0.2, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.06);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.065);
      });
    } catch (e) {}
  }

  // 9. Fanfarra de conquista para comemoração no mapa (retorna duração em ms)
  playAchievementFanfare() {
    const durationMs = 680;
    if (this.isMuted) return durationMs;
    const ctx = this.ensureContext();
    if (!ctx) return durationMs;

    try {
      const now = ctx.currentTime;
      // Arpejo festivo C5 -> E5 -> G5 -> B5 -> C6 com brilho harmônico suave
      const notes = [
        { freq: 523.25, t: 0.0, dur: 0.16, vol: 0.24, type: 'triangle' },
        { freq: 659.25, t: 0.08, dur: 0.16, vol: 0.24, type: 'triangle' },
        { freq: 783.99, t: 0.16, dur: 0.18, vol: 0.25, type: 'triangle' },
        { freq: 987.77, t: 0.25, dur: 0.18, vol: 0.22, type: 'sine' },
        { freq: 1046.50, t: 0.34, dur: 0.32, vol: 0.28, type: 'sine' },
        { freq: 1567.98, t: 0.36, dur: 0.28, vol: 0.12, type: 'sine' }
      ];

      notes.forEach(({ freq, t, dur, vol, type }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + t;
        osc.type = type;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(vol, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + dur + 0.02);
      });
    } catch (e) {}

    return durationMs;
  }

  // 10. Som de "blop" aquoso de bolha de sabão estourando ao chegar no HUD/mochila
  playBlop(pitchMultiplier = 1.0) {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const pitch = Math.max(0.75, Math.min(1.6, pitchMultiplier));

      // Corpo líquido do blop (subida rápida de frequência)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(290 * pitch, now);
      osc.frequency.exponentialRampToValueAtTime(760 * pitch, now + 0.048);
      osc.frequency.exponentialRampToValueAtTime(520 * pitch, now + 0.075);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.082);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);

      // Estalo sutil de película de bolha
      const popOsc = ctx.createOscillator();
      const popGain = ctx.createGain();
      popOsc.type = 'triangle';
      popOsc.frequency.setValueAtTime(1180 * pitch, now + 0.012);
      popOsc.frequency.exponentialRampToValueAtTime(1680 * pitch, now + 0.036);
      popGain.gain.setValueAtTime(0.1, now + 0.012);
      popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.042);

      popOsc.connect(popGain);
      popGain.connect(ctx.destination);
      popOsc.start(now + 0.012);
      popOsc.stop(now + 0.048);
    } catch (e) {}
  }

  // 11. Som cartoon de "poof" (nuvem de fumaça quando o baú desaparece)
  playPoof() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;

      // 1. Sopro de fumaça (ruído branco filtrado com envelope rápido)
      const bufferSize = Math.floor(ctx.sampleRate * 0.22);
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.38));
      }

      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(920, now);
      filter.frequency.exponentialRampToValueAtTime(280, now + 0.20);
      filter.Q.value = 0.9;

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.001, now);
      noiseGain.gain.linearRampToValueAtTime(0.32, now + 0.015);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);

      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.22);

      // 2. "Pop" grave e fofo de desaparecimento cartoon
      const pop = ctx.createOscillator();
      const popGain = ctx.createGain();
      pop.type = 'sine';
      pop.frequency.setValueAtTime(340, now);
      pop.frequency.exponentialRampToValueAtTime(110, now + 0.11);

      popGain.gain.setValueAtTime(0.22, now);
      popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      pop.connect(popGain);
      popGain.connect(ctx.destination);
      pop.start(now);
      pop.stop(now + 0.13);
    } catch (e) {}
  }

  // 12. Som alegre estilo Animal Crossing para corações de carinho no dragão
  playPetHearts() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 -> E5 -> G5 -> C6
      notes.forEach((freq, idx) => {
        const t = now + idx * 0.085;
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        overtone.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        overtone.frequency.setValueAtTime(freq * 2, t);

        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.18, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

        osc.connect(gain);
        overtone.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        overtone.start(t);
        osc.stop(t + 0.30);
        overtone.stop(t + 0.30);
      });
    } catch (e) {}
  }

  // 13. Som fofo de "chomp!" (mordida estilo Pokémon ao alimentar o dragão)
  playChomp(pitchScale = 1.0) {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      // 1. Crocância curta (ruído filtrado em faixa média)
      const len = Math.floor(ctx.sampleRate * 0.09);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1250 * pitchScale, now);
      bp.Q.value = 1.4;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.28, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      noise.connect(bp);
      bp.connect(ng);
      ng.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.09);

      // 2. "Chomp" de mandíbula cartoon (pitch drop rápido)
      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280 * pitchScale, now);
      osc.frequency.exponentialRampToValueAtTime(95 * pitchScale, now + 0.085);
      og.gain.setValueAtTime(0.24, now);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      osc.connect(og);
      og.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.10);
    } catch (e) {}
  }

  // 14. Som de impacto real de combate (golpe normal, pesado ou super efetivo)
  playHitImpact(heavy = false, superEffective = false) {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      // Punch grave (sub-bass thump)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = heavy ? 'sawtooth' : 'triangle';
      const startFreq = superEffective ? 210 : (heavy ? 150 : 185);
      const endFreq = heavy ? 34 : 52;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + (heavy ? 0.19 : 0.12));

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(heavy ? 0.36 : 0.24, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.22 : 0.14));

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + (heavy ? 0.23 : 0.15));

      // Estalo nítido (impact crack noise)
      const dur = heavy ? 0.13 : 0.075;
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(superEffective ? 2200 : (heavy ? 950 : 1400), now);
      bp.Q.value = 1.1;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(heavy ? 0.34 : 0.22, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
      noise.connect(bp);
      bp.connect(ng);
      ng.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + dur + 0.01);

      // Brilho agudo para Super Efetivo / Crítico
      if (superEffective) {
        const chime = ctx.createOscillator();
        const cg = ctx.createGain();
        chime.type = 'sine';
        chime.frequency.setValueAtTime(880, now + 0.02);
        chime.frequency.exponentialRampToValueAtTime(1320, now + 0.16);
        cg.gain.setValueAtTime(0.16, now + 0.02);
        cg.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
        chime.connect(cg);
        cg.connect(ctx.destination);
        chime.start(now + 0.02);
        chime.stop(now + 0.20);
      }
    } catch (e) {}
  }

  // 15. Som de início de batalha (fechamento da arena vermelha)
  playBattleStart() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const notes = [261.63, 329.63, 392.0, 523.25];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === 3 ? 'triangle' : 'sawtooth';
        const t = now + i * 0.065;
        osc.frequency.setValueAtTime(freq, t);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1600, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.14, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.30);
      });
    } catch (e) {}
  }

  // 16. Som de aviso/carregamento de skill inimiga (telégrafo)
  playSkillTelegraph() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(720, now + 0.22);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    } catch (e) {}
  }

  // 17. Som de impacto contra a barreira vermelha da arena
  playBarrierBounce() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.14);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, now);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    } catch (e) {}
  }

  // 18. Som de derrota em batalha
  playBattleDefeat() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const notes = [392.0, 349.23, 311.13, 261.63];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = now + i * 0.14;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.16, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.28);
      });
    } catch (e) {}
  }

  // 19. Fanfarra procedural de Vitória (usada como feedback imediato / fallback)
  playBattleVictory() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const out = this._getOut();
      const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
      const times = [0, 0.09, 0.18, 0.28, 0.42, 0.54];
      const durs = [0.11, 0.11, 0.12, 0.16, 0.12, 0.36];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i >= 3 ? 'triangle' : 'sine';
        const t = now + times[i];
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.18, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t + durs[i]);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + durs[i] + 0.02);
      });
    } catch (e) {}
  }

  // 20. Som exclusivo para cada uma das 40 Skills dos 10 Dragões (com suporte a override .wav)
  playDragonSkill(skillOrId, fallbackElement = 'wind', fallbackType = 'attack') {
    if (this.isMuted) return;
    const skillId = typeof skillOrId === 'string' ? skillOrId : skillOrId?.id;
    const element = (typeof skillOrId === 'object' && skillOrId?.element) || fallbackElement || 'wind';
    const type = (typeof skillOrId === 'object' && skillOrId?.type) || fallbackType || 'attack';

    // Suporte automático a arquivo .wav customizado se registrado
    if (skillId && this.skillWavOverrides.has(skillId)) {
      try {
        const audio = new Audio(this.skillWavOverrides.get(skillId));
        audio.volume = this.volume;
        audio.play().catch(() => {});
        return;
      } catch (_) {}
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const out = this._getOut();

      // Perfis acústicos únicos por elemento (10 elementos)
      const ELEMENT_PROFILES = {
        wind:     { wave: 'sine',     baseFreq: 520, sweep: 1.9,  filter: 'bandpass', q: 4.5, noise: 0.24, shimmer: 1180 },
        electric: { wave: 'sawtooth', baseFreq: 880, sweep: 0.42, filter: 'highpass', q: 6.0, noise: 0.18, shimmer: 2100 },
        solar:    { wave: 'triangle', baseFreq: 660, sweep: 1.55, filter: 'bandpass', q: 3.0, noise: 0.12, shimmer: 1560 },
        earth:    { wave: 'square',   baseFreq: 135, sweep: 0.45, filter: 'lowpass',  q: 2.2, noise: 0.30, shimmer: 280  },
        fire:     { wave: 'sawtooth', baseFreq: 240, sweep: 0.55, filter: 'lowpass',  q: 3.2, noise: 0.34, shimmer: 620  },
        nature:   { wave: 'triangle', baseFreq: 420, sweep: 1.45, filter: 'bandpass', q: 3.8, noise: 0.18, shimmer: 990  },
        water:    { wave: 'sine',     baseFreq: 360, sweep: 1.75, filter: 'bandpass', q: 5.5, noise: 0.22, shimmer: 840  },
        ice:      { wave: 'triangle', baseFreq: 1120,sweep: 1.35, filter: 'highpass', q: 7.0, noise: 0.16, shimmer: 2640 },
        shadow:   { wave: 'sawtooth', baseFreq: 185, sweep: 0.58, filter: 'bandpass', q: 4.8, noise: 0.22, shimmer: 490  },
        stellar:  { wave: 'sine',     baseFreq: 740, sweep: 1.68, filter: 'bandpass', q: 5.0, noise: 0.14, shimmer: 1980 }
      };

      const p = ELEMENT_PROFILES[element] || ELEMENT_PROFILES.wind;
      // Assinatura determinística por skillId (s1/s2/s3/s4) para diferenciar ainda mais cada skill
      const slotSeed = skillId?.endsWith('_s1') ? 1.0
        : skillId?.endsWith('_s2') ? 0.92
        : skillId?.endsWith('_s3') ? 0.82
        : skillId?.endsWith('_s4') ? 1.18
        : 1.0;

      const isUltimate = type === 'ultimate';
      const isTerrain = type === 'terrain';
      const isDodge = type === 'dodge';
      const duration = isUltimate ? 0.68 : isTerrain ? 0.42 : isDodge ? 0.28 : 0.24;

      // Camada 1: Oscilador principal elemental
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = p.wave;
      const f0 = p.baseFreq * slotSeed;
      const f1 = Math.max(45, f0 * (isDodge ? 1.85 : p.sweep));
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f1, now + duration * 0.85);

      filter.type = p.filter;
      filter.frequency.setValueAtTime(Math.max(120, f0 * 1.8), now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(100, f1 * 2.2), now + duration);
      filter.Q.setValueAtTime(p.q, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(isUltimate ? 0.24 : 0.17, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + duration + 0.02);

      // Camada 2: Ruído filtrado (vento, fogo, pedra, água, gelo, raio)
      if (p.noise > 0) {
        const noiseSrc = ctx.createBufferSource();
        noiseSrc.buffer = this._getNoiseBuffer(ctx);
        const nFilter = ctx.createBiquadFilter();
        nFilter.type = p.filter;
        nFilter.frequency.setValueAtTime(p.shimmer * slotSeed, now);
        nFilter.frequency.exponentialRampToValueAtTime(Math.max(180, p.baseFreq), now + duration);
        const nGain = ctx.createGain();
        const peak = p.noise * (isUltimate ? 1.15 : isTerrain ? 0.9 : 0.65);
        nGain.gain.setValueAtTime(0.001, now);
        nGain.gain.linearRampToValueAtTime(peak, now + 0.025);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        noiseSrc.connect(nFilter);
        nFilter.connect(nGain);
        nGain.connect(out);
        noiseSrc.start(now);
        noiseSrc.stop(now + duration + 0.02);
      }

      // Camada 3: Sub-grave épico para Ultimates e Skills de Terreno
      if (isUltimate || isTerrain) {
        const sub = ctx.createOscillator();
        const subGain = ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(isUltimate ? 110 : 140, now);
        sub.frequency.exponentialRampToValueAtTime(38, now + (isUltimate ? 0.55 : 0.32));
        subGain.gain.setValueAtTime(isUltimate ? 0.28 : 0.16, now);
        subGain.gain.exponentialRampToValueAtTime(0.001, now + (isUltimate ? 0.58 : 0.34));
        sub.connect(subGain);
        subGain.connect(out);
        sub.start(now);
        sub.stop(now + (isUltimate ? 0.6 : 0.36));
      }

      // Camada 4: Brilho harmônico / estalo para Ultimate, Dodge, Electric, Ice, Solar, Stellar
      if (isUltimate || isDodge || element === 'electric' || element === 'ice' || element === 'solar' || element === 'stellar') {
        const chime = ctx.createOscillator();
        const cGain = ctx.createGain();
        chime.type = element === 'electric' ? 'square' : 'sine';
        const cFreq = p.shimmer * (isDodge ? 1.25 : 1.0);
        chime.frequency.setValueAtTime(cFreq, now + 0.03);
        chime.frequency.exponentialRampToValueAtTime(cFreq * (isDodge ? 1.5 : 0.72), now + duration * 0.9);
        cGain.gain.setValueAtTime(0.001, now + 0.03);
        cGain.gain.linearRampToValueAtTime(isUltimate ? 0.14 : 0.09, now + 0.06);
        cGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        chime.connect(cGain);
        cGain.connect(out);
        chime.start(now + 0.03);
        chime.stop(now + duration + 0.02);
      }
    } catch (e) {}
  }

  // 21. Rugido característico ao invocar ou encontrar um dragão
  playDragonRoar(element = 'wind') {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const out = this._getOut();
      const baseMap = {
        earth: 115, fire: 145, shadow: 130, water: 195, ice: 240,
        nature: 210, wind: 270, electric: 320, solar: 290, stellar: 340
      };
      const base = baseMap[element] || 220;

      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(base * 1.15, now);
      osc.frequency.exponentialRampToValueAtTime(base * 0.65, now + 0.42);

      lfo.frequency.setValueAtTime(28, now);
      lfoGain.gain.setValueAtTime(22, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(base * 4, now);
      filter.frequency.exponentialRampToValueAtTime(base * 1.4, now + 0.45);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);

      osc.start(now);
      lfo.start(now);
      osc.stop(now + 0.48);
      lfo.stop(now + 0.48);
    } catch (e) {}
  }

  // 22. Farfalhar sutil da grama alta ao caminhar
  playTallGrassRustle() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const out = this._getOut();
      const src = ctx.createBufferSource();
      src.buffer = this._getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2400 + Math.random() * 600, now);
      filter.Q.setValueAtTime(2.5, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.06, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      src.start(now);
      src.stop(now + 0.12);
    } catch (e) {}
  }

  // 23. Passo sutil adaptado ao bioma da ilha
  playFootstep(biomeId = 'ilha_lua') {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const out = this._getOut();
      const src = ctx.createBufferSource();
      src.buffer = this._getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      const freq = biomeId === 'ilha_glacial' ? 1600
        : biomeId === 'ilha_vulcanica' ? 750
        : biomeId === 'ilha_tempestade' ? 1100
        : 1250;
      filter.frequency.setValueAtTime(freq + (Math.random() * 180 - 90), now);
      filter.Q.setValueAtTime(1.8, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.035, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      src.start(now);
      src.stop(now + 0.07);
    } catch (e) {}
  }
}

export const soundFX = new SoundFX();
