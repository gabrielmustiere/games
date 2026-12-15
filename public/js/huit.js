/* PIXEL TABLE — interface du 8 américain. Thème : un diner des années 50 au bord de la route, au crépuscule.
   Cadres de chrome riveté, banquette de skaï rouge matelassé, nappe à carreaux, néons.
   Les 52 cartes (et leur dos) sont dessinées par le code : semis de pips, figures, as ornementé,
   cartouche des cartes spéciales (8 = JOKER, 2 = +2, valet = PASSE, as = SENS). */
import { $, $$ } from './core.js';
import { defineTheme } from './theme.js';
import * as P from './pix.js';

const SUITS = ['S', 'H', 'D', 'C'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUIT_NAMES = { S: 'PIQUE', H: 'CŒUR', D: 'CARREAU', C: 'TRÈFLE' };
const RANK_NAMES = { A: 'AS', J: 'VALET', Q: 'DAME', K: 'ROI' };
const SPECIAL = { 8: 'JOKER', 2: '+2', J: 'PASSE', A: 'SENS' };
const SPECIAL_HINT = { 8: 'JOKER : CHANGE LA COULEUR', 2: 'LE SUIVANT PIOCHE 2', J: 'LE SUIVANT PASSE', A: 'INVERSE LE SENS' };
const rankOf = (c) => c.slice(0, -2);
const suitOf = (c) => c.slice(-2, -1);
const cls = (list) => list.filter(Boolean).join(' ');

// ---------------------------------------------------------------------------
// Thème : cartes, jetons, enseignes, cadres et textures — tout est dessiné ici
// ---------------------------------------------------------------------------
const INK = '#1a1026';
const PAPER = '#fbf4e2';
const GOLD = '#d9a441';
// jeu « 4 couleurs » : [encre, clair, sombre, néon]
const TONE = {
  S: ['#22202e', '#77768c', '#0d0c14', '#e8f4ff'],
  H: ['#d1344b', '#ff9aa4', '#8f1f3a', '#ff4f7b'],
  D: ['#2f6fd6', '#8fc0ff', '#1d4490', '#4fa8ff'],
  C: ['#1f8a5a', '#7ddba6', '#12583a', '#4fe08a'],
};
const HAIR = { S: '#2a1f1a', H: '#b5601f', D: '#e8c15a', C: '#6b4423' };
const PIP = {
  S: ['..k..', '.klk.', 'klkkd', 'kkkkd', '..k..', '.kkd.'],
  H: ['.k.k.', 'klkkk', 'kkkkd', '.kkd.', '..d..'],
  D: ['..k..', '.klk.', 'klkkd', '.kkd.', '..d..'],
  C: ['.klk.', '.kkk.', 'klkkk', 'kkkkd', '..k..', '.kkd.'],
};
// chiffres et lettres des index (V, D, R pour valet, dame, roi)
const GLY = {
  A: ['.##.', '#..#', '#..#', '####', '#..#', '#..#'],
  2: ['###.', '...#', '..#.', '.#..', '#...', '####'],
  3: ['###.', '...#', '.##.', '...#', '...#', '###.'],
  4: ['#..#', '#..#', '#..#', '####', '...#', '...#'],
  5: ['####', '#...', '###.', '...#', '...#', '###.'],
  6: ['.##.', '#...', '###.', '#..#', '#..#', '.##.'],
  7: ['####', '...#', '..#.', '..#.', '.#..', '.#..'],
  8: ['.##.', '#..#', '.##.', '#..#', '#..#', '.##.'],
  9: ['.##.', '#..#', '#..#', '.###', '...#', '.##.'],
  10: ['#.###', '#.#.#', '#.#.#', '#.#.#', '#.#.#', '#.###'],
  J: ['#...#', '#...#', '#...#', '.#.#.', '.#.#.', '..#..'],
  Q: ['###.', '#..#', '#..#', '#..#', '#..#', '###.'],
  K: ['###.', '#..#', '#..#', '###.', '#.#.', '#..#'],
  '+': ['...', '.#.', '###', '.#.', '...', '...'],
};
const glyph = (ch, col, scale = 1) => P.spr(GLY[ch], { '#': col }, scale);
const pip = (s, scale = 1) => P.spr(PIP[s], { k: TONE[s][0], l: TONE[s][1], d: TONE[s][2] }, scale);
function turned(src, fx, fy) {
  const [c, g] = P.mk(src.width, src.height);
  g.translate(fx ? src.width : 0, fy ? src.height : 0);
  g.scale(fx ? -1 : 1, fy ? -1 : 1);
  g.drawImage(src, 0, 0);
  return c;
}

function paper(w, h, special, seed) {
  const [c, g] = P.mk(w, h);
  const r = P.rng(seed);
  P.rect(g, 0, 0, w, h, special ? '#fff1c9' : PAPER);
  for (let i = 0; i < (w * h) / 22; i++) P.px(g, r.int(1, w - 2), r.int(1, h - 2), special ? '#f6e2a8' : '#f1e7cd');
  P.rect(g, 0, 0, w, 1, '#ffffff');
  P.rect(g, 0, 0, 1, h, '#ffffff');
  P.rect(g, 0, h - 1, w, 1, '#d9ccb0');
  P.rect(g, w - 1, 0, 1, h, '#d9ccb0');
  return [c, g];
}

// grand symbole (as, jetons, enseigne) : silhouette 15 × 16 ombrée et détourée
function bigPip(s, flat = null) {
  const [c, g] = P.mk(15, 16);
  const col = flat || TONE[s][0];
  if (s === 'H') { P.disc(g, 4, 4, 3, col); P.disc(g, 10, 4, 3, col); P.poly(g, [[1, 6], [13, 6], [7, 13]], col); P.rect(g, 1, 4, 13, 3, col); }
  if (s === 'S') { P.poly(g, [[7, 0], [13, 8], [1, 8]], col); P.disc(g, 4, 8, 3, col); P.disc(g, 10, 8, 3, col); P.rect(g, 6, 9, 3, 5, col); P.rect(g, 4, 14, 7, 1, col); P.rect(g, 5, 13, 5, 1, col); }
  if (s === 'D') P.poly(g, [[7, 0], [13, 7], [7, 15], [1, 7]], col);
  if (s === 'C') { P.disc(g, 7, 3, 3, col); P.disc(g, 3, 8, 3, col); P.disc(g, 11, 8, 3, col); P.rect(g, 6, 5, 3, 9, col); P.rect(g, 4, 14, 7, 1, col); P.rect(g, 5, 13, 5, 1, col); }
  if (flat) return c;
  // reflet en haut à gauche, ombre en bas à droite
  const d = g.getImageData(0, 0, 15, 16).data;
  const solid = (x, y) => x >= 0 && y >= 0 && x < 15 && y < 16 && d[(y * 15 + x) * 4 + 3] > 0;
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 15; x++) {
      if (!solid(x, y)) continue;
      if (!solid(x + 1, y + 1) || !solid(x + 1, y)) P.px(g, x, y, TONE[s][2]);
      else if (solid(x - 1, y - 1) && !solid(x - 2, y - 2) && x + y < 14) P.px(g, x, y, TONE[s][1]);
    }
  }
  return P.outline(c, TONE[s][2]);
}

