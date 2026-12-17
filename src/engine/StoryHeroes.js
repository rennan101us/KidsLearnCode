import { DEFAULT_AVATAR_CONFIG } from './animation/AvatarConfig.js';
import { defaultAdventurerLook, playerLook } from './animation/ArcosPlayer.js';

export const STORY_HEROES = {
  koda: {
    name: 'Koda', gender: 'male',
    arcos: playerLook({ ...defaultAdventurerLook, hair: 3, color: 2, skin: 3, eyes: 1, hat: 0, top: 4, bag: 1 })
  },
  misty: {
    name: 'Misty', gender: 'female',
    arcos: playerLook({ skin: 1, hair: 1, color: 1, eyes: 2, nose: 0, cheek: 0, mouth: 0, glasses: 0, top: 1, bottom: 0, shoe: 0, hat: 3, neckwear: 0, bag: 2, trousers: 0, laces: 1, waist: 0, badge: 0, wrists: 0 })
  }
};

export function isStoryHero(id) {
  return Object.hasOwn(STORY_HEROES, id);
}

export function storyHeroAvatar(id) {
  const hero = STORY_HEROES[id];
  return hero ? { ...DEFAULT_AVATAR_CONFIG, ...hero, arcos: { ...hero.arcos } } : null;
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
