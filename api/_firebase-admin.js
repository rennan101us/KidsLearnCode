/**
 * Helper server-side compartilhado para autenticação Firebase Admin (Service Account OAuth2),
 * verificação criptográfica de Firebase ID Tokens (RS256 via chaves públicas X.509 do Google)
 * e rate-limiting leve para Vercel Serverless Functions.
 *
 * Prefixo "_" impede exposição como rota serverless pública na Vercel.
 *
 * Variáveis de ambiente suportadas (Vercel):
 *  - FIREBASE_PROJECT_ID (default: 'kidslearncode-f3a53')
 *  - FIREBASE_SERVICE_ACCOUNT_JSON (JSON da Service Account, puro ou em base64)
 *    OU
 *  - FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const FIREBASE_PROJECT_ID = (process.env.FIREBASE_PROJECT_ID || 'kidslearncode-f3a53').trim();

const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_X509_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
const FIRESTORE_SCOPE = 'https://www.googleapis.com/auth/datastore';
const IDENTITY_TOOLKIT_SCOPE = 'https://www.googleapis.com/auth/identitytoolkit';

let cachedAccessToken = null;
let cachedAccessTokenExpMs = 0;

let cachedAuthAccessToken = null;
let cachedAuthAccessTokenExpMs = 0;

let cachedCerts = null;
let cachedCertsExpMs = 0;

const rateLimitStore = new Map();

export function isProductionRuntime() {
  return process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production';
}

export function getRequiredSecret(envNames = [], label = 'SECRET') {
  for (const name of envNames) {
    const val = (process.env[name] || '').trim();
    if (val) return val;
  }
  if (isProductionRuntime()) {
    throw new Error(
      `Variável de segurança obrigatória ausente em produção (${label}: configure ${envNames.join(' ou ')}).`
    );
  }
  return `dev-only-insecure-${label.toLowerCase()}`;
}

function base64UrlEncode(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf8');
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function loadServiceAccountCredentials() {
  const rawJson = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
  if (rawJson) {
    let parsed = null;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      const decoded = Buffer.from(rawJson, 'base64').toString('utf8');
      parsed = JSON.parse(decoded);
    }
    if (parsed?.client_email && parsed?.private_key) {
      return {
        clientEmail: String(parsed.client_email).trim(),
        privateKey: String(parsed.private_key).replace(/\\n/g, '\n'),
        projectId: String(parsed.project_id || FIREBASE_PROJECT_ID).trim()
      };
    }
  }

  const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL || '').trim();
  const privateKeyRaw = (process.env.FIREBASE_PRIVATE_KEY || '').trim();
  if (clientEmail && privateKeyRaw) {
    return {
      clientEmail,
      privateKey: privateKeyRaw.replace(/\\n/g, '\n'),
      projectId: FIREBASE_PROJECT_ID
    };
  }

  // Fallback apenas para desenvolvimento local (nunca usado na Vercel produção)
  if (!isProductionRuntime()) {
    const localKeyPath = path.resolve(process.cwd(), 'serviceAccountKey.json');
    if (fs.existsSync(localKeyPath)) {
      const parsed = JSON.parse(fs.readFileSync(localKeyPath, 'utf8'));
      if (parsed?.client_email && parsed?.private_key) {
        return {
          clientEmail: String(parsed.client_email).trim(),
          privateKey: String(parsed.private_key).replace(/\\n/g, '\n'),
          projectId: String(parsed.project_id || FIREBASE_PROJECT_ID).trim()
        };
      }
    }
  }

  throw new Error(
    'Credenciais Firebase Admin ausentes. Configure FIREBASE_SERVICE_ACCOUNT_JSON (ou FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY) nas variáveis de ambiente.'
  );
}

/**
 * Obtém um OAuth2 Access Token da Service Account do Firebase/GCP para chamadas Admin ao Firestore.
 */
