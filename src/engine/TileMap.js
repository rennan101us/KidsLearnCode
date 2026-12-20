import { DOCK_SHEETS, dockPose, drawDockFrame } from './WhaleDock.js';
import { loadDragonFrames } from './DragonSprites.js';
import { ModularAvatarRenderer } from './animation/ModularAvatarRenderer.js';
import { getNPCData, hasAvailableQuestForNpc } from './CharacterRegistry.js';
import { MASTER_NPC_CONFIGS, resolveHeroAppearance } from './animation/NPCAppearanceGenerator.js';
import { DEFAULT_AVATAR_CONFIG } from './animation/AvatarConfig.js';
import { WaterWaveRenderer } from './WaterWaveRenderer.js';
import { WebGLWaterShader } from './WebGLWaterShader.js';
import { ShorelineFoamRenderer } from './ShorelineFoamRenderer.js';
import { WaterReflectionRenderer } from './WaterReflectionRenderer.js';
import { drawWaterfall, isWaterfallTile, waterfallSegment } from './WaterfallRenderer.js';
import { MagmaRenderer } from './MagmaRenderer.js';
import { WebGLMagmaShader } from './WebGLMagmaShader.js';
import { MagmaParticleEmitter } from './MagmaParticleEmitter.js';
import { getIslandItemImage } from './IslandArt.js';

export const TILE_SIZE = 64;
export const CHUNK_SIZE = 16;

// Tile de destino com o objeto centrado no cursor/dedo: o centro da
// pegada (gridW x gridH) fica sob a mão, não o canto superior esquerdo.
export function centeredHoverTile(worldX, worldY, tileSize, gridW = 1, gridH = 1) {
  return {
    tx: Math.round(worldX / tileSize - (gridW || 1) / 2),
    ty: Math.round(worldY / tileSize - (gridH || 1) / 2)
  };
}

export class TileMap {
  constructor() {
    this.tileSize = TILE_SIZE;
    this.avatarRenderer = new ModularAvatarRenderer();
    this.waterWaveRenderer = new WaterWaveRenderer();
    this.webGLWaterShader = new WebGLWaterShader();
    this.shorelineFoamRenderer = new ShorelineFoamRenderer();
    this.waterReflectionRenderer = new WaterReflectionRenderer();
    this.magmaRenderer = new MagmaRenderer();
    this.webGLMagmaShader = new WebGLMagmaShader();
    this.magmaParticleEmitter = new MagmaParticleEmitter();
    this.waterWaveTime = 0;
    this.lastRenderTime = performance.now();

    // Layers stored as sparse Maps keyed by `${x},${y}`:
    // 0: ground (Base water, ocean void)
    // 1: decor (Grass patches, dirt roads, flowers, crops, details)
    // 2: solid (Houses, trees base, boulders, props)
    // 3: characters (Player, NPCs, Enemies, character spawns)
    // 4: overhead (Tree canopy/tops, roofs, arches, overhead bridges - rendered above player)
    this.layers = {
      ground: new Map(),
      decor: new Map(),
      solid: new Map(),
      characters: new Map(),
      overhead: new Map(),
      colliders: new Map()
    };

    // Customizable visual rendering order (from bottom to top)
    this.layerOrder = ['ground', 'decor', 'solid', 'characters', 'overhead', 'colliders'];

    // Layer metadata with human-friendly Portuguese labels and colors
    this.layerDefinitions = {
      ground: { id: 'ground', label: 'Chão', num: 1, color: '#3b82f6', desc: 'Água / Terreno Base' },
      decor: { id: 'decor', label: 'Decoração', num: 2, color: '#10b981', desc: 'Flora / Caminhos / Detalhes' },
      solid: { id: 'solid', label: 'Sólido', num: 3, color: '#f59e0b', desc: 'Estruturas / Objetos' },
      characters: { id: 'characters', label: 'Personagens', num: 4, color: '#ec4899', desc: 'Herói / NPCs / Inimigos' },
      overhead: { id: 'overhead', label: 'Topo / Cobertura', num: 5, color: '#8b5cf6', desc: 'Copa das Árvores / Telhados / Acima do Player' },
      colliders: { id: 'colliders', label: 'Colisores', num: 6, color: '#ef4444', desc: 'Barreiras e Paredes Invisíveis' }
    };

    // Animated tile clock (for water)
    this.waterTimer = 0;
    this.waterAnimFrame = 0;
    this.waterFrameDuration = 120; // 120ms per animation frame

    // Performance Spatial Caches (16x16 Spatial Chunking for 4-island Continuous Overworld)
    this.chunkSize = CHUNK_SIZE;
    this.layerChunks = {
      ground: new Map(),
      decor: new Map(),
      solid: new Map(),
      characters: new Map(),
      overhead: new Map(),
      colliders: new Map()
    };
    this.chunksDirty = true;
    this.shorelineEdgeCache = null;
    this.reflectiveObjectsCache = null;
    this.spatialCacheDirty = true;

    // Dynamic Terrain Modification Systems (Ice Bridges, Water Evaporation, Puddles)
    this.temporaryIceTiles = new Map(); // key -> { tx, ty, originalTileId, expiresAt }
    this.temporaryPuddleTiles = new Map(); // key -> { tx, ty, expiresAt }

    // Ground Drop Items & Interactive Collectibles System ([F] to Pickup)
    this.groundItems = new Map(); // id -> { id, itemId, name, count, x, y, floatTimer, spawnTime }
    this.groundParticles = [];

    // Player default spawn position (snapped to 64px grid)
    this.spawnPoint = { x: 320, y: 320 };

    // Play Mode Global Camera Zoom & Visual Lens Effects (Configured by admin in World Editor)
    this.playCameraZoom = 1.0;
    this.tiltShiftBlur = 5; // Desfoque miniatura 2.5D (px)
    this.worldVersion = 1;
  }

  setPlayCameraZoom(zoom) {
    this.playCameraZoom = Math.max(0.4, Math.min(3.0, Math.round(zoom * 100) / 100));
  }

  setTiltShiftBlur(blur) {
    this.tiltShiftBlur = Math.max(0, Math.min(20, Math.round(blur)));
  }

  /**
   * Remove automaticamente quaisquer NPCs ou Heróis posicionados em células de água.
   */
  removeCharactersOnWater(assetLoader = null) {
    const removed = [];
    const charLayer = this.layers.characters;
    if (charLayer) {
      for (const [key, cell] of charLayer.entries()) {
        const [tx, ty] = key.split(',').map(Number);
        const worldX = tx * this.tileSize + this.tileSize / 2;
        const worldY = ty * this.tileSize + this.tileSize / 2;
        if (this.isWaterAt(worldX, worldY, assetLoader)) {
          charLayer.delete(key);
          removed.push({ layer: 'characters', key, tx, ty });
        }
      }
    }

    for (const layerName of ['solid', 'decor']) {
      const layer = this.layers[layerName];
      if (!layer) continue;
      for (const [key, cell] of layer.entries()) {
        const tileId = cell?.tileId || (typeof cell === 'string' ? cell : '');
        if (tileId && (tileId.startsWith('npc_') || tileId.startsWith('char_') || tileId.startsWith('hero_'))) {
          const [tx, ty] = key.split(',').map(Number);
          const worldX = tx * this.tileSize + this.tileSize / 2;
          const worldY = ty * this.tileSize + this.tileSize / 2;
          if (this.isWaterAt(worldX, worldY, assetLoader)) {
            layer.delete(key);
            removed.push({ layer: layerName, key, tx, ty });
          }
        }
      }
    }
    return removed;
  }

  /**
   * Remove todos os NPCs e Heróis de todas as camadas do mapa para inserção limpa pelo Admin.
   */
  clearAllCharacters() {
    let count = 0;
    for (const layerName of ['characters', 'solid', 'decor']) {
      const layer = this.layers[layerName];
      if (!layer) continue;
      for (const [key, cell] of layer.entries()) {
        const tileId = cell?.tileId || (typeof cell === 'string' ? cell : '');
        if (tileId && (tileId.startsWith('npc_') || tileId.startsWith('char_') || tileId.startsWith('hero_') || tileId.startsWith('character-'))) {
          layer.delete(key);
          count++;
        }
      }
    }
    this.invalidateSpatialCaches();
    return count;
  }

  setLayerOrder(newOrder) {
    if (Array.isArray(newOrder) && newOrder.length > 0) {
      // Ensure all required layers exist in the order
      const validLayers = ['ground', 'decor', 'solid', 'characters', 'overhead', 'colliders'];
      const filtered = newOrder.filter((l) => validLayers.includes(l));
      for (const vl of validLayers) {
        if (!filtered.includes(vl)) filtered.push(vl);
      }
      this.layerOrder = filtered;
    }
  }

  moveLayer(layerId, direction) {
    const idx = this.layerOrder.indexOf(layerId);
    if (idx === -1) return false;

    if (direction === 'up' && idx < this.layerOrder.length - 1) {
      // Move up in stack (rendered later / higher)
      const temp = this.layerOrder[idx];
      this.layerOrder[idx] = this.layerOrder[idx + 1];
      this.layerOrder[idx + 1] = temp;
      return true;
    } else if (direction === 'down' && idx > 0) {
      // Move down in stack (rendered earlier / lower)
      const temp = this.layerOrder[idx];
      this.layerOrder[idx] = this.layerOrder[idx - 1];
      this.layerOrder[idx - 1] = temp;
      return true;
    }
    return false;
  }

  getKey(x, y) {
    return `${x},${y}`;
  }

  setSpawn(x, y) {
    this.spawnPoint = { x: Math.round(x), y: Math.round(y) };
  }

  setTile(layerName, x, y, tileId, isRoot = true, rootX = x, rootY = y, rotation = 0, flipX = false, collider = null, depthOffset = null, extraProps = null) {
    let actualLayerName = layerName;
    if (tileId === 'water-wind-waker' || tileId === 'water-animated' || tileId === 'magma-animated' || tileId === 'magma-stylized') {
      actualLayerName = 'ground';
      if (layerName !== 'ground' && this.layers[layerName]) {
        this.layers[layerName].delete(this.getKey(x, y));
      }
    }
    const layer = this.layers[actualLayerName];
    if (!layer) return;

    const key = this.getKey(x, y);
    if (!tileId) {
      layer.delete(key);
    } else {
      const existing = layer.get(key);
      const cellData = { 
        tileId,
        isRoot,
        rootX,
        rootY,
        rotation: rotation || 0,
        flipX: !!flipX
      };
      if (collider !== null) {
        cellData.collider = collider;
      } else if (existing && existing.tileId === tileId && existing.collider) {
        cellData.collider = existing.collider;
      }
      if (depthOffset !== null) {
        cellData.depthOffset = depthOffset;
      } else if (existing && existing.tileId === tileId && existing.depthOffset !== undefined) {
        cellData.depthOffset = existing.depthOffset;
      }
      if (extraProps && extraProps.level !== undefined) {
        cellData.level = extraProps.level;
      } else if (existing && existing.tileId === tileId && existing.level !== undefined) {
        cellData.level = existing.level;
      }
      if (extraProps && Array.isArray(extraProps.stack)) {
        cellData.stack = extraProps.stack;
      } else if (existing && Array.isArray(existing.stack) && existing.tileId === tileId) {
        cellData.stack = existing.stack;
      }
      if (extraProps?.inventoryItem) {
        cellData.extraProps = extraProps;
        if (actualLayerName === 'ground' && existing) cellData.underlay = existing;
      }
      layer.set(key, cellData);
    }
    this.invalidateSpatialCaches();
  }

  // ==========================================
  // Tibia-Style Object Stacking System
  // ==========================================

  pushStackTile(layerName, x, y, tileId, rotation = 0, flipX = false, collider = null, depthOffset = null, extraProps = null) {
    const layer = this.layers[layerName];
    if (!layer) return false;
    const key = this.getKey(x, y);
    const existing = layer.get(key);

    if (!existing || !existing.tileId) {
      // Nenhum objeto existente: coloca como base
      this.setTile(layerName, x, y, tileId, true, x, y, rotation, flipX, collider, depthOffset, extraProps);
      return true;
    }

    // Inicializa a pilha se ainda não existir
    if (!Array.isArray(existing.stack)) {
      existing.stack = [];
    }

    // Limite máximo de até 4 itens empilhados
    if (existing.stack.length >= 3) {
      return false;
    }

    existing.stack.push({
      tileId,
      rotation: rotation || 0,
      flipX: !!flipX,
      collider,
      depthOffset,
      extraProps
    });

    this.invalidateSpatialCaches();
    return true;
  }

  popStackTile(layerName, x, y, assetLoader = null) {
    const layer = this.layers[layerName];
    if (!layer) return null;
    const key = this.getKey(x, y);
    const cell = layer.get(key);
    if (!cell) return null;

    // Se houver itens na pilha, remove o do topo (LIFO)
    if (Array.isArray(cell.stack) && cell.stack.length > 0) {
      const topItem = cell.stack.pop();
      const meta = assetLoader ? assetLoader.getTileMetadata(topItem.tileId) : null;
      this.invalidateSpatialCaches();
      return {
        isStacked: true,
        tileId: topItem.tileId,
        cellData: topItem,
        meta,
        stackHeight: cell.stack.length + 1
      };
    }

    // Caso contrário, remove o item base
    const meta = assetLoader ? assetLoader.getTileMetadata(cell.tileId) : null;
    this.deleteTile(x, y, layerName, assetLoader);
    return {
      isStacked: false,
      tileId: cell.tileId,
      cellData: cell,
      meta,
      stackHeight: 0
    };
  }

  getStackCount(layerName, x, y) {
    const layer = this.layers[layerName];
    if (!layer) return 0;
    const key = this.getKey(x, y);
    const cell = layer.get(key);
    if (!cell || !cell.tileId) return 0;
    return 1 + (Array.isArray(cell.stack) ? cell.stack.length : 0);
  }

  getTopStackedTile(layerName, x, y, assetLoader = null) {
    const layer = this.layers[layerName];
    if (!layer) return null;
    const key = this.getKey(x, y);
    const cell = layer.get(key);
    if (!cell || !cell.tileId) return null;

    if (Array.isArray(cell.stack) && cell.stack.length > 0) {
      const topItem = cell.stack[cell.stack.length - 1];
      const meta = assetLoader ? assetLoader.getTileMetadata(topItem.tileId) : null;
      return {
        isTopStacked: true,
        tileId: topItem.tileId,
        cellData: topItem,
        meta,
        stackIndex: cell.stack.length,
        totalStack: cell.stack.length + 1
      };
    }

    const meta = assetLoader ? assetLoader.getTileMetadata(cell.tileId) : null;
    return {
      isTopStacked: false,
      tileId: cell.tileId,
      cellData: cell,
      meta,
      stackIndex: 0,
      totalStack: 1
    };
  }

  // Invalidate pre-calculated spatial caches
  invalidateSpatialCaches() {
    this.spatialCacheDirty = true;
    this.chunksDirty = true;
    this.shorelineEdgeCache = null;
    this.magmaShorelineEdgeCache = null;
    this.reflectiveObjectsCache = null;
  }

  getChunkCoord(tileCoord) {
    return Math.floor(tileCoord / this.chunkSize);
  }

  getChunkKey(cx, cy) {
    return `${cx},${cy}`;
  }

  ensureChunksBuilt() {
    if (!this.chunksDirty) return;
    for (const layerName of Object.keys(this.layers)) {
      const layer = this.layers[layerName];
      const chunkMap = new Map();
      if (layer && layer.size > 0) {
        for (const [key, cell] of layer.entries()) {
          if (!cell || cell.isRoot === false) continue;
          const commaIdx = key.indexOf(',');
          if (commaIdx === -1) continue;
          const x = Number(key.slice(0, commaIdx));
          const y = Number(key.slice(commaIdx + 1));
          if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
          const cKey = `${Math.floor(x / this.chunkSize)},${Math.floor(y / this.chunkSize)}`;
          let bucket = chunkMap.get(cKey);
          if (!bucket) {
            bucket = [];
            chunkMap.set(cKey, bucket);
          }
          bucket.push({ x, y, key, cell });
        }
      }
      this.layerChunks[layerName] = chunkMap;
    }
    this.chunksDirty = false;
  }

