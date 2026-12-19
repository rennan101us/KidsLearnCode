/**
 * FirebaseClient - Motor Oficial de Autenticação e Banco de Dados (Google Firebase)
 * - 100% Firebase Auth (Email/Senha, sem modo visitante) + Cloud Firestore
 * - Ilha Oficial criada pelo Admin salva em chunks seguros (/world_maps/global/chunks/*)
 *   para nunca atingir o limite de 1 MB por documento do Firestore
 * - Economia de 80% de writes no heartbeat parental (flush a cada 5 min + pagehide)
 * - Proteção de modo visita P2P (nunca sobrescreve o save do jogador com a ilha do host)
 */

import {
  firebaseAuth,
  firestoreDb,
  BOOTSTRAP_ADMIN_EMAILS,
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
  collection,
  getDocs,
  onSnapshot,
  serverTimestamp,
  increment,
  writeBatch
} from '../config/firebase.js';
import { evaluateSubscriptionStatus } from '../utils/subscriptionStatus.js';

const MAP_CHUNK_SIZE = 750_000; // 750 KB por chunk (abaixo do limite de 1 MB do Firestore; ~4x menos writes/reads)
const PLAYTIME_FLUSH_MINUTES = 2;

function getTodayDateKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function hashEmailSha256(email) {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean || typeof crypto === 'undefined' || !crypto.subtle) return '';
  const bytes = new TextEncoder().encode(clean);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function translateFirebaseAuthError(err) {
  const code = err?.code || '';
  switch (code) {
    case 'auth/invalid-email':
      return 'O endereço de e-mail informado é inválido.';
    case 'auth/user-disabled':
      return 'Esta conta foi desativada pela administração.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'E-mail ou senha incorretos.';
    case 'auth/email-already-in-use':
      return 'Este e-mail já está cadastrado. Tente fazer login ou recuperar a senha.';
    case 'auth/weak-password':
      return 'A senha deve ter pelo menos 6 caracteres.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas seguidas. Aguarde alguns instantes e tente novamente.';
    case 'auth/network-request-failed':
      return 'Sem conexão com a internet. Verifique sua rede e tente novamente.';
    case 'auth/requires-recent-login':
      return 'Por segurança, faça login novamente antes de alterar a senha.';
    default:
      return err?.message || 'Erro de autenticação no Firebase.';
  }
}

export class FirebaseClient {
  constructor() {
    this.auth = firebaseAuth;
    this.db = firestoreDb;
    this.user = null;
    this.profile = null;
    this.isConfigured = true;
    this.listeners = [];
    this.initPromise = null;
    this._authUnsubscribe = null;
    this._globalMapUnsubscribe = null;
    this._isSigningUp = false;
    this._isSigningIn = false;

    // Controle de sessão única por conta (1 aparelho ativo por vez)
    this.SESSION_HEARTBEAT_INTERVAL_MS = 300000; // 5 min (reduz 80% das escritas/leituras de sessão)
    this.SESSION_EXPIRY_MS = 900000; // 15 min (3x heartbeat)
    this.localSessionId = this._getOrCreateLocalSessionId();
    this._sessionHeartbeatTimer = null;
    this._sessionUnsubscribe = null;
    this._userDocUnsubscribe = null;
    this._userDocListenerUid = null;
    this._sessionWatcherActive = false;
    this._playtimeCallback = null;
    this._sessionDisplaced = false;
    this._pendingSessionConflict = null;

    this.onRemotePlayerUpdateCallback = null;
    this.onChatMessageCallback = null;
    this.onMapUpdatedCallback = null;
    this.multiplayerClient = null;
    this.onlineUsersCount = 1;
    this.hasDetectedRemotePeers = false;

    // Estado de visita P2P (quando true, nunca sobrescreve o save de mapa pessoal)
    this.isVisitingFriendIsland = false;

    // Acumulador local de minutos jogados (economia de writes)
    this._pendingPlaytimeMinutes = 0;
    this.playtimeStatus = null;
    this.lastSavedFingerprint = null;

    this._bindLifecycleFlush();
  }

