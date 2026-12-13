/**
 * Vercel Serverless Function: /api/abacatepay-webhook
 * Recebe confirmação de pagamento Pix da AbacatePay, ativa o acesso e dispara
 * e-mails via Resend (no-reply): recibo para o pagador/responsável + autorização para a criança.
 */

import crypto from 'node:crypto';
import { sendResendEmail } from './send-email.js';
import { isProductionRuntime } from './_firebase-admin.js';
import {
  recordActivePaymentInFirestore,
  recordFamilyPackInFirestore,
  normalizeFamilyEmails
} from './_payment-store.js';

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

  const body = req.body || {};
  const event = body.event || body.type || '';
  const data = body.data || body;
  const billing = data.billing || data;
  const status = String(billing.status || data.status || '').toUpperCase();

  const isPaid = event === 'billing.paid' || status === 'PAID';
  if (!isPaid) {
    res.status(200).json({ received: true, ignored: true, event, status });
    return;
  }

  const metadata = billing.metadata || data.metadata || {};
  const uid = String(metadata.uid || '').trim();
  const childEmail = (metadata.email || billing.customer?.metadata?.email || '').trim().toLowerCase();
  const parentEmail = (metadata.parentEmail || '').trim().toLowerCase();
  const childName = metadata.name || 'Aventureiro';
  const couponCode = metadata.couponCode || '';
  const planType = String(metadata.planType || 'individual').toLowerCase();
  const familyEmails = normalizeFamilyEmails(metadata.familyEmails || '');
  const billingId = billing.id || data.id || 'PIX';
  const amountCents = billing.amount || billing.paidAmount || (planType === 'family' ? 8990 : (process.env.ABACATEPAY_PRICE_CENTS || 2990));

  let paymentRecorded = false;
  if (uid || familyEmails.length > 0) {
    try {
      if (planType === 'family' && familyEmails.length > 0) {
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
          plan: 'pix_abacatepay',
          billingId,
          couponCode,
          amountCents
        });
      }
      paymentRecorded = true;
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
          gameUrl: process.env.APP_URL || 'https://kids-learn-code.vercel.app'
        }
      });
    }
  } catch (err) {
    console.warn('[abacatepay-webhook] Erro ao disparar e-mails:', err);
  }

  res.status(200).json({
    received: true,
    paid: true,
    billingId,
    emailResults
  });
}
