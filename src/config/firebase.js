/**
 * Firebase Configuration & SDK Bootstrap - KidsLearnCode
 * Projeto: kidslearncode-f3a53
 * - Em produção (Vercel), carrega a API Key via /api/firebase-config (Vercel Environment Variables)
 * - Em desenvolvimento local sem Vercel CLI, usa fallback de ./firebase.local.js (ignorado pelo .gitignore)
 * - Nenhuma API Key fica hardcoded no repositório Git.
 */

import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as fbSignOut,
  sendPasswordResetEmail,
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
  'https://kids-learn-code.vercel.app',
  'https://kidslearncode-f3a53.firebaseapp.com',
  'http://localhost:8000',
  'http://127.0.0.1:8000'
];

// Limite rígido de jogadores por ilha no Multiplayer P2P (Host + até 3 amigos = 4 players)
export const MAX_PLAYERS_PER_ISLAND = 4;

// Contas administrativas iniciais (bootstrap de segurança - o role oficial fica no Firestore)
export const BOOTSTRAP_ADMIN_EMAILS = [
  'rennancr93@gmail.com',
  'eduardasa@gmail.com'
];

// Configuração ICE para WebRTC P2P (múltiplos STUN públicos)
export const P2P_ICE_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' }
  ],
  iceCandidatePoolSize: 6
};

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
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  fbSignOut,
  sendPasswordResetEmail,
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
