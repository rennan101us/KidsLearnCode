/**
 * BiomeWeatherController.js - Takuna (Ilha Lua)
 * Gerencia biomas do Overworld Contínuo (Ilha Lua, Glacial, Vulcânica, Tempestade e Mar Aberto),
 * transições suaves de clima/partículas em 60fps (pool fixo), bônus de traje climático e
 * regras de zona de construção (Ilha Lua livre vs. acampamentos pontuais nas ilhas elementais).
 */

export const BIOME_DEFINITIONS = {
  ilha_lua: {
    id: 'ilha_lua',
    name: 'Ilha Lua',
    subtitle: 'Vila Central & Santuário Lunar',
    weather: 'clear',
    tint: { r: 255, g: 255, b: 255, a: 0 },
    requiredOutfit: null,
    buildPolicy: 'full'
  },
  ilha_glacial: {
    id: 'ilha_glacial',
    name: 'Ilha Glacial',
    subtitle: 'Pico dos Icebergs',
    weather: 'snow',
    tint: { r: 165, g: 220, b: 255, a: 0.14 },
    requiredOutfit: 'top_climate_polar',
    buildPolicy: 'camp_only'
  },
  ilha_vulcanica: {
    id: 'ilha_vulcanica',
    name: 'Ilha Vulcânica',
    subtitle: 'Forja de Magma',
    weather: 'embers',
    tint: { r: 255, g: 120, b: 45, a: 0.15 },
    requiredOutfit: 'top_climate_volcanic',
    buildPolicy: 'camp_only'
  },
  ilha_tempestade: {
    id: 'ilha_tempestade',
    name: 'Ilha da Tempestade',
    subtitle: 'Arquipélago dos Trovões',
    weather: 'storm',
    tint: { r: 50, g: 68, b: 130, a: 0.22 },
    requiredOutfit: 'top_climate_storm',
    buildPolicy: 'camp_only'
  },
  mar_aberto: {
    id: 'mar_aberto',
    name: 'Mar do Arquipélago',
    subtitle: 'Águas de Takuna',
    weather: 'clear',
    tint: { r: 255, g: 255, b: 255, a: 0 },
    requiredOutfit: null,
    buildPolicy: 'none'
  }
};

// Itens permitidos em acampamentos pontuais nas ilhas elementais
export const CAMP_ALLOWED_ITEMS = new Set([
  'prop_animated_campfire',
  'prop_tent_adventurer',
  'prop_dragon_incubator',
  'struct_egg_incubator',
  'struct_magma_brazier',
  'struct_lantern_post',
  'training_dummy_straw'
]);

export class BiomeWeatherController {
  constructor(options = {}) {
    this.currentBiomeId = 'ilha_lua';
    this.targetBiomeId = 'ilha_lua';
    this.onBiomeChange = options.onBiomeChange || null;

    // Retângulos de bioma alinhados ao Overworld Contínuo das 4 ilhas (~40 tiles de mar aberto)
    this.zoneBounds = options.zoneBounds || {
      ilha_glacial: { minTx: 6, maxTx: 62, minTy: 45, maxTy: 98 },
      ilha_vulcanica: { minTx: -86, maxTx: -26, minTy: -30, maxTy: 24 },
      ilha_tempestade: { minTx: 92, maxTx: 154, minTy: -30, maxTy: 24 }
    };

    // Interpolação suave de tintura e intensidade (evita corte brusco ao voar entre ilhas)
    this.currentTint = { r: 255, g: 255, b: 255, a: 0 };
    this.weatherIntensity = 0;
    this.lightningFlash = 0;
    this.lightningTimer = 3.5;

    // Pool fixo de partículas (sem alocações por frame -> 60fps estável)
    this.maxParticles = 90;
    this.activeParticleCount = this.maxParticles;
    this.particles = Array.from({ length: this.maxParticles }, () => ({
      x: Math.random() * 1400,
      y: Math.random() * 900,
      vx: 0,
      vy: 0,
      size: 2,
      alpha: 0.7,
      phase: Math.random() * Math.PI * 2
    }));

    // Rastreamento da câmera para paralaxe suave e limitada (sem custo de mundo)
    this.lastCameraX = null;
    this.lastCameraY = null;
    this.parallaxFactor = 0.35;
    this.maxParallaxSpeed = 180; // px/s máximo de influência da câmera
    this.initializedViewport = false;

    this.biomeCheckCooldown = 0;
  }

