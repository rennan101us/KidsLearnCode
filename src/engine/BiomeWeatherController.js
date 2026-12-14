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

// Paletas estilizadas do mar ao se aproximar das 3 ilhas elementais (equilibradas com espuma harmonizada)
export const ISLAND_WATER_PALETTES = {
  ilha_tempestade: {
    deep: '#071326',
    base: '#0f2442',
    shallow: '#1b385e',
    crest: '#365880',
    foam: '#8ea8c7',
    highlight: '#cbd8e8'
  },
  ilha_glacial: {
    deep: '#2499d4',
    base: '#4dc2f0',
    shallow: '#7dd8fa',
    crest: '#b8ecff',
    foam: '#ecfbff',
    highlight: '#ffffff'
  },
  ilha_vulcanica: {
    deep: '#5c141d',
    base: '#8a222b',
    shallow: '#ad343b',
    crest: '#cf5353',
    foam: '#f5b8b2',
    highlight: '#ffe0dc'
  }
};

const WATER_PALETTE_KEYS = ['deep', 'base', 'shallow', 'crest', 'foam', 'highlight'];
const ELEMENTAL_WATER_BIOMES = ['ilha_tempestade', 'ilha_glacial', 'ilha_vulcanica'];

function parseHexColor(hex, fallback = [2, 132, 199]) {
  if (!hex || typeof hex !== 'string') return fallback;
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return fallback;
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return fallback;
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r, g, b) {
  const cr = Math.max(0, Math.min(255, Math.round(r)));
  const cg = Math.max(0, Math.min(255, Math.round(g)));
  const cb = Math.max(0, Math.min(255, Math.round(b)));
  return `#${((1 << 24) | (cr << 16) | (cg << 8) | cb).toString(16).slice(1)}`;
}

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
      ilha_glacial: { minTx: -10, maxTx: 76, minTy: 44, maxTy: 122 },
      ilha_vulcanica: { minTx: -114, maxTx: -24, minTy: -46, maxTy: 36 },
      ilha_tempestade: { minTx: 88, maxTx: 180, minTy: -38, maxTy: 36 }
    };

    // Interpolação suave de tintura e intensidade (evita corte brusco ao voar entre ilhas)
    this.currentTint = { r: 255, g: 255, b: 255, a: 0 };
    this.weatherIntensity = 0;

    // Transição gradual da cor da água do mar pela proximidade das 3 ilhas elementais
    this.waterBlendRadiusTiles = options.waterBlendRadiusTiles ?? 22;
    this.waterBiomeWeights = {
      ilha_tempestade: 0,
      ilha_glacial: 0,
      ilha_vulcanica: 0
    };
    this._blendedWaterPaletteCache = {
      deep: '#0369a1',
      base: '#0284c7',
      shallow: '#38bdf8',
      crest: '#7dd3fc',
      foam: '#ffffff',
      highlight: '#ffffff'
    };
    this.lightningFlash = 0;
    this.lightningTimer = 4.2;
    this.lightningSecondaryTimer = 0;
    this.lightningOriginX = 0.5;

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

    this.initializedViewport = false;

    this.biomeCheckCooldown = 0;

    // Atmosfera do Monte Lunar (Altar da Lua): noite estrelada + estrelas de 4 pontas + nuvens na subida
    this.lunarIntensity = 0;
    this.lunarTime = 0;
    this._lunarAltarCache = null;
    this._lunarAltarCacheTimer = 0;
    this.lunarStars = Array.from({ length: 48 }, () => ({
      nx: Math.random(),
      ny: Math.random(),
      size: 4 + Math.random() * 6,
      phase: Math.random() * Math.PI * 2,
      speed: 1.6 + Math.random() * 2.4
    }));
    this.lunarClouds = Array.from({ length: 8 }, (_, idx) => ({
      nx: (idx / 8) + Math.random() * 0.1,
      ny: 0.12 + (idx % 4) * 0.22 + Math.random() * 0.08,
      scale: 0.75 + Math.random() * 0.7,
      speed: 0.012 + Math.random() * 0.016
    }));
  }

  detectBiomeFromTileId(tileId = '', tx = null, ty = null) {
    if (!tileId || typeof tileId !== 'string') return null;
    const id = tileId.toLowerCase();
    // Escadas e rampas nunca disparam clima vulcânico (ex: escada cinza no Monte Lunar)
    if (id.includes('stair') || id.includes('ramp') || id.includes('escada')) return null;
    if (id.includes('snow') || id.includes('ice') || id.includes('frost')) return 'ilha_glacial';
    if (id.includes('basalt') || id.includes('magma') || id.includes('volcanic') || id.includes('lava')) {
      // Na região da Ilha Lua, pedras cinzas/basalto decorativas do Monte Lunar não ativam embers vulcânicos
      if (tx !== null && ty !== null && tx >= -35 && tx <= 95 && ty >= -45 && ty <= 55) {
        return null;
      }
      return 'ilha_vulcanica';
    }
    if (id.includes('storm') || id.includes('thunder')) return 'ilha_tempestade';
    return null;
  }

  findLunarAltarPosition(tileMap) {
    if (!tileMap?.layers?.solid) return null;
    for (const [key, cell] of tileMap.layers.solid.entries()) {
      if (cell && cell.tileId === 'struct_lunar_altar' && cell.isRoot !== false) {
        const [tx, ty] = key.split(',').map(Number);
        const ts = tileMap.tileSize || 64;
        return { x: (tx + 1) * ts, y: (ty + 1) * ts };
      }
    }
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
          const detected = this.detectBiomeFromTileId(cell.tileId, tx + dx, ty + dy);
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

  getDistanceToZoneTiles(tx, ty, rect) {
    const dx = tx < rect.minTx ? rect.minTx - tx : (tx > rect.maxTx ? tx - rect.maxTx : 0);
    const dy = ty < rect.minTy ? rect.minTy - ty : (ty > rect.maxTy ? ty - rect.maxTy : 0);
    return Math.hypot(dx, dy);
  }

  /**
   * Retorna uma paleta de água interpolada entre a paleta base e as paletas das ilhas elementais
   * próximas ao jogador. Retorna null quando o jogador está fora do raio de influência (fast path).
   */
  getBlendedWaterPalette(basePalette) {
    if (!basePalette) return null;

    let totalWeight = 0;
    for (const biomeId of ELEMENTAL_WATER_BIOMES) {
      totalWeight += this.waterBiomeWeights[biomeId] || 0;
    }
    if (totalWeight <= 0.002) return null;

    const norm = totalWeight > 1 ? 1 / totalWeight : 1;
    const baseWeight = Math.max(0, 1 - totalWeight);
    const out = this._blendedWaterPaletteCache;

    for (const key of WATER_PALETTE_KEYS) {
      const baseRgb = parseHexColor(basePalette[key] || basePalette.base);
      let r = baseRgb[0] * baseWeight;
      let g = baseRgb[1] * baseWeight;
      let b = baseRgb[2] * baseWeight;

      for (const biomeId of ELEMENTAL_WATER_BIOMES) {
        const w = (this.waterBiomeWeights[biomeId] || 0) * norm;
        if (w <= 0) continue;
        const targetPal = ISLAND_WATER_PALETTES[biomeId];
        const targetRgb = parseHexColor(targetPal[key] || targetPal.base);
        r += targetRgb[0] * w;
        g += targetRgb[1] * w;
        b += targetRgb[2] * w;
      }

      out[key] = rgbToHex(r, g, b);
    }

    return out;
  }

  /**
   * Regra de zona de construção:
   * - Ilha Lua e Interiores de Casa: construção 100% livre.
   * - 3 Ilhas Elementais (Glacial, Vulcânica, Tempestade): protegidas contra construção/edição pelo jogador
   *   (apenas interação de coleta como quebrar pedras/árvores, com respawn diário à 00:00).
   */
  isProtectedElementalIsland(tx, ty, tileMap = null) {
    for (const biomeId of ['ilha_glacial', 'ilha_vulcanica', 'ilha_tempestade']) {
      const rect = this.zoneBounds[biomeId];
      if (rect && tx >= rect.minTx && tx <= rect.maxTx && ty >= rect.minTy && ty <= rect.maxTy) {
        return true;
      }
    }
    if (tileMap && tileMap.layers) {
      const key = `${tx},${ty}`;
      for (const layerName of ['ground', 'decor', 'solid']) {
        const cell = tileMap.layers[layerName]?.get(key);
        if (!cell) continue;
        const detected = this.detectBiomeFromTileId(cell.tileId);
        if (detected === 'ilha_glacial' || detected === 'ilha_vulcanica' || detected === 'ilha_tempestade') {
          return true;
        }
      }
    }
    return false;
  }

  canBuildAt(worldX, worldY, tileId, tileMap = null, isIndoorHouse = false) {
    if (isIndoorHouse) return { allowed: true };
    const biome = this.getBiomeAt(worldX, worldY, tileMap);
    if (biome.buildPolicy === 'full') return { allowed: true, biome };
    if (biome.id === 'ilha_glacial' || biome.id === 'ilha_vulcanica' || biome.id === 'ilha_tempestade' || biome.buildPolicy === 'camp_only') {
      return {
        allowed: false,
        biome,
        reason: `A ${biome.name} é uma ilha protegida! Você pode quebrar pedras e árvores para coletar recursos (respawn às 00:00), mas construções são exclusivas da Ilha Lua.`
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

  update(deltaTimeMs, player, tileMap, viewportW = 1280, viewportH = 720, isIndoor = false, performancePreset = '8gb') {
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
      this.lunarIntensity = Math.max(0, this.lunarIntensity - dt * 3.0);
      this.currentTint.a = Math.max(0, this.currentTint.a - dt * 1.5);
      for (const biomeId of ELEMENTAL_WATER_BIOMES) {
        this.waterBiomeWeights[biomeId] = Math.max(0, this.waterBiomeWeights[biomeId] - dt * 3.0);
      }
      return;
    }

    // Atualiza pesos suaves de cor do mar pela distância em tiles até cada ilha elemental
    if (player) {
      const ts = tileMap?.tileSize || 64;
      const ptx = (player.x + 32) / ts;
      const pty = (player.y + 32) / ts;
      const radius = Math.max(1, this.waterBlendRadiusTiles || 22);
      const waterLerp = Math.min(1, dt * 3.5);

      for (const biomeId of ELEMENTAL_WATER_BIOMES) {
        const rect = this.zoneBounds[biomeId];
        let targetWeight = 0;
        if (rect) {
          const distTiles = this.getDistanceToZoneTiles(ptx, pty, rect);
          if (distTiles <= 0) {
            targetWeight = 1;
          } else if (distTiles < radius) {
            const lin = 1 - distTiles / radius;
            targetWeight = lin * lin * (3 - 2 * lin);
          }
        }
        if (this.currentBiomeId === biomeId) {
          targetWeight = 1;
        }
        this.waterBiomeWeights[biomeId] += (targetWeight - this.waterBiomeWeights[biomeId]) * waterLerp;
        if (this.waterBiomeWeights[biomeId] < 0.001 && targetWeight === 0) {
          this.waterBiomeWeights[biomeId] = 0;
        }
      }
    }

    // Atualiza atmosfera gradual do Monte Lunar (escurece + estrelas de 4 pontas + nuvens na subida)
    this.lunarTime += dt;
    this._lunarAltarCacheTimer -= dt;
    if (this._lunarAltarCacheTimer <= 0 && tileMap) {
      this._lunarAltarCacheTimer = 2.0;
      this._lunarAltarCache = this.findLunarAltarPosition(tileMap);
    }
    let targetLunar = 0;
    if (player && this._lunarAltarCache) {
      const ts = tileMap?.tileSize || 64;
      const distTiles = Math.hypot((player.x + 32) - this._lunarAltarCache.x, (player.y + 32) - this._lunarAltarCache.y) / ts;
      if (distTiles < 24) {
        targetLunar = Math.max(0, Math.min(1, 1 - (distTiles - 3) / 21));
      }
    }
    this.lunarIntensity += (targetLunar - this.lunarIntensity) * Math.min(1, dt * 2.2);
    if (this.lunarIntensity > 0.01) {
      for (const cl of this.lunarClouds) {
        cl.nx += cl.speed * dt;
        if (cl.nx > 1.2) cl.nx = -0.2;
      }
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

    if (this.weatherIntensity <= 0.02) return;

    // Movimento 100% atrelado à viewport da câmera com direção constante por clima
    const weather = activeBiome.weather;
    const count = this.activeParticleCount;
    const margin = 24;
    const spanW = Math.max(100, viewportW) + margin * 2;
    const spanH = Math.max(100, viewportH) + margin * 2;

    for (let i = 0; i < count; i++) {
      const p = this.particles[i];
      p.phase += dt * 2.0;
      if (weather === 'snow') {
        // Sempre caindo para baixo-esquerda (vx sempre negativo, sem inverter direção)
        p.x -= (20 + (i % 3) * 6 + Math.sin(p.phase) * 8) * dt;
        p.y += (65 + (i % 5) * 15) * dt;
        p.size = 2 + (i % 3);
      } else if (weather === 'embers') {
        // Sempre subindo para cima-direita (vx sempre positivo, vy sempre negativo)
        p.x += (18 + (i % 3) * 6 + Math.sin(p.phase * 1.3) * 8) * dt;
        p.y -= (60 + (i % 4) * 16) * dt;
        p.size = 2 + (i % 3);
      } else if (weather === 'storm') {
        // Sempre caindo forte para baixo-esquerda
        p.x -= 160 * dt;
        p.y += 520 * dt;
        p.size = 12 + (i % 8);
      }

      // Wrap modular limpo nas 4 bordas da viewport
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
        this.lightningFlash = 0.46;
        this.lightningOriginX = 0.15 + Math.random() * 0.7;
        // 65% de chance de duplo clarão realista (flicker secundário de relâmpago)
        this.lightningSecondaryTimer = Math.random() < 0.65 ? (0.11 + Math.random() * 0.09) : 0;
        this.lightningTimer = 5.5 + Math.random() * 7.5;
      }
      if (this.lightningSecondaryTimer > 0) {
        this.lightningSecondaryTimer -= dt;
        if (this.lightningSecondaryTimer <= 0) {
          this.lightningFlash = Math.max(this.lightningFlash, 0.30);
        }
      }
      if (this.lightningFlash > 0) {
        this.lightningFlash = Math.max(0, this.lightningFlash - dt * 2.1);
      }
    } else {
      this.lightningFlash = 0;
      this.lightningSecondaryTimer = 0;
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

    if (this.weatherIntensity > 0.02) {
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
        const flashAlpha = Math.min(0.5, this.lightningFlash * this.weatherIntensity);
        const ox = (this.lightningOriginX ?? 0.5) * viewportW;
        const grad = ctx.createRadialGradient(ox, viewportH * 0.1, 20, ox, viewportH * 0.35, Math.max(viewportW, viewportH) * 0.95);
        grad.addColorStop(0, `rgba(240, 249, 255, ${(flashAlpha * 1.15).toFixed(3)})`);
        grad.addColorStop(0.45, `rgba(186, 230, 253, ${(flashAlpha * 0.75).toFixed(3)})`);
        grad.addColorStop(1, `rgba(125, 211, 252, ${(flashAlpha * 0.35).toFixed(3)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, viewportW, viewportH);
      }
    }
      ctx.restore();
    }

    // Atmosfera do Monte Lunar: céu noturno/crepúsculo + nuvens na subida + estrelas de 4 pontas piscando
    if (this.lunarIntensity > 0.01) {
      const li = this.lunarIntensity;
      ctx.save();

      // 1. Escurecimento atmosférico estrelado (azul-índigo profundo)
      ctx.fillStyle = `rgba(10, 14, 42, ${(0.52 * li).toFixed(3)})`;
      ctx.fillRect(0, 0, viewportW, viewportH);

      // 2. Nuvens fofas passando enquanto o jogador sobe o monte
      ctx.fillStyle = `rgba(235, 242, 255, ${(0.24 * li).toFixed(3)})`;
      for (const cl of this.lunarClouds) {
        const cx = cl.nx * viewportW;
        const cy = cl.ny * viewportH;
        const r = 46 * cl.scale;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.arc(cx - r * 0.75, cy + r * 0.18, r * 0.72, 0, Math.PI * 2);
        ctx.arc(cx + r * 0.8, cy + r * 0.15, r * 0.78, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Estrelas de 4 pontas piscando suavemente
      for (const st of this.lunarStars) {
        const twinkle = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(this.lunarTime * st.speed + st.phase));
        const alpha = twinkle * li * 0.95;
        if (alpha <= 0.03) continue;
        const sx = st.nx * viewportW;
        const sy = st.ny * viewportH;
        const r = st.size * (0.75 + 0.35 * twinkle);
        ctx.save();
        ctx.translate(sx, sy);
        ctx.fillStyle = `rgba(254, 249, 195, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.quadraticCurveTo(0, 0, r, 0);
        ctx.quadraticCurveTo(0, 0, 0, r);
        ctx.quadraticCurveTo(0, 0, -r, 0);
        ctx.quadraticCurveTo(0, 0, 0, -r);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    }
  }
}

export default BiomeWeatherController;
