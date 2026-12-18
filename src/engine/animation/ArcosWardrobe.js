import { defaultAdventurerLook, playerFields, playerLook } from './ArcosPlayer.js';

export const WARDROBE_VERSION = 2;
export const ARCOS_CLOTHING_FIELDS = ['top', 'trousers', 'laces', 'glasses', 'hat', 'neckwear', 'bag', 'waist', 'badge', 'wrists'];

export function starterWardrobe(storyHero) {
  const top = storyHero === 'koda' ? 0 : storyHero === 'misty' ? 1 : defaultAdventurerLook.top;
  const laces = storyHero === 'koda' || storyHero === 'misty' ? 0 : defaultAdventurerLook.laces;
  return { top, trousers: 0, laces, glasses: 1 };
}

export function starterOutfitIds(storyHero) {
  return Object.entries(starterWardrobe(storyHero)).map(([key, index]) => `arcos_${key}_${index}`);
}

export function isWardrobeOptionAvailable(key, index, owned) {
  if (!ARCOS_CLOTHING_FIELDS.includes(key)) return true;
  if (index === 0 && !['top', 'trousers', 'laces'].includes(key)) return true;
  return owned.has(`arcos_${key}_${index}`);
}

export function restrictWardrobe(look, owned, storyHero) {
  const result = playerLook(look);
  const starter = starterWardrobe(storyHero);
  for (const key of ARCOS_CLOTHING_FIELDS) {
    if (!isWardrobeOptionAvailable(key, result[key], owned)) {
      result[key] = starter[key] ?? 0;
      if (key === 'top') {
        delete result.topHex;
        delete result.trimHex;
      }
    }
  }
  return result;
}

export function randomOwnedLook(look, owned, storyHero) {
  const result = restrictWardrobe(look, owned, storyHero);
  for (const key of ARCOS_CLOTHING_FIELDS) {
    const options = playerFields[key].slice(1).map((_, index) => index)
      .filter(index => isWardrobeOptionAvailable(key, index, owned));
    if (options.length) result[key] = options[Math.floor(Math.random() * options.length)];
  }
  return result;
}
