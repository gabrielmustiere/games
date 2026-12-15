/* PIXEL TABLE — interface de SURCHAUFFE (stop ou encore). Thème : le poste de pilotage d'une fusée de course.
   Panneaux de métal riveté, console cathodique, bandes de danger. Les cartes énergie sont des cellules de
   carburant dont la couleur monte en température ; le risque se lit sur un cadran à aiguille ; sept voyants
   s'allument vers l'hyperespace. Tout est dessiné par le code (defineTheme), rien n'est une image. */
import { $, $$ } from './core.js';
import { cardBack } from './cards.js';
import { defineTheme } from './theme.js';
import * as P from './pix.js';

const kind = (c) => (c[0] === 'E' ? 'energy' : c[0] === 'B' ? 'boost' : c === 'X2' ? 'mult' : 'action');
const valueOf = (c) => Number(c.slice(1));

// ---------------------------------------------------------------------------
// Thème : cartes illustrées, cadran, cadres, textures
// ---------------------------------------------------------------------------
const INK = '#0b0d18';
// température d'une cellule : du bleu glacé (0) au blanc brûlant (12), une teinte par valeur
const TEMP = ['#8fa8f0', '#3b6fe0', '#2f9ff0', '#2fc8e8', '#2fd8b0', '#4fd870', '#a0e050', '#e8dc48', '#ffb838', '#ff8a2c', '#ff5a2c', '#f0304a', '#fff0dc'];

// plaque de fond d'une carte : métal sombre, liseré et lueur de la couleur de la carte
function plate(w, h, C, glow, base = '#0e1320') {
  const [c, g] = P.mk(w, h);
  P.vgrad(g, 0, 0, w, h, [[0, base], [0.4, base], [1, P.mix(base, C, glow)]]);
  P.box(g, 0, 0, w, h, P.shade(C, -0.4));
  const hi = P.mix(base, C, 0.5);
  const lo = P.shade(P.mix(base, C, 0.25), -0.45);
  P.rect(g, 1, 1, w - 2, 1, hi);
  P.rect(g, 1, 1, 1, h - 2, hi);
  P.rect(g, 1, h - 2, w - 2, 1, lo);
  P.rect(g, w - 2, 1, 1, h - 2, lo);
  return [c, g];
}
// cartouche du bas (nom de la carte, écrit en HTML par-dessus)
function label(g, C) {
  P.rect(g, 2, 37, 27, 6, '#0a0d16');
  P.rect(g, 2, 37, 27, 1, P.shade(C, -0.35));
}
// flammes qui montent d'une ligne de base : hautes au centre, basses sur les bords
function flames(g, cx, base, w, maxH, seed) {
  for (let x = Math.max(2, cx - w); x <= Math.min(28, cx + w); x++) {
    const d = Math.abs(x - cx) / (w + 1);
    const hgt = Math.round(maxH * (1 - Math.pow(d, 1.6)) * (0.5 + 0.5 * P.hash(x, seed, 9)));
    for (let k = 0; k < hgt; k++) {
      const f = k / hgt + d * 0.45;
      P.px(g, x, base - k, f < 0.3 ? '#ffe9a8' : f < 0.58 ? '#ffb53c' : f < 0.86 ? '#ff6b2c' : '#c0283c');
    }
    if (hgt > 3 && P.hash(x, seed, 4) < 0.3) P.px(g, x, base - hgt - 2, '#ff8a2c');
  }
}
function flake(g, cx, cy, s, c1, c2) {
  for (let i = -s; i <= s; i++) {
    P.px(g, cx + i, cy, c1);
    P.px(g, cx, cy + i, c1);
    if (Math.abs(i) < s) { P.px(g, cx + i, cy + i, c1); P.px(g, cx + i, cy - i, c1); }
  }
  for (const [dx, dy] of [[0, 0], [s, 0], [-s, 0], [0, s], [0, -s]]) P.px(g, cx + dx, cy + dy, c2);
}

// Carte ÉNERGIE : une cellule de carburant. Le niveau et la couleur du plasma suivent la valeur ;
// givre sur les plus froides, bulles au milieu, flammes sur les plus chaudes.
function cellFace(n) {
  const C = TEMP[n];
  const [c, g] = plate(31, 45, C, 0.16 + n * 0.03);
  const r = P.rng(300 + n);
  if (n >= 9) {
    P.veil(g, 2, 14, 27, 29, n >= 11 ? '#c0283c' : '#8a2f2a', (x, y) => Math.max(0, 1 - Math.hypot(x - 15, (y - 34) * 0.8) / 16) * (0.5 + (n - 9) * 0.15));
    flames(g, 15, 42, 12 + (n - 9) * 2, 9 + (n - 9) * 6, n);
  }
  if (n <= 2) for (let i = 0; i < 9; i++) P.px(g, r.int(3, 27), r.int(15, 41), i % 3 ? '#3f6fd0' : '#bfe8ff');
  for (let k = 0; k <= 6; k++) P.rect(g, 6, 37 - k * 3, k % 2 ? 1 : 2, 1, k % 2 ? '#3a4562' : '#6a7a9c'); // graduations
  // le tube de verre et son plasma
  const rows = n === 0 ? 0 : Math.max(2, Math.round((n / 12) * 18));
  const top = 38 - rows;
  P.rect(g, 10, 19, 11, 19, '#080c18');
  if (rows) {
    P.rect(g, 11, top, 9, rows, C);
    P.rect(g, 11, top, 2, rows, P.shade(C, 0.3));
    P.rect(g, 18, top, 2, rows, P.shade(C, -0.28));
    P.rect(g, 11, top, 9, 1, P.shade(C, 0.6));
    for (let i = 0; i < Math.min(rows, 2 + n); i++) P.px(g, r.int(13, 17), r.int(top + 1, 37), P.shade(C, r.chance(0.5) ? 0.55 : -0.2));
    if (n >= 9) for (let x = 11; x < 20; x += 2) P.px(g, x + (n % 2), top - 1, P.shade(C, 0.5)); // ça bout
    P.px(g, 22, top, C);
    P.rect(g, 23, top - 1, 1, 3, C); // repère de niveau
  }
  for (let y = 20; y < 37; y += 2) P.px(g, 12, y, rows && y >= top ? P.shade(C, 0.7) : '#27324e'); // reflet du verre
  P.rect(g, 10, 19, 1, 19, n === 12 ? '#ffe2b0' : '#7f90b0');
  P.rect(g, 20, 19, 1, 19, n === 12 ? '#ffb070' : '#4a5878');
  // tête et culot
  P.rect(g, 13, 14, 5, 2, '#8a9bb8');
  P.rect(g, 13, 14, 5, 1, '#dfe6f2');
  P.rect(g, 10, 16, 11, 1, '#dfe6f2');
  P.rect(g, 9, 17, 13, 1, '#9fb0cc');
  P.rect(g, 9, 18, 13, 1, '#5d6c8c');
  P.rect(g, 9, 38, 13, 1, '#9fb0cc');
  P.rect(g, 8, 39, 15, 2, '#5d6c8c');
  P.rect(g, 8, 41, 15, 1, '#2a3352');
  for (const x of [10, 15, 20]) P.px(g, x, 39, '#dfe6f2');
  if (n <= 2) { // givre : stalactites sous la tête
    for (const [x, len] of [[11, 2], [13, 3], [16, 2], [19, 4]]) P.rect(g, x, 19, 1, Math.max(1, len - n), '#dff6ff');
    P.rect(g, 9, 16, 13, 1, '#f4fbff');
  }
  if (n === 0) flake(g, 15, 28, 4, '#bfe8ff', '#f4fbff');
  if (n === 12) for (let i = 0; i < 7; i++) P.px(g, r.int(3, 27), r.int(15, 36), '#fff3d4'); // chauffée à blanc
  return c;
}
function cellSmall(n) {
  const C = TEMP[n];
  const [c, g] = plate(16, 23, C, 0.2 + n * 0.035);
  const r = P.rng(700 + n);
  if (n >= 9) {
    for (const x of [2, 3, 12, 13]) {
      const hgt = 2 + Math.round((n - 9) * 1.6 * (0.6 + 0.4 * r()));
      for (let k = 0; k < hgt; k++) P.px(g, x, 20 - k, k < hgt * 0.4 ? '#ffb53c' : k < hgt * 0.8 ? '#ff6b2c' : '#c0283c');
    }
  }
  const rows = n === 0 ? 0 : Math.max(1, Math.round((n / 12) * 8));
  P.rect(g, 5, 12, 6, 8, '#080c18');
  if (rows) {
    P.rect(g, 5, 20 - rows, 6, rows, C);
    P.rect(g, 5, 20 - rows, 1, rows, P.shade(C, 0.35));
    P.rect(g, 10, 20 - rows, 1, rows, P.shade(C, -0.28));
    P.rect(g, 5, 20 - rows, 6, 1, P.shade(C, 0.6));
  }
  P.rect(g, 4, 12, 1, 8, '#7f90b0');
  P.rect(g, 11, 12, 1, 8, '#4a5878');
  P.rect(g, 6, 10, 4, 1, '#9fb0cc');
  P.rect(g, 5, 11, 6, 1, '#dfe6f2');
  P.rect(g, 4, 20, 8, 1, '#5d6c8c');
  if (n <= 2) { P.px(g, 5, 12, '#f4fbff'); P.px(g, 8, 12, '#f4fbff'); P.px(g, 10, 12, '#f4fbff'); P.px(g, 8, 13, '#dff6ff'); }
  if (n === 0) flake(g, 8, 16, 1, '#bfe8ff', '#f4fbff');
  return c;
}

