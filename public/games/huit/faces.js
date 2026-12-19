/* CARTES du 8 américain — un jeu français. Les quatre cartes spéciales ont un panneau de couleur qui dit leur effet. */
import { C } from '../../engine/palette.js';
import { pixmap } from '../../engine/pixmap.js';
import { CARD, cardBase, cardBack } from '../../engine/props/card.js';
import { letter, rankOf, suitOf } from './present.js';

export const BACK = cardBack({ fond: 'vin1', motif: 'vin2', filet: 'laiton' });
export const SIGN = {
  S: ['....#....', '...###...', '..#####..', '.#######.', '#########', '#########', '.##.#.##.', '....#....', '...###...'],
  H: ['.##...##.', '####.####', '#########', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....'],
  D: ['....#....', '...###...', '..#####..', '.#######.', '#########', '.#######.', '..#####..', '...###...', '....#....'],
  C: ['...###...', '..#####..', '..#####..', '.##.#.##.', '#########', '#########', '.##.#.##.', '....#....', '...###...'],
};
export const INK = { S: 'nuit1', H: 'rouge', D: 'rouge', C: 'nuit1' };
const stamp = (p, rows, x, y, c, k = 1) => { rows.forEach((row, j) => [...row].forEach((b, i) => { if (b === '#') p.rect(x + i * k, y + j * k, k, k, c); })); return p; };
// têtes : couronne ou bonnet, visage, col à la couleur de la carte
const HEAD = { J: ['..ll....', '.vvvvvv.', 'vvvvvvvv', 'hppppppv', 'hpnppnp.', 'hpppppp.', '.pprrp..', '..pppp..'], Q: ['.l.ll.l.', '.llllll.', 'hhhhhhhh', 'hpppppph', 'hpnppnph', 'hpppppph', 'hpprrpph', 'h.pppp.h'], K: ['l.l..l.l', 'llllllll', 'bppppppb', 'bpnppnpb', 'bppppppb', 'bbbrrbbb', '.bbbbbb.', '..bbbb..'] };
const KEY = { l: 'laiton', v: 'feutre2', h: 'bois2', p: 'peau2', n: 'nuit0', r: 'rouge', b: 'bois1' };

const faces = new Map();
export function face(card) {
  const r = rankOf(card); const s = suitOf(card); const id = r + s; if (faces.has(id)) return faces.get(id);
  const { px: w, py: h } = CARD; const ink = C[INK[s]]; const p = cardBase(); const t = letter(r);
  p.text(t, t.length > 1 ? 2 : 3, 4, ink, { sx: t.length > 1 ? 1 : 2, sy: 3 }); stamp(p, SIGN[s], 3, 28, ink);
  const panel = (c) => p.rect(15, 2, w - 17, h - 4, C[c]);
  if (r === '8') { [['H', 'rouge'], ['S', 'nuit2'], ['C', 'feutre1'], ['D', 'orange']].forEach(([x, c], i) => { p.rect(15, 2 + i * 9.5, w - 17, 10, C[c]); p.blit(stamp(pixmap(9, 9), SIGN[x], 0, 0, C.creme), 17, 3 + Math.floor(i * 9.5)); }); } else if (r === '2') { panel('vin2').text('+', 19, 9, C.creme, { sy: 1 }).text('2', 17, 17, C.lueur, { sx: 2, sy: 2 }); } else if (r === 'J') { panel('nuit3'); p.disc(21, 14, 5.4, C.rouge).rect(18, 13, 7, 2, C.creme); p.art(17, 24, HEAD.J, KEY); } else if (r === 'A') { panel('feutre1'); p.art(17, 8, ['.......l.', '.llllllll', '.l.....l.', '.l.......', '.......l.', '.l.....l.', 'llllllll.', '.l.......'], KEY); stamp(p, SIGN[s], 17, 24, C.creme); } else if (HEAD[r]) { panel('papier1'); p.frame(15, 2, w - 17, h - 4, C.laiton); p.art(17, 8, HEAD[r], KEY).rect(17, 16, 9, 3, ink).rect(16, 19, 11, 6, ink).rect(20, 17, 2, 8, C.laiton); stamp(p, SIGN[s], 17, 28, ink); } else { p.frame(15, 2, w - 17, h - 4, C.papier1); stamp(p, SIGN[s], 17, 6, ink); stamp(p, [...SIGN[s]].reverse(), 17, 27, ink); }
  faces.set(id, p); return p;
}
const memo = new Map(); const once = (k, fn) => { if (!memo.has(k)) memo.set(k, fn()); return memo.get(k); };
/** Signe seul : couleur demandée, choix du 8 */
export const sign = (s, c = null) => once(`s${s}${c}`, () => stamp(pixmap(9, 9), SIGN[s], 0, 0, C[c || { S: 'ardoise', H: 'rouge', D: 'orange', C: 'feuille' }[s]]));
/** Petite carte de l'addition */
export const mini = (card) => once(`m${rankOf(card)}${suitOf(card)}`, () => { const t = letter(rankOf(card)); return stamp(pixmap(t.length > 1 ? 25 : 19, 13, C.creme).frame(0, 0, t.length > 1 ? 25 : 19, 13, C.papier0), SIGN[suitOf(card)], t.length > 1 ? 14 : 8, 2, C[INK[suitOf(card)]]).text(t, 2, 3, C[INK[suitOf(card)]]); });
/** Enseigne lumineuse : la couleur demandée, ou la pénalité qui grimpe */
export const board = (suit, penalty) => once(`b${suit}${penalty}`, () => { const p = pixmap(26, 20, C.nuit0).frame(0, 0, 26, 20, C.nuit2); if (penalty) return p.textCenter(`+${penalty}`, 3, C.orange, { sx: penalty > 9 ? 1 : 2, sy: 2 }); return stamp(p, SIGN[suit], 4, 1, C[{ S: 'verre', H: 'rouge', D: 'orange', C: 'feuille' }[suit]], 2); });
