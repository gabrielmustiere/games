/* Décor de COMPLOT : un château gothique au clair de lune, nuit d'intrigues de cour.
   Ciel d'encre tramé, étoiles, lune voilée par des nuages qui filent, montagnes lointaines, le château sur son
   éperon rocheux (tours coiffées d'ardoise, donjon crénelé, clocher, fenêtres qui s'allument et s'éteignent,
   bannières au vent, torches de la porte), le lac des douves qui reflète tout, forêt de sapins, brume,
   berge proche aux braseros, arbre mort et corbeau au premier plan. Chauves-souris autour du donjon,
   corbeaux de passage, lucioles, braises.
   Paramètre : storm (0..1) — la partie se tend : nuages plus rapides, pluie, éclairs de chaleur.
   Événements : claim (une annonce : les fenêtres clignent), lightning { truth } (accusation : la foudre tombe),
   bell (une influence tombe : la cloche sonne, les corbeaux s'envolent), revolt (les torches s'embrasent,
   le ciel rougit), poison (brume verte sur les douves), gold (l'or tinte : étincelles dorées), fall (un
   courtisan quitte la cour : nuée de corbeaux), win (feu de joie : tout le château s'illumine). */
import * as P from '../pix.js';

const INK = '#07060f';
const SKY = [[0, '#07071a'], [0.32, '#101032'], [0.6, '#1e1c4a'], [0.82, '#33295c'], [1, '#4e3c72']];
const MOON = { hi: '#f4eed2', mid: '#d9d0ac', lo: '#a69c7e', halo: '#2e2c64' };
const CLOUD_FAR = ['#151536', '#222250', '#3a3a6c'];
const CLOUD_NEAR = ['#0d0d26', '#1a1a3e', '#4a4878'];
const STONE = { k: '#0c0a1c', d: '#15132a', b: '#1f1c38', m: '#2b2848', l: '#403b68', hi: '#5e5888' };
const ROOF = ['#141029', '#231c40', '#3a3164', '#5b5190'];
const WIN = { off: '#0a0716', on: '#ffc35c', hot: '#ff9636', hi: '#fff0b8' };
const FOREST = ['#080d16', '#0f1922', '#182733'];
const WATER = ['#1a1a48', '#121238', '#0a0a22'];
const FIRE = ['#b8281c', '#ff7428', '#ffd25a', '#fff4c0'];
const BANNER = ['#7a1636', '#b3284a', '#e0b050'];
const VENOM = ['#2e7a3e', '#5ad070', '#b4f08a'];

// petites bêtes (frames d'animation)
const BAT = [['k.....k', 'kk.k.kk', '.kkkkk.', '...k...'], ['.......', '..kkk..', 'kkkkkkk', 'k..k..k']];
const BAT_S = [['k...k', '.kkk.', '..k..'], ['.....', 'kkkkk', '..k..']];
const CROW = [['kk.....', '.kk..kk', '..kkkk.', '...kk..'], ['.......', 'kkkkkkk', '..kkkk.', '...kk..'], ['.......', '...k.kk', '..kkkk.', '.kk.k..']];
const CROW_S = [['k...k', '.k.k.', '..k..'], ['.....', 'kk.kk', '..k..'], ['..k..', '.k.k.', 'k...k']];
// corbeau perché (premier plan) : deux poses
const PERCH = [
  ['...kk..', '..kkey.', '.kkkk..', 'kkkkk..', 'kkkkk..', '.kkk...', '..k.k..'],
  ['..kk...', '.ykek..', '..kkkk.', '..kkkkk', '..kkkkk', '...kkk.', '...k.k.'],
];

// halo tramé (lumières chaudes)
function glow(r, color, k = 0.8) {
  const [c, g] = P.mk(r * 2 + 1, r * 2 + 1);
  for (let y = 0; y <= 2 * r; y++) {
    for (let x = 0; x <= 2 * r; x++) {
      const d = Math.hypot(x - r, y - r) / r;
      if (d < 1 && (1 - d) * (1 - d) * k > P.bayer(x, y)) P.px(g, x, y, color);
    }
  }
  return c;
}

// flamme de torche : s = échelle (1 ou 2), v = vigueur (1 normal, >1 embrasée)
function flame(g, x, y, s, t, seed, v = 1) {
  const f = Math.floor(t * 12);
  const h1 = P.hash(f, 1, seed);
  const h2 = P.hash(f, 2, seed);
  const hh = Math.round((3 + h1 * 2) * s * v);
  const lean = h2 < 0.33 ? -1 : h2 > 0.66 ? 1 : 0;
  g.fillStyle = FIRE[0];
  g.fillRect(x - s, y - hh + 1, 3 * s, hh);
  g.fillStyle = FIRE[1];
  g.fillRect(x - s + (lean < 0 ? 0 : s > 1 ? 1 : 0), y - hh, 2 * s + (s > 1 ? 1 : 0), hh - s);
  g.fillRect(x + lean * s, y - hh - s, s, s);
  g.fillStyle = FIRE[2];
  g.fillRect(x, y - Math.round(hh * 0.6), s, Math.max(1, Math.round(hh * 0.6)));
  if (v > 1.2) { g.fillStyle = FIRE[3]; g.fillRect(x, y - Math.round(hh * 0.3), s, s); }
}

// ---------------------------------------------------------------------------
// Le château : éperon rocheux, enceinte, tours. Dessin déterministe (appelé deux fois : le décor et son reflet).
// ---------------------------------------------------------------------------
function towerBody(g, x, top, w, bottom, big, seed) {
  const h = bottom - top;
  if (w <= 0 || h <= 0) return;
  P.paint(g, x, top, w, h, (px, py) => {
    const f = w <= 1 ? 0.5 : (px - x) / (w - 1);
    // tour ronde : ombre à gauche, lune à droite
    let c;
    const b = P.bayer(px, py);
    if (f < 0.22) c = f < 0.22 * b ? STONE.k : STONE.d;
    else if (f < 0.55) c = (f - 0.22) / 0.33 > b ? STONE.b : STONE.d;
    else if (f < 0.86) c = (f - 0.55) / 0.31 > b ? STONE.m : STONE.b;
    else c = STONE.l;
    if (px === x + w - 1 && w > 3) c = STONE.hi;
    // assises de pierre
    const row = py - top;
    if (big && row % 4 === 3 && P.hash(px, py, seed) < 0.7) c = f > 0.7 ? STONE.b : STONE.k;
    if (big && row % 4 !== 3 && (px + (Math.floor(row / 4) % 2) * 3) % 6 === 0 && row % 4 === 1 && f > 0.15) c = STONE.d;
    return c;
  });
}

