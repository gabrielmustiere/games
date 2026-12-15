/* Décor du TAROT AFRICAIN : la savane au coucher du soleil.
   Soleil géant, acacias et baobab en ombres chinoises, girafes qui marchent, éléphants au loin,
   vol d'oiseaux, point d'eau qui miroite, herbes et poussières dorées au premier plan.
   Paramètre : night (0..1) — la nuit tombe au fil des manches. Événements : trick, loss, win. */
import * as P from '../pix.js';

const SKY = [[0, '#1b1035'], [0.26, '#4b1d52'], [0.46, '#8a2a58'], [0.62, '#d1495b'], [0.78, '#f08a4b'], [0.9, '#ffc75f'], [1, '#ffe9a8']];
const K = { k: '#1c0d22' };

const GIRAFFE = [[
  '............kk..',
  '...........kkkk.',
  '...........kkk..',
  '..........kkk...',
  '..........kk....',
  '.........kkk....',
  '.........kk.....',
  '........kkk.....',
  'k.kkkkkkkkk.....',
  '.kkkkkkkkkk.....',
  '.kkkkkkkkkk.....',
  '.kkkkkkkkk......',
  '.k.k....k.k.....',
  '.k.k....k.k.....',
  '.k.k....k.k.....',
  '.k.k....k.k.....',
  '.k.k....k.k.....',
], [
  '............kk..',
  '...........kkkk.',
  '...........kkk..',
  '..........kkk...',
  '..........kk....',
  '.........kkk....',
  '.........kk.....',
  '........kkk.....',
  '.kkkkkkkkkk.....',
  'kkkkkkkkkkk.....',
  '.kkkkkkkkkk.....',
  '.kkkkkkkkk......',
  '.kk.....kk......',
  'k..k...k..k.....',
  'k..k...k..k.....',
  'k...k.k...k.....',
  'k...k.k....k....',
]];
const ELEPHANT = [
  '....kkkkkkkk....',
  '..kkkkkkkkkkkk..',
  '.kkkkkkkkkkkkkk.',
  'kkkkkkkkkkkkkkkk',
  'k.kkkkkkkkkkkkkk',
  'k.kkkkkkkkkkk.kk',
  '..kkkkkkkkkkk..k',
  '..kkk.....kkk..k',
  '..kkk.....kkk...',
  '..kkk.....kkk...',
];
const BIRD = [['k...k', '.k.k.', '..k..'], ['.....', 'kk.kk', '..k..'], ['..k..', '.k.k.', 'k...k']];

function acacia(g, x, base, h, trunk, leaf, rim) {
  const cw = Math.round(h * 0.95);
  const top = base - h;
  const tw = Math.max(1, Math.round(h / 12));
  P.line(g, x, base, x - 1, base - h * 0.4, trunk, tw + 1);
  P.line(g, x - 1, base - h * 0.4, x - cw * 0.55, top + h * 0.2, trunk, tw);
  P.line(g, x - 1, base - h * 0.4, x + cw * 0.6, top + h * 0.22, trunk, tw);
  P.line(g, x - 1, base - h * 0.5, x + cw * 0.1, top + h * 0.16, trunk, tw);
  const ry = Math.max(2, Math.round(h * 0.1));
  P.ellipse(g, x, top + ry, cw, ry, leaf);
  P.ellipse(g, x - cw * 0.5, top + ry * 1.9, cw * 0.5, Math.max(1, ry * 0.7), leaf);
  P.ellipse(g, x + cw * 0.55, top + ry * 2, cw * 0.45, Math.max(1, ry * 0.6), leaf);
  if (rim) {
    // liseré de lumière côté soleil
    P.rect(g, x - cw * 0.6, top, cw * 1.2, 1, rim);
    P.veil(g, x - cw, top + 1, cw * 2, 2, rim, 0.3);
  }
}

