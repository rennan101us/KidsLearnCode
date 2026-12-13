/**
 * Vercel Serverless Function: /api/payment-status
 * Confirma o pagamento Pix diretamente na API da AbacatePay quando o usuário retorna do checkout
 * (?payment=success), garantindo ativação imediata no Firestore mesmo antes do webhook chegar.
 */

import {
  recordActivePaymentInFirestore,
  recordFamilyPackInFirestore,
  normalizeFamilyEmails
} from './_payment-store.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const { uid, billingId = '' } = req.body || {};
  if (!uid) {
    res.status(400).json({ paid: false, error: 'Parâmetro uid é obrigatório.' });
    return;
  }

  const apiKey = (process.env.ABACATEPAY_API_KEY || '').trim();
  if (!apiKey) {
    res.status(503).json({ paid: false, error: 'ABACATEPAY_API_KEY não configurada.' });
    return;
  }

  try {
    const listRes = await fetch('https://api.abacatepay.com/v1/billing/list', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json'
      }
    });

    const data = await listRes.json().catch(() => ({}));
    const billings = Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : []);

    const matched = billings.find((b) => {
      const status = String(b?.status || '').toUpperCase();
      if (status !== 'PAID') return false;
      if (billingId && b?.id === billingId) return true;
      if (b?.metadata?.uid === uid) return true;
      const products = Array.isArray(b?.products) ? b.products : [];
      return products.some((p) => p?.externalId === `kidslearncode_${uid}` || p?.externalId === `kidslearncode_family_${uid}`);
    });

    if (!matched) {
      res.status(200).json({ paid: false, status: 'PENDING' });
      return;
    }

    const planType = String(matched?.metadata?.planType || 'individual').toLowerCase();
    const familyEmails = normalizeFamilyEmails(matched?.metadata?.familyEmails || '');
    const recorded = (planType === 'family' && familyEmails.length > 0)
      ? await recordFamilyPackInFirestore({
        buyerUid: uid,
        buyerEmail: matched?.metadata?.email || '',
        familyEmails,
        billingId: matched.id || billingId || 'PIX',
        couponCode: matched?.metadata?.couponCode || '',
        amountCents: matched.amount || matched.paidAmount || 8990
      })
      : await recordActivePaymentInFirestore({
        uid,
        plan: 'pix_abacatepay',
        billingId: matched.id || billingId || 'PIX',
        couponCode: matched?.metadata?.couponCode || '',
        amountCents: matched.amount || matched.paidAmount || 0
      });

    res.status(200).json({
      paid: true,
      billingId: recorded.billingId,
      subscription: recorded
    });
  } catch (err) {
    res.status(500).json({ paid: false, error: err?.message || 'Erro ao consultar pagamento.' });
  }
}
