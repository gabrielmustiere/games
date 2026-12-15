/* Décor de MINIMAX : la banquise sous l'aurore boréale.
   Nuit polaire, rideaux d'aurore qui ondulent et se replient (composés pixel par pixel, colonne par colonne,
   dans un tampon), étoiles, montagnes de glace, mer sombre où dérivent icebergs et plaques de banquise,
   igloo à la lumière chaude, manchots qui se dandinent ou glissent, baleine et orque de passage, neige, congères.
   Paramètres : aurora (0..1) — l'aurore s'intensifie à mesure que la manche avance ;
                blizzard (0..1) — le vent se lève quand quelqu'un a tout retourné.
   Événements : column (l'aurore s'embrase), last (bourrasque de neige), double (avalanche, lueur rouge),
                best / round / over / win (étoiles filantes, aurore, manchots qui sautent). */
import * as P from '../pix.js';

const SKY = [[0, '#040716'], [0.22, '#070c26'], [0.48, '#0b153c'], [0.76, '#0f2452'], [1, '#164068']];
const SNOW_NEAR = ['#f4fcff', '#dff3fb', '#b4dcf0', '#86bfe2', '#5a94cc'];
const SNOW_FRONT = ['#bfe2f6', '#8fbfe6', '#6494cc', '#44699f', '#2c4a80']; // le premier plan reste dans l'ombre

// ---------------------------------------------------------------------------
// L'aurore : des « rayons » d'un pixel de large, précalculés pour chaque hauteur et chaque intensité
// ---------------------------------------------------------------------------
// rampe de couleurs du bas (frange vive) vers le haut du rayon, et lueur diffuse autour
const AUR = [
  { ramp: [[0, '#b4ffd6'], [0.05, '#62f0a4'], [0.3, '#35d68a'], [0.55, '#2bb8b0'], [0.78, '#4a80d6'], [1, '#8a5fd0']], glow: ['#0f3b4c', '#16205a'] },
  { ramp: [[0, '#a4f4ff'], [0.07, '#4fd8e0'], [0.35, '#36a6d8'], [0.6, '#5a78d8'], [0.82, '#8a5fd0'], [1, '#b05fc8']], glow: ['#0f2f55', '#1c1a56'] },
  { ramp: [[0, '#ffa8e4'], [0.05, '#d974d6'], [0.13, '#7df2a8'], [0.4, '#35d68a'], [0.72, '#2bb8b0'], [1, '#4a80d6']], glow: ['#103f4a', '#12285a'] },
];
// trois rideaux, du plus lointain au plus proche. y, A, D, H : fractions de la hauteur d'écran ;
// F : ampleur des plis ; k, w : fréquence et vitesse de l'ondulation ; m, k2, w2 : modulation lente
const CURTAINS = [
  { pal: 1, depth: 0.03, y: 0.27, A: 0.03, D: 0.028, F: 0.2, k: 5.4, w: 0.17, m: 0.9, k2: 1.7, w2: 0.05, H: 0.24, I: 0.6, seed: 11, ph: 0.7, e0: 0.6, e1: 0.5, ek: 1.25, ew: 0.045, eph: 3.6, rs: 3, tilt: -0.03 },
  { pal: 0, depth: 0.06, y: 0.41, A: 0.028, D: 0.045, F: 0.33, k: 4.3, w: -0.2, m: 1.2, k2: 1.3, w2: 0.07, H: 0.34, I: 0.74, seed: 47, ph: 2.1, e0: 0.68, e1: 0.42, ek: 0.8, ew: 0.03, eph: 1.45, rs: 4, tilt: 0.035 },
  { pal: 2, depth: 0.09, y: 0.52, A: 0.012, D: 0.026, F: 0.22, k: 4.9, w: 0.26, m: 1, k2: 2.1, w2: -0.06, H: 0.19, I: 0.66, seed: 83, ph: 4.4, e0: 0.62, e1: 0.5, ek: 1.6, ew: -0.04, eph: 0.4, rs: 5, tilt: 0 },
];
const NB = 4; // intensités : pâle, normale, vive, embrasée
const NV = 8; // variantes de colonne (tramage ordonné sur 8 colonnes)
const ORDER = [0, 4, 2, 6, 1, 5, 3, 7];
const BF = [0.36, 0.68, 1, 1.5];
const EMPTY = -9999;

const u32 = (c) => { const [r, g, b] = P.rgb(c); return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0; };

// bruit lissé périodique (256 valeurs) : la texture des rayons le long du rideau
const RAY = (() => {
  const t = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const x = i / 8;
    const j = Math.floor(x);
    const f = x - j;
    const s = f * f * (3 - 2 * f);
    t[i] = P.hash(j % 32, 0, 77) * (1 - s) + P.hash((j + 1) % 32, 0, 77) * s;
  }
  return t;
})();

function strips(pal, HM, step) {
  const NH = Math.max(2, Math.min(250, Math.floor(HM / step)));
  const Q = 64;
  const tabs = [0, 1, 2].map(() => ({ a: new Uint32Array(Q), b: new Uint32Array(Q) }));
  const mf = new Float32Array(Q);
  const st = pal.ramp;
  for (let q = 0; q < Q; q++) {
    const f = q / (Q - 1);
    let i = 0;
    while (i < st.length - 2 && f > st[i + 1][0]) i++;
    mf[q] = P.clamp((f - st[i][0]) / Math.max(1e-6, st[i + 1][0] - st[i][0]));
    const ca = st[i][1];
    const cb = st[i + 1][1];
    tabs[0].a[q] = u32(P.mix(ca, '#0b153c', 0.42)); tabs[0].b[q] = u32(P.mix(cb, '#0b153c', 0.42)); // pâle
    tabs[1].a[q] = u32(ca); tabs[1].b[q] = u32(cb);
    tabs[2].a[q] = u32(P.shade(ca, 0.4)); tabs[2].b[q] = u32(P.shade(cb, 0.4)); // embrasée
  }
  const g1 = u32(pal.glow[0]);
  const g2 = u32(pal.glow[1]);
  const data = new Uint32Array(NB * NV * step * ((NH * (NH + 1)) / 2));
  const off = new Int32Array(NB * (NH + 1) * NV);
  let o = 0;
  for (let b = 0; b < NB; b++) {
    const tab = tabs[b === 0 ? 0 : b === 3 ? 2 : 1];
    for (let hi = 1; hi <= NH; hi++) {
      const h = hi * step;
      for (let v = 0; v < NV; v++) {
        off[(b * (NH + 1) + hi) * NV + v] = o;
        const xph = ORDER[v] & 3;
        for (let d = 0; d < h; d++) {
          const f = d / h;
          const q = Math.min(Q - 1, Math.floor(f * Q));
          const cov = BF[b] * Math.pow(1 - f, 1.35) + (d < 2 && b > 0 ? 0.7 : 0);
          const thr = (v + 0.5) / NV + (P.hash(d, v, 7) - 0.5) * 0.1;
          let col = 0;
          if (cov > thr) col = mf[q] > P.hash(d, v, 9) ? tab.b[q] : tab.a[q];
          else if (0.4 * BF[b] * (1 - f) > P.bayer(xph, d)) col = f < 0.5 ? g1 : g2;
          data[o++] = col;
        }
      }
    }
  }
  return { data, off, NH, step };
}

