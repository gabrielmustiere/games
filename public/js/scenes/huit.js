/* Décor du 8 AMÉRICAIN : road trip au crépuscule.
   Ciel sarcelle → orange → rose, premières étoiles, croissant de lune, buttes et mesas en trois plans,
   route qui file vers l'horizon, poteaux télégraphiques, station-service rétro, et un diner d'inox sous
   sa grande enseigne au néon (un « 8 » qui grésille). Sur la nationale : berlines à ailerons et pick-up,
   phares allumés ; virevoltants, poussière, oiseaux.
   Paramètres : dir (1 = sens normal, 0 = sens inversé : les voitures font demi-tour), heat (0..1 : pénalité cumulée,
   l'horizon rougeoie et le chenillard s'affole).
   Événements : eight { suit }, plus2, penalty { count } (un camion déboule), denounce (voiture de patrouille),
   reverse, shout, round, over, win (feux d'artifice). */
import * as P from '../pix.js';

const INK = '#150c1e';
const SKY = [[0, '#0b2233'], [0.2, '#103c4a'], [0.4, '#17606a'], [0.56, '#2a9d8f'], [0.68, '#8fd6b4'],
  [0.79, '#f9c66b'], [0.89, '#f4944a'], [0.96, '#e8604c'], [1, '#d9456b']];
const NEON = { S: '#e8f4ff', H: '#ff4f7b', D: '#4fa8ff', C: '#4fe08a' };
const PARTY = ['#ff4f7b', '#ffe14f', '#4ff0e0', '#4fe08a', '#4fa8ff'];
const FAR = ['#8f3f66', '#a8506e', '#cf6f7c', null];
const MID = ['#4a1f44', '#7a3344', '#e08a52', '#5f2740'];
const CACTUS = ['#0e2a2c', '#1b4a42', '#3f8a6e'];

// ---------------------------------------------------------------------------
// Véhicules (profil, tournés vers la droite)
// ---------------------------------------------------------------------------
const FIX = { k: INK, w: '#0b2233', g: '#4ff0e0', c: '#c8d8e4', t: INK, h: '#8fa8c2', y: '#fff3d4', r: '#ff4f7b', o: '#b5533c' };
const PAINTS = [
  { b: '#2a9d8f', l: '#8fd6b4', d: '#17606a' }, // sarcelle
  { b: '#d9456b', l: '#ff8fa0', d: '#8f2d56' }, // cerise
  { b: '#f9c66b', l: '#ffe9a8', d: '#b5533c' }, // crème
  { b: '#4a5d7a', l: '#8fa8c2', d: '#2a3550' }, // gris acier
];
const PATROL = { b: '#e8f4ff', l: '#ffffff', d: '#1a2233' };
const CAR = [
  '..........llllllll........',
  '.........bgwwkwwwgb.......',
  'l.......bwwwwkwwwwwb......',
  'bllllllllllllllllllllllb..',
  'rbbbbbbbbbbbbkbbbbbbbbbbb.',
  'rbbbbbbbbbbbbkbbbbbbbbbbby',
  'ccddddddddddddddddddddddcc',
  '..dtttdddddddddddddtttdd..',
  '..tthtt...........tthtt...',
  '...ttt.............ttt....',
];
const PICKUP = [
  '............lllllll.......',
  '...oooo....bgwwkwwgb......',
  '..ooooooo..bwwwkwwwwb.....',
  'blllllllllllllllllllllllb.',
  'rbdbdbdbdbdbbbbkbbbbbbbbb.',
  'rbbbbbbbbbbbbbbkbbbbbbbbby',
  'ccddddddddddddddddddddddcc',
  '..dtttdddddddddddddtttdd..',
  '..tthtt...........tthtt...',
  '...ttt.............ttt....',
];
const CAR_S = ['.....llll....', 'l...bwkwwb...', 'rbbbbbbbbbbby', 'cddddddddddcc', '.tt.....tt...'];
const PICKUP_S = ['......lll....', '.oo..bwkwb...', 'rbdbdbbbbbbby', 'cddddddddddcc', '.tt.....tt...'];
const WEED = [['.ooo..', 'o.p.oo', 'op.o.o', 'o.oo.p', '.o..o.', '..oo..'], ['..oo..', 'op..o.', 'o.oo.o', '.o.opo', 'oo.o.o', '.ooo..']];
const WEED_S = [['.o.', 'o.o', '.o.'], ['o.o', '.o.', 'o.o']];
const BIRD = [['k...k', '.k.k.', '..k..'], ['.....', 'kk.kk', '..k..'], ['..k..', '.k.k.', 'k...k']];

const pair = (c, hy) => ({ r: c, l: P.flip(c), w: c.width, h: c.height, hy });
const vehicle = (rows, paint, hy) => pair(P.outline(P.spr(rows, { ...FIX, ...paint }), INK), hy);

// semi-remorque : u = 1 (petit décor) ou 2
function truck(u) {
  const [c, g] = P.mk(24 * u, 8 * u);
  const R = (x, y, w, h, col) => P.rect(g, x * u, y * u, w * u, h * u, col);
  R(0, 0, 15, 6, '#ffe9a8'); // remorque
  P.rect(g, 0, 0, 15 * u, 1, '#fff8e0');
  P.rect(g, 0, 6 * u - 1, 15 * u, 1, '#c9a86a');
  if (u > 1) for (let x = 3; x < 30; x += 5) P.rect(g, x, 1, 1, 10, '#ecd592');
  R(15, 5, 1, 1, INK); // attelage
  R(16, 1, 4, 5, '#d9456b'); // cabine
  R(20, 3, 3, 3, '#d9456b'); // capot
  P.rect(g, 16 * u, u, 4 * u, 1, '#ff8fa0');
  P.rect(g, 20 * u, 3 * u, 3 * u, 1, '#ff8fa0');
  R(18, 2, 2, 1, '#0b2233'); // pare-brise
  if (u > 1) { P.px(g, 36, 4, '#4ff0e0'); P.rect(g, 32, 6, 1, 6, '#8f2d56'); }
  P.rect(g, 16 * u, 0, 1, u, '#8fa8c2'); // échappement
  R(0, 6, 23, 1, '#2a1530'); // châssis
  P.rect(g, 23 * u - 1, 5 * u, 1, u, '#fff3d4'); // phare
  P.rect(g, 23 * u, 6 * u, u, 1, '#c8d8e4'); // pare-chocs
  P.rect(g, 0, 5 * u, 1, u, '#ff4f7b');
  for (const wx of [2, 5, 12, 18, 21]) {
    if (u === 1) P.rect(g, wx, 6, 2, 2, INK);
    else { P.disc(g, wx * 2 + 1, 13, 2, INK); P.px(g, wx * 2 + 1, 13, '#8fa8c2'); }
  }
  return pair(P.outline(c, INK), 5 * u + 1);
}

// faisceau de phare tramé (vers la droite)
function beam(len, half) {
  const [c, g] = P.mk(len, half * 2 + 1);
  for (let x = 0; x < len; x++) {
    const f = x / len;
    const hh = Math.round(half * (0.2 + 0.8 * f));
    for (let y = -hh; y <= hh; y++) {
      if ((1 - f) * (1 - (Math.abs(y) / (hh + 1)) * 0.6) > P.bayer(x, y + half)) P.px(g, x, y + half, '#ffe9a8');
    }
  }
  return { r: c, l: P.flip(c), len, half };
}

