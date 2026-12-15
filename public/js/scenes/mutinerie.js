/* Décor de MUTINERIE : un trois-mâts en pleine mer, complot à bord.
   Ciel de fin de jour (soleil bas, premières étoiles), îles au loin avec leur phare, voile lointaine,
   houle en trois plans, le trois-mâts qui tangue (voiles gonflées, pavillon et flamme au vent, lanternes),
   mouettes, dauphins, embruns ; au premier plan, cordages et lanterne qui se balance.
   Paramètres : storm (0..1) — la tension de la partie : le ciel s'assombrit, nuages noirs, pluie, éclairs,
   houle plus haute, roulis plus fort ; black (0/1) — le pavillon noir est hissé au grand mât.
   Événements : approved (salve de canon), refused (éclair), success (fusées et mouettes), sabotage (explosion
   à bord, fumée), hunt (orage qui gronde), mutiny (éclairs et canon), win (feu d'artifice), over (salve). */
import * as P from '../pix.js';

const INK = '#0b0d18';
const SKY = [[0, '#121a36'], [0.3, '#26305a'], [0.52, '#4b4677'], [0.7, '#9a5a78'], [0.84, '#e0806a'], [0.94, '#f6b46e'], [1, '#ffdc98']];
const STORM = [[0, '#0b0e16'], [0.45, '#171c28'], [0.8, '#262e3c'], [1, '#3a4456']];
const SEA = [[0, '#d08a78'], [0.03, '#7a6a8a'], [0.12, '#4b5a80'], [0.35, '#1b4a68'], [1, '#0a2234']];
const SEA_STORM = [[0, '#4a5464'], [0.1, '#26323e'], [1, '#0c161e']];
const HULL = { dk: '#1e120b', b: '#3a2014', m: '#4a2a17', l: '#6e4123', hl: '#9a6232', brass: '#c98f4e' };
const SAIL = ['#b8a47e', '#e6d8b8', '#fbf3dc', '#d2c39f'];
const MAST = '#4a2a17';
const ROPE = '#2a1a12';
const GOLD = '#ffcd75';
const FW = ['#ffcd75', '#a7f070', '#f4f4f4', '#ef7d57', '#73eff7', '#ff8fa0'];

const GULL = [
  ['d.....d', '.w...w.', '..www..'],
  ['.......', 'dwwwwwd', '...w...'],
  ['.......', '..www..', '.w...w.', 'd.....d'],
];
const GULL_C = { w: '#f2f4e8', d: '#3a4152' };
const DOLPHIN = [
  '.......b....',
  '..bbbbbbb...',
  '.bbbbbbbbbb.',
  'bbllllllbbbb',
  '.b.....llb..',
];
const DOLPHIN_C = { b: '#3a5a78', l: '#a8c4d4' };
const FAR_SHIP = [
  '.....k......',
  '....kkk..k..',
  '...kkkk.kk..',
  '..kkkkk.kkk.',
  '.kkkkkk.kkk.',
  '....k....k..',
  'kkkkkkkkkkkk',
  '.kkkkkkkkkk.',
];
const LANTERN = [
  '...k...',
  '..kbk..',
  '.kbbbk.',
  'kgyyygk',
  'kgywygk',
  'kgyyygk',
  'kgyyygk',
  'kbbbbbk',
  '.kbbbk.',
  '..kbk..',
];
const LANTERN_C = { k: INK, b: '#c98f4e', g: '#8a5a1e', y: '#ffcd75', w: '#fff3d4' };

// ---------------------------------------------------------------------------
// Le trois-mâts (profil, proue à droite), dessiné une fois par position des voiles
// ---------------------------------------------------------------------------
function squareSail(g, cx, y0, y1, hw, b) {
  const h = Math.max(1, y1 - y0);
  for (let y = y0; y <= y1 + b; y++) {
    const f = Math.min(1, (y - y0) / h);
    const bul = Math.round(Math.sin(f * Math.PI) * b);
    const xl = cx - hw + Math.round(bul * 0.5);
    const xr = cx + hw + bul;
    for (let x = xl; x <= xr; x++) {
      const fx = (x - xl) / Math.max(1, xr - xl);
      const bottom = y1 + Math.round(Math.sin(fx * Math.PI) * b * 0.8);
      if (y > bottom) continue;
      let col = SAIL[1];
      if (x === xl || y === y0) col = SAIL[2];
      else if (x >= xr - 1 || y >= bottom - 1) col = SAIL[0];
      else if ((x - cx) % 4 === 0) col = SAIL[3];
      else if (fx > 0.6 && P.bayer(x, y) < (fx - 0.6) * 1.6) col = SAIL[0];
      else if (fx < 0.25 && f < 0.5 && P.bayer(x, y) < 0.3) col = SAIL[2];
      g.fillStyle = col;
      g.fillRect(x, y, 1, 1);
    }
  }
  P.rect(g, cx - hw - 1, y0 - 1, hw * 2 + 3, 1, MAST);
}

function triSail(g, pts) {
  P.poly(g, pts, SAIL[1]);
  P.line(g, pts[0][0], pts[0][1], pts[1][0], pts[1][1], SAIL[2]);
  P.line(g, pts[1][0], pts[1][1], pts[2][0], pts[2][1], SAIL[0]);
}

