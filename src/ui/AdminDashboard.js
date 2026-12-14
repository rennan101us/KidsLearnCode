/**
 * AdminDashboard.js — Controlador do Painel Administrativo (Google Firebase)
 * - Protegido por Firebase Auth + role === 'admin' no Firestore
 * - KPIs gerais + KPI de Ganhos no Mês (receita mensal em centavos -> BRL)
 * - Lista pesquisável de todos os players + modal de detalhes, histórico de pagamentos e moderação
 */

import {
  firebaseAuth,
  firestoreDb,
  signInWithEmailAndPassword,
  fbSignOut,
  onAuthStateChanged,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  addDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  increment,
  Timestamp
} from '../config/firebase.js';

function getCurrentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function formatBRL(cents) {
  return (Number(cents || 0) / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

function toJsDate(ts) {
  if (!ts) return null;
  if (typeof ts.toDate === 'function') return ts.toDate();
  if (typeof ts === 'number' || typeof ts === 'string') return new Date(ts);
  if (ts.seconds) return new Date(ts.seconds * 1000);
  return null;
}

function formatDateTime(ts) {
  const d = toJsDate(ts);
  if (!d || isNaN(d.getTime())) return 'Nunca';
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

class AdminDashboard {
  constructor() {
    this.players = [];
    this.selectedPlayer = null;
    this.selectedMonthKey = getCurrentMonthKey();

    this.loginSection = document.getElementById('admin-login-section');
    this.dashSection = document.getElementById('admin-dashboard-section');
    this.alertBox = document.getElementById('admin-alert');
    this.btnRefresh = document.getElementById('btn-admin-refresh');
    this.btnLogout = document.getElementById('btn-admin-logout');
    this.monthPicker = document.getElementById('admin-month-picker');
    this.searchInput = document.getElementById('admin-search-input');
    this.roleFilter = document.getElementById('admin-filter-role');
    this.tbody = document.getElementById('admin-players-tbody');
    this.detailModal = document.getElementById('player-detail-modal');

    if (this.monthPicker) this.monthPicker.value = this.selectedMonthKey;

    this.bindEvents();
    this.initAuth();
  }

  showAlert(msg, isError = false) {
    if (!this.alertBox) return;
    this.alertBox.style.display = 'block';
    this.alertBox.className = `alert-box ${isError ? 'alert-error' : 'alert-ok'}`;
    this.alertBox.textContent = msg;
  }

  hideAlert() {
    if (this.alertBox) this.alertBox.style.display = 'none';
  }

  bindEvents() {
    document.getElementById('admin-login-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      this.hideAlert();
      const email = document.getElementById('admin-email')?.value.trim().toLowerCase();
      const password = document.getElementById('admin-password')?.value;
      const submitBtn = document.getElementById('btn-admin-login-submit');
      if (submitBtn) submitBtn.disabled = true;
      try {
        await signInWithEmailAndPassword(firebaseAuth, email, password);
      } catch (err) {
        this.showAlert(err?.message || 'E-mail ou senha inválidos.', true);
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    this.btnLogout?.addEventListener('click', async () => {
      await fbSignOut(firebaseAuth);
    });

    this.btnRefresh?.addEventListener('click', () => this.loadAllData());

    this.monthPicker?.addEventListener('change', () => {
      this.selectedMonthKey = this.monthPicker.value || getCurrentMonthKey();
      this.loadMonthlyRevenue();
    });

    this.searchInput?.addEventListener('input', () => this.renderPlayersTable());
    this.roleFilter?.addEventListener('change', () => this.renderPlayersTable());

    document.getElementById('btn-close-detail-modal')?.addEventListener('click', () => {
      if (this.detailModal) this.detailModal.style.display = 'none';
      this.selectedPlayer = null;
    });

    document.getElementById('form-register-payment')?.addEventListener('submit', (e) => this.handleRegisterPayment(e));
    document.getElementById('btn-save-detail-limit')?.addEventListener('click', () => this.handleSaveDailyLimit());
    document.getElementById('btn-toggle-role')?.addEventListener('click', () => this.handleToggleRole());
    document.getElementById('btn-reset-save')?.addEventListener('click', () => this.handleResetSave());
    document.getElementById('btn-toggle-ban')?.addEventListener('click', () => this.handleToggleBan());
  }

  initAuth() {
    onAuthStateChanged(firebaseAuth, async (user) => {
      if (!user) {
        this.setAuthenticatedView(false);
        return;
      }

      try {
        const snap = await getDoc(doc(firestoreDb, 'users', user.uid));
        const profile = snap.exists() ? snap.data() : null;
        if (!profile || profile.role !== 'admin') {
          await fbSignOut(firebaseAuth);
          this.setAuthenticatedView(false);
          this.showAlert('Acesso negado: esta conta não possui permissão de administrador.', true);
          return;
        }

        this.hideAlert();
        this.setAuthenticatedView(true);
        await this.loadAllData();
      } catch (err) {
        this.showAlert(err?.message || 'Erro ao verificar permissão de administrador.', true);
        this.setAuthenticatedView(false);
      }
    });
  }

  setAuthenticatedView(isAdmin) {
    if (this.loginSection) this.loginSection.style.display = isAdmin ? 'none' : 'block';
    if (this.dashSection) this.dashSection.style.display = isAdmin ? 'block' : 'none';
    if (this.btnRefresh) this.btnRefresh.style.display = isAdmin ? 'inline-flex' : 'none';
    if (this.btnLogout) this.btnLogout.style.display = isAdmin ? 'inline-flex' : 'none';
  }

  async loadAllData() {
    const syncLabel = document.getElementById('admin-last-sync');
    if (syncLabel) syncLabel.textContent = 'Sincronizando...';

    try {
      await Promise.all([
        this.loadPlayers(),
        this.loadMonthlyRevenue()
      ]);
      if (syncLabel) {
        syncLabel.textContent = `Atualizado às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
      }
    } catch (err) {
      this.showAlert(`Erro ao carregar dados: ${err?.message || err}`, true);
    }
  }

  async loadPlayers() {
    const snap = await getDocs(collection(firestoreDb, 'users'));
    this.players = [];
    snap.forEach((d) => {
      this.players.push({ id: d.id, ...d.data() });
    });

    // Ordena por último acesso (mais recente primeiro)
    this.players.sort((a, b) => {
      const da = toJsDate(a.lastOnline)?.getTime() || 0;
      const db = toJsDate(b.lastOnline)?.getTime() || 0;
      return db - da;
    });

    this.computePlayerKPIs();
    this.renderPlayersTable();
  }

  async loadMonthlyRevenue() {
    const monthKey = this.selectedMonthKey || getCurrentMonthKey();
    let totalCents = 0;
    let paidCount = 0;

    try {
      // Consulta direta de pagamentos aprovados do mês para máxima precisão
      const q = query(
        collection(firestoreDb, 'payments'),
        where('monthKey', '==', monthKey),
        where('status', '==', 'paid')
      );
      const snap = await getDocs(q);
      snap.forEach((d) => {
        const p = d.data();
        totalCents += Number(p.amountCents || 0);
        paidCount++;
      });
    } catch (err) {
      // Fallback para documento agregador mensal se índice ainda estiver construindo
      try {
        const aggSnap = await getDoc(doc(firestoreDb, 'analytics_monthly', monthKey));
        if (aggSnap.exists()) {
          totalCents = Number(aggSnap.data().revenueCents || 0);
          paidCount = Number(aggSnap.data().paymentCount || 0);
        }
      } catch (_) {}
    }

    const revEl = document.getElementById('kpi-monthly-revenue');
    const countEl = document.getElementById('kpi-monthly-payments-count');
    if (revEl) revEl.textContent = formatBRL(totalCents);
    if (countEl) countEl.textContent = `${paidCount} pagamento${paidCount === 1 ? '' : 's'} aprovado${paidCount === 1 ? '' : 's'} em ${monthKey}`;
  }

  computePlayerKPIs() {
    const nowMs = Date.now();
    const sixMinAgo = nowMs - 6 * 60 * 1000;
    const oneDayAgo = nowMs - 24 * 60 * 60 * 1000;
    const sevenDaysAgo = nowMs - 7 * 24 * 60 * 60 * 1000;

    let activeToday = 0;
    let activeWeek = 0;
    let onlineNow = 0;
    let totalMinutes = 0;
    let totalChallenges = 0;
    let paidSubscribers = 0;

    for (const p of this.players) {
      const lastMs = toJsDate(p.lastOnline)?.getTime() || 0;
      if (lastMs >= oneDayAgo) activeToday++;
      if (lastMs >= sevenDaysAgo) activeWeek++;
      if (p.isOnline && lastMs >= sixMinAgo) onlineNow++;
      totalMinutes += Number(p.totalPlaytimeMinutes || 0);
      totalChallenges += Number(p.challengesCompleted || 0);
      if (p.subscription?.status === 'active') paidSubscribers++;
    }

    const total = this.players.length;
    const avgMin = total > 0 ? Math.round(totalMinutes / total) : 0;
    const totalHours = (totalMinutes / 60).toFixed(1);

    document.getElementById('kpi-total-players').textContent = String(total);
    document.getElementById('kpi-paid-subscribers').textContent = `${paidSubscribers} assinante${paidSubscribers === 1 ? '' : 's'} ativo${paidSubscribers === 1 ? '' : 's'}`;
    document.getElementById('kpi-active-today-week').textContent = `${activeToday} / ${activeWeek}`;
    document.getElementById('kpi-online-now').textContent = String(onlineNow);
    document.getElementById('kpi-total-playtime').textContent = `${totalHours}h`;
    document.getElementById('kpi-avg-playtime').textContent = `Média: ${avgMin} min/jogador`;
    document.getElementById('kpi-challenges-total').textContent = String(totalChallenges);
  }

  renderPlayersTable() {
    if (!this.tbody) return;
    const term = (this.searchInput?.value || '').trim().toLowerCase();
    const filter = this.roleFilter?.value || 'all';

    const filtered = this.players.filter((p) => {
      if (filter === 'admin' && p.role !== 'admin') return false;
      if (filter === 'player' && p.role === 'admin') return false;
      if (filter === 'banned' && !p.banned) return false;
      if (filter === 'paid' && p.subscription?.status !== 'active') return false;

      if (!term) return true;
      const hay = `${p.nickname || ''} ${p.email || ''} ${p.subscription?.plan || ''} ${p.parentEmail || ''}`.toLowerCase();
      return hay.includes(term);
    });

    if (filtered.length === 0) {
      this.tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--text-muted);">Nenhum jogador encontrado com este filtro.</td></tr>';
      return;
    }

    this.tbody.innerHTML = filtered.map((p) => {
      const roleBadge = p.role === 'admin'
        ? '<span class="badge badge-gold">Admin</span>'
        : '<span class="badge badge-soft">Player</span>';
      const banBadge = p.banned ? ' <span class="badge badge-orange">Suspenso</span>' : '';
      const subBadge = p.subscription?.status === 'active'
        ? `<span class="badge badge-mint">${escapeHtml(p.subscription.plan || 'Pago')}</span>`
        : '<span class="badge badge-soft">Gratuito</span>';
      const parentalText = p.dailyLimitMinutes > 0
        ? `Limite: ${p.dailyLimitMinutes}m/dia`
        : (p.isMinor ? 'Menor (sem limite)' : 'Adulto');

      return `
        <tr>
          <td>
            <div style="font-weight:800;">${escapeHtml(p.nickname || 'Aventureiro')} ${roleBadge}${banBadge}</div>
            <div class="mono" style="font-size:0.75rem;color:var(--text-muted);">${escapeHtml(p.email || '')}</div>
          </td>
          <td class="mono">Nv.${p.level || 1} • ${p.xp || 0} XP • ${p.gold || 0}g</td>
          <td class="mono">${p.dragonsCount || 0} dragões • ${p.challengesCompleted || 0} desafios</td>
          <td class="mono">${p.playtimeTodayMinutes || 0}m hoje / ${p.totalPlaytimeMinutes || 0}m total</td>
          <td class="mono" style="font-size:0.78rem;">${formatDateTime(p.lastOnline)}</td>
          <td>
            ${subBadge}
            <div style="font-size:0.74rem;color:var(--text-muted);margin-top:3px;">${escapeHtml(parentalText)}</div>
          </td>
          <td>
            <button type="button" class="pill-btn btn-wood btn-open-player-detail" data-uid="${escapeHtml(p.id)}" style="padding:6px 14px;font-size:0.78rem;">
              Gerenciar
            </button>
          </td>
        </tr>
      `;
    }).join('');

    this.tbody.querySelectorAll('.btn-open-player-detail').forEach((btn) => {
      btn.addEventListener('click', () => {
        const uid = btn.dataset.uid;
        const player = this.players.find((x) => x.id === uid);
        if (player) this.openPlayerDetail(player);
      });
    });
  }

  async openPlayerDetail(player) {
    this.selectedPlayer = player;
    if (this.detailModal) this.detailModal.style.display = 'flex';

    document.getElementById('detail-player-title').textContent = `${player.nickname || 'Aventureiro'} (${player.role === 'admin' ? 'Admin' : 'Player'})`;
    document.getElementById('detail-player-email').textContent = `${player.email || ''} • UID: ${player.id}`;
    document.getElementById('detail-stat-level').textContent = `Nv.${player.level || 1} (${player.xp || 0} XP)`;
    document.getElementById('detail-stat-gold').textContent = `${player.gold || 0}`;
    document.getElementById('detail-stat-dragons').textContent = `${player.dragonsCount || 0}`;
    document.getElementById('detail-stat-challenges').textContent = `${player.challengesCompleted || 0}`;

    const limitInput = document.getElementById('detail-daily-limit');
    if (limitInput) limitInput.value = Number(player.dailyLimitMinutes || 0);

    const btnRole = document.getElementById('btn-toggle-role');
    if (btnRole) btnRole.textContent = player.role === 'admin' ? 'Rebaixar para Player' : 'Promover para Admin';

    const btnBan = document.getElementById('btn-toggle-ban');
    if (btnBan) btnBan.textContent = player.banned ? 'Reativar Conta' : 'Suspender Conta';

    await this.loadPlayerPayments(player.id);
  }

  async loadPlayerPayments(uid) {
    const listEl = document.getElementById('detail-payments-list');
    if (!listEl) return;
    listEl.textContent = 'Carregando histórico de pagamentos...';

    try {
      const q = query(
        collection(firestoreDb, 'payments'),
        where('userId', '==', uid),
        orderBy('paidAt', 'desc')
      );
      const snap = await getDocs(q);
      if (snap.empty) {
        listEl.innerHTML = '<span style="color:var(--text-muted);">Nenhum pagamento registrado para este usuário.</span>';
        return;
      }

      const items = [];
      snap.forEach((d) => items.push({ id: d.id, ...d.data() }));
      listEl.innerHTML = items.map((pay) => {
        const statusClass = pay.status === 'paid' ? 'badge-mint' : (pay.status === 'pending' ? 'badge-gold' : 'badge-orange');
        const statusLabel = pay.status === 'paid' ? 'Pago' : (pay.status === 'pending' ? 'Pendente' : 'Estornado');
        return `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border-bottom:1px solid #e7decb;gap:10px;flex-wrap:wrap;">
            <div>
              <strong class="mono">${formatBRL(pay.amountCents)}</strong>
              <span style="color:var(--text-muted);font-size:0.78rem;"> • Plano ${escapeHtml(pay.plan || 'mensal')} (${escapeHtml(pay.method || 'pix')})</span>
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="mono" style="font-size:0.75rem;color:var(--text-muted);">${formatDateTime(pay.paidAt)}</span>
              <span class="badge ${statusClass}">${statusLabel}</span>
            </div>
          </div>
        `;
      }).join('');
    } catch (err) {
      // Fallback sem orderBy caso o índice composto ainda esteja sendo criado
      const qFallback = query(collection(firestoreDb, 'payments'), where('userId', '==', uid));
      const snap = await getDocs(qFallback);
      if (snap.empty) {
        listEl.innerHTML = '<span style="color:var(--text-muted);">Nenhum pagamento registrado para este usuário.</span>';
        return;
      }
      const items = [];
      snap.forEach((d) => items.push({ id: d.id, ...d.data() }));
      listEl.innerHTML = items.map((pay) => `
        <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #e7decb;">
          <strong class="mono">${formatBRL(pay.amountCents)}</strong>
          <span>${escapeHtml(pay.plan || 'mensal')} • ${escapeHtml(pay.status || 'paid')}</span>
        </div>
      `).join('');
    }
  }

  async handleRegisterPayment(e) {
    e.preventDefault();
    if (!this.selectedPlayer) return;

    const amountBrl = Number(document.getElementById('pay-amount-brl')?.value || 0);
    const amountCents = Math.round(amountBrl * 100);
    const plan = document.getElementById('pay-plan')?.value || 'mensal';
    const method = document.getElementById('pay-method')?.value || 'pix';
    const status = document.getElementById('pay-status')?.value || 'paid';

    if (amountCents <= 0) return;

    const monthKey = getCurrentMonthKey();
    try {
      await addDoc(collection(firestoreDb, 'payments'), {
        userId: this.selectedPlayer.id,
        userEmail: this.selectedPlayer.email || '',
        userNickname: this.selectedPlayer.nickname || 'Aventureiro',
        amountCents,
        currency: 'BRL',
        plan,
        method,
        status,
        monthKey,
        paidAt: serverTimestamp(),
        createdAt: serverTimestamp()
      });

      if (status === 'paid') {
        const periodDays = plan === 'anual' ? 365 : 30;
        const periodEnd = Timestamp.fromMillis(Date.now() + periodDays * 24 * 60 * 60 * 1000);
        await updateDoc(doc(firestoreDb, 'users', this.selectedPlayer.id), {
          subscription: {
            status: 'active',
            plan,
            currentPeriodEnd: periodEnd
          },
          updatedAt: serverTimestamp()
        });

        await setDoc(doc(firestoreDb, 'analytics_monthly', monthKey), {
          monthKey,
          revenueCents: increment(amountCents),
          paymentCount: increment(1),
          updatedAt: serverTimestamp()
        }, { merge: true });
      }

      document.getElementById('pay-amount-brl').value = '';
      this.showAlert('Pagamento registrado com sucesso!');
      await Promise.all([
        this.loadPlayerPayments(this.selectedPlayer.id),
        this.loadAllData()
      ]);
    } catch (err) {
      this.showAlert(`Erro ao registrar pagamento: ${err?.message || err}`, true);
    }
  }

  async handleSaveDailyLimit() {
    if (!this.selectedPlayer) return;
    const dailyLimitMinutes = Math.max(0, Number(document.getElementById('detail-daily-limit')?.value || 0));
    try {
      await updateDoc(doc(firestoreDb, 'users', this.selectedPlayer.id), {
        dailyLimitMinutes,
        updatedAt: serverTimestamp()
      });
      this.selectedPlayer.dailyLimitMinutes = dailyLimitMinutes;
      this.showAlert(`Limite diário de ${this.selectedPlayer.nickname} atualizado para ${dailyLimitMinutes || 'Ilimitado'} min.`);
      await this.loadPlayers();
    } catch (err) {
      this.showAlert(`Erro ao atualizar limite: ${err?.message || err}`, true);
    }
  }

  async handleToggleRole() {
    if (!this.selectedPlayer) return;
    const nextRole = this.selectedPlayer.role === 'admin' ? 'player' : 'admin';
    if (!confirm(`Confirmar alteração de permissão de ${this.selectedPlayer.nickname} para "${nextRole}"?`)) return;
    try {
      await updateDoc(doc(firestoreDb, 'users', this.selectedPlayer.id), {
        role: nextRole,
        updatedAt: serverTimestamp()
      });
      this.selectedPlayer.role = nextRole;
      this.showAlert(`Permissão atualizada para ${nextRole}.`);
      await this.loadPlayers();
      this.openPlayerDetail(this.selectedPlayer);
    } catch (err) {
      this.showAlert(`Erro ao alterar permissão: ${err?.message || err}`, true);
    }
  }

  async handleResetSave() {
    if (!this.selectedPlayer) return;
    if (!confirm(`ATENÇÃO: Isso vai zerar o progresso, nível, moedas e inventário de ${this.selectedPlayer.nickname}. Deseja continuar?`)) return;
    try {
      const resetNonce = Date.now();
      await setDoc(doc(firestoreDb, 'game_saves', this.selectedPlayer.id), {
        userId: this.selectedPlayer.id,
        resetNonce,
        savedAt: resetNonce,
        player: {
          level: 1,
          xp: 0,
          gold: 100,
          onboardingCompleted: false,
          tutorialCompleted: false,
          clothingState: 'naked'
        },
        inventory: { items: [], eggs: [] },
        dragons: { party: [], formation: [], activeDragonId: null },
        codingProgress: { completedLessons: [], unlockedAssets: [] },
        ownedOutfits: [],
        placedObjects: [],
        indoorMaps: {},
        storyProgress: null,
        farming: null,
        customAvatar: null,
        updatedAt: serverTimestamp()
      });
      await updateDoc(doc(firestoreDb, 'users', this.selectedPlayer.id), {
        level: 1,
        xp: 0,
        gold: 100,
        dragonsCount: 0,
        challengesCompleted: 0,
        updatedAt: serverTimestamp()
      });
      this.showAlert(`Progresso de ${this.selectedPlayer.nickname} resetado com sucesso.`);
      await this.loadPlayers();
    } catch (err) {
      this.showAlert(`Erro ao resetar progresso: ${err?.message || err}`, true);
    }
  }

  async handleToggleBan() {
    if (!this.selectedPlayer) return;
    const nextBanned = !this.selectedPlayer.banned;
    const label = nextBanned ? 'SUSPENDER' : 'REATIVAR';
    if (!confirm(`Deseja ${label} a conta de ${this.selectedPlayer.nickname}?`)) return;
    try {
      await updateDoc(doc(firestoreDb, 'users', this.selectedPlayer.id), {
        banned: nextBanned,
        updatedAt: serverTimestamp()
      });
      this.selectedPlayer.banned = nextBanned;
      this.showAlert(`Conta ${nextBanned ? 'suspensa' : 'reativada'} com sucesso.`);
      await this.loadPlayers();
      this.openPlayerDetail(this.selectedPlayer);
    } catch (err) {
      this.showAlert(`Erro ao atualizar status da conta: ${err?.message || err}`, true);
    }
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => {
    window.adminDashboard = new AdminDashboard();
  });
}
