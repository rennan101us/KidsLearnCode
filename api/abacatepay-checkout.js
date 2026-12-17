/**
 * Vercel Serverless Function: /api/abacatepay-checkout
 * Cria um checkout de assinatura mensal via Pix na AbacatePay API v2 (/v2/subscriptions/create)
 * usando ABACATEPAY_API_KEY (Vercel Env Var).
 * Suporta cupom de desconto (ou 100% gratuito) validado server-side via PROMO_COUPONS / AbacatePay.
 */

import { evaluateCouponAsync, getBasePriceCents } from './validate-coupon.js';
import { verifyFirebaseIdToken, checkRateLimit, firestoreAdminGet } from './_firebase-admin.js';
import {
  recordActivePaymentInFirestore,
  recordFamilyPackInFirestore,
  normalizeFamilyEmails
} from './_payment-store.js';

function sanitizeRedirectUrl(rawUrl, fallbackUrl) {
  try {
    const parsed = new URL(String(rawUrl || ''));
    if (parsed.protocol === 'https:' || (parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'))) {
      return parsed.toString();
    }
  } catch {}
  return fallbackUrl;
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

  const rl = checkRateLimit(`checkout:${auth.uid}`, { max: 10, windowMs: 10 * 60_000 });
  if (!rl.allowed) {
    res.setHeader('Retry-After', String(rl.retryAfterSec));
    res.status(429).json({ success: false, error: 'Muitas tentativas de checkout. Aguarde alguns minutos.' });
    return;
  }

  const {
    email: bodyEmail,
    name = 'Aventureiro',
    parentEmail = null,
    couponCode = '',
    planType = 'individual',
    familyEmails = [],
    targetChildUid = '',
    returnUrl: rawReturnUrl = 'https://takuna.com.br/play',
    completionUrl: rawCompletionUrl = 'https://takuna.com.br/play?payment=success'
  } = req.body || {};

  let uid = auth.uid;
  let email = auth.email || String(bodyEmail || '').trim().toLowerCase();
  let effectiveParentEmail = parentEmail ? String(parentEmail).trim().toLowerCase() : null;
  const returnUrl = sanitizeRedirectUrl(rawReturnUrl, 'https://takuna.com.br/play');
  const completionUrl = sanitizeRedirectUrl(rawCompletionUrl, 'https://takuna.com.br/play?payment=success');

  const cleanTargetChildUid = String(targetChildUid || '').trim();
  if (cleanTargetChildUid && cleanTargetChildUid !== auth.uid) {
    const childDoc = await firestoreAdminGet(`users/${encodeURIComponent(cleanTargetChildUid)}`).catch(() => null);
    const childParentEmail = String(childDoc?.fields?.parentEmail?.stringValue || '').trim().toLowerCase();
    const authEmailLower = String(auth.email || '').trim().toLowerCase();
    if (!childDoc || !authEmailLower || childParentEmail !== authEmailLower) {
      res.status(403).json({ success: false, error: 'Você não tem permissão para renovar a assinatura desta conta.' });
      return;
    }
    uid = cleanTargetChildUid;
    email = String(childDoc?.fields?.email?.stringValue || bodyEmail || '').trim().toLowerCase() || authEmailLower;
    effectiveParentEmail = authEmailLower;
  }

  if (!uid || !email) {
    res.status(400).json({ success: false, error: 'Dados da conta (uid e email) são obrigatórios.' });
    return;
  }

  const normalizedPlan = String(planType || 'individual').toLowerCase() === 'family' ? 'family' : 'individual';
  const normalizedFamilyEmails = normalizedPlan === 'family' ? normalizeFamilyEmails(familyEmails) : [];

  if (normalizedPlan === 'family' && normalizedFamilyEmails.length === 0) {
    res.status(400).json({
      success: false,
      error: 'Informe pelo menos 1 e-mail válido de filho ou amigo para a Assinatura Família.'
    });
    return;
  }

  const basePriceCents = getBasePriceCents(normalizedPlan);
  let finalPriceCents = basePriceCents;
  let appliedCoupon = null;

  if (couponCode && String(couponCode).trim()) {
    const check = await evaluateCouponAsync(couponCode, normalizedPlan);
    if (!check.valid) {
      res.status(400).json({ success: false, error: check.error });
      return;
    }
    finalPriceCents = check.finalPriceCents;
    appliedCoupon = check.code;

    if (check.isFree) {
      try {
        if (normalizedPlan === 'family') {
          await recordFamilyPackInFirestore({
            buyerUid: uid,
            buyerEmail: email,
            familyEmails: normalizedFamilyEmails,
            billingId: `COUPON_FAMILY_${appliedCoupon}`,
            couponCode: appliedCoupon,
            amountCents: 0
          });
        } else {
          await recordActivePaymentInFirestore({
            uid,
            plan: 'coupon',
            billingId: `COUPON_${appliedCoupon}`,
            couponCode: appliedCoupon,
            amountCents: 0
          });
        }
      } catch (err) {
        res.status(502).json({
          success: false,
          error: err?.message || 'Não foi possível ativar o cupom no servidor.'
        });
        return;
      }
      res.status(200).json({
        success: true,
        isFree: true,
        planType: normalizedPlan,
        familyEmails: normalizedFamilyEmails,
        couponCode: appliedCoupon,
        discountPercent: check.discountPercent,
        amountCents: 0
      });
      return;
    }
  }

  const apiKey = (process.env.ABACATEPAY_API_KEY || '').trim();
  if (!apiKey) {
    res.status(503).json({
      success: false,
      error: 'ABACATEPAY_API_KEY não configurada nas variáveis de ambiente da Vercel.'
    });
    return;
  }

  const productId = (
    normalizedPlan === 'family'
      ? process.env.ABACATEPAY_PRODUCT_ID_FAMILY
      : process.env.ABACATEPAY_PRODUCT_ID_INDIVIDUAL
   || '').trim();

  if (!productId) {
    res.status(503).json({
      success: false,
      error: normalizedPlan === 'family'
        ? 'ABACATEPAY_PRODUCT_ID_FAMILY não configurada nas variáveis de ambiente da Vercel.'
        : 'ABACATEPAY_PRODUCT_ID_INDIVIDUAL não configurada nas variáveis de ambiente da Vercel.'
    });
    return;
  }

  const checkoutPayload = {
    items: [
      {
        id: productId,
        quantity: 1
      }
    ],
    methods: ['PIX'],
    returnUrl,
    completionUrl,
    metadata: {
      uid,
      email: String(email).trim().toLowerCase(),
      parentEmail: effectiveParentEmail ? String(effectiveParentEmail).trim().toLowerCase() : '',
      name: String(name).trim().slice(0, 60),
      couponCode: appliedCoupon || '',
      planType: normalizedPlan,
      familyEmails: normalizedFamilyEmails.join(',')
    }
  };

  const defaultCheckoutCoupons = String(process.env.ABACATEPAY_CHECKOUT_COUPONS || '')
    .split(',')
    .map((c) => c.trim().toUpperCase())
    .filter(Boolean);

  const checkoutCoupons = Array.from(
    new Set([...defaultCheckoutCoupons, ...(appliedCoupon ? [appliedCoupon] : [])])
  );

  if (checkoutCoupons.length > 0) {
    checkoutPayload.coupons = checkoutCoupons;
  }

  try {
    const response = await fetch('https://api.abacatepay.com/v2/subscriptions/create', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify(checkoutPayload)
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok || data?.error || data?.success === false) {
      const apiErrMsg = typeof data?.error === 'string'
        ? data.error
        : (data?.error?.message || data?.message || 'Erro ao gerar assinatura Pix na AbacatePay.');
      res.status(502).json({
        success: false,
        error: apiErrMsg
      });
      return;
    }

    const checkout = data?.data || data;
    res.status(200).json({
      success: true,
      isFree: false,
      billingId: checkout?.id || null,
      url: checkout?.url || null,
      amountCents: Number(checkout?.amount || finalPriceCents),
      couponCode: appliedCoupon
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Erro de conexão com a AbacatePay.'
    });
  }
}
