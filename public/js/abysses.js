/* PIXEL TABLE — interface d'ABYSSES (plis coopératifs sous la mer).
   Thème : l'intérieur du petit sous-marin jaune — cadres de laiton riveté façon hublot, tôle bleu-vert patinée,
   écrans sonar verts. Les cartes sont illustrées par le code : chaque couleur a sa vraie scène marine vue par un
   hublot (CORAIL : corail branchu, ALGUE : forêt de kelp, LAGON : poisson chirurgien, SABLE : étoile de mer),
   le SONAR (atout) est un écran radar. Profondimètre où le sous-marin descend, missions sur plaquettes de laiton. */
import { $, $$ } from './core.js';
import { defineTheme } from './theme.js';
import * as P from './pix.js';

const COLOR_NAMES = { R: 'CORAIL', G: 'ALGUE', B: 'LAGON', Y: 'SABLE', S: 'SONAR' };
const KIND_SHORT = { high: '▲ MAX', low: '▼ MIN', only: '● SEULE' };
const KIND_3RD = { high: 'SA PLUS HAUTE', low: 'SA PLUS BASSE', only: 'SA SEULE' };
const TOKEN = { 1: '1', 2: '2', 3: '3', O: 'Ω' };
const INK = '#06121e';

const colorOf = (c) => c[0];
const rankOf = (c) => Number(c.slice(1));
const cardName = (c) => `${COLOR_NAMES[colorOf(c)]} ${rankOf(c)}`;
const cls = (list) => list.filter(Boolean).join(' ');

// ---------------------------------------------------------------------------
// Illustrations
// ---------------------------------------------------------------------------
const SUIT = {
  R: { name: 'CORAIL', paper: '#fde6dc', grain: '#f2cdbf', edge: '#e8566a', ink: '#8a1f3a', main: '#e8566a', light: '#ff9a7a', dark: '#a0304a', water: ['#7ad8e4', '#2f8fb8'] },
  G: { name: 'ALGUE', paper: '#e4f4da', grain: '#cbe4bd', edge: '#38a05a', ink: '#1b5a3a', main: '#38a05a', light: '#8ae070', dark: '#1a5e48', water: ['#6ad0c0', '#1f6a7a'] },
  B: { name: 'LAGON', paper: '#ddecf9', grain: '#c2d8ee', edge: '#2f7ad8', ink: '#16306e', main: '#2f7ad8', light: '#7cc8ff', dark: '#1a2a6a', water: ['#a8ecff', '#3a8ad0'] },
  Y: { name: 'SABLE', paper: '#faefcc', grain: '#ead9a6', edge: '#e0902a', ink: '#6a3a10', main: '#f07a30', light: '#ffd0a0', dark: '#a0401a', water: ['#8ae0e8', '#3aa0b8'] },
  S: { name: 'SONAR', paper: '#0b2a24', grain: '#0f3a30', edge: '#7cf5c8', ink: '#9ff5d0', main: '#7cf5c8', light: '#d8fff0', dark: '#1a6a50', water: ['#06281f', '#04140f'] },
};

// icônes 7×7 des couleurs (formes distinctes : lisibles sans les couleurs)
const ICON_ROWS = {
  R: ['c.c.c..', 'a.a.a.c', '.aaa.a.', '..b.ab.', '..bab..', '...b...', '..bbb..'],
  G: ['...c...', '..ca...', '.a.a.c.', '...ab..', '.ca.b..', '..ab.a.', '...b...'],
  B: ['..cc...', '.caaa.a', 'kcaaaaa', 'aaabaa.', '.aaaa.a', '..bb...', '.......'],
  Y: ['...c...', '...a...', 'caaaaac', '.abcba.', '..aaa..', '.aa.aa.', '.b...b.'],
  S: ['..aaa..', '.a..cb.', 'a..ccba', 'a.ac..a', 'a.....a', '.a...a.', '..aaa..'],
};
const icon = (s) => {
  const T = SUIT[s];
  return P.spr(ICON_ROWS[s], { a: T.main, b: T.dark, c: T.light, k: INK });
};

function coral(g, x, base, h, cols, r) {
  const grow = (x0, y0, ang, len, th, depth) => {
    const x1 = x0 + Math.cos(ang) * len;
    const y1 = y0 + Math.sin(ang) * len;
    P.line(g, x0, y0, x1, y1, depth === 0 ? cols[2] : cols[0], th);
    if (th === 1 && depth > 0) P.line(g, x0 - 1, y0, x1 - 1, y1, cols[0]);
    if (depth >= 3 || len < 2) { P.px(g, x1, y1, cols[1]); P.px(g, x1, y1 - 1, '#fff0e0'); return; }
    const n = r.int(2, 3);
    for (let i = 0; i < n; i++) grow(x1, y1, ang + r.range(-0.8, 0.8), len * r.range(0.6, 0.8), 1, depth + 1);
  };
  grow(x, base, -Math.PI / 2 + r.range(-0.15, 0.15), h * 0.4, 2, 0);
}

function lightRays(g, w, h, col) {
  P.veil(g, 0, 0, w, h, col, (x, y) => {
    const a = Math.abs(((x - y * 0.4) % 7 + 7) % 7 - 3) < 1 ? 0.35 : 0;
    return a * (1 - y / h);
  });
}