// Carte BOOST : un, deux ou trois propulseurs d'appoint, flamme d'autant plus longue que le bonus est fort
function booster(g, cx, top, len) {
  const C = '#7df07a';
  P.px(g, cx, top, '#d8ffd0');
  P.rect(g, cx - 1, top + 1, 3, 1, C);
  P.px(g, cx - 1, top + 1, '#d8ffd0');
  P.rect(g, cx - 2, top + 2, 5, 1, C);
  P.px(g, cx + 2, top + 2, '#2f9a4a');
  P.rect(g, cx - 2, top + 3, 5, 10, '#e4ebf5');
  P.rect(g, cx - 2, top + 3, 1, 10, '#ffffff');
  P.rect(g, cx + 2, top + 3, 1, 10, '#9fb0cc');
  P.rect(g, cx - 2, top + 5, 5, 2, C);
  P.rect(g, cx + 2, top + 5, 1, 2, '#2f9a4a');
  P.px(g, cx, top + 9, '#3a4562');
  P.rect(g, cx - 3, top + 10, 1, 4, '#2f9a4a');
  P.rect(g, cx + 3, top + 10, 1, 4, '#1f6a34');
  P.rect(g, cx - 4, top + 12, 1, 2, '#2f9a4a');
  P.rect(g, cx + 4, top + 12, 1, 2, '#1f6a34');
  P.rect(g, cx - 1, top + 13, 3, 1, '#3a4562');
  P.rect(g, cx - 2, top + 14, 5, 1, '#27304e');
  for (let i = 0; i < len; i++) {
    const hw = i < len - 2 ? 1 : 0;
    P.rect(g, cx - hw, top + 15 + i, hw * 2 + 1, 1, i < len - 1 ? '#ff8a2c' : '#e0304a');
    if (i < len - 2) P.px(g, cx, top + 15 + i, i === 0 ? '#fff3d4' : '#ffcd45');
  }
}
function boostFace(k) {
  const [c, g] = plate(31, 45, '#7df07a', 0.22, '#101a20');
  const n = k <= 4 ? 1 : k <= 8 ? 2 : 3;
  const len = Math.min(5, 1 + Math.round(k * 0.4));
  if (n === 1) {
    for (const x of [6, 24]) {
      for (let j = 0; j < 3; j++) { // chevrons d'accélération
        const col = ['#d8ffd0', '#5cd06a', '#2a7a44'][j];
        const y = 19 + j * 5;
        P.px(g, x, y, col);
        P.px(g, x - 1, y + 1, col);
        P.px(g, x + 1, y + 1, col);
        P.px(g, x - 2, y + 2, col);
        P.px(g, x + 2, y + 2, col);
      }
    }
  }
  for (let i = 0; i < n; i++) {
    const side = n === 3 && i !== 1;
    booster(g, n === 1 ? 15 : n === 2 ? 10 + i * 10 : 6 + i * 9, side ? 17 : 16, len - (side ? 1 : 0));
  }
  label(g, '#7df07a');
  return c;
}
function boostSmall(k) {
  const [c, g] = plate(16, 23, '#7df07a', 0.25, '#101a20');
  const len = k <= 4 ? 1 : k <= 8 ? 2 : 3;
  P.px(g, 8, 10, '#d8ffd0');
  P.rect(g, 7, 11, 3, 1, '#7df07a');
  P.rect(g, 7, 12, 3, 5, '#e4ebf5');
  P.rect(g, 7, 12, 1, 5, '#ffffff');
  P.rect(g, 9, 12, 1, 5, '#9fb0cc');
  P.rect(g, 7, 13, 3, 1, '#7df07a');
  P.px(g, 6, 16, '#2f9a4a');
  P.px(g, 10, 16, '#1f6a34');
  P.rect(g, 7, 17, 3, 1, '#27304e');
  for (let i = 0; i < len; i++) P.px(g, 8, 18 + i, i === 0 ? '#ffcd45' : '#ff8a2c');
  P.px(g, 7, 18, '#ff8a2c');
  P.px(g, 9, 18, '#ff8a2c');
  return c;
}

// Carte ×2 : le surpresseur, une turbine dorée
function multFace() {
  const [c, g] = plate(31, 45, '#c86bff', 0.3, '#1a1030');
  const cx = 15;
  const cy = 25;
  for (const x of [2, 24]) { // conduits d'admission
    P.rect(g, x, cy - 2, 5, 5, '#4a3a6a');
    P.rect(g, x, cy - 2, 5, 1, '#8a6ab8');
    P.rect(g, x, cy + 2, 5, 1, '#2a1f44');
  }
  P.disc(g, cx, cy, 10, INK);
  P.ball(g, cx, cy, 9, ['#8a5a1f', '#c8922f', '#ffcd75', '#fff3d4']);
  P.disc(g, cx, cy, 7, INK);
  P.disc(g, cx, cy, 6, '#22123a');
  for (let k = 0; k < 8; k++) { // aubes
    const a = (k * Math.PI) / 4 + 0.2;
    P.line(g, cx + Math.cos(a) * 2, cy + Math.sin(a) * 2, cx + Math.cos(a + 0.6) * 6, cy + Math.sin(a + 0.6) * 6, k % 2 ? '#e0b8ff' : '#a070d8');
  }
  P.disc(g, cx, cy, 2, '#ffcd75');
  P.px(g, cx - 1, cy - 1, '#fff3d4');
  P.px(g, cx + 1, cy + 1, '#8a5a1f');
  for (const [dx, dy] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) P.px(g, cx + dx, cy + dy, '#5a3a10');
  label(g, '#c86bff');
  return c;
}
function multSmall() {
  const [c, g] = plate(16, 23, '#c86bff', 0.3, '#1a1030');
  P.disc(g, 8, 15, 5, INK);
  P.ball(g, 8, 15, 4, ['#8a5a1f', '#c8922f', '#ffcd75', '#fff3d4']);
  P.disc(g, 8, 15, 2, '#22123a');
  P.px(g, 8, 15, '#ffcd75');
  for (const [dx, dy] of [[-1, -1], [1, 1]]) P.px(g, 8 + dx, 15 + dy, '#e0b8ff');
  for (const [dx, dy] of [[1, -1], [-1, 1]]) P.px(g, 8 + dx, 15 + dy, '#a070d8');
  return c;
}

