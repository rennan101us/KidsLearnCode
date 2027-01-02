export const ISLAND_ART_DIR = 'assets/ilha-lua/';
export const UNKNOWN_ITEM_ART = ISLAND_ART_DIR + 'icones/unknown_item.svg';

const VARIANT_LABELS = {
  east: 'Leste', north: 'Norte', south: 'Sul', open: 'Aberto',
  edge: 'Borda', edge_vert: 'Borda Vertical', edge_vert_right: 'Borda Vertical Direita',
  coast_join_left: 'Encaixe Costa Esquerda', coast_join_right: 'Encaixe Costa Direita',
  outer_corner: 'Canto externo', inner_corner: 'Canto interno',
  topo: 'Topo', corpo: 'Corpo', base: 'Base'
};

const LEGACY_ITEM_ICONS = {
  coin: 'gold_coin', seed: 'pumpkin_seed', fish: 'sea_bass', flower: 'magic_flower'
};

const PASSABLE_STRUCTURES = /^(struct_(bridge|ramp|stairs)_|struct_wooden_pier(_north)?$|struct_storm_bridge_on$|prop_animated_campfire$|tile_animated_waterfall$|prop_round_rug$|struct_floral_arch$)/;

function getTileCategory(id, previous) {
  if (previous) return previous.category;
  if (id === 'tile_animated_waterfall') return 'Water';
  if (id.startsWith('tile_')) return 'Terrain';
  if (id.startsWith('nature_')) return 'Nature';
  if (id.includes('dragon') || id.includes('incubator')) return 'Dragons';
  return 'Structures';
}

function getTileLayer(id, previous) {
  if (previous) return previous.layer;
  if (id.startsWith('tile_ground_') || /^(struct_(ramp|stairs|bridge_volcanic)_)/.test(id)) return 'ground';
  if (id.startsWith('tile_decor_') || id === 'tile_animated_waterfall' || id === 'prop_animated_campfire' || id === 'struct_wooden_pier' || id === 'struct_wooden_pier_north' || id === 'struct_storm_bridge_on' || id === 'prop_round_rug') return 'decor';
  return 'solid';
}

function getCollider(id, variant, previous) {
  if (id.startsWith('tile_cliff_') || id.startsWith('tile_ice_') || id === 'struct_storm_bridge_off') {
    return { enabled: true, x: 0, y: 8, w: 64, h: 56 };
  }
  if (variant === 'struct_fence_wood_gate_open') {
    return {
      enabled: true, x: 0, y: 10, w: 64, h: 45,
      boxes: [{ x: 0, y: 24, w: 9, h: 29 }, { x: 53, y: 10, w: 11, h: 43 }]
    };
  }
  if (id.startsWith('struct_fence_')) {
    return { enabled: true, x: 0, y: 37, w: 64, h: 13 };
  }
  if (id.startsWith('tile_') || PASSABLE_STRUCTURES.test(id)) return { enabled: false };

  const [x, y, w, h] = variant.areaVisivelPx;
  const smallBase = id.startsWith('nature_') || id === 'struct_lantern_post' || previous?.isCharacter;
  const footW = Math.round(w * (smallBase ? 0.43 : 0.86));
  const footH = Math.min(smallBase ? 16 : 40, Math.round(h * 0.43));
  return { enabled: true, x: x + Math.round((w - footW) / 2), y: y + h - footH - 2, w: footW, h: footH };
}

