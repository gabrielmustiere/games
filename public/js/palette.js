/* PIXEL TABLE — interface de PALETTE. Thème : l'atelier d'un fresquiste en plein jour.
   Enduit clair, bois d'atelier, cuivre, faïence. Tout est dessiné par le code (defineTheme) :
   les carreaux de faïence (un motif par couleur : rosace, soleil, feuille, vagues, losange), leur esquisse
   à la sinopia sur la fresque, les bols de faïence (pots), la palette de peintre (centre), le pinceau,
   les tomettes du sol et leurs fêlures, le sac, la caisse de réserve, les taches de peinture. */
import { $, $$, esc } from './core.js';
import { defineTheme } from './theme.js';
import * as P from './pix.js';

const NAMES = ['ROUGE', 'JAUNE', 'VERT', 'BLEU', 'VIOLET'];
const MOTIFS = ['ROSACE', 'SOLEIL', 'FEUILLE', 'VAGUES', 'LOSANGE'];
const FLOOR = [-1, -1, -2, -2, -2, -3, -3];
const BRUSH = 'B';

// ---------------------------------------------------------------------------
// Thème : faïences, bols, palette, bois, enduit — tout est dessiné ici
// ---------------------------------------------------------------------------
const INK = '#3a2418';
const PLASTER = '#f3e3c3';
// émail de chaque couleur : fond, reflet, ombre, motif, accent
const GLAZE = [
  { b: '#c8402e', l: '#e8704e', d: '#8a2418', m: '#fbe6cc', a: '#f2c230' },
  { b: '#f0b82a', l: '#ffe07a', d: '#b07a12', m: '#6e3a0c', a: '#fff6d0' },
  { b: '#3f8f45', l: '#6fbf5a', d: '#1f5a2a', m: '#eaf4c8', a: '#1f5a2a' },
  { b: '#2a64b8', l: '#5a94e0', d: '#163a7a', m: '#e4f0ff', a: '#9ec8f4' },
  { b: '#7a44a6', l: '#a878d0', d: '#4a2470', m: '#f4e4ff', a: '#f2c230' },
];
const PIGS = GLAZE.map((g) => g.b);
// motifs 10 × 10 (m = motif, a = accent) : reconnaissables même sans voir les couleurs
const MOTIF = [
  ['..........', '....mm....', '...mmmm...', '.mm.mm.mm.', 'mmmmaammmm', 'mmmmaammmm', '.mm.mm.mm.', '...mmmm...', '....mm....', '..........'],
  ['....mm....', '.m......m.', '..m.mm.m..', '...mmmm...', 'mm.maam.mm', 'mm.maam.mm', '...mmmm...', '..m.mm.m..', '.m......m.', '....mm....'],
  ['......mmm.', '....mmmmm.', '...mmmmam.', '..mmmmamm.', '..mmmamm..', '.mmmamm...', '.mmammm...', '.mamm.....', '.am.......', 'a.........'],
  ['..........', '.mm...mm..', 'm..m.m..m.', '....m....m', '..a....a..', '.mm...mm..', 'm..m.m..m.', '....m....m', '..a....a..', '..........'],
  ['....mm....', '...m..m...', '..m.mm.m..', '.m.m..m.m.', 'm.m.aa.m.m', 'm.m.aa.m.m', '.m.m..m.m.', '..m.mm.m..', '...m..m...', '....mm....'],
];

function motif(g, k, fn) {
  MOTIF[k].forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] !== '.') P.px(g, x + 1, y + 1, fn(row[x]));
  });
}

// carreau de faïence émaillé, 12 × 12
function tileArt(k) {
  const G = GLAZE[k];
  const [c, g] = P.mk(12, 12);
  P.rect(g, 0, 0, 12, 12, P.mix(G.d, INK, 0.3));
  P.rect(g, 1, 1, 10, 10, G.b);
  P.rect(g, 1, 1, 10, 1, G.l);
  P.rect(g, 1, 1, 1, 10, G.l);
  P.rect(g, 1, 10, 10, 1, P.mix(G.b, G.d, 0.6));
  P.rect(g, 10, 1, 1, 10, P.mix(G.b, G.d, 0.6));
  motif(g, k, (ch) => (ch === 'm' ? G.m : G.a));
  P.px(g, 1, 1, '#ffffff');
  P.px(g, 2, 1, P.mix(G.l, '#ffffff', 0.6));
  P.px(g, 1, 2, P.mix(G.l, '#ffffff', 0.6));
  return c;
}

// case vide de la fresque : l'esquisse du carreau attendu, à peine teintée, sur l'enduit
function ghostArt(k) {
  const G = GLAZE[k];
  const [c, g] = P.mk(12, 12);
  P.rect(g, 0, 0, 12, 12, P.mix(G.b, PLASTER, 0.8));
  const line = P.mix(G.d, PLASTER, 0.42);
  for (let i = 0; i < 12; i++) {
    if (i % 2 === 0) { P.px(g, i, 0, line); P.px(g, 0, i, line); }
    if (i % 2 === 1) { P.px(g, i, 11, line); P.px(g, 11, i, line); }
  }
  motif(g, k, (ch) => (ch === 'm' ? P.mix(G.d, PLASTER, 0.38) : P.mix(G.d, PLASTER, 0.62)));
  return c;
}

// alvéole vide d'une ligne de préparation : creusée dans le bois
function slotArt() {
  const [c, g] = P.mk(12, 12);
  P.rect(g, 0, 0, 12, 12, '#6a4224');
  P.rect(g, 0, 0, 12, 1, INK);
  P.rect(g, 0, 0, 1, 12, INK);
  P.rect(g, 1, 1, 10, 1, '#4e301a');
  P.rect(g, 1, 11, 11, 1, '#d29c60');
  P.rect(g, 11, 1, 1, 11, '#d29c60');
  for (const [x, y] of [[3, 4], [7, 6], [5, 8], [8, 3]]) P.px(g, x, y, '#7a4e2a');
  return c;
}