// Carte GEL : un cristal de glace à six branches
function crystal(g, cx, cy, len) {
  const seg = [];
  for (let k = 0; k < 6; k++) {
    const a = Math.PI / 2 + (k * Math.PI) / 3;
    const ux = Math.cos(a);
    const uy = -Math.sin(a);
    seg.push([cx, cy, cx + ux * len, cy + uy * len]);
    for (const [f, l] of [[0.5, 0.36], [0.78, 0.2]]) {
      const bx = cx + ux * len * f;
      const by = cy + uy * len * f;
      for (const s of [-1, 1]) {
        const b = Math.atan2(uy, ux) + (s * Math.PI) / 3;
        seg.push([bx, by, bx + Math.cos(b) * len * l, by + Math.sin(b) * len * l]);
      }
    }
  }
  for (const [a, b, c2, d] of seg) P.line(g, a + 1, b + 1, c2 + 1, d + 1, '#1f4f9a');
  for (const [a, b, c2, d] of seg) P.line(g, a, b, c2, d, '#bfefff');
  for (let k = 0; k < 6; k++) {
    const a = Math.PI / 2 + (k * Math.PI) / 3;
    P.px(g, cx + Math.cos(a) * len, cy - Math.sin(a) * len, '#ffffff');
  }
  if (len > 6) { P.disc(g, cx, cy, 2, '#ffffff'); P.px(g, cx, cy, '#73d8ff'); } else P.px(g, cx, cy, '#ffffff');
}
function gelFace() {
  const [c, g] = plate(31, 45, '#73d8ff', 0.35, '#0c1a44');
  const r = P.rng(77);
  for (let i = 0; i < 16; i++) P.px(g, r.int(3, 27), r.int(3, 35), i % 3 ? '#2f5fb8' : '#bfe8ff');
  crystal(g, 15, 19, 12);
  label(g, '#73d8ff');
  return c;
}
function gelSmall() {
  const [c, g] = plate(16, 23, '#73d8ff', 0.35, '#0c1a44');
  crystal(g, 8, 11, 6);
  return c;
}

// Carte TURBO : l'éclair, les traînées de vitesse, et les trois cartes à retourner
function bolt(g, pts) {
  P.poly(g, pts.map(([x, y]) => [x + 1, y + 1]), '#6a2418');
  P.poly(g, pts, '#ffcd45');
  P.line(g, pts[0][0], pts[0][1], pts[1][0], pts[1][1], '#fff3d4');
  P.line(g, pts[2][0], pts[2][1] + 1, pts[3][0], pts[3][1] - 1, '#fff3d4');
  P.line(g, pts[4][0], pts[4][1], pts[3][0] + 1, pts[3][1] - 1, '#ff8a2c');
  P.px(g, pts[3][0], pts[3][1], '#ff8a2c');
}
function turboFace() {
  const [c, g] = plate(31, 45, '#ff8a2c', 0.34, '#1a1420');
  for (const [x, y, w] of [[3, 8, 6], [2, 14, 4], [4, 24, 4], [22, 6, 6], [25, 11, 3], [3, 30, 4]]) {
    P.rect(g, x, y, w, 1, '#7a3a2a');
    P.px(g, x + w - 1, y, '#ff8a2c');
  }
  bolt(g, [[19, 3], [8, 19], [14, 19], [10, 34], [23, 14], [16, 14], [20, 3]]);
  for (let i = 0; i < 3; i++) { // 3 cartes à retourner
    P.rect(g, 17 + i * 4, 28, 3, 5, INK);
    P.rect(g, 17 + i * 4, 28, 3, 4, '#e4ebf5');
    P.px(g, 18 + i * 4, 30, ['#2f9ff0', '#ffb838', '#f0304a'][i]);
  }
  label(g, '#ff8a2c');
  return c;
}
function turboSmall() {
  const [c, g] = plate(16, 23, '#ff8a2c', 0.34, '#1a1420');
  bolt(g, [[10, 3], [4, 11], [7, 11], [5, 20], [12, 9], [8, 9], [11, 3]]);
  return c;
}

// Carte BOUCLIER : l'écu d'énergie et son champ
function shield(g, cx, top, hw, hgt) {
  const half = (i) => {
    const k = (i - hgt * 0.42) / (hgt * 0.58);
    return k <= 0 ? hw : Math.round(hw * (1 - Math.pow(k, 1.6)));
  };
  P.rect(g, cx - hw, top - 1, hw * 2 + 1, 1, INK);
  for (let i = 0; i < hgt; i++) {
    const h = half(i);
    P.rect(g, cx - h - 1, top + i, h * 2 + 3, 1, INK);
    P.rect(g, cx - h, top + i, h * 2 + 1, 1, '#38d070');
    if (h > 0) {
      P.rect(g, cx - h, top + i, h, 1, '#7df0a0');
      P.px(g, cx - h, top + i, '#d8ffe4');
      P.px(g, cx + h, top + i, '#1f8a4a');
    }
  }
  P.rect(g, cx - hw + 1, top, hw * 2 - 1, 1, '#d8ffe4');
  P.px(g, cx, top + hgt, INK);
  if (hw >= 6) { // croix d'énergie et son ombre
    P.rect(g, cx, top + 4, 3, 10, '#1f8a4a');
    P.rect(g, cx - 3, top + 7, 9, 3, '#1f8a4a');
    P.rect(g, cx - 1, top + 3, 3, 10, '#f4fff8');
    P.rect(g, cx - 4, top + 6, 9, 3, '#f4fff8');
  } else {
    P.rect(g, cx, top + 2, 1, Math.max(3, hgt - 5), '#f4fff8');
    P.rect(g, cx - 1, top + 3, 3, 1, '#f4fff8');
  }
}
function shieldFace() {
  const [c, g] = plate(31, 45, '#5cf08a', 0.3, '#0a1f1c');
  for (let y = 4; y < 36; y += 4) for (let x = 3 + ((y >> 2) % 2) * 3; x < 28; x += 6) P.px(g, x, y, '#1f5a44'); // alvéoles
  for (const [rx, col] of [[13, '#2fa85a'], [11, '#1f7a48']]) { // arcs du champ
    for (let i = -9; i <= 9; i++) {
      if (i % 2 && rx > 11) continue;
      const a = i * 0.12;
      const dx = Math.round(Math.cos(a) * rx);
      const dy = Math.round(Math.sin(a) * rx * 1.25);
      P.px(g, 15 - dx, 20 + dy, col);
      P.px(g, 15 + dx, 20 + dy, col);
    }
  }
  shield(g, 15, 9, 8, 21);
  label(g, '#5cf08a');
  return c;
}
function shieldSmall() {
  const [c, g] = plate(16, 23, '#5cf08a', 0.3, '#0a1f1c');
  shield(g, 8, 6, 4, 12);
  return c;
}
function shieldIcon() {
  const [c, g] = P.mk(9, 11);
  shield(g, 4, 1, 3, 9);
  return c;
}

