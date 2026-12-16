/**
 * Vercel Serverless Function: /api/parent-children
 * Permite ao responsável autenticado visualizar, adicionar e remover e-mails dos filhos
 * no Portal dos Pais, vinculando contas existentes e concedendo acesso do Pacote Família.
 */

import crypto from 'node:crypto';
import {
  FIREBASE_PROJECT_ID,
  verifyFirebaseIdToken,
  checkRateLimit,
  firestoreAdminGet,
  firestoreAdminPatch,
  getFirestoreAdminAccessToken,
  getRequiredSecret
} from './_firebase-admin.js';
import { hashEmailForGrant, recordActivePaymentInFirestore } from './_payment-store.js';

const MAX_FAMILY_SLOTS = 4;

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

function readStringArrayField(docObj, fieldName) {
  const values = docObj?.fields?.[fieldName]?.arrayValue?.values;
  if (!Array.isArray(values)) return [];
  return values
    .map((v) => String(v?.stringValue || '').trim().toLowerCase())
    .filter((v) => v && isValidEmail(v));
}

function isFamilyPlanString(plan) {
  return String(plan || '').toLowerCase().includes('family') || String(plan || '').toLowerCase().includes('familia');
}

async function firestoreAdminUpdateFields(documentPath, fields, maskPaths) {
  const cleanPath = String(documentPath || '').replace(/^\/+/, '');
  const accessToken = await getFirestoreAdminAccessToken();
  const maskQuery = maskPaths.map((p) => `updateMask.fieldPaths=${encodeURIComponent(p)}`).join('&');
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(FIREBASE_PROJECT_ID)}/databases/(default)/documents/${cleanPath}?${maskQuery}`;

  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`
    },
    body: JSON.stringify({ fields })
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Firestore update error (${res.status}): ${errText.slice(0, 220)}`);
  }
  return res.json().catch(() => ({}));
}

async function findUserByEmail(email) {
  const accessToken = await getFirestoreAdminAccessToken();
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(FIREBASE_PROJECT_ID)}/databases/(default)/documents:runQuery`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`
    },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'users' }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'email' },
            op: 'EQUAL',
            value: { stringValue: email }
          }
        },
        limit: 1
      }
    })
  });

  if (!res.ok) return null;
  const rows = await res.json().catch(() => []);
  const first = Array.isArray(rows) ? rows.find((r) => r?.document?.name) : null;
  if (!first?.document?.name) return null;
  const docName = first.document.name;
  const uid = docName.split('/').pop();
  return { uid, fields: first.document.fields || {} };
}

async function checkParentFamilyPlan(uid) {
  const [payDoc, parentDoc, userDoc] = await Promise.all([
    firestoreAdminGet(`payments/${encodeURIComponent(uid)}`).catch(() => null),
    firestoreAdminGet(`parent_profiles/${encodeURIComponent(uid)}`).catch(() => null),
    firestoreAdminGet(`users/${encodeURIComponent(uid)}`).catch(() => null)
  ]);

  const payActive = payDoc?.fields?.status?.stringValue === 'active' && isFamilyPlanString(payDoc?.fields?.plan?.stringValue);
  const parentSub = parentDoc?.fields?.subscription?.mapValue?.fields;
  const parentActive = parentSub?.status?.stringValue === 'active' && isFamilyPlanString(parentSub?.plan?.stringValue);
  const userSub = userDoc?.fields?.subscription?.mapValue?.fields;
  const userActive = userSub?.status?.stringValue === 'active' && isFamilyPlanString(userSub?.plan?.stringValue);

  return {
    hasFamilyPlan: Boolean(payActive || parentActive || userActive),
    parentDoc,
    banned: parentDoc?.fields?.banned?.booleanValue === true
  };
}

function getGrantSecret() {
  return getRequiredSecret(
    ['ABACATEPAY_WEBHOOK_SECRET', 'ABACATEPAY_API_KEY', 'EMAIL_VERIFY_SECRET', 'RESEND_API_KEY'],
    'PAYMENT_HMAC_SECRET'
  );
}

export default async function handler(req, res) {
  if (!['GET', 'POST', 'DELETE'].includes(req.method)) {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const auth = await verifyFirebaseIdToken(req);
  if (!auth.ok) {
    res.status(auth.status).json({ error: auth.error });
    return;
  }

  const rl = checkRateLimit(`parent-children:${auth.uid}`, { max: 30, windowMs: 5 * 60_000 });
  if (!rl.allowed) {
    res.setHeader('Retry-After', String(rl.retryAfterSec));
    res.status(429).json({ error: 'Muitas solicitações seguidas. Aguarde um instante.' });
    return;
  }

  const parentUid = auth.uid;
  const parentEmail = String(auth.email || '').trim().toLowerCase();

  try {
    const { hasFamilyPlan, parentDoc, banned } = await checkParentFamilyPlan(parentUid);
    if (banned) {
      res.status(403).json({ error: 'Sua conta de responsável está desativada. Entre em contato com o suporte.' });
      return;
    }

    const currentEmails = readStringArrayField(parentDoc, 'managedChildEmails');

    if (req.method === 'GET') {
      res.status(200).json({
        success: true,
        hasFamilyPlan,
        maxSlots: MAX_FAMILY_SLOTS,
        managedChildEmails: currentEmails
      });
      return;
    }

    const rawEmail = String(req.body?.email || '').trim().toLowerCase();
    if (!isValidEmail(rawEmail)) {
      res.status(400).json({ error: 'Informe um e-mail válido para o filho(a).' });
      return;
    }

    if (req.method === 'POST') {
      if (rawEmail === parentEmail) {
        res.status(400).json({ error: 'O e-mail do filho(a) deve ser diferente do e-mail do responsável.' });
        return;
      }

      const nextEmails = Array.from(new Set([...currentEmails, rawEmail]));
      if (nextEmails.length > MAX_FAMILY_SLOTS) {
        res.status(400).json({
          error: `Você pode cadastrar no máximo ${MAX_FAMILY_SLOTS} e-mails de filhos nesta conta.`
        });
        return;
      }

      const nowIso = new Date().toISOString();
      await firestoreAdminUpdateFields(
        `parent_profiles/${encodeURIComponent(parentUid)}`,
        {
          email: { stringValue: parentEmail },
          managedChildEmails: {
            arrayValue: {
              values: nextEmails.map((em) => ({ stringValue: em }))
            }
          },
          updatedAt: { timestampValue: nowIso }
        },
        ['email', 'managedChildEmails', 'updatedAt']
      );

      let grantedFamilyAccess = false;
      if (hasFamilyPlan) {
        const emailHash = hashEmailForGrant(rawEmail);
        const grantSig = crypto
          .createHmac('sha256', getGrantSecret())
          .update(`${emailHash}:${rawEmail}:family_pack:parent_portal:${nowIso}`)
          .digest('hex');

        await firestoreAdminPatch(`family_grants/${encodeURIComponent(emailHash)}`, {
          email: { stringValue: rawEmail },
          emailHash: { stringValue: emailHash },
          status: { stringValue: 'active' },
          plan: { stringValue: 'family_pack' },
          buyerUid: { stringValue: parentUid },
          buyerEmail: { stringValue: parentEmail },
          billingId: { stringValue: 'parent_portal_link' },
          couponCode: { stringValue: '' },
          amountCents: { integerValue: '0' },
          activatedAt: { stringValue: nowIso },
          grantSig: { stringValue: grantSig }
        });
        grantedFamilyAccess = true;
      }

      let linkedExistingAccount = false;
      const existingChild = await findUserByEmail(rawEmail);
      if (existingChild?.uid) {
        const existingParent = String(existingChild.fields?.parentEmail?.stringValue || '').trim().toLowerCase();
        if (!existingParent || existingParent === parentEmail) {
          await firestoreAdminUpdateFields(
            `users/${encodeURIComponent(existingChild.uid)}`,
            {
              parentEmail: { stringValue: parentEmail },
              isMinor: { booleanValue: true },
              parentConsent: { booleanValue: true },
              updatedAt: { timestampValue: nowIso }
            },
            ['parentEmail', 'isMinor', 'parentConsent', 'updatedAt']
          );
          if (hasFamilyPlan) {
            await recordActivePaymentInFirestore({
              uid: existingChild.uid,
              plan: 'family_pack',
              billingId: 'parent_portal_link',
              amountCents: 0
            });
          }
          linkedExistingAccount = true;
        }
      }

      res.status(200).json({
        success: true,
        childEmail: rawEmail,
        hasFamilyPlan,
        grantedFamilyAccess,
        linkedExistingAccount,
        managedChildEmails: nextEmails
      });
      return;
    }

    if (req.method === 'DELETE') {
      const nextEmails = currentEmails.filter((em) => em !== rawEmail);
      const nowIso = new Date().toISOString();

      await firestoreAdminUpdateFields(
        `parent_profiles/${encodeURIComponent(parentUid)}`,
        {
          email: { stringValue: parentEmail },
          managedChildEmails: {
            arrayValue: {
              values: nextEmails.map((em) => ({ stringValue: em }))
            }
          },
          updatedAt: { timestampValue: nowIso }
        },
        ['email', 'managedChildEmails', 'updatedAt']
      );

      const emailHash = hashEmailForGrant(rawEmail);
      const existingGrant = await firestoreAdminGet(`family_grants/${encodeURIComponent(emailHash)}`).catch(() => null);
      if (existingGrant?.fields?.buyerUid?.stringValue === parentUid) {
        await firestoreAdminUpdateFields(
          `family_grants/${encodeURIComponent(emailHash)}`,
          { status: { stringValue: 'inactive' } },
          ['status']
        ).catch(() => {});
      }

      res.status(200).json({
        success: true,
        managedChildEmails: nextEmails
      });
    }
  } catch (err) {
    res.status(500).json({ error: err?.message || 'Erro ao gerenciar e-mails dos filhos.' });
  }
}
