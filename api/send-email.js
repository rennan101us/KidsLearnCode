/**
 * Vercel Serverless Function: /api/send-email
 * Dispara e-mails transacionais com identidade visual completa da Ilha Lua (Animal Island UI),
 * versão plain-text anti-spam e tokens HMAC-SHA256 de confirmação com validade de 24 horas.
 *
 * Provedores suportados em cascata (produção sem restrição de destinatário):
 *  1. Resend: RESEND_API_KEY + RESEND_FROM_EMAIL (domínio verificado)
 *  2. Brevo (Sendinblue): BREVO_API_KEY + BREVO_FROM_EMAIL (300/dia grátis sem domínio próprio)
 *  3. SMTP (Gmail App Password, Brevo SMTP, Zoho, etc.): SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM
 *
 * Opcional:
 *  - EMAIL_VERIFY_SECRET (assinatura HMAC-SHA256; fallback automático seguro)
 *  - APP_URL (ex: https://takuna.com.br)
 */

import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import {
  verifyFirebaseIdToken,
  checkRateLimit,
  getClientIp,
  getRequiredSecret,
  firestoreAdminGet
} from './_firebase-admin.js';

export const EMAIL_VERIFY_TTL_MS = 24 * 60 * 60 * 1000; // 24 horas

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function getVerificationSecret() {
  return getRequiredSecret(
    ['EMAIL_VERIFY_SECRET', 'RESEND_API_KEY', 'BREVO_API_KEY', 'SMTP_PASS'],
    'EMAIL_VERIFY_SECRET'
  );
}

export function createVerificationToken({ uid, childEmail, targetEmail, isMinor = false, childName = '' }) {
  const payloadObj = {
    uid: String(uid || ''),
    childEmail: String(childEmail || '').trim().toLowerCase(),
    targetEmail: String(targetEmail || '').trim().toLowerCase(),
    isMinor: Boolean(isMinor),
    childName: String(childName || '').slice(0, 60),
    iat: Date.now(),
    exp: Date.now() + EMAIL_VERIFY_TTL_MS
  };
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getVerificationSecret())
    .update(payloadB64)
    .digest('hex');
  return { token: `${payloadB64}.${sig}`, sig, payload: payloadObj };
}

export function verifyVerificationToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) {
    return { valid: false, reason: 'invalid_format' };
  }
  const [payloadB64, providedSig] = token.split('.');
  if (!payloadB64 || !providedSig || providedSig.length !== 64) {
    return { valid: false, reason: 'invalid_format' };
  }
  const expectedSig = crypto
    .createHmac('sha256', getVerificationSecret())
    .update(payloadB64)
    .digest('hex');

  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, reason: 'invalid_signature' };
  }

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!payload?.uid || !payload?.exp) {
      return { valid: false, reason: 'invalid_payload' };
    }
    if (Date.now() > Number(payload.exp)) {
      return { valid: false, reason: 'expired', payload };
    }
    return { valid: true, payload, sig: expectedSig };
  } catch {
    return { valid: false, reason: 'invalid_payload' };
  }
}