// index d'angle : valeur + petit symbole
function corner(r, s) {
  const [c, g] = P.mk(5, 13);
  g.drawImage(glyph(r, TONE[s][0]), 0, 0);
  g.drawImage(pip(s), 0, 7);
  return c;
}

// positions des pips : [colonne, hauteur 0..1]
const L6 = [['L', 0], ['R', 0], ['L', 0.5], ['R', 0.5], ['L', 1], ['R', 1]];
const L8 = [['L', 0], ['R', 0], ['L', 1 / 3], ['R', 1 / 3], ['L', 2 / 3], ['R', 2 / 3], ['L', 1], ['R', 1]];
const SPOTS = {
  2: [['M', 0], ['M', 1]],
  3: [['M', 0], ['M', 0.5], ['M', 1]],
  4: [['L', 0], ['R', 0], ['L', 1], ['R', 1]],
  5: [['L', 0], ['R', 0], ['M', 0.5], ['L', 1], ['R', 1]],
  6: L6,
  7: [...L6, ['M', 0.25]],
  8: [...L6, ['M', 0.25], ['M', 0.75]],
  9: [...L8, ['M', 0.5]],
  10: [...L8, ['M', 1 / 6], ['M', 5 / 6]],
};
const COLX = { L: 8, M: 13, R: 18 };

// cartouche des cartes spéciales : un ruban lisible en bas de la carte
function cartouche(g, r) {
  const y = 35;
  const bg = { 8: '#2a1530', 2: '#c8324a', J: '#d9702a', A: '#1b7472' }[r];
  P.rect(g, 0, y, 31, 10, bg);
  P.rect(g, 0, y, 31, 1, INK);
  P.rect(g, 0, y + 1, 31, 1, P.shade(bg, 0.3));
  P.rect(g, 0, y + 9, 31, 1, P.shade(bg, -0.35));
  const W = '#fff8e0';
  const SH = { shadow: P.shade(bg, -0.55) };
  if (r === '8') {
    SUITS.forEach((k, i) => P.rect(g, i * 8, y + 1, i === 3 ? 7 : 8, 1, TONE[k][3]));
    [[0, 0, 'S'], [3, 0, 'H'], [0, 3, 'D'], [3, 3, 'C']].forEach(([dx, dy, k]) => P.rect(g, 2 + dx, y + 3 + dy, 2, 2, TONE[k][3]));
    P.text(g, 'JOKER', 9, y + 3, W, SH);
  }
  if (r === '2') {
    for (const x of [3, 23]) { P.rect(g, x, y + 2, 5, 6, INK); P.rect(g, x + 1, y + 3, 3, 4, W); P.px(g, x + 2, y + 4, '#c8324a'); }
    g.drawImage(glyph('+', P.shade(bg, -0.55)), 12, y + 3);
    g.drawImage(glyph('2', P.shade(bg, -0.55)), 16, y + 3);
    g.drawImage(glyph('+', W), 11, y + 2);
    g.drawImage(glyph('2', W), 15, y + 2);
  }
  if (r === 'J') {
    P.ring(g, 5, y + 5, 2, W);
    P.px(g, 4, y + 6, W); P.px(g, 5, y + 5, W); P.px(g, 6, y + 4, W);
    P.text(g, 'PASSE', 10, y + 3, W, SH);
  }
  if (r === 'A') {
    P.rect(g, 3, y + 3, 7, 1, W); P.px(g, 8, y + 2, W);
    P.rect(g, 3, y + 6, 7, 1, W); P.px(g, 4, y + 7, W);
    P.text(g, 'SENS', 13, y + 3, W, SH);
  }
}