// Un rideau : un ruban qui serpente (vu d'en dessous, il se replie sur lui-même). On l'échantillonne le long
// du ruban, on retient pour chaque colonne d'écran le pli de devant et celui de derrière, puis on écrit les rayons.
function curtain(S, st, c, gain) {
  const { W, H } = S;
  const { y0, h0, b0, y1, h1, b1, buf, bandH, sc } = st;
  const [ox, oy] = S.par(c.depth).map(Math.round); // l'aurore s'écrit colonne par colonne, en pixels de décor
  const T = st.clock;
  const flare = st.flare;
  const inv = 1 / sc;
  const F = c.F * sc;
  const { data, off, NH, step } = c.strips;
  const base = c.y * H + oy;
  const A = c.A * H;
  const D = c.D * H;
  const HH = c.H * H;
  const half = W / 2;
  y0.fill(EMPTY);
  y1.fill(EMPTY);
  for (let s = -F - 2; s < W + F + 2; s += 0.5) {
    const u = (s - half) * inv;
    const e = Math.min(1, c.e0 + c.e1 * Math.sin(u * c.ek + T * c.ew + c.eph));
    if (e < 0.16) continue; // le rideau s'interrompt par endroits
    const th = u * c.k + T * c.w + c.ph + c.m * Math.sin(u * c.k2 + T * c.w2 + c.ph * 1.7);
    const sn = Math.sin(th);
    const cs = Math.cos(th);
    const xi = Math.round(s + F * sn) + ox;
    if (xi < 0 || xi >= W) continue;
    const ray = RAY[(Math.floor(s * 2 + T * c.rs) + c.seed) & 255];
    const ray2 = RAY[(Math.floor(s * 0.8 - T * 2.2) + c.seed * 3) & 255];
    const b = e * (c.I + 0.2 * cs + 0.34 * (ray - 0.5)) * gain + flare * 0.45;
    const h = HH * (0.56 + 0.26 * Math.sin(th * 0.5 + c.ph) + 0.42 * (ray2 - 0.5)) * (0.6 + 0.4 * e) * (1 + flare * 0.3);
    const bi = b < 0.34 ? 0 : b < 0.67 ? 1 : b < 1 ? 2 : 3;
    let hi = Math.round(h / step);
    if (hi < 1) hi = 1; else if (hi > NH) hi = NH;
    const yb = Math.round(base + A * Math.sin(u * 0.55 + T * 0.08 + c.ph * 2.3) + D * cs + c.tilt * (s - half));
    const f = y0[xi];
    if (f === EMPTY) { y0[xi] = yb; h0[xi] = hi; b0[xi] = bi; }
    else if (yb > f + 2) {
      // ce pli passe devant : l'ancien recule
      if (y1[xi] === EMPTY || f < y1[xi]) { y1[xi] = f; h1[xi] = h0[xi]; b1[xi] = b0[xi]; }
      y0[xi] = yb; h0[xi] = hi; b0[xi] = bi;
    } else if (yb < f - 2) {
      if (y1[xi] === EMPTY || yb < y1[xi]) { y1[xi] = yb; h1[xi] = hi; b1[xi] = bi; }
    } else {
      if (hi > h0[xi]) h0[xi] = hi;
      if (bi > b0[xi]) b0[xi] = bi;
    }
  }
  // une colonne isolée restée vide entre deux échantillons : on la comble
  for (let x = 1; x < W - 1; x++) {
    if (y0[x] === EMPTY && y0[x - 1] !== EMPTY && y0[x + 1] !== EMPTY) { y0[x] = y0[x - 1]; h0[x] = h0[x - 1]; b0[x] = b0[x - 1]; }
  }
  for (let x = 0; x < W; x++) {
    const v = ORDER[x & 7];
    for (let layer = 1; layer >= 0; layer--) {
      const yb = layer ? y1[x] : y0[x];
      if (yb === EMPTY) continue;
      const hi = layer ? h1[x] : h0[x];
      const o = off[((layer ? b1[x] : b0[x]) * (NH + 1) + hi) * NV + v];
      const len = hi * step;
      let p = yb * W + x;
      for (let d = 0; d < len; d++, p -= W) {
        const y = yb - d;
        if (y < 0) break;
        if (y >= bandH) continue;
        const col = data[o + d];
        if (col) buf[p] = col;
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Sprites et petits dessins
// ---------------------------------------------------------------------------
const PK = { k: '#10162e', n: '#2a3560', w: '#f4fcff', s: '#b4d4ea', o: '#ffad42', y: '#ffe08a' };
const PENG = [[
  '..kkkk...',
  '.kkkkkk..',
  '.kkkwkoo.',
  '.kyywwk..',
  'kkkwwww..',
  'kkkwwwww.',
  'kknwwwww.',
  'kknwwwws.',
  '.kkwwwws.',
  '.kkkwwss.',
  '..oo.oo..',
], [
  '...kkkk..',
  '..kkkkkk.',
  '..kkkwkoo',
  '..kyywwk.',
  '.kkkwwww.',
  'kkkwwwww.',
  'kknwwwww.',
  'kknwwwws.',
  '.kkwwwws.',
  '.kkkwwss.',
  '.oo...oo.',
]];
const SLIDE = [
  '...kkkkkkk...',
  '.okkkkkkkkwk.',
  'ookknnkkkkkoo',
  '..wwwwwwwwss.',
];
const MINI = ['.k.', 'kko', 'kwk', 'kwk', 'o.o'];
const FLUKE = [
  'nk.............nk',
  'nkkk.........nkkk',
  'nkkkkk.....nkkkkk',
  '.nkkkkkk.nkkkkkk.',
  '..nkkkkkkkkkkkk..',
  '....nkkkkkkkk....',
  '......nkkkk......',
  '.......nkk.......',
  '.......nkk.......',
  '.......nkkk......',
  '......nkkkkk.....',
];
const FIN = [
  '....k..',
  '...nk..',
  '..nkk..',
  '..nkkk.',
  '.nkkkk.',
  '.nkkkkk',
  'nkkkkkk',
  'nkkkkkk',
];

// iceberg aux arêtes vives, avec son reflet tramé sous la ligne d'eau
function iceberg(w, h, seed) {
  const r = P.rng(seed);
  const rh = Math.max(2, Math.round(h * 0.4));
  const [c, g] = P.mk(w, h + rh);
  const peaks = [[r.range(0.22, 0.42) * w, h], [r.range(0.6, 0.82) * w, h * r.range(0.45, 0.78)]];
  if (w > 26) peaks.push([r.range(0.45, 0.58) * w, h * r.range(0.3, 0.6)]);
  const smooth = [];
  for (let x = 0; x < w; x++) {
    let v = 1.5;
    for (const [px, ph] of peaks) v = Math.max(v, ph - Math.abs(x - px) * (ph / (w * 0.26)));
    smooth.push(Math.min(v, (x + 1) * 1.6, (w - x) * 1.6));
  }
  for (let x = 0; x < w; x++) {
    const t = Math.max(1, Math.min(h, Math.round(smooth[x] + (P.hash(x >> 1, 0, seed) - 0.5) * 1.6)));
    const sl = smooth[Math.min(w - 1, x + 1)] - smooth[Math.max(0, x - 1)]; // > 0 : face tournée vers la lumière
    for (let k = 0; k < t; k++) {
      const y = h - 1 - k;
      const d = t - 1 - k;
      let col;
      if (k === 0) col = '#3668a6';
      else if (d === 0) col = sl >= 0 ? '#f4fcff' : '#c8ecf8';
      else if (sl > 0.05) col = d < 3 ? '#f4fcff' : P.bayer(x, y) < 0.7 ? '#c8ecf8' : '#8fd0ea';
      else if (sl > -0.05) col = P.bayer(x, y) < 0.5 ? '#c8ecf8' : '#8fd0ea';
      else col = d < 2 ? '#8fd0ea' : P.bayer(x, y) < 0.6 ? '#5aa0d4' : '#3668a6';
      P.px(g, x, y, col);
      if (k < rh && P.bayer(x, k) < 0.6 - (k / rh) * 0.45) P.px(g, x, h + k, sl >= 0 ? '#2f6a9c' : '#1c4478');
    }
  }
  return c;
}

// plaque de banquise vue de biais : dessus enneigé, tranche bleue, ombre sur l'eau
function floe(g, x, y, w, th) {
  P.rect(g, x + 1, y, w - 2, 1, '#f4fcff');
  P.rect(g, x, y + 1, w, th, '#c8ecf8');
  P.rect(g, x + Math.round(w * 0.6), y + 1, w - Math.round(w * 0.6), th, '#8fd0ea');
  P.rect(g, x + 1, y + 1 + th, w - 2, 1, '#5aa0d4');
  P.rect(g, x + 2, y + 2 + th, Math.max(1, w - 4), 1, '#07122e');
  if (w > 12) { P.rect(g, x + 3, y, 3, 1, '#ffffff'); P.px(g, x + Math.round(w * 0.45), y + 1, '#f4fcff'); }
}

function igloo(g, cx, base, w) {
  const rx = w >> 1;
  const ry = Math.max(5, Math.round(w * 0.44));
  const cols = ['#5aa0d4', '#8fd0ea', '#c8ecf8', '#f4fcff'];
  const half = (dy) => Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / ((ry + 0.6) * (ry + 0.6)))));
  for (let dy = 0; dy <= ry; dy++) {
    const hw = half(dy);
    const y = base - dy;
    for (let x = -hw; x <= hw; x++) {
      const k = P.clamp((-x / rx) * 0.5 + (dy / ry) * 0.55 + 0.15, 0, 0.999) * 3;
      const i = Math.floor(k);
      P.px(g, cx + x, y, k - i > P.bayer(cx + x, y) ? cols[i + 1] : cols[i]);
    }
    P.px(g, cx - hw, y, '#5aa0d4');
    P.px(g, cx + hw, y, '#22427c');
  }
  // assises de blocs : joints horizontaux, joints verticaux décalés d'un rang sur l'autre
  for (let dy = 3, n = 0; dy < ry; dy += 3, n++) {
    const hw = half(dy) - 1;
    for (let x = -hw; x <= hw; x++) P.px(g, cx + x, base - dy, x < rx * 0.2 ? '#8fd0ea' : '#3668a6');
    for (let x = -hw + (n % 2 ? 2 : 4); x < hw; x += 5) P.rect(g, cx + x, base - dy + 1, 1, 2, x < rx * 0.2 ? '#8fd0ea' : '#3668a6');
  }
  // l'entrée : un petit tunnel voûté, sombre, d'où sort la lumière
  const ew = Math.max(5, Math.round(w * 0.3) | 1);
  const eh = Math.max(4, Math.round(ry * 0.66));
  const ex = cx - (ew >> 1) - Math.round(w * 0.07);
  P.rect(g, ex - 1, base - eh + 1, ew + 2, eh, '#c8ecf8');
  P.rect(g, ex, base - eh, ew, 1, '#f4fcff');
  P.rect(g, ex + ew, base - eh + 1, 1, eh, '#5aa0d4');
  P.rect(g, ex, base - eh + 2, ew, eh - 1, '#2a1a2e');
  P.rect(g, ex + 1, base - eh + 1, ew - 2, 1, '#2a1a2e');
  return { dx: ex + 1, dy: base - eh + 3, dw: ew - 2, dh: Math.max(1, eh - 2), mx: ex + (ew >> 1), tx: cx + Math.round(rx * 0.25), ty: base - ry - 1 };
}

function cube(g, x, y, s) {
  const k = Math.max(1, Math.round(s * 0.28));
  P.rect(g, x, y - s, s, s, '#8fd0ea');
  P.rect(g, x, y - s, s, k, '#f4fcff');
  P.rect(g, x + s - k, y - s + k, k, s - k, '#5aa0d4');
  P.rect(g, x, y - 1, s, 1, '#3668a6');
  P.px(g, x + 1, y - s + k + 1, '#c8ecf8');
}

// éclat de glace dressé : une face claire, une face sombre
function shard(g, x, base, h, w, lean) {
  const tip = [x + lean, base - h];
  P.poly(g, [[x - w / 2, base], tip, [x + w / 2, base]], '#8fd0ea');
  P.poly(g, [[x - w / 2, base], tip, [x - w * 0.1 + lean * 0.3, base]], '#dff6ff');
  P.poly(g, [[x + w * 0.2 + lean * 0.3, base], tip, [x + w / 2, base]], '#3668a6');
  P.line(g, x - w / 2, base, tip[0], tip[1], '#f4fcff');
}

const heights = (b, fn) => Array.from({ length: b.w }, (_, i) => Math.round(fn(b.x0 + i)));

// champ de neige sous une ligne de crête : crête claire, creux et versants à l'ombre tramés
function snowfield(g, b, top, cols, deep, seed) {
  let y0 = Infinity;
  for (const v of top) if (v < y0) y0 = v;
  const n = top.length;
  P.paint(g, b.x0, y0, b.w, b.y1 - y0, (x, y) => {
    const i = x - b.x0;
    const t = top[i];
    if (y < t) return null;
    const d = y - t;
    if (d === 0) return cols[0];
    const slope = top[Math.min(n - 1, i + 2)] - top[Math.max(0, i - 2)];
    let f = d / deep + (P.fbm2(x * 0.08, y * 0.2, seed, 2) - 0.5) * 0.55 + (slope > 0 ? 0.3 : -0.08) * Math.max(0, 1 - d / 8);
    f = P.clamp(f, 0, 0.999) * 3;
    const k = Math.floor(f);
    return f - k > P.bayer(x, y) ? cols[k + 2] : cols[k + 1];
  });
}

export default {
  focus: [0.5, 0.48],

  init(S) {
    const { W, H } = S;
    const r = S.rand;
    const hz = Math.round(H * 0.6); // l'horizon : la ligne d'eau
    const st = {
      hz, sc: H * 0.42, clock: S.t, flare: 0, gust: 0, red: 0, hop: 0, wind: 5,
      shoots: [], shootN: 0, nextShoot: 6, aval: [], avalN: 0, drops: [], beast: null, nextBeast: 2.4, beastKind: 0,
    };

    // --- le ciel : dégradé tramé, voie lactée, étoiles. Gardé en mémoire : l'aurore se compose par-dessus à chaque image
    const bandH = Math.min(H, hz + 8);
    const [sc, sg] = P.mk(W, bandH);
    P.vgrad(sg, 0, 0, W, bandH, SKY);
    P.veil(sg, 0, 0, W, Math.round(H * 0.5), '#131f55', (x, y) => {
      const d = Math.abs((y - H * 0.2) + (x - W * 0.5) * 0.3) / (H * 0.14);
      return d < 1 ? (1 - d) * P.fbm2(x * 0.035, y * 0.06, 4) * 0.9 : 0;
    });
    P.stars(sg, 0, 0, W, Math.round(H * 0.56), Math.round((W * H) / 280), 17, ['#f4fcff', '#9fc9e8', '#8fd0ea', '#c8b8ff'], 0.05);
    st.sky = new Uint32Array(sg.getImageData(0, 0, W, bandH).data.buffer);
    st.img = sg.createImageData(W, bandH);
    st.band = sc; // où l'image composée est posée avant d'être agrandie
    st.bandG = sg;
    st.buf = new Uint32Array(st.img.data.buffer);
    st.bandH = bandH;
    st.cur = CURTAINS.map((c) => {
      const HM = Math.max(10, Math.round(c.H * H * 1.36));
      return { ...c, strips: strips(AUR[c.pal], HM, HM > 130 ? 3 : 2) };
    });
    for (const k of ['y0', 'y1']) st[k] = new Int16Array(W);
    for (const k of ['h0', 'b0', 'h1', 'b1']) st[k] = new Uint8Array(W);

    st.twinkles = [];
    for (let i = 0; i < Math.round((W * H) / 2400); i++) {
      st.twinkles.push({ x: r.int(0, W - 1), y: r.int(0, Math.round(H * 0.5)), f: r.range(0.8, 2.6), ph: r.range(0, 6), c: r.pick(['#f4fcff', '#a4f4ff', '#c8b8ff']), big: r.chance(0.25) });
    }

    // --- montagnes de glace, en deux plans
    st.far = S.layer(0.12, (g, b) => {
      P.ridge(g, { x0: b.x0, x1: b.x1, base: hz + 2, amp: H * 0.2, seed: 9, freq: 0.011, oct: 4, peak: 1.3, bottom: hz + 14, color: '#0e1a46', light: '#1c3a78', dark: '#0a1234', snow: { color: '#6fa6d0', shade: '#345f9c', line: hz - H * 0.09, max: 5 } });
    });
    st.mid = S.layer(0.2, (g, b) => {
      const ys = P.ridge(g, { x0: b.x0, x1: b.x1, base: hz + 3, amp: H * 0.14, seed: 27, freq: 0.019, oct: 4, peak: 0.85, bottom: hz + 16, color: '#1a366c', light: '#4f8fc8', dark: '#11245a', depth: 5, snow: { color: '#d4efff', shade: '#7fb4de', line: hz - H * 0.06, max: 6 } });
      const rr = P.rng(12);
      // crevasses et arêtes
      for (let i = 0; i < ys.length; i += rr.int(3, 7)) {
        const len = Math.min(rr.int(2, Math.max(3, Math.round(H * 0.04))), hz - ys[i] - 3);
        if (len > 0) P.rect(g, b.x0 + i, ys[i] + 3, 1, len, rr.chance(0.5) ? '#2a5598' : '#142a60');
      }
      // la lueur verte de l'aurore s'accroche aux crêtes
      for (let i = 0; i < ys.length; i++) if (P.hash(i, 3, 5) < 0.3 && ys[i] < hz - H * 0.035) P.px(g, b.x0 + i, ys[i], '#8ff0c8');
      // un liseré de banquise le long de l'horizon
      for (let x = b.x0; x < b.x1; x++) if (P.noise1(x * 0.07, 3) > 0.3) { P.px(g, x, hz, '#8fd0ea'); P.px(g, x, hz + 1, '#3668a6'); }
      // le sommet d'où partira l'avalanche
      let best = Math.floor(ys.length / 2);
      for (let i = 0; i < ys.length; i++) { const x = b.x0 + i; if (x > W * 0.2 && x < W * 0.8 && ys[i] < ys[best]) best = i; }
      st.peak = { x: b.x0 + best, y: ys[best] };
    });

    // --- la mer : sombre, reflets tramés de l'aurore, rides
    st.sea = S.layer(0.3, (g, b) => {
      P.vgrad(g, b.x0, hz - 4, b.w, b.y1 - hz + 4, [[0, '#15406c'], [0.1, '#0f2c58'], [0.4, '#0a1c44'], [1, '#060f2a']]);
      const depth = H * 0.17;
      const band = (x, k, ph) => 0.5 + 0.5 * Math.sin(((x - W / 2) / (H * 0.42)) * k + ph);
      P.veil(g, b.x0, hz, b.w, depth, '#1f8f7c', (x, y) => {
        const fy = 1 - (y - hz) / depth;
        return fy * fy * band(x, 2.2, 1.2) * (P.hash(0, y, 3) < 0.55 ? 0.8 : 0.15) * (0.35 + 0.65 * P.noise1(x * 0.11 + y * 3.7, 5));
      });
      P.veil(g, b.x0, hz, b.w, depth * 0.7, '#5a4fb4', (x, y) => {
        const fy = 1 - (y - hz) / (depth * 0.7);
        return fy * band(x, 1.5, 4) * (P.hash(1, y, 3) < 0.4 ? 0.55 : 0.05) * P.noise1(x * 0.09 + y * 2.3, 8);
      });
      const rr = P.rng(8);
      for (let i = 0; i < W * 0.9; i++) {
        const y = rr.int(hz + 1, b.y1);
        P.rect(g, rr.int(b.x0, b.x1), y, rr.int(2, 4 + Math.round(((y - hz) / (H - hz)) * 8)), 1, rr.chance(0.5) ? '#1a4a7a' : '#081634');
      }
    });
    st.glints = [];
    for (let i = 0; i < Math.round(W / 5); i++) {
      const fy = r() * r(); // plus serrés près de l'horizon
      st.glints.push({ x: r.int(0, W), y: hz + 2 + Math.round(fy * H * 0.17), w: 2 + Math.round(fy * 5), sp: r.range(1.2, 3.2), ph: r.range(0, 6), c: r.pick(['#35d68a', '#62f0a4', '#2bb8b0', '#4a80d6', '#8a5fd0']) });
    }

    // --- plaques de banquise qui dérivent (bandes répétées), icebergs
    st.floesFar = S.strip(Math.max(220, W), Math.round(H * 0.06) + 4, (g, w, h) => {
      const rr = P.rng(31);
      for (let i = 0; i < w / 10; i++) { const fw = rr.int(3, 9); floe(g, rr.int(0, w - fw - 1), rr.int(0, h - 4), fw, 0); }
    });
    st.floesNear = S.strip(Math.max(260, W), Math.round(H * 0.1) + 8, (g, w, h) => {
      const rr = P.rng(44);
      for (let i = 0; i < w / 26; i++) { const fw = rr.int(10, 26); floe(g, rr.int(0, w - fw - 1), rr.int(0, h - 7), fw, rr.int(1, 2)); }
    });
    const berg = (fw, fh, seed, x, y, depth, v) => {
      const h = Math.max(5, Math.round(H * fh));
      return { img: iceberg(Math.max(8, Math.round(H * fw)), h, seed), h, x, y, depth, v, ph: r.range(0, 6) };
    };
    st.bergsFar = [berg(0.1, 0.055, 3, W * 0.3, hz + 2, 0.33, 0.6), berg(0.065, 0.04, 8, W * 0.86, hz + 3, 0.33, 0.45)];
    st.bergsNear = [berg(0.17, 0.08, 5, W * 0.02, hz + Math.round(H * 0.105), 0.46, 1.5), berg(0.1, 0.06, 14, W * 0.74, hz + Math.round(H * 0.07), 0.42, 1.1)];

    // --- la rive de glace, à l'horizon : l'igloo et ses voisins
    const top = hz - Math.max(2, Math.round(H * 0.012));
    const cx0 = Math.round(W * 0.4);
    st.coastTop = top;
    st.coast = S.layer(0.34, (g, b) => {
      for (let x = cx0; x < b.x1; x++) {
        const k = x - cx0;
        const t = top + (k < 5 ? 3 - Math.floor(k / 2) : 0) + (P.noise1(x * 0.21, 9) > 0.72 ? 1 : 0);
        P.px(g, x, t, '#f4fcff');
        P.px(g, x, t + 1, '#c8ecf8');
        for (let y = t + 2; y <= hz + 1; y++) P.px(g, x, y, y > hz - 1 || P.hash(x >> 2, 1, 4) < 0.2 ? '#5aa0d4' : '#8fd0ea');
        P.px(g, x, hz + 2, '#07122e');
        for (let y = hz + 3; y < hz + 6; y++) if (P.bayer(x, y) < 0.5 - (y - hz - 3) * 0.14) P.px(g, x, y, '#2f6a9c');
      }
      const iw = Math.max(15, Math.round(H * 0.095)) | 1;
      st.igloo = igloo(g, Math.round(W * 0.63), top, iw);
      // la lumière de l'entrée déborde sur la neige
      for (let i = -2; i <= 2; i++) P.px(g, st.igloo.mx + i, top, Math.abs(i) < 2 ? '#ffc35a' : '#ff8f3d');
      P.rect(g, st.igloo.mx - 1, top + 1, 3, 1, '#ff8f3d');
    });
    const nm = Math.max(1, Math.min(4, Math.round(W / 110)));
    st.minis = Array.from({ length: nm }, () => ({ x: r.range(cx0 + 8, W - 4), lo: cx0 + 7, hi: W + 6, dir: r.sign(), v: r.range(1, 2), tm: r.range(1, 5), ph: r.range(0, 6) }));

    // --- la banquise proche, où vivent les manchots
    st.shelf = S.layer(0.72, (g, b) => {
      const tp = heights(b, (x) => H * 0.852 - P.fbm1(x * 0.014, 61, 3) * H * 0.06 - Math.max(0, 1 - Math.abs(x - W * 0.78) / (W * 0.2)) * H * 0.02);
      snowfield(g, b, tp, SNOW_NEAR, H * 0.2, 5);
      const at = (x) => tp[Math.max(0, Math.min(tp.length - 1, Math.round(x) - b.x0))];
      // des blocs taillés, prêts pour un autre igloo
      const s = Math.max(4, Math.round(H * 0.026));
      const bx = Math.round(W * 0.15);
      const by = at(bx + s) + 2;
      cube(g, bx, by, s);
      cube(g, bx + s + 1, by, s);
      cube(g, bx + (s >> 1), by - s, s);
      // un trou de pêche et sa canne
      const hx = Math.round(W * 0.66);
      const hy = at(hx) + Math.max(4, Math.round(H * 0.03));
      const rx = Math.max(4, Math.round(H * 0.024));
      P.ellipse(g, hx, hy, rx + 1, Math.max(1, Math.round(rx / 3)) + 1, '#86bfe2');
      P.ellipse(g, hx, hy, rx, Math.max(1, Math.round(rx / 3)), '#0b1f48');
      P.rect(g, hx - 2, hy, 2, 1, '#35d68a');
      P.line(g, hx + rx + 4, hy, hx + 1, hy - rx * 2, '#6a4a3a');
      P.line(g, hx + 1, hy - rx * 2, hx + 1, hy - 1, '#c8ecf8');
      st.shelfTop = tp;
      st.shelfX0 = b.x0;
    });
    const np = Math.max(2, Math.min(6, Math.round(W / 75)));
    st.pengs = Array.from({ length: np }, (_, i) => ({ x: r.range(W * 0.05, W * 0.95), dir: r.sign(), v: r.range(2.5, 4.5), mode: i === 0 ? 'slide' : i % 3 === 2 ? 'idle' : 'walk', tm: r.range(1.5, 5), ph: r.range(0, 6) }));

    // --- congères du premier plan, hérissées d'éclats de glace
    st.front = S.layer(1.25, (g, b) => {
      const bump = (x, c, w) => { const d = Math.abs(x - c) / w; return d < 1 ? 1 - d * d : 0; };
      const tp = heights(b, (x) => H * 0.985 - P.fbm1(x * 0.021, 93, 2) * H * 0.055 - bump(x, W * 0.02, W * 0.24) * H * 0.085 - bump(x, W * 0.97, W * 0.2) * H * 0.07);
      const u = H * 0.01;
      shard(g, W * 0.06, b.y1, H * 0.27 + (b.y1 - H), u * 7, u * 2);
      shard(g, W * 0.06 + u * 6, b.y1, H * 0.2 + (b.y1 - H), u * 5, -u * 1.5);
      shard(g, W * 0.06 - u * 5, b.y1, H * 0.17 + (b.y1 - H), u * 4, -u);
      shard(g, W * 0.95, b.y1, H * 0.24 + (b.y1 - H), u * 7, -u * 2.2);
      shard(g, W * 0.95 - u * 6.5, b.y1, H * 0.17 + (b.y1 - H), u * 5, u * 1.2);
      snowfield(g, b, tp, SNOW_FRONT, H * 0.12, 9);
      st.frontTop = tp;
      st.frontX0 = b.x0;
    });

    st.sparks = [];
    for (let i = 0; i < Math.round(W / 20); i++) {
      const front = r.chance(0.4);
      const x = r.int(2, W - 3);
      const y = (front ? st.frontTop[x - st.frontX0] : st.shelfTop[x - st.shelfX0]) + r.int(0, Math.round(H * 0.04));
      st.sparks.push({ x, y, front, f: r.range(0.7, 2), ph: r.range(0, 6) });
    }

    const OUT = '#172c5c';
    const pa = PENG.map((rows) => P.outline(P.spr(rows, PK), OUT));
    st.pengR = pa;
    st.pengL = pa.map((c) => P.flip(c));
    st.slideR = P.outline(P.spr(SLIDE, PK), OUT);
    st.slideL = P.flip(st.slideR);
    st.miniR = P.spr(MINI, PK);
    st.miniL = P.flip(st.miniR);
    st.fluke = P.spr(FLUKE, { k: '#070f2c', n: '#58dcc0' });
    st.fin = P.spr(FIN, { k: '#070f2c', n: '#58dcc0' });

    // --- la neige : un rideau lointain, des flocons proches. Le vent (st.wind) les couche.
    const flake = (big) => (p) => {
      if (st.wind > 30 && r.chance(0.5)) { p.x = -3; p.y = r.range(-H * 0.1, H * 0.95); } else { p.x = r.range(-W * 0.35, W * 1.02); p.y = -3; }
      p.k = r.range(0.6, 1.3);
      p.vy = big ? r.range(11, 22) : r.range(5, 10);
      p.life = 90;
      p.c = r.pick(big ? ['#f4fcff', '#f4fcff', '#c8ecf8'] : ['#c8ecf8', '#9fc9e8', '#6f9fd0']);
      p.s = big && r.chance(0.28) ? 2 : 1;
      p.ph = r.range(0, 6);
    };
    const drift = (p, dt, S2) => {
      p.vx = st.wind * p.k + Math.sin(S2.t * 1.5 + p.ph) * 3;
      if (p.y > S2.H + 4 || p.x > S2.W + 8) p.life = 0;
    };
    const nB = Math.round((W * H) / 900);
    const nF = Math.round((W * H) / 800);
    st.rateB = (nB * 7.5) / H; // débit qui entretient ce nombre de flocons par temps calme
    st.rateF = (nF * 16.5) / H;
    st.snowB = S.emitter({ max: nB * 3, rate: st.rateB, spawn: flake(false), tick: drift });
    st.snowF = S.emitter({
      max: nF * 4, rate: st.rateF, spawn: flake(true), tick: drift,
      draw: (g, p, x, y) => {
        g.fillStyle = p.c;
        if (st.wind > 32) g.fillRect(x - 2, y, 3 + p.s, 1); // dans la bourrasque : des traits
        else if (p.s > 1) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); } else g.fillRect(x, y, 1, 1);
      },
    });
    st.snowB.add(nB, (p) => { p.x = r.range(0, W); p.y = r.range(0, H); });
    st.snowF.add(nF, (p) => { p.x = r.range(0, W); p.y = r.range(0, H); });
    // le souffle tiède qui s'échappe de l'igloo
    st.steam = S.emitter({
      max: 12, rate: 2.4, warm: 3,
      spawn: (p) => { p.x = st.igloo.tx; p.y = st.igloo.ty; p.vx = r.range(0.5, 2.5); p.vy = r.range(-5, -3); p.life = r.range(1.6, 2.6); p.max = p.life; },
      tick: (p, dt) => { p.vx += dt * (1.5 + st.wind * 0.25); },
      draw: (g, p, x, y) => { const k = 1 - p.life / p.max; g.fillStyle = k < 0.5 ? '#c8ecf8' : '#5a8fc4'; g.fillRect(x, y, k > 0.3 ? 2 : 1, 1); },
    });
    return st;
  },

  pulse(S, st, kind) {
    if (kind === 'column') { st.flare = Math.max(st.flare, 1); st.shootN += 1; } // une colonne se brise : l'aurore s'embrase
    else if (kind === 'last') st.gust = 1; // dernier tour : bourrasque
    else if (kind === 'double') { st.red = 1; st.avalN = 46; } // points doublés : avalanche
    else if (kind === 'best') { st.flare = Math.max(st.flare, 0.8); st.shootN += 4; }
    else if (kind === 'round') st.shootN += 2;
    else if (kind === 'over') { st.flare = Math.max(st.flare, 0.9); st.shootN += 3; }
    else if (kind === 'win') { st.flare = 1.4; st.shootN += 8; st.hop = 3.2; }
  },

  frame(g, S, st) {
    const { W, H, t, dt } = S;
    const hz = st.hz;
    const bl = P.clamp(S.p.blizzard || 0);
    const gain = 0.84 + 0.36 * (S.p.aurora == null ? 0.6 : P.clamp(S.p.aurora));
    st.clock += dt * (1 + st.flare * 1.6);
    st.wind = 5 + bl * 26 + st.gust * 80;

    // --- ciel et aurore
    st.buf.set(st.sky);
    for (const c of st.cur) curtain(S, st, c, gain);
    st.bandG.putImageData(st.img, 0, 0);
    g.drawImage(st.band, 0, 0);
    for (const s of st.twinkles) {
      const v = Math.sin(t * s.f + s.ph);
      if (v < 0.4) continue;
      g.fillStyle = s.c;
      g.fillRect(s.x, s.y, 1, 1);
      if (s.big && v > 0.85) { g.fillRect(s.x - 1, s.y, 3, 1); g.fillRect(s.x, s.y - 1, 1, 3); }
    }
    // étoiles filantes
    st.nextShoot -= dt;
    if (st.nextShoot <= 0) { st.shootN++; st.nextShoot = 9 + Math.random() * 14; }
    while (st.shootN > 0 && st.shoots.length < 12) {
      st.shootN--;
      st.shoots.push({ x: W * (0.12 + Math.random() * 0.76), y: H * Math.random() * 0.26, vx: (Math.random() < 0.5 ? -1 : 1) * (70 + Math.random() * 60), vy: 28 + Math.random() * 30, life: 0.7 + Math.random() * 0.4, wait: Math.random() * 0.9 });
    }
    for (let i = st.shoots.length - 1; i >= 0; i--) {
      const s = st.shoots[i];
      if (s.wait > 0) { s.wait -= dt; continue; }
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      for (let k = 0; k < 10; k++) {
        g.fillStyle = k < 2 ? '#ffffff' : k < 5 ? '#a4f4ff' : '#4a80d6';
        g.fillRect(Math.round(s.x - (s.vx * k) / 60), Math.round(s.y - (s.vy * k) / 60), 1, 1);
      }
      if (s.life <= 0) st.shoots.splice(i, 1);
    }

    // --- montagnes, avalanche
    S.blit(g, st.far);
    S.blit(g, st.mid);
    if (st.avalN > 0) {
      for (let i = 0; i < st.avalN; i++) st.aval.push({ x: st.peak.x + (Math.random() - 0.5) * 6, y: st.peak.y + Math.random() * 4, vx: (Math.random() - 0.5) * 30, vy: 4 + Math.random() * 10, life: 1.4 + Math.random() * 1.4, s: Math.random() < 0.4 ? 2 : 1 });
      st.avalN = 0;
    }
    if (st.aval.length) {
      const [ax, ay] = S.par(0.2);
      for (let i = st.aval.length - 1; i >= 0; i--) {
        const p = st.aval[i];
        p.vy += 34 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
        if (p.life <= 0 || p.y > hz + 2) { st.aval.splice(i, 1); continue; }
        g.fillStyle = p.s > 1 ? '#f4fcff' : '#c8ecf8';
        g.fillRect(S.snap(p.x) + ax, S.snap(p.y) + ay, p.s, p.s);
      }
    }

    // --- la mer et ses reflets
    S.blit(g, st.sea);
    const [sx, sy] = S.par(0.3);
    for (const q of st.glints) {
      const v = Math.sin(t * q.sp + q.ph) + st.flare * 0.7;
      if (v < 0.25) continue;
      const w = v > 0.8 ? q.w + 2 : q.w;
      g.fillStyle = q.c;
      g.fillRect(q.x + sx - (w >> 1), q.y + sy, w, 1);
    }
    S.scroll(g, st.floesFar, t * 0.9, hz + 2, 0.33);
    const bergs = (list) => {
      for (const b of list) {
        b.x -= b.v * dt;
        if (b.x < -b.img.width - 6) b.x = W + 6 + Math.random() * 30;
        const [px, py] = S.par(b.depth);
        g.drawImage(b.img, S.snap(b.x) + px, b.y - b.h + Math.round(Math.sin(t * 0.7 + b.ph) * 0.9) + py);
      }
    };
    bergs(st.bergsFar);

    // --- la rive : igloo, lumière qui vacille, petits manchots
    S.blit(g, st.coast);
    const [cx, cy] = S.par(0.34);
    const ig = st.igloo;
    const fl = Math.sin(t * 9) + Math.sin(t * 13.7);
    g.fillStyle = fl > -0.5 ? '#ffc35a' : '#ff8f3d';
    g.fillRect(ig.dx + cx, ig.dy + cy, ig.dw, ig.dh);
    g.fillStyle = '#ffe9a8';
    g.fillRect(ig.dx + cx + (ig.dw > 2 ? 1 : 0), ig.dy + cy + (fl > 0.6 ? 0 : 1), Math.max(1, ig.dw - 2), Math.max(1, ig.dh - 1));
    for (let i = 0; i < 4; i++) { // reflet chaud sur l'eau
      if (Math.sin(t * 5 + i * 2.1) < -0.2) continue;
      g.fillStyle = i % 2 ? '#ff8f3d' : '#ffc35a';
      g.fillRect(ig.mx + cx - 2 + ((i * 3) % 4), hz + 3 + i * 2 + cy, 3 - (i >> 1), 1);
    }
    st.steam.step(dt);
    st.steam.draw(g, 0.34);
    for (const m of st.minis) {
      m.tm -= dt;
      if (m.tm <= 0) { m.dir = Math.random() < 0.3 ? 0 : Math.random() < 0.5 ? -1 : 1; m.tm = 2 + Math.random() * 5; }
      m.x += m.dir * m.v * dt;
      if (m.x < m.lo) { m.x = m.lo; m.dir = 1; }
      if (m.x > m.hi) { m.x = m.hi; m.dir = -1; }
      const hop = m.dir && Math.floor(t * 5 + m.ph) % 2 ? 1 : 0;
      g.drawImage(m.dir < 0 ? st.miniL : st.miniR, S.snap(m.x) + cx - 1, st.coastTop - 4 - hop + cy);
    }

    // --- baleine ou orque de passage
    st.nextBeast -= dt;
    if (!st.beast && st.nextBeast <= 0) {
      st.beastKind ^= 1;
      st.beast = st.beastKind
        ? { kind: 1, x: Math.round(W * (0.16 + Math.random() * 0.18)), y: hz + Math.round(H * 0.075), t: 0, dur: 5.5 }
        : { kind: 0, x: W * (0.03 + Math.random() * 0.1), y: hz + Math.round(H * 0.05), t: 0, dur: 7 };
    }
    const bs = st.beast;
    if (bs) {
      const [wx, wy] = S.par(0.38);
      const k = bs.t / bs.dur;
      const wl = bs.y + wy;
      let fx = 0;
      if (bs.kind) {
        // la queue se dresse, s'attarde, replonge
        const img = st.fluke;
        const up = k < 0.2 ? k / 0.2 : k < 0.6 ? 1 : k < 0.85 ? 1 - (k - 0.6) / 0.25 : 0;
        const vis = Math.round(img.height * up);
        fx = bs.x + wx;
        if (vis > 0) g.drawImage(img, 0, 0, img.width, vis, fx - (img.width >> 1), wl - vis, img.width, vis);
        for (let i = -4; i <= 4; i++) {
          if (P.hash(i, Math.floor(t * 8), 3) < 0.45) continue;
          g.fillStyle = i % 2 ? '#f4fcff' : '#8fd0ea';
          g.fillRect(fx + i * 2, wl + (i & 1), 2, 1);
        }
        if (((k > 0.02 && k < 0.2) || (k > 0.6 && k < 0.82)) && Math.random() < dt * 16) st.drops.push({ x: fx + (Math.random() - 0.5) * 12, y: wl, vx: (Math.random() - 0.5) * 22, vy: -14 - Math.random() * 16, life: 1 });
      } else {
        // l'aileron fend l'eau
        const img = st.fin;
        const up = k < 0.15 ? k / 0.15 : k < 0.8 ? 1 : 1 - (k - 0.8) / 0.2;
        const vis = Math.round(img.height * up);
        bs.x += H * 0.05 * dt;
        fx = S.snap(bs.x) + wx;
        if (vis > 0) {
          g.drawImage(img, 0, 0, img.width, vis, fx, wl - vis, img.width, vis);
          g.fillStyle = '#f4fcff';
          g.fillRect(fx - 1, wl, img.width + 2, 1);
          g.fillStyle = '#c8ecf8';
          for (let i = 1; i <= 4; i++) if (P.hash(i, Math.floor(t * 6), 7) > 0.35) g.fillRect(fx - i * 3 - 1, wl + (i & 1), 2, 1);
        }
      }
      bs.t += dt;
      if (bs.t >= bs.dur) { st.beast = null; st.nextBeast = 8 + Math.random() * 10; }
    }
    for (let i = st.drops.length - 1; i >= 0; i--) {
      const p = st.drops[i];
      p.vy += 60 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (p.life <= 0) { st.drops.splice(i, 1); continue; }
      g.fillStyle = '#c8ecf8';
      g.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
    }

    S.scroll(g, st.floesNear, t * 2.1, hz + H * 0.105, 0.5);
    bergs(st.bergsNear);
    st.snowB.rate = st.rateB * (1 + bl * 2 + st.gust * 4);
    st.snowB.step(dt);
    st.snowB.draw(g, 0.4);

    // --- la banquise proche et ses manchots
    S.blit(g, st.shelf);
    const [qx, qy] = S.par(0.72);
    for (const p of st.pengs) {
      p.tm -= dt;
      if (p.tm <= 0) {
        const k = Math.random();
        if (p.mode === 'slide') { p.mode = 'walk'; p.tm = 3 + Math.random() * 5; }
        else if (k < 0.2) { p.mode = 'slide'; p.tm = 1.2 + Math.random() * 1.6; }
        else if (k < 0.45) { p.mode = 'idle'; p.tm = 1.5 + Math.random() * 3; }
        else { p.mode = 'walk'; p.tm = 3 + Math.random() * 6; if (Math.random() < 0.4) p.dir = -p.dir; }
      }
      p.x += p.dir * (p.mode === 'slide' ? p.v * 5 : p.mode === 'walk' ? p.v : 0) * dt;
      if (p.x < 5) { p.x = 5; p.dir = 1; }
      if (p.x > W - 5) { p.x = W - 5; p.dir = -1; }
      const xi = Math.round(p.x);
      const gy = st.shelfTop[Math.max(0, Math.min(st.shelfTop.length - 1, xi - st.shelfX0))];
      let img;
      if (p.mode === 'slide') img = p.dir > 0 ? st.slideR : st.slideL;
      else img = (p.dir > 0 ? st.pengR : st.pengL)[p.mode === 'walk' ? Math.floor(t * 5 + p.ph) % 2 : 0];
      const lift = st.hop > 0 ? Math.round(Math.abs(Math.sin(t * 9 + p.ph)) * 4) : 0;
      g.drawImage(img, xi - (img.width >> 1) + qx, gy - img.height + 2 - lift + qy);
    }

    st.snowF.rate = st.rateF * (1 + bl * 2.5 + st.gust * 6);
    st.snowF.step(dt);
    st.snowF.draw(g, 1);
    S.blit(g, st.front);
    const [fx0, fy0] = S.par(1.25);
    for (const s of st.sparks) { // la neige scintille
      const v = Math.sin(t * s.f + s.ph);
      if (v < 0.86) continue;
      const x = s.x + (s.front ? fx0 : qx);
      const y = s.y + (s.front ? fy0 : qy);
      if (v > 0.95) { g.fillStyle = '#a4f4ff'; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
      g.fillStyle = '#ffffff';
      g.fillRect(x, y, 1, 1);
    }

    // --- voiles : brume du blizzard, embrasement vert, lueur rouge de l'avalanche
    const haze = Math.min(0.3, bl * 0.1 + st.gust * 0.16);
    if (haze > 0.01) { g.globalAlpha = haze; g.fillStyle = '#cfeaf5'; g.fillRect(0, 0, W, H); }
    if (st.flare > 0.02) { g.globalAlpha = Math.min(0.22, st.flare * 0.14); g.fillStyle = '#62f0a4'; g.fillRect(0, 0, W, H); }
    if (st.red > 0.02) { g.globalAlpha = st.red * 0.3; g.fillStyle = '#e23b4e'; g.fillRect(0, 0, W, H); }
    g.globalAlpha = 1;
    st.flare = Math.max(0, st.flare - dt * 0.4);
    st.gust = Math.max(0, st.gust - dt * 0.22);
    st.red = Math.max(0, st.red - dt * 1.4);
    st.hop = Math.max(0, st.hop - dt);
  },
};