// tomette du sol (case vide du sol)
function cottoArt() {
  const [c, g] = P.mk(12, 12);
  P.rect(g, 0, 0, 12, 12, '#8a3e22');
  P.rect(g, 1, 1, 10, 10, '#c46a40');
  P.rect(g, 1, 1, 10, 1, '#dc8e60');
  P.rect(g, 1, 1, 1, 10, '#dc8e60');
  P.rect(g, 1, 10, 10, 1, '#a4522e');
  P.rect(g, 10, 1, 1, 10, '#a4522e');
  for (const [x, y] of [[4, 4], [7, 7], [6, 3], [3, 8]]) P.px(g, x, y, '#b45a34');
  return c;
}

// fêlure posée sur un carreau tombé au sol
function crackArt() {
  const [c, g] = P.mk(12, 12);
  const pts = [[3, 0], [4, 2], [6, 4], [5, 6], [6, 8], [5, 11]];
  for (let i = 0; i + 1 < pts.length; i++) P.line(g, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], INK);
  P.line(g, 6, 4, 9, 5, INK);
  P.line(g, 9, 5, 11, 4, INK);
  P.line(g, 5, 6, 2, 8, INK);
  for (const [x, y] of [[4, 1], [7, 4], [10, 5], [6, 7], [3, 8]]) P.px(g, x, y, '#fff6e0');
  return c;
}

// le jeton PINCEAU : pastille d'émail crème cerclée de cuivre, pinceau en travers
function brushArt() {
  const [c, g] = P.mk(12, 12);
  P.disc(g, 5.5, 5.5, 5, '#b8682a');
  P.disc(g, 5.5, 5.5, 4, '#fbf1dc');
  P.px(g, 3, 3, '#ffffff');
  P.line(g, 1, 10, 5, 6, '#8a2418', 1);
  P.line(g, 2, 10, 6, 6, '#c8402e', 1);
  P.px(g, 2, 9, '#e8704e');
  P.rect(g, 6, 4, 2, 2, '#d68a4a');
  P.px(g, 6, 4, '#ffd8a0');
  P.px(g, 8, 3, '#e8d4a8');
  P.px(g, 8, 4, '#e8d4a8');
  P.px(g, 7, 3, '#e8d4a8');
  P.px(g, 9, 2, '#2a64b8');
  P.px(g, 10, 1, '#2a64b8');
  P.px(g, 9, 1, '#5a94e0');
  return c;
}

// bol de faïence (un pot), vu de dessus : lèvre crème, filet et points de cobalt, fond creux ombré
function bowlArt() {
  const N = 44;
  const m = 21.5;
  const [cv, g] = P.mk(N, N);
  P.paint(g, 0, 0, N, N, (x, y) => {
    const dx = x - m;
    const dy = y - m;
    const d = Math.hypot(dx, dy);
    if (d > 21.7) return null;
    const lit = -(dx * 0.6 + dy * 0.75) / Math.max(1, d);
    const b = P.bayer(x, y);
    if (d > 20.6) return '#4a2a18';
    if (d > 18.6) return lit > 0.35 ? '#fffaf0' : lit < -0.35 ? '#c8b088' : '#f4e6c8';
    if (d > 17.6) return '#2a64b8';
    if (d > 15.6) return Math.cos(Math.atan2(dy, dx) * 12) > 0.55 ? '#2a64b8' : lit > 0.3 ? '#fffaf0' : '#efdfbe';
    if (d > 14.6) return '#163a7a';
    if (lit > 0.15 && d > 8 && ((d - 8) / 6.5) * lit * 1.6 > b) return '#d6c098';
    if (lit < -0.25 && d > 10 && b < 0.35) return '#fffbf2';
    return '#f6ead0';
  });
  const rr = P.rng(3);
  for (let i = 0; i < 16; i++) {
    const a = rr() * 6.283;
    const d = rr() * 12;
    P.px(g, m + Math.cos(a) * d, m + Math.sin(a) * d, rr.pick(PIGS));
  }
  return cv;
}

// la palette du peintre (le centre de la table) : bois clair, trou du pouce, couleurs déposées
function paletteArt() {
  const W = 120;
  const H = 72;
  const [cv, g] = P.mk(W, H);
  const cx = 60;
  const cy = 36;
  const inside = (x, y) => {
    if (((x - cx) / 57) ** 2 + ((y - cy) / 33) ** 2 > 1) return false;
    if (Math.hypot(x - 1, y - 47) < 11) return false; // échancrure
    if (Math.hypot(x - 21, y - 48) < 4.6) return false; // trou du pouce
    return true;
  };
  P.paint(g, 0, 0, W, H, (x, y) => {
    if (!inside(x, y)) return null;
    const tl = !inside(x - 2, y - 2);
    const br = !inside(x + 2, y + 2);
    if (tl && !br) return '#fbe4b4';
    if (br && !tl) return '#b88850';
    const grain = P.noise2(x * 0.06, y * 0.55, 4);
    if (grain > 0.66) return '#ddb176';
    if (grain < 0.28) return '#f4d6a2';
    return '#ecc78e';
  });
  // couleurs déposées sur le pourtour (et un peu de blanc)
  const daubs = [[16, 22, 0], [30, 11, 1], [48, 6, 2], [68, 6, 3], [86, 10, 4], [101, 19, 5], [109, 34, 1], [104, 50, 0], [92, 61, 3]];
  const rr = P.rng(8);
  for (const [x, y, k] of daubs) {
    const G = k === 5 ? { b: '#f8f4ea', l: '#ffffff', d: '#d0c8b8' } : GLAZE[k];
    P.disc(g, x, y, 3, G.d);
    P.disc(g, x - 0.5, y - 0.5, 3, G.b);
    P.disc(g, x + rr.int(-3, 3), y + rr.int(-2, 2), 2, G.b);
    P.px(g, x - 1, y - 2, G.l);
    P.px(g, x - 2, y - 1, G.l);
    P.px(g, x - 1, y - 1, '#ffffff');
  }
  // traînées de mélange
  P.line(g, 40, 58, 52, 62, '#a878d0');
  P.line(g, 41, 59, 50, 62, '#7a44a6');
  P.line(g, 60, 63, 72, 62, '#6fbf5a');
  return P.outline(cv, '#4a2a18');
}

