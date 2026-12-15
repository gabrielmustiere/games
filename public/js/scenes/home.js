/* Décor de l'accueil : nuit étoilée sur les collines, constellations de jeux, chaumière où l'on joue tard */
import * as P from '../pix.js';

const SKY = [[0, '#0b0d1c'], [0.3, '#141833'], [0.55, '#29366f'], [0.78, '#5d275d'], [0.93, '#b13e53'], [1, '#ef7d57']];

// constellations : contours dans un carré unité
const SHAPES = {
  heart: [[0.5, 0.28], [0.27, 0.02], [0.02, 0.26], [0.08, 0.58], [0.5, 1], [0.92, 0.58], [0.98, 0.26], [0.73, 0.02], [0.5, 0.28]],
  spade: [[0.5, 0], [0.1, 0.5], [0.2, 0.76], [0.45, 0.66], [0.35, 1], [0.65, 1], [0.55, 0.66], [0.8, 0.76], [0.9, 0.5], [0.5, 0]],
  diamond: [[0.5, 0], [0.92, 0.5], [0.5, 1], [0.08, 0.5], [0.5, 0]],
  die: [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]],
};
const PIPS = [[0.25, 0.25], [0.75, 0.75], [0.5, 0.5], [0.25, 0.75], [0.75, 0.25]];

function constellation(g, kind, x, y, s, twinkles) {
  const pts = SHAPES[kind].map(([a, b]) => [Math.round(x + a * s), Math.round(y + b * s)]);
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let k = 0; k <= n; k += 2) P.px(g, x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, '#3b4a86');
  }
  for (const [px, py] of pts) {
    P.px(g, px, py, '#f4f4f4');
    twinkles.push({ x: px, y: py, c: '#ffcd75', f: 0.6 + (px * 13 + py * 7) % 10 / 6, big: true });
  }
  if (kind === 'die') for (const [a, b] of PIPS) { P.px(g, x + a * s, y + b * s, '#73eff7'); }
}

function cottage(g, x, base, s) {
  // s = largeur du corps
  const h = Math.round(s * 0.55);
  const wall = '#6a4a3a';
  P.rect(g, x, base - h, s, h, wall);
  for (let yy = base - h + 2; yy < base; yy += 3) P.rect(g, x, yy, s, 1, '#573a2e');
  P.rect(g, x, base - h, 1, h, '#8a6a4a');
  P.rect(g, x + s - 2, base - h, 2, h, '#3f2a24');
  // toit de chaume
  const rh = Math.round(s * 0.5);
  for (let i = 0; i <= rh; i++) {
    const hw = Math.round(((s / 2 + 3) * i) / rh);
    const y = base - h - rh + i;
    P.rect(g, x + Math.round(s / 2) - hw, y, hw * 2, 1, i % 3 === 0 ? '#7a3040' : '#b13e53');
    P.px(g, x + Math.round(s / 2) - hw, y, '#ef7d57');
  }
  P.rect(g, x - 3, base - h, s + 6, 1, '#5d275d');
  // cheminée
  const cx = x + Math.round(s * 0.72);
  P.rect(g, cx, base - h - rh + 1, 4, Math.round(rh * 0.55), '#566c86');
  P.rect(g, cx - 1, base - h - rh, 6, 2, '#94b0c2');
  // porte
  const dw = Math.max(4, Math.round(s * 0.18));
  const dx = x + Math.round(s * 0.42);
  P.rect(g, dx, base - Math.round(h * 0.62), dw, Math.round(h * 0.62), '#3a2420');
  P.rect(g, dx, base - Math.round(h * 0.62), dw, 1, '#8a6a4a');
  P.px(g, dx + dw - 2, base - Math.round(h * 0.3), '#ffcd75');
  return { chimney: [cx + 2, base - h - rh - 1], h, rh };
}