  detectBiomeFromTileId(tileId = '') {
    if (!tileId || typeof tileId !== 'string') return null;
    const id = tileId.toLowerCase();
    if (id.includes('snow') || id.includes('ice') || id.includes('frost')) return 'ilha_glacial';
    if (id.includes('basalt') || id.includes('magma') || id.includes('volcanic') || id.includes('lava')) return 'ilha_vulcanica';
    if (id.includes('storm') || id.includes('thunder')) return 'ilha_tempestade';
    return null;
  }

  getBiomeAt(worldX, worldY, tileMap = null) {
    const tileSize = tileMap?.tileSize || 64;
    const tx = Math.floor(worldX / tileSize);
    const ty = Math.floor(worldY / tileSize);

    // 1. Detecção prioritária pelos tiles reais pintados no mapa (funciona em qualquer lugar editado)
    if (tileMap && tileMap.layers) {
      const checkOffsets = [
        [0, 0], [1, 0], [-1, 0], [0, 1], [0, -1],
        [2, 0], [-2, 0], [0, 2], [0, -2]
      ];
      for (const [dx, dy] of checkOffsets) {
        const key = `${tx + dx},${ty + dy}`;
        for (const layerName of ['ground', 'decor', 'solid']) {
          const cell = tileMap.layers[layerName]?.get(key);
          if (!cell) continue;
          const detected = this.detectBiomeFromTileId(cell.tileId);
          if (detected) return BIOME_DEFINITIONS[detected];
        }
      }
    }

    // 2. Fallback por regiões geográficas do Overworld Contínuo
    for (const [biomeId, rect] of Object.entries(this.zoneBounds)) {
      if (tx >= rect.minTx && tx <= rect.maxTx && ty >= rect.minTy && ty <= rect.maxTy) {
        return BIOME_DEFINITIONS[biomeId];
      }
    }

    // 3. Verifica se está em mar aberto
    if (tileMap && typeof tileMap.isWaterAt === 'function' && tileMap.isWaterAt(worldX, worldY)) {
      return BIOME_DEFINITIONS.mar_aberto;
    }

    return BIOME_DEFINITIONS.ilha_lua;
  }

  getCurrentBiome() {
    return BIOME_DEFINITIONS[this.currentBiomeId] || BIOME_DEFINITIONS.ilha_lua;
  }

  /**
   * Regra de zona de construção:
   * - Ilha Lua e Interiores de Casa: construção 100% livre.
   * - Ilhas Elementais: apenas itens de acampamento pontual.
   */
  canBuildAt(worldX, worldY, tileId, tileMap = null, isIndoorHouse = false) {
    if (isIndoorHouse) return { allowed: true };
    const biome = this.getBiomeAt(worldX, worldY, tileMap);
    if (biome.buildPolicy === 'full') return { allowed: true, biome };
    if (biome.buildPolicy === 'camp_only') {
      if (CAMP_ALLOWED_ITEMS.has(tileId)) return { allowed: true, biome };
      return {
        allowed: false,
        biome,
        reason: `Na ${biome.name} você pode montar apenas acampamentos (fogueira, tenda, ninho ou braseiro). Construção livre é na Ilha Lua!`
      };
    }
    return {
      allowed: false,
      biome,
      reason: 'Não é possível construir em mar aberto.'
    };
  }

