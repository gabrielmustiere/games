/* CARTES de Complot — cinq personnages de la cour : une couleur, un portrait et un emblème chacun */
import { C } from '../../engine/palette.js';
import { pixmap } from '../../engine/pixmap.js';
import { CARD, cardBase, cardBack } from '../../engine/props/card.js';

export const BACK = cardBack({ fond: 'vin0', motif: 'vin1', filet: 'laiton' });
const BG = { tresorier: 'feutre1', empoisonneuse: 'violet', corsaire: 'lune', alchimiste: 'orange', garde: 'nuit3', revenu: 'bois1', collecte: 'bois1', revolte: 'vin2' };
const KEY = { l: 'laiton', c: 'lueur', b: 'bois3', n: 'nuit0', a: 'ardoise', w: 'verre', f: 'feuille', d: 'feutre1', o: 'orange', r: 'rouge', k: 'nuit2', i: 'creme' };
const EMBLEM = {
  tresorier: ['..bbbbb..', '.blllllb.', '.bllcllb.', '.blccllb.', '.bllcllb.', '.blllllb.', '..bbbbb..'],
  empoisonneuse: ['...nnn...', '...awa...', '...awa...', '..afffa..', '.afffffa.', '.afdfdfa.', '..aaaaa..'],
  corsaire: ['a.......a', '.a.....a.', '..a...a..', '...a.a...', '.b..a..b.', '..ba.ab..', '.nb...bn.'],
  alchimiste: ['...www...', '....w....', '...awa...', '..aowoa..', '.aoooooa.', '.aoiooia.', '..aaaaa..'],
  garde: ['.kkkkkkk.', '.kwwlwwk.', '.kwwlwwk.', '.klllllk.', '.kwwlwwk.', '..kwlwk..', '...kkk...'],
  revenu: ['.........', '..bbbb...', '.bllllb..', '.blccllb.', '.blccllb.', '..bllllb.', '...bbbb..'],
  collecte: ['..bbbb...', '.bllllb..', '.blcclb..', '.bllbbbb.', '..bbllllb', '...blcclb', '....bbbb.'],
  revolte: ['....o....', '...olo...', '..olclo..', '..olclo..', '...ooo...', '....b....', '....b....'],
};
const big = (p, rows, x, y, k) => rows.forEach((row, j) => [...row].forEach((ch, i) => { if (KEY[ch]) p.rect(x + i * k, y + j * k, k, k, C[KEY[ch]]); }));
const memo = new Map(); const once = (k, fn) => { if (!memo.has(k)) memo.set(k, fn()); return memo.get(k); };
const copy = (src) => pixmap(src.w, src.h).blit(src, 0, 0);