export default {
  init(S) {
    const { W, H } = S;
    const r = S.rand;
    const st = { twinkles: [], shoot: null, nextShoot: 2 };
    const hz = Math.round(H * 0.66);

    st.sky = S.layer(0, (g, b) => {
      P.vgrad(g, b.x0, b.y0, b.w, b.h, SKY);
      // voie lactée : une traînée en diagonale, discrète
      const band = (x, y) => Math.max(0, 1 - Math.abs((y - H * 0.08) - (x - W * 0.15) * 0.28) / (H * 0.2));
      P.veil(g, b.x0, b.y0, b.w, Math.round(H * 0.6), '#29366f', (x, y) => band(x, y) * (0.25 + P.fbm2(x * 0.02, y * 0.04, 11) * 0.7));
      P.veil(g, b.x0, b.y0, b.w, Math.round(H * 0.6), '#5d275d', (x, y) => band(x, y) * Math.max(0, P.fbm2(x * 0.03 + 40, y * 0.05 + 9, 5) - 0.42) * 1.6);
      P.veil(g, b.x0, b.y0, b.w, Math.round(H * 0.6), '#3b5dc9', (x, y) => band(x, y) * Math.max(0, P.fbm2(x * 0.045 + 3, y * 0.08, 17) - 0.56) * 2.2);
      P.stars(g, b.x0, b.y0, b.w, Math.round(H * 0.8), Math.round((W * H) / 240), 3);
    });

    st.far = S.layer(0.12, (g, b) => {
      const s = Math.max(14, Math.round(H * 0.13));
      const slots = [[0.07, 0.1, 'spade'], [0.3, 0.05, 'die'], [0.66, 0.07, 'heart'], [0.88, 0.2, 'diamond']];
      for (const [fx, fy, kind] of slots) constellation(g, kind, Math.round(W * fx), Math.round(H * fy), s, st.twinkles);
      // lune
      const mr = Math.max(7, Math.round(H * 0.075));
      const mx = Math.round(W * 0.82);
      const my = Math.round(H * 0.17);
      P.veil(g, mx - mr * 2, my - mr * 2, mr * 4, mr * 4, '#566c86', (x, y) => {
        const d = Math.hypot(x - mx, y - my) / (mr * 2);
        return d < 1 ? (1 - d) * 0.55 : 0;
      });
      P.ball(g, mx, my, mr, ['#94b0c2', '#c8d8e4', '#f4f4f4', '#fffdf0']);
      P.disc(g, mx - mr * 0.3, my + mr * 0.25, Math.max(1, mr * 0.16), '#94b0c2');
      P.disc(g, mx + mr * 0.25, my - mr * 0.3, Math.max(1, mr * 0.1), '#94b0c2');
      P.px(g, mx + mr * 0.35, my + mr * 0.35, '#94b0c2');
    });

    for (let i = 0; i < Math.round((W * H) / 2600); i++) {
      st.twinkles.push({ x: r.int(0, W), y: r.int(0, Math.round(H * 0.6)), c: r.pick(['#f4f4f4', '#73eff7', '#ffcd75']), f: r.range(0.7, 2.4), big: r.chance(0.2) });
    }

    // nuages qui dérivent
    st.clouds = S.strip(Math.max(260, W), Math.round(H * 0.3), (g, w, h) => {
      for (let i = 0; i < 7; i++) {
        const cw = r.int(26, 58);
        P.cloud(g, r.int(cw, w - cw), r.int(8, h - 8), cw, r.int(5, 9), ['#29366f', '#3b4a86', '#566c86'], 20 + i);
      }
    });

    st.mount = S.layer(0.25, (g, b) => {
      P.ridge(g, { x0: b.x0, x1: b.x1, base: hz, amp: H * 0.3, seed: 12, freq: 0.012, peak: 1.2, bottom: b.y1, color: '#232a5a', light: '#3b4a86', dark: '#1a1f45', snow: { color: '#94b0c2', shade: '#566c86', line: hz - H * 0.19, max: 6 } });
    });
    st.hills = S.layer(0.45, (g, b) => {
      const ys = P.ridge(g, { x0: b.x0, x1: b.x1, base: hz + H * 0.1, amp: H * 0.14, seed: 31, freq: 0.01, bottom: b.y1, color: '#1b2140', light: '#29366f' });
      const rr = P.rng(8);
      for (let x = b.x0; x < b.x1; x += rr.int(4, 9)) {
        const y = ys[x - b.x0];
        if (rr.chance(0.75)) P.pine(g, x, y + 1, rr.int(8, 17), ['#12183a', '#1c2a55', '#2c4070'], '#12183a');
      }
    });
    st.near = S.layer(0.75, (g, b) => {
      const ys = P.ridge(g, { x0: b.x0, x1: b.x1, base: hz + H * 0.24, amp: H * 0.12, seed: 77, freq: 0.007, bottom: b.y1, color: '#141a36', light: '#257179' });
      P.tufts(g, b.x0, b.x1, ys, ['#257179', '#1d4b3c'], 5, 0.3, 3);
      // la chaumière et son grand arbre, à droite
      const hx = Math.round(W * 0.76);
      const hw = Math.max(16, Math.round(H * 0.11));
      const hy = ys[Math.min(ys.length - 1, hx + Math.round(hw / 2) - b.x0)] + 2;
      const rr = P.rng(4);
      P.pine(g, hx - Math.round(hw * 0.6), hy + 1, Math.round(hw * 1.5), ['#0e1830', '#16314a', '#257179'], '#2a1c1c');
      const info = cottage(g, hx, hy, hw);
      st.house = { x: hx, y: hy, w: hw, ...info };
      // barrière
      for (let x = hx + hw + 4; x < hx + hw + 30; x += 4) { P.rect(g, x, hy - 4, 1, 4, '#8a6a4a'); }
      P.rect(g, hx + hw + 3, hy - 3, 28, 1, '#6a4a3a');
      for (let i = 0; i < 5; i++) P.pine(g, rr.int(b.x0, Math.round(W * 0.6)), ys[Math.max(0, rr.int(0, Math.round(W * 0.6)))] + 2, rr.int(12, 24), ['#0e1830', '#16314a', '#1f5560'], '#2a1c1c');
    });
    st.front = S.layer(1.2, (g, b) => {
      const ys = P.ridge(g, { x0: b.x0, x1: b.x1, base: H * 0.98, amp: H * 0.07, seed: 91, freq: 0.02, bottom: b.y1, color: '#0b0e1e' });
      P.tufts(g, b.x0, b.x1, ys, ['#0b0e1e', '#141a36'], 9, 0.6, 6);
    });

    st.smoke = S.emitter({
      max: 26, rate: 5, warm: 4,
      spawn: (p) => { p.x = st.house.chimney[0]; p.y = st.house.chimney[1]; p.vx = r.range(1, 4); p.vy = r.range(-7, -4); p.life = r.range(2.5, 4.5); p.max = p.life; },
      tick: (p, dt) => { p.vx += dt * 1.2; },
      draw: (g, p, x, y) => {
        const k = 1 - p.life / p.max;
        const s = 1 + Math.floor(k * 3);
        g.fillStyle = k < 0.4 ? '#94b0c2' : '#566c86';
        for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) if (k < 0.55 || (dx + dy) % 2 === 0) g.fillRect(x + dx, y + dy, 1, 1);
      },
    });
    st.flies = S.emitter({
      max: Math.round(W / 14), rate: 3, warm: 6,
      spawn: (p) => { p.x = r.range(0, W); p.y = r.range(H * 0.62, H); p.vx = r.range(-3, 3); p.vy = r.range(-2, 2); p.life = r.range(4, 9); p.ph = r.range(0, 6); },
      tick: (p, dt, S2) => { p.vx += Math.sin(S2.t * 1.3 + p.ph) * dt * 4; p.vy += Math.cos(S2.t * 1.7 + p.ph) * dt * 3; },
      draw: (g, p, x, y, S2) => {
        const on = Math.sin(S2.t * 3 + p.ph) > -0.2;
        if (!on) return;
        g.fillStyle = '#a7f070';
        g.fillRect(x, y, 1, 1);
        if (Math.sin(S2.t * 3 + p.ph) > 0.6) { g.fillStyle = '#38b764'; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); g.fillStyle = '#f4f4f4'; g.fillRect(x, y, 1, 1); }
      },
    });
    return st;
  },

  frame(g, S, st) {
    const { W, H, t } = S;
    S.blit(g, st.sky);
    S.blit(g, st.far);
    // scintillement
    const [fx, fy] = S.par(0.12);
    for (const s of st.twinkles) {
      const v = Math.sin(t * s.f + s.x);
      if (v < 0.35) continue;
      g.fillStyle = s.c;
      g.fillRect(s.x + fx, s.y + fy, 1, 1);
      if (s.big && v > 0.8) { g.fillRect(s.x + fx - 1, s.y + fy, 3, 1); g.fillRect(s.x + fx, s.y + fy - 1, 1, 3); }
    }
    // étoile filante
    st.nextShoot -= S.dt;
    if (st.nextShoot <= 0 && !st.shoot) {
      st.shoot = { x: Math.random() * W * 0.8 + W * 0.1, y: Math.random() * H * 0.25, vx: (Math.random() < 0.5 ? -1 : 1) * (90 + Math.random() * 60), vy: 40 + Math.random() * 30, life: 0.8 };
      st.nextShoot = 4 + Math.random() * 7;
    }
    if (st.shoot) {
      const s = st.shoot;
      s.x += s.vx * S.dt; s.y += s.vy * S.dt; s.life -= S.dt;
      for (let i = 0; i < 9; i++) {
        g.fillStyle = i < 2 ? '#f4f4f4' : i < 5 ? '#73eff7' : '#3b5dc9';
        g.fillRect(Math.round(s.x - (s.vx * i) / 70), Math.round(s.y - (s.vy * i) / 70), 1, 1);
      }
      if (s.life <= 0) st.shoot = null;
    }
    S.scroll(g, st.clouds, t * 2.2, H * 0.2, 0.18);
    S.blit(g, st.mount);
    S.scroll(g, st.clouds, t * 4 + 90, H * 0.36, 0.3);
    S.blit(g, st.hills);
    S.blit(g, st.near);
    // fenêtres qui vacillent
    const [nx, ny] = S.par(0.75);
    const hs = st.house;
    const lit = Math.sin(t * 9) + Math.sin(t * 13.7) > -0.6 ? '#ffcd75' : '#ef7d57';
    const ww = Math.max(3, Math.round(hs.w * 0.16));
    const wy = hs.y - Math.round(hs.h * 0.68);
    for (const wx of [hs.x + Math.round(hs.w * 0.12), hs.x + Math.round(hs.w * 0.72)]) {
      g.fillStyle = '#3a2420';
      g.fillRect(wx + nx - 1, wy + ny - 1, ww + 2, ww + 2);
      g.fillStyle = lit;
      g.fillRect(wx + nx, wy + ny, ww, ww);
      g.fillStyle = '#fff3d4';
      g.fillRect(wx + nx, wy + ny, 1, 1);
      g.fillStyle = '#3a2420';
      g.fillRect(wx + nx + Math.floor(ww / 2), wy + ny, 1, ww);
    }
    st.smoke.step(S.dt);
    st.smoke.draw(g, 0.75);
    st.flies.step(S.dt);
    st.flies.draw(g, 0.9);
    S.blit(g, st.front);
  },
};
