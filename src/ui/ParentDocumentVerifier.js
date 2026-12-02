/**
 * ParentDocumentVerifier.js — Verificação Real de Documentos 100% Client-Side
 * - Pré-checagem de imagem (resolução, proporção, iluminação, nitidez)
 * - Detecção facial da foto 3x4 + extração de embedding biométrico via @vladmandic/human
 * - Leitura OCR local em português via Tesseract.js (CPF, CNH, palavras-chave oficiais e data de nascimento >= 18)
 * - Privacidade total (LGPD): nenhuma imagem, CPF ou texto OCR sai do dispositivo do responsável.
 */

import { getHumanEngine } from '../lib/HumanEngine.js';

const TESSERACT_CDN_URLS = [
  'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.esm.min.js',
  'https://unpkg.com/tesseract.js@5/dist/tesseract.esm.min.js'
];

const OFFICIAL_DOC_KEYWORDS = [
  'REPUBLICA', 'FEDERATIVA', 'BRASIL', 'IDENTIDADE', 'CARTEIRA',
  'HABILITACAO', 'CNH', 'DETRAN', 'CPF', 'REGISTRO', 'GERAL',
  'NASCIMENTO', 'FILIACAO', 'NATURALIDADE', 'PASSAPORTE', 'PASSPORT',
  'SECRETARIA', 'SEGURANCA', 'VALIDADE', 'CATEGORIA', 'EXPEDICAO',
  'PERMISSAO', 'CONTRAN', 'SENATRAN', 'NACIONAL', 'TITULAR', 'ASSINATURA'
];

let _tesseractModule = null;

