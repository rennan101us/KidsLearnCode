/**
 * Script de Migração para o Google Firebase (kidslearncode-f3a53)
 * - Importa os usuários de server/data/users_and_saves.json preservando hashes bcrypt (sem reset de senha!)
 * - Importa perfis (/users/{uid}) e saves pessoais (/game_saves/{uid})
 * - Importa a Ilha Oficial de server/data/global_world_map.json em chunks de 200 KB (/world_maps/global/chunks/*)
 *
 * Uso:
 *   npm install firebase-admin
 *   GOOGLE_APPLICATION_CREDENTIALS=./serviceAccountKey.json node tools/migrate-to-firebase.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const USERS_FILE = path.join(ROOT_DIR, 'server', 'data', 'users_and_saves.json');
const GLOBAL_MAP_FILE = path.join(ROOT_DIR, 'server', 'data', 'global_world_map.json');

const MAP_CHUNK_SIZE = 200_000;
const ADMIN_EMAILS = new Set(['rennancr93@gmail.com', 'eduardasa@gmail.com']);

async function main() {
  let initializeApp, cert, getAuth, getFirestore, FieldValue;
  try {
    ({ initializeApp, cert } = await import('firebase-admin/app'));
    ({ getAuth } = await import('firebase-admin/auth'));
    ({ getFirestore, FieldValue } = await import('firebase-admin/firestore'));
  } catch (_) {
    console.error('Erro: pacote "firebase-admin" não encontrado. Rode: npm install --no-save firebase-admin');
    process.exit(1);
  }

  const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || path.join(ROOT_DIR, 'serviceAccountKey.json');
  if (!fs.existsSync(credPath)) {
    console.error(`Erro: arquivo de credenciais não encontrado em: ${credPath}`);
    console.error('Baixe a chave privada em: Console Firebase > Configurações do Projeto > Contas de serviço > Gerar nova chave privada.');
    process.exit(1);
  }

  const serviceAccount = JSON.parse(fs.readFileSync(credPath, 'utf8'));
  initializeApp({
    credential: cert(serviceAccount),
    projectId: 'kidslearncode-f3a53'
  });

  const auth = getAuth();
  const db = getFirestore();

  // =========================================================================
  // 1. Migração de Usuários (Firebase Auth com bcrypt) + Perfis + Saves
  // =========================================================================
  if (fs.existsSync(USERS_FILE)) {
    const raw = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
    const authUsers = Array.isArray(raw.auth_users) ? raw.auth_users : Object.values(raw.auth_users || {});
    const profilesList = Array.isArray(raw.profiles) ? raw.profiles : Object.values(raw.profiles || {});
    const savesList = Array.isArray(raw.game_saves) ? raw.game_saves : Object.values(raw.game_saves || {});

    const profileById = new Map();
    for (const p of profilesList) {
      if (p?.id) profileById.set(p.id, p);
    }

    const saveByUserId = new Map();
    for (const s of savesList) {
      const uid = s?.user_id || s?.userId || s?.id;
      if (uid) saveByUserId.set(uid, s);
    }

    const importBatch = [];
    for (const u of authUsers) {
      if (!u?.id || !u?.email) continue;
      const email = String(u.email).trim().toLowerCase();
      const profile = profileById.get(u.id) || {};
      const record = {
        uid: String(u.id),
        email,
        emailVerified: Boolean(u.email_confirmed_at || u.emailConfirmed || true),
        displayName: profile.nickname || u.nickname || 'Aventureiro'
      };
      if (u.password_hash && String(u.password_hash).startsWith('$2')) {
        record.passwordHash = Buffer.from(String(u.password_hash), 'utf8');
      }
      importBatch.push(record);
    }

    if (importBatch.length > 0) {
      console.log(`Importando ${importBatch.length} contas no Firebase Auth (preservando hashes bcrypt)...`);
      const res = await auth.importUsers(importBatch, {
        hash: { algorithm: 'BCRYPT' }
      });
      console.log(`Auth: ${res.successCount} importados, ${res.failureCount} falhas.`);
      if (res.errors?.length) {
        for (const e of res.errors) {
          console.warn(`  Aviso UID index ${e.index}:`, e.error.message);
        }
      }
    }

    // Grava perfis e saves no Firestore
    let profileCount = 0;
    let saveCount = 0;
    for (const u of authUsers) {
      if (!u?.id) continue;
      const uid = String(u.id);
      const email = String(u.email || '').trim().toLowerCase();
      const p = profileById.get(uid) || {};
      const s = saveByUserId.get(uid) || null;
      const cleanNick = String(p.nickname || u.nickname || 'Aventureiro').trim();
      const isAdmin = p.role === 'admin' || u.role === 'admin' || ADMIN_EMAILS.has(email) || ['rennan', 'duda'].includes(cleanNick.toLowerCase());

      const dragonsArr = Array.isArray(s?.dragons_data?.owned)
        ? s.dragons_data.owned
        : (Array.isArray(s?.dragons?.owned) ? s.dragons.owned : []);
      const completedChallenges = Array.isArray(s?.coding_progress?.completed)
        ? s.coding_progress.completed.length
        : Object.keys(s?.coding_progress?.completed || s?.codingProgress?.completed || {}).length;

      await db.collection('users').doc(uid).set({
        email,
        nickname: cleanNick,
        heroId: p.hero_id || p.heroId || 'char_wolf_hunter_m',
        role: isAdmin ? 'admin' : 'player',
        banned: false,
        x: Number(p.x ?? 320),
        y: Number(p.y ?? 320),
        level: Number(p.level ?? 1),
        xp: Number(p.xp ?? 0),
        gold: Number(p.gold ?? 100),
        dragonsCount: dragonsArr.length,
        challengesCompleted: completedChallenges,
        isMinor: Boolean(u.is_minor || u.isMinor || false),
        parentEmail: u.parent_email || u.parentEmail || null,
        parentConsent: Boolean(u.parent_consent || u.parentConsent || false),
        parentLocked: false,
        dailyLimitMinutes: Number(u.daily_time_limit_minutes || u.dailyLimitMinutes || 0),
        playtimeTodayMinutes: 0,
        playtimeDateKey: new Date().toISOString().slice(0, 10),
        totalPlaytimeMinutes: Number(u.total_playtime_minutes || 0),
        subscription: {
          status: 'free',
          plan: 'free',
          currentPeriodEnd: null
        },
        isOnline: false,
        lastOnline: FieldValue.serverTimestamp(),
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp()
      }, { merge: true });
      profileCount++;

      if (s) {
        await db.collection('game_saves').doc(uid).set({
          userId: uid,
          player: s.player_data || s.player || {},
          inventory: s.inventory_data || s.inventory || {},
          dragons: s.dragons_data || s.dragons || {},
          codingProgress: s.coding_progress || s.codingProgress || {},
          customAvatar: s.custom_avatar || s.customAvatar || s.player_data?.customAvatar || null,
          activeHero: s.active_hero || s.activeHero || p.hero_id || 'char_wolf_hunter_m',
          updatedAt: FieldValue.serverTimestamp()
        }, { merge: true });
        saveCount++;
      }
    }
    console.log(`Firestore: ${profileCount} perfis e ${saveCount} saves migrados.`);
  } else {
    console.warn(`Arquivo não encontrado: ${USERS_FILE}`);
  }

  // =========================================================================
  // 2. Migração da Ilha Oficial (/world_maps/global + chunks de 200 KB)
  // =========================================================================
  if (fs.existsSync(GLOBAL_MAP_FILE)) {
    const rawMap = JSON.parse(fs.readFileSync(GLOBAL_MAP_FILE, 'utf8'));
    const mapObj = rawMap.map_data || rawMap.map || rawMap;
    const serialized = JSON.stringify(mapObj);
    const totalChunks = Math.max(1, Math.ceil(serialized.length / MAP_CHUNK_SIZE));
    const version = Date.now();

    console.log(`Migrando Ilha Oficial (${serialized.length} bytes em ${totalChunks} chunks)...`);
    const batch = db.batch();
    for (let i = 0; i < totalChunks; i++) {
      const chunkData = serialized.slice(i * MAP_CHUNK_SIZE, (i + 1) * MAP_CHUNK_SIZE);
      const chunkRef = db.collection('world_maps').doc('global').collection('chunks').doc(String(i).padStart(4, '0'));
      batch.set(chunkRef, {
        index: i,
        version,
        data: chunkData
      });
    }

    batch.set(db.collection('world_maps').doc('global'), {
      version,
      chunkCount: totalChunks,
      byteLength: serialized.length,
      updatedBy: rawMap.updated_by || 'Admin',
      updatedByUid: 'migration_script',
      updatedAt: FieldValue.serverTimestamp()
    });

    await batch.commit();
    console.log('Ilha Oficial migrada com sucesso!');
  } else {
    console.warn(`Arquivo não encontrado: ${GLOBAL_MAP_FILE}`);
  }

  console.log('Migração concluída!');
  process.exit(0);
}

main().catch((err) => {
  console.error('Erro fatal na migração:', err);
  process.exit(1);
});
