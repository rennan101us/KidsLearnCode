/**
 * Vercel Serverless Function: /api/client-error
 * Recebe relatórios anônimos de erros JavaScript em produção (window.onerror / unhandledrejection)
 * e registra em JSON estruturado nos Vercel Runtime Logs, com rate-limit por IP.
 */

import { checkRateLimit, getClientIp } from './_firebase-admin.js';

function cleanStr(val, maxLen = 300) {
  return String(val || '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`client-error:${ip}`, { max: 20, windowMs: 5 * 60_000 });
  if (!rl.allowed) {
    res.status(429).end();
    return;
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }
  if (!body || typeof body !== 'object') {
    res.status(400).end();
    return;
  }

  const message = cleanStr(body.message, 400);
  if (!message) {
    res.status(400).end();
    return;
  }

  const record = {
    type: 'CLIENT_ERROR',
    ts: new Date().toISOString(),
    message,
    source: cleanStr(body.source, 240),
    line: Number.isFinite(Number(body.line)) ? Number(body.line) : null,
    col: Number.isFinite(Number(body.col)) ? Number(body.col) : null,
    stack: cleanStr(body.stack, 1200),
    context: cleanStr(body.context, 120),
    path: cleanStr(body.path, 160),
    viewport: cleanStr(body.viewport, 32),
    ua: cleanStr(req.headers['user-agent'], 220)
  };

  console.error(JSON.stringify(record));
  res.status(204).end();
}
