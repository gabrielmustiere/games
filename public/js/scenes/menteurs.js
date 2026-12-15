/* Décor des DÉS MENTEURS : une auberge dans les Andes, à l'heure dorée.
   Cordillère enneigée en trois plans, mer de nuages sous les pics, cultures en terrasses, village aux toits de
   tuiles et auberge aux fenêtres chaudes, guirlandes de fanions, lamas parés de pompons, condor qui plane en
   grands cercles (le héros), murets de pierre sèche, cactus-cierges et touffes d'ichu au premier plan.
   Paramètre : dusk (0..1) — le soir tombe à mesure que les dés quittent la table.
   Événements : roll (gobelets secoués : un souffle de vent), bid (hirondelles), dudo (envol d'oiseaux, bourrasque,
   le condor pique), pile (le soleil flamboie), reveal (l'auberge s'illumine), lose (lamas effrayés, ciel rougi),
   gain (éclat doré), elim (panache de fumée), win (feux d'artifice de la fête), over (envol). */
import * as P from '../pix.js';

const SKY = [[0, '#231d48'], [0.2, '#3e3270'], [0.4, '#7a4a82'], [0.56, '#c2606e'], [0.7, '#ec8a58'], [0.84, '#ffbf6e'], [1, '#ffe3a2']];
const C = {
  far2: '#9c88b8', far2L: '#c4a8c8', far: '#7c6aa0', farL: '#b08cb4', farD: '#5c4c84',
  snow: '#fff0e0', snowS: '#c4b0d6', snowG: '#ffd8b4',
  mid: '#54467a', midL: '#8c6c96', midD: '#3a3062',
  cloud: ['#b68aa8', '#f2c4b0', '#fff0dc'],
  adobe: '#ead6b4', adobeD: '#bfa27e', adobeL: '#fff4e0',
  tile: '#c0503a', tileD: '#82302a', tileL: '#e88058',
  wood: '#5a341c', woodD: '#3a2010', blue: '#2a6a8c',
  lit: '#ffc858', litHi: '#fff2b0', win: '#3a2630',
  puna: '#9c8a46', punaL: '#c8b060', punaD: '#6e5e30',
  dirt: '#4a3424', dirtL: '#6e4c30',
  red: '#d02c3c', yel: '#f8c838', tur: '#2ab0a8', wht: '#f4f0e0', pink: '#e85a8a',
  ink: '#1e1418',
};
const FLAGS = [C.red, C.yel, C.tur, C.wht, C.pink];

// ---------------------------------------------------------------------------
// Sprites
// ---------------------------------------------------------------------------
// lama paré : pompons aux oreilles, couverture tissée et frange sur le dos (regarde à droite)
const LLAMA_TOP = [
  '..........a.c...',
  '..........w.w...',
  '..........hhhh..',
  '..........wwkwn.',
  '..........wwww..',
  '..........hw....',
  '..........ww....',
  '..........ww....',
  '..hhhhhhhhww....',
  '.wwRRYYTTRRww...',
  'swwRRYYTTRRww...',
  '.wwabcabcabws...',
  '..wwwwwwwwwws...',
];
const LLAMA_LEGS = [
  ['..ws......ws....', '..s.s.....s.s...', '..s.s.....s.s...', '..d.d.....d.d...'],
  ['..ws......ws....', '...ss......ss...', '..s..s....s..s..', '.d...d...d...d..'],
];
const LLAMA_COLS = [
  { w: '#f0e2c4', h: '#fffaf0', s: '#c0a47c' },
  { w: '#a8703e', h: '#cc955c', s: '#744624' },
  { w: '#4a4048', h: '#6e6270', s: '#2e2830' },
];
const BIRD = [['k...k', '.k.k.', '..k..'], ['.....', 'kk.kk', '..k..'], ['..k..', '.k.k.', 'k...k']];

function llamaFrames(col) {
  const map = { ...col, k: '#1a1010', n: '#6a4a3a', d: '#3a2418', R: C.red, Y: C.yel, T: C.tur, a: '#e8405a', b: C.tur, c: C.yel };
  return LLAMA_LEGS.map((legs) => {
    const right = P.outline(P.spr([...LLAMA_TOP, ...legs], map), '#2a1a14');
    return [right, P.flip(right)];
  });
}

// condor des Andes, ailes déployées (regarde à droite). lift : -1.4 ailes hautes, 0 plané, 1 ailes basses
function condor(span, lift) {
  const half = Math.max(4, Math.floor(span / 2));
  const w = half * 2 + 9;
  const h = 18;
  const [c, g] = P.mk(w, h);
  const cx = Math.floor(w / 2);
  const cy = 8;
  const small = half < 8;
  for (const s of [-1, 1]) {
    let tipY = cy;
    for (let i = 1; i <= half; i++) {
      const f = i / half;
      const y = cy + Math.round(lift * f * f * 4 - f * 1.2);
      const th = small ? 1 + (f < 0.6 ? 1 : 0) : f < 0.35 ? 4 : f < 0.8 ? 3 : 2;
      P.rect(g, cx + s * i, y, 1, th, '#17121a');
      if (!small) {
        P.px(g, cx + s * i, y, '#2e2632'); // bord d'attaque
        if (f > 0.18 && f < 0.68) P.px(g, cx + s * i, y + th - 1, '#d8d2e2'); // rémiges argentées
        if (s < 0 && f < 0.85 && i % 2) P.px(g, cx + s * i, y, '#e8a868'); // le couchant sur l'aile
      }
      tipY = y;
    }
    // rémiges primaires écartées comme des doigts
    const tx = cx + s * half;
    if (small) P.px(g, tx + s, tipY - 1, '#17121a');
    else {
      P.line(g, tx, tipY, tx + s * 3, tipY - 2, '#17121a');
      P.line(g, tx, tipY + 1, tx + s * 4, tipY + 1, '#17121a');
      P.line(g, tx, tipY + 1, tx + s * 3, tipY + 3, '#17121a');
    }
  }
  if (small) {
    P.rect(g, cx - 1, cy, 3, 2, '#17121a');
    P.px(g, cx + 2, cy, '#f4f0f4');
  } else {
    P.ellipse(g, cx, cy + 1, 4, 2, '#17121a');
    P.rect(g, cx - 6, cy + 1, 3, 2, '#17121a'); // queue
    P.px(g, cx - 7, cy + 2, '#17121a');
    P.rect(g, cx + 2, cy, 2, 2, '#f4f0f4'); // collerette blanche
    P.rect(g, cx + 4, cy, 2, 1, '#c88070'); // tête nue, rosée
    P.px(g, cx + 4, cy - 1, '#a86058'); // caroncule
    P.px(g, cx + 6, cy + 1, '#e8d8b0'); // bec
  }
  return c;
}

