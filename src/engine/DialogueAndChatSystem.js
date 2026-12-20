// Animal Crossing Style Dialogue & In-Game Chat Bubble Queue System (Max 2 Bubbles Stack)
import { VILLAGE_NPCS, getNPCData } from './CharacterRegistry.js';
import { ModularAvatarRenderer } from './animation/ModularAvatarRenderer.js';
import { getTalkingMouthForCharacter, withTalkingMouth } from './animation/NPCAppearanceGenerator.js';
import { getReactiveMasterGreeting, getSiblingSearchDialogue, getMasterLessonPitch, getReturningNpcGreeting, HERO_POST_GAME_GREETINGS, HERO_SIDE_QUEST_DIALOGUES } from './StoryNarrativeScript.js';
import { soundFX } from './SoundFX.js';

// Paleta predominante oficial por personagem (roupa / identidade visual)
const CHARACTER_THEME_COLORS = {
  npc_alligator_ferryman: '#1d5fa7', // Barnabé — marinheiro azul
  npc_monkey_builder: '#d97706',     // Bambu — engenheiro âmbar/madeira
  npc_bull_blacksmith: '#b91c1c',    // Brutus — ferreiro brasa
  npc_rabbit_farmer: '#16a34a',      // Flora — verde horta
  npc_penguin_angler: '#0284c7',     // Pingo — azul glacial
  npc_chameleon_magician: '#9333ea', // Cromos — roxo vibrante
  npc_shark_surfer: '#0891b2',       // Kai — turquesa oceano
  npc_owl_professor: '#b45309',      // Dr. Arquimedes — dourado sábio
  npc_turtle_elder: '#0f766e',       // Mestre Casco — verde-esmeralda ancião
  char_wolf_hunter_m: '#b45309',
  char_wolf_hunter_f: '#15803d',
  char_bat_vampire_m: '#991b1b',
  char_bat_vampire_f: '#7e22ce',
  char_eagle_archer_m: '#2563eb',
  char_eagle_archer_f: '#d97706',
  char_cat_mage_m: '#6d28d9',
  char_cat_witch_f: '#7c3aed'
};

// Corpo visível do avatar modular em coordenadas de mundo, relativo a (x, y) da
// entidade: cabeça perto de y-41 e pés em y+60, com margem para cabelo e sombra.
export const SPEAKER_BODY = { centerX: 32, top: -48, bottom: 64 };

// Mobile: o balão fica ancorado embaixo, então quem fala é centralizado na área
// livre acima dele. O zoom atual é o teto; ele só recua o necessário para o
// corpo inteiro caber quando o balão cresce (texto longo ou escolhas).
export function getMobileDialogueCameraFraming({
  speakerX, speakerY, viewportHeight, canvasTop = 0, freeTop, balloonTop, baseZoom = 1.48
}) {
  const bodyHeight = SPEAKER_BODY.bottom - SPEAKER_BODY.top;
  const bodyCenterY = speakerY + (SPEAKER_BODY.top + SPEAKER_BODY.bottom) / 2;
  // A fita com o nome sobressai acima do balão; ela também fica fora do corpo.
  const freeBottom = balloonTop - 16;
  const freeHeight = Math.max(48, freeBottom - freeTop);
  const fittedZoom = (freeHeight - 16) / bodyHeight;
  const zoom = Math.max(0.45, Math.min(baseZoom, fittedZoom));
  const desiredBodyCenterScreenY = (freeTop + freeBottom) / 2;

  return {
    x: speakerX + SPEAKER_BODY.centerX,
    y: bodyCenterY + (canvasTop + viewportHeight / 2 - desiredBodyCenterScreenY) / zoom,
    zoom
  };
}

export class DialogueAndChatSystem {
  constructor(options = {}) {
    this.speechBubbles = new Map(); // entityId -> [{ id, text, createdAt, expiresAt, element }]
    this.maxStackedBubbles = 2;
    this.bubbleDurationMs = 5000;
    this.avatarRenderer = new ModularAvatarRenderer();
    
    // Active NPC dialogue pagination state
    this.activeDialogue = null; // { speaker, fullText, displayedText, isFinished }
    this.dialoguePages = [];
    this.currentPageIndex = 0;
    this.dialogueChoices = [];
    this.dialogueOnComplete = null;
    this.speakerMeta = null;

    this.typewriterIndex = 0;
    this.typewriterTimer = null;
    this._mouthStepCounter = 0;
    this._mouthOpen = false;
    this.audioContext = null;
    this.cameraRef = null;
    this.activeNpc = null;
    this._npcTalkCounts = new Map();
    this._seenLessonPitches = new Set();

    this.initAudio();
    this.setupGlobalControls();
  }

  setCameraRef(camera) {
    this.cameraRef = camera;
  }

  getInventorySafeBounds() {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return {
        canvasRect: { left: 0, top: 0, width: 1280, height: 720 },
        safeLeft: 16,
        safeRight: 1264,
        safeTop: 72,
        safeBottom: 700,
        dockRect: null,
        dockState: 'none'
      };
    }

