/**
 * Vercel Serverless Function: /api/validate-coupon
 * Valida cupons promocionais de duas fontes em cascata:
 *  1. Variável de ambiente PROMO_COUPONS (cupons internos / 100% grátis)
 *     Formatos aceitos: JSON {"TESTE100":100,"KIDS50":50} ou lista TESTE100:100,KIDS50:50
 *  2. API v2 da AbacatePay (GET /v2/coupons/get e /v2/coupons/list) usando ABACATEPAY_API_KEY
 *     Suporta discountKind "PERCENTAGE" (centésimos de %: 1000 = 10%) e "FIXED" (centavos: 1000 = R$ 10,00).
 * Nunca expõe a lista de cupons nem chaves de API ao frontend.
 */

import { checkRateLimit, getClientIp } from './_firebase-admin.js';

const ABACATEPAY_COUPONS_BASE = 'https://api.abacatepay.com/v2/coupons';
const COUPON_CACHE_TTL_MS = 60_000;
const couponCache = new Map();

export function clearAbacatePayCouponCache() {
  couponCache.clear();
}

export function parsePromoCoupons() {
  const raw = (process.env.PROMO_COUPONS || '').trim();
  if (!raw) return {};

  try {
    if (raw.startsWith('{')) {
      const parsed = JSON.parse(raw);
      const normalized = {};
      for (const [k, v] of Object.entries(parsed)) {
        const pct = Math.min(100, Math.max(0, Number(v) || 0));
        if (pct > 0) normalized[String(k).trim().toUpperCase()] = pct;
      }
      return normalized;
    }
  } catch (_) {
    // fallback para lista separada por vírgula
  }

  const map = {};
  for (const pair of raw.split(',')) {
    const [rawCode, rawPct] = pair.split(':');
    const code = String(rawCode || '').trim().toUpperCase();
    const pct = Math.min(100, Math.max(0, Number(rawPct ?? 100) || 0));
    if (code && pct > 0) map[code] = pct;
  }
  return map;
}

export function getBasePriceCents(planType = 'individual') {
  if (String(planType || '').toLowerCase() === 'family') {
    return Math.max(100, Number(process.env.ABACATEPAY_FAMILY_PRICE_CENTS || 4990));
  }
  return Math.max(100, Number(process.env.ABACATEPAY_PRICE_CENTS || 1590));
}

export function evaluateCoupon(codeInput, planType = 'individual') {
  const originalPriceCents = getBasePriceCents(planType);
  const code = String(codeInput || '').trim().toUpperCase();
  if (!code) {
    return {
      valid: false,
      error: 'Informe um código de cupom.',
      originalPriceCents,
      finalPriceCents: originalPriceCents,
      discountPercent: 0,
      isFree: false
    };
  }

  const coupons = parsePromoCoupons();
  const discountPercent = coupons[code];
  if (!discountPercent) {
    return {
      valid: false,
      error: 'Cupom inválido ou expirado.',
      originalPriceCents,
      finalPriceCents: originalPriceCents,
      discountPercent: 0,
      isFree: false
    };
  }

  const finalPriceCents = discountPercent >= 100
    ? 0
    : Math.max(100, Math.round(originalPriceCents * (1 - discountPercent / 100)));

  return {
    valid: true,
    code,
    source: 'env',
    discountKind: 'PERCENTAGE',
    discountPercent,
    originalPriceCents,
    finalPriceCents,
    isFree: finalPriceCents === 0
  };
}

