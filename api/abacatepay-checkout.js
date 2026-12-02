/**
 * Vercel Serverless Function: /api/abacatepay-checkout
 * Cria uma cobrança Pix na AbacatePay usando ABACATEPAY_API_KEY (Vercel Env Var).
 * Suporta cupom de desconto (ou 100% gratuito) validado server-side via PROMO_COUPONS.
 */

import { evaluateCoupon } from './validate-coupon.js';
import { recordActivePaymentInFirestore } from './_payment-store.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const {
    uid,
    email,
    name = 'Aventureiro',
    parentEmail = null,
    couponCode = '',
    returnUrl = 'https://kids-learn-code.vercel.app/play',
    completionUrl = 'https://kids-learn-code.vercel.app/play?payment=success'
  } = req.body || {};

  if (!uid || !email) {
    res.status(400).json({ success: false, error: 'Dados da conta (uid e email) são obrigatórios.' });
    return;
  }

  const basePriceCents = Math.max(100, Number(process.env.ABACATEPAY_PRICE_CENTS || 2990));
  let finalPriceCents = basePriceCents;
  let appliedCoupon = null;

  if (couponCode && String(couponCode).trim()) {
    const check = evaluateCoupon(couponCode);
    if (!check.valid) {
      res.status(400).json({ success: false, error: check.error });
      return;
    }
    finalPriceCents = check.finalPriceCents;
    appliedCoupon = check.code;

    if (check.isFree) {
      try {
        await recordActivePaymentInFirestore({
          uid,
          plan: 'coupon',
          billingId: `COUPON_${appliedCoupon}`,
          couponCode: appliedCoupon,
          amountCents: 0
        });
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
  const productName = process.env.ABACATEPAY_PRODUCT_NAME || 'Passaporte Ilha Lua — KidsLearnCode';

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
            externalId: `kidslearncode_${uid}`,
            name: productName,
            description: appliedCoupon
              ? `Acesso completo à Ilha Lua (Cupom ${appliedCoupon} aplicado)`
              : 'Acesso completo à plataforma educativa KidsLearnCode',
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
          couponCode: appliedCoupon || ''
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