// Dos : le distributeur de cellules (le compteur de la pioche se pose dans son logement)
function backFace() {
  const [c, g] = P.mk(31, 45);
  P.rect(g, 0, 0, 31, 45, '#1f2740');
  const r = P.rng(5);
  for (let i = 0; i < 60; i++) P.rect(g, r.int(2, 25), r.int(2, 42), r.int(2, 4), 1, r.chance(0.5) ? '#262f4c' : '#1a2136');
  for (const y0 of [3, 37]) {
    for (let y = y0; y < y0 + 5; y++) for (let x = 3; x < 28; x++) P.px(g, x, y, ((x + y) >> 1) % 2 ? '#ffc145' : '#15161e');
    P.rect(g, 3, y0 - 1, 25, 1, INK);
    P.rect(g, 3, y0 + 5, 25, 1, INK);
  }
  P.rect(g, 5, 16, 21, 13, INK);
  P.box(g, 5, 16, 21, 13, '#5d6c8c');
  P.rect(g, 6, 28, 19, 1, '#8a9bb8');
  g.drawImage(P.spr(['..o..', '.oyo.', '.oyo.', 'oyyyo', 'oywyo', '.ooo.'], { o: '#ff6b2c', y: '#ffcd45', w: '#fff3d4' }), 13, 9);
  for (let k = 0; k < 2; k++) for (let i = 0; i < 3; i++) { P.px(g, 12 + i, 30 + k * 3 + i, '#ffc145'); P.px(g, 18 - i, 30 + k * 3 + i, '#ffc145'); }
  for (const [x, y] of [[2, 11], [28, 11], [2, 33], [28, 33]]) { P.px(g, x, y, '#8a9bb8'); P.px(g, x, y + 1, INK); }
  return c;
}

// Cadran de risque : 51 images (une tous les 2 %) empilées ; trois zones de 60° : 0-20 vert, 20-40 ambre, 40-100 rouge
const DW = 46;
const DH = 28;
const riskPos = (r) => (r <= 20 ? r / 60 : r <= 40 ? (1 + (r - 20) / 20) / 3 : (2 + Math.min(60, r - 40) / 60) / 3);
function dialSheet() {
  const [face, fg] = P.mk(DW, DH);
  const hx = 23;
  const hy = 23;
  P.rect(fg, 1, 0, DW - 2, DH, INK);
  P.rect(fg, 0, 1, DW, DH - 2, INK);
  P.rect(fg, 1, 1, DW - 2, DH - 2, '#3a4562');
  P.rect(fg, 1, 1, DW - 2, 1, '#8a9bb8');
  P.rect(fg, 1, 1, 1, DH - 2, '#8a9bb8');
  P.rect(fg, 2, 2, DW - 4, DH - 4, '#070a12');
  P.paint(fg, 2, 2, DW - 4, hy - 1, (x, y) => {
    const dx = x - hx;
    const dy = hy - y;
    const d = Math.hypot(dx, dy);
    if (d < 14.5 || d > 19.5) return null;
    const a = Math.atan2(dy, dx);
    const col = a > (Math.PI * 2) / 3 ? ['#1f7a48', '#38e07a', '#a8ffc0'] : a > Math.PI / 3 ? ['#a86a1f', '#ffb53c', '#ffe9a8'] : ['#8f1a2c', '#ff3c4a', '#ff9a8a'];
    return d > 18.5 ? col[2] : d < 15.5 ? col[0] : col[1];
  });
  for (let k = 0; k <= 12; k++) { // graduations : fines encoches, grands traits aux changements de zone
    const a = Math.PI * (1 - k / 12);
    const major = k % 4 === 0;
    P.line(fg, hx + Math.cos(a) * (major ? 12 : 15), hy - Math.sin(a) * (major ? 12 : 15), hx + Math.cos(a) * 20, hy - Math.sin(a) * 20, major ? '#f4f4f4' : '#070a12');
  }
  for (const [x, y] of [[3, 3], [42, 3]]) { P.px(fg, x, y, '#8a9bb8'); P.px(fg, x, y + 1, '#27304e'); }
  const [sheet, sg] = P.mk(DW, DH * 51);
  for (let i = 0; i <= 50; i++) {
    const oy = i * DH;
    sg.drawImage(face, 0, oy);
    const a = Math.PI * (1 - riskPos(i * 2));
    const x1 = hx + Math.cos(a) * 17;
    const y1 = hy - Math.sin(a) * 17;
    P.line(sg, hx + 1, hy + 1 + oy, x1 + 1, y1 + 1 + oy, '#000000');
    P.line(sg, hx, hy + oy, x1, y1 + oy, '#fff3d4');
    P.px(sg, x1, y1 + oy, '#ff8a2c');
    P.disc(sg, hx, hy + oy, 2, '#8a9bb8');
    P.px(sg, hx - 1, hy - 1 + oy, '#f4f4f4');
    P.px(sg, hx + 1, hy + 1 + oy, '#3a4562');
  }
  return sheet;
}

defineTheme('surchauffe', (t) => {
  const { tex } = t.P;
  const css = [];
  const face = (code, big, small, col) => {
    css.push(`.sc[data-card="${code}"]{background-image:${t.img(big, 2)}${col ? `;--sc-c:${col}` : ''}}`);
    css.push(`.sc.small[data-card="${code}"]{background-image:${t.img(small, 2)}}`);
  };
  for (let n = 0; n <= 12; n++) face('E' + n, cellFace(n), cellSmall(n), n === 12 ? '#ffffff' : P.shade(TEMP[n], 0.3));
  for (const k of [2, 4, 6, 8, 10]) face('B' + k, boostFace(k), boostSmall(k), '#d8ffd0');
  face('X2', multFace(), multSmall(), '#ffe2a0');
  face('GEL', gelFace(), gelSmall());
  face('TURBO', turboFace(), turboSmall());
  face('SHIELD', shieldFace(), shieldSmall());
  css.push(`.sc-ico-shield{background-image:${t.img(shieldIcon(), 2)}}`);

  // console cathodique : lignes de balayage et quadrillage
  const [grid, gg] = P.mk(16, 16);
  P.rect(gg, 0, 0, 16, 16, '#07140f');
  for (let y = 0; y < 16; y += 2) P.rect(gg, 0, y, 16, 1, '#081a13');
  P.rect(gg, 0, 0, 16, 1, '#0c2a1d');
  P.rect(gg, 0, 0, 1, 16, '#0c2a1d');
  P.px(gg, 0, 0, '#1a5a3c');
  // fond de la baie du réacteur, bandes de danger
  const [bay, bg] = P.mk(12, 12);
  P.rect(bg, 0, 0, 12, 12, '#0a0e1a');
  P.rect(bg, 0, 0, 12, 1, '#111830');
  P.rect(bg, 0, 0, 1, 12, '#111830');
  P.px(bg, 0, 0, '#27324e');
  const [haz, hg] = P.mk(8, 8);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) P.px(hg, x, y, (x + y) % 8 < 4 ? '#ffc145' : '#15161e');

  const lit = (a, b, c2, d) => t.frame([INK, [a, b], [c2, d]], { round: 1 });
  return {
    // tôle d'acier biseautée, rivets aux coins
    frame: t.frame([INK, ['#c8d4e4', '#5d6c8c'], ['#8a9bb8', '#4a5878'], ['#4a5878', '#2a3352'], INK], { round: 2, stud: '#c8d4e4' }),
    frame2: t.frame([INK, ['#5d6c8c', '#2a3352'], INK], { round: 1 }),
    // cadres lumineux, de la même épaisseur que frame2 : tour actif (ambre), surchauffe, à l'abri, hyperespace
    frame3: lit('#fff3d4', '#ff8a2c', '#ffc145', '#c0283c'),
    'frame-bust': lit('#ff9a8a', '#8f1a2c', '#ff3c4a', '#5a0f1c'),
    'frame-safe': lit('#a8ffc0', '#1f7a48', '#38e07a', '#0f4a2a'),
    'frame-hyper': lit('#ffffff', '#41a6f6', '#bfefff', '#2b3f9a'),
    // la console : enjoliveur d'acier, filet vert, coins rayés jaune et noir
    'felt-frame': t.frame([INK, ['#8a9bb8', '#3a4562'], ['#4a5878', '#252c40'], INK, ['#1f6a48', '#0f3a2a']], {
      corner: (g, S, B) => {
        for (const [x, y] of [[0, 0], [S - B, 0], [0, S - B], [S - B, S - B]]) {
          t.P.rect(g, x, y, B, B, INK);
          for (let j = 1; j < B - 1; j++) for (let i = 1; i < B - 1; i++) t.P.px(g, x + i, y + j, ((i + j) >> 1) % 2 ? '#ffc145' : '#15161e');
        }
      },
    }),
    tex: tex.metal(48, 48, { colors: ['#252c40', '#1f2536', '#2c3550'], seed: 3 }),
    tex2: tex.speckle(32, 32, '#1b2132', ['#171c2b', '#212a3e'], 0.1, 2),
    felt: grid,
    'card-back': t.img(backFace(), 2),
    vars: { '--sc-dial': t.img(dialSheet(), 2), '--sc-hazard': t.img(haz, 3), '--sc-bay': t.img(bay, 3) },
    css: css.join('\n'),
  };
});

