/**
 * Firebase Configuration & SDK Bootstrap - KidsLearnCode
 * Projeto: kidslearncode-f3a53
 * Domínios autorizados: localhost, 127.0.0.1, https://kids-learn-code.vercel.app
 *
 * Usa Firebase JS SDK v11 Modular via gstatic CDN (compatível com ESM nativo sem bundler).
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

export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCi3A_7evHTkWRUL3lztzLQ7vOtauJKqI4',
  authDomain: 'kidslearncode-f3a53.firebaseapp.com',
  projectId: 'kidslearncode-f3a53',
  storageBucket: 'kidslearncode-f3a53.firebasestorage.app',
  messagingSenderId: '123006736235',
  appId: '1:123006736235:web:cf958cd685392ad1fbde2e'
};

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

// Configuração ICE para WebRTC P2P (múltiplos STUN públicos + suporte opcional a TURN)
export const P2P_ICE_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' }
  ],
  iceCandidatePoolSize: 6
};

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
