import { ring, vertices } from './KrekaRing.js';
// High-fantasy RPG Circular & Expanded Minimap Engine (Real Asset Colors & Clean Animal Island UI)

export class Minimap {
  constructor(tileMap, assetLoader, player, camera) {
    this.tileMap = tileMap;
    this.assetLoader = assetLoader;
    this.player = player;
    this.camera = camera;

    // DOM Elements
    this.container = document.getElementById('minimap-hud');
    this.canvas = document.getElementById('minimap-canvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;

    this.expandedModal = document.getElementById('expanded-map-modal');
    this.expandedCanvas = document.getElementById('expanded-map-canvas');
    this.expandedCtx = this.expandedCanvas ? this.expandedCanvas.getContext('2d') : null;

    // State
    this.isExpanded = false;
    this.isUnlocked = () => true;
    this.MIN_EXPANDED_ZOOM = 1.0; // Zoom out máximo: mostra todas as 4 ilhas por completo
    this.MAX_EXPANDED_ZOOM = 6.0;
    this.expandedZoom = 1.0;
    this.expandedPan = { x: 0, y: 0 };
    this.showMapLabels = true;
    this.isPanningExpanded = false;
    this.panStart = { x: 0, y: 0 };

    // Dynamic tile color cache for real sampled colors
    this.tileColorCache = new Map();

    // Default base fallback palette
    this.tileColorMap = {
      'magma-animated': '#ea580c',
      'magma-stylized': '#ea580c',
      'water-wind-waker': '#0284c7',
      'water-animated': '#2563eb',
      'grass': '#5d9948',
      'grass-detail-1': '#68ab52',
      'grass-detail-2': '#4e853c',
      'stump': '#78350f',
      'bush-green': '#2d6a4f',
      'bush-red': '#991b1b',
      'bush-blue': '#1e40af',
      'bush-white': '#e2e8f0',
      'rock-1': '#64748b',
      'rock-2': '#94a3b8',
      'mushroom-1': '#dc2626',
      'mushroom-2': '#854d0e',
      'mushroom-3': '#b45309',
      'flower-blue': '#38bdf8',
      'flower-red': '#f43f5e',
      'flower-white': '#f8fafc',
      'flower-small-1': '#60a5fa',
      'flower-small-2': '#facc15',
      'house-1': '#b91c1c',
      'house-2': '#9a3412',
      'crate': '#92400e',
      'sign': '#a16207',
      'haybale': '#eab308',
      'tree-1': '#1b4332',
      'tree-2': '#2d6a4f',
      'cabbage': '#4ade80',
      'corn': '#fde047',
      'pumpkin': '#f97316',
      'tomato': '#ef4444',
      'turnip': '#c084fc',
      'wheat': '#facc15',
      'invisible-collider': 'rgba(239, 68, 68, 0.4)',
      'invisible-collider-2x2': 'rgba(239, 68, 68, 0.4)',
      'character-npc-villager': '#10b981'
    };

    this.initDOM();
  }

  initDOM() {
    // Setup Canvas Sizes
    if (this.canvas) {
      this.canvas.width = 180;
      this.canvas.height = 180;
    }
    if (this.expandedCanvas) {
      this.expandedCanvas.width = 640;
      this.expandedCanvas.height = 640;
    }

    // Toggle Expand Buttons
    const btnExpand = document.getElementById('btn-minimap-expand');
    const btnCloseExpanded = document.getElementById('btn-close-expanded-map');
    const btnToggleLabels = document.getElementById('btn-toggle-map-labels');
    const btnZoomIn = document.getElementById('btn-map-zoom-in');
    const btnZoomOut = document.getElementById('btn-map-zoom-out');
    const btnZoomReset = document.getElementById('btn-map-zoom-reset');

    btnExpand?.addEventListener('click', () => this.toggleExpand());
    btnCloseExpanded?.addEventListener('click', () => this.setExpanded(false));
    btnToggleLabels?.addEventListener('click', () => {
      this.showMapLabels = !this.showMapLabels;
      btnToggleLabels.classList.toggle('active', this.showMapLabels);
      btnToggleLabels.setAttribute('aria-pressed', this.showMapLabels ? 'true' : 'false');
      const iconOn = btnToggleLabels.querySelector('.icon-labels-on');
      const iconOff = btnToggleLabels.querySelector('.icon-labels-off');
      if (iconOn) iconOn.style.display = this.showMapLabels ? '' : 'none';
      if (iconOff) iconOff.style.display = this.showMapLabels ? 'none' : '';
    });

    btnZoomIn?.addEventListener('click', () => {
      this.setExpandedZoom(this.expandedZoom + 0.35);
    });
    btnZoomOut?.addEventListener('click', () => {
      this.setExpandedZoom(this.expandedZoom - 0.35);
    });
    btnZoomReset?.addEventListener('click', () => {
      this.setExpandedZoom(this.MIN_EXPANDED_ZOOM);
      this.expandedPan = { x: 0, y: 0 };
    });

    // Panning & Clicking in Expanded Map
    if (this.expandedCanvas) {
      this.expandedCanvas.addEventListener('mousedown', (e) => {
        if (e.button === 0) {
          this.isPanningExpanded = true;
          this.panStart = { x: e.clientX, y: e.clientY };
        }
      });

      window.addEventListener('mousemove', (e) => {
        if (!this.isPanningExpanded) return;
        const dx = e.clientX - this.panStart.x;
        const dy = e.clientY - this.panStart.y;
        this.expandedPan.x += dx;
        this.expandedPan.y += dy;
        this.panStart = { x: e.clientX, y: e.clientY };
      });

      window.addEventListener('mouseup', () => {
        this.isPanningExpanded = false;
      });

      // Double-click to fast-travel / pan
      this.expandedCanvas.addEventListener('dblclick', (e) => {
        const rect = this.expandedCanvas.getBoundingClientRect();
        const clickX = e.clientX - rect.left - this.expandedCanvas.width / 2 - this.expandedPan.x;
        const clickY = e.clientY - rect.top - this.expandedCanvas.height / 2 - this.expandedPan.y;

        const targetWorldX = (clickX / (this.expandedZoom * 0.2)) + (this.player ? this.player.x : 0);
        const targetWorldY = (clickY / (this.expandedZoom * 0.2)) + (this.player ? this.player.y : 0);

        if (this.player) {
          this.player.x = Math.round(targetWorldX);
          this.player.y = Math.round(targetWorldY);
        }
        if (this.camera) {
          this.camera.x = targetWorldX - this.camera.viewportWidth / 2;
          this.camera.y = targetWorldY - this.camera.viewportHeight / 2;
        }
      });

      // Wheel to zoom expanded map (only when modal is active/open)
      this.expandedCanvas.addEventListener('wheel', (e) => {
        if (!this.isExpanded) return;
        e.preventDefault();
        e.stopPropagation();
        const factor = e.deltaY < 0 ? 1.15 : 0.85;
        this.setExpandedZoom(this.expandedZoom * factor);
      }, { passive: false });

      // Touch pan (1 dedo) e Pinch-to-Zoom (2 dedos) no Mapa Mundi Expandido (iOS Safari + Android)
      let mapTouchPinchDist = 0;
      let mapTouchPinchZoom = 1.0;
      let mapTouchPanLast = null;

      this.expandedCanvas.addEventListener('touchstart', (e) => {
        if (!this.isExpanded) return;
        e.preventDefault();
        if (e.touches.length === 1) {
          mapTouchPinchDist = 0;
          mapTouchPanLast = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        } else if (e.touches.length >= 2) {
          mapTouchPanLast = null;
          mapTouchPinchDist = Math.hypot(
            e.touches[1].clientX - e.touches[0].clientX,
            e.touches[1].clientY - e.touches[0].clientY
          );
          mapTouchPinchZoom = this.expandedZoom;
        }
      }, { passive: false });

      this.expandedCanvas.addEventListener('touchmove', (e) => {
        if (!this.isExpanded) return;
        e.preventDefault();
        if (e.touches.length === 1 && mapTouchPanLast) {
          const dx = e.touches[0].clientX - mapTouchPanLast.x;
          const dy = e.touches[0].clientY - mapTouchPanLast.y;
          this.expandedPan.x += dx;
          this.expandedPan.y += dy;
          mapTouchPanLast = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        } else if (e.touches.length >= 2 && mapTouchPinchDist > 8) {
          const dist = Math.hypot(
            e.touches[1].clientX - e.touches[0].clientX,
            e.touches[1].clientY - e.touches[0].clientY
          );
          const ratio = dist / mapTouchPinchDist;
          this.setExpandedZoom(mapTouchPinchZoom * ratio);
        }
      }, { passive: false });

      const endMapTouch = (e) => {
        if (e.touches.length === 1) {
          mapTouchPinchDist = 0;
          mapTouchPanLast = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        } else if (e.touches.length === 0) {
          mapTouchPinchDist = 0;
          mapTouchPanLast = null;
        }
      };
      this.expandedCanvas.addEventListener('touchend', endMapTouch, { passive: true });
      this.expandedCanvas.addEventListener('touchcancel', endMapTouch, { passive: true });
    }

    // Keyboard shortcut 'M'
    window.addEventListener('keydown', (e) => {
      if (!e) return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable)) return;
      if (e.key === 'm' || e.key === 'M') {
        if (typeof this.isUnlocked === 'function' && !this.isUnlocked()) return;
        this.toggleExpand();
      } else if (e.key === 'Escape' && this.isExpanded) {
        this.setExpanded(false);
      }
    });

