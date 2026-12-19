/* DESSINS de Mutinerie : rôles, cartes d'expédition, carte marine, îles */
import { C } from '../../engine/palette.js';
import { pixmap } from '../../engine/pixmap.js';
import { CARD, cardBase, cardBack } from '../../engine/props/card.js';
import { bust, head } from '../common/portrait.js';

export const BACK = cardBack({ fond: 'nuit1', motif: 'nuit3', filet: 'laiton' });
const memo = new Map(); const once = (k, fn) => { if (!memo.has(k)) memo.set(k, fn()); return memo.get(k); };
const KEY = { l: 'laiton', c: 'lueur', b: 'bois2', d: 'bois1', n: 'nuit0', i: 'creme', r: 'rouge', o: 'orange', k: 'nuit3', a: 'ardoise', f: 'feutre2' };
const ART = {
  loyal: ['...kkk...', '...k.k...', '...kkk...', '.kkkkkkk.', '....k....', 'k...k...k', 'kk..k..kk', '.kkkkkkk.'],
  mutin: ['..nnnnn..', '.nnnnnnn.', '.nnnnnnn.', '.nrrnrrn.', '.nnnnnnn.', '..nninn..', '..nnnnn..', '..n.n.n..'],
  vigie: ['......ll.', '.....lbbl', '....lbbl.', '...lddl..', '..lddl...', '.llll....', 'lccl.....', '.ll......'],
  ok: ['........f', '.......ff', '......ff.', 'f....ff..', 'ff..ff...', '.ffff....', '..ff.....', '.........'],
  sabo: ['rr.....rr', '.rr...rr.', '..rr.rr..', '...rrr...', '..rr.rr..', '.rr...rr.', 'rr.....rr', '.........'],
};
const stamp = (p, rows, x, y, k = 1) => { rows.forEach((row, j) => [...row].forEach((ch, i) => { if (KEY[ch]) p.rect(x + i * k, y + j * k, k, k, C[KEY[ch]]); })); return p; };
const frame = (bg, band = 'creme') => cardBase(C.creme, C.papier1).rect(2, 2, CARD.px - 4, CARD.py - 4, C[bg]).frame(1, 1, CARD.px - 2, CARD.py - 2, C.bois2).rect(2, 31, CARD.px - 4, 9, C[band]);
const DRESS = {
  loyal(p) { bust(p, 21, 'creme', 'papier1'); for (let y = 24; y < 31; y += 3) p.rect(4, y, 22, 1, C.nuit3); p.rect(12, 21, 7, 3, C.lune); head(p, 10, 'peau2', 'peau1'); p.rect(10, 6, 11, 4, C.creme).rect(9, 9, 13, 2, C.nuit3).rect(13, 5, 5, 1, C.rouge); },
  mutin(p) { bust(p, 21, 'nuit2', 'nuit0'); p.rect(14, 22, 3, 9, C.papier0); head(p, 10, 'peau1', 'peau0'); p.rect(11, 17, 9, 4, C.bois0).rect(14, 18, 3, 1, C.creme).rect(10, 6, 11, 5, C.rouge).rect(11, 5, 9, 1, C.rouge).rect(20, 10, 4, 2, C.vin2).rect(22, 12, 2, 3, C.vin2).rect(11, 13, 4, 3, C.nuit0).line(15, 13, 20, 11, C.nuit0).set(13, 7, C.creme).set(16, 8, C.creme); },
  vigie(p) { bust(p, 21, 'feutre0', 'nuit1'); p.rect(12, 21, 7, 2, C.laiton); head(p, 10, 'peau2', 'peau1'); p.rect(10, 5, 11, 5, C.bois1).rect(8, 9, 15, 2, C.bois0).rect(10, 11, 2, 7, C.bois2); p.rect(17, 13, 5, 3, C.laiton).rect(22, 12, 4, 5, C.bois3).rect(26, 12, 1, 5, C.verre).rect(19, 17, 3, 5, C.peau2); },
};
/** Carte de rôle */
export const role = (id) => once(id, () => { const p = frame({ loyal: 'lune', mutin: 'vin2', vigie: 'feutre1' }[id]); DRESS[id](p); return stamp(p, ART[id], 10, 32); });
/** Cartes d'expédition : un coffre plein, ou un baril qui saute */
export const mission = (id) => once(`m${id}`, () => {
  const p = frame(id === 'ok' ? 'lune' : 'vin1');
  if (id === 'ok') { p.disc(22, 8, 4, C.lueur).rect(2, 24, 26, 7, C.papier1).rect(2, 23, 26, 1, C.creme); p.rect(7, 17, 16, 10, C.bois2).rect(7, 17, 16, 1, C.laiton).rect(7, 11, 16, 4, C.bois1).rect(7, 11, 16, 1, C.laiton).rect(8, 14, 14, 3, C.laiton).rect(10, 13, 3, 1, C.lueur).rect(16, 13, 4, 1, C.lueur).rect(14, 19, 3, 3, C.laiton).frame(7, 17, 16, 10, C.bois0); } else {
    p.disc(15, 15, 10, C.orange).disc(15, 15, 7, C.lueur); for (const [x, y] of [[3, 5], [26, 6], [4, 25], [25, 26], [15, 3]]) p.line(15, 15, x, y, C.orange); p.rect(10, 12, 10, 13, C.bois1).rect(9, 14, 12, 9, C.bois1).rect(9, 15, 12, 1, C.nuit0).rect(9, 21, 12, 1, C.nuit0).rect(12, 13, 2, 11, C.bois2).rect(14, 8, 1, 4, C.nuit0).set(15, 7, C.rouge).set(14, 6, C.rouge);
  }
  return stamp(p, ART[id], 10, 32);
});
/** Île du bandeau : au loin, en cours, réussie, sabotée */
export const isle = (state) => once(`i${state}`, () => {
  const p = pixmap(24, 16, C[state === 'ko' ? 'vin1' : state === 'loin' ? 'nuit2' : 'nuit3']); p.rect(3, 12, 18, 2, C[state === 'loin' ? 'papier0' : 'lueur']).rect(6, 11, 12, 1, C[state === 'loin' ? 'papier0' : 'lueur']).rect(1, 14, 22, 2, C[state === 'ko' ? 'vin2' : 'lune']);
  if (state === 'ok') return p.rect(8, 6, 8, 6, C.bois2).rect(8, 5, 8, 2, C.laiton).rect(11, 8, 2, 2, C.lueur); if (state === 'ko') { for (let i = 0; i < 8; i++) p.rect(8 + i, 3 + i, 2, 1, C.orange).rect(15 - i, 3 + i, 2, 1, C.orange); return p; }
  p.rect(11, 5, 2, 7, C.bois2).rect(7, 4, 10, 2, C[state === 'loin' ? 'feutre1' : 'feutre2']).rect(8, 3, 4, 1, C.feutre2).rect(6, 6, 2, 2, C.feutre1).rect(16, 6, 2, 2, C.feutre1); return p;
});
/** Petits repères des étiquettes */
const icon = (k, rows, key) => once(k, () => pixmap(rows[0].length, rows.length).art(0, 0, rows, key));
export const hat = () => icon('hat', ['...llllll...', '..nnnnnnnn..', '.lnnnnnnnnl.', 'lnnnnnnnnnnl', 'llnnnnnnnnll', '..llllllll..'], { n: 'nuit3', l: 'laiton' });
export const anchor = () => icon('ancre', ['....ccc....', '....c.c....', '....ccc....', '..ccccccc..', '.....c.....', 'c....c....c', 'cc...c...cc', '.ccccccccc.'], { c: 'verre' });