// ---------------------------------------------------------------------------
// Éléments de paysage
// ---------------------------------------------------------------------------
function house(g, r, x, base, w, h, o = {}) {
  x = Math.round(x); base = Math.round(base); w = Math.round(w); h = Math.round(h);
  const top = base - h;
  const out = { windows: [], chimney: null, roof: [x + w / 2, top - 2] };
  P.rect(g, x, top, w, h, C.adobe);
  for (let i = 0; i < (w * h) / 9; i++) P.px(g, x + r.int(0, w - 1), top + r.int(0, h - 1), r() < 0.7 ? C.adobeD : C.adobeL);
  const sh = Math.max(1, Math.round(w * 0.16));
  P.rect(g, x + w - sh, top, sh, h, C.adobeD); // côté à l'ombre (le soleil est à gauche)
  P.rect(g, x, top, 1, h, C.adobeL);
  P.rect(g, x, base - 1, w, 1, '#8a7058');
  // toit de tuiles canal, en débord
  const rh = Math.max(2, Math.round(h * 0.42));
  for (let i = 0; i < rh; i++) {
    const inset = Math.round(((rh - 1 - i) / Math.max(1, rh - 1)) * 2);
    const x0 = x - 2 + inset;
    const x1 = x + w + 2 - inset;
    const y = top - rh + i;
    for (let xx = x0; xx < x1; xx++) {
      let col = (xx - x0) % 2 ? C.tileD : C.tile;
      if (i % 2 && (xx - x0) % 2 === 0) col = C.tileL;
      if (xx - x0 < 2 && i % 2 === 0) col = C.tileL;
      P.px(g, xx, y, col);
    }
    if (i === 0) P.rect(g, x0, y, x1 - x0, 1, C.tileL);
  }
  P.rect(g, x - 2, top, w + 4, 1, C.tileD);
  P.rect(g, x, top + 1, w, 1, C.adobeD); // ombre de l'avant-toit
  // fenêtres et porte
  const floors = o.floors || 1;
  const fh = Math.floor((h - 2) / floors);
  const ww = w >= 16 ? 2 : 1;
  for (let f = 0; f < floors; f++) {
    const wy = top + 3 + f * fh;
    for (let wx = x + 2; wx + ww <= x + w - 2; wx += ww + Math.max(2, Math.round(w / 5))) {
      if (f === floors - 1 && Math.abs(wx + ww / 2 - (x + w / 2)) < 3) continue; // la porte
      const lit = r() < (o.lit ?? 0.4);
      const wh = Math.max(1, Math.min(3, fh - 3));
      P.rect(g, wx - 1, wy - 1, ww + 2, wh + 2, o.shutter || C.blue);
      P.rect(g, wx, wy, ww, wh, lit ? C.lit : C.win);
      if (lit) { P.px(g, wx, wy, C.litHi); out.windows.push({ x: wx, y: wy, w: ww, h: wh }); }
    }
  }
  const dw = w >= 14 ? 3 : 2;
  const dh = Math.max(2, Math.min(fh - 1, Math.round(h * 0.45)));
  const dx = x + Math.round(w / 2 - dw / 2);
  if (o.open) {
    P.rect(g, dx, base - dh, dw, dh, C.lit);
    P.rect(g, dx, base - dh, 1, dh, C.woodD);
    out.windows.push({ x: dx + 1, y: base - dh, w: dw - 1, h: dh });
  } else {
    P.rect(g, dx, base - dh, dw, dh, o.door || C.wood);
    P.px(g, dx + dw - 1, base - Math.ceil(dh / 2), C.yel);
  }
  if (o.chimney) {
    const cx = x + Math.round(w * 0.72);
    const ch = Math.max(3, Math.round(rh * 1.1));
    P.rect(g, cx, top - rh - ch + 2, 3, ch, '#8a7a68');
    P.rect(g, cx, top - rh - ch + 2, 1, ch, '#b4a48a');
    P.rect(g, cx - 1, top - rh - ch + 1, 5, 1, '#5a4a3e');
    out.chimney = [cx + 1, top - rh - ch];
  }
  out.roof = [x + w / 2, top - rh];
  return out;
}

// l'auberge : deux étages, balcon de bois, enseigne au dé, porte ouverte sur la salle
function auberge(g, r, x, base, w, h) {
  const out = house(g, r, x, base, w, h, { floors: 2, lit: 0.9, open: true, chimney: true, shutter: '#2a7a8c' });
  x = Math.round(x); base = Math.round(base);
  const top = base - Math.round(h);
  const by = top + Math.round(h / 2) + 1;
  P.rect(g, x - 1, by, Math.round(w) + 2, 1, C.wood);
  for (let xx = x - 1; xx < x + w + 1; xx += 2) P.px(g, xx, by + 1, C.woodD);
  P.rect(g, x - 1, by + 2, Math.round(w) + 2, 1, C.woodD);
  // enseigne : une planche suspendue, un dé dessus
  const sx = x + Math.round(w * 0.12);
  const sy = by + 4;
  P.rect(g, sx, sy - 2, 1, 2, C.woodD);
  P.rect(g, sx - 2, sy, 6, 5, C.wood);
  P.rect(g, sx - 2, sy, 6, 1, '#8a5a30');
  P.rect(g, sx - 1, sy + 1, 4, 3, C.wht);
  P.px(g, sx - 1, sy + 1, C.ink); P.px(g, sx + 2, sy + 3, C.ink); P.px(g, sx, sy + 2, C.red);
  if (w >= 30) {
    const tx = x + Math.round(w / 2);
    P.rect(g, tx - 9, top - 9, 19, 7, C.woodD);
    P.rect(g, tx - 8, top - 8, 17, 5, C.wood);
    P.text(g, 'DUDO', tx + 1, top - 7, C.yel, { align: 'center' });
  }
  return out;
}