    window.addEventListener('resize', () => {
      if (this.isExpanded) {
        this.syncExpandedCanvasSize();
      }
    }, { passive: true });
  }

  syncExpandedCanvasSize() {
    if (!this.expandedCanvas) return;
    const container = this.expandedCanvas.parentElement;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width || 640));
    const h = Math.max(180, Math.round(rect.height || 640));
    if (this.expandedCanvas.width !== w || this.expandedCanvas.height !== h) {
      this.expandedCanvas.width = w;
      this.expandedCanvas.height = h;
    }
  }

  setExpandedZoom(nextZoom) {
    const clamped = Math.max(this.MIN_EXPANDED_ZOOM, Math.min(this.MAX_EXPANDED_ZOOM, nextZoom));
    this.expandedZoom = clamped;
    if (clamped <= this.MIN_EXPANDED_ZOOM + 0.01) {
      // No limite mínimo de zoom out, mantém o arquipélago completo centralizado
      this.expandedPan = { x: 0, y: 0 };
    }
  }

  toggleExpand() {
    this.setExpanded(!this.isExpanded);
  }

  setExpanded(expanded) {
    if (expanded && typeof this.isUnlocked === 'function' && !this.isUnlocked()) {
      return;
    }
    if (expanded && typeof window !== 'undefined' && window.app?.isAnyModalOpen?.()) {
      return;
    }
    this.isExpanded = expanded;
    document.body?.classList.toggle('expanded-map-open', Boolean(this.isExpanded));
    const skillBar = document.getElementById('dragon-skill-bar');
    const quickHud = document.getElementById('quick-actions-hud');
    const dragonQuickHud = document.getElementById('dragon-quick-hud');

    if (this.expandedModal) {
      if (this.isExpanded) {
        this.expandedModal.classList.add('active');
        this.expandedZoom = Math.max(this.MIN_EXPANDED_ZOOM, this.expandedZoom || 1.0);
        this.expandedPan = { x: 0, y: 0 };
        requestAnimationFrame(() => this.syncExpandedCanvasSize());
        if (skillBar) skillBar.style.display = 'none';
        if (quickHud) quickHud.style.display = 'none';
        if (dragonQuickHud) dragonQuickHud.style.display = 'none';
      } else {
        this.expandedModal.classList.remove('active');
        if (quickHud) quickHud.style.display = 'flex';
        if (window.game?.updateDragonSkillBar) {
          window.game.updateDragonSkillBar();
        } else if (skillBar) {
          skillBar.style.display = 'flex';
        }
        if (window.game?.updateDragonQuickHUD) {
          window.game.updateDragonQuickHUD();
        } else if (dragonQuickHud) {
          dragonQuickHud.style.display = 'flex';
        }
      }
    }
  }

  /**
   * Extrai ou calcula a cor real e autêntica de cada asset para renderizar no mapa
   * @param {string} tileId 
   * @param {object} meta 
   * @returns {string} Cor CSS
   */
  getTileColor(tileId, meta = null) {
    if (this.tileColorCache.has(tileId)) {
      return this.tileColorCache.get(tileId);
    }

    // Cores específicas por ID ou Categoria
    if (this.tileColorMap[tileId]) {
      this.tileColorCache.set(tileId, this.tileColorMap[tileId]);
      return this.tileColorMap[tileId];
    }

    if (!meta && this.assetLoader) {
      meta = this.assetLoader.getTileMetadata(tileId);
    }

    let color = '#475569';

    if (tileId.includes('water') || tileId.includes('ocean') || tileId.includes('sea') || meta?.category === 'Water') {
      color = '#0284c7'; // Azul vibrante da água
    } else if (tileId.startsWith('dirt-') || tileId.startsWith('sprite_001-') || tileId.startsWith('dirt-edge-') || tileId.includes('sand') || tileId.includes('path') || tileId.includes('soil')) {
      color = '#c68a4c'; // Areia e caminho de terra real
    } else if (tileId.startsWith('flower-') || tileId.includes('rose') || tileId.includes('tulip')) {
      color = '#f43f5e'; // Flor vibrante
    } else if (tileId.startsWith('seedbag-')) {
      color = '#d97706';
    } else if (tileId.startsWith('tree-') || tileId.includes('pine') || tileId.includes('oak')) {
      color = '#1b4332'; // Copa da árvore verde musgo profundo
    } else if (tileId.startsWith('bush-') || tileId.includes('foliage')) {
      color = '#2d6a4f'; // Arbustos vivos
    } else if (tileId.startsWith('house-') || tileId.includes('roof') || tileId.includes('building')) {
      color = '#b91c1c'; // Telhados
    } else if (tileId.startsWith('rock-') || tileId.includes('stone') || tileId.includes('cliff')) {
      color = '#64748b'; // Rochas e pedras
    } else if (tileId.startsWith('fence') || tileId.startsWith('stump') || tileId.startsWith('wood')) {
      color = '#78350f'; // Madeira
    } else if (tileId.includes('grass')) {
      color = '#5d9948'; // Grama viva
    }

    // Se temos imagem carregada, tentamos amostrar a cor média real
    if (meta && meta.src && this.assetLoader) {
      const img = this.assetLoader.getImage(meta.src);
      if (img && img.complete && img.naturalWidth > 0) {
        try {
          const sampleCanvas = document.createElement('canvas');
          sampleCanvas.width = 1;
          sampleCanvas.height = 1;
          const sctx = sampleCanvas.getContext('2d');
          sctx.drawImage(img, 0, 0, 1, 1);
          const p = sctx.getImageData(0, 0, 1, 1).data;
          if (p[3] > 60) {
            color = `rgb(${p[0]}, ${p[1]}, ${p[2]})`;
          }
        } catch {
          // Fallback para mapeamento heurístico se houver restrição de segurança
        }
      }
    }

    this.tileColorCache.set(tileId, color);
    return color;
  }

  render(isEditor = false, performanceController = null) {
    const unlocked = isEditor || typeof this.isUnlocked !== 'function' || Boolean(this.isUnlocked());
    if (this.container) {
      this.container.style.display = (isEditor || !unlocked) ? 'none' : 'block';
    }

    if (!unlocked) {
      if (this.isExpanded) this.setExpanded(false);
      return;
    }

    if (isEditor) {
      // In Editor Mode, compact minimap is hidden to not obstruct toolbars
      if (this.isExpanded && this.expandedCtx && this.expandedCanvas) {
        this.renderMinimapView(
          this.expandedCtx,
          this.expandedCanvas.width,
          this.expandedCanvas.height,
          0.2 * this.expandedZoom,
          isEditor,
          true
        );
      }
      return;
    }

    const now = performance.now();
    // Performance Throttling: If compact minimap doesn't need a redraw this frame, skip rendering
    if (performanceController && !this.isExpanded) {
      if (!performanceController.shouldRenderMinimap(now)) {
        return;
      }
    }

    // 1. Render Compact Circular Minimap
    if (this.ctx && this.canvas) {
      this.renderMinimapView(this.ctx, this.canvas.width, this.canvas.height, 0.12, isEditor, false);
    }

    // 2. Render Expanded Tactical Map if Open
    if (this.isExpanded && this.expandedCtx && this.expandedCanvas) {
      this.renderMinimapView(
        this.expandedCtx,
        this.expandedCanvas.width,
        this.expandedCanvas.height,
        0.2 * this.expandedZoom,
        isEditor,
        true
      );
    }
  }

  renderMinimapView(ctx, width, height, scale, isEditor, isExpandedMode) {
    ctx.save();
    ctx.clearRect(0, 0, width, height);

    const centerX = width / 2;
    const centerY = height / 2;

    // In expanded mode apply user pan offset
    const panOffsetX = isExpandedMode ? this.expandedPan.x : 0;
    const panOffsetY = isExpandedMode ? this.expandedPan.y : 0;

    const tileSize = this.tileMap.tileSize || 64;

    // Determine focus center point & scale:
    // - Mapa Mundi expandido: enquadra automaticamente o arquipélago completo (todas as 4 ilhas)
    // - Minimapa compacto: acompanha o jogador com o mesmo visual cartográfico limpo
    let focusX = this.player ? this.player.x + 32 : 0;
    let focusY = this.player ? this.player.y + 32 : 0;
    let effScale = scale;

    if (isExpandedMode) {
      const worldMinTx = -114;
      const worldMaxTx = 184;
      const worldMinTy = Math.floor(ring.y - ring.ry - 3);
      const worldMaxTy = 124;
      const worldW = (worldMaxTx - worldMinTx) * tileSize;
      const worldH = (worldMaxTy - worldMinTy) * tileSize;
      focusX = ((worldMinTx + worldMaxTx) * 0.5) * tileSize;
      focusY = ((worldMinTy + worldMaxTy) * 0.5) * tileSize;
      const fitScale = Math.min((width * 0.92) / worldW, (height * 0.90) / worldH);
      effScale = fitScale * (this.expandedZoom || 1.0);
    } else if (isEditor && this.camera) {
      focusX = this.camera.x + (this.camera.viewportWidth / this.camera.zoom) / 2;
      focusY = this.camera.y + (this.camera.viewportHeight / this.camera.zoom) / 2;
    }

    // Mesmo fundo cartográfico Zelda (oceano náutico calmo) no minimapa compacto e no Mapa Mundi
    ctx.fillStyle = '#2d6a80';
    ctx.fillRect(0, 0, width, height);

    // World to minimap screen transform
    ctx.translate(centerX + panOffsetX, centerY + panOffsetY);

    const scaledTileSize = Math.max(1, tileSize * effScale);

    // Grade náutica sutil estilo mapa cartográfico Zelda
    if (isExpandedMode) {
      const gridStepPx = tileSize * 20 * effScale;
      if (gridStepPx >= 18) {
        ctx.save();
        ctx.strokeStyle = 'rgba(253, 251, 247, 0.08)';
        ctx.lineWidth = 1;
        const startGx = Math.floor((-width - panOffsetX) / gridStepPx) * gridStepPx;
        const endGx = width - panOffsetX;
        const startGy = Math.floor((-height - panOffsetY) / gridStepPx) * gridStepPx;
        const endGy = height - panOffsetY;
        ctx.beginPath();
        for (let gx = startGx; gx <= endGx; gx += gridStepPx) {
          ctx.moveTo(gx, startGy);
          ctx.lineTo(gx, endGy);
        }
        for (let gy = startGy; gy <= endGy; gy += gridStepPx) {
          ctx.moveTo(startGx, gy);
          ctx.lineTo(endGx, gy);
        }
        ctx.stroke();
        ctx.restore();
      }
    }

    // Calculate visible tile range
    const halfWWorld = ((width / 2) + Math.abs(panOffsetX)) / effScale + tileSize * 4;
    const halfHWorld = ((height / 2) + Math.abs(panOffsetY)) / effScale + tileSize * 4;
    const minTileX = Math.floor((focusX - halfWWorld) / tileSize);
    const maxTileX = Math.ceil((focusX + halfWWorld) / tileSize);
    const minTileY = Math.floor((focusY - halfHWorld) / tileSize);
    const maxTileY = Math.ceil((focusY + halfHWorld) / tileSize);

    // Ambos (minimapa compacto e Mapa Mundi expandido) usam o visual cartográfico limpo (ground + solid)
    const order = ['ground', 'solid'];
    for (const layerName of order) {
      this.renderTileLayer(ctx, layerName, focusX, focusY, effScale, minTileX, maxTileX, minTileY, maxTileY, isEditor, true);
    }

    // Keep local alias for downstream marker drawing
    scale = effScale;

    if (!isEditor) {
      ctx.save();
      ctx.beginPath();
      for (const [dx,dy] of vertices) {
        ctx.lineTo(((ring.x+dx*ring.rx)*tileSize-focusX)*scale,
                   ((ring.y+dy*ring.ry)*tileSize-focusY)*scale);
      }
      ctx.closePath();
      ctx.fillStyle = '#372453aa';
      ctx.strokeStyle = '#efbcff';
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Render Spawn Point Marker (apenas no Modo Editor)
    if (isEditor && this.tileMap.spawnPoint) {
      const sp = this.tileMap.spawnPoint;
      const sx = (sp.x - focusX) * scale;
      const sy = (sp.y - focusY) * scale;
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(sx + scaledTileSize / 2, sy + scaledTileSize / 2, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Render Camera Viewport Rectangle (apenas no Modo Editor)
    if (this.camera && isEditor) {
      const camWorldX = this.camera.x;
      const camWorldY = this.camera.y;
      const camWorldW = this.camera.viewportWidth / this.camera.zoom;
      const camWorldH = this.camera.viewportHeight / this.camera.zoom;

      const camMinimapX = (camWorldX - focusX) * scale;
      const camMinimapY = (camWorldY - focusY) * scale;
      const camMinimapW = camWorldW * scale;
      const camMinimapH = camWorldH * scale;

      ctx.strokeStyle = isEditor ? 'rgba(59, 130, 246, 0.85)' : 'rgba(245, 158, 11, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(camMinimapX, camMinimapY, camMinimapW, camMinimapH);
      ctx.fillStyle = isEditor ? 'rgba(59, 130, 246, 0.1)' : 'rgba(245, 158, 11, 0.04)';
      ctx.fillRect(camMinimapX, camMinimapY, camMinimapW, camMinimapH);
    }

    // Render Player Compass / Position Indicator
    if (this.player) {
      const px = (this.player.x + 32 - focusX) * scale;
      const py = (this.player.y + 32 - focusY) * scale;

      ctx.save();
      ctx.translate(px, py);

      // Player glowing pulse circle
      ctx.fillStyle = 'rgba(245, 158, 11, 0.4)';
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;

      // Rotate arrow towards player direction
      const angle = this.getDirectionAngle(this.player.direction);
      ctx.rotate(angle);

      // Directional Arrow Chevron
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(6, 6);
      ctx.lineTo(0, 3);
      ctx.lineTo(-6, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    if (isExpandedMode) {
      const ts = this.tileMap?.tileSize || 64;

      // 1. Nomes das 4 Ilhas estilo Mapa de Zelda (Cartografia Animal Island UI)
      const ISLAND_TITLES = [
        { name: 'ILHA LUA', tx: 36, ty: -6 },
        { name: 'ILHA GLACIAL', tx: 28, ty: 78 },
        { name: 'ILHA VULCÂNICA', tx: -72, ty: -6 },
        { name: 'ILHA TEMPESTUOSA', tx: 132, ty: -6 }
      ];

      const LANDMARKS = [
        { name: 'Monte Lunar & Altar', tx: 39, ty: -42 },
        { name: 'Praça & Empório', tx: 28, ty: 2 },
        { name: 'Cais do Barnabé', tx: 52, ty: 0 },
        { name: 'Caverna Glacial', tx: 24, ty: 72 },
        { name: 'Santuário de Glacius', tx: 30, ty: 102 },
        { name: 'Caldeira de Ignis', tx: -78, ty: -24 },
        { name: 'Caverna Vulcânica', tx: -68, ty: 8 },
        { name: 'Farol da Tempestade', tx: 146, ty: -18 },
        { name: 'Pilares Condutivos', tx: 126, ty: 4 }
      ];

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const isOnScreen = (mx, my, marginX = 140, marginY = 44) => {
        const sx = centerX + panOffsetX + mx;
        const sy = centerY + panOffsetY + my;
        return sx >= -marginX && sx <= width + marginX && sy >= -marginY && sy <= height + marginY;
      };

      const drawAnchoredPill = (mx, my, label, { bg = 'rgba(253, 251, 247, 0.94)', border = '#7a583e', text = '#794f27', pin = '#f59e0b', showPin = false } = {}) => {
        if (!isOnScreen(mx, my)) return;
        const tw = ctx.measureText(label).width;
        const padX = 7;
        const pillH = 18;
        const pillY = showPin ? my - 15 : my;

        if (showPin) {
          // Pino exato sobre a coordenada real do local/NPC
          ctx.beginPath();
          ctx.moveTo(mx, pillY + pillH / 2);
          ctx.lineTo(mx, my);
          ctx.strokeStyle = border;
          ctx.lineWidth = 1.6;
          ctx.stroke();

          ctx.fillStyle = pin;
          ctx.strokeStyle = '#fdfbf7';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(mx, my, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        ctx.fillStyle = bg;
        ctx.strokeStyle = border;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(mx - tw / 2 - padX, pillY - pillH / 2, tw + padX * 2, pillH, 9);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = text;
        ctx.fillText(label, mx, pillY + 0.5);
      };

      if (this.showMapLabels) {
        const isZoomedIn = (this.expandedZoom || 1.0) >= 1.35;

        // Títulos das Ilhas (sempre visíveis na área de visão da tela, mesmo com zoom in)
        ctx.font = '900 15px "Nunito", "Outfit", sans-serif';
        for (const isl of ISLAND_TITLES) {
          const mx = (isl.tx * ts - focusX) * scale;
          const my = (isl.ty * ts - focusY) * scale;
          if (!isOnScreen(mx, my, 180, 50)) continue;
          ctx.lineWidth = 5;
          ctx.strokeStyle = 'rgba(74, 46, 22, 0.92)';
          ctx.strokeText(isl.name, mx, my);
          ctx.fillStyle = '#fef3c7';
          ctx.fillText(isl.name, mx, my);
        }

        // Pontos de Interesse (Landmarks) — nunca somem no zoom in; no zoom in exibem pino exato no local
        ctx.font = '800 11px "Nunito", "Outfit", sans-serif';
        for (const lm of LANDMARKS) {
          const mx = ((lm.tx + 0.5) * ts - focusX) * scale;
          const my = ((lm.ty + 0.5) * ts - focusY) * scale;
          drawAnchoredPill(mx, my, lm.name, {
            bg: 'rgba(253, 251, 247, 0.94)',
            border: '#7a583e',
            text: '#794f27',
            pin: '#f59e0b',
            showPin: isZoomedIn
          });
        }

        // NPCs reais do mundo: no zoom in, mostra pílula ancorada exatamente onde o NPC está
        const npcEntities = (typeof window !== 'undefined') ? window.game?.npcManager?.entities : null;
        if (isZoomedIn && npcEntities && npcEntities.size > 0) {
          ctx.font = '800 10.5px "Nunito", "Outfit", sans-serif';
          for (const npc of npcEntities.values()) {
            if (!npc) continue;
            const rawName = String(npc.name || npc.displayName || '').split(',')[0].trim();
            if (!rawName) continue;
            const mx = ((npc.x + ts * 0.5) - focusX) * scale;
            const my = ((npc.y + ts * 0.5) - focusY) * scale;
            drawAnchoredPill(mx, my, rawName, {
              bg: 'rgba(230, 249, 246, 0.95)',
              border: '#0f8e83',
              text: '#0f8e83',
              pin: '#19c8b9',
              showPin: true
            });
          }
        }
      }

      // Marcador Pulsante do Objetivo Atual (estilo Zelda Quest Pin)
      const smartTarget = (typeof window !== 'undefined')
        ? window.game?.tutorialManager?.resolveSmartObjectiveTarget?.(this.player)
        : null;
      if (smartTarget) {
        const ox = (smartTarget.x - focusX) * scale;
        const oy = (smartTarget.y - focusY) * scale;
        const pulse = (performance.now() * 0.0022) % 1;
        ctx.strokeStyle = `rgba(245, 158, 11, ${(1 - pulse).toFixed(2)})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(ox, oy, 7 + pulse * 14, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#fdfbf7';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ox, oy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();

    // Moldura sutil de pergaminho interno no Mapa Mundi expandido (sem bússola)
    if (isExpandedMode) {
      ctx.save();
      ctx.strokeStyle = 'rgba(253, 251, 247, 0.22)';
      ctx.lineWidth = 3;
      ctx.strokeRect(10, 10, width - 20, height - 20);
      ctx.restore();
    }

    // Feathered circular mask on compact minimap
    if (!isExpandedMode) {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-in';
      const maskGrad = ctx.createRadialGradient(centerX, centerY, width * 0.36, centerX, centerY, width * 0.5);
      maskGrad.addColorStop(0, 'rgba(0, 0, 0, 1)');
      maskGrad.addColorStop(0.75, 'rgba(0, 0, 0, 0.95)');
      maskGrad.addColorStop(0.92, 'rgba(0, 0, 0, 0.45)');
      maskGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = maskGrad;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();

      // Delicate warm gold/cream inner border ring
      ctx.save();
      ctx.strokeStyle = 'rgba(253, 251, 247, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(centerX, centerY, width * 0.45, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  getCartographicColor(tileId = '', layerName = 'ground') {
    const id = String(tileId || '').toLowerCase();
    // Água/oceano fica transparente para fundir perfeitamente com o oceano náutico calmo
    if (id.includes('water') || id.includes('ocean') || id.includes('sea')) return null;

    if (layerName === 'solid') {
      // No Mapa Mundi cartográfico, oculta poluição visual (flores, árvores miúdas, pedrinhas, NPCs)
      if (id.includes('cliff') || id.includes('mountain')) return '#a27f5c';
      if (id.includes('house') || id.includes('cottage') || id.includes('shop') || id.includes('igloo') || id.includes('tent')) return '#c2744e';
      if (id.includes('altar') || id.includes('lighthouse') || id.includes('cave') || id.includes('ferry')) return '#d99b38';
      return null;
    }

    // Terrenos (camada ground): paleta cartográfica harmoniosa por bioma
    if (id.includes('magma') || id.includes('lava')) return '#c96b42';
    if (id.includes('basalt') || id.includes('volcanic')) return '#6e625b';
    if (id.includes('snow') || id.includes('ice') || id.includes('frost') || id.includes('glacial')) return '#d7eaf0';
    if (id.includes('storm') || id.includes('thunder')) return '#787e99';
    if (id.includes('mosaic') || id.includes('stone') || id.includes('stair') || id.includes('bridge')) return '#d4c8ae';
    if (id.includes('dirt') || id.includes('sand') || id.includes('path') || id.includes('coast')) return '#e2cda0';
    if (id.includes('grass')) return '#7cb387';
    return '#96b08c';
  }

  renderTileLayer(ctx, layerName, focusX, focusY, scale, minTileX, maxTileX, minTileY, maxTileY, isEditor, isExpandedMode = false) {
    const layer = this.tileMap.layers[layerName];
    if (!layer || layer.size === 0) return;

    const tileSize = this.tileMap.tileSize;

    for (let ty = minTileY; ty <= maxTileY; ty++) {
      for (let tx = minTileX; tx <= maxTileX; tx++) {
        const cell = layer.get(this.tileMap.getKey(tx, ty));
        if (!cell || cell.isRoot === false) continue;

        const meta = this.assetLoader.getTileMetadata(cell.tileId);
        const gridW = meta?.gridW || 1;
        const gridH = meta?.gridH || 1;
        const worldX = tx * tileSize;
        const worldY = ty * tileSize;
        const widthPx = gridW * tileSize;
        const heightPx = gridH * tileSize;
        const mapX = (worldX - focusX) * scale;
        const mapY = (worldY - focusY) * scale;
        const mapW = widthPx * scale;
        const mapH = heightPx * scale;

        if (isExpandedMode) {
          const cartColor = this.getCartographicColor(cell.tileId, layerName);
          if (!cartColor) continue;
          ctx.fillStyle = cartColor;
          ctx.fillRect(mapX - 0.35, mapY - 0.35, Math.max(1.2, mapW + 0.7), Math.max(1.2, mapH + 0.7));
          continue;
        }
        if (!meta) continue;

        // Skip invisible colliders in non-editor mode
        if (meta.isInvisibleAsset && !isEditor) continue;

        if (cell.tileId && (cell.tileId.startsWith('npc_') || cell.tileId.startsWith('char_') || meta.isNPC)) {
          // NPC indicator dot
          ctx.save();
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(mapX + mapW / 2, mapY + mapH / 2, Math.max(3.5, mapW * 0.4), 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.restore();
          continue;
        }

        const color = this.getTileColor(cell.tileId, meta);
        ctx.fillStyle = color;

        if (layerName === 'solid' && (cell.tileId.startsWith('tree-') || cell.tileId.startsWith('bush-'))) {
          // Foliage circular crowns
          ctx.beginPath();
          ctx.arc(mapX + mapW / 2, mapY + mapH / 2, Math.max(2, mapW / 2), 0, Math.PI * 2);
          ctx.fill();
        } else if (cell.tileId.startsWith('house-')) {
          // Clean solid roof structure block without grid lines
          ctx.fillRect(mapX - 0.25, mapY - 0.25, mapW + 0.5, mapH + 0.5);
        } else {
          ctx.fillRect(mapX - 0.25, mapY - 0.25, Math.max(1, mapW + 0.5), Math.max(1, mapH + 0.5));
        }
      }
    }
  }

  getDirectionAngle(direction) {
    switch (direction) {
      case 'north': return 0;
      case 'north-east': return Math.PI * 0.25;
      case 'east': return Math.PI * 0.5;
      case 'south-east': return Math.PI * 0.75;
      case 'south': return Math.PI;
      case 'south-west': return Math.PI * 1.25;
      case 'west': return Math.PI * 1.5;
      case 'north-west': return Math.PI * 1.75;
      default: return Math.PI;
    }
  }
}
