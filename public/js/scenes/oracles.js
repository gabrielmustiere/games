/* Décor d'ORACLES : l'observatoire des mages au sommet de la montagne, au crépuscule magique.
   Le ciel est partagé : à gauche le côté du Soleil (or, ambre, rose), à droite le côté de la Lune
   (bleu nuit, cyan, argent). Soleil et lune se font face ; la lune est éclairée du côté du soleil.
   Constellations, étoiles filantes, mer de nuages percée de pics, terrasse de pierre gravée d'un cercle
   magique, colonnes et arches en ruine, grande sphère armillaire qui tourne lentement (le héros),
   pierres qui flottent, runes lumineuses qui s'élèvent, bougies, brume, oiseaux.
   Paramètre : turn (0 = la guilde du Soleil joue, 1 = la Lune, 0,5 = personne) : son côté du ciel domine.
   Événements : sun / moon (rune révélée : le côté s'illumine), clue (onde magique), turn (passage de tour),
   neutral (poussière), curse (ciel assombri, éclair violet, corbeaux), victory / win (pluie d'étoiles), over. */
import * as P from '../pix.js';

// ---------------------------------------------------------------------------
// Palette (18 couleurs)
// ---------------------------------------------------------------------------
const INK = '#0c0a1c';
const ST = [INK, '#272142', '#463c68', '#7a6e9e', '#b4a8d0']; // pierre, de l'ombre à la lumière
const NIGHT = ['#070920', '#141a52', '#2a4488', '#4a86c4', '#7fdcf0', '#d4ecf8', '#f4f8ff'];
const DUSK = ['#24124a', '#6a2462', '#c8486e', '#f08a4b', '#ffc35a', '#fff0b8'];
const VIOLET = '#a54ee8';

const WARM = [[0, NIGHT[1]], [0.26, DUSK[0]], [0.5, DUSK[1]], [0.7, DUSK[2]], [0.86, DUSK[3]], [1, DUSK[4]]];
const COOL = [[0, NIGHT[0]], [0.34, NIGHT[1]], [0.66, NIGHT[2]], [0.9, NIGHT[3]], [1, NIGHT[4]]];

// runes 3×5 (même codage que la police de pix.js)
// fehu, algiz, tiwaz, ingwaz, othala, sowilo, kenaz, dagaz
const RUNES = ['101110101100100', '101101010010010', '010111101010010', '010101010101010', '010101010101101', '001010100010100', '001010100010001', '101110101011101'];

const CROW = [[
  'k.....k',
  '.k...k.',
  '..kkk..',
  '...k...',
], [
  '.......',
  '..kkk..',
  '.k.k.k.',
  'k.....k',
]];

function gradAt(stops, t, x, y) {
  let i = 0;
  while (i < stops.length - 2 && t > stops[i + 1][0]) i++;
  const a = stops[i];
  const b = stops[i + 1];
  const f = P.clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]));
  return f > P.bayer(x, y) ? b[1] : a[1];
}

function rune(k, color) {
  const [c, g] = P.mk(3, 5);
  const gl = RUNES[k % RUNES.length];
  for (let i = 0; i < 15; i++) if (gl[i] === '1') P.px(g, i % 3, Math.floor(i / 3), color);
  return c;
}

// colonne cannelée. x = centre, base = sol, top = haut du fût ; light : -1 lumière à gauche (soleil), 1 à droite (lune)
function column(g, x, base, top, w, { broken = false, seed = 1, light = -1, hi = DUSK[2] } = {}) {
  const r = P.rng(seed);
  const x0 = Math.round(x - w / 2);
  const capH = Math.max(2, Math.round(w * 0.4));
  const baseH = Math.max(2, Math.round(w * 0.35));
  for (let i = 0; i < w; i++) {
    const f = w > 1 ? i / (w - 1) : 0.5;
    const lit = light < 0 ? 1 - f : f;
    let k = lit > 0.72 ? 3 : lit > 0.35 ? 2 : 1;
    if (w >= 5 && i % 3 === 1) k = Math.max(1, k - 1); // cannelure
    const yTop = broken ? top + Math.round(P.noise1(i * 0.7, seed) * w * 0.9 + r() * 1.5) : top;
    P.rect(g, x0 + i, yTop, 1, base - yTop, ST[k]);
    if (broken) P.px(g, x0 + i, yTop, ST[Math.min(4, k + 1)]);
  }
  // liseré de lumière colorée (soleil ou lune)
  const edge = light < 0 ? x0 : x0 + w - 1;
  for (let y = top + (broken ? Math.round(w * 0.9) : 0); y < base - baseH; y++) if (P.bayer(edge, y) < 0.7) P.px(g, edge, y, hi);
  // fissures
  for (let n = 0; n < 2; n++) {
    let cx = x0 + r.int(1, Math.max(1, w - 2));
    let cy = r.int(top + w, Math.max(top + w + 1, base - baseH - 3));
    for (let s = 0; s < 5; s++) { P.px(g, cx, cy, INK); cx += r.int(-1, 1); cy += 1; if (cx < x0 || cx >= x0 + w) break; }
  }
  if (!broken) {
    P.rect(g, x0 - 1, top - capH, w + 2, capH, ST[2]);
    P.rect(g, x0 - 2, top - capH - 1, w + 4, 2, ST[3]);
    P.rect(g, x0 - 2, top - capH - 1, w + 4, 1, ST[4]);
    P.rect(g, x0 - 1, top - 1, w + 2, 1, ST[1]);
    // volutes
    P.px(g, x0 - 1, top - capH + 1, hi);
    P.px(g, x0 + w, top - capH + 1, hi);
  }
  P.rect(g, x0 - 2, base - baseH, w + 4, baseH, ST[2]);
  P.rect(g, x0 - 2, base - baseH, w + 4, 1, ST[3]);
  P.rect(g, x0 - 2, base - 1, w + 4, 1, ST[1]);
}