export async function getFirestoreAdminAccessToken() {
  const now = Date.now();
  if (cachedAccessToken && now < cachedAccessTokenExpMs - 60_000) {
    return cachedAccessToken;
  }

  const creds = loadServiceAccountCredentials();
  const iat = Math.floor(now / 1000);
  const exp = iat + 3600;

  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claimSet = base64UrlEncode(
    JSON.stringify({
      iss: creds.clientEmail,
      scope: FIRESTORE_SCOPE,
      aud: GOOGLE_TOKEN_URL,
      iat,
      exp
    })
  );

  const signingInput = `${header}.${claimSet}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signingInput);
  signer.end();
  const signature = base64UrlEncode(signer.sign(creds.privateKey));
  const assertion = `${signingInput}.${signature}`;

  const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion
    })
  });

  const tokenData = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenData?.access_token) {
    throw new Error(
      `Falha ao obter token OAuth2 do Firebase Admin (${tokenRes.status}): ${tokenData?.error_description || tokenData?.error || 'erro desconhecido'}`
    );
  }

  const expiresInSec = Number(tokenData.expires_in || 3600);
  cachedAccessToken = tokenData.access_token;
  cachedAccessTokenExpMs = now + expiresInSec * 1000;
  return cachedAccessToken;
}

/**
 * Obtém um OAuth2 Access Token com escopo identitytoolkit para operações Admin do Firebase Auth.
 */
export async function getFirebaseAuthAdminAccessToken() {
  const now = Date.now();
  if (cachedAuthAccessToken && now < cachedAuthAccessTokenExpMs - 60_000) {
    return cachedAuthAccessToken;
  }

  const creds = loadServiceAccountCredentials();
  const iat = Math.floor(now / 1000);
  const exp = iat + 3600;

  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claimSet = base64UrlEncode(
    JSON.stringify({
      iss: creds.clientEmail,
      scope: IDENTITY_TOOLKIT_SCOPE,
      aud: GOOGLE_TOKEN_URL,
      iat,
      exp
    })
  );

  const signingInput = `${header}.${claimSet}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signingInput);
  signer.end();
  const signature = base64UrlEncode(signer.sign(creds.privateKey));
  const assertion = `${signingInput}.${signature}`;

  const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion
    })
  });

  const tokenData = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenData?.access_token) {
    throw new Error(
      `Falha ao obter token OAuth2 do Firebase Auth Admin (${tokenRes.status}): ${tokenData?.error_description || tokenData?.error || 'erro desconhecido'}`
    );
  }

  const expiresInSec = Number(tokenData.expires_in || 3600);
  cachedAuthAccessToken = tokenData.access_token;
  cachedAuthAccessTokenExpMs = now + expiresInSec * 1000;
  return cachedAuthAccessToken;
}

/**
 * Gera um link oficial de redefinição de senha via Identity Toolkit Admin API sem disparar o e-mail padrão do Firebase.
 * Retorna { oobLink } (pode ser null quando o e-mail não existe e a proteção contra enumeração está ativa).
 */
export async function generateFirebasePasswordResetLink(email, { continueUrl = '' } = {}) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('E-mail inválido para redefinição de senha.');
  }

  const accessToken = await getFirebaseAuthAdminAccessToken();
  const body = {
    requestType: 'PASSWORD_RESET',
    email: cleanEmail,
    returnOobLink: true
  };
  if (continueUrl) {
    body.continueUrl = continueUrl;
  }

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/accounts:sendOobCode`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    }
  );

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const code = String(data?.error?.message || '');
    if (code === 'EMAIL_NOT_FOUND') {
      return { oobLink: null };
    }
    throw new Error(`Falha ao gerar link de redefinição (${res.status}): ${code || 'erro desconhecido'}`);
  }

  return { oobLink: typeof data?.oobLink === 'string' && data.oobLink ? data.oobLink : null };
}

/**
 * Grava/atualiza um documento no Firestore com privilégios de Service Account (bypass seguro das rules).
 */
export async function firestoreAdminPatch(documentPath, fields) {
  const cleanPath = String(documentPath || '').replace(/^\/+/, '');
  if (!cleanPath) throw new Error('documentPath obrigatório para firestoreAdminPatch.');

  const accessToken = await getFirestoreAdminAccessToken();
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(FIREBASE_PROJECT_ID)}/databases/(default)/documents/${cleanPath}`;

  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`
    },
    body: JSON.stringify({ fields })
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Firestore Admin REST error (${res.status}): ${errText.slice(0, 240)}`);
  }

  return res.json().catch(() => ({}));
}

/**
 * Lê um documento no Firestore com privilégios de Service Account. Retorna null se não existir (404).
 */