function cone(g, cx, base, hw, h, spire = false) {
  for (let i = 0; i <= h; i++) {
    const k = i / h;
    const w = Math.round(hw * (spire ? Math.pow(k, 1.25) : k));
    const y = base - h + i;
    P.rect(g, cx - w, y, w * 2 + 1, 1, ROOF[1]);
    P.rect(g, cx - w, y, Math.max(1, Math.round(w * 0.6)), 1, ROOF[0]);
    if (w > 0) P.rect(g, cx + Math.max(1, Math.round(w * 0.3)), y, Math.max(1, w - Math.round(w * 0.3)), 1, ROOF[2]);
    if (w > 1) P.px(g, cx + w, y, ROOF[3]);
    // rangs d'ardoises
    if (i % 3 === 2 && w > 2) for (let xx = cx - w + 1 + (i % 2); xx < cx + w; xx += 2) P.px(g, xx, y, ROOF[0]);
  }
  // avant-toit
  P.rect(g, cx - hw - 1, base, hw * 2 + 3, 1, ROOF[0]);
  P.px(g, cx + hw + 1, base, ROOF[2]);
  // épi de faîtage doré
  P.px(g, cx, base - h - 1, '#c8963c');
  P.px(g, cx, base - h - 2, '#ffd27a');
}

function merlons(g, x, top, w, big, col = STONE.b) {
  const mw = big ? 2 : 1;
  const mh = big ? 2 : 1;
  P.rect(g, x - (big ? 1 : 0), top, w + (big ? 2 : 0), big ? 2 : 1, STONE.m);
  if (big) P.rect(g, x - 1, top + 1, w + 2, 1, STONE.k);
  for (let xx = x - (big ? 1 : 0); xx < x + w + (big ? 1 : 0); xx += mw * 2) {
    P.rect(g, xx, top - mh, mw, mh, col);
    P.px(g, xx + mw - 1, top - mh, STONE.l);
  }
}

function windowSlot(g, list, x, y, big, seed) {
  const w = big ? 2 : 1;
  const h = big ? 3 : 2;
  P.rect(g, x, y, w, h, WIN.off);
  if (big) P.px(g, x, y - 1, WIN.off);
  P.rect(g, x, y + h, w, 1, STONE.l);
  list.push({ x, y, w, h, on: P.hash(x, y, seed) < 0.5, next: P.hash(y, x, seed) * 8, hot: P.hash(x + 1, y, seed) < 0.2 });
}