// scène de 17×17 vue par le hublot de la carte
function art(s, n) {
  const T = SUIT[s];
  const [c, g] = P.mk(17, 17);
  const r = P.rng(s.charCodeAt(0) * 131 + n * 17);
  P.vgrad(g, 0, 0, 17, 17, T.water);
  if (s !== 'S') lightRays(g, 17, 12, '#e8fcff');
  if (s === 'R') {
    P.ellipse(g, 8, 17, 10, 3, '#2c4c5c');
    P.rect(g, 0, 15, 17, 2, '#2c4c5c');
    P.line(g, 2, 15, 6, 14, '#4a7484');
    coral(g, 8 + r.int(-1, 1), 15, 13 + (n % 3), [T.main, T.light, T.dark], r);
    if (n % 2) { P.rect(g, 1, 3 + (n % 3), 3, 1, '#ffd84a'); P.px(g, 4, 3 + (n % 3), '#e09a2a'); }
  } else if (s === 'G') {
    P.rect(g, 0, 14, 17, 3, '#c8b07a');
    P.rect(g, 0, 14, 17, 1, '#e8d8a0');
    for (let k = 0; k < 3; k++) {
      const x0 = 3 + k * 5 + r.int(-1, 1);
      const hh = 9 + r.int(0, 5);
      for (let j = 0; j < hh; j++) {
        const x = x0 + Math.round(Math.sin(j * 0.5 + k * 2 + n) * 1.2);
        const y = 15 - j;
        P.rect(g, x, y, 2, 1, T.main);
        P.px(g, x, y, T.light);
        if (j % 3 === 1) { const sd = (j + k) % 2 ? 1 : -1; P.px(g, x + (sd > 0 ? 2 : -1), y - 1, T.light); P.px(g, x + (sd > 0 ? 3 : -2), y - 2, T.main); }
        if (j % 4 === 3) P.px(g, x + 1, y, T.dark);
      }
    }
    P.px(g, 13 - (n % 4), 3, '#e8fcff');
    P.px(g, 12 - (n % 4), 1, '#e8fcff');
  } else if (s === 'B') {
    // herbier au fond
    for (let x = 0; x < 17; x += 2) P.rect(g, x, 14 - ((x * 7 + n) % 3), 1, 4, x % 4 ? '#2a8a6a' : '#3aa07a');
    const [fc, fg] = P.mk(17, 13);
    P.ellipse(fg, 8, 6, 5, 3, T.main);
    P.ellipse(fg, 7, 5, 3, 1, T.light);
    P.line(fg, 7, 4, 10, 8, T.dark);
    P.line(fg, 8, 4, 11, 7, T.dark);
    P.line(fg, 5, 3, 10, 3, T.dark);
    P.poly(fg, [[13, 6], [16, 3], [15, 6], [16, 9]], '#ffd84a');
    P.px(fg, 4, 5, '#ffffff');
    P.px(fg, 4, 6, INK);
    P.px(fg, 3, 7, T.dark);
    P.line(fg, 7, 9, 9, 10, T.dark);
    g.drawImage(n % 2 ? fc : P.flip(fc), 0, 1 + (n % 3));
    P.px(g, n % 2 ? 2 : 14, 2, '#ffffff');
    P.px(g, n % 2 ? 1 : 15, 0, '#e8fcff');
  } else if (s === 'Y') {
    P.vgrad(g, 0, 8, 17, 9, ['#f0d890', '#c8a860']);
    for (let i = 0; i < 14; i++) P.px(g, r.int(0, 16), r.int(9, 16), r.chance(0.5) ? '#b8985a' : '#fff0c0');
    const cx = 8 + r.int(-1, 1);
    const cy = 10;
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + (k * Math.PI * 2) / 5 + (n % 2) * 0.3;
      P.line(g, cx, cy, cx + Math.cos(a) * 5, cy + Math.sin(a) * 4.2, T.main, 2);
      P.px(g, cx + Math.cos(a) * 3, cy + Math.sin(a) * 2.6, T.light);
    }
    P.rect(g, cx - 1, cy - 1, 3, 3, T.main);
    P.px(g, cx, cy, T.dark);
    // coquillage
    const sx = n % 2 ? 2 : 13;
    P.rect(g, sx, 14, 3, 2, '#f8e8d8');
    P.px(g, sx + 1, 13, '#f8e8d8');
    P.px(g, sx + 1, 15, '#c8a080');
  } else {
    // écran radar : anneaux, réticule, balayage, échos = valeur du sonar
    P.ring(g, 8, 8, 3, '#0f5a44');
    P.ring(g, 8, 8, 6, '#0f5a44');
    P.rect(g, 0, 8, 17, 1, '#0c4a38');
    P.rect(g, 8, 0, 1, 17, '#0c4a38');
    const a0 = 0.6 + n * 0.9;
    for (let k = 0; k < 10; k++) {
      const a = a0 - k * 0.09;
      P.line(g, 8, 8, 8 + Math.cos(a) * 8, 8 + Math.sin(a) * 8, k === 0 ? '#7cf5c8' : k < 4 ? '#2ad0a0' : '#147a5c');
    }
    const blips = [[4, 4], [12, 11], [5, 12], [12, 4]];
    for (let k = 0; k < n; k++) {
      const [bx, by] = blips[k];
      P.rect(g, bx - 1, by, 3, 1, '#2ad0a0');
      P.rect(g, bx, by - 1, 1, 3, '#2ad0a0');
      P.px(g, bx, by, '#ffffff');
    }
  }
  // masque rond (fenêtre du hublot, rayon 8)
  const [m, mg] = P.mk(17, 17);
  P.disc(mg, 8, 8, 8, '#000');
  mg.globalCompositeOperation = 'source-in';
  mg.drawImage(c, 0, 0);
  return m;
}