// petite flèche de cuivre (ligne → fresque)
const ARROW = ['.....k....', '.....kk...', 'kkkkkkhk..', 'khhhhhhhk.', 'kooooooook', 'kkkkkkook.', '.....kok..', '.....kk...'];
// sac de toile (le sac de pigments) et caisse de la réserve
const BAG = ['...kkkk...', '....kk....', '...kbbk...', '..kbhbbk..', '.kbhbbbbk.', 'kbhbbbbbdk', 'kbbbbbbbdk', 'kbbbbbbddk', '.kbbbbddk.', '..kkkkkk..'];
const CRATE = ['kkkkkkkkkk', 'krryybbvvk', 'kkkkkkkkkk', 'kwwwwwwwwk', 'kwdwwwwdwk', 'kwwwwwwwwk', 'kddddddddk', 'kwwwwwwwwk', 'kwdwwwwdwk', 'kkkkkkkkkk'];

// tache de peinture décorative
function splatArt(k, seed) {
  const G = GLAZE[k];
  const [c, g] = P.mk(16, 14);
  const rr = P.rng(seed);
  P.disc(g, 7, 6, 3.4, G.b);
  for (let i = 0; i < 6; i++) {
    const a = rr() * 6.283;
    const d = rr.range(4, 6.5);
    P.disc(g, 7 + Math.cos(a) * d, 6 + Math.sin(a) * d * 0.8, rr() < 0.4 ? 1 : 0.6, G.b);
  }
  P.rect(g, 8, 8, 1, 5, G.b);
  P.px(g, 8, 13, G.d);
  P.px(g, 6, 4, G.l);
  P.px(g, 5, 5, G.l);
  return c;
}

// textures
function plasterTex(T, w, base, dk, lt, specks, seed) {
  const c = T.P.tex.blotch(w, w, { colors: [base, dk, lt], seed, scale: 0.09, amount: 0.45 });
  const g = c.getContext('2d');
  const rr = P.rng(seed + 5);
  for (let i = 0; i < specks; i++) {
    const x = rr.int(0, w - 2);
    const y = rr.int(0, w - 2);
    const col = rr.pick(PIGS);
    P.px(g, x, y, col);
    if (rr() < 0.3) P.px(g, x + 1, y, col);
  }
  return c;
}

function tableTex(T) {
  const c = T.P.tex.planks(64, 64, { colors: ['#9a6a3e', '#8a5e36', '#a87648', '#5e3a1e'], plank: 16, seed: 4, nails: false });
  const g = c.getContext('2d');
  const rr = P.rng(12);
  // coulures et gouttes de peinture séchée
  for (let i = 0; i < 5; i++) {
    const x = rr.int(1, 61);
    const y = rr.int(1, 61);
    const col = rr.pick(PIGS);
    P.px(g, x, y, col);
    if (rr() < 0.6) { P.px(g, x + 1, y, col); P.px(g, x, y + 1, col); P.px(g, x + 1, y + 1, P.shade(col, -0.2)); }
  }
  return c;
}

defineTheme('palette', (t) => {
  const img = (c, k = 2) => t.img(c, k);
  const css = [];
  for (let k = 0; k < 5; k++) css.push(`.pa-t[data-c="${k}"]{background-image:${img(tileArt(k))}}`);
  for (let k = 0; k < 5; k++) css.push(`.pa-t.pa-ghost[data-c="${k}"]{background-image:${img(ghostArt(k))}}`);
  css.push(`.pa-t.pa-slot{background-image:${img(slotArt())}}`);
  css.push(`.pa-t.pa-cotto{background-image:${img(cottoArt())}}`);
  css.push(`.pa-t.pa-brush{background-image:${img(brushArt())}}`);
  const wood = ['#4e301a', ['#e8b878', '#7a4e2a'], ['#c08048', '#5e3a1e'], ['#7a4e2a', '#d8a46a'], '#3a2418'];
  return {
    // cadre de bois d'atelier, clous de cuivre
    frame: t.frame(wood, { round: 2, stud: '#d68a4a' }),
    frame2: t.frame([INK, ['#d8a46a', '#7a4e2a'], INK], { round: 1 }),
    // cuivre poli (tour actif, vainqueur) : même épaisseur que frame2
    frame3: t.frame([INK, ['#ffe9a0', '#e0a040'], ['#f0a050', '#b8602a']], { round: 1 }),
    // chant de l'établi
    'felt-frame': t.frame([INK, '#d8a46a', '#b47e4a', '#8a5a32', '#5e3a1e', INK], { round: 1 }),
    tex: plasterTex(t, 64, '#f1e2c4', '#e6d0a8', '#f9efdb', 2, 3),
    tex2: plasterTex(t, 48, '#f7ecd6', '#eddcbc', '#fdf7ec', 1, 9),
    felt: tableTex(t),
    vars: {
      '--pa-wood': img(t.P.tex.planks(32, 32, { colors: ['#a8723f', '#8a5a32', '#c08a52', '#5e3a1e'], plank: 8, seed: 6 })),
      '--pa-plaster': img(plasterTex(t, 32, '#f3e3c3', '#e6d0a8', '#fbf1dc', 0, 21)),
      '--pa-cotto': img(t.P.tex.stone(24, 12, { colors: ['#c46a40', '#a4522e', '#dc8e60', '#e0c09a'], bw: 12, bh: 6, seed: 2 })),
      '--pa-bowl': img(bowlArt()),
      '--pa-palette': img(paletteArt()),
      '--pa-crack': img(crackArt()),
      '--pa-arrow': img(P.spr(ARROW, { k: INK, h: '#f0b070', o: '#c8783a' })),
      '--pa-bag': img(P.spr(BAG, { k: INK, b: '#d8b078', h: '#f0d4a0', d: '#a87a48' })),
      '--pa-crate': img(P.spr(CRATE, { k: INK, w: '#c8945a', d: '#8a5a32', r: PIGS[0], y: PIGS[1], b: PIGS[3], v: PIGS[4] })),
      '--pa-splat0': img(splatArt(0, 3)),
      '--pa-splat3': img(splatArt(3, 7)),
      '--pa-splat1': img(splatArt(1, 11)),
    },
    css: css.join('\n'),
  };
});