function belltower(g, x, base, w, h) {
  x = Math.round(x); base = Math.round(base); w = Math.max(3, Math.round(w)); h = Math.round(h);
  P.rect(g, x, base - h, w, h, C.adobeL);
  P.rect(g, x + w - 1, base - h, 1, h, C.adobeD);
  const ay = base - h + 2;
  P.rect(g, x + 1, ay, w - 2, Math.max(2, Math.round(w * 0.8)), '#4a3040');
  P.px(g, x + Math.floor(w / 2), ay + 1, C.yel);
  const rh = Math.max(2, Math.round(w * 0.7));
  for (let i = 0; i < rh; i++) {
    const hw = Math.round(((i + 1) / rh) * (w / 2 + 1));
    P.rect(g, x + Math.floor(w / 2) - hw, base - h - rh + i, hw * 2 + (w % 2), 1, i % 2 ? C.tileD : C.tile);
  }
  P.rect(g, x + Math.floor(w / 2), base - h - rh - 3, 1, 3, C.wood);
  P.rect(g, x + Math.floor(w / 2) - 1, base - h - rh - 2, 3, 1, C.wood);
  return [x + w / 2, base - h - rh];
}

function tree(g, x, base, h, seed) {
  const r = P.rng(seed);
  P.rect(g, x, base - Math.round(h * 0.5), 1, Math.round(h * 0.5), '#4a3020');
  for (let i = 0; i < 5; i++) {
    const cy = base - h * r.range(0.45, 0.95);
    P.ellipse(g, x + r.int(-2, 2), cy, Math.max(1, Math.round(h * 0.18)), Math.max(1, Math.round(h * 0.16)), i < 3 ? '#3e5a34' : '#56764a');
  }
  P.px(g, x - 1, base - Math.round(h * 0.9), '#88a060');
}

// cactus-cierge : plusieurs colonnes côtelées, épines claires, une fleur
function cierge(g, x, base, h, seed) {
  const r = P.rng(seed);
  const cols = [[0, 1], [-5, r.range(0.55, 0.75)], [5, r.range(0.45, 0.65)], [-9, r.range(0.25, 0.4)]];
  let flower = null;
  for (const [dx, k] of cols) {
    const ch = Math.round(h * k);
    if (ch < 4) continue;
    const cx = x + dx;
    for (let y = base - ch; y < base; y++) {
      const tip = y === base - ch;
      P.rect(g, cx + (tip ? 1 : 0), y, tip ? 2 : 4, 1, '#5e8a3e');
      if (!tip) {
        P.px(g, cx, y, '#8ab05a');
        P.px(g, cx + 2, y, '#4a7432');
        P.px(g, cx + 3, y, '#33522a');
        if ((y + dx) % 3 === 0) { P.px(g, cx - 1, y, '#f0e8c0'); P.px(g, cx + 4, y, '#d8d0a8'); }
      }
    }
    if (!flower) flower = [cx + 1, base - ch - 1];
  }
  if (flower) {
    P.rect(g, flower[0] - 1, flower[1], 4, 1, '#f06a9a');
    P.rect(g, flower[0], flower[1] - 1, 2, 1, '#ffd0e0');
  }
}

// muret de pierre sèche (pirca)
function muret(g, r, x0, x1, base, h) {
  P.rect(g, x0, base - h, x1 - x0, h, '#3a2e26');
  for (let y = base - h; y < base; y += 3) {
    let x = x0 - r.int(0, 3);
    while (x < x1) {
      const w = r.int(3, 6);
      const col = r.pick(['#8a7a68', '#9c8a70', '#7a6a5a', '#a89474', '#6e6458']);
      P.rect(g, x, y, w - 1, 2, col);
      P.rect(g, x, y, w - 1, 1, P.shade(col, 0.22));
      P.px(g, x + w - 2, y + 1, P.shade(col, -0.35));
      x += w;
    }
  }
}

// touffe d'ichu, l'herbe dorée de l'altiplano
function ichu(g, r, x, base, h, lean) {
  const n = Math.max(6, Math.round(h * 1.4));
  for (let i = 0; i < n; i++) {
    const hh = h * r.range(0.5, 1);
    const sx = x + r.range(-h * 0.3, h * 0.3);
    const tip = sx + (sx - x) * 0.7 + lean * hh * r.range(0.4, 0.9);
    P.line(g, sx, base, tip, base - hh, r.pick(['#c8a050', '#e2c072', '#a8843c', '#7a5c2a', '#5a4220']));
  }
}

