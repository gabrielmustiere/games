/* PIXEL TABLE — interface de MUTINERIE (rôles cachés à bord d'un trois-mâts).
   Thème : pont et cabine du capitaine — bois de pont, cordages, laiton ; carte au trésor pour les expéditions,
   coffres (réussites) et barils de poudre (sabotages), mèche qui brûle à chaque refus, jetons de vote,
   cartes d'expédition et ordres de mission sur parchemin. Tout est dessiné par le code (defineTheme). */
import { $, $$, esc } from './core.js';
import { defineTheme } from './theme.js';
import * as P from './pix.js';

// ---------------------------------------------------------------------------
// Illustrations (pixel art généré)
// ---------------------------------------------------------------------------
const K = '#0b0d18'; // contour
const SEPIA = '#3a2014'; // encre des cartes marines
const BRASS = ['#8a5a1e', '#c98f4e', '#ffcd75', '#fff3c8'];

const ANCHOR = ['..kkk..', '..k.k..', '..kkk..', 'kkkkkkk', '...k...', 'k..k..k', 'kk.k.kk', '.kkkkk.'];
const SKULL = ['..wwwww..', '.wwwwwww.', 'wwwwwwwww', 'wkkwwwkkw', 'wkkwwwkkw', 'wwwwkwwww', '.wwwwwww.', '..wkwkw..', '..wwwww..'];
const TRICORNE = [
  '.....kkkkkk.....',
  '...kkhhhhhhkk...',
  '.kkhhhhhlhhhhkk.',
  'kyhhhhhhhhhhhhyk',
  'kyyhhhhhhhhhhyyk',
  '.kyyyyyyyyyyyyk.',
  '..kkkkkkkkkkkk..',
];
const SHIP_MARK = [
  '......r......',
  '......k......',
  '....wwkww....',
  '...wwwkwww...',
  '..wwwwkwwww..',
  '......k......',
  'kbbbbbbbbbbbk',
  '.kbybbybbybk.',
  '..kkkkkkkkk..',
];

// tonneau de poudre : intact (mèche), allumé, ou éclaté et en flammes
function keg({ blown = false, lit = false } = {}) {
  const w = 14;
  const h = 18;
  const [c, g] = P.mk(w, h);
  const cx = (w - 1) / 2;
  const top = 3;
  const span = (y) => {
    const f = (y - top) / (h - 1 - top);
    const hw = (w / 2 - 0.5) * (0.8 + 0.2 * Math.sin(Math.PI * f));
    return [Math.round(cx - hw), Math.round(cx + hw)];
  };
  for (let y = top; y < h; y++) {
    const [xa, xb] = span(y);
    for (let x = xa; x <= xb; x++) {
      const fx = (x - xa) / Math.max(1, xb - xa);
      let col = fx < 0.22 ? '#b97a3c' : fx > 0.74 ? '#5a3520' : '#8a5228';
      if ((x - xa) % 3 === 2 && fx > 0.1 && fx < 0.9) col = '#6b3d1e';
      P.px(g, x, y, col);
    }
  }
  P.rect(g, 3, top - 1, w - 6, 1, '#c98f4e');
  P.rect(g, 2, top, w - 4, 1, '#e0a860');
  for (const y of [top + 2, top + 5, h - 6, h - 3]) {
    const [xa, xb] = span(y);
    P.rect(g, xa, y, xb - xa + 1, 1, '#3a3f4a');
    P.px(g, xa + 1, y, '#8a90a0');
  }
  // étiquette : tête de mort de la poudre
  P.rect(g, 5, 10, 4, 3, '#e8dcc0');
  P.px(g, 6, 11, '#1e120b');
  P.px(g, 8, 11, '#1e120b');
  if (!blown) {
    P.px(g, 7, 1, '#d8c49a');
    P.px(g, 8, 0, lit ? '#ffe9a8' : '#d8c49a');
    if (lit) P.px(g, 9, 0, '#ef9d3a');
  } else {
    // le haut a sauté : bord déchiqueté, bois noirci, flammes
    for (let x = 0; x < w; x++) {
      const cut = 6 + Math.round(P.hash(x, 3, 9) * 3);
      g.clearRect(x, 0, 1, cut);
      for (let y = cut; y < cut + 3; y++) if (P.hash(x, y, 4) < 0.8) { g.fillStyle = y === cut ? '#1e120b' : '#3a2418'; if (g.getImageData(x, y, 1, 1).data[3]) g.fillRect(x, y, 1, 1); }
    }
    for (const [x, y, col] of [[4, 5, '#ef9d3a'], [5, 4, '#ffcd75'], [6, 2, '#ef9d3a'], [7, 3, '#ffe9a8'], [7, 5, '#ffcd75'], [8, 4, '#ef9d3a'],
      [9, 5, '#b13e53'], [6, 5, '#ffcd75'], [10, 4, '#ef9d3a'], [3, 6, '#b13e53'], [8, 1, '#ef9d3a']]) P.px(g, x, y, col);
    P.line(g, 9, 9, 7, 14, '#1e120b');
  }
  return P.outline(c, K);
}

// coffre au trésor : fermé, ou ouvert et plein d'or
function chest(open) {
  const [c, g] = P.mk(16, 14);
  P.rect(g, 1, 7, 14, 7, '#7a4a24');
  P.rect(g, 1, 7, 14, 1, '#9a6232');
  P.rect(g, 1, 10, 14, 1, '#5a3520');
  P.rect(g, 14, 7, 1, 7, '#5a3520');
  for (const x of [3, 12]) P.rect(g, x, 7, 1, 7, '#c98f4e');
  if (open) {
    P.rect(g, 1, 1, 14, 4, '#5a3520');
    P.rect(g, 2, 2, 12, 2, '#3a2014');
    P.rect(g, 1, 1, 14, 1, '#9a6232');
    for (const x of [3, 12]) P.rect(g, x, 1, 1, 4, '#c98f4e');
    P.rect(g, 1, 5, 14, 2, '#ffcd75');
    P.rect(g, 3, 4, 10, 1, '#ffcd75');
    P.rect(g, 5, 3, 5, 1, '#ffcd75');
    for (const [x, y] of [[2, 6], [7, 6], [13, 6], [5, 5]]) P.px(g, x, y, '#c98f4e');
    for (const [x, y] of [[4, 5], [8, 4], [12, 5], [6, 3]]) P.px(g, x, y, '#fff3c8');
    P.px(g, 10, 4, '#b13e53');
    P.px(g, 11, 5, '#73eff7');
  } else {
    P.rect(g, 2, 3, 12, 4, '#9a6232');
    P.rect(g, 1, 4, 14, 3, '#9a6232');
    P.rect(g, 2, 3, 12, 1, '#b97a3c');
    P.rect(g, 1, 6, 14, 1, '#5a3520');
    for (const x of [3, 12]) P.rect(g, x, 3, 1, 4, '#c98f4e');
  }
  P.rect(g, 7, open ? 8 : 6, 2, 2, '#ffcd75');
  P.px(g, 7, open ? 9 : 7, '#3a2014');
  return P.outline(c, K);
}

function tinyPalm(g, x, y, k = 1) {
  P.line(g, x, y, x + 1, y - 4 * k, '#7a4a24');
  const tx = x + 1;
  const ty = y - 4 * k;
  for (const [dx, dy] of [[-3, 1], [3, 1], [-2, -1], [2, -1], [0, -2]]) P.line(g, tx, ty, tx + dx * k, ty + dy * k, '#3a6a2a');
  P.px(g, tx - 1, ty, '#6a9a3a');
  P.px(g, tx + 1, ty - 1, '#6a9a3a');
}