// ---------------------------------------------------------------------------
// Cartes
// ---------------------------------------------------------------------------
const ACTION = {
  GEL: { label: 'GEL', title: 'GEL : LA CIBLE ENCAISSE ET SORT DE LA MANCHE' },
  TURBO: { label: 'TURBO', title: 'TURBO : LA CIBLE RETOURNE 3 CARTES' },
  SHIELD: { label: 'BOUCLIER', short: 'BOUCL.', title: 'BOUCLIER : ANNULE UNE SURCHAUFFE' },
};
const ACTION_NAME = { GEL: 'GEL', TURBO: 'TURBO', SHIELD: 'BOUCLIER' };

// palier de chaleur d'une carte énergie : du froid (h0) au brûlant (h5)
const heat = (n) => (n <= 2 ? 'h0' : n <= 4 ? 'h1' : n <= 6 ? 'h2' : n <= 8 ? 'h3' : n <= 10 ? 'h4' : 'h5');

export function scard(c, { small = false, enter = false, bust = false, delay = 0 } = {}) {
  const k = kind(c);
  const cls = (...more) => ['card', 'sc', ...more, small && 'small', enter && 'enter', bust && 'bust'].filter(Boolean).join(' ');
  const st = delay ? ` style="animation-delay:${delay}ms"` : '';
  if (k === 'energy') {
    const n = valueOf(c);
    return `<div class="${cls('sc-e', heat(n))}" data-card="${c}" title="ÉNERGIE ${n}"${st}><span class="sc-num">${n}</span></div>`;
  }
  if (k === 'boost') {
    const n = valueOf(c);
    return `<div class="${cls('sc-b')}" data-card="${c}" title="BOOST : +${n} POINTS"${st}>
      <span class="sc-num${n > 9 ? ' sc-n3' : ''}">+${n}</span>${small ? '' : '<span class="sc-tag">BOOST</span>'}</div>`;
  }
  if (k === 'mult') {
    return `<div class="${cls('sc-x')}" data-card="X2" title="×2 : DOUBLE LA SOMME DES ÉNERGIES"${st}>
      <span class="sc-num">×2</span>${small ? '' : '<span class="sc-tag">ÉNERGIE</span>'}</div>`;
  }
  const a = ACTION[c];
  if (!a) return '';
  return `<div class="${cls('sc-a', 'sc-' + c.toLowerCase())}" data-card="${c}" title="${a.title}"${st}>${small ? '' : `<span class="sc-tag"${a.short ? ` data-short="${a.short}"` : ''}>${a.label}</span>`}</div>`;
}

// ---------------------------------------------------------------------------
// État local
// ---------------------------------------------------------------------------
let seen = new Map(); // pid -> cartes déjà affichées (animation d'arrivée des nouvelles)
let seenRound = null;
let lastTurnKey = null;
let prev = new Map(); // pid -> { status, hyper, shield, n, distinct, risk } au rendu précédent (aiguille, voyants, décor)

const riskClass = (r) => (r == null ? '' : r >= 40 ? 'hot' : r >= 20 ? 'warm' : 'cool');
const plaque = (k, text) => `<span class="sc-state ${k}"><i class="sc-led" aria-hidden="true"></i>${text}</span>`;
const SHIELD_ICO = '<i class="sc-ico sc-ico-shield" role="img" aria-label="Bouclier"></i>';

function statusTag(p, v) {
  if (p.hyper) return plaque('hyper', 'HYPERESPACE');
  if (p.status === 'busted') return plaque('busted', 'SURCHAUFFE');
  if (p.status === 'stopped') return plaque('stopped', 'À L’ABRI');
  if (v.phase === 'play' || v.phase === 'target') return plaque('active', 'EN VOL');
  return '';
}
// points de la manche : ce qui est en jeu, puis ce qui a été marqué une fois la manche finie
const roundPts = (p, v) => v.results?.find((r) => r.pid === p.id)?.points ?? p.potential;
const seatState = (p) => (p.hyper ? 'sc-hyper' : p.status === 'busted' ? 'sc-busted' : p.status === 'stopped' ? 'sc-stopped' : '');

// les sept voyants : un par valeur d'énergie différente, le septième ouvre l'hyperespace
function vals(p) {
  const n = Math.min(7, p.distinct);
  const o = prev.get(p.id);
  const grew = !!o && p.distinct > o.distinct;
  let h = '';
  for (let i = 0; i < 7; i++) h += `<i class="${i < n ? 'on' : ''}${i === 6 ? ' last' : ''}${grew && i === n - 1 ? ' new' : ''}"></i>`;
  return `<div class="sc-vals" title="${p.distinct} VALEUR(S) D’ÉNERGIE DIFFÉRENTE(S) SUR 7. À 7 : HYPERESPACE">
    <span class="sc-cap">VALEURS</span>
    <span class="sc-lamps ${n >= 7 ? 'full' : n >= 5 ? 'near' : ''}" aria-hidden="true">${h}</span>
    <b class="${n >= 5 ? 'sc-close' : ''}">${p.distinct}/7</b>
  </div>`;
}

// le risque d'un autre joueur : thermomètre de réacteur
function thermo(p) {
  if (p.risk == null) return '';
  return `<div class="sc-risk ${riskClass(p.risk)}" title="PART DE LA PIOCHE QUI LE FERAIT SURCHAUFFER">
    <span class="sc-cap">RISQUE</span>
    <span class="sc-thermo" aria-hidden="true"><i style="width:${(riskPos(p.risk) * 100).toFixed(1)}%"></i></span>
    <b>${p.risk} %</b>${p.shield ? '<span class="sc-prot">· PROTÉGÉ</span>' : ''}
  </div>`;
}

// mon risque : cadran à aiguille (elle balaie depuis sa position précédente) et voyant d'alerte
function gauge(p) {
  const f = Math.round(Math.min(100, p.risk) / 2);
  const from = prev.get(p.id)?.risk;
  const f0 = from == null ? f : Math.round(Math.min(100, from) / 2);
  const n = Math.abs(f - f0);
  const k = riskClass(p.risk);
  return `<div class="sc-gauge ${k}" title="PART DE LA PIOCHE QUI TE FERAIT SURCHAUFFER">
    <div class="sc-dial${n ? ' sweep' : ''}" style="--f:${f};--f0:${f0}${n ? `;animation-timing-function:steps(${n})` : ''}" aria-hidden="true"></div>
    <div class="sc-gauge-txt">
      <span class="sc-risk big ${k}"><i class="sc-warn" aria-hidden="true"></i>RISQUE : ${p.risk} %</span>
      ${p.shield ? '<span class="sc-prot">· BOUCLIER</span>' : ''}
    </div>
  </div>`;
}

// fresh : cartes déjà affichées au rendu précédent (null = premier rendu, pas d'animation)
function reactor(p, { small, fresh }) {
  if (!p.cards.length) return `<span class="muted tiny sc-void">${p.status === 'active' ? 'RÉACTEUR VIDE' : ''}</span>`;
  const left = fresh ? [...fresh] : null;
  let k = 0;
  return p.cards.map((c) => {
    let isNew = false;
    if (left) {
      const i = left.indexOf(c);
      if (i < 0) isNew = true;
      else left.splice(i, 1);
    }
    return scard(c, {
      small,
      enter: isNew,
      delay: isNew ? 200 + 160 * k++ : 0, // les cartes d'un turbo s'enclenchent l'une après l'autre
      bust: p.status === 'busted' && kind(c) === 'energy' && p.cards.filter((x) => x === c).length > 1,
    });
  }).join('');
}