// hublot de laiton : anneau ombré, boulons, reflet
function porthole(g, cx, cy, R, inner) {
  P.disc(g, cx, cy, R + 1, '#3a2008');
  P.paint(g, cx - R - 1, cy - R - 1, 2 * R + 3, 2 * R + 3, (x, y) => {
    const dx = x - cx;
    const dy = y - cy;
    const q = dx * dx + dy * dy;
    if (q > R * R + R) return null;
    const l = (-dx - dy) / (R * 1.4) + (P.bayer(x, y) - 0.5) * 0.5;
    return l > 0.35 ? '#ffe08a' : l > -0.25 ? '#e0a840' : '#9a6418';
  });
  if (inner) g.drawImage(inner, cx - (inner.width >> 1), cy - (inner.height >> 1));
  const b = Math.round((R - 1) * 0.7);
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P.px(g, cx + sx * b, cy + sy * b, '#6a4010');
}

function face(id) {
  const s = colorOf(id);
  const n = rankOf(id);
  const T = SUIT[s];
  const [c, g] = P.mk(31, 45);
  const r = P.rng(900 + n * 31 + s.charCodeAt(0));
  P.rect(g, 0, 0, 31, 45, T.paper);
  for (let i = 0; i < 70; i++) P.px(g, r.int(1, 29), r.int(1, 43), T.grain);
  if (s === 'S') {
    // carte sonar : tôle sombre, quadrillage d'écran
    for (let y = 2; y < 44; y += 4) P.rect(g, 1, y, 29, 1, '#0d332b');
    for (let x = 3; x < 30; x += 4) P.rect(g, x, 1, 1, 43, '#0d332b');
  }
  P.box(g, 1, 1, 29, 43, T.edge);
  P.box(g, 2, 2, 27, 41, s === 'S' ? '#0b2a24' : T.paper);
  for (const [x, y] of [[3, 41], [27, 41]]) { P.px(g, x, y, T.dark); P.px(g, x, y - 1, T.light); }
  g.drawImage(P.outline(icon(s), s === 'S' ? '#04140f' : T.paper), 20, 2);
  porthole(g, 15, 24, 10, art(s, n));
  P.px(g, 11, 18, '#ffffff');
  P.px(g, 10, 19, '#ffffff');
  P.px(g, 10, 20, '#e8fcff');
  P.text(g, T.name, 15.5, 37, T.ink, { align: 'center' });
  return c;
}

function smallFace(id) {
  const s = colorOf(id);
  const T = SUIT[s];
  const [c, g] = P.mk(16, 23);
  P.rect(g, 0, 0, 16, 23, T.paper);
  P.box(g, 1, 1, 14, 21, T.edge);
  const [w, wg] = P.mk(9, 9);
  P.disc(wg, 4, 4, 4, s === 'S' ? '#04140f' : T.water[0]);
  P.rect(wg, 0, 6, 9, 3, s === 'S' ? '#04140f' : T.water[1]);
  const [m, mg] = P.mk(9, 9);
  P.disc(mg, 4, 4, 4, '#000');
  mg.globalCompositeOperation = 'source-in';
  mg.drawImage(w, 0, 0);
  mg.globalCompositeOperation = 'source-over';
  mg.drawImage(icon(s), 1, 1);
  porthole(g, 8, 15, 5, m);
  return c;
}

// dos : tôle bleu-vert rivetée, hublot central
function backFace(w, h) {
  const [c, g] = P.mk(w, h);
  P.rect(g, 0, 0, w, h, '#1d4a52');
  const r = P.rng(5);
  for (let i = 0; i < (w * h) / 10; i++) P.rect(g, r.int(0, w - 3), r.int(0, h - 1), r.int(1, 3), 1, r.chance(0.5) ? '#245a62' : '#17404a');
  P.rect(g, 0, 0, w, 1, '#3a7a82');
  P.rect(g, 0, 0, 1, h, '#3a7a82');
  P.rect(g, 0, h - 1, w, 1, '#0e2a30');
  P.rect(g, w - 1, 0, 1, h, '#0e2a30');
  for (const y of [Math.round(h * 0.22), Math.round(h * 0.78)]) { P.rect(g, 1, y, w - 2, 1, '#0e2a30'); P.rect(g, 1, y + 1, w - 2, 1, '#2f6a72'); }
  for (const [x, y] of [[2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3]]) { P.px(g, x, y, '#0a1a20'); P.px(g, x - 1, y - 1, '#6aaab2'); }
  // charnière de laiton sur le bord gauche (seule partie visible quand les dos sont en éventail)
  const bw = Math.max(3, Math.round(w * 0.16));
  P.rect(g, 1, 1, bw, h - 2, '#c8902e');
  P.rect(g, 1, 1, 1, h - 2, '#ffe08a');
  P.rect(g, bw, 1, 1, h - 2, '#6a4010');
  for (let y = 3; y < h - 2; y += 4) { P.px(g, 2, y, '#6a4010'); P.px(g, 2, y - 1, '#fff0b0'); }
  P.rect(g, bw + 1, 1, 1, h - 2, '#0e2a30');
  const R = Math.max(4, Math.round(w * 0.3));
  const [gl, gg] = P.mk(R * 2 - 3, R * 2 - 3);
  const q = R - 2;
  P.disc(gg, q, q, q, '#0e3a52');
  P.px(gg, q - 2, q - 2, '#a8f4ff');
  P.px(gg, q - 1, q - 2, '#5ab8d8');
  P.px(gg, q - 2, q - 1, '#5ab8d8');
  porthole(g, Math.floor(w / 2) + 1, Math.floor(h / 2), R, gl);
  return c;
}

// petit sous-marin du profondimètre
const GAUGE_SUB = [
  '........m...........',
  '........mmm.........',
  '......yllyy.........',
  '.....yllyyyo........',
  '.d.yyyyyyyyyyyyy....',
  'ddylllllllllllyyyy..',
  '.dyywgyywgyywgyyyyyf',
  'ddyyyyyyyyyyyyyyyyo.',
  '.d.oyyyyyyyyyyyyyo..',
  '....oooooooooooo....',
];
const CHEST = [
  '.kkkkkkkkk.',
  'kwllllllwwk',
  'kwyyyyyyywk',
  'kkkkkkkkkkk',
  'kwwwwgwwwwk',
  'kwwwgggwwwk',
  'kwwwwwwwwwk',
  'kkkkkkkkkkk',
];
const TARGET = ['..rrr..', '.rwwwr.', 'rwwrwwr', 'rwrrrwr', 'rwwrwwr', '.rwwwr.', '..rrr..'];