// île dessinée à l'encre sur la carte, une différente par expédition
function island(q) {
  const w = 36;
  const h = 28;
  const [c, g] = P.mk(w, h);
  const cx = 18;
  const cy = 15;
  const rx = 13 - (q % 2) * 2;
  const ry = 8 + (q % 3 === 1 ? 1 : 0);
  const inside = (x, y, k = 1) => {
    const dx = (x - cx) / (rx * k);
    const dy = (y - cy) / (ry * k);
    return dx * dx + dy * dy < 1 + (P.noise2(x * 0.28, y * 0.28, q * 7 + 5) - 0.5) * 1.1;
  };
  P.paint(g, 0, 0, w, h, (x, y) => {
    if (inside(x, y)) {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
      if (d < 0.5) return (x - cx) + (y - cy) < -3 ? '#8aa84a' : P.bayer(x, y) < 0.3 ? '#4a6a2a' : '#6a8a3a';
      return y > cy + 2 && P.bayer(x, y) < 0.4 ? '#d0a45e' : '#e8c47a';
    }
    if (inside(x, y, 1.28) && P.bayer(x, y) < 0.45) return '#8fb8a8';
    return null;
  });
  // trait de côte à l'encre
  const land = (x, y) => x >= 0 && y >= 0 && x < w && y < h && inside(x, y);
  g.fillStyle = SEPIA;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (land(x, y)) continue;
      if (land(x - 1, y) || land(x + 1, y) || land(x, y - 1) || land(x, y + 1)) g.fillRect(x, y, 1, 1);
    }
  }
  // relief propre à chaque île
  if (q === 0) { tinyPalm(g, cx + 1, cy + 1); tinyPalm(g, cx - 5, cy + 3); }
  if (q === 1) {
    P.poly(g, [[cx - 6, cy + 2], [cx - 1, cy - 7], [cx + 4, cy + 2]], '#8a7a6a');
    P.poly(g, [[cx - 1, cy - 7], [cx + 4, cy + 2], [cx, cy + 2]], '#6a5a4a');
    P.rect(g, cx - 2, cy - 7, 3, 1, '#b13e53');
    P.px(g, cx - 1, cy - 9, '#8a8a96'); P.px(g, cx, cy - 10, '#b8b8c4');
    tinyPalm(g, cx + 7, cy + 3);
  }
  if (q === 2) {
    tinyPalm(g, cx - 4, cy + 1); tinyPalm(g, cx + 4, cy + 2);
    P.rect(g, cx - 1, cy + 1, 4, 3, '#9a6232'); P.poly(g, [[cx - 2, cy + 1], [cx + 1, cy - 2], [cx + 4, cy + 1]], '#c9a46a'); P.px(g, cx + 1, cy + 3, SEPIA);
  }
  if (q === 3) {
    // rocher en tête de mort
    P.ellipse(g, cx, cy - 1, 5, 4, '#8a8a8a');
    P.rect(g, cx - 3, cy + 2, 7, 2, '#8a8a8a');
    P.rect(g, cx - 3, cy - 1, 2, 2, '#2a2a2a'); P.rect(g, cx + 2, cy - 1, 2, 2, '#2a2a2a');
    P.px(g, cx, cy + 1, '#2a2a2a');
    P.rect(g, cx - 4, cy - 5, 3, 1, '#b8b8b8');
    tinyPalm(g, cx + 8, cy + 3);
  }
  if (q === 4) {
    tinyPalm(g, cx - 6, cy + 1);
    // la croix du trésor
    P.line(g, cx + 1, cy - 2, cx + 5, cy + 2, '#b13e53', 2);
    P.line(g, cx + 5, cy - 2, cx + 1, cy + 2, '#b13e53', 2);
  }
  // vaguelettes autour
  for (const [x, y] of [[2, 3], [29, 5], [4, 23], [30, 22]]) { P.px(g, x, y, '#8a6a40'); P.px(g, x + 1, y - 1, '#8a6a40'); P.px(g, x + 2, y, '#8a6a40'); }
  return c;
}

function compass(R = 10) {
  const s = R * 2 + 1;
  const [c, g] = P.mk(s, s);
  const m = R;
  P.ring(g, m, m, R, '#8a6a3a');
  P.ring(g, m, m, R - 2, '#c9a46a');
  for (let a = 0; a < 8; a++) {
    const ang = (a * Math.PI) / 4 - Math.PI / 2;
    const len = a % 2 ? R * 0.55 : R - 1;
    const tip = [m + Math.cos(ang) * len, m + Math.sin(ang) * len];
    const side = (k) => [m + Math.cos(ang + k * Math.PI / 2) * 2, m + Math.sin(ang + k * Math.PI / 2) * 2];
    P.poly(g, [tip, side(1), [m, m]], a === 0 ? '#b13e53' : a % 2 ? '#2e7a4a' : SEPIA);
    P.poly(g, [tip, side(-1), [m, m]], a === 0 ? '#e05a6a' : a % 2 ? '#5aa86a' : '#a07a42');
  }
  P.px(g, m, m, '#ffcd75');
  return c;
}

// carte d'expédition : RÉUSSITE (rose des vents) ou SABOTAGE (baril allumé) ; ruban vide en bas pour le texte
function missionCard(ok) {
  const w = 40;
  const h = 52;
  const [c, g] = P.mk(w, h);
  g.drawImage(P.tex.blotch(w, h, { colors: ok ? ['#f0dcaa', '#dcc08a', '#fbeccc'] : ['#6a2430', '#561c26', '#7e2e3a'], seed: ok ? 3 : 8, scale: 0.15, amount: 0.7 }), 0, 0);
  P.box(g, 0, 0, w, h, K);
  P.box(g, 1, 1, w - 2, h - 2, ok ? '#c9a46a' : '#c98f4e');
  P.box(g, 3, 3, w - 6, h - 6, ok ? '#a07a42' : '#3a0e16');
  for (const [x, y] of [[3, 3], [w - 5, 3], [3, h - 5], [w - 5, h - 5]]) { P.rect(g, x, y, 2, 2, '#c98f4e'); P.px(g, x, y, '#ffe9a8'); }
  if (ok) g.drawImage(compass(11), 20 - 11, 21 - 11);
  else {
    const k = keg({ lit: true });
    g.drawImage(k, 20 - (k.width >> 1), 13);
    for (const [x, y, col] of [[25, 10, '#ffe9a8'], [27, 8, '#ef9d3a'], [23, 7, '#ffcd75'], [28, 12, '#ffcd75'], [12, 12, '#ef9d3a'], [10, 16, '#ffcd75'], [29, 17, '#b13e53']]) P.px(g, x, y, col);
  }
  const rib = ok ? ['#2e7a4a', '#1c5032', '#5aa86a'] : ['#1e120b', '#0b0705', '#3a2418'];
  P.poly(g, [[2, 39], [6, 39], [6, 47], [2, 47], [4, 43]], rib[1]);
  P.poly(g, [[w - 3, 39], [w - 7, 39], [w - 7, 47], [w - 3, 47], [w - 5, 43]], rib[1]);
  P.rect(g, 5, 38, w - 10, 9, rib[0]);
  P.rect(g, 5, 38, w - 10, 1, rib[2]);
  P.rect(g, 5, 46, w - 10, 1, rib[1]);
  return c;
}

