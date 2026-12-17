/**
 * Vercel Serverless Function: /api/reset-password
 * Gera o link oficial de redefinição de senha via Firebase Auth Admin (Identity Toolkit)
 * e envia o e-mail autenticado pelo Resend (Takuna <no-reply@takuna.com.br>)
 * com identidade visual Animal Island UI e proteção anti-enumeração.
 */

import {
  generateFirebasePasswordResetLink,
  checkRateLimit,
  getClientIp
} from './_firebase-admin.js';
import { sendResendEmail } from './send-email.js';

const GENERIC_SUCCESS_MESSAGE =
  'Se este e-mail estiver cadastrado, enviamos um link seguro para redefinir sua senha. Verifique sua caixa de entrada.';

function normalizeBody(req) {
  if (!req?.body) return {};
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch (_) {
      return {};
    }
  }
  return req.body;
}

export async function processPasswordResetRequest(
  { email, origin = '' },
  {
    generateLinkImpl = generateFirebasePasswordResetLink,
    sendEmailImpl = sendResendEmail
  } = {}
) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return {
      ok: false,
      status: 400,
      error: 'Informe um e-mail válido.'
    };
  }

  const appOrigin = String(origin || process.env.APP_URL || 'https://takuna.com.br').replace(/\/+$/, '');
  const { oobLink } = await generateLinkImpl(cleanEmail, {
    continueUrl: `${appOrigin}/`
  });

  // Proteção anti-enumeração: se o e-mail não existir, responde sucesso genérico sem enviar e-mail.
  if (!oobLink) {
    return {
      ok: true,
      status: 200,
      sent: false,
      message: GENERIC_SUCCESS_MESSAGE
    };
  }

  // Redireciona o fluxo para a página própria do Takuna (/redefinir-senha?oobCode=...)
  // para evitar o erro 403 PERMISSION_DENIED em kidslearncode-f3a53.firebaseapp.com/__/auth/action
  // causado pela restrição de HTTP Referrer da API Key do Firebase.
  let resetUrl = oobLink;
  try {
    const parsedOob = new URL(oobLink);
    const oobCode = parsedOob.searchParams.get('oobCode');
    if (oobCode) {
      resetUrl = `${appOrigin}/redefinir-senha?oobCode=${encodeURIComponent(oobCode)}`;
    }
  } catch (_) {}

  const sendRes = await sendEmailImpl({
    to: cleanEmail,
    type: 'password_reset',
    payload: {
      resetUrl,
      origin: appOrigin
    }
  });

  if (!sendRes?.ok) {
    return {
      ok: false,
      status: 502,
      error: sendRes?.error || 'Não foi possível enviar o e-mail de redefinição agora. Tente novamente.'
    };
  }

  return {
    ok: true,
    status: 200,
    sent: true,
    provider: sendRes.provider || 'resend',
    message: GENERIC_SUCCESS_MESSAGE
  };
}

export default async function handler(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.status(405).json({ success: false, error: 'Method not allowed' });
    return;
  }

  const clientIp = getClientIp(req);
  const ipRl = checkRateLimit(`reset-password:ip:${clientIp}`, { max: 10, windowMs: 10 * 60_000 });
  if (!ipRl.allowed) {
    res.status(429).json({
      success: false,
      error: 'Muitas solicitações de redefinição. Aguarde alguns minutos e tente novamente.'
    });
    return;
  }

  const body = normalizeBody(req);
  const cleanEmail = String(body.email || '').trim().toLowerCase();
  if (cleanEmail) {
    const emailRl = checkRateLimit(`reset-password:email:${cleanEmail}`, { max: 3, windowMs: 10 * 60_000 });
    if (!emailRl.allowed) {
      res.status(429).json({
        success: false,
        error: 'Já enviamos um link recentemente para este e-mail. Aguarde alguns minutos.'
      });
      return;
    }
  }

  try {
    const result = await processPasswordResetRequest({
      email: cleanEmail,
      origin: process.env.APP_URL || 'https://takuna.com.br'
    });

    if (!result.ok) {
      res.status(result.status || 400).json({
        success: false,
        error: result.error
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: result.message
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Erro interno ao solicitar redefinição de senha.'
    });
  }
}