export async function firestoreAdminGet(documentPath) {
  const cleanPath = String(documentPath || '').replace(/^\/+/, '');
  if (!cleanPath) throw new Error('documentPath obrigatório para firestoreAdminGet.');

  const accessToken = await getFirestoreAdminAccessToken();
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(FIREBASE_PROJECT_ID)}/databases/(default)/documents/${cleanPath}`;

  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${accessToken}`
    }
  });

  if (res.status === 404) return null;
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Firestore Admin GET error (${res.status}): ${errText.slice(0, 240)}`);
  }

  return res.json().catch(() => null);
}

async function fetchGooglePublicCerts() {
  const now = Date.now();
  if (cachedCerts && now < cachedCertsExpMs) {
    return cachedCerts;
  }

  const res = await fetch(GOOGLE_X509_CERTS_URL);
  if (!res.ok) {
    throw new Error(`Falha ao buscar chaves públicas do Firebase Auth (${res.status}).`);
  }

  const certs = await res.json();
  const cacheControl = String(res.headers.get('cache-control') || '');
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Math.max(60, Number(maxAgeMatch[1])) : 3600;

  cachedCerts = certs;
  cachedCertsExpMs = now + maxAgeSec * 1000;
  return certs;
}

/**
 * Valida o Firebase ID Token enviado em `Authorization: Bearer <token>`.
 * Retorna `{ ok: true, uid, email, emailVerified, claims }` ou `{ ok: false, status, error }`.
 */
export async function verifyFirebaseIdToken(req) {
  const authHeader = String(req?.headers?.authorization || req?.headers?.Authorization || '').trim();
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return { ok: false, status: 401, error: 'Autenticação obrigatória (Bearer token ausente).' };
  }

  const token = match[1].trim();
  const parts = token.split('.');
  if (parts.length !== 3) {
    return { ok: false, status: 401, error: 'Token de autenticação malformado.' };
  }

  const [headerB64, payloadB64, sigB64] = parts;
  let header;
  let payload;
  try {
    header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8'));
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    return { ok: false, status: 401, error: 'Token de autenticação ilegível.' };
  }

  if (header?.alg !== 'RS256' || !header?.kid) {
    return { ok: false, status: 401, error: 'Algoritmo ou kid de token inválido.' };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIssuer = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;
  if (payload?.aud !== FIREBASE_PROJECT_ID || payload?.iss !== expectedIssuer) {
    return { ok: false, status: 401, error: 'Token emitido para outro projeto Firebase.' };
  }
  if (!payload?.sub || typeof payload.sub !== 'string' || payload.sub.length > 128) {
    return { ok: false, status: 401, error: 'Token sem identificador de usuário válido.' };
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    return { ok: false, status: 401, error: 'Sessão expirada. Faça login novamente.' };
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) {
    return { ok: false, status: 401, error: 'Timestamp de token inválido.' };
  }

  try {
    const certs = await fetchGooglePublicCerts();
    const certPem = certs?.[header.kid];
    if (!certPem) {
      return { ok: false, status: 401, error: 'Chave pública do token não reconhecida.' };
    }

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();

    const sigBuf = Buffer.from(sigB64, 'base64url');
    const valid = verifier.verify(certPem, sigBuf);
    if (!valid) {
      return { ok: false, status: 401, error: 'Assinatura do token inválida.' };
    }

    return {
      ok: true,
      uid: payload.sub,
      email: typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '',
      emailVerified: Boolean(payload.email_verified),
      claims: payload
    };
  } catch (err) {
    console.error('[firebase-admin] Erro ao verificar ID Token:', err);
    return { ok: false, status: 503, error: 'Falha temporária ao validar autenticação.' };
  }
}

export function getClientIp(req) {
  const xff = String(req?.headers?.['x-forwarded-for'] || '').split(',')[0].trim();
  return xff || String(req?.headers?.['x-real-ip'] || req?.socket?.remoteAddress || 'unknown').trim();
}

/**
 * Rate limiter simples em memória (sliding window por chave).
 */
export function checkRateLimit(key, { max = 10, windowMs = 60_000 } = {}) {
  const now = Date.now();
  const entry = rateLimitStore.get(key);

  if (!entry || now >= entry.resetAt) {
    rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
    if (rateLimitStore.size > 2000) {
      for (const [k, v] of rateLimitStore.entries()) {
        if (now >= v.resetAt) rateLimitStore.delete(k);
      }
    }
    return { allowed: true, remaining: max - 1, retryAfterSec: 0 };
  }

  if (entry.count >= max) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000))
    };
  }

  entry.count += 1;
  return { allowed: true, remaining: Math.max(0, max - entry.count), retryAfterSec: 0 };
}