function buildCastle(g, o, keep) {
  const { cx, cw, hk, ply, wy, big, W } = o;
  const r = P.rng(97);
  const out = { windows: [], flags: [], torches: [], bell: null, tops: [], lanterns: [] };
  // l'éperon : roche sombre, arête éclairée côté lune (à droite)
  const half = cw * 0.52;
  const spread = cw * 0.92;
  const x0 = Math.floor(cx - spread - 4);
  const x1 = Math.ceil(cx + spread + 4);
  const topAt = (x) => {
    const d = Math.abs(x - cx);
    const n = P.fbm1(x * 0.11, 5) * (big ? 5 : 3);
    if (d <= half) return ply + Math.round(n * 0.3);
    return ply + Math.round(Math.pow((d - half) / (spread - half), 1.4) * (wy - ply) + n);
  };
  const tops = [];
  for (let x = x0; x <= x1; x++) tops.push(topAt(x));
  P.paint(g, x0, ply - 2, x1 - x0 + 1, wy - ply + 3, (px, py) => {
    const tp = tops[px - x0];
    if (tp == null || py < tp || py > wy) return null;
    const right = px > cx;
    const depth = py - tp;
    const v = P.fbm2(px * 0.3, py * 0.5, 11);
    if (depth === 0) return right ? STONE.hi : STONE.l;
    if (depth < 2 && right) return STONE.l;
    if (v > 0.66) return right ? STONE.m : STONE.b;
    if (v < 0.33) return STONE.k;
    // strates verticales
    if (P.hash(px >> 1, Math.floor(py / 5), 3) < 0.12) return STONE.k;
    return (right ? 0.6 : 0.25) > P.bayer(px, py) ? STONE.b : STONE.d;
  });
  // sentier en lacets et ses lanternes
  const pathPts = [];
  for (let i = 0; i < 4; i++) {
    const yy = Math.round(ply + (wy - ply) * (0.25 + i * 0.22));
    const xx = Math.round(cx + (i % 2 ? -1 : 1) * cw * (0.25 + i * 0.08));
    pathPts.push([xx, yy]);
  }
  for (let i = 0; i + 1 < pathPts.length; i++) P.line(g, pathPts[i][0], pathPts[i][1], pathPts[i + 1][0], pathPts[i + 1][1], STONE.m);
  for (const [lx, ly] of pathPts) { P.px(g, lx, ly - 1, '#3a2a1a'); out.lanterns.push({ x: lx, y: ly - 2 }); }

  // l'enceinte
  const wallH = Math.max(3, Math.round(hk * 0.13));
  const wl = Math.round(cx - cw * 0.5);
  const wr = Math.round(cx + cw * 0.5);
  const wt = ply - wallH;
  P.paint(g, wl, wt, wr - wl, wallH + 1, (px, py) => {
    const row = py - wt;
    if (big && row % 3 === 2 && P.hash(px, py, 2) < 0.6) return STONE.d;
    if (big && row % 3 === 0 && (px + (row % 6 ? 2 : 0)) % 5 === 0) return STONE.d;
    return 0.35 + (px - wl) / (wr - wl) * 0.4 > P.bayer(px, py) ? STONE.b : STONE.d;
  });
  P.rect(g, wl, ply, wr - wl, 1, STONE.k);
  merlons(g, wl, wt, wr - wl, big);
  // tours : x relatif (en largeur de château), largeur, hauteur (en hauteur de château), coiffe
  const T = [
    { x: -0.47, w: 0.12, h: 0.38, roof: 'cone' },
    { x: -0.29, w: 0.085, h: 0.5, roof: 'cone' },
    { x: -0.06, w: 0.23, h: 0.56, roof: 'keep' },
    { x: 0.215, w: 0.085, h: 0.62, roof: 'spire', bell: true },
    { x: 0.35, w: 0.1, h: 0.34, roof: 'crenel' },
    { x: 0.48, w: 0.12, h: 0.42, roof: 'cone' },
  ];
  const gateX = Math.round(cx + cw * 0.11);
  for (const t of T) {
    const w = Math.max(big ? 5 : 3, Math.round(cw * t.w) | 1);
    const x = Math.round(cx + cw * t.x - w / 2);
    const top = Math.round(ply - hk * t.h);
    towerBody(g, x, top, w, ply, big, 7 + Math.round(t.x * 100));
    const tc = x + (w >> 1);
    // fenêtres
    const stepY = big ? 8 : 6;
    const bottomWin = wt - 2;
    const cols = w >= (big ? 14 : 10) ? [x + Math.round(w * 0.3), x + Math.round(w * 0.62)] : [tc - (big ? 1 : 0)];
    for (let y = top + (big ? 4 : 3); y + 3 < bottomWin; y += stepY) {
      for (const wx of cols) if (!(t.bell && y < top + stepY)) windowSlot(g, out.windows, wx, y, big, 31);
    }
    if (t.roof === 'cone' || t.roof === 'spire') {
      const hw = (w >> 1) + 1;
      const rh = t.roof === 'spire' ? Math.round(hk * 0.2) + w : Math.round(w * 1.5);
      cone(g, tc, top, hw, rh, t.roof === 'spire');
      out.tops.push({ x: tc, y: top - rh });
      if (t.roof === 'cone' && t.x < 0 && t.x > -0.4) out.flags.push({ x: tc, y: top - rh - 2, pole: big ? 5 : 3, len: big ? 7 : 4, h: big ? 3 : 2 });
      if (t.x > 0.4) out.flags.push({ x: tc, y: top - rh - 2, pole: big ? 4 : 3, len: big ? 6 : 4, h: big ? 3 : 2 });
    } else {
      merlons(g, x, top, w, big);
      out.tops.push({ x: tc, y: top - 2 });
    }
    if (t.roof === 'keep') {
      // échauguette en encorbellement, et grande bannière sur le donjon
      const tw = big ? 5 : 3;
      const tx = x + w - tw + (big ? 2 : 1);
      const tt = top - Math.round(hk * 0.08);
      towerBody(g, tx, tt, tw, top + (big ? 4 : 2), big, 3);
      cone(g, tx + (tw >> 1), tt, (tw >> 1) + 1, Math.round(tw * 1.6));
      for (let i = 0; i < (big ? 3 : 2); i++) P.rect(g, tx + i, top + (big ? 4 : 2) + i, tw - 2 * i, 1, STONE.k);
      out.flags.push({ x: x + 2, y: top - (big ? 2 : 1), pole: big ? 9 : 5, len: big ? 11 : 6, h: big ? 5 : 3, big: true });
      // grande rose gothique
      if (big) {
        const rx = tc - 2;
        const ry = top + Math.round((ply - top) * 0.32);
        P.disc(g, rx, ry, 3, STONE.k);
        P.disc(g, rx, ry, 2, WIN.off);
        out.windows.push({ x: rx - 1, y: ry - 1, w: 3, h: 3, on: true, next: 3, hot: true, rose: true });
      }
    }
    if (t.bell) {
      // la chambre des cloches : arc ouvert sous la flèche
      const bw = Math.max(2, w - (big ? 4 : 2));
      const bx = x + Math.round((w - bw) / 2);
      const by = top + (big ? 2 : 1);
      const bh = big ? 6 : 3;
      P.rect(g, bx, by, bw, bh, '#05040c');
      P.px(g, bx, by, STONE.b);
      P.px(g, bx + bw - 1, by, STONE.b);
      out.bell = { x: bx + (bw >> 1), y: by + 1, big };
    }
  }
  // porte : arc sombre, herse, lumière chaude derrière
  const gw = big ? 7 : 3;
  const gh = Math.max(3, Math.round(wallH * 0.75));
  P.rect(g, gateX - (gw >> 1) - 1, ply - gh - 1, gw + 2, gh + 1, STONE.l);
  P.rect(g, gateX - (gw >> 1), ply - gh, gw, gh, '#2a1408');
  P.rect(g, gateX - (gw >> 1), ply - gh + Math.round(gh * 0.45), gw, gh - Math.round(gh * 0.45), '#6a3414');
  if (big) {
    for (let xx = gateX - (gw >> 1) + 1; xx < gateX + (gw >> 1); xx += 2) P.rect(g, xx, ply - gh, 1, gh - 1, '#140a08');
    P.rect(g, gateX - (gw >> 1), ply - gh + 2, gw, 1, '#140a08');
  }
  P.px(g, gateX - (gw >> 1) - 1, ply - gh - 1, STONE.b);
  P.px(g, gateX + (gw >> 1) + 1, ply - gh - 1, STONE.b);
  out.torches.push({ x: gateX - (gw >> 1) - (big ? 3 : 2), y: ply - gh + 1 }, { x: gateX + (gw >> 1) + (big ? 3 : 2), y: ply - gh + 1 });
  for (const tq of out.torches) P.rect(g, tq.x, tq.y, 1, big ? 3 : 2, '#3a2414');
  out.gate = { x: gateX, y: ply - (gh >> 1) };
  return out;
}

// arbre mort tortueux (premier plan) : branches récursives
function deadTree(g, x, y, len, ang, th, depth, r) {
  if (depth <= 0 || len < 2) return;
  const x2 = x + Math.cos(ang) * len;
  const y2 = y + Math.sin(ang) * len;
  P.line(g, x, y, x2, y2, INK, Math.max(1, Math.round(th)));
  const n = depth > 2 ? 2 : r.int(1, 2);
  for (let i = 0; i < n; i++) {
    deadTree(g, x2, y2, len * r.range(0.55, 0.78), ang + r.range(-0.7, 0.7) + (i ? 0.35 : -0.35), th * 0.62, depth - 1, r);
  }
}