function seat(p, v, c, fresh) {
  const turn = (v.phase === 'play' && v.turn === p.id) || (v.phase === 'target' && v.chooser === p.id);
  return `<div class="seat sc-seat ${turn ? 'turn' : ''} ${seatState(p)}" data-pid="${p.id}">
    <div class="seat-head">${c.chip(p.id)}${v.first === p.id && v.phase !== 'over' ? '<span class="tag tag-dealer" title="Premier joueur de la manche">1ER</span>' : ''}</div>
    <div class="sc-line">${statusTag(p, v)}${p.shield ? `<span class="sc-guard" title="BOUCLIER : ANNULE UNE SURCHAUFFE">${SHIELD_ICO}BOUCLIER</span>` : ''}</div>
    ${vals(p)}
    <div class="seat-stats">
      <span>MANCHE <b>${roundPts(p, v)}</b></span>
      <span>TOTAL <b>${p.total}</b></span>
    </div>
    ${v.phase === 'play' || v.phase === 'target' ? thermo(p) : ''}
    <div class="seat-cards sc-row">${reactor(p, { small: true, fresh })}</div>
  </div>`;
}

// La course : une piste par joueur, de 0 à l'objectif. En cours de manche, un trait montre où il arriverait en s'arrêtant.
function race(v, c, live) {
  const lanes = v.players.map((p) => {
    const f = Math.min(1, p.total / v.goal);
    const proj = live && p.status !== 'busted' ? Math.min(1, (p.total + p.potential) / v.goal) : f;
    return `<div class="sc-lane ${p.id === c.me ? 'me' : ''} ${proj >= 1 ? 'win' : ''}" title="${c.name(p.id)} : ${p.total} PTS${live && p.status !== 'busted' && p.potential ? ` (+${p.potential} EN JEU)` : ''}">
      <i class="sc-proj" style="left:calc(${f.toFixed(4)} * (100% - 24px) + 12px);width:calc(${(proj - f).toFixed(4)} * (100% - 24px))"></i>
      <span class="sc-runner" style="left:calc(${f.toFixed(4)} * (100% - 24px))"><i class="sc-jet"></i><img class="avatar" src="${c.avatar(p.id)}" alt=""></span>
    </div>`;
  }).join('');
  return `<div class="sc-race" role="img" aria-label="LA COURSE : PREMIER À ${v.goal} POINTS">
    <span class="sc-race-end">0</span>
    <div class="sc-track">${lanes}<i class="sc-flag"></i></div>
    <span class="sc-race-end sc-race-goal">${v.goal}</span>
  </div>`;
}

function statusLine(v, c) {
  const meP = v.players.find((p) => p.id === c.me);
  if (v.phase === 'score') return 'FIN DE LA MANCHE : LES RÉACTEURS REFROIDISSENT';
  if (v.phase === 'over') return 'PARTIE TERMINÉE';
  if (v.phase === 'target') {
    const what = ACTION_NAME[v.pending];
    if (v.chooser === c.me) {
      if (v.pending === 'GEL') return 'GEL ! CHOISIS QUI DOIT S’ARRÊTER (ELLE ENCAISSE SES POINTS)';
      if (v.pending === 'TURBO') return 'TURBO ! CHOISIS QUI RETOURNE 3 CARTES D’AFFILÉE';
      return 'TU AS DÉJÀ UN BOUCLIER : DONNE CELUI-CI À UN AUTRE JOUEUR';
    }
    return `${c.name(v.chooser)} CHOISIT LA CIBLE DE SON ${what}...`;
  }
  if (v.turn === c.me) {
    const e = meP.cards.some((x) => kind(x) === 'energy');
    if (!e) return 'À TOI : PIOCHE TA PREMIÈRE CARTE ÉNERGIE';
    return `À TOI : PIOCHE OU ARRÊTE-TOI (${meP.potential} PTS SI TU T’ARRÊTES)`;
  }
  return `${c.name(v.turn)} HÉSITE... PIOCHER OU S’ARRÊTER ?`;
}

function controls(v, c) {
  const meP = v.players.find((p) => p.id === c.me);
  if (!meP) return '';
  if (v.phase === 'target' && v.chooser === c.me) {
    const btn = v.pending === 'GEL' ? 'btn-blue' : v.pending === 'TURBO' ? 'btn-red' : 'btn-green';
    return `<div class="bid-pad sc-targets">
      <span class="muted">${ACTION_NAME[v.pending]} : CIBLE</span>
      <div>${v.targets.map((t) => {
        const p = v.players.find((x) => x.id === t);
        return `<button class="btn ${btn} sc-target" data-target="${t}" type="button">
          <img class="avatar" src="${c.avatar(t)}" alt="">${t === c.me ? 'MOI' : c.name(t)}
          <small>${p.distinct}/7 · ${p.potential} PTS</small></button>`;
      }).join('')}</div></div>`;
  }
  if (v.phase === 'play' && v.turn === c.me) {
    const hasEnergy = meP.cards.some((x) => kind(x) === 'energy');
    return `<div class="actions-row sc-actions">
      <button class="btn btn-big btn-red sc-draw" data-draw type="button">PIOCHER</button>
      <button class="btn btn-big btn-green sc-stop" data-stop type="button" ${hasEnergy ? '' : 'disabled'} title="${hasEnergy ? 'ENCAISSER ' + meP.potential + ' PTS' : 'IL FAUT AU MOINS UNE ÉNERGIE'}">STOP${hasEnergy ? ` (${meP.potential})` : ''}</button>
    </div>`;
  }
  return '';
}

function afkButton(v, c) {
  if (!c.seated) return '';
  const who = v.phase === 'play' ? v.turn : v.phase === 'target' ? v.chooser : null;
  if (!who || who === c.me || c.online(who)) return '';
  const label = v.phase === 'play' ? `${c.name(who)} EST ABSENT : LE FAIRE S’ARRÊTER` : `${c.name(who)} EST ABSENT : CHOISIR À SA PLACE`;
  return `<div class="actions-row"><button class="btn btn-small btn-dark" data-afk type="button">${label}</button></div>`;
}

// détail du décompte d'un réacteur : (énergies) ×2 + boosts + bonus d'hyperespace
function calc(r) {
  if (r.status === 'busted') return 'DOUBLON';
  const e = r.cards.filter((x) => kind(x) === 'energy').map(valueOf);
  const b = r.cards.filter((x) => kind(x) === 'boost').map(valueOf);
  let s = e.length ? e.join('+') : '0';
  if (r.cards.includes('X2')) s = `(${s})×2`;
  if (b.length) s += '+' + b.join('+');
  if (r.status === 'hyper') s += '+15';
  return s;
}

function results(v, c) {
  if (!v.results) return '';
  const tag = { hyper: plaque('hyper', 'HYPERESPACE'), busted: plaque('busted', 'SURCHAUFFE'), banked: plaque('stopped', 'ENCAISSÉ') };
  const rows = [...v.results].sort((a, b) => b.total - a.total);
  return `<div class="sc-score">
    ${race(v, c, false)}
    <table class="results sc-results"><thead><tr><th></th><th>RÉACTEUR</th><th>BILAN</th><th>MANCHE</th><th>TOTAL</th></tr></thead><tbody>
    ${rows.map((r) => `<tr class="${r.status === 'busted' ? 'lost' : 'ok'} sc-r-${r.status}" data-pid="${r.pid}">
      <td class="r-name">${c.chip(r.pid, { you: false })}</td>
      <td class="sc-r-cards"><div class="mini-hand">${r.cards.map((x) => scard(x, { small: true, bust: r.status === 'busted' && kind(x) === 'energy' && r.cards.filter((y) => y === x).length > 1 })).join('') || '-'}</div></td>
      <td class="sc-r-tag">${tag[r.status]}</td>
      <td class="sc-r-pts">+${r.points}<small class="sc-calc">${calc(r)}</small></td>
      <td class="sc-r-total">${r.total}</td></tr>`).join('')}
    </tbody></table>
    <p class="muted tiny center">PREMIER À ${v.goal} POINTS EN FIN DE MANCHE. LE PLUS GROS TOTAL GAGNE.</p>
    ${c.seated && v.phase === 'score' ? '<button class="btn btn-big btn-green" data-next type="button">MANCHE SUIVANTE</button>' : ''}
  </div>`;
}

