import { DEFAULT_AVATAR_CONFIG } from './animation/AvatarConfig.js';
import { playerLook } from './animation/ArcosPlayer.js';

// Canonical outfits from the hero section of the Takuna homepage.
const HERO_SHORTS = '#175a6b';
const HERO_SHOES = '#8b542f';
const KODA_SHIRT = '#079ba6';
const MISTY_SHIRT = '#f5bf28';
const KODA_HAIR = '#754427';
const MISTY_HAIR = '#94334a';

const heroOutfit = {
  skin: 0, nose: 0, cheek: 0, glasses: 0, hat: 0, neckwear: 0,
  bag: 0, bottom: 0, shoe: 0, trousers: 0, laces: 0, waist: 0,
  badge: 0, wrists: 0, bottomHex: HERO_SHORTS, shoeHex: HERO_SHOES, eyesHex: '#6f482e'
};

export const STORY_HEROES = {
  koda: {
    name: 'Koda', gender: 'male',
    hairColor: KODA_HAIR,
    topColorPrimary: KODA_SHIRT,
    topColorSecondary: '#0b828c',
    bottomColor: HERO_SHORTS,
    shoesColor: HERO_SHOES,
    arcos: playerLook({
      ...heroOutfit, hair: 0, color: 0, colorHex: KODA_HAIR, eyes: 0,
      mouth: 3, top: 0, topHex: KODA_SHIRT,
      trimHex: '#0b828c'
    })
  },
  misty: {
    name: 'Misty', gender: 'female',
    hairColor: MISTY_HAIR,
    topColorPrimary: MISTY_SHIRT,
    topColorSecondary: '#e4a821',
    bottomColor: HERO_SHORTS,
    shoesColor: HERO_SHOES,
    arcos: playerLook({
      ...heroOutfit, hair: 1, color: 1, colorHex: MISTY_HAIR, eyes: 2,
      mouth: 0, top: 1, topHex: MISTY_SHIRT, trimHex: '#e4a821'
    })
  }
};

export function isStoryHero(id) {
  return Object.hasOwn(STORY_HEROES, id);
}

export function storyHeroAvatar(id) {
  if (!isStoryHero(id)) return null;
  const hero = STORY_HEROES[id];
  return { ...DEFAULT_AVATAR_CONFIG, ...hero, arcos: { ...hero.arcos } };
}

export function siblingOf(id) {
  return id === 'misty'
    ? { name: 'Koda', relation: 'irmão', article: 'seu irmão' }
    : { name: 'Misty', relation: 'irmã', article: 'sua irmã' };
}

export function siblingLetter(id, playerName) {
  const sibling = siblingOf(id);
  return {
    to: playerName,
    from: sibling.name,
    paragraphs: [
      id === 'misty' ? 'Querida irmã,' : 'Querido irmão,',
      'Estou bem! Depois que caímos daquele barco, acabei chegando a uma ilha muito distante.',
      'Este lugar está cheio de dragões ferozes. Ainda estou tentando descobrir uma maneira de sair daqui.',
      'Espero que você também esteja bem. Algum dia vamos nos encontrar novamente.',
      'Sinto sua falta.'
    ]
  };
}