function buildShip(L, Hm, billow) {
  const hullH = Math.max(4, Math.round(L * 0.11));
  const x0 = 3;
  const cw = Math.round(L * 1.24) + 6;
  const yw = Hm + 3;
  const ch = yw + Math.round(L * 0.07) + 3;
  const [c, g] = P.mk(cw, ch);
  const X = (f) => Math.round(x0 + L * f);
  const deck = yw - hullH;
  const sternTop = yw - Math.round(hullH * 1.6);
  const foreDeck = yw - Math.round(hullH * 1.25);
  const bowTip = [X(0.99), yw - Math.round(hullH * 1.35)];
  const mw = L >= 130 ? 2 : 1;
  const masts = [
    { x: X(0.26), base: sternTop, top: yw - Math.round(Hm * 0.74) }, // artimon
    { x: X(0.5), base: deck, top: yw - Hm }, // grand mât
    { x: X(0.73), base: foreDeck, top: yw - Math.round(Hm * 0.87) }, // misaine
  ];
  const [miz, main, fore] = masts;
  const span = (m) => m.base - m.top;
  const bs = [X(1.2), bowTip[1] - Math.round(L * 0.08)]; // bout-dehors

  // gréement dormant (haubans, étais)
  for (const m of masts) {
    P.line(g, m.x, m.top + span(m) * 0.15, m.x - L * 0.07, m.base, ROPE);
    P.line(g, m.x, m.top + span(m) * 0.15, m.x + L * 0.05, m.base, ROPE);
    P.line(g, m.x, m.top + span(m) * 0.45, m.x - L * 0.1, m.base, '#3a2618');
  }
  P.line(g, fore.x, fore.top + 1, bs[0], bs[1], ROPE);
  P.line(g, main.x, main.top + 1, fore.x, fore.top + span(fore) * 0.3, ROPE);
  P.line(g, miz.x, miz.top + 1, main.x, main.top + span(main) * 0.35, ROPE);
  P.line(g, miz.x, miz.top, x0 + 1, sternTop - 1, ROPE);
  // bout-dehors
  P.line(g, bowTip[0] - 2, bowTip[1], bs[0], bs[1], HULL.m, L >= 130 ? 2 : 1);
  // focs
  const fs = span(fore);
  triSail(g, [[fore.x + 1, fore.top + Math.round(fs * 0.24)], [bs[0] - 2, bs[1] + 1], [X(0.86), foreDeck - 2]]);
  triSail(g, [[fore.x + 1, fore.top + Math.round(fs * 0.1)], [X(1.08), bowTip[1] - Math.round(L * 0.045)], [X(0.92), foreDeck - 3]]);
  // mâts
  for (const m of masts) {
    P.rect(g, m.x - (mw >> 1), m.top, mw, m.base - m.top + 1, MAST);
    P.rect(g, m.x - (mw >> 1), m.top, 1, m.base - m.top + 1, HULL.l);
  }
  // voiles carrées : perroquet, hunier, basse voile
  for (const [m, k] of [[main, 1], [fore, 0.86]]) {
    const s = span(m);
    let y = m.top + Math.round(s * 0.08);
    for (const [hf, wf] of [[0.21, 0.068], [0.29, 0.098], [0.31, 0.118]]) {
      const h = Math.max(2, Math.round(s * hf));
      squareSail(g, m.x, y, y + h - billow, Math.max(2, Math.round(L * wf * k)), billow);
      y += h + Math.max(1, Math.round(s * 0.03));
    }
  }
  // brigantine (voile aurique de l'artimon)
  const ms = span(miz);
  const gaff = [[miz.x - 1, miz.top + Math.round(ms * 0.18)], [miz.x - Math.round(L * 0.19), miz.top + Math.round(ms * 0.1)],
    [miz.x - Math.round(L * 0.22) + billow, miz.base - Math.round(ms * 0.12)], [miz.x - 1, miz.base - Math.round(ms * 0.08)]];
  P.poly(g, gaff, SAIL[1]);
  P.line(g, gaff[0][0], gaff[0][1], gaff[3][0], gaff[3][1], SAIL[2]);
  P.line(g, gaff[1][0], gaff[1][1], gaff[2][0], gaff[2][1], SAIL[0]);
  for (let x = gaff[1][0] + 3; x < miz.x - 1; x += 4) P.line(g, x, gaff[1][1] + (gaff[0][1] - gaff[1][1]) * ((x - gaff[1][0]) / (gaff[0][0] - gaff[1][0])) + 1, x, gaff[3][1] - 1, SAIL[3]);
  P.line(g, gaff[0][0], gaff[0][1], gaff[1][0], gaff[1][1], MAST);
  P.line(g, gaff[3][0], gaff[3][1], gaff[2][0] - 1, gaff[2][1] + 1, MAST);
  // hune de vigie
  const nestY = main.top + Math.round(span(main) * 0.16);
  P.rect(g, main.x - 2, nestY, 5, 2, HULL.l);
  P.rect(g, main.x - 2, nestY, 5, 1, HULL.hl);

  // coque : dessinée à part, décorée par-dessus (source-atop), puis détourée
  const [hc, hg] = P.mk(cw, ch);
  const hp = [
    [x0, sternTop], [X(0.21), sternTop], [X(0.24), deck], [X(0.8), deck], [X(0.84), foreDeck], bowTip,
    [X(0.94), yw - Math.round(hullH * 0.35)], [X(0.86), yw + Math.round(L * 0.05)], [X(0.13), yw + Math.round(L * 0.05)],
    [X(0.03), yw - Math.round(hullH * 0.4)],
  ];
  P.poly(hg, hp, HULL.m);
  hg.globalCompositeOperation = 'source-atop';
  P.rect(hg, 0, 0, cw, deck + 2, HULL.l);
  for (let y = deck + 2; y < ch; y += 3) P.rect(hg, 0, y, cw, 1, HULL.b);
  P.rect(hg, 0, yw - 1, cw, ch, HULL.dk);
  P.rect(hg, 0, sternTop, cw, 1, HULL.hl);
  P.rect(hg, 0, deck, cw, 1, HULL.hl);
  const waleY = yw - Math.round(hullH * 0.42);
  const wh = Math.max(1, Math.round(L / 90));
  P.rect(hg, 0, waleY, cw, wh, HULL.brass);
  P.rect(hg, 0, waleY + wh, cw, 1, HULL.dk);
  // sabords
  const ps = hullH >= 7 ? 2 : 1;
  const gy = deck + Math.max(2, Math.round((waleY - deck) * 0.45));
  const guns = [];
  for (let x = X(0.28); x < X(0.8); x += Math.max(4, Math.round(L / 13))) {
    P.rect(hg, x, gy, ps, ps, '#120a06');
    P.rect(hg, x, gy - 1, ps, 1, '#8a2a2a');
    guns.push([x + ps, gy]);
  }
  // fenêtres du château arrière, éclairées
  for (let x = x0 + 2; x < X(0.17); x += 3) { P.rect(hg, x, sternTop + 2, 2, ps, GOLD); P.px(hg, x, sternTop + 2, '#fff3d4'); }
  P.rect(hg, x0, sternTop + 2 + ps + 1, X(0.2) - x0, 1, HULL.brass);
  hg.globalCompositeOperation = 'source-over';
  g.drawImage(P.outline(hc, INK), -1, -1);
  // figure de proue, bastingages
  P.px(g, bowTip[0], bowTip[1], HULL.brass);
  P.px(g, bowTip[0] + 1, bowTip[1] - 1, HULL.brass);
  const rail = (xa, xb, y) => {
    P.rect(g, xa, y - 2, xb - xa, 1, HULL.l);
    for (let x = xa; x < xb; x += 2) P.px(g, x, y - 1, HULL.b);
  };
  rail(X(0.24), X(0.8), deck);
  rail(x0 + 1, X(0.21), sternTop);
  rail(X(0.84), X(0.96), foreDeck);
  // fanal de poupe
  P.rect(g, x0 + 1, sternTop - 4, 1, 2, HULL.brass);
  return {
    c, w: cw, h: ch, L,
    pv: [X(0.5), yw],
    mainTop: [main.x, main.top], foreTop: [fore.x, fore.top],
    stern: [x0 + 1, sternTop - 5], bow: [bs[0], bs[1]], prow: [bowTip[0], yw - 1],
    gun: guns[Math.floor(guns.length * 0.6)] || [X(0.6), gy], deck: [X(0.5), deck - 2], nest: [main.x, nestY - 1],
    drop: Math.round(span(main) * 0.22),
  };
}