function buildAnimalIslandWrapper({ pageTitle, headerSubtitle, heading, bodyHtml, footerNote }) {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(pageTitle)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f8f8f0; font-family: 'Nunito', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; color: #794f27;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f8f8f0; padding: 28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 500px; background-color: #fdfbf7; border: 3px solid #7a583e; border-radius: 24px; overflow: hidden;">
          <tr>
            <td align="center" style="background-color: #19c8b9; background: linear-gradient(180deg, #19c8b9 0%, #0f8e83 100%); padding: 18px 20px; border-bottom: 3px solid #7a583e;">
              <h1 style="margin: 0; font-size: 24px; font-weight: 800; color: #ffffff; letter-spacing: 0.6px;">
                Takuna
              </h1>${headerSubtitle ? `
              <p style="margin: 3px 0 0 0; font-size: 13px; font-weight: 700; color: #e6f9f6;">
                ${escapeHtml(headerSubtitle)}
              </p>` : ''}
            </td>
          </tr>
          <tr>
            <td style="padding: 26px 24px; text-align: center;">
              <h2 style="margin: 0 0 12px 0; font-size: 19px; font-weight: 800; color: #794f27;">
                ${escapeHtml(heading)}
              </h2>
              ${bodyHtml}
              <p style="margin: 20px 0 0 0; font-size: 12px; color: #8a7b66; line-height: 1.45;">
                ${escapeHtml(footerNote || 'Se você não solicitou isso, ignore este e-mail.')}
              </p>
            </td>
          </tr>
          <tr>
            <td align="center" style="background-color: #f7f3df; padding: 12px 16px; border-top: 2px solid #c4b89e;">
              <p style="margin: 0; font-size: 12px; font-weight: 700; color: #725d42;">
                Takuna &bull; Ilha Lua
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildEmailTemplate(type, payload = {}) {
  const appOrigin = String(payload.origin || process.env.APP_URL || 'https://takuna.com.br').replace(/\/+$/, '');

  if (type === 'verify_email') {
    const isMinor = Boolean(payload.isMinor);
    const childName = escapeHtml(payload.childName || 'Aventureiro(a)');
    const childEmail = escapeHtml(payload.childEmail || '');
    const verifyUrl = escapeHtml(payload.verifyUrl || appOrigin);
    const portalUrl = escapeHtml(payload.portalUrl || `${appOrigin}/parent-portal.html`);

    if (isMinor) {
      return {
        subject: `Autorizar acesso de ${payload.childName || 'seu filho(a)'} — Takuna`,
        html: buildAnimalIslandWrapper({
          pageTitle: 'Autorizar Acesso — Takuna',
          headerSubtitle: 'Portal dos Pais',
          heading: 'Autorizar acesso',
          bodyHtml: `
            <p style="margin: 0 0 22px 0; font-size: 15px; line-height: 1.5; color: #725d42; font-weight: 600;">
              <strong>${childName}</strong> (${childEmail}) pediu cadastro no Takuna. Confirme abaixo para liberar o acesso.
            </p>
            <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin: 0 auto 18px;">
              <tr>
                <td align="center" style="border-radius: 50px; background-color: #19c8b9; box-shadow: 0 4px 0 0 #0f8e83;">
                  <a href="${verifyUrl}" target="_blank" style="display: inline-block; padding: 13px 32px; font-size: 15px; font-weight: 800; color: #ffffff; text-decoration: none; border-radius: 50px;">
                    Autorizar e Verificar
                  </a>
                </td>
              </tr>
            </table>
            <p style="margin: 0; font-size: 12px; color: #8a7b66;">
              Válido por 24h &bull; <a href="${verifyUrl}" target="_blank" style="color: #0f8e83; font-weight: 700;">Abrir link</a> &bull; <a href="${portalUrl}" target="_blank" style="color: #0f8e83; font-weight: 700;">Portal dos Pais</a>
            </p>
          `
        }),
        text: [
          `Autorizar acesso — Takuna`,
          `${payload.childName || 'Seu filho(a)'} (${payload.childEmail || ''}) pediu cadastro no Takuna.`,
          `Autorizar (válido por 24h): ${payload.verifyUrl || appOrigin}`,
          `Portal dos Pais: ${payload.portalUrl || `${appOrigin}/parent-portal.html`}`
        ].join('\n')
      };
    }

    return {
      subject: 'Confirme seu e-mail — Takuna',
      html: buildAnimalIslandWrapper({
        pageTitle: 'Confirmar E-mail — Takuna',
        headerSubtitle: '',
        heading: 'Confirme seu e-mail',
        bodyHtml: `
          <p style="margin: 0 0 22px 0; font-size: 15px; line-height: 1.5; color: #725d42; font-weight: 600;">
            Clique abaixo para ativar seu acesso à <strong>Ilha Lua</strong>.
          </p>
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin: 0 auto 18px;">
            <tr>
              <td align="center" style="border-radius: 50px; background-color: #19c8b9; box-shadow: 0 4px 0 0 #0f8e83;">
                <a href="${verifyUrl}" target="_blank" style="display: inline-block; padding: 13px 32px; font-size: 15px; font-weight: 800; color: #ffffff; text-decoration: none; border-radius: 50px;">
                  Confirmar E-mail
                </a>
              </td>
            </tr>
          </table>
          <p style="margin: 0; font-size: 12px; color: #8a7b66;">
            Válido por 24h &bull; <a href="${verifyUrl}" target="_blank" style="color: #0f8e83; font-weight: 700;">Abrir link</a>
          </p>
        `
      }),
      text: [
        'Confirme seu e-mail — Takuna',
        `Ative seu acesso à Ilha Lua (válido por 24h): ${payload.verifyUrl || appOrigin}`
      ].join('\n')
    };
  }

  if (type === 'parent_invite') {
    const childName = escapeHtml(payload.childName || 'seu filho(a)');
    const childEmail = escapeHtml(payload.childEmail || '');
    const portalUrl = escapeHtml(payload.portalUrl || `${appOrigin}/parent-portal.html`);
    return {
      subject: `Portal dos Pais — ${payload.childName || 'seu filho(a)'} no Takuna`,
      html: buildAnimalIslandWrapper({
        pageTitle: 'Portal dos Pais — Takuna',
        headerSubtitle: 'Portal dos Pais',
        heading: 'Autorizar acesso',
        bodyHtml: `
          <p style="margin: 0 0 22px 0; font-size: 15px; line-height: 1.5; color: #725d42; font-weight: 600;">
            <strong>${childName}</strong> (${childEmail}) vinculou você como responsável no Takuna.
          </p>
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin: 0 auto 18px;">
            <tr>
              <td align="center" style="border-radius: 50px; background-color: #19c8b9; box-shadow: 0 4px 0 0 #0f8e83;">
                <a href="${portalUrl}" target="_blank" style="display: inline-block; padding: 13px 32px; font-size: 15px; font-weight: 800; color: #ffffff; text-decoration: none; border-radius: 50px;">
                  Abrir Portal dos Pais
                </a>
              </td>
            </tr>
          </table>
          <p style="margin: 0; font-size: 12px; color: #8a7b66;">
            <a href="${portalUrl}" target="_blank" style="color: #0f8e83; font-weight: 700;">Abrir link direto</a>
          </p>
        `
      }),
      text: [
        'Portal dos Pais — Takuna',
        `${payload.childName || 'Seu filho(a)'} (${payload.childEmail || ''}) vinculou você como responsável.`,
        `Acessar: ${payload.portalUrl || `${appOrigin}/parent-portal.html`}`
      ].join('\n')
    };
  }

  if (type === 'payment_receipt') {
    const amountFormatted = escapeHtml(payload.amountFormatted || 'R$ 29,90');
    const childEmail = escapeHtml(payload.childEmail || '');
    const billingId = escapeHtml(payload.billingId || 'PIX');
    return {
      subject: 'Pagamento confirmado — Takuna',
      html: buildAnimalIslandWrapper({
        pageTitle: 'Pagamento Confirmado — Takuna',
        headerSubtitle: '',
        heading: 'Pagamento confirmado!',
        bodyHtml: `
          <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.5; color: #725d42; font-weight: 600;">
            Acesso completo liberado na Ilha Lua.
          </p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f7f3df; border: 2px solid #c4b89e; border-radius: 14px; text-align: left;">
            <tr>
              <td style="padding: 14px 16px; font-size: 14px; color: #794f27; line-height: 1.6;">
                <p style="margin: 2px 0;"><strong>Conta:</strong> ${childEmail}</p>
                <p style="margin: 2px 0;"><strong>Valor:</strong> ${amountFormatted}</p>
                <p style="margin: 2px 0;"><strong>Ref.:</strong> ${billingId}</p>
              </td>
            </tr>
          </table>
        `
      }),
      text: `Pagamento confirmado — Takuna\nConta: ${payload.childEmail || ''}\nValor: ${payload.amountFormatted || 'R$ 29,90'}\nRef.: ${payload.billingId || 'PIX'}`
    };
  }

  if (type === 'child_authorized') {
    const gameUrl = escapeHtml(payload.gameUrl || appOrigin);
    return {
      subject: 'Acesso liberado — Takuna',
      html: buildAnimalIslandWrapper({
        pageTitle: 'Acesso Liberado — Takuna',
        headerSubtitle: '',
        heading: `Tudo pronto, ${payload.childName || 'Aventureiro'}!`,
        bodyHtml: `
          <p style="margin: 0 0 22px 0; font-size: 15px; line-height: 1.5; color: #725d42; font-weight: 600;">
            Sua conta na Ilha Lua foi liberada.
          </p>
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin: 0 auto;">
            <tr>
              <td align="center" style="border-radius: 50px; background-color: #19c8b9; box-shadow: 0 4px 0 0 #0f8e83;">
                <a href="${gameUrl}" target="_blank" style="display: inline-block; padding: 13px 32px; font-size: 15px; font-weight: 800; color: #ffffff; text-decoration: none; border-radius: 50px;">
                  Entrar na Ilha Lua
                </a>
              </td>
            </tr>
          </table>
        `
      }),
      text: `Tudo pronto, ${payload.childName || 'Aventureiro'}! Sua conta na Ilha Lua foi liberada: ${payload.gameUrl || appOrigin}`
    };
  }

  if (type === 'password_reset') {
    const resetUrl = escapeHtml(payload.resetUrl || appOrigin);
    return {
      subject: 'Redefinir sua senha — Takuna',
      html: buildAnimalIslandWrapper({
        pageTitle: 'Redefinir Senha — Takuna',
        headerSubtitle: 'Recuperação de Acesso',
        heading: 'Redefinir sua senha',
        bodyHtml: `
          <p style="margin: 0 0 22px 0; font-size: 15px; line-height: 1.5; color: #725d42; font-weight: 600;">
            Recebemos um pedido para criar uma nova senha para sua conta na Ilha Lua. Clique no botão abaixo para continuar:
          </p>
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin: 0 auto;">
            <tr>
              <td align="center" style="border-radius: 50px; background-color: #19c8b9; box-shadow: 0 4px 0 0 #0f8e83;">
                <a href="${resetUrl}" target="_blank" style="display: inline-block; padding: 13px 32px; font-size: 15px; font-weight: 800; color: #ffffff; text-decoration: none; border-radius: 50px;">
                  Criar Nova Senha
                </a>
              </td>
            </tr>
          </table>
          <p style="margin: 18px 0 0 0; font-size: 12px; color: #8a7b66; line-height: 1.5; word-break: break-all;">
            Se o botão não abrir, copie e cole este link no navegador:<br>
            <a href="${resetUrl}" target="_blank" style="color: #0f8e83;">${resetUrl}</a>
          </p>
        `,
        footerNote: 'Se você não pediu para redefinir sua senha, ignore este e-mail. Sua senha atual continuará segura.'
      }),
      text: `Recebemos um pedido para redefinir sua senha no Takuna (Ilha Lua).\n\nAcesse o link abaixo para criar uma nova senha:\n${payload.resetUrl || appOrigin}\n\nSe você não solicitou isso, ignore este e-mail.`
    };
  }

  return null;
}

function parseFromHeader(rawFrom) {
  const str = String(rawFrom || '').trim();
  const match = str.match(/^(.*)<([^>]+)>$/);
  if (match) {
    return { name: match[1].trim().replace(/^"|"$/g, '') || 'Takuna', email: match[2].trim() };
  }
  return { name: 'Takuna', email: str };
}

async function sendViaResend({ to, subject, html, text }) {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const from = (process.env.RESEND_FROM_EMAIL || '').trim();
  if (!apiKey || !from) return { attempted: false };

  const replyTo = (process.env.RESEND_REPLY_TO || '').trim() || undefined;
  const emailBody = {
    from,
    to: [to],
    subject,
    html,
    text,
    headers: {
      'X-Entity-Ref-ID': crypto.randomUUID(),
      'Auto-Submitted': 'auto-generated'
    }
  };
  if (replyTo) emailBody.reply_to = replyTo;

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(emailBody)
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const msg = String(data?.message || 'Erro ao enviar e-mail via Resend.');
    const isSandboxRestriction =
      response.status === 403 &&
      (msg.toLowerCase().includes('only send testing emails') || msg.toLowerCase().includes('domain is not verified'));
    return {
      attempted: true,
      ok: false,
      isSandboxRestriction,
      provider: 'resend',
      error: msg
    };
  }

  return { attempted: true, ok: true, provider: 'resend', id: data?.id || null };
}