// halo tramé d'un néon
function glow(r, color, k = 0.75) {
  const [c, g] = P.mk(r * 2 + 1, r * 2 + 1);
  for (let y = 0; y <= 2 * r; y++) {
    for (let x = 0; x <= 2 * r; x++) {
      const d = Math.hypot(x - r, y - r) / r;
      if (d < 1 && (1 - d) * (1 - d) * k > P.bayer(x, y)) P.px(g, x, y, color);
    }
  }
  return c;
}

// ---------------------------------------------------------------------------
// Paysage et bâtiments
// ---------------------------------------------------------------------------
// Butte : talus en pente coiffé d'une falaise à sommet plat. cols = [ombre, roche, lumière, strate]
function butte(g, x, base, w, h, cols, seed, spire = 0) {
  x = Math.round(x); base = Math.round(base); w = Math.max(6, Math.round(w)); h = Math.max(4, Math.round(h));
  const r = P.rng(seed);
  const [dk, mid, lt, band] = cols;
  const talus = Math.max(1, Math.round(h * r.range(0.26, 0.4)));
  const cap = Math.max(3, Math.round(w * r.range(0.4, 0.58)));
  const off = Math.round((w - cap) * r.range(0.4, 0.6));
  const prof = new Array(w);
  for (let i = 0; i < w; i++) {
    let v;
    if (i < off) v = talus * ((i + 1) / (off + 1));
    else if (i < off + cap) {
      const edge = Math.min(i - off, off + cap - 1 - i) / cap;
      v = h - (edge < 0.07 ? Math.max(1, h * 0.12) : edge < 0.15 ? Math.max(0, h * 0.04) : 0) - Math.round(P.noise1(i * 0.35, seed) * Math.min(2, h * 0.1));
    } else v = talus * ((w - i) / (w - off - cap + 1));
    prof[i] = Math.max(1, Math.round(v));
  }
  if (spire) {
    const sx = Math.round(off + cap + (w - off - cap) * 0.3);
    const sw = Math.max(2, Math.round(w * 0.07));
    for (let i = sx; i < sx + sw && i < w; i++) prof[i] = Math.round(h * spire) - (i === sx ? 1 : 0);
  }
  P.paint(g, x, base - h, w, h + 1, (px, py) => {
    const i = px - x;
    const yy = base - py;
    if (i < 0 || i >= w || yy > prof[i]) return null;
    const leftEdge = i === 0 || prof[i - 1] < yy;
    const rightEdge = i === w - 1 || prof[i + 1] < yy;
    if (yy === prof[i] || leftEdge) return lt || mid;
    if (rightEdge) return dk;
    const f = (i - off) / cap; // 0 à gauche du plateau, 1 à droite
    if (yy > talus) {
      if (band && yy % 4 === 1 && P.hash(px >> 1, yy, seed) < 0.7) return band;
      if (band && P.hash(px, 3, seed) < 0.14) return dk; // cannelures de la falaise
      return f > 0.5 && (f - 0.5) * 2.4 > P.bayer(px, py) ? dk : mid;
    }
    const s = 0.2 + (f > 0.5 ? 0.35 : 0) + (1 - yy / talus) * 0.25;
    return s > P.bayer(px, py) ? dk : mid;
  });
}

// le « 8 » en tube de néon (deux boucles), ou en police 3×5 quand l'enseigne est petite
function eight(g, cx, cy, R, col, core) {
  if (R < 8) { P.text(g, '8', cx - 1, cy - 2, col); return; }
  const r1 = Math.max(2, Math.round(R * 0.26));
  const r2 = Math.max(3, Math.round(R * 0.34));
  const c1 = cy - (r1 + r2) + r1;
  const c2 = c1 + r1 + r2;
  P.ring(g, cx, c1, r1, col);
  P.ring(g, cx, c2, r2, col);
  P.ring(g, cx, c1, r1 - 1, core);
  P.ring(g, cx, c2, r2 - 1, core);
}

// mât de l'enseigne : disque au « 8 » cerclé d'ampoules, flèche « OPEN ». Dessine l'état éteint.
function pylon(g, x, base, ph, R, big) {
  const top = base - ph;
  const cy = top + R + 1;
  const sc = big ? 2 : 1;
  const pw = P.textW('OPEN', sc) + (big ? 8 : 4);
  const phh = 5 * sc + (big ? 6 : 4);
  const py = cy + R + (big ? 4 : 2);
  const px0 = x - Math.floor(pw / 2);
  // jambes en treillis
  if (big) {
    for (const lx of [x - 3, x + 2]) { P.rect(g, lx, cy, 2, base - cy, '#4a5d7a'); P.rect(g, lx, cy, 1, base - cy, '#8fa8c2'); }
    for (let y = py + phh + 1; y < base - 3; y += 4) P.line(g, x - 1, y, x + 1, y + 2, '#4a5d7a');
  } else { P.rect(g, x, cy, 1, base - cy, '#8fa8c2'); P.rect(g, x + 1, cy, 1, base - cy, '#4a5d7a'); }
  // disque
  P.disc(g, x, cy, R + 1, INK);
  P.disc(g, x, cy, R, '#0b2233');
  P.ring(g, x, cy, R, '#4a5d7a');
  eight(g, x, cy, R, '#5a2742', '#3a1a3a');
  // panneau fléché
  P.rect(g, px0 - 1, py - 1, pw + 2, phh + 2, INK);
  P.rect(g, px0, py, pw, phh, '#0b2233');
  P.box(g, px0, py, pw, phh, '#8fa8c2');
  P.rect(g, px0, py, pw, 1, '#c8d8e4');
  const tip = Math.floor(phh / 2);
  for (let i = 0; i <= tip; i++) { P.rect(g, px0 + pw, py + i, tip - i + 1, 1, i === 0 ? '#c8d8e4' : '#8fa8c2'); P.rect(g, px0 + pw, py + phh - 1 - i, tip - i + 1, 1, '#4a5d7a'); }
  const ox = px0 + (big ? 4 : 2);
  const oy = py + (big ? 3 : 2);
  P.text(g, 'OPEN', ox, oy, '#17606a', { scale: sc });
  const nb = Math.max(8, Math.round((2 * Math.PI * R) / 3));
  const bulbs = Array.from({ length: nb }, (_, i) => {
    const a = (i / nb) * Math.PI * 2 - Math.PI / 2;
    return [Math.round(x + Math.cos(a) * R), Math.round(cy + Math.sin(a) * R)];
  });
  return { cx: x, cy, R, bulbs, open: { x: ox, y: oy, sc, w: pw, cx: px0 + pw / 2, cy: py + phh / 2 }, half: Math.floor(pw / 2) };
}

