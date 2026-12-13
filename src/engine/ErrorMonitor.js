/**
 * ErrorMonitor — Captura global leve de erros em produção (sem PII).
 * Envia no máximo 8 relatórios únicos por sessão para /api/client-error (Vercel Runtime Logs).
 */

const MAX_REPORTS_PER_SESSION = 8;
const seenFingerprints = new Set();
let reportCount = 0;
let initialized = false;

function isLocalDev() {
  if (typeof window === 'undefined') return true;
  const host = String(window.location?.hostname || '').toLowerCase();
  return host === 'localhost' || host === '127.0.0.1' || host === '' || host.endsWith('.local');
}

function sendPayload(payload) {
  if (isLocalDev()) return;
  if (reportCount >= MAX_REPORTS_PER_SESSION) return;

  const fingerprint = `${payload.context}|${payload.message}|${payload.source}|${payload.line}`;
  if (seenFingerprints.has(fingerprint)) return;
  seenFingerprints.add(fingerprint);
  reportCount += 1;

  const serialized = JSON.stringify(payload);
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([serialized], { type: 'application/json' });
      if (navigator.sendBeacon('/api/client-error', blob)) return;
    }
  } catch {}

  try {
    fetch('/api/client-error', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: serialized,
      keepalive: true
    }).catch(() => {});
  } catch {}
}

export function reportClientError(err, context = 'manual') {
  const message = String(err?.message || err || 'Unknown error').slice(0, 400);
  const stack = String(err?.stack || '').slice(0, 1200);
  sendPayload({
    message,
    source: '',
    line: null,
    col: null,
    stack,
    context: String(context || 'manual').slice(0, 120),
    path: typeof window !== 'undefined' ? String(window.location?.pathname || '') : '',
    viewport: typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : ''
  });
}

export function initErrorMonitor() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  window.addEventListener('error', (event) => {
    const message = String(event?.message || event?.error?.message || 'Script error').slice(0, 400);
    if (!message || message === 'Script error.') return;
    sendPayload({
      message,
      source: String(event?.filename || '').slice(0, 240),
      line: Number.isFinite(event?.lineno) ? event.lineno : null,
      col: Number.isFinite(event?.colno) ? event.colno : null,
      stack: String(event?.error?.stack || '').slice(0, 1200),
      context: 'window.onerror',
      path: String(window.location?.pathname || ''),
      viewport: `${window.innerWidth}x${window.innerHeight}`
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event?.reason;
    const message = String(reason?.message || reason || 'Unhandled promise rejection').slice(0, 400);
    sendPayload({
      message,
      source: '',
      line: null,
      col: null,
      stack: String(reason?.stack || '').slice(0, 1200),
      context: 'unhandledrejection',
      path: String(window.location?.pathname || ''),
      viewport: `${window.innerWidth}x${window.innerHeight}`
    });
  });
}