export function registerIslandArt(loader, manifest, names) {
  for (const [id, entry] of Object.entries(manifest)) {
    if (!entry.cenario) continue;
    const firstTile = entry.cenario[0].variante;
    loader.islandPlacementIds.set(id, id === 'tile_animated_waterfall' ? id : firstTile);

    for (const variant of entry.cenario) {
      const tileId = variant.variante;
      const previous = loader.getTileMetadata(tileId);
      const baseName = names.get(id) || entry.nome || previous?.name || id.replaceAll('_', ' ');
      const suffix = tileId === id ? '' : VARIANT_LABELS[tileId.slice(id.length + 1)];
      const animation = entry.animacao || entry.animacoes?.find(({ segmento }) => tileId === id + '_' + segmento);
      const tile = {
        id: tileId,
        name: suffix ? baseName + ' · ' + suffix : baseName,
        category: getTileCategory(id, previous),
        layer: getTileLayer(id, previous),
        gridW: variant.grade[0],
        gridH: variant.grade[1],
        // Visual maior que a pegada (ex.: impressora 1x1 desenhada grande).
        ...(variant.escala ? { scale: variant.escala } : {}),
        src: ISLAND_ART_DIR + variant.arquivo,
        collider: getCollider(id, variant, previous),
        isIslandArt: true,
        isBuilding: id.startsWith('prop_house_'),
        isTree: /^nature_(oak|pine|tree_dead|tree_storm)_/.test(id),
        isRock: /^nature_(rock|iron_vein)_/.test(id) || id === 'iron_ore',
        isFloor: id.startsWith('tile_ground_'),
        ...(id === 'tile_animated_waterfall' && {
          waterfall: 'water', waterfallSegment: tileId.slice(id.length + 1), editorHidden: true
        }),
        isIncubator: previous?.isIncubator || id === 'prop_dragon_incubator',
        ...(animation && { isAnimated: true, islandSheets: [animation] })
      };
      if (previous) Object.assign(previous, tile);
      else loader.overworldTiles.push(tile);
    }

    if (id === 'tile_animated_waterfall') {
      loader.overworldTiles.push({
        id, name: names.get(id) || 'Cachoeira',
        category: 'Water', layer: 'decor', gridW: 1, gridH: 3,
        previewSrc: ISLAND_ART_DIR + entry.icone,
        waterfall: 'water', editorHidden: true, isAnimated: true, isIslandArt: true,
        islandSheets: entry.animacoes, collider: { enabled: false }
      });
    }
  }
  loader.islandArt = manifest;
}

export function getInventoryPlacementTile(loader, item) {
  if (!item || item.category === 'currency' || item.category === 'tool') return null;
  for (const id of [item.assetId, item.tileId, item.id]) {
    if (!id || id.startsWith('tool_') || id === 'gold_coin') continue;
    const tileId = loader.islandPlacementIds.get(id) || loader.islandArt[id]?.tileId || id;
    const tile = loader.getTileMetadata(tileId);
    if (tile && !tile.isCharacter && !tile.isDragon && !tile.isInvisibleAsset) return tile;
  }
  return null;
}

export function getIslandItemImage(loader, item) {
  // Item com ícone dedicado marcado no manifesto mostra o ícone na bolsa,
  // não a arte detalhada do cenário encolhida no slot.
  const bagIds = [item.id, item.assetId, item.tileId].filter(Boolean);
  for (const id of bagIds) {
    const entry = loader.islandArt[id];
    if (entry?.usarIconeNaBolsa && entry.icone) return ISLAND_ART_DIR + entry.icone;
  }
  const placement = getInventoryPlacementTile(loader, item);
  const worldArt = placement?.src || placement?.previewSrc;
  if (worldArt && !placement.isWaterWaves && !placement.isMagma) return worldArt;

  const manifest = loader.islandArt;
  const ids = [item.id, item.assetId, item.tileId].filter(Boolean);
  for (const id of ids) {
    const icon = manifest[id]?.icone;
    if (icon) return ISLAND_ART_DIR + icon;
  }

  const egg = manifest[item.speciesId]?.ovo;
  if (egg) return ISLAND_ART_DIR + egg;

  for (const id of ids) {
    const tile = loader.getTileMetadata(manifest[id]?.tileId || id);
    if (tile?.src || tile?.previewSrc) return tile.previewSrc || tile.src;
  }

  const icon = manifest[LEGACY_ITEM_ICONS[item.iconKey] || item.iconKey]?.icone;
  return icon ? ISLAND_ART_DIR + icon : UNKNOWN_ITEM_ART;
}

export function cacheIslandFrames(tile, images) {
  const sheets = tile.islandSheets.map(sheet => images.get(ISLAND_ART_DIR + sheet.arquivo));
  if (sheets.some(image => !image)) return;
  const { quadros, quadro: [width, height] } = tile.islandSheets[0];

  tile.frames = Array.from({ length: quadros }, (_, frame) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height * sheets.length;
    const ctx = canvas.getContext('2d');
    sheets.forEach((sheet, row) => {
      ctx.drawImage(sheet, frame * width, 0, width, height, 0, row * height, width, height);
    });
    const key = 'ilha-lua-frame:' + tile.id + ':' + frame;
    images.set(key, canvas);
    return key;
  });
}
