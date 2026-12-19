/* DESSINS de Fréquence : la réglette du poste */
import { C } from '../../engine/palette.js';
import { pixmap } from '../../engine/pixmap.js';

export const ZONE = { 4: 'lueur', 3: 'orange', 2: 'vin2' };
/** Réglette posée sur le poste : 101 crans, un texel chacun */
export const PANEL = { w: 113, h: 34, x0: 6 };
const memo = new Map();
export function panel(sectors, live) {
  const key = `${live}:${sectors.map((s) => `${s.pts}.${s.from}.${s.to}`).join()}`; if (memo.has(key)) return memo.get(key);
  const { w, h, x0 } = PANEL; const p = pixmap(w, h, C[live ? 'nuit1' : 'nuit0']).frame(0, 0, w, h, C.laiton);
  for (const s of sectors) p.rect(x0 + s.from, 4, s.to - s.from + 1, 18, C[ZONE[s.pts]]);
  for (let i = 0; i <= 100; i += 10) p.rect(x0 + i - 1, i % 50 ? 23 : 21, 2, i % 50 ? 7 : 9, C[live ? 'creme' : 'ardoise']); // deux texels de large : aucun cran ne disparaît de loin
  if (memo.size > 60) memo.clear(); memo.set(key, p); return p;
}
