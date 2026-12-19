/* DESSINS d'Oracles : quatre emblèmes (soleil, lune, pierre, crâne) et les tablettes du grimoire */
import { C } from '../../engine/palette.js';
import { pixmap } from '../../engine/pixmap.js';
import { CARD } from '../../engine/props/card.js';

const ART = {
  sun: ['....#....', '.#..#..#.', '..#####..', '..#####..', '#########', '..#####..', '..#####..', '.#..#..#.', '....#....'],
  moon: ['...####..', '..###....', '.###.....', '.###.....', '.###.....', '.###.....', '.####...#', '..######.', '...####..'],
  neutral: ['.........', '..#####..', '.#.....#.', '#..#....#', '#.......#', '#.....#.#', '.#.....#.', '..#####..', '.........'],
  curse: ['..#####..', '.#######.', '#########', '#...#...#', '#...#...#', '####.####', '.#######.', '..#.#.#..', '..#.#.#..'],
};
/** fond, encre, bord */
export const HUE = { sun: ['laiton', 'bois0', 'lueur'], moon: ['lune', 'nuit0', 'verre'], neutral: ['papier0', 'bois0', 'bois3'], curse: ['nuit0', 'orange', 'vin2'] };
const memo = new Map(); const once = (k, fn) => { if (!memo.has(k)) memo.set(k, fn()); return memo.get(k); };
const draw = (p, id, x, y, c, kx = 1, ky = 1) => { ART[id].forEach((row, j) => [...row].forEach((b, i) => { if (b === '#') p.rect(x + i * kx, y + j * ky, kx, ky, C[c]); })); return p; };
/** Emblème seul, pour l'interface */
export const emblem = (id, ink) => once(`e${id}${ink}`, () => draw(pixmap(9, 9), id, 0, 0, ink));
/* Les tablettes utilisent l'objet « carte », élargi et aplati : un texel y est quatre fois plus large que haut à l'écran */
const { px: W, py: H } = CARD;
const slab = (bg, edge) => pixmap(W, H, C[bg]).rect(0, 0, W, 3, C[edge]).rect(0, H - 3, W, 3, C[edge]).rect(0, 0, 1, H, C[edge]).rect(W - 1, 0, 1, H, C[edge]);
/** Mot encore caché : quelques traits d'écriture */
export const BACK = slab('papier1', 'bois3').rect(6, 11, 18, 4, C.bois3).rect(6, 19, 13, 4, C.papier0).rect(6, 27, 16, 4, C.papier0);
export const open = (id) => once(`o${id}`, () => draw(slab(HUE[id][0], HUE[id][2]), id, 11, 8, HUE[id][1], 1, 3));
/** Ce que seul l'oracle voit : la tablette garde son papier, marquée de sa couleur */
export const hint = (id) => once(`h${id}`, () => draw(slab('papier1', HUE[id][0]).rect(1, 3, W - 2, 5, C[HUE[id][0]]), id, 11, 10, id === 'sun' ? 'bois2' : id === 'moon' ? 'nuit3' : id === 'curse' ? 'rouge' : 'papier0', 1, 3));