// arche en plein cintre entre deux colonnes. from / to : portion de l'arc conservée (0 = droite, 1 = gauche)
function arch(g, xa, xb, top, th, { from = 0, to = 1, light = -1, hi = DUSK[2], seed = 1 } = {}) {
  const cx = (xa + xb) / 2;
  const Ra = (xb - xa) / 2;
  const Ri = Ra - th;
  P.paint(g, Math.floor(cx - Ra - 1), Math.floor(top - Ra - 1), Math.ceil(Ra * 2 + 3), Math.ceil(Ra + 2), (x, y) => {
    const dx = x + 0.5 - cx;
    const dy = top - (y + 0.5);
    if (dy < 0) return null;
    const d = Math.hypot(dx, dy);
    if (d > Ra || d < Ri) return null;
    const ang = Math.atan2(dy, dx); // 0 à droite, PI à gauche
    const a = ang / Math.PI;
    const jag = (P.hash(Math.round(d), 3, seed) - 0.5) * 0.06;
    if (a < from + jag || a > to + jag) return null;
    const seg = Math.floor(ang / (Math.PI / 11));
    const seg2 = Math.floor((ang + 0.9 / Math.max(4, d)) / (Math.PI / 11));
    if (seg !== seg2) return ST[0];
    if (d > Ra - 1) return ST[4];
    if (d < Ri + 1) return ST[1];
    const side = light < 0 ? -dx : dx;
    if (side > Ra * 0.35 && P.bayer(x, y) < 0.5) return hi;
    return side > 0 ? ST[3] : ST[2];
  });
}

// pierre flottante : dessus plat éclairé, dessous en pointe, rune luisante sur la face
function floatStone(w, h, seed, glow) {
  const [c, g] = P.mk(w, h);
  const top = Math.max(2, Math.round(h * 0.38));
  const cx = (w - 1) / 2;
  P.paint(g, 0, 0, w, h, (x, y) => {
    const u = (x - cx) / (w / 2);
    if (Math.abs(u) > 1) return null;
    const surf = top - top * Math.sqrt(Math.max(0, 1 - u * u)) * 0.9;
    const bottom = top + (h - 1 - top) * Math.pow(1 - Math.abs(u), 0.7) + (P.hash(x, 1, seed) - 0.5) * 2;
    if (y < surf || y > bottom) return null;
    if (y - surf < 1.2) return ST[4];
    if (y < top) return u < 0.3 ? ST[3] : ST[2];
    const f = (y - top) / Math.max(1, bottom - top);
    return f + (u > 0 ? 0.2 : -0.1) > P.bayer(x, y) * 1.2 ? ST[1] : ST[2];
  });
  if (h >= 8 && w >= 6) g.drawImage(rune(seed, glow), Math.round(cx - 1), top);
  return P.outline(c, INK);
}

// sphère armillaire : n images d'un tour complet
function sphereFrames(R, n) {
  const size = R * 2 + 7;
  const c0 = R + 3;
  const view = 0.38; // on la regarde un peu d'en haut
  const tilt = 0.42; // inclinaison de l'axe
  const ecl = 0.41; // écliptique
  const cv = Math.cos(view);
  const sv = Math.sin(view);
  const ct = Math.cos(tilt);
  const stt = Math.sin(tilt);
  const globe = (() => {
    const gr = Math.max(2, Math.round(R * 0.24));
    const [c, g] = P.mk(gr * 2 + 3, gr * 2 + 3);
    P.ball(g, gr + 1, gr + 1, gr, [DUSK[1], DUSK[2], DUSK[3], DUSK[4], DUSK[5]], { lx: -0.6, ly: -0.6 });
    return P.outline(c, INK);
  })();
  const frames = [];
  for (let f = 0; f < n; f++) {
    const th = (f / n) * Math.PI * 2;
    const ch = Math.cos(th);
    const sh = Math.sin(th);
    const [c, g] = P.mk(size, size);
    const back = [];
    const front = [];
    // projette un point local ; rot : tourne avec la sphère ; axis : suit l'axe incliné
    const proj = (x, y, z, rot, axis) => {
      if (rot) { const nx = x * ch + z * sh; z = -x * sh + z * ch; x = nx; }
      if (axis) { const nx = x * ct - y * stt; y = x * stt + y * ct; x = nx; }
      const ny = y * cv - z * sv;
      const nz = y * sv + z * cv;
      return [x, ny, nz];
    };
    const ringPts = (fn, r, rot, axis, cols, thick = 1, ticks = 0) => {
      const N = Math.ceil(Math.PI * 2 * r * 1.6);
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2;
        const [x, y, z] = proj(...fn(a, r), rot, axis);
        const lit = x < -r * 0.35 ? 'w' : x > r * 0.35 ? 'c' : 'm';
        const tick = ticks && Math.abs(((a / (Math.PI * 2)) * ticks) % 1 - 0.5) > 0.44;
        const col = z < 0 ? cols.back : tick ? cols.tick : cols[lit];
        (z < 0 ? back : front).push([Math.round(c0 + x), Math.round(c0 - y), col, thick]);
      }
    };
    const gold = { w: DUSK[5], m: DUSK[4], c: DUSK[3], back: DUSK[1], tick: DUSK[2] };
    const silver = { w: DUSK[4], m: NIGHT[5], c: NIGHT[4], back: NIGHT[2], tick: NIGHT[3] };
    const bronze = { w: DUSK[3], m: DUSK[2], c: NIGHT[3], back: ST[2], tick: ST[3] };
    const rr = R * 0.82;
    // anneaux qui tournent avec l'axe incliné
    ringPts((a, r) => [r * Math.cos(a), 0, r * Math.sin(a)], rr, true, true, gold, 1, 24); // équateur
    ringPts((a, r) => [r * Math.cos(a), r * Math.sin(a) * Math.sin(ecl), r * Math.sin(a) * Math.cos(ecl)], rr * 0.97, true, true, silver, 1, 12); // écliptique
    ringPts((a, r) => [r * Math.cos(a), r * Math.sin(a), 0], rr, true, true, bronze); // colures
    ringPts((a, r) => [0, r * Math.sin(a), r * Math.cos(a)], rr, true, true, bronze);
    // horizon fixe, large
    ringPts((a, r) => [r * Math.cos(a), 0, r * Math.sin(a)], R, false, false, gold, 2, 12);
    // axe
    for (let k = -1.15; k <= 1.15; k += 0.5 / R) {
      const [x, y] = proj(0, k * R, 0, false, true);
      back.push([Math.round(c0 + x), Math.round(c0 - y), Math.abs(k) > 1.02 ? DUSK[5] : ST[3], 1]);
    }
    for (const [x, y, col, t] of back) { g.fillStyle = col; g.fillRect(x, y, t, t); }
    g.drawImage(globe, c0 - (globe.width >> 1), c0 - (globe.height >> 1));
    for (const [x, y, col, t] of front) { g.fillStyle = col; g.fillRect(x, y, t, t); }
    // méridien fixe (face à nous) : grand cercle doré, gradué
    const N = Math.ceil(Math.PI * 2 * R * 1.6);
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const x = Math.round(c0 + Math.cos(a) * R);
      const y = Math.round(c0 - Math.sin(a) * R);
      const lx = Math.cos(a);
      g.fillStyle = lx < -0.4 ? DUSK[4] : lx > 0.4 ? NIGHT[4] : DUSK[3];
      g.fillRect(x, y, 1, 1);
    }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      P.px(g, Math.round(c0 + Math.cos(a) * (R + 1)), Math.round(c0 - Math.sin(a) * (R + 1)), i % 4 ? ST[3] : DUSK[5]);
    }
    frames.push(P.outline(c, INK));
  }
  return frames;
}

