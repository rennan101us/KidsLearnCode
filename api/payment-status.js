/**
 * Vercel Serverless Function: /api/payment-status
 * Confirma a assinatura/pagamento Pix diretamente na API v2 da AbacatePay quando o usuário retorna
 * do checkout (?payment=success ou ?payment=family_success), garantindo ativação imediata no Firestore.
 */

import { verifyFirebaseIdToken, checkRateLimit } from './_firebase-admin.js';
import {
  recordActivePaymentInFirestore,
  recordFamilyPackInFirestore,
  normalizeFamilyEmails
} from './_payment-store.js';

function isFamilyCheckout(checkout) {
  const metaPlan = String(checkout?.metadata?.planType || '').toLowerCase();
  if (metaPlan === 'family') return true;
  const familyProductId = (process.env.ABACATEPAY_PRODUCT_ID_FAMILY || '').trim();
  if (!familyProductId) return false;
  const items = Array.isArray(checkout?.items)
    ? checkout.items
    : (Array.isArray(checkout?.products) ? checkout.products : []);
  return items.some((item) => item?.id === familyProductId || item?.productId === familyProductId);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const auth = await verifyFirebaseIdToken(req);
  if (!auth.ok) {
    res.status(auth.status).json({ paid: false, error: auth.error });
    return;
  }

  const rl = checkRateLimit(`payment-status:${auth.uid}`, { max: 20, windowMs: 5 * 60_000 });
  if (!rl.allowed) {
    res.setHeader('Retry-After', String(rl.retryAfterSec));
    res.status(429).json({ paid: false, error: 'Muitas consultas seguidas. Aguarde um instante.' });
    return;
  }

  const { billingId = '' } = req.body || {};
  const cleanBillingId = String(billingId || '').trim();
  const uid = auth.uid;
  const userEmail = String(auth.email || '').trim().toLowerCase();

  const apiKey = (process.env.ABACATEPAY_API_KEY || '').trim();
  if (!apiKey) {
    res.status(503).json({ paid: false, error: 'ABACATEPAY_API_KEY não configurada.' });
    return;
  }

  const headers = {
    Authorization: `Bearer ${apiKey}`,
    Accept: 'application/json'
  };

  try {
    let matched = null;
    const isPaidStatus = (st) => st === 'PAID' || st === 'ACTIVE';
    const ownsCandidate = (c) => Boolean(
      (c?.metadata?.uid && c.metadata.uid === uid) ||
      (userEmail && String(c?.metadata?.email || '').toLowerCase() === userEmail) ||
      (userEmail && String(c?.customer?.email || '').toLowerCase() === userEmail)
    );

    // 1. Consulta direta pelo ID da assinatura ou checkout na API v2
    if (cleanBillingId) {
      for (const getUrl of [
        `https://api.abacatepay.com/v2/subscriptions/get?id=${encodeURIComponent(cleanBillingId)}`,
        `https://api.abacatepay.com/v2/checkouts/get?id=${encodeURIComponent(cleanBillingId)}`
      ]) {
        const getRes = await fetch(getUrl, { method: 'GET', headers }).catch(() => null);
        if (getRes?.ok) {
          const getData = await getRes.json().catch(() => ({}));
          const candidate = getData?.data || getData;
          const candidateStatus = String(candidate?.status || '').toUpperCase();
          if (isPaidStatus(candidateStatus) && ownsCandidate(candidate)) {
            matched = candidate;
            break;
          }
        }
      }
    }

    // 2. Fallback: lista assinaturas ativas/pagas e depois checkouts pagos (exigindo propriedade)
    if (!matched) {
      for (const listUrl of [
        'https://api.abacatepay.com/v2/subscriptions/list?limit=50',
        'https://api.abacatepay.com/v2/checkouts/list?status=PAID&limit=50'
      ]) {
        const listRes = await fetch(listUrl, { method: 'GET', headers }).catch(() => null);
        if (!listRes?.ok) continue;
        const listData = await listRes.json().catch(() => ({}));
        const entries = Array.isArray(listData?.data)
          ? listData.data
          : (Array.isArray(listData) ? listData : []);

        matched = entries.find((c) => {
          const status = String(c?.status || '').toUpperCase();
          if (!isPaidStatus(status)) return false;
          if (!ownsCandidate(c)) return false;
          if (cleanBillingId && c?.id === cleanBillingId) return true;
          return true;
        }) || null;
        if (matched) break;
      }
    }

    if (!matched) {
      res.status(200).json({ paid: false, status: 'PENDING' });
      return;
    }

    const familyPack = isFamilyCheckout(matched);
    const familyEmails = normalizeFamilyEmails(matched?.metadata?.familyEmails || '');
    const resolvedBillingId = matched.id || cleanBillingId || 'PIX';
    const resolvedAmountCents = Number(
      matched.paidAmount ?? matched.amount ?? matched.total ?? (familyPack ? 4990 : 1590)
    );

    const recorded = (familyPack && familyEmails.length > 0)
      ? await recordFamilyPackInFirestore({
        buyerUid: uid,
        buyerEmail: matched?.metadata?.email || userEmail,
        familyEmails,
        billingId: resolvedBillingId,
        couponCode: matched?.metadata?.couponCode || '',
        amountCents: resolvedAmountCents
      })
      : await recordActivePaymentInFirestore({
        uid,
        plan: familyPack ? 'family_pack_pix' : 'pix_abacatepay',
        billingId: resolvedBillingId,
        couponCode: matched?.metadata?.couponCode || '',
        amountCents: resolvedAmountCents
      });

    res.status(200).json({
      paid: true,
      planType: familyPack ? 'family' : 'individual',
      billingId: recorded.billingId,
      subscription: recorded
    });
  } catch (err) {
    res.status(500).json({ paid: false, error: err?.message || 'Erro ao consultar pagamento.' });
  }
}
