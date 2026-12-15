/* PIXEL TABLE — interface de MINIMAX. Thème : la banquise sous l'aurore boréale.
   Les cartes sont des tuiles de glace : chaque valeur (de −2 à 12) est une température, dessinée par le code
   (couleur du gel profond à la lave, chiffre taillé, thermomètre gradué, pictogramme). Les cartes cachées sont
   des blocs de glace enneigés, qui se fissurent quand on les retourne. */
import { $, $$ } from './core.js';
import { defineTheme } from './theme.js';
import * as P from './pix.js';

const COLS = 4;
const INK = '#081030';
const VALUES = [-2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const tier = (v) => (v < 0 ? 'neg' : v === 0 ? 'zero' : v <= 4 ? 'low' : v <= 8 ? 'mid' : 'high');

// ---------------------------------------------------------------------------
// Illustrations : les tuiles
// ---------------------------------------------------------------------------
// une couleur par température : gel profond, zéro cyan, vert d'eau, jaune tiède, orange, rouge lave
const BODY = ['#1c2b74', '#2a52b4', '#55c9ec', '#72dccb', '#82dfb4', '#96e29c', '#b2e486', '#dbe474', '#f4dc66', '#ffcb58', '#ffb14c', '#ff9040', '#f66a38', '#e44434', '#b8242e'];
function tone(v) {
  const c = BODY[v + 2];
  const [r, g, b] = P.rgb(c);
  const dark = (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.5;
  return {
    c, dark, l: P.shade(c, 0.4), ll: P.shade(c, 0.72), d: P.shade(c, -0.28), dd: P.shade(c, -0.55),
    ink: dark ? '#f4fcff' : P.shade(c, -0.76), out: dark ? P.shade(c, -0.68) : P.shade(c, 0.8),
  };
}

// chiffres 5×7 (le 1 et le signe moins sont étroits)
const DIGITS = {
  0: ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  1: ['.#.', '##.', '.#.', '.#.', '.#.', '.#.', '###'],
  2: ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  3: ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  4: ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  5: ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  6: ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'],
  7: ['#####', '....#', '...#.', '..#..', '..#..', '.#...', '.#...'],
  8: ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  9: ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  '-': ['...', '...', '...', '###', '...', '...', '...'],
};
// masque (lignes de 0 / 1) d'un nombre
function numMask(str) {
  const gl = [...str].map((ch) => DIGITS[ch]);
  const w = gl.reduce((t, a) => t + a[0].length, 0) + gl.length - 1;
  const m = Array.from({ length: 7 }, () => new Array(w).fill(0));
  let x = 0;
  for (const a of gl) {
    a.forEach((row, y) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') m[y][x + i] = 1; });
    x += a[0].length + 1;
  }
  return m;
}
// agrandissement ×2 qui arrondit les escaliers (EPX)
function epx(m) {
  const h = m.length;
  const w = m[0].length;
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : m[y][x]);
  const o = Array.from({ length: h * 2 }, () => new Array(w * 2).fill(0));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = at(x, y);
      const a = at(x, y - 1);
      const b = at(x + 1, y);
      const c = at(x - 1, y);
      const d = at(x, y + 1);
      o[y * 2][x * 2] = c === a && c !== d && a !== b ? a : p;
      o[y * 2][x * 2 + 1] = a === b && a !== c && b !== d ? b : p;
      o[y * 2 + 1][x * 2] = d === c && d !== b && c !== a ? c : p;
      o[y * 2 + 1][x * 2 + 1] = b === d && b !== a && d !== c ? d : p;
    }
  }
  return o;
}
// masque épaissi d'un pixel tout autour : le contour
function grow(m) {
  const h = m.length;
  const w = m[0].length;
  const o = Array.from({ length: h + 2 }, () => new Array(w + 2).fill(0));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y][x]) for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) o[y + dy][x + dx] = 1;
  return o;
}
function drawMask(g, m, x, y, col) {
  g.fillStyle = col;
  m.forEach((row, j) => row.forEach((v, i) => { if (v) g.fillRect(x + i, y + j, 1, 1); }));
}

const FLAKE_BIG = [
  '......w......',
  '....w.w.w....',
  '.....www.....',
  '...w..w..w...',
  '.w..w.w.w..w.',
  '..w..www..w..',
  'wwwwwwcwwwwww',
  '..w..www..w..',
  '.w..w.w.w..w.',
  '...w..w..w...',
  '.....www.....',
  '....w.w.w....',
  '......w......',
];
const FLAKE_SMALL = [
  '....w....',
  '.w..w..w.',
  '..w.w.w..',
  '...www...',
  'wwwwcwwww',
  '...www...',
  '..w.w.w..',
  '.w..w..w.',
  '....w....',
];
const DROP = ['..b..', '..b..', '.bbb.', '.hbs.', 'bhbss', 'bbbss', '.sss.'];
const FLAME_A = [
  '...o...',
  '...oo..',
  '..ooo..',
  '..oooo.',
  '.ooooo.',
  '.oowooo',
  'ooowwoo',
  'oowwwoo',
  'oowwwoo',
  '.orwro.',
  '..rrr..',
];
const FLAME_B = ['..o..', '.oo..', '.ooo.', 'oowoo', 'oowoo', 'orwro', '.rrr.'];

function crystal() {
  const [c, g] = P.mk(11, 15);
  P.poly(g, [[5, 0], [10, 4], [10, 10], [5, 14], [0, 10], [0, 4]], '#8fe0f8');
  P.poly(g, [[5, 0], [0, 4], [5, 6]], '#ffffff');
  P.poly(g, [[5, 0], [10, 4], [5, 6]], '#c8f2ff');
  P.poly(g, [[10, 4], [5, 6], [5, 14], [10, 10]], '#4fa8dc');
  P.line(g, 5, 6, 5, 14, '#dff8ff');
  P.rect(g, 2, 7, 1, 2, '#ffffff');
  return P.outline(c, '#134a80');
}
// autant de gouttes que de degrés (1 à 4)
function drops(n) {
  const d = P.outline(P.spr(DROP, { b: '#dff8ff', h: '#ffffff', s: '#8fd4e8' }), '#12606e');
  const [c, g] = P.mk(15, 18);
  const pos = { 1: [[4, 4]], 2: [[0, 4], [8, 4]], 3: [[4, 0], [0, 9], [8, 9]], 4: [[0, 0], [8, 0], [0, 9], [8, 9]] }[n];
  for (const [x, y] of pos) g.drawImage(d, x, y);
  return c;
}
// un soleil qui grossit de 5 à 8
function sun(v) {
  const R = v === 5 ? 2 : v === 8 ? 4 : 3;
  const len = v === 8 ? 3 : 2;
  const [c, g] = P.mk(19, 19);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const at = (k) => [9 + Math.round(Math.cos(a) * k), 9 + Math.round(Math.sin(a) * k)];
    if (v <= 6 && i % 2) {
      if (v === 6) P.px(g, ...at(R + 2.6), '#fff6c8');
      continue;
    }
    P.line(g, ...at(R + 2), ...at(R + 1 + len), '#fff6c8');
  }
  P.disc(g, 9, 9, R, '#fff6c8');
  P.px(g, 10, 10, '#ffd25a');
  if (R > 2) { P.px(g, 11, 10, '#ffd25a'); P.px(g, 10, 11, '#ffd25a'); }
  return P.outline(c, '#a8560f');
}
// de une à trois flammes, de 9 à 12
function flames(v) {
  const col = { o: '#ffe27a', w: '#fffbe0', r: '#ff7a2a' };
  const A = P.spr(FLAME_A, col);
  const B = P.spr(FLAME_B, col);
  const [c, g] = P.mk(17, 16);
  if (v === 9) g.drawImage(A, 5, 4);
  else if (v === 10) { g.drawImage(A, 1, 4); g.drawImage(P.flip(A), 9, 4); }
  else if (v === 11) { g.drawImage(B, 0, 9); g.drawImage(P.flip(B), 12, 9); g.drawImage(A, 5, 4); }
  else { g.drawImage(A, 0, 5); g.drawImage(P.flip(A), 10, 5); g.drawImage(A, 5, 0); }
  return P.outline(c, '#5a0f1e');
}
function icon(v) {
  if (v === -2) return P.outline(P.spr(FLAKE_BIG, { w: '#f4fcff', c: '#9fe4ff' }), '#0a1230');
  if (v === -1) return P.outline(P.spr(FLAKE_SMALL, { w: '#f4fcff', c: '#9fe4ff' }), '#0e1c50');
  if (v === 0) return crystal();
  return v <= 4 ? drops(v) : v <= 8 ? sun(v) : flames(v);
}