export default {
  focus: [0.5, 0.36],

  init(S) {
    const { W, H } = S;
    const r = S.rand;
    const m = Math.min(W, H);
    const floorY = Math.round(H * 0.6);
    const cx = Math.round(W / 2);
    const R = Math.round(P.clamp(Math.min(W * 0.12, H * 0.13), 9, 34));
    const cy = Math.round(H * 0.34);
    const st = {
      floorY, cx, cy, R, ang: 0, spin: 0,
      glow: { sun: 0, moon: 0 }, curse: 0, flashV: 0, bolt: null, boltT: 0, win: 0, winTeam: 'sun',
      birds: [], crows: [], meteors: [], waves: [],
    };
    const cr = Math.round(P.clamp(m * 0.07, 6, 20));
    st.sun = { x: Math.round(W * 0.16), y: Math.round(H * 0.19), r: cr };
    st.moon = { x: Math.round(W * 0.84), y: Math.round(H * 0.17), r: Math.max(5, Math.round(cr * 0.9)) };

    // --- ciel : deux versions (le Soleil domine / la Lune domine), mêlées selon S.p.turn ---
    const sky = (split) => S.layer(0, (g, b) => {
      const bottom = Math.round(H * 0.64);
      const h = bottom - b.y0;
      P.paint(g, b.x0, b.y0, b.w, h, (x, y) => {
        const t = P.clamp((y - b.y0) / (h - 1));
        const wd = 0.2 + t * 0.12;
        const k = P.clamp((x / W - (split - wd)) / (2 * wd));
        return gradAt(k > P.bayer(x + 2, y + 1) ? COOL : WARM, t, x, y);
      });
      P.rect(g, b.x0, bottom, b.w, b.y1 - bottom, ST[1]);
    });
    st.skySun = sky(0.64);
    st.skyMoon = sky(0.36);

    // --- étoiles et constellations ---
    st.twinkle = [];
    st.stars = S.layer(0.03, (g, b) => {
      const rr = P.rng(31);
      const n = Math.round((W * H) / 80);
      for (let i = 0; i < n; i++) {
        const x = Math.round(b.x0 + rr() * b.w);
        const y = Math.round(b.y0 + rr() * rr() * H * 0.56);
        const cool = x / W;
        if (rr() > 0.2 + cool * 0.95 && y > H * 0.1) continue; // peu d'étoiles dans le couchant
        const col = cool > 0.5 ? rr.pick([NIGHT[5], NIGHT[4], NIGHT[6], NIGHT[3]]) : rr.pick([DUSK[5], DUSK[4], NIGHT[5]]);
        P.px(g, x, y, col);
        if (rr() < 0.05) { P.rect(g, x - 1, y, 3, 1, col); P.rect(g, x, y - 1, 1, 3, col); }
        if (st.twinkle.length < 16 && rr() < 0.08) st.twinkle.push({ x, y, ph: rr() * 6, k: 1.5 + rr() * 2, c: col });
      }
      const constel = (ox, oy, s, pts, edges, line, star) => {
        const q = pts.map(([u, v]) => [Math.round(ox + u * s), Math.round(oy + v * s)]);
        for (const [a, c] of edges) P.line(g, q[a][0], q[a][1], q[c][0], q[c][1], line);
        for (const [x, y] of q) { P.px(g, x, y, star); P.px(g, x - 1, y, line); P.px(g, x + 1, y, line); }
      };
      const s = Math.max(10, Math.round(m * 0.12));
      // la Chouette (côté Lune), la Couronne (au zénith), la Lance (côté Soleil)
      constel(W * 0.6, H * 0.05, s, [[0, 0.5], [0.3, 0.15], [0.55, 0.4], [0.85, 0.05], [1.1, 0.45], [0.7, 0.9], [0.35, 0.85]],
        [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0]], NIGHT[2], NIGHT[6]);
      constel(W * 0.86, H * 0.32, s * 0.8, [[0, 0], [0.3, 0.35], [0.7, 0.45], [1.1, 0.3], [1.3, -0.05]], [[0, 1], [1, 2], [2, 3], [3, 4]], NIGHT[2], NIGHT[5]);
      constel(W * 0.3, H * 0.04, s * 0.9, [[0, 0.6], [0.4, 0.3], [0.8, 0.1], [1.2, 0], [0.6, 0.7]], [[0, 1], [1, 2], [2, 3], [1, 4]], DUSK[1], DUSK[5]);
    });

    // --- soleil (à gauche) et lune (à droite), face à face ---
    st.sunL = S.layer(0.05, (g) => {
      const { x, y, r: sr } = st.sun;
      for (const [col, k, a] of [[DUSK[2], 3.4, 0.55], [DUSK[3], 2.3, 0.6], [DUSK[4], 1.5, 0.7]]) {
        P.veil(g, x - sr * k, y - sr * k, sr * k * 2, sr * k * 2, col, (px, py) => {
          const d = Math.hypot(px - x, py - y) / (sr * k);
          return d < 1 ? (1 - d) * (1 - d) * a : 0;
        });
      }
      const cols = [DUSK[5], DUSK[5], DUSK[4], DUSK[4], DUSK[3]];
      P.paint(g, x - sr - 1, y - sr - 1, sr * 2 + 3, sr * 2 + 3, (px, py) => {
        const dx = px - x;
        const dy = py - y;
        if (dx * dx + dy * dy > sr * sr + sr) return null;
        // bandes de nuages qui barrent le disque
        if (Math.abs(dy - sr * 0.45) < 0.8 || (Math.abs(dy - sr * 0.75) < 0.6 && dx > -sr * 0.5)) return DUSK[2];
        const f = P.clamp((dy + sr) / (2 * sr), 0, 0.999) * (cols.length - 1);
        const i = Math.floor(f);
        return f - i > P.bayer(px, py) ? cols[i + 1] : cols[i];
      });
    });
    st.moonL = S.layer(0.05, (g) => {
      const { x, y, r: mr } = st.moon;
      for (const [col, k, a] of [[NIGHT[2], 3.2, 0.6], [NIGHT[3], 1.9, 0.55]]) {
        P.veil(g, x - mr * k, y - mr * k, mr * k * 2, mr * k * 2, col, (px, py) => {
          const d = Math.hypot(px - x, py - y) / (mr * k);
          return d < 1 ? (1 - d) * (1 - d) * a : 0;
        });
      }
      // éclairée du côté du soleil
      P.ball(g, x, y, mr, [NIGHT[2], NIGHT[3], NIGHT[5], NIGHT[6]], { lx: -0.85, ly: -0.25 });
      const rr = P.rng(8);
      for (let i = 0; i < 5; i++) {
        const a = rr() * Math.PI * 2;
        const d = rr() * mr * 0.6;
        const cr2 = Math.max(1, Math.round(mr * rr.range(0.1, 0.22)));
        const qx = x + Math.cos(a) * d;
        const qy = y + Math.sin(a) * d;
        P.disc(g, qx, qy, cr2, NIGHT[3]);
        P.px(g, qx - cr2, qy, NIGHT[6]);
      }
    });
    // auréoles de domination / d'éclat (affichées avec une opacité variable)
    const flare = (o, col, col2, k) => S.layer(0.05, (g) => {
      const { x, y, r: fr } = o;
      P.veil(g, x - fr * k, y - fr * k, fr * k * 2, fr * k * 2, col, (px, py) => {
        const d = Math.hypot(px - x, py - y) / (fr * k);
        return d < 1 ? (1 - d) * 0.75 : 0;
      });
      P.veil(g, x - fr * 2, y - fr * 2, fr * 4, fr * 4, col2, (px, py) => {
        const d = Math.hypot(px - x, py - y) / (fr * 2);
        return d < 1 && d > 0.5 ? (1 - d) * 1.4 : 0;
      });
    });
    st.sunFlare = flare(st.sun, DUSK[3], DUSK[5], 5);
    st.moonFlare = flare(st.moon, NIGHT[3], NIGHT[6], 5);

    // --- pics lointains qui percent la mer de nuages ---
    const seaY = Math.round(H * 0.5);
    st.far = S.layer(0.1, (g, b) => {
      P.ridge(g, { x0: b.x0, x1: b.x1, base: seaY + 4, amp: H * 0.2, seed: 5, freq: 0.012, oct: 3, peak: 1.3, bottom: seaY + 10, color: ST[2], light: ST[3], snow: { color: ST[4], line: seaY - H * 0.12, max: 3 } });
      P.ridge(g, { x0: b.x0, x1: b.x1, base: seaY + 6, amp: H * 0.12, seed: 9, freq: 0.02, oct: 3, peak: 1, bottom: seaY + 12, color: ST[1], light: ST[2], dark: INK, depth: 3 });
      // tour de guet en ruine sur un pic lointain
      const tx = Math.round(W * 0.66);
      const tw = Math.max(2, Math.round(m * 0.015));
      P.rect(g, tx, seaY - Math.round(H * 0.1), tw, Math.round(H * 0.1), ST[1]);
      P.px(g, tx, seaY - Math.round(H * 0.1) - 1, ST[1]);
      P.px(g, tx + tw - 1, seaY - Math.round(H * 0.07), NIGHT[4]);
    });
    const sea = (cols, seed, n) => S.strip(Math.max(256, W), Math.round(H * 0.16), (g, w, h) => {
      const rr = P.rng(seed);
      P.rect(g, 0, Math.round(h * 0.55), w, h, cols[0]);
      for (let i = 0; i < n; i++) {
        const cw = rr.int(24, 60);
        const xx = rr.int(0, w);
        for (const ox of [xx, xx - w, xx + w]) P.cloud(g, ox, rr.int(Math.round(h * 0.35), Math.round(h * 0.55)), cw, rr.int(4, 8), cols, seed + i);
      }
    });
    st.seaBack = sea([ST[2], ST[3], ST[4]], 40, 9);
    st.seaFront = sea([ST[1], ST[2], ST[3]], 60, 10);
    st.seaY = seaY;

    // --- aura de la sphère : moitié or, moitié argent ---
    st.aura = S.layer(0.45, (g) => {
      const rad = R * 1.9;
      P.veil(g, cx - rad, cy - rad, rad * 2, rad * 2, DUSK[1], (px, py) => {
        const d = Math.hypot(px - cx, py - cy) / rad;
        return px < cx && d < 1 ? (1 - d) * 0.7 : 0;
      });
      P.veil(g, cx - rad, cy - rad, rad * 2, rad * 2, NIGHT[2], (px, py) => {
        const d = Math.hypot(px - cx, py - cy) / rad;
        return px >= cx && d < 1 ? (1 - d) * 0.7 : 0;
      });
    });

    // --- la terrasse de l'observatoire : sol dallé, cercle gravé, ruines, piédestal ---
    const cw = Math.max(4, Math.round(W * 0.03));
    const baseY = floorY + Math.max(3, Math.round((H - floorY) * 0.1));
    const stepH = Math.max(2, Math.round(R * 0.12));
    st.candles = [];
    st.terrace = S.layer(0.45, (g, b) => {
      // parapet sur le bord du vide
      const hb = Math.max(3, Math.round(H * 0.03));
      for (let x = b.x0; x < b.x1; x++) {
        const gap = P.hash(Math.floor(x / 22), 2, 4) < 0.28 && Math.abs(x - cx) > R * 2;
        if (gap) { if (P.hash(x, 5) < 0.4) P.rect(g, x, floorY - 1 - Math.round(P.hash(x, 6) * 2), 1, 2, ST[2]); continue; }
        const xm = ((x % 4) + 4) % 4;
        if (xm < 2) P.rect(g, x, floorY - hb, 1, hb, xm === 0 ? ST[3] : ST[2]);
        P.px(g, x, floorY - hb, ST[4]);
        P.px(g, x, floorY - hb + 1, ST[2]);
      }
      // dalles en perspective, teintées d'or à gauche et d'argent à droite
      const vx = cx;
      const vy = floorY - H * 0.5;
      const rows = (y) => Math.floor(Math.pow(P.clamp((y - floorY) / (H - floorY)), 0.62) * 8);
      const colOf = (x, y, row) => Math.floor(((x - vx) / (y - vy)) * 7 + (row % 2) * 0.5);
      P.paint(g, b.x0, floorY, b.w, b.y1 - floorY, (x, y) => {
        const row = rows(y);
        if (y > floorY && rows(y - 1) !== row) return INK;
        const col = colOf(x, y, row);
        if (colOf(x - 1, y, row) !== col) return ST[0];
        const top = rows(y - 2) !== row;
        const h = P.hash(col, row, 17);
        const v = (y - floorY) / (H - floorY);
        let c = top ? ST[3] : h < 0.3 + v * 0.45 ? ST[1] : ST[2];
        const s = x / W;
        if (!top && s < 0.42 && (0.42 - s) * 1.1 * (1 - (y - floorY) / (H - floorY)) > P.bayer(x, y)) c = DUSK[1];
        if (!top && s > 0.58 && (s - 0.58) * 1.1 * (1 - (y - floorY) / (H - floorY)) > P.bayer(x, y)) c = NIGHT[2];
        if (P.hash(x, y, 23) < 0.012) c = INK; // éclats
        return c;
      });
      // cercle magique gravé autour du piédestal
      const erx = Math.min(W * 0.46, R * 3.2);
      const ery = Math.max(3, erx * 0.2);
      const ecy = baseY + ery * 0.5;
      for (const [k, dash] of [[1, 0], [0.84, 2], [0.62, 0]]) {
        const N = Math.ceil(Math.PI * 2 * erx * k * 1.2);
        for (let i = 0; i < N; i++) {
          if (dash && i % (dash * 2) < dash) continue;
          const a = (i / N) * Math.PI * 2;
          const x = cx + Math.cos(a) * erx * k;
          const y = ecy + Math.sin(a) * ery * k;
          P.px(g, x, y, x < cx ? (k === 1 ? DUSK[2] : DUSK[1]) : (k === 1 ? NIGHT[3] : NIGHT[2]));
        }
      }
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + 0.13;
        const x = cx + Math.cos(a) * erx * 0.92;
        const y = ecy + Math.sin(a) * ery * 0.92;
        if (Math.sin(a) < -0.2) continue; // masqué par le piédestal
        g.drawImage(rune(i, x < cx ? DUSK[3] : NIGHT[4]), Math.round(x - 1), Math.round(y - 2));
      }
      // ruines côté Soleil : une colonne brisée, une colonne debout et une arche effondrée
      const colTop = Math.round(H * 0.3);
      const xL1 = Math.round(W * 0.05);
      const xL2 = Math.round(W * 0.27);
      column(g, xL1, floorY + 2, Math.round(H * 0.42), cw, { broken: true, seed: 3, light: -1, hi: DUSK[3] });
      arch(g, xL1 - cw / 2, xL2 + cw / 2, colTop - Math.round(cw * 0.4) - 1, Math.max(3, Math.round(cw * 0.8)), { from: 0, to: 0.38, light: -1, hi: DUSK[3], seed: 2 });
      column(g, xL2, floorY + 2, colTop, cw, { seed: 4, light: -1, hi: DUSK[3] });
      // ruines côté Lune : portique intact, clef de voûte runique
      const xR1 = Math.round(W * 0.73);
      const xR2 = Math.round(W * 0.95);
      column(g, xR1, floorY + 2, colTop, cw, { seed: 5, light: 1, hi: NIGHT[4] });
      column(g, xR2, floorY + 2, colTop + 1, cw, { seed: 6, light: 1, hi: NIGHT[4] });
      const archTop = colTop - Math.round(cw * 0.4) - 1;
      arch(g, xR1 - cw / 2, xR2 + cw / 2, archTop, Math.max(3, Math.round(cw * 0.8)), { light: 1, hi: NIGHT[4], seed: 7 });
      const kx = Math.round((xR1 + xR2) / 2);
      const ky = archTop - Math.round((xR2 - xR1 + cw) / 2);
      P.rect(g, kx - 2, ky - 1, 5, Math.max(4, Math.round(cw * 0.8)) + 2, ST[3]);
      P.box(g, kx - 2, ky - 1, 5, Math.max(4, Math.round(cw * 0.8)) + 2, INK);
      st.key = { x: kx - 1, y: ky };
      // tambours de colonnes tombés
      const drum = (x, y, w2) => {
        P.ellipse(g, x, y, w2, Math.max(1, w2 * 0.45), ST[2]);
        P.ellipse(g, x - 1, y - 1, Math.max(1, w2 - 1), Math.max(1, w2 * 0.35), ST[3]);
        P.ring(g, x - 1, y - 1, Math.max(1, Math.round(w2 * 0.4)), ST[1]);
      };
      drum(Math.round(W * 0.15), floorY + Math.round((H - floorY) * 0.14), Math.max(3, Math.round(cw * 0.7)));
      drum(Math.round(W * 0.85), floorY + Math.round((H - floorY) * 0.2), Math.max(3, Math.round(cw * 0.8)));
      // piédestal à degrés
      for (let k = 0; k < 3; k++) {
        const w2 = Math.round(R * (2.1 - k * 0.45));
        const y = baseY - (k + 1) * stepH;
        P.rect(g, cx - w2 / 2, y, w2, stepH, ST[2]);
        P.rect(g, cx - w2 / 2, y, w2, 1, ST[4]);
        P.rect(g, cx - w2 / 2, y, 1, stepH, DUSK[2]);
        P.rect(g, cx + w2 / 2 - 1, y, 1, stepH, NIGHT[3]);
        P.rect(g, cx - w2 / 2, y + stepH - 1, w2, 1, ST[1]);
      }
      const stemTop = cy + R + 3;
      const stemBot = baseY - 3 * stepH;
      const sw = Math.max(3, Math.round(R * 0.26));
      column(g, cx, stemBot, stemTop + 2, sw, { seed: 9, light: -1, hi: DUSK[3] });
      // berceau qui porte le méridien
      P.line(g, cx - R * 0.86, cy + R * 0.5, cx - sw / 2, stemTop, DUSK[2], 2);
      P.line(g, cx + R * 0.86, cy + R * 0.5, cx + sw / 2, stemTop, NIGHT[3], 2);
      P.rect(g, cx - sw, stemTop - 1, sw * 2 + 1, 2, DUSK[4]);
      // bougies sur les marches et au pied des colonnes
      const candle = (x, y, h) => {
        x = Math.round(x); y = Math.round(y);
        P.rect(g, x - 1, y - h, 2, h, NIGHT[5]);
        P.px(g, x, y - h, ST[3]);
        P.px(g, x - 1, y - h + 1, NIGHT[6]);
        P.rect(g, x - 2, y, 4, 1, ST[1]);
        P.px(g, x, y - h - 1, INK);
        st.candles.push({ x, y: y - h - 1, d: 0.45, ph: P.hash(x, y) * 10 });
      };
      const ch = Math.max(3, Math.round(R * 0.16));
      candle(cx - R * 1.0 + 1, baseY - stepH, ch);
      candle(cx - R * 0.78, baseY - stepH, ch + 2);
      candle(cx + R * 0.8, baseY - stepH, ch + 1);
      candle(cx + R * 1.0 - 1, baseY - stepH, ch);
      candle(xL2 + cw, floorY + 3, ch + 1);
      candle(xR1 - cw, floorY + 3, ch + 2);
      candle(xR1 - cw + 3, floorY + 4, ch);
    });

    // --- la sphère armillaire ---
    st.NF = 40;
    st.sphere = sphereFrames(R, st.NF);

    // --- pierres flottantes ---
    const sz = (k) => Math.max(5, Math.round(m * k));
    st.stones = [
      [0.37, 0.25, 0.06, 0.6], [0.63, 0.22, 0.05, 0.62], [0.36, 0.46, 0.045, 0.7], [0.66, 0.44, 0.07, 0.85],
      [0.13, 0.48, 0.04, 0.55], [0.9, 0.5, 0.045, 0.58],
    ].map(([fx, fy, k, d], i) => {
      const w = sz(k);
      const h = Math.round(w * 1.15);
      return { x: Math.round(W * fx - w / 2), y: Math.round(H * fy), d, ph: i * 1.7, sp: 0.6 + i * 0.13, img: floatStone(w, h, 11 + i, fx < 0.5 ? DUSK[4] : NIGHT[4]) };
    });

    // --- premier plan : tronçons de colonnes géantes qui encadrent ---
    st.fore = S.layer(1.25, (g, b) => {
      const ws = Math.max(7, Math.round(W * 0.075));
      column(g, ws / 2 - 2, b.y1, Math.round(H * 0.66), ws + 4, { broken: true, seed: 21, light: -1, hi: DUSK[3] });
      column(g, W - ws / 2 + 2, b.y1, Math.round(H * 0.72), ws + 4, { broken: true, seed: 22, light: 1, hi: NIGHT[4] });
      // éboulis
      P.rock(g, ws + 1, H + 1, ws, Math.max(3, Math.round(ws * 0.5)), [INK, ST[1], ST[2]], 4);
      P.rock(g, W - ws * 2 - 1, H + 1, ws, Math.max(3, Math.round(ws * 0.45)), [INK, ST[1], ST[2]], 5);
    });
    const ws = Math.max(7, Math.round(W * 0.075));
    const fx0 = Math.round(ws / 2 - 2);
    st.foreCandles = [
      { x: fx0 - 1, y: Math.round(H * 0.66) + Math.round(ws * 0.9) - 5, d: 1.25, ph: 1, h: 4 },
      { x: W - fx0 - 1, y: Math.round(H * 0.72) + Math.round(ws * 0.9) - 5, d: 1.25, ph: 2, h: 5 },
    ];
    st.candleBody = (g, c, ox, oy) => {
      P.rect(g, c.x - 1 + ox, c.y + 1 + oy, 3, c.h, NIGHT[5]);
      P.px(g, c.x + 1 + ox, c.y + 2 + oy, ST[3]);
    };

    // --- brume : bande tramée répétable ---
    const mist = (col, amount, seed, hk) => S.strip(Math.max(256, W), Math.round(H * hk), (g, w, h) => {
      const sc = 0.05;
      P.veil(g, 0, 0, w, h, col, (x, y) => {
        const fx = x / w;
        const a = P.fbm2(x * sc, y * sc * 2, seed);
        const b2 = P.fbm2((x - w) * sc, y * sc * 2, seed);
        const v = a * (1 - fx) + b2 * fx;
        const edge = Math.sin((y / h) * Math.PI);
        return P.clamp((v - 0.35) * 2.2) * edge * amount;
      });
    });
    st.mistBack = mist(ST[3], 0.55, 3, 0.1);
    st.mistFront = mist(ST[1], 0.85, 7, 0.16);

    // --- créatures, runes, poussière ---
    st.crow = CROW.map((f) => P.spr(f, { k: INK }));
    st.crowV = CROW.map((f) => P.spr(f, { k: '#3a0d4a' }));
    st.runeImg = { gold: RUNES.map((_, k) => rune(k, DUSK[4])), cyan: RUNES.map((_, k) => rune(k, NIGHT[4])), goldD: RUNES.map((_, k) => rune(k, DUSK[2])), cyanD: RUNES.map((_, k) => rune(k, NIGHT[2])) };
    st.baseRate = 3 + W / 70;
    st.runes = S.emitter({
      max: Math.round(18 + W / 6), rate: st.baseRate, warm: 6,
      spawn: (p, S2) => {
        p.x = W * (0.06 + r() * 0.88);
        p.y = floorY - H * 0.04 + r() * (H - floorY) * 0.4;
        p.vx = r.range(-1.5, 1.5);
        p.vy = -r.range(6, 14);
        p.life = r.range(3, 7);
        p.k = r.int(0, RUNES.length - 1);
        const turn = S2.p.turn ?? 0.5;
        const goldP = st.win > 0 ? (st.winTeam === 'sun' ? 1 : 0) : P.clamp((1 - p.x / W) * 0.7 + (1 - turn) * 0.3);
        p.gold = r() < goldP;
        p.ph = r() * 6;
      },
      tick: (p) => { p.vx += Math.sin(p.age * 2 + p.ph) * 0.05; },
      draw: (g, p, x, y) => {
        const dim = p.life < 1 || p.age < 0.4;
        if (p.life < 0.5 && Math.floor(p.life * 10) % 2) return;
        const set = p.gold ? (dim ? st.runeImg.goldD : st.runeImg.gold) : (dim ? st.runeImg.cyanD : st.runeImg.cyan);
        g.drawImage(set[p.k], x, y);
      },
    });
    st.dust = S.emitter({
      max: 60, rate: 0,
      spawn: (p) => {
        const a = r() * Math.PI * 2;
        p.x = cx + Math.cos(a) * R * 2.4 * r();
        p.y = baseY + Math.sin(a) * R * 0.4;
        p.vx = Math.cos(a) * r.range(4, 14);
        p.vy = -r.range(2, 8);
        p.life = r.range(0.8, 1.8);
        p.c = r.pick([ST[3], ST[2], ST[4]]);
        p.s = r() < 0.3 ? 2 : 1;
      },
      tick: (p, dt) => { p.vx *= 1 - dt * 1.5; p.vy += dt * 3; },
    });
    return st;
  },

  pulse(S, st, kind, data) {
    const team = data?.team;
    if (kind === 'sun' || kind === 'moon') {
      st.glow[kind] = 1;
      const o = kind === 'sun' ? st.sun : st.moon;
      st.runes.add(14, (p) => {
        p.x = st.cx + (Math.random() - 0.5) * st.R * 2;
        p.y = st.cy + (Math.random() - 0.5) * st.R;
        p.vx = (o.x - st.cx) * (0.15 + Math.random() * 0.15);
        p.vy = (o.y - st.cy) * (0.15 + Math.random() * 0.15) - 4;
        p.gold = kind === 'sun';
        p.life = 2 + Math.random() * 1.5;
      });
    }
    if (kind === 'clue' || kind === 'turn' || kind === 'go') {
      st.spin = kind === 'clue' ? 1 : 0.5;
      const t = team === 'moon' ? 'moon' : team === 'sun' ? 'sun' : null;
      if (t) st.glow[t] = Math.max(st.glow[t], kind === 'clue' ? 0.7 : 0.5);
      st.waves.push({ age: 0, c: t === 'moon' ? NIGHT[4] : t === 'sun' ? DUSK[4] : ST[4] });
    }
    if (kind === 'neutral') st.dust.add(26);
    if (kind === 'curse') {
      st.curse = 1;
      st.flashV = 1;
      st.boltT = 0.5;
      // éclair : du haut du ciel jusqu'à la sphère
      const pts = [];
      let x = st.cx + (Math.random() - 0.5) * S.W * 0.5;
      let y = -2;
      const ty = st.cy - st.R;
      const n = 9;
      for (let i = 0; i <= n; i++) {
        pts.push([Math.round(x), Math.round(y)]);
        const f = (i + 1) / n;
        x = P.lerp(x, st.cx, f * 0.5) + (Math.random() - 0.5) * S.W * 0.08;
        y = ty * f;
      }
      pts.push([st.cx, ty]);
      st.bolt = pts;
      for (let i = 0; i < 14; i++) {
        const a = -Math.PI * (0.1 + Math.random() * 0.8);
        const s = 18 + Math.random() * 30;
        st.crows.push({ x: st.cx, y: st.cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.7, ph: Math.random() * 4 });
      }
      st.dust.add(10);
    }
    if (kind === 'victory' || kind === 'win') {
      const t = team || ((S.p.turn ?? 0.5) > 0.5 ? 'moon' : 'sun');
      st.win = 1;
      st.winTeam = t;
      st.glow[t] = 1;
      st.spin = 1;
      if (kind === 'victory') st.waves.push({ age: 0, c: t === 'moon' ? NIGHT[4] : DUSK[4] });
    }
    if (kind === 'over') { st.glow.sun = Math.max(st.glow.sun, 0.4); st.glow.moon = Math.max(st.glow.moon, 0.4); }
  },

  frame(g, S, st) {
    const { W, H, t, dt } = S;
    const turn = P.clamp(S.p.turn ?? 0.5);
    // --- ciel ---
    S.blit(g, st.skySun);
    if (turn > 0.01) {
      g.globalAlpha = turn;
      S.blit(g, st.skyMoon);
      g.globalAlpha = 1;
    }
    S.blit(g, st.stars);
    const [sx, sy] = S.par(0.03);
    for (const s of st.twinkle) {
      if (Math.sin(t * s.k + s.ph) > 0.82) {
        g.fillStyle = s.c;
        g.fillRect(s.x - 1 + sx, s.y + sy, 3, 1);
        g.fillRect(s.x + sx, s.y - 1 + sy, 1, 3);
        g.fillStyle = NIGHT[6];
        g.fillRect(s.x + sx, s.y + sy, 1, 1);
      }
    }
    // étoiles filantes
    const meteorP = st.win > 0 ? 3.5 : 0.1;
    if (Math.random() < dt * meteorP && st.meteors.length < 10) {
      const fromMoon = st.win > 0 ? st.winTeam === 'moon' : Math.random() < 0.7;
      st.meteors.push({ x: W * (fromMoon ? 0.55 + Math.random() * 0.45 : Math.random() * 0.45), y: H * Math.random() * 0.2, vx: (fromMoon ? -1 : 1) * (50 + Math.random() * 40), vy: 22 + Math.random() * 18, life: 0.9, c: fromMoon ? NIGHT[4] : DUSK[4] });
    }
    for (let i = st.meteors.length - 1; i >= 0; i--) {
      const q = st.meteors[i];
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.life -= dt;
      if (q.life <= 0) { st.meteors.splice(i, 1); continue; }
      for (let k = 0; k < 7; k++) {
        g.fillStyle = k === 0 ? NIGHT[6] : k < 3 ? q.c : NIGHT[2];
        g.fillRect(Math.round(q.x - q.vx * k * 0.012) + sx, Math.round(q.y - q.vy * k * 0.012) + sy, 1, 1);
      }
    }
    // --- soleil et lune ---
    S.blit(g, st.sunL);
    S.blit(g, st.moonL);
    st.glow.sun = Math.max(0, st.glow.sun - dt * 0.6);
    st.glow.moon = Math.max(0, st.glow.moon - dt * 0.6);
    const fs = Math.min(1, (1 - turn) * 0.45 + st.glow.sun * 0.9 + (st.win > 0 && st.winTeam === 'sun' ? 0.4 : 0));
    const fm = Math.min(1, turn * 0.45 + st.glow.moon * 0.9 + (st.win > 0 && st.winTeam === 'moon' ? 0.4 : 0));
    if (fs > 0.02) { g.globalAlpha = fs; S.blit(g, st.sunFlare); }
    if (fm > 0.02) { g.globalAlpha = fm; S.blit(g, st.moonFlare); }
    g.globalAlpha = 1;
    // rayons du soleil qui tournent
    {
      const [ox, oy] = S.par(0.05);
      const { x, y, r } = st.sun;
      const len = 1 + fs * 0.8;
      for (let i = 0; i < 12; i++) {
        const a = t * 0.15 + (i / 12) * Math.PI * 2;
        const L = (i % 2 ? r * 0.45 : r * 0.95) * len;
        const c = Math.cos(a);
        const s = Math.sin(a);
        g.fillStyle = i % 2 ? DUSK[3] : DUSK[4];
        for (let k = r + 2; k < r + 2 + L; k += 1) {
          if (k > r + L * 0.7 && (k & 1)) continue;
          g.fillRect(Math.round(x + c * k) + ox, Math.round(y + s * k) + oy, 1, 1);
        }
      }
    }
    // --- montagnes et mer de nuages ---
    S.blit(g, st.far);
    S.scroll(g, st.seaBack, t * 1.2, st.seaY - st.seaBack.height * 0.45, 0.16);
    S.scroll(g, st.seaFront, -t * 2 + 90, st.seaY - st.seaFront.height * 0.15, 0.26);
    // oiseaux au loin (du soleil vers la lune)
    if (Math.random() < dt * 0.08 && st.birds.length < 8) {
      const y = H * (0.22 + Math.random() * 0.18);
      for (let i = 0; i < 4; i++) st.birds.push({ x: -8 - i * 6, y: y + Math.abs(i - 1.5) * 3, vx: 13, vy: -0.4, ph: i * 0.5 });
    }
    const [bx, by] = S.par(0.3);
    for (let i = st.birds.length - 1; i >= 0; i--) {
      const b = st.birds[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x > W + 10) { st.birds.splice(i, 1); continue; }
      g.drawImage(st.crow[Math.floor(t * 5 + b.ph) % 2], Math.round(b.x) + bx, Math.round(b.y) + by);
    }
    // --- l'observatoire ---
    S.blit(g, st.aura);
    S.blit(g, st.terrace);
    S.scroll(g, st.mistBack, t * 3, st.floorY - st.mistBack.height * 0.6, 0.5);
    // clef de voûte runique qui palpite
    {
      const [ox, oy] = S.par(0.45);
      const on = Math.sin(t * 2) > -0.2 || fm > 0.5;
      g.drawImage(on ? st.runeImg.cyan[5] : st.runeImg.cyanD[5], st.key.x + ox, st.key.y + oy);
    }
    // sphère armillaire
    st.spin = Math.max(0, st.spin - dt * 0.4);
    st.ang += dt * (0.035 + st.spin * 0.45);
    const fr = st.sphere[Math.floor(((st.ang % 1) + 1) % 1 * st.NF) % st.NF];
    const [px, py] = S.par(0.45);
    g.drawImage(fr, st.cx - (fr.width >> 1) + px, st.cy - (fr.height >> 1) + py);
    // ondes magiques
    for (let i = st.waves.length - 1; i >= 0; i--) {
      const w = st.waves[i];
      w.age += dt;
      if (w.age > 1.1) { st.waves.splice(i, 1); continue; }
      const rad = Math.round(st.R * 1.15 + w.age * st.R * 2.6);
      if (w.age > 0.7 && Math.floor(w.age * 20) % 2) continue;
      P.ring(g, st.cx + px, st.cy + py, rad, w.c);
      if (w.age < 0.5) P.ring(g, st.cx + px, st.cy + py, Math.max(1, rad - 3), NIGHT[6]);
    }
    // pierres flottantes
    for (const s of st.stones) {
      const [ox, oy] = S.par(s.d);
      const bob = Math.round(Math.sin(t * s.sp + s.ph) * 2);
      g.drawImage(s.img, s.x + ox, s.y + oy + bob);
      if (Math.sin(t * 3 + s.ph) > 0.6) {
        g.fillStyle = ST[3];
        g.fillRect(s.x + ox + (s.img.width >> 1), s.y + oy + bob + s.img.height + 1 + (Math.floor(t * 4 + s.ph) % 3), 1, 1);
      }
    }
    // runes qui s'élèvent
    if (st.win > 0) st.runes.rate = st.baseRate * 4;
    else st.runes.rate = st.baseRate;
    st.runes.step(dt);
    st.runes.draw(g, 0.7);
    // flammes des bougies
    const flame = (c) => {
      const [ox, oy] = S.par(c.d);
      const x = c.x + ox;
      const y = c.y + oy;
      const f = P.noise1(t * 7 + c.ph, 3);
      g.globalAlpha = 0.16;
      g.fillStyle = DUSK[4];
      g.fillRect(x - 3, y - 5, 7, 7);
      g.globalAlpha = 1;
      g.fillStyle = DUSK[3];
      g.fillRect(x, y - 1, 1, 1);
      g.fillStyle = DUSK[4];
      g.fillRect(x, y - 2, 1, 1);
      if (f > 0.35) { g.fillStyle = DUSK[5]; g.fillRect(x + (f > 0.7 ? 1 : 0), y - 3, 1, 1); }
    };
    for (const c of st.candles) flame(c);
    // corbeaux du mot maudit
    for (let i = st.crows.length - 1; i >= 0; i--) {
      const b = st.crows[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy -= dt * 4;
      if (b.x < -10 || b.x > W + 10 || b.y < -10) { st.crows.splice(i, 1); continue; }
      const img = (st.curse > 0.3 ? st.crowV : st.crow)[Math.floor(t * 9 + b.ph) % 2];
      g.drawImage(img, Math.round(b.x) - 3, Math.round(b.y) - 2);
    }
    st.dust.step(dt);
    st.dust.draw(g, 0.45);
    // premier plan
    S.blit(g, st.fore);
    for (const c of st.foreCandles) {
      const [ox, oy] = S.par(c.d);
      st.candleBody(g, c, ox, oy);
      flame(c);
    }
    S.scroll(g, st.mistFront, -t * 5, H - st.mistFront.height * 0.8, 1.1);
    // --- réactions ---
    if (st.win > 0) st.win = Math.max(0, st.win - dt / 9);
    if (st.curse > 0) {
      g.globalAlpha = Math.min(0.62, st.curse * 0.7);
      g.fillStyle = INK;
      g.fillRect(0, 0, W, H);
      g.globalAlpha = Math.min(0.3, st.curse * 0.3);
      g.fillStyle = '#3a0d4a';
      g.fillRect(0, 0, W, H);
      g.globalAlpha = 1;
      st.curse = Math.max(0, st.curse - dt * 0.22);
    }
    if (st.bolt && st.boltT > 0) {
      st.boltT -= dt;
      if (Math.floor(st.boltT * 22) % 3 !== 0) {
        for (let i = 0; i + 1 < st.bolt.length; i++) {
          const [x0, y0] = st.bolt[i];
          const [x1, y1] = st.bolt[i + 1];
          P.line(g, x0 + 1, y0, x1 + 1, y1, VIOLET, 2);
          P.line(g, x0, y0, x1, y1, NIGHT[6]);
        }
      }
      if (st.boltT <= 0) st.bolt = null;
    }
    if (st.flashV > 0) {
      g.globalAlpha = st.flashV * 0.45;
      g.fillStyle = VIOLET;
      g.fillRect(0, 0, W, H);
      g.globalAlpha = 1;
      st.flashV = Math.max(0, st.flashV - dt * 2.5);
    }
  },
};