function smallCard(ok) {
  const [c, g] = P.mk(16, 21);
  P.rect(g, 0, 0, 16, 21, ok ? '#f0dcaa' : '#6a2430');
  P.veil(g, 1, 1, 14, 19, ok ? '#dcc08a' : '#561c26', (x, y) => (P.noise2(x * 0.4, y * 0.4, ok ? 2 : 6) > 0.55 ? 0.6 : 0));
  P.box(g, 0, 0, 16, 21, ok ? '#a07a42' : '#c98f4e');
  if (ok) {
    P.rect(g, 7, 3, 1, 9, SEPIA); P.rect(g, 3, 7, 9, 1, SEPIA);
    P.rect(g, 7, 3, 1, 3, '#b13e53');
    P.px(g, 5, 5, '#2e7a4a'); P.px(g, 9, 5, '#2e7a4a'); P.px(g, 5, 9, '#2e7a4a'); P.px(g, 9, 9, '#2e7a4a');
    P.px(g, 7, 7, '#ffcd75');
    P.rect(g, 2, 15, 12, 3, '#2e7a4a');
  } else {
    g.drawImage(P.spr(SKULL, { w: '#f0dcaa', k: '#1e120b' }), 3, 3);
    P.rect(g, 2, 15, 12, 3, '#1e120b');
    P.px(g, 12, 2, '#ef9d3a'); P.px(g, 13, 3, '#ffcd75');
  }
  return c;
}

// lettre cachetée : une carte jouée, face cachée
function sealed() {
  const [c, g] = P.mk(12, 9);
  P.rect(g, 0, 0, 12, 9, '#f0dcaa');
  P.box(g, 0, 0, 12, 9, '#8a6a3a');
  P.line(g, 1, 1, 5, 5, '#c9a46a');
  P.line(g, 10, 1, 6, 5, '#c9a46a');
  P.disc(g, 6, 5, 2, '#b13e53');
  P.px(g, 5, 4, '#e05a6a');
  return P.outline(c, K);
}

// jeton de vote : POUR (doublon d'or à l'ancre), CONTRE (fer et croix rouge), ou retourné (bois)
function token(kind, r = 4) {
  const s = r * 2 + 3;
  const [c, g] = P.mk(s, s);
  const m = r + 1;
  const cols = kind === 'yes' ? BRASS : kind === 'no' ? ['#1e2028', '#3a3e4a', '#5b6273', '#8a90a0'] : ['#3a2014', '#5a3520', '#7a4a24', '#9a6232'];
  P.ball(g, m, m, r, cols);
  P.ring(g, m, m, r - 1, cols[1]);
  if (kind === 'yes') {
    if (r >= 6) g.drawImage(P.spr(ANCHOR, { k: '#6a4010' }), m - 3, m - 4);
    else { P.rect(g, m, m - 2, 1, 5, '#6a4010'); P.rect(g, m - 2, m - 1, 5, 1, '#6a4010'); P.px(g, m - 2, m + 2, '#6a4010'); P.px(g, m + 2, m + 2, '#6a4010'); P.rect(g, m - 1, m + 3, 3, 1, '#6a4010'); }
  } else if (kind === 'no') {
    const k = r >= 6 ? 3 : 2;
    P.line(g, m - k, m - k, m + k, m + k, '#d0485e', 2);
    P.line(g, m + k, m - k, m - k, m + k, '#d0485e', 2);
  } else {
    P.px(g, m - 1, m - 1, '#b97a3c');
    P.px(g, m + 1, m + 1, '#3a2014');
  }
  return P.outline(c, K);
}

// écusson de rôle
function emblem(role) {
  const [c, g] = P.mk(22, 24);
  const cols = { loyal: ['#29366f', '#3b5dc9'], mutin: ['#7a2540', '#b13e53'], vigie: ['#1f5a5a', '#2a8a86'] }[role];
  const shield = (k) => [[1 + k, 1 + k], [20 - k, 1 + k], [20 - k, 12], [10.5, 22 - k], [1 + k, 12]];
  P.poly(g, shield(0), '#c98f4e');
  P.poly(g, shield(1), cols[0]);
  P.poly(g, [[2, 2], [10, 2], [10, 20], [2, 12]], cols[1]);
  P.line(g, 1, 1, 20, 1, '#ffe9a8');
  if (role === 'loyal') g.drawImage(P.spr(ANCHOR, { k: '#ffcd75' }), 7, 7);
  if (role === 'mutin') {
    P.line(g, 4, 5, 17, 18, '#c8d0d8', 1);
    P.line(g, 17, 5, 4, 18, '#c8d0d8', 1);
    P.rect(g, 3, 4, 2, 2, '#ffcd75'); P.rect(g, 16, 4, 2, 2, '#ffcd75');
    g.drawImage(P.spr(SKULL, { w: '#f4f0e0', k: '#1e120b' }), 6, 6);
  }
  if (role === 'vigie') {
    P.line(g, 5, 17, 15, 7, '#c98f4e', 3);
    P.line(g, 5, 17, 9, 13, '#8a5a1e', 2);
    P.rect(g, 14, 5, 3, 3, '#8a5a1e');
    P.px(g, 16, 5, '#73eff7');
    P.px(g, 15, 6, '#c8f8ff');
    P.line(g, 9, 14, 12, 11, '#ffe9a8');
  }
  return P.outline(c, K);
}

function blackFlag() {
  const [c, g] = P.mk(28, 20);
  P.rect(g, 0, 0, 2, 20, '#6e4123');
  P.px(g, 0, 0, '#ffcd75');
  for (let x = 2; x < 28; x++) {
    const off = Math.round(Math.sin(x * 0.45) * 1.2);
    P.rect(g, x, 1 + off, 1, 15, '#14141c');
    if (x % 5 === 0) P.px(g, x, 2 + off, '#2a2a36');
  }
  P.line(g, 8, 6, 21, 15, '#f4f0e0');
  P.line(g, 21, 6, 8, 15, '#f4f0e0');
  g.drawImage(P.spr(SKULL, { w: '#f4f0e0', k: '#14141c' }), 10, 4);
  return P.outline(c, K);
}

// mèche : segment intact ou brûlé, flamme (2 images), et la mèche qui court
function wick(burnt) {
  const [c, g] = P.mk(10, 7);
  for (let x = 0; x < 10; x++) {
    const y = 2 + Math.round(Math.sin(x * 0.8));
    P.rect(g, x, y - 1, 1, 4, burnt ? '#1e1e22' : '#3a2014');
    if (burnt) {
      P.rect(g, x, y, 1, 2, x % 3 ? '#3a3a3a' : '#5b5b5b');
      if (P.hash(x, 1, 3) < 0.25) P.px(g, x, y, '#ef7d57');
    } else {
      P.rect(g, x, y, 1, 2, x % 2 ? '#d8c49a' : '#a08a5a');
      if (x % 3 === 0) P.px(g, x, y, '#f4e4bc');
    }
  }
  return c;
}
function flameSheet() {
  const F = [
    ['...y...', '..yy...', '..ywy..', '.yowy..', '.yowoy.', '.roowr.', '..rrr..', '...k...'],
    ['...y...', '...yy..', '..ywy..', '..ywoy.', '.yowoy.', '.rowor.', '..rrr..', '...k...'],
  ];
  const [c, g] = P.mk(14, 8);
  F.forEach((f, i) => g.drawImage(P.spr(f, { y: '#ffcd75', w: '#fff3c8', o: '#ef9d3a', r: '#b13e53', k: '#3a3a3a' }), i * 7, 0));
  return c;
}