export function evaluateAbacatePayCoupon(coupon, planType = 'individual') {
  const originalPriceCents = getBasePriceCents(planType);
  const invalid = (error = 'Cupom inválido ou expirado.') => ({
    valid: false,
    error,
    originalPriceCents,
    finalPriceCents: originalPriceCents,
    discountPercent: 0,
    isFree: false
  });

  if (!coupon || typeof coupon !== 'object') return invalid();

  const status = String(coupon.status || 'ACTIVE').trim().toUpperCase();
  if (status !== 'ACTIVE') {
    return invalid('Este cupom não está mais ativo.');
  }

  const maxRedeems = coupon.maxRedeems === undefined || coupon.maxRedeems === null
    ? -1
    : Number(coupon.maxRedeems);
  const redeemsCount = Number(coupon.redeemsCount || 0);
  if (Number.isFinite(maxRedeems) && maxRedeems >= 0 && redeemsCount >= maxRedeems) {
    return invalid('Este cupom atingiu o limite máximo de usos.');
  }

  const code = String(coupon.id || coupon.code || '').trim();
  const kind = String(coupon.discountKind || 'PERCENTAGE').trim().toUpperCase();
  const rawDiscount = Number(coupon.discount || 0);

  if (!code || !Number.isFinite(rawDiscount) || rawDiscount <= 0) {
    return invalid();
  }

  if (kind === 'FIXED') {
    const discountCents = Math.round(rawDiscount);
    const computed = originalPriceCents - discountCents;
    const finalPriceCents = computed <= 0 ? 0 : Math.max(100, computed);
    const discountPercent = Math.min(100, Math.max(1, Math.round((discountCents / originalPriceCents) * 100)));
    return {
      valid: true,
      code,
      source: 'abacatepay',
      discountKind: 'FIXED',
      discountCents,
      discountPercent,
      originalPriceCents,
      finalPriceCents,
      isFree: finalPriceCents === 0
    };
  }

  // AbacatePay v2 PERCENTAGE: centésimos de ponto percentual (ex: 1000 = 10%, 10000 = 100%).
  const discountPercent = Math.min(100, Math.max(0, rawDiscount / 100));
  if (discountPercent <= 0) return invalid();

  const finalPriceCents = discountPercent >= 100
    ? 0
    : Math.max(100, Math.round(originalPriceCents * (1 - discountPercent / 100)));

  return {
    valid: true,
    code,
    source: 'abacatepay',
    discountKind: 'PERCENTAGE',
    discountPercent: Math.round(discountPercent * 100) / 100,
    originalPriceCents,
    finalPriceCents,
    isFree: finalPriceCents === 0
  };
}

async function fetchAbacatePayCoupon(code, { apiKey, fetchImpl = fetch }) {
  const cacheKey = code.toUpperCase();
  const cached = couponCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < COUPON_CACHE_TTL_MS) {
    return cached.coupon;
  }

  const headers = {
    Authorization: `Bearer ${apiKey}`,
    Accept: 'application/json'
  };

  // 1. Tenta busca direta por ID (mais rápida)
  try {
    const getRes = await fetchImpl(
      `${ABACATEPAY_COUPONS_BASE}/get?id=${encodeURIComponent(code)}`,
      { method: 'GET', headers, signal: AbortSignal.timeout(8_000) }
    );
    if (getRes.ok) {
      const payload = await getRes.json().catch(() => ({}));
      const found = payload?.data && !Array.isArray(payload.data) ? payload.data : null;
      if (found && (found.id || found.code)) {
        couponCache.set(cacheKey, { ts: Date.now(), coupon: found });
        return found;
      }
    }
  } catch (_) {
    // tenta listagem como fallback
  }

  // 2. Fallback: lista cupons e faz match case-insensitive
  try {
    const listRes = await fetchImpl(
      `${ABACATEPAY_COUPONS_BASE}/list`,
      { method: 'GET', headers, signal: AbortSignal.timeout(8_000) }
    );
    if (listRes.ok) {
      const payload = await listRes.json().catch(() => ({}));
      const list = Array.isArray(payload?.data) ? payload.data : [];
      const found = list.find(
        (c) => String(c?.id || c?.code || '').trim().toUpperCase() === cacheKey
      ) || null;
      couponCache.set(cacheKey, { ts: Date.now(), coupon: found });
      return found;
    }
  } catch (_) {
    // falha de rede -> trata como não encontrado
  }

  return null;
}

export async function evaluateCouponAsync(
  codeInput,
  planType = 'individual',
  { env = process.env, fetchImpl = fetch } = {}
) {
  const cleanCode = String(codeInput || '').trim();
  const localResult = evaluateCoupon(cleanCode, planType);
  if (localResult.valid || !cleanCode) {
    return localResult;
  }

  const apiKey = String(env.ABACATEPAY_API_KEY || '').trim();
  if (!apiKey) {
    return localResult;
  }

  const remoteCoupon = await fetchAbacatePayCoupon(cleanCode.toUpperCase(), {
    apiKey,
    fetchImpl
  });
  if (!remoteCoupon) {
    return localResult;
  }

  return evaluateAbacatePayCoupon(remoteCoupon, planType);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const clientIp = getClientIp(req);
  const rl = checkRateLimit(`validate-coupon:${clientIp}`, { max: 25, windowMs: 60_000 });
  if (!rl.allowed) {
    res.setHeader('Retry-After', String(rl.retryAfterSec));
    res.status(429).json({ success: false, error: 'Muitas tentativas de cupom. Aguarde um minuto.' });
    return;
  }

  const { code, planType = 'individual' } = req.body || {};
  const result = await evaluateCouponAsync(code, planType);

  if (!result.valid) {
    res.status(400).json({ success: false, ...result });
    return;
  }

  res.status(200).json({ success: true, ...result });
}
