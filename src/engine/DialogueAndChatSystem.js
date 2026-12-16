// Animal Crossing Style Dialogue & In-Game Chat Bubble Queue System (Max 2 Bubbles Stack)
import { VILLAGE_NPCS, getNPCData } from './CharacterRegistry.js';
import { ModularAvatarRenderer } from './animation/ModularAvatarRenderer.js';
import { getTalkingMouthForCharacter, withTalkingMouth } from './animation/NPCAppearanceGenerator.js';
import { getReactiveMasterGreeting, HERO_POST_GAME_GREETINGS, HERO_SIDE_QUEST_DIALOGUES } from './StoryNarrativeScript.js';
import { soundFX } from './SoundFX.js';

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
    this.audioContext = null;
    this.cameraRef = null;
    this.activeNpc = null;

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

    const newBubble = {
      id: `bubble_${now}_${Math.random().toString(36).substr(2, 5)}`,
      text: (text || '').trim(),
      createdAt: now,
      expiresAt: now + this.bubbleDurationMs,
      worldPos: worldPos ? { ...worldPos } : { x: 0, y: 0 }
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

  // Render floating speech bubbles in screen space directly above characters (Animal Island UI Style)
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
        const stackOffset = (bubbleCount - 1 - index) * 42; // 42px per stack level
        let bubbleY = screenPos.y - 84 - stackOffset;
        let bubbleX = screenPos.x;

        // Measure text first so we can check inventory intersection accurately
        ctx.save();
        ctx.font = '800 13px "Nunito", "Outfit", sans-serif';
        const metrics = ctx.measureText(bubble.text);
        const paddingX = 16;
        const boxWidth = Math.max(56, metrics.width + paddingX * 2);
        const boxHeight = 32;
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
        const radius = 16;

        // 1. Draw Animal Island soft warm drop shadow
        ctx.shadowColor = 'rgba(80, 55, 30, 0.24)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 3;

        // 2. Main Bubble Body - Warm Parchment Fill (#fdfbf7)
        ctx.fillStyle = '#fdfbf7';
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, boxWidth, boxHeight, radius);
        ctx.fill();

        // 3. Pointer tail on bottom-most bubble
        if (index === bubbleCount - 1) {
          ctx.beginPath();
          ctx.moveTo(-7, boxHeight / 2 - 1);
          ctx.lineTo(0, boxHeight / 2 + 9);
          ctx.lineTo(7, boxHeight / 2 - 1);
          ctx.closePath();
          ctx.fill();
        }

        // 4. Animal Island Warm Wood Outline (#7a583e)
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = '#7a583e';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, boxWidth, boxHeight, radius);
        ctx.stroke();

        if (index === bubbleCount - 1) {
          ctx.beginPath();
          ctx.moveTo(-7, boxHeight / 2);
          ctx.lineTo(0, boxHeight / 2 + 9);
          ctx.lineTo(7, boxHeight / 2);
          ctx.stroke();

          // Patch seam between bubble and tail
          ctx.fillStyle = '#fdfbf7';
          ctx.fillRect(-6, boxHeight / 2 - 2, 12, 3);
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
    clearInterval(this.typewriterTimer);

    this.typewriterTimer = setInterval(() => {
      if (this.typewriterIndex < this.activeDialogue.fullText.length) {
        const nextChar = this.activeDialogue.fullText[this.typewriterIndex];
        this.activeDialogue.displayedText += nextChar;
        textEl.innerText = this.activeDialogue.displayedText;
        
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
      continueBtn.className = 'ac-choice-btn';
      continueBtn.innerText = 'Entendido!';
      continueBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.closeNPCDialogue();
        if (onComplete) onComplete(null);
      });
      container.appendChild(continueBtn);
      return;
    }

    choices.forEach(choice => {
      const btn = document.createElement('button');
      btn.className = 'ac-choice-btn';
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
    if (storyManager && typeof storyManager.canInteractWithMaster === 'function' && blocklySystem) {
      const access = storyManager.canInteractWithMaster(npcData.id, blocklySystem, dragonManager);
      if (access && !access.allowed) {
        const reqName = access.requiredMasterName || 'Bambu, o Engenheiro';
        const lockedPages = [
          access.reason || `Ainda não estamos prontos para trabalhar juntos! Procure primeiro ${reqName}.`,
          `[Próximo Passo Recomendado: ${reqName}]\nSiga a seta guia na tela para concluir essa etapa e liberar novos desafios!`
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
          label: `Entendido! Vou procurar ${reqName.split(',')[0]}`,
          action: () => this.closeNPCDialogue()
        });

        this.startNPCDialogue(speakerMeta, lockedPages, lockedChoices, null, npcData);
        return;
      }
    }

    if (progress.isFinished) {
      // All missions for this NPC are completed
      const reactiveFinishedGreeting = getReactiveMasterGreeting(npcData.id, storyManager, blocklySystem);
      const pages = [
        reactiveFinishedGreeting || `Parabéns, grande arquiteto! Você completou todos os meus ${progress.totalCount} desafios de código na Ilha Lua!`,
        `Todas as minhas receitas de mobília, ferramentas e estruturas estão permanentemente liberadas na sua Bancada de Criação DIY!`,
        `Fique à vontade para explorar a ilha ou revisar seus desafios favoritos no Estúdio de Códigos a qualquer hora!`
      ];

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
        let pages = [
          fullNpcData.greeting || 'Olá, nobre aventureiro! Que bom ver você explorando a Ilha Lua!'
        ];

        if (sqRes && sqRes.found && sqScript) {
          if (sqRes.completed && !sqRes.alreadyClaimed) {
            pages = [...sqScript.complete];
          } else if (sqRes.alreadyClaimed) {
            pages = [sqScript.after];
          } else {
            pages = [...sqScript.intro];
          }
        } else if (sqRes && sqRes.found && !sqRes.alreadyClaimed && sqRes.message) {
          pages = [fullNpcData.greeting || 'Olá!', sqRes.message];
        }

        const celebration = HERO_POST_GAME_GREETINGS[npcData.id];
        if (storyManager?.krekaDefeated && celebration) pages.unshift(celebration);

        // Luna reconhece a bússola de latão do barco que afundou no prólogo!
        if (npcData.id === 'char_cat_witch_f' && storyManager && !storyManager.compassOwnerFound) {
          storyManager.compassOwnerFound = true;
          this.game?.triggerAutoSave?.();
          pages = [
            'Espere um segundo… essa bússola de latão ao lado da sua mochila! Ela é minha! Eu estava estudando o mapa estelar com ela no barco antes de a tempestade de Kreka afundar tudo!',
            'Fico tão feliz que o Barnabé a tenha encontrado nos destroços! Pode ficar com ela — a agulha encantada escolheu guiar você até encerrar o Eclipse!',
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
      const pages = [
        reactiveGreeting || npcData.greeting || 'Olá, nobre aventureiro! Que bom ver você por aqui!',
        `[Missão ${progress.completedCount + 1} de ${progress.totalCount}: ${lesson.title}]\n\n${lesson.description}`,
        `Recompensa ao Concluir: ${lesson.unlockedAssetName}\nBônus de Criação: +${lesson.rewardXP} XP e +${lesson.rewardGold} Moedas da Ilha!`
      ];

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
          label: 'Pedir Dica do Mentor',
          action: () => {
            const hintPages = [
              `Dica de ${lesson.concept}:`,
              `Arraste as peças na Mesa de Montagem para construir o script correto. Depois clique em "Executar & Fabricar"!`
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
      `Você encontrou ${dragonData.name} (Nível ${level})!`,
      `Elemento: ${dragonData.element || 'Místico'}\nHabilidade: ${dragonData.fieldMove || 'Voo Mágico'}\n\n${dragonData.desc || 'Um nobre dragão companheiro que habita os recantos da Ilha Lua.'}`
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