/** Carte marine posée sur la table */
export const CHART = { w: 100, h: 52, at: [[13, 34], [31, 17], [50, 34], [69, 17], [87, 34]] };
export const chart = (list) => once(`c${list.map((x) => x.state).join()}`, () => {
  const { w, h, at } = CHART; const p = pixmap(w, h, C.papier1).noise('carte', C.creme, 0.05).frame(0, 0, w, h, C.bois2).frame(2, 2, w - 4, h - 4, C.papier0);
  for (let i = 1; i < at.length; i++) { const [x0, y0] = at[i - 1]; const [x1, y1] = at[i]; for (let k = 0; k < 12; k += 2) { const f = (k + 0.5) / 12; p.rect(Math.round(x0 + (x1 - x0) * f), Math.round(y0 + (y1 - y0) * f), 2, 2, C[list[i - 1].state === 'ok' || list[i - 1].state === 'ko' ? 'vin2' : 'papier0']); } }
  list.forEach((x, i) => { const [cx, cy] = at[i]; const c = { ok: 'feutre2', ko: 'vin2', ici: 'laiton', loin: 'papier0' }[x.state]; for (let j = -9; j <= 9; j++) { const r = Math.round(Math.sqrt(81 - j * j) * 0.95); p.rect(cx - r, cy + j, r * 2 + 1, 1, C[c]); } p.text(String(i + 1), cx - 2, cy - 7, C[x.state === 'ici' ? 'nuit0' : 'creme'], { sy: 2 }); });
  return p;
});