export default {
  focus: [0.5, 0.42],

  init(S) {
    const { W, H } = S;
    const r = S.rand;
    const st = { birds: [], fw: [], sparks: [], gust: 0, flare: 0, glow: 0, flash: 0, dark: 0, hop: 0, dive: 0, fwLeft: 0, fwT: 0 };
    const sunR = Math.max(4, Math.round(Math.min(W * 0.05, H * 0.065)));
    st.sun = { x: Math.round(W * 0.2), y: Math.round(H * (W / H < 0.75 ? 0.21 : 0.29)), r: sunR };
    const hz = Math.round(H * 0.62);

    st.sky = S.layer(0, (g, b) => {
      P.vgrad(g, b.x0, b.y0, b.w, hz - b.y0, SKY);
      P.rect(g, b.x0, hz, b.w, b.y1 - hz, '#ffe3a2');
    });
    st.stars = S.layer(0.02, (g, b) => P.stars(g, b.x0, b.y0, b.w, H * 0.3, Math.round((W * H) / 300), 9, ['#fff0dc', '#c4b0d6', '#ffd8b4']));
    st.sunL = S.layer(0.03, (g) => {
      const { x, y, r: R } = st.sun;
      P.veil(g, x - R * 3, y - R * 3, R * 6, R * 6, '#f8b478', (px, py) => {
        const d = Math.hypot(px - x, py - y) / (R * 3);
        return d < 1 ? (1 - d) * (1 - d) * 0.6 : 0;
      });
      P.veil(g, x - R * 2, y - R * 2, R * 4, R * 4, '#ffe3a2', (px, py) => {
        const d = Math.hypot(px - x, py - y) / (R * 2);
        return d < 1 ? (1 - d) * 0.7 : 0;
      });
      const cols = ['#fff8e0', '#ffeab0', '#ffd27a', '#f8a85a'];
      P.paint(g, x - R - 1, y - R - 1, R * 2 + 3, R * 2 + 3, (px, py) => {
        const dx = px - x;
        const dy = py - y;
        if (dx * dx + dy * dy > R * R + R) return null;
        const f = P.clamp((dy + R) / (2 * R), 0, 0.999) * (cols.length - 1);
        const i = Math.floor(f);
        return f - i > P.bayer(px, py) ? cols[i + 1] : cols[i];
      });
    });
    // la cordillère : un plan lointain pâle, puis les grands sommets enneigés rosis par le couchant
    st.far2 = S.layer(0.05, (g, b) => {
      P.ridge(g, { x0: b.x0, x1: b.x1, base: H * 0.47, amp: H * 0.2, seed: 3, freq: 0.012, oct: 3, peak: 1.2, bottom: hz, color: C.far2, light: C.far2L, snow: { color: C.snowG, line: H * 0.36, max: 5, shade: C.snowS } });
    });
    st.far = S.layer(0.09, (g, b) => {
      P.ridge(g, { x0: b.x0, x1: b.x1, base: H * 0.54, amp: H * 0.3, seed: 7, freq: 0.0105, oct: 4, peak: 1.5, bottom: hz + 4, color: C.far, light: C.farL, dark: C.farD, depth: 8, snow: { color: C.snow, line: H * 0.4, max: Math.max(4, Math.round(H * 0.035)), shade: C.snowS } });
    });
    const cloudStrip = (seed, n, hh) => S.strip(Math.max(220, W), Math.max(8, Math.round(H * hh)), (g, w, h) => {
      const rr = P.rng(seed);
      for (let i = 0; i < n; i++) {
        const cw = rr.int(30, 84);
        P.cloud(g, rr.int(cw, w - cw), rr.int(Math.round(h * 0.4), h - 4), cw, rr.int(3, Math.max(4, Math.round(h * 0.45))), C.cloud, seed * 10 + i);
      }
    });
    st.clouds = [cloudStrip(5, 8, 0.13), cloudStrip(8, 6, 0.1)];
    // cirrus dorés, très haut dans le ciel
    st.cirrus = S.strip(Math.max(240, W), Math.max(10, Math.round(H * 0.16)), (g, w, h) => {
      const rr = P.rng(14);
      for (let i = 0; i < Math.max(8, w / 18); i++) {
        const y = rr.int(1, h - 2);
        const x = rr.int(0, w - 50);
        const len = rr.int(12, 46);
        const col = y < h * 0.45 ? '#9a5a8e' : rr.chance(0.5) ? '#e89a80' : '#d07a84';
        P.rect(g, x, y, len, 1, col);
        P.rect(g, x + rr.int(3, 8), y - 1, Math.round(len * 0.5), 1, y < h * 0.45 ? '#b8709a' : '#ffc89a');
      }
    });
    st.mid = S.layer(0.16, (g, b) => {
      P.ridge(g, { x0: b.x0, x1: b.x1, base: H * 0.61, amp: H * 0.16, seed: 11, freq: 0.017, oct: 4, peak: 0.6, bottom: b.y1, color: C.mid, light: C.midL, dark: C.midD, snow: { color: C.snowG, line: H * 0.47, max: 3, shade: C.snowS } });
    });
    // cultures en terrasses (andenes) sur les flancs de la vallée
    st.terr = S.layer(0.3, (g, b) => {
      // deux versants en V : hauts sur les côtés, la vallée au centre
      const ys = [];
      for (let x = b.x0; x < b.x1; x++) {
        const e = Math.min(1, Math.abs(x / W - 0.52) * 2.1);
        ys.push(Math.round(H * 0.72 - H * 0.2 * Math.pow(e, 1.3) * (0.75 + 0.5 * P.fbm1(x * 0.02, 19, 3))));
      }
      const top = Math.min(...ys);
      const step = Math.max(3, Math.round(H * 0.016));
      const crops = ['#6e8a42', '#7e9a48', '#94a650', '#b4a85a', '#8a9a4a', '#a8964c', '#c0a85c'];
      P.paint(g, b.x0, top, b.w, b.y1 - top, (x, y) => {
        const sy = ys[x - b.x0];
        if (y < sy) return null;
        const k = y + Math.round(Math.sin(x * 0.04 + 1.3) * 2.5 + (x / W - 0.52) * H * 0.05);
        const band = Math.floor(k / step);
        const rr = k - band * step;
        const slope = (ys[Math.min(ys.length - 1, x - b.x0 + 3)] ?? sy) - (ys[Math.max(0, x - b.x0 - 3)] ?? sy);
        if (y <= sy + 1) return y === sy ? '#c0b870' : '#5a6a3a';
        if (rr === step - 1) return '#4e4a3a';
        if (rr === step - 2) return slope > 0 ? '#6a6250' : '#b0a07e';
        let col = crops[Math.floor(P.hash(band, Math.floor((x + band * 9) / 17), 5) * crops.length)];
        if (slope > 0 && P.bayer(x, y) < 0.5) col = P.mix(col, '#3e4a40', 0.4);
        if (rr === 0 && P.bayer(x, y) < 0.5) col = P.mix(col, '#e8d898', 0.4);
        return col;
      });
      // brume dorée au fond de la vallée
      P.veil(g, b.x0, H * 0.6, b.w, Math.round(H * 0.1), '#e8b48a', (x, y) => 0.36 - (y - H * 0.6) / (H * 0.22));
    });

    // le village et son auberge, sur un éperon
    const u = P.clamp(Math.round(Math.min(W * 0.028, H * 0.04)), 4, 11);
    st.u = u;
    st.chimneys = [];
    st.roofs = [];
    st.lights = [];
    st.garlands = [];
    st.village = S.layer(0.45, (g, b) => {
      // l'éperon : un mamelon herbeux sous le village
      const ys = [];
      for (let x = b.x0; x < b.x1; x++) {
        const d = (x / W - 0.53) / 0.3;
        ys.push(Math.round(H * 0.8 - H * 0.1 * Math.exp(-d * d * 1.6) - H * 0.015 * P.fbm1(x * 0.05, 23, 3)));
      }
      const gy = (x) => ys[P.clamp(Math.round(x) - b.x0, 0, ys.length - 1)];
      for (let i = 0; i < ys.length; i++) {
        P.rect(g, b.x0 + i, ys[i], 1, b.y1 - ys[i], '#8a8446');
        P.px(g, b.x0 + i, ys[i], '#c0b06a');
        if (P.bayer(i, ys[i] + 1) < 0.6) P.px(g, b.x0 + i, ys[i] + 1, '#b0a060');
      }
      P.veil(g, b.x0, Math.min(...ys), b.w, b.y1 - Math.min(...ys), '#6e6a36', (x, y) => (y - Math.min(...ys)) / (H * 0.3));
      P.tufts(g, b.x0, b.x1, ys.map((y) => y + 4), ['#6e6a36', '#a89a56'], 31, 0.25, 2);
      const rr = P.rng(41);
      tree(g, Math.round(W * 0.31), gy(W * 0.31) + 2, u * 2.6, 2);
      tree(g, Math.round(W * 0.335), gy(W * 0.335) + 3, u * 2, 3);
      tree(g, Math.round(W * 0.77), gy(W * 0.77) + 2, u * 2.4, 4);
      st.roofs.push(belltower(g, W * 0.38, gy(W * 0.39) - u * 0.6, u * 1.3, u * 3.2));
      const put = (kind, fx, fw, fh, dy, opts) => {
        const x = W * fx;
        const base = gy(x + (u * fw) / 2) + Math.round(u * dy);
        const o = kind === 'auberge' ? auberge(g, rr, x, base, u * fw, u * fh) : house(g, rr, x, base, u * fw, u * fh, opts);
        st.lights.push(...o.windows);
        if (o.chimney) st.chimneys.push(o.chimney);
        st.roofs.push(o.roof);
        return { x, base, w: u * fw, h: u * fh, o };
      };
      put('house', 0.44, 2.4, 1.6, -0.7, { lit: 0.3, chimney: true });
      put('house', 0.66, 2.6, 1.7, -0.8, { lit: 0.5, door: C.blue });
      const inn = put('auberge', 0.505, 4.2, 2.8, 0.2);
      put('house', 0.385, 2.8, 1.8, 0.5, { lit: 0.45, door: C.blue });
      const h2 = put('house', 0.69, 2.4, 1.5, 0.5, { lit: 0.35, chimney: true });
      // place du village : mâts et guirlandes de fanions
      const poleX = Math.round(W * 0.615);
      const poleB = gy(poleX) + Math.round(u * 0.6);
      const poleT = poleB - Math.round(u * 3.2);
      P.rect(g, poleX, poleT, 1, poleB - poleT, C.wood);
      P.px(g, poleX, poleT - 1, C.yel);
      const innTop = inn.base - inn.h;
      st.garlands.push({ x1: inn.x + inn.w - 1, y1: innTop + 1, x2: poleX, y2: poleT + 1, sag: u * 0.9 });
      st.garlands.push({ x1: poleX, y1: poleT + 2, x2: h2.x + 1, y2: h2.base - h2.h + 1, sag: u * 0.7 });
      st.garlands.push({ x1: inn.x, y1: innTop + Math.round(inn.h * 0.5), x2: W * 0.4 + u * 2.8, y2: gy(W * 0.4) - u * 1.3, sag: u * 0.5 });
      // muret de la place
      muret(g, rr, Math.round(W * 0.36), Math.round(W * 0.72), gy(W * 0.5) + Math.round(u * 1.2) + 3, 3);
    });
    // les fenêtres éclairées, redessinées par-dessus le voile du soir, avec leur halo
    st.lightsL = S.layer(0.45, (g) => {
      for (const w of st.lights) {
        P.veil(g, w.x - 2, w.y - 2, w.w + 4, w.h + 4, '#ffb050', (x, y) => {
          const d = Math.max(Math.abs(x - (w.x + w.w / 2 - 0.5)) - w.w / 2, Math.abs(y - (w.y + w.h / 2 - 0.5)) - w.h / 2);
          return d <= 0 ? 0 : 0.55 - d * 0.22;
        });
        P.rect(g, w.x, w.y, w.w, w.h, C.lit);
        P.px(g, w.x, w.y, C.litHi);
      }
    });

    // l'alpage où paissent les lamas
    st.meadow = S.layer(0.62, (g, b) => {
      const ys = P.ridge(g, { x0: b.x0, x1: b.x1, base: H * 0.86, amp: H * 0.04, seed: 29, freq: 0.01, oct: 3, bottom: b.y1, color: C.puna, light: C.punaL });
      st.meadowY = (x) => ys[P.clamp(Math.round(x) - b.x0, 0, ys.length - 1)];
      P.tufts(g, b.x0, b.x1, ys.map((y) => y + 3), [C.punaD, C.punaL, '#b49a4c'], 33, 0.45, 3);
      const rr = P.rng(51);
      for (let i = 0; i < W / 6; i++) P.rect(g, rr.int(b.x0, b.x1), rr.int(Math.min(...ys) + 4, b.y1), rr.int(2, 5), 1, rr.chance(0.5) ? C.punaD : '#b49a4c');
      // le sentier qui descend du village
      let px = W * 0.56;
      for (let y = Math.round(H * 0.8); y < b.y1; y++) {
        px += Math.sin(y * 0.09) * 0.9 + 0.25;
        if (y > (st.meadowY(px) || 0)) P.rect(g, px, y, 2 + Math.round((y - H * 0.8) * 0.05), 1, '#b89a6a');
      }
      for (let i = 0; i < W / 22; i++) { const x = rr.int(b.x0, b.x1); ichu(g, rr, x, st.meadowY(x) + rr.int(3, 14), rr.range(3, 6), 0.2); }
      for (let i = 0; i < 6; i++) P.rock(g, rr.int(b.x0, b.x1), rr.int(H * 0.88, H * 0.93), rr.int(4, 8), rr.int(2, 4), ['#5a5048', '#8a7e6e', '#b0a48e'], 60 + i);
    });
    st.near = S.layer(0.9, (g, b) => {
      const ys = P.ridge(g, { x0: b.x0, x1: b.x1, base: H * 0.93, amp: H * 0.035, seed: 37, freq: 0.012, oct: 3, bottom: b.y1, color: C.dirt, light: C.dirtL });
      const gy = (x) => ys[P.clamp(Math.round(x) - b.x0, 0, ys.length - 1)];
      const rr = P.rng(61);
      const wh = Math.max(5, Math.round(H * 0.03));
      muret(g, rr, b.x0, Math.round(W * 0.3), gy(W * 0.15) + 1, wh);
      muret(g, rr, Math.round(W * 0.74), b.x1, gy(W * 0.85) + 1, wh);
      cierge(g, Math.round(W * 0.08), gy(W * 0.08) + 2, Math.max(14, Math.round(H * 0.2)), 3);
      cierge(g, Math.round(W * 0.92), gy(W * 0.92) + 2, Math.max(12, Math.round(H * 0.16)), 5);
      P.tufts(g, b.x0, b.x1, ys, ['#2e2018', C.dirtL, '#8a6a3a'], 7, 0.5, 4);
    });
    // premier plan : touffes d'ichu (trois images : deux pour le balancement, une pour la bourrasque)
    const fg = (lean) => S.layer(1.25, (g, b) => {
      const rr = P.rng(71);
      P.rect(g, b.x0, H - 2, b.w, b.y1 - H + 3, '#2a1c14');
      const n = Math.max(4, Math.round(W / 34));
      for (let i = 0; i <= n; i++) {
        const x = b.x0 + (i / n) * b.w + rr.range(-8, 8);
        const edge = Math.min(Math.abs(x) / W, Math.abs(W - x) / W);
        const h = H * (0.05 + (0.5 - edge) * 0.02) * rr.range(0.8, 1.3) * (edge < 0.2 ? 1.6 : 0.8);
        ichu(g, P.rng(80 + i), x, H + 1, Math.max(5, h), lean + rr.range(-0.1, 0.1));
      }
    });
    st.fg = [fg(0.15), fg(0.32), fg(0.9)];

    // créatures
    st.llamaF = LLAMA_COLS.map(llamaFrames);
    st.llamas = [0, 1, 2, 1, 0].map((k, i) => ({
      k, x: r.range(0, W), v: i % 2 ? 0 : r.range(2.5, 4.5), s: r.sign(), lane: i % 3, ph: r.range(0, 6), walk: i % 2 === 0,
    }));
    const span = P.clamp(Math.round(W * 0.085), 18, 44);
    st.condor = [condor(span, -0.3), condor(span, -1.4), condor(span, 1)].map((c) => [c, P.flip(c)]);
    st.condorFar = [condor(10, -0.3), condor(10, -1.2)].map((c) => [c, P.flip(c)]);
    st.bird = BIRD.map((f) => P.spr(f, { k: '#2a1a2a' }));
    st.smoke = S.emitter({
      max: 46, rate: 2.5, warm: 4,
      spawn: (p) => {
        const ch = st.chimneys.length ? r.pick(st.chimneys) : [W / 2, H / 2];
        p.x = ch[0] + r.range(-0.5, 0.5); p.y = ch[1]; p.vx = r.range(1, 2.5); p.vy = r.range(-5, -3); p.life = r.range(3, 5); p.max = p.life;
        p.c = r.pick(['#e8d8d0', '#d4c0c4', '#c0acb8']);
      },
      tick: (p, dt) => { p.vx += (0.6 + st.gust * 14) * dt; p.vy *= 1 - dt * 0.3; },
      draw: (g, p, x, y) => {
        const k = 1 - p.life / p.max;
        const s = 1 + Math.floor(k * (p.big ? 5 : 3));
        g.fillStyle = k > 0.6 ? '#a894a8' : p.c;
        for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) if (k < 0.45 || (dx + dy + (p.age * 8 | 0)) % 2) g.fillRect(x + dx - (s >> 1), y + dy - (s >> 1), 1, 1);
      },
    });
    st.motes = S.emitter({
      max: Math.round(W / 9), rate: 4, warm: 6,
      spawn: (p) => { p.x = r.range(0, W); p.y = r.range(H * 0.45, H); p.vx = r.range(2, 6); p.vy = r.range(-3, 0.5); p.life = r.range(4, 8); p.c = r.pick(['#ffe3a2', '#ffc978', '#fff0dc']); p.ph = r.range(0, 6); },
      tick: (p, dt) => { p.vx += st.gust * 40 * dt; },
      draw: (g, p, x, y, S2) => { if (Math.sin(S2.t * 3 + p.ph) > -0.4) { g.fillStyle = p.c; g.fillRect(x, y, 1, 1); } },
    });
    return st;
  },

  pulse(S, st, kind) {
    const { W, H } = S;
    const roofBirds = (n) => {
      for (let i = 0; i < n && st.birds.length < 60; i++) {
        const rf = st.roofs.length ? st.roofs[(Math.random() * st.roofs.length) | 0] : [W / 2, H * 0.65];
        st.birds.push({ x: rf[0], y: rf[1], vx: (Math.random() - 0.5) * 50, vy: -16 - Math.random() * 24, ph: Math.random() * 3, d: 0.45 });
      }
    };
    if (kind === 'roll') st.gust = Math.max(st.gust, 0.4);
    if (kind === 'bid' && st.birds.length < 20) {
      const y = H * (0.2 + Math.random() * 0.2);
      for (let i = 0; i < 3; i++) st.birds.push({ x: -6 - i * 7, y: y + i * 2, vx: 30, vy: -1, ph: i * 0.5, d: 0.2 });
    }
    if (kind === 'dudo') { roofBirds(16); st.gust = 1; st.dive = 1; }
    if (kind === 'pile') st.flare = 1;
    if (kind === 'reveal') st.glow = 1;
    if (kind === 'lose') { st.hop = 1; st.flash = 1; }
    if (kind === 'gain') { st.flare = Math.max(st.flare, 0.7); st.glow = 0.6; }
    if (kind === 'elim') {
      st.dark = 1;
      st.smoke.add(26, (p) => { p.big = true; p.vy *= 1.8; p.life = p.max = 4 + Math.random() * 2; p.c = '#8a7a88'; });
    }
    if (kind === 'win') { st.fwLeft = 9; st.fwT = 0; roofBirds(10); st.gust = 0.6; }
    if (kind === 'over') roofBirds(8);
  },

  frame(g, S, st) {
    const { W, H, t, dt } = S;
    const dusk = P.clamp(S.p.dusk || 0);
    S.blit(g, st.sky);
    if (dusk > 0.15) {
      g.globalAlpha = Math.min(1, (dusk - 0.15) * 1.6);
      S.blit(g, st.stars);
      g.globalAlpha = 1;
    }
    S.scroll(g, st.cirrus, t * 0.5, H * 0.06, 0.03);
    S.blit(g, st.sunL, 0, dusk * st.sun.r * 3.2);
    // le soleil flamboie (PILE !) : rayons qui tournent
    if (st.flare > 0.02) {
      const [ox, oy] = S.par(0.03);
      const sx = st.sun.x + ox;
      const sy = S.snap(st.sun.y + oy + dusk * st.sun.r * 3.2);
      g.globalAlpha = Math.min(1, st.flare);
      for (let a = 0; a < 12; a++) {
        const ang = (a / 12) * Math.PI * 2 + t * 0.6;
        const len = st.sun.r * (2.2 + (a % 2) * 1.4) * (0.6 + st.flare * 0.6);
        S.shift(g, sx, sy, () => P.line(g, Math.cos(ang) * (st.sun.r + 2), Math.sin(ang) * (st.sun.r + 2), Math.cos(ang) * len, Math.sin(ang) * len, a % 2 ? '#ffe3a2' : '#fff8e0'));
      }
      g.globalAlpha = 1;
      st.flare = Math.max(0, st.flare - dt * 0.45);
    }
    S.blit(g, st.far2);
    const wind = 1 + st.gust * 6;
    st.cx0 = (st.cx0 || 0) + dt * 1.1 * wind;
    st.cx1 = (st.cx1 || 0) + dt * 2.2 * wind;
    S.scroll(g, st.clouds[0], st.cx0, H * 0.38, 0.08);
    // un second condor, minuscule, très loin devant les glaciers
    {
      const [ox, oy] = S.par(0.1);
      const a = t * 0.13 + 2;
      const fr = st.condorFar[Math.floor(t * 0.5) % 7 === 0 && Math.floor(t * 6) % 2 ? 1 : 0][Math.sin(a) < 0 ? 0 : 1];
      g.drawImage(fr, Math.round(W * 0.76 + Math.cos(a) * W * 0.08 - fr.width / 2) + ox, Math.round(H * 0.22 + Math.sin(a) * H * 0.02) + oy);
    }
    S.blit(g, st.far);
    S.scroll(g, st.clouds[1], st.cx1 + 90, H * 0.49, 0.14);
    S.blit(g, st.mid);
    // le condor, héros du décor : grands cercles au-dessus de la vallée, un coup d'ailes de temps en temps
    {
      const [ox, oy] = S.par(0.25);
      const a = t * 0.19;
      const rx = Math.max(16, W * 0.2);
      const fx = W * 0.5 + Math.cos(a) * rx;
      st.dive = Math.max(0, st.dive - dt * 0.5);
      const fy = H * 0.35 + Math.sin(a) * H * 0.05 + Math.sin(t * 0.7) * 1.5 + Math.sin(st.dive * Math.PI) * H * 0.08;
      const right = Math.sin(a) < 0;
      const cyc = t % 9;
      let k = 0;
      if (cyc < 1.4 || st.dive > 0.3) k = [1, 0, 2, 0][Math.floor(t * 7) % 4];
      const img = st.condor[k][right ? 0 : 1];
      g.drawImage(img, Math.round(fx - img.width / 2) + ox, Math.round(fy - img.height / 2) + oy);
    }
    S.blit(g, st.terr);
    S.blit(g, st.village);
    // guirlandes de fanions, qui battent au vent
    {
      const [ox, oy] = S.par(0.45);
      const flap = 0.25 + st.gust;
      for (let gi = 0; gi < st.garlands.length; gi++) {
        const gl = st.garlands[gi];
        const len = Math.hypot(gl.x2 - gl.x1, gl.y2 - gl.y1);
        const n = Math.max(2, Math.floor(len / 4));
        g.fillStyle = '#3a2418';
        for (let i = 0; i <= n * 2; i++) {
          const f = i / (n * 2);
          g.fillRect(Math.round(gl.x1 + (gl.x2 - gl.x1) * f) + ox, Math.round(gl.y1 + (gl.y2 - gl.y1) * f + gl.sag * 4 * f * (1 - f)) + oy, 1, 1);
        }
        for (let i = 1; i < n; i++) {
          const f = i / n;
          const x = Math.round(gl.x1 + (gl.x2 - gl.x1) * f) + ox;
          const y = Math.round(gl.y1 + (gl.y2 - gl.y1) * f + gl.sag * 4 * f * (1 - f)) + oy + 1;
          const sway = Math.sin(t * 5 + i * 1.3 + gi) * flap;
          const sh = sway > 0.35 ? 1 : sway < -0.35 ? -1 : 0;
          g.fillStyle = FLAGS[(i + gi * 2) % FLAGS.length];
          g.fillRect(x - 1, y, 3, 1);
          g.fillRect(x - 1 + (sh > 0 ? 1 : 0), y + 1, 2, 1);
          if (st.u > 5) g.fillRect(x + sh, y + 2, 1, 1);
        }
      }
    }
    st.smoke.step(dt);
    st.smoke.draw(g, 0.45);
    // oiseaux : vols d'hirondelles, envols au DUDO
    if (Math.random() < dt * 0.12 && st.birds.length < 8) {
      const y = H * (0.16 + Math.random() * 0.22);
      for (let i = 0; i < 4; i++) st.birds.push({ x: -8 - i * 7, y: y + Math.abs(i - 1.5) * 3, vx: 18, vy: -0.5, ph: i * 0.4, d: 0.2 });
    }
    for (let i = st.birds.length - 1; i >= 0; i--) {
      const b = st.birds[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy *= 1 - dt * 0.6;
      if (b.x > W + 12 || b.x < -70 || b.y < -8) { st.birds.splice(i, 1); continue; }
      const [bx, by] = S.par(b.d);
      g.drawImage(st.bird[Math.floor(t * 8 + b.ph) % 3], S.snap(b.x) + bx, S.snap(b.y) + by);
    }
    S.blit(g, st.meadow);
    // les lamas : certains broutent, d'autres traversent l'alpage
    {
      const [ox, oy] = S.par(0.62);
      st.hop = Math.max(0, st.hop - dt * 0.8);
      for (const l of st.llamas) {
        if (l.walk) {
          l.x += l.v * l.s * dt * (1 + st.hop * 3);
          if (l.x > W + 24) l.x = -24;
          if (l.x < -24) l.x = W + 24;
        }
        const frames = st.llamaF[l.k];
        const f = l.walk ? Math.floor(t * 3 + l.ph) % 2 : 0;
        const img = frames[f][l.s > 0 ? 0 : 1];
        const ground = st.meadowY ? st.meadowY(l.x) : H * 0.83;
        const jump = st.hop > 0 ? Math.round(Math.abs(Math.sin(t * 14 + l.ph)) * 3 * st.hop) : 0;
        const bob = !l.walk && Math.sin(t * 0.9 + l.ph) > 0.85 ? 1 : 0; // un coup de tête
        g.drawImage(img, S.snap(l.x - img.width / 2) + ox, Math.round(ground + 2 + l.lane * 3 - img.height) - jump + bob + oy);
      }
    }
    S.blit(g, st.near);
    st.motes.step(dt);
    st.motes.draw(g, 0.9);
    // bourrasque : traînées de vent
    st.gust = Math.max(0, st.gust - dt * 0.45);
    if (st.gust > 0.08) {
      g.fillStyle = '#fff0dc';
      g.globalAlpha = Math.min(1, st.gust);
      for (let i = 0; i < 9; i++) {
        const y = Math.round(H * (0.5 + ((i * 0.137) % 0.45)));
        const x = ((t * 260 + i * 97) % (W + 60)) - 30;
        g.fillRect(Math.round(x), y, 6 + (i % 3) * 4, 1);
      }
      g.globalAlpha = 1;
    }
    S.blit(g, st.fg[st.gust > 0.35 ? 2 : Math.floor(t * 1.3) % 2]);
    // le soir tombe : voile violet, puis les fenêtres de l'auberge reprennent leur éclat
    if (dusk > 0.02) {
      g.globalAlpha = dusk * 0.45;
      g.fillStyle = '#1e1640';
      g.fillRect(0, 0, W, H);
      g.globalAlpha = 1;
    }
    st.glow = Math.max(0, st.glow - dt * 0.6);
    g.globalAlpha = Math.min(1, 0.35 + dusk * 0.65 + st.glow);
    S.blit(g, st.lightsL);
    g.globalAlpha = 1;
    if (st.lights.length && Math.floor(t * 2) % 3 === 0) {
      const w = st.lights[Math.floor(t * 2) % st.lights.length];
      const [ox, oy] = S.par(0.45);
      g.fillStyle = C.litHi;
      g.fillRect(w.x + ox, w.y + oy, w.w, w.h);
    }
    // feux d'artifice de la fête (victoire)
    if (st.fwLeft > 0) {
      st.fwT -= dt;
      if (st.fwT <= 0) {
        st.fwLeft--;
        st.fwT = 0.32 + Math.random() * 0.3;
        st.fw.push({ x: W * (0.25 + Math.random() * 0.5), y: H * 0.68, ty: H * (0.1 + Math.random() * 0.22), c: FLAGS[(Math.random() * FLAGS.length) | 0] });
      }
    }
    for (let i = st.fw.length - 1; i >= 0; i--) {
      const f = st.fw[i];
      f.y -= dt * H * 0.9;
      g.fillStyle = '#fff0dc';
      g.fillRect(Math.round(f.x), Math.round(f.y), 1, 2);
      if (f.y <= f.ty) {
        st.fw.splice(i, 1);
        for (let k = 0; k < 22; k++) {
          const a = (k / 22) * Math.PI * 2;
          const sp = 18 + Math.random() * 14;
          st.sparks.push({ x: f.x, y: f.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1.1 + Math.random() * 0.5, c: k % 3 ? f.c : '#fff8e0' });
        }
      }
    }
    for (let i = st.sparks.length - 1; i >= 0; i--) {
      const s = st.sparks[i];
      s.life -= dt;
      if (s.life <= 0) { st.sparks.splice(i, 1); continue; }
      s.vy += 22 * dt;
      s.vx *= 1 - dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.life < 0.35 && Math.floor(s.life * 20) % 2) continue;
      g.fillStyle = s.c;
      g.fillRect(Math.round(s.x), Math.round(s.y), 1, 1);
    }
    if (st.flash > 0) {
      g.globalAlpha = st.flash * 0.3;
      g.fillStyle = '#d02c3c';
      g.fillRect(0, 0, W, H);
      g.globalAlpha = 1;
      st.flash = Math.max(0, st.flash - dt * 1.6);
    }
    if (st.dark > 0) {
      g.globalAlpha = st.dark * 0.4;
      g.fillStyle = '#1e1418';
      g.fillRect(0, 0, W, H);
      g.globalAlpha = 1;
      st.dark = Math.max(0, st.dark - dt * 0.7);
    }
  },
};
