import { isWardrobeOptionAvailable, restrictWardrobe, randomOwnedLook, starterOutfitIds } from '../engine/animation/ArcosWardrobe.js';
import { renderArcosOptions } from './ArcosOptions.js';
import { defaultAdventurerLook, playerLook, randomLook, resetArcosPreview } from '../engine/animation/ArcosPlayer.js';
/**
 * CharacterCreator.js - KidsLearnCode
 * Controlador da interface de criação e customização de personagens em tela cheia.
 * 
 * Regra de Ouro: Padrão Animal Island UI, tela cheia, sem emojis na interface e com suporte
 * a renderização procedural por Cutout 2D em tempo real.
 */

import { ModularAvatarRenderer } from '../engine/animation/ModularAvatarRenderer.js';
import {
  SKIN_TONES,
  HAIR_COLORS,
  EYE_COLORS,
  CLOTH_PALETTES,
  DEFAULT_AVATAR_CONFIG,
  createDefaultAvatarConfig,
  randomizeAvatarConfig
} from '../engine/animation/AvatarConfig.js';
import { SVG_TOPS } from '../engine/animation/SvgAssetCatalog.js';
import {
  CREATOR_CATEGORIES,
  HEAD_STYLE_OPTIONS,
  EYE_SHAPE_OPTIONS,
  NOSE_OPTIONS,
  MOUTH_OPTIONS,
  BLUSH_OPTIONS,
  TOP_OPTIONS,
  BOTTOM_OPTIONS,
  SHOES_OPTIONS,
  GLASSES_OPTIONS,
  STARTER_TOP_IDS,
  STARTER_BOTTOM_IDS,
  normalizeTopId,
  getHeadSvg,
  getEyeSvg,
  getNoseSvg,
  getMouthSvg,
  getBlushSvg,
  getTopSvg,
  getBottomSvg,
  getShoesSvg,
  getGlassesSvg
} from './CharacterCreatorAssets.js';

export class CharacterCreator {
  constructor(options = {}) {
    this.container = null;
    this.canvas = null;
    this.ctx = null;
    this.renderer = new ModularAvatarRenderer();
    this.renderer.stickyPreview = true;
    this.currentConfig = { ...DEFAULT_AVATAR_CONFIG };
    this.currentCategory = 'head';
    this.currentDirection = 'south';
    this.currentAnimation = 'idle'; // 'idle' | 'walk' | 'riding' | 'celebrate'
    this.animTime = 0;
    this.lastFrameTime = performance.now();
    this.animationFrameId = null;
    this.isOpen = false;
    this.isOnboarding = false;
    this.npcEditMode = null;
    this.saveOverrideCallback = null;
    this.closeOverrideCallback = null;
    this.onSaveCallback = options.onSave || null;
    this.onCloseCallback = options.onClose || null;
    this.getOwnedClothesCallback = typeof options.getOwnedClothes === 'function' ? options.getOwnedClothes : null;
    this.ownedClothesOverride = null;

    this.ensureStylesLoaded();
  }

  getOwnedClothesSet() {
    const owned = new Set([...STARTER_TOP_IDS, ...STARTER_BOTTOM_IDS, ...starterOutfitIds(this.storyHero)]);
    const extra = this.ownedClothesOverride || (this.getOwnedClothesCallback ? this.getOwnedClothesCallback() : null);
    if (extra) {
      for (const id of extra) {
        if (!id) continue;
        owned.add(id);
        owned.add(normalizeTopId(id));
      }
    }
    if (this.currentConfig?.topStyle) {
      owned.add(normalizeTopId(this.currentConfig.topStyle));
    }
    if (this.currentConfig?.bottomStyle) {
      owned.add(this.currentConfig.bottomStyle);
    }
    return owned;
  }

  isArcosOptionAvailable(key, index) {
    return this.npcEditMode || isWardrobeOptionAvailable(key, index, this.getOwnedClothesSet());
  }

  getAvailableTops() {
    const owned = this.getOwnedClothesSet();
    return TOP_OPTIONS.filter(opt => owned.has(opt.id));
  }

  getAvailableBottoms() {
    const owned = this.getOwnedClothesSet();
    return BOTTOM_OPTIONS.filter(opt => owned.has(opt.id));
  }

  ensureStylesLoaded() {
    if (!document.getElementById('character-creator-styles')) {
      const link = document.createElement('link');
      link.id = 'character-creator-styles';
      link.rel = 'stylesheet';
      link.href = 'src/ui/CharacterCreator.css';
      document.head.appendChild(link);
    }
  }