function baobab(g, x, base, h, trunk, leaf) {
  const w = Math.max(3, Math.round(h * 0.3));
  for (let i = 0; i < h * 0.7; i++) {
    const f = i / (h * 0.7);
    const ww = Math.round(w * (1 - f * 0.35) + (f < 0.12 ? (0.12 - f) * w * 2 : 0));
    P.rect(g, x - Math.floor(ww / 2), base - i, ww, 1, trunk);
  }
  const top = base - Math.round(h * 0.7);
  for (const [dx, dy] of [[-1.5, -0.3], [-0.9, -0.5], [-0.2, -0.55], [0.5, -0.5], [1.3, -0.32], [1.8, -0.12], [-2, -0.1]]) {
    const ex = x + dx * w * 0.9;
    const ey = top + dy * h * 0.55;
    P.line(g, x + Math.sign(dx) * w * 0.25, top + 1, ex, ey, trunk, Math.max(1, Math.round(w / 5)));
    P.ellipse(g, ex, ey - 1, Math.max(2, w * 0.45), Math.max(1, w * 0.22), leaf);
  }
}

export default {
  focus: [0.5, 0.52],

  init(S) {
    const { W, H } = S;
    const r = S.rand;
    const hz = Math.round(H * 0.64); // horizon
    const st = { hz, birds: [], flock: 0, flash: 0 };
    const sunR = Math.max(12, Math.round(H * 0.19));
    st.sun = { x: Math.round(W * 0.5), y: hz - Math.round(sunR * 0.35), r: sunR };

    st.sky = S.layer(0, (g, b) => {
      P.vgrad(g, b.x0, b.y0, b.w, hz - b.y0 + 4, SKY);
      P.rect(g, b.x0, hz + 4, b.w, b.y1 - hz, '#2b1230');
    });
    // étoiles de la nuit (affichées selon le paramètre night)
    st.stars = S.layer(0.02, (g, b) => {
      P.stars(g, b.x0, b.y0, b.w, H * 0.5, Math.round((W * H) / 260), 21, ['#ffe9a8', '#f4f4f4', '#f08a4b']);
    });
    // le soleil : disque tramé du jaune au rouge, halo
    st.sunL = S.layer(0.06, (g) => {
      const { x, y, r: R } = st.sun;
      P.veil(g, x - R * 2.2, y - R * 2.2, R * 4.4, R * 4.4, '#ffc75f', (px, py) => {
        const d = Math.hypot(px - x, py - y) / (R * 2.2);
        return d < 1 ? (1 - d) * (1 - d) * 0.9 : 0;
      });
      const cols = ['#ffe9a8', '#ffd36b', '#ffb347', '#f08a4b', '#e05a4f'];
      P.paint(g, x - R - 1, y - R - 1, R * 2 + 3, R * 2 + 3, (px, py) => {
        const dx = px - x;
        const dy = py - y;
        if (dx * dx + dy * dy > R * R + R) return null;
        const f = P.clamp((dy + R) / (2 * R), 0, 0.999) * (cols.length - 1);
        const i = Math.floor(f);
        return f - i > P.bayer(px, py) ? cols[i + 1] : cols[i];
      });
    });
    st.clouds = S.strip(Math.max(240, W), Math.round(H * 0.22), (g, w, h) => {
      for (let i = 0; i < 6; i++) {
        const cw = r.int(30, 70);
        P.cloud(g, r.int(cw, w - cw), r.int(6, h - 6), cw, r.int(3, 6), ['#8a2a58', '#d1495b', '#ffc75f'], 40 + i);
      }
    });
    // massif lointain, sommet enneigé rosi par le soir
    st.far = S.layer(0.14, (g, b) => {
      P.ridge(g, { x0: b.x0, x1: b.x1, base: hz + 2, amp: H * 0.2, seed: 5, freq: 0.006, oct: 3, peak: 0.6, bottom: hz + 8, color: '#8f3a66', light: '#c0567a', snow: { color: '#ffd9c0', line: hz - H * 0.15, max: 4 } });
    });
    st.hills = S.layer(0.26, (g, b) => {
      P.ridge(g, { x0: b.x0, x1: b.x1, base: hz + 3, amp: H * 0.07, seed: 14, freq: 0.012, bottom: b.y1, color: '#5a2150', light: '#8f3a66' });
      const rr = P.rng(3);
      for (let i = 0; i < W / 26; i++) acacia(g, rr.int(b.x0, b.x1), hz + rr.int(0, 3), rr.int(5, 9), '#3d1640', '#3d1640', null);
    });
    // la plaine et son point d'eau
    st.pond = { x: Math.round(W * 0.5), y: hz + Math.round(H * 0.075), rx: Math.round(W * 0.2), ry: Math.max(3, Math.round(H * 0.022)) };
    st.plain = S.layer(0.42, (g, b) => {
      P.rect(g, b.x0, hz + 3, b.w, b.y1 - hz, '#3a1740');
      P.veil(g, b.x0, hz + 3, b.w, H * 0.08, '#6b2a55', (x, y) => 0.55 - (y - hz) / (H * 0.12));
      for (let i = 0; i < W * 0.8; i++) P.rect(g, r.int(b.x0, b.x1), r.int(hz + 4, b.y1), r.int(2, 6), 1, r.chance(0.5) ? '#4b1d52' : '#2b1230');
      const { x, y, rx, ry } = st.pond;
      P.ellipse(g, x, y, rx + 1, ry + 1, '#2b1230');
      P.ellipse(g, x, y, rx, ry, '#8a2a58');
      const rr = P.rng(6);
      for (let i = 0; i < 9; i++) acacia(g, rr.int(b.x0, b.x1), hz + rr.int(4, 9), rr.int(10, 17), '#2b1230', '#2b1230', '#d1495b');
      baobab(g, Math.round(W * 0.17), hz + 9, Math.max(18, Math.round(H * 0.17)), '#241026', '#241026');
    });
    st.near = S.layer(0.72, (g, b) => {
      const ys = P.ridge(g, { x0: b.x0, x1: b.x1, base: hz + H * 0.2, amp: H * 0.06, seed: 23, freq: 0.012, bottom: b.y1, color: '#1f0d26', light: '#5a2150' });
      P.tufts(g, b.x0, b.x1, ys, ['#1f0d26', '#3a1740'], 4, 0.5, 4);
      acacia(g, Math.round(W * 0.86), ys[Math.min(ys.length - 1, Math.round(W * 0.86) - b.x0)] + 2, Math.max(26, Math.round(H * 0.3)), '#160a1c', '#160a1c', '#f08a4b');
      P.rock(g, Math.round(W * 0.3), hz + H * 0.21, 12, 6, ['#160a1c', '#2b1230', '#5a2150'], 3);
    });
    // herbes hautes du premier plan (deux images pour le vent)
    const grass = (seed) => S.layer(1.25, (g, b) => {
      const rr = P.rng(seed);
      P.rect(g, b.x0, H - 3, b.w, b.y1 - H + 4, '#0f0714');
      for (let x = b.x0; x < b.x1; x++) {
        const hgt = Math.round(H * 0.05 + P.fbm1(x * 0.09, 12) * H * 0.13);
        if (rr.chance(0.55)) continue;
        const lean = Math.round(P.noise1(x * 0.2, seed) * 3 - 1);
        P.line(g, x, H, x + lean, H - hgt, rr.chance(0.3) ? '#241026' : '#0f0714');
      }
    });
    st.grass = [grass(1), grass(2)];

    st.giraffes = [P.spr(GIRAFFE[0], K), P.spr(GIRAFFE[1], K)];
    st.elephant = P.spr(ELEPHANT, { k: '#3d1640' });
    st.bird = BIRD.map((f) => P.spr(f, K));
    st.herd = [0, 1, 2].map((i) => ({ x: r.range(0, W), s: i === 2 ? -1 : 1, v: 2.2 + i * 0.7, ph: r.range(0, 5) }));
    st.dust = S.emitter({
      max: Math.round(W / 9), rate: 5, warm: 5,
      spawn: (p) => { p.x = r.range(0, W); p.y = r.range(hz, H); p.vx = r.range(2, 7); p.vy = r.range(-5, -1); p.life = r.range(3, 7); p.c = r.pick(['#ffc75f', '#f08a4b', '#ffe9a8']); p.ph = r.range(0, 6); },
      draw: (g, p, x, y, S2) => { if (Math.sin(S2.t * 4 + p.ph) > -0.3) { g.fillStyle = p.c; g.fillRect(x, y, 1, 1); } },
    });
    return st;
  },

  pulse(S, st, kind) {
    if (kind === 'trick' || kind === 'win') st.flock = kind === 'win' ? 26 : 9; // des oiseaux s'envolent
    if (kind === 'loss') st.flash = 1; // le ciel rougeoie
  },

  frame(g, S, st) {
    const { W, H, t } = S;
    const night = P.clamp(S.p.night || 0);
    S.blit(g, st.sky);
    if (night > 0.05) {
      g.globalAlpha = Math.min(1, night * 1.2);
      S.blit(g, st.stars);
      g.globalAlpha = 1;
    }
    // le soleil descend derrière l'horizon quand la nuit vient
    S.blit(g, st.sunL, 0, night * st.sun.r * 1.5);
    S.scroll(g, st.clouds, t * 1.6, H * 0.12, 0.1);
    S.blit(g, st.far);
    S.scroll(g, st.clouds, t * 3 + 70, H * 0.3, 0.2);
    S.blit(g, st.hills);
    // éléphants au loin
    const [hx, hy] = S.par(0.3);
    for (let i = 0; i < 3; i++) {
      const ex = ((W * 0.2 + i * 22 + t * 1.2) % (W + 60)) - 30;
      g.drawImage(st.elephant, Math.round(ex) + hx, st.hz - 7 + hy + (i % 2));
    }
    S.blit(g, st.plain);
    // reflets du soleil sur le point d'eau
    const [px, py] = S.par(0.42);
    const pond = st.pond;
    for (let i = -pond.ry + 1; i < pond.ry; i++) {
      const half = Math.round(pond.rx * Math.sqrt(1 - (i * i) / (pond.ry * pond.ry)) * (0.25 + 0.2 * Math.sin(t * 2 + i * 1.7)));
      g.fillStyle = (i + Math.floor(t * 3)) % 2 ? '#ffc75f' : '#f08a4b';
      g.fillRect(pond.x - half + px, pond.y + i + py, half * 2, 1);
    }
    // girafes qui traversent la plaine
    const fr = Math.floor(t * 2.5) % 2;
    for (const gi of st.herd) {
      gi.x += gi.v * S.dt * gi.s;
      if (gi.x > W + 30) gi.x = -30;
      if (gi.x < -30) gi.x = W + 30;
      const img = st.giraffes[(fr + Math.floor(gi.ph)) % 2];
      const y = st.hz + 14 + Math.round(gi.ph) - img.height;
      if (gi.s > 0) g.drawImage(img, Math.round(gi.x) + px, y + py);
      else { g.save(); g.translate(Math.round(gi.x) + px + img.width, y + py); g.scale(-1, 1); g.drawImage(img, 0, 0); g.restore(); }
    }
    // oiseaux
    if (st.flock > 0 && st.birds.length < 60) {
      for (let i = 0; i < st.flock; i++) st.birds.push({ x: W * (0.3 + Math.random() * 0.4), y: st.hz - 2, vx: (Math.random() - 0.5) * 40, vy: -18 - Math.random() * 22, ph: Math.random() * 3 });
      st.flock = 0;
    }
    if (Math.random() < S.dt * 0.35 && st.birds.length < 12) {
      const y = H * (0.12 + Math.random() * 0.3);
      for (let i = 0; i < 5; i++) st.birds.push({ x: -8 - i * 7, y: y + Math.abs(i - 2) * 3, vx: 16, vy: -0.6, ph: i * 0.4 });
    }
    const [bx, by] = S.par(0.2);
    for (let i = st.birds.length - 1; i >= 0; i--) {
      const b = st.birds[i];
      b.x += b.vx * S.dt;
      b.y += b.vy * S.dt;
      b.vy *= 1 - S.dt * 0.5;
      if (b.x > W + 12 || b.x < -60 || b.y < -8) { st.birds.splice(i, 1); continue; }
      g.drawImage(st.bird[Math.floor(t * 6 + b.ph) % 3], Math.round(b.x) + bx, Math.round(b.y) + by);
    }
    S.blit(g, st.near);
    st.dust.step(S.dt);
    st.dust.draw(g, 0.9);
    S.blit(g, st.grass[Math.floor(t * 1.4) % 2]);
    // la nuit tombe : voile bleu tramé
    if (night > 0.02) {
      g.globalAlpha = night * 0.5;
      g.fillStyle = '#120a3a';
      g.fillRect(0, 0, W, H);
      g.globalAlpha = 1;
    }
    if (st.flash > 0) {
      g.globalAlpha = st.flash * 0.35;
      g.fillStyle = '#e0304a';
      g.fillRect(0, 0, W, H);
      g.globalAlpha = 1;
      st.flash = Math.max(0, st.flash - S.dt * 1.6);
    }
  },
};
