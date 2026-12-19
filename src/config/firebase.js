/**
 * Firebase Configuration & SDK Bootstrap - KidsLearnCode
 * Projeto: kidslearncode-f3a53
 * - Em produção (Vercel), carrega a API Key via /api/firebase-config (Vercel Environment Variables)
 * - Em desenvolvimento local sem Vercel CLI, usa fallback de ./firebase.local.js (ignorado pelo .gitignore)
 * - Nenhuma API Key fica hardcoded no repositório Git.
 */

import { initializeApp, getApps, getApp, deleteApp } from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as fbSignOut,
  sendPasswordResetEmail,
  verifyPasswordResetCode,
  confirmPasswordReset,
  sendEmailVerification,
  updatePassword as fbUpdatePassword,
  updateProfile,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence
} from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  getDocs,
  onSnapshot,
  serverTimestamp,
  increment,
  writeBatch,
  Timestamp
} from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js';

export const AUTHORIZED_APP_ORIGINS = [
  'https://takuna.com.br',
  'https://www.takuna.com.br',
  'https://kids-learn-code.vercel.app',
  'https://kidslearncode-f3a53.firebaseapp.com',
  'http://localhost:8000',
  'http://127.0.0.1:8000'
];

// Limite rígido de jogadores por ilha no Multiplayer P2P (Host + até 3 amigos = 4 players)
export const MAX_PLAYERS_PER_ISLAND = 4;

// Contas administrativas autorizadas (exclusivamente estes e-mails possuem acesso Admin)
export const BOOTSTRAP_ADMIN_EMAILS = [
  'rennancr93@gmail.com',
  'breno25@gmail.com'
];

// Configuração ICE base para WebRTC P2P (STUN públicos — TURN é resolvido dinamicamente via /api/turn-credentials)
export const P2P_ICE_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' }
  ],
  iceCandidatePoolSize: 6
};

let _cachedIceConfig = null;
let _cachedIceConfigAt = 0;
const ICE_CACHE_TTL_MS = 5 * 60 * 1000;

export async function resolveP2PIceConfig() {
  const now = Date.now();
  if (_cachedIceConfig && (now - _cachedIceConfigAt) < ICE_CACHE_TTL_MS) {
    return _cachedIceConfig;
  }
  try {
    const res = await fetch('/api/turn-credentials', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.iceServers) && data.iceServers.length > 0) {
        _cachedIceConfig = {
          iceServers: data.iceServers,
          iceCandidatePoolSize: data.iceCandidatePoolSize || 6
        };
        _cachedIceConfigAt = now;
        return _cachedIceConfig;
      }
    }
  } catch (_) {}
  return P2P_ICE_CONFIG;
}

async function resolveFirebaseConfig() {
  // 1. Produção / Vercel: busca configuração dinâmica da Vercel Serverless Function
  try {
    const res = await fetch('/api/firebase-config', { cache: 'default' });
    if (res.ok) {
      const cfg = await res.json();
      if (cfg && cfg.apiKey) return cfg;
    }
  } catch (_) {}

  // 2. Fallback local (apenas localhost sem `vercel dev`): importa ./firebase.local.js (gitignored)
  try {
    const localMod = await import('./firebase.local.js');
    if (localMod?.FIREBASE_LOCAL_CONFIG?.apiKey) {
      return localMod.FIREBASE_LOCAL_CONFIG;
    }
  } catch (_) {}

  throw new Error('Configuração do Firebase indisponível. Verifique FIREBASE_API_KEY nas variáveis de ambiente do Vercel.');
}

export const FIREBASE_CONFIG = await resolveFirebaseConfig();

// Inicialização singleton
export const firebaseApp = getApps().length ? getApp() : initializeApp(FIREBASE_CONFIG);
export const firebaseAuth = getAuth(firebaseApp);
export const firestoreDb = getFirestore(firebaseApp);

// Garante persistência local da sessão
setPersistence(firebaseAuth, browserLocalPersistence).catch(() => {});

// Re-exporta utilitários do SDK para consumo centralizado no projeto
export {
  initializeApp,
  deleteApp,
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  fbSignOut,
  sendPasswordResetEmail,
  verifyPasswordResetCode,
  confirmPasswordReset,
  sendEmailVerification,
  fbUpdatePassword,
  updateProfile,
  onAuthStateChanged,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  getDocs,
  onSnapshot,
  serverTimestamp,
  increment,
  writeBatch,
  Timestamp
};