/** Épaules, à partir de la ligne y */
function bust(p, y, c, dark) { [9, 13, 17, 19, 21, 22, 23, 23, 23, 23].forEach((w, j) => { const x = 15 - (w >> 1); p.rect(x, y + j, w, 1, C[c]).rect(x + w - Math.ceil(w / 4), y + j, Math.ceil(w / 4), 1, C[dark]); }); }
/** Visage de face, lumière à gauche */
function head(p, y, s, sd, { eye = 'nuit0', mouth = 'vin2' } = {}) { p.rect(11, y + 1, 9, 8, C[s]).rect(12, y, 7, 10, C[s]).rect(18, y + 1, 2, 8, C[sd]).rect(13, y + 10, 5, 2, C[sd]).set(13, y + 4, C[eye]).set(17, y + 4, C[eye]).set(15, y + 6, C[sd]).rect(14, y + 8, 3, 1, C[mouth]); }
const PORTRAIT = {
  tresorier(p) {
    bust(p, 21, 'vin2', 'vin1'); p.rect(9, 22, 13, 2, C.papier0); for (let x = 10; x < 21; x += 2) p.set(x, 25 + (Math.abs(15 - x) < 3 ? 1 : 0), C.laiton); p.rect(14, 27, 3, 3, C.laiton);
    head(p, 10, 'peau2', 'peau1'); p.rect(11, 17, 8, 2, C.creme).rect(12, 19, 6, 2, C.creme).rect(13, 21, 4, 1, C.papier1).rect(14, 18, 3, 1, C.vin2); // barbe blanche
    p.rect(10, 5, 11, 4, C.nuit1).rect(11, 4, 9, 1, C.nuit1).rect(9, 9, 13, 1, C.laiton).rect(14, 6, 2, 2, C.rouge);
  },
  empoisonneuse(p) {
    p.disc(15, 14, 10, C.nuit1); bust(p, 21, 'nuit1', 'nuit0'); p.disc(15, 15, 7, C.nuit0); head(p, 10, 'peau2', 'peau1', { eye: 'feutre2', mouth: 'rouge' });
    p.rect(11, 10, 8, 2, C.nuit0).rect(10, 11, 2, 8, C.nuit0).rect(19, 11, 2, 8, C.nuit0).rect(14, 22, 3, 2, C.laiton); p.rect(13, 13, 2, 1, C.nuit0).rect(16, 13, 2, 1, C.nuit0);
  },
  corsaire(p) {
    bust(p, 21, 'rouge', 'vin2'); p.rect(13, 21, 5, 4, C.creme).rect(14, 25, 3, 2, C.creme); p.rect(9, 11, 2, 10, C.bois0).rect(20, 11, 2, 10, C.bois0);
    head(p, 10, 'peau1', 'peau0'); p.rect(12, 17, 7, 3, C.bois0).rect(14, 18, 3, 1, C.peau1).rect(11, 13, 4, 3, C.nuit0).line(15, 13, 20, 11, C.nuit0).set(21, 18, C.laiton); // bandeau sur l'œil, anneau
    p.rect(10, 4, 11, 4, C.nuit1).rect(6, 8, 19, 2, C.nuit1).set(5, 7, C.nuit1).set(25, 7, C.nuit1).rect(8, 10, 15, 1, C.laiton).line(11, 6, 6, 3, C.creme).line(11, 5, 7, 2, C.creme);
  },
  alchimiste(p) {
    p.disc(15, 9, 7, C.creme).disc(9, 13, 4, C.creme).disc(21, 13, 4, C.papier1); bust(p, 21, 'feutre1', 'feutre0'); p.rect(12, 24, 7, 7, C.bois1);
    head(p, 10, 'peau2', 'peau1'); p.rect(9, 10, 13, 1, C.bois0).disc(12, 10, 2, C.laiton).disc(18, 10, 2, C.laiton).rect(11, 10, 2, 1, C.verre).rect(17, 10, 2, 1, C.verre); p.rect(12, 17, 3, 1, C.creme).rect(16, 17, 3, 1, C.creme);
  },
  garde(p) {
    bust(p, 22, 'verre', 'ardoise'); p.rect(12, 24, 7, 7, C.lune).rect(15, 25, 1, 5, C.laiton).rect(13, 27, 5, 1, C.laiton);
    p.disc(15, 11, 7, C.ardoise); head(p, 11, 'peau2', 'peau1'); p.rect(10, 5, 5, 5, C.verre).rect(8, 10, 15, 2, C.verre).rect(8, 12, 15, 1, C.nuit1).rect(9, 13, 2, 7, C.verre).rect(20, 13, 2, 7, C.ardoise).rect(12, 18, 7, 1, C.bois1).rect(14, 19, 3, 1, C.vin2);
    p.rect(15, 2, 2, 4, C.rouge).rect(17, 1, 4, 3, C.rouge).rect(21, 2, 2, 3, C.vin2); // plumet
  },
};
/** Carte d'un personnage */
export const face = (role) => once(role, () => {
  const p = cardBase(C.creme, C.papier1).rect(2, 2, CARD.px - 4, CARD.py - 4, C[BG[role]]); PORTRAIT[role](p);
  p.frame(1, 1, CARD.px - 2, CARD.py - 2, C.bois2).rect(2, 31, CARD.px - 4, 9, C.creme).rect(2, 31, CARD.px - 4, 1, C.bois2); big(p, EMBLEM[role], 10, 32, 1); return p;
});
/** Influence perdue : la carte est fendue */
export const broken = (role) => once(`x${role}`, () => { const p = copy(face(role)); const pts = [[19, 0], [13, 10], [18, 19], [11, 29], [16, 41]]; for (let i = 1; i < pts.length; i++) for (const d of [0, 1]) p.line(pts[i - 1][0] + d, pts[i - 1][1], pts[i][0] + d, pts[i][1], d ? C.creme : C.nuit0); return p; });
/** Personnage seulement annoncé : sceau de cire « ? » */
export const claim = (role) => once(`?${role}`, () => copy(face(role)).disc(22, 9, 6, C.vin1).disc(22, 9, 5, C.rouge).text('?', 20, 6, C.creme));
/** Action sans personnage : un parchemin */
export const deed = (id) => once(`!${id}`, () => { const p = cardBase(C.papier1, C.papier0).frame(2, 2, CARD.px - 4, CARD.py - 4, C.bois3); big(p, EMBLEM[id] || EMBLEM.revenu, 6, 9, 2); return p.rect(6, 29, 18, 1, C.bois2).rect(6, 32, 18, 1, C.bois2).rect(6, 35, 12, 1, C.bois2); });
/** Petit emblème des boutons et de l'aide-mémoire */
export const icon = (id) => once(`i${id}`, () => { const p = pixmap(13, 11, C[BG[id]]).frame(0, 0, 13, 11, C.bois3); big(p, EMBLEM[id], 2, 2, 1); return p; });
