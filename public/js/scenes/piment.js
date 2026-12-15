/* Décor de PIMENT : un marché de nuit.
   Ciel d'encre et croissant de lune, toits de la ville, guirlandes d'ampoules qui scintillent, étals sous leurs
   auvents rayés (cagettes de légumes, chapelets de piments qui sèchent), un grill qui fume et crache des braises,
   des passants en ombre chinoise sur les pavés.
   Événements : roll (les ampoules s'affolent), devil (le grill s'embrase), win / over (feu d'artifice). */
import * as P from '../pix.js';

const SKY = [[0, '#0b0820'], [0.45, '#1e1240'], [0.8, '#4a1e48'], [1, '#7a2e3a']];
const BULBS = ['#ffcd4a', '#ff7a3a', '#e8361c', '#a7f070', '#fff3c0'];
const AWNINGS = [['#d83a2a', '#f4e8d0'], ['#ef7d57', '#f4e8d0'], ['#38b764', '#f4e8d0'], ['#3b5dc9', '#f4e8d0']];
const PRODUCE = {
  chili: ['#e8361c', '#ff7a3a', '#3a9a3a'],
  lemon: ['#ffd84a', '#fff3a0', '#c8a020'],
  eggplant: ['#6a2a8a', '#9a5aba', '#3a9a3a'],
  avocado: ['#3a8a3a', '#6ac04a', '#1a4a1a'],
  tomato: ['#d8402a', '#ff8a6a', '#3a9a3a'],
};
const WALKER_TOP = [
  '..kk...',
  '.kkkk..',
  '.kkkk..',
  '..kk...',
  '.kkkkk.',
  'kkkkkkk',
  'kkkkkkk',
  'kkkkkkk',
  'kkkkkkk',
  '.kkkkk.',
  '.kkkkk.',
];
const WALKER = [
  [...WALKER_TOP, '.kk.kk.', '.kk.kk.', 'kk...kk', 'kk...kk', 'k.....k'],
  [...WALKER_TOP, '.kk.kk.', '..kkk..', '..kkk..', '..kk...', '..kkk..'],
];

// guirlande : un fil qui pend entre deux points, des ampoules tous les `gap` pixels
function strand(x0, y0, x1, y1, sag, gap, r) {
  const pts = [];
  const len = Math.max(1, Math.round(Math.abs(x1 - x0)));
  for (let i = 0; i <= len; i++) {
    const f = i / len;
    pts.push([x0 + (x1 - x0) * f, y0 + (y1 - y0) * f + sag * 4 * f * (1 - f)]);
  }
  const bulbs = [];
  for (let i = Math.round(gap / 2); i < pts.length; i += gap) {
    bulbs.push({ x: Math.round(pts[i][0]), y: Math.round(pts[i][1]) + 1, c: r.pick(BULBS), ph: r.range(0, 6) });
  }
  return { pts, bulbs };
}

function pile(g, x, y, w, kind, r) {
  const [main, light, leaf] = PRODUCE[kind];
  for (let row = 0; row < 3; row++) {
    for (let i = row; i < w - row; i += 2) {
      const px = x + i;
      const py = y - row * 2;
      P.rect(g, px, py, 2, 2, main);
      if (r.chance(0.3)) P.px(g, px, py, light);
      if (kind !== 'lemon' && r.chance(0.25)) P.px(g, px + 1, py - 1, leaf);
    }
  }
}

