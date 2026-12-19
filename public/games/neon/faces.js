/* FICHES de Néon — quatre tubes, une couleur et un symbole chacun. Le même dessin sert aux enseignes des joueurs. */
import { C } from '../../engine/palette.js';
import { pixmap } from '../../engine/pixmap.js';
import { dieFace } from '../../engine/props/dice.js';
import { ROWS } from './present.js';

export const TUBE = { rose: { on: 'rose', off: 'vin1', ink: 'nuit0' }, jaune: { on: 'laiton', off: 'bois1', ink: 'nuit0' }, vert: { on: 'feuille', off: 'feutre1', ink: 'nuit0' }, bleu: { on: 'lune', off: 'nuit3', ink: 'nuit0' } };
const SYM = { rose: ['##.##', '#####', '#####', '.###.', '..#..'], jaune: ['..##.', '.##..', '####.', '..##.', '.##..'], vert: ['.##..', '.####', '##.##', '####.', '..##.'], bleu: ['..#..', '.###.', '#####', '#####', '.###.'] };
const memo = new Map(); const once = (k, fn) => { if (!memo.has(k)) memo.set(k, fn()); return memo.get(k); };
const stamp = (p, rows, x, y, c, k = 1) => { rows.forEach((row, j) => [...row].forEach((b, i) => { if (b === '#') p.rect(x + i * k, y + j * k, k, k, c); })); return p; };
export const symbol = (row) => once(`s${row}`, () => stamp(pixmap(5, 5), SYM[row], 0, 0, C[TUBE[row].on]));
export const colours = (row) => (row ? { fond: TUBE[row].on, point: 'nuit0', bord: TUBE[row].off } : {});
export const die = (v, row = null) => once(`d${v}${row}`, () => dieFace(v, colours(row)));
/** Petit tube en bout de ligne : le cadenas */
export const lock = (row, lit) => once(`l${row}${lit}`, () => { const c = C[lit ? TUBE[row].on : 'ardoise']; return pixmap(9, 11).rect(1, 5, 7, 6, c).rect(2, 1, 5, 1, c).rect(1, 2, 1, 3, c).rect(7, 2, 1, 3, c).rect(4, 7, 1, 2, C.nuit0); });
export const SIGN = { w: 57, h: 41 };
/** Enseigne d'un joueur : { marks, locks, closed, penalties } */
export function sign(d) {
  const { w, h } = SIGN; const p = pixmap(w, h, C.nuit0).frame(0, 0, w, h, C.nuit3); if (!d) return p;
  ROWS.forEach((row, r) => { const y = 2 + r * 9; const t = TUBE[row]; const shut = d.closed[row]; stamp(p, SYM[row], 2, y + 1, C[shut ? 'ardoise' : t.on]); for (let i = 0; i <= 10; i++) p.rect(8 + i * 4, y, 3, 7, C[d.marks[row].includes(i) ? t.on : shut ? 'nuit2' : t.off]); p.rect(52, y, 3, 7, C[d.locks[row] ? 'lueur' : shut ? 'nuit3' : 'nuit2']); });
  for (let i = 0; i < 4; i++) p.rect(8 + i * 5, h - 3, 4, 1, C[i < d.penalties ? 'rouge' : 'nuit2']);
  return p;
}
