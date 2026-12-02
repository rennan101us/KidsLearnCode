/**
 * HumanEngine.js — Singleton Client-Side AI Engine (@vladmandic/human)
 * Compartilhado entre Etapa 2 (extração facial 3x4 do documento) e Etapa 3
 * (estimativa real de idade, prova de vida / antispoof e comparação facial).
 * 100% no navegador do usuário, custo zero e privacidade total (LGPD).
 */

const HUMAN_CDN_VERSION = '3.3.5';
const HUMAN_ESM_URLS = [
  `https://cdn.jsdelivr.net/npm/@vladmandic/human@${HUMAN_CDN_VERSION}/dist/human.esm.js`,
  'https://unpkg.com/@vladmandic/human@3.3.5/dist/human.esm.js'
];
const HUMAN_MODEL_BASE = `https://cdn.jsdelivr.net/npm/@vladmandic/human@${HUMAN_CDN_VERSION}/models/`;

let _humanInstance = null;
let _loadPromise = null;

async function importHumanModule() {
  let lastError = null;
  for (const url of HUMAN_ESM_URLS) {
    try {
      const mod = await import(url);
      const HumanCtor = mod?.Human || mod?.default;
      if (typeof HumanCtor === 'function') {
        return HumanCtor;
      }
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error('Não foi possível carregar o motor facial local (@vladmandic/human).');
}

/**
 * Carrega (uma única vez) e aquece o motor @vladmandic/human no navegador.
 * @param {(info: { percent: number, label: string }) => void} [onProgress]
 */
export async function getHumanEngine(onProgress) {
  const report = (percent, label) => {
    if (typeof onProgress === 'function') {
      try {
        onProgress({ percent, label });
      } catch (_) {}
    }
  };

  if (_humanInstance) {
    report(100, 'Motor de IA facial pronto');
    return _humanInstance;
  }

  if (_loadPromise) {
    report(35, 'Carregando modelos faciais no aparelho...');
    const inst = await _loadPromise;
    report(100, 'Motor de IA facial pronto');
    return inst;
  }

  _loadPromise = (async () => {
    report(12, 'Baixando motor facial local...');
    const Human = await importHumanModule();

    const config = {
      debug: false,
      backend: 'webgl',
      modelBasePath: HUMAN_MODEL_BASE,
      cacheSensitivity: 0,
      warmup: 'none',
      filter: { enabled: true, equalization: false },
      face: {
        enabled: true,
        detector: {
          enabled: true,
          rotation: true,
          maxDetected: 2,
          minConfidence: 0.45,
          return: false
        },
        mesh: { enabled: true },
        iris: { enabled: true },
        description: { enabled: true },
        emotion: { enabled: false },
        antispoof: { enabled: true },
        liveness: { enabled: true }
      },
      body: { enabled: false },
      hand: { enabled: false },
      object: { enabled: false },
      segmentation: { enabled: false },
      gesture: { enabled: true }
    };

    const human = new Human(config);
    report(40, 'Carregando redes neurais (idade, prova de vida e biometria)...');
    await human.load();

    report(82, 'Inicializando aceleração gráfica local...');
    try {
      await human.warmup();
    } catch (warmupErr) {
      console.warn('[HumanEngine] Warmup em modo fallback:', warmupErr?.message || warmupErr);
    }

    _humanInstance = human;
    report(100, 'Motor de IA facial pronto');
    return human;
  })();

  try {
    return await _loadPromise;
  } catch (err) {
    _loadPromise = null;
    throw err;
  }
}

/**
 * Compara dois vetores faciais (embeddings) retornando similaridade entre 0 e 1.
 */
export function computeFaceSimilarity(human, embeddingA, embeddingB) {
  if (!Array.isArray(embeddingA) && !(embeddingA instanceof Float32Array)) return 0;
  if (!Array.isArray(embeddingB) && !(embeddingB instanceof Float32Array)) return 0;
  if (embeddingA.length === 0 || embeddingA.length !== embeddingB.length) return 0;

  if (human?.match?.similarity) {
    try {
      const sim = human.match.similarity(Array.from(embeddingA), Array.from(embeddingB));
      if (Number.isFinite(sim)) return Math.max(0, Math.min(1, sim));
    } catch (_) {}
  }

  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < embeddingA.length; i++) {
    const a = embeddingA[i];
    const b = embeddingB[i];
    dot += a * b;
    normA += a * a;
    normB += b * b;
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (!denom) return 0;
  return Math.max(0, Math.min(1, (dot / denom + 1) / 2));
}
