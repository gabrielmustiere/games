/* Décor de FRÉQUENCE : la station de radio pirate, une nuit claire sur la colline.
   Grand pylône émetteur en treillis (feux rouges qui clignotent) d'où s'échappent des ondes, cabane-studio
   éclairée avec son enseigne « ON AIR », paraboles, la ville qui scintille dans la vallée, collines en
   plusieurs plans, lune, étoiles, satellite et avion, voitures sur la route, lucioles, herbes au premier plan.
   Paramètre : signal (0..1) — intensité des ondes. Événements : clue (salve d'ondes), lock (l'enseigne
   s'affole), reveal { pts } (4 = grandes ondes dorées et étoiles filantes, 0 = friture), win, over. */
import * as P from '../pix.js';

const SKY = [[0, '#05071a'], [0.3, '#0a1030'], [0.56, '#121a46'], [0.76, '#1f2a5e'], [0.9, '#34397a'], [1, '#5a4386']];
const C = {
  far: '#19214f', farL: '#2b3876',
  mid: '#111a3e', midL: '#26336c',
  hill: '#0b1230', hillL: '#2a3a78',
  near: '#070b20', nearL: '#1a2656',
  ink: '#04050f',
  steel: '#1d2349', steelL: '#4c5a94', steelH: '#9fb2ea',
  red: '#ff3b3b', redL: '#ffc0b0', redD: '#5a1424',
  amber: '#ffb347', amberL: '#ffe7a8', amberD: '#8a4a1e',
  moon: '#f4ecd0', moonD: '#c9bf9c',
};
const WAVE = ['#e8fdff', '#73eff7', '#41a6f6', '#2b62b0', '#24316a'];
const GOLD = ['#fff3c4', '#ffcd75', '#f09a3c', '#a8561e', '#4a2a4a'];
const CUE = ['#ffffff', '#c8fbff', '#73eff7', '#41a6f6', '#2b4a8a'];

// Pylône en treillis : pied (x, base), haut du treillis `top`, sommet du mât `mast`. Renvoie les feux.
function pylon(g, x, base, top, mast) {
  const h = base - top;
  const bw = Math.max(4, Math.round(h * 0.15));
  const tw = Math.max(1, Math.round(h * 0.024));
  const hw = (y) => tw + (bw - tw) * ((y - top) / h);
  const n = Math.max(4, Math.round(h / 15));
  const ys = [];
  for (let i = 0; i <= n; i++) ys.push(Math.round(base - h * (1 - Math.pow(1 - i / n, 1.35))));
  // haubans pointillés, de part et d'autre
  const hy = Math.round(top + h * 0.18);
  for (const s of [-1, 1]) {
    const ax = x + s * Math.round(h * 0.75);
    const ay = base + Math.round(h * 0.05);
    const len = Math.max(Math.abs(ax - x), Math.abs(ay - hy));
    for (let k = 0; k <= len; k += 2) P.px(g, x + ((ax - x) * k) / len, hy + ((ay - hy) * k) / len, '#1f2a5c');
  }
  // croisillons (derrière), traverses, montants
  for (let i = 0; i < n; i++) {
    const y0 = ys[i];
    const y1 = ys[i + 1];
    P.line(g, x - hw(y0), y0, x + hw(y1), y1, C.steel);
    P.line(g, x + hw(y0), y0, x - hw(y1), y1, C.steel);
    P.line(g, x - hw(y0) + 1, y0, x + hw(y0) - 1, y0, C.steelL);
    if (i % 2 === 0 && y0 - y1 > 6) {
      const ym = Math.round((y0 + y1) / 2);
      P.line(g, x - hw(ym) + 1, ym, x + hw(ym) - 1, ym, C.steel);
    }
  }
  P.line(g, x - bw, base, x - tw, top, C.steelL);
  P.line(g, x + bw, base, x + tw, top, C.steelH);
  // montants doublés dans la moitié basse
  P.line(g, x - bw + 1, base, x - tw - 1 + Math.round(bw * 0.5), base - Math.round(h * 0.5), C.steel);
  P.line(g, x + bw - 1, base, x + tw + 1 - Math.round(bw * 0.5), base - Math.round(h * 0.5), C.steelL);
  // reflets de lune sur les traverses, côté droit
  for (const y of ys) P.px(g, x + hw(y) - 1, y, C.steelH);
  // plate-forme, panneaux d'émission, mât
  P.rect(g, x - tw - 3, top - 1, tw * 2 + 7, 2, C.steelL);
  P.rect(g, x - tw - 3, top - 1, tw * 2 + 7, 1, C.steelH);
  for (let k = -tw - 3; k <= tw + 3; k += 2) P.px(g, x + k, top - 2, C.steelL);
  for (const s of [-1, 1]) {
    const px = s < 0 ? x - tw - 3 : x + tw + 2;
    P.rect(g, px, top + 1, 2, 6, C.steel);
    P.rect(g, px + (s < 0 ? 0 : 1), top + 1, 1, 6, C.steelH);
    P.rect(g, px, top + 9, 2, 4, C.steel);
  }
  P.rect(g, x, mast, 1, top - mast, C.steelH);
  for (let y = mast + 3; y < top - 1; y += 4) { P.px(g, x - 1, y, C.steelL); P.px(g, x + 1, y, C.steelL); }
  const y1 = Math.round(top + h * 0.36);
  const y2 = Math.round(top + h * 0.7);
  return [
    { x, y: mast - 1, big: true, ph: 0 },
    { x: Math.round(x - hw(y1)) - 1, y: y1, ph: 0.5 },
    { x: Math.round(x + hw(y1)) + 1, y: y1, ph: 0.5 },
    { x: Math.round(x - hw(y2)) - 1, y: y2, ph: 0 },
    { x: Math.round(x + hw(y2)) + 1, y: y2, ph: 0 },
  ];
}