// chaleur du décor : mon risque et mes valeurs si je suis en vol, sinon ceux de la table
function heatOf(v, c) {
  if (v.phase !== 'play' && v.phase !== 'target') return 0.08;
  const h = (p) => Math.min(1, Math.max((p.risk || 0) / 55, (p.distinct / 7) * 0.85));
  const meP = v.players.find((p) => p.id === c.me);
  if (meP && meP.status === 'active') return h(meP);
  const flying = v.players.filter((p) => p.status === 'active');
  return flying.length ? Math.max(...flying.map(h)) * 0.75 : 0.1;
}

function render(root, c) {
  const v = c.view;
  if (seenRound !== v.round) {
    // nouvelle manche : réacteurs vides, toute carte qui arrive est nouvelle
    seen = new Map(seenRound === null ? v.players.map((p) => [p.id, [...p.cards]]) : v.players.map((p) => [p.id, []]));
    prev = new Map();
    seenRound = v.round;
  }
  const fresh = (p) => seen.get(p.id) || null;
  const meP = v.players.find((p) => p.id === c.me);
  const i = v.players.findIndex((p) => p.id === c.me);
  const others = i < 0 ? v.players : [...v.players.slice(i + 1), ...v.players.slice(0, i)];
  const myTurn = (v.phase === 'play' && v.turn === c.me) || (v.phase === 'target' && v.chooser === c.me);
  const inRound = v.phase === 'play' || v.phase === 'target';

  // le décor suit la partie : chaleur du réacteur, et ce qui vient d'arriver depuis le rendu précédent
  c.scene.param('heat', heatOf(v, c));
  const flying = !!meP && meP.status === 'active';
  for (const p of v.players) {
    const o = prev.get(p.id);
    if (!o) continue;
    const me = p.id === c.me;
    if (o.status === 'active' && p.status === 'busted') c.scene.pulse('bust', { me });
    else if (!o.hyper && p.hyper) c.scene.pulse('hyper');
    else if (o.shield && !p.shield && p.status === 'active' && inRound) c.scene.pulse('shield');
    else if (p.cards.length > o.n && (me || !flying)) c.scene.pulse('kick');
  }

  const lead = Math.max(...v.players.map((p) => p.total));
  root.innerHTML = `
    <div class="g-head sc-head">
      <span class="round-label">MANCHE ${v.round}</span>
      <span class="muted tiny sc-goal">OBJECTIF ${v.goal} PTS · EN TÊTE ${lead}</span>
    </div>
    <div class="seats">${others.map((p) => seat(p, v, c, fresh(p))).join('')}</div>
    ${inRound ? `<div class="felt sc-felt">
      <div class="sc-pile">${v.deckCount ? cardBack({ label: String(v.deckCount) }) : '<div class="card empty"></div>'}<span class="slot-name">PIOCHE</span></div>
      <div class="sc-info">
        ${v.phase === 'target' ? `<div class="sc-pending">${scard(v.pending)}<span class="slot-name">${c.name(v.chooser)}</span></div>` : ''}
        <div class="sc-legend tiny">
          <span class="sc-leg-hyper">7 VALEURS = HYPERESPACE +15</span>
          <span class="sc-leg-bust">UN DOUBLON = SURCHAUFFE</span>
          ${v.queued > 1 ? `<span class="sc-leg-wait">${v.queued - 1} ACTION(S) EN ATTENTE</span>` : ''}
        </div>
      </div>
      ${race(v, c, true)}
    </div>` : ''}
    <div class="status ${myTurn ? 'my-turn' : ''}">${statusLine(v, c)}</div>
    ${inRound ? controls(v, c) + afkButton(v, c) : results(v, c)}
    ${meP ? `<div class="my-zone">
      <div class="seat mine sc-seat sc-me ${myTurn ? 'turn' : ''} ${seatState(meP)}" data-pid="${meP.id}">
        <div class="sc-me-id">
          <div class="seat-head">${c.chip(meP.id)}${v.first === meP.id && v.phase !== 'over' ? '<span class="tag tag-dealer" title="Premier joueur de la manche">1ER</span>' : ''}</div>
          <div class="sc-line">${statusTag(meP, v)}${meP.shield ? `<span class="sc-guard">${SHIELD_ICO}BOUCLIER ACTIF</span>` : ''}</div>
        </div>
        <div class="sc-me-stats">
          ${vals(meP)}
          <div class="seat-stats">
            <span>MANCHE <b>${roundPts(meP, v)}</b></span>
            <span>TOTAL <b>${meP.total}</b></span>
          </div>
        </div>
        ${meP.risk != null && inRound ? gauge(meP) : ''}
      </div>
      ${inRound ? `<div class="box sc-bay"><span class="sc-bay-label">TON RÉACTEUR</span><div class="hand sc-hand">${reactor(meP, { small: false, fresh: fresh(meP) })}</div></div>` : ''}
    </div>` : '<p class="muted tiny center">TU REGARDES CETTE PARTIE.</p>'}
  `;

  for (const p of v.players) seen.set(p.id, [...p.cards]);
  prev = new Map(v.players.map((p) => [p.id, { status: p.status, hyper: p.hyper, shield: p.shield, n: p.cards.length, distinct: p.distinct, risk: p.risk }]));

  $('[data-draw]', root)?.addEventListener('click', () => c.act({ type: 'draw' }));
  $('[data-stop]', root)?.addEventListener('click', () => c.act({ type: 'stop' }));
  $('[data-next]', root)?.addEventListener('click', () => c.act({ type: 'next' }));
  $('[data-afk]', root)?.addEventListener('click', () => c.act({ type: 'afk' }));
  for (const b of $$('[data-target]', root)) b.addEventListener('click', () => c.act({ type: 'target', target: b.dataset.target }));

  const key = `${v.round}:${v.phase}:${v.turn}:${v.chooser}:${v.players.reduce((t, p) => t + p.cards.length, 0)}`;
  if (myTurn && key !== lastTurnKey) c.sfx.turn();
  lastTurnKey = key;
}

// ---------------------------------------------------------------------------
// Effets
// ---------------------------------------------------------------------------
const seatEl = (pid) => $(`.sc-seat[data-pid="${pid}"]`);
// le serveur envoie les événements juste avant le nouvel état : on vise les éléments une fois le rendu fait
const later = (fn, ms = 80) => setTimeout(fn, ms);
const FIRE = ['#ffe9a8', '#ffb53c', '#ff6b2c', '#e0304a'];
const SMOKE = ['#5d5674', '#4a4260', '#352f4a', '#8a3a4a'];
const ICE = ['#f4fbff', '#bfefff', '#73d8ff', '#3f9be0'];
const GREEN = ['#5cf08a', '#a8ffc0', '#f4fff8', '#38d070'];

