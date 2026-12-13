/**
 * Vercel Serverless Function: /api/validate-coupon
 * Valida cupons promocionais protegidos em variável de ambiente no Vercel (PROMO_COUPONS).
 * Formatos aceitos em PROMO_COUPONS:
 *  - JSON: {"TESTE100":100,"KIDS50":50}
 *  - Lista: TESTE100:100,KIDS50:50
 * Nunca expõe a lista de cupons ao frontend.
 */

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
    return Math.max(100, Number(process.env.ABACATEPAY_FAMILY_PRICE_CENTS || 8990));
  }
  return Math.max(100, Number(process.env.ABACATEPAY_PRICE_CENTS || 2990));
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
    discountPercent,
    originalPriceCents,
    finalPriceCents,
    isFree: finalPriceCents === 0
  };
}

export default function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const { code, planType = 'individual' } = req.body || {};
  const result = evaluateCoupon(code, planType);

  if (!result.valid) {
    res.status(400).json({ success: false, ...result });
    return;
  }

  res.status(200).json({ success: true, ...result });
}
