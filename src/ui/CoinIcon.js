import { ISLAND_ART_DIR } from '../engine/IslandArt.js';

export function getCoinIconHtml(size) {
  return `<img src="${ISLAND_ART_DIR}icones/moeda-da-ilha.svg" width="${size}" height="${size}" alt="" style="flex-shrink:0;vertical-align:middle;">`;
}