async function sendViaBrevo({ to, subject, html, text }) {
  const apiKey = (process.env.BREVO_API_KEY || '').trim();
  if (!apiKey) return { attempted: false };

  const sender = parseFromHeader(
    process.env.BREVO_FROM_EMAIL || process.env.SMTP_FROM || process.env.SMTP_USER || 'Takuna <no-reply@kidslearncode.com.br>'
  );

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': apiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json'
    },
    body: JSON.stringify({
      sender,
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
      headers: {
        'X-Entity-Ref-ID': crypto.randomUUID(),
        'Auto-Submitted': 'auto-generated'
      }
    })
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    return {
      attempted: true,
      ok: false,
      provider: 'brevo',
      error: data?.message || 'Erro ao enviar e-mail via Brevo.'
    };
  }

  return { attempted: true, ok: true, provider: 'brevo', id: data?.messageId || null };
}

async function sendViaSmtp({ to, subject, html, text }) {
  const host = (process.env.SMTP_HOST || '').trim();
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  if (!host || !user || !pass) return { attempted: false };

  const port = Number(process.env.SMTP_PORT || 587);
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;
  const from = (process.env.SMTP_FROM || `Takuna <${user}>`).trim();

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass }
  });

  const info = await transporter.sendMail({
    from,
    to,
    subject,
    html,
    text,
    headers: {
      'X-Entity-Ref-ID': crypto.randomUUID(),
      'Auto-Submitted': 'auto-generated'
    }
  });

  return { attempted: true, ok: true, provider: 'smtp', id: info?.messageId || null };
}

