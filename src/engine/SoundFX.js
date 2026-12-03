/**
 * SoundFX - Gerenciador de Efeitos Sonoros Táteis Procedurais (Web Audio API)
 * Gera sons instantâneos, leves e satisfatórios sem dependência de carregamento de arquivos de áudio externos.
 */

export class SoundFX {
  constructor() {
    this.ctx = null;
    this.isMuted = false;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        this.ctx = new AudioContext();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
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
}

export const soundFX = new SoundFX();