// le diner : wagon d'inox, toit sarcelle, bandeau cerise, baies éclairées, enseigne de toit
function diner(g, x, base, w, h, r) {
  const top = base - h;
  const roofH = Math.max(2, Math.round(h * 0.17));
  const winY = top + roofH + 1;
  const winH = Math.max(4, Math.round(h * 0.38));
  const sill = winY + winH;
  const stripeH = Math.max(1, Math.round(h * 0.08));
  P.rect(g, x - 1, top + 1, w + 2, h - 1, INK);
  P.rect(g, x, top, w, h, INK);
  P.rect(g, x, top + 1, w, h - 2, '#4a5d7a');
  for (let y = sill + 1 + stripeH + 1; y < base - 1; y += 2) P.rect(g, x, y, w, 1, '#8fa8c2'); // cannelures
  P.rect(g, x + 1, top, w - 2, roofH, '#17606a');
  P.rect(g, x, top + 1, w, roofH - 1, '#17606a');
  P.rect(g, x + 2, top, w - 4, 1, '#2a9d8f');
  P.rect(g, x, top + roofH, w, 1, '#c8d8e4');
  P.rect(g, x, sill, w, 1, '#c8d8e4');
  P.rect(g, x, sill + 1, w, stripeH, '#d9456b');
  if (stripeH > 1) P.rect(g, x, sill + 1, w, 1, '#ff8fa0');
  // baies vitrées
  const ww = Math.max(3, Math.round(winH * 1.1));
  const gap = h >= 20 ? 2 : 1;
  const dw = Math.max(3, Math.round(h * 0.3));
  const doorX = x + Math.round(w * 0.5) - Math.floor(dw / 2);
  P.rect(g, x + 1, winY, w - 2, winH, '#2a3550');
  for (let wx = x + 2; wx + ww <= x + w - 2; wx += ww + gap) {
    if (wx + ww > doorX - 1 && wx < doorX + dw + 1) continue;
    P.rect(g, wx, winY, ww, winH, '#f9c66b');
    P.rect(g, wx, winY, ww, Math.max(1, Math.round(winH * 0.55)), '#ffe9a8');
    P.px(g, wx, winY, '#fff8e0');
    if (r.chance(0.65) && ww >= 4) { // un client attablé
      const hx = wx + r.int(1, ww - 3);
      P.rect(g, hx, sill - 3, 2, 2, '#3a1a3a');
      P.rect(g, hx - 1, sill - 1, 4, 1, '#3a1a3a');
    }
  }
  // porte et auvent rayé
  P.rect(g, doorX - 1, winY - 1, dw + 2, base - winY, INK);
  P.rect(g, doorX, winY, dw, base - winY - 1, '#17606a');
  P.rect(g, doorX + 1, winY + 1, dw - 2, Math.max(2, winH - 2), '#ffe9a8');
  P.px(g, doorX + dw - 2, sill + 1, '#fff3d4');
  for (let i = -2; i < dw + 2; i++) {
    P.px(g, doorX + i, winY - 2, (i + 2) % 2 ? '#fff3d4' : '#d9456b');
    if (h >= 20) P.px(g, doorX + i, winY - 1, (i + 2) % 2 ? '#d9ccb0' : '#8f2d56');
  }
  // lumière des baies sur le bas-côté
  P.veil(g, x + 2, base, w - 4, Math.max(2, Math.round(h * 0.14)), '#f9c66b', 0.35);
  // enseigne de toit (éteinte ; les lettres s'allument dans frame)
  const sc = h >= 20 ? 2 : 1;
  const tw = P.textW('DINER', sc);
  const pad = sc + 1;
  const bw = tw + pad * 2;
  const bh = 5 * sc + pad * 2;
  const bx = x + Math.round(w * 0.5) - Math.floor(bw / 2);
  const by = top - bh - sc;
  for (const fx of [bx + 2, bx + bw - 3]) P.rect(g, fx, by + bh, 1, sc + 1, '#8fa8c2');
  P.rect(g, bx - 1, by - 1, bw + 2, bh + 2, INK);
  P.rect(g, bx, by, bw, bh, '#0b2233');
  P.rect(g, bx, by, bw, 1, '#4a5d7a');
  P.text(g, 'DINER', bx + pad, by + pad, '#5a2742', { scale: sc });
  return { x: bx + pad, y: by + pad, sc, w: tw };
}

// station-service rétro : auvent, deux pompes à globe, guérite, enseigne ronde
function station(g, xr, base, w, h, big) {
  const x = xr - w;
  const top = base - h;
  const slab = big ? 7 : 2;
  const ow = Math.round(w * 0.4);
  const ox = xr - ow;
  P.rect(g, ox - 1, top + slab - 1, ow + 2, h - slab + 1, INK);
  P.rect(g, ox, top + slab, ow, h - slab, '#17606a');
  P.rect(g, ox, top + slab, 1, h - slab, '#2a9d8f');
  const wh = Math.max(2, Math.round((h - slab) * 0.4));
  P.rect(g, ox + 2, top + slab + 2, ow - (big ? 9 : 5), wh, '#ffe9a8');
  P.rect(g, ox + 2, top + slab + 2 + wh - 1, ow - (big ? 9 : 5), 1, '#f9c66b');
  P.rect(g, xr - (big ? 5 : 3), top + slab + 2, big ? 3 : 2, h - slab - 2, '#0b2233');
  // auvent
  P.rect(g, x - 1, top - 1, w + 2, slab + 2, INK);
  P.rect(g, x, top, w, slab, '#c8d8e4');
  P.rect(g, x, top, w, 1, '#f4fbff');
  P.rect(g, x, top + slab - 1, w, 1, '#d9456b');
  if (big) { P.text(g, 'GAS', x + 4, top + 1, '#d9456b'); P.rect(g, x + 18, top + 2, w - 22, 1, '#8fa8c2'); P.rect(g, x + 18, top + 4, w - 22, 1, '#8fa8c2'); }
  P.rect(g, x + 1, top + slab, 1, h - slab, '#8fa8c2');
  P.rect(g, x, top + slab, w - ow, 1, '#4ff0e0'); // néon sous l'auvent
  // pompes
  const pw = big ? 4 : 2;
  const ph = Math.max(3, Math.round((h - slab) * 0.62));
  for (const f of [0.22, 0.44]) {
    const px0 = x + Math.round(w * f);
    P.rect(g, px0 - 1, base - ph - 1, pw + 2, ph + 1, INK);
    P.rect(g, px0, base - ph, pw, ph, '#d9456b');
    P.rect(g, px0, base - ph, 1, ph, '#ff8fa0');
    if (big) { P.rect(g, px0 + 1, base - ph + 2, 2, 2, '#fff3d4'); P.rect(g, px0, base - 2, pw, 1, '#8f2d56'); }
    P.rect(g, px0 + (big ? 1 : 0), base - ph - (big ? 3 : 2), big ? 2 : 2, big ? 2 : 1, '#ffe9a8'); // globe
  }
  // enseigne ronde sur son mât
  const sr = big ? 5 : 2;
  const sx = x - sr - (big ? 4 : 2);
  const sy = top - sr;
  P.rect(g, sx, sy, big ? 2 : 1, base - sy, '#4a5d7a');
  P.disc(g, sx, sy, sr + 1, INK);
  P.disc(g, sx, sy, sr, '#e8604c');
  if (big) { P.ring(g, sx, sy, sr, '#fff3d4'); P.rect(g, sx - 2, sy, 5, 1, '#fff3d4'); P.rect(g, sx, sy - 2, 1, 5, '#fff3d4'); } else P.px(g, sx, sy, '#fff3d4');
}

