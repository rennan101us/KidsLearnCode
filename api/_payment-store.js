/**
 * Helper server-side para registrar ativações de pagamento/cupom na coleção Firestore /payments/{uid}.
 * Prefixo "_" impede exposição como rota serverless na Vercel.
 */

import crypto from 'node:crypto';
import { firestoreAdminGet, firestoreAdminPatch, getRequiredSecret } from './_firebase-admin.js';
import {
  SUBSCRIPTION_DURATION_MS,
  isUnlimitedSubscriptionRecord,
  evaluateSubscriptionStatus
} from '../src/utils/subscriptionStatus.js';

export { evaluateSubscriptionStatus, isUnlimitedSubscriptionRecord, SUBSCRIPTION_DURATION_MS };

function parseFirestoreDocSubscription(doc) {
  if (!doc?.fields) return null;
  const f = doc.fields;
  return {
    status: f.status?.stringValue || '',
    plan: f.plan?.stringValue || '',
    billingId: f.billingId?.stringValue || '',
    couponCode: f.couponCode?.stringValue || '',
    amountCents: f.amountCents?.integerValue !== undefined ? Number(f.amountCents.integerValue) : undefined,
    activatedAt: f.activatedAt?.stringValue || '',
    expiresAt: f.expiresAt?.stringValue || '',
    unlimited: f.unlimited?.booleanValue === true
  };
}

export function computeNextExpiresAtIso(existingDoc, { nowMs = Date.now(), plan = '', billingId = '', couponCode = '', amountCents = 0 } = {}) {
  const candidate = { plan, billingId, couponCode, amountCents };
  if (isUnlimitedSubscriptionRecord(candidate)) {
    return '';
  }

  let baseMs = nowMs;
  const existingSub = parseFirestoreDocSubscription(existingDoc);
  if (existingSub && existingSub.status === 'active' && !isUnlimitedSubscriptionRecord(existingSub)) {
    const existingInfo = evaluateSubscriptionStatus(existingSub, { nowMs });
    if (existingInfo.active && existingInfo.expiresAt) {
      const existingExpMs = Date.parse(existingInfo.expiresAt);
      if (Number.isFinite(existingExpMs) && existingExpMs > baseMs) {
        baseMs = existingExpMs;
      }
    }
  }

  return new Date(baseMs + SUBSCRIPTION_DURATION_MS).toISOString();
}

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

  const nowMs = Date.now();
  const activatedAt = new Date(nowMs).toISOString();
  const existingDoc = await firestoreAdminGet(`payments/${encodeURIComponent(uid)}`).catch(() => null);
  const existingBillingId = existingDoc?.fields?.billingId?.stringValue || '';

  // Idempotência: se o mesmo billingId já foi gravado com expiresAt, preserva o expiresAt original
  let expiresAt = '';
  const unlimited = isUnlimitedSubscriptionRecord({ plan, billingId, couponCode, amountCents });
  if (!unlimited) {
    if (existingBillingId && billingId && existingBillingId === String(billingId) && existingDoc?.fields?.expiresAt?.stringValue) {
      expiresAt = existingDoc.fields.expiresAt.stringValue;
    } else {
      expiresAt = computeNextExpiresAtIso(existingDoc, { nowMs, plan, billingId, couponCode, amountCents });
    }
  }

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
    expiresAt: { stringValue: expiresAt },
    unlimited: { booleanValue: unlimited },
    paymentSig: { stringValue: paymentSig }
  };

  await firestoreAdminPatch(`payments/${encodeURIComponent(uid)}`, fields);

  return { status: 'active', plan, billingId, couponCode, activatedAt, expiresAt: expiresAt || null, unlimited };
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
  amountCents = 4990
}) {
  const cleanEmails = normalizeFamilyEmails(familyEmails);
  const nowMs = Date.now();
  const activatedAt = new Date(nowMs).toISOString();
  const unlimited = isUnlimitedSubscriptionRecord({
    plan: couponCode && Number(amountCents) === 0 ? 'family_pack_coupon' : 'family_pack_pix',
    billingId,
    couponCode,
    amountCents
  });

  let sharedExpiresAt = '';
  if (buyerUid) {
    const buyerRecord = await recordActivePaymentInFirestore({
      uid: buyerUid,
      plan: unlimited ? 'family_pack_coupon' : 'family_pack_pix',
      billingId,
      couponCode,
      amountCents
    });
    sharedExpiresAt = buyerRecord.expiresAt || '';
  } else if (!unlimited) {
    sharedExpiresAt = new Date(nowMs + SUBSCRIPTION_DURATION_MS).toISOString();
  }

  const grants = [];
  for (const email of cleanEmails) {
    const emailHash = hashEmailForGrant(email);
    const existingGrant = await firestoreAdminGet(`family_grants/${encodeURIComponent(emailHash)}`).catch(() => null);
    let grantExpiresAt = sharedExpiresAt;
    if (!unlimited && !buyerUid) {
      grantExpiresAt = computeNextExpiresAtIso(existingGrant, {
        nowMs,
        plan: 'family_pack',
        billingId,
        couponCode,
        amountCents
      });
    }

    const grantSig = crypto
      .createHmac('sha256', getPaymentSecret())
      .update(`${emailHash}:${email}:family_pack:${billingId}:${activatedAt}`)
      .digest('hex');

    const fields = {
      email: { stringValue: email },
      emailHash: { stringValue: emailHash },
      status: { stringValue: 'active' },
      plan: { stringValue: unlimited ? 'family_pack_coupon' : 'family_pack' },
      buyerUid: { stringValue: String(buyerUid || '') },
      buyerEmail: { stringValue: String(buyerEmail || '').trim().toLowerCase() },
      billingId: { stringValue: String(billingId || '') },
      couponCode: { stringValue: String(couponCode || '') },
      amountCents: { integerValue: String(Math.max(0, Math.round(Number(amountCents || 0)))) },
      activatedAt: { stringValue: activatedAt },
      expiresAt: { stringValue: grantExpiresAt || '' },
      unlimited: { booleanValue: unlimited },
      grantSig: { stringValue: grantSig }
    };

    await firestoreAdminPatch(`family_grants/${encodeURIComponent(emailHash)}`, fields);

    grants.push({ email, emailHash, status: 'active', expiresAt: grantExpiresAt || null });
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
    plan: unlimited ? 'family_pack_coupon' : 'family_pack',
    billingId,
    couponCode,
    activatedAt,
    expiresAt: sharedExpiresAt || null,
    unlimited,
    grants
  };
}