function onEvents(list, by, c) {
  let nth = 0; // rang de la carte dans une rafale (turbo)
  for (const e of list) {
    switch (e.type) {
      case 'draw': {
        const k = nth++;
        const mine = e.pid === c.me;
        // la cellule part du distributeur vers le réacteur, s'enclenche, et fait des étincelles
        const pile = $('.sc-pile .card');
        const to = mine ? $('.sc-bay') : seatEl(e.pid);
        setTimeout(() => { c.sfx.card(); c.fx.fly(pile, to, { html: scard(e.card, { small: true }), ms: 260 }); }, k * 160);
        later(() => {
          const fresh = $$(mine ? '.sc-hand .sc.enter' : `.seats .sc-seat[data-pid="${e.pid}"] .sc.enter`);
          const el = fresh[Math.min(k, fresh.length - 1)];
          if (!el) return;
          c.sfx.tick();
          c.burstOn(el, { count: mine ? 14 : 7, speed: 1.6, life: 26, colors: ['#fff3d4', '#ffcd45', '#73eff7'], shape: 'spark' });
        }, 330 + k * 160);
        break;
      }
      case 'bust': {
        const mine = e.pid === c.me;
        c.toast(`${c.name(e.pid)} SURCHAUFFE ! (DOUBLE ${valueOf(e.card)})`, 2600);
        later(() => {
          const el = seatEl(e.pid);
          c.sfx.boom();
          c.shake(mine ? 5 : 2, mine ? 520 : 260);
          c.fx.flash('#ff3c4a', mine ? 420 : 260);
          c.burstOn(el, { count: mine ? 80 : 50, speed: 3.6, colors: FIRE, shape: 'spark' });
          c.burstOn(el, { count: 28, speed: 1.6, life: 80, gravity: -0.03, colors: SMOKE, shape: 'smoke' });
          c.fx.ringOn(el, { color: '#ff8a3c', r: 36, life: 26, width: 2 });
          c.fx.floatText(el, 'SURCHAUFFE !', { color: '#ff6b5a', size: mine ? 20 : 14, rise: 56 });
        }, 420 + (nth ? (nth - 1) * 160 : 0));
        break;
      }
      case 'shield':
        c.toast(`LE BOUCLIER DE ${c.name(e.pid)} ABSORBE LE ${valueOf(e.card)} !`, 2600);
        later(() => {
          const el = seatEl(e.pid);
          c.sfx.zap();
          c.fx.ringOn(el, { color: '#5cf08a', r: 34, life: 26, width: 2 });
          c.fx.ringOn(el, { color: '#f4fff8', r: 22, life: 18 });
          c.burstOn(el, { count: 34, speed: 2.2, colors: GREEN, shape: 'star' });
          c.fx.floatText(el, 'ABSORBÉ !', { color: '#5cf08a', size: 14 });
        }, 380);
        break;
      case 'hyper':
        c.toast(`${c.name(e.pid)} PASSE EN HYPERESPACE ! +15`, 3000);
        c.sfx.sparkle();
        later(() => {
          const el = seatEl(e.pid);
          c.sfx.win();
          c.fx.flash('#ffffff', 520);
          c.fx.rain('stars', 2200, { density: 2 });
          c.burstOn(el, { count: 80, speed: 3.6, colors: ['#73eff7', '#41a6f6', '#f4f4f4', '#ffcd75'], shape: 'star' });
          c.fx.ringOn(el, { color: '#bfefff', r: 40, life: 30, width: 2 });
          c.fx.floatText(el, '+15', { color: '#bfefff', size: 22, rise: 60 });
        }, 420);
        break;
      case 'stop':
        if (e.pid !== c.me) c.toast(`${c.name(e.pid)} ${e.afk ? 'EST MIS À L’ABRI' : e.empty ? 'N’A PLUS DE CARTE' : 'S’ARRÊTE'} : ${e.score} PTS`);
        c.sfx.thud(); // le réacteur se verrouille
        later(() => {
          const el = seatEl(e.pid);
          c.fx.ringOn(el, { color: '#38e07a', r: 26, life: 18 });
          c.burstOn(el, { count: 12, speed: 1.4, colors: GREEN, shape: 'px' });
          c.fx.floatText($('.sc-state', el) || el, `${e.score} PTS`, { color: '#5cf08a', size: 14 });
        });
        break;
      case 'gel':
        c.toast(`${c.name(e.pid)} GÈLE ${e.target === e.pid ? 'SON PROPRE RÉACTEUR' : e.target === c.me ? 'TON RÉACTEUR' : c.name(e.target)} : ${e.score} PTS`, 2600);
        c.sfx.chime();
        c.scene.pulse('gel');
        if (e.target === c.me) c.fx.flash('#73d8ff', 300);
        later(() => {
          const el = seatEl(e.target);
          c.burstOn(el, { count: 46, speed: 1.8, life: 70, gravity: 0.03, sway: 1, colors: ICE, shape: 'snow', size: 2 });
          c.fx.ringOn(el, { color: '#bfefff', r: 30, life: 22 });
          c.fx.floatText($('.sc-state', el) || el, `${e.score} PTS`, { color: '#bfefff', size: 14 });
        });
        break;
      case 'turbo':
        c.toast(`${c.name(e.pid)} LANCE UN TURBO SUR ${e.target === c.me ? 'TOI' : c.name(e.target)} : 3 CARTES !`, 2600);
        c.sfx.whoosh();
        c.scene.pulse('turbo');
        if (e.target === c.me) c.shake(1, 250);
        later(() => {
          const el = seatEl(e.target);
          // traînées : deux gerbes horizontales
          c.burstOn(el, { count: 22, speed: 4, life: 30, gravity: 0, angle: Math.PI, spread: 0.5, colors: ['#ffcd45', '#ff8a2c', '#fff3d4'], shape: 'spark' });
          c.burstOn(el, { count: 22, speed: 4, life: 30, gravity: 0, angle: 0, spread: 0.5, colors: ['#ffcd45', '#ff8a2c', '#fff3d4'], shape: 'spark' });
        });
        break;
      case 'gainShield':
        c.toast(`${c.name(e.pid)} S’ÉQUIPE D’UN BOUCLIER`);
        c.sfx.pop();
        later(() => {
          const el = seatEl(e.pid);
          c.fx.ringOn(el, { color: '#5cf08a', r: 28, life: 20 });
          c.burstOn($('.sc-guard', el) || el, { count: 16, speed: 1.6, colors: GREEN, shape: 'star' });
        }, 380);
        break;
      case 'giveShield':
        c.toast(`${c.name(e.pid)} DONNE UN BOUCLIER À ${e.target === c.me ? 'TOI' : c.name(e.target)}`);
        c.sfx.pop();
        c.fx.fly(seatEl(e.pid), seatEl(e.target), { html: SHIELD_ICO, ms: 420, scale: 1.5 });
        later(() => c.fx.ringOn(seatEl(e.target), { color: '#5cf08a', r: 28, life: 20 }), 440);
        break;
      case 'discardShield':
        c.toast('BOUCLIER EN TROP : PERSONNE NE PEUT LE PRENDRE');
        break;
      case 'afk':
        c.toast(`${c.name(e.pid)} EST ABSENT : CHOIX AUTOMATIQUE`);
        break;
      case 'roundEnd': {
        const mine = e.results.find((r) => r.pid === c.me);
        if (!mine) break;
        if (mine.status === 'busted') {
          later(() => { c.sfx.bad(); c.fx.rain('ash', 1500); }, 900);
        } else if (mine.points > 0) {
          c.sfx.good();
          later(() => {
            const el = $('.sc-me .seat-stats');
            c.fx.floatText(el, `+${mine.points}`, { color: '#ffc145', size: 18 });
            c.burstOn(el, { count: 18, speed: 1.8, colors: ['#ffc145', '#fff3d4', '#ff8a2c'], shape: 'coin' });
          }, 200);
        }
        break;
      }
      case 'round':
        c.toast(`MANCHE ${e.round} ! ${e.first === c.me ? 'TU COMMENCES' : c.name(e.first) + ' COMMENCE'}`);
        c.sfx.coin();
        c.scene.pulse('round');
        break;
      default:
    }
  }
}

function reset() {
  seen = new Map();
  seenRound = null;
  lastTurnKey = null;
  prev = new Map();
}

const tile = () => scard('E2', { small: true }) + scard('E12', { small: true }) + scard('TURBO', { small: true });

export default { render, onEvents, reset, tile };
