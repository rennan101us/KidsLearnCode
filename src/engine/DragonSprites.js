// Gameplay IDs stay independent of the artwork used to render them.
const artwork = new Map([
  ['dragon_fly_zephyr', 'dragon_fly_zephyr'],
  ['dragon_fly_storm', 'dragon_fly_storm'],
  ['dragon_fly_solar', 'dragon_fly_solar'],
  ['dragon_land_boulder', 'dragon_land_boulder'],
  ['dragon_land_magma', 'dragon_land_magma'],
  ['dragon_land_forest', 'dragon_land_forest'],
  ['dragon_water_coral', 'dragon_water_coral'],
  ['dragon_water_frost', 'dragon_water_frost'],
  ['dragon_water_abyss', 'dragon_water_abyss'],
  ['dragon_mythic_lua', 'dragon_mythic_lua']
]);

const standard = {
  flying_side: 'flying/dragon_flying_frame_',
  flying_side_back: 'flying_side_layers/back_',
  flying_side_front: 'flying_side_layers/front_',
  flying_south: 'flying_south_front/dragon_flying_south_frame_',
  flying_north: 'flying_north_back/dragon_flying_north_back_frame_'
};
const zephyr = {
  ...standard,
  flying_side: 'flying/zephyr_flying_right_frame_',
  flying_south: 'flying_south_front/zephyr_flying_south_frame_',
  flying_north: 'flying_north_back/zephyr_flying_north_frame_'
};

export function dragonFramePath(id, series = 'flying_side', frame = 1) {
  const folder = artwork.get(id);
  if (!folder) return null;
  const paths = folder === 'dragon_fly_zephyr' ? zephyr : standard;
  return `assets/Dragon/${folder}/${paths[series]}${frame}.svg`;
}

export function dragonPortraitPath(id, frame = 1) {
  return dragonFramePath(id, id === 'dragon_fly_storm' ? 'flying_side' : 'flying_south', frame);
}

export function dragonStampPath(id) {
  return artwork.has(id) ? `assets/Dragon/stamps/${id}.svg` : null;
}

let cache;
export function loadDragonFrames() {
  if (typeof Image === 'undefined') return {};
  if (cache) return cache;
  const frames = {};
  for (const folder of new Set(artwork.values())) {
    const set = {};
    for (const series of Object.keys(standard)) {
      set[series] = Array.from({ length: 8 }, (_, index) => {
        const image = new Image();
        image.src = dragonFramePath(folder, series, index + 1);
        return image;
      });
    }
    set.flying = set.flying_side;
    frames[folder] = set;
  }
  for (const [id, folder] of artwork) frames[id] = frames[folder];
  cache = frames;
  return frames;
}
