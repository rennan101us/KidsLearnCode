/**
 * Vercel Serverless Function: /api/verify-email
 * Valida tokens HMAC-SHA256 de confirmação de e-mail (validade de 24h).
 *
 * - GET /api/verify-email?token=...
 *   NÃO consome o token (proteção contra scanners anti-spam como Outlook Safe Links / prefetch).
 *   Exibe uma página no padrão visual Animal Island UI com botão de confirmação explícita.
 *
 * - POST /api/verify-email (form ou JSON com { token, parentVerified?, documentVerified?, facialVerified?, parentName? })
 *   - Para adultos: grava email_verifications/{uid} com verified: true e exibe sucesso.
 *   - Para menores (clique inicial): confirma e-mail do responsável e redireciona direto para o
 *     Portal dos Pais (/parent-portal.html?action=verify&childUid=...&verifyToken=...) para
 *     conferência de documento + reconhecimento facial.
 *   - Para menores (conclusão do Portal dos Pais com parentVerified: true): grava
 *     parentVerified: true, documentVerified: true, facialVerified: true em email_verifications/{uid}.
 */

import { verifyVerificationToken, sendResendEmail } from './send-email.js';

const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'kidslearncode-f3a53';

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      const params = new URLSearchParams(req.body);
      return Object.fromEntries(params.entries());
    }
  }
  return {};
}

async function markEmailVerifiedInFirestore({
  uid,
  verifiedEmail,
  isMinor,
  tokenSig,
  parentVerified = false,
  documentVerified = false,
  facialVerified = false,
  parentName = '',
  docType = null,
  estimatedAge = null,
  faceMatchScore = null,
  livenessPassed = null
}) {
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(FIREBASE_PROJECT_ID)}/databases/(default)/documents/email_verifications/${encodeURIComponent(uid)}`;
  const baseFields = {
    uid: { stringValue: String(uid) },
    verified: { booleanValue: true },
    verifiedEmail: { stringValue: String(verifiedEmail || '') },
    isMinor: { booleanValue: Boolean(isMinor) },
    parentVerified: { booleanValue: Boolean(parentVerified) },
    documentVerified: { booleanValue: Boolean(documentVerified) },
    facialVerified: { booleanValue: Boolean(facialVerified) },
    parentName: { stringValue: String(parentName || '').slice(0, 80) },
    verifiedAt: { stringValue: new Date().toISOString() },
    tokenSig: { stringValue: String(tokenSig) }
  };

  const auditFields = { ...baseFields };
  let hasExtraAudit = false;

  if (docType && typeof docType === 'string') {
    auditFields.docType = { stringValue: docType.trim().slice(0, 32) };
    hasExtraAudit = true;
  }
  if (typeof estimatedAge === 'number' && Number.isFinite(estimatedAge) && estimatedAge >= 0 && estimatedAge <= 120) {
    auditFields.estimatedAge = { integerValue: String(Math.round(estimatedAge)) };
    hasExtraAudit = true;
  }
  if (typeof faceMatchScore === 'number' && Number.isFinite(faceMatchScore) && faceMatchScore >= 0 && faceMatchScore <= 100) {
    auditFields.faceMatchScore = { integerValue: String(Math.round(faceMatchScore)) };
    hasExtraAudit = true;
  }
  if (typeof livenessPassed === 'boolean') {
    auditFields.livenessPassed = { booleanValue: livenessPassed };
    hasExtraAudit = true;
  }

  let res = await fetch(url, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: auditFields })
  });

  // Fallback seguro caso as novas firestore.rules ainda não tenham sido publicadas
  if (!res.ok && res.status === 403 && hasExtraAudit) {
    res = await fetch(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: baseFields })
    });
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Firestore REST error (${res.status}): ${errText.slice(0, 200)}`);
  }
  return true;
}