function coin(cols) {
  const [c, g] = P.mk(11, 11);
  P.disc(g, 5, 5, 5, '#2a1404');
  P.ball(g, 5, 5, 4, cols);
  P.ring(g, 5, 5, 3, cols[0]);
  return c;
}

defineTheme('abysses', (t) => {
  const { tex } = t.P;
  const css = [];
  const ids = [];
  for (const s of 'RGBY') for (let n = 1; n <= 9; n++) ids.push(s + n);
  for (let n = 1; n <= 4; n++) ids.push('S' + n);
  for (const id of ids) {
    css.push(`.abc[data-card="${id}"]{background-image:${t.img(face(id), 2)}}`);
    css.push(`.abc.small[data-card="${id}"]{background-image:${t.img(smallFace(id), 2)}}`);
  }
  // tôle bleu-vert patinée, plaques rivetées
  const plate = tex.blotch(48, 48, { colors: ['#17404a', '#123640', '#1f505a'], seed: 11, scale: 0.1, amount: 0.8 });
  const pg = plate.getContext('2d');
  P.rect(pg, 0, 0, 48, 1, '#0c2830');
  P.rect(pg, 0, 1, 48, 1, '#2a6068');
  P.rect(pg, 0, 24, 48, 1, '#0c2830');
  P.rect(pg, 0, 25, 48, 1, '#2a6068');
  P.rect(pg, 0, 0, 1, 48, '#0c2830');
  for (let x = 4; x < 48; x += 8) for (const y of [3, 27]) { P.px(pg, x, y, '#0a2228'); P.px(pg, x - 1, y - 1, '#3f7a80'); }
  const rr = P.rng(3);
  for (let i = 0; i < 10; i++) P.px(pg, rr.int(2, 45), rr.int(2, 45), rr.chance(0.5) ? '#4a3a2a' : '#2a6a5a');
  const plate2 = tex.speckle(32, 32, '#10303a', ['#0d2a32', '#15384a'], 0.12, 4);
  const p2 = plate2.getContext('2d');
  for (let y = 2; y < 32; y += 5) P.rect(p2, rr.int(0, 16), y, rr.int(6, 14), 1, '#133640');
  // écran sonar du tapis : quadrillage, points, lignes de balayage
  const sonar = (() => {
    const [c, g] = P.mk(32, 32);
    P.rect(g, 0, 0, 32, 32, '#06261f');
    const r = P.rng(8);
    for (let i = 0; i < 40; i++) P.px(g, r.int(0, 31), r.int(0, 31), r.chance(0.6) ? '#08302a' : '#0a3a30');
    for (let y = 0; y < 32; y += 3) P.rect(g, 0, y, 32, 1, '#05211b');
    P.rect(g, 0, 0, 32, 1, '#0d4434');
    P.rect(g, 0, 0, 1, 32, '#0d4434');
    P.rect(g, 0, 16, 32, 1, '#09362b');
    P.rect(g, 16, 0, 1, 32, '#09362b');
    P.px(g, 0, 0, '#1a8a68');
    P.px(g, 16, 16, '#147a5c');
    return c;
  })();
  // laiton brossé (plaquettes de mission)
  const brass = (() => {
    const [c, g] = P.mk(32, 16);
    P.rect(g, 0, 0, 32, 16, '#d8a848');
    const r = P.rng(21);
    for (let i = 0; i < 40; i++) P.rect(g, r.int(0, 28), r.int(0, 15), r.int(2, 8), 1, r.chance(0.5) ? '#c8943a' : '#e8bc60');
    return c;
  })();
  const sub = P.outline(P.spr(GAUGE_SUB, { y: '#ffcd4a', l: '#fff0a0', o: '#e0902a', d: '#8a5418', m: '#8aa0b0', w: '#a8f4ff', g: '#1e5a7a', f: '#fff6c8' }), INK);
  const gauge = (() => {
    const [c, g] = P.mk(160, 18);
    P.hgrad(g, 0, 0, 160, 18, [[0, '#8ae0ee'], [0.18, '#3aa8cc'], [0.42, '#1a6a9a'], [0.7, '#0a2a52'], [1, '#020814']]);
    for (let x = 0; x < 48; x++) P.px(g, x, Math.round(1 + Math.sin(x * 0.5)), x % 4 ? '#c8f6ff' : '#ffffff');
    const r = P.rng(13);
    for (let i = 0; i < 50; i++) {
      const x = r.int(0, 159);
      P.px(g, x, r.int(3, 17), x > 100 ? r.pick(['#7cf5ff', '#a7f070', '#c08aff']) : '#bdf2fa');
    }
    return c;
  })();
  return {
    // laiton riveté façon hublot
    frame: t.frame(['#140c04', ['#ffe08a', '#8a5a18'], ['#e0a840', '#6a4010'], ['#9a6418', '#4a2c0c'], ['#4a2c0c', '#c8902e'], INK], { round: 2, stud: '#ffe08a' }),
    frame2: t.frame(['#140c04', ['#e0a840', '#6a4010'], INK], { round: 1 }),
    // bloc actif : liseré vert sonar (même épaisseur que frame2)
    frame3: t.frame(['#140c04', ['#d8fff0', '#2ad0a0'], ['#7cf5c8', '#1a8a70']], { round: 1 }),
    // tapis : écran sonar dans un boîtier d'acier boulonné
    'felt-frame': t.frame([INK, ['#7a8a90', '#2a363c'], ['#4a5a60', '#1a2428'], INK, '#2ad0a0', '#0a3a30'], {
      corner: (g, S, B) => {
        for (const [x, y] of [[0, 0], [S - B, 0], [0, S - B], [S - B, S - B]]) {
          P.rect(g, x + 1, y + 1, B - 2, B - 2, '#4a5a60');
          P.rect(g, x + 2, y + 2, 2, 2, '#c8d8e0');
          P.px(g, x + 3, y + 3, '#2a363c');
        }
      },
    }),
    // plaquette de laiton (missions) et écran (communication, fin de plongée)
    plaque: t.frame(['#140c04', ['#ffe8a0', '#8a5a18'], ['#c8902e', '#ffe08a'], '#3a2008'], { round: 1, stud: '#8a5a18' }),
    screen: t.frame([INK, ['#7a8a90', '#2a363c'], INK, '#1a8a70'], { round: 1 }),
    tex: plate,
    tex2: plate2,
    felt: sonar,
    'card-back': t.img(backFace(31, 45), 2),
    vars: {
      '--ab-back': t.img(backFace(16, 23), 2),
      '--ab-brass': t.img(brass, 2),
      '--ab-sub': t.img(sub, 2),
      '--ab-gauge': t.img(gauge, 1),
      '--ab-chest': t.img(P.outline(P.spr(CHEST, { k: '#3a2010', w: '#9a6a30', l: '#c89048', y: '#ffcd4a', g: '#ffcd4a' }), INK), 2),
      '--ab-target': t.img(P.outline(P.spr(TARGET, { r: '#e83a4a', w: '#fff6f0' }), INK), 2),
      '--ab-target-s': t.img(P.spr(TARGET, { r: '#e83a4a', w: '#fff6f0' }), 2),
      '--ab-radio': t.img(P.outline(icon('S'), INK), 2),
      '--ab-coin': t.img(coin(['#8a5418', '#e0a840', '#ffe08a']), 2),
      '--ab-coin-o': t.img(coin(['#3a1a6a', '#7a4ab8', '#c8a0ff']), 2),
    },
    css: css.join('\n'),
  };
});

