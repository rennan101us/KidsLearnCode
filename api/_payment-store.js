/**
 * Helper server-side para registrar ativações de pagamento/cupom na coleção Firestore /payments/{uid}.
 * Prefixo "_" impede exposição como rota serverless na Vercel.
 */

import crypto from 'node:crypto';

const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'kidslearncode-f3a53';

function getPaymentSecret() {
  return (
    process.env.ABACATEPAY_WEBHOOK_SECRET ||
    process.env.ABACATEPAY_API_KEY ||
    process.env.EMAIL_VERIFY_SECRET ||
    process.env.RESEND_API_KEY ||
    'kidslearncode-ilha-lua-payment-fallback-secret'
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

  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(FIREBASE_PROJECT_ID)}/databases/(default)/documents/payments/${encodeURIComponent(uid)}`;
  const body = {
    fields: {
      uid: { stringValue: String(uid) },
      status: { stringValue: 'active' },
      plan: { stringValue: String(plan) },
      billingId: { stringValue: String(billingId || '') },
      couponCode: { stringValue: String(couponCode || '') },
      amountCents: { integerValue: String(Math.max(0, Math.round(Number(amountCents || 0)))) },
      activatedAt: { stringValue: activatedAt },
      paymentSig: { stringValue: paymentSig }
    }
  };

  const res = await fetch(url, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Firestore payment REST error (${res.status}): ${errText.slice(0, 200)}`);
  }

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

    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(FIREBASE_PROJECT_ID)}/databases/(default)/documents/family_grants/${encodeURIComponent(emailHash)}`;
    const body = {
      fields: {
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
      }
    };

    const res = await fetch(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Firestore family_grants REST error (${res.status}): ${errText.slice(0, 200)}`);
    }

    grants.push({ email, emailHash, status: 'active' });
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