function snowCap(g, W, depth, seed) {
  for (let x = 0; x < W; x++) {
    const h = Math.max(1, depth + Math.round(Math.sin(x * 0.8 + seed) * 0.8 + (P.hash(x, 1, seed) < 0.16 ? 1.6 : 0)));
    P.rect(g, x, 0, 1, h, '#ffffff');
    P.px(g, x, h, '#c8ecf8');
  }
}

// thermomètre : un pixel de mercure par degré, de −2 à 12 ; le zéro est marqué d'un trait long
function thermo(g, x, y, v, T) {
  const out = T.dark ? '#dff6ff' : '#0c1a44';
  const glass = T.dark ? '#0a1230' : '#f4fcff';
  const merc = v < 0 ? '#5cc8ff' : v === 0 ? '#2f8fe0' : '#e8343c';
  const L = v + 3;
  P.rect(g, x + 1, y, 3, 1, out);
  P.rect(g, x, y + 1, 1, 16, out);
  P.rect(g, x + 4, y + 1, 1, 16, out);
  P.rect(g, x + 1, y + 1, 3, 15, glass);
  P.rect(g, x + 1, y + 16 - L, 3, L, merc);
  P.disc(g, x + 2, y + 18, 3, out);
  P.disc(g, x + 2, y + 18, 2, merc);
  P.rect(g, x + 1, y + 15, 3, 2, merc);
  P.px(g, x + 1, y + 17, P.shade(merc, 0.6));
  P.rect(g, x + 1, y + 16 - L, 1, Math.max(1, L - 1), P.shade(merc, 0.35));
  for (let n = 0; n < 15; n += 2) P.px(g, x + 5, y + 15 - n, out);
  P.rect(g, x + 5, y + 13, 2, 1, out);
}

// grande tuile : 31 × 43 px dessinés (face de 40 px, tranche de 3 px)
function face(v) {
  const T = tone(v);
  const k = tier(v);
  const W = 31;
  const FH = 40;
  const [c, g] = P.mk(W, 43);
  const r = P.rng(700 + v * 37);
  P.rect(g, 0, 0, W, FH, T.c);
  const shadeBottom = (h, amount) => P.veil(g, 0, FH - h, W, h, T.d, (x, y) => ((y - (FH - h)) / h) * amount);
  if (k === 'neg') {
    // givre : cristaux clairs semés en biais
    for (let i = 0; i < 26; i++) {
      const x = r.int(1, W - 2);
      const y = r.int(1, FH - 2);
      P.px(g, x, y, T.l);
      if (r.chance(0.4)) P.px(g, x + 1, y - 1, T.l);
    }
    shadeBottom(14, 0.65);
  } else if (k === 'zero') {
    // glace vive : reflets en biais
    for (let y = 0; y < FH; y++) for (let x = 0; x < W; x++) { const s = (x + y) % 22; if (s < 3 || s === 7) P.px(g, x, y, T.l); }
    shadeBottom(12, 0.5);
  } else if (k === 'low') {
    // eau de fonte : rides
    for (let y = 4; y < FH; y += 5) for (let x = 0; x < W; x++) if ((x + y) % 9 < 5) P.px(g, x, y + Math.round(Math.sin(x * 0.7 + y) * 0.8), T.l);
    shadeBottom(12, 0.4);
  } else if (k === 'mid') {
    // tiédeur : halo clair autour du soleil
    P.veil(g, 0, 0, W, FH, T.l, (x, y) => Math.max(0, 0.75 - Math.hypot(x - 20, y - 28) / 15));
    shadeBottom(10, 0.4);
  } else {
    // braise : croûte sombre vers le bas, fissures de lave
    shadeBottom(22, 0.85);
    const hot = v >= 11 ? '#ffb347' : T.l;
    for (let i = 0; i < (v - 8) * 2; i++) {
      let x = r.int(2, W - 3);
      let y = r.int(8, FH - 4);
      for (let n = r.int(3, 6); n > 0 && y < FH - 1; n--) { P.px(g, x, y, hot); x += r.int(-1, 1); y++; }
    }
  }
  // biseau de la dalle, puis sa tranche
  P.rect(g, 0, 0, W, 1, T.ll);
  P.rect(g, 0, 1, 1, FH - 1, T.l);
  P.rect(g, W - 1, 1, 1, FH - 1, T.d);
  P.rect(g, 1, FH - 1, W - 2, 1, T.d);
  P.rect(g, 0, FH, W, 3, T.dd);
  for (const x of [3, 9, 14, 22, 27]) P.px(g, x, FH + 1, T.d);
  if (k === 'neg') snowCap(g, W, v === -2 ? 3 : 2, 40 + v);
  if (k === 'zero') for (const [x, y] of [[1, 1], [2, 1], [1, 2], [29, 1], [28, 1], [29, 2]]) P.px(g, x, y, '#ffffff');
  thermo(g, 3, 17, v, T);
  // le chiffre, taillé gros, cerné
  const m = epx(numMask(String(v)));
  const nx = Math.round((W - m[0].length) / 2);
  const ny = k === 'neg' ? 5 : 2;
  drawMask(g, grow(m), nx - 1, ny - 1, T.out);
  drawMask(g, m, nx, ny, T.ink);
  const ic = icon(v);
  g.drawImage(ic, Math.round(20 - ic.width / 2), Math.round(28.5 - ic.height / 2));
  return c;
}

// petite tuile (grilles des adversaires) : 13 × 16 px, chiffre 5×7 et jauge
function faceSmall(v) {
  const T = tone(v);
  const W = 13;
  const [c, g] = P.mk(W, 16);
  P.rect(g, 0, 0, W, 14, T.c);
  P.rect(g, 0, 0, W, 1, tier(v) === 'neg' ? '#ffffff' : T.ll);
  P.rect(g, 0, 1, 1, 13, T.l);
  P.rect(g, W - 1, 1, 1, 13, T.d);
  P.rect(g, 0, 14, W, 2, T.dd);
  if (tier(v) === 'neg') for (const x of [2, 3, 8, 11]) P.px(g, x, 1, '#ffffff');
  const m = numMask(String(v));
  const nx = Math.round((W - m[0].length) / 2);
  drawMask(g, m, nx + 1, 3, T.out);
  drawMask(g, m, nx, 2, T.ink);
  P.rect(g, 2, 11, 9, 2, T.dd);
  P.rect(g, 2, 11, Math.max(1, Math.round(((v + 2) / 14) * 9)), 2, '#ffffff');
  return c;
}

