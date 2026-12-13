/**
 * Vercel Serverless Function: /api/abacatepay-checkout
 * Cria uma cobrança Pix na AbacatePay usando ABACATEPAY_API_KEY (Vercel Env Var).
 * Suporta cupom de desconto (ou 100% gratuito) validado server-side via PROMO_COUPONS.
 */

import { evaluateCoupon, getBasePriceCents } from './validate-coupon.js';
import { verifyFirebaseIdToken, checkRateLimit } from './_firebase-admin.js';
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
    returnUrl: rawReturnUrl = 'https://kids-learn-code.vercel.app/play',
    completionUrl: rawCompletionUrl = 'https://kids-learn-code.vercel.app/play?payment=success'
  } = req.body || {};

  const uid = auth.uid;
  const email = auth.email || String(bodyEmail || '').trim().toLowerCase();
  const returnUrl = sanitizeRedirectUrl(rawReturnUrl, 'https://kids-learn-code.vercel.app/play');
  const completionUrl = sanitizeRedirectUrl(rawCompletionUrl, 'https://kids-learn-code.vercel.app/play?payment=success');

  if (!uid || !email) {
    res.status(400).json({ success: false, error: 'Dados da conta (uid e email) são obrigatórios.' });
    return;
  }

  const normalizedPlan = String(planType || 'individual').toLowerCase() === 'family' ? 'family' : 'individual';
  const normalizedFamilyEmails = normalizedPlan === 'family' ? normalizeFamilyEmails(familyEmails) : [];

  if (normalizedPlan === 'family' && normalizedFamilyEmails.length === 0) {
    res.status(400).json({
      success: false,
      error: 'Informe pelo menos 1 e-mail válido de filho ou amigo para o Pacote Família.'
    });
    return;
  }

  const basePriceCents = getBasePriceCents(normalizedPlan);
  let finalPriceCents = basePriceCents;
  let appliedCoupon = null;

  if (couponCode && String(couponCode).trim()) {
    const check = evaluateCoupon(couponCode, normalizedPlan);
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

  const apiKey = process.env.ABACATEPAY_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      success: false,
      error: 'ABACATEPAY_API_KEY não configurada nas variáveis de ambiente do Vercel.'
    });
    return;
  }

  const frequency = process.env.ABACATEPAY_FREQUENCY || 'ONE_TIME';
  const productName = normalizedPlan === 'family'
    ? 'Pacote Família (4 Acessos) — Ilha Lua'
    : (process.env.ABACATEPAY_PRODUCT_NAME || 'Passaporte Ilha Lua — KidsLearnCode');
  const productDesc = normalizedPlan === 'family'
    ? (appliedCoupon
      ? `Acesso vitalício para até 4 filhos/amigos (Cupom ${appliedCoupon} aplicado)`
      : 'Acesso vitalício completo à Ilha Lua para até 4 filhos ou amigos')
    : (appliedCoupon
      ? `Acesso completo à Ilha Lua (Cupom ${appliedCoupon} aplicado)`
      : 'Acesso completo à plataforma educativa KidsLearnCode');

  try {
    const response = await fetch('https://api.abacatepay.com/v1/billing/create', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        frequency,
        methods: ['PIX'],
        products: [
          {
            externalId: normalizedPlan === 'family' ? `kidslearncode_family_${uid}` : `kidslearncode_${uid}`,
            name: productName,
            description: productDesc,
            quantity: 1,
            price: finalPriceCents
          }
        ],
        returnUrl,
        completionUrl,
        metadata: {
          uid,
          email: String(email).trim().toLowerCase(),
          parentEmail: parentEmail ? String(parentEmail).trim().toLowerCase() : '',
          name: String(name).trim().slice(0, 60),
          couponCode: appliedCoupon || '',
          planType: normalizedPlan,
          familyEmails: normalizedFamilyEmails.join(',')
        }
      })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok || data?.error) {
      res.status(502).json({
        success: false,
        error: data?.error || data?.message || 'Erro ao gerar cobrança Pix na AbacatePay.'
      });
      return;
    }

    const billing = data?.data || data;
    res.status(200).json({
      success: true,
      isFree: false,
      billingId: billing?.id || null,
      url: billing?.url || null,
      amountCents: finalPriceCents,
      couponCode: appliedCoupon
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Erro de conexão com a AbacatePay.'
    });
  }
}