// texture du tapis : la carte marine (parchemin, quadrillage, vaguelettes)
function chartTex() {
  const c = P.tex.blotch(48, 48, { colors: ['#e2c992', '#d0b27a', '#f0dcaa'], seed: 11, scale: 0.1, amount: 0.75 });
  const g = c.getContext('2d');
  for (let i = 0; i < 48; i += 24) { P.rect(g, i, 0, 1, 48, '#d4b882'); P.rect(g, 0, i, 48, 1, '#d4b882'); }
  for (const [x, y] of [[8, 10], [32, 34], [36, 14]]) { P.px(g, x, y, '#b89a62'); P.px(g, x + 1, y - 1, '#b89a62'); P.px(g, x + 2, y, '#b89a62'); P.px(g, x + 3, y - 1, '#b89a62'); }
  return c;
}

defineTheme('mutinerie', (t) => {
  const { tex } = t.P;
  const css = [];
  const put = (sel, canvas, k = 2, extra = '') => css.push(`${sel}{background-image:${t.img(canvas, k)};width:${canvas.width * k}px;height:${canvas.height * k}px;${extra}}`);
  for (let q = 0; q < 5; q++) css.push(`.mu-isle[data-quest="${q}"] .mu-isle-img{background-image:${t.img(island(q), 3)}}`);
  put('.mu-mark.now', P.outline(P.spr(SHIP_MARK, { r: '#b13e53', k: K, w: '#f4ead0', b: '#7a4a24', y: '#ffcd75' }), K));
  put('.mu-mark.ok', chest(true));
  put('.mu-mark.ko', keg({ blown: true }));
  put('.mu-chest', chest(false));
  put('.mu-chest.full', chest(true));
  put('.mu-keg', keg());
  put('.mu-keg.blown', keg({ blown: true }));
  put('.mu-bomb', keg({ lit: true }), 3);
  put('.mu-bomb.blown', keg({ blown: true }), 3);
  put('.mu-wick', wick(false));
  put('.mu-wick.burnt', wick(true));
  css.push(`.mu-flame{background-image:${t.img(flameSheet(), 2)};width:14px;height:16px;background-size:28px 16px}`);
  put('.mu-mcard.ok', missionCard(true));
  put('.mu-mcard.sabo', missionCard(false));
  put('.mu-mcard.small.ok', smallCard(true));
  put('.mu-mcard.small.sabo', smallCard(false));
  put('.mu-sealed', sealed());
  put('.mu-tok.yes', token('yes'));
  put('.mu-tok.no', token('no'));
  put('.mu-tok.back', token('back'));
  put('.mu-hat', P.outline(P.spr(TRICORNE, { k: K, h: '#26222e', l: '#4a4458', y: '#c98f4e' }), K));
  for (const r of ['loyal', 'mutin', 'vigie']) {
    put(`.mu-emblem.${r}`, emblem(r));
    put(`.mu-emblem.small.${r}`, emblem(r), 1);
  }
  put('.mu-emblem.sealed', P.scaled(sealed(), 1));
  put('.mu-final-art.mutins', blackFlag(), 3);
  put('.mu-final-art.loyaux', chest(true), 3);
  put('.mu-felt::before', compass(10));
  const roll = tex.weave(8, 8, { colors: ['#c9a46a', '#a07a42', '#6e4a2a'], size: 2 });
  css.push(`.mu-role::before,.mu-role::after{background-image:${t.img(roll, 2)}}`);
  css.push(`.mu-role,.mu-log,.mu-final{background-image:${t.img(chartTex(), 2)}}`);
  const knot = (g, S, B) => {
    for (const [x, y] of [[0, 0], [S - B, 0], [0, S - B], [S - B, S - B]]) {
      t.P.rect(g, x, y, B, B, K);
      t.P.rect(g, x + 1, y + 1, B - 2, B - 2, '#a07a42');
      t.P.rect(g, x + 1, y + 1, B - 3, 1, '#ecd09a');
      t.P.px(g, x + 2, y + 2, '#c9a46a');
      t.P.px(g, x + B - 3, y + B - 3, '#6e4a2a');
    }
  };
  return {
    // bois de pont verni, filet de laiton, clous
    frame: t.frame(['#0b0d18', ['#c98f4e', '#6e4123'], ['#9a6232', '#4a2a17'], ['#4a2a17', '#9a6232'], ['#e0b25a', '#8a5a1e'], '#0b0d18'], { round: 2, stud: '#ffcd75' }),
    frame2: t.frame(['#0b0d18', ['#9a6232', '#4a2a17'], '#0b0d18'], { round: 1 }),
    frame3: t.frame(['#0b0d18', ['#fff3d4', '#ef9d3a'], ['#ffcd75', '#8a5a1e']], { round: 1 }),
    // bordure de la carte : cordage noué aux coins
    'felt-frame': t.frame(['#0b0d18', '#c9a46a', '#8a6a3a', ['#5a3a1e', '#3a2412'], '#d8bc84'], { corner: knot }),
    tex: tex.planks(48, 48, { colors: ['#3a2418', '#2e1c12', '#4a2e1e', '#1a0f09'], plank: 8, seed: 3 }),
    tex2: tex.speckle(32, 32, '#2c1b12', ['#24160e', '#352217', '#2a1a10'], 0.14, 5),
    felt: chartTex(),
    'card-back': t.img(tex.diamonds(8, { colors: ['#7a2540', '#3a2014', '#c98f4e'] }), 2),
    css: css.join('\n'),
  };
});

// ---------------------------------------------------------------------------
// État local (sélection du capitaine, rôle affiché ou masqué)
// ---------------------------------------------------------------------------
let picked = new Set();
let accuseTarget = null;
let roleAck = false; // la révélation du rôle a été lue
let roleShown = false; // rôle visible dans le bandeau
let logOpen = false;
let phaseKey = null;
let alertKey = null;
let seen = null; // { ok, ko, refusals, results } au rendu précédent : anime ce qui vient de changer
let demoPrev = null; // vue précédente dans le lecteur de règles (qui n'appelle pas onEvents)
let demoInit = false;

const ROLE = {
  loyal: { name: 'LOYAL', cls: 'loyal' },
  mutin: { name: 'MUTIN', cls: 'mutin' },
  vigie: { name: 'VIGIE', cls: 'vigie' },
};

const names = (c, list) => list.map((id) => esc(c.name(id))).join(', ');
const plural = (n, s) => `${n} ${s}${n > 1 ? 'S' : ''}`;

function roleBox(v, c) {
  if (!c.seated) {
    return v.phase === 'over' ? '' : '<div class="mu-role spectator"><i class="mu-emblem small sealed" aria-hidden="true"></i><span>TU REGARDES : LES RÔLES SERONT RÉVÉLÉS À LA FIN.</span></div>';
  }
  const role = v.myRole;
  const mutins = v.players.filter((p) => p.role === 'mutin' && p.id !== c.me).map((p) => p.id);
  let title;
  let goal;
  if (role === 'mutin') {
    title = `TU ES MUTIN.${mutins.length ? ` ${mutins.length > 1 ? 'TES COMPLICES' : 'TON COMPLICE'} : ${names(c, mutins)}` : ''}`;
    goal = 'FAIS RATER 3 EXPÉDITIONS SANS TE FAIRE REPÉRER. EN EXPÉDITION, TU PEUX JOUER SABOTAGE.'
      + (v.vigie ? ' UNE VIGIE LOYALE VOUS CONNAÎT : DÉMASQUEZ-LA À LA FIN.' : '');
  } else if (role === 'vigie') {
    title = `TU ES LA VIGIE. LES MUTINS SONT : ${names(c, mutins)}`;
    goal = 'TU ES LOYAL. GUIDE LES AUTRES SANS TE TRAHIR : SI LES MUTINS TE DÉMASQUENT À LA FIN, ILS GAGNENT.';
  } else {
    title = 'TU ES LOYAL.';
    goal = 'FAIS RÉUSSIR 3 EXPÉDITIONS. OBSERVE LES VOTES ET LES SABOTAGES POUR DÉMASQUER LES MUTINS.';
  }
  const cls = ROLE[role].cls;
  if (v.phase === 'over') return '';
  if (!roleAck) {
    return `<div class="mu-role reveal ${cls}">
      <i class="mu-emblem ${cls}" aria-hidden="true"></i>
      <div class="mu-role-title">${title}</div>
      <p>${goal}</p>
      <p class="mu-role-warn">ASSURE-TOI QUE PERSONNE NE REGARDE TON ÉCRAN.</p>
      <button class="btn btn-yellow" data-ack>C’EST NOTÉ : CACHER MON RÔLE</button>
    </div>`;
  }
  return `<div class="mu-role compact ${roleShown ? cls : 'hidden-role'}">
    ${roleShown
      ? `<i class="mu-emblem small ${cls}" aria-hidden="true"></i><span class="mu-role-txt"><span class="mu-role-title">${title}</span><span class="mu-role-goal">${goal}</span></span>`
      : '<i class="mu-emblem small sealed" aria-hidden="true"></i><span>TON RÔLE EST CACHÉ</span>'}
    <button class="btn btn-small ${roleShown ? 'btn-dark' : 'btn-yellow'}" data-toggle-role aria-pressed="${roleShown}">${roleShown ? 'CACHER' : 'VOIR MON RÔLE'}</button>
  </div>`;
}