function stall(g, x, base, w, h, cols, r, { sign = null, grill = false } = {}) {
  const top = base - h;
  const ah = Math.max(5, Math.round(h * 0.2));
  P.rect(g, x, top, 2, h, '#3a2416');
  P.rect(g, x + w - 2, top, 2, h, '#3a2416');
  P.veil(g, x + 2, top + ah, w - 4, h - ah, '#05030a', 0.45);
  // auvent rayé, bord festonné
  for (let i = -3; i < w + 3; i += 4) {
    const c = ((i + 3) / 4) % 2 ? cols[1] : cols[0];
    P.rect(g, x + i, top, 4, ah, c);
    P.disc(g, x + i + 2, top + ah, 2, c);
  }
  P.rect(g, x - 3, top, w + 6, 1, '#fff6e4');
  P.rect(g, x - 3, top + ah - 1, w + 6, 1, 'rgba(0,0,0,0.25)');
  // chapelets de piments qui sèchent
  for (let k = x + 4; k < x + w - 3; k += r.int(7, 11)) {
    const len = r.int(6, 12);
    P.rect(g, k, top + ah + 2, 1, 2, '#c8a060');
    for (let j = 0; j < len; j += 2) {
      P.rect(g, k - 1 + (j % 4 === 0 ? 0 : 1), top + ah + 4 + j, 2, 2, j % 6 === 0 ? '#ff5a1a' : '#c8240e');
    }
  }
  // comptoir
  const cy = base - Math.round(h * 0.34);
  P.rect(g, x - 1, cy, w + 2, 3, '#9a6438');
  P.rect(g, x - 1, cy, w + 2, 1, '#c88a50');
  P.rect(g, x, cy + 3, w, base - cy - 3, '#5a3420');
  for (let py = cy + 6; py < base; py += 4) P.rect(g, x, py, w, 1, '#4a2a18');
  if (grill) {
    P.rect(g, x + 4, cy - 4, w - 8, 4, '#1a1014');
    for (let k = x + 5; k < x + w - 5; k += 2) P.px(g, k, cy - 4, '#ff5a1a');
    for (let k = x + 6; k < x + w - 6; k += 3) P.rect(g, k, cy - 6, 2, 2, r.chance(0.5) ? '#c8402a' : '#8a5a2a');
  } else {
    const kinds = Object.keys(PRODUCE);
    for (let k = x + 2; k < x + w - 9; k += 10) {
      P.rect(g, k, cy - 4, 9, 4, '#8a5a2a');
      P.rect(g, k, cy - 4, 9, 1, '#b07a40');
      pile(g, k + 1, cy - 6, 7, r.pick(kinds), r);
    }
  }
  if (sign) {
    const sw = P.textW(sign) + 6;
    const sx = x + Math.round((w - sw) / 2);
    P.rect(g, sx, top - 9, sw, 8, '#2a1408');
    P.box(g, sx, top - 9, sw, 8, '#ffcd4a');
    P.text(g, sign, sx + 3, top - 7, '#ffcd4a');
    P.rect(g, sx + 2, top - 1, 1, 1, '#2a1408');
    P.rect(g, sx + sw - 3, top - 1, 1, 1, '#2a1408');
  }
}

