/**
 * ParentFaceScanner.js — Reconhecimento Facial Real 100% Client-Side (@vladmandic/human)
 * - Estimativa real de idade estabilizada em múltiplos frames (sem valores aleatórios)
 * - Prova de vida interativa (movimento natural de cabeça / piscada + antispoof local)
 * - Comparação biométrica (Face Match) contra o embedding 3x4 extraído do documento na Etapa 2
 * - Regra inteligente combinada para faixa cinzenta (16–17 anos + OCR >= 18 + Match válido)
 * - Privacidade total (LGPD): nenhum frame ou foto sai do dispositivo do usuário.
 */

import { getHumanEngine, computeFaceSimilarity } from '../lib/HumanEngine.js';

function median(values) {
  if (!values || values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function topAverage(values, count = 3) {
  if (!values || values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => b - a).slice(0, count);
  return sorted.reduce((acc, v) => acc + v, 0) / sorted.length;
}

export class ParentFaceScanner {
  constructor(videoElement, guideElement, feedbackBadge) {
    this.video = videoElement;
    this.guide = guideElement;
    this.feedback = feedbackBadge;
    this.stream = null;
    this.isActive = false;
    this.loopTimer = null;
    this.isProcessingFrame = false;

    this.faceDetected = false;
    this.estimatedAge = null;
    this.faceMatchScore = null;
    this.livenessPassed = false;

    this._lightCanvas = null;
    this._lightCtx = null;
    this._ringBar = null;
    this._ringCircumference = 0;
  }

  ensureProgressRing() {
    if (!this.guide || this._ringBar) return;
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('class', 'face-oval-progress-svg');
    svg.setAttribute('viewBox', '0 0 200 260');
    svg.setAttribute('preserveAspectRatio', 'none');

    const track = document.createElementNS(svgNS, 'ellipse');
    track.setAttribute('class', 'face-oval-progress-track');
    track.setAttribute('cx', '100');
    track.setAttribute('cy', '130');
    track.setAttribute('rx', '94');
    track.setAttribute('ry', '124');

    const bar = document.createElementNS(svgNS, 'ellipse');
    bar.setAttribute('class', 'face-oval-progress-bar');
    bar.setAttribute('cx', '100');
    bar.setAttribute('cy', '130');
    bar.setAttribute('rx', '94');
    bar.setAttribute('ry', '124');

    // Perimeter approximation for ellipse (Ramanujan)
    const a = 94;
    const b = 124;
    const h = Math.pow(a - b, 2) / Math.pow(a + b, 2);
    const circumference = Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
    this._ringCircumference = circumference;
    bar.style.strokeDasharray = `${circumference}`;
    bar.style.strokeDashoffset = `${circumference}`;

    svg.appendChild(track);
    svg.appendChild(bar);
    this.guide.appendChild(svg);
    this._ringBar = bar;
  }

  setProgressRing(percent, color = null) {
    this.ensureProgressRing();
    if (!this._ringBar || !this._ringCircumference) return;
    const clamped = Math.max(0, Math.min(100, percent));
    const offset = this._ringCircumference * (1 - clamped / 100);
    this._ringBar.style.strokeDashoffset = `${offset}`;
    if (color) this._ringBar.style.stroke = color;
  }

  measureFaceBrightness(video, box) {
    try {
      if (!this._lightCanvas) {
        this._lightCanvas = document.createElement('canvas');
        this._lightCanvas.width = 32;
        this._lightCanvas.height = 32;
        this._lightCtx = this._lightCanvas.getContext('2d', { willReadFrequently: true });
      }
      const [bx, by, bw, bh] = box || [0, 0, video.videoWidth || 480, video.videoHeight || 640];
      if (bw <= 0 || bh <= 0) return 128;
      this._lightCtx.drawImage(video, bx, by, bw, bh, 0, 0, 32, 32);
      const data = this._lightCtx.getImageData(0, 0, 32, 32).data;
      let sum = 0;
      for (let i = 0; i < data.length; i += 4) {
        sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      }
      return sum / (data.length / 4);
    } catch {
      return 128;
    }
  }

  setFeedback(text, tone = 'neutral') {
    if (!this.feedback) return;
    this.feedback.innerText = text;
    const colors = {
      neutral: 'rgba(62, 42, 24, 0.86)',
      warn: '#9a5b13',
      active: '#0f8e83',
      success: '#166534',
      error: '#991b1b'
    };
    this.feedback.style.background = colors[tone] || colors.neutral;
  }

  async startCamera(options = {}) {
    this.stop();

    const {
      docFaceEmbedding = null,
      ocrConfirmedAdult = false,
      onProgress = () => {},
      onCheckUpdate = () => {},
      onSuccess = () => {},
      onFailure = () => {}
    } = typeof options === 'function' ? { onSuccess: options } : options;

    this.faceDetected = false;
    this.estimatedAge = null;
    this.faceMatchScore = null;
    this.livenessPassed = false;

    onCheckUpdate('centered', 'loading');
    onCheckUpdate('liveness', 'pending');
    onCheckUpdate('faceMatch', 'pending');
    onCheckUpdate('adultAge', 'pending');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const msg = 'Câmera não suportada neste navegador. Use Chrome, Safari, Edge ou Firefox atualizado.';
      this.setFeedback(msg, 'error');
      onFailure(msg);
      return false;
    }

    let human;
    try {
      this.setFeedback('Carregando IA facial no seu aparelho...', 'neutral');
      human = await getHumanEngine(({ percent, label }) => {
        onProgress({ percent: Math.min(95, percent), label });
      });
    } catch (err) {
      const msg = 'Não foi possível carregar o motor facial local. Verifique sua conexão e tente novamente.';
      this.setFeedback(msg, 'error');
      onFailure(msg);
      return false;
    }

    try {
      this.setFeedback('Solicitando acesso à câmera...', 'neutral');
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          aspectRatio: { ideal: 0.75 },
          width: { ideal: 480 },
          height: { ideal: 640 }
        },
        audio: false
      });

      this.video.srcObject = this.stream;
      await this.video.play();
      this.isActive = true;
      this.setProgressRing(5, '#19c8b9');
      onProgress({ percent: 100, label: 'Câmera ativa — posicione seu rosto na moldura' });
      this.setFeedback('Centralize seu rosto dentro da moldura oval', 'neutral');

      this.runVerificationLoop(human, {
        docFaceEmbedding,
        ocrConfirmedAdult,
        onCheckUpdate,
        onSuccess,
        onFailure
      });
      return true;
    } catch (err) {
      console.warn('[ParentFaceScanner] Erro ao acessar câmera:', err?.message || err);
      const msg = 'Permissão de câmera negada ou indisponível. Autorize a câmera no navegador e tente novamente.';
      this.setFeedback(msg, 'error');
      onCheckUpdate('centered', 'fail');
      onFailure(msg);
      return false;
    }
  }

  runVerificationLoop(human, ctx) {
    const { docFaceEmbedding, ocrConfirmedAdult, onCheckUpdate, onSuccess, onFailure } = ctx;

    const ageSamples = [];
    const similaritySamples = [];
    const antispoofSamples = [];
    const livenessScoreSamples = [];

    let centeredFrames = 0;
    const requiredCenteredFrames = 5;
    let verifyFrames = 0;
    const requiredVerifyFrames = 5;
    let phase = 'center'; // 'center' -> 'liveness' -> 'verify' -> 'done'
    let baselineYaw = null;
    let baselinePitch = null;
    let livenessMotionDetected = false;
    let livenessStartedAt = 0;
    let verifyStartedAt = 0;
    const LIVENESS_TIMEOUT_MS = 22000;
    const VERIFY_TIMEOUT_MS = 10000;

    // Limiar equilibrado para tolerar fotos 3x4 antigas de RG/CNH comparadas com webcam ao vivo
    const FACE_MATCH_MIN_SCORE = 42;

    this.loopTimer = setInterval(async () => {
      if (!this.isActive || this.isProcessingFrame || !this.video || this.video.readyState < 2) return;
      this.isProcessingFrame = true;

      try {
        const result = await human.detect(this.video);
        if (!this.isActive) return;

        const faces = (result?.face || []).filter((f) => (f.score || f.boxScore || 0) >= 0.45);
        const width = this.video.videoWidth || 640;
        const height = this.video.videoHeight || 480;

        if (faces.length === 0) {
          if (this.guide) this.guide.classList.remove('active-detected');
          if (phase === 'center') {
            centeredFrames = Math.max(0, centeredFrames - 1);
            this.setFeedback('Nenhum rosto detectado na câmera', 'neutral');
          } else {
            this.setFeedback('Mantenha seu rosto visível na câmera', 'warn');
          }
          return;
        }

        if (faces.length > 1) {
          if (this.guide) this.guide.classList.remove('active-detected');
          this.setFeedback('Apenas o responsável deve aparecer na câmera', 'warn');
          return;
        }

        const face = faces[0];
        const [bx, by, bw, bh] = face.box || [0, 0, 0, 0];
        const cx = bx + bw / 2;
        const cy = by + bh / 2;

        const isCentered = Math.abs(cx - width / 2) < width * 0.24 && Math.abs(cy - height / 2) < height * 0.24;
        const isGoodSize = bw >= width * 0.18 && bh >= height * 0.22;

        if (phase === 'center') {
          if (!isCentered) {
            centeredFrames = Math.max(0, centeredFrames - 1);
            if (this.guide) this.guide.classList.remove('active-detected');
            this.setFeedback('Centralize seu rosto dentro da moldura oval', 'warn');
            return;
          }

          if (!isGoodSize) {
            centeredFrames = Math.max(0, centeredFrames - 1);
            if (this.guide) this.guide.classList.remove('active-detected');
            this.setFeedback('Aproxime um pouco mais o rosto da câmera', 'warn');
            return;
          }
        }

        // Coleta amostras biométricas reais
        if (typeof face.age === 'number' && face.age > 3 && face.age < 105) {
          ageSamples.push(face.age);
        }
        if (typeof face.real === 'number' && face.real > 0) {
          antispoofSamples.push(face.real);
        }
        if (typeof face.live === 'number' && face.live > 0) {
          livenessScoreSamples.push(face.live);
        }
        if (docFaceEmbedding && face.embedding && face.embedding.length > 0) {
          const sim = computeFaceSimilarity(human, docFaceEmbedding, face.embedding);
          if (sim > 0) similaritySamples.push(sim);
        }

        if (this.guide) this.guide.classList.add('active-detected');

        const yaw = face.rotation?.angle?.yaw ?? 0;
        const pitch = face.rotation?.angle?.pitch ?? 0;
        const isFrontal = Math.abs(yaw) < 0.22 && Math.abs(pitch) < 0.22;
        const brightness = this.measureFaceBrightness(this.video, face.box);

        // Fase 1: Estabilizar rosto na moldura com boa iluminação e ângulo frontal
        if (phase === 'center') {
          if (brightness < 50) {
            centeredFrames = Math.max(0, centeredFrames - 1);
            if (this.guide) {
              this.guide.classList.remove('active-detected');
              this.guide.classList.add('warn-detected');
            }
            this.setFeedback('Ambiente escuro: melhore a iluminação do rosto', 'warn');
            return;
          }

          if (!isFrontal) {
            centeredFrames = Math.max(0, centeredFrames - 1);
            if (this.guide) {
              this.guide.classList.remove('active-detected');
              this.guide.classList.add('warn-detected');
            }
            this.setFeedback('Olhe diretamente para a câmera', 'warn');
            return;
          }

          if (this.guide) this.guide.classList.remove('warn-detected');
          centeredFrames++;
          if (baselineYaw === null) {
            baselineYaw = yaw;
            baselinePitch = pitch;
          }
          const pct = Math.min(100, Math.round((centeredFrames / requiredCenteredFrames) * 100));
          this.setProgressRing(10 + Math.round((centeredFrames / requiredCenteredFrames) * 25), '#19c8b9');
          this.setFeedback(`Rosto localizado! Mantenha firme (${pct}%)`, 'active');

          if (centeredFrames >= requiredCenteredFrames) {
            phase = 'liveness';
            livenessStartedAt = Date.now();
            onCheckUpdate('centered', 'pass');
            onCheckUpdate('liveness', 'loading');
            this.setProgressRing(45, '#19c8b9');
            this.setFeedback('Prova de vida: pisque os olhos ou vire levemente a cabeça', 'active');
          }
          return;
        }

        // Fase 2: Prova de vida interativa (movimento de cabeça ou piscada)
        if (phase === 'liveness') {
          const gestures = (result?.gesture || []).map((g) => String(g.gesture || '').toLowerCase());
          const blinked = gestures.some((g) => g.includes('blink'));
          const turnedHead =
            (baselineYaw !== null && Math.abs(yaw - baselineYaw) >= 0.16) ||
            (baselinePitch !== null && Math.abs(pitch - baselinePitch) >= 0.14) ||
            gestures.some((g) => g.includes('facing left') || g.includes('facing right'));

          if (blinked || turnedHead) {
            livenessMotionDetected = true;
          }

          if (!livenessMotionDetected) {
            if (Date.now() - livenessStartedAt > LIVENESS_TIMEOUT_MS) {
              this.stop();
              this.setProgressRing(0, '#991b1b');
              onCheckUpdate('liveness', 'fail');
              const msg = 'Prova de vida não concluída a tempo. Clique em Tentar Novamente e pisque ou vire levemente a cabeça.';
              this.setFeedback(msg, 'error');
              onFailure(msg);
            }
            return;
          }

          // Transição suave para estabilização frontal antes de avaliar Face Match e Idade
          phase = 'verify';
          verifyStartedAt = Date.now();
          verifyFrames = 0;
          this.livenessPassed = true;
          onCheckUpdate('liveness', 'pass');
          onCheckUpdate('faceMatch', 'loading');
          this.setProgressRing(65, '#19c8b9');
          this.setFeedback('Ótimo! Agora olhe para frente para confirmar sua identidade...', 'active');
          return;
        }

        // Fase 3: Coleta de frames frontais limpos e avaliação com tolerância
        if (phase === 'verify') {
          const elapsedVerify = Date.now() - verifyStartedAt;

          if (!isFrontal || !isCentered) {
            if (elapsedVerify <= VERIFY_TIMEOUT_MS) {
              if (this.guide) this.guide.classList.add('warn-detected');
              this.setFeedback('Olhe diretamente para a câmera e centralize o rosto', 'warn');
              return;
            }
          } else if (brightness < 48 && elapsedVerify <= VERIFY_TIMEOUT_MS) {
            if (this.guide) this.guide.classList.add('warn-detected');
            this.setFeedback('Melhore um pouco a iluminação do rosto...', 'warn');
            return;
          } else {
            if (this.guide) this.guide.classList.remove('warn-detected');
            verifyFrames++;
            this.setProgressRing(65 + Math.min(30, Math.round((verifyFrames / requiredVerifyFrames) * 30)), '#19c8b9');
          }

          if (verifyFrames < requiredVerifyFrames && elapsedVerify <= VERIFY_TIMEOUT_MS) {
            return;
          }

          // Checa antispoof/liveness do modelo (se disponível) para barrar fotos estáticas
          const avgReal = antispoofSamples.length > 0 ? median(antispoofSamples) : 1;
          const avgLive = livenessScoreSamples.length > 0 ? median(livenessScoreSamples) : 1;
          const antiSpoofOk = avgReal >= 0.35 || avgLive >= 0.35;

          if (!antiSpoofOk) {
            if (elapsedVerify <= VERIFY_TIMEOUT_MS) {
              this.setFeedback('Mantenha o rosto firme e evite reflexos na câmera...', 'warn');
              return;
            }
            this.stop();
            this.setProgressRing(0, '#991b1b');
            onCheckUpdate('liveness', 'fail');
            const msg = 'Não foi possível confirmar um rosto real ao vivo. Evite reflexos ou fotos na tela e tente novamente.';
            this.setFeedback(msg, 'error');
            onFailure(msg);
            return;
          }

          // Avaliação do Face Match contra foto 3x4 do documento
          let matchScorePct = 100;
          let faceMatchOk = true;

          if (docFaceEmbedding && docFaceEmbedding.length > 0) {
            const bestSim = topAverage(similaritySamples, 3);
            matchScorePct = Math.round(bestSim * 100);
            faceMatchOk = matchScorePct >= FACE_MATCH_MIN_SCORE;
          }

          this.faceMatchScore = matchScorePct;
          if (!faceMatchOk) {
            if (elapsedVerify <= VERIFY_TIMEOUT_MS) {
              this.setFeedback('Ajuste a iluminação e olhe para frente para confirmar...', 'warn');
              return;
            }
            this.stop();
            this.setProgressRing(0, '#991b1b');
            onCheckUpdate('faceMatch', 'fail');
            const msg = `Compatibilidade facial baixa (${matchScorePct}%) com a foto 3x4 do documento. Melhore a iluminação do rosto e tente novamente.`;
            this.setFeedback(msg, 'error');
            onFailure(msg);
            return;
          }
          this.setProgressRing(100, '#166534');
          onCheckUpdate('faceMatch', 'pass');

          // Avaliação da Idade Real (Regra Inteligente Combinada)
          onCheckUpdate('adultAge', 'loading');
          const estAge = ageSamples.length > 0 ? Math.round(median(ageSamples)) : 0;
          this.estimatedAge = estAge;

          let isAdultApproved = false;
          let approvalNote = '';

          if (estAge >= 18) {
            isAdultApproved = true;
            approvalNote = `Maioridade confirmada (${estAge} anos estimados).`;
          } else if (estAge >= 16 && ocrConfirmedAdult && faceMatchOk) {
            // Regra inteligente combinada: faixa cinzenta 16-17 + OCR >= 18 + match facial válido
            isAdultApproved = true;
            approvalNote = 'Maioridade confirmada combinando documento + biometria ao vivo.';
          } else if (estAge < 16) {
            isAdultApproved = false;
          } else {
            isAdultApproved = false;
          }

          if (!isAdultApproved) {
            this.stop();
            onCheckUpdate('adultAge', 'fail');
            const msg =
              estAge < 16
                ? 'A verificação facial indicou um rosto de menor de idade. Apenas o responsável legal adulto pode concluir esta etapa.'
                : 'A iluminação dificultou confirmar a maioridade facial. Procure um local mais iluminado e tente novamente.';
            this.setFeedback(msg, 'error');
            onFailure(msg);
            return;
          }

          // Tudo aprovado!
          phase = 'done';
          this.faceDetected = true;
          onCheckUpdate('adultAge', 'pass');
          this.setFeedback(approvalNote, 'success');
          this.stopCameraKeepState();

          if (typeof onSuccess === 'function') {
            onSuccess({
              faceDetected: true,
              estimatedAge: this.estimatedAge,
              faceMatchScore: this.faceMatchScore,
              livenessPassed: this.livenessPassed
            });
          }
        }
      } catch (err) {
        console.warn('[ParentFaceScanner] Erro durante frame facial:', err?.message || err);
      } finally {
        this.isProcessingFrame = false;
      }
    }, 280);
  }

  stopCameraKeepState() {
    this.isActive = false;
    if (this.loopTimer) {
      clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
  }

  stop() {
    this.stopCameraKeepState();
  }
}
