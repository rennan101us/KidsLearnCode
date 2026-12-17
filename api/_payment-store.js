/**
 * Helper server-side para registrar ativações de pagamento/cupom na coleção Firestore /payments/{uid}.
 * Prefixo "_" impede exposição como rota serverless na Vercel.
 */

import crypto from 'node:crypto';
import { firestoreAdminGet, firestoreAdminPatch, getRequiredSecret } from './_firebase-admin.js';

export async function isBillingAlreadyRecorded(uid, billingId) {
  if (!uid || !billingId) return false;
  try {
    const doc = await firestoreAdminGet(`payments/${encodeURIComponent(uid)}`);
    if (!doc?.fields) return false;
    const status = doc.fields.status?.stringValue || '';
    const existingBillingId = doc.fields.billingId?.stringValue || '';
    return status === 'active' && existingBillingId === String(billingId);
  } catch {
    return false;
  }
}

function getPaymentSecret() {
  return getRequiredSecret(
    ['ABACATEPAY_WEBHOOK_SECRET', 'ABACATEPAY_API_KEY', 'EMAIL_VERIFY_SECRET', 'RESEND_API_KEY'],
    'PAYMENT_HMAC_SECRET'
  );
}

export async function recordActivePaymentInFirestore({
  uid,
  plan = 'pix_abacatepay',
  billingId = '',
  couponCode = '',
  amountCents = 0
}) {
  if (!uid) throw new Error('uid obrigatório para registrar pagamento.');

  const activatedAt = new Date().toISOString();
  const paymentSig = crypto
    .createHmac('sha256', getPaymentSecret())
    .update(`${uid}:${plan}:${billingId}:${couponCode}:${activatedAt}`)
    .digest('hex');

  const fields = {
    uid: { stringValue: String(uid) },
    status: { stringValue: 'active' },
    plan: { stringValue: String(plan) },
    billingId: { stringValue: String(billingId || '') },
    couponCode: { stringValue: String(couponCode || '') },
    amountCents: { integerValue: String(Math.max(0, Math.round(Number(amountCents || 0)))) },
    activatedAt: { stringValue: activatedAt },
    paymentSig: { stringValue: paymentSig }
  };

  await firestoreAdminPatch(`payments/${encodeURIComponent(uid)}`, fields);

  return { status: 'active', plan, billingId, couponCode, activatedAt };
}

export function hashEmailForGrant(email) {
  const clean = String(email || '').trim().toLowerCase();
  return crypto.createHash('sha256').update(clean).digest('hex');
}

export function normalizeFamilyEmails(rawList) {
  const arr = Array.isArray(rawList)
    ? rawList
    : String(rawList || '').split(/[,;\n]+/);
  const seen = new Set();
  const valid = [];
  for (const item of arr) {
    const clean = String(item || '').trim().toLowerCase();
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) continue;
    if (seen.has(clean)) continue;
    seen.add(clean);
    valid.push(clean);
    if (valid.length >= 4) break;
  }
  return valid;
}

export async function recordFamilyPackInFirestore({
  buyerUid = '',
  buyerEmail = '',
  familyEmails = [],
  billingId = '',
  couponCode = '',
  amountCents = 8990
}) {
  const cleanEmails = normalizeFamilyEmails(familyEmails);
  const activatedAt = new Date().toISOString();

  if (buyerUid) {
    await recordActivePaymentInFirestore({
      uid: buyerUid,
      plan: 'family_pack_pix',
      billingId,
      couponCode,
      amountCents
    });
  }

  const grants = [];
  for (const email of cleanEmails) {
    const emailHash = hashEmailForGrant(email);
    const grantSig = crypto
      .createHmac('sha256', getPaymentSecret())
      .update(`${emailHash}:${email}:family_pack:${billingId}:${activatedAt}`)
      .digest('hex');

    const fields = {
      email: { stringValue: email },
      emailHash: { stringValue: emailHash },
      status: { stringValue: 'active' },
      plan: { stringValue: 'family_pack' },
      buyerUid: { stringValue: String(buyerUid || '') },
      buyerEmail: { stringValue: String(buyerEmail || '').trim().toLowerCase() },
      billingId: { stringValue: String(billingId || '') },
      couponCode: { stringValue: String(couponCode || '') },
      amountCents: { integerValue: String(Math.max(0, Math.round(Number(amountCents || 0)))) },
      activatedAt: { stringValue: activatedAt },
      grantSig: { stringValue: grantSig }
    };

    await firestoreAdminPatch(`family_grants/${encodeURIComponent(emailHash)}`, fields);

    grants.push({ email, emailHash, status: 'active' });
  }

  // Sincroniza managedChildEmails em parent_profiles/{buyerUid} para o Portal dos Pais refletir as 4 vagas corretamente
  if (buyerUid && cleanEmails.length > 0) {
    await firestoreAdminPatch(`parent_profiles/${encodeURIComponent(buyerUid)}`, {
      email: { stringValue: String(buyerEmail || '').trim().toLowerCase() },
      managedChildEmails: {
        arrayValue: {
          values: cleanEmails.map((em) => ({ stringValue: em }))
        }
      },
      familyPackBillingId: { stringValue: String(billingId || '') },
      updatedAt: { stringValue: activatedAt }
    }).catch((err) => {
      console.warn('[payment-store] Falha ao sincronizar parent_profiles.managedChildEmails:', err?.message || err);
    });
  }

  return {
    status: 'active',
    plan: 'family_pack',
    billingId,
    couponCode,
    activatedAt,
    grants
  };
}
