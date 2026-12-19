/* PIGMENTS de Palette — cinq couleurs, un motif chacune : on ne dépend jamais de la seule teinte */
import { C } from '../../engine/palette.js';
import { pixmap } from '../../engine/pixmap.js';

export const HUE = [['rouge', 'vin2', 'creme'], ['laiton', 'bois2', 'creme'], ['feutre2', 'feutre0', 'creme'], ['lune', 'nuit3', 'creme'], ['violet', 'nuit2', 'lueur']];
const MOTIF = [
  ['...##...', '.######.', '.##..##.', '##....##', '##....##', '.##..##.', '.######.', '...##...'],
  ['#..##..#', '........', '..####..', '#.####.#', '#.####.#', '..####..', '........', '#..##..#'],
  ['......##', '...####.', '..####..', '.#####..', '.####...', '.###....', '##......', '#.......'],
  ['........', '.##..##.', '#..##..#', '........', '.##..##.', '#..##..#', '........', '........'],
  ['...##...', '..#..#..', '.#.##.#.', '#.####.#', '#.####.#', '.#.##.#.', '..#..#..', '...##...'],
];
const memo = new Map(); const once = (k, fn) => { if (!memo.has(k)) memo.set(k, fn()); return memo.get(k); };
const stamp = (p, c, ink) => { MOTIF[c].forEach((row, j) => [...row].forEach((b, i) => { if (b === '#') p.set(1 + i, 1 + j, ink); })); return p; };
export const tile = (c) => once(`t${c}`, () => stamp(pixmap(10, 10, C[HUE[c][0]]).frame(0, 0, 10, 10, C[HUE[c][1]]), c, C[HUE[c][2]]));
/** Case de fresque à peindre : la couleur attendue, en sourdine */
export const ghost = (c) => once(`g${c}`, () => stamp(pixmap(10, 10, C.papier1).frame(0, 0, 10, 10, C.papier0), c, C[HUE[c][0]]));
export const slot = () => once('s', () => pixmap(10, 10, C.papier0).frame(0, 0, 10, 10, C.bois3).rect(1, 1, 8, 1, C.bois2));
export const brush = () => once('b', () => pixmap(10, 10).art(0, 0, ['.......bb.', '......bbb.', '.....bbb..', '....bbb...', '...lbb....', '..lll.....', '.crl......', '.rrc......', 'rrr.......', 'rr........'], { b: 'bois2', l: 'laiton', c: 'creme', r: 'rouge' }));
export const BOARD = { w: 57, h: 41 };
/** Plateau d'un joueur, pour son pupitre : lignes de préparation, fresque, sol */
export function board(p) {
  const { w, h } = BOARD; const b = pixmap(w, h, C.papier1).frame(0, 0, w, h, C.bois3); if (!p) return b;
  p.lines.forEach((l, r) => { for (let i = 0; i <= r; i++) b.rect(22 - i * 5, 2 + r * 6, 4, 5, C[i < l.n ? HUE[l.color][0] : 'papier0']); });
  b.rect(28, 2, 1, 29, C.bois2);
  p.wall.forEach((row, r) => row.forEach((c, k) => { const x = 31 + k * 5; const y = 2 + r * 6; if (c != null) b.rect(x, y, 4, 5, C[HUE[c][0]]); else b.rect(x, y, 4, 5, C.papier0).rect(x + 1, y + 2, 2, 1, C[HUE[(k - r + 5) % 5][0]]); }));
  for (let i = 0; i < 7; i++) { const it = p.floor[i]; b.rect(2 + i * 6, 34, 5, 5, C[it == null ? 'bois3' : it === 'B' ? 'creme' : HUE[it][0]]); }
  return b;
}
