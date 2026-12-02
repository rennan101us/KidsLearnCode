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