// figure : un buste dans son cadre. Roi couronné et barbu, dame à la fleur, valet au béret à plume
function portrait(g, r, s) {
  const [ink, hi, dk] = TONE[s];
  const skin = '#f2c9a0';
  const skinD = '#d39a70';
  const hair = HAIR[s];
  const gold = '#e8b84a';
  const x0 = 7;
  const y0 = 5;
  const w = 17;
  const h = 29;
  const cx = 15;
  P.rect(g, x0 - 1, y0 - 1, w + 2, h + 2, ink);
  P.rect(g, x0, y0, w, h, '#f7e8c0');
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if ((x + y) % 4 === 0 || (x - y + 40) % 4 === 0) P.px(g, x0 + x, y0 + y, '#ecd9a6');
  P.box(g, x0, y0, w, h, GOLD);
  // épaules et habit
  for (let i = 0; i < 7; i++) {
    const hw = Math.min(7, 4 + i);
    P.rect(g, cx - hw, 26 + i, hw * 2 + 1, 1, ink);
    P.rect(g, cx + 3, 26 + i, hw - 2, 1, dk);
  }
  P.line(g, cx - 3, 26, cx, 29, gold);
  P.line(g, cx + 3, 26, cx, 29, gold);
  P.rect(g, cx - 1, 30, 3, 1, hi); P.px(g, cx, 31, hi);
  P.rect(g, cx - 1, 24, 3, 2, skinD);
  // tête
  P.rect(g, cx - 4, 14, 9, 9, skin);
  P.rect(g, cx - 3, 23, 7, 1, skin);
  P.rect(g, cx + 4, 15, 1, 8, skinD);
  P.px(g, cx - 2, 18, INK); P.px(g, cx + 2, 18, INK);
  P.rect(g, cx, 19, 1, 2, skinD);
  if (r === 'K') {
    P.rect(g, cx - 5, 14, 1, 8, hair); P.rect(g, cx + 5, 14, 1, 8, hair);
    P.rect(g, cx - 4, 21, 9, 3, hair); P.rect(g, cx - 3, 24, 7, 1, hair); P.rect(g, cx - 2, 25, 5, 1, hair);
    P.rect(g, cx - 2, 21, 5, 1, P.shade(hair, -0.3)); P.px(g, cx, 22, '#b13e53');
    P.rect(g, cx - 3, 17, 2, 1, P.shade(hair, -0.2)); P.rect(g, cx + 2, 17, 2, 1, P.shade(hair, -0.2));
    P.rect(g, cx - 5, 11, 11, 3, gold); P.rect(g, cx - 5, 13, 11, 1, '#b8862a');
    P.rect(g, cx - 5, 9, 1, 2, gold); P.px(g, cx - 3, 10, gold); P.rect(g, cx, 8, 1, 3, gold); P.px(g, cx - 1, 9, gold); P.px(g, cx + 1, 9, gold);
    P.px(g, cx + 3, 10, gold); P.rect(g, cx + 5, 9, 1, 2, gold);
    P.px(g, cx - 3, 12, '#d1344b'); P.px(g, cx, 12, '#4fa8ff'); P.px(g, cx + 3, 12, '#d1344b');
    for (let x = cx - 6; x <= cx + 6; x += 2) P.px(g, x, 27 + Math.abs(x - cx) % 2, '#fff8e0'); // hermine
    P.rect(g, 21, 13, 1, 20, gold); P.rect(g, 20, 10, 3, 3, hi); P.px(g, 21, 9, gold); P.px(g, 20, 10, '#ffffff');
  }
  if (r === 'Q') {
    P.rect(g, cx - 5, 13, 11, 2, hair); P.rect(g, cx - 6, 14, 2, 13, hair); P.rect(g, cx + 5, 14, 2, 13, hair);
    P.px(g, cx - 4, 15, hair); P.px(g, cx + 4, 15, hair); P.rect(g, cx - 3, 13, 3, 1, P.shade(hair, 0.35));
    P.rect(g, cx - 4, 12, 9, 1, gold); P.rect(g, cx - 2, 11, 5, 1, gold); P.px(g, cx, 10, gold);
    P.px(g, cx - 3, 11, '#ffffff'); P.px(g, cx + 3, 11, '#ffffff'); P.px(g, cx, 11, hi);
    P.rect(g, cx - 1, 22, 3, 1, '#c8324a'); P.px(g, cx - 3, 20, '#f0a090'); P.px(g, cx + 3, 20, '#f0a090');
    for (let x = cx - 2; x <= cx + 2; x += 2) P.px(g, x, 25, gold);
    P.rect(g, 9, 25, 1, 7, '#1f8a5a'); P.px(g, 10, 28, '#1f8a5a');
    P.rect(g, 8, 22, 3, 3, s === 'H' ? '#fff8e0' : '#ff9aa4'); P.px(g, 9, 23, '#f9c66b');
  }
  if (r === 'J') {
    P.rect(g, cx - 5, 14, 1, 8, hair); P.rect(g, cx + 5, 14, 1, 8, hair); P.rect(g, cx - 4, 14, 9, 1, hair); P.px(g, cx - 4, 15, hair);
    P.rect(g, cx - 5, 11, 11, 3, ink); P.rect(g, cx - 4, 10, 9, 1, ink); P.rect(g, cx - 5, 13, 11, 1, gold); P.rect(g, cx - 3, 11, 3, 1, hi);
    P.line(g, cx + 3, 10, cx + 6, 6, '#fff8e0'); P.px(g, cx + 5, 6, '#d9ccb0'); P.px(g, cx + 6, 8, '#d9ccb0'); P.px(g, cx + 4, 8, '#fff8e0');
    P.rect(g, cx - 1, 22, 2, 1, '#b13e53'); P.px(g, cx - 3, 20, '#f0a090'); P.px(g, cx + 3, 20, '#f0a090');
    P.rect(g, cx - 3, 26, 7, 1, '#fff8e0');
  }
}

// face d'une carte : 31 × 45 pixels dessinés
function face(r, s) {
  const special = !!SPECIAL[r];
  const [c, g] = paper(31, 45, special, 7 + RANKS.indexOf(r) * 4 + SUITS.indexOf(s));
  const idx = corner(r, s);
  g.drawImage(idx, 2, 2);
  if (!special) g.drawImage(turned(idx, true, true), 24, 30);
  if (r === 'A') {
    // as ornementé : grand symbole, couronne de perles d'or, étoile
    const big = bigPip(s);
    g.drawImage(big, 15 - Math.floor(big.width / 2), 18 - Math.floor(big.height / 2));
    for (let a = 12; a <= 168; a += 12) {
      const rad = (a * Math.PI) / 180;
      P.px(g, 15 + Math.cos(rad) * 12, 19 + Math.sin(rad) * 13, a % 24 ? GOLD : '#b8862a');
    }
    P.rect(g, 14, 4, 3, 1, GOLD); P.rect(g, 15, 3, 1, 3, GOLD);
    for (const x of [8, 22]) { P.px(g, x, 9, GOLD); P.px(g, x, 7, '#f9c66b'); }
  } else if (r === 'J' || r === 'Q' || r === 'K') {
    portrait(g, r, s);
  } else {
    const up = pip(s);
    const down = turned(up, false, true);
    const y0 = 7;
    const y1 = special ? 27 : 33;
    for (const [col, f] of SPOTS[r]) g.drawImage(f > 0.5 ? down : up, COLX[col], Math.round(y0 + f * (y1 - y0)) + (up.height === 5 && f > 0.5 ? 1 : 0));
  }
  if (special) cartouche(g, r);
  return c;
}

