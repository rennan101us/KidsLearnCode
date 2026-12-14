#!/usr/bin/env node
/**
 * deploy-firestore-rules.mjs
 * Publica `firestore.rules` diretamente no Cloud Firestore usando a API oficial
 * Firebase Rules v1 + Service Account local (`serviceAccountKey.json`).
 * Usa `curl` nativo do sistema (com suporte automático a Keychain/proxy) e passa
 * tokens/payloads exclusivamente via stdin (nunca em argumentos de processo).
 */
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const rulesPath = path.join(rootDir, 'firestore.rules');
const saPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || path.join(rootDir, 'serviceAccountKey.json');

function base64url(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function curlRequest({ method = 'GET', url, headers = {}, body = null }) {
  const tmpFile = body !== null
    ? path.join(os.tmpdir(), `klc-fb-req-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}.tmp`)
    : null;

  try {
    if (tmpFile) {
      fs.writeFileSync(tmpFile, body, { mode: 0o600 });
    }
    const configLines = [
      'silent',
      'show-error',
      `request = "${method}"`,
      `url = "${url}"`,
      'write-out = "\\n%{http_code}"'
    ];
    for (const [k, v] of Object.entries(headers)) {
      configLines.push(`header = "${k}: ${String(v).replace(/"/g, '\\"')}"`);
    }
    if (tmpFile) {
      configLines.push(`data-binary = "@${tmpFile}"`);
    }

    const out = execFileSync('curl', ['--config', '-'], {
      input: configLines.join('\n') + '\n',
      encoding: 'utf8',
      maxBuffer: 10 * 1024 * 1024
    });

    const lastNewline = out.lastIndexOf('\n');
    const status = parseInt(out.slice(lastNewline + 1).trim(), 10);
    const responseText = lastNewline >= 0 ? out.slice(0, lastNewline) : out;
    let json = null;
    try {
      json = JSON.parse(responseText);
    } catch (_) {}
    return { ok: status >= 200 && status < 300, status, text: responseText, json };
  } finally {
    if (tmpFile && fs.existsSync(tmpFile)) {
      try { fs.unlinkSync(tmpFile); } catch (_) {}
    }
  }
}

function getAccessToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64url(JSON.stringify({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/firebase https://www.googleapis.com/auth/cloud-platform',
    aud: sa.token_uri || 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600
  }));
  const signingInput = `${header}.${claim}`;
  const signature = crypto
    .createSign('RSA-SHA256')
    .update(signingInput)
    .sign(sa.private_key);
  const jwt = `${signingInput}.${base64url(signature)}`;

  const formBody = new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    assertion: jwt
  }).toString();

  const res = curlRequest({
    method: 'POST',
    url: sa.token_uri || 'https://oauth2.googleapis.com/token',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formBody
  });

  if (!res.ok || !res.json?.access_token) {
    throw new Error(`Falha ao obter token OAuth2 (${res.status}): ${res.json?.error_description || res.json?.error || res.text}`);
  }
  return res.json.access_token;
}

function main() {
  if (!fs.existsSync(rulesPath)) {
    throw new Error(`Arquivo firestore.rules não encontrado em: ${rulesPath}`);
  }
  if (!fs.existsSync(saPath)) {
    throw new Error(`Arquivo de credenciais não encontrado em: ${saPath}`);
  }

  const sa = JSON.parse(fs.readFileSync(saPath, 'utf8'));
  const projectId = sa.project_id;
  if (!projectId || !sa.client_email || !sa.private_key) {
    throw new Error('serviceAccountKey.json inválido (project_id/client_email/private_key ausentes).');
  }

  const rulesSource = fs.readFileSync(rulesPath, 'utf8');
  console.log(`[Firestore Rules] Autenticando no projeto ${projectId}...`);
  const token = getAccessToken(sa);

  // 1. Cria novo ruleset (valida sintaxe automaticamente na API do Google)
  console.log('[Firestore Rules] Validando e enviando firestore.rules...');
  const createRes = curlRequest({
    method: 'POST',
    url: `https://firebaserules.googleapis.com/v1/projects/${projectId}/rulesets`,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      source: {
        files: [
          {
            name: 'firestore.rules',
            content: rulesSource
          }
        ]
      }
    })
  });

  if (!createRes.ok || !createRes.json?.name) {
    throw new Error(`Erro ao criar ruleset (${createRes.status}): ${createRes.text}`);
  }

  const rulesetName = createRes.json.name;
  console.log(`[Firestore Rules] Ruleset criado: ${rulesetName}`);

  // 2. Publica na release cloud.firestore
  const releaseName = `projects/${projectId}/releases/cloud.firestore`;
  const patchRes = curlRequest({
    method: 'PATCH',
    url: `https://firebaserules.googleapis.com/v1/${releaseName}`,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      release: {
        name: releaseName,
        rulesetName
      },
      updateMask: 'rulesetName'
    })
  });

  if (!patchRes.ok) {
    throw new Error(`Erro ao atualizar release cloud.firestore (${patchRes.status}): ${patchRes.text}`);
  }

  console.log(`[Firestore Rules] Publicado com sucesso em ${releaseName}!`);
  console.log(`[Firestore Rules] Update time: ${patchRes.json?.updateTime || 'agora'}`);
}

try {
  main();
} catch (err) {
  console.error('[Firestore Rules] FALHA:', err.message || err);
  process.exit(1);
}