// ---------------------------------------------------------------------------
// Calculs côté client (aperçus) : mêmes règles que le serveur
// ---------------------------------------------------------------------------
const colOf = (color, row) => (color + row) % 5;
const colorAt = (row, col) => (col - row + 5) % 5;

function adjacency(wall, row, col) {
  const has = (r, c) => r >= 0 && r < 5 && c >= 0 && c < 5 && (wall[r][c] != null || (r === row && c === col));
  let h = 1;
  for (let c = col - 1; has(row, c); c--) h++;
  for (let c = col + 1; has(row, c); c++) h++;
  let v = 1;
  for (let r = row - 1; has(r, col); r--) v++;
  for (let r = row + 1; has(r, col); r++) v++;
  return { pts: h === 1 && v === 1 ? 1 : (h > 1 ? h : 0) + (v > 1 ? v : 0), h, v };
}

// Points que rapporterait chaque ligne complète en fin de manche (les lignes du haut sont peintes d'abord)
function roundPoints(lines, wall) {
  const w = wall.map((r) => [...r]);
  const out = [null, null, null, null, null];
  lines.forEach((l, row) => {
    if (l.n !== row + 1) return;
    const col = colOf(l.color, row);
    out[row] = adjacency(w, row, col).pts;
    w[row][col] = l.color;
  });
  return out;
}

function lineProblem(p, line, color) {
  const l = p.lines[line];
  if (p.wall[line][colOf(color, line)] != null) return `${NAMES[color]} DÉJÀ PEINT SUR CETTE LIGNE`;
  if (l.color != null && l.color !== color) return `LIGNE DÉJÀ EN ${NAMES[l.color]}`;
  if (l.n >= line + 1) return 'LIGNE PLEINE';
  return null;
}

const malus = (from, count) => FLOOR.slice(from, Math.min(FLOOR.length, from + count)).reduce((a, b) => a + b, 0);
const countOf = (v, source, color) => (source === 'center' ? v.center : v.pots[source] || []).filter((c) => c === color).length;

// Ce qui se passerait si on posait la sélection sur cette ligne (-1 = sol)
function previewOf(v, p, line) {
  const n = countOf(v, sel.source, sel.color);
  const brush = sel.source === 'center' && v.brush === 'center' ? 1 : 0;
  let placed = 0;
  let pts = null;
  let missing = 0;
  if (line >= 0) {
    const l = p.lines[line];
    placed = Math.min(n, line + 1 - l.n);
    const lines = p.lines.map((x, i) => (i === line ? { color: sel.color, n: x.n + placed } : x));
    missing = line + 1 - lines[line].n;
    if (!missing) pts = roundPoints(lines, p.wall)[line];
  }
  const dropped = n - placed;
  return { n, placed, dropped, missing, pts, pen: malus(p.floor.length, brush + dropped) };
}

// avancement de la fresque du décor : la meilleure fresque de la table (ligne la plus avancée, cases peintes)
function progressOf(v) {
  if (v.phase === 'over') return 1;
  let best = 0;
  for (const p of v.players) {
    const cells = p.wall.flat().filter((x) => x != null).length;
    const row = Math.max(...p.wall.map((r) => r.filter((x) => x != null).length));
    best = Math.max(best, 0.55 * (row / 5) + 0.45 * Math.min(1, cells / 20));
  }
  return Math.min(0.95, best);
}

// ---------------------------------------------------------------------------
// État local
// ---------------------------------------------------------------------------
let sel = null; // { source: index | 'center', color }
let turnKey = null;
let seenRecap = null;
let lastRound = null; // les pigments tombent dans les pots au début de chaque manche
let lastScores = new Map();
let lastFloors = new Map();
let demoPrev = null; // lecteur de règles : vue précédente, pour en déduire les effets

// ---------------------------------------------------------------------------
// Rendu
// ---------------------------------------------------------------------------
const cls = (list) => list.filter(Boolean).join(' ');

// un carreau (pigment) : image du thème selon data-c
function tl(color, { tag = 'span', extra = '', attrs = '', style = '' } = {}) {
  if (color === BRUSH) return `<span class="pa-t pa-brush ${extra}" role="img" title="PINCEAU : -1, MAIS TU COMMENCES LA PROCHAINE MANCHE" aria-label="PINCEAU"></span>`;
  const name = `${NAMES[color]} (${MOTIFS[color]})`;
  return `<${tag} class="pa-t ${extra}" data-c="${color}" ${tag === 'button' ? 'type="button"' : 'role="img"'} ${attrs} title="${name}" aria-label="${name}" ${style ? `style="${style}"` : ''}></${tag}>`;
}