// Fait pivoter un sprite autour de (px, py), en pixels de décor : tourné à la résolution de l'écran, il perdrait son grain.
// Le résultat, centré sur le pivot, sert tant que ni l'image ni l'angle ne changent.
function turner() {
  let c = null;
  let g;
  let last;
  let at;
  return (img, px, py, ang) => {
    const R = Math.ceil(Math.hypot(Math.max(px, img.width - px), Math.max(py, img.height - py))) + 1;
    if (!c || c.width < R * 2) { [c, g] = P.mk(R * 2, R * 2); last = null; }
    if (last === img && at === ang) return c;
    last = img;
    at = ang;
    const m = c.width >> 1;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    g.translate(m, m);
    g.rotate(ang);
    g.drawImage(img, -px, -py);
    return c;
  };
}

// ---------------------------------------------------------------------------
// Houle : bande répétable (crêtes, écume, reflets)
// ---------------------------------------------------------------------------
function waveStrip(S, w, h, amp, cols, seed, rough) {
  return S.strip(w, h, (g) => {
    const r = P.rng(seed);
    const k1 = 2 + (seed % 3);
    const k2 = 5 + (seed % 4);
    const ph = r() * 6.28;
    const A = rough ? amp * 1.9 : amp;
    const ys = [];
    for (let x = 0; x < w; x++) {
      const a = (x / w) * Math.PI * 2;
      let v = Math.sin(a * k1 + ph) * 0.62 + Math.sin(a * k2 + ph * 2) * 0.28 + (rough ? Math.sin(a * k2 * 2 + ph) * 0.18 : 0);
      v = Math.sign(v) * Math.pow(Math.abs(v), 0.8); // crêtes un peu plus pointues
      ys.push(Math.round(A + 1 - v * A));
    }
    for (let x = 0; x < w; x++) {
      const y = ys[x];
      P.rect(g, x, y, 1, h - y, cols.body);
      // profondeur : la bande fonce vers le bas
      for (let yy = y + 2; yy < h; yy++) {
        const f = (yy - y) / Math.max(1, h - y);
        if (f > 0.35 && P.bayer(x, yy) < (f - 0.35) * 1.6) P.px(g, x, yy, cols.deep);
      }
      const nx = ys[(x + 1) % w];
      const px = ys[(x - 1 + w) % w];
      P.px(g, x, y, cols.crest);
      if (nx > y && P.bayer(x, y + 1) < 0.6) P.px(g, x, y + 1, cols.crest);
      if (px > y && nx >= y && r() < (rough ? 0.95 : 0.7)) {
        // sommet : écume
        P.rect(g, x - 1, y, 3, 1, cols.foam);
        P.px(g, x, y - 1, cols.white);
        if (rough) { P.px(g, x + 1, y - 1, cols.foam); P.px(g, x - 2, y + 1, cols.foam); }
      }
    }
    // traînées d'écume et reflets dans le creux
    for (let i = 0; i < (w * h) / (rough ? 40 : 70); i++) {
      const x = r.int(0, w - 1);
      const y = ys[x] + r.int(2, Math.max(2, Math.round((h - ys[x]) * 0.6)));
      if (y >= h) continue;
      P.rect(g, x, y, Math.min(r.int(2, 6), w - x), 1, r() < 0.7 ? cols.streak : cols.foam);
    }
  });
}

function glowSprite(rad, col, k = 0.8) {
  const [c, g] = P.mk(rad * 2 + 1, rad * 2 + 1);
  P.veil(g, 0, 0, rad * 2 + 1, rad * 2 + 1, col, (x, y) => {
    const d = Math.hypot(x - rad, y - rad) / rad;
    return d < 1 ? (1 - d) * (1 - d) * k : 0;
  });
  return c;
}

function makeBolt(S, hz) {
  const r = Math.random;
  const pts = [];
  let x = S.W * (0.1 + r() * 0.8);
  let y = 0;
  const n = 9 + Math.floor(r() * 5);
  const bottom = hz - 2 + r() * S.H * 0.06;
  pts.push([x, y]);
  for (let i = 0; i < n; i++) {
    y += bottom / n * (0.7 + r() * 0.6);
    x += (r() - 0.5) * Math.max(6, S.W * 0.03);
    pts.push([x, Math.min(bottom, y)]);
  }
  const k = 2 + Math.floor(r() * 3);
  const br = [pts[k]];
  let [bx, by] = pts[k];
  for (let i = 0; i < 4; i++) { bx += (r() < 0.5 ? -1 : 1) * (2 + r() * 5); by += bottom / n * 0.8; br.push([bx, by]); }
  return { pts, br, life: 0.45 };
}

