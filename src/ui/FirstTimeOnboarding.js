/**
 * FirstTimeOnboarding.js - KidsLearnCode
 * Passaporte oficial da Ilha Lua (Animal Island UI, 100% SVG, zero emojis):
 * Etapa 1 ('name'): Passaporte com campo editável para o nome do aventureiro + botão Avançar -> Personalizar Personagem.
 * Etapa 2 ('review'): Volta ao Passaporte exibindo a foto 3x4 do personagem personalizado + nome.
 *   Ao clicar em "Confirmar Passaporte", um carimbo aleatório de dragão (assets/Dragon/stamps/*.svg)
 *   é carimbado com animação de impacto, som e partículas antes de iniciar a aventura.
 */

import { soundFX } from '../engine/SoundFX.js';
import { ModularAvatarRenderer } from '../engine/animation/ModularAvatarRenderer.js';
import { spawnDockSparkles } from './DockSparkles.js';

export const DRAGON_PASSPORT_STAMPS = [
  { id: 'dragon_fly_solar', name: 'Solar', src: 'assets/Dragon/stamps/dragon_fly_solar.svg' },
  { id: 'dragon_fly_storm', name: 'Volt', src: 'assets/Dragon/stamps/dragon_fly_storm.svg' },
  { id: 'dragon_fly_zephyr', name: 'Zephyr', src: 'assets/Dragon/stamps/dragon_fly_zephyr.svg' },
  { id: 'dragon_land_boulder', name: 'Boulder', src: 'assets/Dragon/stamps/dragon_land_boulder.svg' },
  { id: 'dragon_land_forest', name: 'Sylva', src: 'assets/Dragon/stamps/dragon_land_forest.svg' },
  { id: 'dragon_land_magma', name: 'Magma', src: 'assets/Dragon/stamps/dragon_land_magma.svg' },
  { id: 'dragon_mythic_lua', name: 'Astra', src: 'assets/Dragon/stamps/dragon_mythic_lua.svg' },
  { id: 'dragon_water_abyss', name: 'Abyss', src: 'assets/Dragon/stamps/dragon_water_abyss.svg' },
  { id: 'dragon_water_coral', name: 'Coral', src: 'assets/Dragon/stamps/dragon_water_coral.svg' },
  { id: 'dragon_water_frost', name: 'Frost', src: 'assets/Dragon/stamps/dragon_water_frost.svg' },
  { id: 'takuna_eclipse', name: 'Takuna', src: 'assets/Dragon/stamps/takuna_eclipse.svg' }
];

