/* PALETTE — les seules couleurs du site. Module pur (aucun accès au DOM ni à three) : testé par test/engine.test.js.
   La lumière ne multiplie jamais une couleur : elle choisit une marche dans la rampe de la matière. Toute l'image
   reste donc dans la palette, et les ombres changent de teinte comme un dessinateur le ferait. */

const COLORS = [
  // nuit
  ['nuit0', '#0b0d1c'], ['nuit1', '#161a33'], ['nuit2', '#252a4a'], ['nuit3', '#3a3f6b'],
  // bois
  ['bois0', '#3b2219'], ['bois1', '#5e3624'], ['bois2', '#8a5634'], ['bois3', '#b9824f'],
  // feutrine
  ['feutre0', '#123b2e'], ['feutre1', '#1d5a43'], ['feutre2', '#2f7d5b'],
  // lumière, laiton
  ['laiton', '#e8b04b'], ['lueur', '#ffd98a'], ['creme', '#fff4d6'],
  // accents
  ['rouge', '#c8453a'], ['lune', '#4fa3d9'],
  // --- extensions ---
  ['vin0', '#3a1224'], ['vin1', '#5f1c33'], ['vin2', '#8f3145'], // feutrine bordeaux
  ['papier0', '#a98f6e'], ['papier1', '#dcc79d'], // papier dans l'ombre
  ['peau0', '#7d4a35'], ['peau1', '#c98d64'], ['peau2', '#f2c79c'], // visages
  ['verre', '#a9d8e6'], // vitres, reflets de lune
  ['ardoise', '#5d6f9e'], // matières éclairées par la lune
  ['violet', '#7a4f9a'], ['feuille', '#8fc15a'], ['orange', '#df7a3a'], // couleurs de jeu
  ['rose', '#e56a9c'], // tube de Néon, réservée (voir PURE)
];

export const HEX = COLORS.map(([, hex]) => hex);
export const NAMES = COLORS.map(([name]) => name);
/** Indice de chaque couleur : C.laiton, C.nuit0… */
export const C = Object.fromEntries(NAMES.map((n, i) => [n, i]));
export const HOLE = 255; // texel transparent
export const FROM_MAP = 255; // sommet dont la couleur vient de la texture
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const RGB = HEX.map(rgb);

// Marches de lumière : 0 = ombre la plus profonde, BASE = la couleur telle qu'on la nomme, 6 = éclat
export const LEVELS = 7;
export const BASE = 4;

const ramp = (s) => s.split(' ').map((n) => C[n]);
// Sous la lampe
const WARM = {
  nuit0: 'nuit0 nuit0 nuit0 nuit0 nuit0 nuit1 nuit2',
  nuit1: 'nuit0 nuit0 nuit0 nuit1 nuit1 nuit2 nuit3',
  nuit2: 'nuit0 nuit0 nuit1 nuit1 nuit2 nuit3 ardoise',
  nuit3: 'nuit0 nuit1 nuit1 nuit2 nuit3 ardoise verre',
  bois0: 'nuit0 nuit0 nuit0 bois0 bois0 bois1 bois2',
  bois1: 'nuit0 nuit0 bois0 bois0 bois1 bois2 bois3',
  bois2: 'nuit0 bois0 bois0 bois1 bois2 bois3 laiton',
  bois3: 'nuit0 bois0 bois1 bois2 bois3 laiton lueur',
  feutre0: 'nuit0 nuit0 nuit1 feutre0 feutre0 feutre1 feutre2',
  feutre1: 'nuit0 nuit1 feutre0 feutre0 feutre1 feutre2 feuille',
  feutre2: 'nuit0 feutre0 feutre0 feutre1 feutre2 feuille lueur',
  laiton: 'bois0 bois0 bois1 bois2 laiton lueur creme',
  lueur: 'bois0 bois1 bois2 laiton lueur creme creme',
  creme: 'nuit2 bois1 papier0 papier1 creme creme creme',
  rouge: 'nuit0 vin0 vin1 vin2 rouge orange lueur',
  lune: 'nuit0 nuit1 nuit2 nuit3 lune verre creme',
  vin0: 'nuit0 nuit0 nuit0 vin0 vin0 vin1 vin2',
  vin1: 'nuit0 nuit0 vin0 vin0 vin1 vin2 rouge',
  vin2: 'nuit0 vin0 vin0 vin1 vin2 rouge orange',
  papier0: 'nuit0 bois0 bois1 bois2 papier0 papier1 creme',
  papier1: 'nuit1 bois0 bois1 papier0 papier1 creme creme',
  peau0: 'nuit0 bois0 bois0 bois1 peau0 peau1 peau2',
  peau1: 'nuit0 bois0 bois1 peau0 peau1 peau2 creme',
  peau2: 'bois0 bois1 peau0 peau1 peau2 peau2 creme',
  verre: 'nuit1 nuit2 nuit3 ardoise verre creme creme',
  ardoise: 'nuit0 nuit1 nuit2 nuit3 ardoise verre creme',
  violet: 'nuit0 nuit1 nuit2 vin1 violet violet verre',
  feuille: 'nuit0 feutre0 feutre1 feutre2 feuille lueur creme',
  orange: 'nuit0 vin0 vin2 rouge orange laiton lueur',
  rose: 'nuit0 vin0 vin1 vin2 rose peau2 creme',
};
// Sous la lune : tout glisse vers le bleu, sans perdre la valeur de la matière
const COOL_DARK = 'nuit0 nuit0 nuit0 nuit1 nuit1 nuit2 nuit3';
const COOL_MID = 'nuit0 nuit0 nuit1 nuit1 nuit2 nuit3 ardoise';
const COOL_LIGHT = 'nuit0 nuit1 nuit2 nuit2 nuit3 ardoise verre';
const COOL = {
  nuit0: COOL_DARK, nuit1: COOL_DARK, bois0: COOL_DARK, vin0: COOL_DARK,
  feutre0: 'nuit0 nuit0 nuit0 nuit1 feutre0 feutre0 feutre1', feutre1: 'nuit0 nuit0 nuit1 feutre0 feutre0 feutre1 ardoise',
  laiton: COOL_LIGHT, lueur: COOL_LIGHT, peau2: COOL_LIGHT, papier0: COOL_LIGHT, feuille: COOL_LIGHT,
  creme: 'nuit0 nuit2 nuit2 nuit3 ardoise verre verre', papier1: 'nuit0 nuit1 nuit2 nuit3 ardoise ardoise verre',
  verre: 'nuit1 nuit2 nuit2 nuit3 ardoise verre creme', ardoise: 'nuit0 nuit1 nuit2 nuit2 nuit3 ardoise verre',
  lune: 'nuit0 nuit1 nuit2 nuit3 nuit3 lune verre', rouge: 'nuit0 nuit0 nuit1 vin0 vin1 vin2 ardoise',
};