// ---------------------------------------------------------------------------
// Pièces
// ---------------------------------------------------------------------------
// carte ; mission = nom (déjà échappé) du joueur qui doit la remporter
function abCard(id, { tag = 'div', playable = false, dim = false, enter = false, small = false, win = false, label = '', mission = '', delay = 0, first = false } = {}) {
  const col = colorOf(id);
  return `<${tag} class="${cls(['card', 'abc', 'abc-' + col, playable && 'playable', dim && 'dim', enter && 'enter', small && 'small', win && 'win', first && 'abc-first'])}"
    data-card="${id}" ${tag === 'button' ? 'type="button"' : ''} ${delay ? `style="animation-delay:${delay}ms"` : ''} title="${cardName(id)}${mission ? ' · MISSION DE ' + mission : ''}">
    <span class="abc-num">${rankOf(id)}</span>
    ${mission ? '<span class="abc-target" aria-label="Carte mission"></span>' : ''}
    ${label ? `<span class="c-tag abc-tag">${label}</span>` : ''}
  </${tag}>`;
}

const abBack = () => '<div class="card small ab-back"></div>';

// profondimètre : le sous-marin descend en diagonale, de la surface vers l'objectif
function depthGauge(v) {
  const over = v.phase === 'over';
  const f = (over ? v.goal : v.depth - 1) / v.goal;
  const ticks = [];
  for (let d = 1; d <= v.goal; d++) {
    const state = d < v.depth || over ? 'done' : d === v.depth ? 'now' : '';
    ticks.push(`<i class="ab-tick ${state}" style="--k:${d / v.goal}"></i>`);
  }
  return `<div class="ab-gauge" role="img" aria-label="Profondeur ${v.depth} sur ${v.goal}">
    <div class="ab-g-head"><span>0 M</span><span class="ab-g-now">${over ? 'ABYSSES ATTEINTES' : `CAP : ${v.depth * 100} M`}</span><span>${v.goal * 100} M</span></div>
    <div class="ab-g-tube" style="--f:${f}">
      ${ticks.join('')}
      <span class="ab-g-chest" title="OBJECTIF : ${v.goal * 100} M"></span>
      <span class="ab-g-sub"><i></i><i></i><i></i></span>
    </div>
  </div>`;
}

let seenStamps = new Set();
function missions(v, c) {
  const myDraft = v.phase === 'draft' && v.turn === c.me;
  const items = v.missions.map((m) => {
    const pick = myDraft && !m.owner;
    const k = `${v.dives}:${m.card}:${m.done ? 'ok' : m.failed ? 'ko' : ''}`;
    const fresh = (m.done || m.failed) && !seenStamps.has(k);
    seenStamps.add(k);
    const stamp = m.done ? `<span class="ab-stamp ok ${fresh ? 'fresh' : ''}">RÉUSSIE</span>` : m.failed ? `<span class="ab-stamp ko ${fresh ? 'fresh' : ''}">RATÉE</span>` : '';
    const tok = m.token ? `<span class="ab-token ${m.token === 'O' ? 'omega' : ''}" title="${m.token === 'O' ? 'Ω : EN TOUT DERNIER' : 'ORDRE ' + m.token}">${TOKEN[m.token]}</span>` : '';
    return `<div class="ab-mission ${cls([m.done && 'done', m.failed && 'failed', m.owner === c.me && 'mine', pick && 'pick'])}" data-mission="${m.card}">
      ${tok}
      ${pick ? abCard(m.card, { tag: 'button', playable: true, small: true }) : abCard(m.card, { small: true })}
      <div class="ab-m-info">
        <span class="ab-m-name">${cardName(m.card)}</span>
        ${m.owner ? `<span class="ab-owner">${c.chip(m.owner)}</span>` : `<span class="ab-m-free">${pick ? 'CLIQUE POUR LA PRENDRE' : 'À PRENDRE'}</span>`}
      </div>
      ${stamp}
    </div>`;
  }).join('');
  const hasOrder = v.missions.some((m) => m.token);
  return `<div class="ab-missions">
    <div class="ab-m-head"><span class="round-label">MISSIONS</span>${hasOrder ? '<span class="tiny ab-m-rule">1 → 2 → 3 DANS L’ORDRE · Ω EN DERNIER</span>' : ''}
      ${v.outCard ? `<span class="ab-out" title="Retirée du paquet pour cette plongée">HORS JEU ${abCard(v.outCard, { small: true })}<b>${cardName(v.outCard)}</b></span>` : ''}</div>
    <div class="ab-m-list">${items}</div>
  </div>`;
}

