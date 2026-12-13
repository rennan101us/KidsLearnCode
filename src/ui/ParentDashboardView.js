/**
 * ParentDashboardView.js — Visualização e Controles do Dashboard Parental
 * Exibe perfil + avatar vivo do filho, gráfico semanal em blocos de horas,
 * evolução pedagógica (Blockly/Lua), dragões e seletor de tempo diário de tela.
 */

import { firestoreDb, doc, updateDoc, serverTimestamp } from '../config/firebase.js';
import { ModularAvatarRenderer } from '../engine/animation/ModularAvatarRenderer.js';
import { DEFAULT_AVATAR_CONFIG } from '../engine/animation/AvatarConfig.js';
import { PLAYABLE_HEROES } from '../engine/CharacterRegistry.js';

const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const WEEKDAY_FULL = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado'
];

function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatExactDuration(totalMinutes) {
  const mins = Math.max(0, Math.round(Number(totalMinutes) || 0));
  if (mins === 0) return '0 min';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${String(m).padStart(2, '0')}min`;
}

export class ParentDashboardView {
  constructor(portalInstance) {
    this.portal = portalInstance;
    this.activeChildId = null;
    this.avatarRenderer = new ModularAvatarRenderer();
    this.avatarAnimFrame = null;
    this.avatarAnimTime = 0;
    this.avatarLastTs = 0;
  }

  renderChildProgress(child) {
    this.activeChildId = child.id;

    const avatarName = (child.customAvatar?.name && String(child.customAvatar.name).trim())
      || child.nickname
      || 'Aventureiro';
    const avatarNameEl = document.getElementById('dash-child-avatar-name')
      || document.getElementById('dash-child-nickname');
    const accountSubEl = document.getElementById('dash-child-account-sub');
    const emailEl = document.getElementById('dash-child-email');
    const levelEl = document.getElementById('dash-child-level');
    const xpEl = document.getElementById('dash-child-xp');
    const goldEl = document.getElementById('dash-child-gold');

    if (avatarNameEl) avatarNameEl.innerText = avatarName;
    if (accountSubEl) {
      if (child.nickname && child.nickname.trim() && child.nickname.trim() !== avatarName) {
        accountSubEl.innerText = `Conta: ${child.nickname.trim()}`;
        accountSubEl.style.display = 'block';
      } else {
        accountSubEl.style.display = 'none';
      }
    }
    if (emailEl) emailEl.innerText = child.email;
    if (levelEl) levelEl.innerText = `Nível ${child.level || 1}`;
    if (xpEl) xpEl.innerText = `${child.xp || 0} XP`;
    if (goldEl) goldEl.innerText = `${child.gold || 0} Moedas`;

    this.renderAvatarPreview(child);
    this.renderTimeLimit(child);
    this.renderWeeklyPlaytimeChart(child);
    this.renderLearning(child);
    this.renderDragons(child.dragons || []);
  }

  resolveChildAvatarConfig(child) {
    if (child?.customAvatar && typeof child.customAvatar === 'object') {
      return { ...DEFAULT_AVATAR_CONFIG, ...child.customAvatar };
    }
    const heroMatch = PLAYABLE_HEROES.find((h) => h.id === child?.heroId);
    if (heroMatch?.avatarConfig) {
      return { ...DEFAULT_AVATAR_CONFIG, ...heroMatch.avatarConfig };
    }
    return { ...DEFAULT_AVATAR_CONFIG };
  }

  renderAvatarPreview(child) {
    this.stopAvatarPreview();
    const canvas = document.getElementById('dash-child-avatar-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const avatarConfig = this.resolveChildAvatarConfig(child);
    this.avatarAnimTime = 0;
    this.avatarLastTs = performance.now();

    const drawFrame = (ts) => {
      const dt = Math.min(0.1, Math.max(0, (ts - this.avatarLastTs) / 1000));
      this.avatarLastTs = ts;
      this.avatarAnimTime += dt;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const scale = 0.44;
      const targetX = canvas.width / 2;
      const targetY = 48;

      try {
        this.avatarRenderer.render(
          ctx,
          targetX,
          targetY,
          'down',
          'idle',
          this.avatarAnimTime,
          avatarConfig,
          scale
        );
      } catch (err) {
        console.warn('[ParentDashboardView] Falha ao renderizar avatar:', err);
        this.stopAvatarPreview();
        return;
      }

      this.avatarAnimFrame = requestAnimationFrame(drawFrame);
    };

    this.avatarAnimFrame = requestAnimationFrame(drawFrame);
  }

  stopAvatarPreview() {
    if (this.avatarAnimFrame) {
      cancelAnimationFrame(this.avatarAnimFrame);
      this.avatarAnimFrame = null;
    }
  }

  renderTimeLimit(child) {
    const minutes = child.dailyTimeLimitMinutes;
    const timeSelector = document.getElementById('time-limit-selector');
    timeSelector?.querySelectorAll('.btn-time-pill').forEach(btn => {
      const btnMin = btn.dataset.minutes;
      const isActive = (minutes === null && btnMin === 'unlimited') || (String(minutes) === btnMin);
      btn.classList.toggle('active', isActive);
    });

    const todayKey = formatDateKey(new Date());
    const played = child.playtimeDateKey === todayKey
      ? Number(child.minutesPlayedToday || 0)
      : Number(child.playtimeByDay?.[todayKey] || 0);

    const usageText = document.getElementById('dash-today-usage-text');
    if (usageText) {
      usageText.innerText = `${formatExactDuration(played)} jogados ${minutes ? `(de ${formatExactDuration(minutes)})` : '(Ilimitado)'}`;
    }
    const fill = document.getElementById('dash-usage-progress-fill');
    if (fill) {
      fill.style.width = minutes ? `${Math.min(100, Math.round((played / minutes) * 100))}%` : '0%';
    }
  }

  renderWeeklyPlaytimeChart(child) {
    const chartEl = document.getElementById('dash-weekly-chart');
    const totalBadgeEl = document.getElementById('dash-weekly-total-badge');
    const tooltipEl = document.getElementById('dash-weekly-tooltip');
    if (!chartEl) return;

    const now = new Date();
    const todayKey = formatDateKey(now);
    const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
    const byDay = { ...(child.playtimeByDay || {}) };

    // Garante que o uso de hoje reflita também playtimeTodayMinutes para contas existentes
    if (child.playtimeDateKey === todayKey) {
      byDay[todayKey] = Math.max(Number(byDay[todayKey] || 0), Number(child.minutesPlayedToday || 0));
    }

    const days = Array.from({ length: 7 }, (_, idx) => {
      const date = new Date(startOfWeek.getFullYear(), startOfWeek.getMonth(), startOfWeek.getDate() + idx);
      const key = formatDateKey(date);
      const minutes = Math.max(0, Math.round(Number(byDay[key] || 0)));
      const dd = String(date.getDate()).padStart(2, '0');
      const mm = String(date.getMonth() + 1).padStart(2, '0');
      return {
        idx,
        key,
        shortLabel: WEEKDAY_SHORT[idx],
        fullLabel: WEEKDAY_FULL[idx],
        dateStr: `${dd}/${mm}`,
        minutes,
        isToday: key === todayKey
      };
    });

    const totalWeekMinutes = days.reduce((acc, d) => acc + d.minutes, 0);
    if (totalBadgeEl) {
      totalBadgeEl.innerText = `Total na semana: ${formatExactDuration(totalWeekMinutes)}`;
    }

    const maxHours = Math.max(4, ...days.map((d) => Math.ceil(d.minutes / 60)));

    chartEl.innerHTML = days.map((day) => {
      const fullBlocks = Math.floor(day.minutes / 60);
      const remMinutes = day.minutes % 60;
      const blocksHtml = [];

      for (let b = 0; b < fullBlocks; b++) {
        blocksHtml.push('<span class="weekly-hour-block is-full" aria-hidden="true"></span>');
      }

      if (remMinutes > 0) {
        const pct = Math.max(22, Math.round((remMinutes / 60) * 100));
        blocksHtml.push(
          `<span class="weekly-hour-block is-partial" style="--partial-height: ${pct}%;" aria-hidden="true"></span>`
        );
      }

      if (day.minutes === 0) {
        blocksHtml.push('<span class="weekly-hour-empty" aria-hidden="true"></span>');
      }

      const exactText = formatExactDuration(day.minutes);
      const hoursLabel = day.minutes > 0 ? `${(day.minutes / 60).toFixed(1).replace('.0', '')}h` : '0h';

      return `
        <button
          type="button"
          class="weekly-day-col ${day.isToday ? 'is-today' : ''} ${day.minutes > 0 ? 'has-time' : ''}"
          data-day-full="${day.fullLabel}"
          data-day-date="${day.dateStr}"
          data-day-exact="${exactText}"
          aria-label="${day.fullLabel} (${day.dateStr}): ${exactText}"
        >
          <span class="weekly-day-hours-hint">${hoursLabel}</span>
          <span class="weekly-blocks-stack" style="--max-blocks: ${maxHours};">
            ${blocksHtml.join('')}
          </span>
          <span class="weekly-day-label">${day.shortLabel}</span>
          <span class="weekly-day-date">${day.dateStr}</span>
        </button>
      `;
    }).join('');

    if (!tooltipEl) return;

    const showTooltip = (colEl) => {
      const shell = chartEl.parentElement;
      if (!shell) return;
      const fullLabel = colEl.dataset.dayFull || '';
      const dateStr = colEl.dataset.dayDate || '';
      const exactText = colEl.dataset.dayExact || '0 min';

      tooltipEl.innerHTML = `
        <strong>${fullLabel} (${dateStr})</strong>
        <span>Tempo jogado: <b>${exactText}</b></span>
      `;
      tooltipEl.classList.add('is-visible');
      tooltipEl.setAttribute('aria-hidden', 'false');

      const shellRect = shell.getBoundingClientRect();
      const colRect = colEl.getBoundingClientRect();
      const centerX = colRect.left - shellRect.left + colRect.width / 2;
      const clampedX = Math.max(82, Math.min(shellRect.width - 82, centerX));
      tooltipEl.style.left = `${clampedX}px`;
    };

    const hideTooltip = () => {
      tooltipEl.classList.remove('is-visible');
      tooltipEl.setAttribute('aria-hidden', 'true');
    };

    chartEl.querySelectorAll('.weekly-day-col').forEach((colEl) => {
      colEl.addEventListener('mouseenter', () => showTooltip(colEl));
      colEl.addEventListener('focus', () => showTooltip(colEl));
      colEl.addEventListener('mouseleave', hideTooltip);
      colEl.addEventListener('blur', hideTooltip);
    });
  }

  renderLearning(child) {
    const completed = child.codingProgress?.completedLessons || [];
    const mastery = child.codingProgress?.luaMastery || null;
    const totalLessons = mastery?.totalLessons || 42;

    const countEl = document.getElementById('dash-lessons-completed-count');
    if (countEl) countEl.innerText = completed.length;

    const learnFill = document.getElementById('dash-learning-progress-fill');
    if (learnFill) {
      learnFill.style.width = `${Math.min(100, Math.round((completed.length / totalLessons) * 100))}%`;
    }

    this.renderConcepts(completed, mastery);
    this.renderUnlockedAssets(child.codingProgress?.unlockedAssets || []);
  }

  renderConcepts(completed, mastery = null) {
    const container = document.getElementById('dash-concepts-container');
    if (!container) return;

    if (mastery && Array.isArray(mastery.pillars) && mastery.pillars.length > 0) {
      const stars = mastery.puzzles?.efficiencyStarsCount || 0;
      const puzzles = mastery.puzzles?.solvedCount || 0;
      const headerSummary = `
        <div class="concept-card completed" style="grid-column: 1 / -1; justify-content: space-between;">
          <div>
            <div style="font-weight: 900; font-size: 0.9rem;">Grimório Lua — ${mastery.rank || 'Aprendiz das Estrelas'}</div>
            <div style="font-size: 0.76rem; color: var(--animal-text-muted);">Puzzles de Dragão: ${puzzles} • Estrelas de Eficiência: ${stars}</div>
          </div>
          <span style="padding: 3px 10px; border-radius: 50px; background: #e6f9f6; color: #0f8e83; font-weight: 900; font-size: 0.78rem;">${mastery.overallPercent || 0}%</span>
        </div>
      `;

      container.innerHTML = headerSummary + mastery.pillars.map(p => {
        const isDone = p.percent >= 100;
        return `
          <div class="concept-card ${isDone ? 'completed' : ''}">
            <svg viewBox="0 0 24 24" class="ui-icon" style="color: ${isDone ? '#10b981' : '#c4b89e'};" fill="none" stroke="currentColor" stroke-width="2.5">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            <div style="flex:1;">
              <div style="font-weight: 800; font-size: 0.85rem;">${p.name} (${p.completed}/${p.total})</div>
              <div style="font-size: 0.74rem; color: var(--animal-text-muted);">${p.status} • ${p.percent}%</div>
            </div>
          </div>
        `;
      }).join('');
      return;
    }

    const concepts = [
      { id: 'bambu_01_chair', name: 'Variáveis Simples (local)', mentor: 'Bambu, o Engenheiro' },
      { id: 'bambu_03_straw_bed', name: 'Condicionais (if / then)', mentor: 'Bambu, o Engenheiro' },
      { id: 'bambu_05_tent', name: 'Laços de Repetição (for)', mentor: 'Bambu, o Engenheiro' },
      { id: 'casco_01_incubator', name: 'Funções & 1º Dragão', mentor: 'Mestre Casco' },
      { id: 'flora_02_wheat', name: 'Tabelas & Listas Lua', mentor: 'Flora dos Brotos' }
    ];

    container.innerHTML = concepts.map(c => {
      const isDone = completed.includes(c.id);
      return `
        <div class="concept-card ${isDone ? 'completed' : ''}">
          <svg viewBox="0 0 24 24" class="ui-icon" style="color: ${isDone ? '#10b981' : '#c4b89e'};" fill="none" stroke="currentColor" stroke-width="2.5">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
          <div>
            <div style="font-weight: 800; font-size: 0.85rem;">${c.name}</div>
            <div style="font-size: 0.75rem; color: var(--animal-text-muted);">${c.mentor}</div>
          </div>
        </div>
      `;
    }).join('');
  }

  renderUnlockedAssets(unlocked) {
    const container = document.getElementById('dash-unlocked-assets');
    if (!container) return;
    container.innerHTML = unlocked.length > 0
      ? unlocked.map(a => `<span class="asset-pill">${a.replace('prop_', '').replace('_', ' ')}</span>`).join('')
      : '<span style="font-size:0.85rem;color:var(--animal-text-muted);">Nenhum item desbloqueado ainda.</span>';
  }

  renderDragons(dragons) {
    const container = document.getElementById('dash-dragons-container');
    if (!container) return;
    container.innerHTML = dragons.length > 0
      ? dragons.map(d => `
        <div class="dragon-portal-card">
          <div class="dragon-portal-name">${d.name}</div>
          <div class="dragon-portal-lvl">Nível ${d.level} • ${d.element}</div>
        </div>
      `).join('')
      : '<p style="font-size:0.85rem;color:var(--animal-text-muted);">Nenhum dragão recrutado ainda.</p>';
  }

  async saveTimeLimit(onSavedCallback) {
    if (!this.activeChildId) return;
    const activeBtn = document.querySelector('.btn-time-pill.active');
    const rawVal = activeBtn ? activeBtn.dataset.minutes : 'unlimited';
    const dailyLimitMinutes = rawVal === 'unlimited' ? 0 : Math.max(0, Number(rawVal) || 0);

    try {
      await updateDoc(doc(firestoreDb, 'users', this.activeChildId), {
        dailyLimitMinutes,
        updatedAt: serverTimestamp()
      });
      const label = dailyLimitMinutes > 0 ? formatExactDuration(dailyLimitMinutes) : 'Ilimitado';
      this.portal?.showAlert?.(`Limite diário atualizado para ${label}! A alteração já vale em tempo real no jogo.`, 'info');
      if (typeof onSavedCallback === 'function') onSavedCallback();
    } catch (err) {
      this.portal?.showAlert?.(err?.message || 'Erro ao atualizar limite diário no Firebase.', 'error');
    }
  }
}