// tuile miniature (téléphone, table pleine) : 9 × 11 px, chiffre 3×5
function faceMini(v) {
  const T = tone(v);
  const [c, g] = P.mk(9, 11);
  P.rect(g, 0, 0, 9, 10, T.c);
  P.rect(g, 0, 0, 9, 1, tier(v) === 'neg' ? '#ffffff' : T.l);
  P.rect(g, 0, 10, 9, 1, T.dd);
  P.text(g, String(v), 4.5, 3, T.ink, { align: 'center' });
  return c;
}

// carte cachée : bloc de glace opaque, flocon gravé, chapeau de neige
function back(W, H, FH) {
  const [c, g] = P.mk(W, H);
  P.vgrad(g, 0, 0, W, FH, ['#bfe6f6', '#8cc6e6']);
  P.veil(g, 0, 0, W, FH, '#dff3fb', (x, y) => Math.max(0, P.fbm2(x * 0.16, y * 0.16, 21, 2) - 0.42) * 2.4);
  if (W > 20) {
    for (let i = 0; i < 8; i++) { P.px(g, 4 + i, 36 - i, '#eaf8ff'); P.px(g, 20 + i, 14 - i, '#eaf8ff'); }
    g.drawImage(P.spr(FLAKE_BIG, { w: '#eefaff', c: '#eefaff' }), 10, 16);
    g.drawImage(P.spr(FLAKE_BIG, { w: '#5a9fd0', c: '#3f78b4' }), 9, 15);
  } else if (W > 10) {
    P.rect(g, 6, 6, 1, 5, '#5a9fd0');
    P.rect(g, 4, 8, 5, 1, '#5a9fd0');
    for (const [x, y] of [[5, 7], [7, 7], [5, 9], [7, 9]]) P.px(g, x, y, '#7fb8de');
  } else {
    P.rect(g, 4, 4, 1, 3, '#5a9fd0');
    P.rect(g, 3, 5, 3, 1, '#5a9fd0');
  }
  P.rect(g, 0, 0, 1, FH, '#eaf8ff');
  P.rect(g, W - 1, 0, 1, FH, '#5a9fd0');
  P.rect(g, 0, FH - 1, W, 1, '#5a9fd0');
  P.rect(g, 0, FH, W, H - FH, '#3f78b4');
  P.rect(g, 0, H - 1, W, 1, '#2a5a94');
  snowCap(g, W, W > 20 ? 4 : W > 10 ? 2 : 1, W);
  return c;
}

// emplacement d'une colonne brisée : l'eau noire, au fond d'un trou aux bords ébréchés
function gone(W, H) {
  const [c, g] = P.mk(W, H);
  const r = P.rng(W * 7);
  P.rect(g, 0, 0, W, H, '#0a1a40');
  for (let i = 0; i < (W * H) / 60; i++) P.rect(g, r.int(2, Math.max(2, W - 5)), r.int(3, H - 3), r.int(2, 3), 1, r.chance(0.3) ? '#1f6f7c' : '#14305e');
  for (let x = 0; x < W; x++) {
    P.rect(g, x, 0, 1, P.hash(x, 0, W) < 0.35 ? 2 : 1, '#8fd0ea');
    const b = P.hash(x, 1, W) < 0.35 ? 2 : 1;
    P.rect(g, x, H - b, 1, b, '#5aa0d4');
  }
  for (let y = 0; y < H; y++) {
    P.rect(g, 0, y, P.hash(y, 2, W) < 0.35 ? 2 : 1, 1, '#8fd0ea');
    const b = P.hash(y, 3, W) < 0.35 ? 2 : 1;
    P.rect(g, W - b, y, b, 1, '#5aa0d4');
  }
  P.rect(g, 0, 0, W, 1, '#dff6ff');
  P.rect(g, 0, 0, 1, H, '#dff6ff');
  return c;
}

// Planche de 7 images : le bloc se fissure, les éclats s'écartent et tombent, puis plus rien.
function crackSheet(src, seed) {
  const w = src.width;
  const h = src.height;
  const N = 7;
  const [c, g] = P.mk(w * N, h);
  const r = P.rng(seed);
  const seeds = Array.from({ length: w > 20 ? 7 : 5 }, () => [r.range(0.1, 0.9) * w, r.range(0.1, 0.9) * h]);
  const cell = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let best = 0;
      let bd = Infinity;
      seeds.forEach(([sx, sy], i) => { const d = (x - sx) ** 2 + (y - sy) ** 2 * 0.8; if (d < bd) { bd = d; best = i; } });
      cell[y * w + x] = best;
    }
  }
  const edge = (x, y) => (x + 1 < w && cell[y * w + x + 1] !== cell[y * w + x]) || (y + 1 < h && cell[(y + 1) * w + x] !== cell[y * w + x]);
  const data = src.getContext('2d').getImageData(0, 0, w, h).data;
  const cx = w / 2;
  const cy = h / 2;
  const SPREAD = [0, 0, 1.5, 3.5, 6, 9];
  const FALL = [0, 0, 0, 1, 3, 6];
  const KEEP = [1, 1, 1, 0.8, 0.5, 0.25];
  for (let f = 0; f < N - 1; f++) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (data[i * 4 + 3] === 0) continue;
        if (KEEP[f] < 1 && P.hash(x, y, f) > KEEP[f]) continue;
        const [sx, sy] = seeds[cell[i]];
        const dl = Math.hypot(sx - cx, sy - cy) || 1;
        const nx = Math.round(x + ((sx - cx) / dl) * SPREAD[f]);
        const ny = Math.round(y + ((sy - cy) / dl) * SPREAD[f] + FALL[f]);
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        let col = P.hex(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
        if (edge(x, y)) {
          if (f === 0) { if (Math.hypot(x - cx, y - cy) < Math.max(w, h) * 0.3) col = '#1c4a86'; }
          else col = f === 1 ? '#0c2a5c' : '#f4fcff';
        }
        P.px(g, f * w + nx, ny, col);
      }
    }
  }
  return c;
}

// braises qui montent le long des tuiles brûlantes (3 images), givre qui scintille sur les gelées (2 images)
function sparksSheet() {
  const [c, g] = P.mk(31 * 3, 43);
  const r = P.rng(5);
  const pts = Array.from({ length: 6 }, (_, i) => [i % 2 ? r.int(27, 29) : r.int(9, 10), r.int(8, 37), r.chance(0.5)]);
  for (let f = 0; f < 3; f++) {
    for (const [x, y, tall] of pts) {
      const yy = y - f * 4;
      if (yy < 2) continue;
      P.px(g, f * 31 + x, yy, f === 2 ? '#ff9a42' : '#fff3a8');
      if (tall && f < 2) P.px(g, f * 31 + x, yy + 1, '#ffb347');
    }
  }
  return c;
}
function frostSheet() {
  const [c, g] = P.mk(31 * 2, 43);
  const star = (x, y) => { P.rect(g, x - 1, y, 3, 1, '#ffffff'); P.rect(g, x, y - 1, 1, 3, '#ffffff'); };
  star(28, 21); P.px(g, 28, 37, '#c8ecf8'); P.px(g, 2, 13, '#c8ecf8');
  star(31 + 2, 13); star(31 + 28, 37); P.px(g, 31 + 28, 21, '#c8ecf8');
  return c;
}

