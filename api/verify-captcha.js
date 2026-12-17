/**
 * Vercel Serverless Function: /api/verify-captcha
 * - GET:  Retorna a chave pública (TURNSTILE_SITE_KEY) para renderização do widget no cliente.
 * - POST: Valida o token do Cloudflare Turnstile (siteverify) no servidor antes de liberar login/cadastro.
 *
 * Nunca expõe TURNSTILE_SECRET_KEY ao cliente.
 * Em produção (VERCEL_ENV === 'production') opera estritamente em modo fail-closed.
 */

const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const SITEVERIFY_TIMEOUT_MS = 10_000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 30;

export const ALLOWED_ACTIONS = new Set([
  'login',
  'signup',
  'parent_login',
  'parent_signup',
  'admin_login'
]);

const DEFAULT_PRODUCTION_HOSTNAMES = [
  'takuna.com.br',
  'www.takuna.com.br',
  'kids-learn-code.vercel.app'
];

const LOCAL_DEV_HOSTNAMES = ['localhost', '127.0.0.1', 'example.com'];

const rateLimitStore = new Map();

export function resetRateLimitStore() {
  rateLimitStore.clear();
}

export function getClientIp(req) {
  const forwarded = req?.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = req?.headers?.['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }
  return req?.socket?.remoteAddress || 'unknown';
}

export function isRateLimited(ip, now = Date.now()) {
  const key = String(ip || 'unknown');
  const existing = rateLimitStore.get(key);
  if (!existing || now - existing.windowStart >= RATE_LIMIT_WINDOW_MS) {
    rateLimitStore.set(key, { count: 1, windowStart: now });
    // Limpeza oportunista para evitar crescimento ilimitado em memória
    if (rateLimitStore.size > 2000) {
      for (const [k, v] of rateLimitStore.entries()) {
        if (now - v.windowStart >= RATE_LIMIT_WINDOW_MS) {
          rateLimitStore.delete(k);
        }
      }
    }
    return false;
  }
  existing.count += 1;
  return existing.count > RATE_LIMIT_MAX_REQUESTS;
}

export function isProductionEnv(env = process.env) {
  return env.VERCEL_ENV === 'production' || (Boolean(env.VERCEL) && env.VERCEL_ENV !== 'preview' && env.VERCEL_ENV !== 'development');
}

export function getAllowedHostnames(env = process.env) {
  const isProd = isProductionEnv(env);
  const configured = String(env.TURNSTILE_HOSTNAMES || '')
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);

  const hosts = new Set(configured.length > 0 ? configured : DEFAULT_PRODUCTION_HOSTNAMES);

  if (isProd) {
    // Produção NUNCA aceita hostnames locais ou de teste
    for (const localHost of LOCAL_DEV_HOSTNAMES) {
      hosts.delete(localHost);
    }
    return hosts;
  }

  // Preview e desenvolvimento local
  if (env.VERCEL_URL) {
    hosts.add(String(env.VERCEL_URL).trim().toLowerCase());
  }
  for (const localHost of LOCAL_DEV_HOSTNAMES) {
    hosts.add(localHost);
  }
  return hosts;
}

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

export async function verifyTurnstileToken({
  token,
  action,
  remoteIp = '',
  env = process.env,
  fetchImpl = fetch
}) {
  const cleanToken = typeof token === 'string' ? token.trim() : '';
  const cleanAction = typeof action === 'string' ? action.trim() : '';

  if (!cleanToken || cleanToken.length > 2048) {
    return {
      success: false,
      status: 400,
      code: 'missing_token',
      error: 'Confirme que você não é um robô antes de continuar.'
    };
  }

  if (cleanAction && !ALLOWED_ACTIONS.has(cleanAction)) {
    return {
      success: false,
      status: 400,
      code: 'invalid_action',
      error: 'Ação de verificação inválida.'
    };
  }

  const secret = String(env.TURNSTILE_SECRET_KEY || env.TURNSTILE_SECRET || '').trim();
  if (!secret) {
    return {
      success: false,
      status: 503,
      code: 'not_configured',
      error: 'Verificação anti-bot temporariamente indisponível.'
    };
  }

  const allowedHostnames = getAllowedHostnames(env);
  if (allowedHostnames.size === 0) {
    return {
      success: false,
      status: 503,
      code: 'misconfigured_hostnames',
      error: 'Verificação anti-bot temporariamente indisponível.'
    };
  }

  const formParams = new URLSearchParams({
    secret,
    response: cleanToken
  });
  if (remoteIp && remoteIp !== 'unknown') {
    formParams.set('remoteip', remoteIp);
  }

  let result;
  try {
    const response = await fetchImpl(SITEVERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: AbortSignal.timeout(SITEVERIFY_TIMEOUT_MS),
      body: formParams
    });
    if (!response.ok) {
      return {
        success: false,
        status: 403,
        code: 'siteverify_http_error',
        error: 'Não foi possível validar a verificação anti-bot. Tente novamente.'
      };
    }
    result = await response.json();
  } catch (_) {
    return {
      success: false,
      status: 403,
      code: 'siteverify_network_error',
      error: 'Falha ao validar a verificação anti-bot. Tente novamente.'
    };
  }

  if (!result || result.success !== true) {
    return {
      success: false,
      status: 403,
      code: 'verification_failed',
      errorCodes: Array.isArray(result?.['error-codes']) ? result['error-codes'] : [],
      error: 'Verificação anti-bot expirada ou inválida. Complete novamente.'
    };
  }

  const returnedHostname = String(result.hostname || '').trim().toLowerCase();
  if (!returnedHostname || !allowedHostnames.has(returnedHostname)) {
    return {
      success: false,
      status: 403,
      code: 'hostname_mismatch',
      error: 'Verificação anti-bot inválida para este domínio.'
    };
  }

  const isProd = isProductionEnv(env);
  const returnedAction = String(result.action || '').trim();
  if (cleanAction) {
    // Em produção, o action retornado precisa bater exatamente.
    // Em dev com chave dummy da Cloudflare, result.action pode vir vazio.
    const actionMatches = returnedAction === cleanAction || (!isProd && returnedAction === '');
    if (!actionMatches) {
      return {
        success: false,
        status: 403,
        code: 'action_mismatch',
        error: 'Verificação anti-bot inválida para esta ação. Tente novamente.'
      };
    }
  }

  return {
    success: true,
    status: 200,
    hostname: returnedHostname,
    action: returnedAction || cleanAction || null
  };
}

export default async function handler(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'GET') {
    const siteKey = String(process.env.TURNSTILE_SITE_KEY || '').trim();
    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300');
    res.status(200).json({
      enabled: Boolean(siteKey),
      siteKey: siteKey || null
    });
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ success: false, error: 'Method not allowed' });
    return;
  }

  res.setHeader('Cache-Control', 'no-store');

  const clientIp = getClientIp(req);
  if (isRateLimited(clientIp)) {
    res.status(429).json({
      success: false,
      code: 'rate_limited',
      error: 'Muitas tentativas em sequência. Aguarde um minuto e tente novamente.'
    });
    return;
  }

  const body = normalizeBody(req);
  const token = body.token || body['cf-turnstile-response'] || '';
  const action = body.action || '';

  const verification = await verifyTurnstileToken({
    token,
    action,
    remoteIp: clientIp
  });

  if (!verification.success) {
    res.status(verification.status || 403).json({
      success: false,
      code: verification.code,
      error: verification.error
    });
    return;
  }

  res.status(200).json({
    success: true,
    hostname: verification.hostname,
    action: verification.action
  });
}