export async function sendResendEmail({ to, type, payload }) {
  const configuredOrigin = String(process.env.APP_URL || 'https://takuna.com.br').replace(/\/+$/, '');
  const appOrigin = /^https?:\/\/(takuna\.com\.br|www\.takuna\.com\.br|localhost(:\d+)?|127\.0\.0\.1(:\d+)?)$/i.test(configuredOrigin)
    ? configuredOrigin
    : 'https://takuna.com.br';
  const enrichedPayload = { ...(payload || {}), origin: appOrigin };

  let effectiveTo = String(to || '').trim().toLowerCase();

  if (type === 'verify_email') {
    const cleanParentEmail = enrichedPayload.parentEmail && String(enrichedPayload.parentEmail).includes('@')
      ? String(enrichedPayload.parentEmail).trim().toLowerCase()
      : null;
    if (cleanParentEmail) {
      effectiveTo = cleanParentEmail;
      enrichedPayload.isMinor = true;
      enrichedPayload.parentEmail = cleanParentEmail;
    }

    const { token } = createVerificationToken({
      uid: enrichedPayload.uid,
      childEmail: enrichedPayload.childEmail,
      targetEmail: effectiveTo,
      isMinor: Boolean(enrichedPayload.isMinor),
      childName: enrichedPayload.childName || ''
    });
    enrichedPayload.verifyToken = token;
    enrichedPayload.verifyUrl = `${appOrigin}/api/verify-email?token=${encodeURIComponent(token)}`;
    if (enrichedPayload.isMinor) {
      enrichedPayload.portalUrl = `${appOrigin}/parent-portal.html?action=verify&childUid=${encodeURIComponent(enrichedPayload.uid || '')}&childEmail=${encodeURIComponent(enrichedPayload.childEmail || '')}&childName=${encodeURIComponent(enrichedPayload.childName || '')}&parentEmail=${encodeURIComponent(effectiveTo)}&verifyToken=${encodeURIComponent(token)}`;
    }
  }

  const template = buildEmailTemplate(type, enrichedPayload);
  if (!template) {
    return { ok: false, error: 'Tipo de e-mail inválido.' };
  }

  const errors = [];

  // 1. Tenta SMTP se configurado (prioridade máxima quando configurado para produção sem domínio no Resend)
  const smtpConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
  const brevoConfigured = Boolean(process.env.BREVO_API_KEY);
  const resendFrom = (process.env.RESEND_FROM_EMAIL || '').toLowerCase();
  const resendIsSandbox = !resendFrom || resendFrom.includes('onboarding@resend.dev');

  const providers = [];
  if (!resendIsSandbox) providers.push(sendViaResend);
  if (brevoConfigured) providers.push(sendViaBrevo);
  if (smtpConfigured) providers.push(sendViaSmtp);
  if (resendIsSandbox) providers.push(sendViaResend);

  for (const sendFn of providers) {
    try {
      const result = await sendFn({ to: effectiveTo, subject: template.subject, html: template.html, text: template.text });
      if (!result.attempted) continue;
      if (result.ok) return result;
      errors.push(result);
    } catch (err) {
      errors.push({ provider: sendFn.name, error: err?.message || 'Erro de conexão com provedor de e-mail.' });
    }
  }

  const sandboxError = errors.find((e) => e.isSandboxRestriction);
  if (sandboxError) {
    return {
      ok: false,
      error:
        'O remetente atual do Resend está em modo de teste (onboarding@resend.dev), que só envia para o e-mail da conta. Configure um domínio verificado em RESEND_FROM_EMAIL ou adicione SMTP_HOST/SMTP_USER/SMTP_PASS (ex.: Gmail App Password) ou BREVO_API_KEY nas variáveis do Vercel.'
    };
  }

  return {
    ok: false,
    skipped: errors.length === 0,
    error: errors[0]?.error || 'Nenhum provedor de e-mail configurado nas variáveis de ambiente do Vercel.'
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const auth = await verifyFirebaseIdToken(req);
  if (!auth.ok) {
    res.status(auth.status).json({ success: false, error: auth.error });
    return;
  }

  const clientIp = getClientIp(req);
  const userRl = checkRateLimit(`send-email:uid:${auth.uid}`, { max: 5, windowMs: 10 * 60_000 });
  const ipRl = checkRateLimit(`send-email:ip:${clientIp}`, { max: 15, windowMs: 10 * 60_000 });
  if (!userRl.allowed || !ipRl.allowed) {
    const retry = Math.max(userRl.retryAfterSec, ipRl.retryAfterSec);
    res.setHeader('Retry-After', String(retry));
    res.status(429).json({
      success: false,
      error: 'Muitos envios de e-mail em pouco tempo. Aguarde alguns minutos.'
    });
    return;
  }

  const { to, type, payload } = req.body || {};
  if (!to || !String(to).includes('@') || !type) {
    res.status(400).json({ error: 'Parâmetros "to" e "type" são obrigatórios.' });
    return;
  }

  const allowedPublicTypes = ['parent_invite', 'verify_email'];
  if (!allowedPublicTypes.includes(type)) {
    res.status(403).json({ error: 'Tipo de e-mail não permitido neste endpoint.' });
    return;
  }

  const safePayload = { ...(payload && typeof payload === 'object' ? payload : {}) };
  delete safePayload.origin;
  let targetTo = String(to).trim().toLowerCase();

  if (type === 'verify_email') {
    safePayload.uid = auth.uid;
    if (auth.email) {
      safePayload.childEmail = String(auth.email).trim().toLowerCase();
    }
    try {
      const userDoc = await firestoreAdminGet(`users/${encodeURIComponent(auth.uid)}`);
      const fields = userDoc?.fields || null;
      if (fields) {
        const storedParentEmail = String(fields.parentEmail?.stringValue || '').trim().toLowerCase();
        const storedIsMinor = Boolean(fields.isMinor?.booleanValue === true || storedParentEmail);
        if (storedIsMinor && storedParentEmail) {
          safePayload.isMinor = true;
          safePayload.parentEmail = storedParentEmail;
          targetTo = storedParentEmail;
        } else if (auth.email) {
          safePayload.isMinor = false;
          delete safePayload.parentEmail;
          targetTo = String(auth.email).trim().toLowerCase();
        }
      }
    } catch (lookupErr) {
      console.warn('[send-email] Falha ao validar perfil no Firestore:', lookupErr?.message || lookupErr);
    }
  }

  try {
    const result = await sendResendEmail({
      to: targetTo,
      type,
      payload: safePayload
    });
    if (!result.ok) {
      res.status(result.skipped ? 503 : 502).json({ success: false, error: result.error });
      return;
    }
    res.status(200).json({ success: true, id: result.id, provider: result.provider });
  } catch (err) {
    res.status(500).json({ success: false, error: err?.message || 'Erro interno ao enviar e-mail.' });
  }
}
