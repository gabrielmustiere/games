/* TUILES de Minimax — une température : du bleu glacé au rouge brûlant, toujours doublée de son chiffre */
import { C } from '../../engine/palette.js';
import { pixmap, textWidth } from '../../engine/pixmap.js';

const HEAT = (v) => (v < 0 ? ['lune', 'nuit3', 'creme'] : v === 0 ? ['verre', 'ardoise', 'nuit1'] : v <= 4 ? ['feuille', 'feutre2', 'nuit0'] : v <= 8 ? ['laiton', 'bois3', 'nuit0'] : ['rouge', 'vin2', 'creme']);
const memo = new Map(); const once = (k, fn) => { if (!memo.has(k)) memo.set(k, fn()); return memo.get(k); };
const ice = (p, x, y, w, h) => { p.rect(x, y, w, h, C.nuit3).frame(x, y, w, h, C.nuit2); for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) if ((i + j * 2) % 7 === 0) p.set(x + i, y + j, C.ardoise); return p; };
/** Tuile de ma grille, 28 × 22. v : valeur, null cachée, 'x' disparue */
export const tile = (v) => once(`t${v}`, () => {
  const p = pixmap(28, 22); if (v === 'x') { for (let i = 1; i < 27; i += 4) p.rect(i, 1, 2, 1, C.ardoise).rect(i, 20, 2, 1, C.ardoise); for (let i = 1; i < 21; i += 4) p.rect(1, i, 1, 2, C.ardoise).rect(26, i, 1, 2, C.ardoise); return p; }
  if (v == null) { ice(p, 0, 0, 28, 22).rect(1, 1, 26, 1, C.verre); for (const [x, y] of [[14, 6], [10, 11], [18, 11], [14, 16]]) p.rect(x - 1, y - 1, 2, 2, C.verre); return p.rect(13, 7, 2, 9, C.ardoise).rect(10, 10, 8, 2, C.ardoise); }
  const [a, b, ink] = HEAT(v); p.rect(0, 0, 28, 22, C[a]).frame(0, 0, 28, 22, C[b]).rect(1, 19, 26, 2, C[b]).rect(1, 1, 26, 1, C.creme); return p.textCenter(String(v), 3, C[ink], { sx: 2, sy: 2 });
});
/** La même, posée à plat au centre de la table : chiffres étirés, ils sont vus écrasés de moitié */
export const flat = (v) => once(`f${v}`, () => {
  const p = pixmap(28, 36); if (v == null) { ice(p, 0, 0, 28, 36); return p.rect(12, 8, 4, 20, C.verre).rect(6, 16, 16, 4, C.verre); }
  const [a, b, ink] = HEAT(v); p.rect(0, 0, 28, 36, C[a]).frame(0, 0, 28, 36, C[b]).rect(1, 32, 26, 3, C[b]); return p.textCenter(String(v), 3, C[ink], { sx: 2, sy: 4 });
});
export const RACK = { w: 57, h: 41, tw: 13, th: 12 };
/** Pupitre d'un joueur : ses 12 tuiles, à l'échelle de la scène. digits : faux quand il manque des pixels pour les chiffres */
export const rack = (cells, digits = true) => once(`r${digits}${cells.join()}`, () => {
  const { w, h, tw, th } = RACK; const p = pixmap(w, h, C.bois1).frame(0, 0, w, h, C.bois3);
  cells.forEach((v, i) => { const x = 1 + (i % 4) * (tw + 1); const y = 1 + Math.floor(i / 4) * (th + 1) ; if (v === 'x') { p.rect(x, y, tw, th, C.bois0); return; } if (v == null) { ice(p, x, y, tw, th); return; } const [a, b, ink] = HEAT(v); p.rect(x, y, tw, th, C[a]).rect(x, y + th - 1, tw, 1, C[b]); if (digits) p.text(String(v), x + Math.round((tw - textWidth(String(v))) / 2), y + 2, C[ink]); });
  return p;
});