// Parabole orientée vers le ciel : rayon r, angle a (radians)
function dish(g, x, base, r, a) {
  const cy = base - Math.round(r * 0.9);
  P.rect(g, x - 2, base - 2, 5, 2, C.steel);
  P.rect(g, x, cy, 1, base - cy, C.steelL);
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const ry = r * 0.42;
  P.paint(g, x - r - 2, cy - r - 2, 2 * r + 5, 2 * r + 5, (px, py) => {
    const dx = px - x;
    const dy = py - cy;
    const u = dx * ca + dy * sa;
    const v = -dx * sa + dy * ca;
    const e = (u * u) / (r * r) + (v * v) / (ry * ry);
    if (e > 1) return null;
    if (e > 0.72) return v < 0 ? C.steelH : C.steelL;
    if (v >= 0) return C.steel;
    return (u + r) / (2 * r) > P.bayer(px, py) * 1.3 ? '#7f90c8' : '#5a6aa4';
  });
  // bras et tête de réception
  const nx = sa;
  const ny = -ca;
  P.line(g, x - ca * r * 0.7, cy - sa * r * 0.7, x + nx * r * 0.8, cy + ny * r * 0.8, C.steelL);
  P.line(g, x + ca * r * 0.7, cy + sa * r * 0.7, x + nx * r * 0.8, cy + ny * r * 0.8, C.steel);
  P.rect(g, x + nx * r * 0.8 - 1, cy + ny * r * 0.8 - 1, 2, 2, C.steelH);
}

// Cabane-studio en planches, toit de tôle. Renvoie la fenêtre, l'emplacement de l'enseigne.
function cabin(g, x, base, w) {
  const h = Math.round(w * 0.58);
  const x0 = Math.round(x - w / 2);
  const y0 = base - h;
  P.rect(g, x0, y0, w, h, '#3a2418');
  for (let xx = x0; xx < x0 + w; xx += 3) P.rect(g, xx, y0, 1, h, '#2a1810');
  P.rect(g, x0, y0, 1, h, '#5a3a26');
  P.rect(g, x0 + w - 2, y0, 2, h, '#1c100a');
  P.rect(g, x0, base - 1, w, 1, '#1c100a');
  // toit à une pente en tôle ondulée
  const rh = Math.max(3, Math.round(w * 0.2));
  for (let i = 0; i <= rh; i++) {
    const y = y0 - rh + i;
    const ex = Math.round((i / rh) * 2);
    P.rect(g, x0 - 2 - ex, y, w + 4 + ex * 2 - Math.round(((rh - i) / rh) * w * 0.25), 1, i === 0 ? '#6c7aa8' : i % 2 ? '#3a4270' : '#4c5688');
  }
  // conduit de poêle
  P.rect(g, x0 + Math.round(w * 0.2), y0 - rh - 4, 2, 4, '#4c5688');
  P.px(g, x0 + Math.round(w * 0.2), y0 - rh - 4, '#8a96c4');
  // porte entrouverte : lumière chaude
  const dw = Math.max(3, Math.round(w * 0.2));
  const dh = Math.round(h * 0.75);
  const dx = x0 + Math.round(w * 0.12);
  P.rect(g, dx, base - dh, dw, dh, C.amberD);
  P.rect(g, dx + 1, base - dh + 1, dw - 2, dh - 1, C.amber);
  P.rect(g, dx + dw - 2, base - dh + 1, 1, dh - 1, '#2a1810');
  // tapis de lumière devant la porte
  P.veil(g, dx - 3, base, dw + 8, 5, C.amberD, (px, py) => 0.55 - (py - base) * 0.12 - Math.abs(px - dx - dw / 2) * 0.06);
  // fenêtre (le contenu est dessiné à chaque image : on y voit l'animateur bouger)
  const ww = Math.max(5, Math.round(w * 0.32));
  const wh = Math.max(4, Math.round(h * 0.42));
  const wx = x0 + w - ww - Math.max(2, Math.round(w * 0.12));
  const wy = y0 + Math.max(2, Math.round(h * 0.22));
  P.rect(g, wx - 1, wy - 1, ww + 2, wh + 2, '#5a3a26');
  P.rect(g, wx - 1, wy + wh + 1, ww + 2, 1, '#8a6a4a');
  // câble d'antenne sur le toit
  return { win: { x: wx, y: wy, w: ww, h: wh }, sign: { x: x0 + Math.round(w * 0.5), y: y0 - rh - 1 }, roof: { x: x0 + w - 3, y: y0 - rh + 1 } };
}