// la carte au trésor : une île par expédition, reliées par la route en pointillés
function chart(v) {
  return `<div class="mu-map">${v.sizes.map((size, q) => {
    const r = v.results[q];
    const state = r ? (r.ok ? 'ok' : 'ko') : q === v.quest && v.phase !== 'over' ? 'now' : 'todo';
    const fresh = r && seen && q >= seen.results ? ' fresh' : '';
    return `<div class="mu-isle ${state}${fresh}" data-quest="${q}" title="EXPÉDITION ${q + 1} : ${size} MARINS${v.double[q] > 1 ? ', 2 SABOTAGES POUR LA FAIRE RATER' : ''}">
      <span class="mu-isle-img">${state !== 'todo' ? `<i class="mu-mark ${state}" aria-hidden="true"></i>` : ''}</span>
      <span class="mu-isle-n">${q + 1}</span>
      <span class="mu-isle-lbl">${r ? (r.ok ? 'RÉUSSIE' : `SABOTÉE ×${r.sabotages}`) : `<b>${size}</b><span class="mu-w"> MARINS</span>`}</span>
      ${!r && v.double[q] > 1 ? '<em class="mu-double" title="IL FAUT 2 SABOTAGES">2 SABOTAGES</em>' : ''}
    </div>`;
  }).join('<span class="mu-path" aria-hidden="true"></span>')}</div>`;
}

// coffres (réussites), mèche (refus d'affilée), barils (expéditions sabotées)
function tally(v) {
  const fresh = (k, i) => (seen && i >= seen[k] ? ' fresh' : '');
  const chests = [0, 1, 2].map((i) => `<i class="mu-chest${i < v.score.ok ? ' full' + fresh('ok', i) : ''}"></i>`).join('');
  const kegs = [0, 1, 2].map((i) => `<i class="mu-keg${i < v.score.ko ? ' blown' + fresh('ko', i) : ''}"></i>`).join('');
  const n = v.refusals;
  const max = v.maxRefusals;
  let fuse = '';
  for (let i = 0; i < max; i++) {
    // la mèche brûle depuis la gauche ; la flamme est au bout de la partie brûlée
    fuse += `<i class="mu-wick${i < n ? ' burnt' : ''}"></i>`;
    if (i === n - 1 && n < max) fuse += '<i class="mu-flame" aria-hidden="true"></i>';
  }
  const boom = v.phase === 'over' && v.reason === 'refus';
  return `<div class="mu-tally">
    <div class="mu-count mu-ok-side" title="3 COFFRES : LES LOYAUX GAGNENT"><span class="mu-count-lbl">RÉUSSITES ${v.score.ok}/3</span><div class="mu-row">${chests}</div></div>
    <div class="mu-count mu-powder ${n >= max - 1 ? 'danger' : ''}" title="REFUS D’AFFILÉE : À ${max}, LA POUDRE EXPLOSE ET LES MUTINS GAGNENT">
      <span class="mu-count-lbl">REFUS ${n}/${max}</span><div class="mu-row mu-fuse">${fuse}<i class="mu-bomb${boom ? ' blown' : ''}"></i></div>
    </div>
    <div class="mu-count mu-ko-side" title="3 BARILS SAUTÉS : LES MUTINS GAGNENT"><span class="mu-count-lbl">SABOTÉES ${v.score.ko}/3</span><div class="mu-row">${kegs}</div></div>
  </div>`;
}

// Qui doit encore agir
function waitingOn(v) {
  switch (v.phase) {
    case 'pick': return [v.captain];
    case 'vote': return v.players.filter((p) => !p.voted).map((p) => p.id);
    case 'mission': return v.crew.filter((id) => !v.players.find((p) => p.id === id).played);
    default: return [];
  }
}

function seat(p, v, c) {
  const crew = v.phase === 'pick' && v.captain === c.me ? picked.has(p.id) : v.crew.includes(p.id);
  const pickable = v.phase === 'pick' && v.captain === c.me;
  const accusable = v.phase === 'accuse' && v.canSabotage && p.role !== 'mutin';
  const waiting = waitingOn(v).includes(p.id);
  const role = p.role ? ROLE[p.role] : null;
  const last = v.lastVote && v.phase !== 'vote' && v.phase !== 'over' ? v.lastVote.votes[p.id] : null;

  let line = '';
  let badge = '';
  if (v.phase === 'vote') {
    line = p.voted ? '<span class="mu-tag done">A VOTÉ</span>' : '<span class="mu-tag wait">RÉFLÉCHIT…</span>';
    if (p.voted) badge = '<i class="mu-tok back" aria-hidden="true"></i>';
  } else if (v.phase === 'mission' && v.crew.includes(p.id)) {
    line = p.played ? '<span class="mu-tag done">CARTE JOUÉE</span>' : '<span class="mu-tag wait">EN EXPÉDITION…</span>';
    if (p.played) badge = '<i class="mu-sealed" aria-hidden="true"></i>';
  } else if (last != null) {
    line = `<span class="mu-tag ${last ? 'yes' : 'no'}" title="SON DERNIER VOTE">${last ? 'POUR' : 'CONTRE'}</span>`;
    badge = `<i class="mu-tok ${last ? 'yes' : 'no'}" aria-hidden="true"></i>`;
  }

  const cls = ['seat', 'mu-seat', waiting && 'turn', crew && 'crew', (pickable || accusable) && 'pickable',
    accusable && accuseTarget === p.id && 'target', v.phase === 'over' && v.accused === p.id && 'accused'].filter(Boolean).join(' ');
  const tag = pickable || accusable ? 'button' : 'div';
  const pressed = tag === 'button' ? ` type="button" aria-pressed="${pickable ? picked.has(p.id) : accuseTarget === p.id}"` : '';
  return `<${tag} class="${cls}" data-pid="${p.id}"${pressed}>
    <div class="seat-head">${c.chip(p.id)}<span class="mu-badges">${v.captain === p.id && v.phase !== 'over' ? '<i class="mu-hat" role="img" aria-label="CAPITAINE" title="CAPITAINE"></i>' : ''}${badge}</span></div>
    <div class="mu-seat-tags">
      ${role && (roleShown || v.phase === 'over') ? `<span class="mu-tag role-${role.cls}">${role.name}</span>` : ''}
      ${crew && v.phase !== 'over' ? '<span class="mu-tag crew">ÉQUIPAGE</span>' : ''}
      ${line}
      ${v.phase === 'over' && v.accused === p.id ? '<span class="mu-tag no">ACCUSÉ</span>' : ''}
    </div>
  </${tag}>`;
}