function potHtml(v, pot, i, canPick, fresh) {
  const picked = sel && sel.source === i;
  const body = pot.map((c, k) => tl(c, {
    tag: canPick ? 'button' : 'span',
    extra: cls([picked && c === sel.color && 'sel', picked && c !== sel.color && 'to-center', fresh && 'enter']),
    attrs: `data-src="${i}" data-color="${c}"`,
    style: fresh ? `animation-delay:${i * 70 + k * 45}ms` : '',
  })).join('');
  const a = ((i / v.pots.length) * 360 - 90) * (Math.PI / 180);
  // rayon du cercle réglable en CSS (--pa-r) : un peu plus large sur téléphone, autour d'une palette plus grande
  const pos = `left:calc(50% + ${Math.cos(a).toFixed(4)} * var(--pa-r, 38%));top:calc(50% + ${Math.sin(a).toFixed(4)} * var(--pa-r, 38%))`;
  return `<div class="pa-pot ${pot.length ? '' : 'empty'} ${picked ? 'picked' : ''}" data-pot="${i}" style="${pos}" title="POT ${i + 1}">
    <span class="pa-pot-n">${i + 1}</span><div class="pa-pot-in">${body}</div>
  </div>`;
}

function centerHtml(v, canPick) {
  const groups = [0, 1, 2, 3, 4].map((c) => ({ c, n: v.center.filter((x) => x === c).length })).filter((g) => g.n);
  const picked = sel && sel.source === 'center';
  return `<div class="pa-center ${picked ? 'picked' : ''}" title="LE CENTRE : LES PIGMENTS LAISSÉS PAR LES POTS">
    <div class="pa-center-groups">
      ${groups.map((g) => `<span class="pa-group">${tl(g.c, {
        tag: canPick ? 'button' : 'span',
        extra: cls([picked && g.c === sel.color && 'sel']),
        attrs: `data-src="center" data-color="${g.c}"`,
      })}<b>×${g.n}</b></span>`).join('')}
      ${v.brush === 'center' ? tl(BRUSH, { extra: 'pa-center-brush' }) : ''}
      ${!groups.length && v.brush !== 'center' ? '<span class="pa-empty">VIDE</span>' : ''}
    </div>
    <span class="pa-center-label">CENTRE</span>
  </div>`;
}

function board(v, p, { mine = false, interactive = false } = {}) {
  const pts = roundPoints(p.lines, p.wall);
  const placedNow = (v.phase !== 'play' && v.recap?.find((r) => r.pid === p.id)?.placed) || [];
  const isNew = (r, col) => placedNow.some((x) => x.row === r && x.col === col);
  const rows = p.lines.map((l, row) => {
    let hint = '';
    let target = false;
    let blocked = '';
    if (interactive && sel) {
      const pb = lineProblem(p, row, sel.color);
      if (pb) {
        blocked = pb;
        hint = '<span class="pa-hint no" aria-hidden="true">✕</span>';
      } else {
        const pr = previewOf(v, p, row);
        target = true;
        hint = `<span class="pa-hint ok">${pr.missing ? `MANQUE ${pr.missing}` : `+${pr.pts} PTS`}${pr.pen ? `<em>${pr.pen} SOL</em>` : ''}</span>`;
      }
    } else if (pts[row] != null) {
      hint = `<span class="pa-hint done" title="POINTS EN FIN DE MANCHE">+${pts[row]}</span>`;
    } else if (mine) hint = '<span class="pa-hint"></span>';
    const cells = Array.from({ length: row + 1 }, (_, k) => {
      const filled = k >= row + 1 - l.n; // on remplit de droite à gauche
      return filled ? tl(l.color) : '<span class="pa-t pa-slot"></span>';
    }).join('');
    const tag = target ? 'button' : 'div';
    return `<${tag} class="${cls(['pa-line', target && 'target', blocked && 'blocked', pts[row] != null && 'full'])}" data-row="${row}" ${target ? `type="button" data-line="${row}"` : ''}
      title="${blocked || `LIGNE ${row + 1} : ${row + 1} CASE${row ? 'S' : ''}`}">${hint}<span class="pa-cells">${cells}</span></${tag}>`;
  }).join('');

  const wall = p.wall.map((r, row) => r.map((color, col) => (color != null
    ? tl(color, { extra: cls(['pa-cell', isNew(row, col) && 'new']), attrs: `data-cell="${row}-${col}"` })
    : `<span class="pa-t pa-ghost pa-cell" data-c="${colorAt(row, col)}" data-cell="${row}-${col}" title="À PEINDRE : ${NAMES[colorAt(row, col)]}"></span>`)).join('')).join('');

  let floorBtn = '';
  if (interactive && sel) {
    const fp = previewOf(v, p, -1);
    floorBtn = `<button class="btn btn-small btn-red pa-floor-btn" type="button" data-line="-1">TOUT AU SOL (${fp.pen || 0})</button>`;
  }
  const noLine = interactive && sel && p.lines.every((_, row) => lineProblem(p, row, sel.color));
  const before = lastFloors.get(p.id) ?? p.floor.length;
  const floor = FLOOR.map((m, i) => {
    const it = p.floor[i];
    const fresh = it != null && i >= before;
    return `<span class="pa-slot-f">${it != null ? tl(it, { extra: cls(['pa-broken', fresh && 'fresh']) }) : '<span class="pa-t pa-cotto"></span>'}<i>${m}</i></span>`;
  }).join('');
  const floorPen = malus(0, p.floor.length);

  return `<div class="pa-board ${mine ? 'mine' : 'mini'}">
    <div class="pa-lines">${rows}</div>
    <div class="pa-arrow" aria-hidden="true"></div>
    <div class="pa-wall" title="FRESQUE">${wall}</div>
    <div class="pa-floor-row">
      <span class="pa-floor-label">SOL</span>
      <div class="pa-floor">${floor}</div>
      <span class="pa-floor-pen ${floorPen ? 'neg' : ''}">${floorPen || 0}</span>
      ${floorBtn}
    </div>
    ${noLine ? '<p class="pa-warn">AUCUNE LIGNE POSSIBLE : TOUT VA AU SOL</p>' : ''}
  </div>`;
}