function signSprite(on) {
  const txt = 'ON AIR';
  const tw = P.textW(txt);
  const w = tw + 6;
  const [c, g] = P.mk(w, 13);
  P.rect(g, 0, 0, w, 9, '#14040a');
  P.rect(g, 1, 1, w - 2, 7, on ? '#c8202e' : '#3a0e16');
  if (on) { P.rect(g, 1, 1, w - 2, 1, '#ff6a5a'); P.rect(g, 1, 7, w - 2, 1, '#8a1020'); }
  P.text(g, txt, 3, 2, on ? '#fff3e8' : '#6a2a34');
  P.rect(g, 3, 9, 1, 4, '#22140e');
  P.rect(g, w - 4, 9, 1, 4, '#22140e');
  return c;
}

// Arc d'ondes de part et d'autre du mât : rayon rr, couleur, épaisseur, pointillés (pas)
function arcs(g, cx, cy, rr, col, th, step) {
  if (rr < 2) return;
  g.fillStyle = col;
  const a0 = -1.05;
  const a1 = 0.55;
  const n = Math.ceil(rr * (a1 - a0));
  for (let i = 0; i <= n; i += step) {
    const a = a0 + ((a1 - a0) * i) / n;
    const dx = Math.round(Math.cos(a) * rr);
    const dy = Math.round(Math.sin(a) * rr);
    g.fillRect(cx + dx, cy + dy, th, th);
    g.fillRect(cx - dx - th + 1, cy + dy, th, th);
  }
}