  _getOrCreateLocalSessionId() {
    const storageKey = 'klc_active_session_id_v1';
    try {
      const existing = window.sessionStorage?.getItem(storageKey);
      if (existing && existing.length > 8 && existing.length <= 128) {
        return existing;
      }
      const rand = (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
        ? crypto.randomUUID()
        : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
      const id = `sess_${rand}`.slice(0, 120);
      window.sessionStorage?.setItem(storageKey, id);
      return id;
    } catch (_) {
      return `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    }
  }

  _detectSessionDeviceInfo() {
    if (typeof window === 'undefined') {
      return { deviceType: 'desktop', platform: 'Web' };
    }
    const ua = navigator.userAgent || '';
    const isMobile = Boolean(
      document.body?.classList?.contains('is-mobile-device')
      || /iPhone|iPod|Windows Phone|Android.*Mobile/i.test(ua)
    );
    let platform = 'PC Web';
    if (/iPhone|iPod/i.test(ua)) platform = 'iPhone';
    else if (/iPad/i.test(ua)) platform = 'iPad';
    else if (/Android/i.test(ua)) platform = isMobile ? 'Android Mobile' : 'Android Tablet';
    else if (/Mac/i.test(ua)) platform = 'Mac Web';
    else if (/Win/i.test(ua)) platform = 'Windows Web';
    else if (/Linux/i.test(ua)) platform = 'Linux Web';
    return {
      deviceType: isMobile ? 'mobile' : 'desktop',
      platform: platform.slice(0, 64)
    };
  }

  hasOtherActiveSession(profile) {
    const session = profile?.activeSession;
    if (!session || typeof session !== 'object') return false;
    if (!session.sessionId || session.sessionId === this.localSessionId) return false;
    const heartbeatAt = Number(session.heartbeatAt || 0);
    if (!Number.isFinite(heartbeatAt) || heartbeatAt <= 0) return false;
    const ageMs = Date.now() - heartbeatAt;
    // Considera ativa se o heartbeat foi recebido dentro da janela de expiração (90s)
    // Tolera pequena diferença de relógio de até 15s no futuro
    return ageMs > -15000 && ageMs < this.SESSION_EXPIRY_MS;
  }

  async claimActiveSession(uidOverride = null) {
    const uid = uidOverride || this.user?.uid || this.auth?.currentUser?.uid;
    if (!uid) return false;
    this._sessionDisplaced = false;
    const { deviceType, platform } = this._detectSessionDeviceInfo();
    const sessionPayload = {
      sessionId: this.localSessionId,
      deviceType,
      platform,
      heartbeatAt: Math.floor(Date.now()),
      updatedAt: serverTimestamp()
    };
    try {
      const userRef = doc(this.db, 'users', uid);
      await updateDoc(userRef, {
        activeSession: sessionPayload,
        isOnline: true,
        lastOnline: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      if (this.profile) {
        this.profile.activeSession = { ...sessionPayload, updatedAt: Date.now() };
      }
      this._startSessionHeartbeat(uid);
      this._startSessionWatcher(uid);
      return true;
    } catch (err) {
      console.warn('[FirebaseClient] Falha ao registrar activeSession:', err);
      return false;
    }
  }

  _startSessionHeartbeat(uidOverride = null) {
    this._stopSessionHeartbeat();
    const uid = uidOverride || this.user?.uid || this.auth?.currentUser?.uid;
    if (!uid) return;
    this._sessionHeartbeatTimer = setInterval(async () => {
      if (this._sessionDisplaced || !this.user?.uid || this.user.uid !== uid) {
        this._stopSessionHeartbeat();
        return;
      }
      if (typeof document !== 'undefined' && document.hidden) {
        return;
      }
      const { deviceType, platform } = this._detectSessionDeviceInfo();
      try {
        const userRef = doc(this.db, 'users', uid);
        await updateDoc(userRef, {
          activeSession: {
            sessionId: this.localSessionId,
            deviceType,
            platform,
            heartbeatAt: Math.floor(Date.now()),
            updatedAt: serverTimestamp()
          },
          isOnline: true,
          lastOnline: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      } catch (err) {
        console.warn('[FirebaseClient] Heartbeat de sessão falhou:', err?.message || err);
      }
    }, this.SESSION_HEARTBEAT_INTERVAL_MS);
  }

  _stopSessionHeartbeat() {
    if (this._sessionHeartbeatTimer) {
      clearInterval(this._sessionHeartbeatTimer);
      this._sessionHeartbeatTimer = null;
    }
  }

  _ensureUserDocListener(uid) {
    if (!uid || !this.db) return;
    if (this._userDocUnsubscribe && this._userDocListenerUid === uid) return;

    this._stopUserDocListener();
    this._userDocListenerUid = uid;
    const userRef = doc(this.db, 'users', uid);

    // Listener único compartilhado em users/{uid} (sessão única + controle parental/playtime)
    this._userDocUnsubscribe = onSnapshot(userRef, (snap) => {
      if (!snap.exists()) return;
      const data = snap.data();

      if (this._sessionWatcherActive && !this._sessionDisplaced) {
        const remoteSession = data?.activeSession;
        if (
          remoteSession
          && typeof remoteSession === 'object'
          && remoteSession.sessionId
          && remoteSession.sessionId !== this.localSessionId
        ) {
          this._handleSessionDisplaced(remoteSession);
          return;
        }
      }

      if (typeof this._playtimeCallback === 'function' && this.user?.uid === uid) {
        const prevLimit = Number(this.profile?.dailyLimitMinutes || 0);
        const prevLocked = Boolean(this.profile?.parentLocked);

        this.profile = { ...(this.profile || {}), ...data, id: this.user.uid };

        const todayKey = getTodayDateKey();
        const baseToday = data.playtimeDateKey === todayKey
          ? Number(data.playtimeTodayMinutes || 0)
          : 0;
        const projectedUsed = baseToday + (this._pendingPlaytimeMinutes || 0);
        const limitMinutes = Number(data.dailyLimitMinutes || 0);
        const parentLocked = Boolean(data.parentLocked);
        const limitChanged = limitMinutes !== prevLimit || parentLocked !== prevLocked;

        this.playtimeStatus = this._buildPlaytimeStatus(projectedUsed, limitMinutes, parentLocked);
        this._playtimeCallback(this.playtimeStatus, { fromRealtime: true, limitChanged });
      }
    }, (err) => {
      console.warn('[FirebaseClient] Listener unificado de usuário interrompido:', err?.message || err);
    });
  }

  _stopUserDocListener() {
    if (typeof this._userDocUnsubscribe === 'function') {
      try { this._userDocUnsubscribe(); } catch (_) {}
    }
    this._userDocUnsubscribe = null;
    this._userDocListenerUid = null;
  }

  _stopUserDocListenerIfUnused() {
    if (!this._sessionWatcherActive && !this._playtimeCallback) {
      this._stopUserDocListener();
    }
  }

  _startSessionWatcher(uidOverride = null) {
    const uid = uidOverride || this.user?.uid || this.auth?.currentUser?.uid;
    if (!uid || !this.db) return;
    this._sessionWatcherActive = true;
    this._ensureUserDocListener(uid);
  }

  _stopSessionWatcher() {
    this._sessionWatcherActive = false;
    if (this._sessionUnsubscribe) {
      try { this._sessionUnsubscribe(); } catch (_) {}
      this._sessionUnsubscribe = null;
    }
    this._stopUserDocListenerIfUnused();
  }

  async _handleSessionDisplaced(newSession) {
    if (this._sessionDisplaced) return;
    this._sessionDisplaced = true;
    this._stopSessionHeartbeat();
    this._stopSessionWatcher();
    this.unsubscribePlaytimeUpdates();
    if (this._globalMapUnsubscribe) {
      this._globalMapUnsubscribe();
      this._globalMapUnsubscribe = null;
    }
    try {
      this.multiplayerClient?.disconnect?.();
    } catch (_) {}
    try {
      await fbSignOut(this.auth);
    } catch (err) {
      console.warn('[FirebaseClient] Erro ao encerrar auth após troca de aparelho:', err);
    }
    this.user = null;
    this.profile = null;
    this.playtimeStatus = null;
    this.lastSavedFingerprint = null;
    this.notifyAuthChange('SESSION_KICKED', { newSession });
  }

  async confirmSessionTakeover() {
    const pending = this._pendingSessionConflict;
    const fbUser = this.auth?.currentUser;
    if (!fbUser) {
      this._pendingSessionConflict = null;
      return { success: false, error: 'Sessão expirada. Faça login novamente.' };
    }
    this._pendingSessionConflict = null;
    this._isSigningIn = true;
    try {
      const profile = pending?.profile || await this._loadOrEnsureUserProfile(fbUser);
      const isMinor = Boolean(profile?.isMinor);
      // Independent reads: run together instead of stacking round-trips on login.
      const [fsVerify, paymentRec] = await Promise.all([
        this._checkFirestoreEmailVerification(fbUser.uid, isMinor, profile),
        this._checkFirestorePaymentActive(fbUser.uid, fbUser.email)
      ]);
      if (paymentRec?.data && profile) {
        profile.subscription = {
          ...(profile.subscription || {}),
          ...paymentRec.data,
          status: paymentRec.active ? 'active' : (paymentRec.expired ? 'expired' : (paymentRec.data.status || 'inactive'))
        };
      }
      const isAdmin = this.isAdminUser(fbUser, profile);
      const emailVerified = Boolean((!isMinor && fbUser.emailVerified) || fsVerify.fullyVerified || isAdmin);

      this.profile = profile;
      this.user = {
        id: fbUser.uid,
        uid: fbUser.uid,
        email: fbUser.email,
        emailVerified,
        role: profile?.role || 'player',
        nickname: profile?.nickname || fbUser.displayName || 'Aventureiro',
        isGuest: false
      };

      const parentEmail = profile?.parentEmail ? String(profile.parentEmail).trim().toLowerCase() : null;
      const routedToParent = Boolean(parentEmail);
      const cleanEmail = String(fbUser.email || '').trim().toLowerCase();
      const confirmTarget = routedToParent ? parentEmail : cleanEmail;
      const requiresConfirmation = !isAdmin && !emailVerified;
      const requiresPayment = !requiresConfirmation && this.needsPaymentActivation(fbUser, profile);

      const claimSession = this.claimActiveSession(fbUser.uid);
      updateDoc(doc(this.db, 'users', fbUser.uid), {
        loginCount: increment(1),
        lastLoginAt: serverTimestamp(),
        lastOnline: serverTimestamp(),
        isOnline: true,
        updatedAt: serverTimestamp()
      }).catch(() => {});
      const [playtimeStatus] = await Promise.all([this.fetchPlaytimeStatus(), claimSession]);
      this.notifyAuthChange('SIGNED_IN', {
        user: this.user,
        profile: this.profile,
        playtimeStatus
      });

      return {
        success: true,
        user: this.user,
        profile: this.profile,
        playtimeStatus,
        requiresConfirmation,
        requiresPayment,
        confirmTarget,
        isMinor: Boolean(isMinor || routedToParent),
        parentEmail
      };
    } catch (err) {
      return { success: false, error: translateFirebaseAuthError(err) };
    } finally {
      this._isSigningIn = false;
    }
  }

  async cancelSessionTakeover() {
    this._pendingSessionConflict = null;
    this._stopSessionHeartbeat();
    this._stopSessionWatcher();
    try {
      await fbSignOut(this.auth);
    } catch (_) {}
    this.user = null;
    this.profile = null;
    this.playtimeStatus = null;
    this.notifyAuthChange('SIGNED_OUT', { reason: 'session_conflict_cancelled' });
    return { success: true };
  }

  _bindLifecycleFlush() {
    if (typeof window === 'undefined') return;
    const flushNow = () => {
      if (this._sessionDisplaced) return;
      if (this._pendingPlaytimeMinutes > 0 && this.user && !this.user.isGuest) {
        this._flushPlaytimeToFirestore(this._pendingPlaytimeMinutes).catch(() => {});
        this._pendingPlaytimeMinutes = 0;
      }
    };
    window.addEventListener('pagehide', flushNow);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushNow();
    });
  }

  attachMultiplayer(multiplayerClient) {
    this.multiplayerClient = multiplayerClient;
  }

  isValidUUID(id) {
    return Boolean(id && typeof id === 'string' && !id.startsWith('guest_'));
  }

  async init() {
    if (this.initPromise) return this.initPromise;
    this.initPromise = new Promise((resolve) => {
      let resolved = false;
      this._authUnsubscribe = onAuthStateChanged(this.auth, async (fbUser) => {
        if (this._isSigningUp || this._isSigningIn) {
          // Evita race condition durante signUp()/signIn()
          return;
        }
        if (fbUser) {
          try {
            const profile = await this._loadOrEnsureUserProfile(fbUser);
            if (profile?.banned) {
              await fbSignOut(this.auth);
              this.user = null;
              this.profile = null;
              this.notifyAuthChange('SIGNED_OUT', { reason: 'banned' });
              if (!resolved) {
                resolved = true;
                resolve({ success: false, user: null, isConfigured: true, error: 'Conta suspensa.' });
              }
              return;
            }

            // Verifica se já existe sessão ativa em outro aparelho antes de assumir a conta
            if (this.hasOtherActiveSession(profile)) {
              this._pendingSessionConflict = { uid: fbUser.uid, profile };
              this.notifyAuthChange('SESSION_CONFLICT', {
                activeSession: profile.activeSession,
                profile
              });
              if (!resolved) {
                resolved = true;
                resolve({
                  success: false,
                  user: null,
                  isConfigured: true,
                  sessionConflict: true,
                  activeSession: profile.activeSession
                });
              }
              return;
            }

            const fsVerify = await this._checkFirestoreEmailVerification(fbUser.uid, Boolean(profile?.isMinor), profile);
            const paymentRec = await this._checkFirestorePaymentActive(fbUser.uid, fbUser.email);
            if (paymentRec?.data && profile) {
              profile.subscription = {
                ...(profile.subscription || {}),
                ...paymentRec.data,
                status: paymentRec.active ? 'active' : (paymentRec.expired ? 'expired' : (paymentRec.data.status || 'inactive'))
              };
            }
            this.profile = profile;
            this.user = {
              id: fbUser.uid,
              uid: fbUser.uid,
              email: fbUser.email,
              emailVerified: Boolean((!profile?.isMinor && fbUser.emailVerified) || fsVerify.fullyVerified),
              role: profile?.role || 'player',
              nickname: profile?.nickname || fbUser.displayName || 'Aventureiro',
              isGuest: false
            };

            // Registra sessão ativa neste aparelho + heartbeat + listener em tempo real
            const claimSession = this.claimActiveSession(fbUser.uid);
            this.notifyAuthChange('SIGNED_IN', { user: this.user, profile: this.profile });

            if (!resolved) {
              resolved = true;
              resolve({ success: true, user: this.user, isConfigured: true });
            }
          } catch (err) {
            console.warn('[FirebaseClient] Erro ao carregar perfil:', err);
            this.user = {
              id: fbUser.uid,
              uid: fbUser.uid,
              email: fbUser.email,
              emailVerified: fbUser.emailVerified,
              role: BOOTSTRAP_ADMIN_EMAILS.includes((fbUser.email || '').toLowerCase()) ? 'admin' : 'player',
              nickname: fbUser.displayName || 'Aventureiro',
              isGuest: false
            };
            this.notifyAuthChange('SIGNED_IN', { user: this.user, profile: this.profile });
            if (!resolved) {
              resolved = true;
              resolve({ success: true, user: this.user, isConfigured: true });
            }
          }
        } else {
          this.user = null;
          this.profile = null;
          this.playtimeStatus = null;
          this.notifyAuthChange('SIGNED_OUT', null);
          if (!resolved) {
            resolved = true;
            resolve({ success: true, user: null, isConfigured: true });
          }
        }
      });
    });
    return this.initPromise;
  }

  async _loadOrEnsureUserProfile(fbUser, extraSignup = null) {
    const userRef = doc(this.db, 'users', fbUser.uid);
    const snap = await getDoc(userRef);
    const todayKey = getTodayDateKey();

    const normalizedParentEmail = extraSignup?.parentEmail
      ? String(extraSignup.parentEmail).toLowerCase().trim()
      : null;
    const signupIsMinor = extraSignup
      ? Boolean(
          extraSignup.isOver18 === false ||
          (typeof extraSignup.age === 'number' && extraSignup.age < 18) ||
          normalizedParentEmail
        )
      : false;

    if (snap.exists()) {
      const data = snap.data();
      // Defesa em profundidade: se um perfil acabou de ser criado sem os dados de cadastro, sincroniza os campos de menor/responsável
      if (extraSignup && (normalizedParentEmail || signupIsMinor || extraSignup.age != null || extraSignup.birthDate)) {
        const patch = {};
        if (normalizedParentEmail && !data.parentEmail) patch.parentEmail = normalizedParentEmail;
        if (signupIsMinor && !data.isMinor) {
          patch.isMinor = true;
          if (!data.dailyLimitMinutes) patch.dailyLimitMinutes = 120;
        }
        if (extraSignup.age != null && data.age == null) patch.age = extraSignup.age;
        if (extraSignup.birthDate && !data.birthDate) patch.birthDate = extraSignup.birthDate;
        if (extraSignup.parentConsent && !data.parentConsent) patch.parentConsent = true;
        if (extraSignup.nickname && (!data.nickname || data.nickname === 'Aventureiro')) {
          patch.nickname = extraSignup.nickname;
        }
        if (Object.keys(patch).length > 0) {
          patch.updatedAt = serverTimestamp();
          await updateDoc(userRef, patch).catch(() => {});
          return { id: fbUser.uid, ...data, ...patch };
        }
      }
      return { id: fbUser.uid, ...data };
    }

    // Cria documento inicial do jogador (respeitando firestore.rules: role='player', banned=false)
    const emailLower = (fbUser.email || '').toLowerCase().trim();
    const nickname = extraSignup?.nickname || fbUser.displayName || 'Aventureiro';
    const isMinor = signupIsMinor;

    const newProfile = {
      email: emailLower,
      nickname,
      heroId: 'char_wolf_hunter_m',
      role: 'player',
      banned: false,
      x: 320,
      y: 320,
      level: 1,
      xp: 0,
      gold: 100,
      dragonsCount: 0,
      challengesCompleted: 0,
      isMinor,
      age: extraSignup?.age ?? null,
      birthDate: extraSignup?.birthDate ?? null,
      parentEmail: normalizedParentEmail,
      parentConsent: Boolean(extraSignup?.parentConsent),
      parentLocked: false,
      dailyLimitMinutes: isMinor ? 120 : 0,
      playtimeTodayMinutes: 0,
      playtimeDateKey: todayKey,
      totalPlaytimeMinutes: 0,
      subscription: {
        status: 'pending',
        plan: 'free',
        currentPeriodEnd: null
      },
      isOnline: true,
      loginCount: 1,
      lastLoginAt: serverTimestamp(),
      lastOnline: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    await setDoc(userRef, newProfile);
    return { id: fbUser.uid, ...newProfile };
  }

  async _touchOnlinePresence(isOnline = true) {
    if (!this.user?.uid) return;
    const userRef = doc(this.db, 'users', this.user.uid);
    await updateDoc(userRef, {
      isOnline,
      lastOnline: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  }

  // ==========================================
  // Autenticação Firebase (Apenas Email/Senha, sem Guest)
  // ==========================================

  isAdminUser(fbUser, profile) {
    const emailLower = String(fbUser?.email || profile?.email || '').toLowerCase().trim();
    return Boolean(emailLower && BOOTSTRAP_ADMIN_EMAILS.includes(emailLower));
  }

  isMinorUser(profile = this.profile) {
    if (!profile || typeof profile !== 'object') return false;
    if (profile.isMinor === true) return true;
    if (profile.parentEmail && String(profile.parentEmail).trim()) return true;
    const ageNum = Number(profile.age);
    if (Number.isFinite(ageNum) && ageNum > 0 && ageNum < 18) return true;
    return false;
  }

  getSubscriptionInfo(fbUser = this.auth?.currentUser, profile = this.profile) {
    const isAdmin = this.isAdminUser(fbUser, profile);
    return evaluateSubscriptionStatus(profile?.subscription || null, { isAdmin });
  }

  needsPaymentActivation(fbUser, profile) {
    const info = this.getSubscriptionInfo(fbUser, profile);
    return !info.active;
  }

  async _checkFirestoreEmailVerification(uid, isMinor = false, profile = null) {
    if (!uid || !this.db) return { emailConfirmed: false, parentVerified: false, fullyVerified: false };
    try {
      const snap = await getDoc(doc(this.db, 'email_verifications', uid));
      const data = snap.exists() ? snap.data() : null;
      const emailConfirmed = Boolean(data?.verified === true);
      const parentVerified = !isMinor || Boolean(data?.parentVerified === true);
      const fullyVerified = emailConfirmed && parentVerified;
      return { emailConfirmed, parentVerified, fullyVerified };
    } catch {
      return { emailConfirmed: false, parentVerified: false, fullyVerified: false };
    }
  }

  async _checkFirestorePaymentActive(uid, email = '') {
    if (!this.db) return { active: false, expired: false, data: null };
    try {
      let bestExpired = null;

      if (uid) {
        const snap = await getDoc(doc(this.db, 'payments', uid));
        if (snap.exists()) {
          const data = snap.data();
          const info = evaluateSubscriptionStatus(data);
          if (info.active) {
            return { active: true, expired: false, data };
          }
          if (info.expired) {
            bestExpired = data;
          }
        }
      }
      const resolvedEmail = String(email || this.auth?.currentUser?.email || this.user?.email || '').trim().toLowerCase();
      if (resolvedEmail) {
        const emailHash = await hashEmailSha256(resolvedEmail);
        if (emailHash) {
          const grantSnap = await getDoc(doc(this.db, 'family_grants', emailHash));
          if (grantSnap.exists()) {
            const data = grantSnap.data();
            const info = evaluateSubscriptionStatus(data);
            if (info.active) {
              return { active: true, expired: false, data };
            }
            if (info.expired && !bestExpired) {
              bestExpired = data;
            }
          }
        }
      }
      if (bestExpired) {
        return { active: false, expired: true, data: bestExpired };
      }
      return { active: false, expired: false, data: null };
    } catch {
      return { active: false, expired: false, data: null };
    }
  }

  async _getAuthHeaders(extra = {}) {
    const headers = { 'Content-Type': 'application/json', ...extra };
    try {
      const current = this.auth?.currentUser;
      if (current && typeof current.getIdToken === 'function') {
        const idToken = await current.getIdToken();
        if (idToken) {
          headers.Authorization = `Bearer ${idToken}`;
        }
      }
    } catch {}
    return headers;
  }

  async _sendVerificationEmail({ uid, childEmail, targetEmail, parentEmail = null, isMinor = false, childName = 'Aventureiro' }) {
    const cleanParentEmail = parentEmail ? String(parentEmail).trim().toLowerCase() : null;
    const resolvedTarget = cleanParentEmail || (targetEmail ? String(targetEmail).trim().toLowerCase() : null);
    const resolvedIsMinor = Boolean(isMinor || cleanParentEmail);
    if (!resolvedTarget || !uid) return { sent: false, error: 'Dados incompletos para envio de confirmação.' };
    try {
      const origin = typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://takuna.com.br';
      const portalUrl = `${origin}/parent-portal.html?childEmail=${encodeURIComponent(childEmail || '')}&childName=${encodeURIComponent(childName || '')}${cleanParentEmail ? `&parentEmail=${encodeURIComponent(cleanParentEmail)}` : ''}`;
      const headers = await this._getAuthHeaders();
      const res = await fetch('/api/send-email', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          to: resolvedTarget,
          type: 'verify_email',
          payload: {
            uid,
            childEmail,
            parentEmail: cleanParentEmail,
            childName,
            isMinor: resolvedIsMinor,
            origin,
            portalUrl
          }
        })
      });
      const data = await res.json().catch(() => ({}));
      return { sent: Boolean(res.ok && data?.success), error: data?.error || null };
    } catch (err) {
      return { sent: false, error: err?.message || 'Erro ao enviar e-mail de confirmação.' };
    }
  }

  async _sendParentInviteEmail({ parentEmail, childName, childEmail }) {
    if (!parentEmail) return { sent: false };
    try {
      const origin = typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://takuna.com.br';
      const portalUrl = `${origin}/parent-portal.html?childEmail=${encodeURIComponent(childEmail)}&childName=${encodeURIComponent(childName)}`;
      const headers = await this._getAuthHeaders();
      const res = await fetch('/api/send-email', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          to: parentEmail,
          type: 'parent_invite',
          payload: { childName, childEmail, portalUrl }
        })
      });
      const data = await res.json().catch(() => ({}));
      return { sent: Boolean(res.ok && data?.success), error: data?.error || null };
    } catch (err) {
      return { sent: false, error: err?.message || 'Erro ao enviar convite parental.' };
    }
  }

  async signUp(email, password, nickname = 'Aventureiro', extraData = {}) {
    this._isSigningUp = true;
    try {
      const cleanEmail = String(email || '').trim().toLowerCase();
      const cleanNick = String(nickname || 'Aventureiro').trim().slice(0, 24) || 'Aventureiro';
      const normalizedParentEmail = extraData?.parentEmail
        ? String(extraData.parentEmail).trim().toLowerCase()
        : null;

      if (normalizedParentEmail && normalizedParentEmail === cleanEmail) {
        throw new Error('O e-mail do responsável deve ser diferente do e-mail da criança.');
      }

      const cred = await createUserWithEmailAndPassword(this.auth, cleanEmail, password);
      const fbUser = cred.user;

      await updateProfile(fbUser, { displayName: cleanNick }).catch(() => {});

      const profile = await this._loadOrEnsureUserProfile(fbUser, {
        ...extraData,
        parentEmail: normalizedParentEmail,
        nickname: cleanNick
      });

      const parentEmail = normalizedParentEmail || (profile?.parentEmail ? String(profile.parentEmail).trim().toLowerCase() : null);
      const isMinor = Boolean(
        profile?.isMinor ||
        extraData?.isOver18 === false ||
        (typeof extraData?.age === 'number' && extraData.age < 18) ||
        parentEmail
      );
      if (profile) {
        profile.isMinor = isMinor;
        profile.parentEmail = parentEmail;
      }
      // Sempre que houver e-mail dos pais (menor de idade), o e-mail de confirmação vai EXCLUSIVAMENTE para os pais
      const confirmTarget = parentEmail ? parentEmail : cleanEmail;

      // Envia e-mail personalizado (para os pais quando menor de idade, ou para o usuário quando maior)
      const verifyDispatch = await this._sendVerificationEmail({
        uid: fbUser.uid,
        childEmail: cleanEmail,
        targetEmail: confirmTarget,
        parentEmail,
        isMinor: Boolean(isMinor && parentEmail),
        childName: cleanNick
      });

      const isAdmin = this.isAdminUser(fbUser, profile);
      const emailVerified = Boolean((!isMinor && fbUser.emailVerified) || isAdmin);
      const requiresConfirmation = !isAdmin && !emailVerified;

      this.profile = profile;
      this.user = {
        id: fbUser.uid,
        uid: fbUser.uid,
        email: fbUser.email,
        emailVerified,
        role: profile.role || 'player',
        nickname: cleanNick,
        isGuest: false
      };

      this.notifyAuthChange('SIGNED_IN', { user: this.user, profile: this.profile });
      const routedToParent = Boolean(isMinor && parentEmail);
      const statusMessage = routedToParent
        ? (verifyDispatch.sent
            ? `Enviamos o e-mail de confirmação para ${parentEmail} (e-mail dos pais).`
            : `Conta criada, mas houve erro ao enviar o e-mail para ${parentEmail} (e-mail dos pais): ${verifyDispatch.error || 'tente reenviar o link.'}`)
        : (verifyDispatch.sent
            ? `Enviamos um link de confirmação para ${cleanEmail}. Confirme seu e-mail para continuar!`
            : `Conta criada, mas houve erro ao enviar o e-mail para ${cleanEmail}: ${verifyDispatch.error || 'tente reenviar o link.'}`);

      return {
        success: true,
        user: this.user,
        profile: this.profile,
        requiresConfirmation,
        requiresPayment: !requiresConfirmation && this.needsPaymentActivation(fbUser, profile),
        confirmTarget,
        isMinor,
        parentEmail,
        parentInviteSent: Boolean(routedToParent && verifyDispatch.sent),
        verificationEmailSent: verifyDispatch.sent,
        message: statusMessage
      };
    } catch (err) {
      return {
        success: false,
        error: translateFirebaseAuthError(err)
      };
    } finally {
      this._isSigningUp = false;
    }
  }

  async signIn(email, password, { forceTakeover = false } = {}) {
    this._isSigningIn = true;
    try {
      const cleanEmail = String(email || '').trim().toLowerCase();
      const cred = await signInWithEmailAndPassword(this.auth, cleanEmail, password);
      const fbUser = cred.user;
      const profile = await this._loadOrEnsureUserProfile(fbUser);

      if (profile?.banned) {
        await fbSignOut(this.auth);
        return {
          success: false,
          error: 'Sua conta foi suspensa. Entre em contato com o suporte.'
        };
      }

      if (!forceTakeover && this.hasOtherActiveSession(profile)) {
        this._pendingSessionConflict = { uid: fbUser.uid, profile };
        return {
          success: false,
          sessionConflict: true,
          activeSession: profile.activeSession,
          error: 'Sua conta já está ativa em outro aparelho.'
        };
      }

      const isMinor = Boolean(profile?.isMinor);
      // Independent reads: run together instead of stacking round-trips on login.
      const [fsVerify, paymentRec] = await Promise.all([
        this._checkFirestoreEmailVerification(fbUser.uid, isMinor, profile),
        this._checkFirestorePaymentActive(fbUser.uid, fbUser.email)
      ]);
      if (paymentRec?.data && profile) {
        profile.subscription = {
          ...(profile.subscription || {}),
          ...paymentRec.data,
          status: paymentRec.active ? 'active' : (paymentRec.expired ? 'expired' : (paymentRec.data.status || 'inactive'))
        };
      }
      const isAdmin = this.isAdminUser(fbUser, profile);
      const emailVerified = Boolean((!isMinor && fbUser.emailVerified) || fsVerify.fullyVerified || isAdmin);

      this.profile = profile;
      this.user = {
        id: fbUser.uid,
        uid: fbUser.uid,
        email: fbUser.email,
        emailVerified,
        role: profile.role || 'player',
        nickname: profile.nickname || fbUser.displayName || 'Aventureiro',
        isGuest: false
      };

      const parentEmail = profile?.parentEmail ? String(profile.parentEmail).trim().toLowerCase() : null;
      const routedToParent = Boolean(parentEmail);
      const confirmTarget = routedToParent ? parentEmail : cleanEmail;
      const requiresConfirmation = !isAdmin && !emailVerified;
      const requiresPayment = !requiresConfirmation && this.needsPaymentActivation(fbUser, profile);

      const claimSession = this.claimActiveSession(fbUser.uid);
      updateDoc(doc(this.db, 'users', fbUser.uid), {
        loginCount: increment(1),
        lastLoginAt: serverTimestamp(),
        lastOnline: serverTimestamp(),
        isOnline: true,
        updatedAt: serverTimestamp()
      }).catch(() => {});
      const [playtimeStatus] = await Promise.all([this.fetchPlaytimeStatus(), claimSession]);
      this.notifyAuthChange('SIGNED_IN', {
        user: this.user,
        profile: this.profile,
        playtimeStatus
      });

      return {
        success: true,
        user: this.user,
        profile: this.profile,
        playtimeStatus,
        requiresConfirmation,
        requiresPayment,
        confirmTarget,
        isMinor: Boolean(isMinor || routedToParent),
        parentEmail,
        message: requiresConfirmation
          ? (routedToParent
              ? `Aguardando a confirmação enviada para ${parentEmail} (e-mail dos pais) antes de entrar na Ilha Lua.`
              : `Confirme seu e-mail (${cleanEmail}) antes de entrar na Ilha Lua.`)
          : undefined
      };
    } catch (err) {
      return {
        success: false,
        error: translateFirebaseAuthError(err)
      };
    } finally {
      this._isSigningIn = false;
    }
  }

  async resendVerificationEmail() {
    try {
      const current = this.auth?.currentUser;
      if (!current) {
        return { success: false, error: 'Faça login primeiro para reenviar o link de confirmação.' };
      }
      const parentEmail = this.profile?.parentEmail ? String(this.profile.parentEmail).trim().toLowerCase() : null;
      const isMinor = Boolean(this.profile?.isMinor || parentEmail);
      const targetEmail = parentEmail ? parentEmail : current.email;
      const childName = this.profile?.nickname || current.displayName || 'Aventureiro';

      const dispatch = await this._sendVerificationEmail({
        uid: current.uid,
        childEmail: current.email,
        targetEmail,
        parentEmail,
        isMinor: Boolean(isMinor && parentEmail),
        childName
      });

      if (!dispatch.sent) {
        return { success: false, error: dispatch.error || 'Não foi possível reenviar o e-mail de confirmação.' };
      }

      return {
        success: true,
        message: parentEmail
          ? `Novo link de confirmação enviado para ${parentEmail} (e-mail dos pais).`
          : `Novo link de confirmação enviado para ${targetEmail}.`
      };
    } catch (err) {
      return { success: false, error: translateFirebaseAuthError(err) };
    }
  }

  async checkEmailVerification() {
    try {
      const current = this.auth?.currentUser;
      if (!current) return { verified: false, error: 'Usuário não autenticado.' };
      await current.reload().catch(() => {});
      const isMinor = Boolean(this.profile?.isMinor);
      const fsVerify = await this._checkFirestoreEmailVerification(current.uid, isMinor, this.profile);
      const paymentRec = await this._checkFirestorePaymentActive(current.uid, current.email);
      if (paymentRec?.data && this.profile) {
        this.profile.subscription = {
          ...(this.profile.subscription || {}),
          ...paymentRec.data,
          status: paymentRec.active ? 'active' : (paymentRec.expired ? 'expired' : (paymentRec.data.status || 'inactive'))
        };
      }
      const verified = Boolean((!isMinor && current.emailVerified) || fsVerify.fullyVerified) || this.isAdminUser(current, this.profile);
      if (this.user) this.user.emailVerified = verified;

      const parentEmail = this.profile?.parentEmail ? String(this.profile.parentEmail).trim().toLowerCase() : null;
      let pendingReason = null;
      if (!verified && isMinor && fsVerify.emailConfirmed && !fsVerify.parentVerified) {
        pendingReason = `O responsável (${parentEmail || 'e-mail dos pais'}) já confirmou o e-mail, mas ainda precisa concluir a conferência de documento e reconhecimento facial no Portal dos Pais.`;
      } else if (!verified && parentEmail) {
        pendingReason = `Ainda não detectamos a confirmação. Peça ao responsável para abrir o e-mail enviado para ${parentEmail} (e-mail dos pais) e clicar no link de autorização.`;
      }

      return {
        verified,
        error: pendingReason,
        requiresPayment: verified && this.needsPaymentActivation(current, this.profile),
        user: this.user,
        profile: this.profile
      };
    } catch (err) {
      return { verified: false, error: translateFirebaseAuthError(err) };
    }
  }

  async validateCoupon(code, planType = 'individual') {
    try {
      const res = await fetch('/api/validate-coupon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, planType })
      });
      const data = await res.json().catch(() => ({}));
      return { success: Boolean(res.ok && data?.valid), ...data };
    } catch (err) {
      return { success: false, error: err?.message || 'Erro ao validar cupom.' };
    }
  }

  async activateAccessViaCheckout(couponCode = '', options = {}) {
    const current = this.auth?.currentUser;
    if (!current) {
      return { success: false, error: 'Faça login primeiro para ativar o acesso.' };
    }
    const planType = String(options?.planType || 'individual').toLowerCase() === 'family' ? 'family' : 'individual';
    const familyEmails = Array.isArray(options?.familyEmails) ? options.familyEmails : [];
    try {
      const origin = typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://takuna.com.br';
      const defaultReturn = planType === 'family' ? `${origin}/parent-portal.html` : `${origin}/play`;
      const defaultCompletion = planType === 'family'
        ? `${origin}/parent-portal.html?payment=family_success`
        : `${origin}/play?payment=success`;
      const headers = await this._getAuthHeaders();
      const res = await fetch('/api/abacatepay-checkout', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          uid: current.uid,
          email: current.email,
          name: this.user?.nickname || current.displayName || 'Aventureiro',
          parentEmail: this.profile?.parentEmail || null,
          couponCode,
          planType,
          familyEmails,
          returnUrl: options?.returnUrl || defaultReturn,
          completionUrl: options?.completionUrl || defaultCompletion
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        return { success: false, error: data?.error || 'Erro ao iniciar pagamento Pix.' };
      }

      if (data.isFree) {
        const nextSub = {
          status: 'active',
          plan: planType === 'family' ? 'family_pack_coupon' : 'coupon',
          couponCode: data.couponCode || couponCode.toUpperCase(),
          activatedAt: new Date().toISOString()
        };
        if (this.profile) this.profile.subscription = nextSub;
        return {
          success: true,
          isFree: true,
          planType,
          familyEmails: data.familyEmails || familyEmails,
          couponCode: nextSub.couponCode
        };
      }

      if (data.billingId && typeof sessionStorage !== 'undefined') {
        try {
          sessionStorage.setItem('klc_pending_billing_id', String(data.billingId));
        } catch {}
      }

      return {
        success: true,
        isFree: false,
        planType,
        url: data.url,
        checkoutUrl: data.url,
        billingId: data.billingId,
        amountCents: data.amountCents
      };
    } catch (err) {
      return { success: false, error: err?.message || 'Erro de conexão com o servidor de pagamento.' };
    }
  }

  async startAbacatePayCheckout(couponCode = '', options = {}) {
    return this.activateAccessViaCheckout(couponCode, options);
  }

  async markPaymentCompletedFromReturn(billingId = '') {
    const current = this.auth?.currentUser;
    if (!current) return { success: false };
    let effectiveBillingId = String(billingId || '').trim();
    if (!effectiveBillingId && typeof sessionStorage !== 'undefined') {
      try {
        effectiveBillingId = String(sessionStorage.getItem('klc_pending_billing_id') || '').trim();
      } catch {}
    }
    const clearPendingBillingId = () => {
      if (typeof sessionStorage !== 'undefined') {
        try {
          sessionStorage.removeItem('klc_pending_billing_id');
        } catch {}
      }
    };
    try {
      const headers = await this._getAuthHeaders();
      const res = await fetch('/api/payment-status', {
        method: 'POST',
        headers,
        body: JSON.stringify({ uid: current.uid, billingId: effectiveBillingId })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.paid) {
        clearPendingBillingId();
        const nextSub = data.subscription || {
          status: 'active',
          plan: 'pix_abacatepay',
          billingId: data.billingId || effectiveBillingId || 'PIX',
          activatedAt: new Date().toISOString()
        };
        if (this.profile) this.profile.subscription = nextSub;
        return { success: true, paid: true };
      }

      // Fallback: verifica se o webhook já gravou em payments/{uid}
      const paymentRec = await this._checkFirestorePaymentActive(current.uid, current.email);
      if (paymentRec.active) {
        clearPendingBillingId();
        if (this.profile) this.profile.subscription = { ...(this.profile.subscription || {}), ...paymentRec.data, status: 'active' };
        return { success: true, paid: true };
      }

      return { success: false, paid: false, error: 'Pagamento Pix ainda aguardando confirmação bancária.' };
    } catch (err) {
      return { success: false, paid: false, error: err?.message };
    }
  }

  async resetPassword(email) {
    try {
      const cleanEmail = String(email || '').trim().toLowerCase();
      if (!cleanEmail || !cleanEmail.includes('@')) {
        return { success: false, error: 'Informe um e-mail válido.' };
      }

      const res = await fetch('/api/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail })
      });
      const contentType = String(res.headers.get('content-type') || '');
      if (contentType.includes('application/json')) {
        const data = await res.json();
        if (!res.ok || !data?.success) {
          return {
            success: false,
            error: data?.error || 'Não foi possível enviar o link de recuperação de senha.'
          };
        }
        return {
          success: true,
          message: data.message || `Enviamos um link de recuperação de senha para ${cleanEmail}. Verifique sua caixa de entrada.`
        };
      }

      // Fallback apenas para servidor estático local sem /api
      await sendPasswordResetEmail(this.auth, cleanEmail);
      return {
        success: true,
        message: `Enviamos um link de recuperação de senha para ${cleanEmail}. Verifique sua caixa de entrada.`
      };
    } catch (err) {
      return {
        success: false,
        error: translateFirebaseAuthError(err)
      };
    }
  }

  async updatePassword(newPassword) {
    try {
      const current = this.auth.currentUser;
      if (!current) {
        return { success: false, error: 'Faça login primeiro para alterar a senha.' };
      }
      await fbUpdatePassword(current, newPassword);
      return { success: true, message: 'Sua senha foi atualizada com sucesso!' };
    } catch (err) {
      return { success: false, error: translateFirebaseAuthError(err) };
    }
  }

  async signOut({ clearRemoteSession = true } = {}) {
    this._stopSessionHeartbeat();
    this._stopSessionWatcher();
    try {
      if (!this._sessionDisplaced && this._pendingPlaytimeMinutes > 0 && this.user?.uid) {
        await this._flushPlaytimeToFirestore(this._pendingPlaytimeMinutes).catch(() => {});
        this._pendingPlaytimeMinutes = 0;
      }
      if (clearRemoteSession && !this._sessionDisplaced && this.user?.uid) {
        const userRef = doc(this.db, 'users', this.user.uid);
        await updateDoc(userRef, {
          activeSession: null,
          isOnline: false,
          lastOnline: serverTimestamp(),
          updatedAt: serverTimestamp()
        }).catch(() => {});
      }
      if (this._globalMapUnsubscribe) {
        this._globalMapUnsubscribe();
        this._globalMapUnsubscribe = null;
      }
      await fbSignOut(this.auth);
    } catch (err) {
      console.warn('[FirebaseClient] Erro ao sair:', err);
    }
    this.unsubscribePlaytimeUpdates();
    this._pendingSessionConflict = null;
    this.user = null;
    this.profile = null;
    this.playtimeStatus = null;
    this.lastSavedFingerprint = null;
    this.notifyAuthChange('SIGNED_OUT', null);
    return { success: true };
  }

  // ==========================================
  // Controle Parental & Tempo de Uso Diário (ECA)
  // Sincronização em tempo real + histórico semanal (playtimeByDay)
  // ==========================================

  _buildPlaytimeStatus(usedMinutes, limitMinutes, parentLocked) {
    const safeUsed = Math.max(0, Math.round(Number(usedMinutes) || 0));
    const safeLimit = Math.max(0, Math.round(Number(limitMinutes) || 0));
    const hasLimit = safeLimit > 0;
    const remainingMinutes = hasLimit ? Math.max(0, safeLimit - safeUsed) : null;
    const isLimitReached = Boolean(parentLocked) || (hasLimit && safeUsed >= safeLimit);
    const warning5Min = hasLimit && !isLimitReached && remainingMinutes <= 5;

    return {
      usedMinutes: safeUsed,
      limitMinutes: safeLimit,
      dailyTimeLimitMinutes: hasLimit ? safeLimit : null,
      remainingMinutes,
      isLimitReached,
      limitReached: isLimitReached,
      warning5Min,
      parentLocked: Boolean(parentLocked)
    };
  }

  subscribePlaytimeUpdates(callback) {
    this.unsubscribePlaytimeUpdates();
    if (!this.user?.uid || typeof callback !== 'function') return () => {};

    this._playtimeCallback = callback;
    this._ensureUserDocListener(this.user.uid);

    return () => this.unsubscribePlaytimeUpdates();
  }

  unsubscribePlaytimeUpdates() {
    this._playtimeCallback = null;
    if (typeof this._playtimeUnsubscribe === 'function') {
      try { this._playtimeUnsubscribe(); } catch (_) {}
      this._playtimeUnsubscribe = null;
    }
    this._stopUserDocListenerIfUnused();
  }

  async sendPlaytimeHeartbeat(minutesToAdd = 1) {
    if (!this.user?.uid) return null;
    this._pendingPlaytimeMinutes += Math.max(0, Number(minutesToAdd) || 0);

    const todayKey = getTodayDateKey();
    const baseToday = this.profile?.playtimeDateKey === todayKey
      ? Number(this.profile?.playtimeTodayMinutes || 0)
      : 0;
    const projectedUsed = baseToday + this._pendingPlaytimeMinutes;
    const limitMinutes = Number(this.profile?.dailyLimitMinutes || 0);
    const parentLocked = Boolean(this.profile?.parentLocked);

    if (this._pendingPlaytimeMinutes >= PLAYTIME_FLUSH_MINUTES || (limitMinutes > 0 && projectedUsed >= limitMinutes)) {
      const toFlush = this._pendingPlaytimeMinutes;
      this._pendingPlaytimeMinutes = 0;
      await this._flushPlaytimeToFirestore(toFlush).catch((err) => {
        console.warn('[FirebaseClient] Falha ao sincronizar tempo de jogo:', err);
        this._pendingPlaytimeMinutes += toFlush;
      });
    }

    const updatedBaseToday = this.profile?.playtimeDateKey === todayKey
      ? Number(this.profile?.playtimeTodayMinutes || 0)
      : 0;
    const finalUsed = updatedBaseToday + this._pendingPlaytimeMinutes;

    this.playtimeStatus = this._buildPlaytimeStatus(finalUsed, limitMinutes, parentLocked);
    return this.playtimeStatus;
  }

  async _flushPlaytimeToFirestore(minutes) {
    if (!this.user?.uid || minutes <= 0) return;
    const userRef = doc(this.db, 'users', this.user.uid);
    const todayKey = getTodayDateKey();
    const sameDay = this.profile?.playtimeDateKey === todayKey;
    const dayField = `playtimeByDay.${todayKey}`;

    if (sameDay) {
      await updateDoc(userRef, {
        playtimeTodayMinutes: increment(minutes),
        totalPlaytimeMinutes: increment(minutes),
        [dayField]: increment(minutes),
        lastOnline: serverTimestamp(),
        isOnline: true,
        updatedAt: serverTimestamp()
      });
      if (this.profile) {
        this.profile.playtimeTodayMinutes = Number(this.profile.playtimeTodayMinutes || 0) + minutes;
        this.profile.totalPlaytimeMinutes = Number(this.profile.totalPlaytimeMinutes || 0) + minutes;
        this.profile.playtimeByDay = {
          ...(this.profile.playtimeByDay || {}),
          [todayKey]: Number(this.profile.playtimeByDay?.[todayKey] || 0) + minutes
        };
      }
    } else {
      await updateDoc(userRef, {
        playtimeDateKey: todayKey,
        playtimeTodayMinutes: minutes,
        totalPlaytimeMinutes: increment(minutes),
        [dayField]: increment(minutes),
        lastOnline: serverTimestamp(),
        isOnline: true,
        updatedAt: serverTimestamp()
      });
      if (this.profile) {
        this.profile.playtimeDateKey = todayKey;
        this.profile.playtimeTodayMinutes = minutes;
        this.profile.totalPlaytimeMinutes = Number(this.profile.totalPlaytimeMinutes || 0) + minutes;
        this.profile.playtimeByDay = {
          ...(this.profile.playtimeByDay || {}),
          [todayKey]: Number(this.profile.playtimeByDay?.[todayKey] || 0) + minutes
        };
      }
    }
  }

  async fetchPlaytimeStatus() {
    if (!this.user?.uid) return null;
    try {
      const profile = await this.getUserProfile();
      if (!profile) return null;
      const todayKey = getTodayDateKey();
      const usedMinutes = profile.playtimeDateKey === todayKey
        ? Number(profile.playtimeTodayMinutes || 0) + (this._pendingPlaytimeMinutes || 0)
        : (this._pendingPlaytimeMinutes || 0);
      const limitMinutes = Number(profile.dailyLimitMinutes || 0);
      const parentLocked = Boolean(profile.parentLocked);

      this.playtimeStatus = this._buildPlaytimeStatus(usedMinutes, limitMinutes, parentLocked);
      return this.playtimeStatus;
    } catch (_) {
      return null;
    }
  }

  // ==========================================
  // Perfis & Saves Pessoais no Firestore
  // ==========================================

  async getUserProfile() {
    if (!this.user?.uid && !this.auth.currentUser?.uid) return null;
    const uid = this.user?.uid || this.auth.currentUser.uid;
    try {
      const snap = await getDoc(doc(this.db, 'users', uid));
      if (snap.exists()) {
        this.profile = { id: uid, ...snap.data() };
        return this.profile;
      }
    } catch (err) {
      console.warn('[FirebaseClient] Erro ao ler perfil:', err);
    }
    return null;
  }

  async syncUserProfile(profileData = {}) {
    if (!this.user?.uid) return null;
    try {
      const userRef = doc(this.db, 'users', this.user.uid);
      const updates = {
        nickname: profileData.nickname || this.profile?.nickname || this.user?.nickname || 'Aventureiro',
        heroId: profileData.heroId || this.profile?.heroId || 'char_wolf_hunter_m',
        x: Math.round(Number(profileData.x ?? this.profile?.x ?? 320)),
        y: Math.round(Number(profileData.y ?? this.profile?.y ?? 320)),
        level: Number(profileData.level ?? this.profile?.level ?? 1),
        xp: Number(profileData.xp ?? this.profile?.xp ?? 0),
        gold: Number(profileData.gold ?? this.profile?.gold ?? 100),
        lastOnline: serverTimestamp(),
        isOnline: true,
        updatedAt: serverTimestamp()
      };
      if (profileData.dragonsCount !== undefined) {
        updates.dragonsCount = Number(profileData.dragonsCount);
      }
      if (profileData.challengesCompleted !== undefined) {
        updates.challengesCompleted = Number(profileData.challengesCompleted);
      }
      if (profileData.customAvatar !== undefined) {
        updates.customAvatar = profileData.customAvatar || null;
      }

      await updateDoc(userRef, updates);
      this.profile = { ...(this.profile || {}), ...updates, id: this.user.uid };
      return this.profile;
    } catch (err) {
      console.warn('[FirebaseClient] Erro ao sincronizar perfil:', err);
      return null;
    }
  }

  async saveCloudGame(payload, force = false) {
    if (this._sessionDisplaced) {
      return { success: false, reason: 'session_displaced' };
    }
    if (!this.user?.uid) {
      return { success: false, reason: 'not_authenticated' };
    }
    // Proteção P2P: nunca sobrescrever save do jogador enquanto estiver visitando a ilha de um amigo
    if (this.isVisitingFriendIsland) {
      return { success: true, skipped: 'visiting_friend_island' };
    }

    const saveBodyObj = {
      player: payload.player || {},
      inventory: payload.inventory || {},
      dragons: payload.dragons || {},
      farming: payload.farming || null,
      codingProgress: payload.codingProgress || {},
      unlockedFeatures: Array.isArray(payload.unlockedFeatures) ? payload.unlockedFeatures : [],
      ownedOutfits: Array.isArray(payload.ownedOutfits) ? payload.ownedOutfits : ['top_tee'],
      placedObjects: Array.isArray(payload.placedObjects) ? payload.placedObjects : [],
      indoorMaps: payload.indoorMaps && typeof payload.indoorMaps === 'object' ? payload.indoorMaps : {},
      storyProgress: payload.storyProgress && typeof payload.storyProgress === 'object' ? payload.storyProgress : {},
      customAvatar: payload.customAvatar || payload.player?.customAvatar || null,
      activeHero: payload.activeHero || payload.player?.activeHero || 'char_wolf_hunter_m',
      savedAt: payload.savedAt || Date.now()
    };

    // Firestore rejeita `undefined`; remove-os (e valores não serializáveis) antes de gravar.
    const fingerprint = JSON.stringify(saveBodyObj);
    const cleanBody = JSON.parse(fingerprint);
    if (!force && this.lastSavedFingerprint === fingerprint) {
      return { success: true, cached: true };
    }

    try {
      const saveRef = doc(this.db, 'game_saves', this.user.uid);
      await setDoc(saveRef, {
        ...cleanBody,
        userId: this.user.uid,
        updatedAt: serverTimestamp()
      }, { merge: true });

      // Atualiza métricas agregadas no perfil para o Dashboard Admin
      const dragonsList = Array.isArray(saveBodyObj.dragons?.owned)
        ? saveBodyObj.dragons.owned
        : (Array.isArray(saveBodyObj.dragons) ? saveBodyObj.dragons : []);
      const completedChallenges = Array.isArray(saveBodyObj.codingProgress?.completed)
        ? saveBodyObj.codingProgress.completed.length
        : Object.keys(saveBodyObj.codingProgress?.completed || {}).length;

      const profileSyncPatch = {
        level: Number(saveBodyObj.player?.level ?? this.profile?.level ?? 1),
        xp: Number(saveBodyObj.player?.xp ?? this.profile?.xp ?? 0),
        gold: Number(saveBodyObj.player?.gold ?? this.profile?.gold ?? 100),
        heroId: saveBodyObj.activeHero || this.profile?.heroId || 'char_wolf_hunter_m',
        dragonsCount: dragonsList.length,
        challengesCompleted: completedChallenges,
        lastOnline: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      if (saveBodyObj.customAvatar) {
        profileSyncPatch.customAvatar = saveBodyObj.customAvatar;
      }

      await updateDoc(doc(this.db, 'users', this.user.uid), profileSyncPatch).catch(() => {});

      this.lastSavedFingerprint = fingerprint;
      return { success: true };
    } catch (err) {
      console.error('[FirebaseClient] Erro ao salvar jogo na nuvem:', err?.code, err?.message, `(${fingerprint.length} bytes)`);
      return { success: false, reason: err?.code || err?.message || 'firestore_error' };
    }
  }

  async loadCloudGame() {
    if (!this.user?.uid) return null;
    try {
      const snap = await getDoc(doc(this.db, 'game_saves', this.user.uid));
      if (!snap.exists()) return null;
      const data = snap.data();
      const pData = data.player || {};
      return {
        ...data,
        customAvatar: data.customAvatar || pData.customAvatar || null,
        activeHero: data.activeHero || pData.activeHero || pData.heroId || 'char_wolf_hunter_m'
      };
    } catch (err) {
      console.warn('[FirebaseClient] Erro ao carregar save da nuvem:', err);
      return null;
    }
  }

  // ==========================================
  // Ilha Oficial do Jogo (Criada/Editada pelo Admin)
  // Particionada em chunks de 200 KB para nunca estourar 1 MB no Firestore
  // ==========================================

  async saveGlobalWorldMap() {
    // Desativado: o mapa oficial é servido estaticamente via Vercel CDN (src/data/defaultWorldMap.json)
    return { success: false, disabled: true, reason: 'static_cdn_world_map' };
  }

  async loadGlobalWorldMap() {
    // Desativado: o mapa oficial é servido estaticamente via Vercel CDN (src/data/defaultWorldMap.json)
    return null;
  }

  subscribeGlobalWorldMap() {
    // Desativado: evita listener onSnapshot e leituras de chunks em world_maps/global
    return () => {};
  }

  // ==========================================
  // Canal de Compatibilidade com MultiplayerClient P2P
  // ==========================================

  setupRealtimeChannel(onRemotePlayerUpdate = null, onChatMessage = null, onMapUpdated = null) {
    if (onRemotePlayerUpdate) this.onRemotePlayerUpdateCallback = onRemotePlayerUpdate;
    if (onChatMessage) this.onChatMessageCallback = onChatMessage;
    if (onMapUpdated) this.onMapUpdatedCallback = onMapUpdated;
  }

  broadcastPlayerPosition() {}
  broadcastChatMessage() {}

  broadcastMapUpdate(mapData, updatedBy = null) {
    if (this.multiplayerClient && typeof this.multiplayerClient.sendMapUpdate === 'function') {
      const senderName = updatedBy || this.profile?.nickname || this.user?.nickname || 'Aventureiro';
      this.multiplayerClient.sendMapUpdate(mapData, senderName);
    }
  }

  broadcastCustomEvent(payload) {
    if (this.multiplayerClient && typeof this.multiplayerClient.sendCustomEvent === 'function') {
      this.multiplayerClient.sendCustomEvent(payload);
    }
  }

  // ==========================================
  // Modo Visitante Parental (Visita dos Pais à Ilha do Filho)
  // ==========================================

  async loadChildIslandForParent(childUid) {
    if (!childUid || !this.db) return null;
    try {
      const [userSnap, saveSnap] = await Promise.all([
        getDoc(doc(this.db, 'users', childUid)),
        getDoc(doc(this.db, 'game_saves', childUid))
      ]);
      if (!userSnap.exists()) return null;
      const childProfile = { id: childUid, ...userSnap.data() };
      const saveData = saveSnap.exists() ? saveSnap.data() : {};
      const ownedOutfits = Array.isArray(saveData.ownedOutfits) && saveData.ownedOutfits.length > 0
        ? saveData.ownedOutfits
        : ['top_tee'];
      return {
        childProfile,
        placedObjects: Array.isArray(saveData.placedObjects) ? saveData.placedObjects : [],
        indoorMaps: saveData.indoorMaps && typeof saveData.indoorMaps === 'object' ? saveData.indoorMaps : {},
        ownedOutfits
      };
    } catch (err) {
      console.warn('[FirebaseClient] Erro ao carregar ilha do filho para visita parental:', err);
      return null;
    }
  }

  async saveParentIslandOrganization(childUid, placedObjects = [], indoorMaps = null) {
    if (!childUid || !this.db) return { success: false };
    try {
      const patch = {
        placedObjects: Array.isArray(placedObjects) ? placedObjects : [],
        updatedAt: serverTimestamp()
      };
      if (indoorMaps && typeof indoorMaps === 'object') {
        patch.indoorMaps = indoorMaps;
      }
      await updateDoc(doc(this.db, 'game_saves', childUid), patch);
      return { success: true };
    } catch (err) {
      console.warn('[FirebaseClient] Erro ao salvar organização parental da ilha:', err);
      return { success: false, error: err?.message };
    }
  }

  subscribeChildIslandObjects(childUid, callback) {
    if (!childUid || !this.db || typeof callback !== 'function') return () => {};
    return onSnapshot(doc(this.db, 'game_saves', childUid), (snap) => {
      if (!snap.exists()) return;
      const data = snap.data();
      callback({
        placedObjects: Array.isArray(data.placedObjects) ? data.placedObjects : [],
        indoorMaps: data.indoorMaps && typeof data.indoorMaps === 'object' ? data.indoorMaps : {},
        ownedOutfits: Array.isArray(data.ownedOutfits) ? data.ownedOutfits : ['top_tee']
      });
    }, (err) => {
      console.warn('[FirebaseClient] Erro no listener de objetos da ilha:', err);
    });
  }

  async loadParentProfile() {
    const uid = this.auth?.currentUser?.uid || this.user?.uid;
    if (!uid || !this.db) return null;
    try {
      const snap = await getDoc(doc(this.db, 'parent_profiles', uid));
      return snap.exists() ? { id: uid, ...snap.data() } : null;
    } catch (_) {
      return null;
    }
  }

  async saveParentProfile(profileData = {}) {
    const uid = this.auth?.currentUser?.uid || this.user?.uid;
    if (!uid || !this.db) return { success: false };
    try {
      await setDoc(doc(this.db, 'parent_profiles', uid), {
        ...profileData,
        updatedAt: serverTimestamp()
      }, { merge: true });
      return { success: true };
    } catch (err) {
      console.warn('[FirebaseClient] Erro ao salvar perfil do responsável:', err);
      return { success: false, error: err?.message };
    }
  }

  async publishIslandVisitPresence(childUid, role, state = {}) {
    if (!childUid || !this.db) return;
    const fieldKey = role === 'parent' ? 'parentVisitor' : 'childHost';
    try {
      await setDoc(doc(this.db, 'island_visits', childUid), {
        [fieldKey]: {
          ...state,
          updatedAtMs: Date.now()
        },
        updatedAt: serverTimestamp()
      }, { merge: true });
    } catch (_) {}
  }

  async sendIslandVisitChat(childUid, { senderRole = 'parent', senderName = 'Responsável', text = '' } = {}) {
    if (!childUid || !this.db || !text.trim()) return;
    try {
      await setDoc(doc(this.db, 'island_visits', childUid), {
        lastChat: {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          senderRole,
          senderName: String(senderName || 'Visitante').slice(0, 32),
          text: String(text).trim().slice(0, 220),
          sentAtMs: Date.now()
        },
        updatedAt: serverTimestamp()
      }, { merge: true });
    } catch (_) {}
  }

  subscribeIslandVisitPresence(childUid, callback) {
    if (!childUid || !this.db || typeof callback !== 'function') return () => {};
    return onSnapshot(doc(this.db, 'island_visits', childUid), (snap) => {
      if (!snap.exists()) return;
      callback(snap.data());
    }, () => {});
  }

  onAuthChange(callback) {
    this.listeners.push(callback);
  }

  notifyAuthChange(event = 'UNKNOWN', session = null) {
    this.listeners.forEach((fn) => {
      try {
        fn(this.user, this.profile, event, session);
      } catch (e) {
        console.warn('[FirebaseClient] Erro em listener onAuthChange:', e);
      }
    });
  }
}

export default FirebaseClient;