function commBadge(p) {
  if (!p.comm) return '';
  return `<div class="ab-comm ${p.comm.played ? 'played' : ''}" title="Message sonar : carte révélée">
    ${abCard(p.comm.card, { small: true })}<span class="ab-comm-txt"><small>SONAR</small>${KIND_SHORT[p.comm.kind]}${p.comm.played ? '<small>JOUÉE</small>' : ''}</span>
  </div>`;
}

function seat(p, v, c, { mine = false } = {}) {
  const offline = !c.online(p.id);
  const canAuto = c.seated && !mine && offline && v.turn === p.id && (v.phase === 'draft' || v.phase === 'play');
  const backs = Array.from({ length: Math.min(p.count, 7) }, abBack).join('');
  const owned = v.missions.filter((m) => m.owner === p.id).length;
  return `<div class="seat ab-seat ${v.turn === p.id ? 'turn' : ''} ${mine ? 'mine' : ''}" data-pid="${p.id}">
    <div class="seat-head">${c.chip(p.id)}${v.captain === p.id ? '<span class="tag tag-dealer ab-captain" title="Capitaine : avait le SONAR 4">CAPITAINE</span>' : ''}</div>
    <div class="seat-stats"><span>CARTES <b>${p.count}</b></span><span>PLIS <b>${p.won}</b></span><span>MISSIONS <b>${owned}</b></span>
      <i class="ab-radio ${p.commUsed ? 'used' : ''}" title="${p.commUsed ? 'A déjà communiqué' : 'Peut encore révéler une carte'}"></i></div>
    ${!mine && backs ? `<div class="seat-cards fan">${backs}${p.count > 7 ? `<span class="more">+${p.count - 7}</span>` : ''}</div>` : ''}
    ${commBadge(p)}
    ${canAuto ? `<button class="btn btn-small btn-red" data-auto="${p.id}">HORS LIGNE : JOUER POUR LUI</button>` : ''}
  </div>`;
}

function failText(r, c) {
  switch (r.reason) {
    case 'wrong': return `${cardName(r.card)} REMPORTÉE PAR ${c.name(r.by)} AU LIEU DE ${c.name(r.owner)}.`;
    case 'order': return `MISSION ${r.token} (${cardName(r.card)}) ACCOMPLIE AVANT LA MISSION ${r.missingToken} (${cardName(r.missing)}).`;
    case 'last': return `MISSION Ω (${cardName(r.card)}) ACCOMPLIE AVANT ${cardName(r.missing)}.`;
    case 'unplayed': return `${cardName(r.card)} N’A JAMAIS ÉTÉ JOUÉE.`;
    default: return '';
  }
}

function status(v, c, meHand) {
  const mine = v.turn === c.me;
  if (v.phase === 'draft') return mine ? 'À TOI : CHOISIS UNE MISSION EN HAUT' : `${c.name(v.turn)} CHOISIT UNE MISSION...`;
  if (v.phase === 'play') {
    const lead = v.trickDone ? `${c.name(v.trickWinner)} REMPORTE LE PLI. ` : '';
    if (!mine) return lead + `${c.name(v.turn)} JOUE...`;
    if (!v.lead) return lead + 'À TOI D’ENTAMER : JOUE LA CARTE QUE TU VEUX';
    const has = meHand && meHand.some((x) => colorOf(x) === v.lead);
    return has ? `À TOI : FOURNIS DU ${COLOR_NAMES[v.lead]}` : `À TOI : PAS DE ${COLOR_NAMES[v.lead]}, JOUE CE QUE TU VEUX (SONAR = ATOUT)`;
  }
  if (v.phase === 'end') return v.result?.ok ? 'PLONGÉE RÉUSSIE !' : 'PLONGÉE RATÉE...';
  if (v.phase === 'over') return `PROFONDEUR ${v.goal * 100} M ATTEINTE !`;
  return '';
}

// ---------------------------------------------------------------------------
// État local
// ---------------------------------------------------------------------------
let commMode = false;
let lastTurnKey = null;
let seenPlays = new Set();
let dealtDive = null; // plongée dont la main a déjà été distribuée à l'écran