function scoreHtml(p) {
  const before = lastScores.get(p.id);
  const moved = before != null && before !== p.score ? (p.score > before ? 'up' : 'down') : '';
  return `<span>SCORE <b class="pa-score ${moved}">${p.score}</b></span><span>LIGNES <b>${p.rows}/5</b></span>`;
}

function seat(v, p, c) {
  return `<div class="seat pa-seat ${v.turn === p.id ? 'turn' : ''}" data-pid="${p.id}">
    <div class="seat-head">${c.chip(p.id)}${v.brush === p.id ? `<span class="tag-dealer" title="A LE PINCEAU">${tl(BRUSH)}</span>` : ''}</div>
    <div class="seat-stats">${scoreHtml(p)}</div>
    ${board(v, p)}
  </div>`;
}

function status(v, c) {
  const myTurn = v.turn === c.me;
  if (v.phase === 'score') return `FIN DE LA MANCHE ${v.round} : DÉCOMPTE`;
  if (v.phase === 'over') return 'DÉCOMPTE FINAL';
  if (!myTurn) return `${esc(c.name(v.turn))} CHOISIT SES PIGMENTS...`;
  if (!sel) return 'À TOI : CLIQUE SUR UN PIGMENT D’UN POT OU DU CENTRE';
  const n = countOf(v, sel.source, sel.color);
  const from = sel.source === 'center' ? 'AU CENTRE' : `DANS LE POT ${sel.source + 1}`;
  const brush = sel.source === 'center' && v.brush === 'center' ? ' + LE PINCEAU (-1)' : '';
  const rest = sel.source !== 'center' ? v.pots[sel.source].length - n : 0;
  return `${n} ${NAMES[sel.color]} ${from}${brush}${rest ? ` (${rest} AU CENTRE)` : ''} : CHOISIS UNE LIGNE QUI S’ALLUME, OU LE SOL`;
}

function bonusText(b) {
  const parts = [];
  if (b.rows) parts.push(`${b.rows} LIGNE${b.rows > 1 ? 'S' : ''} +${b.rowPts}`);
  if (b.cols) parts.push(`${b.cols} COL. +${b.colPts}`);
  if (b.colors) parts.push(`${b.colors} COUL. +${b.colorPts}`);
  return parts.length ? parts.join('<br>') : '0';
}

function recapHtml(v, c) {
  if (!v.recap) return '';
  const final = v.phase === 'over';
  const rows = [...v.recap].sort((a, b) => b.after - a.after).map((r) => `<tr data-pid="${r.pid}" class="${v.winners?.includes(r.pid) ? 'pa-winner' : ''}">
    <td class="r-name">${c.chip(r.pid, { you: false })}</td>
    <td><div class="pa-placed">${r.placed.length ? r.placed.map((x) => `<span class="pa-pl" title="LIGNE ${x.row + 1} : ${x.h} EN LIGNE, ${x.v} EN COLONNE">${tl(x.color)}<small>L${x.row + 1}</small><b>+${x.pts}</b></span>`).join('') : '<span class="pa-none">-</span>'}</div></td>
    <td class="${r.floorPen ? 'neg' : ''}">${r.floorPen || 0}</td>
    ${final ? `<td class="pa-bonus">${r.bonus ? bonusText(r.bonus) : '-'}</td>` : ''}
    <td class="pa-total">${r.before} → <b>${r.after}</b></td>
  </tr>`).join('');
  return `<div class="pa-recap ${final ? 'final' : ''}">
    <div class="pa-recap-head">${final ? 'DÉCOMPTE FINAL' : `DÉCOMPTE · MANCHE ${v.round}`}</div>
    <table class="results"><thead><tr><th></th><th>PEINT (POINTS)</th><th>SOL</th>${final ? '<th>BONUS</th>' : ''}<th>SCORE</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="pa-recap-foot">${final
      ? 'BONUS : LIGNE COMPLÈTE +2, COLONNE +7, COULEUR ×5 +10. ÉGALITÉ : LE PLUS DE LIGNES COMPLÈTES.'
      : 'LES LIGNES INCOMPLÈTES RESTENT POUR LA MANCHE SUIVANTE. LE PINCEAU COMMENCE.'}</p>
  </div>
  ${!final && c.seated ? '<button class="btn btn-big btn-green" data-next type="button">MANCHE SUIVANTE</button>' : ''}`;
}