/** RAMPS[froid ? 1 : 0][couleur] = les 7 marches */
export const RAMPS = [NAMES.map((n) => ramp(WARM[n])), NAMES.map((n) => ramp(COOL[n] || COOL_MID))];

export const PAL_W = 32; // largeur des textures de palette (une couleur par colonne)
/** Table des couleurs pour le GPU : 32 × 16, ligne = marche + 8 si lumière froide */
export function colormap() {
  const out = new Uint8Array(PAL_W * 16 * 4);
  for (let cool = 0; cool < 2; cool++) {
    RAMPS[cool].forEach((r, idx) => r.forEach((col, lvl) => out.set([...RGB[col], 255], ((cool * 8 + lvl) * PAL_W + idx) * 4)));
  }
  return out;
}

// --- OKLab : distance proche de la perception, pour ramener bloom et flou dans la palette ---
const lin = (v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
export function oklab([r, g, b]) {
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
const LABS = RGB.map(oklab); const PURE = new Set([C.rose]); const NEAR = 0.01; // couleurs réservées : un fondu n'y mène pas, sauf s'il en vient
export function nearest(color) {
  const [L, a, b] = oklab(color);
  let best = 0; let bd = Infinity;
  for (let i = 0; i < LABS.length; i++) {
    const reserved = PURE.has(i);
    const d = (L - LABS[i][0]) ** 2 + ((a - LABS[i][1]) ** 2 + (b - LABS[i][2]) ** 2) * 1.6;
    if (d < bd && (!reserved || d < NEAR)) { bd = d; best = i; }
  }
  return best;
}
export const LUT_N = 32;
/** Cube 32³ : couleur quelconque -> couleur de la palette */
export function paletteLut() {
  const n = LUT_N;
  const out = new Uint8Array(n * n * n * 4);
  const at = (r, g, b) => (r + g * n + b * n * n) * 4;
  for (let b = 0; b < n; b++) for (let g = 0; g < n; g++) for (let r = 0; r < n; r++) {
    out.set([...RGB[nearest([r, g, b].map((v) => ((v + 0.5) / n) * 255))], 255], at(r, g, b));
  }
  // une couleur de la palette reste elle-même
  for (const c of RGB) out.set([...c, 255], at(...c.map((v) => Math.min(n - 1, Math.floor((v / 256) * n)))));
  return out;
}

// --- contraste WCAG, pour l'interface ---
export const luminance = (c) => { const [r, g, b] = c.map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