export default {
  focus: [0.5, 0.42],

  init(S) {
    const { W, H } = S;
    const r = S.rand;
    const hz = Math.round(H * 0.47); // horizon
    const yW = Math.round(H * 0.6); // ligne de flottaison du navire
    const st = {
      hz, yW, gulls: [], dolph: null, sparks: [], rockets: [], queue: [], bolt: null, flash: 0, fireFlash: 0,
      cannon: 0, kick: 0, burn: 0, hoist: 0, swapped: true, flagKind: null, lastStrike: 0,
      bow: [W * 0.7, yW], crestY: Math.round(H * 0.8),
    };
    const L = Math.round(Math.min(W * 0.6, H * 0.44 * 1.5));
    const Hm = Math.round(Math.min(H * 0.44, L * 0.95));
    const billow = Math.max(1, Math.round(L / 70));
    st.ships = [buildShip(L, Hm, billow), buildShip(L, Hm, billow + 1)];
    st.L = L;

    // ciel calme (fin du jour) et ciel d'orage, superposés selon storm
    st.sky = S.layer(0, (g, b) => P.vgrad(g, b.x0, b.y0, b.w, hz - b.y0 + 1, SKY));
    st.skyStorm = S.layer(0, (g, b) => P.vgrad(g, b.x0, b.y0, b.w, hz - b.y0 + 1, STORM));
    st.stars = S.layer(0.02, (g, b) => P.stars(g, b.x0, b.y0, b.w, H * 0.3, Math.round((W * H) / 700), 9, ['#f4f4f4', '#ffe9a8', '#9fb8d0'], 0.05));
    // soleil couchant à gauche, halo
    const sunR = Math.max(5, Math.round(H * 0.06));
    st.sunPos = [Math.round(W * 0.2), hz - Math.round(sunR * 0.45)];
    st.sun = S.layer(0.05, (g) => {
      const [x, y] = st.sunPos;
      P.veil(g, x - sunR * 3, y - sunR * 3, sunR * 6, sunR * 3 + 1, '#f6b46e', (px, py) => {
        const d = Math.hypot(px - x, (py - y) * 1.3) / (sunR * 3);
        return d < 1 ? (1 - d) * (1 - d) * 0.8 : 0;
      });
      const cols = ['#fff3c8', '#ffe08a', '#ffbf6a', '#f0905a'];
      P.paint(g, x - sunR - 1, y - sunR - 1, sunR * 2 + 3, hz - y + sunR + 1, (px, py) => {
        const dx = px - x;
        const dy = py - y;
        if (dx * dx + dy * dy > sunR * sunR + sunR || py > hz) return null;
        const f = P.clamp((dy + sunR) / (2 * sunR), 0, 0.999) * (cols.length - 1);
        const i = Math.floor(f);
        return f - i > P.bayer(px, py) ? cols[i + 1] : cols[i];
      });
      // bandes de brume devant le soleil
      for (const k of [0.25, 0.55]) P.rect(g, x - sunR - 2, Math.round(y + sunR * k), sunR * 2 + 5, 1, '#e0806a');
    });
    // nuages : roses du soir, et masses noires de l'orage
    const cw = Math.max(200, W);
    st.cloudsA = S.strip(cw, Math.round(H * 0.16), (g, w, h) => {
      for (let i = 0; i < 5; i++) {
        const c0 = r.int(24, 60);
        P.cloud(g, r.int(c0 / 2, w - c0 / 2), r.int(5, h - 4), c0, r.int(3, 6), ['#7a4a6e', '#b8687a', '#f4a88a'], 30 + i);
      }
    });
    st.cloudsA2 = S.strip(cw + 60, Math.round(H * 0.12), (g, w, h) => {
      for (let i = 0; i < 4; i++) {
        const c0 = r.int(30, 70);
        P.cloud(g, r.int(c0 / 2, w - c0 / 2), r.int(4, h - 3), c0, r.int(2, 4), ['#9a5a78', '#d07a78', '#ffc890'], 50 + i);
      }
    });
    st.cloudsB = S.strip(cw + 30, Math.round(H * 0.3), (g, w, h) => {
      for (let i = 0; i < 10; i++) {
        const c0 = r.int(50, 130);
        P.cloud(g, r.int(0, w), r.int(10, h - 4), c0, r.int(10, 22), ['#10131c', '#1e2330', '#3a4152'], 70 + i);
      }
    });
    // îles au loin, palmiers, phare
    st.isles = S.layer(0.12, (g, b) => {
      const isle = (cx, iw, ih, seed, palms) => {
        const xa = Math.round(cx - iw / 2);
        const tops = [];
        for (let i = 0; i < iw; i++) {
          const f = i / iw;
          const env = Math.pow(Math.sin(f * Math.PI), 0.7);
          const y = hz - Math.round(ih * env * (0.55 + 0.45 * P.fbm1((xa + i) * 0.08, seed)));
          tops.push(y);
          P.rect(g, xa + i, y, 1, hz - y + 1, '#3a3a62');
          if (f < 0.5 && i > 0 && tops[i - 1] >= y) P.px(g, xa + i, y, '#8a6a8e');
          else if (P.bayer(xa + i, y + 1) < 0.5) P.px(g, xa + i, y + 1, '#2e2e52');
        }
        const rr = P.rng(seed);
        for (let k = 0; k < palms; k++) {
          const i = rr.int(Math.round(iw * 0.2), Math.round(iw * 0.75));
          P.palm(g, xa + i, tops[i] + 1, rr.int(Math.max(4, Math.round(ih * 0.7)), Math.max(5, Math.round(ih * 1.1))), ['#262848', '#2e3054', '#4a4a72'], ['#262848', '#33355a'], seed + k, rr.range(-0.3, 0.3));
        }
        return { xa, tops };
      };
      const iw = Math.round(P.clamp(W * 0.3, 34, 120));
      const ih = Math.max(5, Math.round(H * 0.055));
      const big = isle(W * 0.8, iw, ih, 7, 3);
      isle(W * 0.06, Math.round(iw * 0.45), Math.round(ih * 0.6), 13, 1);
      // phare sur la pointe
      const li = Math.round(iw * 0.78);
      const lx = big.xa + li;
      const ly = big.tops[li];
      const th = Math.max(6, Math.round(H * 0.045));
      P.rect(g, lx - 1, ly - th, 3, th, '#c8c0b8');
      for (let y = ly - th + 2; y < ly; y += 3) P.rect(g, lx - 1, y, 3, 1, '#b13e53');
      P.rect(g, lx - 2, ly - th - 1, 5, 1, '#3a3a62');
      P.rect(g, lx - 1, ly - th - 3, 3, 2, '#5a5a7a');
      st.lighthouse = [lx, ly - th - 2];
    });
    // la mer jusqu'en bas
    st.sea = S.layer(0.2, (g, b) => {
      P.vgrad(g, b.x0, hz, b.w, b.y1 - hz, SEA);
      P.rect(g, b.x0, hz, b.w, 1, '#f0b08a');
      const rr = P.rng(4);
      for (let i = 0; i < W * 0.6; i++) {
        const y = hz + 2 + Math.round(rr() * rr() * (b.y1 - hz));
        P.rect(g, rr.int(b.x0, b.x1), y, rr.int(2, 7), 1, y < hz + H * 0.06 ? '#9a7a9a' : '#2e6a88');
      }
    });
    st.seaStorm = S.layer(0.2, (g, b) => P.vgrad(g, b.x0, hz, b.w, b.y1 - hz, SEA_STORM));
    // trois plans de houle, calme et forte
    const tw = 128;
    const mid = { body: '#1b4a68', deep: '#153e5a', crest: '#3e7a98', foam: '#9fd0d8', white: '#e8f4f0', streak: '#2a6080' };
    const near = { body: '#123d56', deep: '#0d2f45', crest: '#2e7f96', foam: '#c8ece4', white: '#f2f4e8', streak: '#1f5a74' };
    const front = { body: '#0a2234', deep: '#06182a', crest: '#1b5a74', foam: '#a8e0d8', white: '#e8f4f0', streak: '#123d56' };
    const aM = Math.max(1, Math.round(H * 0.01));
    const aN = Math.max(2, Math.round(H * 0.016));
    const aF = Math.max(2, Math.round(H * 0.026));
    st.yMid = yW - Math.round(H * 0.045);
    st.yNear = yW - aN - 1;
    st.yFront = Math.round(H * 0.8);
    const hMid = yW - st.yMid + Math.round(H * 0.05);
    const hNear = st.yFront - st.yNear + aF * 4 + 6;
    const hFront = H - st.yFront + S.maxY * 2 + aF * 6;
    st.waves = {
      mid: [waveStrip(S, tw, hMid, aM, mid, 3, false), waveStrip(S, tw, hMid, aM, mid, 3, true)],
      near: [waveStrip(S, tw + 32, hNear, aN, near, 5, false), waveStrip(S, tw + 32, hNear, aN, near, 5, true)],
      front: [waveStrip(S, tw + 64, hFront, aF, front, 8, false), waveStrip(S, tw + 64, hFront, aF, front, 8, true)],
    };
    st.aN = aN;
    // cordages du premier plan et lanterne suspendue
    const rope = (g, xa, ya, xb, yb, sag) => {
      const ys = [];
      for (let x = Math.round(xa); x <= Math.round(xb); x++) {
        const f = (x - xa) / Math.max(1, xb - xa);
        const y = Math.round(ya + (yb - ya) * f + Math.sin(f * Math.PI) * sag);
        ys.push(y);
        P.rect(g, x, y - 1, 1, 4, '#1a100a');
        P.rect(g, x, y, 1, 2, ((x >> 1) & 1) ? '#c9a46a' : '#8a6a3a');
        if ((x & 3) === 0) P.px(g, x, y, '#ecd09a');
      }
      return ys;
    };
    st.anchor = [Math.round(W * 0.1), 0];
    st.ropes = S.layer(1.25, (g, b) => {
      const ys = rope(g, b.x0, Math.round(H * 0.02), Math.round(W * 0.36), b.y0, Math.round(H * 0.1));
      st.anchor[1] = ys[st.anchor[0] - b.x0] + 2;
      rope(g, Math.round(W * 0.74), b.y0, b.x1, Math.round(H * 0.04), Math.round(H * 0.07));
      // poulie sur le cordage de droite
      const px = Math.round(W * 0.9);
      const f = (px - W * 0.74) / Math.max(1, b.x1 - W * 0.74);
      const py = Math.round(b.y0 + (H * 0.04 - b.y0) * f + Math.sin(f * Math.PI) * H * 0.07);
      P.rect(g, px - 2, py - 1, 5, 7, '#1a100a');
      P.rect(g, px - 1, py, 3, 5, '#6e4123');
      P.px(g, px, py + 2, '#c98f4e');
      P.line(g, px, py + 6, px + 2, py + Math.round(H * 0.08), '#8a6a3a');
    });
    st.lantern = P.spr(LANTERN, LANTERN_C);
    st.glow = glowSprite(Math.max(8, Math.round(H * 0.045)), GOLD, 0.7);
    st.glowS = glowSprite(5, GOLD, 0.8);
    st.gullS = GULL.map((f) => P.spr(f, GULL_C));
    st.turnShip = turner();
    st.turnDolphin = turner();
    st.dolphin = P.outline(P.spr(DOLPHIN, DOLPHIN_C), '#0d2f45');
    st.farShip = P.spr(FAR_SHIP, { k: '#3e3a5e' });
    st.farX = r.range(0, W);

    // particules : embruns, pluie, fumée
    st.spray = S.emitter({
      max: 90, rate: 4, warm: 2,
      spawn: (p) => {
        if (Math.random() < 0.45) { p.x = st.bow[0] + r.range(-4, 3); p.y = st.bow[1]; p.vx = r.range(2, 14); }
        else { p.x = r.range(0, W); p.y = st.crestY + r.range(-2, 2); p.vx = r.range(-4, 8); }
        p.vy = -r.range(8, 22); p.life = r.range(0.5, 1.1); p.c = r.pick(['#e8f4f0', '#a8e0d8', '#c8ece4']);
      },
      tick: (p, dt) => { p.vy += 46 * dt; },
    });
    st.rain = S.emitter({
      max: 320, rate: 0,
      spawn: (p) => {
        p.x = r.range(-30, W); p.y = r.range(-6, H * 0.3); p.vx = r.range(30, 50); p.vy = r.range(170, 230);
        p.life = (H + 10 - p.y) / p.vy; p.c = r.chance(0.3) ? '#c0d4e8' : '#7a94b4';
      },
      draw: (g, p, x, y) => { g.fillStyle = p.c; g.fillRect(x, y, 1, 2); g.fillRect(x - 1, y - 2, 1, 1); },
    });
    st.smoke = S.emitter({
      max: 140, rate: 0,
      spawn: (p) => {
        p.x = st.smokeAt ? st.smokeAt[0] + r.range(-2, 2) : 0; p.y = st.smokeAt ? st.smokeAt[1] : 0;
        p.vx = r.range(3, 12); p.vy = -r.range(4, 14); p.life = r.range(1.2, 2.6); p.max = p.life;
        p.c = r.pick(['#8a8a96', '#5b6273', '#b8b8c4']);
      },
      tick: (p, dt) => { p.vy *= 1 - dt * 0.4; },
      draw: (g, p, x, y) => {
        const k = 1 - p.life / p.max;
        const s = 1 + Math.min(3, Math.floor(k * 4));
        if (k > 0.6 && (Math.floor(p.age * 10) % 2)) return;
        g.fillStyle = p.c;
        g.fillRect(x - (s >> 1), y - (s >> 1), s, s);
      },
    });
    return st;
  },

  pulse(S, st, kind) {
    const strike = (n = 1) => {
      st.bolt = makeBolt(S, st.hz);
      st.flash = Math.max(st.flash, 0.9);
      if (n > 1) st.queue.push({ at: 0.35, kind: 'bolt' });
    };
    const rockets = (n, spread = 0.9) => { for (let i = 0; i < n; i++) st.queue.push({ at: i * 0.32 * spread + Math.random() * 0.2, kind: 'rocket' }); };
    switch (kind) {
      case 'approved': st.cannon = 0.6; st.smokeN = 10; break;
      case 'refused': strike(); break;
      case 'success': rockets(3); st.flock = 7; break;
      case 'sabotage': st.boom = 0.7; st.burn = 3.5; st.kick = 1; st.fireFlash = 1; st.sparkN = 34; strike(); break;
      case 'hunt': strike(2); break;
      case 'mutiny': strike(2); st.cannon = 0.6; st.smokeN = 12; st.kick = 0.6; break;
      case 'win': rockets(9, 1.2); st.flock = 10; break;
      case 'over': st.cannon = 0.6; st.smokeN = 10; break;
      default:
    }
  },

  frame(g, S, st) {
    const { W, H, t, dt } = S;
    const storm = P.clamp(S.p.storm ?? 0.15);
    const calm = 1 - storm;
    const ship = st.ships[Math.floor(t * (1.6 + storm * 3)) % 2];

    // file d'attente d'effets (fusées, éclairs en série)
    for (let i = st.queue.length - 1; i >= 0; i--) {
      const q = st.queue[i];
      q.at -= dt;
      if (q.at > 0) continue;
      st.queue.splice(i, 1);
      if (q.kind === 'bolt') { st.bolt = makeBolt(S, st.hz); st.flash = Math.max(st.flash, 0.8); }
      if (q.kind === 'rocket') {
        st.rockets.push({ x: st.deckPos ? st.deckPos[0] + (Math.random() - 0.5) * st.L * 0.6 : W / 2, y: st.deckPos ? st.deckPos[1] : st.yW,
          vy: -(55 + Math.random() * 25), vx: (Math.random() - 0.5) * 14, ty: H * (0.06 + Math.random() * 0.2), c: FW[(Math.random() * FW.length) | 0] });
      }
    }
    // éclairs spontanés quand la tension monte
    if (storm > 0.45 && dt > 0 && Math.random() < dt * (storm - 0.45) * 0.9 && t - st.lastStrike > 2.5) {
      st.lastStrike = t;
      st.bolt = makeBolt(S, st.hz);
      st.flash = Math.max(st.flash, 0.55 + storm * 0.3);
    }

    // --- ciel
    S.blit(g, st.sky);
    if (storm > 0.02) { g.globalAlpha = Math.min(1, storm * 1.15); S.blit(g, st.skyStorm); g.globalAlpha = 1; }
    if (calm > 0.1) {
      g.globalAlpha = calm;
      S.blit(g, st.stars);
      S.blit(g, st.sun, 0, Math.round(storm * 4));
      g.globalAlpha = 1;
    }
    if (calm > 0.15) {
      g.globalAlpha = Math.min(1, calm * 1.2);
      S.scroll(g, st.cloudsA, t * 1.4, H * 0.06, 0.08);
      S.scroll(g, st.cloudsA2, t * 2.4 + 90, H * 0.24, 0.14);
      g.globalAlpha = 1;
    }
    if (storm > 0.05) {
      g.globalAlpha = Math.min(1, storm * 1.3);
      S.scroll(g, st.cloudsB, t * (5 + storm * 12), -H * 0.04 + (1 - storm) * -H * 0.1, 0.1);
      g.globalAlpha = 1;
    }
    // --- îles, phare, voile lointaine
    S.blit(g, st.isles);
    if (st.lighthouse) {
      const [ox, oy] = S.par(0.12);
      const [lx, ly] = st.lighthouse;
      const on = Math.floor(t * 1.2) % 3;
      g.fillStyle = on ? '#ffe9a8' : '#c8a060';
      g.fillRect(lx + ox, ly + oy, 1, 1);
      if (on === 1) { g.fillStyle = 'rgba(255,233,168,.55)'; g.fillRect(lx + ox - 9, ly + oy, 8, 1); }
      if (on === 2) { g.fillStyle = 'rgba(255,233,168,.55)'; g.fillRect(lx + ox + 2, ly + oy, 8, 1); }
    }
    {
      st.farX += dt * 1.6;
      if (st.farX > W + 20) st.farX = -20;
      const [ox, oy] = S.par(0.15);
      g.globalAlpha = 0.85;
      g.drawImage(st.farShip, Math.round(st.farX) + ox, st.hz - st.farShip.height + 2 + oy);
      g.globalAlpha = 1;
    }
    // --- mer
    S.blit(g, st.sea);
    if (storm > 0.02) { g.globalAlpha = Math.min(0.85, storm); S.blit(g, st.seaStorm); g.globalAlpha = 1; }
    if (calm > 0.2) {
      // scintillement du soleil sur l'eau
      const [ox, oy] = S.par(0.2);
      const sx = st.sunPos[0] + ox;
      for (let i = 0, y = st.hz + 2; y < st.hz + H * 0.11; i++, y += 2) {
        const hw = Math.round((2 + i * 0.7) * (0.6 + 0.4 * Math.sin(t * 2.2 + i * 1.7)));
        g.fillStyle = (i + Math.floor(t * 4)) % 3 ? '#f6b46e' : '#ffe9a8';
        g.globalAlpha = calm;
        g.fillRect(sx - hw + Math.round(Math.sin(t + i) * 2), y + oy, hw * 2, 1);
      }
      g.globalAlpha = 1;
    }
    const rough = storm > 0.55 ? 1 : 0;
    const swell = 0.6 + storm * 2.6;
    S.scroll(g, st.waves.mid[rough], t * (5 + storm * 9), st.yMid + Math.round(Math.sin(t * 1.1) * swell * 0.6), 0.4);
    // dauphins (temps calme)
    if (!st.dolph && storm < 0.5 && Math.random() < dt * 0.12) st.dolph = { x: W * (0.1 + Math.random() * 0.25), a: 0, n: 0 };
    if (st.dolph) {
      const d = st.dolph;
      d.a += dt * 1.3;
      if (d.a >= 1) { d.n++; d.a = 0; d.x += 22; if (d.n > 2) st.dolph = null; }
      if (st.dolph) {
        const [ox, oy] = S.par(0.4);
        const x = d.x + d.a * 20;
        const y = st.yMid + 2 - Math.sin(d.a * Math.PI) * Math.max(6, H * 0.04);
        const im = st.turnDolphin(st.dolphin, 7, 3, Math.round((d.a - 0.5) * 26) / 20);
        g.drawImage(im, S.snap(x) + ox - (im.width >> 1), S.snap(y) + oy - (im.height >> 1));
      }
    }
    // --- le trois-mâts : roulis et tangage
    st.kick = Math.max(0, st.kick - dt * 0.5);
    const roll = Math.sin(t * 0.9) * (0.022 + storm * 0.06) + Math.sin(t * 7) * st.kick * 0.05;
    const ang = Math.round(roll * 120) / 120;
    const [sox, soy] = S.par(0.5);
    const sx = Math.round(W * 0.5) + sox;
    const sy = st.yW + soy + Math.round(Math.sin(t * 1.3) * (1 + storm * 2.5));
    const cs = Math.cos(ang);
    const sn = Math.sin(ang);
    const tp = (p) => [sx + Math.round((p[0] - ship.pv[0]) * cs - (p[1] - ship.pv[1]) * sn), sy + Math.round((p[0] - ship.pv[0]) * sn + (p[1] - ship.pv[1]) * cs)];
    // reflet sombre sous la coque
    g.globalAlpha = 0.35;
    g.fillStyle = '#06182a';
    g.fillRect(sx - Math.round(st.L * 0.45), sy, Math.round(st.L * 0.9), 3);
    g.globalAlpha = 1;
    const hull = st.turnShip(ship.c, ship.pv[0], ship.pv[1], ang);
    g.drawImage(hull, sx - (hull.width >> 1), sy - (hull.height >> 1));
    st.bow = tp(ship.prow);
    st.deckPos = tp(ship.deck);
    // pavillon du grand mât (bleu de la compagnie, ou pavillon noir) : on l'amène puis on hisse l'autre
    const want = (S.p.black ?? 0) > 0.5 ? 1 : 0;
    if (st.flagKind == null || S.reduced) st.flagKind = want;
    if (want !== st.flagKind && st.hoist <= 0) { st.hoist = 1.6; st.swapped = false; }
    let drop = 0;
    if (st.hoist > 0) {
      st.hoist -= dt;
      if (st.hoist > 0.8) drop = (1.6 - st.hoist) / 0.8;
      else { if (!st.swapped) { st.flagKind = want; st.swapped = true; } drop = Math.max(0, st.hoist / 0.8); }
    }
    {
      const [mx, my] = tp(ship.mainTop);
      const fw = Math.max(5, Math.round(st.L * 0.075));
      const fh = Math.max(3, Math.round(fw * 0.62));
      const top = my - 2 + Math.round(drop * ship.drop);
      g.fillStyle = MAST;
      g.fillRect(mx, my - 3, 1, 3);
      const black = st.flagKind === 1;
      for (let i = 0; i < fw; i++) {
        const wv = Math.round(Math.sin(t * (6 + storm * 6) - i * 0.9) * (0.5 + storm * 0.9) * (i / fw));
        const x = mx + 1 + i;
        const y = top + wv;
        g.fillStyle = black ? '#14141c' : '#29366f';
        g.fillRect(x, y, 1, fh);
        if (!black) {
          g.fillStyle = '#f4f0e0';
          g.fillRect(x, y + Math.floor(fh / 2), 1, 1);
          if (i === Math.floor(fw * 0.3)) { g.fillStyle = GOLD; g.fillRect(x, y + 1, 1, 1); }
        } else if (fw >= 6) {
          // tête de mort et tibias
          const c0 = Math.floor(fw / 2);
          g.fillStyle = '#f4f0e0';
          if (i >= c0 - 1 && i <= c0 + 1) g.fillRect(x, y + 1, 1, 1);
          if (i === c0 - 1 || i === c0 + 1) g.fillRect(x, y + 2, 1, 1);
          if (fh >= 5 && (i === c0 - 2 || i === c0 + 2)) g.fillRect(x, y + 3, 1, 1);
          if (fh >= 5 && i === c0) g.fillRect(x, y + 3, 1, 1);
        }
        if (i === fw - 1) { g.fillStyle = black ? '#2a2a36' : '#1f2858'; g.fillRect(x, y, 1, fh); }
      }
      // flamme rouge au mât de misaine
      const [fx, fy] = tp(ship.foreTop);
      const fl = Math.max(4, Math.round(st.L * 0.1));
      for (let i = 0; i < fl; i++) {
        g.fillStyle = i % 5 === 4 ? '#7a2540' : '#b13e53';
        g.fillRect(fx + 1 + i, fy + Math.round(Math.sin(t * 7 - i * 0.7) * (0.6 + storm) * (i / fl)), 1, i < fl * 0.4 ? 2 : 1);
      }
    }
    // canon : éclair de bouche et fumée
    if (st.cannon > 0) {
      const [gx, gy] = tp(ship.gun);
      if (st.smokeN) { st.smokeAt = [gx + 2, gy]; st.smoke.add(st.smokeN); st.smokeN = 0; }
      if (st.cannon > 0.42) {
        g.fillStyle = '#ffe9a8';
        g.fillRect(gx + 1, gy - 1, 4, 3);
        g.fillStyle = '#ef9d3a';
        g.fillRect(gx + 5, gy, 3, 1);
        g.fillRect(gx + 2, gy - 2, 2, 1);
        g.fillRect(gx + 2, gy + 2, 2, 1);
      }
      st.cannon -= dt;
    }
    // sabotage : explosion à bord, fumée qui monte
    if (st.sparkN) {
      for (let i = 0; i < st.sparkN; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
        const v = 18 + Math.random() * 40;
        st.sparks.push({ x: st.deckPos[0], y: st.deckPos[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.8 + Math.random() * 0.8, c: ['#ffe9a8', '#ef9d3a', '#b13e53'][(Math.random() * 3) | 0], g: 50 });
      }
      st.sparkN = 0;
    }
    if (st.burn > 0) {
      st.burn -= dt;
      st.smokeAt = st.deckPos;
      if (Math.random() < dt * 14) st.smoke.add(1);
      if (P.hash(S.n, 1) < 0.6) { g.fillStyle = P.hash(S.n, 2) < 0.5 ? '#ef9d3a' : '#ffcd75'; g.fillRect(st.deckPos[0] + Math.round((P.hash(S.n, 3) - 0.5) * 6), st.deckPos[1] - Math.round(P.hash(S.n, 4) * 3), 1, 2); }
    }
    st.smoke.step(dt);
    st.smoke.draw(g, 0);
    // houle devant la coque, embruns
    S.scroll(g, st.waves.near[rough], t * (9 + storm * 12), st.yNear + Math.round(Math.sin(t * 1.4 + 1) * swell), 0.6);
    st.crestY = st.yFront + S.par(1)[1];
    st.spray.rate = 3 + storm * 30;
    st.spray.step(dt);
    st.spray.draw(g, 0);
    // mouettes (elles fuient l'orage)
    if (storm < 0.7 && Math.random() < dt * 0.25 && st.gulls.length < 6) {
      st.gulls.push({ x: -8, y: H * (0.1 + Math.random() * 0.25), vx: 9 + Math.random() * 8, vy: 0, ph: Math.random() * 3 });
    }
    if (st.flock) {
      for (let i = 0; i < st.flock; i++) {
        const a = -Math.PI * (0.15 + Math.random() * 0.7);
        st.gulls.push({ x: st.deckPos[0], y: st.deckPos[1] - st.L * 0.3, vx: Math.cos(a) * 26, vy: Math.sin(a) * 14, ph: Math.random() * 3 });
      }
      st.flock = 0;
    }
    {
      const [ox, oy] = S.par(0.35);
      for (let i = st.gulls.length - 1; i >= 0; i--) {
        const b = st.gulls[i];
        b.x += (b.vx + storm * 10) * dt;
        b.y += (b.vy + Math.sin(t * 1.5 + b.ph) * 3) * dt;
        b.vy *= 1 - dt * 0.4;
        if (b.x > W + 12 || b.x < -14 || b.y < -10) { st.gulls.splice(i, 1); continue; }
        g.drawImage(st.gullS[Math.floor(t * 5 + b.ph) % 3], S.snap(b.x) + ox, S.snap(b.y) + oy);
      }
    }
    // fusées et étincelles
    for (let i = st.rockets.length - 1; i >= 0; i--) {
      const k = st.rockets[i];
      k.x += k.vx * dt;
      k.y += k.vy * dt;
      g.fillStyle = '#ffe9a8';
      g.fillRect(Math.round(k.x), Math.round(k.y), 1, 2);
      g.fillStyle = '#ef9d3a';
      g.fillRect(Math.round(k.x - k.vx * 0.03), Math.round(k.y + 3), 1, 1);
      if (k.y <= k.ty) {
        st.rockets.splice(i, 1);
        for (let j = 0; j < 26; j++) {
          const a = (j / 26) * Math.PI * 2 + Math.random() * 0.2;
          const v = 16 + Math.random() * 22;
          st.sparks.push({ x: k.x, y: k.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1 + Math.random() * 0.7, c: Math.random() < 0.7 ? k.c : '#f4f4f4', g: 14 });
        }
      }
    }
    for (let i = st.sparks.length - 1; i >= 0; i--) {
      const p = st.sparks[i];
      p.vy += p.g * dt;
      p.vx *= 1 - dt * 1.2;
      p.vy *= 1 - dt * 0.8;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) { st.sparks.splice(i, 1); continue; }
      if (p.life < 0.3 && Math.floor(p.life * 20) % 2) continue;
      g.fillStyle = p.c;
      g.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
    }
    // grosse houle du premier plan
    S.scroll(g, st.waves.front[rough], t * (15 + storm * 18), st.yFront + Math.round(Math.sin(t * 0.9 + 2) * swell * 1.3), 1);
    // pluie
    st.rain.rate = storm > 0.3 ? (storm - 0.3) * W * 1.6 : 0;
    st.rain.step(dt);
    st.rain.draw(g, 0.8);
    // l'orage assombrit tout
    if (storm > 0.05) {
      g.globalAlpha = storm * 0.3;
      g.fillStyle = '#070a14';
      g.fillRect(0, 0, W, H);
      g.globalAlpha = 1;
    }
    // lanternes du navire
    const flick = 0.5 + 0.12 * Math.sin(t * 13) + 0.08 * Math.sin(t * 31) + storm * 0.3;
    for (const p of [ship.stern, ship.prow]) {
      const [lx, ly] = tp(p);
      g.globalAlpha = Math.min(1, flick);
      g.drawImage(st.glowS, lx - 5, ly - 5);
      g.globalAlpha = 1;
      g.fillStyle = '#ffe9a8';
      g.fillRect(lx, ly, 1, 1);
    }
    // cordages et lanterne suspendue
    S.blit(g, st.ropes);
    {
      const [ox, oy] = S.par(1.25);
      const ax = st.anchor[0] + ox;
      const ay = st.anchor[1] + oy;
      const sw = Math.sin(t * 1.3) * (0.12 + storm * 0.25);
      const len = Math.max(4, Math.round(H * 0.035));
      const lx = ax + Math.round(Math.sin(sw) * len);
      const ly = ay + Math.round(Math.cos(sw) * len);
      S.shift(g, ax, ay, () => P.line(g, 0, 0, lx - ax, ly - ay, '#2a1a10'));
      g.globalAlpha = Math.min(1, flick + 0.1);
      g.drawImage(st.glow, lx - (st.glow.width >> 1), ly + 5 - (st.glow.height >> 1));
      g.globalAlpha = 1;
      g.drawImage(st.lantern, lx - 3, ly);
    }
    // éclair
    if (st.bolt) {
      const b = st.bolt;
      b.life -= dt;
      if (b.life <= 0) st.bolt = null;
      else if (b.life > 0.12 || Math.floor(b.life * 40) % 2) {
        for (const pts of [b.pts, b.br]) {
          for (let i = 0; i + 1 < pts.length; i++) {
            P.line(g, pts[i][0] + 1, pts[i][1], pts[i + 1][0] + 1, pts[i + 1][1], '#7a8cff');
            P.line(g, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], '#f4f6ff');
          }
        }
      }
    }
    if (st.flash > 0) {
      g.globalAlpha = Math.min(0.6, st.flash * 0.45);
      g.fillStyle = '#dfe8ff';
      g.fillRect(0, 0, W, H);
      g.globalAlpha = 1;
      st.flash = Math.max(0, st.flash - dt * 3.2);
    }
    if (st.fireFlash > 0) {
      g.globalAlpha = st.fireFlash * 0.35;
      g.fillStyle = '#ef7d57';
      g.fillRect(0, 0, W, H);
      g.globalAlpha = 1;
      st.fireFlash = Math.max(0, st.fireFlash - dt * 2.2);
    }
  },
};