  /**
   * Abre o criador de personagem em tela cheia com a configuração inicial.
   * @param {Object} initialConfig - Configuração prévia do avatar ou null
   * @param {Object} options - Opções adicionais (ex: { isOnboarding: true })
   */
  open(initialConfig = null, options = {}) {
    if (initialConfig) {
      this.currentConfig = { ...DEFAULT_AVATAR_CONFIG, ...initialConfig };
    } else {
      this.currentConfig = createDefaultAvatarConfig();
    }

    this.arcosDraft = null;
    resetArcosPreview();
    this.currentConfig.arcos = playerLook(initialConfig?.arcos ?? defaultAdventurerLook);
    this.isOnboarding = Boolean(options.isOnboarding);
    this.npcEditMode = options.npcEditMode || null;
    this.saveOverrideCallback = typeof options.onSave === 'function' ? options.onSave : null;
    this.closeOverrideCallback = typeof options.onClose === 'function' ? options.onClose : null;
    this.ownedClothesOverride = options.ownedClothes || null;
    this.storyHero = options.storyHero;
    if (!this.npcEditMode) this.currentConfig.arcos = restrictWardrobe(this.currentConfig.arcos, this.getOwnedClothesSet(), this.storyHero);
    this.arcosOriginal = { ...this.currentConfig.arcos };
    if (options.initialCategory) {
      this.currentCategory = options.initialCategory === 'skin' ? 'head' : options.initialCategory;
    } else if (this.currentCategory === 'skin') {
      this.currentCategory = 'head';
    }
    this.isOpen = true;
    this.renderModal();
    this.startPreviewLoop();
  }

  close() {
    this.isOpen = false;
    this.isOnboarding = false;
    const onClose = this.closeOverrideCallback || this.onCloseCallback;
    this.npcEditMode = null;
    this.saveOverrideCallback = null;
    this.closeOverrideCallback = null;
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    if (this.container && this.container.parentNode) {
      this.container.parentNode.removeChild(this.container);
      this.container = null;
    }
    if (typeof onClose === 'function') {
      onClose();
    }
  }

  startPreviewLoop() {
    const loop = (timestamp) => {
      if (!this.isOpen) return;

      const dt = (timestamp - this.lastFrameTime) / 1000;
      this.lastFrameTime = timestamp;
      this.animTime += Math.min(dt, 0.1);

      this.renderPreviewFrame();
      this.animationFrameId = requestAnimationFrame(loop);
    };

    this.lastFrameTime = performance.now();
    this.animationFrameId = requestAnimationFrame(loop);
  }

  renderPreviewFrame() {
    if (!this.ctx || !this.canvas) return;

    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Enquadra o avatar centralizado no canvas (340x440)
    // targetY maior e escala balanceada dão espaço amplo no topo e laterais para todos os cabelos
    const scale = 0.90;
    const targetX = this.canvas.width / 2;
    const targetY = 95;

    this.renderer.render(
      this.ctx,
      targetX,
      targetY,
      this.currentDirection,
      this.currentAnimation,
      this.animTime,
      this.currentConfig,
      scale
    );
  }

