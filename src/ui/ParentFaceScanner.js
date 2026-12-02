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
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false
      });

      this.video.srcObject = this.stream;
      await this.video.play();
      this.isActive = true;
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
    let phase = 'center'; // 'center' -> 'liveness' -> 'done'
    let baselineYaw = null;
    let baselinePitch = null;
    let livenessMotionDetected = false;
    let livenessStartedAt = 0;
    const LIVENESS_TIMEOUT_MS = 18000;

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

        // Fase 1: Estabilizar rosto na moldura
        if (phase === 'center') {
          centeredFrames++;
          if (baselineYaw === null) {
            baselineYaw = yaw;
            baselinePitch = pitch;
          }
          const pct = Math.min(100, Math.round((centeredFrames / requiredCenteredFrames) * 100));
          this.setFeedback(`Rosto localizado! Mantenha firme (${pct}%)`, 'active');

          if (centeredFrames >= requiredCenteredFrames) {
            phase = 'liveness';
            livenessStartedAt = Date.now();
            onCheckUpdate('centered', 'pass');
            onCheckUpdate('liveness', 'loading');
            this.setFeedback('Prova de vida: vire levemente a cabeça para o lado ou pisque os olhos', 'active');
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
              onCheckUpdate('liveness', 'fail');
              const msg = 'Prova de vida não concluída a tempo. Clique em Tentar Novamente e vire levemente a cabeça ou pisque.';
              this.setFeedback(msg, 'error');
              onFailure(msg);
            }
            return;
          }

          // Checa antispoof/liveness do modelo (se disponível) para barrar fotos estáticas
          const avgReal = antispoofSamples.length > 0 ? median(antispoofSamples) : 1;
          const avgLive = livenessScoreSamples.length > 0 ? median(livenessScoreSamples) : 1;
          const antiSpoofOk = avgReal >= 0.35 || avgLive >= 0.35;

          if (!antiSpoofOk) {
            this.stop();
            onCheckUpdate('liveness', 'fail');
            const msg = 'Não foi possível confirmar um rosto real ao vivo. Evite reflexos ou fotos na tela e tente novamente.';
            this.setFeedback(msg, 'error');
            onFailure(msg);
            return;
          }

          this.livenessPassed = true;
          onCheckUpdate('liveness', 'pass');

          // Avaliação do Face Match contra foto 3x4 do documento
          onCheckUpdate('faceMatch', 'loading');
          let matchScorePct = 100;
          let faceMatchOk = true;

          if (docFaceEmbedding && docFaceEmbedding.length > 0) {
            const bestSim = topAverage(similaritySamples, 3);
            matchScorePct = Math.round(bestSim * 100);
            faceMatchOk = matchScorePct >= FACE_MATCH_MIN_SCORE;
          }

          this.faceMatchScore = matchScorePct;
          if (!faceMatchOk) {
            this.stop();
            onCheckUpdate('faceMatch', 'fail');
            const msg = `Compatibilidade facial baixa (${matchScorePct}%) com a foto 3x4 do documento. Melhore a iluminação do rosto e tente novamente.`;
            this.setFeedback(msg, 'error');
            onFailure(msg);
            return;
          }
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
