/* CARTES de Surchauffe — la valeur à gauche, lisible quand elles se chevauchent ; à droite, un panneau dont la couleur
   dit la famille : énergie (du tiède au brûlant), boost, double, action */
import { C } from '../../engine/palette.js';
import { pixmap } from '../../engine/pixmap.js';
import { CARD, cardBase, cardBack } from '../../engine/props/card.js';
import { kind, valueOf } from './present.js';

export const BACK = cardBack({ fond: 'vin0', motif: 'vin2', filet: 'orange' });
const FLAME = ['.....#...', '....##...', '...###.#.', '..####.##', '.########', '.###.####', '###...###', '.##...##.', '..#####..'];
const UP = ['....#....', '...###...', '..#####..', '.#######.', '...###...', '...###...', '...###...', '.........', '...###...'];
const SNOW = ['....#....', '.#..#..#.', '..#.#.#..', '...###...', '#########', '...###...', '..#.#.#..', '.#..#..#.', '....#....'];
const BOLT = ['#...#....', '.#...#...', '..#...#..', '...#...#.', '....#...#', '...#...#.', '..#...#..', '.#...#...', '#...#....'];
const GUARD = ['#########', '#.......#', '#..###..#', '#..###..#', '#..###..#', '##..#..##', '.##...##.', '..##.##..', '....#....'];
const LOOK = (c) => {
  switch (kind(c)) {
    case 'energie': { const v = valueOf(c); const [a, b] = v <= 2 ? ['lune', 'nuit3'] : v <= 5 ? ['feuille', 'feutre2'] : v <= 8 ? ['laiton', 'bois3'] : v <= 10 ? ['orange', 'rouge'] : ['rouge', 'vin2']; return { text: String(v), panel: a, low: b, ico: FLAME }; }
    case 'boost': return { text: `+${valueOf(c)}`, panel: 'feutre2', low: 'feutre0', ico: UP };
    case 'double': return { text: '×2', panel: 'violet', low: 'vin1', ico: UP };
    default: return { GEL: { text: 'G', panel: 'verre', low: 'lune', ico: SNOW, dark: true }, TURBO: { text: 'T', panel: 'orange', low: 'vin2', ico: BOLT }, SHIELD: { text: 'B', panel: 'ardoise', low: 'nuit2', ico: GUARD } }[c];
  }
};
const stamp = (p, rows, x, y, c) => rows.forEach((row, j) => [...row].forEach((b, i) => { if (b === '#') p.set(x + i, y + j, c); }));
const memo = new Map(); const once = (k, fn) => { if (!memo.has(k)) memo.set(k, fn()); return memo.get(k); };
/** plain : trop petite pour un chiffre, la carte n'est plus que sa couleur et son dessin */
export const face = (card, plain = false) => once(`${card}${plain}`, () => {
  const L = LOOK(card); const { px: w, py: h } = CARD; const act = kind(card) === 'action'; const p = cardBase(C[act ? 'nuit1' : 'creme'], C[act ? 'laiton' : 'papier1']); const two = L.text.length > 1;
  if (plain) { p.rect(2, 2, w - 4, h - 4, C[L.panel]).rect(2, h - 9, w - 4, 7, C[L.low]); L.ico.forEach((row, j) => [...row].forEach((b, i) => { if (b === '#') p.rect(6 + i * 2, 8 + j * 2, 2, 2, C[L.dark ? 'nuit2' : 'creme']); })); return p; }
  p.rect(15, 2, w - 17, h - 4, C[L.panel]); for (let y = h - 15; y < h - 2; y++) for (let x = 15; x < w - 2; x++) if (y > h - 9 || (x + y) % 2) p.set(x, y, C[L.low]);
  stamp(p, L.ico, 17, 13, C[L.dark ? 'nuit2' : 'creme']); p.text(L.text, two ? 2 : 3, 5, C[act ? 'lueur' : 'nuit0'], { sx: two ? 1 : 2, sy: 3 }); stamp(p, L.ico, 3, 29, C[act ? 'lueur' : L.low]);
  return p;
});
export const mini = (card) => once(`m${card}`, () => { const L = LOOK(card); const two = L.text.length > 1; const w = two ? 16 : 11; const light = ['lune', 'feuille', 'laiton', 'verre', 'orange'].includes(L.panel); return pixmap(w, 13, C[L.panel]).frame(0, 0, w, 13, C[L.low]).text(L.text, 3, 3, C[light ? 'nuit0' : 'creme']); });
