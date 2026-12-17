/**
 * Utilitário compartilhado para calcular validade de 30 dias das assinaturas.
 * Regras:
 * - Contas Admin, cupons 100% grátis (amountCents === 0 / plan coupon) e liberações manuais do Admin não expiram.
 * - Pagamentos Pix (individual ou família) têm validade de 30 dias a partir do pagamento
 *   (usando expiresAt quando presente, ou activatedAt + 30 dias para contas anteriores).
 */

export const SUBSCRIPTION_DURATION_DAYS = 30;
export const SUBSCRIPTION_DURATION_MS = SUBSCRIPTION_DURATION_DAYS * 24 * 60 * 60 * 1000;

export function isUnlimitedSubscriptionRecord(record) {
  if (!record || typeof record !== 'object') return false;
  if (record.unlimited === true || record.neverExpires === true) return true;

  const plan = String(record.plan || '').trim().toLowerCase();
  const billingId = String(record.billingId || '').trim().toUpperCase();

  if (
    plan.includes('coupon') ||
    plan.includes('admin') ||
    plan.includes('manual') ||
    plan.includes('free') ||
    plan.includes('lifetime') ||
    plan.includes('vitalicio') ||
    billingId.startsWith('COUPON_') ||
    billingId.startsWith('ADMIN_')
  ) {
    return true;
  }

  if (record.amountCents !== undefined && record.amountCents !== null && Number(record.amountCents) === 0 && record.couponCode) {
    return true;
  }

  return false;
}

export function isFamilyPlanName(plan) {
  const clean = String(plan || '').trim().toLowerCase();
  return clean.includes('family') || clean.includes('familia');
}

export function evaluateSubscriptionStatus(subscription, { isAdmin = false, nowMs = Date.now() } = {}) {
  if (isAdmin) {
    return {
      active: true,
      expired: false,
      unlimited: true,
      hadPreviousPayment: true,
      daysRemaining: null,
      expiresAt: null,
      activatedAt: subscription?.activatedAt || null,
      plan: 'admin',
      planType: 'individual'
    };
  }

  if (!subscription || typeof subscription !== 'object') {
    return {
      active: false,
      expired: false,
      unlimited: false,
      hadPreviousPayment: false,
      daysRemaining: 0,
      expiresAt: null,
      activatedAt: null,
      plan: '',
      planType: 'individual'
    };
  }

  const status = String(subscription.status || '').trim().toLowerCase();
  const plan = String(subscription.plan || '').trim();
  const planType = isFamilyPlanName(plan) ? 'family' : 'individual';
  const activatedAt = subscription.activatedAt || subscription.paidAt || null;
  const hasAnyPaymentRecord = Boolean(
    status === 'active' ||
    status === 'expired' ||
    activatedAt ||
    subscription.expiresAt ||
    subscription.billingId
  );

  if (status !== 'active') {
    return {
      active: false,
      expired: status === 'expired' || hasAnyPaymentRecord,
      unlimited: false,
      hadPreviousPayment: hasAnyPaymentRecord,
      daysRemaining: 0,
      expiresAt: subscription.expiresAt || null,
      activatedAt,
      plan,
      planType
    };
  }

  if (isUnlimitedSubscriptionRecord(subscription)) {
    return {
      active: true,
      expired: false,
      unlimited: true,
      hadPreviousPayment: true,
      daysRemaining: null,
      expiresAt: null,
      activatedAt,
      plan,
      planType
    };
  }

  let expiresAtMs = null;
  if (subscription.expiresAt) {
    const parsed = Date.parse(String(subscription.expiresAt));
    if (Number.isFinite(parsed)) expiresAtMs = parsed;
  }
  if (expiresAtMs === null && activatedAt) {
    const parsedActivated = Date.parse(String(activatedAt));
    if (Number.isFinite(parsedActivated)) {
      expiresAtMs = parsedActivated + SUBSCRIPTION_DURATION_MS;
    }
  }

  // Fallback defensivo caso exista status active sem datas válidas
  if (expiresAtMs === null) {
    return {
      active: true,
      expired: false,
      unlimited: false,
      hadPreviousPayment: true,
      daysRemaining: SUBSCRIPTION_DURATION_DAYS,
      expiresAt: null,
      activatedAt,
      plan,
      planType
    };
  }

  const remainingMs = expiresAtMs - nowMs;
  const expiresAtIso = new Date(expiresAtMs).toISOString();

  if (remainingMs <= 0) {
    return {
      active: false,
      expired: true,
      unlimited: false,
      hadPreviousPayment: true,
      daysRemaining: 0,
      expiresAt: expiresAtIso,
      activatedAt,
      plan,
      planType
    };
  }

  const daysRemaining = Math.max(1, Math.ceil(remainingMs / (24 * 60 * 60 * 1000)));
  return {
    active: true,
    expired: false,
    unlimited: false,
    hadPreviousPayment: true,
    daysRemaining,
    expiresAt: expiresAtIso,
    activatedAt,
    plan,
    planType
  };
}

export function formatDaysRemainingLabel(daysRemaining) {
  const n = Math.max(0, Math.floor(Number(daysRemaining) || 0));
  if (n <= 0) return 'Assinatura expirada';
  return n === 1 ? '1 dia restante' : `${n} dias restantes`;
}