// petite carte (mains restantes, tuile) : 16 × 23
function smallFace(r, s) {
  const [c, g] = paper(16, 23, !!SPECIAL[r], 90 + RANKS.indexOf(r));
  const gl = glyph(r, TONE[s][0], 2);
  g.drawImage(gl, Math.round((16 - gl.width) / 2), 2);
  const p = pip(s);
  g.drawImage(p, 6, 21 - p.height - (SPECIAL[r] ? 1 : 0));
  if (r === '8') SUITS.forEach((k, i) => P.rect(g, i * 4, 21, 4, 2, TONE[k][3]));
  else if (SPECIAL[r]) P.rect(g, 0, 21, 16, 2, { 2: '#c8324a', J: '#d9702a', A: '#1b7472' }[r]);
  return c;
}

// dos : treillis cerise, médaillon sarcelle au « 8 »
function backFace(w, h) {
  const [c, g] = P.mk(w, h);
  const big = w > 20;
  P.rect(g, 0, 0, w, h, '#fff3e0');
  P.rect(g, 1, 1, w - 2, h - 2, '#c8324a');
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const a = (x + y) % 6;
      const b = (x - y + 60) % 6;
      if (a === 0 || b === 0) P.px(g, x, y, '#8f1f3a');
      else if (a === 3 && b === 3) P.px(g, x, y, '#ff9aa4');
    }
  }
  if (big) P.box(g, 3, 3, w - 6, h - 6, '#fff3e0');
  const cx = w >> 1;
  const cy = h >> 1;
  const R = big ? 7 : 4;
  P.disc(g, cx, cy, R + 1, '#fff3e0');
  P.disc(g, cx, cy, R, '#1b7472');
  P.ring(g, cx, cy, R, '#0e4a4a');
  if (big) { P.ring(g, cx, cy, R - 1, '#2a9d8f'); for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P.px(g, cx + dx * (cx - 5), cy + dy * (cy - 5), '#ffd166'); }
  g.drawImage(glyph('8', '#0e4a4a'), cx - 1, cy - 2);
  g.drawImage(glyph('8', '#fff3e0'), cx - 2, cy - 3);
  return c;
}

// jeton de casino à la couleur : pour choisir après un 8
function chip(s) {
  const [c, g] = P.mk(29, 29);
  const col = s === 'S' ? '#3a384a' : TONE[s][0];
  P.paint(g, 0, 0, 29, 29, (x, y) => {
    const dx = x - 14;
    const dy = y - 14;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d > 14.4) return null;
    if (d > 11.4) { // tranche rayée
      const seg = Math.floor(((Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2)) * 12 + 0.5) % 2;
      const base = seg ? '#fff3e0' : col;
      return dx + dy > 11 && P.bayer(x, y) < 0.6 ? P.shade(base, -0.3) : base;
    }
    if (d > 10.4) return TONE[s][2];
    if (d > 9.4) return '#e6d9b8';
    return dx + dy < -8 ? '#ffffff' : PAPER;
  });
  const big = bigPip(s);
  g.drawImage(big, 14 - (big.width >> 1), 14 - (big.height >> 1));
  return P.outline(c, INK);
}

// symbole en tube de néon, avec son halo
function neon(s) {
  const [c, g] = P.mk(23, 23);
  const n = TONE[s][3];
  P.veil(g, 0, 0, 23, 23, P.mix(n, '#150c1e', 0.55), (x, y) => {
    const d = Math.hypot(x - 11, y - 11) / 12;
    return d < 1 ? (1 - d) * 0.95 : 0;
  });
  const tube = P.outline(bigPip(s, '#150c1e'), n);
  g.drawImage(tube, 11 - (tube.width >> 1), 11 - (tube.height >> 1));
  return c;
}

// panneau routier losange (pénalité cumulée)
function roadSign() {
  const [c, g] = P.mk(25, 25);
  P.paint(g, 0, 0, 25, 25, (x, y) => {
    const d = Math.abs(x - 12) + Math.abs(y - 12);
    if (d > 12) return null;
    if (d === 12 || d === 9) return INK;
    if (d > 9) return '#ffd166';
    return y - x > 6 ? '#f0a53a' : '#ffd166';
  });
  return c;
}

const CHEVRON = ['##.....', '.##....', '..##...', '...##..', '....##.', '...##..', '..##...', '.##....', '##.....'];

// bulle « CARTE ! » : une étoile de bande dessinée
function burst() {
  const [c, g] = P.mk(36, 18);
  const pts = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const k = i % 2 ? 0.72 : 1;
    pts.push([17.5 + Math.cos(a) * 17 * k, 8.5 + Math.sin(a) * 8.4 * k]);
  }
  P.poly(g, pts, '#ffe14f');
  const d = g.getImageData(0, 0, 36, 18).data;
  P.veil(g, 0, 9, 36, 9, '#f9a03a', (x, y) => (d[(y * 36 + x) * 4 + 3] ? 0.4 : 0)); // ombre tramée du bas
  return P.outline(c, INK);
}

