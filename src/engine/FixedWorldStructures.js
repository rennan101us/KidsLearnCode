// Estruturas de missões que sempre aparecem em uma posição específica no arquipélago.
export const LUA_PIER = { tileId: 'struct_wooden_pier', layer: 'decor', tx: 29, ty: -1, width: 2, height: 2, collider: { enabled: false } };
export const GLACIAL_WELL = { tileId: 'struct_water_well', layer: 'solid', tx: 46, ty: 58, width: 2, height: 2 };
export const GLACIAL_WELL_LESSON_ID = 'pingo_04_waterfall';

export function hasFixedStructure(map, structure, overworldJSON = null) {
  const { tileId, layer, tx, ty, width, height } = structure;
  for (let dy = 0; dy < height; dy++) {
    for (let dx = 0; dx < width; dx++) {
      const x = tx + dx;
      const y = ty + dy;
      const cell = overworldJSON ? overworldJSON.layers[layer][map.getKey(x, y)] : map.getTile(layer, x, y);
      if (cell?.tileId !== tileId || cell.rootX !== tx || cell.rootY !== ty || cell.rotation) return false;
    }
  }
  return true;
}

export function buildFixedStructure(map, structure, overworldJSON = null) {
  if (hasFixedStructure(map, structure, overworldJSON)) return false;
  const { tileId, layer, tx, ty, width, height, collider = null } = structure;
  if (overworldJSON) {
    // Uma lição concluída num interior altera o arquipélago salvo, não o cômodo ativo.
    for (let dy = 0; dy < height; dy++) {
      for (let dx = 0; dx < width; dx++) {
        const isRoot = dx === 0 && dy === 0;
        overworldJSON.layers[layer][map.getKey(tx + dx, ty + dy)] = {
          tileId, isRoot, rootX: tx, rootY: ty, rotation: 0, flipX: false,
          ...(isRoot && collider ? { collider: { ...collider } } : {})
        };
      }
    }
  } else {
    map.placeMultiTile(layer, tx, ty, { id: tileId, gridW: width, gridH: height }, 0, false, collider ? { ...collider } : null);
  }
  return true;
}