function status(v, c) {
  const size = v.sizes[v.quest];
  const cap = c.name(v.captain);
  switch (v.phase) {
    case 'pick':
      return v.captain === c.me
        ? `TU ES CAPITAINE : CHOISIS ${size} MARINS POUR L’EXPÉDITION ${v.quest + 1}`
        : `${esc(cap)} EST CAPITAINE ET CHOISIT ${size} MARINS…`;
    case 'vote': return c.seated ? 'VOTEZ : CET ÉQUIPAGE PART-IL EN EXPÉDITION ?' : 'LE NAVIRE VOTE…';
    case 'mission':
      return v.crew.includes(c.me) && !v.myCard ? 'TU ES EN EXPÉDITION : JOUE TA CARTE EN SECRET' : 'L’ÉQUIPAGE EST EN EXPÉDITION…';
    case 'accuse':
      return v.canSabotage ? '3 EXPÉDITIONS RÉUSSIES… MUTINS : DÉMASQUEZ LA VIGIE POUR VOLER LA VICTOIRE !' : '3 EXPÉDITIONS RÉUSSIES ! LES MUTINS CHERCHENT LA VIGIE…';
    default: return '';
  }
}

function controls(v, c) {
  const size = v.sizes[v.quest];
  if (v.phase === 'pick' && v.captain === c.me) {
    return `<div class="bid-pad mu-pad">
      <span>CLIQUE SUR LES SIÈGES : <b class="mu-count-n ${picked.size === size ? 'full' : ''}">${picked.size}/${size}</b></span>
      <span class="muted tiny">TU PEUX T’INCLURE. TOUT LE MONDE VOTERA ENSUITE.</span>
      <div><button class="btn btn-green" data-propose ${picked.size === size ? '' : 'disabled'}>PROPOSER CET ÉQUIPAGE</button>
      ${picked.size ? '<button class="btn btn-dark" data-clear>EFFACER</button>' : ''}</div>
    </div>`;
  }
  if (v.phase === 'vote') {
    const crew = `<div class="mu-crew-line">ÉQUIPAGE PROPOSÉ PAR ${esc(c.name(v.captain))} : <b>${names(c, v.crew)}</b></div>`;
    if (!c.seated) return crew;
    const left = v.players.filter((p) => !p.voted).length;
    return `${crew}<div class="bid-pad mu-pad">
      <div class="mu-votes"><button class="btn btn-green mu-vote ${v.myVote === true ? 'mu-chosen' : ''}" data-vote="1" aria-pressed="${v.myVote === true}"><i class="mu-tok yes" aria-hidden="true"></i>POUR</button>
      <button class="btn btn-red mu-vote ${v.myVote === false ? 'mu-chosen' : ''}" data-vote="0" aria-pressed="${v.myVote === false}"><i class="mu-tok no" aria-hidden="true"></i>CONTRE</button></div>
      <span class="muted tiny">${v.myVote == null
        ? `REFUS D’AFFILÉE : ${v.refusals}/${v.maxRefusals}.${v.refusals === v.maxRefusals - 1 ? ' UN REFUS DE PLUS ET LES MUTINS GAGNENT !' : ''}`
        : `TU AS VOTÉ ${v.myVote ? 'POUR' : 'CONTRE'}. TU PEUX CHANGER D’AVIS : ENCORE ${left} VOTE${left > 1 ? 'S' : ''} ATTENDU${left > 1 ? 'S' : ''}.`}</span>
    </div>`;
  }
  if (v.phase === 'mission') {
    const crew = `<div class="mu-crew-line">EN EXPÉDITION : <b>${names(c, v.crew)}</b>${v.double[v.quest] > 1 ? ' · <span class="mu-warn">IL FAUT 2 SABOTAGES POUR LA FAIRE RATER</span>' : ''}</div>`;
    if (!v.crew.includes(c.me)) return crew;
    if (v.myCard) return `${crew}<p class="center tiny muted">TU AS JOUÉ ${roleShown || v.myCard === 'ok' ? (v.myCard === 'ok' ? 'RÉUSSITE' : 'SABOTAGE') : 'TA CARTE'}. ON ATTEND LES AUTRES…</p>`;
    return `${crew}<div class="bid-pad mu-pad">
      <div class="mu-cards">
        <button class="mu-mcard ok" data-card="ok" type="button"><span>RÉUSSITE</span></button>
        <button class="mu-mcard sabo" data-card="sabo" type="button"><span>SABOTAGE</span></button>
      </div>
      <span class="muted tiny">${roleShown && !v.canSabotage ? 'TU ES LOYAL : TU DOIS JOUER RÉUSSITE.' : 'PERSONNE NE SAURA QUI A JOUÉ QUOI. SEULS LES MUTINS PEUVENT SABOTER.'}</span>
    </div>`;
  }
  if (v.phase === 'accuse' && v.canSabotage) {
    return `<div class="bid-pad mu-pad">
      <span>CLIQUE SUR LE SIÈGE DE CELUI QUE VOUS PENSEZ ÊTRE LA VIGIE. CONCERTEZ-VOUS, UN SEUL ESSAI !</span>
      <button class="btn btn-red" data-accuse ${accuseTarget ? '' : 'disabled'}>${accuseTarget ? `ACCUSER ${esc(c.name(accuseTarget))}` : 'CHOISIS UN SIÈGE'}</button>
    </div>`;
  }
  if (v.phase === 'accuse' && v.myRole === 'vigie') return '<p class="center tiny muted">NE TE TRAHIS PAS…</p>';
  return '';
}

function afkButton(v, c) {
  if (!c.seated || v.phase === 'over') return '';
  let away;
  if (v.phase === 'accuse') away = v.players.filter((p) => !c.online(p.id)).map((p) => p.id);
  else away = waitingOn(v).filter((id) => !c.online(id));
  if (!away.length) return '';
  const what = v.phase === 'pick' ? 'PASSER AU CAPITAINE SUIVANT'
    : v.phase === 'vote' ? 'VOTER POUR À SA PLACE'
      : v.phase === 'mission' ? 'JOUER RÉUSSITE À SA PLACE'
        : 'TERMINER SI LES MUTINS SONT PARTIS';
  return `<div class="actions-row"><button class="btn btn-small btn-dark" data-afk>ABSENT (${names(c, away)}) : ${what}</button></div>`;
}

function lastMission(v) {
  const r = v.results[v.results.length - 1];
  if (!r || v.phase === 'over') return '';
  const q = v.results.length;
  const fresh = seen && q > seen.results;
  return `<div class="mu-last ${r.ok ? 'ok' : 'ko'}">
    <span class="mu-last-t">EXPÉDITION ${q} : CARTES MÉLANGÉES</span>
    <div class="mu-revealed">${r.cards.map((k, i) => `<span class="mu-mcard small ${k === 'ok' ? 'ok' : 'sabo'}${fresh ? ' flip' : ''}" style="animation-delay:${i * 180}ms" role="img" aria-label="${k === 'ok' ? 'RÉUSSITE' : 'SABOTAGE'}"></span>`).join('')}</div>
    <b class="${r.ok ? 'mu-ok' : 'mu-ko'}">${r.ok ? 'RÉUSSIE' : 'RATÉE'} · ${plural(r.sabotages, 'SABOTAGE')}</b>
  </div>`;
}