function render(root, c) {
  const v = c.view;
  const meP = v.players.find((p) => p.id === c.me);
  const myTurn = v.phase === 'play' && v.turn === c.me && !!meP;
  if (!myTurn || (sel && countOf(v, sel.source, sel.color) === 0)) sel = null;

  const key = `${v.round}:${v.turn}`;
  if (key !== turnKey) {
    if (myTurn && turnKey !== null && !c.demo) c.sfx.turn();
    turnKey = key;
  }
  // la fresque du décor avance avec la partie
  c.scene.param('progress', progressOf(v));
  if (c.demo) demoEffects(v, c);

  const fresh = lastRound !== null && lastRound !== v.round && v.phase === 'play';
  lastRound = v.round;

  const i = v.players.findIndex((p) => p.id === c.me);
  const others = i < 0 ? v.players : [...v.players.slice(i + 1), ...v.players.slice(0, i)];
  const current = v.players.find((p) => p.id === v.turn);
  const absent = v.phase === 'play' && current && current.id !== c.me && !c.online(current.id) && c.seated;

  root.innerHTML = `
    <div class="g-head pa-head">
      <span class="round-label">MANCHE ${v.round}</span>
      <span class="pa-stock"><span class="pa-ico bag" title="PIGMENTS DANS LE SAC"></span>SAC <b>${v.bagCount}</b><span class="pa-ico crate" title="PIGMENTS JETÉS, QUI REVIENDRONT DANS LE SAC"></span>RÉSERVE <b>${v.boxCount}</b></span>
    </div>
    <div class="seats pa-seats">${others.map((p) => seat(v, p, c)).join('')}</div>
    <div class="felt pa-felt">
      <div class="pa-ring">
        ${v.pots.map((pot, k) => potHtml(v, pot, k, myTurn, fresh)).join('')}
        ${centerHtml(v, myTurn)}
      </div>
    </div>
    <div class="status ${myTurn ? 'my-turn' : ''}">${status(v, c)}</div>
    ${myTurn && sel ? '<div class="actions-row"><button class="btn btn-small btn-dark" data-cancel type="button">ANNULER LA SÉLECTION</button></div>' : ''}
    ${absent ? `<div class="actions-row"><button class="btn btn-small btn-yellow" data-auto type="button">${esc(c.name(current.id))} EST ABSENT : JOUER À SA PLACE</button></div>` : ''}
    ${v.phase !== 'play' ? recapHtml(v, c) : ''}
    ${meP ? `<div class="my-zone pa-zone">
      <div class="seat mine pa-seat ${v.turn === c.me ? 'turn' : ''}" data-pid="${c.me}">
        <div class="seat-head">${c.chip(c.me)}${v.brush === c.me ? `<span class="tag-dealer" title="TU AS LE PINCEAU">${tl(BRUSH)}</span>` : ''}</div>
        <div class="seat-stats">${scoreHtml(meP)}</div>
      </div>
      ${board(v, meP, { mine: true, interactive: myTurn })}
    </div>` : '<p class="muted tiny center">TU REGARDES CETTE PARTIE.</p>'}
  `;
  lastScores = new Map(v.players.map((p) => [p.id, p.score]));
  lastFloors = new Map(v.players.map((p) => [p.id, p.floor.length]));

  for (const b of $$('[data-src]', root)) {
    if (b.tagName !== 'BUTTON') continue;
    b.addEventListener('click', () => {
      const source = b.dataset.src === 'center' ? 'center' : Number(b.dataset.src);
      const color = Number(b.dataset.color);
      sel = sel && sel.source === source && sel.color === color ? null : { source, color };
      c.sfx.click();
      render(root, c);
    });
  }
  for (const b of $$('[data-line]', root)) {
    b.addEventListener('click', async () => {
      if (!sel) return;
      const a = { type: 'take', source: sel.source, color: sel.color, line: Number(b.dataset.line) };
      sel = null;
      await c.act(a);
    });
  }
  $('[data-cancel]', root)?.addEventListener('click', () => { sel = null; c.sfx.click(); render(root, c); });
  $('[data-auto]', root)?.addEventListener('click', () => c.act({ type: 'auto' }));
  $('[data-next]', root)?.addEventListener('click', () => c.act({ type: 'next' }));
}

// ---------------------------------------------------------------------------
// Effets
// ---------------------------------------------------------------------------
const FXC = GLAZE.map((g) => [g.b, g.l, g.m]);
const SHARDS = ['#c46a40', '#dc8e60', '#8a3e22', '#fff6e0'];
const soon = (fn, ms = 70) => setTimeout(fn, ms);
const boardOf = (pid, c) => (pid === c.me ? $('.pa-board.mine') : $(`.pa-seat[data-pid="${pid}"] .pa-board`));

// Lecteur de règles : onEvents n'est pas appelé, on déduit les moments forts de deux vues successives
function demoEffects(v, c) {
  const prev = demoPrev;
  demoPrev = v;
  if (!prev || prev === v) return;
  const me = v.players.find((p) => p.id === c.me);
  const pm = prev.players.find((p) => p.id === c.me);
  if (v.phase === 'over' && prev.phase !== 'over') c.scene.pulse(v.winners?.includes(c.me) ? 'win' : 'over');
  else if (v.round !== prev.round) c.scene.pulse('round');
  if (v.brush !== prev.brush && v.brush !== 'center') c.scene.pulse('brush');
  if (!me || !pm) return;
  const cells = (p) => p.wall.flat().filter((x) => x != null).length;
  if (cells(me) > cells(pm)) {
    c.scene.pulse('fresco');
    soon(() => c.burstOn($('.pa-board.mine .pa-wall'), { count: 26, speed: 2.2, colors: PIGS, shape: 'drop' }), 250);
  }
  if (me.floor.length > pm.floor.length) {
    c.scene.pulse('break');
    soon(() => c.burstOn($('.pa-board.mine .pa-floor'), { count: 14, speed: 1.6, colors: SHARDS }), 250);
  }
  me.lines.forEach((l, row) => {
    const was = pm.lines[row];
    if (l.n === row + 1 && was.n !== row + 1) {
      c.scene.pulse('line', { color: l.color });
      soon(() => c.burstOn($(`.pa-board.mine .pa-line[data-row="${row}"]`), { count: 16, speed: 1.6, colors: FXC[l.color], shape: 'drop' }), 250);
    }
  });
}