  forEachVisibleCell(layerName, startCol, endCol, startRow, endRow, callback) {
    this.ensureChunksBuilt();
    const chunkMap = this.layerChunks[layerName];
    if (!chunkMap || chunkMap.size === 0) return;

    const minCx = Math.floor(startCol / this.chunkSize);
    const maxCx = Math.floor(endCol / this.chunkSize);
    const minCy = Math.floor(startRow / this.chunkSize);
    const maxCy = Math.floor(endRow / this.chunkSize);

    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const bucket = chunkMap.get(`${cx},${cy}`);
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const entry = bucket[i];
          if (entry.x >= startCol && entry.x <= endCol && entry.y >= startRow && entry.y <= endRow) {
            callback(entry.cell, entry.x, entry.y, entry.key);
          }
        }
      }
    }
  }

  getActiveChunkStats(camera = null) {
    this.ensureChunksBuilt();
    let totalChunks = 0;
    for (const chunkMap of Object.values(this.layerChunks)) {
      totalChunks += chunkMap ? chunkMap.size : 0;
    }
    if (!camera) return { chunkSize: this.chunkSize, totalChunks, visibleChunks: totalChunks };
    const camX = camera.x || 0;
    const camY = camera.y || 0;
    const camZ = Math.max(0.05, camera.zoom || 1.0);
    const camW = camera.viewportWidth || 800;
    const camH = camera.viewportHeight || 600;
    const minCx = Math.floor((Math.floor(camX / this.tileSize) - 4) / this.chunkSize);
    const maxCx = Math.floor((Math.ceil((camX + camW / camZ) / this.tileSize) + 4) / this.chunkSize);
    const minCy = Math.floor((Math.floor(camY / this.tileSize) - 4) / this.chunkSize);
    const maxCy = Math.floor((Math.ceil((camY + camH / camZ) / this.tileSize) + 4) / this.chunkSize);
    let visibleChunks = 0;
    for (const chunkMap of Object.values(this.layerChunks)) {
      if (!chunkMap) continue;
      for (let cy = minCy; cy <= maxCy; cy++) {
        for (let cx = minCx; cx <= maxCx; cx++) {
          if (chunkMap.has(`${cx},${cy}`)) visibleChunks++;
        }
      }
    }
    return { chunkSize: this.chunkSize, totalChunks, visibleChunks };
  }

  // Pre-calculate and cache shoreline boundary cells for high performance foam rendering
  getShorelineEdges(forMagma = false) {
    const cacheKey = forMagma ? 'magmaShorelineEdgeCache' : 'shorelineEdgeCache';
    if (this[cacheKey] && !this.spatialCacheDirty) {
      return this[cacheKey];
    }

    const ground = this.layers.ground;
    if (!ground) return [];

    const edges = [];
    const isTargetLiquid = (tx, ty) => {
      const cell = ground.get(this.getKey(tx, ty));
      if (!cell || !cell.tileId) return false;
      const gid = cell.tileId.toLowerCase();
      if (forMagma) {
        return gid === 'magma-animated' || gid === 'magma-stylized' || gid.includes('magma') || gid.includes('lava');
      }
      return gid === 'water-animated' || gid === 'water-wind-waker' || gid.includes('water') || gid.includes('ocean');
    };

    const isDifferentLand = (tx, ty) => {
      return !isTargetLiquid(tx, ty);
    };

    for (const [key, cell] of ground.entries()) {
      if (!cell || !cell.tileId) continue;
      const [tx, ty] = key.split(',').map(Number);
      if (!isTargetLiquid(tx, ty)) continue;

      const north = isDifferentLand(tx, ty - 1);
      const south = isDifferentLand(tx, ty + 1);
      const west = isDifferentLand(tx - 1, ty);
      const east = isDifferentLand(tx + 1, ty);

      if (north || south || west || east) {
        edges.push({
          tx, ty,
          x: tx * this.tileSize,
          y: ty * this.tileSize,
          north, south, west, east
        });
      }
    }

    this[cacheKey] = edges;
    return edges;
  }

  // Pre-calculate and cache upright physical objects near water for reflections
  getReflectiveUprightObjects(assetLoader) {
    if (this.reflectiveObjectsCache && !this.spatialCacheDirty) {
      return this.reflectiveObjectsCache;
    }

    const ground = this.layers.ground;
    if (!ground) return [];

    const isWater = (tx, ty) => {
      const cell = ground.get(this.getKey(tx, ty));
      if (!cell || !cell.tileId) return false;
      const gid = cell.tileId.toLowerCase();
      return gid === 'water-animated' || gid === 'water-wind-waker' || gid.includes('water') || gid.includes('ocean');
    };

    const hasWaterNeighbor = (tx, ty) => {
      return isWater(tx, ty + 1) || isWater(tx, ty - 1) || isWater(tx + 1, ty) || isWater(tx - 1, ty) ||
             isWater(tx + 1, ty + 1) || isWater(tx - 1, ty + 1) || isWater(tx + 1, ty - 1) || isWater(tx - 1, ty - 1);
    };

    const reflectiveObjects = [];
    const layersToCheck = ['solid', 'decor'];

    for (const layerName of layersToCheck) {
      const layer = this.layers[layerName];
      if (!layer) continue;

      for (const [key, cell] of layer.entries()) {
        if (!cell || cell.isRoot === false || !cell.tileId) continue;
        const [tx, ty] = key.split(',').map(Number);

        const tileMeta = assetLoader ? assetLoader.getTileMetadata(cell.tileId) : null;
        if (!this.waterReflectionRenderer || !this.waterReflectionRenderer.isReflectiveUprightObject(cell.tileId, tileMeta)) continue;

        if (hasWaterNeighbor(tx, ty)) {
          const baseY = this.getCellBaseY(cell, tx, ty, assetLoader);
          reflectiveObjects.push({
            cell,
            tx,
            ty,
            destX: tx * this.tileSize,
            baseY
          });
        }
      }
    }

    this.reflectiveObjectsCache = reflectiveObjects;
    this.spatialCacheDirty = false;
    return reflectiveObjects;
  }

  // Multi-tile placement placing root and occupation references across grid area (accounting for rotation, flipX, and custom collider)
  placeMultiTile(layerName, startX, startY, tileMeta, rotation = 0, flipX = false, collider = null, depthOffset = null, extraProps = null) {
    const baseW = tileMeta.gridW || 1;
    const baseH = tileMeta.gridH || 1;
    const isRotated90or270 = (rotation === 90 || rotation === 270);
    const gridW = isRotated90or270 ? baseH : baseW;
    const gridH = isRotated90or270 ? baseW : baseH;

    const preserveCliffEdges = tileMeta.id === 'struct_lunar_altar';

    for (let dy = 0; dy < gridH; dy++) {
      for (let dx = 0; dx < gridW; dx++) {
        const tx = startX + dx;
        const ty = startY + dy;
        const isRoot = (dx === 0 && dy === 0);
        if (preserveCliffEdges && !isRoot) {
          const existing = this.getTile(layerName, tx, ty);
          const existingId = String(existing?.tileId || '').toLowerCase();
          if (existingId && (existingId.includes('cliff') || existingId.includes('edge') || existingId.includes('corner') || existingId.includes('coast') || existingId.includes('border'))) {
            continue;
          }
        }
        this.setTile(layerName, tx, ty, tileMeta.id, isRoot, startX, startY, rotation, flipX, isRoot ? collider : null, isRoot ? depthOffset : null, isRoot || (layerName === 'ground' && extraProps?.inventoryItem) ? extraProps : null);
      }
    }
  }

  getTile(layerName, x, y) {
    const layer = this.layers[layerName];
    if (!layer) return null;
    return layer.get(this.getKey(x, y)) || null;
  }

  // Check if world coordinate is over water (for water dragons, swimming and terrain filtering)
  isWaterAt(worldX, worldY, assetLoader = null) {
    const tx = Math.floor(worldX / this.tileSize);
    const ty = Math.floor(worldY / this.tileSize);
    const key = this.getKey(tx, ty);

    // If temporarily frozen with ice, it acts as solid ice surface (not water)
    if (this.temporaryIceTiles && this.temporaryIceTiles.has(key)) {
      return false;
    }

    // Check if there is ANY non-water covering tile on top of this coordinate (bridge, pier, solid, decor, top)
    const upperLayers = ['solid', 'decor', 'top'];
    for (const layerName of upperLayers) {
      const cell = this.layers[layerName]?.get(key);
      if (cell && cell.tileId) {
        const id = cell.tileId.toLowerCase();
        if (isWaterfallTile(id)) continue;
        // Flat decorative overlays (shadows, burnt grass, flowers) never act as bridges over water
        if (id.startsWith('tile_decor_') || id.startsWith('flower') || id === 'tall-grass' || id.startsWith('mushroom')) continue;
        // If it's a bridge, platform, path, or any non-water structure, it covers the water
        const isWaterTile = id === 'water-wind-waker' || id === 'water-animated' || id.includes('water');
        if (!isWaterTile) {
          return false; // Covered by bridge, dock, path, roof, or object
        }
      }
    }

    const groundCell = this.layers.ground?.get(key);
    if (groundCell && groundCell.tileId) {
      const id = groundCell.tileId.toLowerCase();
      if (id === 'water-wind-waker' || id === 'water-animated' || id.includes('water') || id.includes('ocean') || id.includes('river')) {
        return true;
      }
      if (assetLoader) {
        const meta = assetLoader.getTileMetadata(groundCell.tileId);
        if (meta && (meta.category === 'Water' || meta.isWater)) return true;
      }
    }

    return false;
  }

  // Retorna true se o ponto (worldX, worldY) estiver sobre o corpo gigante da Baleia Guardiã ancorada nos cais
  isPointOverGiantWhale(worldX, worldY, pad = 0) {
    const solidLayer = this.layers?.solid;
    if (!solidLayer || solidLayer.size === 0) return false;
    const ts = this.tileSize || 64;
    // Escaneia uma pequena janela ao redor do ponto (a baleia gigante ocupa ~8.5 x 4.8 tiles)
    const centerTx = Math.floor(worldX / ts);
    const centerTy = Math.floor(worldY / ts);
    const seenRoots = new Set();

    for (let ty = centerTy - 5; ty <= centerTy + 5; ty++) {
      for (let tx = centerTx - 6; tx <= centerTx + 6; tx++) {
        const cell = solidLayer.get(this.getKey(tx, ty));
        if (!cell || !String(cell.tileId || '').startsWith('struct_barnabe_ferry')) continue;
        const rx = cell.rootX ?? tx;
        const ry = cell.rootY ?? ty;
        const rk = `${rx},${ry}`;
        if (seenRoots.has(rk)) continue;
        seenRoots.add(rk);

        const { cx: whaleCx, cy: whaleCy, width, height } = dockPose(this, rx, ry, cell.flipX, cell.tileId);
        const rxSemi = width * 0.43 + pad;
        const rySemi = height * 0.37 + pad;
        const nx = (worldX - whaleCx) / rxSemi;
        const ny = (worldY - whaleCy) / rySemi;
        if (nx * nx + ny * ny <= 1.0) {
          return true;
        }
      }
    }
    return false;
  }

  isRectOverGiantWhale(x, y, w, h) {
    const cx = x + w * 0.5;
    const cy = y + h * 0.5;
    const pad = Math.max(w, h) * 0.35;
    return this.isPointOverGiantWhale(cx, cy, pad);
  }

  // Check if world coordinate is over magma/lava (for fire dragons, heat damage, embers, and physics)
  isMagmaAt(worldX, worldY, assetLoader = null) {
    const tx = Math.floor(worldX / this.tileSize);
    const ty = Math.floor(worldY / this.tileSize);
    const key = this.getKey(tx, ty);

    // Check if covered by bridges or solid structures
    const upperLayers = ['solid', 'decor', 'top', 'overhead'];
    for (const layerName of upperLayers) {
      const cell = this.layers[layerName]?.get(key);
      if (cell && cell.tileId) {
        const id = cell.tileId.toLowerCase();
        if (isWaterfallTile(id)) continue;
        // Flat decorative overlays (shadows, burnt grass, flowers) never act as bridges over magma
        if (id.startsWith('tile_decor_') || id.startsWith('flower') || id === 'tall-grass' || id.startsWith('mushroom')) continue;
        const isMagmaTile = id === 'magma-animated' || id === 'magma-stylized' || id.includes('magma') || id.includes('lava');
        if (!isMagmaTile) return false;
      }
    }

    const groundCell = this.layers.ground?.get(key);
    if (groundCell && groundCell.tileId) {
      const id = groundCell.tileId.toLowerCase();
      if (id === 'magma-animated' || id === 'magma-stylized' || id.includes('magma') || id.includes('lava')) {
        return true;
      }
      if (assetLoader) {
        const meta = assetLoader.getTileMetadata(groundCell.tileId);
        if (meta && (meta.isMagma || meta.category === 'Magma' || meta.category === 'Lava')) return true;
      }
    }

    return false;
  }

  // Move an asset (single or multi-tile) placed at (x, y) from fromLayer to toLayer
  moveTileLayer(x, y, fromLayer, toLayer, assetLoader = null) {
    if (!this.layers[fromLayer] || !this.layers[toLayer] || fromLayer === toLayer) return false;

    const cell = this.getTile(fromLayer, x, y);
    if (!cell) return false;

    const rootX = (cell.rootX !== undefined) ? cell.rootX : x;
    const rootY = (cell.rootY !== undefined) ? cell.rootY : y;
    const rootCell = this.getTile(fromLayer, rootX, rootY) || cell;
    const tileMeta = assetLoader ? assetLoader.getTileMetadata(rootCell.tileId) : null;
    const rotation = rootCell.rotation || 0;
    const flipX = !!rootCell.flipX;
    const collider = rootCell.collider || null;
    const depthOffset = (rootCell.depthOffset !== undefined) ? rootCell.depthOffset : null;
    const tileId = rootCell.tileId;

    // 1. Delete from old layer
    this.deleteTile(rootX, rootY, fromLayer, assetLoader);

    // 2. Place in new layer
    if (tileMeta && ((tileMeta.gridW && tileMeta.gridW > 1) || (tileMeta.gridH && tileMeta.gridH > 1))) {
      this.placeMultiTile(toLayer, rootX, rootY, tileMeta, rotation, flipX, collider, depthOffset);
    } else {
      this.setTile(toLayer, rootX, rootY, tileId, true, rootX, rootY, rotation, flipX, collider, depthOffset);
    }

    // Preserve extra metadata (e.g. dragon level, isCharacter)
    const placedRoot = this.getTile(toLayer, rootX, rootY);
    if (placedRoot) {
      if (rootCell.level !== undefined) placedRoot.level = rootCell.level;
      if (rootCell.isCharacter !== undefined) placedRoot.isCharacter = rootCell.isCharacter;
    }

    return true;
  }

  // Swap assets between fromLayer and toLayer at (x, y); if toLayer is empty, moves the asset there
  swapTileLayers(x, y, fromLayer, toLayer, assetLoader = null) {
    if (!this.layers[fromLayer] || !this.layers[toLayer] || fromLayer === toLayer) {
      return { success: false, swapped: false };
    }

    const cellA = this.getTile(fromLayer, x, y);
    if (!cellA) return { success: false, swapped: false };

    const cellB = this.getTile(toLayer, x, y);
    if (!cellB) {
      const moved = this.moveTileLayer(x, y, fromLayer, toLayer, assetLoader);
      return { success: moved, swapped: false };
    }

    const snapshotCell = (layerName, cell) => {
      const rootX = (cell.rootX !== undefined) ? cell.rootX : x;
      const rootY = (cell.rootY !== undefined) ? cell.rootY : y;
      const rootCell = this.getTile(layerName, rootX, rootY) || cell;
      const tileMeta = assetLoader ? assetLoader.getTileMetadata(rootCell.tileId) : null;
      return {
        rootX,
        rootY,
        tileMeta,
        tileId: rootCell.tileId,
        rotation: rootCell.rotation || 0,
        flipX: !!rootCell.flipX,
        collider: rootCell.collider || null,
        depthOffset: (rootCell.depthOffset !== undefined) ? rootCell.depthOffset : null,
        level: rootCell.level,
        isCharacter: rootCell.isCharacter
      };
    };

    const snapA = snapshotCell(fromLayer, cellA);
    const snapB = snapshotCell(toLayer, cellB);

    // 1. Remove both from their current layers
    this.deleteTile(snapA.rootX, snapA.rootY, fromLayer, assetLoader);
    this.deleteTile(snapB.rootX, snapB.rootY, toLayer, assetLoader);

    // 2. Place each snapshot into the opposite layer
    const placeSnap = (targetLayer, snap) => {
      if (snap.tileMeta && ((snap.tileMeta.gridW && snap.tileMeta.gridW > 1) || (snap.tileMeta.gridH && snap.tileMeta.gridH > 1))) {
        this.placeMultiTile(targetLayer, snap.rootX, snap.rootY, snap.tileMeta, snap.rotation, snap.flipX, snap.collider, snap.depthOffset);
      } else {
        this.setTile(targetLayer, snap.rootX, snap.rootY, snap.tileId, true, snap.rootX, snap.rootY, snap.rotation, snap.flipX, snap.collider, snap.depthOffset);
      }
      const placed = this.getTile(targetLayer, snap.rootX, snap.rootY);
      if (placed) {
        if (snap.level !== undefined) placed.level = snap.level;
        if (snap.isCharacter !== undefined) placed.isCharacter = snap.isCharacter;
      }
    };

    placeSnap(toLayer, snapA);
    placeSnap(fromLayer, snapB);

    return { success: true, swapped: true };
  }

  // Erases from top to bottom according to dynamic layer order
  deleteTile(x, y, activeLayer = 'all', assetLoader = null) {
    // 1. If activeLayer is 'all', check if there is an invisible barrier/collider at this cell first
    if (activeLayer === 'all') {
      // Check colliders layer or any layer containing an invisible collider
      const layersToCheckColliders = ['colliders', ...this.layerOrder];
      for (const layerName of layersToCheckColliders) {
        const layer = this.layers[layerName];
        if (!layer) continue;
        const cell = layer.get(this.getKey(x, y));
        if (cell) {
          const meta = assetLoader ? assetLoader.getTileMetadata(cell.tileId) : null;
          const isInvisible = (cell.tileId && cell.tileId.startsWith('invisible-collider')) || (meta && meta.isInvisibleAsset);
          if (isInvisible || layerName === 'colliders') {
            const rootX = (cell.rootX !== undefined) ? cell.rootX : x;
            const rootY = (cell.rootY !== undefined) ? cell.rootY : y;
            let gw = 1;
            let gh = 1;
            if (meta) {
              const isRotated90or270 = (cell.rotation === 90 || cell.rotation === 270);
              gw = isRotated90or270 ? (meta.gridH || 1) : (meta.gridW || 1);
              gh = isRotated90or270 ? (meta.gridW || 1) : (meta.gridH || 1);
            }
            for (let dy = 0; dy < gh; dy++) {
              for (let dx = 0; dx < gw; dx++) {
                layer.delete(this.getKey(rootX + dx, rootY + dy));
              }
            }
            return; // Successfully deleted ONLY the invisible collider!
          }
        }
      }
    }

    // 2. Standard layer deletion
    const topToBottom = [...this.layerOrder].reverse();
    const layersToCheck = (activeLayer === 'all') 
      ? topToBottom 
      : [activeLayer, ...topToBottom];

    const checkedLayers = new Set();

    for (const layerName of layersToCheck) {
      if (checkedLayers.has(layerName)) continue;
      checkedLayers.add(layerName);

      const layer = this.layers[layerName];
      if (!layer) continue;

      const cell = layer.get(this.getKey(x, y));
      if (cell) {
        const rootX = (cell.rootX !== undefined) ? cell.rootX : x;
        const rootY = (cell.rootY !== undefined) ? cell.rootY : y;
        
        let gw = 1;
        let gh = 1;

        if (assetLoader) {
          const meta = assetLoader.getTileMetadata(cell.tileId);
          if (meta) {
            const isRotated90or270 = (cell.rotation === 90 || cell.rotation === 270);
            gw = isRotated90or270 ? (meta.gridH || 1) : (meta.gridW || 1);
            gh = isRotated90or270 ? (meta.gridW || 1) : (meta.gridH || 1);
          }
        }

        // Clear all grid cells occupied by this structure
        for (let dy = 0; dy < gh; dy++) {
          for (let dx = 0; dx < gw; dx++) {
            const ox = rootX + dx;
            const oy = rootY + dy;
            const key = this.getKey(ox, oy);
            const occupied = layer.get(key);
            if (!occupied || (occupied.rootX ?? ox) !== rootX || (occupied.rootY ?? oy) !== rootY) continue;
            if (occupied.underlay) layer.set(key, occupied.underlay);
            else layer.delete(key);
          }
        }
        this.invalidateSpatialCaches();
        return;
      }
    }
    this.invalidateSpatialCaches();
  }

  update(deltaTime) {
    this.waterTimer += deltaTime;
    this.waterWaveTime += deltaTime;
    if (this.waterTimer >= this.waterFrameDuration) {
      this.waterTimer = 0;
      this.waterAnimFrame = (this.waterAnimFrame + 1) % 24; // Common cycle for 8-frame water and 6-frame fire
    }

    // Update Temporary Ice Bridges Melting & Puddles Drying Cycle
    const now = Date.now();
    for (const [key, ice] of this.temporaryIceTiles.entries()) {
      if (now >= ice.expiresAt) {
        // Revert back to original water tile
        this.setTile('ground', ice.tx, ice.ty, ice.originalTileId || 'water-animated');
        this.temporaryIceTiles.delete(key);
      }
    }

    for (const [key, puddle] of this.temporaryPuddleTiles.entries()) {
      if (now >= puddle.expiresAt) {
        this.temporaryPuddleTiles.delete(key);
      }
    }

    // Update Ground Items floating physics & sparkle particles
    const dt = Math.min(deltaTime / 1000, 0.1);
    this.updateGroundItems(dt);
  }

  // =========================================================================
  // GROUND ITEMS & COLLECTIBLES SYSTEM ([F] to Pickup)
  // =========================================================================

  spawnGroundItem(itemId = 'stone', name = 'Pedra', count = 1, worldX = 0, worldY = 0, desc = null) {
    const id = `drop_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    this.groundItems.set(id, {
      id,
      itemId,
      name,
      count,
      desc: desc || this.inferGroundItemDesc(itemId),
      x: worldX,
      y: worldY,
      floatTimer: Math.random() * Math.PI * 2,
      spawnTime: Date.now()
    });

    const particleColor = itemId === 'stone'
      ? '#a8a29e'
      : (itemId.includes('wood') ? '#b45309' : (itemId.includes('seed') ? '#15803d' : '#19c8b9'));

    // Particle burst upon spawning item
    for (let i = 0; i < 8; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * 35;
      this.groundParticles.push({
        x: worldX,
        y: worldY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        color: particleColor,
        size: 3 + Math.random() * 3,
        life: 0,
        maxLife: 0.5 + Math.random() * 0.3
      });
    }
    return id;
  }

  inferGroundItemDesc(itemId = '') {
    const id = String(itemId).toLowerCase();
    if (id === 'wood_pine') return 'Madeira aromática colhida dos pinheiros da ilha.';
    if (id === 'wood_log' || id.includes('wood')) return 'Tora de madeira nobre colhida das árvores da ilha para fabricação.';
    if (id === 'seed_pine_cone') return 'Pinha fértil colhida de pinheiros, pronta para replantio.';
    if (id === 'seed_oak_sapling') return 'Muda jovem de carvalho pronta para reflorestar a ilha.';
    if (id.includes('seed')) return 'Semente natural coletada na ilha.';
    if (id.includes('stone') || id.includes('ore')) return 'Recurso mineral obtido de rochas da ilha.';
    return 'Recurso natural coletado na ilha.';
  }

  getTreeDropProfile(tileId = '') {
    const id = String(tileId).toLowerCase();
    if (id === 'tree-2' || id === 'nature_pine_tree' || id.includes('pine')) {
      return {
        leafColor: '#0f766e',
        drops: [
          { itemId: 'wood_pine', name: 'Madeira de Pinheiro', count: 2, chance: 1.0 },
          { itemId: 'wood_log', name: 'Tora', count: 1, chance: 1.0 },
          { itemId: 'seed_pine_cone', name: 'Pinha', count: 1, chance: 0.5 }
        ]
      };
    }
    if (id === 'tree-1' || id === 'nature_oak_tree' || id.includes('oak')) {
      return {
        leafColor: '#15803d',
        drops: [
          { itemId: 'wood_log', name: 'Tora', count: 2, chance: 1.0 },
          { itemId: 'seed_oak_sapling', name: 'Muda de Carvalho', count: 1, chance: 0.5 }
        ]
      };
    }
    return {
      leafColor: '#15803d',
      drops: [
        { itemId: 'wood_log', name: 'Tora', count: 2, chance: 1.0 }
      ]
    };
  }

  pickupNearbyGroundItem(playerX, playerY, inventorySystem = null, soundFX = null, radius = 64) {
    if (!this.groundItems || this.groundItems.size === 0) return { success: false };

    const px = playerX + 32;
    const py = playerY + 32;
    let closestItem = null;
    let closestDist = radius;

    for (const item of this.groundItems.values()) {
      const dist = Math.hypot(item.x - px, item.y - py);
      if (dist <= closestDist) {
        closestDist = dist;
        closestItem = item;
      }
    }

    if (closestItem) {
      let inventoryResult = null;
      if (inventorySystem) {
        const isSeed = String(closestItem.itemId || '').includes('seed');
        inventoryResult = inventorySystem.addItem(closestItem.itemId, closestItem.count, {
          name: closestItem.name,
          category: isSeed ? 'seed' : 'resource',
          desc: closestItem.desc || this.inferGroundItemDesc(closestItem.itemId)
        });
        if (!inventoryResult.success) {
          return {
            success: false,
            bagFull: true,
            reason: inventoryResult.reason || 'Sua bolsa está cheia!',
            item: closestItem
          };
        }
      }

      this.groundItems.delete(closestItem.id);

      if (soundFX) {
        if (typeof soundFX.playPop === 'function') soundFX.playPop(1.4);
        else if (typeof soundFX.playPickUp === 'function') soundFX.playPickUp();
      }

      // Pickup poof sparkle particles
      for (let i = 0; i < 10; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 30 + Math.random() * 40;
        this.groundParticles.push({
          x: closestItem.x,
          y: closestItem.y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 25,
          color: '#fbbf24',
          size: 2.5 + Math.random() * 2.5,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.25
        });
      }

      return { success: true, item: closestItem, inventoryResult };
    }

    return { success: false };
  }

  updateGroundItems(dt) {
    if (this.groundItems && this.groundItems.size > 0) {
      for (const item of this.groundItems.values()) {
        item.floatTimer += dt;
      }
    }

    if (this.groundParticles && this.groundParticles.length > 0) {
      for (let i = this.groundParticles.length - 1; i >= 0; i--) {
        const p = this.groundParticles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.groundParticles.splice(i, 1);
        } else {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 60 * dt; // Gravity
        }
      }
    }
  }

  renderGroundItems(ctx, assetLoader, camera, playerX, playerY) {
    if (!this.groundItems || this.groundItems.size === 0) {
      // Render particles even if items are picked up
      if (this.groundParticles && this.groundParticles.length > 0) {
        this.renderGroundParticles(ctx);
      }
      return;
    }

    const px = playerX + 32;
    const py = playerY + 32;

    for (const item of this.groundItems.values()) {
      const bobY = Math.sin(item.floatTimer * 3.8) * 3.5;
      const drawX = item.x;
      const drawY = item.y + bobY;

      ctx.save();

      // 1. Soft ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
      ctx.beginPath();
      ctx.ellipse(item.x, item.y + 12, 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      const sprite = assetLoader.getImage(getIslandItemImage(assetLoader, { id: item.itemId }));
      if (sprite) {
        const scale = 32 / Math.max(sprite.width, sprite.height);
        const width = sprite.width * scale;
        const height = sprite.height * scale;
        ctx.drawImage(sprite, drawX - width / 2, drawY - height / 2, width, height);
      } else {
        // Generic round token
        ctx.fillStyle = '#19c8b9';
        ctx.strokeStyle = '#0f8e83';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(drawX, drawY, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // 3. Proximity Interactive Pill Indicator (Animal Island UI Standard)
      // No mobile a pílula [F] não aparece: o botão flutuante "Coletar" fica sobre o item.
      const isMobileDevice = typeof document !== 'undefined' &&
        document.body.classList.contains('is-mobile-device');
      const distToPlayer = Math.hypot(item.x - px, item.y - py);
      if (!isMobileDevice && distToPlayer <= 64) {
        const pillY = drawY - 26;
        const text = `Pegar ${item.name}`;

        ctx.font = 'bold 11px "Nunito", sans-serif';
        const textMetrics = ctx.measureText(text);
        const pillW = textMetrics.width + 36;
        const pillH = 22;
        const pillX = drawX - pillW / 2;

        // 3D Depth Shadow
        ctx.fillStyle = '#0f8e83';
        ctx.beginPath();
        ctx.roundRect(pillX, pillY + 2.5, pillW, pillH, 50);
        ctx.fill();

        // Main Parchment Pill
        ctx.fillStyle = '#fdfbf7';
        ctx.strokeStyle = '#19c8b9';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(pillX, pillY, pillW, pillH, 50);
        ctx.fill();
        ctx.stroke();

        // Key [F] Badge
        ctx.fillStyle = '#19c8b9';
        ctx.beginPath();
        ctx.roundRect(pillX + 3, pillY + 3, 16, 16, 50);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px "Nunito", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('F', pillX + 11, pillY + 11);

        // Prompt Label
        ctx.fillStyle = '#7a583e';
        ctx.font = 'bold 11px "Nunito", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, pillX + 23, pillY + 11);
      }

      ctx.restore();
    }

    if (this.groundParticles && this.groundParticles.length > 0) {
      this.renderGroundParticles(ctx);
    }
  }

  renderGroundParticles(ctx) {
    ctx.save();
    for (const p of this.groundParticles) {
      const alpha = 1.0 - (p.life / p.maxLife);
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = p.color || '#fbbf24';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // =========================================================================
  // ELEMENTAL DRAGON TERRAIN INTERACTIONS (ECOLOGICAL & REVERSIBLE)
  // =========================================================================

  // 1. Stone / Earth Dragon Strikes (Break into small rocks -> drop stones with [F] Pickup)
  interactStoneDragonAt(worldX, worldY, radius = 48, assetLoader = null) {
    const affected = [];
    const minTx = Math.floor((worldX - radius) / this.tileSize);
    const maxTx = Math.floor((worldX + radius) / this.tileSize);
    const minTy = Math.floor((worldY - radius) / this.tileSize);
    const maxTy = Math.floor((worldY + radius) / this.tileSize);

    const layers = ['solid', 'decor'];
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const cx = tx * this.tileSize + 32;
        const cy = ty * this.tileSize + 32;
        if (Math.hypot(cx - worldX, cy - worldY) <= radius) {
          for (const layerName of layers) {
            const cell = this.getTile(layerName, tx, ty);
            if (cell && cell.tileId) {
              const id = cell.tileId.toLowerCase();

              // Stage 1: Large Rock / Boulder -> Break into Smaller Rock (NEVER break Sokoban puzzle boulders!)
              if (id === 'struct_volcanic_push_boulder' || id === 'struct_volcanic_reset_totem') continue;
              if (id === 'rock-1' || id.includes('boulder') || id.includes('rock_large') || id.includes('rock-large')) {
                const nextRock = id.includes('iron')
                  ? 'iron_ore'
                  : id.includes('volcanic')
                    ? 'nature_rock_volcanic'
                    : (id.includes('ice') || id.includes('glacial'))
                      ? 'nature_rock_ice'
                      : id.includes('storm')
                        ? 'nature_rock_storm'
                        : 'rock-2';
                this.setTile(layerName, tx, ty, nextRock);
                affected.push({ x: cx, y: cy, from: cell.tileId, to: nextRock, stage: 1 });

                // Dust and pebble particles
                for (let k = 0; k < 6; k++) {
                  this.groundParticles.push({
                    x: cx,
                    y: cy,
                    vx: (Math.random() - 0.5) * 40,
                    vy: -15 - Math.random() * 25,
                    color: id.includes('iron') ? '#94a3b8' : '#78716c',
                    size: 2.5 + Math.random() * 2,
                    life: 0,
                    maxLife: 0.4
                  });
                }
                break;
              }
              // Stage 2: Small Rock ('rock-2' or small stone / iron_ore) -> Break tile & Spawn Collectible Drop Item
              else if (id === 'rock-2' || id.includes('rock') || id.includes('stone') || id.includes('ore') || id.includes('mineral')) {
                // Skip decorative sea stacks in deep water (cannot be broken while standing on land)
                if (id.includes('sea_rock') || id.includes('sea_iron')) continue;
                this.deleteTile(tx, ty, layerName, assetLoader);
                const isIron = id.includes('iron') || id.includes('ore');
                const dropId = isIron ? 'iron_ore' : 'stone';
                const dropName = isIron ? 'Minério de Ferro' : 'Pedra';
                this.spawnGroundItem(dropId, dropName, 1, cx, cy);
                affected.push({ x: cx, y: cy, from: cell.tileId, spawned: dropId, stage: 2 });
                // Recompute Storm Archipelago lightning beams immediately when a blocking rock breaks!
                if (typeof this.recomputeStormCircuits === 'function') {
                  this.recomputeStormCircuits();
                }

                // Fracturing rock particles
                for (let k = 0; k < 10; k++) {
                  this.groundParticles.push({
                    x: cx,
                    y: cy,
                    vx: (Math.random() - 0.5) * 60,
                    vy: -20 - Math.random() * 30,
                    color: '#a8a29e',
                    size: 3 + Math.random() * 2.5,
                    life: 0,
                    maxLife: 0.5
                  });
                }
                break;
              }
            }
          }
        }
      }
    }
    return affected;
  }

  // 2. Wind Dragon Strikes (Trees -> Stumps -> Sprouts, Flowers -> Small Flowers, Bushes -> Plain Bushes)
  interactWindDragonAt(worldX, worldY, radius = 48, assetLoader = null) {
    const affected = [];
    const processedRoots = new Set();
    const minTx = Math.floor((worldX - radius) / this.tileSize);
    const maxTx = Math.floor((worldX + radius) / this.tileSize);
    const minTy = Math.floor((worldY - radius) / this.tileSize);
    const maxTy = Math.floor((worldY + radius) / this.tileSize);

    const layers = ['solid', 'decor', 'overhead'];
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const cx = tx * this.tileSize + 32;
        const cy = ty * this.tileSize + 32;
        if (Math.hypot(cx - worldX, cy - worldY) <= radius) {
          for (const layerName of layers) {
            const cell = this.getTile(layerName, tx, ty);
            if (cell && cell.tileId) {
              const id = cell.tileId.toLowerCase();

              // 1. Trees ('tree-1', 'tree-2', 'nature_oak_tree', 'nature_pine_tree', palms) -> Clear full footprint, spawn Stump at trunk base & drop materials
              if (id.includes('tree') || id.includes('pine') || id.includes('palm')) {
                const rootX = (cell.rootX !== undefined) ? cell.rootX : tx;
                const rootY = (cell.rootY !== undefined) ? cell.rootY : ty;
                const rootKey = `${layerName}:${rootX},${rootY}`;
                if (processedRoots.has(rootKey)) break;
                processedRoots.add(rootKey);

                const originalTileId = cell.tileId;
                const meta = assetLoader ? assetLoader.getTileMetadata(originalTileId) : null;
                const isKnown2x3Tree = id === 'tree-1' || id === 'tree-2' || id === 'nature_oak_tree' || id === 'nature_pine_tree';
                const isRotated90or270 = (cell.rotation === 90 || cell.rotation === 270);
                const gw = meta
                  ? (isRotated90or270 ? (meta.gridH || 1) : (meta.gridW || 1))
                  : (isKnown2x3Tree ? 2 : 1);
                const gh = meta
                  ? (isRotated90or270 ? (meta.gridW || 1) : (meta.gridH || 1))
                  : (isKnown2x3Tree ? 3 : 1);

                // Clear the full multi-tile tree footprint so no ghost canopy cells remain
                const layer = this.layers[layerName];
                if (layer) {
                  for (let dy = 0; dy < gh; dy++) {
                    for (let dx = 0; dx < gw; dx++) {
                      layer.delete(this.getKey(rootX + dx, rootY + dy));
                    }
                  }
                }

                // Place the 1x1 stump at the tree's trunk base (bottom row)
                const stumpX = rootX + Math.floor((gw - 1) / 2);
                const stumpY = rootY + gh - 1;
                this.setTile(layerName, stumpX, stumpY, 'stump');

                const trunkWorldX = (rootX + gw / 2) * this.tileSize;
                const trunkWorldY = (stumpY + 0.5) * this.tileSize;

                // Drop tree-specific crafting materials around the stump
                const profile = this.getTreeDropProfile(originalTileId);
                const spawnedDrops = [];
                profile.drops.forEach((drop, idx) => {
                  if (drop.chance >= 1.0 || Math.random() <= drop.chance) {
                    const angle = (idx * 2.1) + (Math.random() * 0.6 - 0.3);
                    const dist = 20 + idx * 8;
                    const dropX = trunkWorldX + Math.cos(angle) * dist;
                    const dropY = trunkWorldY + Math.sin(angle) * (dist * 0.65);
                    this.spawnGroundItem(drop.itemId, drop.name, drop.count, dropX, dropY);
                    spawnedDrops.push({ itemId: drop.itemId, name: drop.name, count: drop.count });
                  }
                });

                affected.push({
                  x: trunkWorldX,
                  y: trunkWorldY,
                  from: originalTileId,
                  to: 'stump',
                  stumpTile: { x: stumpX, y: stumpY },
                  drops: spawnedDrops
                });

                // Swirling leaf particles at the felled tree trunk
                for (let k = 0; k < 10; k++) {
                  this.groundParticles.push({
                    x: trunkWorldX + (Math.random() - 0.5) * 32,
                    y: trunkWorldY - 24,
                    vx: (Math.random() - 0.5) * 55,
                    vy: -22 - Math.random() * 25,
                    color: profile.leafColor,
                    size: 3 + Math.random() * 2,
                    life: 0,
                    maxLife: 0.65
                  });
                }
                break;
              }
              // 2. Stumps ('stump') -> Pruned/germinated by wind into Sprouts ('sprout') + drop 1 wood_log
              else if (id.includes('stump')) {
                this.setTile(layerName, tx, ty, 'sprout');
                this.spawnGroundItem('wood_log', 'Tora', 1, cx, cy);
                affected.push({
                  x: cx,
                  y: cy,
                  from: cell.tileId,
                  to: 'sprout',
                  drops: [{ itemId: 'wood_log', name: 'Tora', count: 1 }]
                });

                for (let k = 0; k < 6; k++) {
                  this.groundParticles.push({
                    x: cx,
                    y: cy,
                    vx: (Math.random() - 0.5) * 35,
                    vy: -15 - Math.random() * 15,
                    color: '#84cc16',
                    size: 2.5 + Math.random() * 2,
                    life: 0,
                    maxLife: 0.5
                  });
                }
                break;
              }
              // 3. Flowers ('flower-blue', 'flower-red', 'flower-white') -> Small Flowers ('flower-small-1')
              else if (id.includes('flower') && !id.includes('small')) {
                this.setTile(layerName, tx, ty, 'flower-small-1');
                affected.push({ x: cx, y: cy, from: cell.tileId, to: 'flower-small-1' });

                for (let k = 0; k < 6; k++) {
                  this.groundParticles.push({
                    x: cx,
                    y: cy,
                    vx: (Math.random() - 0.5) * 40,
                    vy: -15 - Math.random() * 20,
                    color: '#f472b6',
                    size: 2.5 + Math.random() * 2,
                    life: 0,
                    maxLife: 0.5
                  });
                }
                break;
              }
              // 4. Colorful Bushes ('bush-blue', 'bush-red', 'bush-white') -> Standard Green Bush ('bush')
              else if (id.startsWith('bush-') || (id.includes('bush') && id !== 'bush')) {
                this.setTile(layerName, tx, ty, 'bush');
                affected.push({ x: cx, y: cy, from: cell.tileId, to: 'bush' });

                for (let k = 0; k < 6; k++) {
                  this.groundParticles.push({
                    x: cx,
                    y: cy,
                    vx: (Math.random() - 0.5) * 40,
                    vy: -15 - Math.random() * 20,
                    color: '#10b981',
                    size: 2.5 + Math.random() * 2,
                    life: 0,
                    maxLife: 0.5
                  });
                }
                break;
              }
            }
          }
        }
      }
    }
    return affected;
  }

  // Backwards-compatible terrain aliases that redirect safely to ecological interactions
  destroyVegetationAt(worldX, worldY, radius = 48, assetLoader = null) {
    return this.interactWindDragonAt(worldX, worldY, radius, assetLoader);
  }

  destroyRockAt(worldX, worldY, radius = 48, assetLoader = null) {
    return this.interactStoneDragonAt(worldX, worldY, radius, assetLoader);
  }

  // 3. Evaporate Water & Puddles into Dry Soil (Fire, Solar Heat)
  evaporateWaterAt(worldX, worldY, radius = 48, assetLoader = null) {
    const evaporated = [];
    const minTx = Math.floor((worldX - radius) / this.tileSize);
    const maxTx = Math.floor((worldX + radius) / this.tileSize);
    const minTy = Math.floor((worldY - radius) / this.tileSize);
    const maxTy = Math.floor((worldY + radius) / this.tileSize);

    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const cx = tx * this.tileSize + 32;
        const cy = ty * this.tileSize + 32;
        if (Math.hypot(cx - worldX, cy - worldY) <= radius) {
          const key = this.getKey(tx, ty);
          if (this.temporaryPuddleTiles.has(key)) {
            this.temporaryPuddleTiles.delete(key);
            evaporated.push({ x: cx, y: cy, type: 'puddle' });
          }
          // Permanent water and magma tiles are protected from dragon skill destruction
        }
      }
    }
    return evaporated;
  }

  // 4. Freeze Water — Permanent water & magma tiles are protected from dragon skill destruction
  freezeWaterAt(worldX, worldY, radius = 48, durationSeconds = 10, assetLoader = null) {
    return [];
  }

  // 5. Create Water Puddles on Soil / Grass (Water, Ocean, Rain) — never over water or magma
  createPuddleAt(worldX, worldY, radius = 48, durationSeconds = 14) {
    const puddles = [];
    const minTx = Math.floor((worldX - radius) / this.tileSize);
    const maxTx = Math.floor((worldX + radius) / this.tileSize);
    const minTy = Math.floor((worldY - radius) / this.tileSize);
    const maxTy = Math.floor((worldY + radius) / this.tileSize);

    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const cx = tx * this.tileSize + 32;
        const cy = ty * this.tileSize + 32;
        if (Math.hypot(cx - worldX, cy - worldY) <= radius) {
          const key = this.getKey(tx, ty);
          const gId = (this.layers.ground?.get(key)?.tileId || '').toLowerCase();
          if (gId.includes('water') || gId.includes('magma') || gId.includes('lava')) continue;
          this.temporaryPuddleTiles.set(key, {
            tx,
            ty,
            expiresAt: Date.now() + durationSeconds * 1000
          });
          puddles.push({ x: cx, y: cy, tx, ty });
        }
      }
    }
    return puddles;
  }

  // 6. Fire / Magma Dragon Field Move: Melt Eternal Ice Walls & Light Ancient Braziers
  interactFireDragonAt(worldX, worldY, radius = 56) {
    const result = { melted: [], litBraziers: [] };
    const minTx = Math.floor((worldX - radius) / this.tileSize);
    const maxTx = Math.floor((worldX + radius) / this.tileSize);
    const minTy = Math.floor((worldY - radius) / this.tileSize);
    const maxTy = Math.floor((worldY + radius) / this.tileSize);
    let mutated = false;

    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const cx = tx * this.tileSize + 32;
        const cy = ty * this.tileSize + 32;
        if (Math.hypot(cx - worldX, cy - worldY) > radius) continue;
        const key = this.getKey(tx, ty);
        const solidCell = this.layers.solid?.get(key);
        if (!solidCell) continue;
        if (solidCell.tileId === 'struct_eternal_ice_wall') {
          this.layers.solid.delete(key);
          mutated = true;
          result.melted.push({ tx, ty, x: cx, y: cy });
        } else if (solidCell.tileId === 'struct_magma_brazier' && !solidCell.lit) {
          solidCell.lit = true;
          result.litBraziers.push({ tx, ty, x: cx, y: cy, puzzleGroup: solidCell.puzzleGroup });
        }
      }
    }
    if (mutated) this.invalidateSpatialCaches();
    return result;
  }

  // 7. Electric / Storm Dragon Field Move: Charge Conductive Thunder Pillars
  interactElectricDragonAt(worldX, worldY, radius = 56) {
    const result = { chargedPillars: [] };
    const minTx = Math.floor((worldX - radius) / this.tileSize);
    const maxTx = Math.floor((worldX + radius) / this.tileSize);
    const minTy = Math.floor((worldY - radius) / this.tileSize);
    const maxTy = Math.floor((worldY + radius) / this.tileSize);

    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const cx = tx * this.tileSize + 32;
        const cy = ty * this.tileSize + 32;
        if (Math.hypot(cx - worldX, cy - worldY) > radius) continue;
        const key = this.getKey(tx, ty);
        const solidCell = this.layers.solid?.get(key);
        if (solidCell && solidCell.tileId === 'struct_thunder_pillar' && solidCell.puzzleGroup && !solidCell.charged) {
          solidCell.charged = true;
          result.chargedPillars.push({ tx, ty, x: cx, y: cy, puzzleGroup: solidCell.puzzleGroup });
        }
      }
    }
    return result;
  }

  /**
   * Universal AABB Collision checker against tile map colliders, solid layers, and water.
   * Used by Player, NPCs, Dragons, and projectiles.
   */
  checkCollision(boxX, boxY, boxW, boxH, assetLoader = null, ignoreWater = false, customLayers = null, ignoreCharacters = false) {
    const tileSize = this.tileSize || 64;
    const padding = 2;
    const startTileX = Math.floor(boxX / tileSize) - padding;
    const endTileX = Math.ceil((boxX + boxW) / tileSize) + padding;
    const startTileY = Math.floor(boxY / tileSize) - padding;
    const endTileY = Math.ceil((boxY + boxH) / tileSize) + padding;

    // Check water on ground layer if not explicitly ignored
    if (!ignoreWater) {
      const centerBoxX = boxX + boxW / 2;
      const centerBoxY = boxY + boxH / 2;
      if (this.isWaterAt(centerBoxX, centerBoxY, assetLoader)) {
        return true; // Water blocks walking entities
      }
    }

    const layersToCheck = customLayers || ['colliders', 'solid', 'characters', 'decor', 'ground', 'overhead'];
    for (const layerName of layersToCheck) {
      const layer = this.layers[layerName];
      if (!layer || layer.size === 0) continue;

      for (let ty = startTileY; ty <= endTileY; ty++) {
        for (let tx = startTileX; tx <= endTileX; tx++) {
          const cell = layer.get(this.getKey(tx, ty));
          if (!cell) continue;

          // Resolve o tile raiz de estruturas multi-tile para checar o colisor correto
          // mesmo quando os pés da entidade estão longe do tile raiz (ex.: casa 4x4).
          let checkCell = cell;
          let checkTx = tx;
          let checkTy = ty;
          if (cell.isRoot === false) {
            const rx = Number.isFinite(cell.rootX) ? cell.rootX : tx;
            const ry = Number.isFinite(cell.rootY) ? cell.rootY : ty;
            const rootCell = layer.get(this.getKey(rx, ry));
            if (!rootCell) continue;
            checkCell = rootCell;
            checkTx = rx;
            checkTy = ry;
          }

          // Se for água ou magma na camada 'ground', mas estiver coberto por píer/ponte/plataforma, não bloqueia
          if (layerName === 'ground') {
            const gId = (checkCell.tileId || '').toLowerCase();
            const isGroundWater = gId === 'water-wind-waker' || gId === 'water-animated' || gId.includes('water') || gId.includes('ocean') || gId.includes('river');
            if (isGroundWater && !this.isWaterAt(tx * tileSize + 32, ty * tileSize + 32, assetLoader)) {
              continue;
            }
            const isGroundMagma = gId === 'magma-animated' || gId === 'magma-stylized' || gId.includes('magma') || gId.includes('lava');
            if (isGroundMagma && !this.isMagmaAt(tx * tileSize + 32, ty * tileSize + 32, assetLoader)) {
              continue;
            }
          }

          const meta = assetLoader ? assetLoader.getTileMetadata(checkCell.tileId) : null;

          // Se ignoreCharacters estiver ativo, ignora células que representam NPCs/Heróis dinâmicos
          if (ignoreCharacters) {
            const lowerId = (checkCell.tileId || '').toLowerCase();
            if (
              layerName === 'characters' ||
              checkCell.isCharacter ||
              meta?.isCharacter ||
              lowerId.startsWith('char_') ||
              lowerId.startsWith('npc_') ||
              lowerId.startsWith('hero_') ||
              lowerId.startsWith('char-') ||
              lowerId.startsWith('npc-') ||
              lowerId.startsWith('hero-')
            ) {
              continue;
            }
          }

          // Escadas, rampas e arcos florais sempre permitem passagem livre (remove colisores fixos)
          const cellKey = this.getKey(checkTx, checkTy);
          const hasStairAtCell = ['ground', 'decor', 'solid', 'overhead'].some((lName) => {
            const c = this.layers[lName]?.get(cellKey);
            const cid = String(c?.tileId || '').toLowerCase();
            return cid.includes('stair') || cid.includes('ramp') || cid.includes('escada') || cid === 'struct_floral_arch';
          });
          if (hasStairAtCell) continue;

          const isInvisibleCollider = (checkCell.tileId && checkCell.tileId.startsWith('invisible-collider')) || (checkCell.tileId && checkCell.tileId.includes('invisible'));
          if (checkCell.isRoot === false && !isInvisibleCollider) continue;

          let col = checkCell.collider || meta?.collider;

          // Fallback for invisible colliders
          if (isInvisibleCollider && (!col || !col.enabled)) {
            if (cell.tileId === 'invisible-collider-top') col = { enabled: true, x: 0, y: 0, w: 64, h: 20 };
            else if (cell.tileId === 'invisible-collider-bottom') col = { enabled: true, x: 0, y: 44, w: 64, h: 20 };
            else if (cell.tileId === 'invisible-collider-left') col = { enabled: true, x: 0, y: 0, w: 20, h: 64 };
            else if (cell.tileId === 'invisible-collider-right') col = { enabled: true, x: 44, y: 0, w: 20, h: 64 };
            else if (cell.tileId === 'invisible-collider-corner-tl') col = { enabled: true, x: 0, y: 0, w: 64, h: 20, boxes: [{ x: 0, y: 0, w: 64, h: 20 }, { x: 0, y: 20, w: 20, h: 44 }] };
            else if (cell.tileId === 'invisible-collider-corner-tr') col = { enabled: true, x: 0, y: 0, w: 64, h: 20, boxes: [{ x: 0, y: 0, w: 64, h: 20 }, { x: 44, y: 20, w: 20, h: 44 }] };
            else if (cell.tileId === 'invisible-collider-corner-bl') col = { enabled: true, x: 0, y: 44, w: 64, h: 20, boxes: [{ x: 0, y: 44, w: 64, h: 20 }, { x: 0, y: 0, w: 20, h: 44 }] };
            else if (cell.tileId === 'invisible-collider-corner-br') col = { enabled: true, x: 0, y: 44, w: 64, h: 20, boxes: [{ x: 0, y: 44, w: 64, h: 20 }, { x: 44, y: 0, w: 20, h: 44 }] };
            else if (cell.tileId === 'invisible-collider-2x2') col = { enabled: true, x: 0, y: 0, w: 128, h: 128 };
            else col = { enabled: true, x: 0, y: 0, w: 64, h: 64 };
          }

          if (!col || !col.enabled) continue;

          const rotation = checkCell.rotation || 0;
          const isRotated90or270 = (rotation === 90 || rotation === 270);
          const baseGridW = meta?.gridW || 1;
          const baseGridH = meta?.gridH || 1;
          const totalW = (isRotated90or270 ? baseGridH : baseGridW) * tileSize;
          const totalH = (isRotated90or270 ? baseGridW : baseGridH) * tileSize;

          const boxesToTest = (Array.isArray(col.boxes) && col.boxes.length > 0)
            ? col.boxes
            : [{ x: col.x || 0, y: col.y || 0, w: col.w || tileSize, h: col.h || tileSize }];

          for (const b of boxesToTest) {
            let relX = b.x || 0;
            let relY = b.y || 0;
            let bW = b.w || tileSize;
            let bH = b.h || tileSize;

            if (rotation === 90) {
              relX = totalH - ((b.y || 0) + (b.h || tileSize));
              relY = b.x || 0;
              bW = b.h || tileSize;
              bH = b.w || tileSize;
            } else if (rotation === 180) {
              relX = totalW - ((b.x || 0) + (b.w || tileSize));
              relY = totalH - ((b.y || 0) + (b.h || tileSize));
            } else if (rotation === 270) {
              relX = b.y || 0;
              relY = totalW - ((b.x || 0) + (b.w || tileSize));
              bW = b.h || tileSize;
              bH = b.w || tileSize;
            }

            const worldBoxX = checkTx * tileSize + relX;
            const worldBoxY = checkTy * tileSize + relY;

            if (
              boxX < worldBoxX + bW &&
              boxX + boxW > worldBoxX &&
              boxY < worldBoxY + bH &&
              boxY + boxH > worldBoxY
            ) {
              return true;
            }
          }
        }
      }
    }
    return false;
  }

  drawWaterfallColumn(ctx, x, y, height, tile, mist = true, size = this.tileSize) {
    const lava = tile.waterfall === 'lava';
    const palette = (lava ? this.magmaRenderer : this.waterWaveRenderer).activePalette;
    const time = this.waterWaveTime;
    for (let row = 0; row < height; row++) {
      const segment = tile.waterfallSegment || waterfallSegment(row, height);
      drawWaterfall(ctx, x, y + row * size, size, segment, time, palette, lava, mist);
    }
  }

  triggerTreeShake(rootX, rootY, durationMs = 550, tileId = null) {
    if (!this._treeShakes) this._treeShakes = new Map();
    const now = performance.now();
    this._treeShakes.set(this.getKey(rootX, rootY), { start: now, end: now + durationMs, tileId });
  }

  drawTileCell(ctx, cell, x, y, assetLoader, isEditor = false, showColliders = true, isReflection = false) {
    if (!cell || !cell.tileId) return;

    const tileMeta = assetLoader.getTileMetadata(cell.tileId);
    if (!tileMeta) return;

    const rotation = cell.rotation || 0;
    const isRotated90or270 = (rotation === 90 || rotation === 270);

    const baseGridW = tileMeta.gridW || 1;
    const baseGridH = tileMeta.gridH || 1;
    const occGridW = isRotated90or270 ? baseGridH : baseGridW;
    const occGridH = isRotated90or270 ? baseGridW : baseGridH;

    const destX = x * this.tileSize;
    const destY = y * this.tileSize;
    const occW = occGridW * this.tileSize;
    const occH = occGridH * this.tileSize;
    const rawW = baseGridW * this.tileSize;
    const rawH = baseGridH * this.tileSize;

    // Invisible Collider assets: Only render in Editor mode when showColliders is active (as semi-transparent barrier or green door trigger)
    if (tileMeta.isInvisibleAsset) {
      if (isEditor && (showColliders || tileMeta.isDoorTrigger)) {
        ctx.save();
        if (tileMeta.isDoorTrigger) {
          const isTent = tileMeta.doorTarget === 'tent';
          ctx.fillStyle = isTent ? 'rgba(245, 158, 11, 0.34)' : 'rgba(25, 200, 185, 0.34)';
          ctx.fillRect(destX, destY, occW, occH);
          ctx.strokeStyle = isTent ? '#d97706' : '#0f8e83';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(destX + 1, destY + 1, occW - 2, occH - 2);
          ctx.fillStyle = '#fdfbf7';
          ctx.font = '900 11px Nunito, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(isTent ? 'TENDA' : 'CASA', destX + occW / 2, destY + occH / 2);
          ctx.restore();
          return;
        }
        const col = cell.collider || tileMeta.collider;
        const boxesToRender = (col && Array.isArray(col.boxes) && col.boxes.length > 0)
          ? col.boxes
          : [{ x: col?.x || 0, y: col?.y || 0, w: col?.w || occW, h: col?.h || occH }];

        for (const b of boxesToRender) {
          const bx = destX + (b.x || 0);
          const by = destY + (b.y || 0);
          const bw = b.w || occW;
          const bh = b.h || occH;

          ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
          ctx.fillRect(bx, by, bw, bh);
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(bx, by, bw, bh);

          // Barrier diagonal stripes
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
          ctx.lineWidth = 2;
          for (let offset = -bh; offset < bw + bh; offset += 14) {
            ctx.beginPath();
            ctx.moveTo(bx + Math.max(0, offset), by + Math.max(0, -offset));
            ctx.lineTo(bx + Math.min(bw, offset + bh), by + Math.min(bh, bh - (offset + bh - bw)));
            ctx.stroke();
          }
        }

        // Center tag
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        let tagText = 'BARRIER';
        if (tileMeta.id.includes('top')) tagText = 'TOP';
        else if (tileMeta.id.includes('bottom')) tagText = 'BOT';
        else if (tileMeta.id.includes('left')) tagText = 'LEFT';
        else if (tileMeta.id.includes('right')) tagText = 'RIGHT';
        else if (tileMeta.id.includes('corner-tl')) tagText = '┌ L-TL';
        else if (tileMeta.id.includes('corner-tr')) tagText = '┐ L-TR';
        else if (tileMeta.id.includes('corner-bl')) tagText = '└ L-BL';
        else if (tileMeta.id.includes('corner-br')) tagText = '┘ L-BR';
        ctx.fillText(tagText, destX + occW / 2, destY + occH / 2);
        ctx.restore();
      }
      return;
    }

    // Special Dragon Entity Canvas Renderer with Level Badge (Play Mode uses dynamic FSM in DragonManager)
    if (tileMeta.isDragon || cell.tileId.startsWith('dragon_')) {
      if (!isEditor) {
        return; // Rendered dynamically by DragonManager FSM
      }
      const level = cell.level || 1;

      ctx.save();
      const isFlipped = !!cell.flipX;
      if (isFlipped) {
        ctx.translate(destX + occW, destY);
        ctx.scale(-1, 1);
      } else {
        ctx.translate(destX, destY);
      }

      // 1. Shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.beginPath();
      ctx.ellipse(32, 54, 18, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      const frames = loadDragonFrames()[cell.tileId]?.flying_side;
      const sprite = frames?.[Math.floor(Date.now() / 100) % frames.length];
      if (sprite?.complete && sprite.naturalWidth) {
        ctx.drawImage(sprite, 0, 0, occW, occH);
      }

      ctx.restore();

      // 7. Overhead Level Badge (Animal Island UI 3D Pill, not flipped - omitted in reflections)
      if (!isReflection) {
        ctx.save();
        const lvlText = `Nv. ${level}`;
        ctx.font = 'bold 11px "Nunito", sans-serif';
        const textMetrics = ctx.measureText(lvlText);
        const badgeW = Math.max(38, textMetrics.width + 12);
        const badgeH = 17;
        const badgeX = destX + 32 - badgeW / 2;
        const badgeY = destY - 28;

        // Badge shadow 3D
        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(badgeX, badgeY + 2, badgeW, badgeH, 8);
        } else {
          ctx.rect(badgeX, badgeY + 2, badgeW, badgeH);
        }
        ctx.fill();

        // Badge body
        ctx.fillStyle = '#fffdf5';
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 8);
        } else {
          ctx.rect(badgeX, badgeY, badgeW, badgeH);
        }
        ctx.fill();

        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#7a583e';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lvlText, destX + 32, badgeY + badgeH / 2);
        ctx.restore();
      }

      return;
    }

    // Modular NPC Entity Cutout Renderer (Human/Anime Stylized with AvatarConfig)
    const lowerTileId = (cell.tileId || '').toLowerCase();
    const isCharacterEntity = (
      lowerTileId.startsWith('npc_') || lowerTileId.startsWith('char_') ||
      lowerTileId.startsWith('hero_') || lowerTileId.startsWith('npc-') ||
      lowerTileId.startsWith('char-') || lowerTileId.startsWith('hero-') ||
      tileMeta.isNPC || tileMeta.isCharacter || cell.isCharacter ||
      !!MASTER_NPC_CONFIGS[cell.tileId]
    ) && !tileMeta.isDragon && !lowerTileId.startsWith('dragon_') && !lowerTileId.startsWith('dragon-');

    if (isCharacterEntity) {
      // No Modo Play, os NPCs e Heróis vivos são atualizados e renderizados dinamicamente pelo NPCManager
      if (!isEditor) {
        return;
      }

      const npcData = getNPCData(cell.tileId);
      const avatarConfig = resolveHeroAppearance(cell.tileId, npcData?.avatarConfig) || (cell.tileId.startsWith('npc_') || cell.tileId.startsWith('char_') ? DEFAULT_AVATAR_CONFIG : null);
      if (avatarConfig && this.avatarRenderer) {
        const avatarScale = 0.38;
        const targetX = destX + 32;
        const targetY = destY + 60 - (265 * avatarScale);
        const animTime = performance.now() / 1000;

        // Render modular animated avatar (idle state)
        this.avatarRenderer.render(
          ctx,
          targetX,
          targetY,
          'south',
          'idle',
          animTime,
          avatarConfig,
          avatarScale
        );

        // Overhead NPC Name Badge & Quest Indicators (omitted in reflections)
        if (!isReflection) {
          ctx.save();
          const nameText = npcData.name || 'NPC';
          ctx.font = 'bold 10.5px "Nunito", sans-serif';
          const textMetrics = ctx.measureText(nameText);
          const badgeW = Math.max(44, textMetrics.width + 16);
          const badgeH = 18;
          const badgeX = destX + 32 - badgeW / 2;
          const badgeY = destY - 58; // Posicionado confortavelmente acima do avatar/cabeça

          // Badge shadow 3D
          ctx.fillStyle = '#7a583e';
          ctx.beginPath();
          if (ctx.roundRect) {
            ctx.roundRect(badgeX, badgeY + 2.5, badgeW, badgeH, 9);
          } else {
            ctx.rect(badgeX, badgeY + 2.5, badgeW, badgeH);
          }
          ctx.fill();

          // Badge body
          ctx.fillStyle = '#fffdf5';
          ctx.beginPath();
          if (ctx.roundRect) {
            ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 9);
          } else {
            ctx.rect(badgeX, badgeY, badgeW, badgeH);
          }
          ctx.fill();

          ctx.strokeStyle = '#c4b89e';
          ctx.lineWidth = 1.6;
          ctx.stroke();

          ctx.fillStyle = '#794f27';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(nameText, destX + 32, badgeY + badgeH / 2);
          ctx.restore();

          // Active Mission Indicator ("!" Animal Island UI Golden Quest Bubble - Apenas quando houver quest disponível agora)
          let hasActiveQuest = false;
          if (!isEditor) {
            const blockly = (typeof window !== 'undefined') ? window.gameBlocklySystem : null;
            hasActiveQuest = hasAvailableQuestForNpc(cell.tileId, blockly);
          }

          if (hasActiveQuest) {
            ctx.save();
            const qBob = Math.sin(animTime * 4.5 + (x * 2 + y)) * 3;
            const qX = destX + 32;
            const qY = badgeY - 16 + qBob;
            const qR = 10;

            // Quest shadow
            ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
            ctx.beginPath();
            ctx.arc(qX, qY + 2.5, qR, 0, Math.PI * 2);
            ctx.fill();

            // Quest 3D bottom edge
            ctx.fillStyle = '#d97706';
            ctx.beginPath();
            ctx.arc(qX, qY + 1.5, qR, 0, Math.PI * 2);
            ctx.fill();

            // Quest bubble body
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath();
            ctx.arc(qX, qY, qR, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.stroke();

            // Exclamation Mark "!"
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 13px "Outfit", "Nunito", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('!', qX, qY + 0.5);
            ctx.restore();
          }
        }

        return;
      }
    }

    // Ambiente de Obra (estilo Animal Pokopia) enquanto uma construção grande está sendo erguida!
    const constructionSite = cell.extraProps?.constructionSite;
    if (constructionSite && Date.now() < (constructionSite.revealAt || constructionSite.finishAt)) {
      if (!isReflection) {
        this.drawConstructionSiteVisual(ctx, destX, destY, rawW, rawH, constructionSite);
      }
      return;
    }

    if (tileMeta.waterfall) {
      ctx.save();
      ctx.translate(destX + occW / 2, destY + occH / 2);
      if (rotation) ctx.rotate(rotation * Math.PI / 180);
      if (cell.flipX) ctx.scale(-1, 1);
      this.drawWaterfallColumn(ctx, -rawW / 2, -rawH / 2, baseGridH, tileMeta, !isReflection);
      ctx.restore();
      return;
    }

    // Wind Waker Water Tile
    if (tileMeta.isWaterWaves || cell.tileId === 'water-wind-waker') {
      if (this.waterWaveRenderer) {
        this.waterWaveRenderer.renderPreview(ctx, destX, destY, this.tileSize, this.waterWaveTime || performance.now());
      } else if (tileMeta.src) {
        const img = assetLoader.getImage(tileMeta.src);
        if (img) ctx.drawImage(img, destX, destY, rawW, rawH);
      }
      return;
    } else if (tileMeta.isMagma || cell.tileId === 'magma-animated' || cell.tileId === 'magma-stylized') {
      // Magma Cel-Shaded Tile
      if (this.magmaRenderer) {
        this.magmaRenderer.renderPreview(ctx, destX, destY, this.tileSize, this.waterWaveTime || performance.now());
      } else if (tileMeta.src) {
        const img = assetLoader.getImage(tileMeta.src);
        if (img) ctx.drawImage(img, destX, destY, rawW, rawH);
      }
      return;
    } else if (cell.tileId.startsWith('tile_ice_wall_')) {
      this.drawAutoIceWall(ctx, destX, destY, x, y, this.tileSize);
      return;
    } else if (cell.tileId.startsWith('struct_barnabe_ferry')) {
      // Baleia Guardiã gigante (~1.7x do barco antigo) animada no cais
      const { cx, cy, west, facing, vertical, dx, dy, width: whaleW, height: whaleH } = dockPose(this, x, y, cell.flipX, cell.tileId);
      const dock = !isEditor && this.whaleDock;
      const selected = dock && dock.x === x && dock.y === y;
      if (dock?.departed && (selected || (dock.arrival?.x === x && dock.arrival?.y === y))) return;
      const opening = selected ? dock.opening : 0;
      const sheet = assetLoader.getImage(DOCK_SHEETS[facing]);
      const img = assetLoader.getImage(tileMeta.src);
      if (img) {
        const nowSec = performance.now() * 0.001;
        const phase = (x * 0.7 + y * 0.3);
        const idle = 1 - opening;
        const bobY = Math.sin(nowSec * 1.85 + phase) * 6 * idle;
        const breath = Math.sin(nowSec * 1.4 + phase) * idle;
        const pitch = Math.sin(nowSec * 1.25 + phase) * 0.024 * idle;

        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.translate(cx + dx * 24 * idle, cy + dy * 24 * idle);

        // 1. Ondas e espuma suaves ao redor da baleia gigante na água
        if (!isReflection) {
          const wavePulse = ((nowSec * 0.55 + phase) % 1 + 1) % 1;
          ctx.save();
          ctx.strokeStyle = 'rgba(224, 247, 250, 0.55)';
          ctx.lineWidth = 3.5;
          ctx.globalAlpha = (1 - wavePulse) * 0.65;
          ctx.beginPath();
          ctx.ellipse(0, 28, whaleW * (0.42 + wavePulse * 0.12), whaleH * (0.28 + wavePulse * 0.09), 0, 0, Math.PI * 2);
          ctx.stroke();

          // Sombra submersa suave sob o corpo da baleia
          ctx.globalAlpha = 0.24;
          ctx.fillStyle = '#183a52';
          ctx.beginPath();
          ctx.ellipse(0, 36, whaleW * 0.41, whaleH * 0.26, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 2. Corpo animado da Baleia Guardiã (flutuando, respirando e balançando suavemente)
        ctx.translate(0, bobY);
        ctx.rotate(pitch);
        ctx.scale((west ? -1 : 1) * (1 + breath * 0.018), 1 - breath * 0.016);
        if (sheet?.naturalWidth) {
          drawDockFrame(ctx, sheet, whaleW, whaleH, nowSec + phase, opening);
        } else {
          ctx.drawImage(img, -whaleW / 2, -whaleH / 2, whaleW, whaleH);
        }

        // 3. Jato suave de névoa do respiradouro a cada ~4.6s
        if (!isReflection) {
          const spoutCycle = ((nowSec + phase) % 4.6 + 4.6) % 4.6;
          if (!opening && spoutCycle < 1.15) {
            const st = spoutCycle / 1.15;
            const spoutX = vertical ? 0 : whaleW * 0.28;
            const spoutY = vertical ? (facing === 'north' ? -1 : 1) * whaleH * 0.22 : -whaleH * 0.26;
            ctx.fillStyle = '#e6f9f6';
            for (let i = 0; i < 4; i++) {
              const p = Math.max(0, st - i * 0.12);
              if (p <= 0 || p >= 0.9) continue;
              const alpha = Math.sin((p / 0.9) * Math.PI) * 0.72;
              const spread = (i % 2 === 0 ? -1 : 1) * (10 + p * 26);
              const rise = p * 54;
              ctx.globalAlpha = alpha;
              ctx.beginPath();
              ctx.arc(spoutX + spread * 0.5, spoutY - rise, 5 + p * 8, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        ctx.restore();
      }
      return;
    } else {
      // Farol da Tempestade usa o sprite estático (desligado quando !cell.charged, e com a única luz giratória quando energizado)
      const skipAnimFrames = cell.tileId === 'struct_storm_lighthouse';
      const frames = skipAnimFrames ? null : tileMeta.frames;
      const framePath = frames?.length ? frames[this.waterAnimFrame % frames.length] : null;
      const img = assetLoader.getImage(framePath) || assetLoader.getImage(tileMeta.src);

      if (img) {
        // Preenche o fundo de falésia atrás de escadas de madeira para que a água do mar nunca vaze nas bordas transparentes
        if (!isReflection && (cell.tileId.startsWith('struct_stairs_wood') || cell.tileId.startsWith('stairs-'))) {
          ctx.fillStyle = '#7c563a';
          ctx.fillRect(destX, destY, rawW, rawH);
        }
        const smoothing = ctx.imageSmoothingEnabled;
        if (tileMeta.isIslandArt) ctx.imageSmoothingEnabled = true;
        const scaleMultiplier = tileMeta.scale || 1.0;
        const drawW = rawW * scaleMultiplier;
        const drawH = rawH * scaleMultiplier;
        const isFlipped = !!cell.flipX;
        const foliageTf = (!isReflection && this.tallGrassSystem)
          ? this.tallGrassSystem.getFoliageTransform(cell.tileId, x, y)
          : null;

        if (foliageTf) {
          ctx.save();
          // Anchor at the bottom-center (roots/trunk base) so the top canopy/leaves sway while base stays planted
          ctx.translate(destX + occW / 2, destY + occH);
          ctx.transform(1, 0, foliageTf.shearX, foliageTf.scaleY, 0, 0);
          if (rotation !== 0) {
            ctx.translate(0, -occH / 2);
            ctx.rotate((rotation * Math.PI) / 180);
            ctx.translate(0, occH / 2);
          }
          if (isFlipped) {
            ctx.scale(-1, 1);
          }
          ctx.drawImage(img, -drawW / 2, -drawH, drawW, drawH);
          ctx.restore();
        } else if (rotation !== 0 || scaleMultiplier !== 1.0 || isFlipped) {
          ctx.save();
          // Translate to center of occupied bounding box
          ctx.translate(destX + occW / 2, destY + occH / 2);
          if (rotation !== 0) {
            ctx.rotate((rotation * Math.PI) / 180);
          }
          if (isFlipped) {
            ctx.scale(-1, 1);
          }
          const seamPad = (rawW === 64 && rawH === 64 && !tileMeta.islandSheets) ? 0.9 : 0;
          ctx.drawImage(img, -drawW / 2 - seamPad / 2, -drawH / 2 - seamPad / 2, drawW + seamPad, drawH + seamPad);
          ctx.restore();
        } else {
          // Add micro overlap to guarantee zero sub-pixel seam lines between adjacent tiles
          const seamPad = (rawW === 64 && rawH === 64 && !tileMeta.islandSheets) ? 0.9 : 0;
          let shakeDx = 0;
          const isShakenTreeTile = Boolean(tileMeta.isTree || /(tree|pine|palm|oak|cherry|arvore)/i.test(cell.tileId || ''));
          if (!isReflection && isShakenTreeTile && this._treeShakes && this._treeShakes.size > 0) {
            const shakeEntry = this._treeShakes.get(this.getKey(x, y));
            if (shakeEntry && (!shakeEntry.tileId || shakeEntry.tileId === cell.tileId)) {
              const nowMs = performance.now();
              if (nowMs >= shakeEntry.end) {
                this._treeShakes.delete(this.getKey(x, y));
              } else {
                const prog = (nowMs - shakeEntry.start) / (shakeEntry.end - shakeEntry.start);
                shakeDx = Math.sin(prog * Math.PI * 8) * 6 * (1 - prog);
              }
            }
          }
          ctx.drawImage(img, destX + shakeDx - seamPad / 2, destY - seamPad / 2, rawW + seamPad, rawH + seamPad);
        }
        ctx.imageSmoothingEnabled = smoothing;

        // Live 4-Crystal Socket Overlay integrated directly onto the Lunar Altar
        if (cell.tileId === 'struct_lunar_altar' && !isReflection) {
          const sm = (typeof window !== 'undefined' && window.game?.storyManager) || null;
          const nowSec = performance.now() * 0.001;
          const sockets = [
            { id: 'crystal_code_harmony', ox: 39, oy: 84, color: '#19c8b9', hi: '#a7f3d0', dark: '#0f766e' },
            { id: 'crystal_code_ice', ox: 75, oy: 112, color: '#38bdf8', hi: '#e0f2fe', dark: '#0369a1' },
            { id: 'crystal_code_magma', ox: 117, oy: 112, color: '#f97316', hi: '#fed7aa', dark: '#9a3412' },
            { id: 'crystal_code_thunder', ox: 153, oy: 84, color: '#facc15', hi: '#fef9c3', dark: '#a16207' }
          ];
          const sxScale = rawW / 192;
          const syScale = rawH / 192;
          let insertedCount = 0;

          ctx.save();

          // Aura luminosa celestial pulsante ao redor do Altar da Lua
          const altarCx = destX + rawW * 0.5;
          const altarCy = destY + rawH * 0.48;
          const auraPulse = 0.86 + 0.14 * Math.sin(nowSec * 2.1);
          const auraR = Math.max(rawW, rawH) * 0.78 * auraPulse;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const auraGrad = ctx.createRadialGradient(altarCx, altarCy, rawW * 0.08, altarCx, altarCy, auraR);
          auraGrad.addColorStop(0, 'rgba(254, 249, 195, 0.38)');
          auraGrad.addColorStop(0.42, 'rgba(186, 230, 253, 0.20)');
          auraGrad.addColorStop(0.75, 'rgba(165, 180, 252, 0.09)');
          auraGrad.addColorStop(1, 'rgba(165, 180, 252, 0)');
          ctx.fillStyle = auraGrad;
          ctx.beginPath();
          ctx.arc(altarCx, altarCy, auraR, 0, Math.PI * 2);
          ctx.fill();

          // 14 estrelinhas de 4 pontas que flutuam suavemente para cima e somem ao redor do Altar
          const starCount = 14;
          for (let i = 0; i < starCount; i++) {
            const seed = i * 2.39996; // ângulo áureo para distribuição orgânica
            const cycleSpeed = 0.22 + (i % 4) * 0.055;
            const life = (nowSec * cycleSpeed + (i / starCount)) % 1;
            const fade = Math.sin(life * Math.PI); // surge suave e some suave
            if (fade <= 0.02) continue;

            const spreadX = Math.cos(seed) * (rawW * (0.28 + (i % 3) * 0.14));
            const baseY = altarCy + rawH * 0.18 + Math.sin(seed * 1.7) * (rawH * 0.16);
            const sx = altarCx + spreadX + Math.sin(life * Math.PI * 2 + seed) * (8 * sxScale);
            const sy = baseY - life * (rawH * 0.58);
            const sr = (3.5 + (i % 3) * 1.8) * sxScale * (0.65 + 0.55 * fade);

            ctx.save();
            ctx.translate(sx, sy);
            ctx.globalAlpha = fade * 0.92;
            ctx.fillStyle = (i % 3 === 0) ? '#e0f2fe' : '#fef9c3';
            ctx.beginPath();
            ctx.moveTo(0, -sr);
            ctx.quadraticCurveTo(0, 0, sr, 0);
            ctx.quadraticCurveTo(0, 0, 0, sr);
            ctx.quadraticCurveTo(0, 0, -sr, 0);
            ctx.quadraticCurveTo(0, 0, 0, -sr);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
          ctx.restore();

          const moonX = destX + 96 * sxScale;
          const moonY = destY + 62 * syScale;

          for (let si = 0; si < sockets.length; si++) {
            const sk = sockets[si];
            const isInserted = Boolean(sm?.hasInsertedCrystal?.(sk.id));
            const isOwned = Boolean(sm?.hasCrystal?.(sk.id));
            const cx = destX + sk.ox * sxScale;
            const cy = destY + sk.oy * syScale;

            if (isInserted) {
              insertedCount++;
              const bob = Math.sin(nowSec * 3.1 + si * 1.4) * 3.2 * syScale;
              const pulse = 0.8 + 0.2 * Math.sin(nowSec * 4.2 + si * 1.1);
              const gy = cy + bob - 5 * syScale;

              // Feixe luminoso pulsante conectando o cristal encaixado diretamente à Lua do Altar
              ctx.save();
              ctx.globalCompositeOperation = 'lighter';
              const beamGrad = ctx.createLinearGradient(cx, gy, moonX, moonY);
              beamGrad.addColorStop(0, sk.color);
              beamGrad.addColorStop(0.55, sk.hi);
              beamGrad.addColorStop(1, '#fef9c3');

              // Brilho externo suave do feixe
              ctx.globalAlpha = 0.38 * pulse;
              ctx.strokeStyle = beamGrad;
              ctx.lineWidth = 8 * sxScale * pulse;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(cx, gy);
              ctx.lineTo(moonX, moonY);
              ctx.stroke();

              // Núcleo luminoso nítido do feixe
              ctx.globalAlpha = 0.85 * pulse;
              ctx.strokeStyle = sk.hi;
              ctx.lineWidth = 2.6 * sxScale;
              ctx.beginPath();
              ctx.moveTo(cx, gy);
              ctx.lineTo(moonX, moonY);
              ctx.stroke();

              // Faísca de energia viajando do cristal até a Lua
              const travel = (nowSec * 0.75 + si * 0.25) % 1;
              const sparkX = cx + (moonX - cx) * travel;
              const sparkY = gy + (moonY - gy) * travel;
              ctx.globalAlpha = Math.sin(travel * Math.PI) * 0.95;
              ctx.fillStyle = '#ffffff';
              ctx.beginPath();
              ctx.arc(sparkX, sparkY, 3.4 * sxScale, 0, Math.PI * 2);
              ctx.fill();

              // Luz própria radiante e pulsante emitida pelo cristal encaixado
              const glowR = 30 * sxScale * (0.9 + 0.16 * pulse);
              const grad = ctx.createRadialGradient(cx, gy, 2, cx, gy, glowR);
              grad.addColorStop(0, '#ffffff');
              grad.addColorStop(0.28, sk.hi);
              grad.addColorStop(0.6, sk.color + 'aa');
              grad.addColorStop(1, sk.color + '00');
              ctx.globalAlpha = 0.92 * pulse;
              ctx.fillStyle = grad;
              ctx.beginPath();
              ctx.arc(cx, gy, glowR, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();

              // Faceted floating crystal gem
              ctx.globalAlpha = 1;
              const cw = 9 * sxScale;
              const ch = 15 * syScale;
              ctx.beginPath();
              ctx.moveTo(cx, gy - ch);
              ctx.lineTo(cx + cw, gy - ch * 0.15);
              ctx.lineTo(cx, gy + ch * 0.72);
              ctx.lineTo(cx - cw, gy - ch * 0.15);
              ctx.closePath();
              ctx.fillStyle = sk.color;
              ctx.fill();
              ctx.lineWidth = 2;
              ctx.strokeStyle = sk.dark;
              ctx.stroke();

              // Bright upper-left facet highlight
              ctx.beginPath();
              ctx.moveTo(cx, gy - ch + 2);
              ctx.lineTo(cx - cw * 0.65, gy - ch * 0.15);
              ctx.lineTo(cx, gy - ch * 0.05);
              ctx.closePath();
              ctx.fillStyle = sk.hi;
              ctx.fill();
            } else if (isOwned) {
              // Inviting pulsing ring on empty socket when player already has this crystal ready to insert!
              const ringAlpha = 0.4 + 0.45 * Math.sin(nowSec * 5.0 + si);
              ctx.globalAlpha = ringAlpha;
              ctx.strokeStyle = sk.color;
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.ellipse(cx, cy + 4 * syScale, 12 * sxScale, 7 * syScale, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
          }

          // Brilho pulsante na Lua do Altar que intensifica conforme os cristais se conectam (1/4 a 4/4)
          if (insertedCount > 0) {
            const moonPulse = 0.85 + 0.15 * Math.sin(nowSec * 3.6);
            const moonPower = insertedCount / 4;
            const moonR = (28 + 26 * moonPower) * sxScale * moonPulse;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const moonGrad = ctx.createRadialGradient(moonX, moonY, 3, moonX, moonY, moonR);
            moonGrad.addColorStop(0, `rgba(255, 255, 240, ${(0.55 + 0.35 * moonPower).toFixed(3)})`);
            moonGrad.addColorStop(0.45, `rgba(254, 240, 138, ${(0.28 + 0.25 * moonPower).toFixed(3)})`);
            moonGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
            ctx.fillStyle = moonGrad;
            ctx.beginPath();
            ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // When all 4 crystals are inserted, add a soft radiant Lunar Crescent aura!
          if (insertedCount === 4) {
            const lx = destX + 96 * sxScale;
            const ly = destY + 62 * syScale;
            const auraR = (42 + 6 * Math.sin(nowSec * 2.8)) * sxScale;
            const lGrad = ctx.createRadialGradient(lx, ly, 4, lx, ly, auraR);
            lGrad.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
            lGrad.addColorStop(0.6, 'rgba(25, 200, 185, 0.22)');
            lGrad.addColorStop(1, 'rgba(25, 200, 185, 0)');
            ctx.globalAlpha = 1;
            ctx.fillStyle = lGrad;
            ctx.beginPath();
            ctx.arc(lx, ly, auraR, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // Borda costeira automática para tile_ground_storm_path quando encosta em água (sem ponte/píer)
        if (cell.tileId === 'tile_ground_storm_path' && !isReflection) {
          const ts = this.tileSize || 64;
          const isOpenWaterAt = (nx, ny) => {
            const nk = this.getKey(nx, ny);
            const g = this.layers.ground?.get(nk);
            if (!g || (g.tileId !== 'water-wind-waker' && g.tileId !== 'water-animated')) return false;
            const d = this.layers.decor?.get(nk);
            if (d && d.tileId && (d.tileId.includes('pier') || d.tileId.includes('bridge'))) return false;
            const s = this.layers.solid?.get(nk);
            if (s && s.tileId && (s.tileId.includes('pier') || s.tileId.includes('bridge') || s.tileId.includes('coast'))) return false;
            return true;
          };
          const wN = isOpenWaterAt(x, y - 1);
          const wS = isOpenWaterAt(x, y + 1);
          const wW = isOpenWaterAt(x - 1, y);
          const wE = isOpenWaterAt(x + 1, y);
          if (wN || wS || wW || wE) {
            ctx.save();
            const drawEdgeLip = (x1, y1, x2, y2, ox, oy) => {
              // Dark slate shoreline outline
              ctx.strokeStyle = '#16202e';
              ctx.lineWidth = 6;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(x1, y1);
              ctx.lineTo(x2, y2);
              ctx.stroke();
              // Sea-moss coastal trim
              ctx.strokeStyle = '#275d56';
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.moveTo(x1 + ox, y1 + oy);
              ctx.lineTo(x2 + ox, y2 + oy);
              ctx.stroke();
            };
            if (wN) drawEdgeLip(destX, destY + 3, destX + ts, destY + 3, 0, 3);
            if (wS) drawEdgeLip(destX, destY + ts - 3, destX + ts, destY + ts - 3, 0, -3);
            if (wW) drawEdgeLip(destX + 3, destY, destX + 3, destY + ts, 3, 0);
            if (wE) drawEdgeLip(destX + ts - 3, destY, destX + ts - 3, destY + ts, -3, 0);
            ctx.restore();
          }
        }
      }
    }

    // Dynamic Frozen Ice Crystal Overlay on Water
    const cellKey = this.getKey(x, y);
    if (this.temporaryIceTiles && this.temporaryIceTiles.has(cellKey)) {
      ctx.save();
      // Frosted ice base
      ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
      ctx.fillRect(destX, destY, this.tileSize, this.tileSize);

      // Ice crystal borders & highlights
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 2;
      ctx.strokeRect(destX + 1, destY + 1, this.tileSize - 2, this.tileSize - 2);

      // Geometric frost cracks
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(destX + 8, destY + 12);
      ctx.lineTo(destX + 28, destY + 32);
      ctx.lineTo(destX + 44, destY + 20);
      ctx.moveTo(destX + 28, destY + 32);
      ctx.lineTo(destX + 24, destY + 54);
      ctx.moveTo(destX + 38, destY + 42);
      ctx.lineTo(destX + 56, destY + 48);
      ctx.stroke();

      // Ice sparkle diamond
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(destX + 48, destY + 16, 2.5, 0, Math.PI * 2);
      ctx.arc(destX + 16, destY + 46, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Dynamic Water Puddle Overlay
    if (this.temporaryPuddleTiles && this.temporaryPuddleTiles.has(cellKey)) {
      ctx.save();
      const wavePhase = (Date.now() / 400 + (x * 3 + y * 5)) % (Math.PI * 2);
      ctx.fillStyle = 'rgba(6, 182, 212, 0.35)';
      ctx.beginPath();
      ctx.ellipse(destX + 32, destY + 32, 24 + Math.sin(wavePhase) * 2, 16 + Math.cos(wavePhase) * 2, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(destX + 32, destY + 32, 20 + Math.sin(wavePhase + 1) * 3, 12 + Math.cos(wavePhase + 1) * 2, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Tibia-Style Render for Stacked Objects
    if (Array.isArray(cell.stack) && cell.stack.length > 0) {
      const baseIdLower = (cell.tileId || '').toLowerCase();
      const isBaseFlatSurface = (
        tileMeta?.isTerrain ||
        tileMeta?.isFloor ||
        baseIdLower.startsWith('grass-') ||
        baseIdLower.startsWith('high-grass-') ||
        baseIdLower === 'tall-grass' ||
        baseIdLower.startsWith('dirt-') ||
        baseIdLower.startsWith('soil-') ||
        baseIdLower.startsWith('sand-') ||
        baseIdLower.startsWith('stone-path-') ||
        baseIdLower.startsWith('cobble-')
      );

      for (let sIdx = 0; sIdx < cell.stack.length; sIdx++) {
        const stackItem = cell.stack[sIdx];
        if (!stackItem || !stackItem.tileId) continue;
        const stackMeta = assetLoader.getTileMetadata(stackItem.tileId) || { id: stackItem.tileId, gridW: 1, gridH: 1 };

        // Se o tile base for apenas piso/grama, o primeiro objeto fica apoiado no chão (offset 0)
        const effectiveStackStep = isBaseFlatSurface ? sIdx : (sIdx + 1);
        const stackOffsetY = -16 * effectiveStackStep;
        const sRot = stackItem.rotation || 0;
        const sRot90or270 = (sRot === 90 || sRot === 270);
        const sBaseGridW = stackMeta.gridW || 1;
        const sBaseGridH = stackMeta.gridH || 1;
        const sOccGridW = sRot90or270 ? sBaseGridH : sBaseGridW;
        const sOccGridH = sRot90or270 ? sBaseGridW : sBaseGridH;

        const sDestX = destX;
        const sDestY = destY + stackOffsetY;
        const sOccW = sOccGridW * this.tileSize;
        const sOccH = sOccGridH * this.tileSize;
        const sRawW = sBaseGridW * this.tileSize;
        const sRawH = sBaseGridH * this.tileSize;

        let sImg = null;
        if (stackMeta.isAnimated && stackMeta.frames) {
          sImg = assetLoader.getImage(stackMeta.frames[0]);
        } else if (stackMeta.src) {
          sImg = assetLoader.getImage(stackMeta.src);
        }
        if (!sImg && stackItem.tileId) {
          sImg = assetLoader.getImage(stackItem.tileId);
        }

        if (sImg) {
          ctx.save();
          // Leve sombra sob o objeto empilhado para dar profundidade tátil
          ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
          ctx.beginPath();
          ctx.ellipse(sDestX + sOccW / 2, sDestY + sOccH - 4, sOccW * 0.38, 6, 0, 0, Math.PI * 2);
          ctx.fill();

          const sScale = stackMeta.scale || 1.0;
          const sDrawW = sRawW * sScale;
          const sDrawH = sRawH * sScale;
          const sFlipped = !!stackItem.flipX;
          const sFoliageTf = (!isReflection && this.tallGrassSystem)
            ? this.tallGrassSystem.getFoliageTransform(stackItem.tileId, x, y)
            : null;

          if (sFoliageTf) {
            ctx.translate(sDestX + sOccW / 2, sDestY + sOccH);
            ctx.transform(1, 0, sFoliageTf.shearX, sFoliageTf.scaleY, 0, 0);
            if (sRot !== 0) {
              ctx.translate(0, -sOccH / 2);
              ctx.rotate((sRot * Math.PI) / 180);
              ctx.translate(0, sOccH / 2);
            }
            if (sFlipped) ctx.scale(-1, 1);
            ctx.drawImage(sImg, -sDrawW / 2, -sDrawH, sDrawW, sDrawH);
          } else if (sRot !== 0 || sScale !== 1.0 || sFlipped) {
            ctx.translate(sDestX + sOccW / 2, sDestY + sOccH / 2);
            if (sRot !== 0) ctx.rotate((sRot * Math.PI) / 180);
            if (sFlipped) ctx.scale(-1, 1);
            ctx.drawImage(sImg, -sDrawW / 2, -sDrawH / 2, sDrawW, sDrawH);
          } else {
            ctx.drawImage(sImg, sDestX, sDestY, sRawW, sRawH);
          }
          ctx.restore();
        }
      }
    }
  }

  isFlatSurfaceTile(tileId, tileMeta = null) {
    if (!tileId || typeof tileId !== 'string') return false;
    const id = tileId.toLowerCase();
    if (id === 'tall-grass' || id === 'tallgrass') return false;
    const meta = tileMeta || this.assetLoader?.getTileMetadata?.(tileId);
    if (meta?.isTerrain || meta?.isFloor || meta?.category === 'Terrain' || meta?.category === 'Terrenos') return true;
    return (
      id.startsWith('grass-') ||
      id.startsWith('high-grass-') ||
      id.startsWith('dirt-') ||
      id.startsWith('soil-') ||
      id.startsWith('sand-') ||
      id.startsWith('stone-path-') ||
      id.startsWith('cobble-') ||
      id === '001-9'
    );
  }

  // Get calculated base Y (feet/depth sort origin) for a tile cell
  getCellBaseY(cell, x, y, assetLoader) {
    const tileMeta = assetLoader ? assetLoader.getTileMetadata(cell.tileId) : null;
    const destY = y * this.tileSize;
    if (!tileMeta) return destY + this.tileSize;

    const idLower = (cell.tileId || '').toLowerCase();
    const hasStack = Array.isArray(cell.stack) && cell.stack.length > 0;

    // Flat ground/terrain tiles must always render underneath 3D objects (trees, rocks, houses, bushes)
    if (!hasStack && this.isFlatSurfaceTile(cell.tileId, tileMeta)) {
      return -1000000 + destY + this.tileSize;
    }

    const rotation = cell.rotation || 0;
    const isRotated90or270 = (rotation === 90 || rotation === 270);
    const baseGridW = tileMeta.gridW || 1;
    const baseGridH = tileMeta.gridH || 1;
    const occGridH = isRotated90or270 ? baseGridW : baseGridH;
    const occH = occGridH * this.tileSize;
    const depthOffset = typeof cell.depthOffset === 'number' ? cell.depthOffset : 0;

    // Trees (2x3) must use their full bottom footprint + priority offset so they always render in front of tiles under them
    if (idLower.startsWith('tree-')) {
      return destY + occH + 4 + depthOffset;
    }

    // Derive from collider bottom if collider exists (e.g. house base, rocks)
    const col = cell.collider || tileMeta.collider;
    if (col && col.enabled && col.y !== undefined && col.h !== undefined) {
      return destY + Math.max(occH, col.y + col.h) + depthOffset;
    }

    // Default to bottom edge of tile footprint
    return destY + occH + depthOffset;
  }

  renderLayer(ctx, layerName, assetLoader, camera, isEditor = false, showColliders = true, renderContext = {}) {
    const layer = this.layers[layerName];
    if (!layer || layer.size === 0) return;

    const camX = (camera && typeof camera.x === 'number' && isFinite(camera.x)) ? camera.x : 0;
    const camY = (camera && typeof camera.y === 'number' && isFinite(camera.y)) ? camera.y : 0;
    const camZ = (camera && typeof camera.zoom === 'number' && isFinite(camera.zoom) && camera.zoom > 0.05) ? camera.zoom : 1.0;
    const camW = (camera && typeof camera.viewportWidth === 'number' && isFinite(camera.viewportWidth) && camera.viewportWidth > 0) ? camera.viewportWidth : 800;
    const camH = (camera && typeof camera.viewportHeight === 'number' && isFinite(camera.viewportHeight) && camera.viewportHeight > 0) ? camera.viewportHeight : 600;

    // Viewport bounds culling (4 blocks margin to include 2x3 trees and 4x4 houses)
    const padding = 4;
    const startCol = Math.floor(camX / this.tileSize) - padding;
    const endCol = Math.ceil((camX + camW / camZ) / this.tileSize) + padding;
    const startRow = Math.floor(camY / this.tileSize) - padding;
    const endRow = Math.ceil((camY + camH / camZ) / this.tileSize) + padding;

    // Auto-migrate any stray water tiles on non-ground layers to ground (via 16x16 spatial chunks)
    if (layerName !== 'ground') {
      const strayWater = [];
      this.forEachVisibleCell(layerName, startCol, endCol, startRow, endRow, (cell, x, y, key) => {
        if (cell.tileId === 'water-wind-waker' || cell.tileId === 'water-animated') {
          strayWater.push({ key, cell });
        }
      });
      if (strayWater.length > 0) {
        for (const item of strayWater) {
          layer.delete(item.key);
          if (this.layers.ground) this.layers.ground.set(item.key, item.cell);
        }
        this.invalidateSpatialCaches();
      }
    }

    // Optimized batch rendering for procedural ocean waves
    if (layerName === 'ground' && this.waterWaveRenderer) {
      // Dynamically sync ocean water palette based on the time of day ONLY if explicitly configured
      if (this.waterWaveRenderer.config.autoDayNightPalette && renderContext?.dayNightSystem && typeof renderContext.dayNightSystem.getWaterPalette === 'function' && !isEditor) {
        const timePalette = renderContext.dayNightSystem.getWaterPalette();
        if (timePalette && this.waterWaveRenderer.config.paletteId !== timePalette) {
          this.waterWaveRenderer.setConfig({ paletteId: timePalette });
        }
      }

      const proceduralWaveCells = [];
      const waterBackdropCells = [];
      const magmaCells = [];
      const regularGroundCells = [];
      const groundMap = this.layers.ground;

      const isWaterCellAt = (tx, ty) => {
        const nb = groundMap.get(this.getKey(tx, ty));
        return nb && (nb.tileId === 'water-wind-waker' || nb.tileId === 'water-animated');
      };

      this.forEachVisibleCell('ground', startCol, endCol, startRow, endRow, (cell, x, y) => {
        if (cell.tileId === 'water-wind-waker') {
          proceduralWaveCells.push({ x: x * this.tileSize, y: y * this.tileSize, tileSize: this.tileSize, cell, tx: x, ty: y });
        } else if (cell.tileId === 'magma-animated' || cell.tileId === 'magma-stylized') {
          magmaCells.push({ x: x * this.tileSize, y: y * this.tileSize, tileSize: this.tileSize, cell, tx: x, ty: y });
        } else {
          const tid = cell.tileId || '';
          const underlayId = cell.underlay?.tileId;
          if (underlayId === 'water-wind-waker' || tid.startsWith('dirt-edge-') || (/_(edge|outer_corner|inner_corner|coast)/.test(tid) && (
            isWaterCellAt(x, y - 1) || isWaterCellAt(x, y + 1) || isWaterCellAt(x - 1, y) || isWaterCellAt(x + 1, y) ||
            isWaterCellAt(x - 1, y - 1) || isWaterCellAt(x + 1, y - 1) || isWaterCellAt(x - 1, y + 1) || isWaterCellAt(x + 1, y + 1)
          ))) {
            waterBackdropCells.push({ x: x * this.tileSize, y: y * this.tileSize, tileSize: this.tileSize, cell, tx: x, ty: y });
          } else if (underlayId === 'magma-animated' || underlayId === 'magma-stylized') {
            magmaCells.push({ x: x * this.tileSize, y: y * this.tileSize, tileSize: this.tileSize, cell, tx: x, ty: y });
          }
          regularGroundCells.push({ x, y, cell });
        }
      });

      const allWaterShaderCells = waterBackdropCells.length > 0
        ? proceduralWaveCells.concat(waterBackdropCells)
        : proceduralWaveCells;
      const isOverworldSea = !renderContext?.isIndoor;

      if (isOverworldSea || allWaterShaderCells.length > 0) {
        let renderedWithWebGL = false;
        const baseConfig = this.waterWaveRenderer ? this.waterWaveRenderer.getConfig() : {};
        let paletteOverride = null;
        if (
          isOverworldSea &&
          !isEditor &&
          this.waterWaveRenderer?.activePalette &&
          renderContext?.biomeWeatherController &&
          typeof renderContext.biomeWeatherController.getBlendedWaterPalette === 'function'
        ) {
          paletteOverride = renderContext.biomeWeatherController.getBlendedWaterPalette(this.waterWaveRenderer.activePalette);
        }
        const config = paletteOverride ? { ...baseConfig, paletteOverride } : baseConfig;

        if (this.webGLWaterShader && this.webGLWaterShader.isSupported) {
          const timeSec = (this.waterWaveTime || performance.now()) / 1000;
          const shaderCanvas = this.webGLWaterShader.render(camW, camH, camX, camY, camZ, timeSec, config);

          if (shaderCanvas) {
            if (isOverworldSea) {
              // Fill entire visible overworld viewport with seamless animated ocean water (no void)
              ctx.drawImage(shaderCanvas, camX, camY, camW / camZ, camH / camZ);
            } else {
              ctx.save();
              ctx.beginPath();
              for (let i = 0; i < allWaterShaderCells.length; i++) {
                const w = allWaterShaderCells[i];
                ctx.rect(w.x, w.y, w.tileSize + 0.5, w.tileSize + 0.5);
              }
              ctx.clip();
              ctx.drawImage(shaderCanvas, camX, camY, camW / camZ, camH / camZ);
              ctx.restore();
            }
            renderedWithWebGL = true;
          }
        }

        if (!renderedWithWebGL && this.waterWaveRenderer) {
          if (isOverworldSea) {
            ctx.fillStyle = paletteOverride?.base || config.baseColor || '#1fa4c4';
            ctx.fillRect(camX, camY, camW / camZ, camH / camZ);
          }
          if (allWaterShaderCells.length > 0) {
            this.waterWaveRenderer.renderBatch(ctx, allWaterShaderCells, this.waterWaveTime || performance.now(), paletteOverride);
          }
        }

        // Automatic 8-neighbor crystalline ice/snow banks for inland water pools on the Glacial Island
        if (proceduralWaveCells.length > 0) {
          this.renderGlacialWaterBanks(ctx, proceduralWaveCells);
        }

        // Render Dynamic Water Reflections (Flying Player, Dragons, NPCs, Shoreline Trees/Rocks)
        if (this.waterReflectionRenderer) {
          this.waterReflectionRenderer.renderReflections(
            ctx,
            this,
            assetLoader,
            proceduralWaveCells,
            { ...renderContext, camera, isEditor },
            this.waterWaveTime || performance.now()
          );
        }

        // Render overlays (ice/puddle/colliders) for wave cells
        for (let i = 0; i < proceduralWaveCells.length; i++) {
          const w = proceduralWaveCells[i];
          const cellKey = this.getKey(w.tx, w.ty);
          if (this.temporaryIceTiles && this.temporaryIceTiles.has(cellKey)) {
            this.drawTileCell(ctx, w.cell, w.tx, w.ty, assetLoader, isEditor, showColliders);
          }
        }
      }

      // Magma Cel-Shaded Batch Rendering
      if (magmaCells.length > 0) {
        let renderedMagmaWithWebGL = false;
        const magmaConfig = this.magmaRenderer ? this.magmaRenderer.getConfig() : {};
        const nowMs = this.waterWaveTime || performance.now();
        const dt = Math.min(0.1, (nowMs - (this.lastRenderTime || nowMs)) / 1000);
        this.lastRenderTime = nowMs;

        if (this.webGLMagmaShader && this.webGLMagmaShader.isSupported) {
          const timeSec = nowMs / 1000;
          const shaderCanvas = this.webGLMagmaShader.render(camW, camH, camX, camY, camZ, timeSec, magmaConfig);

          if (shaderCanvas) {
            ctx.save();
            ctx.beginPath();
            for (let i = 0; i < magmaCells.length; i++) {
              const m = magmaCells[i];
              ctx.rect(m.x, m.y, m.tileSize + 0.5, m.tileSize + 0.5);
            }
            ctx.clip();
            ctx.drawImage(shaderCanvas, camX, camY, camW / camZ, camH / camZ);
            ctx.restore();
            renderedMagmaWithWebGL = true;
          }
        }

        if (!renderedMagmaWithWebGL && this.magmaRenderer) {
          this.magmaRenderer.renderBatch(ctx, magmaCells, nowMs);
        }

        // Automatic 8-neighbor organic basalt/lava bank transitions (all 256 cases, works live in Editor too!)
        this.renderMagmaBanks(ctx, magmaCells);
      }

      const iceCells = [];
      for (let i = 0; i < regularGroundCells.length; i++) {
        const item = regularGroundCells[i];
        this.drawTileCell(ctx, item.cell, item.x, item.y, assetLoader, isEditor, showColliders);
        if (item.cell.tileId === 'tile_ground_ice') {
          iceCells.push({ x: item.x * this.tileSize, y: item.y * this.tileSize, tx: item.x, ty: item.y });
        }
      }
      if (iceCells.length > 0) {
        this.renderIceBanks(ctx, iceCells);
      }
      return;
    }

    const sortedCells = [];
    this.forEachVisibleCell(layerName, startCol, endCol, startRow, endRow, (cell, x, y) => {
      if (layerName === 'decor' && renderContext?.ySortGrass && cell.tileId) {
        const lower = cell.tileId.toLowerCase();
        if (
          lower === 'tall-grass' ||
          lower === 'tallgrass' ||
          lower === 'flower-white' ||
          lower === 'magic_flower' ||
          lower.startsWith('tree-') ||
          lower.startsWith('house-')
        ) {
          return; // Drawn via unified 3D Y-Sort depth pipeline
        }
      }
      sortedCells.push({
        cell,
        x,
        y,
        baseY: this.getCellBaseY(cell, x, y, assetLoader)
      });
    });

    sortedCells.sort((a, b) => a.baseY - b.baseY);
    for (let i = 0; i < sortedCells.length; i++) {
      const item = sortedCells[i];
      this.drawTileCell(ctx, item.cell, item.x, item.y, assetLoader, isEditor, showColliders);
    }

    // Live animated electric arcs & glowing bulbs for Storm Archipelago circuit puzzles
    if (layerName === 'solid') {
      this.renderStormCircuits(ctx, startCol, endCol, startRow, endRow);
      this.renderConstructionClocks(ctx, startCol, endCol, startRow, endRow);
    }
  }

  /**
   * Renders a cozy Animal Island / Animal Pokopia style Construction Site enclosure
   * sized dynamically to the exact footprint (rawW x rawH) of the structure being built.
   */
  drawConstructionSiteVisual(ctx, destX, destY, rawW, rawH, site) {
    ctx.save();
    const pad = 6;
    const x0 = destX + pad;
    const y0 = destY + pad;
    const w = Math.max(32, rawW - pad * 2);
    const h = Math.max(32, rawH - pad * 2);

    // 1. Warm leveled earth/sand construction plot
    ctx.fillStyle = '#e7d8be';
    ctx.strokeStyle = '#7a583e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x0, y0, w, h, 12);
    ctx.fill();
    ctx.stroke();

    // Inner blueprint grid lines (subtle teal)
    ctx.strokeStyle = 'rgba(25, 200, 185, 0.25)';
    ctx.lineWidth = 1.2;
    for (let gx = x0 + 20; gx < x0 + w - 8; gx += 20) {
      ctx.beginPath(); ctx.moveTo(gx, y0 + 6); ctx.lineTo(gx, y0 + h - 6); ctx.stroke();
    }
    for (let gy = y0 + 20; gy < y0 + h - 8; gy += 20) {
      ctx.beginPath(); ctx.moveTo(x0 + 6, gy); ctx.lineTo(x0 + w - 6, gy); ctx.stroke();
    }

    // 2. Stacked wooden lumber planks in the center-left
    const lx = x0 + Math.round(w * 0.16);
    const ly = y0 + Math.round(h * 0.45);
    const lw = Math.min(54, Math.round(w * 0.42));
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i === 1 ? '#b47b47' : '#9c6334';
      ctx.strokeStyle = '#5c3c26';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(lx + i * 3, ly - i * 7, lw, 10, 3);
      ctx.fill();
      ctx.stroke();
    }

    // 3. Blueprint sign easel on the right
    const bx = x0 + Math.round(w * 0.64);
    const by = y0 + Math.round(h * 0.28);
    ctx.strokeStyle = '#5c3c26';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx + 6, by + 28); ctx.lineTo(bx + 12, by + 4);
    ctx.moveTo(bx + 26, by + 28); ctx.lineTo(bx + 20, by + 4);
    ctx.stroke();
    ctx.fillStyle = '#fdfbf7';
    ctx.strokeStyle = '#7a583e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(bx, by, 32, 22, 4);
    ctx.fill();
    ctx.stroke();
    // Blueprint lines on board
    ctx.strokeStyle = '#0f8e83';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(bx + 6, by + 5, 20, 12);
    ctx.beginPath(); ctx.moveTo(bx + 6, by + 11); ctx.lineTo(bx + 26, by + 11); ctx.stroke();

    // 4. Taut cream perimeter rope + 4 corner wooden posts
    const corners = [
      [x0 + 4, y0 + 4],
      [x0 + w - 4, y0 + 4],
      [x0 + w - 4, y0 + h - 4],
      [x0 + 4, y0 + h - 4]
    ];
    ctx.strokeStyle = '#f7f3df';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 4]);
    ctx.beginPath();
    ctx.moveTo(corners[0][0], corners[0][1]);
    for (let i = 1; i < 4; i++) ctx.lineTo(corners[i][0], corners[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);

    for (const [cx, cy] of corners) {
      ctx.fillStyle = '#7a583e';
      ctx.strokeStyle = '#5c3c26';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.arc(cx, cy - 1, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * Renders a live Animal Island UI floating countdown clock pill above every active Construction Site.
   */
  renderConstructionClocks(ctx, startCol, endCol, startRow, endRow) {
    const now = Date.now();
    const ts = this.tileSize || 64;

    for (const layerName of ['solid', 'decor']) {
      const layer = this.layers?.[layerName];
      if (!layer || layer.size === 0) continue;

      for (let ty = startRow - 2; ty <= endRow + 2; ty++) {
        for (let tx = startCol - 2; tx <= endCol + 2; tx++) {
          const cell = layer.get(this.getKey(tx, ty));
          if (!cell || cell.isRoot === false) continue;
          const site = cell.extraProps?.constructionSite;
          if (!site || now >= site.finishAt) continue;

          const gw = site.gridW || 1;
          const totalMs = Math.max(1000, site.durationMs || (site.finishAt - (site.startedAt || now)));
          const remMs = Math.max(0, site.finishAt - now);
          const progress = Math.max(0, Math.min(1, 1 - remMs / totalMs));

          const remSec = Math.ceil(remMs / 1000);
          const mins = Math.floor(remSec / 60);
          const secs = remSec % 60;
          const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

          const cx = tx * ts + (gw * ts) * 0.5;
          const bob = Math.sin(now * 0.004 + tx) * 2.5;
          const cy = ty * ts - 18 + bob;

          ctx.save();
          const pillW = 94;
          const pillH = 34;
          const px = cx - pillW * 0.5;
          const py = cy - pillH * 0.5;

          // 3D solid drop shadow (Animal Island UI)
          ctx.fillStyle = '#5c3c26';
          ctx.beginPath();
          ctx.roundRect(px, py + 4, pillW, pillH, 17);
          ctx.fill();

          // Warm parchment pill body
          ctx.fillStyle = '#fdfbf7';
          ctx.strokeStyle = '#7a583e';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.roundRect(px, py, pillW, pillH, 17);
          ctx.fill();
          ctx.stroke();

          // Clean vector clock icon on the left
          const iconX = px + 18;
          const iconY = py + 14;
          ctx.fillStyle = '#e6f9f6';
          ctx.strokeStyle = '#0f8e83';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(iconX, iconY, 8.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Clock hands (minute hand ticks smoothly!)
          const handAngle = ((now % 6000) / 6000) * Math.PI * 2 - Math.PI / 2;
          ctx.strokeStyle = '#794f27';
          ctx.lineWidth = 1.8;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(iconX, iconY);
          ctx.lineTo(iconX, iconY - 4.5);
          ctx.moveTo(iconX, iconY);
          ctx.lineTo(iconX + Math.cos(handAngle) * 5, iconY + Math.sin(handAngle) * 5);
          ctx.stroke();

          // Remaining countdown text (MM:SS)
          ctx.fillStyle = '#794f27';
          ctx.font = '800 13px "JetBrains Mono", "Nunito", monospace';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(timeStr, px + 32, py + 14);

          // Live mint-teal progress bar along bottom of pill
          const barX = px + 12;
          const barY = py + 26;
          const barW = pillW - 24;
          ctx.fillStyle = '#e7dfd1';
          ctx.beginPath();
          ctx.roundRect(barX, barY, barW, 4, 2);
          ctx.fill();
          ctx.fillStyle = '#19c8b9';
          ctx.beginPath();
          ctx.roundRect(barX, barY, Math.max(4, barW * progress), 4, 2);
          ctx.fill();

          ctx.restore();
        }
      }
    }
  }

  /**
   * Returns active cardinal emission directions ('N','E','S','W') for a Storm circuit device.
   */
  getStormCircuitDirs(cell) {
    if (!cell || !cell.tileId) return [];
    const id = cell.tileId;
    if (Array.isArray(cell.beamDirs) && cell.beamDirs.length > 0) return cell.beamDirs;
    if (cell.beamDir) return [cell.beamDir];
    if (id === 'struct_storm_power_source') return ['N', 'E', 'S', 'W'];
    return [];
  }

  /**
   * Runs BFS from every struct_storm_power_source through ranged directional
   * struct_thunder_pillar relays & splitters (up to 6 tiles per bolt) to energize
   * struct_storm_generator and struct_storm_lighthouse, recording all live lightning bolts
   * (connected, blocked-by-rock, and short aiming beams).
   */
  recomputeStormCircuits() {
    const solid = this.layers?.solid;
    const result = {
      poweredGenerators: [],
      bridgeGroups: {},
      lighthousePowered: false,
      lighthouseBeams: 0,
      activeBolts: []
    };
    this._stormActiveBolts = [];
    if (!solid) return result;

    const ts = this.tileSize || 64;
    const DIRS = {
      N: { dx: 0, dy: -1 },
      E: { dx: 1, dy: 0 },
      S: { dx: 0, dy: 1 },
      W: { dx: -1, dy: 0 }
    };

    const isRelayOrSink = (id) => (
      id === 'struct_storm_power_source' ||
      id === 'struct_thunder_pillar' ||
      id === 'struct_storm_generator' ||
      id === 'struct_storm_lighthouse'
    );

    const isBlockingObstacle = (id) => {
      if (!id) return false;
      const l = id.toLowerCase();
      return (
        l.startsWith('tile_cliff_') ||
        l === 'nature_rock_boulder' ||
        l === 'stone' ||
        l === 'iron_ore' ||
        l === 'rock-1' ||
        l === 'rock-2' ||
        l.includes('boulder') ||
        l === 'nature_pine_tree' ||
        l === 'nature_oak_tree'
      );
    };

    const getAnchorPx = (cell, rx, ry) => {
      if (cell.tileId === 'struct_thunder_pillar') {
        return { x: rx * ts + ts * 0.5, y: ry * ts + 26 };
      }
      if (cell.tileId === 'struct_storm_power_source') {
        return { x: rx * ts + ts * 0.5, y: ry * ts + 18 };
      }
      if (cell.tileId === 'struct_storm_generator') {
        return { x: rx * ts + ts, y: ry * ts + 24 };
      }
      if (cell.tileId === 'struct_storm_lighthouse') {
        return { x: rx * ts + ts * 2, y: ry * ts + 60 };
      }
      return { x: rx * ts + ts * 0.5, y: ry * ts + ts * 0.5 };
    };

    const markMultiTileCharged = (rootX, rootY, tileId) => {
      const gw = tileId === 'struct_storm_lighthouse' ? 4 : (tileId === 'struct_storm_generator' ? 2 : 1);
      const gh = tileId === 'struct_storm_lighthouse' ? 6 : (tileId === 'struct_storm_generator' || tileId === 'struct_thunder_pillar' ? 2 : 1);
      for (let dy = 0; dy < gh; dy++) {
        for (let dx = 0; dx < gw; dx++) {
          const fc = solid.get(this.getKey(rootX + dx, rootY + dy));
          if (fc && fc.tileId === tileId) fc.charged = true;
        }
      }
    };

    const queue = [];
    const visitedRoots = new Set();
    const boltSet = new Set();
    const lighthouseSources = new Set();
    let lighthouseRoot = null;

    // 1. Reset charged state on circuit devices; catalog all generators by bridgeGroup; seed power sources
    for (const [k, cell] of solid.entries()) {
      if (!cell || !isRelayOrSink(cell.tileId)) continue;
      if (cell.tileId === 'struct_storm_power_source') {
        cell.charged = true;
        const [x, y] = k.split(',').map(Number);
        queue.push({ rx: x, ry: y, cell });
        visitedRoots.add(k);
      } else if (cell.puzzleGroup || cell.beamDir || cell.beamDirs || cell.tileId === 'struct_storm_generator' || cell.tileId === 'struct_storm_lighthouse') {
        cell.charged = false;
        if (cell.tileId === 'struct_storm_generator' && cell.isRoot !== false && cell.bridgeGroup) {
          if (!result.bridgeGroups[cell.bridgeGroup]) {
            result.bridgeGroups[cell.bridgeGroup] = { total: 0, powered: 0, sampleGen: cell };
          }
          result.bridgeGroups[cell.bridgeGroup].total++;
        }
        if (cell.tileId === 'struct_storm_lighthouse' && cell.isRoot !== false) {
          lighthouseRoot = cell;
        }
      }
    }

    // 2. BFS ranged beam propagation (up to 6 tiles per hop along N/E/S/W)
    const MAX_BEAM_RANGE = 6;
    while (queue.length > 0) {
      const { rx, ry, cell } = queue.shift();
      const originX = rx;
      const originY = cell.tileId === 'struct_thunder_pillar' ? (ry + 1) : ry;
      const dirs = this.getStormCircuitDirs(cell);
      const fromPx = getAnchorPx(cell, rx, ry);

      for (const dir of dirs) {
        const d = DIRS[dir];
        if (!d) continue;
        let hitSomething = false;

        for (let step = 1; step <= MAX_BEAM_RANGE; step++) {
          const tx = originX + d.dx * step;
          const ty = originY + d.dy * step;
          const hit = solid.get(this.getKey(tx, ty));
          if (!hit) continue;
          const hitRx = hit.rootX ?? tx;
          const hitRy = hit.rootY ?? ty;
          if (hitRx === rx && hitRy === ry) continue;

          if (isRelayOrSink(hit.tileId) && hit.tileId !== 'struct_storm_power_source') {
            hitSomething = true;
            const rootKey = this.getKey(hitRx, hitRy);
            const rootCell = solid.get(rootKey) || hit;
            const toPx = getAnchorPx(rootCell, hitRx, hitRy);
            const bKey = `${rx},${ry}->${hitRx},${hitRy}`;
            if (!boltSet.has(bKey)) {
              boltSet.add(bKey);
              result.activeBolts.push({ x1: fromPx.x, y1: fromPx.y, x2: toPx.x, y2: toPx.y, kind: 'connected' });
            }

            if (rootCell.tileId === 'struct_storm_generator') {
              markMultiTileCharged(hitRx, hitRy, rootCell.tileId);
              if (!result.poweredGenerators.includes(rootCell)) {
                result.poweredGenerators.push(rootCell);
                if (rootCell.bridgeGroup && result.bridgeGroups[rootCell.bridgeGroup]) {
                  result.bridgeGroups[rootCell.bridgeGroup].powered++;
                }
              }
            } else if (rootCell.tileId === 'struct_storm_lighthouse') {
              lighthouseSources.add(`${rx},${ry}`);
            } else {
              markMultiTileCharged(hitRx, hitRy, rootCell.tileId);
              if (!visitedRoots.has(rootKey)) {
                visitedRoots.add(rootKey);
                queue.push({ rx: hitRx, ry: hitRy, cell: rootCell });
              }
            }
            break;
          }

          if (isBlockingObstacle(hit.tileId)) {
            hitSomething = true;
            result.activeBolts.push({
              x1: fromPx.x,
              y1: fromPx.y,
              x2: tx * ts + ts * 0.5,
              y2: ty * ts + ts * 0.42,
              kind: 'blocked'
            });
            break;
          }
        }

        // If aiming into empty space, draw a crisp 2-tile aiming bolt with spark tip!
        if (!hitSomething) {
          result.activeBolts.push({
            x1: fromPx.x,
            y1: fromPx.y,
            x2: fromPx.x + d.dx * ts * 2.0,
            y2: fromPx.y + d.dy * ts * 2.0,
            kind: 'aim'
          });
        }
      }
    }

    // 3. Check Lighthouse activation (supports requireBeams: 2 so both left & right beams must hit simultaneously!)
    result.lighthouseBeams = lighthouseSources.size;
    if (lighthouseRoot) {
      const req = lighthouseRoot.requireBeams || 1;
      if (lighthouseSources.size >= req) {
        result.lighthousePowered = true;
        markMultiTileCharged(lighthouseRoot.rootX, lighthouseRoot.rootY, 'struct_storm_lighthouse');
      }
    }

    this._stormActiveBolts = result.activeBolts;
    return result;
  }

  /**
   * Renders glowing directional emitter indicators on struct_thunder_pillar relays
   * and dramatic animated multi-segment Tesla lightning bolts jumping between devices!
   */
  renderStormCircuits(ctx, startCol, endCol, startRow, endRow) {
    const solid = this.layers?.solid;
    if (!solid || solid.size === 0) return;

    const ts = this.tileSize || 64;
    const now = (this.waterWaveTime || performance.now()) * 0.001;
    const DIRS = {
      N: { dx: 0, dy: -1 },
      E: { dx: 1, dy: 0 },
      S: { dx: 0, dy: 1 },
      W: { dx: -1, dy: 0 }
    };

    ctx.save();

    // 1. Draw directional emitter indicators + glowing crystal orbs on visible Storm devices
    for (let ty = startRow - 2; ty <= endRow + 2; ty++) {
      for (let tx = startCol - 2; tx <= endCol + 2; tx++) {
        const cell = solid.get(this.getKey(tx, ty));
        if (!cell || cell.isRoot === false) continue;

        if (cell.tileId === 'struct_thunder_pillar' && (cell.beamDir || cell.beamDirs || cell.puzzleGroup)) {
          const cx = tx * ts + ts * 0.5;
          const cy = ty * ts + 26;
          const dirs = this.getStormCircuitDirs(cell);

          // Glowing crystal aura when charged (electric golden-yellow)
          if (cell.charged) {
            const pulse = 0.86 + Math.sin(now * 8.5 + tx * 2.1 + ty) * 0.14;
            const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 28 * pulse);
            grad.addColorStop(0, 'rgba(254, 252, 232, 1)');
            grad.addColorStop(0.45, 'rgba(250, 204, 21, 0.85)');
            grad.addColorStop(1, 'rgba(234, 179, 8, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(cx, cy, 28 * pulse, 0, Math.PI * 2);
            ctx.fill();
          }

          // Crisp directional emitter chevron(s) showing where this pillar fires!
          for (const dir of dirs) {
            const d = DIRS[dir];
            if (!d) continue;
            const ax = cx + d.dx * 22;
            const ay = cy + d.dy * 22;
            const angle = Math.atan2(d.dy, d.dx);
            ctx.save();
            ctx.translate(ax, ay);
            ctx.rotate(angle);
            ctx.fillStyle = cell.charged ? '#fef08a' : '#f59e0b';
            ctx.strokeStyle = '#16202e';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(9, 0);
            ctx.lineTo(-5, -6.5);
            ctx.lineTo(-2, 0);
            ctx.lineTo(-5, 6.5);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        } else if (cell.tileId === 'struct_storm_power_source') {
          const cx = tx * ts + ts * 0.5;
          const cy = ty * ts + 18;
          const pulse = 0.86 + Math.sin(now * 9.0 + tx) * 0.14;
          const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 30 * pulse);
          grad.addColorStop(0, 'rgba(254, 252, 232, 1)');
          grad.addColorStop(0.45, 'rgba(250, 204, 21, 0.88)');
          grad.addColorStop(1, 'rgba(234, 179, 8, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(cx, cy, 30 * pulse, 0, Math.PI * 2);
          ctx.fill();

          // Directional chevron on Power Source too so player knows it can be rotated!
          const srcDirs = this.getStormCircuitDirs(cell);
          for (const dir of srcDirs) {
            const d = DIRS[dir];
            if (!d) continue;
            const ax = cx + d.dx * 20;
            const ay = cy + d.dy * 20;
            const angle = Math.atan2(d.dy, d.dx);
            ctx.save();
            ctx.translate(ax, ay);
            ctx.rotate(angle);
            ctx.fillStyle = '#fef08a';
            ctx.strokeStyle = '#16202e';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(9, 0);
            ctx.lineTo(-5, -6.5);
            ctx.lineTo(-2, 0);
            ctx.lineTo(-5, 6.5);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        } else if (cell.tileId === 'struct_storm_generator' && cell.charged) {
          const gx = tx * ts + ts;
          const gy = ty * ts + 24;
          const pulse = 0.88 + Math.sin(now * 6.0 + tx) * 0.12;
          const grad = ctx.createRadialGradient(gx, gy, 3, gx, gy, 40 * pulse);
          grad.addColorStop(0, 'rgba(254, 252, 232, 1)');
          grad.addColorStop(0.42, 'rgba(250, 204, 21, 0.88)');
          grad.addColorStop(1, 'rgba(234, 179, 8, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(gx, gy, 40 * pulse, 0, Math.PI * 2);
          ctx.fill();
        } else if (cell.tileId === 'struct_storm_lighthouse' && cell.charged) {
          const lx = tx * ts + ts * 2;
          const ly = ty * ts + 82;
          // Lit lantern room glow
          const bulbGrad = ctx.createRadialGradient(lx, ly, 4, lx, ly, 46);
          bulbGrad.addColorStop(0, 'rgba(254, 252, 232, 0.98)');
          bulbGrad.addColorStop(0.45, 'rgba(254, 240, 138, 0.78)');
          bulbGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = bulbGrad;
          ctx.beginPath();
          ctx.arc(lx, ly, 46, 0, Math.PI * 2);
          ctx.fill();
          // Single smooth rotating golden beam
          const angle = now * 0.85;
          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate(angle);
          const beamGrad = ctx.createLinearGradient(0, 0, 340, 0);
          beamGrad.addColorStop(0, 'rgba(254, 240, 138, 0.68)');
          beamGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
          ctx.fillStyle = beamGrad;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(340, -68);
          ctx.lineTo(340, 68);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
    }

    // 2. Draw dramatic animated multi-segment crackling YELLOW lightning bolts between connected devices!
    const bolts = this._stormActiveBolts || [];
    const minPxX = (startCol - 4) * ts;
    const maxPxX = (endCol + 4) * ts;
    const minPxY = (startRow - 4) * ts;
    const maxPxY = (endRow + 4) * ts;
    const tick = Math.floor(now * 20); // Crisp 20Hz crackling lightning jitter

    for (let bi = 0; bi < bolts.length; bi++) {
      const b = bolts[bi];
      if (
        (b.x1 < minPxX && b.x2 < minPxX) || (b.x1 > maxPxX && b.x2 > maxPxX) ||
        (b.y1 < minPxY && b.y2 < minPxY) || (b.y1 > maxPxY && b.y2 > maxPxY)
      ) {
        continue;
      }

      const dx = b.x2 - b.x1;
      const dy = b.y2 - b.y1;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = -dy / dist;
      const ny = dx / dist;
      const segments = Math.max(5, Math.min(12, Math.round(dist / 26)));

      const pts = [{ x: b.x1, y: b.y1 }];
      for (let s = 1; s < segments; s++) {
        const t = s / segments;
        const seed = Math.sin((tick * 12.9898) + bi * 78.233 + s * 43.7585) * 43758.5453;
        const frac = (seed - Math.floor(seed)) * 2 - 1;
        const amp = (1 - Math.abs(t - 0.5) * 1.4) * 14;
        pts.push({
          x: b.x1 + dx * t + nx * frac * amp,
          y: b.y1 + dy * t + ny * frac * amp
        });
      }
      pts.push({ x: b.x2, y: b.y2 });

      const strokePath = () => {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();
      };

      const isAim = b.kind === 'aim';
      const isBlocked = b.kind === 'blocked';

      // Layer 1: Wide electric yellow glow
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = isBlocked
        ? 'rgba(249, 115, 22, 0.44)'
        : isAim
          ? 'rgba(234, 179, 8, 0.28)'
          : 'rgba(234, 179, 8, 0.45)';
      ctx.lineWidth = isAim ? 7.5 : 12;
      strokePath();

      // Layer 2: Crisp bright yellow lightning bolt (#facc15)
      ctx.strokeStyle = isBlocked
        ? 'rgba(251, 146, 60, 0.95)'
        : isAim
          ? 'rgba(250, 204, 21, 0.76)'
          : 'rgba(250, 204, 21, 0.98)';
      ctx.lineWidth = isAim ? 3.0 : 4.5;
      strokePath();

      // Layer 3: White-yellow incandescent core (#fefce8)
      ctx.strokeStyle = isAim ? 'rgba(254, 252, 232, 0.80)' : 'rgba(254, 252, 232, 1)';
      ctx.lineWidth = isAim ? 1.4 : 2.0;
      strokePath();

      // Impact sparks at destination device or blocking rock!
      const sparkR = (isBlocked ? 10 : 7) + (tick % 3) * 2.5;
      ctx.fillStyle = isBlocked ? 'rgba(251, 146, 60, 0.95)' : 'rgba(254, 249, 195, 0.95)';
      ctx.beginPath();
      ctx.arc(b.x2, b.y2, sparkR * 0.5, 0, Math.PI * 2);
      ctx.fill();
      if (isBlocked) {
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.98)';
        ctx.lineWidth = 2.0;
        for (let sp = 0; sp < 4; sp++) {
          const ang = (tick * 0.7 + sp * 1.57) % (Math.PI * 2);
          ctx.beginPath();
          ctx.moveTo(b.x2 + Math.cos(ang) * 4, b.y2 + Math.sin(ang) * 4);
          ctx.lineTo(b.x2 + Math.cos(ang) * 15, b.y2 + Math.sin(ang) * 15);
          ctx.stroke();
        }
      }
    }

    ctx.restore();
  }

  getBounds() {
    let minX = 0, maxX = 0, minY = 0, maxY = 0;
    let hasTiles = false;

    for (const layer of Object.values(this.layers)) {
      for (const key of layer.keys()) {
        const [x, y] = key.split(',').map(Number);
        if (!hasTiles) {
          minX = maxX = x;
          minY = maxY = y;
          hasTiles = true;
        } else {
          minX = Math.min(minX, x);
          maxX = Math.max(maxX, x);
          minY = Math.min(minY, y);
          maxY = Math.max(maxY, y);
        }
      }
    }
    return { minX, maxX, minY, maxY, hasTiles };
  }

  toJSON() {
    const serializeLayer = (map) => {
      const obj = {};
      if (!map) return obj;
      for (const [k, v] of map.entries()) {
        obj[k] = v;
      }
      return obj;
    };

    const serializeGroundItems = () => {
      const items = [];
      if (!this.groundItems) return items;
      for (const item of this.groundItems.values()) {
        items.push({
          id: item.id,
          itemId: item.itemId,
          name: item.name,
          count: item.count,
          x: item.x,
          y: item.y
        });
      }
      return items;
    };

    return {
      version: '3.4',
      worldVersion: this.worldVersion || 1,
      tileSize: this.tileSize,
      spawnPoint: this.spawnPoint,
      playCameraZoom: this.playCameraZoom || 1.0,
      tiltShiftBlur: (this.tiltShiftBlur !== undefined) ? this.tiltShiftBlur : 5,
      layerOrder: this.layerOrder,
      waterConfig: this.waterWaveRenderer ? this.waterWaveRenderer.getConfig() : null,
      magmaConfig: this.magmaRenderer ? this.magmaRenderer.getConfig() : null,
      groundItems: serializeGroundItems(),
      layers: {
        ground: serializeLayer(this.layers.ground),
        decor: serializeLayer(this.layers.decor),
        solid: serializeLayer(this.layers.solid),
        characters: serializeLayer(this.layers.characters),
        overhead: serializeLayer(this.layers.overhead),
        colliders: serializeLayer(this.layers.colliders)
      }
    };
  }

  fromJSON(data) {
    if (!data || !data.layers) return false;
    this.tileSize = data.tileSize || TILE_SIZE;
    if (data.worldVersion !== undefined) {
      this.worldVersion = Number(data.worldVersion) || 1;
    }
    if (data.spawnPoint) {
      this.spawnPoint = {
        x: data.spawnPoint.x ?? 300,
        y: data.spawnPoint.y ?? 300
      };
    }
    if (data.playCameraZoom !== undefined) {
      this.setPlayCameraZoom(data.playCameraZoom);
    }
    if (data.tiltShiftBlur !== undefined) {
      this.setTiltShiftBlur(data.tiltShiftBlur);
    }
    if (data.layerOrder && Array.isArray(data.layerOrder)) {
      this.setLayerOrder(data.layerOrder);
    }
    if (data.waterConfig && this.waterWaveRenderer) {
      this.waterWaveRenderer.setConfig(data.waterConfig);
    }
    if (data.magmaConfig && this.magmaRenderer) {
      this.magmaRenderer.setConfig(data.magmaConfig);
    }

    if (data.groundItems && Array.isArray(data.groundItems)) {
      this.groundItems = new Map();
      for (const item of data.groundItems) {
        if (item && item.id) {
          this.groundItems.set(item.id, {
            id: item.id,
            itemId: item.itemId || 'stone',
            name: item.name || 'Pedra',
            count: item.count || 1,
            x: item.x || 0,
            y: item.y || 0,
            floatTimer: Math.random() * Math.PI * 2,
            spawnTime: Date.now()
          });
        }
      }
    }

    const deserializeLayer = (source) => {
      const map = new Map();
      if (!source) return map;
      if (Array.isArray(source)) {
        const cols = data.cols || 40;
        source.forEach((cell, idx) => {
          if (cell) {
            const x = idx % cols;
            const y = Math.floor(idx / cols);
            map.set(this.getKey(x, y), cell);
          }
        });
      } else {
        for (const [k, v] of Object.entries(source)) {
          if (v) map.set(k, v);
        }
      }
      return map;
    };

    this.layers = {
      ground: deserializeLayer(data.layers.ground),
      decor: deserializeLayer(data.layers.decor),
      solid: deserializeLayer(data.layers.solid),
      characters: deserializeLayer(data.layers.characters || data.layers.player),
      overhead: deserializeLayer(data.layers.overhead),
      colliders: deserializeLayer(data.layers.colliders)
    };

    // Auto-migrate and strengthen any invisible colliders across all layers
    const ensureColliderDef = (cell) => {
      if (!cell || !cell.tileId) return;
      if (cell.tileId.startsWith('invisible-collider') || cell.tileId.includes('invisible')) {
        cell.isRoot = true;
        if (!cell.collider || !cell.collider.enabled) {
          if (cell.tileId === 'invisible-collider-top') {
            cell.collider = { enabled: true, x: 0, y: 0, w: 64, h: 20 };
          } else if (cell.tileId === 'invisible-collider-bottom') {
            cell.collider = { enabled: true, x: 0, y: 44, w: 64, h: 20 };
          } else if (cell.tileId === 'invisible-collider-left') {
            cell.collider = { enabled: true, x: 0, y: 0, w: 20, h: 64 };
          } else if (cell.tileId === 'invisible-collider-right') {
            cell.collider = { enabled: true, x: 44, y: 0, w: 20, h: 64 };
          } else if (cell.tileId === 'invisible-collider-corner-tl') {
            cell.collider = { enabled: true, x: 0, y: 0, w: 64, h: 20, boxes: [{ x: 0, y: 0, w: 64, h: 20 }, { x: 0, y: 20, w: 20, h: 44 }] };
          } else if (cell.tileId === 'invisible-collider-corner-tr') {
            cell.collider = { enabled: true, x: 0, y: 0, w: 64, h: 20, boxes: [{ x: 0, y: 0, w: 64, h: 20 }, { x: 44, y: 20, w: 20, h: 44 }] };
          } else if (cell.tileId === 'invisible-collider-corner-bl') {
            cell.collider = { enabled: true, x: 0, y: 44, w: 64, h: 20, boxes: [{ x: 0, y: 44, w: 64, h: 20 }, { x: 0, y: 0, w: 20, h: 44 }] };
          } else if (cell.tileId === 'invisible-collider-corner-br') {
            cell.collider = { enabled: true, x: 0, y: 44, w: 64, h: 20, boxes: [{ x: 0, y: 44, w: 64, h: 20 }, { x: 44, y: 0, w: 20, h: 44 }] };
          } else if (cell.tileId === 'invisible-collider-2x2') {
            cell.collider = { enabled: true, x: 0, y: 0, w: 128, h: 128 };
          } else {
            cell.collider = { enabled: true, x: 0, y: 0, w: 64, h: 64 };
          }
        }
      }
    };

    for (const [, cell] of this.layers.colliders.entries()) {
      ensureColliderDef(cell);
    }

    // Auto-migrate any invisible colliders in legacy layers to the dedicated colliders layer
    for (const [layerKey, layerMap] of Object.entries(this.layers)) {
      if (layerKey === 'colliders') continue;
      for (const [coordKey, cell] of layerMap.entries()) {
        if (cell && cell.tileId && (cell.tileId.startsWith('invisible-collider') || cell.tileId.includes('invisible'))) {
          ensureColliderDef(cell);
          if (!this.layers.colliders.has(coordKey)) {
            this.layers.colliders.set(coordKey, cell);
          }
          layerMap.delete(coordKey);
        }
      }
    }

    if (!this.layerOrder.includes('colliders')) {
      this.layerOrder.push('colliders');
    }

    this.recomputeStormCircuits();
    this.invalidateSpatialCaches();
    return true;
  }

  /**
   * Automatic 8-neighbor organic basalt/lava bank renderer for Magma Cel-Shaded.
   * Handles all 256 combinations (1-tile channels, dead-ends, 1x1 pits, rings,
   * outer corners, inner diagonal corners, bridges, and lavafall spouts) live in Play & Editor!
   */
  renderMagmaBanks(ctx, magmaCells) {
    const ground = this.layers.ground;
    const overhead = this.layers.overhead;
    const decor = this.layers.decor;
    const S = this.tileSize;

    const isMagmaNeighbor = (nx, ny, isSouthDirect = false) => {
      const k = this.getKey(nx, ny);
      const cell = ground.get(k);
      if (cell && cell.tileId) {
        const id = cell.tileId;
        if (
          id === 'magma-animated' ||
          id === 'magma-stylized' ||
          id === 'struct_bridge_volcanic_horiz' ||
          id === 'struct_bridge_volcanic_vert'
        ) {
          return true;
        }
      }
      if (isSouthDirect) {
        const ov = overhead?.get(k);
        const dc = decor?.get(k);
        if (ov?.tileId?.startsWith('tile_animated_lavafall') || dc?.tileId?.startsWith('tile_animated_lavafall')) {
          return true;
        }
      }
      return false;
    };

    const drawBand = (x, y, n, s, w, e, nw, ne, sw, se, padN, padS, padW, padE, rad, innerR, color) => {
      const top = n ? -18 : padN;
      const bottom = s ? -18 : padS;
      const left = w ? -18 : padW;
      const right = e ? -18 : padE;
      const rx = x + left;
      const ry = y + top;
      const rw = Math.max(0, S - left - right);
      const rh = Math.max(0, S - top - bottom);
      const r = Math.min(rad, rw / 2, rh / 2);

      ctx.fillStyle = color;
      if (!n || !s || !w || !e) {
        ctx.beginPath();
        // Outer tile square (clockwise)
        ctx.rect(x - 0.6, y - 0.6, S + 1.2, S + 1.2);
        // Inner recessed magma opening (subtracted via evenodd)
        if (rw > 0 && rh > 0) {
          ctx.roundRect(rx, ry, rw, rh, r);
        }
        ctx.fill('evenodd');
      }

      // Inner diagonal corners (e.g. island/chest surrounded by magma)
      if (n && w && !nw) {
        ctx.beginPath();
        ctx.moveTo(x - 0.6, y - 0.6);
        ctx.arc(x, y, innerR, 0, Math.PI * 0.5);
        ctx.closePath();
        ctx.fill();
      }
      if (n && e && !ne) {
        ctx.beginPath();
        ctx.moveTo(x + S + 0.6, y - 0.6);
        ctx.arc(x + S, y, innerR, Math.PI * 0.5, Math.PI);
        ctx.closePath();
        ctx.fill();
      }
      if (s && w && !sw) {
        ctx.beginPath();
        ctx.moveTo(x - 0.6, y + S + 0.6);
        ctx.arc(x, y + S, innerR, -Math.PI * 0.5, 0);
        ctx.closePath();
        ctx.fill();
      }
      if (s && e && !se) {
        ctx.beginPath();
        ctx.moveTo(x + S + 0.6, y + S + 0.6);
        ctx.arc(x + S, y + S, innerR, Math.PI, Math.PI * 1.5);
        ctx.closePath();
        ctx.fill();
      }
    };

    for (let i = 0; i < magmaCells.length; i++) {
      const m = magmaCells[i];
      const { tx, ty, x, y } = m;
      const n = isMagmaNeighbor(tx, ty - 1);
      const s = isMagmaNeighbor(tx, ty + 1, true);
      const w = isMagmaNeighbor(tx - 1, ty);
      const e = isMagmaNeighbor(tx + 1, ty);
      const nw = isMagmaNeighbor(tx - 1, ty - 1);
      const ne = isMagmaNeighbor(tx + 1, ty - 1);
      const sw = isMagmaNeighbor(tx - 1, ty + 1);
      const se = isMagmaNeighbor(tx + 1, ty + 1);

      if (n && s && w && e && nw && ne && sw && se) continue;

      ctx.save();
      ctx.beginPath();
      ctx.rect(x - 0.6, y - 0.6, S + 1.2, S + 1.2);
      ctx.clip();

      // 1. Hot gold outer cel-shaded lava foam glow
      drawBand(x, y, n, s, w, e, nw, ne, sw, se, 17, 13, 13, 13, 16, 15, 'rgba(253, 224, 71, 0.85)');
      // 2. Vibrant orange cel-shaded lava crust
      drawBand(x, y, n, s, w, e, nw, ne, sw, se, 14, 10, 10, 10, 14, 12, '#ff6b00');
      // 3. Dark outline + recessed 3D basalt cliff lip (deeper on north edge for top-down perspective!)
      drawBand(x, y, n, s, w, e, nw, ne, sw, se, 11, 7, 7, 7, 12, 9, '#0e1f2e');
      drawBand(x, y, n, s, w, e, nw, ne, sw, se, 9, 5.5, 5.5, 5.5, 11, 7.5, '#1b344a');
      // 4. Outer blue-slate basalt ground blend (100% seamless with tile_ground_basalt!)
      drawBand(x, y, n, s, w, e, nw, ne, sw, se, 4.5, 3.5, 3.5, 3.5, 9, 4.5, '#264966');

      ctx.restore();
    }
  }

  /**
   * Automatic 8-neighbor organic snow-to-mirror-ice bank renderer for tile_ground_ice.
   * Handles all 256 combinations (lakes, narrow frozen streams, islets, inner corners) live in Play & Editor!
   */
  renderIceBanks(ctx, iceCells) {
    const ground = this.layers.ground;
    const S = this.tileSize;

    const isIceOrWater = (nx, ny) => {
      const cell = ground.get(this.getKey(nx, ny));
      if (!cell || !cell.tileId) return false;
      const id = cell.tileId;
      return id === 'tile_ground_ice' || id === 'water-wind-waker' || id === 'water-animated';
    };

    const drawBand = (x, y, n, s, w, e, nw, ne, sw, se, padN, padS, padW, padE, rad, innerR, color) => {
      const top = n ? -18 : padN;
      const bottom = s ? -18 : padS;
      const left = w ? -18 : padW;
      const right = e ? -18 : padE;
      const rx = x + left;
      const ry = y + top;
      const rw = Math.max(0, S - left - right);
      const rh = Math.max(0, S - top - bottom);
      const r = Math.min(rad, rw / 2, rh / 2);

      ctx.fillStyle = color;
      if (!n || !s || !w || !e) {
        ctx.beginPath();
        ctx.rect(x - 0.6, y - 0.6, S + 1.2, S + 1.2);
        if (rw > 0 && rh > 0) ctx.roundRect(rx, ry, rw, rh, r);
        ctx.fill('evenodd');
      }
      if (n && w && !nw) {
        ctx.beginPath(); ctx.moveTo(x - 0.6, y - 0.6); ctx.arc(x, y, innerR, 0, Math.PI * 0.5); ctx.closePath(); ctx.fill();
      }
      if (n && e && !ne) {
        ctx.beginPath(); ctx.moveTo(x + S + 0.6, y - 0.6); ctx.arc(x + S, y, innerR, Math.PI * 0.5, Math.PI); ctx.closePath(); ctx.fill();
      }
      if (s && w && !sw) {
        ctx.beginPath(); ctx.moveTo(x - 0.6, y + S + 0.6); ctx.arc(x, y + S, innerR, -Math.PI * 0.5, 0); ctx.closePath(); ctx.fill();
      }
      if (s && e && !se) {
        ctx.beginPath(); ctx.moveTo(x + S + 0.6, y + S + 0.6); ctx.arc(x + S, y + S, innerR, Math.PI, Math.PI * 1.5); ctx.closePath(); ctx.fill();
      }
    };

    for (let i = 0; i < iceCells.length; i++) {
      const { tx, ty, x, y } = iceCells[i];
      const n = isIceOrWater(tx, ty - 1);
      const s = isIceOrWater(tx, ty + 1);
      const w = isIceOrWater(tx - 1, ty);
      const e = isIceOrWater(tx + 1, ty);
      const nw = isIceOrWater(tx - 1, ty - 1);
      const ne = isIceOrWater(tx + 1, ty - 1);
      const sw = isIceOrWater(tx - 1, ty + 1);
      const se = isIceOrWater(tx + 1, ty + 1);
      if (n && s && w && e && nw && ne && sw && se) continue;

      ctx.save();
      ctx.beginPath();
      ctx.rect(x - 0.6, y - 0.6, S + 1.2, S + 1.2);
      ctx.clip();

      // 1. Frosty white-cyan ice shoreline shimmer
      drawBand(x, y, n, s, w, e, nw, ne, sw, se, 14, 11, 11, 11, 15, 13, 'rgba(224, 242, 254, 0.85)');
      // 2. Recessed crisp glacier blue snow-bank edge
      drawBand(x, y, n, s, w, e, nw, ne, sw, se, 10, 7, 7, 7, 13, 9, '#7dd3fc');
      // 3. Soft snow shadow contour
      drawBand(x, y, n, s, w, e, nw, ne, sw, se, 7.5, 5, 5, 5, 11, 7, '#bae6fd');
      // 4. Pure snow ground blend (#eef6ff matches tile_ground_snow.svg!)
      drawBand(x, y, n, s, w, e, nw, ne, sw, se, 4.5, 3.5, 3.5, 3.5, 9, 4.5, '#eef6ff');

      ctx.restore();
    }
  }

  /**
   * Automatic 8-neighbor crystalline ice/snow bank renderer for inland water pools on the Glacial Island.
   * Mirrors renderMagmaBanks with glacial snow overhang, turquoise ice rim, and white frost foam!
   */
  renderGlacialWaterBanks(ctx, waveCells) {
    const ground = this.layers.ground;
    const overhead = this.layers.overhead;
    const decor = this.layers.decor;
    const S = this.tileSize;

    const solid = this.layers.solid;
    // APENAS neve/trilha interna (NUNCA desenha sobre bordas costeiras tile_ground_snow_edge/corner ou oceano aberto!)
    const isGlacialSnowLand = (nx, ny) => {
      const cell = ground.get(this.getKey(nx, ny));
      if (!cell || !cell.tileId) return false;
      const id = cell.tileId;
      return id === 'tile_ground_snow' || id === 'tile_ground_glacial_path';
    };

    const touchesCoastalEdge = (tx, ty) => {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const id = ground.get(this.getKey(tx + dx, ty + dy))?.tileId || '';
          if (
            id === 'tile_ground_snow_edge' ||
            id === 'tile_ground_snow_outer_corner' ||
            id === 'tile_ground_snow_inner_corner' ||
            id === 'tile_ground_snow_coast_join_e' ||
            id === 'tile_ground_snow_coast_join_w'
          ) {
            return true;
          }
        }
      }
      return false;
    };

    const hasCoastalCliffAt = (nx, ny) => {
      const c = solid?.get(this.getKey(nx, ny));
      return Boolean(c?.tileId?.startsWith('tile_cliff_glacial_coast'));
    };

    const hasWaterfallAt = (nx, ny) => {
      const k = this.getKey(nx, ny);
      const ov = overhead?.get(k);
      const dc = decor?.get(k);
      return Boolean(ov?.tileId?.startsWith('tile_animated_waterfall') || dc?.tileId?.startsWith('tile_animated_waterfall'));
    };

    // Organic irregular wavy shoreline path (matches the handcrafted irregular snow-ice coast!)
    const drawIrregularBand = (x, y, bn, bs, bw, be, bnw, bne, bsw, bse, baseN, baseS, baseW, baseE, innerR, color) => {
      const top = bn ? baseN : -20;
      const bottom = bs ? baseS : -20;
      const left = bw ? baseW : -20;
      const right = be ? baseE : -20;
      const x0 = x + left;
      const y0 = y + top;
      const x1 = x + S - right;
      const y1 = y + S - bottom;
      const rw = x1 - x0;
      const rh = y1 - y0;

      // Deterministic irregular wave offsets along each tile seam (0 at corners so seams match 100%!)
      const w1 = 2.6;
      const w2 = -2.2;

      ctx.fillStyle = color;
      if (bn || bs || bw || be) {
        ctx.beginPath();
        ctx.rect(x - 1, y - 1, S + 2, S + 2);
        if (rw > 0 && rh > 0) {
          const rNW = (bn && bw) ? Math.min(10, rw / 2, rh / 2) : 0;
          const rNE = (bn && be) ? Math.min(10, rw / 2, rh / 2) : 0;
          const rSE = (bs && be) ? Math.min(10, rw / 2, rh / 2) : 0;
          const rSW = (bs && bw) ? Math.min(10, rw / 2, rh / 2) : 0;

          ctx.moveTo(x0 + rNW, y0);
          // Top edge (wavy if bn)
          if (bn) {
            ctx.quadraticCurveTo(x0 + rw * 0.25, y0 + w1, x0 + rw * 0.5, y0);
            ctx.quadraticCurveTo(x0 + rw * 0.75, y0 + w2, x1 - rNE, y0);
          } else {
            ctx.lineTo(x1 - rNE, y0);
          }
          if (rNE > 0) ctx.quadraticCurveTo(x1, y0, x1, y0 + rNE);
          // Right edge (wavy if be)
          if (be) {
            ctx.quadraticCurveTo(x1 - w1, y0 + rh * 0.25, x1, y0 + rh * 0.5);
            ctx.quadraticCurveTo(x1 - w2, y0 + rh * 0.75, x1, y1 - rSE);
          } else {
            ctx.lineTo(x1, y1 - rSE);
          }
          if (rSE > 0) ctx.quadraticCurveTo(x1, y1, x1 - rSE, y1);
          // Bottom edge (wavy if bs)
          if (bs) {
            ctx.quadraticCurveTo(x0 + rw * 0.75, y1 - w1, x0 + rw * 0.5, y1);
            ctx.quadraticCurveTo(x0 + rw * 0.25, y1 - w2, x0 + rSW, y1);
          } else {
            ctx.lineTo(x0 + rSW, y1);
          }
          if (rSW > 0) ctx.quadraticCurveTo(x0, y1, x0, y1 - rSW);
          // Left edge (wavy if bw)
          if (bw) {
            ctx.quadraticCurveTo(x0 + w1, y0 + rh * 0.75, x0, y0 + rh * 0.5);
            ctx.quadraticCurveTo(x0 + w2, y0 + rh * 0.25, x0, y0 + rNW);
          } else {
            ctx.lineTo(x0, y0 + rNW);
          }
          if (rNW > 0) ctx.quadraticCurveTo(x0, y0, x0 + rNW, y0);
          ctx.closePath();
        }
        ctx.fill('evenodd');
      }

      // Inner diagonal corners (organic rounded rocky ice tabs)
      if (!bn && !bw && bnw) {
        ctx.beginPath(); ctx.moveTo(x - 1, y - 1); ctx.arc(x, y, innerR, 0, Math.PI * 0.5); ctx.closePath(); ctx.fill();
      }
      if (!bn && !be && bne) {
        ctx.beginPath(); ctx.moveTo(x + S + 1, y - 1); ctx.arc(x + S, y, innerR, Math.PI * 0.5, Math.PI); ctx.closePath(); ctx.fill();
      }
      if (!bs && !bw && bsw) {
        ctx.beginPath(); ctx.moveTo(x - 1, y + S + 1); ctx.arc(x, y + S, innerR, -Math.PI * 0.5, 0); ctx.closePath(); ctx.fill();
      }
      if (!bs && !be && bse) {
        ctx.beginPath(); ctx.moveTo(x + S + 1, y + S + 1); ctx.arc(x + S, y + S, innerR, Math.PI, Math.PI * 1.5); ctx.closePath(); ctx.fill();
      }
    };

    for (let i = 0; i < waveCells.length; i++) {
      const { tx, ty, x, y } = waveCells[i];
      // Pula células de oceano/costa cobertas por falésia ou adjacentes à borda irregular da ilha
      if (hasCoastalCliffAt(tx, ty) || touchesCoastalEdge(tx, ty)) continue;

      const bn = isGlacialSnowLand(tx, ty - 1) && !hasWaterfallAt(tx, ty - 1) && !hasWaterfallAt(tx, ty);
      const bs = isGlacialSnowLand(tx, ty + 1) && !hasWaterfallAt(tx, ty + 1);
      const bw = isGlacialSnowLand(tx - 1, ty);
      const be = isGlacialSnowLand(tx + 1, ty);
      const bnw = isGlacialSnowLand(tx - 1, ty - 1);
      const bne = isGlacialSnowLand(tx + 1, ty - 1);
      const bsw = isGlacialSnowLand(tx - 1, ty + 1);
      const bse = isGlacialSnowLand(tx + 1, ty + 1);

      if (!bn && !bs && !bw && !be && !bnw && !bne && !bsw && !bse) continue;

      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, S + 0.5, S + 0.5);
      ctx.clip();

      // 1. Soft white icy seafoam lapping the irregular shoreline
      drawIrregularBand(x, y, bn, bs, bw, be, bnw, bne, bsw, bse, 17, 14, 14, 14, 15, 'rgba(255, 255, 255, 0.78)');
      // 2. Crisp dark glacial outline (#082f49)
      drawIrregularBand(x, y, bn, bs, bw, be, bnw, bne, bsw, bse, 13.5, 10.5, 10.5, 10.5, 12, '#082f49');
      // 3. Faceted turquoise ice rim (#38bdf8)
      drawIrregularBand(x, y, bn, bs, bw, be, bnw, bne, bsw, bse, 11.5, 8.5, 8.5, 8.5, 10, '#38bdf8');
      // 4. Pure snow overhang (#ffffff -> #eef6ff seamless blend into tile_ground_snow!)
      drawIrregularBand(x, y, bn, bs, bw, be, bnw, bne, bsw, bse, 6.5, 4.5, 4.5, 4.5, 6, '#eef6ff');

      ctx.restore();
    }
  }

  /**
   * Seamless 4-neighbor auto-connecting crystal ice wall renderer for tile_ice_wall_*.
   * Eliminates all white gaps at corners, T-junctions, crosses, and end-caps live in Play & Editor!
   */
  drawAutoIceWall(ctx, destX, destY, tx, ty, S) {
    const solid = this.layers.solid;
    const isWallLike = (nx, ny) => {
      const c = solid?.get(this.getKey(nx, ny));
      if (!c || !c.tileId) return false;
      return c.tileId.startsWith('tile_ice_wall_');
    };

    const n = isWallLike(tx, ty - 1);
    const s = isWallLike(tx, ty + 1);
    const w = isWallLike(tx - 1, ty);
    const e = isWallLike(tx + 1, ty);

    ctx.save();
    ctx.translate(destX, destY);

    const xL = w ? -1 : 12;
    const xR = e ? S + 1 : S - 12;

    if (!s) {
      ctx.fillStyle = 'rgba(12, 74, 110, 0.28)';
      ctx.beginPath();
      ctx.roundRect(xL, 50, xR - xL, 11, 5);
      ctx.fill();
    }

    const drawUnion = (padHTop, padHBot, padVLeft, padVRight, fillStyle, radius = 6) => {
      ctx.fillStyle = fillStyle;
      ctx.beginPath();
      ctx.roundRect(padVLeft, padHTop, (S - padVRight) - padVLeft, (S - padHBot) - padHTop, radius);
      ctx.fill();
      if (w) ctx.fillRect(-1, padHTop, S / 2 + 2, (S - padHBot) - padHTop);
      if (e) ctx.fillRect(S / 2 - 1, padHTop, S / 2 + 2, (S - padHBot) - padHTop);
      if (n) ctx.fillRect(padVLeft, -1, (S - padVRight) - padVLeft, S / 2 + 2);
      if (s) ctx.fillRect(padVLeft, S / 2 - 1, (S - padVRight) - padVLeft, S / 2 + 2);
    };

    // Crisp outer outline (#082f49)
    drawUnion(8, 7, 10, 10, '#082f49', 7);
    // Mid turquoise crystal body (#0284c7)
    drawUnion(10.5, 9.5, 12.5, 12.5, '#0284c7', 5.5);
    // Lit cyan left/upper bevel (#38bdf8)
    drawUnion(10.5, 16, 12.5, 22, '#38bdf8', 5);
    // Snow-capped top ridge (#ffffff with crisp #082f49 border)
    drawUnion(10.5, 36, 16.5, 16.5, '#082f49', 4.5);
    drawUnion(12.2, 38, 18.2, 18.2, '#ffffff', 3.5);

    if (!s) {
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(w ? 10 : 20, 32);
      ctx.lineTo(w ? 16 : 26, 48);
      if (e) {
        ctx.moveTo(46, 32);
        ctx.lineTo(52, 48);
      }
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Compara duas células de tile rapidamente (evita JSON.stringify nos milhares de tiles inalterados).
   */
  static areCellsEqual(a, b) {
    if (a === b) return true;
    if (!a || !b) return false;
    if (
      a.tileId !== b.tileId ||
      Boolean(a.isRoot !== false) !== Boolean(b.isRoot !== false) ||
      (a.rootX ?? null) !== (b.rootX ?? null) ||
      (a.rootY ?? null) !== (b.rootY ?? null) ||
      (Number(a.rotation) || 0) !== (Number(b.rotation) || 0) ||
      Boolean(a.flipX) !== Boolean(b.flipX) ||
      (a.depthOffset ?? null) !== (b.depthOffset ?? null)
    ) {
      return false;
    }
    const aCol = a.collider || null;
    const bCol = b.collider || null;
    if (aCol !== bCol) {
      if (!aCol || !bCol || JSON.stringify(aCol) !== JSON.stringify(bCol)) return false;
    }
    const aExtra = a.extraProps || null;
    const bExtra = b.extraProps || null;
    if (aExtra !== bExtra) {
      if (!aExtra || !bExtra || JSON.stringify(aExtra) !== JSON.stringify(bExtra)) return false;
    }
    return true;
  }

  /**
   * Calcula um diff compacto (delta) entre o mapa atual e o mapa canônico (defaultWorldMap.json).
   * Reduz o tamanho salvo no IndexedDB de ~8.6 MB para poucos KB preservando 100% das alterações.
   */
  static computeMapDiff(currentMapData, baseMapData) {
    if (!currentMapData?.layers || !baseMapData?.layers) return null;
    const layerNames = ['ground', 'decor', 'solid', 'characters', 'overhead', 'colliders'];
    const addedOrModified = {};
    const removed = {};

    for (const layerName of layerNames) {
      const curLayer = currentMapData.layers[layerName] || {};
      const baseLayer = baseMapData.layers[layerName] || {};
      let layerAdded = null;
      let layerRemoved = null;

      for (const key in curLayer) {
        if (!Object.prototype.hasOwnProperty.call(curLayer, key)) continue;
        const curCell = curLayer[key];
        if (!curCell) continue;
        const baseCell = baseLayer[key];
        if (!baseCell || !TileMap.areCellsEqual(curCell, baseCell)) {
          if (!layerAdded) layerAdded = {};
          layerAdded[key] = curCell;
        }
      }

      for (const key in baseLayer) {
        if (!Object.prototype.hasOwnProperty.call(baseLayer, key)) continue;
        if (!baseLayer[key]) continue;
        if (!curLayer[key]) {
          if (!layerRemoved) layerRemoved = [];
          layerRemoved.push(key);
        }
      }

      if (layerAdded) addedOrModified[layerName] = layerAdded;
      if (layerRemoved) removed[layerName] = layerRemoved;
    }

    const diff = {
      format: 'map_diff_v1',
      baseWorldVersion: Number(baseMapData.worldVersion || 1),
      worldVersion: Number(currentMapData.worldVersion || baseMapData.worldVersion || 1),
      addedOrModified,
      removed
    };

    const metaFields = ['spawnPoint', 'playCameraZoom', 'tiltShiftBlur', 'layerOrder', 'waterConfig', 'magmaConfig'];
    for (const field of metaFields) {
      if (currentMapData[field] !== undefined && JSON.stringify(currentMapData[field]) !== JSON.stringify(baseMapData[field])) {
        diff[field] = currentMapData[field];
      }
    }

    if (Array.isArray(currentMapData.groundItems) && currentMapData.groundItems.length > 0) {
      diff.groundItems = currentMapData.groundItems;
    } else if (Array.isArray(baseMapData.groundItems) && baseMapData.groundItems.length > 0) {
      diff.groundItems = [];
    }

    return diff;
  }

  /**
   * Reconstrói o mapa completo aplicando o diff salvo sobre o mapa canônico (defaultWorldMap.json),
   * sem mutar o objeto baseMapData.
   */
  static applyMapDiff(baseMapData, mapDiff, { preservePlayerPlacedOnly = false } = {}) {
    if (!baseMapData?.layers) return null;
    const layerNames = ['ground', 'decor', 'solid', 'characters', 'overhead', 'colliders'];
    const mergedLayers = {};

    for (const layerName of layerNames) {
      const baseLayer = baseMapData.layers[layerName] || {};
      const copy = { ...baseLayer };

      if (mapDiff && !preservePlayerPlacedOnly) {
        const remList = mapDiff.removed?.[layerName];
        if (Array.isArray(remList)) {
          for (const key of remList) {
            delete copy[key];
          }
        }
      }

      const addMap = mapDiff?.addedOrModified?.[layerName];
      if (addMap && typeof addMap === 'object') {
        for (const [key, cell] of Object.entries(addMap)) {
          if (!cell) continue;
          if (preservePlayerPlacedOnly && cell.extraProps?.placedByPlayer !== true) continue;
          copy[key] = cell;
        }
      }

      mergedLayers[layerName] = copy;
    }

    const merged = {
      ...baseMapData,
      layers: mergedLayers
    };

    if (mapDiff && !preservePlayerPlacedOnly) {
      if (mapDiff.worldVersion !== undefined) merged.worldVersion = mapDiff.worldVersion;
      if (mapDiff.spawnPoint !== undefined) merged.spawnPoint = mapDiff.spawnPoint;
      if (mapDiff.playCameraZoom !== undefined) merged.playCameraZoom = mapDiff.playCameraZoom;
      if (mapDiff.tiltShiftBlur !== undefined) merged.tiltShiftBlur = mapDiff.tiltShiftBlur;
      if (mapDiff.layerOrder !== undefined) merged.layerOrder = mapDiff.layerOrder;
      if (mapDiff.waterConfig !== undefined) merged.waterConfig = mapDiff.waterConfig;
      if (mapDiff.magmaConfig !== undefined) merged.magmaConfig = mapDiff.magmaConfig;
      if (mapDiff.groundItems !== undefined) merged.groundItems = mapDiff.groundItems;
    }

    return merged;
  }
}