// skaï matelassé : losanges capitonnés, un bouton à chaque croisement
function quilt() {
  const [c, g] = P.mk(24, 24);
  P.paint(g, 0, 0, 24, 24, (x, y) => {
    const u = (x + y) % 24;
    const v = (x - y + 48) % 24;
    if (u === 0 || v === 0) return '#450d1b';
    if (u === 23 || v === 23) return '#521323';
    if (u === 1 || v === 1) return '#74223a';
    if ((u < 7 && v < 7) && P.bayer(x, y) < 0.35) return '#6c1d31';
    if ((u > 17 || v > 17) && P.bayer(x, y) < 0.3) return '#561425';
    return '#5e1727';
  });
  for (const [x, y] of [[0, 0], [12, 12]]) {
    for (const [dx, dy] of [[0, 0], [24, 0], [0, 24], [24, 24]]) {
      P.rect(g, x + dx - 1, y + dy - 1, 2, 2, '#2e0711');
      P.px(g, x + dx - 1, y + dy - 1, '#b9566c');
    }
  }
  return c;
}

// formica : mouchetis et petits « boomerangs » des années 50
function formica() {
  const c = P.tex.speckle(32, 32, '#12303f', ['#0f2835', '#17394a'], 0.14, 3);
  const g = c.getContext('2d');
  for (const [x, y, col] of [[4, 6, '#1d4a5c'], [20, 12, '#1d4a5c'], [10, 24, '#1d4a5c'], [26, 27, '#3d2338']]) {
    P.line(g, x, y, x + 2, y + 2, col);
    P.line(g, x + 2, y + 2, x + 5, y + 1, col);
  }
  for (const [x, y] of [[14, 4], [28, 18], [3, 17]]) { P.px(g, x, y, '#2a6470'); P.px(g, x - 1, y, '#1d4a5c'); P.px(g, x + 1, y, '#1d4a5c'); P.px(g, x, y - 1, '#1d4a5c'); P.px(g, x, y + 1, '#1d4a5c'); }
  return c;
}

// nappe à carreaux (vichy sarcelle)
function gingham() {
  const [c, g] = P.mk(12, 12);
  const cols = ['#22807a', '#1b6a68', '#135250'];
  for (let y = 0; y < 12; y++) {
    for (let x = 0; x < 12; x++) {
      const k = (x < 6 ? 1 : 0) + (y < 6 ? 1 : 0);
      P.px(g, x, y, k === 1 && (x + y) % 2 ? '#1f7572' : cols[k]);
    }
  }
  return c;
}

defineTheme('huit', (t) => {
  const css = [];
  for (const s of SUITS) {
    for (const r of RANKS) {
      css.push(`.h8c[data-c="${r}${s}"]{background-image:${t.img(face(r, s), 2)}}`);
      css.push(`.h8c.small[data-c="${r}${s}"]{background-image:${t.img(smallFace(r, s), 2)}}`);
    }
    css.push(`.h8-chip[data-pick="${s}"]{background-image:${t.img(chip(s), 2)}}`);
    css.push(`.h8-suit[data-s="${s}"] i{background-image:${t.img(neon(s), 3)}}`);
    css.push(`.h8-suit[data-s="${s}"]{--h8-neon:${TONE[s][3]}}`);
  }
  css.push(`[data-theme="huit"] .card.back{background-image:${t.img(backFace(31, 45), 2)}}`);
  css.push(`[data-theme="huit"] .card.back.small{background-image:${t.img(backFace(16, 23), 2)}}`);
  const chrome = (stud) => t.frame(['#150c1e', ['#f4fbff', '#8fa8c2'], ['#c8d8e4', '#4a5d7a'], ['#8fa8c2', '#c8d8e4'], '#150c1e'], { round: 2, stud });
  const zig = P.spr(['######', '.####.', '..##..'], { '#': PAPER });
  return {
    // chrome riveté
    frame: chrome('#f4fbff'),
    frame2: t.frame(['#150c1e', ['#c8d8e4', '#4a5d7a'], '#150c1e'], { round: 1 }),
    // tube de néon (tour actif, vainqueur) : même épaisseur que frame2
    frame3: t.frame(['#150c1e', ['#fff3d4', '#ffd166'], ['#ff4f7b', '#d9456b']], { round: 1 }),
    // chant de table en aluminium strié
    'felt-frame': t.frame(['#150c1e', '#f4fbff', '#8fa8c2', '#c8d8e4', '#4a5d7a', '#150c1e'], { round: 1 }),
    tex: quilt(),
    tex2: formica(),
    felt: gingham(),
    vars: {
      '--h8-sign': t.img(roadSign(), 2),
      '--h8-burst': t.img(burst(), 2),
      '--h8-chev': t.img(P.spr(CHEVRON, { '#': '#7dffb0' }), 2),
      '--h8-chev-rev': t.img(P.spr(CHEVRON, { '#': '#ff9a4f' }), 2),
      '--h8-zig': t.img(zig, 3),
    },
    css: css.join('\n'),
  };
});

// ---------------------------------------------------------------------------
// Pièces
// ---------------------------------------------------------------------------
const cardName = (id) => {
  const r = rankOf(id);
  return `${RANK_NAMES[r] || r} DE ${SUIT_NAMES[suitOf(id)]}${SPECIAL[r] ? ` · ${SPECIAL_HINT[r]}` : ''}`;
};

// Carte à jouer : id "10H0" (valeur + couleur + n° de paquet). L'image vient du thème (data-c).
function playingCard(id, { playable = false, dim = false, enter = false, small = false, big = false, tag = 'div', delay = 0 } = {}) {
  const r = rankOf(id);
  const name = cardName(id);
  return `<${tag} class="${cls(['card', 'h8c', playable && 'playable', dim && 'dim', enter && 'enter', small && 'small', big && 'big', SPECIAL[r] && 'special'])}"
    data-card="${id}" data-c="${r}${suitOf(id)}" ${tag === 'button' ? 'type="button"' : 'role="img"'} title="${name}" aria-label="${name}" ${delay ? `style="animation-delay:${delay}ms"` : ''}></${tag}>`;
}
const back = ({ small = false, label = '', style = '' } = {}) => `<div class="${cls(['card', 'back', small && 'small'])}" ${style ? `style="${style}"` : ''}>${label ? `<span>${label}</span>` : ''}</div>`;

