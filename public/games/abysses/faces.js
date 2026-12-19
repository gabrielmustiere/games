/* CARTES d'Abysses — quatre couleurs de fond marin et le sonar. Chaque couleur a aussi son dessin : on ne dépend jamais
   de la seule teinte. La valeur est en haut à gauche, lisible même quand les cartes se chevauchent. */
import { C } from '../../engine/palette.js';
import { pixmap } from '../../engine/pixmap.js';
import { rng } from '../../engine/rng.js';
import { CARD, cardBase, cardBack } from '../../engine/props/card.js';

export const BACK = cardBack({ fond: 'nuit2', motif: 'ardoise', filet: 'verre' });
export const LOOK = {
  R: { fond: 'rouge', ombre: 'vin2', clair: 'orange', encre: 'vin1', ico: ['#...#...#', '#.#.#.#.#', '##..#..##', '.#######.', '...###...', '#...#...#', '.##.#.##.', '..#####..', '....#....'] },
  G: { fond: 'feutre1', ombre: 'feutre0', clair: 'feuille', encre: 'feutre0', ico: ['..#...#..', '.##...##.', '.#.#.#.#.', '..##.##..', '#.##.##.#', '##.#.#.##', '.#######.', '...###...', '....#....'] },
  B: { fond: 'lune', ombre: 'nuit3', clair: 'verre', encre: 'nuit2', ico: ['.........', '.##....##', '#..#..#..', '....##...', '.##....##', '#..#..#..', '....##...', '.##....##', '#..#..#..'] },
  Y: { fond: 'laiton', ombre: 'bois3', clair: 'creme', encre: 'bois0', ico: ['....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '..#####..', '.##...##.', '.#.....#.'] },
  S: { fond: 'nuit1', ombre: 'nuit0', clair: 'verre', encre: 'creme', ico: ['..#####..', '.#.....#.', '#..###..#', '#.#...#.#', '#.#.#.#.#', '#.#...#.#', '#..###..#', '.#.....#.', '..#####..'] },
};
const stamp = (p, rows, x, y, c, k = 1) => rows.forEach((row, j) => [...row].forEach((b, i) => { if (b === '#') p.rect(x + i * k, y + j * k, k, k, c); }));

const faces = new Map();
export function face(card) {
  if (faces.has(card)) return faces.get(card);
  const L = LOOK[card[0]]; const n = card.slice(1); const night = card[0] === 'S'; const { px: w, py: h } = CARD; const r = rng(`abysses ${card}`);
  const p = cardBase(C[night ? 'nuit2' : 'creme'], C[night ? 'verre' : 'papier1']);
  // le hublot : la couleur, l'ombre qui gagne vers le fond, des bulles, et le dessin de la famille
  p.rect(15, 2, w - 17, h - 4, C[L.fond]);
  for (let y = h - 16; y < h - 2; y++) for (let x = 15; x < w - 2; x++) if (y > h - 9 || (x + y) % 2) p.set(x, y, C[L.ombre]);
  for (let i = 0; i < 7; i++) p.set(r.int(16, w - 4), r.int(4, h - 10), C[L.clair]);
  stamp(p, L.ico, 17, 12, C[night ? 'lueur' : 'creme']);
  p.rect(14, 2, 1, h - 4, C[L.encre]);
  p.text(n, 3, 5, C[L.encre], { sx: 2, sy: 3 });
  stamp(p, L.ico, 3, 29, C[night ? 'lueur' : L.fond === 'laiton' ? 'bois2' : L.fond]);
  faces.set(card, p); return p;
}
const minis = new Map();
/** Plaquette des missions : dessin et valeur sur la couleur de la carte */
export function mini(card) {
  if (minis.has(card)) return minis.get(card);
  const L = LOOK[card[0]]; const p = pixmap(23, 13, C[L.fond]).frame(0, 0, 23, 13, C.nuit0).rect(1, 11, 21, 1, C[L.ombre]).rect(11, 1, 11, 10, C.creme).rect(11, 11, 11, 1, C.papier1);
  stamp(p, L.ico, 1, 2, C[card[0] === 'Y' ? 'bois0' : 'creme']); p.text(card.slice(1), 14, 3, C.nuit0);
  minis.set(card, p); return p;
}
