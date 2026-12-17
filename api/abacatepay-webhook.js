/**
 * Vercel Serverless Function: /api/abacatepay-webhook
 * Recebe confirmação de assinatura/pagamento Pix da AbacatePay (API v2 subscription.completed /
 * subscription.renewed / checkout.completed + compatibilidade v1),
 * valida webhookSecret + assinatura HMAC-SHA256 opcional (X-Webhook-Signature),
 * ativa o acesso no Firestore e dispara e-mails via Resend de forma idempotente.
 */

import crypto from 'node:crypto';
import { sendResendEmail } from './send-email.js';
import { isProductionRuntime } from './_firebase-admin.js';
import {
  isBillingAlreadyRecorded,
  recordActivePaymentInFirestore,
  recordFamilyPackInFirestore,
  normalizeFamilyEmails
} from './_payment-store.js';

export const config = {
  api: {
    bodyParser: false
  }
};

function timingSafeSecretEqual(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function formatBrl(cents) {
  const val = (Number(cents || 0) / 100).toFixed(2).replace('.', ',');
  return `R$ ${val}`;
}

async function readRawBody(req) {
  if (Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') return Buffer.from(req.body, 'utf8');
  if (req.body && typeof req.body === 'object') {
    return Buffer.from(JSON.stringify(req.body), 'utf8');
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

function isFamilyPayload(billing, data) {
  const metaPlan = String(billing?.metadata?.planType || data?.metadata?.planType || '').toLowerCase();
  if (metaPlan === 'family') return true;
  const familyProductId = (process.env.ABACATEPAY_PRODUCT_ID_FAMILY || '').trim();
  if (!familyProductId) return false;
  const items = Array.isArray(billing?.items)
    ? billing.items
    : (Array.isArray(billing?.products)
      ? billing.products
      : (Array.isArray(data?.products) ? data.products : []));
  return items.some((item) => item?.id === familyProductId || item?.productId === familyProductId);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const expectedSecret = (process.env.ABACATEPAY_WEBHOOK_SECRET || '').trim();
  if (!expectedSecret) {
    if (isProductionRuntime()) {
      console.error('[abacatepay-webhook] ABACATEPAY_WEBHOOK_SECRET não configurada em produção.');
      res.status(500).json({ error: 'Webhook secret não configurado no servidor.' });
      return;
    }
  } else {
    const provided =
      req.query?.webhookSecret ||
      req.headers['x-webhook-secret'] ||
      req.headers['x-abacatepay-secret'] ||
      '';
    if (!timingSafeSecretEqual(provided, expectedSecret)) {
      res.status(401).json({ error: 'Webhook secret inválido.' });
      return;
    }
  }

  let rawBody;
  try {
    rawBody = await readRawBody(req);
  } catch (err) {
    res.status(400).json({ error: 'Corpo da requisição ilegível.' });
    return;
  }

  const publicKey = (process.env.ABACATEPAY_PUBLIC_KEY || '').trim();
  if (publicKey) {
    const signatureHeader = String(req.headers['x-webhook-signature'] || '').trim();
    const expectedSig = crypto
      .createHmac('sha256', publicKey)
      .update(rawBody)
      .digest('base64');
    if (!timingSafeSecretEqual(signatureHeader, expectedSig)) {
      res.status(401).json({ error: 'Assinatura HMAC do webhook inválida.' });
      return;
    }
  }

  let body = {};
  try {
    const rawStr = rawBody.toString('utf8').trim();
    body = rawStr ? JSON.parse(rawStr) : {};
  } catch {
    res.status(400).json({ error: 'JSON inválido no payload do webhook.' });
    return;
  }

  const event = String(body.event || body.type || '').trim();
  const data = body.data || body;
  const billing = data.subscription || data.checkout || data.billing || data;
  const status = String(billing.status || data.status || '').toUpperCase();

  const isPaid =
    event === 'subscription.completed' ||
    event === 'subscription.renewed' ||
    event === 'checkout.completed' ||
    event === 'transparent.completed' ||
    event === 'billing.paid' ||
    status === 'PAID' ||
    status === 'ACTIVE';

  if (!isPaid) {
    res.status(200).json({ received: true, ignored: true, event, status });
    return;
  }

  const metadata = billing.metadata || data.metadata || {};
  const uid = String(metadata.uid || '').trim();
  const childEmail = (
    metadata.email ||
    billing.customer?.email ||
    billing.customer?.metadata?.email ||
    data.customer?.email ||
    ''
  ).trim().toLowerCase();
  const parentEmail = (metadata.parentEmail || '').trim().toLowerCase();
  const childName = metadata.name || billing.customer?.name || 'Aventureiro';
  const couponCode = metadata.couponCode || '';
  const familyPack = isFamilyPayload(billing, data);
  const familyEmails = normalizeFamilyEmails(metadata.familyEmails || '');
  const billingId = String(billing.id || data.id || 'PIX');
  const amountCents = Number(
    billing.paidAmount ??
    billing.total ??
    billing.amount ??
    data.total ??
    data.amount ??
    (familyPack
      ? Number(process.env.ABACATEPAY_FAMILY_PRICE_CENTS || 4990)
      : Number(process.env.ABACATEPAY_PRICE_CENTS || 1590))
  );

  // Idempotência: evita reenvio duplicado de e-mails em retries do mesmo billingId
  const alreadyProcessed = uid ? await isBillingAlreadyRecorded(uid, billingId) : false;

  if (uid || familyEmails.length > 0) {
    try {
      if (familyPack && familyEmails.length > 0) {
        await recordFamilyPackInFirestore({
          buyerUid: uid,
          buyerEmail: parentEmail || childEmail,
          familyEmails,
          billingId,
          couponCode,
          amountCents
        });
      } else if (uid) {
        await recordActivePaymentInFirestore({
          uid,
          plan: familyPack ? 'family_pack_pix' : 'pix_abacatepay',
          billingId,
          couponCode,
          amountCents
        });
      }
    } catch (err) {
      console.error('[abacatepay-webhook] Erro ao registrar pagamento no Firestore:', err);
      res.status(500).json({
        received: false,
        error: 'Falha ao persistir pagamento no Firestore. Solicitando retry do webhook.'
      });
      return;
    }
  }

  const emailResults = {};
  if (!alreadyProcessed) {
    try {
      const receiptTarget = parentEmail || childEmail;
      if (receiptTarget) {
        emailResults.receipt = await sendResendEmail({
          to: receiptTarget,
          type: 'payment_receipt',
          payload: {
            amountFormatted: formatBrl(amountCents),
            childEmail: childEmail || receiptTarget,
            billingId
          }
        });
      }

      if (childEmail) {
        emailResults.childAuthorized = await sendResendEmail({
          to: childEmail,
          type: 'child_authorized',
          payload: {
            childName,
            gameUrl: process.env.APP_URL || 'https://takuna.com.br'
          }
        });
      }
    } catch (err) {
      console.warn('[abacatepay-webhook] Erro ao disparar e-mails:', err);
    }
  } else {
    emailResults.skippedDuplicate = true;
  }

  res.status(200).json({
    received: true,
    paid: true,
    event,
    billingId,
    planType: familyPack ? 'family' : 'individual',
    emailResults
  });
}