function journal(v, c) {
  if (!v.history.length) return '';
  let done = 0;
  const rows = v.history.map((h) => {
    const res = h.approved ? v.results[done++] : null;
    const yes = Object.keys(h.votes).filter((id) => h.votes[id]);
    const no = Object.keys(h.votes).filter((id) => !h.votes[id]);
    return `<li class="${h.approved ? 'ok' : 'ko'}">
      <b>EXP. ${h.quest + 1}</b> · CAPITAINE ${esc(c.name(h.captain))} · ÉQUIPAGE : ${names(c, h.crew)}<br>
      <span class="mu-ok">POUR : ${names(c, yes) || '-'}</span> · <span class="mu-ko">CONTRE : ${names(c, no) || '-'}</span>
      → ${h.approved ? (res ? `PARTI : ${res.ok ? 'RÉUSSIE' : 'RATÉE'} (${plural(res.sabotages, 'SABOTAGE')})` : 'EN EXPÉDITION') : 'REFUSÉ'}
    </li>`;
  }).reverse().join('');
  return `<details class="mu-log" ${logOpen ? 'open' : ''}><summary>JOURNAL DE BORD (${plural(v.history.length, 'VOTE')})</summary><ol>${rows}</ol></details>`;
}

const REASONS = {
  refus: '5 REFUS D’AFFILÉE : LA POUDRE A EXPLOSÉ, LES MUTINS PRENNENT LE NAVIRE !',
  sabotages: '3 EXPÉDITIONS SABOTÉES : LES MUTINS PRENNENT LE NAVIRE !',
  vigie: 'LES MUTINS ONT DÉMASQUÉ LA VIGIE ET VOLENT LA VICTOIRE !',
};

function finale(v, c) {
  const reason = v.reason === 'expeditions'
    ? v.accused ? `LES MUTINS ONT ACCUSÉ ${esc(c.name(v.accused))} : RATÉ ! LES LOYAUX GARDENT LE NAVIRE.` : '3 EXPÉDITIONS RÉUSSIES : LES LOYAUX GARDENT LE NAVIRE !'
    : REASONS[v.reason];
  return `<div class="mu-final ${v.side}">
    <i class="mu-final-art ${v.side}" aria-hidden="true"></i>
    <div class="mu-final-title">${v.side === 'mutins' ? 'VICTOIRE DES MUTINS' : 'VICTOIRE DES LOYAUX'}</div>
    <p>${reason}</p>
    <table class="results"><thead><tr><th></th><th>RÔLE</th><th>CAMP</th></tr></thead><tbody>
      ${v.players.map((p) => `<tr class="${v.winners.includes(p.id) ? 'ok' : 'lost'}"><td class="r-name">${c.chip(p.id, { you: false })}</td>
        <td><span class="mu-tag role-${ROLE[p.role].cls}">${ROLE[p.role].name}</span></td><td>${v.winners.includes(p.id) ? 'GAGNE' : 'PERD'}</td></tr>`).join('')}
    </tbody></table>
  </div>`;
}

// tension de la partie : pilote la tempête du décor
function tension(v) {
  if (v.phase === 'over') return v.side === 'mutins' ? 1 : 0.04;
  const t = 0.12 + v.score.ko * 0.22 + v.refusals * 0.1 + (v.phase === 'accuse' ? 0.25 : 0) + (v.phase === 'mission' ? 0.06 : 0);
  return Math.min(0.95, t);
}

// ---------------------------------------------------------------------------
// Effets
// ---------------------------------------------------------------------------
const GOLD = ['#ffcd75', '#ef9d3a', '#fff3c8'];
const FIRE = ['#ffcd75', '#ef7d57', '#b13e53', '#3a2418'];

function fxApproved(c, votes) {
  c.scene.pulse('approved'); // salve de canon
  setTimeout(() => {
    for (const [pid, yes] of Object.entries(votes || {})) {
      if (yes) c.burstOn($(`.mu-seat[data-pid="${pid}"] .mu-tok`), { count: 6, speed: 1.4, colors: GOLD, shape: 'coin' });
    }
    c.fx.floatText($('.mu-isle.now'), 'EN ROUTE !', { color: '#a7f070', size: 14 });
  }, 60);
}
function fxRefused(c, refusals) {
  c.scene.pulse('refused'); // éclair
  setTimeout(() => {
    const tip = $('.mu-flame') || $('.mu-bomb');
    c.burstOn(tip, { count: 18, speed: 1.8, colors: FIRE, shape: 'spark' });
    c.fx.floatText($('.mu-powder'), `REFUS ${refusals}/5`, { color: '#ff8a6b', size: 13 });
  }, 60);
}
function fxMission(c, quest, ok) {
  const isle = () => $(`.mu-isle[data-quest="${quest}"]`);
  if (ok) {
    c.scene.pulse('success'); // fusées et mouettes
    setTimeout(() => {
      c.burstOn(isle(), { count: 30, speed: 2.2, colors: GOLD, shape: 'coin' });
      c.fx.ringOn(isle(), { color: '#ffcd75', r: 22 });
      c.burstOn($('.mu-chest.full.fresh'), { count: 16, speed: 1.6, colors: GOLD, shape: 'star' });
      c.fx.floatText(isle(), 'RÉUSSIE !', { color: '#a7f070', size: 16 });
    }, 60);
  } else {
    c.scene.pulse('sabotage'); // explosion à bord
    c.fx.flash('#ef7d57', 260);
    setTimeout(() => {
      c.burstOn(isle(), { count: 26, speed: 2.4, colors: FIRE, shape: 'spark' });
      c.burstOn($('.mu-keg.blown.fresh'), { count: 22, speed: 1.2, colors: ['#5b6273', '#8a8a96', '#333c57'], shape: 'smoke', gravity: -0.03 });
      c.fx.floatText(isle(), 'SABOTÉE !', { color: '#ff8a6b', size: 16 });
    }, 60);
  }
}

// le lecteur de règles ne transmet pas les événements : on les déduit de deux vues successives
function demoEffects(prev, v, c) {
  if (!prev) return;
  if (v.results.length > prev.results.length) {
    const r = v.results[v.results.length - 1];
    fxMission(c, v.results.length - 1, r.ok);
  } else if (v.history.length > prev.history.length) {
    const h = v.history[v.history.length - 1];
    if (h.approved) fxApproved(c, h.votes);
    else fxRefused(c, v.refusals || 5);
  }
  if (v.phase === 'accuse' && prev.phase !== 'accuse') c.scene.pulse('hunt');
  if (v.phase === 'over' && prev.phase !== 'over') c.scene.pulse(v.side === 'mutins' ? 'mutiny' : 'win');
}