const HTML_ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
function escapeHtml(val) {
  return String(val ?? '').replace(/[&<>"']/g, (ch) => HTML_ENTITIES[ch]);
}

export class FirstTimeOnboarding {
  constructor(options = {}) {
    this.container = null;
    this.isOpen = false;
    this.step = 'name'; // 'name' | 'review'
    this.pendingConfig = null;
    this.isStamping = false;
    this.portraitFrameId = null;
    this.renderer = new ModularAvatarRenderer();
    this.passportCode = `LUA-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;

    this.onNameConfirmed = options.onNameConfirmed || null;
    this.onEditAvatar = options.onEditAvatar || null;
    this.onPassportConfirmed = options.onPassportConfirmed || null;
  }

  ensureStyles() {
    if (typeof document === 'undefined' || document.getElementById('klc-passport-onboarding-styles')) return;
    const style = document.createElement('style');
    style.id = 'klc-passport-onboarding-styles';
    style.textContent = `
      @keyframes klcPassportFadeIn {
        from { opacity: 0; transform: scale(0.95) translateY(10px); }
        to { opacity: 1; transform: scale(1) translateY(0); }
      }
      @keyframes klcStampSlam {
        0% { opacity: 0; transform: translate(-50%, -50%) scale(2.55) rotate(var(--stamp-rot, -11deg)); filter: blur(2px); }
        55% { opacity: 1; transform: translate(-50%, -50%) scale(0.9) rotate(var(--stamp-rot, -11deg)); filter: blur(0); }
        76% { opacity: 0.96; transform: translate(-50%, -50%) scale(1.05) rotate(var(--stamp-rot, -11deg)); }
        100% { opacity: 0.94; transform: translate(-50%, -50%) scale(1) rotate(var(--stamp-rot, -11deg)); }
      }
      @keyframes klcPassportRecoil {
        0% { transform: scale(1) rotate(0deg); }
        30% { transform: scale(0.985) translateY(3px) rotate(-0.6deg); }
        65% { transform: scale(1.005) translateY(-1px) rotate(0.3deg); }
        100% { transform: scale(1) rotate(0deg); }
      }
      .klc-passport-overlay {
        position: fixed;
        inset: 0;
        width: 100vw;
        height: 100vh;
        background: rgba(34, 24, 14, 0.76);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10050;
        padding: 18px;
        box-sizing: border-box;
        font-family: var(--animal-font, 'Nunito', 'Outfit', sans-serif);
      }
      .klc-passport-book {
        width: min(620px, 96vw);
        background: #fdfbf7;
        border: 4px solid #7a583e;
        border-radius: 26px;
        box-shadow: 0 10px 0 0 #5c3c26, 0 24px 50px rgba(0, 0, 0, 0.45);
        overflow: hidden;
        position: relative;
        box-sizing: border-box;
        animation: klcPassportFadeIn 0.28s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .klc-passport-book.is-recoil {
        animation: klcPassportRecoil 0.36s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .klc-passport-header {
        background: linear-gradient(135deg, #0f8e83 0%, #19c8b9 62%, #2dd4c5 100%);
        border-bottom: 3.5px solid #0b6e66;
        padding: 14px 22px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        position: relative;
      }
      .klc-passport-header::after {
        content: '';
        position: absolute;
        left: 16px;
        right: 16px;
        bottom: 5px;
        height: 2px;
        background: repeating-linear-gradient(90deg, rgba(254, 240, 138, 0.65) 0 10px, transparent 10px 16px);
        pointer-events: none;
      }
      .klc-passport-brand {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .klc-passport-emblem {
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: #0c6e65;
        border: 2.5px solid #fef08a;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #fef08a;
        flex-shrink: 0;
        box-shadow: 0 2px 0 0 rgba(11, 78, 71, 0.6);
      }
      .klc-passport-title-wrap {
        display: flex;
        flex-direction: column;
        text-align: left;
      }
      .klc-passport-kicker {
        font-size: 0.68rem;
        font-weight: 900;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        color: #fef08a;
      }
      .klc-passport-title {
        margin: 0;
        font-family: var(--animal-font-title, 'Nunito', 'Outfit', sans-serif);
        font-size: 1.28rem;
        font-weight: 900;
        color: #ffffff;
        line-height: 1.15;
      }
      .klc-passport-code {
        font-family: 'JetBrains Mono', monospace;
        font-size: 0.75rem;
        font-weight: 700;
        color: #fdfbf7;
        background: rgba(11, 78, 71, 0.42);
        border: 1.5px solid rgba(254, 240, 138, 0.55);
        padding: 5px 11px;
        border-radius: 50px;
        letter-spacing: 0.04em;
        white-space: nowrap;
      }
      .klc-passport-page {
        position: relative;
        padding: 22px 24px 20px;
        background:
          radial-gradient(circle at 88% 18%, rgba(25, 200, 185, 0.08) 0%, transparent 45%),
          repeating-linear-gradient(0deg, rgba(196, 184, 158, 0.11) 0 1px, transparent 1px 28px),
          #fdfbf7;
      }
      .klc-passport-watermark {
        position: absolute;
        right: 18px;
        top: 10px;
        font-family: 'JetBrains Mono', monospace;
        font-size: 3.4rem;
        font-weight: 800;
        color: rgba(121, 79, 39, 0.06);
        pointer-events: none;
        user-select: none;
        line-height: 1;
      }
      .klc-passport-grid {
        display: grid;
        grid-template-columns: 174px minmax(0, 1fr);
        gap: 22px;
        align-items: start;
        position: relative;
        z-index: 2;
      }
      .klc-passport-photo-col {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
      }
      .klc-passport-photo-frame {
        width: 168px;
        height: 212px;
        border-radius: 18px;
        background: linear-gradient(180deg, #dff7f4 0%, #f7f3df 100%);
        border: 3px solid #c4b89e;
        box-shadow: inset 0 0 0 4px #fdfbf7, 0 4px 0 0 #d5cab3;
        position: relative;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .klc-passport-photo-canvas {
        width: 100%;
        height: 100%;
        display: block;
      }
      .klc-passport-photo-placeholder {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 8px;
        color: #8a7b66;
        padding: 12px;
        text-align: center;
      }
      .klc-passport-photo-tag {
        font-size: 0.72rem;
        font-weight: 900;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: #725d42;
        background: #f7f3df;
        border: 1.5px solid #c4b89e;
        border-radius: 50px;
        padding: 3px 10px;
      }
      .klc-passport-photo-tag.is-ready {
        color: #0f8e83;
        background: #e6f9f6;
        border-color: #3dd4c6;
      }
      .klc-passport-fields {
        display: flex;
        flex-direction: column;
        gap: 12px;
        text-align: left;
      }
      .klc-passport-field {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .klc-passport-label {
        font-size: 0.7rem;
        font-weight: 900;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: #8a7b66;
      }
      .klc-passport-input {
        width: 100%;
        box-sizing: border-box;
        background: #ffffff;
        color: #794f27;
        border: 2.5px solid #c4b89e;
        border-radius: 50px;
        padding: 10px 16px;
        font-family: var(--animal-font, 'Nunito', sans-serif);
        font-size: 1.02rem;
        font-weight: 800;
        outline: none;
        transition: border-color 0.18s, box-shadow 0.18s;
      }
      .klc-passport-input:focus {
        border-color: #19c8b9;
        box-shadow: 0 0 0 4px rgba(25, 200, 185, 0.2);
      }
      .klc-passport-name-display {
        font-size: 1.32rem;
        font-weight: 900;
        color: #794f27;
        background: #f7f3df;
        border: 2px solid #d5cab3;
        border-radius: 16px;
        padding: 8px 14px;
        line-height: 1.2;
        word-break: break-word;
      }
      .klc-passport-meta-row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
      }
      .klc-passport-meta-box {
        background: #f7f3df;
        border: 1.5px solid #dfd5bf;
        border-radius: 14px;
        padding: 7px 11px;
      }
      .klc-passport-meta-val {
        font-size: 0.85rem;
        font-weight: 800;
        color: #794f27;
        margin-top: 2px;
      }
      .klc-passport-stamp-zone {
        margin-top: 2px;
        min-height: 82px;
        border: 2px dashed #c4b89e;
        border-radius: 16px;
        background: rgba(247, 243, 223, 0.65);
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 10px 14px;
        position: relative;
        overflow: visible;
      }
      .klc-passport-stamp-hint {
        font-size: 0.78rem;
        font-weight: 800;
        color: #8a7b66;
        line-height: 1.35;
        max-width: 68%;
      }
      .klc-passport-stamp-slot {
        position: relative;
        width: 96px;
        height: 96px;
        flex-shrink: 0;
        margin: -18px -6px -18px 0;
        pointer-events: none;
      }
      .klc-passport-stamp-img {
        position: absolute;
        left: 50%;
        top: 50%;
        width: 112px;
        height: 112px;
        object-fit: contain;
        opacity: 0;
        transform: translate(-50%, -50%) scale(2.4) rotate(var(--stamp-rot, -11deg));
        filter: drop-shadow(0 2px 3px rgba(92, 60, 38, 0.25));
      }
      .klc-passport-stamp-img.is-stamped {
        animation: klcStampSlam 0.36s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
      .klc-passport-error {
        display: none;
        font-size: 0.78rem;
        font-weight: 800;
        color: #ea580c;
        margin-top: 2px;
      }
      .klc-passport-mrz {
        margin-top: 16px;
        padding-top: 10px;
        border-top: 2px dashed #d8ccb6;
        font-family: 'JetBrains Mono', monospace;
        font-size: 0.68rem;
        font-weight: 700;
        letter-spacing: 0.11em;
        color: #9e8e75;
        text-align: center;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        user-select: none;
      }
      .klc-passport-footer {
        padding: 14px 24px 20px;
        background: #f7f3df;
        border-top: 2.5px solid #dfd5bf;
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 12px;
      }
      .klc-passport-btn {
        border-radius: 50px;
        font-family: var(--animal-font, 'Nunito', sans-serif);
        font-weight: 900;
        font-size: 0.94rem;
        padding: 12px 22px;
        cursor: var(--animal-cursor-pointer, pointer);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        transition: transform 0.1s, box-shadow 0.1s, background 0.15s;
      }
      .klc-passport-btn:disabled {
        opacity: 0.65;
        cursor: default;
      }
      .klc-passport-btn-primary {
        flex: 1;
        background: #19c8b9;
        color: #ffffff;
        border: 2px solid #0f8e83;
        box-shadow: 0 4px 0 0 #0f8e83;
      }
      .klc-passport-btn-primary:hover:not(:disabled) {
        background: #15b8aa;
      }
      .klc-passport-btn-primary:active:not(:disabled) {
        transform: translateY(3px);
        box-shadow: 0 1px 0 0 #0f8e83;
      }
      .klc-passport-btn-secondary {
        background: #fdfbf7;
        color: #794f27;
        border: 2px solid #c4b89e;
        box-shadow: 0 4px 0 0 #a8997d;
      }
      .klc-passport-btn-secondary:hover:not(:disabled) {
        background: #f3ecda;
      }
      .klc-passport-btn-secondary:active:not(:disabled) {
        transform: translateY(3px);
        box-shadow: 0 1px 0 0 #a8997d;
      }
      @media (max-width: 580px) {
        .klc-passport-grid {
          grid-template-columns: 1fr;
          justify-items: center;
        }
        .klc-passport-fields {
          width: 100%;
        }
        .klc-passport-photo-frame {
          width: 138px;
          height: 172px;
        }
        .klc-passport-footer {
          flex-direction: column-reverse;
        }
        .klc-passport-btn {
          width: 100%;
        }
        .klc-passport-code {
          display: none;
        }
      }
    `;
    document.head.appendChild(style);
  }

  open(initialName = '') {
    this.ensureStyles();
    this.isOpen = true;
    this.isStamping = false;
    this.step = 'name';
    this.pendingConfig = null;

    const cleanInitial = (initialName && initialName.trim() !== 'Aventureiro')
      ? initialName.trim()
      : '';

    this.renderNameStep(cleanInitial);
  }

  openReview(avatarConfig = {}) {
    this.ensureStyles();
    this.isOpen = true;
    this.isStamping = false;
    this.step = 'review';
    this.pendingConfig = { ...avatarConfig };
    this.renderReviewStep(this.pendingConfig);
  }

  close() {
    this.isOpen = false;
    this.isStamping = false;
    if (this.portraitFrameId) {
      cancelAnimationFrame(this.portraitFrameId);
      this.portraitFrameId = null;
    }
    if (this.container && this.container.parentNode) {
      this.container.parentNode.removeChild(this.container);
      this.container = null;
    }
  }

  _buildMrzLine(name = '') {
    const clean = String(name || 'AVENTUREIRO')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '<')
      .slice(0, 18) || 'AVENTUREIRO';
    return `P<TAKUNA<<ILHA<LUA<<${clean}<<<<<<<<<<<<<<<<<<<<`.slice(0, 44);
  }

  _buildPassportShell({ stepBadge, photoHtml, fieldsHtml, mrzName, footerHtml }) {
    return `
      <div class="klc-passport-book" id="klc-passport-book">
        <div class="klc-passport-header">
          <div class="klc-passport-brand">
            <div class="klc-passport-emblem" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
              </svg>
            </div>
            <div class="klc-passport-title-wrap">
              <span class="klc-passport-kicker">República de Takuna • ${stepBadge}</span>
              <h2 class="klc-passport-title">Passaporte da Ilha Lua</h2>
            </div>
          </div>
          <span class="klc-passport-code">${escapeHtml(this.passportCode)}</span>
        </div>

        <div class="klc-passport-page">
          <span class="klc-passport-watermark" aria-hidden="true">{ }</span>
          <div class="klc-passport-grid">
            ${photoHtml}
            <div class="klc-passport-fields">
              ${fieldsHtml}
            </div>
          </div>
          <div class="klc-passport-mrz" id="klc-passport-mrz">${escapeHtml(this._buildMrzLine(mrzName))}</div>
        </div>

        <div class="klc-passport-footer">
          ${footerHtml}
        </div>
      </div>
    `;
  }

  renderNameStep(initialName = '') {
    if (this.portraitFrameId) {
      cancelAnimationFrame(this.portraitFrameId);
      this.portraitFrameId = null;
    }
    if (this.container && this.container.parentNode) {
      this.container.parentNode.removeChild(this.container);
    }

    const overlay = document.createElement('div');
    overlay.id = 'first-time-name-modal';
    overlay.className = 'klc-passport-overlay';

    const photoHtml = `
      <div class="klc-passport-photo-col">
        <div class="klc-passport-photo-frame">
          <div class="klc-passport-photo-placeholder">
            <svg viewBox="0 0 24 24" width="54" height="54" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
            <span style="font-size: 0.74rem; font-weight: 800; line-height: 1.3;">Sua foto 3x4 será tirada no próximo passo</span>
          </div>
        </div>
        <span class="klc-passport-photo-tag">Foto Pendente</span>
      </div>
    `;

    const fieldsHtml = `
      <div class="klc-passport-field">
        <label class="klc-passport-label" for="onboarding-character-name-input">Nome do Aventureiro</label>
        <input
          type="text"
          id="onboarding-character-name-input"
          class="klc-passport-input"
          maxlength="20"
          placeholder="Digite seu nome..."
          value="${escapeHtml(initialName)}"
          autocomplete="off"
        />
        <span id="onboarding-name-error" class="klc-passport-error">Digite um nome com pelo menos 2 letras.</span>
      </div>

      <div class="klc-passport-meta-row">
        <div class="klc-passport-meta-box">
          <div class="klc-passport-label">Destino</div>
          <div class="klc-passport-meta-val">Ilha Lua</div>
        </div>
        <div class="klc-passport-meta-box">
          <div class="klc-passport-label">Especialidade</div>
          <div class="klc-passport-meta-val">Código Lua</div>
        </div>
      </div>

      <div class="klc-passport-stamp-zone">
        <div class="klc-passport-stamp-hint">
          <strong>Passo 1 de 2:</strong> Escreva seu nome e avance para personalizar seu personagem antes do carimbo oficial.
        </div>
        <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="#c4b89e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9"></circle>
          <path d="M8 12l2.5 2.5L16 9"></path>
        </svg>
      </div>
    `;

    const footerHtml = `
      <button type="button" id="btn-confirm-onboarding-name" class="klc-passport-btn klc-passport-btn-primary">
        <span>Avançar para Personalizar</span>
        <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
          <line x1="5" y1="12" x2="19" y2="12"></line>
          <polyline points="12 5 19 12 12 19"></polyline>
        </svg>
      </button>
    `;

    overlay.innerHTML = this._buildPassportShell({
      stepBadge: 'Etapa 1 de 2',
      photoHtml,
      fieldsHtml,
      mrzName: initialName,
      footerHtml
    });

    document.body.appendChild(overlay);
    this.container = overlay;

    const inputEl = overlay.querySelector('#onboarding-character-name-input');
    const errorEl = overlay.querySelector('#onboarding-name-error');
    const mrzEl = overlay.querySelector('#klc-passport-mrz');
    const confirmBtn = overlay.querySelector('#btn-confirm-onboarding-name');

    inputEl?.addEventListener('input', () => {
      if (errorEl) errorEl.style.display = 'none';
      if (mrzEl) mrzEl.textContent = this._buildMrzLine(inputEl.value);
    });

    const handleAdvance = () => {
      const rawName = (inputEl?.value || '').trim();
      if (rawName.length < 2) {
        soundFX?.playPop?.(0.7);
        if (errorEl) errorEl.style.display = 'block';
        if (inputEl) {
          inputEl.style.borderColor = '#ea580c';
          inputEl.focus();
        }
        return;
      }

      soundFX?.playPop?.(1.2);
      this.close();
      if (typeof this.onNameConfirmed === 'function') {
        this.onNameConfirmed(rawName);
      }
    };

    confirmBtn?.addEventListener('click', handleAdvance);
    inputEl?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleAdvance();
      }
    });

    setTimeout(() => {
      inputEl?.focus();
      inputEl?.select();
    }, 80);
  }

  renderReviewStep(avatarConfig) {
    if (this.portraitFrameId) {
      cancelAnimationFrame(this.portraitFrameId);
      this.portraitFrameId = null;
    }
    if (this.container && this.container.parentNode) {
      this.container.parentNode.removeChild(this.container);
    }

    const chosenName = (avatarConfig?.name || 'Aventureiro').trim() || 'Aventureiro';
    const todayStr = new Date().toLocaleDateString('pt-BR');

    const overlay = document.createElement('div');
    overlay.id = 'first-time-name-modal';
    overlay.className = 'klc-passport-overlay';

    const photoHtml = `
      <div class="klc-passport-photo-col">
        <div class="klc-passport-photo-frame">
          <canvas id="klc-passport-portrait-canvas" class="klc-passport-photo-canvas" width="240" height="304"></canvas>
        </div>
        <span class="klc-passport-photo-tag is-ready" id="klc-passport-photo-tag">Retrato Oficial</span>
      </div>
    `;

    const fieldsHtml = `
      <div class="klc-passport-field">
        <span class="klc-passport-label">Nome do Aventureiro</span>
        <div class="klc-passport-name-display">${escapeHtml(chosenName)}</div>
      </div>

      <div class="klc-passport-meta-row">
        <div class="klc-passport-meta-box">
          <div class="klc-passport-label">Emissão</div>
          <div class="klc-passport-meta-val">${escapeHtml(todayStr)}</div>
        </div>
        <div class="klc-passport-meta-box">
          <div class="klc-passport-label">Situação</div>
          <div class="klc-passport-meta-val" id="klc-passport-status-val">Aguardando Carimbo</div>
        </div>
      </div>

      <div class="klc-passport-stamp-zone" id="klc-passport-stamp-zone">
        <div class="klc-passport-stamp-hint" id="klc-passport-stamp-hint">
          Confira sua foto e seu nome. Ao confirmar, seu passaporte receberá o <strong>carimbo oficial de dragão</strong>!
        </div>
        <div class="klc-passport-stamp-slot" id="klc-passport-stamp-slot">
          <img id="klc-passport-stamp-img" class="klc-passport-stamp-img" alt="Carimbo de Dragão" draggable="false" />
        </div>
      </div>
    `;

    const footerHtml = `
      <button type="button" id="btn-edit-passport-avatar" class="klc-passport-btn klc-passport-btn-secondary">
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <line x1="19" y1="12" x2="5" y2="12"></line>
          <polyline points="12 19 5 12 12 5"></polyline>
        </svg>
        <span>Editar Visual</span>
      </button>
      <button type="button" id="btn-final-confirm-passport" class="klc-passport-btn klc-passport-btn-primary">
        <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
        <span>Confirmar Passaporte</span>
      </button>
    `;

    overlay.innerHTML = this._buildPassportShell({
      stepBadge: 'Confirmação Final',
      photoHtml,
      fieldsHtml,
      mrzName: chosenName,
      footerHtml
    });

    document.body.appendChild(overlay);
    this.container = overlay;

    // Render live customized avatar portrait in the 3x4 passport frame
    const canvas = overlay.querySelector('#klc-passport-portrait-canvas');
    if (canvas) {
      const ctx = canvas.getContext('2d');
      let animTime = 0;
      let lastTime = performance.now();
      const renderPortraitLoop = (now) => {
        if (!this.isOpen || this.step !== 'review' || !document.body.contains(canvas)) {
          this.portraitFrameId = null;
          return;
        }
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        animTime += dt;

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        // Enquadramento de foto 3x4 de passaporte (cabeça e tronco centralizados)
        this.renderer.render(
          ctx,
          canvas.width / 2,
          96,
          'south',
          'idle',
          animTime,
          avatarConfig,
          1.12
        );
        this.portraitFrameId = requestAnimationFrame(renderPortraitLoop);
      };
      this.portraitFrameId = requestAnimationFrame(renderPortraitLoop);
    }

    const editBtn = overlay.querySelector('#btn-edit-passport-avatar');
    const confirmBtn = overlay.querySelector('#btn-final-confirm-passport');
    const bookEl = overlay.querySelector('#klc-passport-book');
    const stampImg = overlay.querySelector('#klc-passport-stamp-img');
    const stampHint = overlay.querySelector('#klc-passport-stamp-hint');
    const statusVal = overlay.querySelector('#klc-passport-status-val');
    const stampZone = overlay.querySelector('#klc-passport-stamp-zone');

    editBtn?.addEventListener('click', () => {
      if (this.isStamping) return;
      soundFX?.playPop?.(0.95);
      const cfg = { ...this.pendingConfig };
      this.close();
      if (typeof this.onEditAvatar === 'function') {
        this.onEditAvatar(cfg);
      }
    });

    confirmBtn?.addEventListener('click', () => {
      if (this.isStamping) return;
      this.isStamping = true;
      if (editBtn) editBtn.disabled = true;
      if (confirmBtn) {
        confirmBtn.disabled = true;
        confirmBtn.innerHTML = '<span>Carimbando Passaporte...</span>';
      }

      const chosenStamp = DRAGON_PASSPORT_STAMPS[Math.floor(Math.random() * DRAGON_PASSPORT_STAMPS.length)];
      const rotationDeg = Math.round((Math.random() * 20) - 12); // -12deg a +8deg

      const triggerStampAnimation = () => {
        if (stampImg) {
          stampImg.style.setProperty('--stamp-rot', `${rotationDeg}deg`);
          stampImg.alt = `Carimbo oficial do dragão ${chosenStamp.name}`;
          stampImg.classList.add('is-stamped');
        }
        if (bookEl) {
          bookEl.classList.remove('is-recoil');
          void bookEl.offsetWidth;
          bookEl.classList.add('is-recoil');
        }
        if (statusVal) {
          statusVal.textContent = `Aprovado • Selo ${chosenStamp.name}`;
          statusVal.style.color = '#0f8e83';
        }
        if (stampHint) {
          stampHint.innerHTML = `<strong style="color:#0f8e83;">Passaporte carimbado!</strong> Selo oficial do dragão <strong>${escapeHtml(chosenStamp.name)}</strong> concedido.`;
        }

        soundFX?.playSnap?.();
        setTimeout(() => soundFX?.playSuccess?.(), 140);

        if (stampZone) {
          const rect = stampZone.getBoundingClientRect();
          spawnDockSparkles(rect.right - 48, rect.top + rect.height / 2, undefined, overlay);
        }

        const finalConfig = {
          ...this.pendingConfig,
          passportCode: this.passportCode,
          passportStampId: chosenStamp.id,
          passportStampName: chosenStamp.name
        };

        setTimeout(() => {
          this.close();
          if (typeof this.onPassportConfirmed === 'function') {
            this.onPassportConfirmed(finalConfig, chosenStamp);
          }
        }, 1250);
      };

      if (stampImg) {
        let fired = false;
        const safeFire = () => {
          if (fired) return;
          fired = true;
          triggerStampAnimation();
        };
        stampImg.onload = safeFire;
        stampImg.onerror = safeFire;
        stampImg.src = chosenStamp.src;
        if (stampImg.complete) safeFire();
        setTimeout(safeFire, 450);
      } else {
        triggerStampAnimation();
      }
    });
  }
}