// ---------------------------------------------------------------------------
// Illustrations : la table
// ---------------------------------------------------------------------------
// trou dans la glace d'où sort la pioche
function holeArt() {
  const [c, g] = P.mk(48, 20);
  P.ellipse(g, 24, 10, 23, 9, '#bfe6f6');
  P.ellipse(g, 24, 11, 21, 7, '#3f78b4');
  P.ellipse(g, 24, 12, 20, 6, '#071432');
  P.rect(g, 9, 13, 6, 1, '#1a4a7a');
  P.rect(g, 31, 15, 8, 1, '#1a4a7a');
  P.rect(g, 19, 16, 5, 1, '#35d68a');
  P.rect(g, 6, 5, 9, 1, '#ffffff');
  P.rect(g, 30, 3, 8, 1, '#ffffff');
  return c;
}
// traîneau de bois vu du dessus : deux patins, des lattes, la corde
function sledArt() {
  const [c, g] = P.mk(39, 52);
  const wood = '#a86a3c';
  const lt = '#d4975a';
  const dk = '#6b3d1e';
  for (const y of [5, 15, 25, 35, 45]) {
    P.rect(g, 2, y, 35, 4, wood);
    P.rect(g, 2, y, 35, 1, lt);
    P.rect(g, 2, y + 3, 35, 1, dk);
  }
  for (const x of [0, 35]) {
    P.rect(g, x, 0, 4, 50, wood);
    P.rect(g, x, 0, 1, 50, lt);
    P.rect(g, x + 3, 0, 1, 50, dk);
    P.rect(g, x + 1, 50, 2, 2, dk);
    for (const y of [3, 13, 23, 33, 43]) P.px(g, x + 2, y + 3, '#2a1208');
  }
  for (let x = 12; x < 27; x++) P.px(g, x, 50 + (x > 15 && x < 23 ? 1 : 0), '#e8d3a8');
  return P.outline(c, '#2a1208');
}
// congère qui coiffe le haut des cadres (bande répétable)
function snowStrip() {
  const [c, g] = P.mk(48, 7);
  for (let x = 0; x < 48; x++) {
    const top = Math.max(1, Math.round(1.4 + Math.sin((x / 48) * Math.PI * 4) * 0.7 - (P.hash(x >> 1, 2, 3) < 0.2 ? 1 : 0)));
    const bot = 5 + Math.round(Math.sin((x / 48) * Math.PI * 6 + 1) * 0.8) + (P.hash(x >> 1, 5, 3) < 0.16 ? 1 : 0);
    P.px(g, x, top - 1, INK);
    P.rect(g, x, top, 1, bot - top, '#ffffff');
    P.px(g, x, Math.min(6, bot), '#b4dcf0');
  }
  return c;
}
// rafales de neige de la pancarte « DERNIER TOUR »
function gustTile() {
  const [c, g] = P.mk(32, 8);
  for (const [x, y, w] of [[1, 1, 5], [14, 3, 7], [26, 2, 3], [7, 6, 4], [21, 6, 6]]) P.rect(g, x, y, w, 1, 'rgba(244,252,255,.5)');
  return c;
}
// glace polie du tapis : reflets en biais, longues craquelures ramifiées, bulles
function iceFelt() {
  const N = 96;
  const c = P.tex.blotch(N, N, { colors: ['#1c5286', '#184878', '#215c96'], seed: 31, scale: 0.05, amount: 0.8 });
  const g = c.getContext('2d');
  const put = (x, y, col) => P.px(g, ((Math.round(x) % N) + N) % N, ((Math.round(y) % N) + N) % N, col);
  for (const [gx, gy, len] of [[12, 34, 12], [58, 22, 9], [70, 80, 14], [30, 76, 8]]) {
    for (let k = 0; k < 3; k++) for (let i = 0; i < len - k * 3; i++) put(gx + i + k * 4, gy - i, '#2769a4');
  }
  const r = P.rng(77);
  const crack = (x, y, ang, len, depth) => {
    for (let n = 0; n < len; n++) {
      put(x, y, n % 3 ? '#4f93c8' : '#9fd8f0');
      put(x, y + 1, '#123e6c');
      ang += r.range(-0.5, 0.5);
      if (r.chance(0.12)) ang += r.sign() * 0.9;
      x += Math.cos(ang);
      y += Math.sin(ang) * 0.7;
      if (depth < 2 && r.chance(0.07)) crack(x, y, ang + r.sign() * r.range(0.6, 1.2), r.int(6, 16), depth + 1);
    }
  };
  crack(8, 20, 0.3, 58, 0);
  crack(64, 66, -2.6, 46, 0);
  crack(30, 92, -0.9, 34, 0);
  for (let i = 0; i < 14; i++) put(r.int(0, N), r.int(0, N), '#bfe6f6');
  return c;
}
// cadre en blocs de glace : chaque côté a ses anneaux (de l'extérieur vers l'intérieur), la neige coiffe le haut
function iceFrame(t, sides, round) {
  const B = sides.top.length;
  return t.frame(new Array(B).fill(INK), {
    corner: (g, S) => {
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const d = [y, S - 1 - y, x, S - 1 - x];
          const i = Math.min(...d);
          if (i >= B) { g.clearRect(x, y, 1, 1); continue; }
          P.px(g, x, y, sides[i === d[0] ? 'top' : i === d[1] ? 'bottom' : i === d[2] ? 'left' : 'right'][i]);
        }
      }
      // coins en escalier
      for (const [fx, fy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        for (let k = 0; k < round; k++) for (let j = 0; j < round - k; j++) g.clearRect(fx ? S - 1 - j : j, fy ? S - 1 - k : k, 1, 1);
        for (let k = 0; k <= round; k++) P.px(g, fx ? S - 1 - (round - k) : round - k, fy ? S - 1 - k : k, INK);
      }
    },
  });
}