  /**
   * Multiplicador suave de velocidade climática (incentiva comprar trajes no Cromos sem punir demais).
   */
  getClimateSpeedMultiplier(avatarConfig = null) {
    const biome = this.getCurrentBiome();
    if (!biome.requiredOutfit) return 1.0;
    const wearing = avatarConfig?.topStyle === biome.requiredOutfit;
    if (wearing) return 1.0;
    if (biome.id === 'ilha_glacial') return 0.86;
    if (biome.id === 'ilha_tempestade') return 0.90;
    return 0.92;
  }

  update(deltaTimeMs, player, tileMap, viewportW = 1280, viewportH = 720, isIndoor = false, camera = null, performancePreset = '8gb') {
    const dt = Math.min(deltaTimeMs / 1000, 0.05);

    // Ajusta contagem ativa do pool fixo conforme preset de performance (sem realocar)
    this.activeParticleCount = performancePreset === '4gb'
      ? Math.min(50, this.maxParticles)
      : this.maxParticles;

    // Distribui partículas na viewport real na primeira execução
    if (!this.initializedViewport && viewportW > 0 && viewportH > 0) {
      this.initializedViewport = true;
      for (let i = 0; i < this.particles.length; i++) {
        this.particles[i].x = Math.random() * viewportW;
        this.particles[i].y = Math.random() * viewportH;
      }
    }

    if (isIndoor) {
      this.weatherIntensity = Math.max(0, this.weatherIntensity - dt * 3.0);
      this.currentTint.a = Math.max(0, this.currentTint.a - dt * 1.5);
      this.lastCameraX = null;
      this.lastCameraY = null;
      return;
    }

    this.biomeCheckCooldown -= dt;
    if (this.biomeCheckCooldown <= 0 && player) {
      this.biomeCheckCooldown = 0.25;
      const biome = this.getBiomeAt(player.x + 32, player.y + 32, tileMap);
      if (biome.id !== this.targetBiomeId) {
        const previous = this.targetBiomeId;
        this.targetBiomeId = biome.id;
        this.currentBiomeId = biome.id;
        if (typeof this.onBiomeChange === 'function') {
          this.onBiomeChange(biome, previous);
        }
      }
    }

    const activeBiome = this.getCurrentBiome();
    const targetTint = activeBiome.tint;
    const lerpRate = Math.min(1, dt * 2.5);
    this.currentTint.r += (targetTint.r - this.currentTint.r) * lerpRate;
    this.currentTint.g += (targetTint.g - this.currentTint.g) * lerpRate;
    this.currentTint.b += (targetTint.b - this.currentTint.b) * lerpRate;
    this.currentTint.a += (targetTint.a - this.currentTint.a) * lerpRate;

    const targetIntensity = activeBiome.weather === 'clear' ? 0 : 1;
    this.weatherIntensity += (targetIntensity - this.weatherIntensity) * Math.min(1, dt * 2.0);

    // Calcula deslocamento de paralaxe suave e limitado a partir da câmera
    let camShiftX = 0;
    let camShiftY = 0;
    if (camera && Number.isFinite(camera.x) && Number.isFinite(camera.y)) {
      if (this.lastCameraX !== null && this.lastCameraY !== null) {
        const rawDx = camera.x - this.lastCameraX;
        const rawDy = camera.y - this.lastCameraY;
        const jumpDistSq = rawDx * rawDx + rawDy * rawDy;
        // Ignora saltos grandes (teleporte / troca de cena)
        if (jumpDistSq < 250 * 250 && dt > 0) {
          const maxStep = this.maxParallaxSpeed * dt;
          camShiftX = Math.max(-maxStep, Math.min(maxStep, -rawDx * this.parallaxFactor));
          camShiftY = Math.max(-maxStep, Math.min(maxStep, -rawDy * this.parallaxFactor));
        }
      }
      this.lastCameraX = camera.x;
      this.lastCameraY = camera.y;
    } else {
      this.lastCameraX = null;
      this.lastCameraY = null;
    }

    if (this.weatherIntensity <= 0.02) return;

    const weather = activeBiome.weather;
    const count = this.activeParticleCount;
    const margin = 24;
    const spanW = Math.max(100, viewportW) + margin * 2;
    const spanH = Math.max(100, viewportH) + margin * 2;

    for (let i = 0; i < count; i++) {
      const p = this.particles[i];
      p.phase += dt * 2.4;
      if (weather === 'snow') {
        p.x += (Math.sin(p.phase) * 28 - 14) * dt + camShiftX;
        p.y += (55 + (i % 5) * 14) * dt + camShiftY;
        p.size = 2 + (i % 3);
      } else if (weather === 'embers') {
        p.x += (Math.sin(p.phase * 1.5) * 24 + 8) * dt + camShiftX;
        p.y += -(48 + (i % 4) * 16) * dt + camShiftY;
        p.size = 2 + (i % 3);
      } else if (weather === 'storm') {
        p.x += -160 * dt + camShiftX;
        p.y += 520 * dt + camShiftY;
        p.size = 12 + (i % 8);
      }

      // Wrap modular limpo nas 4 bordas da viewport (evita faixas vazias em voo diagonal)
      if (p.x < -margin || p.x > viewportW + margin) {
        p.x = (((p.x + margin) % spanW) + spanW) % spanW - margin;
      }
      if (p.y < -margin || p.y > viewportH + margin) {
        p.y = (((p.y + margin) % spanH) + spanH) % spanH - margin;
      }
    }

    if (weather === 'storm') {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningFlash = 0.32;
        this.lightningTimer = 4.5 + Math.random() * 5.5;
      }
      if (this.lightningFlash > 0) {
        this.lightningFlash = Math.max(0, this.lightningFlash - dt * 1.8);
      }
    } else {
      this.lightningFlash = 0;
    }
  }

  render(ctx, viewportW, viewportH) {
    if (!ctx) return;

    // 1. Tintura climática suave por bioma
    if (this.currentTint.a > 0.005) {
      ctx.save();
      ctx.fillStyle = `rgba(${Math.round(this.currentTint.r)}, ${Math.round(this.currentTint.g)}, ${Math.round(this.currentTint.b)}, ${this.currentTint.a.toFixed(3)})`;
      ctx.fillRect(0, 0, viewportW, viewportH);
      ctx.restore();
    }

    if (this.weatherIntensity <= 0.02) return;
    const weather = this.getCurrentBiome().weather;
    const count = this.activeParticleCount;

    ctx.save();
    if (weather === 'snow') {
      ctx.fillStyle = `rgba(240, 250, 255, ${(0.78 * this.weatherIntensity).toFixed(3)})`;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const p = this.particles[i];
        ctx.moveTo(p.x + p.size, p.y);
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      }
      ctx.fill();
    } else if (weather === 'embers') {
      // Lote 1: brasas douradas (i % 3 === 0)
      ctx.fillStyle = `rgba(253, 224, 71, ${(0.85 * this.weatherIntensity).toFixed(3)})`;
      ctx.beginPath();
      for (let i = 0; i < count; i += 3) {
        const p = this.particles[i];
        ctx.moveTo(p.x + p.size, p.y);
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      }
      ctx.fill();

      // Lote 2: brasas alaranjadas (restante)
      ctx.fillStyle = `rgba(249, 115, 22, ${(0.75 * this.weatherIntensity).toFixed(3)})`;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        if (i % 3 === 0) continue;
        const p = this.particles[i];
        ctx.moveTo(p.x + p.size, p.y);
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      }
      ctx.fill();
    } else if (weather === 'storm') {
      ctx.strokeStyle = `rgba(186, 230, 253, ${(0.52 * this.weatherIntensity).toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const p = this.particles[i];
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - 4, p.y + p.size);
      }
      ctx.stroke();

      if (this.lightningFlash > 0.01) {
        ctx.fillStyle = `rgba(224, 242, 254, ${this.lightningFlash.toFixed(3)})`;
        ctx.fillRect(0, 0, viewportW, viewportH);
      }
    }
    ctx.restore();
  }
}

export default BiomeWeatherController;