function render(root, c) {
  const v = c.view;
  const meP = v.players.find((p) => p.id === c.me);
  const i = v.players.findIndex((p) => p.id === c.me);
  const others = i < 0 ? v.players : [...v.players.slice(i + 1), ...v.players.slice(0, i)];
  const myTurn = v.turn === c.me && v.phase === 'play';
  const commOpts = new Map((v.commOptions || []).map((o) => [o.card, o.kind]));
  if (!commOpts.size) commMode = false;
  const playable = new Set(v.playable || []);
  const missionOf = new Map(v.missions.filter((m) => m.owner && !m.done).map((m) => [m.card, m.owner]));
  // l'eau s'assombrit à mesure que l'on descend
  c.scene.param('depth', v.phase === 'over' ? 1 : Math.min(1, v.depth / v.goal));

  // le pli, sur l'écran sonar
  const trick = v.trick.length
    ? `<div class="trick">${v.trick.map((t) => {
      // clé unique par pli : l'animation d'arrivée ne joue qu'une fois
      const k = `${v.dives}:${v.trickDone ? v.tricks - 1 : v.tricks}:${t.pid}:${t.card}`;
      const fresh = !seenPlays.has(k);
      seenPlays.add(k);
      const owner = missionOf.get(t.card);
      return `<div class="trick-slot" data-pid="${t.pid}">
        ${abCard(t.card, { enter: fresh, win: v.trickDone && t.pid === v.trickWinner, mission: owner ? c.name(owner) : '' })}
        <span class="slot-name">${c.name(t.pid)}</span>
      </div>`;
    }).join('')}</div>`
    : `<p class="ab-felt-msg">${v.phase === 'draft' ? 'RÉPARTITION DES MISSIONS' : v.phase === 'play' ? `${c.name(v.turn)} ENTAME LE PREMIER PLI` : v.phase === 'over' ? 'ABYSSES ATTEINTES' : 'FIN DE LA PLONGÉE'}</p>`;

  // fin de plongée
  let endBox = '';
  if (v.phase === 'end' && v.result) {
    const ok = v.result.ok;
    endBox = `<div class="ab-end ${ok ? 'ok' : 'ko'}">
      <div class="ab-end-title">${ok ? `PLONGÉE ${v.depth} RÉUSSIE !` : `PLONGÉE ${v.depth} RATÉE`}</div>
      <p class="tiny">${ok ? `TOUTES LES MISSIONS SONT REMPLIES. CAP SUR ${(v.depth + 1) * 100} M.` : failText(v.result, c) + ' ON RETENTE LA MÊME PROFONDEUR.'}</p>
      <table class="results"><thead><tr><th></th><th>PLIS</th></tr></thead><tbody>
        ${v.players.map((p) => `<tr><td class="r-name">${c.chip(p.id, { you: false })}</td><td>${p.won}</td></tr>`).join('')}
      </tbody></table>
      ${c.seated ? `<button class="btn btn-big ${ok ? 'btn-green' : 'btn-yellow'}" data-next>${ok ? 'PLONGÉE SUIVANTE' : 'RÉESSAYER'}</button>` : ''}
    </div>`;
  }

  // ma main : nouvelle plongée = les cartes arrivent une à une
  let hand = '';
  let commBar = '';
  if (meP && v.hand) {
    const fresh = dealtDive !== null && dealtDive !== v.dives;
    hand = `<div class="hand ab-hand ${commMode ? 'comm' : ''}">${v.hand.map((h, k) => {
      const owner = missionOf.get(h);
      const first = k > 0 && colorOf(v.hand[k - 1]) !== colorOf(h);
      const o = { tag: 'button', mission: owner ? c.name(owner) : '', first, enter: fresh, delay: fresh ? k * 55 : 0 };
      if (commMode) {
        const kind = commOpts.get(h);
        return abCard(h, { ...o, playable: !!kind, dim: !kind, label: kind ? KIND_SHORT[kind] : '' });
      }
      return abCard(h, { ...o, playable: myTurn && playable.has(h), dim: myTurn && !playable.has(h) });
    }).join('')}</div>`;
    if (commMode) {
      commBar = `<div class="actions-row ab-comm-bar on"><span class="tiny ab-hint">CHOISIS LA CARTE À RÉVÉLER : SEULES TA PLUS HAUTE, TA PLUS BASSE OU TA SEULE D’UNE COULEUR S’ALLUMENT</span>
        <button class="btn btn-small btn-dark" data-comm-cancel>ANNULER</button></div>`;
    } else if (commOpts.size) {
      commBar = `<div class="actions-row ab-comm-bar"><button class="btn btn-small ab-btn-sonar" data-comm>COMMUNIQUER UNE CARTE</button>
        <span class="tiny muted">1 FOIS PAR PLONGÉE, ENTRE DEUX PLIS</span></div>`;
    } else if (!meP.commUsed && (v.phase === 'play' || v.phase === 'draft')) {
      commBar = '<div class="actions-row ab-comm-bar"><span class="tiny muted">TU POURRAS COMMUNIQUER À LA FIN DU PLI</span></div>';
    }
  }
  if (v.hand) dealtDive = v.dives;

  root.innerHTML = `
    <div class="g-head">
      <span class="round-label">PROFONDEUR ${v.depth} · ${v.depth * 100} M</span>
      <span class="muted tiny">TENTATIVE ${v.attempt} · ${v.dives} PLONGÉE${v.dives > 1 ? 'S' : ''} · OBJECTIF ${v.goal * 100} M</span>
    </div>
    ${depthGauge(v)}
    ${missions(v, c)}
    <div class="seats">${others.map((p) => seat(p, v, c)).join('')}</div>
    <div class="felt ab-felt"><i class="ab-sweep" aria-hidden="true"></i>${trick}</div>
    <div class="status ${v.turn === c.me && (v.phase === 'play' || v.phase === 'draft') ? 'my-turn' : ''}">${status(v, c, v.hand)}</div>
    ${endBox}
    ${meP ? `<div class="my-zone">${seat(meP, v, c, { mine: true })}${commBar}${hand}
      <p class="tiny muted center ab-legend"><i class="ab-ico-target"></i> CARTE MISSION · SONAR = ATOUT · PAS D’INFO SUR TES CARTES À VOIX HAUTE !</p></div>`
    : '<p class="muted tiny center">TU REGARDES CETTE PLONGÉE.</p>'}
  `;

  for (const b of $$('.ab-mission button.card', root)) {
    b.addEventListener('click', () => c.act({ type: 'draft', card: b.dataset.card }));
  }
  for (const b of $$('.ab-hand button.card.playable', root)) {
    b.addEventListener('click', () => {
      const id = b.dataset.card;
      if (commMode) {
        commMode = false;
        c.act({ type: 'comm', card: id, kind: commOpts.get(id) });
      } else {
        c.act({ type: 'play', card: id });
      }
    });
  }
  $('[data-comm]', root)?.addEventListener('click', () => { commMode = true; c.sfx.click(); render(root, c); });
  $('[data-comm-cancel]', root)?.addEventListener('click', () => { commMode = false; render(root, c); });
  $('[data-next]', root)?.addEventListener('click', () => c.act({ type: 'next' }));
  for (const b of $$('[data-auto]', root)) b.addEventListener('click', () => c.act({ type: 'auto', target: b.dataset.auto }));

  const key = `${v.dives}:${v.phase}:${v.turn}:${v.trick.length}:${v.tricks}`;
  if (v.turn === c.me && (v.phase === 'play' || v.phase === 'draft') && key !== lastTurnKey) c.sfx.turn();
  lastTurnKey = key;
}

