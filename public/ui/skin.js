/* HABILLAGE — cadres, boutons et icônes dessinés dans la palette de la scène, puis exposés au CSS en variables.
   Chaque image est découpée en 9 morceaux et affichée à l'échelle --px : mêmes pixels que le canvas. */
import { C, HEX, NAMES } from '../engine/palette.js';
import { pixmap } from '../engine/pixmap.js';

const boxed = (n, rings, fill) => { const p = pixmap(n, n, C[fill]); rings.forEach((c, i) => p.frame(i, i, n - i * 2, n - i * 2, C[c])); return p; };
const notch = (p) => { for (const [x, y] of [[0, 0], [p.w - 1, 0], [0, p.h - 1], [p.w - 1, p.h - 1]]) p.set(x, y, 255); return p; };

function panel(fill = 'nuit1') {
  const n = 21; const p = boxed(n, ['nuit0', 'bois2', 'bois1', 'bois0', 'nuit0'], fill);
  p.rect(1, 1, n - 2, 1, C.bois3).rect(1, 1, 1, n - 2, C.bois3); // arête éclairée
  for (const [x, y] of [[0, 0], [n - 6, 0], [0, n - 6], [n - 6, n - 6]]) p.rect(x, y, 6, 6, C.nuit0).rect(x + 1, y + 1, 4, 4, C.laiton).rect(x + 1, y + 1, 4, 1, C.lueur).rect(x + 4, y + 2, 1, 3, C.bois3).rect(x + 2, y + 3, 1, 1, C.bois1);
  return notch(p);
}
function button({ edge, hi, fill, lo }, pressed = false, marque = null) {
  const n = 13; const p = pixmap(n, n, C[fill]).frame(0, 0, n, n, C[edge]);
  if (pressed) p.rect(1, 1, n - 2, 2, C[lo]);
  else p.rect(1, 1, n - 2, 1, C[hi]).rect(1, n - 3, n - 2, 2, C[lo]);
  if (marque) p.rect(1, n - 3, n - 2, 2, C[marque]); // choix retenu : enfoncé et souligné de laiton
  return notch(p);
}
const BUTTONS = {
  laiton: { edge: 'bois0', hi: 'creme', fill: 'laiton', lo: 'bois3', on: 'lueur' },
  bois: { edge: 'nuit0', hi: 'bois3', fill: 'bois1', lo: 'bois0', on: 'bois2' },
  rouge: { edge: 'nuit0', hi: 'rouge', fill: 'vin2', lo: 'vin0', on: 'vin1' },
  nuit: { edge: 'nuit0', hi: 'ardoise', fill: 'nuit2', lo: 'nuit1', on: 'nuit3' },
};
function coin() {
  const p = pixmap(24, 24).disc(11.5, 11.5, 11.6, C.bois0).disc(11.5, 11.5, 10.6, C.laiton);
  p.disc(11.5, 11.5, 8.6, C.bois3).disc(11.5, 12, 7.9, C.laiton);
  for (const [x, y] of [[5, 3], [6, 2], [4, 4], [7, 2], [3, 6], [3, 5]]) p.set(x, y, C.creme);
  return p;
}
const icon = (rows, c = 'creme') => pixmap(rows[0].length, rows.length).art(0, 0, rows, { '#': c });
export const ICONS = {
  lien: icon(['..####...', '.#....#..', '#..##..#.', '#.#..#.#.', '.#.#..#.#', '..#.##..#', '...#....#', '....####.'], 'bois0'),
  ok: icon(['.......##', '......##.', '##...##..', '.##.##...', '..###....', '...#.....'], 'feuille'),
  croix: icon(['##...##', '.##.##.', '..###..', '.##.##.', '##...##'], 'creme'),
  son: icon(['...#...#.', '..##.#..#', '####..#.#', '####..#.#', '..##.#..#', '...#...#.']),
  perle: pixmap(7, 7).disc(3, 3, 3.2, C.bois2).disc(3, 3, 2.3, C.laiton).rect(2, 1, 2, 1, C.creme).set(1, 2, C.creme),
  etoile: icon(['...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '.#...#.'], 'laiton'),
  fin: icon(['..#..', '.###.', '#####'], 'laiton'),
};

/** Pose les images et les couleurs sur <html>. À appeler une fois. */
export function installSkin(root = document.documentElement) {
  const set = (k, v) => root.style.setProperty(k, v);
  NAMES.forEach((n, i) => set(`--c-${n}`, HEX[i]));
  const url = (p) => `url(${p.toURL()})`;
  set('--s-panel', url(panel()));
  set('--s-papier', url(notch(boxed(13, ['bois1', 'papier1'], 'creme'))));
  set('--s-ardoise', url(notch(boxed(15, ['nuit0', 'bois3', 'bois2', 'nuit0'], 'nuit1'))));
  set('--s-plaque', url(notch(boxed(13, ['bois0', 'lueur', 'laiton'], 'laiton'))));
  set('--s-champ', url(notch(boxed(13, ['bois1', 'nuit0'], 'nuit0'))));
  set('--s-champ-actif', url(notch(boxed(13, ['laiton', 'nuit0'], 'nuit0'))));
  for (const [k, b] of Object.entries(BUTTONS)) {
    set(`--s-btn-${k}`, url(button(b)));
    set(`--s-btn-${k}-survol`, url(button({ ...b, fill: b.on })));
    set(`--s-btn-${k}-presse`, url(button(b, true)));
    set(`--s-btn-${k}-choisi`, url(button({ ...b, fill: b.on }, true, 'laiton')));
  }
  set('--s-jeton', url(coin()));
  for (const [k, p] of Object.entries(ICONS)) set(`--i-${k}`, url(p));
}
/** Couples texte / fond utilisés par l'interface : le test vérifie qu'ils passent tous en AA */
export const TEXT_PAIRS = [
  ['creme', 'nuit1'], ['papier1', 'nuit1'], ['laiton', 'nuit1'], ['bois0', 'creme'], ['vin1', 'creme'], ['creme', 'nuit0'], ['papier0', 'nuit0'],
  ['nuit0', 'laiton'], ['nuit0', 'lueur'], ['creme', 'bois1'], ['creme', 'bois2'], ['creme', 'vin2'], ['creme', 'vin1'], ['creme', 'nuit2'], ['creme', 'nuit3'],
  ['lueur', 'nuit1'], ['verre', 'nuit1'],
];