async function loadTesseract() {
  if (_tesseractModule) return _tesseractModule;
  let lastErr = null;
  for (const url of TESSERACT_CDN_URLS) {
    try {
      const mod = await import(url);
      const createWorker = mod?.createWorker || mod?.default?.createWorker;
      if (typeof createWorker === 'function') {
        _tesseractModule = { createWorker };
        return _tesseractModule;
      }
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Não foi possível carregar o motor OCR local (Tesseract.js).');
}

function normalizeText(str = '') {
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
}

function isValidCpf(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(digits)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(digits[i]) * (10 - i);
  let d1 = (sum * 10) % 11;
  if (d1 === 10) d1 = 0;
  if (d1 !== Number(digits[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) sum += Number(digits[i]) * (11 - i);
  let d2 = (sum * 10) % 11;
  if (d2 === 10) d2 = 0;
  return d2 === Number(digits[10]);
}

function isValidCnh(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(digits)) return false;

  let sum1 = 0;
  for (let i = 0, w = 9; i < 9; i++, w--) sum1 += Number(digits[i]) * w;
  let dsc = 0;
  let d1 = sum1 % 11;
  if (d1 >= 10) {
    d1 = 0;
    dsc = 2;
  }

  let sum2 = 0;
  for (let i = 0, w = 1; i < 9; i++, w++) sum2 += Number(digits[i]) * w;
  let d2 = (sum2 % 11) - dsc;
  if (d2 < 0) d2 += 11;
  if (d2 >= 10) d2 = 0;

  return d1 === Number(digits[9]) && d2 === Number(digits[10]);
}

function computeAgeFromDMY(day, month, year) {
  const now = new Date();
  if (year < 1915 || year > now.getFullYear()) return null;
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const dob = new Date(year, month - 1, day);
  if (dob.getFullYear() !== year || dob.getMonth() !== month - 1 || dob.getDate() !== day) {
    return null;
  }

  let age = now.getFullYear() - year;
  const mDiff = now.getMonth() - (month - 1);
  if (mDiff < 0 || (mDiff === 0 && now.getDate() < day)) {
    age--;
  }
  return age >= 0 && age <= 115 ? age : null;
}

function extractBirthAgeFromOcr(rawText) {
  const norm = normalizeText(rawText);
  const dateRegex = /\b(0?[1-9]|[12]\d|3[01])\s*[\/\-\.]\s*(0?[1-9]|1[0-2])\s*[\/\-\.]\s*((?:19|20)\d{2})\b/g;

  const matches = [];
  let m;
  while ((m = dateRegex.exec(norm)) !== null) {
    const day = Number(m[1]);
    const month = Number(m[2]);
    const year = Number(m[3]);
    const age = computeAgeFromDMY(day, month, year);
    if (age !== null) {
      matches.push({ age, year, index: m.index });
    }
  }

  if (matches.length === 0) return { age: null, totalDates: 0 };

  // Se houver menção explícita a NASCIMENTO / NASC próxima a alguma data, prioriza essa data
  const nascIdx = norm.search(/NASCIM|NASC\b|DATA\s+DE\s+NASC/);
  if (nascIdx !== -1) {
    const nearNasc = matches
      .filter((item) => item.index >= nascIdx - 10 && item.index <= nascIdx + 65)
      .sort((a, b) => a.index - b.index);
    if (nearNasc.length > 0) {
      return { age: nearNasc[0].age, totalDates: matches.length };
    }
  }

  // Em RG/CNH há datas de emissão, validade e 1ª habilitação; a data de nascimento é sempre a mais antiga
  const earliest = matches.sort((a, b) => a.year - b.year)[0];
  return { age: earliest.age, totalDates: matches.length };
}

function buildOcrCanvas(sourceCanvas) {
  const ocrCanvas = document.createElement('canvas');
  const maxDim = 1350;
  const minDim = 900;
  let scale = 1;

  if (sourceCanvas.width < minDim) {
    scale = Math.min(2.2, minDim / sourceCanvas.width);
  } else if (sourceCanvas.width > maxDim) {
    scale = maxDim / sourceCanvas.width;
  }

  ocrCanvas.width = Math.round(sourceCanvas.width * scale);
  ocrCanvas.height = Math.round(sourceCanvas.height * scale);

  const ctx = ocrCanvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(sourceCanvas, 0, 0, ocrCanvas.width, ocrCanvas.height);

  // Escala de cinza + reforço de contraste para melhorar leitura do Tesseract em documentos plastificados
  const imgData = ctx.getImageData(0, 0, ocrCanvas.width, ocrCanvas.height);
  const data = imgData.data;
  const contrast = 1.35;

  for (let i = 0; i < data.length; i += 4) {
    const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    const boosted = Math.min(255, Math.max(0, contrast * (gray - 128) + 128));
    data[i] = boosted;
    data[i + 1] = boosted;
    data[i + 2] = boosted;
  }
  ctx.putImageData(imgData, 0, 0);
  return ocrCanvas;
}

export class ParentDocumentVerifier {
  constructor() {
    this.lastResult = null;
  }

  /**
   * Executa validação completa do documento 100% no navegador.
   * @param {HTMLCanvasElement} canvas
   * @param {string} docType - 'rg' | 'cnh' | 'passaporte'
   * @param {{ onProgress?: Function, onCheckUpdate?: Function }} [callbacks]
   */
  async verifyDocument(canvas, docType = 'cnh', callbacks = {}) {
    const reportProgress = (percent, label) => {
      if (typeof callbacks.onProgress === 'function') {
        callbacks.onProgress({ percent, label });
      }
    };
    const updateCheck = (key, status, text) => {
      if (typeof callbacks.onCheckUpdate === 'function') {
        callbacks.onCheckUpdate(key, status, text);
      }
    };

    const fail = (message, failedCheck = 'quality') => {
      updateCheck(failedCheck, 'fail');
      reportProgress(100, 'Verificação encerrada');
      return {
        isValid: false,
        docType,
        faceEmbedding: null,
        ocrConfirmedAdult: false,
        ocrAge: null,
        hasValidCpf: false,
        hasValidCnh: false,
        keywordHits: 0,
        message
      };
    };

    if (!canvas || canvas.width === 0 || canvas.height === 0) {
      return fail('Imagem do documento não carregada.');
    }

    // 1. Checagem rápida de qualidade, proporção e iluminação
    reportProgress(8, 'Verificando qualidade e iluminação da foto...');
    updateCheck('quality', 'loading');

    const width = canvas.width;
    const height = canvas.height;
    if (width < 220 || height < 150) {
      return fail('Resolução muito baixa. Fotografe o documento mais de perto e com boa iluminação.', 'quality');
    }

    const ratio = width / height;
    if (ratio < 0.45 || ratio > 2.35) {
      return fail('A imagem não tem a proporção de um documento oficial (RG, CNH ou Passaporte).', 'quality');
    }

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const imgData = ctx.getImageData(0, 0, width, height);
    const rgba = imgData.data;
    const totalPixels = width * height;
    const gray = new Uint8Array(totalPixels);
    let totalLuma = 0;

    for (let i = 0; i < totalPixels; i++) {
      const luma = (2 * rgba[i * 4] + 7 * rgba[i * 4 + 1] + 1 * rgba[i * 4 + 2]) / 10;
      gray[i] = luma;
      totalLuma += luma;
    }

    const avgLuma = totalLuma / totalPixels;
    if (avgLuma < 24 || avgLuma > 242) {
      return fail('Imagem muito escura ou com excesso de reflexo. Fotografe sob luz natural ou indireta.', 'quality');
    }

    let transitions = 0;
    const stepRow = Math.max(3, Math.floor(height / 80));
    let testedLines = 0;
    for (let r = 8; r < height - 8; r += stepRow) {
      testedLines++;
      for (let c = 8; c < width - 9; c++) {
        if (Math.abs(gray[r * width + c] - gray[r * width + c + 1]) > 26) transitions++;
      }
    }
    const transitionDensity = transitions / Math.max(1, testedLines * (width - 16));
    if (transitionDensity < 0.01) {
      return fail('A imagem está borrada ou sem traços nítidos de documento oficial.', 'quality');
    }

    updateCheck('quality', 'pass');

    // 2. Detecção facial da foto 3x4 + extração de embedding via @vladmandic/human
    updateCheck('face3x4', 'loading');
    let human;
    try {
      human = await getHumanEngine(({ percent, label }) => {
        reportProgress(12 + Math.round(percent * 0.33), label);
      });
    } catch (err) {
      console.error('[ParentDocumentVerifier] Falha ao carregar HumanEngine:', err);
      return fail('Não foi possível inicializar a IA local no navegador. Verifique sua conexão e tente novamente.', 'face3x4');
    }

    reportProgress(48, 'Localizando foto 3x4 no documento...');
    const faceResult = await human.detect(canvas);
    const faces = (faceResult?.face || []).filter((f) => (f.score || f.boxScore || 0) >= 0.4);

    if (faces.length === 0) {
      return fail(
        'Não foi identificada a foto 3x4 no documento. Fotografe a frente do RG, a CNH aberta ou a página principal do Passaporte em local iluminado.',
        'face3x4'
      );
    }

    // Seleciona o rosto de maior confiança
    const bestFace = faces.sort((a, b) => (b.score || 0) - (a.score || 0))[0];
    const box = bestFace.box || [0, 0, 0, 0];
    const faceArea = Math.max(0, box[2]) * Math.max(0, box[3]);
    const docArea = width * height;
    const faceRatio = docArea > 0 ? faceArea / docArea : 0;

    if (faceRatio > 0.44) {
      return fail(
        'A imagem parece uma selfie direta do seu rosto. Envie a foto do documento físico (RG, CNH ou Passaporte).',
        'face3x4'
      );
    }

    if (faceRatio < 0.007) {
      return fail(
        'A foto 3x4 no documento está muito pequena ou distante. Aproxime a câmera do documento.',
        'face3x4'
      );
    }

    const faceEmbedding = bestFace.embedding ? Array.from(bestFace.embedding) : null;
    if (!faceEmbedding || faceEmbedding.length === 0) {
      return fail(
        'Não foi possível extrair os pontos faciais da foto 3x4. Tente uma foto mais nítida e sem reflexo sobre o rosto.',
        'face3x4'
      );
    }

    updateCheck('face3x4', 'pass');

    // 3. Leitura OCR local em português via Tesseract.js
    updateCheck('ocrText', 'loading');
    updateCheck('adultDoc', 'loading');
    reportProgress(55, 'Iniciando leitura OCR local do documento...');

    let rawText = '';
    try {
      const { createWorker } = await loadTesseract();
      const ocrCanvas = buildOcrCanvas(canvas);
      const worker = await createWorker('por', 1, {
        logger: (info) => {
          if (info?.status === 'recognizing text' && typeof info.progress === 'number') {
            const pct = 62 + Math.round(info.progress * 33);
            reportProgress(pct, `Lendo dados do documento no aparelho (${Math.round(info.progress * 100)}%)...`);
          } else if (info?.status === 'loading language traineddata') {
            reportProgress(58, 'Baixando dicionário português para leitura local...');
          }
        }
      });

      const ocrOut = await worker.recognize(ocrCanvas);
      rawText = ocrOut?.data?.text || '';
      await worker.terminate();
    } catch (ocrErr) {
      console.warn('[ParentDocumentVerifier] Erro no OCR local:', ocrErr);
      return fail('Falha na leitura OCR local do documento. Tente novamente com uma imagem mais nítida.', 'ocrText');
    }

    reportProgress(96, 'Conferindo autenticidade e maioridade...');

    const normText = normalizeText(rawText);
    const keywordHits = OFFICIAL_DOC_KEYWORDS.filter((kw) => normText.includes(kw)).length;

    // Extrai candidatos a CPF / CNH (apenas para checagem matemática local — nunca salvos)
    const cpfCandidates = normText.match(/\b\d{3}\.?\d{3}\.?\d{3}[-\s]?\d{2}\b/g) || [];
    const hasValidCpf = cpfCandidates.some((c) => isValidCpf(c));

    const elevenDigitCandidates = normText.match(/\b\d{11}\b/g) || [];
    const hasValidCnh = elevenDigitCandidates.some((c) => isValidCnh(c));

    const { age: ocrAge } = extractBirthAgeFromOcr(rawText);

    // Se o OCR leu claramente uma data de nascimento de menor de idade, bloqueia imediatamente
    if (ocrAge !== null && ocrAge < 18) {
      updateCheck('ocrText', 'pass');
      return fail(
        `A data de nascimento identificada no documento indica ${ocrAge} anos. Apenas um responsável maior de 18 anos pode autorizar.`,
        'adultDoc'
      );
    }

    const ocrConfirmedAdult = ocrAge !== null && ocrAge >= 18;
    const hasDocumentSignals = hasValidCpf || hasValidCnh || ocrConfirmedAdult || keywordHits >= 2;

    if (!hasDocumentSignals) {
      return fail(
        'Não foi possível ler dados de um documento oficial (CPF, CNH, data de nascimento ou campos do RG/Passaporte). Melhore a iluminação e evite reflexo no plástico.',
        'ocrText'
      );
    }

    updateCheck('ocrText', 'pass');
    updateCheck('adultDoc', ocrConfirmedAdult ? 'pass' : 'warn');
    reportProgress(100, 'Documento conferido com sucesso!');

    const typeLabels = {
      rg: 'RG (Carteira de Identidade)',
      cnh: 'CNH (Carteira de Habilitação)',
      passaporte: 'Passaporte'
    };
    const docName = typeLabels[docType] || 'Documento Oficial';

    const proofs = [];
    if (hasValidCpf) proofs.push('CPF validado');
    if (hasValidCnh) proofs.push('CNH validada');
    if (ocrConfirmedAdult) proofs.push(`maioridade (${ocrAge} anos) confirmada`);
    if (proofs.length === 0) proofs.push('campos oficiais identificados');

    const result = {
      isValid: true,
      docType,
      faceEmbedding,
      faceRatio,
      ocrConfirmedAdult,
      ocrAge,
      hasValidCpf,
      hasValidCnh,
      keywordHits,
      confidence: Math.min(99, Math.round((bestFace.score || 0.85) * 100)),
      message: `${docName} conferido no aparelho! Foto 3x4 extraída e ${proofs.join(', ')}.`
    };
    this.lastResult = result;
    return result;
  }

  async verifyAndRender(canvas, docType, ui = {}) {
    const { badgeEl, textEl, iconEl, btnProceed, onProgress, onCheckUpdate } = ui;

    if (badgeEl) badgeEl.className = 'doc-validation-badge analyzing';
    if (textEl) textEl.innerText = 'Analisando documento localmente (foto 3x4 + OCR)...';
    if (iconEl) {
      iconEl.innerHTML = `<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-dasharray="28" stroke-dashoffset="10" stroke-width="2.5"></circle>`;
    }
    if (btnProceed) btnProceed.disabled = true;

    const result = await this.verifyDocument(canvas, docType, { onProgress, onCheckUpdate });

    if (result.isValid) {
      if (badgeEl) badgeEl.className = 'doc-validation-badge';
      if (textEl) textEl.innerText = result.message;
      if (iconEl) iconEl.innerHTML = `<polyline points="20 6 9 17 4 12"></polyline>`;
      if (btnProceed) {
        btnProceed.disabled = false;
        try {
          btnProceed.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } catch (_) {}
      }
    } else {
      if (badgeEl) badgeEl.className = 'doc-validation-badge error';
      if (textEl) textEl.innerText = result.message;
      if (iconEl) {
        iconEl.innerHTML = `<circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line>`;
      }
      if (btnProceed) btnProceed.disabled = true;
    }

    return result;
  }
}