// ---------------------------------------------------------------------------
// Effets
// ---------------------------------------------------------------------------
const BUB = ['#c8f6ff', '#7cf5ff', '#ffffff', '#41a6f6'];
const GOLD = ['#ffe08a', '#ffcd4a', '#fff6c8'];
const SONAR = '#7cf5c8';

function onEvents(list, by, c) {
  const later = (fn, ms = 80) => setTimeout(fn, ms);
  for (const e of list) {
    switch (e.type) {
      case 'auto':
        c.toast(`${c.name(e.by)} FAIT JOUER ${c.name(e.pid)} (HORS LIGNE)`);
        break;
      case 'draft':
        c.sfx.pop();
        if (e.pid !== c.me) c.toast(`${c.name(e.pid)} PREND LA MISSION ${cardName(e.card)}`);
        later(() => c.fx.ringOn($(`.ab-mission[data-mission="${e.card}"]`), { color: '#ffe08a', r: 26 }));
        break;
      case 'dive-start':
        c.sfx.turn();
        c.toast(`MISSIONS RÉPARTIES : ${c.name(e.captain)} ENTAME`);
        break;
      case 'comm':
        c.sfx.alert();
        c.scene.pulse('comm');
        c.toast(`${c.name(e.pid)} : ${cardName(e.card)} EST ${KIND_3RD[e.kind]}`, 3200);
        for (let k = 0; k < 3; k++) later(() => c.fx.ringOn($(`.seat[data-pid="${e.pid}"] .ab-comm`), { color: SONAR, r: 30 + k * 6, life: 26 }), 80 + k * 260);
        break;
      case 'play':
        c.sfx.card();
        later(() => c.fx.burstOn($(`.ab-felt .card[data-card="${e.card}"]`), { count: 10, speed: 1.1, colors: BUB, shape: 'bubble', gravity: -0.05, life: 45, size: 2 }), 60);
        break;
      case 'trick':
        later(() => {
          c.sfx.trick();
          c.fx.ringOn($('.ab-felt .card.win'), { color: SONAR, r: 24 });
        }, 140);
        break;
      case 'mission':
        c.sfx.sparkle();
        c.scene.pulse('mission');
        c.toast(`MISSION ${cardName(e.card)} RÉUSSIE PAR ${c.name(e.pid)} !`);
        later(() => {
          const el = $(`.ab-mission[data-mission="${e.card}"]`);
          c.fx.burstOn(el, { count: 22, speed: 1.6, colors: BUB, shape: 'bubble', gravity: -0.05, size: 2 });
          c.fx.burstOn(el, { count: 16, speed: 2, colors: GOLD, shape: 'star' });
          c.fx.floatText(el, 'RÉUSSIE !', { color: '#a7f070', size: 14 });
        }, 120);
        break;
      case 'fail':
        c.sfx.bad();
        later(() => c.sfx.boom(), 200);
        c.fx.flash('#c0202a', 420);
        c.shake(3, 420);
        c.scene.pulse('fail');
        c.toast(`PLONGÉE RATÉE : ${failText(e, c)}`, 4000);
        later(() => c.fx.burstOn($(`.ab-mission[data-mission="${e.card}"]`), { count: 18, speed: 1.4, colors: ['#ff6a5a', '#c8f6ff'], shape: 'bubble', gravity: -0.06, size: 2 }), 120);
        break;
      case 'success':
        c.sfx.good();
        later(() => c.sfx.splash(), 300);
        c.scene.pulse('success');
        c.fx.rain('bubbles', 1800, { density: 2 });
        break;
      case 'over':
        c.fx.rain('bubbles', 2800, { density: 2 });
        break;
      case 'dive':
        commMode = false;
        c.sfx.whoosh();
        later(() => c.sfx.splash(), 250);
        c.toast(`PLONGÉE VERS ${e.depth * 100} M · TENTATIVE ${e.attempt}`);
        if (e.outCard) c.toast(`CARTE HORS JEU : ${cardName(e.outCard)}`, 3500);
        later(() => c.fx.burstOn($('.ab-g-sub'), { count: 14, speed: 1, colors: BUB, shape: 'bubble', gravity: -0.04 }), 200);
        break;
      default:
    }
  }
}

function reset() {
  commMode = false;
  lastTurnKey = null;
  seenPlays = new Set();
  seenStamps = new Set();
  dealtDive = null;
}

const tile = () => abCard('S4', { small: true }) + abCard('R7', { small: true }) + abCard('B9', { small: true });

export default { render, onEvents, reset, tile };