defineTheme('minimax', (t) => {
  const css = [];
  const mini = [];
  for (const v of VALUES) {
    css.push(`.mm[data-v="${v}"]{background-image:${t.img(face(v), 2)}}`);
    css.push(`.mm.small[data-v="${v}"]{background-image:${t.img(faceSmall(v), 2)}}`);
    mini.push(`.mm-crowd .mm.small[data-v="${v}"]{background-image:${t.img(faceMini(v), 2)}}`);
  }
  // blocs cachés, trous, planches d'animation : en trois tailles
  const sizes = [['', 31, 43, 40, css], ['.small', 13, 16, 14, css], ['.small', 9, 11, 10, mini]];
  sizes.forEach(([sel, W, H, FH, out], n) => {
    const pre = out === mini ? '.mm-crowd ' : '';
    const bk = back(W, H, FH);
    out.push(`${pre}.mm.back${sel}{background-image:${t.img(bk, 2)}}`);
    out.push(`${pre}.mm.mm-gone${sel}{background-image:${t.img(gone(W, H), 2)}}`);
    out.push(`${pre}.mm.mm-crack${sel}::before{background-image:${t.img(crackSheet(bk, 5 + n), 2)}}`);
    out.push(`${pre}.mm.mm-shatter${sel}::before{background-image:${t.img(crackSheet(P.tint(bk, '#eaffff', 0.72), 9 + n), 2)}}`);
  });
  css.push(`@media (max-width:560px){${mini.join('')}}`);
  // les chiffres sont dessinés dans les tuiles : le texte de secours s'efface (il reste lu par les lecteurs d'écran)
  css.push('.card.mm .mm-v{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}');

  const panel = t.P.tex.blotch(48, 48, { colors: ['#14224c', '#101b40', '#192c5c'], seed: 12, scale: 0.09, amount: 0.9 });
  const pg = panel.getContext('2d');
  for (const [x, y] of [[9, 7], [31, 20], [18, 38], [41, 41]]) { // cristaux de givre
    P.px(pg, x, y, '#2c4a86');
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) P.px(pg, x + dx, y + dy, '#213a70');
  }
  return {
    frame: iceFrame(t, {
      top: [INK, '#ffffff', '#f4fcff', '#b4dcf0', INK],
      left: [INK, '#dff6ff', '#8fd0ea', '#5aa0d4', INK],
      right: [INK, '#8fd0ea', '#5aa0d4', '#3668a6', INK],
      bottom: [INK, '#5aa0d4', '#3668a6', '#22427c', INK],
    }, 2),
    frame2: iceFrame(t, { top: [INK, '#f4fcff', INK], left: [INK, '#8fd0ea', INK], right: [INK, '#5aa0d4', INK], bottom: [INK, '#3668a6', INK] }, 1),
    // cadre du joueur actif : la lueur de l'aurore
    frame3: t.frame([INK, ['#e4fff0', '#2bb8b0'], ['#7ff5c8', '#1f7f8f']], { round: 1 }),
    'felt-frame': t.frame([INK, ['#eaf8ff', '#5aa0d4'], ['#8fd0ea', '#3668a6'], INK], {
      corner: (g, S, B) => {
        for (const [x, y] of [[0, 0], [S - B, 0], [0, S - B], [S - B, S - B]]) {
          P.rect(g, x, y, B, B, INK);
          P.rect(g, x + 1, y + 1, B - 2, B - 2, '#c8ecf8');
          P.px(g, x + 1, y + 1, '#ffffff');
          P.px(g, x + B - 2, y + B - 2, '#5aa0d4');
        }
      },
    }),
    tex: panel,
    tex2: t.P.tex.speckle(32, 32, '#0e1838', ['#0b1330', '#13224a'], 0.1, 4),
    felt: iceFelt(),
    css: css.join('\n'),
    vars: {
      '--mm-snow': t.img(snowStrip(), 3),
      '--mm-hole': t.img(holeArt(), 2),
      '--mm-sled': t.img(sledArt(), 2),
      '--mm-gust': t.img(gustTile(), 3),
      '--mm-sparks': t.img(sparksSheet(), 2),
      '--mm-frost': t.img(frostSheet(), 2),
    },
  };
});

// ---------------------------------------------------------------------------
// État local
// ---------------------------------------------------------------------------
// Mode local : 'take' (défausse prise, choisir la carte à remplacer),
// 'swap' (carte piochée à échanger) ou 'flip' (défausser la piochée et retourner une carte cachée)
let mode = null;
let lastTurnKey = null;
let lastDrawn = null;
let seen = null; // ce qui était à l'écran au rendu précédent : pour n'animer que ce qui change

const cls = (list) => list.filter(Boolean).join(' ');
const snap = (v) => ({
  round: v.round, phase: v.phase, turn: v.turn, drawn: v.drawn, discardTop: v.discardTop,
  cells: new Map(v.players.map((p) => [p.id, p.cells.map((c) => (c == null ? null : c.up ? c.v : 'h'))])),
});

