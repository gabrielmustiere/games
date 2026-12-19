/* CARTES de Piment — quatre couleurs classiques sur papier clair, les piments sur papier jaune bordé de rouge : on voit tout
   de suite ce qui coûte. Une teinte et un dessin par couleur, la valeur en haut à gauche. */
import { C } from '../../engine/palette.js';
import { pixmap } from '../../engine/pixmap.js';
import { CARD, cardBase, cardBack } from '../../engine/props/card.js';
import { SIGN } from '../huit/faces.js';
import { suit, rank, flames } from './present.js';

export const BACK = cardBack({ fond: 'nuit2', motif: 'nuit3', filet: 'orange' });
const CHILI = ['......##.', '.....##..', '...####..', '..#####..', '..#####..', '..####...', '.####....', '.###.....', '##.......'];
const LOOK = {
  S: { fond: 'nuit3', ombre: 'nuit2', encre: 'nuit1' }, H: { fond: 'rouge', ombre: 'vin2', encre: 'vin2' },
  D: { fond: 'lune', ombre: 'nuit3', encre: 'nuit3' }, C: { fond: 'feutre2', ombre: 'feutre1', encre: 'feutre1' }, P: { fond: 'vin1', ombre: 'vin0', encre: 'vin0' },
};
const stamp = (p, rows, x, y, c, k = 1) => { rows.forEach((row, j) => [...row].forEach((b, i) => { if (b === '#') p.rect(x + i * k, y + j * k, k, k, c); })); return p; };
const pod = (p, x, y) => { stamp(p, CHILI, x, y, C.rouge); CHILI.forEach((row, j) => { if (j < 3) [...row].forEach((b, i) => { if (b === '#' && (j < 2 || i > 5)) p.set(x + i, y + j, C.feuille); }); }); return p; };
const BIG = ['........g..', '.......gg..', '......gg...', '....gggg...', '...rrrrrr..', '..rrorrrrd.', '..rorrrrrd.', '..rorrrrrd.', '..rorrrrd..', '..rrorrrd..', '..rrorrrd..', '...rorrd...', '...rrrrd...', '...rrrd....', '..rrrd.....', '.rrrd......', 'rrd........'];
const FLAME = ['.l.', 'olo', 'ooo'];

const memo = new Map(); const once = (k, fn) => { if (!memo.has(k)) memo.set(k, fn()); return memo.get(k); };
/** Signe d'une couleur, 9 × 9 */
export const sign = (s) => once(`s${s}`, () => (s === 'P' ? pod(pixmap(9, 9), 0, 0) : stamp(pixmap(9, 9), SIGN[s], 0, 0, C[LOOK[s].fond])));
export const face = (card) => once(card, () => {
  const s = suit(card); const L = LOOK[s]; const n = String(rank(card)); const hot = s === 'P'; const { px: w, py: h } = CARD;
  const p = cardBase(C[hot ? 'lueur' : 'creme'], C[hot ? 'rouge' : 'papier1']);
  p.rect(15, 2, w - 17, h - 4, C[L.fond]).rect(14, 2, 1, h - 4, C[hot ? 'rouge' : L.encre]);
  for (let y = h - 14; y < h - 2; y++) for (let x = 15; x < w - 2; x++) if (y > h - 8 || (x + y) % 2) p.set(x, y, C[L.ombre]);
  p.text(n, n.length > 1 ? 2 : 3, 5, C[L.encre], { sx: n.length > 1 ? 1 : 2, sy: 3 }); p.blit(sign(s), 3, 29);
  if (hot) { p.art(16, 7, BIG, { g: 'feuille', r: 'rouge', o: 'orange', d: 'vin2' }); for (let i = 0; i < flames(card); i++) p.art(15 + i * 3, h - 6, FLAME, { l: 'lueur', o: 'orange' }); } else { stamp(p, SIGN[s], 17, 7, C.creme); stamp(p, [...SIGN[s]].reverse(), 17, 26, C.creme); }
  return p;
});
/** Étiquette : valeur et signe, pour l'interface */
export const mini = (card) => once(`m${card}`, () => { const s = suit(card); const n = String(rank(card)); const w = n.length > 1 ? 25 : 19; const hot = s === 'P'; return pixmap(w, 13, C[hot ? 'lueur' : 'creme']).frame(0, 0, w, 13, C[hot ? 'rouge' : 'papier0']).text(n, 2, 3, C[LOOK[s].encre]).blit(sign(s), w - 11, 2); });
/** Dé : les quatre couleurs, et deux faces au piment qui ne sortent jamais (le serveur ne tire qu'une couleur) */
export const DICE = { S: 1, H: 2, D: 3, C: 4, rien: 6 };
export const dieFaces = () => ['S', 'H', 'D', 'C', 'P', 'P'].map((s) => once(`d${s}`, () => pixmap(14, 14, C.creme).frame(0, 0, 14, 14, C.papier1).blit(sign(s), 3, 3)));
