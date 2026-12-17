import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

import validateCouponHandler, {
  parsePromoCoupons,
  getBasePriceCents,
  evaluateCoupon,
  evaluateAbacatePayCoupon,
  evaluateCouponAsync,
  clearAbacatePayCouponCache,
} from '../api/validate-coupon.js';
import {
  normalizeFamilyEmails,
  hashEmailForGrant,
  computeNextExpiresAtIso,
  evaluateSubscriptionStatus,
} from '../api/_payment-store.js';
import {
  FIREBASE_PROJECT_ID,
  verifyFirebaseIdToken,
  checkRateLimit,
  getRequiredSecret,
} from '../api/_firebase-admin.js';
import checkoutHandler from '../api/abacatepay-checkout.js';
import webhookHandler from '../api/abacatepay-webhook.js';
import paymentStatusHandler from '../api/payment-status.js';
import {
  createVerificationToken,
  verifyVerificationToken,
} from '../api/send-email.js';
import verifyEmailHandler from '../api/verify-email.js';
import verifyCaptchaHandler, {
  verifyTurnstileToken,
  getAllowedHostnames,
  isRateLimited,
  resetRateLimitStore,
} from '../api/verify-captcha.js';
import resetPasswordHandler, {
  processPasswordResetRequest,
  processPasswordResetAction,
} from '../api/reset-password.js';

function createMockRes() {
  const headers = {};
  const res = {
    statusCode: 200,
    headers,
    body: undefined,
    ended: false,
    setHeader(name, value) {
      headers[String(name).toLowerCase()] = value;
      return res;
    },
    writeHead(code, hdrs = {}) {
      res.statusCode = code;
      for (const [k, v] of Object.entries(hdrs)) {
        headers[String(k).toLowerCase()] = v;
      }
      return res;
    },
    status(code) {
      res.statusCode = code;
      return res;
    },
    json(payload) {
      res.body = payload;
      res.ended = true;
      return res;
    },
    send(payload) {
      res.body = payload;
      res.ended = true;
      return res;
    },
    end(payload) {
      if (payload !== undefined) res.body = payload;
      res.ended = true;
      return res;
    },
  };
  return res;
}