  renderModal() {
    if (this.container && this.container.parentNode) {
      this.container.parentNode.removeChild(this.container);
    }

    const overlay = document.createElement('div');
    overlay.className = 'cc-modal-overlay';
    overlay.id = 'character-creator-modal';

    overlay.innerHTML = `
      <div class="cc-window">
        <!-- Header -->
        <div class="cc-header">
          <div class="cc-title-group">
            <div>
              <h2 class="cc-title">${this.npcEditMode ? `Editar Aparência — ${this.npcEditMode.name}` : 'Personalizar Personagem'}</h2>
            </div>
          </div>
          <button class="cc-close-btn" id="cc-btn-close" title="Fechar" style="${this.isOnboarding ? 'display: none;' : ''}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="ui-icon icon-sm">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <!-- Body -->
        <div class="cc-body">
          <!-- Left Stage -->
          <div class="cc-stage-panel">
            <div class="cc-preview-stage">
              <canvas id="cc-preview-canvas" width="340" height="440" class="cc-canvas"></canvas>
            </div>

            <div class="cc-stage-controls">
              <!-- Directions -->
              <div class="cc-direction-pills">
                <button class="cc-dir-btn ${this.currentDirection === 'south' ? 'active' : ''}" data-dir="south">Frente</button>
                <button class="cc-dir-btn ${this.currentDirection === 'east' ? 'active' : ''}" data-dir="east">Direita</button>
                <button class="cc-dir-btn ${this.currentDirection === 'north' ? 'active' : ''}" data-dir="north">Costas</button>
                <button class="cc-dir-btn ${this.currentDirection === 'west' ? 'active' : ''}" data-dir="west">Esquerda</button>
              </div>

              <!-- Animations: Parado, Andando -->
              <div class="cc-anim-pills">
                <button class="cc-anim-btn ${this.currentAnimation === 'idle' ? 'active' : ''}" data-anim="idle">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="ui-icon icon-sm"><circle cx="12" cy="12" r="10"/></svg>
                  Parado
                </button>
                <button class="cc-anim-btn ${this.currentAnimation === 'walk' ? 'active' : ''}" data-anim="walk">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="ui-icon icon-sm"><path d="M13 4v6l4 2-2 6-4-2-2 6"/></svg>
                  Andando
                </button>
                <button class="cc-anim-btn ${this.currentAnimation === 'riding' ? 'active' : ''}" data-anim="riding">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="ui-icon icon-sm"><path d="M3 14h5l2-5h7l4 5M5 14v4m14-4v4M8 14h10"/></svg>
                  Montaria
                </button>
              </div>

              <!-- Randomize Button -->
              <button class="cc-random-btn" id="cc-btn-random">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="ui-icon icon-sm">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
                  <path d="M16 8h.01M8 8h.01M8 16h.01M16 16h.01M12 12h.01"/>
                </svg>
                Persona Aleatória
              </button>
            </div>
          </div>

          <!-- Right Customization Options -->
          <div class="cc-options-panel">
            <!-- Tabs -->
            <div class="cc-category-nav" id="cc-category-nav">
              ${CREATOR_CATEGORIES.map(cat => `
                <button class="cc-tab-btn ${this.currentCategory === cat.id ? 'active' : ''}" data-cat="${cat.id}">
                  ${cat.iconSvg}
                  <span class="cc-tab-label">${cat.label}</span>
                </button>
              `).join('')}
            </div>

            <!-- Content -->
            <div class="cc-tab-content" id="cc-tab-content">
              <!-- Renderizado dinamicamente -->
            </div>
          </div>
        </div>

        <!-- Footer -->
        <div class="cc-footer">
          <div class="cc-name-input-group">
            ${this.npcEditMode
              ? `<span class="cc-name-label">Personagem Oficial (Admin):</span>
                 <span style="display:inline-flex;align-items:center;gap:8px;background:#f7f3df;border:2px solid #c4b89e;border-radius:50px;padding:7px 16px;font-weight:900;color:#794f27;font-size:14px;">
                   <span>${this.npcEditMode.name}</span>
                   <code style="font-family:'JetBrains Mono',monospace;font-size:11.5px;color:#0f8e83;background:#e6f9f6;padding:2px 8px;border-radius:50px;">${this.npcEditMode.id}</code>
                 </span>`
              : `<span class="cc-name-label">Nome do Personagem:</span>
                 <input type="text" id="cc-name-input" class="cc-name-input" value="${this.currentConfig.name || 'Aventureiro'}" maxlength="20" placeholder="Seu nome...">`
            }
          </div>
          <button class="cc-save-btn" id="cc-btn-save">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="ui-icon">
              <path d="M5 13l4 4L19 7"/>
            </svg>
            ${this.npcEditMode ? `Salvar Aparência de ${this.npcEditMode.name}` : (this.isOnboarding ? 'Confirmar e Voltar ao Passaporte' : 'Pronto para a Aventura!')}
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    this.container = overlay;

    this.canvas = overlay.querySelector('#cc-preview-canvas');
    this.ctx = this.canvas.getContext('2d');

    this.bindEvents(overlay);
    this.renderCategoryContent();
  }

  bindEvents(overlay) {
    overlay.querySelector('#cc-btn-close')?.addEventListener('click', () => this.close());

    // Direções
    overlay.querySelectorAll('.cc-dir-btn[data-dir]').forEach(btn => {
      btn.addEventListener('click', () => {
        overlay.querySelectorAll('.cc-dir-btn[data-dir]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.currentDirection = btn.dataset.dir;
      });
    });

    // Animações
    overlay.querySelectorAll('.cc-anim-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        overlay.querySelectorAll('.cc-anim-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.currentAnimation = btn.dataset.anim;
        this.animTime = 0;
      });
    });

    // Botão Aleatório
    overlay.querySelector('#cc-btn-random')?.addEventListener('click', () => {
      const nameInput = overlay.querySelector('#cc-name-input');
      const currentName = nameInput ? nameInput.value : this.currentConfig.name;
      if (this.currentConfig.arcos) {
        this.currentConfig.arcos = this.npcEditMode ? playerLook(randomLook()) : randomOwnedLook(randomLook(), this.getOwnedClothesSet(), this.storyHero);
        this.renderCategoryContent();
        return;
      }
      this.currentConfig = randomizeAvatarConfig(currentName, {
        allowedTops: this.getAvailableTops().map(t => t.id),
        allowedBottoms: this.getAvailableBottoms().map(b => b.id)
      });
      this.renderCategoryContent();
    });

    // Troca de Abas
    overlay.querySelectorAll('.cc-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        overlay.querySelectorAll('.cc-tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.currentCategory = btn.dataset.cat;
        overlay.querySelector('#cc-tab-content').scrollTop = 0;
        this.renderCategoryContent();
      });
    });

    // Input de Nome
    const nameInput = overlay.querySelector('#cc-name-input');
    nameInput?.addEventListener('input', (e) => {
      this.currentConfig.name = e.target.value.trim() || 'Aventureiro';
    });

    // Botão Salvar
    overlay.querySelector('#cc-btn-save')?.addEventListener('click', () => {
      const finalName = this.npcEditMode
        ? this.npcEditMode.name
        : (nameInput ? nameInput.value.trim() : this.currentConfig.name);
      if (this.currentConfig.arcos) this.currentConfig.arcos = this.npcEditMode
        ? playerLook(this.currentConfig.arcos)
        : restrictWardrobe(this.currentConfig.arcos, this.getOwnedClothesSet(), this.storyHero);
      this.currentConfig.visualStyle = this.currentConfig.arcos ? 'arcos' : 'classic';
      this.currentConfig.name = finalName || 'Aventureiro';
      const wasOnboarding = this.isOnboarding;
      const onSave = this.saveOverrideCallback || this.onSaveCallback;

      if (typeof onSave === 'function') {
        onSave({ ...this.currentConfig }, wasOnboarding);
      }
      this.close();
    });
  }

  renderCategoryContent() {
    const container = this.container?.querySelector('#cc-tab-content');
    if (!container) return;

    container.innerHTML = '';

    if (this.currentConfig.arcos) return renderArcosOptions(this, container);
    switch (this.currentCategory) {
      case 'skin':
        this.renderSkinTab(container);
        renderArcosOptions(this, container);
        break;
      case 'head':
      case 'hair':
        this.renderHeadTab(container);
        break;
      case 'face':
        this.renderFaceTab(container);
        break;
      case 'top':
        this.renderTopTab(container);
        break;
      case 'bottom':
        this.renderBottomTab(container);
        break;
      case 'shoes':
        this.renderShoesTab(container);
        break;
      case 'glasses':
        this.renderGlassesTab(container);
        break;
      default:
        this.renderSkinTab(container);
    }
  }

  renderSkinTab(container) {
    const section = document.createElement('div');
    section.innerHTML = `
      <div class="cc-section-title">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="ui-icon icon-sm"><circle cx="12" cy="12" r="10"/></svg>
        Tom de Pele Acolhedor
      </div>
      <div class="cc-swatches-grid">
        ${SKIN_TONES.map(s => `
          <button class="cc-swatch ${this.currentConfig.skinTone === s.color ? 'active' : ''}" 
                  style="background: ${s.color};" 
                  data-skin="${s.color}" 
                  data-shadow="${s.shadow}" 
                  title="${s.name}"></button>
        `).join('')}
      </div>
    `;

    section.querySelectorAll('.cc-swatch').forEach(sw => {
      sw.addEventListener('click', () => {
        section.querySelectorAll('.cc-swatch').forEach(s => s.classList.remove('active'));
        sw.classList.add('active');
        this.currentConfig.skinTone = sw.dataset.skin;
        this.currentConfig.skinShadow = sw.dataset.shadow;
      });
    });

    container.appendChild(section);
  }

  renderHeadTab(container) {
    const sectionColors = document.createElement('div');
    sectionColors.innerHTML = `
      <div class="cc-section-title">Cor do Cabelo</div>
      <div class="cc-swatches-grid">
        ${HAIR_COLORS.map(h => `
          <button class="cc-swatch ${this.currentConfig.hairColor === h.color ? 'active' : ''}" 
                  style="background: ${h.color};" 
                  data-color="${h.color}" 
                  data-shadow="${h.shadow}" 
                  title="${h.name}"></button>
        `).join('')}
      </div>
    `;

    sectionColors.querySelectorAll('.cc-swatch').forEach(sw => {
      sw.addEventListener('click', () => {
        sectionColors.querySelectorAll('.cc-swatch').forEach(s => s.classList.remove('active'));
        sw.classList.add('active');
        this.currentConfig.hairColor = sw.dataset.color;
        this.currentConfig.hairShadow = sw.dataset.shadow;
        this.renderCategoryContent();
      });
    });

    const sectionStyles = document.createElement('div');
    sectionStyles.innerHTML = `
      <div class="cc-section-title" style="margin-top: 18px;">Cabeça & Penteado</div>
      <div class="cc-items-grid">
        ${HEAD_STYLE_OPTIONS.map(opt => `
          <button class="cc-item-card ${this.currentConfig.headStyle === opt.id ? 'active' : ''}" data-head="${opt.id}" title="${opt.name}" aria-label="${opt.name}">
            ${getHeadSvg(opt.id, this.currentConfig.skinTone, this.currentConfig.hairColor)}
          </button>
        `).join('')}
      </div>
    `;

    sectionStyles.querySelectorAll('[data-head]').forEach(card => {
      card.addEventListener('click', () => {
        sectionStyles.querySelectorAll('[data-head]').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        this.currentConfig.headStyle = card.dataset.head;
      });
    });

    container.appendChild(sectionColors);
    container.appendChild(sectionStyles);
  }

  renderFaceTab(container) {
    // 1. Olhos
    const sectionEyes = document.createElement('div');
    sectionEyes.innerHTML = `
      <div class="cc-section-title">Cor dos Olhos</div>
      <div class="cc-swatches-grid">
        ${EYE_COLORS.map(e => `
          <button class="cc-swatch ${this.currentConfig.eyeColor === e.color ? 'active' : ''}" 
                  style="background: ${e.color};" 
                  data-color="${e.color}" 
                  title="${e.name}"></button>
        `).join('')}
      </div>

      <div class="cc-section-title" style="margin-top: 18px;">Formato dos Olhos (20 Pares)</div>
      <div class="cc-items-grid">
        ${EYE_SHAPE_OPTIONS.map(opt => `
          <button class="cc-item-card ${this.currentConfig.eyeShape === opt.id ? 'active' : ''}" data-eye="${opt.id}" title="${opt.name}" aria-label="${opt.name}">
            ${getEyeSvg(opt.id, this.currentConfig.eyeColor)}
          </button>
        `).join('')}
      </div>
    `;

    sectionEyes.querySelectorAll('.cc-swatch').forEach(sw => {
      sw.addEventListener('click', () => {
        sectionEyes.querySelectorAll('.cc-swatch').forEach(s => s.classList.remove('active'));
        sw.classList.add('active');
        this.currentConfig.eyeColor = sw.dataset.color;
        this.renderCategoryContent();
      });
    });

    sectionEyes.querySelectorAll('[data-eye]').forEach(card => {
      card.addEventListener('click', () => {
        sectionEyes.querySelectorAll('[data-eye]').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        this.currentConfig.eyeShape = card.dataset.eye;
      });
    });

    // 2. Nariz, Boca e Blush
    const sectionMouth = document.createElement('div');
    sectionMouth.innerHTML = `
      <div class="cc-section-title" style="margin-top: 18px;">Formato do Nariz</div>
      <div class="cc-items-grid">
        ${NOSE_OPTIONS.map(opt => `
          <button class="cc-item-card ${this.currentConfig.noseShape === opt.id ? 'active' : ''}" data-nose="${opt.id}" title="${opt.name}" aria-label="${opt.name}">
            ${getNoseSvg(opt.id)}
          </button>
        `).join('')}
      </div>

      <div class="cc-section-title" style="margin-top: 18px;">Boca & Expressão</div>
      <div class="cc-items-grid">
        ${MOUTH_OPTIONS.map(opt => `
          <button class="cc-item-card ${this.currentConfig.mouthShape === opt.id ? 'active' : ''}" data-mouth="${opt.id}" title="${opt.name}" aria-label="${opt.name}">
            ${getMouthSvg(opt.id)}
          </button>
        `).join('')}
      </div>

      <div class="cc-section-title" style="margin-top: 18px;">Blush & Bochechas</div>
      <div class="cc-items-grid">
        ${BLUSH_OPTIONS.map(opt => `
          <button class="cc-item-card ${this.currentConfig.cheeksShape === opt.id ? 'active' : ''}" data-cheeks="${opt.id}" title="${opt.name}" aria-label="${opt.name}">
            ${getBlushSvg(opt.id)}
          </button>
        `).join('')}
      </div>
    `;

    sectionMouth.querySelectorAll('[data-nose]').forEach(card => {
      card.addEventListener('click', () => {
        sectionMouth.querySelectorAll('[data-nose]').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        this.currentConfig.noseShape = card.dataset.nose;
      });
    });

    sectionMouth.querySelectorAll('[data-mouth]').forEach(card => {
      card.addEventListener('click', () => {
        sectionMouth.querySelectorAll('[data-mouth]').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        this.currentConfig.mouthShape = card.dataset.mouth;
      });
    });

    sectionMouth.querySelectorAll('[data-cheeks]').forEach(card => {
      card.addEventListener('click', () => {
        sectionMouth.querySelectorAll('[data-cheeks]').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        this.currentConfig.cheeksShape = card.dataset.cheeks;
      });
    });

    container.appendChild(sectionEyes);
    container.appendChild(sectionMouth);
  }

  renderTopTab(container) {
    const availableTops = this.getAvailableTops();
    const topDef = SVG_TOPS.find(t => t.id === this.currentConfig.topStyle || t.baseId === this.currentConfig.topStyle) || SVG_TOPS[0];
    const isOriginalColor = !this.currentConfig.topColorPrimary || (topDef && this.currentConfig.topColorPrimary.toLowerCase() === topDef.primaryColor?.toLowerCase());
    const section = document.createElement('div');
    section.innerHTML = `
      <div class="cc-section-title">Paleta de cores da camisa</div>
      <div class="cc-swatches-grid">
        <button class="cc-swatch cc-swatch-reset ${isOriginalColor ? 'active' : ''}" 
                id="cc-top-color-reset"
                title="Cor Original da Camisa" 
                aria-label="Cor Original da Camisa">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="ui-icon">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
            <path d="M3 3v5h5"/>
          </svg>
        </button>
        ${CLOTH_PALETTES.map(p => `
          <button class="cc-swatch ${(!isOriginalColor && this.currentConfig.topColorPrimary === p.primary) ? 'active' : ''}" 
                  style="background: ${p.primary};" 
                  data-primary="${p.primary}" 
                  data-secondary="${p.secondary}" 
                  title="${p.name}"></button>
        `).join('')}
      </div>

      <div class="cc-section-title" style="margin-top: 18px; display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;">
        <span>Estilo da Camisa / Roupa Superior (${availableTops.length}/${TOP_OPTIONS.length})</span>
        ${availableTops.length < TOP_OPTIONS.length ? `<span style="font-size: 0.78rem; font-weight: 700; color: #8a7b66;">Mais modelos no Empório do Cromos</span>` : ''}
      </div>
      <div class="cc-items-grid">
        ${availableTops.map(opt => `
          <button class="cc-item-card ${(this.currentConfig.topStyle === opt.id || (this.currentConfig.topStyle === opt.baseId && opt.variantIndex === 1)) ? 'active' : ''}" data-top="${opt.id}" title="${opt.name}" aria-label="${opt.name}">
            ${getTopSvg(opt.id)}
          </button>
        `).join('')}
      </div>
    `;

    section.querySelector('#cc-top-color-reset')?.addEventListener('click', () => {
      const currentTopDef = SVG_TOPS.find(t => t.id === this.currentConfig.topStyle || t.baseId === this.currentConfig.topStyle) || SVG_TOPS[0];
      this.currentConfig.topColorPrimary = currentTopDef?.primaryColor || null;
      this.currentConfig.topColorSecondary = currentTopDef?.secondaryColor || null;
      this.renderCategoryContent();
    });

    section.querySelectorAll('.cc-swatch[data-primary]').forEach(sw => {
      sw.addEventListener('click', () => {
        section.querySelectorAll('.cc-swatch').forEach(s => s.classList.remove('active'));
        sw.classList.add('active');
        this.currentConfig.topColorPrimary = sw.dataset.primary;
        this.currentConfig.topColorSecondary = sw.dataset.secondary;
        this.renderCategoryContent();
      });
    });

    section.querySelectorAll('[data-top]').forEach(card => {
      card.addEventListener('click', () => {
        section.querySelectorAll('[data-top]').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        this.currentConfig.topStyle = card.dataset.top;
        this.currentConfig.topColorPrimary = null;
        this.currentConfig.topColorSecondary = null;
        this.renderCategoryContent();
      });
    });

    container.appendChild(section);
  }

  renderBottomTab(container) {
    const availableBottoms = this.getAvailableBottoms();
    const section = document.createElement('div');
    section.innerHTML = `
      <div class="cc-section-title">Cor da Calça / Shorts</div>
      <div class="cc-swatches-grid">
        ${CLOTH_PALETTES.map(p => `
          <button class="cc-swatch ${this.currentConfig.bottomColor === p.primary ? 'active' : ''}" 
                  style="background: ${p.primary};" 
                  data-color="${p.primary}" 
                  title="${p.name}"></button>
        `).join('')}
      </div>

      <div class="cc-section-title" style="margin-top: 18px; display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;">
        <span>Modelo Inferior (${availableBottoms.length}/${BOTTOM_OPTIONS.length})</span>
        ${availableBottoms.length < BOTTOM_OPTIONS.length ? `<span style="font-size: 0.78rem; font-weight: 700; color: #8a7b66;">Mais modelos no Empório do Cromos</span>` : ''}
      </div>
      <div class="cc-items-grid">
        ${availableBottoms.map(opt => `
          <button class="cc-item-card ${this.currentConfig.bottomStyle === opt.id ? 'active' : ''}" data-bottom="${opt.id}" title="${opt.name}" aria-label="${opt.name}">
            ${getBottomSvg(opt.id, this.currentConfig.bottomColor)}
          </button>
        `).join('')}
      </div>
    `;

    section.querySelectorAll('.cc-swatch').forEach(sw => {
      sw.addEventListener('click', () => {
        section.querySelectorAll('.cc-swatch').forEach(s => s.classList.remove('active'));
        sw.classList.add('active');
        this.currentConfig.bottomColor = sw.dataset.color;
        this.renderCategoryContent();
      });
    });

    section.querySelectorAll('[data-bottom]').forEach(card => {
      card.addEventListener('click', () => {
        section.querySelectorAll('[data-bottom]').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        this.currentConfig.bottomStyle = card.dataset.bottom;
      });
    });

    container.appendChild(section);
  }

  renderShoesTab(container) {
    const section = document.createElement('div');
    section.innerHTML = `
      <div class="cc-section-title">Cor dos Calçados</div>
      <div class="cc-swatches-grid">
        ${CLOTH_PALETTES.map(p => `
          <button class="cc-swatch ${this.currentConfig.shoesColor === p.primary ? 'active' : ''}" 
                  style="background: ${p.primary};" 
                  data-color="${p.primary}" 
                  title="${p.name}"></button>
        `).join('')}
      </div>

      <div class="cc-section-title" style="margin-top: 18px;">Tipo de Calçado</div>
      <div class="cc-items-grid">
        ${SHOES_OPTIONS.map(opt => `
          <button class="cc-item-card ${this.currentConfig.shoesStyle === opt.id ? 'active' : ''}" data-shoes="${opt.id}" title="${opt.name}" aria-label="${opt.name}">
            ${getShoesSvg(opt.id, this.currentConfig.shoesColor)}
          </button>
        `).join('')}
      </div>
    `;

    section.querySelectorAll('.cc-swatch').forEach(sw => {
      sw.addEventListener('click', () => {
        section.querySelectorAll('.cc-swatch').forEach(s => s.classList.remove('active'));
        sw.classList.add('active');
        this.currentConfig.shoesColor = sw.dataset.color;
        this.renderCategoryContent();
      });
    });

    section.querySelectorAll('[data-shoes]').forEach(card => {
      card.addEventListener('click', () => {
        section.querySelectorAll('[data-shoes]').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        this.currentConfig.shoesStyle = card.dataset.shoes;
      });
    });

    container.appendChild(section);
  }

  renderGlassesTab(container) {
    const section = document.createElement('div');
    const glassesFrameColors = [
      { id: 'f_brown', color: '#5c3c26', name: 'Madeira / Café' },
      { id: 'f_black', color: '#1e293b', name: 'Preto Ônix' },
      { id: 'f_gold', color: '#f59e0b', name: 'Dourado Clássico' },
      { id: 'f_silver', color: '#94a3b8', name: 'Prata Metálico' },
      { id: 'f_teal', color: '#19c8b9', name: 'Verde Menta' },
      { id: 'f_red', color: '#dc2626', name: 'Vermelho Escarlate' },
      { id: 'f_white', color: '#ffffff', name: 'Branco Neve' },
      { id: 'f_navy', color: '#1d4ed8', name: 'Azul Real' },
      { id: 'f_purple', color: '#9333ea', name: 'Roxo Estiloso' },
      { id: 'f_pink', color: '#ec4899', name: 'Rosa Chiclete' }
    ];

    const glassesLensColors = [
      { id: 'l_dark', color: '#0f172a', name: 'Solar Escuro' },
      { id: 'l_clear', color: '#ffffff', name: 'Cristalina / Grau' },
      { id: 'l_cyan', color: '#38bdf8', name: 'Ciano Neon' },
      { id: 'l_amber', color: '#d97706', name: 'Âmbar Retrô' },
      { id: 'l_ruby', color: '#ef4444', name: 'Vermelho Rubi' },
      { id: 'l_emerald', color: '#10b981', name: 'Verde Esmeralda' },
      { id: 'l_violet', color: '#8b5cf6', name: 'Violeta Tecnológico' },
      { id: 'l_rose', color: '#f43f5e', name: 'Rosa Pastel' }
    ];

    const currentFrameColor = this.currentConfig.glassesColor || '#5c3c26';
    const currentLensColor = this.currentConfig.glassesLensColor || '#0f172a';
    const currentOpacity = this.currentConfig.glassesLensOpacity !== undefined ? Number(this.currentConfig.glassesLensOpacity) : 85;

    section.innerHTML = `
      <div class="cc-section-title">Modelo de Óculos & Acessórios</div>
      <div class="cc-items-grid">
        ${GLASSES_OPTIONS.map(opt => `
          <button class="cc-item-card ${this.currentConfig.glassesStyle === opt.id ? 'active' : ''}" data-glasses="${opt.id}" title="${opt.name}" aria-label="${opt.name}">
            ${getGlassesSvg(opt.id)}
          </button>
        `).join('')}
      </div>

      <div class="cc-glasses-custom-panel" style="${this.currentConfig.glassesStyle === 'none' ? 'opacity: 0.45; pointer-events: none;' : ''}">
        <div class="cc-section-title" style="margin-top: 22px;">Cor da Armação</div>
        <div class="cc-swatches-grid">
          ${glassesFrameColors.map(c => `
            <button class="cc-swatch ${currentFrameColor.toLowerCase() === c.color.toLowerCase() ? 'active' : ''}" 
                    style="background: ${c.color};" 
                    data-frame-color="${c.color}" 
                    title="${c.name}"></button>
          `).join('')}
        </div>

        <div class="cc-section-title" style="margin-top: 22px;">Cor da Lente</div>
        <div class="cc-swatches-grid">
          ${glassesLensColors.map(c => `
            <button class="cc-swatch ${currentLensColor.toLowerCase() === c.color.toLowerCase() ? 'active' : ''}" 
                    style="background: ${c.color};" 
                    data-lens-color="${c.color}" 
                    title="${c.name}"></button>
          `).join('')}
        </div>

        <div class="cc-section-title" style="margin-top: 22px;">
          <span>Transparência da Lente:</span>
          <span id="cc-lens-opacity-val" style="color: #19c8b9; margin-left: 6px;">${currentOpacity}%</span>
        </div>
        <div style="display: flex; align-items: center; gap: 14px; max-width: 380px;">
          <input type="range" id="cc-lens-opacity-slider" min="0" max="100" value="${currentOpacity}" 
                 style="flex: 1; accent-color: #19c8b9; cursor: var(--animal-cursor-pointer, pointer); height: 8px; border-radius: 4px;" />
        </div>
      </div>
    `;

    // Seleção de modelo de óculos
    section.querySelectorAll('[data-glasses]').forEach(card => {
      card.addEventListener('click', () => {
        section.querySelectorAll('[data-glasses]').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        this.currentConfig.glassesStyle = card.dataset.glasses;
        this.renderCategoryContent();
      });
    });

    // Seleção da cor da armação
    section.querySelectorAll('[data-frame-color]').forEach(sw => {
      sw.addEventListener('click', () => {
        section.querySelectorAll('[data-frame-color]').forEach(s => s.classList.remove('active'));
        sw.classList.add('active');
        this.currentConfig.glassesColor = sw.dataset.frameColor;
      });
    });

    // Seleção da cor da lente
    section.querySelectorAll('[data-lens-color]').forEach(sw => {
      sw.addEventListener('click', () => {
        section.querySelectorAll('[data-lens-color]').forEach(s => s.classList.remove('active'));
        sw.classList.add('active');
        this.currentConfig.glassesLensColor = sw.dataset.lensColor;
      });
    });

    // Slider de transparência / opacidade da lente (0 a 100)
    const slider = section.querySelector('#cc-lens-opacity-slider');
    const valLabel = section.querySelector('#cc-lens-opacity-val');
    slider?.addEventListener('input', (e) => {
      const val = Number(e.target.value);
      this.currentConfig.glassesLensOpacity = val;
      if (valLabel) valLabel.textContent = `${val}%`;
    });

    container.appendChild(section);
  }
}