    const canvasEl = document.getElementById('game-canvas');
    const canvasRect = canvasEl
      ? canvasEl.getBoundingClientRect()
      : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };

    if (document.body.classList.contains('astra-cutscene-active')) {
      return {
        canvasRect,
        safeLeft: canvasRect.left + 16,
        safeRight: canvasRect.left + canvasRect.width - 16,
        safeTop: canvasRect.top + 18,
        safeBottom: canvasRect.top + canvasRect.height - 18,
        dockRect: null,
        dockState: 'none'
      };
    }

    let safeTop = Math.max(canvasRect.top + 22, 72);
    const tutorialCard = document.getElementById('tutorial-card');
    const tutorialHud = document.getElementById('tutorial-hud-container');
    if (
      tutorialHud &&
      tutorialHud.style.display !== 'none' &&
      tutorialCard &&
      tutorialCard.style.display !== 'none'
    ) {
      const tutRect = tutorialCard.getBoundingClientRect();
      if (tutRect.height > 0) {
        safeTop = Math.max(safeTop, tutRect.bottom + 14);
      }
    }

    let safeBottom = window.innerHeight - 20;
    let dockRect = null;
    let dockState = 'none';

    const dockEl = document.getElementById('backpack-modal');
    if (dockEl && !dockEl.classList.contains('is-hidden')) {
      const computed = window.getComputedStyle(dockEl);
      if (computed.display !== 'none' && computed.visibility !== 'hidden') {
        const rect = dockEl.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          dockRect = rect;
          dockState = dockEl.dataset.dockState || (dockEl.classList.contains('state-expanded') ? 'expanded' : 'compact');
          safeBottom = Math.min(safeBottom, rect.top - 18);
        }
      }
    }

    return {
      canvasRect,
      safeLeft: 16,
      safeRight: window.innerWidth - 16,
      safeTop,
      safeBottom: Math.max(safeTop + 80, safeBottom),
      dockRect,
      dockState
    };
  }

  setupGlobalControls() {
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', (e) => {
        const modalEl = document.getElementById('ac-dialogue-modal');
        if (!modalEl || modalEl.style.display === 'none') return;
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
        
        // A held skip key must not also advance Barnabé's dialogue.
        if (e.repeat && e.key === ' ') return;
        // Advance dialogue on [E], [Space] or [Enter]
        if (e.key === 'e' || e.key === 'E' || e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          this.advanceDialogue();
        }
      });
    }
  }

  initAudio() {
    // Lazy initialize on first audio playback to respect browser autoplay policies
  }

  getAudioContext() {
    if (!this.audioContext && typeof window !== 'undefined') {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.audioContext = new AudioCtx();
        }
      } catch {
        // Audio not available
      }
    }
    return this.audioContext;
  }

  playACBlip(pitch = 440) {
    const ctx = this.getAudioContext();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      // Pitch variation based on character voice
      const randomPitch = pitch * (0.96 + Math.random() * 0.08);
      osc.frequency.setValueAtTime(randomPitch, ctx.currentTime);

      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.045);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.045);
    } catch {
      // Ignore audio glitch
    }
  }

  // Add speech bubble above character (player or NPC)
  addSpeechBubble(entityId, text, worldPos = { x: 0, y: 0 }, playSound = false) {
    if (!this.speechBubbles.has(entityId)) {
      this.speechBubbles.set(entityId, []);
    }

    const queue = this.speechBubbles.get(entityId);
    const now = Date.now();

    const npcInfo = typeof entityId === 'string' ? getNPCData(entityId) : null;
    const borderColor = this.resolveCharacterThemeColor(npcInfo);

    const newBubble = {
      id: `bubble_${now}_${Math.random().toString(36).substr(2, 5)}`,
      text: (text || '').trim(),
      createdAt: now,
      expiresAt: now + this.bubbleDurationMs,
      worldPos: worldPos ? { ...worldPos } : { x: 0, y: 0 },
      borderColor
    };

    queue.push(newBubble);

    // If there are more than 2 active bubbles, shift and remove oldest immediately
    while (queue.length > this.maxStackedBubbles) {
      queue.shift();
    }

    // Play AC squeak sound only if explicitly requested (e.g. active player chat)
    if (playSound) {
      this.playACBlip(620);
    }
    return newBubble;
  }

  // Compatibility alias for multiplayer bots and NPCs
  addBubble(entityId, senderName, text, heroId) {
    return this.addSpeechBubble(entityId, text, { x: 0, y: 0 }, false);
  }

  update(worldPosMap = new Map()) {
    const now = Date.now();
    for (const [entityId, queue] of this.speechBubbles.entries()) {
      // Update entity world pos if provided
      if (worldPosMap.has(entityId)) {
        const latestPos = worldPosMap.get(entityId);
        queue.forEach(b => {
          b.worldPos.x = latestPos.x;
          b.worldPos.y = latestPos.y;
        });
      }

      // Filter expired bubbles
      const filtered = queue.filter(b => now < b.expiresAt);
      if (filtered.length === 0) {
        this.speechBubbles.delete(entityId);
      } else {
        this.speechBubbles.set(entityId, filtered);
      }
    }
  }

  traceOrganicBubblePath(ctx, x, y, w, h) {
    const px = (nx) => x + nx * w;
    const py = (ny) => y + ny * h;
    ctx.beginPath();
    ctx.moveTo(px(0.501), py(0.005));
    ctx.lineTo(px(0.523), py(0.005));
    ctx.lineTo(px(0.549), py(0.006));
    ctx.bezierCurveTo(px(0.704), py(0.01), px(0.796), py(0.017), px(0.825), py(0.027));
    ctx.lineTo(px(0.827), py(0.028));
    ctx.bezierCurveTo(px(0.872), py(0.045), px(0.939), py(0.044), px(0.978), py(0.17));
    ctx.bezierCurveTo(px(1.0), py(0.254), px(1.0), py(0.365), px(0.99), py(0.505));
    ctx.lineTo(px(0.988), py(0.513));
    ctx.bezierCurveTo(px(0.979), py(0.558), px(0.971), py(0.598), px(0.965), py(0.633));
    ctx.bezierCurveTo(px(0.956), py(0.689), px(0.979), py(0.77), px(0.964), py(0.865));
    ctx.bezierCurveTo(px(0.953), py(0.928), px(0.921), py(0.966), px(0.869), py(0.979));
    ctx.bezierCurveTo(px(0.821), py(0.986), px(0.773), py(0.992), px(0.726), py(0.995));
    ctx.lineTo(px(0.712), py(0.996));
    ctx.lineTo(px(0.694), py(0.997));
    ctx.bezierCurveTo(px(0.648), py(1.0), px(0.586), py(1.0), px(0.507), py(1.0));
    ctx.lineTo(px(0.501), py(1.0));
    ctx.lineTo(px(0.464), py(1.0));
    ctx.bezierCurveTo(px(0.385), py(1.0), px(0.325), py(0.998), px(0.283), py(0.995));
    ctx.bezierCurveTo(px(0.234), py(0.992), px(0.184), py(0.987), px(0.133), py(0.979));
    ctx.bezierCurveTo(px(0.081), py(0.966), px(0.05), py(0.928), px(0.039), py(0.865));
    ctx.bezierCurveTo(px(0.023), py(0.77), px(0.047), py(0.689), px(0.037), py(0.633));
    ctx.bezierCurveTo(px(0.031), py(0.595), px(0.023), py(0.552), px(0.013), py(0.505));
    ctx.bezierCurveTo(px(-0.006), py(0.365), px(-0.002), py(0.254), px(0.024), py(0.17));
    ctx.bezierCurveTo(px(0.064), py(0.045), px(0.13), py(0.045), px(0.174), py(0.028));
    ctx.lineTo(px(0.175), py(0.028));
    ctx.bezierCurveTo(px(0.204), py(0.017), px(0.303), py(0.009), px(0.474), py(0.005));
    ctx.closePath();
  }

  // Render floating speech bubbles in screen space directly above characters (Animal Island UI Organic Style)
  render(ctx, camera) {
    if (this.speechBubbles.size === 0) return;

    const now = Date.now();
    const bounds = this.getInventorySafeBounds();
    const { canvasRect, dockRect, dockState } = bounds;
    const dockCanvasLeft = dockRect ? (dockRect.left - canvasRect.left) : 0;
    const dockCanvasRight = dockRect ? (dockRect.right - canvasRect.left) : 0;
    const dockCanvasTop = dockRect ? (dockRect.top - canvasRect.top) : canvasRect.height;

    for (const [, queue] of this.speechBubbles.entries()) {
      const bubbleCount = queue.length;
      queue.forEach((bubble, index) => {
        // Calculate screen coordinate (canvas space)
        const screenPos = camera.worldToScreen(bubble.worldPos.x + 32, bubble.worldPos.y);

        // Stacking calculation: index 0 is oldest (higher), index 1 is newest (just above head)
        const stackOffset = (bubbleCount - 1 - index) * 46; // 46px per stack level
        let bubbleY = screenPos.y - 86 - stackOffset;
        let bubbleX = screenPos.x;

        // Measure text first so we can check inventory intersection accurately
        ctx.save();
        ctx.font = '800 13px "Nunito", "Outfit", sans-serif';
        const metrics = ctx.measureText(bubble.text);
        const textWidth = metrics.width;
        const paddingX = Math.max(28, Math.ceil(textWidth * 0.1));
        const boxWidth = Math.max(88, textWidth + paddingX * 2);
        const boxHeight = 38;
        const tailHeight = (index === bubbleCount - 1) ? 10 : 0;
        const boxHalfW = boxWidth / 2;
        const boxHalfH = boxHeight / 2;

        // Clamp horizontally inside canvas
        bubbleX = Math.max(boxHalfW + 12, Math.min(canvasRect.width - boxHalfW - 12, bubbleX));

        // Prevent floating speech bubbles from ever rendering behind or over the inventory dock
        if (dockRect) {
          const overlapsHorizontally = (bubbleX + boxHalfW > dockCanvasLeft - 8) && (bubbleX - boxHalfW < dockCanvasRight + 8);
          const bubbleBottom = bubbleY + boxHalfH + tailHeight;
          if (overlapsHorizontally && bubbleBottom > dockCanvasTop - 12) {
            if (dockState === 'expanded') {
              // Do not draw speech bubbles behind expanded inventory panel
              ctx.restore();
              return;
            }
            bubbleY = dockCanvasTop - boxHalfH - tailHeight - 14 - stackOffset;
          }
        }

        // Keep below top edge of canvas
        bubbleY = Math.max(boxHalfH + 14, bubbleY);

        // Pop-in animation scale in the first 160ms
        const age = now - bubble.createdAt;
        let scale = 1.0;
        if (age < 160) {
          const t = age / 160;
          scale = 0.85 + Math.sin(t * Math.PI / 2) * 0.15;
        }

        // Fade-out opacity in the last 600ms
        const remainingTime = bubble.expiresAt - now;
        let opacity = 1.0;
        if (remainingTime < 600) {
          opacity = Math.max(0, remainingTime / 600);
        }

        ctx.globalAlpha = opacity;
        ctx.translate(bubbleX, bubbleY);
        ctx.scale(scale, scale);

        const boxX = -boxWidth / 2;
        const boxY = -boxHeight / 2;

        // 1. Draw Animal Island soft warm drop shadow
        ctx.shadowColor = 'rgba(80, 55, 30, 0.24)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 3;

        // 2. Main Organic Irregular Bubble Body - Warm Cream Fill (#f7f3df)
        ctx.fillStyle = '#f7f3df';
        this.traceOrganicBubblePath(ctx, boxX, boxY, boxWidth, boxHeight);
        ctx.fill();

        // 3. Pointer tail on bottom-most bubble
        if (index === bubbleCount - 1) {
          ctx.beginPath();
          ctx.moveTo(-7, boxHeight / 2 - 2);
          ctx.lineTo(0, boxHeight / 2 + 9);
          ctx.lineTo(7, boxHeight / 2 - 2);
          ctx.closePath();
          ctx.fill();
        }

        // 4. Character Predominant Color Outline (fallback: Animal Island Warm Wood #7a583e)
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = bubble.borderColor || '#7a583e';
        ctx.lineWidth = 2.5;
        ctx.lineJoin = 'round';
        this.traceOrganicBubblePath(ctx, boxX, boxY, boxWidth, boxHeight);
        ctx.stroke();

        if (index === bubbleCount - 1) {
          ctx.beginPath();
          ctx.moveTo(-7, boxHeight / 2 - 1);
          ctx.lineTo(0, boxHeight / 2 + 9);
          ctx.lineTo(7, boxHeight / 2 - 1);
          ctx.stroke();

          // Patch seam between bubble and tail
          ctx.fillStyle = '#f7f3df';
          ctx.fillRect(-6, boxHeight / 2 - 3, 12, 4);
        }

        // 5. Draw High-Contrast Earth-Brown Text (#794f27 - never pure black)
        ctx.fillStyle = '#794f27';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(bubble.text, 0, 0);

        ctx.restore();
      });
    }
  }

  // Splits long speeches into comfortable, readable pages
  splitIntoPages(input) {
    if (Array.isArray(input)) {
      return input.map(s => String(s).trim()).filter(Boolean);
    }

    const rawStr = String(input || '').trim();
    if (!rawStr) return ['...'];

    // Split by double line breaks first
    const paragraphs = rawStr.split(/\n\n+/).map(p => p.trim()).filter(Boolean);
    const pages = [];

    paragraphs.forEach(para => {
      // If a single paragraph is too long for an overhead speech balloon, split by sentence boundary
      if (para.length > 135) {
        const sentences = para.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || [para];
        let currentChunk = '';

        sentences.forEach(sent => {
          const trimmedSent = sent.trim();
          if ((currentChunk + ' ' + trimmedSent).trim().length <= 130) {
            currentChunk = (currentChunk ? currentChunk + ' ' : '') + trimmedSent;
          } else {
            if (currentChunk) pages.push(currentChunk);
            currentChunk = trimmedSent;
          }
        });
        if (currentChunk) pages.push(currentChunk);
      } else {
        pages.push(para);
      }
    });

    return pages.length > 0 ? pages : [rawStr];
  }

  // Extrai a cor predominante do personagem (híbrida: paleta oficial / themeColor > roupa/detalhes do avatarConfig > fallback)
  resolveCharacterThemeColor(npcOrConfig) {
    if (!npcOrConfig) return null;
    const hexRegex = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
    const pickHex = (...candidates) => {
      for (const c of candidates) {
        if (typeof c === 'string' && hexRegex.test(c.trim())) return c.trim();
      }
      return null;
    };

    const charId = typeof npcOrConfig === 'string'
      ? npcOrConfig
      : (npcOrConfig.id || npcOrConfig.tileId || npcOrConfig.entityRef?.id || npcOrConfig.entityRef?.tileId || null);
    const fullNpc = charId ? (getNPCData(charId) || npcOrConfig) : npcOrConfig;
    const cfg = fullNpc?.avatarConfig || npcOrConfig?.avatarConfig || npcOrConfig?.entityRef?.avatarConfig || null;
    const arcos = cfg?.arcos || null;

    return pickHex(
      fullNpc?.themeColor,
      npcOrConfig?.themeColor,
      charId ? CHARACTER_THEME_COLORS[charId] : null,
      arcos?.topHex,
      arcos?.outfitHex,
      arcos?.shirtHex,
      cfg?.topColorPrimary,
      arcos?.colorHex,
      arcos?.eyesHex,
      arcos?.hairHex,
      cfg?.hairColor,
      fullNpc?.color,
      npcOrConfig?.color
    );
  }

  // Gera paleta coesa Animal Island UI (borda, gradiente 3D do título e cor de texto com contraste WCAG)
  computeDialogueTheme(baseHex) {
    if (!baseHex) return null;
    let hex = baseHex.replace('#', '');
    if (hex.length === 3) {
      hex = hex.split('').map((ch) => ch + ch).join('');
    }
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    if ([r, g, b].some((v) => Number.isNaN(v))) return null;

    const shade = (factor) => {
      const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
      return `#${[clamp(r * factor), clamp(g * factor), clamp(b * factor)]
        .map((v) => v.toString(16).padStart(2, '0'))
        .join('')}`;
    };

    // Luminância relativa WCAG para decidir texto branco vs. marrom-terra escuro
    const toLin = (c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    const lum = 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
    const isLight = lum > 0.48;

    return {
      stroke: isLight ? shade(0.72) : `#${hex}`,
      ribbonTop: `#${hex}`,
      ribbonBottom: shade(0.82),
      ribbonShadow: shade(0.62),
      ribbonText: isLight ? '#4a321d' : '#ffffff',
      ribbonTextShadow: isLight ? 'none' : '0 1px 1px rgba(40, 24, 12, 0.35)'
    };
  }

  applyDialogueTheme(boxEl, theme) {
    if (!boxEl) return;
    const props = [
      ['--bubble-stroke', theme?.stroke],
      ['--ribbon-bg-top', theme?.ribbonTop],
      ['--ribbon-bg-bottom', theme?.ribbonBottom],
      ['--ribbon-shadow', theme?.ribbonShadow],
      ['--ribbon-text', theme?.ribbonText],
      ['--ribbon-text-shadow', theme?.ribbonTextShadow]
    ];
    for (const [key, val] of props) {
      if (val) boxEl.style.setProperty(key, val);
      else boxEl.style.removeProperty(key);
    }
  }

  _setSpeakingMouthOpen(isOpen) {
    this._mouthOpen = Boolean(isOpen);
    const entity = this.activeNpc?.entityRef;
    if (entity) {
      if (this._mouthOpen && !Number.isInteger(entity.talkingMouth)) {
        entity.talkingMouth = getTalkingMouthForCharacter(entity.id || entity.name);
      }
      entity.isMouthOpen = this._mouthOpen;
    }
  }

  // Open Full Animal Crossing Style NPC Dialogue Box with Pagination
  startNPCDialogue(speakerMeta, dialogueInput, choices = [], onComplete = null, npcData = null) {
    if (npcData) {
      this.activeNpc = {
        ...npcData,
        worldX: npcData.worldX ?? (npcData.tx ? npcData.tx * 64 : 0),
        worldY: npcData.worldY ?? (npcData.ty ? npcData.ty * 64 : 0)
      };
    }

    this.speakerMeta = speakerMeta || { name: 'Morador', portraitUrl: '' };
    this.dialoguePages = this.splitIntoPages(dialogueInput);
    this.currentPageIndex = 0;
    this.dialogueChoices = choices || [];
    this.dialogueOnComplete = onComplete;

    const modalEl = document.getElementById('ac-dialogue-modal');
    const portraitEl = document.getElementById('ac-dialogue-portrait');
    const boxEl = modalEl?.querySelector('.ac-dialogue-box');

    if (!modalEl) return;

    const themeHex = this.speakerMeta.themeColor || this.resolveCharacterThemeColor(this.activeNpc || npcData);
    this.applyDialogueTheme(boxEl, this.computeDialogueTheme(themeHex));

    modalEl.style.display = 'flex';

    if (portraitEl) {
      portraitEl.onerror = () => {
        portraitEl.onerror = null;
        portraitEl.style.display = 'none';
      };
      if (this.speakerMeta.portraitUrl) {
        portraitEl.style.display = '';
        portraitEl.src = this.speakerMeta.portraitUrl;
      } else {
        portraitEl.style.display = 'none';
        portraitEl.removeAttribute('src');
      }
    }

    // Attach click-to-advance listener to dialogue box
    if (boxEl && !boxEl._hasAdvanceClick) {
      boxEl._hasAdvanceClick = true;
      boxEl.addEventListener('click', (e) => {
        if (e.target.closest('.ac-choice-btn')) return;
        this.advanceDialogue();
      });
    }

    this.displayCurrentPage();
    if (this.onDialogueOpen) {
      try {
        this.onDialogueOpen(this.activeNpc, this.speakerMeta);
      } catch (err) {
        console.warn('[DialogueAndChatSystem] Erro em onDialogueOpen:', err);
      }
    }
    this.updateDialoguePosition(this.cameraRef);
  }

  displayCurrentPage() {
    const modalEl = document.getElementById('ac-dialogue-modal');
    const nameEl = document.getElementById('ac-dialogue-name');
    const textEl = document.getElementById('ac-dialogue-text');
    const choicesEl = document.getElementById('ac-dialogue-choices');
    const indicatorEl = document.getElementById('ac-dialogue-indicator');

    if (!modalEl || !textEl) return;

    const pageText = this.dialoguePages[this.currentPageIndex] || '';
    const totalPages = this.dialoguePages.length;

    // Update name ribbon (Clean character name only, Animal Crossing Style)
    if (nameEl) {
      nameEl.innerText = this.speakerMeta.name || 'Morador';
    }

    if (indicatorEl) indicatorEl.style.display = 'none';
    if (choicesEl) choicesEl.innerHTML = '';

    this.activeDialogue = {
      speaker: this.speakerMeta,
      fullText: pageText,
      displayedText: '',
      isFinished: false
    };

    this.typewriterIndex = 0;
    this._mouthStepCounter = 0;
    this._setSpeakingMouthOpen(false);
    clearInterval(this.typewriterTimer);

    this.typewriterTimer = setInterval(() => {
      if (this.typewriterIndex < this.activeDialogue.fullText.length) {
        const nextChar = this.activeDialogue.fullText[this.typewriterIndex];
        this.activeDialogue.displayedText += nextChar;
        textEl.innerText = this.activeDialogue.displayedText;

        // Animação da boca sincronizada com a digitação: fecha em espaços/pontuação, alterna a cada 2 letras (~84ms)
        if (/[\s.,!?;:…—-]/.test(nextChar)) {
          this._setSpeakingMouthOpen(false);
          this._mouthStepCounter = 0;
        } else {
          if (this._mouthStepCounter % 2 === 0) {
            this._setSpeakingMouthOpen(!this._mouthOpen);
          }
          this._mouthStepCounter++;
        }

        // Cozy Animalese sound every 2 non-whitespace characters
        if (this.typewriterIndex % 2 === 0 && /\S/.test(nextChar)) {
          this.playACBlip(this.speakerMeta.pitch || 520);
        }
        this.typewriterIndex++;
      } else {
        this.finishCurrentPageTyping();
      }
    }, 42);
  }

  finishCurrentPageTyping() {
    clearInterval(this.typewriterTimer);
    this._setSpeakingMouthOpen(false);
    const textEl = document.getElementById('ac-dialogue-text');
    const choicesEl = document.getElementById('ac-dialogue-choices');
    const indicatorEl = document.getElementById('ac-dialogue-indicator');

    if (this.activeDialogue) {
      this.activeDialogue.displayedText = this.activeDialogue.fullText;
      this.activeDialogue.isFinished = true;
      if (textEl) textEl.innerText = this.activeDialogue.fullText;
    }

    if (indicatorEl) indicatorEl.style.display = 'flex';

    const isLastPage = this.currentPageIndex >= this.dialoguePages.length - 1;

    if (!isLastPage) {
      // Intermediate page: show friendly continue button
      if (choicesEl) {
        choicesEl.innerHTML = '';
        const continueBtn = document.createElement('button');
        continueBtn.className = 'ac-choice-btn ac-continue-btn';
        continueBtn.innerHTML = `
          <span>Próximo</span>
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="9 18 15 12 9 6"></polyline>
          </svg>
        `;
        continueBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.advanceDialogue();
        });
        choicesEl.appendChild(continueBtn);
      }
    } else {
      // Final page: render actual interactive decision choices
      this.renderChoices(choicesEl, this.dialogueChoices, this.dialogueOnComplete);
    }

    // Re-anchor balloon immediately because choices change box height
    this.updateDialoguePosition(this.cameraRef);
  }

  // Advance dialogue page or skip typewriter
  advanceDialogue() {
    const modalEl = document.getElementById('ac-dialogue-modal');
    if (!modalEl || modalEl.style.display === 'none' || !this.activeDialogue) return;

    // 1. If currently typing: fast-forward to full text of current page
    if (!this.activeDialogue.isFinished) {
      this.finishCurrentPageTyping();
      soundFX.playPop(1.2);
      return;
    }

    // 2. If finished typing and there are more pages: go to next page
    if (this.currentPageIndex < this.dialoguePages.length - 1) {
      this.currentPageIndex++;
      soundFX.playPop(1.0);
      this.displayCurrentPage();
      return;
    }

    // 3. If on last page with no interactive choices: close dialogue
    if (!this.dialogueChoices || this.dialogueChoices.length === 0) {
      this.closeNPCDialogue();
      if (this.dialogueOnComplete) this.dialogueOnComplete(null);
    }
  }

  // Compute ideal camera target (world X/Y + zoom) so the speaking character AND the entire
  // overhead speech balloon (including name ribbon and choices) stay comfortably visible.
  getDialogueCameraFraming(camera = this.cameraRef, speakerWorldPos = null, playerWorldPos = null, options = {}) {
    const cam = camera || this.cameraRef;
    const baseZoom = (typeof options.baseZoom === 'number' && isFinite(options.baseZoom) && options.baseZoom > 0)
      ? options.baseZoom
      : 1.48;
    const minZoom = (typeof options.minZoom === 'number' && isFinite(options.minZoom) && options.minZoom > 0)
      ? options.minZoom
      : 1.0;

    const worldX = speakerWorldPos
      ? speakerWorldPos.x
      : (this.activeNpc?.worldX ?? (this.activeNpc?.tx ? this.activeNpc.tx * 64 : 0));
    const worldY = speakerWorldPos
      ? speakerWorldPos.y
      : (this.activeNpc?.worldY ?? (this.activeNpc?.ty ? this.activeNpc.ty * 64 : 0));

    const speakerHeadX = worldX + 32;
    const speakerHeadY = worldY - 46;

    const modalEl = typeof document !== 'undefined' ? document.getElementById('ac-dialogue-modal') : null;
    const boxEl = modalEl?.querySelector('.ac-dialogue-box');
    const boxWidth = (boxEl && boxEl.offsetWidth > 0) ? boxEl.offsetWidth : 380;
    const boxHeight = (boxEl && boxEl.offsetHeight > 0) ? boxEl.offsetHeight : 110;
    const tailGap = 18;
    const nameRibbonMargin = 24;
    const aboveHeadPx = boxHeight + tailGap + nameRibbonMargin;

    const bounds = this.getInventorySafeBounds();
    const { canvasRect, safeLeft, safeRight, safeTop, safeBottom } = bounds;
    const vw = (cam?.viewportWidth > 0) ? cam.viewportWidth : (canvasRect.width || 800);
    const vh = (cam?.viewportHeight > 0) ? cam.viewportHeight : (canvasRect.height || 600);

    // No mobile o CSS ancora o balão embaixo: o enquadramento de balão acima da
    // cabeça empurraria quem fala para trás dele. Centraliza só quem fala.
    if (typeof document !== 'undefined' && document.body.classList.contains('is-mobile-device')) {
      const boxRect = boxEl?.getBoundingClientRect();
      const balloonTop = (boxRect && boxRect.height > 0)
        ? boxRect.top
        : canvasRect.top + canvasRect.height - boxHeight - 8;
      return getMobileDialogueCameraFraming({
        speakerX: worldX,
        speakerY: worldY,
        viewportHeight: vh,
        canvasTop: canvasRect.top,
        freeTop: safeTop,
        balloonTop,
        baseZoom
      });
    }

    const safeHeight = Math.max(120, safeBottom - safeTop);
    // Space below head anchor to keep the speaking character's body clearly visible above the dock
    let targetZoom = baseZoom;
    let belowHeadPx = Math.round(92 * targetZoom);

    // On short screens with very tall dialogue boxes, gently zoom out to fit both balloon and character
    if (aboveHeadPx + belowHeadPx > safeHeight && targetZoom > minZoom) {
      const neededBelow = Math.max(48, safeHeight - aboveHeadPx);
      const fittedZoom = neededBelow / 92;
      targetZoom = Math.max(minZoom, Math.min(baseZoom, fittedZoom));
      belowHeadPx = Math.round(92 * targetZoom);
    }

    // Ideal vertical position of the speaker's head on screen:
    // Center the combined [balloonTop .. speakerFeet] block inside [safeTop .. safeBottom],
    // always prioritizing keeping the top of the balloon >= safeTop so no text is ever clipped.
    const totalBlockHeight = aboveHeadPx + belowHeadPx;
    let desiredHeadScreenY;
    if (totalBlockHeight <= safeHeight) {
      const blockTop = safeTop + (safeHeight - totalBlockHeight) * 0.5;
      desiredHeadScreenY = blockTop + aboveHeadPx;
    } else {
      desiredHeadScreenY = safeTop + aboveHeadPx;
    }

    // Invert camera.worldToScreen for Y:
    // headScreenY = canvasRect.top + (speakerHeadY - (targetCamY - (vh / zoom) / 2)) * zoom
    //             = canvasRect.top + (speakerHeadY - targetCamY) * zoom + vh / 2
    const targetCamY = speakerHeadY + (canvasRect.top + (vh / 2) - desiredHeadScreenY) / targetZoom;

    // Horizontal framing: start from midpoint between player and speaker (or speaker if solo),
    // then bias toward speakerHeadX if the balloon would cross safeLeft or safeRight.
    let targetCamX = playerWorldPos
      ? (((playerWorldPos.x + worldX) / 2) + 32)
      : speakerHeadX;

    const projectedHeadScreenX = canvasRect.left + (speakerHeadX - targetCamX) * targetZoom + (vw / 2);
    const halfBoxW = (boxWidth / 2) + 12;
    const minHeadScreenX = safeLeft + halfBoxW;
    const maxHeadScreenX = safeRight - halfBoxW;

    if (minHeadScreenX <= maxHeadScreenX) {
      if (projectedHeadScreenX < minHeadScreenX) {
        targetCamX = speakerHeadX + (canvasRect.left + (vw / 2) - minHeadScreenX) / targetZoom;
      } else if (projectedHeadScreenX > maxHeadScreenX) {
        targetCamX = speakerHeadX + (canvasRect.left + (vw / 2) - maxHeadScreenX) / targetZoom;
      }
    } else {
      // Viewport narrower than balloon: center directly on speaker
      targetCamX = speakerHeadX;
    }

    return {
      x: targetCamX,
      y: targetCamY,
      zoom: targetZoom
    };
  }

  // Anchor floating Animal Island UI speech balloon directly above the speaking NPC's head.
  // Camera framing (getDialogueCameraFraming) moves smoothly to keep the balloon in view.
  updateDialoguePosition(camera = this.cameraRef, anchorWorldPos = null) {
    if (camera) this.cameraRef = camera;
    const cam = camera || this.cameraRef;
    const modalEl = document.getElementById('ac-dialogue-modal');
    const boxEl = modalEl?.querySelector('.ac-dialogue-box');
    if (!modalEl || modalEl.style.display === 'none' || !boxEl) return;

    const bounds = this.getInventorySafeBounds();
    const { canvasRect, safeBottom } = bounds;

    const boxWidth = boxEl.offsetWidth || 380;
    const boxHeight = boxEl.offsetHeight || 110;
    const tailGap = 18;

    // Resolve speaking NPC head screen coordinates
    let headScreenX = canvasRect.left + canvasRect.width / 2;
    let headScreenY = Math.min(safeBottom - 36, canvasRect.top + canvasRect.height * 0.54);

    if (cam && (anchorWorldPos || this.activeNpc)) {
      const worldX = anchorWorldPos
        ? anchorWorldPos.x
        : (this.activeNpc.worldX ?? (this.activeNpc.tx ? this.activeNpc.tx * 64 : 0));
      const worldY = anchorWorldPos
        ? anchorWorldPos.y
        : (this.activeNpc.worldY ?? (this.activeNpc.ty ? this.activeNpc.ty * 64 : 0));

      // Head anchor in world coordinates: center horizontally (+32), above head (-46)
      const projected = cam.worldToScreen(worldX + 32, worldY - 46);
      headScreenX = canvasRect.left + projected.x;
      headScreenY = canvasRect.top + projected.y;
    }

    // Always place balloon centered directly above the speaking character's head
    const left = headScreenX - boxWidth / 2;
    const top = headScreenY - boxHeight - tailGap;

    boxEl.style.left = `${Math.round(left)}px`;
    boxEl.style.top = `${Math.round(top)}px`;
    boxEl.style.setProperty('--tail-x', '50%');
    boxEl.classList.remove('is-flipped-below');
  }

  renderChoices(container, choices, onComplete) {
    if (!container) return;
    container.innerHTML = '';
    if (!choices || choices.length === 0) {
      const continueBtn = document.createElement('button');
      continueBtn.className = 'ac-choice-btn ac-choice-primary';
      continueBtn.innerText = 'Entendido!';
      continueBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.closeNPCDialogue();
        if (onComplete) onComplete(null);
      });
      container.appendChild(continueBtn);
      return;
    }

    const isSecondaryLabel = (lbl = '') => /^(depois|agora n[ãa]o|voltar|sair|fechar|cancelar|n[ãa]o)/i.test(String(lbl).trim());
    let primaryAssigned = false;

    choices.forEach((choice, idx) => {
      const btn = document.createElement('button');
      const isPrimary = choice.primary === true || (
        !primaryAssigned &&
        choice.primary !== false &&
        (choices.length === 1 || (!isSecondaryLabel(choice.label) && idx === 0))
      );
      if (isPrimary) primaryAssigned = true;
      btn.className = isPrimary ? 'ac-choice-btn ac-choice-primary' : 'ac-choice-btn';
      btn.innerText = choice.label;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.closeNPCDialogue();
        if (choice.action) choice.action();
        if (onComplete) onComplete(choice.value);
      });
      container.appendChild(btn);
    });
  }

  closeNPCDialogue() {
    clearInterval(this.typewriterTimer);
    this._setSpeakingMouthOpen(false);
    const modalEl = document.getElementById('ac-dialogue-modal');
    const indicatorEl = document.getElementById('ac-dialogue-indicator');
    if (indicatorEl) indicatorEl.style.display = 'none';
    if (modalEl) modalEl.style.display = 'none';
    this.activeDialogue = null;
    this.activeNpc = null;
    this.dialoguePages = [];
    this.currentPageIndex = 0;
    if (this.onDialogueClose) {
      this.onDialogueClose();
    }
  }

  // Exibe uma cena narrativa linear da campanha (Prólogo, Marcos de Ato, Cristais e Clímax)
  playStoryBeat(beatData, onComplete = null, anchorNpc = null) {
    if (!beatData || !Array.isArray(beatData.pages) || beatData.pages.length === 0) {
      onComplete?.();
      return;
    }

    const fullNpc = beatData.speakerId ? getNPCData(beatData.speakerId) : null;
    let resolvedPortrait = fullNpc?.portrait || '';
    if (fullNpc?.avatarConfig && this.avatarRenderer) {
      try {
        const talkingMouth = Number.isInteger(anchorNpc?.entityRef?.talkingMouth)
          ? anchorNpc.entityRef.talkingMouth
          : getTalkingMouthForCharacter(beatData.speakerId || fullNpc.id || fullNpc.name);
        if (anchorNpc?.entityRef) anchorNpc.entityRef.talkingMouth = talkingMouth;
        resolvedPortrait = this.avatarRenderer.getAvatarHeadPortrait(
          withTalkingMouth(fullNpc.avatarConfig, talkingMouth),
          128
        );
      } catch (_) {
        // fallback portrait
      }
    }

    const speakerMeta = {
      name: beatData.speakerName || (fullNpc ? `${fullNpc.name} — ${fullNpc.role}` : 'Crônica de Takuna'),
      portraitUrl: resolvedPortrait,
      pitch: 480
    };

    const choices = [
      {
        label: beatData.buttonLabel || 'Continuar',
        action: () => {
          this.closeNPCDialogue();
          onComplete?.();
        }
      }
    ];

    this.activeNpc = anchorNpc
      ? {
          ...anchorNpc,
          worldX: anchorNpc.worldX ?? anchorNpc.x ?? (anchorNpc.tx ? anchorNpc.tx * 64 : 0),
          worldY: anchorNpc.worldY ?? anchorNpc.y ?? (anchorNpc.ty ? anchorNpc.ty * 64 : 0)
        }
      : null;
    this.startNPCDialogue(speakerMeta, beatData.pages, choices, null, this.activeNpc);
  }

  // Open complete NPC conversation with structured, paginated speech bubbles
  openNpcConversation(npcData, blocklySystem, callbacks = {}) {
    if (!npcData) return;
    this.activeNpc = {
      ...npcData,
      worldX: npcData.worldX ?? (npcData.tx ? npcData.tx * 64 : 0),
      worldY: npcData.worldY ?? (npcData.ty ? npcData.ty * 64 : 0)
    };

    const MASTER_SEQUENCE = [
      { id: 'npc_monkey_builder', name: 'Bambu, o Engenheiro' },
      { id: 'npc_bull_blacksmith', name: 'Brutus da Bigorna' },
      { id: 'npc_rabbit_farmer', name: 'Flora dos Brotos' },
      { id: 'npc_alligator_ferryman', name: 'Barnabé, o Barqueiro' },
      { id: 'npc_penguin_angler', name: 'Pingo dos Icebergs' },
      { id: 'npc_chameleon_magician', name: 'Cromos, o Tecelão de Cores' },
      { id: 'npc_shark_surfer', name: 'Kai, o Tubarão das Ondas' },
      { id: 'npc_owl_professor', name: 'Dr. Arquimedes' },
      { id: 'npc_turtle_elder', name: 'Mestre Casco' }
    ];

    const progress = blocklySystem?.getNpcProgress(npcData.id) || {
      completedCount: 0,
      totalCount: 1,
      isFinished: false,
      nextLesson: null
    };

    const fullNpcData = getNPCData(npcData.id) || npcData;
    let resolvedPortrait = fullNpcData.portrait;
    if (fullNpcData.avatarConfig && this.avatarRenderer) {
      try {
        const talkingMouth = Number.isInteger(npcData.entityRef?.talkingMouth)
          ? npcData.entityRef.talkingMouth
          : getTalkingMouthForCharacter(fullNpcData.id || npcData.id || fullNpcData.name);
        if (npcData.entityRef) npcData.entityRef.talkingMouth = talkingMouth;
        resolvedPortrait = this.avatarRenderer.getAvatarHeadPortrait(
          withTalkingMouth(fullNpcData.avatarConfig, talkingMouth),
          128
        );
      } catch (e) {
        console.warn('Erro ao gerar retrato modular do NPC:', e);
      }
    }
    if (!resolvedPortrait) {
      resolvedPortrait = '';
    }

    const speakerMeta = {
      name: `${fullNpcData.name} - ${fullNpcData.role}`,
      portraitUrl: resolvedPortrait,
      pitch: 500
    };

    // Act/Island-based Progression Check (Single Source of Truth via StoryProgressionManager):
    const storyManager = callbacks.storyManager || (typeof window !== 'undefined' ? window.game?.storyManager : null);
    const dragonManager = callbacks.dragonManager || (typeof window !== 'undefined' ? window.game?.dragonManager : null);
    const gameRef = (typeof window !== 'undefined' ? window.game : null);
    const addSiblingClue = pages => {
      const clueId = `sibling_clue_${npcData.id}`;
      if (storyManager?.hasSeenStoryBeat(clueId)) return;
      const clue = getSiblingSearchDialogue(npcData.id, storyManager);
      if (!clue) return;
      pages.splice(1, 0, clue);
      storyManager.markStoryBeatSeen(clueId);
      gameRef?.triggerAutoSave?.();
    };
    const playerName = gameRef?.getLocalPlayerName?.() || gameRef?.player?.customAvatarConfig?.name || 'Aventureiro';
    const isNight = Boolean(gameRef?.dayNightSystem?.getAmbientLight?.()?.alpha >= 0.25);
    const prevTalkCount = this._npcTalkCounts.get(npcData.id) || 0;
    const talkCount = prevTalkCount + 1;
    this._npcTalkCounts.set(npcData.id, talkCount);
    const alreadyMet = Boolean(
      storyManager?.hasMetNpc?.(npcData.id) ||
      progress.completedCount > 0 ||
      prevTalkCount > 0
    );
    const markMetIfNeeded = () => {
      if (storyManager?.markNpcMet?.(npcData.id)) {
        gameRef?.triggerAutoSave?.();
      }
    };
    if (storyManager && typeof storyManager.canInteractWithMaster === 'function' && blocklySystem) {
      const access = storyManager.canInteractWithMaster(npcData.id, blocklySystem, dragonManager);
      if (access && !access.allowed) {
        const reqName = access.requiredMasterName || 'Bambu';
        const reqShort = reqName.split(',')[0];
        const lockedPages = [
          access.reason || `Calma lá! Antes da gente começar, dá uma passada primeiro lá com ${reqShort}.`
        ];

        const lockedChoices = [];
        if (npcData.id === 'npc_chameleon_magician' && callbacks.onOpenShop) {
          lockedChoices.push({
            label: 'Abrir Loja do Cromos',
            action: () => {
              this.closeNPCDialogue();
              callbacks.onOpenShop();
            }
          });
        }
        if (npcData.id === 'npc_alligator_ferryman' && callbacks.onOpenFerry) {
          lockedChoices.push({
            label: 'Ver Baleio',
            action: () => {
              this.closeNPCDialogue();
              callbacks.onOpenFerry();
            }
          });
        }
        lockedChoices.push({
          label: `Vou procurar ${reqShort}`,
          action: () => this.closeNPCDialogue()
        });

        this.startNPCDialogue(speakerMeta, lockedPages, lockedChoices, null, npcData);
        return;
      }
    }

    if (progress.isFinished) {
      // All missions for this NPC are completed
      markMetIfNeeded();
      const reactiveFinishedGreeting = getReactiveMasterGreeting(npcData.id, storyManager, blocklySystem);
      const returningFinished = getReturningNpcGreeting(npcData.id, { playerName, isNight, talkCount });
      const finishedLine = (alreadyMet && (talkCount % 2 === 0 || !reactiveFinishedGreeting))
        ? returningFinished
        : (reactiveFinishedGreeting || returningFinished || fullNpcData.masterDialogue || fullNpcData.greeting || 'Você já dominou tudo que eu tinha pra ensinar por aqui!');
      const pages = [finishedLine];
      addSiblingClue(pages);

      const choices = [];
      if (npcData.id === 'npc_chameleon_magician' && callbacks.onOpenShop) {
        choices.push({
          label: 'Abrir Loja do Cromos',
          action: () => {
            this.closeNPCDialogue();
            callbacks.onOpenShop();
          }
        });
      }
      if (npcData.id === 'npc_alligator_ferryman' && callbacks.onOpenFerry) {
        choices.push({
          label: 'Viajar com a Baleia',
          action: () => {
            this.closeNPCDialogue();
            callbacks.onOpenFerry();
          }
        });
      }
      if (npcData.id === 'npc_rabbit_farmer' && callbacks.onOpenFarmLua) {
        choices.push({
          label: 'Programar Horta (Lua)',
          action: () => {
            this.closeNPCDialogue();
            callbacks.onOpenFarmLua();
          }
        });
      }
      if (npcData.id === 'npc_owl_professor' && callbacks.onOpenGrimoire) {
        choices.push({
          label: 'Abrir Grimório Lua',
          action: () => {
            this.closeNPCDialogue();
            callbacks.onOpenGrimoire();
          }
        });
      }
      if (callbacks.onOpenCrafting) {
        choices.push({
          label: 'Abrir Bancada de Criação',
          action: () => callbacks.onOpenCrafting()
        });
      }
      if (callbacks.onOpenLesson && progress.nextLesson) {
        choices.push({
          label: 'Revisar no Estúdio',
          action: () => callbacks.onOpenLesson(progress.nextLesson.id)
        });
      }
      choices.push({
        label: 'Até logo!',
        action: () => this.closeNPCDialogue()
      });

      this.startNPCDialogue(speakerMeta, pages, choices, null, npcData);
    } else {
      // Active pending mission in the sequence (or secondary NPC greeting)
      const lesson = progress.nextLesson;
      if (!lesson) {
        // Heróis Secundários (char_*) possuem Side Quests narrativas completas dentro do diálogo!
        const sqRes = callbacks.sideQuestResult || null;
        const sqScript = sqRes?.quest?.id ? HERO_SIDE_QUEST_DIALOGUES[sqRes.quest.id] : null;
        const returningHeroLine = getReturningNpcGreeting(npcData.id, { playerName, isNight, talkCount });
        let pages = [
          alreadyMet
            ? returningHeroLine
            : (fullNpcData.greeting || 'Olá, nobre aventureiro! Que bom ver você explorando a Ilha Lua!')
        ];

        if (sqRes && sqRes.found && sqScript) {
          if (sqRes.completed && !sqRes.alreadyClaimed) {
            pages = [...sqScript.complete];
          } else if (sqRes.alreadyClaimed) {
            pages = [(alreadyMet && talkCount % 2 === 0) ? returningHeroLine : sqScript.after];
          } else if (alreadyMet) {
            const reminder = sqScript.reminder || sqScript.intro?.[sqScript.intro.length - 1] || '';
            pages = [reminder ? `${returningHeroLine} ${reminder}` : returningHeroLine];
          } else {
            pages = [...sqScript.intro];
          }
        } else if (sqRes && sqRes.found && !sqRes.alreadyClaimed && sqRes.message) {
          pages = alreadyMet
            ? [`${returningHeroLine} ${sqRes.message}`]
            : [fullNpcData.greeting || 'Olá!', sqRes.message];
        }

        addSiblingClue(pages);
        const celebration = HERO_POST_GAME_GREETINGS[npcData.id];
        if (storyManager?.krekaDefeated && celebration && (!alreadyMet || talkCount === 1)) {
          pages.unshift(celebration);
        }

        markMetIfNeeded();

        // Luna reconhece a bússola do barco que afundou no prólogo (sem spoiler de Kreka)
        if (npcData.id === 'char_cat_witch_f' && storyManager && !storyManager.compassOwnerFound) {
          storyManager.compassOwnerFound = true;
          this.game?.triggerAutoSave?.();
          pages = [
            'E-espera um segundo!! Essa bússola aí com você... ela é minha!! Eu tava olhando o mapa das estrelas no barco bem na hora em que aquela tempestade escura virou tudo!',
            'Que alívio saber que o Barnabé achou ela! Pode ficar com você — meu coração lunar sente que o destino colocou ela nas suas mãos por um motivo!',
            ...pages
          ];
        }

        const choices = [
          ...(npcData.id === 'npc_chameleon_magician' && callbacks.onOpenShop ? [{
            label: 'Abrir Loja do Cromos',
            action: () => {
              this.closeNPCDialogue();
              callbacks.onOpenShop();
            }
          }] : []),
          ...(String(npcData.id || '').startsWith('char_') && callbacks.onChallengeBattle ? [{
            label: 'Desafiar para Batalha',
            action: () => {
              this.closeNPCDialogue();
              callbacks.onChallengeBattle(npcData);
            }
          }] : []),
          {
            label: 'Até mais!',
            action: () => this.closeNPCDialogue()
          }
        ];
        this.startNPCDialogue(speakerMeta, pages, choices, null, npcData);
        return;
      }

      const reactiveGreeting = getReactiveMasterGreeting(npcData.id, storyManager, blocklySystem);
      const lessonPitch = getMasterLessonPitch(lesson.id, lesson.description);
      const hasSeenPitch = this._seenLessonPitches.has(lesson.id);
      let pages;

      if (!alreadyMet) {
        pages = [
          reactiveGreeting || fullNpcData.greeting || npcData.greeting || 'Oi! Que bom ver você por aqui.',
          lessonPitch
        ];
        this._seenLessonPitches.add(lesson.id);
      } else if (!hasSeenPitch) {
        const returningIntro = getReturningNpcGreeting(npcData.id, { playerName, isNight, talkCount });
        pages = [returningIntro, lessonPitch];
        this._seenLessonPitches.add(lesson.id);
      } else {
        // Já conhece o Mestre e já ouviu o enunciado dessa missão: 1 página curta e direta aos botões!
        const missionLabel = lesson.unlockedAssetName || 'o desafio';
        pages = [
          getReturningNpcGreeting(npcData.id, { playerName, isNight, missionLabel, talkCount })
        ];
      }
      addSiblingClue(pages);
      markMetIfNeeded();

      const choices = [
        ...(npcData.id === 'npc_chameleon_magician' && callbacks.onOpenShop ? [{
          label: 'Abrir Loja do Cromos',
          action: () => {
            this.closeNPCDialogue();
            callbacks.onOpenShop();
          }
        }] : []),
        ...(npcData.id === 'npc_alligator_ferryman' && callbacks.onOpenFerry ? [{
          label: 'Viajar com a Baleia',
          action: () => {
            this.closeNPCDialogue();
            callbacks.onOpenFerry();
          }
        }] : []),
        ...(npcData.id === 'npc_rabbit_farmer' && callbacks.onOpenFarmLua ? [{
          label: 'Programar Horta (Lua)',
          action: () => {
            this.closeNPCDialogue();
            callbacks.onOpenFarmLua();
          }
        }] : []),
        ...(npcData.id === 'npc_owl_professor' && callbacks.onOpenGrimoire ? [{
          label: 'Abrir Grimório Lua',
          action: () => {
            this.closeNPCDialogue();
            callbacks.onOpenGrimoire();
          }
        }] : []),
        {
          label: `Aceitar: ${lesson.unlockedAssetName}`,
          action: () => {
            if (callbacks.onOpenLesson) {
              callbacks.onOpenLesson(lesson.id);
            }
          }
        },
        {
          label: 'Pedir uma dica',
          action: () => {
            const hintPages = [
              `O segredo aqui é ${lesson.concept}. Encaixe os blocos na ordem certa na mesa e manda rodar pra testar!`
            ];
            this.startNPCDialogue(speakerMeta, hintPages, [
              {
                label: `Iniciar: ${lesson.unlockedAssetName}`,
                action: () => {
                  if (callbacks.onOpenLesson) {
                    callbacks.onOpenLesson(lesson.id);
                  }
                }
              },
              {
                label: 'Entendido!',
                action: () => this.closeNPCDialogue()
              }
            ], null, npcData);
          }
        },
        {
          label: 'Agora não',
          action: () => this.closeNPCDialogue()
        }
      ];

      this.startNPCDialogue(speakerMeta, pages, choices, null, npcData);
    }
  }

  // Open conversation with a wild / placed Dragon entity
  openDragonConversation(dragonData, dragonManager, callbacks = {}) {
    if (!dragonData) return;
    this.activeNpc = {
      ...dragonData,
      worldX: dragonData.worldX ?? (dragonData.tx ? dragonData.tx * 64 : 0),
      worldY: dragonData.worldY ?? (dragonData.ty ? dragonData.ty * 64 : 0)
    };

    const level = dragonData.level || 1;
    const speakerMeta = {
      name: `${dragonData.name}`,
      pitch: 620
    };

    const isPartyMember = dragonManager?.dragonParty?.some(d => d.id === dragonData.id);

    const pages = [
      `${dragonData.name} olha para você com curiosidade...`,
      `${dragonData.desc || 'Um dragão sereno que habita os cantos escondidos da Ilha Lua.'}`
    ];

    const choices = [];

    if (!isPartyMember && dragonManager) {
      choices.push({
        label: `Adicionar à Bolsa de Dragões (Nível ${level})`,
        action: () => {
          const res = dragonManager.recruitWildDragon ? dragonManager.recruitWildDragon(dragonData, level) : null;
          if (res && res.success) {
            soundFX.playFanfare();
          } else {
            soundFX.playPop(1.1);
          }
          if (callbacks.onRecruit) callbacks.onRecruit(dragonData, res);
          this.closeNPCDialogue();
        }
      });
    }

    choices.push({
      label: 'Fechar',
      action: () => this.closeNPCDialogue()
    });

    this.startNPCDialogue(speakerMeta, pages, choices, null, dragonData);
  }
}

export default DialogueAndChatSystem;