// grésillement d'un tube : allumé presque tout le temps, avec des salves de coupures
function flick(t, seed) {
  const k = t % 3.1;
  if (k < 2.2 || k > 2.75) return true;
  return P.hash(Math.floor(t * 14), seed) > 0.5;
}

function launch(S, st, n) {
  for (let i = 0; i < n; i++) {
    st.rockets.push({
      x: S.W * (0.12 + Math.random() * 0.76), y: st.hz, vy: -S.H * (0.55 + Math.random() * 0.2),
      top: S.H * (0.08 + Math.random() * 0.22), wait: i * 0.26 + Math.random() * 0.2, c: PARTY[(Math.random() * PARTY.length) | 0],
    });
  }
}

export default {
  focus: [0.5, 0.515],

  init(S) {
    const { W, H } = S;
    const r = S.rand;
    const big = H >= 200;
    const hz = Math.round(H * 0.56); // horizon
    const gy = Math.round(H * 0.605); // sol des bâtiments
    const rh = Math.max(5, Math.round(H * 0.045)); // largeur de la nationale
    const ry = gy + Math.max(2, Math.round(H * 0.012));
    const ny = ry + rh + Math.max(2, Math.round(H * 0.02));
    const st = {
      big, hz, gy, ry, rh, dir: 1, rockets: [], booms: [], birds: [], flock: 0, flash8: 0, suit: 'H',
      blink: 0, party: 0, warn: 0, skid: 0, rush: null, glows: new Map(),
    };

    // géométrie du héros : station — mât de l'enseigne — diner
    const pH = Math.round(H * (big ? 0.3 : 0.2));
    const R = big ? Math.max(9, Math.round(pH * 0.15)) : Math.max(5, Math.round(pH * 0.22));
    const half = Math.floor((P.textW('OPEN', big ? 2 : 1) + (big ? 8 : 4)) / 2);
    const dW = Math.max(34, Math.min(Math.round(H * 0.36), W - 2 * half - 12));
    const dH = Math.max(11, Math.round(H * 0.085));
    let dX = Math.round(W * 0.56) - Math.round(dW / 2);
    let pX = dX - half - 4;
    const shift = Math.max(0, half + 2 - pX);
    dX += shift; pX += shift;
    const gW = Math.max(22, Math.round(H * 0.2));
    const gR = pX - half - Math.max(7, Math.round(H * 0.055));

    st.sky = S.layer(0, (g, b) => {
      P.vgrad(g, b.x0, b.y0, b.w, hz - b.y0 + 3, SKY);
      P.rect(g, b.x0, hz + 3, b.w, b.y1 - hz, '#9a4460');
      // le soleil vient de passer derrière les buttes : une lueur sur l'horizon
      const sx = Math.round(W * 0.33);
      const gw = Math.max(40, W * 0.42);
      const gh = H * 0.17;
      P.veil(g, sx - gw, hz - gh, gw * 2, gh + 3, '#ffe9a8', (x, y) => {
        const dx = (x - sx) / gw;
        const dy = (hz - y) / gh;
        const d = dx * dx + dy * dy;
        return d < 1 ? (1 - d) * 0.6 : 0;
      });
      P.stars(g, b.x0, b.y0, b.w, H * 0.3, Math.round((W * H) / 650), 8, ['#fff3d4', '#8fd6b4', '#c8d8e4'], 0.08);
    });
    st.tw = Array.from({ length: Math.max(4, Math.round(W / 36)) }, () => ({ x: r.int(2, W - 3), y: r.int(2, Math.round(H * 0.26)), f: r.range(0.8, 2.6) }));
    st.moon = S.layer(0.04, (g) => {
      const mr = Math.max(4, Math.round(H * 0.045));
      const mx = Math.round(W * 0.82);
      const my = Math.round(H * 0.13);
      P.veil(g, mx - mr * 3, my - mr * 3, mr * 6, mr * 6, '#8fd6b4', (x, y) => {
        const d = Math.hypot(x - mx, y - my) / (mr * 3);
        return d < 1 ? (1 - d) * (1 - d) * 0.45 : 0;
      });
      P.paint(g, mx - mr - 1, my - mr - 1, mr * 2 + 3, mr * 2 + 3, (x, y) => {
        const dx = x - mx;
        const dy = y - my;
        if (dx * dx + dy * dy > mr * mr + mr) return null;
        const ex = dx - mr * 0.5;
        const ey = dy + mr * 0.32;
        if (ex * ex + ey * ey < mr * mr * 0.92) return null; // l'ombre : il reste un croissant
        return dx * dx + dy * dy > (mr - 1.2) * (mr - 1.2) ? '#ffe9a8' : '#fff8e0';
      });
    });
    const clouds = (seed, n, cols) => S.strip(Math.max(260, W), Math.max(14, Math.round(H * 0.15)), (g, w, h) => {
      const rr = P.rng(seed);
      for (let i = 0; i < n; i++) {
        const cw = rr.int(22, 60);
        P.cloud(g, rr.int(cw, w - cw), rr.int(5, h - 4), cw, rr.int(2, big ? 5 : 3), cols, seed + i);
      }
    });
    st.cloudsB = clouds(31, 4, ['#103c4a', '#17606a', '#2a9d8f']);
    st.cloudsA = clouds(47, 5, ['#8f2d56', '#e8604c', '#f9c66b']);
    // voile rouge de l'horizon quand les +2 s'accumulent
    st.heatL = S.layer(0, (g, b) => {
      const hh = Math.round(H * 0.3);
      P.veil(g, b.x0, hz - hh, b.w, hh + 3, '#e8304c', (x, y) => P.clamp((y - (hz - hh)) / hh) * 0.6);
    });

    const range = (g, b, seed, cols, wMin, wMax, hMin, hMax, gapMax, base) => {
      const rr = P.rng(seed);
      let x = b.x0 - rr.int(0, Math.round(H * 0.1));
      while (x < b.x1) {
        const w = rr.int(Math.round(H * wMin), Math.round(H * wMax));
        butte(g, x, base, w, rr.int(Math.round(H * hMin), Math.round(H * hMax)), cols, rr.int(1, 9999), rr.chance(0.35) ? rr.range(0.5, 0.85) : 0);
        x += w + rr.int(Math.round(H * 0.03), Math.round(H * gapMax));
      }
    };
    st.far = S.layer(0.1, (g, b) => {
      P.ridge(g, { x0: b.x0, x1: b.x1, base: hz + 2, amp: H * 0.03, seed: 5, freq: 0.03, bottom: hz + 5, color: FAR[1], light: FAR[2] });
      range(g, b, 21, FAR, 0.1, 0.26, 0.04, 0.1, 0.18, hz + 3);
    });
    st.mid = S.layer(0.22, (g, b) => {
      range(g, b, 77, MID, 0.16, 0.42, 0.07, 0.19, 0.3, hz + 4);
    });

    // la plaine, la route qui file vers l'horizon, le pylône radio
    st.ribbon = [];
    st.plain = S.layer(0.4, (g, b) => {
      P.vgrad(g, b.x0, hz + 1, b.w, b.y1 - hz, [[0, '#9a4460'], [0.16, '#6b2d4f'], [1, '#3a1a3a']]);
      const rr = P.rng(13);
      for (let i = 0; i < W * 0.5; i++) P.rect(g, rr.int(b.x0, b.x1), rr.int(hz + 2, b.y1), rr.int(1, 4), 1, rr.chance(0.5) ? '#5a2742' : '#7a3344');
      for (let i = 0; i < W / 22; i++) P.cactus(g, rr.int(b.x0, b.x1), rr.int(hz + 3, ry), rr.int(3, big ? 8 : 4), CACTUS, 40 + i);
      const jx = gR - gW - Math.round(H * 0.07);
      const vx = jx + Math.round(H * 0.13);
      const n = Math.max(3, ry - hz - 1);
      for (let i = 0; i < n; i++) {
        const f = i / (n - 1);
        const x = Math.round(vx + (jx - vx) * Math.pow(f, 1.7));
        const hw = Math.round(f * f * Math.max(2, H * 0.022));
        const y = hz + 2 + i;
        P.rect(g, x - hw, y, hw * 2 + 1, 1, '#2a1530');
        if (hw > 1 && i % 2) P.px(g, x, y, '#f9c66b');
        st.ribbon.push({ x, y, hw });
      }
      for (const f of [0.3, 0.55, 0.85]) { // poteaux le long de la route lointaine, de plus en plus petits
        const row = st.ribbon[Math.floor(f * (n - 1))];
        const ph = Math.max(2, Math.round(f * f * H * 0.05));
        P.rect(g, row.x + row.hw + 2, row.y - ph, 1, ph, INK);
        P.rect(g, row.x + row.hw + 1, row.y - ph, 3, 1, INK);
      }
      const tx = Math.round(W * 0.91);
      const th = Math.round(H * 0.17);
      P.line(g, tx, hz + 2, tx, hz + 2 - th, INK);
      for (let y = 3; y < th; y += 3) P.rect(g, tx - (y * 2 < th ? 0 : 1), hz + 2 - th + y, y * 2 < th ? 1 : 3, 1, INK);
      P.line(g, tx - 3, hz + 2, tx, hz + 2 - Math.round(th * 0.45), INK);
      P.line(g, tx + 3, hz + 2, tx, hz + 2 - Math.round(th * 0.45), INK);
      st.tower = { x: tx, y: hz + 1 - th };
    });

    // le bord de la nationale : poteaux, station, enseigne, diner, chaussée
    const poleH = Math.max(10, Math.round(H * 0.13));
    st.poleH = poleH;
    st.road = S.layer(0.55, (g, b) => {
      P.rect(g, b.x0, gy, b.w, b.y1 - gy, '#4a2040');
      P.veil(g, b.x0, gy, b.w, ry - gy, '#6b2d4f', 0.5);
      const span = Math.max(36, Math.round(H * 0.3));
      const poles = [];
      for (let x = Math.floor(b.x0 / span) * span + Math.round(span * 0.4); x < b.x1 + span; x += span) {
        if (x > gR - gW - 8 && x < dX + dW + 6) continue; // pas devant le héros
        poles.push(x);
      }
      const wires = big ? [1, 5] : [1];
      for (let i = 0; i + 1 < poles.length; i++) {
        const x0 = poles[i];
        const x1 = poles[i + 1];
        const sag = Math.max(2, Math.round((x1 - x0) * 0.06));
        for (let x = x0; x <= x1; x++) {
          const f = (x - x0) / (x1 - x0);
          for (const wy of wires) P.px(g, x, gy - poleH + wy + Math.round(4 * f * (1 - f) * sag), INK);
        }
        if (i % 2 === 0) { // des oiseaux sur le fil
          const bx = Math.round(x0 + (x1 - x0) * 0.42);
          for (let k = 0; k < (big ? 3 : 1); k++) P.rect(g, bx + k * 4, gy - poleH + sag - 1, 2, 2, INK);
          st.wire = { x: bx, y: gy - poleH + sag };
        }
      }
      for (const x of poles) {
        P.rect(g, x, gy - poleH, big ? 2 : 1, poleH, INK);
        P.rect(g, x - (big ? 3 : 2), gy - poleH + 1, big ? 8 : 5, 1, INK);
        if (big) { P.rect(g, x - 2, gy - poleH + 5, 6, 1, INK); P.px(g, x - 3, gy - poleH, '#8fd6b4'); P.px(g, x + 4, gy - poleH, '#8fd6b4'); }
      }
      station(g, gR, gy, gW, Math.max(9, Math.round(H * 0.075)), big);
      st.sign = pylon(g, pX, gy, pH, R, big);
      st.dinerSign = diner(g, dX, gy, dW, dH, P.rng(4));
      // chaussée
      P.rect(g, b.x0, ry, b.w, rh, '#2a1530');
      P.rect(g, b.x0, ry, b.w, 1, '#6b2d4f');
      P.rect(g, b.x0, ry + rh - 1, b.w, 1, INK);
      const dash = big ? 10 : 6;
      for (let x = Math.floor(b.x0 / dash) * dash; x < b.x1; x += dash) P.rect(g, x, ry + Math.floor(rh / 2), big ? 5 : 3, 1, '#f9c66b');
      P.rect(g, b.x0, ry + rh, b.w, b.y1 - ry - rh, '#3a1a3a');
    });
    if (!st.wire) st.wire = { x: Math.round(W * 0.2), y: gy - poleH };

    // le bas-côté proche : saguaros, rochers, écusson de la route 8
    st.near = S.layer(0.85, (g, b) => {
      const ys = P.ridge(g, { x0: b.x0, x1: b.x1, base: ny + 2, amp: Math.max(2, H * 0.016), seed: 9, freq: 0.05, bottom: b.y1, color: '#2a1530', light: '#5a2742' });
      const at = (x) => ys[Math.max(0, Math.min(ys.length - 1, Math.round(x) - b.x0))];
      // le sol accroche encore un peu de lumière près de la route, puis s'éteint ; ornières et broussailles
      const gh = Math.max(8, Math.round(H * 0.16));
      P.veil(g, b.x0, ny, b.w, gh, '#5a2742', (x, y) => (y > at(x) + 1 ? (1 - (y - ny) / gh) * 0.55 : 0));
      const rr = P.rng(17);
      for (let i = 0; i < W * 0.9; i++) {
        const x = rr.int(b.x0, b.x1);
        const y = rr.int(ny + 4, b.y1);
        P.rect(g, x, y, rr.int(2, 7), 1, rr.chance(0.35) ? '#4a2040' : '#1c0f24');
        if (rr.chance(0.12)) { P.rect(g, x, y - 2, 1, 2, '#5a2742'); P.px(g, x + 2, y - 1, '#7a3344'); P.px(g, x - 1, y - 1, '#5a2742'); }
      }
      P.tufts(g, b.x0, b.x1, ys, ['#5a2742', '#7a3344'], 5, 0.14, big ? 3 : 2);
      const left = gR - gW - 6;
      const right = dX + dW + 6;
      const spots = [left * 0.25, left * 0.7, right + (W - right) * 0.45, right + (W - right) * 0.85, -W * 0.03, W * 1.03, left * 0.48, right + (W - right) * 0.65];
      spots.forEach((x, i) => {
        if (x > left - 4 && x < right + 4) return;
        P.cactus(g, x, at(x) + (i > 5 ? Math.round(H * 0.09) : 2), rr.int(Math.round(H * 0.1), Math.round(H * (i > 5 ? 0.24 : 0.19))), CACTUS, 60 + i);
      });
      for (let i = 0; i < W / 40; i++) {
        const x = rr.int(b.x0, b.x1);
        P.rock(g, x, at(x) + rr.int(2, Math.max(3, Math.round(H * 0.06))), rr.int(4, big ? 11 : 6), rr.int(2, big ? 5 : 3), ['#150c1e', '#3a1a3a', '#7a3344'], 80 + i);
      }
      // écusson « 8 » sur son piquet
      const sx = Math.min(W - 6, right + Math.round(H * 0.07));
      const sy = at(sx) + 1;
      const sh = Math.max(9, Math.round(H * 0.075));
      P.rect(g, sx, sy - sh, 1, sh, '#8fa8c2');
      P.rect(g, sx - 3, sy - sh - 8, 7, 8, INK);
      P.rect(g, sx - 2, sy - sh - 7, 5, 6, '#fff3d4');
      P.px(g, sx - 3, sy - sh - 8, '#2a1530'); P.px(g, sx + 3, sy - sh - 8, '#2a1530');
      P.text(g, '8', sx - 1, sy - sh - 7, INK);
    });

    // premier plan : clôture, herbes sèches, grand saguaro et yucca en ombres chinoises
    st.front = S.layer(1.25, (g, b) => {
      const base = H - Math.max(3, Math.round(H * 0.035));
      P.rect(g, b.x0, base, b.w, b.y1 - base, INK);
      P.tufts(g, b.x0, b.x1, base, [INK], 3, 0.5, Math.max(2, Math.round(H * 0.035)));
      const stepF = Math.max(14, Math.round(H * 0.11));
      const fh = Math.max(5, Math.round(H * 0.07));
      for (let x = Math.floor(b.x0 / stepF) * stepF + 5; x < b.x1; x += stepF) {
        P.rect(g, x, base - fh, big ? 2 : 1, fh, INK);
        if (big) P.px(g, x, base - fh, '#3a1a3a');
      }
      for (const wy of [2, Math.round(fh * 0.55)]) for (let x = b.x0; x < b.x1; x++) if (!big || x % 7 !== 3) P.px(g, x, base - fh + wy + (x % 7 === 2 ? -1 : 0), INK);
      P.cactus(g, Math.round(W * 0.05), base + 1, Math.round(Math.min(H * 0.25, W * 0.34)), [INK, INK, '#3a1a3a'], 8);
      const yx = Math.round(W * 0.95);
      const yl = Math.max(6, Math.round(H * 0.1));
      for (let a = 0; a < 9; a++) {
        const ang = -Math.PI * (0.08 + (0.84 * a) / 8);
        P.line(g, yx, base, yx + Math.cos(ang) * yl, base + Math.sin(ang) * yl * (a % 2 ? 0.8 : 1), INK, a % 3 === 0 && big ? 2 : 1);
      }
    });

    // flotte
    const sets = big ? [CAR, PICKUP, 6] : [CAR_S, PICKUP_S, 3];
    st.fleet = {
      cars: PAINTS.flatMap((p) => [vehicle(sets[0], p, sets[2]), vehicle(sets[1], p, sets[2])]),
      patrol: vehicle(sets[0], PATROL, sets[2]),
      truck: truck(big ? 2 : 1),
    };
    st.beam = big ? beam(22, 5) : beam(10, 2);
    st.speed = big ? [26, 50] : [11, 22];
    st.cars = Array.from({ length: W < 200 ? 2 : W < 500 ? 3 : 4 }, (_, i) => ({
      img: r.pick(st.fleet.cars), x: r.range(-20, W), v: 0, sp: r.range(st.speed[0], st.speed[1]), lane: i % 2,
    }));
    for (const c of st.cars) c.v = c.sp;
    st.farCars = [{ f: r.range(0, 1), v: 0.09 }, { f: r.range(0, 1), v: -0.07 }];
    st.weedImg = (big ? WEED : WEED_S).map((rows) => P.spr(rows, { o: '#b5533c', p: '#e08a52' }));
    st.weeds = Array.from({ length: W < 200 ? 1 : 3 }, () => ({
      x: r.range(0, W), y: ny + r.int(3, Math.max(4, Math.round(H * 0.07))), v: (big ? 16 : 8) * r.range(0.7, 1.5), hf: r.range(2.5, 4), ph: r.range(0, 6), hop: big ? r.range(2, 5) : 1,
    }));
    st.bird = BIRD.map((f) => P.spr(f, { k: INK }));
    st.glowW = glow(big ? 9 : 5, '#fff3d4', 0.9);

    st.dust = S.emitter({
      max: Math.round(W / 8), rate: 4, warm: 5,
      spawn: (p) => { p.x = r.range(-10, W); p.y = r.range(H * 0.5, H); p.vx = r.range(4, 12); p.vy = r.range(-2, 1); p.life = r.range(3, 7); p.c = r.pick(['#f9c66b', '#f4944a', '#ffe9a8']); p.ph = r.range(0, 6); },
      draw: (g, p, x, y, S2) => { if (Math.sin(S2.t * 3 + p.ph) > -0.2) { g.fillStyle = p.c; g.fillRect(x, y, 1, 1); } },
    });
    st.sparks = S.emitter({
      max: 260, rate: 0, spawn: () => {},
      tick: (p, dt) => { p.vy += 24 * dt; p.vx *= 1 - dt * 0.9; p.vy *= 1 - dt * 0.9; },
      draw: (g, p, x, y) => {
        if (p.life < 0.3 && Math.floor(p.age * 20) % 2) return;
        g.fillStyle = p.life > p.max * 0.65 ? '#fff8e0' : p.c;
        g.fillRect(x, y, 1, 1);
      },
    });
    st.puffs = S.emitter({
      max: 70, rate: 0, spawn: () => {},
      draw: (g, p, x, y) => {
        const k = 1 - p.life / p.max;
        const s = 1 + Math.floor(k * (big ? 4 : 2));
        g.fillStyle = p.c;
        for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) if (k < 0.5 || (dx + dy) % 2 === 0) g.fillRect(x + dx, y - dy, 1, 1);
      },
    });
    return st;
  },

  pulse(S, st, kind, data) {
    const d = data || {};
    if (kind === 'eight') { st.flash8 = 1; st.suit = NEON[d.suit] ? d.suit : 'H'; } // l'enseigne s'embrase de la couleur choisie
    if (kind === 'plus2') st.warn = 1.2;
    if (kind === 'penalty' || kind === 'denounce') { // un camion déboule (ou la patrouille, gyrophare allumé)
      const cop = kind === 'denounce';
      const img = cop ? st.fleet.patrol : st.fleet.truck;
      st.rush = { cop, img, x: st.dir > 0 ? -img.w - 8 : S.W + 8, v: st.dir * (st.big ? 250 : 110) * (cop ? 0.8 : 1), n: Math.max(2, Math.min(99, d.count | 0)) };
    }
    if (kind === 'reverse') st.skid = 0.7;
    if (kind === 'shout') { st.blink = 1.6; st.flock = 7; }
    if (kind === 'round') launch(S, st, 3);
    if (kind === 'over') launch(S, st, 4);
    if (kind === 'win') { launch(S, st, 10); st.party = 4.5; }
  },

  frame(g, S, st) {
    const { W, H, t, dt } = S;
    const { big } = st;
    const heat = P.clamp(S.p.heat || 0);
    if (S.p.dir != null) st.dir = S.p.dir >= 0.5 ? 1 : -1;

    S.blit(g, st.sky);
    g.fillStyle = '#fff3d4';
    for (const s of st.tw) {
      const v = Math.sin(t * s.f + s.x);
      if (v < 0.5) continue;
      g.fillRect(s.x, s.y, 1, 1);
      if (v > 0.85) { g.fillRect(s.x - 1, s.y, 3, 1); g.fillRect(s.x, s.y - 1, 1, 3); }
    }
    S.blit(g, st.moon);
    S.scroll(g, st.cloudsB, t * 1.2, H * 0.07, 0.05);
    S.scroll(g, st.cloudsA, t * 2.2 + 60, H * 0.33, 0.09);
    if (heat > 0.02) { g.globalAlpha = heat; S.blit(g, st.heatL); g.globalAlpha = 1; }
    S.blit(g, st.far);

    // feux d'artifice au-dessus des buttes
    for (let i = st.rockets.length - 1; i >= 0; i--) {
      const k = st.rockets[i];
      if (k.wait > 0) { k.wait -= dt; continue; }
      k.y += k.vy * dt;
      g.fillStyle = '#fff3d4';
      g.fillRect(Math.round(k.x), Math.round(k.y), 1, 2);
      g.fillStyle = '#f4944a';
      g.fillRect(Math.round(k.x), Math.round(k.y) + 2, 1, 2);
      if (k.y <= k.top) {
        st.rockets.splice(i, 1);
        const sp = big ? 34 : 15;
        st.sparks.add(big ? 36 : 16, (p) => {
          const a = Math.random() * 6.283;
          const v = sp * (0.35 + Math.random() * 0.65);
          p.x = k.x; p.y = k.y; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v; p.life = p.max = 0.7 + Math.random() * 0.7; p.c = k.c;
        });
        st.booms.push({ x: k.x, y: k.y, t: 0.16 });
      }
    }
    for (let i = st.booms.length - 1; i >= 0; i--) {
      const b = st.booms[i];
      b.t -= dt;
      if (b.t <= 0) { st.booms.splice(i, 1); continue; }
      g.drawImage(st.glowW, Math.round(b.x) - (st.glowW.width >> 1), Math.round(b.y) - (st.glowW.height >> 1));
    }
    st.sparks.step(dt);
    st.sparks.draw(g, 0);

    // oiseaux : un vol de passage, ou ceux du fil qui s'égaillent
    if (st.flock > 0) {
      for (let i = 0; i < st.flock; i++) st.birds.push({ x: st.wire.x + (Math.random() - 0.5) * 14, y: st.wire.y - 2, vx: (Math.random() - 0.5) * 34, vy: -9 - Math.random() * 14, ph: Math.random() * 3 });
      st.flock = 0;
    }
    if (Math.random() < dt * 0.11 && st.birds.length < 8) {
      const y = H * (0.1 + Math.random() * 0.26);
      for (let i = 0; i < 4; i++) st.birds.push({ x: -6 - i * 6, y: y + Math.abs(i - 1.5) * 2, vx: 13, vy: -0.4, ph: i * 0.4 });
    }
    const [bx, by] = S.par(0.15);
    for (let i = st.birds.length - 1; i >= 0; i--) {
      const b = st.birds[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy *= 1 - dt * 0.5;
      if (b.x > W + 12 || b.x < -40 || b.y < -8) { st.birds.splice(i, 1); continue; }
      g.drawImage(st.bird[Math.floor(t * 6 + b.ph) % 3], S.snap(b.x) + bx, S.snap(b.y) + by);
    }

    S.blit(g, st.mid);
    S.blit(g, st.plain);
    // phares sur la route lointaine, balise du pylône
    const [px, py] = S.par(0.4);
    for (const fc of st.farCars) {
      fc.f = (fc.f + fc.v * dt + 1) % 1;
      const row = st.ribbon[Math.floor(fc.f * st.ribbon.length)];
      if (!row) continue;
      g.fillStyle = fc.v > 0 ? '#fff3d4' : '#ff4f7b';
      g.fillRect(row.x + px + (fc.v > 0 ? -1 : 1) * Math.round(row.hw * 0.5), row.y + py, row.hw > 2 ? 2 : 1, 1);
    }
    if (Math.sin(t * (2.5 + heat * 9)) > 0.1) { g.fillStyle = '#ff4f7b'; g.fillRect(st.tower.x + px, st.tower.y + py, 1, big ? 2 : 1); }

    S.blit(g, st.road);
    // néons : le grand 8, son chenillard, OPEN, DINER (dont une lettre grésille)
    const [nx, nyo] = S.par(0.55);
    const party = st.party > 0;
    if (party) st.party -= dt;
    const hue = party ? PARTY[Math.floor(t * 7) % PARTY.length] : null;
    const halo = (color, rad, x, y, a) => {
      const key = color + rad;
      let c = st.glows.get(key);
      if (!c) { c = glow(rad, color); st.glows.set(key, c); }
      g.globalAlpha = a;
      g.drawImage(c, S.snap(x) - rad, S.snap(y) - rad);
      g.globalAlpha = 1;
    };
    const d8 = st.sign;
    const f8 = st.flash8;
    const col8 = f8 > 0 ? NEON[st.suit] : hue || '#ff4f7b';
    if (f8 > 0 || party || flick(t, 3)) {
      halo(col8, d8.R * 2, d8.cx + nx, d8.cy + nyo, Math.min(1, 0.55 + f8 * 0.45));
      S.at(g, 0.55, () => eight(g, d8.cx, d8.cy, d8.R, col8, f8 > 0.4 ? '#ffffff' : '#ffd0dc'));
    }
    if (f8 > 0) {
      const len = d8.R * (1.4 + (1 - f8) * 2);
      for (let a = 0; a < 8; a++) {
        const ang = (a * Math.PI) / 4 + t * 2;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        S.at(g, 0.55, () => P.line(g, d8.cx + ca * (d8.R + 3), d8.cy + sa * (d8.R + 3), d8.cx + ca * (d8.R + 3 + len), d8.cy + sa * (d8.R + 3 + len), a % 2 ? '#fff3d4' : col8));
      }
      st.flash8 = Math.max(0, f8 - dt * 0.8);
    }
    const hot = heat > 0.35 || st.warn > 0;
    const stepB = Math.floor(t * (6 + heat * 12 + (st.warn > 0 ? 8 : 0)));
    const fast = f8 > 0 || party || st.blink > 0 || st.warn > 0;
    for (let i = 0; i < d8.bulbs.length; i++) {
      const on = (i + stepB) % (fast ? 2 : 3) === 0;
      g.fillStyle = on ? (hot ? '#ff6a4f' : '#ffe14f') : '#6b4a2a';
      g.fillRect(d8.bulbs[i][0] + nx, d8.bulbs[i][1] + nyo, 1, 1);
    }
    const op = d8.open;
    if (st.blink > 0 ? Math.floor(t * 10) % 2 === 0 : t % 2.4 < 1.8) {
      halo(hue || '#4ff0e0', Math.round(op.w * 0.6), op.cx + nx, op.cy + nyo, 0.4);
      S.at(g, 0.55, () => P.text(g, 'OPEN', op.x, op.y, hue || '#4ff0e0', { scale: op.sc }));
    }
    if (st.blink > 0) st.blink -= dt;
    if (st.warn > 0) st.warn = Math.max(0, st.warn - dt);
    const dn = st.dinerSign;
    const nOk = flick(t + 1.3, 11);
    halo(hue || '#ffe14f', Math.round(dn.w * 0.55), dn.x + dn.w / 2 + nx, dn.y + dn.sc * 2.5 + nyo, 0.3);
    for (let i = 0; i < 5; i++) {
      if (i === 2 && !nOk) continue;
      S.at(g, 0.55, () => P.text(g, 'DINER'[i], dn.x + i * 4 * dn.sc, dn.y, hue || '#ffe14f', { scale: dn.sc }));
    }

    // la nationale
    const laneY = [st.ry + Math.max(2, Math.round(st.rh * 0.45)), st.ry + st.rh - 1];
    const drawCar = (img, x, y, face, brake) => {
      const yy = y - img.h;
      g.globalAlpha = 0.5;
      if (face > 0) g.drawImage(st.beam.r, x + img.w - 2, yy + img.hy - st.beam.half);
      else g.drawImage(st.beam.l, x - st.beam.len + 2, yy + img.hy - st.beam.half);
      g.globalAlpha = 1;
      g.drawImage(face > 0 ? img.r : img.l, x, yy);
      if (brake) { g.fillStyle = '#ff4f7b'; g.fillRect(face > 0 ? x - 1 : x + img.w - 1, yy + img.hy - 1, 2, 2); }
    };
    if (st.skid > 0) st.skid -= dt;
    for (const lane of [0, 1]) {
      for (const car of st.cars) {
        if (car.lane !== lane) continue;
        const target = st.dir * car.sp;
        const turning = Math.sign(car.v) !== st.dir;
        car.v += (target - car.v) * Math.min(1, dt * 1.7);
        car.x += car.v * dt;
        if ((car.v > 0 && car.x > W + 30) || (car.v < 0 && car.x < -car.img.w - 30)) {
          car.img = st.fleet.cars[(Math.random() * st.fleet.cars.length) | 0];
          car.sp = st.speed[0] + Math.random() * (st.speed[1] - st.speed[0]);
          car.x = car.v > 0 ? -car.img.w - 8 - Math.random() * W * 0.7 : W + 8 + Math.random() * W * 0.7;
        }
        const face = car.v === 0 ? st.dir : Math.sign(car.v);
        const x = S.snap(car.x) + nx;
        drawCar(car.img, x, laneY[lane] + 1 + nyo, face, turning || Math.abs(car.v) < car.sp * 0.5);
        if (st.skid > 0 && S.tic && Math.random() < 0.5) { // demi-tour : les pneus fument
          st.puffs.add(1, (p) => { p.x = car.x + car.img.w / 2; p.y = laneY[lane]; p.vx = (Math.random() - 0.5) * 16; p.vy = -3 - Math.random() * 7; p.life = p.max = 0.4 + Math.random() * 0.4; p.c = Math.random() < 0.5 ? '#c8d8e4' : '#8fa8c2'; });
        }
      }
    }
    if (st.rush) {
      const k = st.rush;
      k.x += k.v * dt;
      const face = Math.sign(k.v);
      const x = S.snap(k.x) + nx;
      const y = laneY[1] + 2 + nyo;
      drawCar(k.img, x, y, face, false);
      if (k.cop) {
        const blue = Math.floor(t * 9) % 2;
        halo(blue ? '#4fa8ff' : '#ff4f7b', big ? 14 : 7, x + k.img.w / 2, y - k.img.h, 0.7);
        g.fillStyle = blue ? '#4fa8ff' : '#ff4f7b';
        g.fillRect(x + (k.img.w >> 1) - 1, y - k.img.h - 1, big ? 3 : 2, big ? 2 : 1);
      } else {
        // « +N » peint sur la remorque, klaxon devant la cabine
        S.shift(g, x, y, () => P.text(g, `+${k.n}`, Math.round(k.img.w * (face > 0 ? 0.32 : 0.68)), -k.img.h + (big ? 2 : 1), '#d9456b', { align: 'center', scale: big ? 2 : 1 }));
        if (Math.floor(t * 12) % 2) {
          g.fillStyle = '#fff3d4';
          for (let i = 1; i <= 3; i++) g.fillRect(face > 0 ? x + k.img.w + 1 + i * 3 : x - 2 - i * 3, y - Math.round(k.img.h * 0.55) - i, 1, i * 2 + 1);
        }
      }
      if (S.tic) {
        st.puffs.add(2, (p) => { p.x = k.x + (face > 0 ? 2 : k.img.w - 2); p.y = laneY[1]; p.vx = -face * (10 + Math.random() * 22); p.vy = -4 - Math.random() * 10; p.life = p.max = 0.5 + Math.random() * 0.5; p.c = Math.random() < 0.5 ? '#e08a52' : '#7a3344'; });
      }
      if (k.x > W + 70 || k.x < -k.img.w - 70) st.rush = null;
    }
    st.puffs.step(dt);
    st.puffs.draw(g, 0.55);

    S.blit(g, st.near);
    // virevoltants poussés par le vent
    const [wx, wy] = S.par(0.85);
    for (const w of st.weeds) {
      w.x += w.v * dt;
      if (w.x > W + 12) w.x = -12 - Math.random() * W * 0.5;
      const img = st.weedImg[Math.floor(t * w.v * 0.22 + w.ph) % 2];
      g.drawImage(img, S.snap(w.x) + wx, S.snap(w.y - Math.abs(Math.sin(t * w.hf + w.ph)) * w.hop) + wy - img.height);
    }
    st.dust.step(dt);
    st.dust.draw(g, 0.9);
    S.blit(g, st.front);

    // éclats de lumière sur tout le décor
    if (f8 > 0.5) { g.globalAlpha = (f8 - 0.5) * 0.3; g.fillStyle = col8; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    if (st.rush && st.rush.cop) { g.globalAlpha = 0.1; g.fillStyle = Math.floor(t * 9) % 2 ? '#4fa8ff' : '#ff4f7b'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  },
};