export default {
  focus: [0.5, 0.6],

  init(S) {
    const { W, H } = S;
    const r = S.rand;
    const hz = Math.round(H * 0.5);
    const yb = Math.round(H * 0.86);
    const st = { hz, yb, flash: 0, flare: 0, rockets: [], sparks: [] };

    st.sky = S.layer(0, (g, b) => {
      P.vgrad(g, b.x0, b.y0, b.w, hz - b.y0 + 6, SKY);
      P.rect(g, b.x0, hz + 6, b.w, b.y1 - hz, '#2a1020');
      P.stars(g, b.x0, b.y0, b.w, hz * 0.8, Math.round((W * H) / 300), 9, ['#fff3c0', '#f4f4f4', '#ffcd75']);
    });
    st.moon = S.layer(0.04, (g) => {
      const mx = Math.round(W * 0.82);
      const my = Math.round(H * 0.15);
      const R = Math.max(6, Math.round(H * 0.05));
      P.veil(g, mx - R * 2, my - R * 2, R * 4, R * 4, '#fff3c0', (px, py) => {
        const d = Math.hypot(px - mx, py - my) / (R * 2);
        return d < 1 ? (1 - d) * (1 - d) * 0.3 : 0;
      });
      P.disc(g, mx, my, R, '#fff3c0');
      P.disc(g, mx + Math.round(R * 0.45), my - Math.round(R * 0.2), R, '#120a2a');
    });
    st.city = S.layer(0.15, (g, b) => {
      const rr = P.rng(31);
      for (let x = b.x0; x < b.x1;) {
        const w = rr.int(10, 22);
        P.building(g, x, hz + 6, w, rr.int(Math.round(H * 0.08), Math.round(H * 0.22)), {
          wall: '#1a1030', dark: '#120a24', light: '#2a1a44', win: '#140c26', lit: ['#ffcd75', '#ff9a5a'], seed: rr.int(1, 999), litP: 0.25,
        });
        x += w + rr.int(0, 3);
      }
      P.veil(g, b.x0, hz - 6, b.w, 14, '#7a2e3a', (x, y) => 0.5 - Math.abs(y - hz) / 20);
    });
    // guirlandes du fond, tendues au-dessus des étals
    st.back = [];
    for (let k = 0; k < 3; k++) {
      const y0 = Math.round(H * (0.22 + k * 0.05));
      st.back.push(strand(-20 + k * 7, y0, W + 20, y0 + r.int(-4, 4), H * 0.06, 7, r));
    }
    st.wires = S.layer(0.3, (g) => {
      for (const s of st.back) for (const [x, y] of s.pts) P.px(g, Math.round(x), Math.round(y), '#140a14');
    });
    // les étals, posés sur les pavés
    const sw = Math.round(W * 0.2);
    st.grill = null;
    st.stalls = S.layer(0.55, (g, b) => {
      P.rect(g, b.x0, yb, b.w, b.y1 - yb, '#2a1a1a');
      const rr = P.rng(17);
      for (let i = 0; i < W * 0.6; i++) P.rect(g, rr.int(b.x0, b.x1), rr.int(yb, b.y1), rr.int(2, 5), 1, rr.chance(0.5) ? '#3a2424' : '#1e1212');
      const xs = [0.03, 0.27, 0.53, 0.77];
      xs.forEach((f, i) => {
        const x = Math.round(W * f);
        const h = Math.round(H * (0.34 + (i % 2) * 0.03));
        stall(g, x, yb, sw, h, AWNINGS[i], rr, { sign: i === 1 ? 'PIMENTS' : null, grill: i === 3 });
        if (i === 3) st.grill = { x: x + Math.round(sw / 2), y: yb - Math.round(h * 0.34) - 6, w: sw - 8 };
      });
    });
    st.lanterns = [0.15, 0.39, 0.65, 0.89].map((f, i) => ({ x: Math.round(W * f), y: yb - Math.round(H * (0.27 + (i % 2) * 0.03)), ph: r.range(0, 6) }));
    // pavés du premier plan
    st.cobbles = S.layer(0.9, (g, b) => {
      const y0 = Math.round(H * 0.93);
      P.rect(g, b.x0, y0, b.w, b.y1 - y0, '#1e1214');
      const rr = P.rng(5);
      for (let y = y0 + 1; y < b.y1; y += 3) {
        for (let x = b.x0 + ((y >> 1) % 2) * 3; x < b.x1; x += 6) {
          P.rect(g, x, y, 5, 2, rr.chance(0.5) ? '#3a2628' : '#30201f');
          P.px(g, x, y, '#4a3234');
        }
      }
    });
    st.front = [strand(-10, Math.round(H * 0.02), W + 10, Math.round(H * 0.04), H * 0.08, 12, r)];
    st.walkers = [0, 1, 2, 3].map((i) => ({
      x: r.range(0, W), v: r.range(5, 10) * (i % 2 ? -1 : 1), ph: r.range(0, 4),
      img: WALKER.map((f) => P.spr(f, { k: r.pick(['#140a12', '#1a0e18', '#20101a']) }, 2)),
    }));
    const g0 = () => st.grill || { x: W * 0.87, y: yb - H * 0.12, w: 20 };
    st.smoke = S.emitter({
      max: 34, rate: 5, warm: 4,
      spawn: (p) => { const gr = g0(); p.x = gr.x + r.range(-gr.w / 3, gr.w / 3); p.y = gr.y; p.vx = r.range(-1, 3); p.vy = r.range(-16, -10); p.life = p.max = r.range(2.5, 4); },
      draw: (g, p, x, y) => {
        const f = p.life / p.max;
        g.globalAlpha = 0.35 + 0.4 * f;
        g.fillStyle = f > 0.6 ? '#c8b8c0' : f > 0.3 ? '#9a8a98' : '#6a5a6e';
        g.fillRect(x, y, f > 0.5 ? 2 : 3, 2);
        g.globalAlpha = 1;
      },
    });
    st.embers = S.emitter({
      max: 30, rate: 5, warm: 2,
      spawn: (p) => { const gr = g0(); p.x = gr.x + r.range(-gr.w / 2, gr.w / 2); p.y = gr.y; p.vx = r.range(-4, 4); p.vy = r.range(-22, -12); p.life = r.range(0.6, 1.6); p.c = r.pick(['#ffcd4a', '#ff7a1a', '#e8361c']); },
      tick: (p, dt) => { p.vy += 8 * dt; },
    });
    return st;
  },

  pulse(S, st, kind) {
    if (kind === 'roll') st.flash = 1;
    if (kind === 'devil') {
      st.flare = 1;
      st.embers.add(40, (p) => { p.vy *= 1.8; p.vx *= 2.5; p.life += 0.6; });
    }
    if (kind === 'win' || kind === 'over') {
      for (let i = 0; i < (kind === 'win' ? 7 : 3); i++) {
        st.rockets.push({ x: S.W * (0.12 + Math.random() * 0.76), y: S.H * 0.55, vy: -95 - Math.random() * 30, fuse: 0.55 + Math.random() * 0.35, wait: i * 0.32, c: BULBS[i % BULBS.length] });
      }
    }
  },

  frame(g, S, st) {
    const { W, H, t, dt } = S;
    S.blit(g, st.sky);
    S.blit(g, st.moon);
    S.blit(g, st.city);
    // feu d'artifice (victoire)
    for (let i = st.rockets.length - 1; i >= 0; i--) {
      const k = st.rockets[i];
      if (k.wait > 0) { k.wait -= dt; continue; }
      k.y += k.vy * dt;
      k.fuse -= dt;
      g.fillStyle = '#fff3c0';
      g.fillRect(S.snap(k.x), S.snap(k.y), 1, 3);
      if (k.fuse <= 0) {
        for (let j = 0; j < 40; j++) {
          const a = (j / 40) * Math.PI * 2;
          const v = 18 + Math.random() * 14;
          st.sparks.push({ x: k.x, y: k.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.7, c: k.c });
        }
        st.rockets.splice(i, 1);
      }
    }
    for (let i = st.sparks.length - 1; i >= 0; i--) {
      const p = st.sparks[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 10 * dt;
      p.life -= dt;
      if (p.life <= 0) { st.sparks.splice(i, 1); continue; }
      if (p.life > 0.4 || S.n % 2) {
        const sz = p.life > 1 ? 2 : 1;
        g.fillStyle = p.life > 1.4 ? '#fff6e4' : p.c;
        g.fillRect(S.snap(p.x), S.snap(p.y), sz, sz);
      }
    }
    S.blit(g, st.wires);
    // ampoules du fond : elles scintillent, et s'affolent au lancer du dé
    const [wx, wy] = S.par(0.3);
    const wild = st.flash > 0;
    for (const s of st.back) {
      for (const b of s.bulbs) {
        const on = wild ? (S.n + b.ph * 7) % 4 < 2 : Math.sin(t * 2.2 + b.ph) > -0.75;
        g.fillStyle = on ? (wild ? '#fff6e4' : b.c) : '#3a2a20';
        g.fillRect(b.x + wx, b.y + wy, 2, 2);
      }
    }
    S.blit(g, st.stalls);
    // lanternes sous les auvents
    const [sx, sy] = S.par(0.55);
    for (const l of st.lanterns) {
      const k = 0.75 + 0.25 * Math.sin(t * 7 + l.ph) * Math.sin(t * 3.1 + l.ph * 2);
      g.globalAlpha = 0.18 * k;
      g.fillStyle = '#ffcd4a';
      g.fillRect(l.x - 6 + sx, l.y - 5 + sy, 12, 12);
      g.globalAlpha = 1;
      g.fillStyle = '#2a1408';
      g.fillRect(l.x + sx, l.y - 3 + sy, 1, 2);
      g.fillStyle = k > 0.8 ? '#ffe08a' : '#ffb347';
      g.fillRect(l.x - 1 + sx, l.y - 1 + sy, 3, 4);
    }
    // le grill : fumée, braises, et la flambée du Piment du diable
    st.smoke.step(dt);
    st.smoke.draw(g, 0.55);
    st.embers.step(dt);
    st.embers.draw(g, 0.55);
    if (st.flare > 0 && st.grill) {
      const gr = st.grill;
      const fh = Math.round(16 * st.flare);
      for (let k = -gr.w / 2; k < gr.w / 2; k += 2) {
        const h = Math.round(fh * (0.5 + 0.5 * Math.abs(Math.sin(k * 1.3 + t * 18))));
        g.fillStyle = '#ff7a1a';
        g.fillRect(Math.round(gr.x + k) + sx, gr.y - h + sy, 2, h);
        g.fillStyle = '#ffcd4a';
        g.fillRect(Math.round(gr.x + k) + sx, gr.y - Math.round(h / 2) + sy, 2, Math.round(h / 2));
      }
    }
    // les passants
    const [px, py] = S.par(0.75);
    for (const w of st.walkers) {
      w.x += w.v * dt;
      if (w.x > W + 8) w.x = -8;
      if (w.x < -8) w.x = W + 8;
      const img = w.img[Math.floor(t * 5 + w.ph) % 2];
      const y = Math.round(st.yb + H * 0.06) - img.height;
      g.drawImage(img, S.snap(w.x) + px, y + py);
    }
    S.blit(g, st.cobbles);
    // guirlande du premier plan, qui se balance
    const [fx, fy] = S.par(1.1);
    const sway = Math.round(Math.sin(t * 0.8) * 1);
    for (const s of st.front) {
      g.fillStyle = '#140a14';
      for (let i = 0; i < s.pts.length; i += 2) g.fillRect(Math.round(s.pts[i][0]) + fx, Math.round(s.pts[i][1]) + sway + fy, 1, 1);
      for (const b of s.bulbs) {
        const on = wild ? (S.n + b.ph * 5) % 4 < 2 : Math.sin(t * 1.6 + b.ph) > -0.8;
        g.fillStyle = '#140a14';
        g.fillRect(b.x + fx, b.y - 1 + sway + fy, 3, 1);
        g.fillStyle = on ? (wild ? '#fff6e4' : b.c) : '#3a2a20';
        g.fillRect(b.x + fx, b.y + sway + fy, 3, 4);
      }
    }
    if (st.flash > 0) st.flash = Math.max(0, st.flash - dt * 1.4);
    if (st.flare > 0) {
      g.globalAlpha = st.flare * 0.25;
      g.fillStyle = '#e8361c';
      g.fillRect(0, 0, W, H);
      g.globalAlpha = 1;
      st.flare = Math.max(0, st.flare - dt * 0.8);
    }
  },
};