// ---------------------------------------------------------------------------
// État local
// ---------------------------------------------------------------------------
let pendingEight = null; // un 8 cliqué : on attend la couleur
let lastTurnKey = null;
let lastTop = null;
let lastHand = null; // cartes en main au rendu précédent (les nouvelles arrivent en volant)
let lastManche = null;
let lastCounts = new Map(); // pid -> nombre de cartes au rendu précédent

function seat(p, v, c) {
  const mine = p.id === c.me;
  const n = Math.min(p.count, 12);
  const stepDeg = n > 1 ? Math.min(5, 30 / (n - 1)) : 0;
  const fan = Array.from({ length: n }, (_, k) => back({ small: true, style: `--r:${((k - (n - 1) / 2) * stepDeg).toFixed(1)}deg` })).join('');
  const canDenounce = c.seated && !mine && p.count === 1 && !p.announced && v.phase === 'play';
  const before = lastCounts.get(p.id);
  const moved = before == null || before === p.count ? '' : p.count > before ? 'h8-up' : 'h8-down';
  return `<div class="seat h8-seat ${v.turn === p.id ? 'turn' : ''} ${mine ? 'mine' : ''}" data-pid="${p.id}">
    <div class="seat-head">${c.chip(p.id)}</div>
    <div class="seat-stats"><span>CARTES <b class="h8-count ${moved}">${p.count}</b></span><span>POINTS <b>${p.score}</b></span></div>
    ${mine ? '' : `<div class="seat-cards fan h8-fan" style="--step:${n > 1 ? Math.min(14, Math.floor(72 / (n - 1))) : 14}px">${fan}${p.count > 12 ? `<span class="more">+${p.count - 12}</span>` : ''}</div>`}
    ${p.announced && p.count === 1 ? '<div class="h8-shout" title="Il a annoncé sa dernière carte">CARTE !</div>' : ''}
    ${canDenounce ? `<button class="btn btn-small btn-red h8-denounce" type="button" data-denounce="${p.id}">IL N’A PAS DIT CARTE !</button>` : ''}
  </div>`;
}

function status(v, c) {
  if (v.phase === 'score') return `${c.name(v.winnerOfManche)} A VIDÉ SA MAIN !`;
  if (v.phase !== 'play') return '';
  const mine = v.turn === c.me;
  if (mine && v.drawn) return v.playable.includes(v.drawn) ? 'LA CARTE PIOCHÉE PASSE : POSE-LA OU PASSE' : 'LA CARTE PIOCHÉE NE PASSE PAS : PASSE';
  if (mine && v.penalty) return `POSE UN 2 OU PIOCHE ${v.penalty} !`;
  if (mine) return 'À TOI DE JOUER';
  return `${c.name(v.turn)} JOUE...${v.penalty ? ` (+${v.penalty} EN ATTENTE)` : ''}`;
}