function withEnv(overrides, fn) {
  const saved = {};
  for (const [k, v] of Object.entries(overrides)) {
    saved[k] = process.env[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  const restore = () => {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  };
  try {
    const out = fn();
    if (out && typeof out.then === 'function') {
      return out.finally(restore);
    }
    restore();
    return out;
  } catch (err) {
    restore();
    throw err;
  }
}

// Generate an RSA keypair once for signed Firebase ID Token tests
const { privateKey: TEST_RSA_PRIVATE, publicKey: TEST_RSA_PUBLIC } = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

function signTestFirebaseJwt(payloadOverrides = {}, headerOverrides = {}) {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', kid: 'test-kid-1', typ: 'JWT', ...headerOverrides };
  const payload = {
    aud: FIREBASE_PROJECT_ID,
    iss: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
    sub: 'uid_test_123',
    email: 'player@example.com',
    email_verified: true,
    iat: nowSec - 10,
    exp: nowSec + 3600,
    ...payloadOverrides,
  };
  const h = Buffer.from(JSON.stringify(header)).toString('base64url');
  const p = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${h}.${p}`);
  signer.end();
  const sig = signer.sign(TEST_RSA_PRIVATE).toString('base64url');
  return `${h}.${p}.${sig}`;
}

// ============================================================================
// 1. Validate Coupon (/api/validate-coupon)
// ============================================================================
test('validate-coupon: parses JSON and CSV PROMO_COUPONS formats safely', () => {
  withEnv({ PROMO_COUPONS: '{"kids50": 50, "FREE100": 150, "ZERO": 0, "NEG": -10}' }, () => {
    assert.deepEqual(parsePromoCoupons(), { KIDS50: 50, FREE100: 100 });
  });

  withEnv({ PROMO_COUPONS: 'bemvindo:25, vip100:100, invalid:0' }, () => {
    assert.deepEqual(parsePromoCoupons(), { BEMVINDO: 25, VIP100: 100 });
  });

  withEnv({ PROMO_COUPONS: '' }, () => {
    assert.deepEqual(parsePromoCoupons(), {});
  });
});

test('validate-coupon: evaluates discounts for individual and family plans', () => {
  withEnv(
    {
      PROMO_COUPONS: '{"KIDS50":50,"FREE100":100,"MEGA99":99}',
      ABACATEPAY_PRICE_CENTS: '1590',
      ABACATEPAY_FAMILY_PRICE_CENTS: '4990',
    },
    () => {
      assert.equal(getBasePriceCents('individual'), 1590);
      assert.equal(getBasePriceCents('family'), 4990);

      const half = evaluateCoupon(' kids50 ', 'individual');
      assert.equal(half.valid, true);
      assert.equal(half.code, 'KIDS50');
      assert.equal(half.finalPriceCents, 795);
      assert.equal(half.isFree, false);

      const freeFamily = evaluateCoupon('free100', 'family');
      assert.equal(freeFamily.valid, true);
      assert.equal(freeFamily.finalPriceCents, 0);
      assert.equal(freeFamily.isFree, true);

      // Non-100% coupon respects minimum floor of 100 cents
      const mega = evaluateCoupon('MEGA99', 'individual');
      assert.equal(mega.valid, true);
      assert.equal(mega.finalPriceCents, 100);
      assert.equal(mega.isFree, false);

      const bad = evaluateCoupon('INEXISTENTE', 'individual');
      assert.equal(bad.valid, false);
      assert.equal(bad.finalPriceCents, 1590);

      const empty = evaluateCoupon('', 'individual');
      assert.equal(empty.valid, false);
    }
  );
});

test('validate-coupon handler: enforces POST and returns proper HTTP status codes', async () => {
  await withEnv({ PROMO_COUPONS: '{"KIDS50":50}', ABACATEPAY_PRICE_CENTS: '1590', ABACATEPAY_API_KEY: '' }, async () => {
    const resGet = createMockRes();
    await validateCouponHandler({ method: 'GET' }, resGet);
    assert.equal(resGet.statusCode, 405);

    const resBad = createMockRes();
    await validateCouponHandler({ method: 'POST', body: { code: 'WRONG' } }, resBad);
    assert.equal(resBad.statusCode, 400);
    assert.equal(resBad.body.success, false);

    const resOk = createMockRes();
    await validateCouponHandler({ method: 'POST', body: { code: 'kids50', planType: 'individual' } }, resOk);
    assert.equal(resOk.statusCode, 200);
    assert.equal(resOk.body.success, true);
    assert.equal(resOk.body.finalPriceCents, 795);
  });
});

// ============================================================================
// 2. Payment Store Helpers (_payment-store.js)
// ============================================================================
test('payment-store: normalizeFamilyEmails deduplicates, validates, and caps at 4', () => {
  const result = normalizeFamilyEmails(
    '  Alice@Test.com, bob@test.com; invalid-email\nALICE@test.com, c@test.com, d@test.com, e@test.com '
  );
  assert.deepEqual(result, ['alice@test.com', 'bob@test.com', 'c@test.com', 'd@test.com']);
  assert.deepEqual(normalizeFamilyEmails(['', 'notanemail']), []);
});

test('payment-store: hashEmailForGrant is deterministic SHA-256 and case-insensitive', () => {
  const h1 = hashEmailForGrant('  Kids@IlhaLua.com ');
  const h2 = hashEmailForGrant('kids@ilhalua.com');
  assert.equal(h1, h2);
  assert.match(h1, /^[a-f0-9]{64}$/);
});

// ============================================================================
// 3. Firebase Admin Auth & Rate Limiter (_firebase-admin.js)
// ============================================================================
test('firebase-admin: verifyFirebaseIdToken rejects missing, malformed, wrong-project, and expired tokens', async () => {
  const noHeader = await verifyFirebaseIdToken({ headers: {} });
  assert.equal(noHeader.ok, false);
  assert.equal(noHeader.status, 401);

  const malformed = await verifyFirebaseIdToken({ headers: { authorization: 'Bearer abc.def' } });
  assert.equal(malformed.ok, false);
  assert.equal(malformed.status, 401);

  const wrongAlg = signTestFirebaseJwt({}, { alg: 'HS256' });
  const rAlg = await verifyFirebaseIdToken({ headers: { authorization: `Bearer ${wrongAlg}` } });
  assert.equal(rAlg.ok, false);

  const wrongAud = signTestFirebaseJwt({ aud: 'other-project' });
  const rAud = await verifyFirebaseIdToken({ headers: { authorization: `Bearer ${wrongAud}` } });
  assert.equal(rAud.ok, false);

  const expired = signTestFirebaseJwt({ exp: Math.floor(Date.now() / 1000) - 60 });
  const rExp = await verifyFirebaseIdToken({ headers: { authorization: `Bearer ${expired}` } });
  assert.equal(rExp.ok, false);
});

test('firebase-admin: verifyFirebaseIdToken verifies valid RS256 signature and rejects tampered payload', async () => {
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (String(url).includes('securetoken@system.gserviceaccount.com')) {
      return new Response(JSON.stringify({ 'test-kid-1': TEST_RSA_PUBLIC }), {
        status: 200,
        headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=3600' },
      });
    }
    throw new Error(`Unexpected fetch in test: ${url}`);
  };

  try {
    const validToken = signTestFirebaseJwt({ sub: 'user_abc', email: 'User@Test.com' });
    const okRes = await verifyFirebaseIdToken({ headers: { authorization: `Bearer ${validToken}` } });
    assert.equal(okRes.ok, true);
    assert.equal(okRes.uid, 'user_abc');
    assert.equal(okRes.email, 'user@test.com');

    // Tamper with payload part while keeping original signature
    const [h, , sig] = validToken.split('.');
    const fakePayload = Buffer.from(
      JSON.stringify({
        aud: FIREBASE_PROJECT_ID,
        iss: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
        sub: 'admin_hijack',
        iat: Math.floor(Date.now() / 1000) - 10,
        exp: Math.floor(Date.now() / 1000) + 3600,
      })
    ).toString('base64url');

    const tamperedRes = await verifyFirebaseIdToken({
      headers: { authorization: `Bearer ${h}.${fakePayload}.${sig}` },
    });
    assert.equal(tamperedRes.ok, false);
    assert.equal(tamperedRes.status, 401);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('firebase-admin: checkRateLimit blocks after max requests', () => {
  const key = `test-rl-${Date.now()}-${Math.random()}`;
  assert.equal(checkRateLimit(key, { max: 2, windowMs: 60_000 }).allowed, true);
  assert.equal(checkRateLimit(key, { max: 2, windowMs: 60_000 }).allowed, true);
  const blocked = checkRateLimit(key, { max: 2, windowMs: 60_000 });
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 1);
});

test('firebase-admin: getRequiredSecret throws in production when missing', () => {
  withEnv({ VERCEL_ENV: 'production', TEST_SECRET_MISSING: undefined }, () => {
    assert.throws(() => getRequiredSecret(['TEST_SECRET_MISSING'], 'MY_SECRET'), /ausente em produção/);
  });
});

// ============================================================================
// 4. AbacatePay Checkout (/api/abacatepay-checkout)
// ============================================================================
test('abacatepay-checkout: enforces method, auth, family emails, and sanitizes redirect URLs', async () => {
  const resGet = createMockRes();
  await checkoutHandler({ method: 'GET', headers: {} }, resGet);
  assert.equal(resGet.statusCode, 405);

  const resNoAuth = createMockRes();
  await checkoutHandler({ method: 'POST', headers: {}, body: {} }, resNoAuth);
  assert.equal(resNoAuth.statusCode, 401);

  const origFetch = globalThis.fetch;
  let capturedAbacateBody = null;
  globalThis.fetch = async (url, init) => {
    if (String(url).includes('securetoken@system.gserviceaccount.com')) {
      return new Response(JSON.stringify({ 'test-kid-1': TEST_RSA_PUBLIC }), {
        status: 200,
        headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=3600' },
      });
    }
    if (String(url).includes('api.abacatepay.com/v2/subscriptions/create')) {
      capturedAbacateBody = JSON.parse(init.body);
      return new Response(
        JSON.stringify({ data: { id: 'sub_123', url: 'https://abacatepay.com/pay/sub_123' } }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }
    throw new Error(`Unexpected fetch: ${url}`);
  };

  try {
    const token = signTestFirebaseJwt({ sub: 'uid_checkout_1', email: 'buyer@example.com' });

    // Family plan without emails -> 400
    const resFamilyErr = createMockRes();
    await checkoutHandler(
      {
        method: 'POST',
        headers: { authorization: `Bearer ${token}` },
        body: { planType: 'family', familyEmails: [] },
      },
      resFamilyErr
    );
    assert.equal(resFamilyErr.statusCode, 400);

    // Valid individual subscription with 50% coupon and malicious returnUrl (AbacatePay v2)
    await withEnv(
      {
        PROMO_COUPONS: '{"KIDS50":50}',
        ABACATEPAY_API_KEY: 'test_api_key',
        ABACATEPAY_PRODUCT_ID_INDIVIDUAL: 'prod_kw0XrYZLBpfERDEXrxT3WqSw',
        ABACATEPAY_CHECKOUT_COUPONS: '',
        ABACATEPAY_PRICE_CENTS: '1590',
      },
      async () => {
        const resOk = createMockRes();
        await checkoutHandler(
          {
            method: 'POST',
            headers: { authorization: `Bearer ${token}` },
            body: {
              planType: 'individual',
              couponCode: 'kids50',
              returnUrl: 'javascript:alert(1)',
              completionUrl: 'https://takuna.com.br/play?payment=success',
            },
          },
          resOk
        );
        assert.equal(resOk.statusCode, 200);
        assert.equal(resOk.body.success, true);
        assert.equal(resOk.body.billingId, 'sub_123');
        assert.equal(resOk.body.amountCents, 795);
        assert.equal(capturedAbacateBody.returnUrl, 'https://takuna.com.br/play');
        assert.equal(capturedAbacateBody.items[0].id, 'prod_kw0XrYZLBpfERDEXrxT3WqSw');
        assert.deepEqual(capturedAbacateBody.methods, ['PIX']);
        assert.deepEqual(capturedAbacateBody.coupons, ['KIDS50']);
      }
    );
  } finally {
    globalThis.fetch = origFetch;
  }
});

// ============================================================================
// 5. AbacatePay Webhook (/api/abacatepay-webhook)
// ============================================================================
test('abacatepay-webhook: enforces method, secret validation, fail-closed in prod, and ignores unpaid events', async () => {
  const resGet = createMockRes();
  await webhookHandler({ method: 'GET', headers: {} }, resGet);
  assert.equal(resGet.statusCode, 405);

  await withEnv({ VERCEL_ENV: 'production', ABACATEPAY_WEBHOOK_SECRET: '' }, async () => {
    const resNoSecretProd = createMockRes();
    await webhookHandler({ method: 'POST', headers: {}, body: {} }, resNoSecretProd);
    assert.equal(resNoSecretProd.statusCode, 500);
  });

  await withEnv({ VERCEL_ENV: 'development', ABACATEPAY_WEBHOOK_SECRET: 'super-secret-123' }, async () => {
    const resBadSecret = createMockRes();
    await webhookHandler(
      { method: 'POST', headers: { 'x-webhook-secret': 'wrong-secret' }, body: {} },
      resBadSecret
    );
    assert.equal(resBadSecret.statusCode, 401);

    const resIgnored = createMockRes();
    await webhookHandler(
      {
        method: 'POST',
        headers: { 'x-webhook-secret': 'super-secret-123' },
        body: { event: 'billing.created', data: { status: 'PENDING' } },
      },
      resIgnored
    );
    assert.equal(resIgnored.statusCode, 200);
    assert.equal(resIgnored.body.ignored, true);
  });
});

// ============================================================================
// 6. Payment Status (/api/payment-status)
// ============================================================================
test('payment-status: enforces method, auth, and returns PENDING when unpaid', async () => {
  const resGet = createMockRes();
  await paymentStatusHandler({ method: 'GET', headers: {} }, resGet);
  assert.equal(resGet.statusCode, 405);

  const resNoAuth = createMockRes();
  await paymentStatusHandler({ method: 'POST', headers: {}, body: {} }, resNoAuth);
  assert.equal(resNoAuth.statusCode, 401);

  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (String(url).includes('securetoken@system.gserviceaccount.com')) {
      return new Response(JSON.stringify({ 'test-kid-1': TEST_RSA_PUBLIC }), {
        status: 200,
        headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=3600' },
      });
    }
    if (
      String(url).includes('api.abacatepay.com/v2/subscriptions/get') ||
      String(url).includes('api.abacatepay.com/v2/checkouts/get')
    ) {
      const idParam = new URL(String(url)).searchParams.get('id');
      if (idParam === 'bill_other_user') {
        return new Response(
          JSON.stringify({
            data: {
              id: 'bill_other_user',
              status: 'ACTIVE',
              metadata: { uid: 'victim_uid', email: 'victim@example.com' }
            }
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({ data: { id: 'bill_pending', status: 'PENDING', metadata: { uid: 'uid_status_1' } } }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }
    if (
      String(url).includes('api.abacatepay.com/v2/subscriptions/list') ||
      String(url).includes('api.abacatepay.com/v2/checkouts/list')
    ) {
      return new Response(
        JSON.stringify({
          data: [
            { id: 'bill_other_user', status: 'ACTIVE', metadata: { uid: 'victim_uid', email: 'victim@example.com' } },
            { id: 'bill_pending', status: 'PENDING', metadata: { uid: 'uid_status_1' } }
          ]
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }
    throw new Error(`Unexpected fetch: ${url}`);
  };

  try {
    const token = signTestFirebaseJwt({ sub: 'uid_status_1', email: 'attacker@example.com' });
    await withEnv({ ABACATEPAY_API_KEY: 'test_api_key' }, async () => {
      const resPending = createMockRes();
      await paymentStatusHandler(
        {
          method: 'POST',
          headers: { authorization: `Bearer ${token}` },
          body: { billingId: 'bill_pending' },
        },
        resPending
      );
      assert.equal(resPending.statusCode, 200);
      assert.equal(resPending.body.paid, false);
      assert.equal(resPending.body.status, 'PENDING');

      // Security regression (IDOR): another user's PAID billingId MUST NOT grant access
      const resIdor = createMockRes();
      await paymentStatusHandler(
        {
          method: 'POST',
          headers: { authorization: `Bearer ${token}` },
          body: { billingId: 'bill_other_user' },
        },
        resIdor
      );
      assert.equal(resIdor.statusCode, 200);
      assert.equal(resIdor.body.paid, false);
    });
  } finally {
    globalThis.fetch = origFetch;
  }
});

// ============================================================================
// 7. Email Verification Tokens & /api/verify-email
// ============================================================================
test('send-email & verify-email: HMAC token roundtrip, tamper/expiry rejection, and safe GET page', async () => {
  await withEnv({ EMAIL_VERIFY_SECRET: 'test-email-secret-xyz' }, async () => {
    const { token, payload } = createVerificationToken({
      uid: 'uid_kid_1',
      childEmail: 'kid@example.com',
      targetEmail: 'parent@example.com',
      isMinor: true,
      childName: 'Luna',
    });

    const verified = verifyVerificationToken(token);
    assert.equal(verified.valid, true);
    assert.equal(verified.payload.uid, payload.uid);
    assert.equal(verified.payload.isMinor, true);

    // Tampered signature
    const tampered = `${token.slice(0, -1)}${token.endsWith('a') ? 'b' : 'a'}`;
    assert.equal(verifyVerificationToken(tampered).reason, 'invalid_signature');

    // Invalid format
    assert.equal(verifyVerificationToken('not-a-valid-token').reason, 'invalid_format');

    // Expired token signed with the same secret
    const expiredPayload = Buffer.from(
      JSON.stringify({ uid: 'uid_old', exp: Date.now() - 1000 })
    ).toString('base64url');
    const expiredSig = crypto
      .createHmac('sha256', 'test-email-secret-xyz')
      .update(expiredPayload)
      .digest('hex');
    assert.equal(verifyVerificationToken(`${expiredPayload}.${expiredSig}`).reason, 'expired');

    // GET /api/verify-email with valid token renders confirmation form without Cinzel
    const resGetOk = createMockRes();
    await verifyEmailHandler({ method: 'GET', query: { token }, headers: {} }, resGetOk);
    assert.equal(resGetOk.statusCode, 200);
    assert.match(String(resGetOk.body), /<form method="POST" action="\/api\/verify-email">/);
    assert.doesNotMatch(String(resGetOk.body), /\bCinzel\b/i);

    // GET /api/verify-email with invalid token -> 400
    const resGetBad = createMockRes();
    await verifyEmailHandler({ method: 'GET', query: { token: 'bad' }, headers: {} }, resGetBad);
    assert.equal(resGetBad.statusCode, 400);

    // POST /api/verify-email JSON with invalid token -> 400 JSON
    const resPostBad = createMockRes();
    await verifyEmailHandler(
      {
        method: 'POST',
        headers: { accept: 'application/json', 'content-type': 'application/json' },
        body: { token: 'bad' },
      },
      resPostBad
    );
    assert.equal(resPostBad.statusCode, 400);
    assert.equal(resPostBad.body.success, false);
  });
});

test('/api/verify-captcha GET returns public siteKey only and never exposes secret', async () => {
  await withEnv(
    {
      TURNSTILE_SITE_KEY: '0x4TESTSITEKEY123',
      TURNSTILE_SECRET_KEY: '0x4SUPERSECRET999',
    },
    async () => {
      const res = createMockRes();
      await verifyCaptchaHandler({ method: 'GET', headers: {} }, res);
      assert.equal(res.statusCode, 200);
      assert.equal(res.body.enabled, true);
      assert.equal(res.body.siteKey, '0x4TESTSITEKEY123');
      assert.equal('secret' in res.body, false);
      assert.doesNotMatch(JSON.stringify(res.body), /SUPERSECRET/);
    }
  );
});

test('/api/verify-captcha validates tokens, hostnames, actions, and fails closed', async () => {
  // Missing token -> 400
  const missing = await verifyTurnstileToken({
    token: '',
    action: 'login',
    env: { TURNSTILE_SECRET_KEY: 'sec' },
  });
  assert.equal(missing.success, false);
  assert.equal(missing.status, 400);
  assert.equal(missing.code, 'missing_token');

  // Invalid action -> 400
  const badAction = await verifyTurnstileToken({
    token: 'tok_123',
    action: 'invalid_action',
    env: { TURNSTILE_SECRET_KEY: 'sec' },
  });
  assert.equal(badAction.success, false);
  assert.equal(badAction.status, 400);
  assert.equal(badAction.code, 'invalid_action');

  // Missing secret -> 503 fail-closed
  const noSecret = await verifyTurnstileToken({
    token: 'tok_123',
    action: 'signup',
    env: {},
  });
  assert.equal(noSecret.success, false);
  assert.equal(noSecret.status, 503);

  // Production allowlist NEVER includes localhost even if configured
  const prodHosts = getAllowedHostnames({
    VERCEL_ENV: 'production',
    TURNSTILE_HOSTNAMES: 'takuna.com.br,localhost,127.0.0.1',
  });
  assert.equal(prodHosts.has('takuna.com.br'), true);
  assert.equal(prodHosts.has('localhost'), false);
  assert.equal(prodHosts.has('127.0.0.1'), false);

  // Valid production token with matching hostname and action -> 200
  const validRes = await verifyTurnstileToken({
    token: 'tok_valid_123',
    action: 'signup',
    remoteIp: '203.0.113.5',
    env: {
      VERCEL_ENV: 'production',
      TURNSTILE_SECRET_KEY: 'sec_prod',
      TURNSTILE_HOSTNAMES: 'takuna.com.br,www.takuna.com.br',
    },
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        success: true,
        hostname: 'takuna.com.br',
        action: 'signup',
      }),
    }),
  });
  assert.equal(validRes.success, true);
  assert.equal(validRes.hostname, 'takuna.com.br');
  assert.equal(validRes.action, 'signup');

  // Hostname mismatch in production -> 403
  const hostMismatch = await verifyTurnstileToken({
    token: 'tok_wrong_host',
    action: 'login',
    env: {
      VERCEL_ENV: 'production',
      TURNSTILE_SECRET_KEY: 'sec_prod',
      TURNSTILE_HOSTNAMES: 'takuna.com.br',
    },
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        success: true,
        hostname: 'evil.example.com',
        action: 'login',
      }),
    }),
  });
  assert.equal(hostMismatch.success, false);
  assert.equal(hostMismatch.status, 403);
  assert.equal(hostMismatch.code, 'hostname_mismatch');

  // Action mismatch -> 403
  const actionMismatch = await verifyTurnstileToken({
    token: 'tok_wrong_action',
    action: 'signup',
    env: {
      VERCEL_ENV: 'production',
      TURNSTILE_SECRET_KEY: 'sec_prod',
      TURNSTILE_HOSTNAMES: 'takuna.com.br',
    },
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        success: true,
        hostname: 'takuna.com.br',
        action: 'login',
      }),
    }),
  });
  assert.equal(actionMismatch.success, false);
  assert.equal(actionMismatch.status, 403);
  assert.equal(actionMismatch.code, 'action_mismatch');

  // Network error -> fail-closed 403
  const netErr = await verifyTurnstileToken({
    token: 'tok_net_err',
    action: 'login',
    env: {
      VERCEL_ENV: 'production',
      TURNSTILE_SECRET_KEY: 'sec_prod',
      TURNSTILE_HOSTNAMES: 'takuna.com.br',
    },
    fetchImpl: async () => {
      throw new Error('ECONNRESET');
    },
  });
  assert.equal(netErr.success, false);
  assert.equal(netErr.status, 403);
  assert.equal(netErr.code, 'siteverify_network_error');

  // Rate limit triggers after 30 requests
  resetRateLimitStore();
  let limited = false;
  for (let i = 0; i < 31; i += 1) {
    limited = isRateLimited('198.51.100.42', 1_000_000);
  }
  assert.equal(limited, true);
  resetRateLimitStore();
});

test('/api/reset-password enforces POST, validates email, preserves anti-enumeration, and sends Takuna email via Resend', async () => {
  const resGet = createMockRes();
  await resetPasswordHandler({ method: 'GET', headers: {} }, resGet);
  assert.equal(resGet.statusCode, 405);

  // Invalid email -> 400
  const invalid = await processPasswordResetRequest({ email: 'not-an-email' });
  assert.equal(invalid.ok, false);
  assert.equal(invalid.status, 400);

  // Non-existent email (no oobLink) -> generic 200 without sending email
  let emailSentCount = 0;
  const unknown = await processPasswordResetRequest(
    { email: 'unknown@example.com', origin: 'https://takuna.com.br' },
    {
      generateLinkImpl: async () => ({ oobLink: null }),
      sendEmailImpl: async () => {
        emailSentCount += 1;
        return { ok: true };
      },
    }
  );
  assert.equal(unknown.ok, true);
  assert.equal(unknown.sent, false);
  assert.equal(emailSentCount, 0);

  // Existing email -> sends password_reset via Resend with branded /redefinir-senha?oobCode=... URL
  let capturedSend = null;
  const known = await processPasswordResetRequest(
    { email: 'Player@Example.com', origin: 'https://takuna.com.br' },
    {
      generateLinkImpl: async (email, opts) => {
        assert.equal(email, 'player@example.com');
        assert.equal(opts.continueUrl, 'https://takuna.com.br/');
        return { oobLink: 'https://kidslearncode-f3a53.firebaseapp.com/__/auth/action?mode=resetPassword&oobCode=abc123' };
      },
      sendEmailImpl: async (args) => {
        capturedSend = args;
        return { ok: true, provider: 'resend' };
      },
    }
  );
  assert.equal(known.ok, true);
  assert.equal(known.sent, true);
  assert.equal(capturedSend.to, 'player@example.com');
  assert.equal(capturedSend.type, 'password_reset');
  assert.equal(capturedSend.payload.resetUrl, 'https://takuna.com.br/redefinir-senha?oobCode=abc123');

  // Server-side verify & confirm pass authorized Referer and handle errors
  let capturedReq = null;
  const verified = await processPasswordResetAction(
    { action: 'verify', oobCode: 'abc123', origin: 'https://takuna.com.br' },
    {
      apiKey: 'AIzaTestKey',
      fetchImpl: async (url, init) => {
        capturedReq = { url, init };
        return {
          ok: true,
          status: 200,
          json: async () => ({ email: 'player@example.com' })
        };
      }
    }
  );
  assert.equal(verified.ok, true);
  assert.equal(verified.email, 'player@example.com');
  assert.equal(capturedReq.init.headers.Referer, 'https://takuna.com.br/');

  const weakPwd = await processPasswordResetAction(
    { action: 'confirm', oobCode: 'abc123', newPassword: '123' },
    { apiKey: 'AIzaTestKey' }
  );
  assert.equal(weakPwd.ok, false);
  assert.equal(weakPwd.status, 400);
  assert.equal(weakPwd.code, 'WEAK_PASSWORD');

  const expired = await processPasswordResetAction(
    { action: 'confirm', oobCode: 'old', newPassword: 'newpassword123' },
    {
      apiKey: 'AIzaTestKey',
      fetchImpl: async () => ({
        ok: false,
        status: 400,
        json: async () => ({ error: { message: 'EXPIRED_OOB_CODE' } })
      })
    }
  );
  assert.equal(expired.ok, false);
  assert.equal(expired.status, 400);
  assert.equal(expired.code, 'EXPIRED_OOB_CODE');
});

test('validate-coupon: syncs PERCENTAGE and FIXED coupons from AbacatePay v2 API and rejects inactive/exhausted', async () => {
  clearAbacatePayCouponCache();

  // PERCENTAGE in AbacatePay v2 (1000 = 10%)
  const pct = evaluateAbacatePayCoupon(
    { id: 'TAKUNA10', discountKind: 'PERCENTAGE', discount: 1000, status: 'ACTIVE', maxRedeems: -1, redeemsCount: 0 },
    'individual'
  );
  assert.equal(pct.valid, true);
  assert.equal(pct.code, 'TAKUNA10');
  assert.equal(pct.discountPercent, 10);
  assert.equal(pct.finalPriceCents, 1431);
  assert.equal(pct.isFree, false);

  // FIXED in AbacatePay v2 (1000 = R$ 10,00)
  const fixed = evaluateAbacatePayCoupon(
    { id: 'MENOS10', discountKind: 'FIXED', discount: 1000, status: 'ACTIVE', maxRedeems: 50, redeemsCount: 5 },
    'individual'
  );
  assert.equal(fixed.valid, true);
  assert.equal(fixed.finalPriceCents, 590);
  assert.equal(fixed.discountCents, 1000);

  // Disabled coupon -> rejected
  const disabled = evaluateAbacatePayCoupon(
    { id: 'OLD10', discountKind: 'PERCENTAGE', discount: 1000, status: 'DISABLED' },
    'individual'
  );
  assert.equal(disabled.valid, false);

  // Exhausted maxRedeems -> rejected
  const exhausted = evaluateAbacatePayCoupon(
    { id: 'LIMIT1', discountKind: 'PERCENTAGE', discount: 1000, status: 'ACTIVE', maxRedeems: 1, redeemsCount: 1 },
    'individual'
  );
  assert.equal(exhausted.valid, false);

  // evaluateCouponAsync queries AbacatePay when not in PROMO_COUPONS
  const asyncRes = await evaluateCouponAsync('takuna10', 'family', {
    env: { PROMO_COUPONS: '', ABACATEPAY_API_KEY: 'abc_test_key' },
    fetchImpl: async (url) => {
      assert.match(String(url), /\/v2\/coupons\/get\?id=TAKUNA10/);
      return {
        ok: true,
        json: async () => ({
          success: true,
          data: {
            id: 'TAKUNA10',
            discountKind: 'PERCENTAGE',
            discount: 1000,
            status: 'ACTIVE',
            maxRedeems: -1,
            redeemsCount: 0,
          },
        }),
      };
    },
  });
  assert.equal(asyncRes.valid, true);
  assert.equal(asyncRes.source, 'abacatepay');
  assert.equal(asyncRes.discountPercent, 10);
  assert.equal(asyncRes.finalPriceCents, 4491);
  clearAbacatePayCouponCache();
});

test('subscriptionStatus: enforces 30-day window, stacking renewals, legacy activatedAt, and unlimited admin/coupons', () => {
  const dayMs = 24 * 60 * 60 * 1000;
  const baseNow = Date.parse('2026-12-01T12:00:00.000Z');

  // Admin is always active and unlimited
  const adminInfo = evaluateSubscriptionStatus(null, { isAdmin: true, nowMs: baseNow });
  assert.equal(adminInfo.active, true);
  assert.equal(adminInfo.unlimited, true);

  // 100% free coupon never expires
  const couponInfo = evaluateSubscriptionStatus(
    { status: 'active', plan: 'coupon', billingId: 'COUPON_FREE100', couponCode: 'FREE100', amountCents: 0, activatedAt: '2025-01-01T00:00:00.000Z' },
    { nowMs: baseNow }
  );
  assert.equal(couponInfo.active, true);
  assert.equal(couponInfo.unlimited, true);

  // Legacy Pix account without expiresAt counts 30 days from activatedAt
  const legacyActive = evaluateSubscriptionStatus(
    { status: 'active', plan: 'pix_abacatepay', activatedAt: new Date(baseNow - 10 * dayMs).toISOString() },
    { nowMs: baseNow }
  );
  assert.equal(legacyActive.active, true);
  assert.equal(legacyActive.expired, false);
  assert.equal(legacyActive.daysRemaining, 20);

  const legacyExpired = evaluateSubscriptionStatus(
    { status: 'active', plan: 'pix_abacatepay', activatedAt: new Date(baseNow - 31 * dayMs).toISOString() },
    { nowMs: baseNow }
  );
  assert.equal(legacyExpired.active, false);
  assert.equal(legacyExpired.expired, true);
  assert.equal(legacyExpired.daysRemaining, 0);

  // Renewing 5 days before expiry stacks +30 days on top of current expiresAt (total 35 days)
  const existingExp = new Date(baseNow + 5 * dayMs).toISOString();
  const stackedExp = computeNextExpiresAtIso(
    { fields: { status: { stringValue: 'active' }, plan: { stringValue: 'pix_abacatepay' }, expiresAt: { stringValue: existingExp } } },
    { nowMs: baseNow, plan: 'pix_abacatepay', amountCents: 1590 }
  );
  const stackedInfo = evaluateSubscriptionStatus(
    { status: 'active', plan: 'pix_abacatepay', expiresAt: stackedExp },
    { nowMs: baseNow }
  );
  assert.equal(stackedInfo.active, true);
  assert.equal(stackedInfo.daysRemaining, 35);
});
