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
 *  - APP_URL (ex: https://kids-learn-code.vercel.app)
 */

import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import {
  verifyFirebaseIdToken,
  checkRateLimit,
  getClientIp,
  getRequiredSecret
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
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f8f8f0; padding: 36px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 560px; background-color: #fdfbf7; border: 3.5px solid #7a583e; border-radius: 28px; overflow: hidden; box-shadow: 0 14px 35px rgba(80, 50, 20, 0.14);">
          <tr>
            <td align="center" style="background-color: #19c8b9; background: linear-gradient(180deg, #19c8b9 0%, #0f8e83 100%); padding: 24px 20px; border-bottom: 3.5px solid #7a583e;">
              <h1 style="margin: 0; font-size: 26px; font-weight: 800; color: #ffffff; letter-spacing: 0.8px; text-shadow: 0 2px 4px rgba(0, 0, 0, 0.22);">
                Kids Learn Code
              </h1>
              <p style="margin: 4px 0 0 0; font-size: 14px; font-weight: 700; color: #e6f9f6; letter-spacing: 0.4px;">
                ${escapeHtml(headerSubtitle)}
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding: 32px 28px;">
              <h2 style="margin: 0 0 16px 0; font-size: 20px; font-weight: 800; color: #794f27;">
                ${escapeHtml(heading)}
              </h2>
              ${bodyHtml}
              <p style="margin: 24px 0 0 0; font-size: 12px; color: #8a7b66; line-height: 1.5;">
                ${escapeHtml(footerNote || 'Se você não solicitou esta ação no Kids Learn Code, pode desconsiderar esta mensagem com segurança.')}
              </p>
            </td>
          </tr>
          <tr>
            <td align="center" style="background-color: #f7f3df; padding: 16px 20px; border-top: 2px solid #c4b89e;">
              <p style="margin: 0; font-size: 12px; font-weight: 700; color: #725d42;">
                Kids Learn Code &bull; Plataforma Educacional de Programação em Jogos 2D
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
  const appOrigin = String(payload.origin || process.env.APP_URL || 'https://kids-learn-code.vercel.app').replace(/\/+$/, '');

  if (type === 'verify_email') {
    const isMinor = Boolean(payload.isMinor);
    const childName = escapeHtml(payload.childName || 'Aventureiro(a)');
    const childEmail = escapeHtml(payload.childEmail || '');
    const verifyUrl = escapeHtml(payload.verifyUrl || appOrigin);
    const portalUrl = escapeHtml(payload.portalUrl || `${appOrigin}/parent-portal.html`);

    if (isMinor) {
      return {
        subject: `Autorização de Acesso — ${payload.childName || 'Menor de Idade'} no Kids Learn Code (ECA)`,
        html: buildAnimalIslandWrapper({
          pageTitle: 'Kids Learn Code - Autorização do Responsável Legal',
          headerSubtitle: 'Autorização de Acesso de Menor de Idade',
          heading: 'Olá, Pai, Mãe ou Responsável Legal!',
          bodyHtml: `
            <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.6; color: #725d42; font-weight: 600;">
              Um cadastro foi iniciado para <strong>${childName}</strong> (${childEmail}) jogar o <strong>Kids Learn Code</strong>, uma plataforma lúdica e segura desenvolvida para ensinar lógica e programação de computadores através de aventuras na <strong>Ilha Lua</strong>.
            </p>
            <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 1.6; color: #725d42; font-weight: 600;">
              Em cumprimento ao <strong>Estatuto da Criança e do Adolescente (ECA - Lei Federal 8.069/90)</strong> e à <strong>LGPD</strong>, clique no botão abaixo para confirmar seu e-mail e realizar a verificação segura de responsável (conferência privada de documento + reconhecimento facial):
            </p>
            <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin: 28px auto;">
              <tr>
                <td align="center" style="border-radius: 50px; background-color: #19c8b9; box-shadow: 0 4px 0 0 #0f8e83;">
                  <a href="${verifyUrl}" target="_blank" style="display: inline-block; padding: 14px 34px; font-size: 16px; font-weight: 800; color: #ffffff; text-decoration: none; border-radius: 50px; letter-spacing: 0.4px;">
                    Autorizar e Verificar Identidade
                  </a>
                </td>
              </tr>
            </table>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f7f3df; border: 2px solid #c4b89e; border-radius: 16px; margin-top: 20px;">
              <tr>
                <td style="padding: 14px 18px;">
                  <p style="margin: 0 0 8px 0; font-size: 13px; line-height: 1.5; color: #794f27; font-weight: 700;">
                    <strong>Privacidade Garantida:</strong> A foto do documento e o reconhecimento facial acontecem 100% no seu navegador e nunca são armazenados em nossos servidores.
                  </p>
                  <p style="margin: 0; font-size: 13px;">
                    <a href="${portalUrl}" target="_blank" style="color: #0f8e83; font-weight: 800; text-decoration: underline;">Ir direto para o Portal dos Pais</a>
                  </p>
                </td>
              </tr>
            </table>
            <p style="margin: 18px 0 0 0; font-size: 12px; color: #8a7b66; word-break: break-all;">
              Este link é válido por 24 horas. Caso o botão não funcione, copie e cole no navegador:<br />
              ${verifyUrl}
            </p>
          `
        }),
        text: [
          'Kids Learn Code — Ilha Lua',
          'Autorização de Acesso de Menor de Idade (ECA - Lei 8.069/90)',
          '',
          'Olá, Pai, Mãe ou Responsável Legal!',
          `Um cadastro foi iniciado para ${payload.childName || 'seu filho(a)'} (${payload.childEmail || ''}) na plataforma educacional Kids Learn Code (Ilha Lua).`,
          '',
          'Para confirmar seu e-mail e concluir a verificação parental (documento + reconhecimento facial), abra o link abaixo (válido por 24 horas):',
          payload.verifyUrl || appOrigin,
          '',
          'Portal dos Pais:',
          payload.portalUrl || `${appOrigin}/parent-portal.html`,
          '',
          'Se você não solicitou este cadastro, pode ignorar este e-mail.'
        ].join('\n')
      };
    }

    return {
      subject: 'Ative seu Passaporte da Ilha Lua — Kids Learn Code',
      html: buildAnimalIslandWrapper({
        pageTitle: 'Kids Learn Code - Confirmação de E-mail',
        headerSubtitle: 'Ilha Lua • Aventura, Construção e Programação',
        heading: 'Bem-vindo(a) à Ilha, Aventureiro(a)!',
        bodyHtml: `
          <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.6; color: #725d42; font-weight: 600;">
            Seu cadastro no jogo <strong>Kids Learn Code</strong> foi recebido com sucesso! Para validar o seu passaporte de morador e liberar seu acesso à <strong>Ilha Lua</strong>, confirme o seu endereço de e-mail clicando no botão abaixo:
          </p>
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin: 28px auto;">
            <tr>
              <td align="center" style="border-radius: 50px; background-color: #19c8b9; box-shadow: 0 4px 0 0 #0f8e83;">
                <a href="${verifyUrl}" target="_blank" style="display: inline-block; padding: 14px 34px; font-size: 16px; font-weight: 800; color: #ffffff; text-decoration: none; border-radius: 50px; letter-spacing: 0.4px;">
                  Confirmar e Entrar no Jogo
                </a>
              </td>
            </tr>
          </table>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f7f3df; border: 2px solid #c4b89e; border-radius: 16px; margin-top: 20px;">
            <tr>
              <td style="padding: 14px 18px;">
                <p style="margin: 0; font-size: 13px; line-height: 1.5; color: #794f27; font-weight: 700;">
                  <strong>Dica da Ilha:</strong> Assim que você confirmar, volte à aba do jogo e toque em "Já confirmei meu e-mail" para começar sua aventura com seus itens, companheiro dragão e missões de código!
                </p>
              </td>
            </tr>
          </table>
          <p style="margin: 18px 0 0 0; font-size: 12px; color: #8a7b66; word-break: break-all;">
            Este link é válido por 24 horas. Caso o botão não funcione, copie e cole no navegador:<br />
            ${verifyUrl}
          </p>
        `
      }),
      text: [
        'Kids Learn Code — Ilha Lua',
        'Ative seu Passaporte da Ilha Lua',
        '',
        'Bem-vindo(a) à Ilha, Aventureiro(a)!',
        'Seu cadastro no Kids Learn Code foi recebido com sucesso. Para confirmar seu e-mail e ativar sua conta, acesse o link abaixo (válido por 24 horas):',
        payload.verifyUrl || appOrigin,
        '',
        'Se você não solicitou a criação desta conta, pode desconsiderar esta mensagem.'
      ].join('\n')
    };
  }

  if (type === 'parent_invite') {
    const childName = escapeHtml(payload.childName || 'seu filho(a)');
    const childEmail = escapeHtml(payload.childEmail || '');
    const portalUrl = escapeHtml(payload.portalUrl || `${appOrigin}/parent-portal.html`);
    return {
      subject: `Portal dos Pais — Acesso de ${payload.childName || 'seu filho(a)'} na Ilha Lua`,
      html: buildAnimalIslandWrapper({
        pageTitle: 'Kids Learn Code - Portal dos Pais',
        headerSubtitle: 'Portal dos Pais • ECA (Lei 8.069/90)',
        heading: 'Autorização Parental Necessária',
        bodyHtml: `
          <p style="margin: 0 0 14px 0; font-size: 15px; line-height: 1.6; color: #725d42; font-weight: 600;">
            Olá! <strong>${childName}</strong> (${childEmail}) criou uma conta na plataforma educativa <strong>Kids Learn Code (Ilha Lua)</strong> e informou seu e-mail como responsável legal.
          </p>
          <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 1.6; color: #725d42; font-weight: 600;">
            Conforme o ECA (Lei 8.069/90), acesse o Portal dos Pais abaixo para concluir a aprovação (documento com foto e reconhecimento facial), acompanhar o progresso pedagógico e configurar o limite diário de uso:
          </p>
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin: 26px auto;">
            <tr>
              <td align="center" style="border-radius: 50px; background-color: #19c8b9; box-shadow: 0 4px 0 0 #0f8e83;">
                <a href="${portalUrl}" target="_blank" style="display: inline-block; padding: 14px 34px; font-size: 16px; font-weight: 800; color: #ffffff; text-decoration: none; border-radius: 50px;">
                  Acessar Portal dos Pais
                </a>
              </td>
            </tr>
          </table>
          <p style="margin: 16px 0 0 0; font-size: 12px; color: #8a7b66; word-break: break-all;">
            Ou copie e cole o link no navegador:<br />${portalUrl}
          </p>
        `
      }),
      text: [
        'Kids Learn Code — Portal dos Pais',
        `Olá! ${payload.childName || 'seu filho(a)'} (${payload.childEmail || ''}) informou seu e-mail como responsável legal.`,
        `Acesse o Portal dos Pais: ${payload.portalUrl || `${appOrigin}/parent-portal.html`}`
      ].join('\n')
    };
  }

  if (type === 'payment_receipt') {
    const amountFormatted = escapeHtml(payload.amountFormatted || 'R$ 29,90');
    const childEmail = escapeHtml(payload.childEmail || '');
    const billingId = escapeHtml(payload.billingId || 'PIX');
    return {
      subject: 'Recibo de Pagamento — Kids Learn Code (Ilha Lua)',
      html: buildAnimalIslandWrapper({
        pageTitle: 'Kids Learn Code - Recibo de Pagamento',
        headerSubtitle: 'Ilha Lua • Confirmação de Pagamento',
        heading: 'Pagamento Confirmado!',
        bodyHtml: `
          <p style="margin: 0 0 14px 0; font-size: 15px; line-height: 1.6; color: #725d42; font-weight: 600;">
            Recebemos a confirmação do seu pagamento via <strong>Pix (AbacatePay)</strong>.
          </p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f7f3df; border: 2px solid #c4b89e; border-radius: 16px; margin: 18px 0;">
            <tr>
              <td style="padding: 16px 18px; font-size: 14px; color: #794f27; line-height: 1.6;">
                <p style="margin: 4px 0;"><strong>Conta liberada:</strong> ${childEmail}</p>
                <p style="margin: 4px 0;"><strong>Valor pago:</strong> ${amountFormatted}</p>
                <p style="margin: 4px 0;"><strong>Referência:</strong> ${billingId}</p>
              </td>
            </tr>
          </table>
          <p style="margin: 0; font-size: 15px; line-height: 1.6; color: #725d42; font-weight: 600;">
            O acesso completo à Ilha Lua já está ativo!
          </p>
        `
      }),
      text: `Pagamento confirmado no Kids Learn Code.\nConta: ${payload.childEmail || ''}\nValor: ${payload.amountFormatted || 'R$ 29,90'}\nReferência: ${payload.billingId || 'PIX'}`
    };
  }

  if (type === 'child_authorized') {
    const gameUrl = escapeHtml(payload.gameUrl || appOrigin);
    return {
      subject: 'Seu Passaporte da Ilha Lua foi Autorizado!',
      html: buildAnimalIslandWrapper({
        pageTitle: 'Kids Learn Code - Passaporte Autorizado',
        headerSubtitle: 'Ilha Lua • Aventura, Construção e Programação',
        heading: `Tudo pronto, ${payload.childName || 'Aventureiro'}!`,
        bodyHtml: `
          <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.6; color: #725d42; font-weight: 600;">
            Sua conta na <strong>Ilha Lua (Kids Learn Code)</strong> foi autorizada e ativada! Agora você já pode entrar na ilha, explorar e completar os desafios de programação.
          </p>
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin: 26px auto;">
            <tr>
              <td align="center" style="border-radius: 50px; background-color: #19c8b9; box-shadow: 0 4px 0 0 #0f8e83;">
                <a href="${gameUrl}" target="_blank" style="display: inline-block; padding: 14px 34px; font-size: 16px; font-weight: 800; color: #ffffff; text-decoration: none; border-radius: 50px;">
                  Entrar na Ilha Lua
                </a>
              </td>
            </tr>
          </table>
        `
      }),
      text: `Tudo pronto, ${payload.childName || 'Aventureiro'}! Sua conta no Kids Learn Code foi autorizada. Acesse: ${payload.gameUrl || appOrigin}`
    };
  }

  return null;
}

function parseFromHeader(rawFrom) {
  const str = String(rawFrom || '').trim();
  const match = str.match(/^(.*)<([^>]+)>$/);
  if (match) {
    return { name: match[1].trim().replace(/^"|"$/g, '') || 'Kids Learn Code', email: match[2].trim() };
  }
  return { name: 'Kids Learn Code', email: str };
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
    process.env.BREVO_FROM_EMAIL || process.env.SMTP_FROM || process.env.SMTP_USER || 'Kids Learn Code <no-reply@kidslearncode.com.br>'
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
  const from = (process.env.SMTP_FROM || `Kids Learn Code <${user}>`).trim();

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
  const appOrigin = String(payload?.origin || process.env.APP_URL || 'https://kids-learn-code.vercel.app').replace(/\/+$/, '');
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
  if (type === 'verify_email') {
    safePayload.uid = auth.uid;
    if (!safePayload.childEmail && auth.email) {
      safePayload.childEmail = auth.email;
    }
  }

  try {
    const result = await sendResendEmail({
      to: String(to).trim().toLowerCase(),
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