function render(root, c) {
  const v = c.view;
  const meP = v.players.find((p) => p.id === c.me);
  const i = v.players.findIndex((p) => p.id === c.me);
  const others = i < 0 ? v.players : [...v.players.slice(i + 1), ...v.players.slice(0, i)];
  const myTurn = v.turn === c.me && v.phase === 'play';
  if (!myTurn) pendingEight = null;
  const playable = new Set(v.playable);
  const topChanged = lastTop !== null && v.top !== lastTop;
  lastTop = v.top;
  // le décor suit la partie : sens de circulation, horizon qui rougeoie avec les +2
  c.scene.param('dir', v.dir === 1 ? 1 : 0);
  c.scene.param('heat', Math.min(1, v.penalty / 8));

  let controls = '';
  if (pendingEight) {
    controls = `<div class="h8-picker" role="group" aria-label="Nouvelle couleur">
      <span class="h8-picker-title">TON 8 CHANGE LA COULEUR. LAQUELLE DEMANDES-TU ?</span>
      <div class="h8-chips">${SUITS.map((s) => `<button class="h8-chip" type="button" data-pick="${s}" title="${SUIT_NAMES[s]}" aria-label="${SUIT_NAMES[s]}"><span>${SUIT_NAMES[s]}</span></button>`).join('')}</div>
      <button class="btn btn-small btn-dark" type="button" data-cancel>ANNULER</button></div>`;
  } else if (v.phase === 'score' || v.phase === 'over') {
    controls = `<div class="h8-bill">
      <div class="h8-bill-head">L’ADDITION<small>MANCHE ${v.manche} · LES CARTES RESTÉES EN MAIN SE PAIENT</small></div>
      <table class="results"><thead><tr><th></th><th>RESTE</th><th>MANCHE</th><th>TOTAL</th></tr></thead><tbody>
      ${[...v.results].sort((a, b) => a.score - b.score).map((r) => `<tr class="${r.points ? 'lost' : 'ok'} ${r.pid === v.winnerOfManche ? 'h8-winner' : ''}" data-pid="${r.pid}"><td class="r-name">${c.chip(r.pid, { you: false })}</td>
        <td><div class="mini-hand">${r.hand.map((h) => playingCard(h, { small: true })).join('') || '<span class="h8-empty">MAIN VIDE !</span>'}</div></td><td>+${r.points}</td><td class="h8-total">${r.score}</td></tr>`).join('')}
      </tbody></table>
      <p class="h8-bill-foot">LA PARTIE S’ARRÊTE À ${v.limit} POINTS. LE PLUS PETIT SCORE GAGNE.</p>
    </div>
    ${c.seated && v.phase === 'score' ? '<button class="btn btn-big btn-green" type="button" data-next>MANCHE SUIVANTE</button>' : ''}`;
  } else if (meP && v.phase === 'play') {
    const canAnnounce = !meP.announced && (meP.count === 1 || (meP.count === 2 && myTurn));
    controls = `<div class="actions-row">
      ${myTurn && !v.drawn ? `<button class="btn ${v.penalty ? 'btn-red' : 'btn-blue'}" type="button" data-draw>${v.penalty ? `PIOCHER ${v.penalty}` : 'PIOCHER'}</button>` : ''}
      ${myTurn && v.drawn ? '<button class="btn btn-dark" type="button" data-pass>PASSER</button>' : ''}
      ${canAnnounce ? '<button class="btn btn-yellow h8-shout-btn" type="button" data-announce>CARTE !</button>' : ''}
    </div>`;
  }

  // main : distribution carte par carte en début de manche, puis seules les cartes piochées arrivent
  const fresh = lastManche !== null && lastManche !== v.manche;
  const hand = (v.hand || []).map((h, k) => playingCard(h, {
    tag: 'button', playable: playable.has(h) && !pendingEight, dim: myTurn && !playable.has(h),
    enter: fresh || (lastHand !== null && !lastHand.has(h)), delay: fresh ? k * 70 : 0,
  })).join('');
  lastHand = v.hand ? new Set(v.hand) : null;
  lastManche = v.manche;

  const forced = rankOf(v.top) === '8';
  const canDraw = myTurn && !v.drawn;
  root.innerHTML = `
    <div class="g-head h8-head">
      <span class="round-label">MANCHE ${v.manche}</span>
      <span class="muted tiny">FIN À ${v.limit} PTS</span>
    </div>
    <div class="seats h8-seats">${others.map((p) => seat(p, v, c)).join('')}</div>
    <div class="felt h8-felt">
      <div class="h8-stock">
        <button class="pile h8-pile ${canDraw ? 'can' : ''}" type="button" data-draw ${canDraw ? '' : 'disabled'} title="Pioche : ${v.deckCount} carte${v.deckCount > 1 ? 's' : ''}">
          ${v.deckCount ? back({ label: String(v.deckCount) }) : '<div class="card empty"></div>'}
        </button>
        ${v.penalty ? `<div class="h8-penalty" title="Pénalité cumulée : le prochain qui ne pose pas de 2 pioche ${v.penalty} cartes"><b>+${v.penalty}</b></div>` : ''}
      </div>
      <div class="h8-discard" title="Défausse">${playingCard(v.top, { enter: topChanged, big: true })}</div>
      <div class="h8-info">
        <div class="h8-suit ${forced ? 'forced' : ''}" data-s="${v.suit}" title="Couleur demandée">
          <small>${forced ? 'LE 8 DEMANDE' : 'COULEUR'}</small><i></i><span>${SUIT_NAMES[v.suit]}</span>
        </div>
        <div class="h8-dir ${v.dir === 1 ? '' : 'rev'}" title="Sens du jeu${v.dir === 1 ? '' : ' (inversé)'}">
          <span>SENS</span><span class="h8-arrows"><i></i><i></i><i></i></span>
        </div>
      </div>
    </div>
    <div class="status ${myTurn ? 'my-turn' : ''}">${status(v, c)}</div>
    ${controls}
    ${meP ? `<div class="my-zone">${seat(meP, v, c)}
      <div class="hand h8-hand">${hand}</div>
    </div>` : '<p class="muted tiny center">TU REGARDES CETTE PARTIE.</p>'}
  `;
  lastCounts = new Map(v.players.map((p) => [p.id, p.count]));

  for (const b of $$('.h8-hand button.card.playable', root)) {
    b.addEventListener('click', () => {
      const id = b.dataset.card;
      if (rankOf(id) === '8') { pendingEight = id; c.sfx.click(); render(root, c); return; }
      c.act({ type: 'play', card: id });
    });
  }
  for (const b of $$('[data-pick]', root)) {
    b.addEventListener('click', () => { const id = pendingEight; pendingEight = null; c.act({ type: 'play', card: id, suit: b.dataset.pick }); });
  }
  $('[data-cancel]', root)?.addEventListener('click', () => { pendingEight = null; render(root, c); });
  for (const b of $$('[data-draw]', root)) b.addEventListener('click', () => c.act({ type: 'draw' }));
  $('[data-pass]', root)?.addEventListener('click', () => c.act({ type: 'pass' }));
  $('[data-announce]', root)?.addEventListener('click', () => c.act({ type: 'announce' }));
  for (const b of $$('[data-denounce]', root)) b.addEventListener('click', () => c.act({ type: 'denounce', target: b.dataset.denounce }));
  $('[data-next]', root)?.addEventListener('click', () => c.act({ type: 'next' }));

  const key = `${v.manche}:${v.turn}:${v.top}:${v.hasDrawn}`;
  if (myTurn && key !== lastTurnKey) c.sfx.turn();
  lastTurnKey = key;
}

// ---------------------------------------------------------------------------
// Effets
// ---------------------------------------------------------------------------
const DUST = ['#fff3d4', '#d9ccb0', '#8fa8c2'];
const seatOf = (pid, c) => (pid === c.me ? $('.my-zone .h8-hand') || $('.my-zone .h8-seat') : $(`.h8-seat[data-pid="${pid}"]`));
// les effets visent l'écran d'après : les événements arrivent juste avant le nouvel état
const soon = (fn, ms = 70) => setTimeout(fn, ms);