// ---------------------------------------------------------------------------
// Rendu
// ---------------------------------------------------------------------------
function render(root, c) {
  const v = c.view;
  if (c.demo && !demoInit) {
    // règles en vidéo : la révélation du rôle n'est montrée qu'en présentation (personne n'a encore joué,
    // le joueur filmé n'est pas capitaine) ; ensuite son rôle reste affiché en bandeau
    demoInit = true;
    if (v.history.length || v.phase !== 'pick' || v.captain === c.me) { roleAck = true; roleShown = true; }
  }
  const key = `${v.phase}:${v.quest}:${v.captain}`;
  if (key !== phaseKey) { picked = new Set(); accuseTarget = null; phaseKey = key; }
  // petit signal quand c'est à moi d'agir
  const mine = c.seated && ((v.phase === 'pick' && v.captain === c.me) || (v.phase === 'vote' && v.myVote == null)
    || (v.phase === 'mission' && v.crew.includes(c.me) && !v.myCard) || (v.phase === 'accuse' && v.canSabotage));
  if (mine && alertKey !== key) c.sfx.turn();
  alertKey = mine ? key : null;
  // la tempête monte avec la tension ; pavillon noir si les mutins prennent le navire
  c.scene.param('storm', tension(v));
  c.scene.param('black', v.phase === 'over' && v.side === 'mutins' ? 1 : 0);

  root.innerHTML = `
    <div class="g-head mu-head">
      <span class="round-label">${v.phase === 'over' ? 'FIN DE LA TRAVERSÉE' : `EXPÉDITION ${v.quest + 1}/5`}</span>
      <span class="mu-score"><span class="mu-ok">${plural(v.score.ok, 'RÉUSSIE')}</span> · <span class="mu-ko">${plural(v.score.ko, 'RATÉE')}</span> · ${v.n} MARINS</span>
    </div>
    ${roleBox(v, c)}
    <div class="felt mu-felt">
      ${chart(v)}
      ${tally(v)}
    </div>
    ${v.phase === 'over' ? finale(v, c) : `<div class="status ${mine ? 'my-turn' : ''}">${status(v, c)}</div>`}
    ${controls(v, c)}
    ${afkButton(v, c)}
    <div class="seats mu-seats">${v.players.map((p) => seat(p, v, c)).join('')}</div>
    ${lastMission(v)}
    ${journal(v, c)}
  `;
  seen = { ok: v.score.ok, ko: v.score.ko, refusals: v.refusals, results: v.results.length };
  if (c.demo) {
    demoEffects(demoPrev, v, c);
    demoPrev = v;
  }

  $('[data-ack]', root)?.addEventListener('click', () => { roleAck = true; roleShown = false; c.sfx.click(); render(root, c); });
  $('[data-toggle-role]', root)?.addEventListener('click', () => { roleShown = !roleShown; c.sfx.click(); render(root, c); });
  $('.mu-log', root)?.addEventListener('toggle', (e) => { logOpen = e.target.open; });

  for (const b of $$('button.mu-seat', root)) {
    b.addEventListener('click', () => {
      const pid = b.dataset.pid;
      if (v.phase === 'pick') {
        if (picked.has(pid)) picked.delete(pid);
        else if (picked.size < v.sizes[v.quest]) picked.add(pid);
        else { c.sfx.error(); c.toast(`ÉQUIPAGE COMPLET : ${v.sizes[v.quest]} MARINS`); return; }
      } else accuseTarget = accuseTarget === pid ? null : pid;
      c.sfx.click();
      render(root, c);
    });
  }
  $('[data-propose]', root)?.addEventListener('click', () => c.act({ type: 'propose', crew: [...picked] }));
  $('[data-clear]', root)?.addEventListener('click', () => { picked = new Set(); render(root, c); });
  for (const b of $$('[data-vote]', root)) b.addEventListener('click', () => c.act({ type: 'vote', yes: b.dataset.vote === '1' }));
  for (const b of $$('[data-card]', root)) b.addEventListener('click', () => c.act({ type: 'play', card: b.dataset.card }));
  $('[data-accuse]', root)?.addEventListener('click', () => { if (accuseTarget) c.act({ type: 'accuse', target: accuseTarget }); });
  $('[data-afk]', root)?.addEventListener('click', () => c.act({ type: 'afk' }));
}

function onEvents(list, by, c) {
  for (const e of list) {
    switch (e.type) {
      case 'propose':
        c.sfx.whoosh();
        if (e.pid !== c.me) c.toast(`${c.name(e.pid)} PROPOSE : ${e.crew.map(c.name).join(', ')}`, 3000);
        setTimeout(() => { for (const id of e.crew) c.fx.ringOn($(`.mu-seat[data-pid="${id}"]`), { color: '#c9a46a', r: 16 }); }, 60);
        break;
      case 'voted':
        if (e.pid !== c.me) c.sfx.tick();
        setTimeout(() => c.burstOn($(`.mu-seat[data-pid="${e.pid}"] .mu-tok`), { count: 6, speed: 1, colors: ['#9a6232', '#c98f4e'] }), 60);
        break;
      case 'voteResult':
        if (e.approved) {
          c.sfx.good();
          c.sfx.thud();
          c.toast(`ÉQUIPAGE ACCEPTÉ (${e.yes} POUR) : EN ROUTE !`, 2600);
          fxApproved(c, e.votes);
        } else {
          c.sfx.bad();
          c.sfx.zap();
          c.toast(`ÉQUIPAGE REFUSÉ (${e.yes} POUR). REFUS : ${e.refusals}/5`, 2600);
          fxRefused(c, e.refusals);
          if (e.refusals === 4) { c.sfx.alert(); c.toast('ATTENTION : ENCORE UN REFUS ET LA POUDRE EXPLOSE !', 3500); }
        }
        break;
      case 'played':
        c.sfx.flip();
        break;
      case 'mission':
        if (e.ok) {
          c.sfx.chime();
          c.toast(`EXPÉDITION ${e.quest + 1} RÉUSSIE ! (${plural(e.sabotages, 'SABOTAGE')})`, 3000);
        } else {
          c.sfx.boom();
          c.shake(3, 400);
          c.toast(`EXPÉDITION ${e.quest + 1} SABOTÉE ! ${plural(e.sabotages, 'SABOTAGE')}`, 3000);
        }
        fxMission(c, e.quest, e.ok);
        break;
      case 'hunt':
        c.sfx.alert();
        c.scene.pulse('hunt');
        c.toast('3 RÉUSSITES ! MAIS LES MUTINS PEUVENT ENCORE DÉMASQUER LA VIGIE…', 3500);
        break;
      case 'accuse':
        c.toast(`${c.name(e.pid)} ACCUSE ${c.name(e.target)} : ${e.found ? 'C’ÉTAIT LA VIGIE !' : 'RATÉ !'}`, 4000);
        setTimeout(() => c.burstOn($(`.mu-seat[data-pid="${e.target}"]`), { count: 24, speed: 2, colors: e.found ? FIRE : GOLD, shape: e.found ? 'spark' : 'star' }), 60);
        break;
      case 'skipCaptain':
        c.toast(`${c.name(e.pid)} EST ABSENT : ${c.name(e.captain)} DEVIENT CAPITAINE`, 3000);
        break;
      case 'afk':
        c.toast(`ABSENTS : ${e.pids.map(c.name).join(', ')}${e.what === 'vote' ? ' (VOTE POUR)' : e.what === 'mission' ? ' (RÉUSSITE)' : ''}`, 3000);
        break;
      case 'over':
        if (e.side === 'mutins') {
          c.sfx.boom();
          c.shake(3, 400);
          c.scene.pulse('mutiny'); // éclairs, canon : le pavillon noir monte au grand mât
          if (e.reason === 'refus') setTimeout(() => c.burstOn($('.mu-bomb'), { count: 40, speed: 3, colors: FIRE, shape: 'spark' }), 60);
          c.fx.rain('ash', 2200);
        } else {
          c.fx.rain('coins', 2000);
        }
        break;
      default:
    }
  }
}

function reset() {
  picked = new Set();
  accuseTarget = null;
  roleAck = false;
  roleShown = false;
  logOpen = false;
  phaseKey = null;
  alertKey = null;
  seen = null;
  demoPrev = null;
  demoInit = false;
}

const tile = () => '<i class="mu-mcard small ok mu-tile-a"></i><i class="mu-keg mu-tile-b"></i><i class="mu-mcard small sabo mu-tile-c"></i>';

export default { render, onEvents, reset, tile };