export default {
  focus: [0.5, 0.33],

  init(S) {
    const { W, H } = S;
    const r = S.rand;
    const big = H >= 200;
    const wy = Math.round(H * 0.6); // surface des douves
    const lb = Math.round(H * 0.74); // berge proche
    const ply = Math.round(H * 0.47); // pied des murailles
    const cx = Math.round(W * 0.5);
    const cw = Math.round(Math.min(W * 0.9, H * 0.62));
    const hk = Math.round(Math.min(cw, (ply - H * 0.09) / 0.82));
    const st = {
      big, wy, lb, ply, cx, cw, hk,
      bolt: null, flash: 0, bellT: 0, rings: [], blaze: 0, venom: 0, party: 0, wink: 0, coins: 0,
      crows: [], nextCrow: 2 + r() * 6, thunder: 6 + r() * 10,
    };

    // ciel, étoiles, montagnes lointaines
    st.sky = S.layer(0, (g, b) => {
      P.vgrad(g, b.x0, b.y0, b.w, wy - b.y0 + 2, SKY);
      P.stars(g, b.x0, b.y0, b.w, H * 0.45, Math.round((W * H) / 520), 21, ['#f4eed2', '#9a98d0', '#6a68a8', '#d9d0ac'], 0.05);
      P.rect(g, b.x0, wy, b.w, b.y1 - wy, WATER[2]);
    });
    st.tw = Array.from({ length: Math.max(5, Math.round(W / 30)) }, () => ({ x: r.int(2, W - 3), y: r.int(2, Math.round(H * 0.3)), f: r.range(0.6, 2.2) }));
    const mr = Math.max(4, Math.round(Math.min(H * 0.055, W * 0.075)));
    st.moonPos = { x: Math.round(W * (W < 200 ? 0.78 : 0.79)), y: Math.round(H * (W < 200 ? 0.08 : 0.13)), r: mr };
    st.moon = S.layer(0.03, (g) => {
      const { x: mx, y: my } = st.moonPos;
      P.veil(g, mx - mr * 4, my - mr * 4, mr * 8, mr * 8, MOON.halo, (x, y) => {
        const d = Math.hypot(x - mx, y - my) / (mr * 4);
        return d < 1 ? (1 - d) * (1 - d) * 0.75 : 0;
      });
      P.paint(g, mx - mr - 1, my - mr - 1, mr * 2 + 3, mr * 2 + 3, (x, y) => {
        const dx = x - mx;
        const dy = y - my;
        const d2 = dx * dx + dy * dy;
        if (d2 > mr * mr + mr) return null;
        // mers lunaires et terminateur doux à gauche
        const sea = P.fbm2(x * 0.35, y * 0.35, 4);
        const lit = (dx / mr) * 0.5 + 0.55;
        if (lit < 0.2 && lit < P.bayer(x, y) * 0.4) return MOON.lo;
        if (sea > 0.58) return MOON.mid;
        if (d2 > (mr - 1) * (mr - 1) && dx < 0) return MOON.mid;
        return MOON.hi;
      });
    });
    const clouds = (seed, n, cols, hMax) => S.strip(Math.max(240, W), Math.max(12, Math.round(H * 0.12)), (g, w, h) => {
      const rr = P.rng(seed);
      for (let i = 0; i < n; i++) {
        const cwid = rr.int(20, 64);
        P.cloud(g, rr.int(cwid, w - cwid), rr.int(4, h - 3), cwid, rr.int(2, hMax), cols, seed + i);
      }
    });
    st.cloudsFar = clouds(12, 5, CLOUD_FAR, big ? 5 : 3);
    st.cloudsNear = clouds(33, 4, CLOUD_NEAR, big ? 7 : 4);
    // voile de nuage devant la lune
    st.veilStrip = S.strip(Math.max(200, W), mr * 3, (g, w, h) => {
      P.veil(g, 0, 0, w, h, '#2a2a58', (x, y) => {
        const v = P.fbm2(x * 0.06, y * 0.25, 9);
        const prof = Math.sin((y / h) * Math.PI);
        return Math.max(0, v - 0.42) * 1.3 * prof;
      });
    });
    // ciel rougeoyant (révolte) et assombri (orage)
    st.redSky = S.layer(0, (g, b) => {
      const hh = Math.round(H * 0.4);
      P.veil(g, b.x0, wy - hh, b.w, hh, '#8a1e1e', (x, y) => P.clamp((y - (wy - hh)) / hh) * 0.7);
    });
    st.stormSky = S.layer(0, (g, b) => {
      P.veil(g, b.x0, b.y0, b.w, Math.round(H * 0.45), '#05050f', (x, y) => P.clamp(1 - y / (H * 0.45)) * 0.75);
    });

    st.far = S.layer(0.08, (g, b) => {
      P.ridge(g, { x0: b.x0, x1: b.x1, base: wy - H * 0.06, amp: H * 0.14, seed: 3, freq: 0.018, peak: 0.6, bottom: wy + 2, color: '#1c1a42', light: '#34306a', snow: { color: '#4a4680', line: wy - H * 0.17, max: 3 } });
      P.ridge(g, { x0: b.x0, x1: b.x1, base: wy - 1, amp: H * 0.08, seed: 8, freq: 0.03, bottom: wy + 2, color: '#131230', light: '#24224a', dark: '#0e0d24' });
    });

    // le château, et son reflet (même profondeur : il reste aligné avec la parallaxe)
    const geo = { cx, cw, hk, ply, wy, big, W };
    st.castle = S.layer(0.28, (g, b) => {
      st.cs = buildCastle(g, geo);
      const [rc, rg] = P.mk(b.w, wy + 2 - b.y0);
      rg.translate(-b.x0, -b.y0);
      buildCastle(rg, geo);
      const rh = lb - wy + 2;
      const [fc, fg] = P.mk(b.w, rh);
      fg.setTransform(1, 0, 0, -1, 0, wy - b.y0);
      fg.drawImage(rc, 0, 0);
      fg.setTransform(1, 0, 0, 1, 0, 0);
      fg.globalCompositeOperation = 'source-atop';
      fg.globalAlpha = 0.38;
      fg.fillStyle = WATER[1];
      fg.fillRect(0, 0, b.w, rh);
      fg.globalAlpha = 1;
      fg.globalCompositeOperation = 'source-over';
      for (let y = 3; y < rh; y += 4) for (let x = 0; x < b.w; x += 1) if (P.hash(x >> 2, y, 5) < 0.35 + y / rh * 0.4) fg.clearRect(x, y, 1, 1);
      st.refl = { c: fc, h: rh };
    });
    st.water = S.layer(0.28, (g, b) => {
      P.vgrad(g, b.x0, wy, b.w, lb - wy + 4, WATER);
      const rr = P.rng(4);
      for (let i = 0; i < W * 0.35; i++) P.rect(g, rr.int(b.x0, b.x1), rr.int(wy + 2, lb), rr.int(2, 6), 1, rr.chance(0.5) ? '#22225a' : '#0e0e2c');
      P.rect(g, b.x0, wy, b.w, 1, '#2c2c66');
    });
    st.mist = S.strip(Math.max(220, W), Math.max(6, Math.round(H * 0.06)), (g, w, h) => {
      P.veil(g, 0, 0, w, h, '#4c4a80', (x, y) => {
        const v = P.fbm2(x * 0.05, y * 0.4, 17);
        return Math.max(0, v - 0.4) * Math.sin((y / h) * Math.PI) * 1.1;
      });
    });
    st.venomStrip = S.strip(Math.max(220, W), Math.max(6, Math.round(H * 0.07)), (g, w, h) => {
      P.veil(g, 0, 0, w, h, VENOM[0], (x, y) => Math.max(0, P.fbm2(x * 0.07, y * 0.4, 23) - 0.25) * Math.sin((y / h) * Math.PI) * 1.6);
      P.veil(g, 0, 0, w, h, VENOM[1], (x, y) => Math.max(0, P.fbm2(x * 0.07, y * 0.4, 29) - 0.55) * Math.sin((y / h) * Math.PI) * 1.4);
    });

    // forêt des rives : le lac s'ouvre vers le spectateur, les sapins bordent ses deux rives
    const gap = cw * 0.6;
    const span = Math.max(20, W / 2 - gap);
    const shoreY = (x) => wy + P.clamp((Math.abs(x - cx) - gap) / (span * 1.15)) * (lb - wy); // rive à l'abscisse x
    st.forest = S.layer(0.45, (g, b) => {
      const rr = P.rng(19);
      P.paint(g, b.x0, wy - 1, b.w, lb - wy + 2, (px, py) => {
        const sy = shoreY(px);
        // le sol de la forêt est derrière la rive ; devant, c'est le lac
        if (Math.abs(px - cx) < gap || py > sy + 1) return null;
        if (py > sy - 1) return '#2c4258';
        return (sy - py) / 12 > P.bayer(px, py) ? '#101a26' : FOREST[0];
      });
      const trees = [];
      for (let x = b.x0 - 4; x < b.x1 + 4; x += rr.int(big ? 3 : 2, big ? 6 : 4)) {
        const d = Math.abs(x - cx);
        if (d < gap + 2) continue;
        const far = P.clamp((d - gap) / span);
        const sy = shoreY(x);
        // une à trois rangées derrière la rive
        for (let k = 0; k < 1 + Math.round(far * 2); k++) {
          const y = Math.round(sy - k * rr.int(2, big ? 6 : 3));
          trees.push([x + rr.int(-1, 1), y, Math.round(H * (0.05 + far * 0.1) * rr.range(0.7, 1.2))]);
        }
      }
      trees.sort((a, c) => a[1] - c[1]);
      for (const [x, y, h] of trees) P.pine(g, x, y, Math.max(5, h), FOREST, '#06080e');
    });

    // berge proche : herbes, roseaux, braseros
    st.bank = S.layer(0.8, (g, b) => {
      const ys = P.ridge(g, { x0: b.x0, x1: b.x1, base: lb + 3, amp: Math.max(2, H * 0.02), seed: 14, freq: 0.04, bottom: b.y1, color: '#0b0a18', light: '#1e1c36' });
      const at = (x) => ys[Math.max(0, Math.min(ys.length - 1, Math.round(x) - b.x0))];
      const rr = P.rng(41);
      for (let i = 0; i < W * 0.6; i++) {
        const x = rr.int(b.x0, b.x1);
        const y = rr.int(lb + 5, b.y1);
        P.rect(g, x, y, rr.int(2, 6), 1, rr.chance(0.4) ? '#16142a' : '#060510');
      }
      P.tufts(g, b.x0, b.x1, ys, ['#1a1a30', '#26243e', '#121226'], 6, 0.22, big ? 4 : 2);
      // roseaux à massette au bord de l'eau
      for (let i = 0; i < W / 14; i++) {
        const x = rr.int(b.x0, b.x1);
        const hgt = rr.int(big ? 6 : 3, big ? 12 : 6);
        P.rect(g, x, at(x) - hgt, 1, hgt, '#1c2a2a');
        if (rr.chance(0.6)) P.rect(g, x, at(x) - hgt, 1, big ? 3 : 2, '#3a2418');
      }
      for (let i = 0; i < W / 45; i++) {
        const x = rr.int(b.x0, b.x1);
        P.rock(g, x, at(x) + rr.int(3, Math.max(4, Math.round(H * 0.08))), rr.int(4, big ? 12 : 6), rr.int(2, big ? 5 : 3), ['#07060f', '#1a1830', '#34305a'], 60 + i);
      }
      // braseros sur leur pieu
      st.braz = [];
      for (const f of [0.1, 0.9]) {
        const x = Math.round(W * f);
        const y = at(x) - Math.max(5, Math.round(H * 0.05));
        P.rect(g, x - 1, y, big ? 2 : 1, at(x) - y + 2, '#1e1410');
        P.rect(g, x - (big ? 3 : 2), y - (big ? 3 : 2), big ? 7 : 4, big ? 3 : 2, '#2a2420');
        P.rect(g, x - (big ? 3 : 2), y - (big ? 3 : 2), big ? 7 : 4, 1, '#4a4038');
        st.braz.push({ x: x + (big ? 0 : 0), y: y - (big ? 3 : 2) });
      }
    });

    // premier plan : arbre mort à gauche, ronces et grille de fer à droite
    st.front = S.layer(1.25, (g, b) => {
      const base = H - Math.max(2, Math.round(H * 0.025));
      P.rect(g, b.x0, base, b.w, b.y1 - base, INK);
      P.tufts(g, b.x0, b.x1, base, [INK], 3, 0.45, Math.max(2, Math.round(H * 0.03)));
      const rr = P.rng(5);
      const U = Math.min(H, W * 1.3); // taille de référence : l'arbre ne mange pas un écran étroit
      const tx = Math.round(Math.min(W * 0.06, 20));
      const th = Math.max(2, Math.round(U * 0.03));
      P.rect(g, tx - th, Math.round(H * 0.55), th * 2, base - Math.round(H * 0.55), INK);
      for (let i = 0; i < th * 3; i++) P.px(g, tx - th + rr.int(0, th * 2), base - rr.int(0, 4), INK);
      deadTree(g, tx, Math.round(H * 0.56), Math.round(U * 0.16), -Math.PI * 0.42, th * 1.6, big ? 6 : 4, rr);
      deadTree(g, tx, Math.round(H * 0.66), Math.round(U * 0.12), -Math.PI * 0.12, th, big ? 5 : 3, rr);
      st.perch = { x: tx + Math.round(U * 0.07), y: Math.round(H * 0.66) - Math.round(U * 0.03) };
      // reflets de lune sur l'écorce
      P.line(g, tx + th - 1, Math.round(H * 0.6), tx + th - 1, base, '#1c1a30');
      // grille de fer forgé et pilier à droite
      const pw = Math.max(4, Math.round(W * 0.03));
      const gx = W - pw - Math.max(2, Math.round(W * 0.02));
      const ph = Math.round(U * 0.26);
      P.rect(g, gx, base - ph, b.x1 - gx, ph, INK);
      P.rect(g, gx - 1, base - ph - 2, pw + 2, 2, INK);
      P.rect(g, gx + Math.round(pw / 2) - 1, base - ph - 4, 3, 2, INK);
      P.px(g, gx, base - ph, '#1e1c36');
      for (let x = gx - 3; x > gx - Math.round(W * 0.1); x -= big ? 4 : 3) {
        const top = base - Math.round(U * 0.16) - (x % 2);
        P.rect(g, x, top, 1, base - top, INK);
        P.px(g, x, top - 1, INK);
        P.px(g, x - 1, top, INK);
        P.px(g, x + 1, top, INK);
      }
      P.rect(g, gx - Math.round(W * 0.1), base - Math.round(U * 0.12), Math.round(W * 0.1), 1, INK);
      P.rect(g, gx - Math.round(W * 0.1), base - Math.round(U * 0.04), Math.round(W * 0.1), 1, INK);
    });

    st.bat = (big ? BAT : BAT_S).map((rows) => P.spr(rows, { k: '#05040c' }));
    st.crowImg = (big ? CROW : CROW_S).map((rows) => P.spr(rows, { k: '#05040c' }));
    st.crowImgL = st.crowImg.map((c) => P.flip(c));
    st.perchImg = PERCH.map((rows) => P.spr(rows, { k: '#03030a', e: '#2a2a48', y: '#ffd25a' }, big ? 2 : 1));
    st.bats = Array.from({ length: W < 200 ? 2 : 4 }, (_, i) => ({ ph: i * 1.7 + r() * 2, sp: r.range(0.5, 0.9), rx: cw * r.range(0.2, 0.5), ry: hk * r.range(0.08, 0.18) }));
    st.glowT = glow(big ? 7 : 4, '#ff9a3c', 0.85);
    st.glowB = glow(big ? 12 : 6, '#ff8a2c', 0.8);
    st.glowW = glow(big ? 40 : 20, '#ffe2a0', 0.7);
    st.bellImg = P.outline(P.spr(big ? ['.ccc.', 'cyyyc', 'cyyhc', 'cyyhc', 'yyyyh', '..y..'] : ['.y.', 'yyh'], { c: '#c8963c', y: '#ffd27a', h: '#fff0b8' }), '#3a2414');

    st.embers = S.emitter({
      max: 50, rate: 5, warm: 3,
      spawn: (p) => {
        const bz = st.braz ? st.braz[(Math.random() * st.braz.length) | 0] : { x: 0, y: 0 };
        p.x = bz.x + (Math.random() - 0.5) * 3; p.y = bz.y - 2; p.vx = (Math.random() - 0.5) * 5; p.vy = -6 - Math.random() * 10;
        p.life = 0.8 + Math.random() * 1.4; p.c = Math.random() < 0.5 ? FIRE[1] : FIRE[2];
      },
      tick: (p, dt) => { p.vx += (Math.random() - 0.5) * 20 * dt; },
    });
    st.flies = S.emitter({
      max: Math.round(W / 14), rate: 1.5, warm: 6,
      spawn: (p) => {
        const left = Math.random() < 0.5;
        p.x = left ? Math.random() * (cx - gap) : cx + gap + Math.random() * (W - cx - gap);
        p.y = shoreY(p.x) - Math.random() * H * 0.08; p.vx = (Math.random() - 0.5) * 3; p.vy = (Math.random() - 0.5) * 2;
        p.life = 3 + Math.random() * 5; p.ph = Math.random() * 6;
      },
      draw: (g, p, x, y, S2) => { const v = Math.sin(S2.t * 2.4 + p.ph); if (v > 0.2) { g.fillStyle = v > 0.8 ? '#e8ff9a' : '#8ab84a'; g.fillRect(x, y, 1, 1); } },
    });
    st.rain = S.emitter({
      max: 160, rate: 0,
      spawn: (p) => { p.x = Math.random() * (W + 40) - 20; p.y = -4; p.vx = -18; p.vy = 150 + Math.random() * 60; p.life = H / 150 + 0.3; p.c = Math.random() < 0.5 ? '#3c3c74' : '#5a5a96'; },
      draw: (g, p, x, y) => { g.fillStyle = p.c; g.fillRect(x, y, 1, 3); },
    });
    st.sparks = S.emitter({
      max: 220, rate: 0, spawn: () => {},
      tick: (p, dt) => { p.vy += 30 * dt; p.vx *= 1 - dt * 0.8; },
      draw: (g, p, x, y) => {
        if (p.life < 0.25 && Math.floor(p.age * 20) % 2) return;
        g.fillStyle = p.life > p.max * 0.6 ? '#fff4c0' : p.c;
        g.fillRect(x, y, 1, 1);
      },
    });
    return st;
  },

  pulse(S, st, kind, data) {
    const d = data || {};
    if (kind === 'claim') st.wink = 1.2;
    if (kind === 'lightning') {
      // la foudre tombe près du château (sur la flèche quand le bluff est démasqué)
      const top = st.cs?.tops?.[d.truth ? 0 : 3] || { x: S.W * 0.3, y: S.H * 0.3 };
      const tx = top.x + (d.truth ? -S.W * 0.08 : 0);
      const pts = [[tx + (Math.random() - 0.5) * S.W * 0.2, -2]];
      const n = 7;
      for (let i = 1; i <= n; i++) {
        const k = i / n;
        pts.push([P.lerp(pts[0][0], tx, k) + (i < n ? (Math.random() - 0.5) * S.W * 0.06 : 0), P.lerp(-2, top.y, k)]);
      }
      st.bolt = { pts, t: 0.45, fork: Math.floor(n * 0.4) };
      st.flash = 1;
    }
    if (kind === 'bell') { st.bellT = 3; st.rings.push(0, -0.6, -1.2); kindCrows(S, st, 5); }
    if (kind === 'fall') { kindCrows(S, st, 12); st.bellT = Math.max(st.bellT, 2); st.rings.push(0, -0.6); }
    if (kind === 'revolt') { st.blaze = 4; st.flash = Math.max(st.flash, 0.5); }
    if (kind === 'poison') st.venom = 4;
    if (kind === 'gold') st.coins = 1.2;
    if (kind === 'win') { st.party = 6; st.bellT = 4; st.rings.push(0, -0.5, -1, -1.5); kindCrows(S, st, 8); }
  },

  frame(g, S, st) {
    const { W, H, t, dt } = S;
    const { big, wy, lb } = st;
    const storm = P.clamp(S.p.storm || 0);
    const party = st.party > 0;
    if (party) st.party -= dt;
    if (st.blaze > 0) st.blaze -= dt;
    if (st.venom > 0) st.venom -= dt;
    if (st.wink > 0) st.wink -= dt;
    if (st.coins > 0) st.coins -= dt;
    const blaze = P.clamp(st.blaze / 2);

    S.blit(g, st.sky);
    g.fillStyle = '#f4eed2';
    for (const s of st.tw) {
      const v = Math.sin(t * s.f + s.x);
      if (v < 0.45) continue;
      g.fillRect(s.x, s.y, 1, 1);
      if (v > 0.9 && big) { g.fillRect(s.x - 1, s.y, 3, 1); g.fillRect(s.x, s.y - 1, 1, 3); }
    }
    if (storm > 0.05) { g.globalAlpha = storm * 0.8; S.blit(g, st.stormSky); g.globalAlpha = 1; }
    S.blit(g, st.moon);
    const wind = 1 + storm * 3;
    st.cx1 = (st.cx1 || 0) + dt * 1.6 * wind;
    st.cx2 = (st.cx2 || 0) + dt * 4 * wind;
    st.cx3 = (st.cx3 || 0) + dt * 3 * wind;
    S.scroll(g, st.cloudsFar, st.cx1, H * 0.03, 0.04);
    const [mox, moy] = S.par(0.03);
    g.globalAlpha = 0.6;
    S.scroll(g, st.veilStrip, st.cx3, st.moonPos.y - st.moonPos.r * 1.5 + moy, 0.03);
    g.globalAlpha = 1;
    if (blaze > 0) { g.globalAlpha = blaze * 0.8; S.blit(g, st.redSky); g.globalAlpha = 1; }
    S.scroll(g, st.cloudsNear, st.cx2 + 80, H * 0.2, 0.07);
    S.blit(g, st.far);

    // éclair : zébrure et lueur
    if (st.bolt) {
      const b = st.bolt;
      b.t -= dt;
      if (b.t <= 0) st.bolt = null;
      else if (Math.floor(b.t * 30) % 3) {
        const [ox, oy] = S.par(0.2);
        for (let i = 0; i + 1 < b.pts.length; i++) {
          P.line(g, b.pts[i][0] + ox, b.pts[i][1] + oy, b.pts[i + 1][0] + ox, b.pts[i + 1][1] + oy, '#e8e8ff', big ? 2 : 1);
          P.line(g, b.pts[i][0] + ox + 1, b.pts[i][1] + oy, b.pts[i + 1][0] + ox + 1, b.pts[i + 1][1] + oy, '#8a8ae0');
        }
        const f = b.pts[b.fork];
        P.line(g, f[0] + ox, f[1] + oy, f[0] + ox + W * 0.06, f[1] + oy + H * 0.1, '#b8b8f0');
      }
    }
    // éclairs de chaleur quand la partie se tend
    if (storm > 0.4 && dt > 0) {
      st.thunder -= dt * storm;
      if (st.thunder <= 0) { st.thunder = 5 + Math.random() * 9; st.flash = Math.max(st.flash, 0.35); }
    }

    // le château
    S.blit(g, st.castle);
    const [cox, coy] = S.par(0.28);
    const cs = st.cs;
    // fenêtres : chacune vit sa vie ; en fête, tout s'allume ; une annonce les fait cligner
    for (const w of cs.windows) {
      if (t > w.next) { w.on = !w.on; w.next = t + 2 + Math.random() * (w.on ? 14 : 8); }
      let on = w.on || party || w.rose;
      if (st.wink > 0 && Math.floor(st.wink * 8) % 2 && !w.rose) on = !on;
      if (blaze > 0 && Math.random() < 0.2) on = true;
      if (!on) continue;
      const col = w.rose ? (Math.sin(t * 1.3) > 0 ? '#c8304e' : '#7a3aa0') : w.hot && Math.sin(t * 7 + w.x) > 0.6 ? WIN.hot : WIN.on;
      g.fillStyle = col;
      g.fillRect(w.x + cox, w.y + coy, w.w, w.h);
      if (big && !w.rose) { g.fillRect(w.x + cox, w.y + coy - 1, 1, 1); g.fillStyle = WIN.hi; g.fillRect(w.x + cox, w.y + coy, 1, 1); }
    }
    // lanternes du sentier
    for (const l of cs.lanterns) {
      g.fillStyle = Math.sin(t * 3 + l.x) > -0.6 ? WIN.on : WIN.hot;
      g.fillRect(l.x + cox, l.y + coy, 1, 1);
    }
    // bannières qui claquent au vent
    const flap = 5 + storm * 6 + (party ? 4 : 0);
    for (const f of cs.flags) {
      const x0 = f.x + cox;
      const y0 = f.y + coy;
      g.fillStyle = '#2a2040';
      g.fillRect(x0, y0 - f.pole, 1, f.pole + 1);
      for (let i = 1; i <= f.len; i++) {
        const k = i / f.len;
        const yo = Math.round(Math.sin(t * flap - i * 0.7) * Math.min(1.6, i * 0.35));
        const fy = y0 - f.pole + yo;
        const notch = i >= f.len - 1 && f.h >= 3;
        g.fillStyle = BANNER[Math.sin(t * flap - i * 0.7 + 1) > 0.3 ? 1 : 0];
        g.fillRect(x0 + i, fy, 1, f.h);
        if (f.h >= 3) { g.fillStyle = BANNER[2]; g.fillRect(x0 + i, fy + (f.h >> 1), 1, 1); }
        if (notch) { g.fillStyle = BANNER[0]; g.fillRect(x0 + i, fy + (f.h >> 1), 1, 1); }
        if (k === 1 && f.big) { g.fillStyle = BANNER[2]; g.fillRect(x0 + i, fy, 1, 1); }
      }
    }
    // la cloche
    if (cs.bell) {
      const sw = st.bellT > 0 ? Math.round(Math.sin(t * 9) * (big ? 1.4 : 1)) : 0;
      g.drawImage(st.bellImg, cs.bell.x + cox - (st.bellImg.width >> 1) + sw, cs.bell.y + coy - 1);
      if (st.bellT > 0) {
        st.bellT -= dt;
        for (let i = 0; i < st.rings.length; i++) {
          st.rings[i] += dt;
          const a = st.rings[i];
          if (a <= 0 || a > 1.6) continue;
          g.globalAlpha = 1 - a / 1.6;
          P.ring(g, cs.bell.x + cox, cs.bell.y + coy, Math.round(3 + a * (big ? 40 : 20)), '#ffd27a');
          g.globalAlpha = 1;
        }
      } else st.rings.length = 0;
    }
    // torches de la porte
    const tv = 1 + blaze * 1.2 + (party ? 0.4 : 0);
    for (let i = 0; i < cs.torches.length; i++) {
      const tq = cs.torches[i];
      g.globalAlpha = 0.45;
      g.drawImage(st.glowT, tq.x + cox - (st.glowT.width >> 1), tq.y + coy - (st.glowT.height >> 1) - 1);
      g.globalAlpha = 1;
      flame(g, tq.x + cox, tq.y + coy, 1, t, 3 + i, tv);
    }
    // chauves-souris en huit autour du donjon
    const keep = cs.tops[2] || { x: st.cx, y: st.ply - st.hk * 0.5 };
    for (const b of st.bats) {
      const a = t * b.sp + b.ph;
      const x = keep.x + Math.cos(a) * b.rx + cox;
      const y = keep.y - st.hk * 0.08 + Math.sin(a * 2) * b.ry + coy;
      g.drawImage(st.bat[Math.floor(t * 8 + b.ph) % 2], Math.round(x), Math.round(y));
    }
    // fête : gerbes d'étincelles dorées sur les tours ; or : quelques paillettes
    if ((party || st.coins > 0) && dt > 0) {
      const n = party ? 3 : 1;
      for (let k = 0; k < n; k++) {
        const tp = cs.tops[(Math.random() * cs.tops.length) | 0];
        st.sparks.add(party ? 4 : 2, (p) => {
          const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
          const v = (big ? 34 : 18) * (0.4 + Math.random() * 0.6);
          p.x = tp.x; p.y = tp.y; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v;
          p.life = p.max = 0.6 + Math.random() * 0.8; p.c = Math.random() < 0.5 ? '#ffd27a' : '#e0b050';
        });
      }
    }
    st.sparks.step(dt);
    st.sparks.draw(g, 0.28);

    // corbeaux : passages de temps en temps, nuées sur événement
    st.nextCrow -= dt;
    if (st.nextCrow <= 0 && st.crows.length < 6) {
      st.nextCrow = 6 + Math.random() * 10;
      const y = H * (0.08 + Math.random() * 0.22);
      const dir = Math.random() < 0.5 ? 1 : -1;
      for (let i = 0; i < 3; i++) st.crows.push({ x: dir > 0 ? -8 - i * 7 : W + 8 + i * 7, y: y + Math.abs(i - 1) * 3, vx: dir * (12 + Math.random() * 4), vy: 0, ph: i });
    }
    const [bx, by] = S.par(0.2);
    for (let i = st.crows.length - 1; i >= 0; i--) {
      const c = st.crows[i];
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy *= 1 - dt * 0.6;
      if (c.x > W + 20 || c.x < -40 || c.y < -10) { st.crows.splice(i, 1); continue; }
      const img = (c.vx < 0 ? st.crowImgL : st.crowImg)[Math.floor(t * 7 + c.ph) % 3];
      g.drawImage(img, Math.round(c.x) + bx, Math.round(c.y) + by);
    }

    // les douves : reflet ondulant, scintillement de lune
    S.blit(g, st.water);
    const rf = st.refl;
    const L = st.water;
    const [wox, woy] = S.par(0.28);
    for (let j = 0; j < rf.h; j++) {
      const dx = Math.round(Math.sin(t * 1.8 + j * 0.75) * Math.min(2, j * 0.12 + 0.4));
      g.drawImage(rf.c, 0, j, rf.c.width, 1, -L.mx + wox + dx, wy + j + woy, rf.c.width, 1);
    }
    const mxs = st.moonPos.x + mox;
    for (let j = 2; j < lb - wy; j += 2) {
      const w = Math.round((1 + Math.sin(t * 2.2 + j * 1.3)) * (big ? 3 : 2) * (1 - j / (lb - wy) * 0.4));
      if (w <= 0) continue;
      g.fillStyle = j % 4 ? MOON.mid : '#8a86b8';
      g.fillRect(mxs - (w >> 1) + Math.round(Math.sin(t + j) * 2) + wox, wy + j + woy, w, 1);
    }
    // braises de la porte reflétées
    g.fillStyle = WIN.hot;
    for (const tq of cs.torches) if (Math.sin(t * 5 + tq.x) > -0.3) g.fillRect(tq.x + wox, wy + (wy - tq.y) - 2 + woy, 1, 2);
    // brume des douves (et brume empoisonnée)
    g.globalAlpha = 0.7;
    S.scroll(g, st.mist, t * 3, wy - st.mist.height * 0.6, 0.28);
    g.globalAlpha = 1;
    if (st.venom > 0) {
      g.globalAlpha = P.clamp(st.venom / 1.5) * 0.9;
      S.scroll(g, st.venomStrip, t * 6, wy - st.venomStrip.height * 0.3, 0.28);
      g.globalAlpha = 1;
      if (Math.random() < 0.6) {
        g.fillStyle = VENOM[2];
        g.fillRect(st.cx + (Math.random() - 0.5) * st.cw * 1.4 + wox, wy + 2 + Math.random() * (lb - wy - 4) + woy, 1, 1);
      }
    }

    S.blit(g, st.forest);
    st.flies.step(dt);
    st.flies.draw(g, 0.45);
    g.globalAlpha = 0.55;
    S.scroll(g, st.mist, -t * 5 + 50, lb - st.mist.height * 0.8, 0.5);
    g.globalAlpha = 1;

    // berge et braseros
    S.blit(g, st.bank);
    const [kx, ky] = S.par(0.8);
    for (let i = 0; i < st.braz.length; i++) {
      const bz = st.braz[i];
      g.globalAlpha = 0.4 + blaze * 0.3;
      g.drawImage(st.glowB, bz.x + kx - (st.glowB.width >> 1), bz.y + ky - (st.glowB.height >> 1) - 2);
      g.globalAlpha = 1;
      flame(g, bz.x + kx, bz.y + ky, big ? 2 : 1, t, 9 + i, tv);
    }
    st.embers.rate = 5 + blaze * 30 + (party ? 10 : 0);
    st.embers.step(dt);
    st.embers.draw(g, 0.8);
    st.rain.rate = storm > 0.3 ? (storm - 0.3) * 160 : 0;
    st.rain.step(dt);

    S.blit(g, st.front);
    // corbeau perché sur l'arbre mort : il tourne la tête de temps en temps
    const [fx, fy] = S.par(1.25);
    const pose = Math.floor(t / 3.7) % 3 === 1 ? 1 : 0;
    g.drawImage(st.perchImg[pose], st.perch.x + fx - (st.perchImg[0].width >> 1), st.perch.y + fy - st.perchImg[0].height);
    st.rain.draw(g, 1);

    // éclats de lumière sur tout le décor
    if (st.flash > 0) {
      g.globalAlpha = st.flash * 0.45;
      g.fillStyle = '#d8d8ff';
      g.fillRect(0, 0, W, H);
      g.globalAlpha = 1;
      st.flash = Math.max(0, st.flash - dt * 2.5);
    }
    if (party) {
      g.globalAlpha = 0.18 + Math.sin(t * 6) * 0.06;
      g.drawImage(st.glowW, st.cx + cox - (st.glowW.width >> 1), st.ply - st.hk * 0.3 + coy - (st.glowW.height >> 1));
      g.globalAlpha = 1;
    }
  },
};

// une nuée de corbeaux s'envole des toits
function kindCrows(S, st, n) {
  const tops = st.cs?.tops || [{ x: S.W / 2, y: S.H * 0.3 }];
  for (let i = 0; i < n; i++) {
    const tp = tops[(Math.random() * tops.length) | 0];
    st.crows.push({ x: tp.x + (Math.random() - 0.5) * 10, y: tp.y - 2, vx: (Math.random() - 0.5) * 50, vy: -14 - Math.random() * 18, ph: Math.random() * 3 });
  }
}