function onEvents(list, by, c) {
  for (const e of list) {
    if (e.type === 'play') {
      const r = rankOf(e.card);
      const tone = TONE[e.suit];
      c.sfx.card();
      soon(() => {
        const pile = $('.h8-discard .h8c');
        const land = () => { // la carte claque sur la table : un nuage de poussière
          c.sfx.thud();
          c.fx.burstOn(pile, { count: 12, speed: 1.3, colors: DUST, shape: 'smoke', gravity: -0.01, life: 26 });
        };
        if (e.pid !== c.me) c.fx.fly(seatOf(e.pid, c), pile, { html: playingCard(e.card), ms: 260, scale: 1.3, onDone: land });
        else land();
      });
      if (r === '8') {
        c.toast(`${c.name(e.pid)} JOUE UN 8 : ${SUIT_NAMES[e.suit]} !`);
        c.sfx.sparkle();
        c.scene.pulse('eight', { suit: e.suit }); // l'enseigne du diner s'embrase de la couleur choisie
        soon(() => {
          const sign = $('.h8-suit');
          c.fx.burstOn(sign, { count: 34, speed: 2.6, colors: [tone[3], tone[1], '#ffffff'], shape: 'star' });
          c.fx.ringOn(sign, { color: tone[3], r: 26, width: 2 });
          c.fx.flash(tone[3], 220);
        }, 200);
      }
      if (r === '2') {
        c.sfx.zap();
        c.scene.pulse('plus2');
        c.fx.shake(1, 220);
        soon(() => {
          const sign = $('.h8-penalty');
          c.fx.burstOn(sign, { count: 22, speed: 2.4, colors: ['#ff4f7b', '#ffd166', '#c8324a'], shape: 'spark' });
          c.fx.ringOn(sign, { color: '#ff4f7b', r: 18 });
        }, 160);
      }
    }
    if (e.type === 'skip') {
      c.toast(`${c.name(e.pid)} PASSE SON TOUR`);
      c.sfx.whoosh();
      soon(() => {
        const s = seatOf(e.pid, c);
        c.fx.floatText(s, 'PASSE !', { color: '#ff9a4f', size: 14 });
        c.fx.burstOn(s, { count: 14, speed: 1.4, colors: ['#d9702a', '#8fa8c2', '#fff3d4'], shape: 'smoke', gravity: -0.02 });
      });
    }
    if (e.type === 'reverse') {
      c.toast('CHANGEMENT DE SENS !');
      c.sfx.whoosh();
      c.scene.pulse('reverse'); // sur la nationale, tout le monde fait demi-tour
      soon(() => {
        const arrow = $('.h8-dir');
        c.fx.ringOn(arrow, { color: '#7dffb0', r: 22, width: 2 });
        c.fx.burstOn(arrow, { count: 18, speed: 2, colors: ['#7dffb0', '#ff9a4f', '#ffffff'], shape: 'spark' });
      });
    }
    if (e.type === 'draw') {
      c.sfx.draw(e.count);
      soon(() => { // les cartes volent du talon vers la main
        const to = seatOf(e.pid, c);
        for (let k = 0; k < Math.min(e.count, 6); k++) setTimeout(() => c.fx.fly($('.h8-pile'), to, { html: back({ small: e.pid !== c.me }), ms: 300, scale: 0.9 }), k * 90);
      }, 30);
      if (e.penalty) {
        c.toast(`${c.name(e.pid)} PIOCHE ${e.count}`);
        c.scene.pulse('penalty', { count: e.count }); // un camion chargé de cartes déboule
        c.sfx.thud();
        soon(() => c.fx.floatText(seatOf(e.pid, c), `+${e.count}`, { color: '#ff6a4f', size: 20 }), 320);
        if (e.pid === c.me) { c.sfx.bad(); c.fx.shake(2, 320); c.fx.flash('#c8324a', 260); }
      }
    }
    if (e.type === 'announce') {
      c.sfx.alert();
      c.toast(`${c.name(e.pid)} : CARTE !`);
      c.scene.pulse('shout');
      soon(() => {
        const s = $(`.h8-seat[data-pid="${e.pid}"] .h8-shout`) || seatOf(e.pid, c);
        c.fx.burstOn(s, { count: 24, speed: 2, colors: ['#ffe14f', '#fff3d4', '#ff4f7b'], shape: 'star' });
        c.fx.ringOn(s, { color: '#ffe14f', r: 20 });
      });
    }
    if (e.type === 'denounce') {
      c.toast(`${c.name(e.pid)} DÉNONCE ${c.name(e.target)} : +2 !`, 3000);
      c.sfx.zap();
      c.fx.flash('#f4fbff', 260); // pris sur le fait
      c.scene.pulse('denounce'); // la patrouille passe, gyrophare allumé
      soon(() => {
        const s = seatOf(e.target, c);
        c.fx.floatText(s, '+2', { color: '#ff6a4f', size: 20 });
        c.fx.ringOn(s, { color: '#4fa8ff', r: 26, width: 2 });
        for (let k = 0; k < 2; k++) setTimeout(() => c.fx.fly($('.h8-pile'), s, { html: back({ small: e.target !== c.me }), ms: 300, scale: 0.9 }), k * 90);
      });
      if (e.target === c.me) { c.sfx.bad(); c.fx.shake(3, 350); } else c.sfx.draw(2);
    }
    if (e.type === 'mancheEnd') {
      c.scene.pulse('round');
      if (e.pid === c.me) { c.sfx.good(); c.fx.rain('confetti', 1400); } else c.sfx.bad();
      soon(() => c.fx.burstOn($(`.h8-bill tr[data-pid="${e.pid}"]`) || $('.h8-bill'), { count: 30, speed: 2.4, colors: ['#ffd166', '#fff3d4', '#f9a03a'], shape: 'coin' }), 160);
    }
    if (e.type === 'over') {
      c.fx.rain('coins', 1500);
      soon(() => c.fx.burstOn($('.h8-bill'), { count: 36, speed: 2.6, colors: ['#ffd166', '#fff3d4'], shape: 'coin' }), 200);
    }
    if (e.type === 'manche') { c.toast(`MANCHE ${e.manche} !`); c.sfx.draw(5); }
  }
}

function reset() {
  pendingEight = null;
  lastTurnKey = null;
  lastTop = null;
  lastHand = null;
  lastManche = null;
  lastCounts = new Map();
}

const tile = () => playingCard('8H0', { small: true }) + playingCard('2S0', { small: true }) + playingCard('JD0', { small: true });

export default { render, onEvents, reset, tile };