export default {
  focus: [0.5, 0.4],

  init(S) {
    const { W, H } = S;
    const r = S.rand;
    const hz = Math.round(H * 0.66); // fond de la vallée : la ville
    const px = Math.round(W * 0.5); // pied du pylône
    const hillTop = Math.round(H * 0.6);
    const top = Math.round(H * 0.2); // haut du treillis
    const mast = Math.round(H * 0.115); // sommet du mât
    const st = {
      hz, px, hillTop, top, mast, salvo: [], meteors: [], noise: 0, lock: 0, glow: 0, glowCol: '#ffcd75', boost: 0,
      winT: 0, win: 0,
    };
    st.moon = { x: Math.round(W * 0.8), y: Math.round(H * 0.11), r: Math.max(4, Math.round(Math.min(W, H) * 0.035)) };

    // --- ciel : dégradé tramé, voie lactée, halo de la ville
    st.sky = S.layer(0, (g, b) => {
      P.vgrad(g, b.x0, b.y0, b.w, hz - b.y0 + 2, SKY);
      P.rect(g, b.x0, hz + 2, b.w, b.y1 - hz, C.far);
      // voie lactée : bande diagonale de brume
      P.veil(g, b.x0, b.y0, b.w, hz * 0.75 - b.y0, '#1d2862', (x, y) => {
        const d = Math.abs((y - H * 0.05) - (x - W * 0.1) * -0.45) / (H * 0.09);
        return d < 1 ? (1 - d) * 0.32 * (0.4 + P.fbm2(x * 0.06, y * 0.06, 3) * 1.1) : 0;
      });
      const rr = P.rng(31);
      for (let i = 0; i < (W * H) / 150; i++) {
        const x = rr.range(b.x0, b.x1);
        const y = H * 0.05 + (x - W * 0.1) * -0.45 + rr.range(-1, 1) * rr() * H * 0.08;
        if (y > b.y0 && y < hz * 0.75) P.px(g, x, y, rr.pick(['#4a5a9a', '#6a7ab8', '#2e3a7a']));
      }
      // halo orangé au-dessus de la ville
      P.veil(g, b.x0, hz - H * 0.16, b.w, H * 0.16 + 2, '#4a3a7a', (x, y) => (1 - (hz - y) / (H * 0.16)) * 0.7);
      P.veil(g, b.x0, hz - H * 0.07, b.w, H * 0.07 + 2, '#7a4a7a', (x, y) => (1 - (hz - y) / (H * 0.07)) * 0.5);
    });
    st.stars = S.layer(0.02, (g, b) => {
      P.stars(g, b.x0, b.y0, b.w, hz * 0.85, Math.round((W * H) / 230), 17, ['#e8f0ff', '#a9c4ff', '#ffe7a8', '#6a7ab8'], 0.05);
    });
    st.tw = Array.from({ length: Math.round(W / 9) }, () => ({ x: r.int(0, W), y: Math.round(r() * r() * hz * 0.8), ph: r.range(0, 7), f: r.range(1.2, 3) }));

    // --- la lune, ses cratères, son halo
    st.moonL = S.layer(0.03, (g) => {
      const { x, y, r: R } = st.moon;
      P.veil(g, x - R * 4, y - R * 4, R * 8, R * 8, '#3a4a8a', (qx, qy) => {
        const d = Math.hypot(qx - x, qy - y) / (R * 4);
        return d < 1 ? (1 - d) * (1 - d) * 0.55 : 0;
      });
      P.ball(g, x, y, R, [C.moonD, '#ded4b0', C.moon, '#fffaf0'], { lx: 0.5, ly: -0.5 });
      P.px(g, x - Math.round(R * 0.3), y - Math.round(R * 0.2), C.moonD);
      P.rect(g, x + Math.round(R * 0.2), y + Math.round(R * 0.25), 2, 1, C.moonD);
      P.px(g, x - Math.round(R * 0.5), y + Math.round(R * 0.4), C.moonD);
    });

    // --- voiles de nuages éclairés par la lune
    st.clouds = S.strip(Math.max(260, W), Math.round(H * 0.16), (g, w, h) => {
      for (let i = 0; i < 4; i++) {
        const cw = r.int(36, 80);
        P.cloud(g, r.int(cw, w - cw), r.int(6, h - 6), cw, r.int(3, 6), ['#1a2456', '#243070', '#3a4a8e'], 60 + i);
      }
    });

    // --- massif lointain
    st.far = S.layer(0.12, (g, b) => {
      P.ridge(g, { x0: b.x0, x1: b.x1, base: hz + 1, amp: H * 0.13, seed: 9, freq: 0.008, oct: 3, peak: 0.3, bottom: hz + 6, color: C.far, light: C.farL });
    });

    // --- la ville dans la vallée
    st.lights = [];
    st.beacons = [];
    st.city = S.layer(0.2, (g, b) => {
      const rr = P.rng(77);
      let x = b.x0;
      while (x < b.x1) {
        const w = rr.int(4, 10);
        const center = 1 - Math.min(1, Math.abs(x - W * 0.5) / (W * 0.6));
        const h = Math.round(rr.int(3, 8) + center * rr.int(0, 12) * Math.min(1.3, H / 280));
        const lights = P.building(g, x, hz + 3, w, h, {
          wall: '#0f1538', dark: '#0a0e28', light: '#1c2558', win: '#0c1130',
          lit: ['#ffcd75', '#ffb347', '#fff3c4', '#ffcd75', '#73eff7'], seed: rr.int(1, 999), litP: 0.32, cell: 2, roof: false,
        });
        for (const l of lights) if (rr() < 0.2) st.lights.push(l);
        if (h > 12 && rr() < 0.6) st.beacons.push({ x: x + (w >> 1), y: hz + 3 - h - 1, ph: rr.range(0, 3) });
        x += w + (rr() < 0.25 ? rr.int(1, 4) : 0);
      }
      P.rect(g, b.x0, hz + 3, b.w, b.y1 - hz, '#0c1130');
      // lampadaires de la vallée
      for (let i = b.x0; i < b.x1; i += rr.int(5, 11)) P.px(g, i, hz + 4 + rr.int(0, 2), rr.pick(['#ffb347', '#ffcd75', '#8a4a1e']));
    });
    st.lights = st.lights.slice(0, Math.round(W / 4));

    // --- collines intermédiaires, sapins, route
    st.road = [];
    st.mid = S.layer(0.32, (g, b) => {
      const ys = P.ridge(g, { x0: b.x0, x1: b.x1, base: hz + H * 0.075, amp: H * 0.09, seed: 21, freq: 0.011, oct: 3, bottom: b.y1, color: C.mid, light: C.midL, depth: 5 });
      const rr = P.rng(8);
      for (let i = 0; i < W / 14; i++) {
        const x = rr.int(b.x0, b.x1 - 1);
        P.pine(g, x, ys[x - b.x0] + 2, rr.int(5, 10), ['#0a1130', '#111a3e', '#1f2c62'], '#0a1130');
      }
      // la route en lacets
      for (let x = b.x0; x < b.x1; x++) {
        const y = ys[x - b.x0] + Math.round(H * 0.03 + Math.sin(x * 0.045) * H * 0.012);
        st.road[x - b.x0] = y;
        if (x % 2 === 0) P.px(g, x, y + 1, '#1c2654');
      }
      st.roadX0 = b.x0;
    });
    st.cars = Array.from({ length: Math.max(2, Math.round(W / 140)) }, (_, i) => ({ x: r.range(0, W), v: r.range(5, 10) * (i % 2 ? -1 : 1) }));

    // --- la colline de la station : pylône, cabane, paraboles
    const hillY = (x) => Math.round(hillTop + Math.pow(Math.abs(x - px) / Math.max(W * 0.33, H * 0.42), 1.7) * H * 0.3 + (P.fbm1(x * 0.05, 7) - 0.5) * 3);
    const h = hillTop - top;
    const bw = Math.max(4, Math.round(h * 0.15));
    const cw = Math.max(18, Math.round(Math.min(W * 0.075, H * 0.11)));
    const cx = px + bw + Math.round(cw * 0.65) + 3;
    st.main = S.layer(0.5, (g, b) => {
      for (let x = b.x0; x < b.x1; x++) {
        const y = Math.min(b.y1, hillY(x));
        P.rect(g, x, y, 1, b.y1 - y, C.hill);
        P.px(g, x, y, x > px ? C.hillL : C.midL);
        if (P.hash(x, 3, 5) < 0.4) P.px(g, x, y + 1, C.hillL);
      }
      // herbes et pierres sur la colline
      const rr = P.rng(12);
      for (let i = 0; i < W / 5; i++) {
        const x = rr.int(b.x0, b.x1);
        const y = hillY(x) + rr.int(1, 10);
        P.rect(g, x, y, rr.int(1, 3), 1, rr.pick(['#16204a', '#0e1638', '#1f2c62']));
      }
      // clair de lune sur le versant droit, sentier vers le studio
      P.veil(g, px, hillTop, W * 0.4, H * 0.3, '#16214e', (x, y) => (y > hillY(x) + 1 ? 0.5 - (y - hillY(x)) / (H * 0.25) : 0));
      for (let k = 0; k < 1; k += 0.004) {
        const x = Math.round(px + bw + 4 + Math.sin(k * 7) * W * 0.04 + k * W * 0.08);
        const y = Math.round(hillY(px + bw + 4) + 2 + k * H * 0.3);
        if (y < b.y1 && y > hillY(x)) { P.px(g, x, y, '#1c2754'); P.px(g, x + 1, y, '#141d44'); }
      }
      P.tufts(g, b.x0, b.x1, Array.from({ length: b.w }, (_, i) => hillY(b.x0 + i) + 1), ['#1f2c62', '#16204a', '#2a3a78'], 9, 0.35, 3);
      for (let i = 0; i < 6; i++) {
        const x = Math.round(px + (rr() - 0.5) * W * 0.5);
        P.rock(g, x, hillY(x) + 3 + rr.int(0, 6), rr.int(4, 7), rr.int(2, 4), ['#0a1028', '#1a244e', '#2e3c78'], i + 3);
      }
      st.lamps = pylon(g, px, hillTop + 1, top, mast);
      // socle du pylône
      P.rect(g, px - bw - 2, hillTop, bw * 2 + 5, 2, '#2a3160');
      P.rect(g, px - bw - 2, hillTop, bw * 2 + 5, 1, '#4c5a94');
      // paraboles
      const dr = Math.max(4, Math.round(cw * 0.33));
      const dx1 = px - bw - dr - 6;
      dish(g, dx1, hillY(dx1) + 1, dr, 0.55);
      const dx2 = cx + Math.round(cw * 0.5) + dr + 3;
      dish(g, dx2, hillY(dx2) + 1, Math.max(3, dr - 2), -0.35);
      st.cab = cabin(g, cx, hillY(cx) + 1, cw);
      // câble du studio vers le pylône (chaînette)
      const ax = st.cab.roof.x;
      const ay = st.cab.roof.y;
      const bx = px + Math.round(bw * 0.4);
      const by = Math.round(hillTop - h * 0.3);
      for (let k = 0; k <= 1; k += 1 / Math.max(8, Math.abs(ax - bx) * 1.5)) {
        const xx = ax + (bx - ax) * k;
        const yy = ay + (by - ay) * k + Math.sin(k * Math.PI) * 4;
        P.px(g, xx, yy, '#2a3160');
      }
      // un petit groupe électrogène, des caisses
      P.rect(g, cx - Math.round(cw * 0.5) - 6, hillY(cx - Math.round(cw * 0.5) - 6) - 3, 5, 4, '#3a4270');
      P.rect(g, cx - Math.round(cw * 0.5) - 6, hillY(cx - Math.round(cw * 0.5) - 6) - 3, 5, 1, '#6c7aa8');
    });
    st.signOn = signSprite(true);
    st.signOff = signSprite(false);

    // --- pentes du premier plan, sapins, clôture
    st.near = S.layer(0.8, (g, b) => {
      const ys = P.ridge(g, { x0: b.x0, x1: b.x1, base: H * 0.95, amp: H * 0.17, seed: 44, freq: 0.012, oct: 3, bottom: b.y1, color: C.near, light: C.nearL, depth: 4 });
      // creuser le milieu : la vue reste dégagée sur la station
      for (let x = b.x0; x < b.x1; x++) {
        const f = Math.abs(x - px) / (W * 0.5);
        if (f < 0.42) {
          const dip = Math.round((0.42 - f) * H * 0.22);
          g.clearRect(x, ys[x - b.x0], 1, dip);
          ys[x - b.x0] += dip;
          P.px(g, x, ys[x - b.x0], C.nearL);
        }
      }
      const rr = P.rng(5);
      for (let i = 0; i < W / 30; i++) {
        const x = rr() < 0.5 ? rr.int(b.x0, Math.round(W * 0.22)) : rr.int(Math.round(W * 0.8), b.x1 - 1);
        P.pine(g, x, ys[x - b.x0] + 3, rr.int(12, 24), ['#04071a', '#070b20', '#16204a'], '#04071a');
      }
      // clôture de piquets et barbelés à gauche
      let prev = null;
      for (let x = b.x0 + 4; x < W * 0.3; x += 9) {
        const y = ys[x - b.x0];
        P.rect(g, x, y - 7, 1, 8, '#2a1c18');
        P.px(g, x, y - 7, '#5a3a2a');
        if (prev) { P.line(g, prev[0], prev[1] - 5, x, y - 5, '#1a2048'); P.line(g, prev[0], prev[1] - 2, x, y - 2, '#1a2048'); }
        prev = [x, y];
      }
    });

    // --- herbes hautes du premier plan (deux images pour le vent)
    const grass = (seed) => S.layer(1.2, (g, b) => {
      const rr = P.rng(seed);
      P.rect(g, b.x0, H - 2, b.w, b.y1 - H + 3, C.ink);
      for (let x = b.x0; x < b.x1; x++) {
        if (rr.chance(0.5)) continue;
        const edge = Math.min(1, Math.abs(x - px) / (W * 0.45));
        const hgt = Math.round(H * 0.02 + P.fbm1(x * 0.08, 12) * H * 0.1 * (0.4 + edge));
        const lean = Math.round(P.noise1(x * 0.2, seed) * 3 - 1);
        P.line(g, x, H, x + lean, H - hgt, rr.chance(0.25) ? '#0e1a2e' : C.ink);
        if (rr.chance(0.08)) P.px(g, x + lean, H - hgt - 1, '#2a3a5a');
      }
    });
    st.grass = [grass(1), grass(2)];

    // --- lucioles
    st.flies = S.emitter({
      max: Math.max(8, Math.round(W / 14)), rate: 3, warm: 6,
      spawn: (p) => {
        p.x = r.range(0, W); p.y = r.range(H * 0.7, H * 0.97); p.vx = r.range(-3, 3); p.vy = r.range(-2, 1);
        p.life = r.range(3, 7); p.ph = r.range(0, 6); p.f = r.range(2, 4);
      },
      tick: (p, dt) => { p.vx += (Math.random() - 0.5) * dt * 6; p.vy += (Math.random() - 0.5) * dt * 6; },
      draw: (g, p, x, y, S2) => {
        const v = Math.sin(S2.t * p.f + p.ph);
        if (v < -0.2) return;
        g.fillStyle = v > 0.6 ? '#eaff9a' : '#a7f070';
        g.fillRect(x, y, 1, 1);
        if (v > 0.75) { g.fillStyle = '#3a5a2a'; g.fillRect(x - 1, y, 1, 1); g.fillRect(x + 1, y, 1, 1); g.fillRect(x, y - 1, 1, 1); g.fillRect(x, y + 1, 1, 1); }
      },
    });
    return st;
  },

  pulse(S, st, kind, data) {
    const add = (n, cols, th, v, gap = 0.22) => {
      for (let i = 0; i < n; i++) st.salvo.push({ r: -i * gap * v, v, cols, th });
    };
    const meteors = (n, spread = 2) => {
      for (let i = 0; i < n; i++) st.meteors.push({ delay: Math.random() * spread, x: Math.random() * S.W * 0.9, y: Math.random() * S.H * 0.25, vx: 70 + Math.random() * 60, vy: 30 + Math.random() * 20, life: 0.7 + Math.random() * 0.4 });
    };
    if (kind === 'clue') { add(3, CUE, 2, 80); st.lock = 0.4; }
    if (kind === 'reroll') { st.noise = Math.max(st.noise, 0.35); add(1, WAVE, 1, 90); }
    if (kind === 'lock') { st.lock = 1.4; add(1, GOLD, 2, 110); }
    if (kind === 'reveal') {
      const pts = data?.pts ?? 0;
      if (pts >= 4) { add(6, GOLD, 2, 95, 0.18); meteors(7); st.glow = 0.5; st.glowCol = '#ffcd75'; st.boost = 2.5; }
      else if (pts === 3) { add(4, GOLD, 2, 85); meteors(2); st.glow = 0.25; st.glowCol = '#ffcd75'; }
      else if (pts === 2) add(2, GOLD, 1, 75);
      else { st.noise = 1.8; st.glow = 0.3; st.glowCol = '#566c86'; }
    }
    if (kind === 'win') { st.winT = 4; add(8, GOLD, 2, 100, 0.25); meteors(14, 4); st.glow = 0.6; st.glowCol = '#ffcd75'; st.boost = 5; }
    if (kind === 'over') { st.noise = 2.6; st.glow = 0.3; st.glowCol = '#333c57'; }
  },

  frame(g, S, st) {
    const { W, H, t, dt } = S;
    const sig = P.clamp(S.p.signal ?? 0.5);
    const noisy = st.noise > 0;
    S.blit(g, st.sky);
    S.blit(g, st.stars);
    // étoiles qui scintillent
    {
      const [ox, oy] = S.par(0.02);
      g.fillStyle = '#ffffff';
      for (const s of st.tw) {
        const v = Math.sin(t * s.f + s.ph);
        if (v > 0.55) { g.fillRect(s.x + ox, s.y + oy, 1, 1); if (v > 0.9) { g.fillRect(s.x + ox - 1, s.y + oy, 3, 1); g.fillRect(s.x + ox, s.y + oy - 1, 1, 3); } }
      }
    }
    S.blit(g, st.moonL);
    // satellite (traversée lente) et avion (feux à éclats)
    {
      const [ox, oy] = S.par(0.05);
      const f = (t % 34) / 34;
      const sx = Math.round(-6 + f * (W + 12));
      const sy = Math.round(H * 0.06 + f * H * 0.1);
      g.fillStyle = Math.floor(t * 2) % 3 === 0 ? '#ffffff' : '#94b0c2';
      g.fillRect(sx + ox, sy + oy, 1, 1);
      const fp = ((t + 11) % 47) / 47;
      if (fp < 0.75) {
        const ax = Math.round(W + 8 - (fp / 0.75) * (W + 16));
        const ay = Math.round(H * 0.27 - fp * H * 0.05);
        g.fillStyle = '#1c2246'; g.fillRect(ax + ox - 2, ay + oy, 5, 1);
        g.fillStyle = Math.floor(t * 1.6) % 2 ? '#ff3b3b' : '#5a1424'; g.fillRect(ax + ox - 2, ay + oy, 1, 1);
        g.fillStyle = Math.floor(t * 1.6) % 2 ? '#38b764' : '#123a24'; g.fillRect(ax + ox + 2, ay + oy, 1, 1);
        if (Math.floor(t * 4) % 4 === 0) { g.fillStyle = '#ffffff'; g.fillRect(ax + ox, ay + oy - 1, 1, 1); }
      }
    }
    // étoiles filantes
    if (Math.random() < dt * 0.06) st.meteors.push({ delay: 0, x: Math.random() * W * 0.8, y: Math.random() * H * 0.2, vx: 60 + Math.random() * 40, vy: 25 + Math.random() * 15, life: 0.8 });
    for (let i = st.meteors.length - 1; i >= 0; i--) {
      const m = st.meteors[i];
      if (m.delay > 0) { m.delay -= dt; continue; }
      m.x += m.vx * dt; m.y += m.vy * dt; m.life -= dt;
      if (m.life <= 0) { st.meteors.splice(i, 1); continue; }
      const tail = ['#ffffff', '#fff3c4', '#ffcd75', '#a9c4ff', '#4a5a9a', '#2b3876'];
      const k = Math.hypot(m.vx, m.vy);
      for (let j = 0; j < tail.length; j++) {
        g.fillStyle = tail[j];
        g.fillRect(Math.round(m.x - (m.vx / k) * j * 1.6), Math.round(m.y - (m.vy / k) * j * 1.6), 1, 1);
      }
    }
    S.scroll(g, st.clouds, t * 1.2, H * 0.17, 0.08);
    S.blit(g, st.far);
    S.blit(g, st.city);
    // la ville scintille, feux d'obstacle des tours
    {
      const [ox, oy] = S.par(0.2);
      const n = st.lights.length;
      g.fillStyle = '#0c1130';
      for (let i = 0; i < n; i++) {
        const l = st.lights[i];
        if (st.boost > 0) continue;
        if (Math.sin(t * (0.7 + (i % 5) * 0.23) + i * 2.1) > 0.82) g.fillRect(l.x + ox, l.y + oy, 1, 1);
      }
      if (st.boost > 0) {
        st.boost -= dt;
        g.fillStyle = Math.floor(t * 6) % 2 ? '#fff3c4' : '#ffcd75';
        for (let i = 0; i < n; i += 2) g.fillRect(st.lights[i].x + ox, st.lights[i].y + oy, 1, 1);
      }
      for (const bcn of st.beacons) {
        if (Math.sin(t * 2.4 + bcn.ph) > 0) { g.fillStyle = '#ff3b3b'; g.fillRect(bcn.x + ox, bcn.y + oy, 1, 1); }
      }
    }
    S.blit(g, st.mid);
    // voitures sur la route
    {
      const [ox, oy] = S.par(0.32);
      for (const car of st.cars) {
        car.x += car.v * dt;
        if (car.x > W + 10) car.x = -10;
        if (car.x < -10) car.x = W + 10;
        const i = Math.round(car.x) - st.roadX0;
        const y = st.road[Math.max(0, Math.min(st.road.length - 1, i))];
        if (y == null) continue;
        const x = Math.round(car.x) + ox;
        if (car.v > 0) {
          g.fillStyle = '#fff3c4'; g.fillRect(x, y + oy, 1, 1);
          g.fillStyle = '#ffcd75'; g.fillRect(x + 1, y + oy, 1, 1);
          g.fillStyle = '#4a4a5a'; g.fillRect(x + 2, y + oy, 2, 1);
        } else {
          g.fillStyle = '#ff3b3b'; g.fillRect(x, y + oy, 1, 1);
          g.fillStyle = '#7a1a2a'; g.fillRect(x - 1, y + oy, 1, 1);
        }
      }
    }
    // les ondes : derrière la colline et le pylône
    {
      const [ox, oy] = S.par(0.5);
      const cx = st.px + ox;
      const cy = st.mast + 1 + oy;
      if (!noisy || Math.random() < 0.3) {
        const maxR = Math.max(W, H) * (0.2 + 0.55 * sig);
        const gap = 30 - sig * 12;
        const speed = 12 + sig * 22;
        const off = (t * speed) % gap;
        for (let rr = off + 3; rr < maxR; rr += gap) {
          const f = rr / maxR;
          const ci = Math.min(WAVE.length - 1, Math.floor(f * WAVE.length + (1 - sig) * 1.2));
          arcs(g, cx, cy, Math.round(rr), WAVE[ci], 1, f < 0.35 ? 1 : f < 0.7 ? 2 : 3);
        }
      }
      for (let i = st.salvo.length - 1; i >= 0; i--) {
        const w = st.salvo[i];
        w.r += w.v * dt;
        const maxR = Math.max(W, H) * 0.95;
        if (w.r > maxR) { st.salvo.splice(i, 1); continue; }
        if (w.r < 2) continue;
        const f = w.r / maxR;
        const ci = Math.min(w.cols.length - 1, Math.floor(f * w.cols.length));
        arcs(g, cx, cy, Math.round(w.r), w.cols[ci], f < 0.55 ? w.th : 1, f < 0.5 ? 1 : 2);
      }
    }
    S.blit(g, st.main);
    // feux du pylône, enseigne, fenêtre du studio
    {
      const [ox, oy] = S.par(0.5);
      const blink = Math.floor(t * 1.25);
      for (const l of st.lamps) {
        let on = (blink + (l.ph > 0 ? 1 : 0)) % 2 === 0;
        if (st.lock > 0) on = Math.floor(t * 8) % 2 === 0;
        if (noisy) on = Math.random() < 0.5;
        const x = l.x + ox;
        const y = l.y + oy;
        if (on) {
          g.fillStyle = C.redD; g.fillRect(x - 2, y, 5, 1); g.fillRect(x, y - 2, 1, 5);
          g.fillStyle = C.red; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3);
          g.fillStyle = C.redL; g.fillRect(x, y, 1, 1);
          if (l.big) { g.globalAlpha = 0.25; g.fillStyle = C.red; g.fillRect(x - 3, y - 3, 7, 7); g.globalAlpha = 1; }
        } else { g.fillStyle = C.redD; g.fillRect(x, y, 1, 1); }
      }
      const sgn = st.signOn;
      const sx = st.cab.sign.x - (sgn.width >> 1) + ox;
      const sy = st.cab.sign.y - sgn.height + 3 + oy;
      let lit = sig > 0.15 && !(Math.sin(t * 13) > 0.97);
      if (st.lock > 0) lit = Math.floor(t * 10) % 2 === 0;
      if (noisy) lit = Math.random() < 0.4;
      if (lit) {
        g.globalAlpha = 0.22; g.fillStyle = '#ff3b3b'; g.fillRect(sx - 3, sy - 3, sgn.width + 6, 15); g.globalAlpha = 1;
      }
      g.drawImage(lit ? st.signOn : st.signOff, sx, sy);
      // la fenêtre : l'animateur au micro
      const wn = st.cab.win;
      g.fillStyle = '#ffb347'; g.fillRect(wn.x + ox, wn.y + oy, wn.w, wn.h);
      g.fillStyle = '#ffe7a8'; g.fillRect(wn.x + ox, wn.y + oy, wn.w, 1);
      const dj = Math.round((Math.sin(t * 0.6) * 0.5 + 0.5) * Math.max(0, wn.w - 3));
      g.fillStyle = '#5a2a1a';
      g.fillRect(wn.x + ox + dj, wn.y + oy + wn.h - 2, 3, 2);
      g.fillRect(wn.x + ox + dj + 1, wn.y + oy + wn.h - 3, 1, 1);
      g.fillStyle = '#8a4a1e'; g.fillRect(wn.x + ox + (wn.w >> 1), wn.y + oy + 1, 1, wn.h - 1);
      st.lock = Math.max(0, st.lock - dt);
    }
    S.blit(g, st.near);
    st.flies.step(dt);
    st.flies.draw(g, 0.9);
    S.blit(g, st.grass[Math.floor(t * 1.3) % 2]);
    // victoire : pluie d'ondes dorées répétées
    if (st.winT > 0) {
      st.winT -= dt;
      st.win += dt;
      if (st.win > 0.6) { st.win = 0; st.salvo.push({ r: 0, v: 100, cols: GOLD, th: 2 }); }
    }
    if (st.glow > 0) {
      g.globalAlpha = Math.min(0.3, st.glow);
      g.fillStyle = st.glowCol;
      g.fillRect(0, 0, W, H);
      g.globalAlpha = 1;
      st.glow = Math.max(0, st.glow - dt * 0.6);
    }
    // friture : parasites et lignes qui décrochent
    if (noisy) {
      st.noise -= dt;
      const n = Math.round(W * H * 0.012);
      const cols = ['#94b0c2', '#566c86', '#f4f4f4', '#333c57'];
      for (let i = 0; i < n; i++) {
        g.fillStyle = cols[i & 3];
        g.fillRect((Math.random() * W) | 0, (Math.random() * H) | 0, 1 + (i % 5 === 0 ? 1 : 0), 1);
      }
      for (let i = 0; i < 3; i++) {
        const y = (Math.random() * H) | 0;
        const hh = 1 + ((Math.random() * 4) | 0);
        const dx = ((Math.random() * 10) | 0) - 5;
        g.drawImage(g.canvas, 0, y, W, hh, dx, y, W, hh);
      }
    }
  },
};