function onEvents(list, by, c) {
  for (const e of list) {
    if (e.type === 'auto') c.toast(`${c.name(e.pid)} EST ABSENT : COUP AUTOMATIQUE`);
    if (e.type === 'take') {
      c.sfx.draw(Math.min(e.taken, 4));
      const where = e.source === 'center' ? 'AU CENTRE' : `DANS LE POT ${Number(e.source) + 1}`;
      const dest = e.line >= 0 ? `LIGNE ${e.line + 1}` : 'AU SOL';
      if (e.pid !== c.me) c.toast(`${c.name(e.pid)} : ${e.taken} ${NAMES[e.color]} ${where} → ${dest}`);
      // les carreaux volent de leur pot (ou du centre) vers le plateau du joueur
      soon(() => {
        const from = e.source === 'center' ? $('.pa-center') : $(`.pa-pot[data-pot="${Number(e.source)}"]`);
        const b = boardOf(e.pid, c);
        const to = (e.line >= 0 && b?.querySelector(`.pa-line[data-row="${e.line}"]`)) || b?.querySelector('.pa-floor') || b;
        if (!from || !to) return;
        for (let k = 0; k < Math.min(e.taken, 4); k++) {
          setTimeout(() => c.fx.fly(from, to, { html: tl(e.color), ms: 340, scale: e.pid === c.me ? 1 : 0.6 }), k * 80);
        }
      }, 20);
      if (e.brush) {
        c.toast(`${c.name(e.pid)} PREND LE PINCEAU`);
        c.sfx.sparkle();
        c.scene.pulse('brush');
        soon(() => c.fx.floatText(boardOf(e.pid, c)?.querySelector('.pa-floor') || boardOf(e.pid, c), 'PINCEAU', { color: '#ffe08a', size: 12 }), 300);
      }
      if (e.penalty) {
        c.scene.pulse('break');
        if (e.pid === c.me) { c.sfx.bad(); c.fx.shake(1, 220); } else c.sfx.thud();
        soon(() => {
          const f = boardOf(e.pid, c)?.querySelector('.pa-floor');
          c.fx.burstOn(f, { count: 16, speed: 1.6, colors: SHARDS, gravity: 0.2 });
          if (e.pid === c.me) c.fx.floatText(f, String(e.penalty), { color: '#ff8a6a', size: 16 });
        }, 380);
      } else if (e.line >= 0 && e.placed > 0) {
        // ligne complétée : éclaboussure de sa couleur (on regarde l'écran d'après)
        soon(() => {
          const row = boardOf(e.pid, c)?.querySelector(`.pa-line[data-row="${e.line}"]`);
          if (!row?.classList.contains('full')) return;
          c.scene.pulse('line', { color: e.color });
          c.sfx.pop();
          c.fx.burstOn(row, { count: 18, speed: 1.8, colors: FXC[e.color], shape: 'drop' });
        }, 380);
      }
    }
    if (e.type === 'roundEnd' || e.type === 'over') {
      const mine = e.recap?.find((r) => r.pid === c.me);
      if (e.type === 'roundEnd') {
        c.sfx.chime();
        c.toast(`FIN DE LA MANCHE ${e.round} : DÉCOMPTE`);
        c.scene.pulse('round');
      }
      if (e.recap?.some((r) => r.placed.length)) c.scene.pulse('fresco');
      if (mine && seenRecap !== e) {
        seenRecap = e;
        // chaque carreau rejoint la fresque, l'un après l'autre
        mine.placed.forEach((x, k) => setTimeout(() => {
          const cell = $(`.pa-board.mine .pa-wall [data-cell="${x.row}-${x.col}"]`);
          c.sfx.pop();
          c.fx.burstOn(cell, { count: 14, speed: 1.8, colors: FXC[x.color], shape: 'drop' });
          c.fx.floatText(cell, `+${x.pts}`, { color: '#ffe08a', size: 14 });
        }, 260 + k * 260));
        if (mine.floorPen) {
          setTimeout(() => {
            const f = $('.pa-board.mine .pa-floor');
            c.fx.floatText(f, String(mine.floorPen), { color: '#ff8a6a', size: 14 });
            c.fx.burstOn(f, { count: 12, speed: 1.4, colors: SHARDS });
          }, 300 + mine.placed.length * 260);
        }
        if (e.type === 'roundEnd') {
          const gain = mine.after - mine.before;
          c.toast(`TOI : ${gain >= 0 ? '+' : ''}${gain} POINTS`);
        }
      }
    }
    if (e.type === 'over') {
      const won = e.winners?.includes(c.me);
      c.scene.pulse(won ? 'win' : 'over');
      if (won) { c.sfx.win?.(); c.fx.rain('confetti', 2200, { colors: [...PIGS, '#fff6e0'] }); } else c.sfx.trick();
      soon(() => c.fx.burstOn($('.pa-recap'), { count: 40, speed: 2.6, colors: PIGS, shape: 'petal' }), 300);
    }
    if (e.type === 'round') {
      c.sfx.draw(5);
      c.toast(`MANCHE ${e.round} : ${e.first === c.me ? 'TU COMMENCES' : `${c.name(e.first)} COMMENCE`} (PINCEAU)`);
    }
  }
}

function reset() {
  sel = null;
  turnKey = null;
  seenRecap = null;
  lastRound = null;
  lastScores = new Map();
  lastFloors = new Map();
  demoPrev = null;
}

function tile() {
  return `<span class="pa-tile">${[0, 1, 2, 3, 4].map((k) => tl(k)).join('')}${tl(BRUSH)}</span>`;
}

export default { render, onEvents, reset, tile };