// Ce qui a changé depuis le rendu précédent : case « joueur:n » -> { kind: deal | crack | swap | shatter, delay, was }
function changes(prev, v) {
  const out = new Map();
  const untouched = v.players.every((p) => p.revealed === 0 && p.cells.every((c) => c && !c.up));
  if ((prev ? prev.round !== v.round : v.phase === 'reveal') && untouched) {
    // nouvelle donne : les blocs tombent un à un
    for (const p of v.players) p.cells.forEach((_, k) => out.set(`${p.id}:${k}`, { kind: 'deal', delay: k * 45 }));
    return out;
  }
  if (!prev || prev.round !== v.round) return out;
  const ending = prev.phase === 'play' && v.phase !== 'play'; // fin de manche : tout se retourne
  for (const p of v.players) {
    const old = prev.cells.get(p.id);
    if (!old) continue;
    p.cells.forEach((cell, k) => {
      const was = old[k];
      const key = `${p.id}:${k}`;
      if (cell == null) {
        if (was === null) return;
        // colonne brisée : la valeur commune des cartes qu'on y voyait
        const col = k % COLS;
        const vals = [col, col + COLS, col + 2 * COLS].map((i) => old[i]).filter((x) => typeof x === 'number');
        const common = vals.find((x) => vals.filter((y) => y === x).length >= Math.min(2, vals.length));
        out.set(key, { kind: 'shatter', was: common ?? null, delay: Math.floor(k / COLS) * 80 });
      } else if (cell.up && was === 'h') {
        const acting = !ending && prev.phase === 'play' && prev.turn === p.id;
        const placed = acting && (prev.drawn != null ? cell.v === prev.drawn && v.discardTop !== prev.drawn : cell.v === prev.discardTop);
        out.set(key, placed ? { kind: 'swap' } : { kind: 'crack', delay: ending ? k * 40 : 0 });
      } else if (cell.up && typeof was === 'number' && was !== cell.v) out.set(key, { kind: 'swap' });
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Rendu
// ---------------------------------------------------------------------------
const hintKind = (h) => (h === 'COLONNE !' ? 'col' : h === '?' ? 'unk' : h[0] === '+' ? 'up' : h === '0' ? 'same' : 'down');

// Tuile MINIMAX : face (une valeur), bloc de glace (carte cachée) ou trou (colonne brisée)
function mmCard(cell, { tag = 'div', i = null, small = false, can = false, hint = '', pick = false, a = null, last = false, title = '', extra = '', attr = '' } = {}) {
  const attrs = `${i != null ? ` data-cell="${i}"` : ''}${attr ? ` ${attr}` : ''}${a && a.delay ? ` style="--d:${a.delay}ms"` : ''}`;
  const btn = tag === 'button' ? ` type="button" ${can ? '' : 'disabled'}` : '';
  if (cell == null) {
    const ghost = a && a.kind === 'shatter'
      ? `<i class="${cls(['card', 'mm', 'mm-ghost', small && 'small', a.was == null && 'back'])}"${a.was == null ? '' : ` data-v="${a.was}"`}></i>` : '';
    return `<div class="${cls(['card', 'mm', 'mm-gone', small && 'small', ghost && 'mm-shatter'])}"${attrs} title="COLONNE ÉLIMINÉE">${ghost}</div>`;
  }
  const anim = a && { crack: 'mm-crack', swap: 'mm-swap', deal: 'mm-deal' }[a.kind];
  const hintTag = hint ? `<span class="mm-hint ${hintKind(hint)}">${hint}</span>` : '';
  const what = cell.up ? `VALEUR ${cell.v}` : 'CARTE CACHÉE';
  const common = `${attrs}${btn} title="${title || what}" aria-label="${title ? `${what} : ${title}` : what}"`;
  if (!cell.up) {
    return `<${tag} class="${cls(['card', 'back', 'mm', small && 'small', can && 'playable', pick && 'pick', anim, extra])}"${common}>${hintTag}</${tag}>`;
  }
  return `<${tag} class="${cls(['card', 'mm', 't-' + tier(cell.v), small && 'small', can && 'playable', pick && 'pick', last && 'mm-lastmove', anim, extra])}" data-v="${cell.v}"${common}><span class="mm-v">${cell.v}</span>${hintTag}</${tag}>`;
}

const grid = (p, opts) => `<div class="mm-grid ${opts.small ? 'small' : ''}">${p.cells.map((c, i) => opts.cell(c, i)).join('')}</div>`;

// La carte v posée en case i compléterait-elle une colonne identique ?
function completesColumn(p, i, v) {
  const col = i % COLS;
  return [col, col + COLS, col + 2 * COLS].every((k) => (k === i ? true : p.cells[k] && p.cells[k].up && p.cells[k].v === v));
}

function hintFor(p, i, v) {
  const c = p.cells[i];
  if (completesColumn(p, i, v)) return 'COLONNE !';
  if (!c.up) return '?';
  const d = v - c.v;
  return d > 0 ? `+${d}` : String(d);
}

const lab = (long, short) => `<em class="mm-lab" data-short="${short}">${long}</em>`;
function stats(p, v, mine) {
  return `<div class="seat-stats mm-stats">
    <span>${lab('VISIBLE', 'VIS')} <b>${p.visible}</b></span>
    ${mine ? `<span>${lab('CACHÉES', 'CACH')} <b>${p.hidden}</b></span>` : ''}
    <span>${lab('TOTAL', 'TOT')} <b>${p.total}</b></span>
    ${!mine && v.phase === 'reveal' ? `<span>${lab('DÉPART', 'DÉP')} <b>${Math.min(p.revealed, v.reveal)}/${v.reveal}</b></span>` : ''}
  </div>`;
}
// le total, en thermomètre : plein quand la limite est atteinte
function gauge(p, v) {
  const pc = Math.max(0, Math.min(100, Math.round((p.total / v.limit) * 100)));
  return `<div class="mm-gauge ${pc >= 67 ? 'g-hot' : pc >= 34 ? 'g-warm' : ''}" role="img" title="TOTAL ${p.total} / ${v.limit}" aria-label="Total ${p.total} sur ${v.limit}"><i style="width:${pc}%"></i></div>`;
}
const isLast = (v, p, i) => !!v.last && v.last.pid === p.id && v.last.cell === i;

function seat(p, v, c, anim) {
  const turn = v.turn === p.id && v.phase === 'play';
  const off = !c.online(p.id);
  return `<div class="seat mm-seat ${turn ? 'turn' : ''}" data-pid="${p.id}">
    <div class="seat-head">${c.chip(p.id)}${v.closer === p.id ? '<span class="tag mm-tag-close" title="A tout retourné">FERMÉ</span>' : ''}</div>
    ${stats(p, v, false)}
    ${grid(p, { small: true, cell: (cell, i) => mmCard(cell, { small: true, i, a: anim.get(`${p.id}:${i}`), last: isLast(v, p, i) }) })}
    ${gauge(p, v)}
    ${off && v.phase !== 'score' && v.phase !== 'over' ? '<span class="tiny muted">ABSENT</span>' : ''}
  </div>`;
}

function status(v, c, meP) {
  const myTurn = v.turn === c.me;
  switch (v.phase) {
    case 'reveal':
      if (meP && meP.revealed < v.reveal) return `À TOI : RETOURNE ${v.reveal - meP.revealed} CARTE${v.reveal - meP.revealed > 1 ? 'S' : ''} DE TA GRILLE`;
      return 'ON ATTEND QUE TOUT LE MONDE RETOURNE 2 CARTES…';
    case 'play': {
      if (!myTurn) {
        const what = v.drawn != null ? `A PIOCHÉ UN ${v.drawn} ET RÉFLÉCHIT…` : 'JOUE…';
        return `${c.name(v.turn)} ${what}`;
      }
      if (v.drawn != null) {
        if (mode === 'flip') return `À TOI : CHOISIS LA CARTE CACHÉE À RETOURNER (LE ${v.drawn} VA À LA DÉFAUSSE)`;
        return `À TOI : CHOISIS LA CARTE À REMPLACER PAR LE ${v.drawn}`;
      }
      if (mode === 'take') return `À TOI : CHOISIS LA CARTE À REMPLACER PAR LE ${v.discardTop}`;
      return 'À TOI : PIOCHE, OU PRENDS LA CARTE DE LA DÉFAUSSE';
    }
    case 'score': return 'FIN DE LA MANCHE';
    default: return '';
  }
}

function results(v, c) {
  const best = Math.min(...v.results.map((r) => r.score));
  const rows = [...v.results].sort((a, b) => a.total - b.total).map((r) => `
    <tr class="${cls([r.doubled ? 'lost' : 'ok', r.score === best && 'mm-best'])}" data-pid="${r.pid}">
      <td class="r-name">${c.chip(r.pid, { you: false })}${r.closer ? ' <span class="tag mm-tag-close">FERMÉ</span>' : ''}</td>
      <td>${r.raw}</td>
      <td>${r.doubled ? '×2 !' : '-'}</td>
      <td>${r.score > 0 ? '+' : ''}${r.score}</td>
      <td><b>${r.total}</b></td>
    </tr>`).join('');
  return `<table class="results mm-results">
    <thead><tr><th></th><th>MANCHE</th><th>DOUBLÉ</th><th>POINTS</th><th>TOTAL</th></tr></thead>
    <tbody>${rows}</tbody></table>
    <p class="muted tiny center">LA PARTIE S’ARRÊTE À ${v.limit} POINTS. LE PLUS PETIT TOTAL GAGNE.</p>
    ${c.seated && v.phase === 'score' ? '<button class="btn btn-big btn-green" data-next>MANCHE SUIVANTE</button>' : ''}`;
}

function render(root, c) {
  const v = c.view;
  const meP = v.players.find((p) => p.id === c.me);
  const i = v.players.findIndex((p) => p.id === c.me);
  const others = i < 0 ? v.players : [...v.players.slice(i + 1), ...v.players.slice(0, i)];
  const myTurn = v.phase === 'play' && v.turn === c.me;

  // mode cohérent avec l'état serveur
  if (!myTurn) mode = null;
  else if (v.drawn != null && mode !== 'flip') mode = 'swap';
  else if (v.drawn == null && mode !== 'take') mode = null;
  if (mode === 'flip' && meP && meP.hidden === 0) mode = 'swap';
  const drawnFresh = v.drawn != null && v.drawn !== lastDrawn;
  lastDrawn = v.drawn;

  // ce qui a bougé depuis le dernier rendu s'anime (une seule fois)
  const anim = changes(seen, v);
  const discFresh = !!seen && seen.round === v.round && v.discardTop != null
    && (seen.discardTop !== v.discardTop || (seen.turn !== v.turn && seen.phase === 'play'));
  seen = snap(v);

  // le décor suit la manche : l'aurore enfle à mesure que les cartes se retournent, le vent se lève au dernier tour
  const shown = v.players.reduce((t, p) => t + p.cells.filter((x) => !x || x.up).length, 0);
  c.scene.param('aurora', shown / (v.players.length * 12));
  c.scene.param('blizzard', v.closer && v.phase === 'play' ? 1 : 0);

  // ma grille : quelles cases sont cliquables, et avec quel aperçu
  const placing = mode === 'take' ? v.discardTop : mode === 'swap' ? v.drawn : null;
  const myCell = (cell, k) => {
    const a = anim.get(`${c.me}:${k}`);
    const last = isLast(v, meP, k);
    if (!cell) return mmCard(null, { i: k, a });
    if (v.phase === 'reveal') {
      const can = meP.revealed < v.reveal && !cell.up;
      return mmCard(cell, { tag: 'button', i: k, can, pick: can, a, last, title: can ? 'RETOURNER CETTE CARTE' : '' });
    }
    if (myTurn && placing != null) {
      return mmCard(cell, { tag: 'button', i: k, can: true, pick: true, a, last, hint: hintFor(meP, k, placing), title: `REMPLACER PAR LE ${placing}` });
    }
    if (myTurn && mode === 'flip') {
      const can = !cell.up;
      return mmCard(cell, { tag: 'button', i: k, can, pick: can, a, last, title: can ? 'RETOURNER CETTE CARTE' : '' });
    }
    return mmCard(cell, { i: k, a, last });
  };

  const canDraw = myTurn && v.drawn == null && mode !== 'take';
  const canTake = myTurn && v.drawn == null && v.discardTop != null;
  const lastRound = v.closer && v.phase === 'play';
  const absent = v.players.filter((p) => !c.online(p.id) && (
    (v.phase === 'reveal' && p.revealed < v.reveal) || (v.phase === 'play' && v.turn === p.id)));

  let controls = '';
  if (v.phase === 'score' || v.phase === 'over') {
    controls = results(v, c);
  } else if (myTurn && v.drawn != null) {
    controls = `<div class="actions-row">
      <button class="btn ${mode === 'swap' ? 'btn-green' : 'btn-dark'}" data-mode="swap" aria-pressed="${mode === 'swap'}">ÉCHANGER AVEC UNE CARTE</button>
      <button class="btn ${mode === 'flip' ? 'btn-green' : 'btn-dark'}" data-mode="flip" aria-pressed="${mode === 'flip'}" ${meP.hidden ? '' : 'disabled'}>DÉFAUSSER ET RETOURNER</button>
    </div>`;
  } else if (myTurn && mode === 'take') {
    controls = '<div class="actions-row"><button class="btn btn-dark" data-cancel>ANNULER</button></div>';
  }
  if (c.seated && absent.length) {
    controls += `<div class="actions-row"><button class="btn btn-small btn-yellow" data-afk>JOUER POUR ${absent.length > 1 ? 'LES ABSENTS' : c.name(absent[0].id) + ' (ABSENT)'}</button></div>`;
  }

  root.innerHTML = `
    <div class="g-head">
      <span class="round-label">MANCHE ${v.round}</span>
      <span class="muted tiny">LE PLUS BAS GAGNE · FIN À ${v.limit} PTS</span>
    </div>
    <div class="seats mm-seats ${others.length > 3 ? 'mm-crowd' : ''}">${others.map((p) => seat(p, v, c, anim)).join('')}</div>
    <div class="felt mm-felt">
      <div class="mm-pile mm-deck">
        <button class="pile ${canDraw ? 'can' : ''}" data-draw type="button" ${canDraw ? '' : 'disabled'} title="PIOCHE : ${v.deckCount} CARTE${v.deckCount > 1 ? 'S' : ''}" aria-label="Pioche : ${v.deckCount} carte${v.deckCount > 1 ? 's' : ''}">
          ${v.deckCount ? `<div class="card back mm mm-stack" data-h="${v.deckCount > 60 ? 3 : v.deckCount > 20 ? 2 : 1}"><span>${v.deckCount}</span></div>` : '<div class="card empty"></div>'}
        </button>
        <span class="slot-name">PIOCHE</span>
      </div>
      ${v.drawn != null ? `<div class="mm-pile mm-drawn">
        ${mmCard({ v: v.drawn, up: true }, { extra: drawnFresh ? 'mm-fresh' : '' })}
        <span class="slot-name">PIOCHÉE PAR ${c.name(v.turn)}</span>
      </div>` : ''}
      <div class="mm-pile mm-disc">
        <div class="mm-sled">${v.discardTop != null
          ? mmCard({ v: v.discardTop, up: true }, { tag: 'button', can: canTake, pick: mode === 'take', attr: 'data-discard', extra: discFresh ? 'mm-land' : '', title: canTake ? 'PRENDRE CETTE CARTE' : 'DÉFAUSSE' })
          : '<div class="card empty"></div>'}</div>
        <span class="slot-name">DÉFAUSSE</span>
      </div>
      ${lastRound ? `<div class="mm-last"><b>DERNIER TOUR !</b><small>${c.name(v.closer)} A TOUT RETOURNÉ</small></div>` : ''}
    </div>
    <div class="status ${myTurn || (v.phase === 'reveal' && meP && meP.revealed < v.reveal) ? 'my-turn' : ''}">${status(v, c, meP)}</div>
    ${controls}
    ${meP ? `<div class="my-zone">
      <div class="seat mine mm-me ${myTurn ? 'turn' : ''}" data-pid="${meP.id}">
        <div class="seat-head">${c.chip(meP.id)}${v.closer === meP.id ? '<span class="tag mm-tag-close">FERMÉ</span>' : ''}</div>
        ${stats(meP, v, true)}
        ${gauge(meP, v)}
      </div>
      <div class="mm-mine" data-pid="${meP.id}">${grid(meP, { cell: myCell })}</div>
    </div>` : '<p class="muted tiny center">TU REGARDES CETTE PARTIE.</p>'}
  `;

  // lecteur de règles : un clic du pointeur de démonstration ne doit pas remonter jusqu'à la vidéo (il la mettrait en pause)
  if (c.demo) root.onclick = (e) => e.stopPropagation();
  $('[data-draw]', root)?.addEventListener('click', () => { if (canDraw) c.act({ type: 'draw' }); });
  $('[data-discard]', root)?.addEventListener('click', () => {
    if (!canTake) return;
    mode = mode === 'take' ? null : 'take';
    c.sfx.click();
    render(root, c);
  });
  for (const b of $$('[data-mode]', root)) {
    b.addEventListener('click', () => { mode = b.dataset.mode; c.sfx.click(); render(root, c); });
  }
  $('[data-cancel]', root)?.addEventListener('click', () => { mode = null; render(root, c); });
  for (const b of $$('.mm-mine button[data-cell]:not(:disabled)', root)) {
    b.addEventListener('click', () => {
      const cell = Number(b.dataset.cell);
      if (v.phase === 'reveal') c.act({ type: 'reveal', cell });
      else if (mode === 'take') { mode = null; c.act({ type: 'swap', cell, from: 'discard' }); }
      else if (mode === 'swap') c.act({ type: 'swap', cell });
      else if (mode === 'flip') c.act({ type: 'flip', cell });
    });
  }
  $('[data-next]', root)?.addEventListener('click', () => c.act({ type: 'next' }));
  $('[data-afk]', root)?.addEventListener('click', () => c.act({ type: 'afk' }));

  const key = `${v.round}:${v.turn}:${v.phase}`;
  if (myTurn && key !== lastTurnKey) c.sfx.turn();
  lastTurnKey = key;
}

// ---------------------------------------------------------------------------
// Effets
// ---------------------------------------------------------------------------
const cellEl = (pid, k) => $(`.mm-mine[data-pid="${pid}"] [data-cell="${k}"]`) || $(`.mm-seat[data-pid="${pid}"] [data-cell="${k}"]`);
const seatEl = (pid) => $(`.mm-seat[data-pid="${pid}"]`) || $(`.mm-me[data-pid="${pid}"]`);
const discardEl = () => $('[data-discard]') || $('.mm-sled');
const ICE = ['#f4fcff', '#c8ecf8', '#8fd0ea', '#5aa0d4'];
const AURORA = ['#7ff5c8', '#62f0a4', '#a4f4ff', '#c8a8ff', '#ffffff'];
const later = (fn, ms = 70) => setTimeout(fn, ms);

// le bloc qui se fend : éclats de glace et petite onde
function crackFx(c, pid, cell, n = 12) {
  later(() => {
    const el = cellEl(pid, cell);
    c.burstOn(el, { count: n, speed: 1.7, colors: ICE, shape: 'px', life: 34, gravity: 0.16 });
    c.fx.ringOn(el, { color: '#c8ecf8', r: 9, life: 14 });
  });
}

function onEvents(list, by, c) {
  for (const e of list) {
    const mine = e.pid === c.me;
    switch (e.type) {
      case 'reveal':
        c.sfx.flip();
        crackFx(c, e.pid, e.cell, 10);
        break;
      case 'first':
        c.sfx.turn();
        c.toast(`${mine ? 'TU COMMENCES' : c.name(e.pid) + ' COMMENCE'} (PLUS GROS TOTAL : ${e.sum})`, 2800);
        break;
      case 'draw':
        // la tuile sort du trou dans une gerbe d'eau
        c.sfx.splash();
        later(() => c.burstOn($('.mm-deck .pile'), { count: 12, speed: 1.5, colors: ['#8fd0ea', '#c8ecf8', '#35d68a'], shape: 'drop', life: 30 }));
        break;
      case 'swap': {
        c.sfx.whoosh();
        // la nouvelle tuile vole vers la grille, l'ancienne vers la défausse
        const to = cellEl(e.pid, e.cell);
        const from = e.from === 'discard' ? discardEl() : $('.mm-drawn .card') || $('.mm-deck .pile');
        c.fx.fly(from, to, { html: mmCard({ v: e.v, up: true }, { small: !mine }), ms: 340 });
        c.fx.fly(to, discardEl(), { html: mmCard({ v: e.old, up: true }), ms: 420 });
        later(() => {
          c.sfx.thud();
          c.burstOn(cellEl(e.pid, e.cell), { count: 10, speed: 1.3, colors: ICE, shape: 'snow', life: 30, gravity: 0.05 });
          const d = e.v - e.old;
          if (e.wasHidden === false && d) c.fx.floatText($(`.seat[data-pid="${e.pid}"] .mm-stats`), d > 0 ? `+${d}` : String(d), { color: d > 0 ? '#ff8a6b' : '#7ff5c8', size: 16 });
        }, 360);
        if (!mine && e.from === 'discard') c.toast(`${c.name(e.pid)} PREND LE ${e.v} DE LA DÉFAUSSE`);
        if (e.auto) c.toast(`${c.name(e.pid)} (ABSENT) A JOUÉ AUTOMATIQUEMENT`);
        break;
      }
      case 'flip':
        c.sfx.flip();
        c.fx.fly($('.mm-drawn .card') || $('.mm-deck .pile'), discardEl(), { html: mmCard({ v: e.discarded, up: true }), ms: 360 });
        crackFx(c, e.pid, e.cell);
        later(() => c.sfx.tick(), 120);
        if (e.auto) c.toast(`${c.name(e.pid)} (ABSENT) A JOUÉ AUTOMATIQUEMENT`);
        break;
      case 'column':
        // trois tuiles identiques : la colonne se brise, l'aurore s'embrase
        c.sfx.sparkle();
        c.scene.pulse('column');
        c.toast(`${mine ? 'TU ÉLIMINES' : c.name(e.pid) + ' ÉLIMINE'} UNE COLONNE DE ${e.v} !`, 2600);
        later(() => {
          c.sfx.thud();
          for (const k of [e.col, e.col + COLS, e.col + 2 * COLS]) {
            const el = cellEl(e.pid, k);
            c.burstOn(el, { count: 14, speed: 2.3, colors: ICE, shape: 'px' });
            c.burstOn(el, { count: 6, speed: 1.4, colors: ['#ffffff', '#a4f4ff'], shape: 'snow', gravity: 0.04 });
          }
          c.fx.ringOn(cellEl(e.pid, e.col + COLS), { color: '#a4f4ff', r: 26, life: 26 });
          c.fx.floatText(cellEl(e.pid, e.col), 'COLONNE !', { color: '#7ff5c8', size: mine ? 16 : 11 });
        }, 430);
        break;
      case 'close':
        // tout est retourné : la bourrasque se lève pour le dernier tour
        c.sfx.alert();
        c.sfx.whoosh();
        c.shake(2, 250);
        c.fx.rain('snow', 2600, { density: 3 });
        c.scene.pulse('last');
        c.toast(`${mine ? 'TU AS' : c.name(e.pid) + ' A'} TOUT RETOURNÉ : DERNIER TOUR !`, 3200);
        break;
      case 'roundEnd': {
        const me = e.results.find((r) => r.pid === c.me);
        const best = Math.min(...e.results.map((r) => r.score));
        const doubled = e.results.find((r) => r.doubled);
        if (doubled) {
          // le fermeur n'est pas le plus bas : avalanche
          c.toast(`${doubled.pid === c.me ? 'TES POINTS SONT DOUBLÉS' : c.name(doubled.pid) + ' : POINTS DOUBLÉS'} !`, 3200);
          c.sfx.boom();
          c.shake(3, 420);
          c.fx.flash('#e23b4e', 420);
          c.fx.rain('snow', 1500, { density: 5 });
          c.scene.pulse('double');
          later(() => c.fx.floatText($(`.mm-results tr[data-pid="${doubled.pid}"]`) || seatEl(doubled.pid), '×2 !', { color: '#ff8a6b', size: 20 }), 120);
        }
        if (!list.some((x) => x.type === 'over')) {
          if (me && me.score === best) {
            // meilleur score de la manche : aurore et pluie d'étoiles
            c.sfx.good();
            c.sfx.chime();
            c.fx.rain('stars', 1500, { colors: AURORA });
            c.scene.pulse('best');
            later(() => c.burstOn($(`.mm-results tr[data-pid="${c.me}"]`) || seatEl(c.me), { count: 24, speed: 2, colors: AURORA, shape: 'star' }), 120);
          } else {
            if (me) c.sfx.bad();
            c.scene.pulse('round');
          }
        }
        break;
      }
      case 'round':
        c.toast(`MANCHE ${e.round} : RETOURNEZ 2 CARTES !`);
        c.sfx.coin();
        c.sfx.draw(4);
        c.scene.pulse('round');
        break;
      default: break;
    }
  }
}

function reset() { mode = null; lastTurnKey = null; lastDrawn = null; seen = null; }

// pièces posées sur la tuile du jeu : du gel à la lave, et un bloc encore caché
const tile = () => `<div class="mm-tile">${mmCard({ v: -2, up: true }, { small: true })}${mmCard({ v: 0, up: true }, { small: true })}${mmCard({ up: false }, { small: true })}${mmCard({ v: 12, up: true }, { small: true })}</div>`;

export default { render, onEvents, reset, tile };