function renderAnimalIslandPage({ title, subtitle, heading, iconSvg, contentHtml }) {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} — Kids Learn Code</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@700;800&family=Nunito:wght@600;700;800;900&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px 16px;
      background: #f8f8f0;
      font-family: 'Nunito', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif;
      color: #794f27;
    }
    .card {
      width: 100%;
      max-width: 520px;
      background: #fdfbf7;
      border: 3.5px solid #7a583e;
      border-radius: 28px;
      overflow: hidden;
      box-shadow: 0 14px 35px rgba(80, 50, 20, 0.14);
    }
    .header {
      background: linear-gradient(180deg, #19c8b9 0%, #0f8e83 100%);
      padding: 22px 24px;
      text-align: center;
      border-bottom: 3.5px solid #7a583e;
    }
    .header h1 {
      margin: 0;
      font-family: 'Cinzel', serif;
      font-size: 1.55rem;
      font-weight: 800;
      color: #ffffff;
      letter-spacing: 0.6px;
    }
    .header p {
      margin: 4px 0 0;
      font-size: 0.85rem;
      font-weight: 700;
      color: #e6f9f6;
    }
    .body {
      padding: 28px 26px 26px;
      text-align: center;
    }
    .icon-badge {
      width: 66px;
      height: 66px;
      margin: 0 auto 16px;
      border-radius: 50%;
      background: #e6f9f6;
      border: 2.5px solid #19c8b9;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #0f8e83;
    }
    .icon-badge.warn {
      background: #fef3c7;
      border-color: #f59e0b;
      color: #b45309;
    }
    h2 {
      margin: 0 0 12px;
      font-family: 'Cinzel', serif;
      font-size: 1.25rem;
      font-weight: 800;
      color: #794f27;
    }
    p {
      margin: 0 0 14px;
      font-size: 0.95rem;
      line-height: 1.55;
      color: #725d42;
      font-weight: 600;
    }
    .info-box {
      background: #f7f3df;
      border: 2px solid #c4b89e;
      border-radius: 16px;
      padding: 12px 16px;
      margin: 16px 0 22px;
      font-size: 0.84rem;
      color: #794f27;
      font-weight: 700;
      line-height: 1.45;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      padding: 13px 26px;
      border: none;
      border-radius: 50px;
      font-family: 'Nunito', sans-serif;
      font-size: 1rem;
      font-weight: 800;
      text-decoration: none;
      cursor: pointer;
      transition: transform 0.1s ease, box-shadow 0.1s ease;
    }
    .btn-primary {
      background: #19c8b9;
      color: #ffffff;
      box-shadow: 0 4px 0 0 #0f8e83;
    }
    .btn-primary:active {
      transform: translateY(3px);
      box-shadow: 0 1px 0 0 #0f8e83;
    }
    .btn-secondary {
      margin-top: 10px;
      background: #f7f3df;
      color: #794f27;
      border: 2px solid #c4b89e;
      box-shadow: 0 4px 0 0 #c4b89e;
    }
    .btn-secondary:active {
      transform: translateY(3px);
      box-shadow: 0 1px 0 0 #c4b89e;
    }
    .footer {
      background: #f7f3df;
      border-top: 2px solid #c4b89e;
      padding: 14px 20px;
      text-align: center;
      font-size: 0.78rem;
      font-weight: 700;
      color: #725d42;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>Kids Learn Code</h1>
      <p>${escapeHtml(subtitle)}</p>
    </div>
    <div class="body">
      ${iconSvg}
      <h2>${escapeHtml(heading)}</h2>
      ${contentHtml}
    </div>
    <div class="footer">
      Kids Learn Code &bull; Ilha Lua &bull; Plataforma Educacional de Programação
    </div>
  </div>
</body>
</html>`;
}

const CHECK_ICON = `<div class="icon-badge"><svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg></div>`;
const MAIL_ICON = `<div class="icon-badge"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg></div>`;
const WARN_ICON = `<div class="icon-badge warn"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg></div>`;

export default async function handler(req, res) {
  const appOrigin = String(process.env.APP_URL || 'https://kids-learn-code.vercel.app').replace(/\/+$/, '');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

  if (req.method === 'GET') {
    const token = String(req.query?.token || '');
    const check = verifyVerificationToken(token);

    if (!check.valid) {
      const isExpired = check.reason === 'expired';
      res.status(400).setHeader('Content-Type', 'text/html; charset=utf-8').send(
        renderAnimalIslandPage({
          title: isExpired ? 'Link Expirado' : 'Link Inválido',
          subtitle: 'Verificação de E-mail',
          heading: isExpired ? 'Este link expirou (24h)' : 'Link de confirmação inválido',
          iconSvg: WARN_ICON,
          contentHtml: `
            <p>${isExpired
              ? 'O prazo de 24 horas deste link de confirmação terminou. Volte ao jogo e clique em "Reenviar link de confirmação" para receber um novo e-mail.'
              : 'Não foi possível validar este link. Verifique se você copiou o endereço completo ou solicite um novo link no jogo.'}</p>
            <a href="${escapeHtml(appOrigin)}" class="btn btn-primary">Voltar para a Ilha Lua</a>
          `
        })
      );
      return;
    }

    const { payload } = check;
    const isMinor = Boolean(payload.isMinor);
    const childName = escapeHtml(payload.childName || 'Aventureiro(a)');
    const targetEmail = escapeHtml(payload.targetEmail || '');

    res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').send(
      renderAnimalIslandPage({
        title: isMinor ? 'Autorização do Responsável' : 'Confirmar E-mail',
        subtitle: isMinor ? 'Autorização Parental • ECA (Lei 8.069/90)' : 'Ilha Lua • Ativação do Passaporte',
        heading: isMinor ? `Autorizar acesso de ${payload.childName || 'seu filho(a)'}` : 'Confirmar seu e-mail',
        iconSvg: MAIL_ICON,
        contentHtml: `
          <p>${isMinor
            ? `Confirme abaixo como responsável legal (${targetEmail}) para iniciar a verificação segura (documento + reconhecimento facial) e autorizar a conta de <strong>${childName}</strong>.`
            : `Clique no botão abaixo para confirmar o e-mail <strong>${targetEmail}</strong> e liberar seu passaporte na Ilha Lua.`}</p>
          <form method="POST" action="/api/verify-email">
            <input type="hidden" name="token" value="${escapeHtml(token)}" />
            <button type="submit" class="btn btn-primary">
              ${isMinor ? 'Continuar para Verificação Parental' : 'Confirmar meu E-mail Agora'}
            </button>
          </form>
        `
      })
    );
    return;
  }

  if (req.method === 'POST') {
    const body = parseBody(req);
    const token = String(body.token || req.query?.token || '');
    const check = verifyVerificationToken(token);
    const wantsJson =
      String(req.headers.accept || '').includes('application/json') ||
      String(req.headers['content-type'] || '').includes('application/json');

    if (!check.valid) {
      if (wantsJson) {
        res.status(400).json({ success: false, reason: check.reason, error: 'Link inválido ou expirado.' });
        return;
      }
      res.status(400).setHeader('Content-Type', 'text/html; charset=utf-8').send(
        renderAnimalIslandPage({
          title: 'Link Expirado',
          subtitle: 'Verificação de E-mail',
          heading: 'Link inválido ou expirado',
          iconSvg: WARN_ICON,
          contentHtml: `
            <p>Solicite um novo link de confirmação na tela do jogo.</p>
            <a href="${escapeHtml(appOrigin)}" class="btn btn-primary">Voltar para a Ilha Lua</a>
          `
        })
      );
      return;
    }

    const { payload, sig } = check;
    const isMinor = Boolean(payload.isMinor);
    const parentVerified = !isMinor || Boolean(body.parentVerified === true || body.parentVerified === 'true');
    const documentVerified = Boolean(body.documentVerified === true || body.documentVerified === 'true');
    const facialVerified = Boolean(body.facialVerified === true || body.facialVerified === 'true');
    const parentName = String(body.parentName || '').trim();
    const docType = typeof body.docType === 'string' && body.docType.trim() ? body.docType.trim() : null;
    const estimatedAge = body.estimatedAge !== undefined && body.estimatedAge !== null && body.estimatedAge !== ''
      ? Number(body.estimatedAge)
      : null;
    const faceMatchScore = body.faceMatchScore !== undefined && body.faceMatchScore !== null && body.faceMatchScore !== ''
      ? Number(body.faceMatchScore)
      : null;
    const livenessPassed = typeof body.livenessPassed === 'boolean'
      ? body.livenessPassed
      : body.livenessPassed === 'true'
        ? true
        : body.livenessPassed === 'false'
          ? false
          : null;

    try {
      await markEmailVerifiedInFirestore({
        uid: payload.uid,
        verifiedEmail: payload.targetEmail,
        isMinor,
        tokenSig: sig,
        parentVerified,
        documentVerified,
        facialVerified,
        parentName,
        docType,
        estimatedAge,
        faceMatchScore,
        livenessPassed
      });

      if (isMinor && parentVerified && payload.childEmail) {
        await sendResendEmail({
          to: payload.childEmail,
          type: 'child_authorized',
          payload: {
            childName: payload.childName || 'Aventureiro',
            gameUrl: appOrigin
          }
        }).catch(() => {});
      }
    } catch (err) {
      console.error('[verify-email] Erro ao gravar verificação no Firestore:', err);
      if (wantsJson) {
        res.status(502).json({ success: false, error: 'Erro ao salvar confirmação. Tente novamente.' });
        return;
      }
      res.status(502).setHeader('Content-Type', 'text/html; charset=utf-8').send(
        renderAnimalIslandPage({
          title: 'Erro Temporário',
          subtitle: 'Verificação de E-mail',
          heading: 'Não foi possível concluir agora',
          iconSvg: WARN_ICON,
          contentHtml: `
            <p>Ocorreu uma instabilidade momentânea ao registrar sua confirmação. Por favor, tente novamente em alguns segundos.</p>
            <form method="POST" action="/api/verify-email">
              <input type="hidden" name="token" value="${escapeHtml(token)}" />
              <button type="submit" class="btn btn-primary">Tentar Novamente</button>
            </form>
          `
        })
      );
      return;
    }

    if (wantsJson) {
      res.status(200).json({
        success: true,
        uid: payload.uid,
        isMinor,
        parentVerified
      });
      return;
    }

    // Se for menor de idade e ainda falta a etapa de documento + reconhecimento facial no Portal dos Pais,
    // redireciona diretamente para a jornada de 3 etapas do Portal dos Pais!
    if (isMinor && !parentVerified) {
      const portalVerifyUrl =
        `${appOrigin}/parent-portal.html?action=verify` +
        `&childUid=${encodeURIComponent(payload.uid)}` +
        `&childEmail=${encodeURIComponent(payload.childEmail || '')}` +
        `&childName=${encodeURIComponent(payload.childName || '')}` +
        `&parentEmail=${encodeURIComponent(payload.targetEmail || '')}` +
        `&verifyToken=${encodeURIComponent(token)}`;
      res.writeHead(302, { Location: portalVerifyUrl });
      res.end();
      return;
    }

    res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').send(
      renderAnimalIslandPage({
        title: 'E-mail Confirmado!',
        subtitle: 'Passaporte da Ilha Lua Ativado',
        heading: 'E-mail Confirmado com Sucesso!',
        iconSvg: CHECK_ICON,
        contentHtml: `
          <p>Seu e-mail foi validado! Volte para a aba do jogo e clique em "Já confirmei meu e-mail" ou entre diretamente abaixo.</p>
          <div class="info-box">
            Tudo pronto! Sua aventura na Ilha Lua está liberada para a próxima etapa.
          </div>
          <a href="${escapeHtml(appOrigin)}/?emailVerified=1" class="btn btn-primary">Abrir a Ilha Lua</a>
        `
      })
    );
    return;
  }

  res.status(405).json({ error: 'Method not allowed' });
}
