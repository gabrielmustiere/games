/* Décor du YAMS : le casino du bord de mer, une nuit des années folles.
   Vu depuis l'eau : façade Art déco couverte d'ampoules qui courent (chenillard), enseigne, dé lumineux au fronton,
   projecteurs qui balaient le ciel, grande roue, phare, hôtels, palmiers, voitures anciennes et promeneurs élégants
   sur la promenade, reflets dans la mer, voilier et canot, guirlande d'ampoules au premier plan.
   Paramètre : progress (0..1) — la ville s'illumine au fil de la partie (absent = tout est allumé).
   Événements : roll (le dé du fronton change de face), zero (les ampoules sautent une seconde), big (les projecteurs
   s'emballent), bonus (jackpot : l'enseigne s'affole), yams (feu d'artifice), win (bouquet final), over. */
import * as P from '../pix.js';

const INK = '#070818';
const SKY = [[0, '#070818'], [0.28, '#0d1130'], [0.52, '#191c4a'], [0.74, '#35215e'], [0.9, '#6a2a5e'], [1, '#a5405c']];
const WALL = [[0, '#33264e'], [0.4, '#6e4458'], [0.78, '#c2855a'], [1, '#f2c888']]; // façade éclairée par le bas
const GOLD = '#ffcd75';
const CREAM = '#fff3c4';
const AMBER = '#ef9a4a';
const PINK = '#ff6b9a';
const CYAN = '#6fe3e1';
const OFF = '#4a2f3a'; // ampoule éteinte
const FW = [[GOLD, CREAM], [PINK, '#ffd0e0'], [CYAN, '#e0fffb'], ['#f4f4f4', GOLD], ['#e0304a', '#ffb0a0'], ['#a7f070', '#f0ffd0']];
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

// --- sprites -----------------------------------------------------------------
const CAR = [
  '....kkkkkkkkkk..........',
  '...kddddddddddk.........',
  '...kdwwwdwwwwdk.........',
  '...kdwwwdwwwwdkk........',
  '.kkkbbbbbbbbbbbbkkkkkkk.',
  'kbbbbbbbbbbbbbbbbbbbbbby',
  'rbbbbbbbbbbbbbbbbbbbbbbk',
  'kbkkkkkbccccccccbkkkkkbk',
  '.kkgggkk........kkgggkk.',
  '...kkk............kkk...',
];
const CAR_S = [
  '...kkkkkk....',
  '..kdwwdwdk...',
  'kkkbbbbbbkkk.',
  'rbbbbbbbbbbby',
  'kkgkkbbbkkgkk',
  '.kkk.....kkk.',
];
const MAN_TOP = ['..kkk..', '..kkk..', '.kkkkk.', '..sss..', '..sss..', '.kkwkk.', 'kkkwkkk', 'k.kkk.k', 's.kkk.s', '..kkk..'];
const MAN = [[...MAN_TOP, '..k.k..', '..k.k..', '.kk.kk.'], [...MAN_TOP, '...k...', '...k...', '..kk...']];
const WOM_TOP = ['.......', '..rrr..', '.rrrrr.', '.rsss..', '..sss..', '..ddd..', '.ddddd.', 's.ddd.s', '..ddd..', '.ddddd.', '.f.f.f.'];
const WOM = [[...WOM_TOP, '..s.s..', '..k.k..'], [...WOM_TOP, '...s...', '..kk...']];
const MAN_S = [['.k.', '.k.', '.s.', 'kkk', 'kkk', '.k.', 'k.k'], ['.k.', '.k.', '.s.', 'kkk', 'kkk', '.k.', '.k.']];
const WOM_S = [['...', '.r.', '.s.', 'ddd', 'ddd', 'ddd', '.s.'], ['...', '.r.', '.s.', 'ddd', 'ddd', 'ddd', 's..']];
const YACHT = [
  '......k......',
  '.....kwk.....',
  '.....kwwk....',
  '....kwkwwk...',
  '....kwkwwk...',
  '...kwwkwwwk..',
  '...kwwkwwwk..',
  '..kwwwkwwwwk.',
  '..kkkkkkkkkk.',
  '......k......',
  'kyyyyyyyyyyyk',
  '.kbbbbbbbbbk.',
  '..kkkkkkkkk..',
];
const LAUNCH = [
  '.....kkk......',
  '....kwwck.....',
  'rkkkkbbbkkkkk.',
  '.kbbbbbbbbbbby',
  '..kkkkkkkkkk..',
];

// --- outils --------------------------------------------------------------------
// parcourt une polyligne (segments droits) et appelle fn(x, y, k) tous les `step` pixels
function trace(pts, step, fn) {
  let n = 0;
  let k = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    const len = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
    for (let d = 0; d < len; d++, n++) {
      if (n % step === 0) fn(Math.round(ax + ((bx - ax) * d) / len), Math.round(ay + ((by - ay) * d) / len), k++);
    }
  }
}

// faisceau de projecteur : un cône plein, ligne par ligne, plus dense près de la source
function beam(g, ox, oy, ang, half, len, alpha) {
  const s0 = Math.sin(ang - half);
  const s1 = Math.sin(ang + half);
  if (s0 > -0.2 || s1 > -0.2) return;
  const k0 = Math.cos(ang - half) / s0;
  const k1 = Math.cos(ang + half) / s1;
  const up = -Math.sin(ang) * len;
  g.fillStyle = CREAM;
  for (let pass = 0; pass < 2; pass++) {
    const yTop = Math.max(0, Math.round(oy - up * (pass ? 0.5 : 1)));
    g.globalAlpha = alpha;
    for (let y = oy - 1; y >= yTop; y--) {
      const dy = y - oy;
      const xa = ox + dy * k0;
      const xb = ox + dy * k1;
      const l = Math.round(Math.min(xa, xb));
      g.fillRect(l, y, Math.max(1, Math.round(Math.max(xa, xb)) - l + 1), 1);
    }
  }
  g.globalAlpha = 1;
}

// palme qui retombe (premier plan) : une nervure courbe et ses folioles
function frond(g, x, y, dir, ang, len) {
  for (let i = 0; i <= len; i++) {
    const px = Math.round(x + dir * Math.cos(ang) * i);
    const py = Math.round(y + Math.sin(ang) * i + (i * i * 0.55) / len);
    const l = 1 + Math.round(Math.sin((Math.PI * i) / len) * len * 0.2);
    if (i % 2 === 0) P.rect(g, px, py, 1, l, i % 4 ? '#06121c' : '#0b2428');
    P.rect(g, px, py, 2, 2, '#06121c');
    if (i % 3 === 0) P.px(g, px, py - 1, '#1f6a64');
  }
}

// un bouquet de feu d'artifice : kind 0 = sphère, 1 = anneau, 2 = saule doré
function shell(st, x, y, kind, rnd) {
  const pal = kind === 2 ? FW[0] : FW[Math.floor(rnd() * FW.length)];
  const H = st.H;
  const n = st.G.small ? 28 : 64;
  const sp = H * 0.15 * (0.8 + rnd() * 0.5);
  st.sparks.add(n, (p) => {
    const a = rnd() * Math.PI * 2;
    const v = kind === 1 ? sp : sp * Math.sqrt(rnd());
    p.x = x;
    p.y = y;
    p.vx = Math.cos(a) * v;
    p.vy = Math.sin(a) * v;
    p.life = (kind === 2 ? 1.5 : 0.9) + rnd() * 0.7;
    p.max = p.life;
    p.c = pal[0];
    p.c2 = pal[1];
    p.g = H * (kind === 2 ? 0.09 : 0.045);
  });
  st.glow = 1;
  st.glowC = pal[0];
}

function geometry(W, H) {
  const small = H < 170;
  const hz = Math.round(H * 0.6); // pied des collines
  const base = hz + Math.max(3, Math.round(H * 0.035)); // sol de la promenade, au pied du casino
  const road = small ? 4 : 7; // chaussée et trottoirs
  const quayTop = base + road; // bord du quai
  const water = quayTop + Math.max(3, Math.round(H * 0.03)); // surface de l'eau
  const cx = Math.round(W / 2);
  let cw = Math.round(Math.min(W * 0.72, H * 0.64)); // largeur de la façade
  cw -= cw % 2;
  const bh = Math.round(cw * 0.34); // hauteur des ailes
  const tw = Math.max(15, Math.round(cw * 0.26)) | 1; // largeur de la tour
  const tH = Math.round(P.clamp(H * 0.34, cw * 0.62, cw * 1.05)); // hauteur de la tour
  const ew = Math.max(7, Math.round(cw * 0.12)); // pavillons d'angle
  const eh = Math.round(bh * 1.22);
  const sp = Math.max(5, Math.round(tH * 0.16)); // flèche
  return { small, hz, base, road, quayTop, water, cx, cw, bh, tw, tH, ew, eh, sp, x0: cx - cw / 2, x1: cx + cw / 2 };
}

// La façade du casino. on = fenêtres allumées ; out (facultatif) reçoit ampoules, fenêtres, enseigne, dé, projecteurs
function drawCasino(g, G, on, out) {
  const { small, cx, base, cw, bh, tw, tH, ew, eh, sp, x0, x1 } = G;
  const rr = P.rng(77);
  const HL = 'rgba(255,236,190,.22)';
  const SH = 'rgba(7,8,24,.42)';
  const FRAME = '#2a1a36';
  const half = (tw - 1) / 2;
  const tx0 = cx - half;
  const shaftH = Math.round(tH * 0.66);
  const s1h = Math.max(9, Math.round(tH * 0.2));
  const s1w = (tw - (small ? 4 : 8)) | 1;
  const s2w = Math.max(5, Math.round(tw * 0.45)) | 1;
  const ySh = base - shaftH;
  const yS1 = ySh - s1h;
  const yTop = base - tH;

  const block = (x, y, w, h) => {
    P.vgrad(g, x, y, w, h, WALL);
    P.rect(g, x, y, 1, h, HL);
    P.rect(g, x + w - 1, y, 1, h, SH);
    P.rect(g, x - 1, y, w + 2, 1, '#f6dca0'); // corniche
    P.rect(g, x, y + 1, w, 1, SH);
  };
  const win = (x, y, w, h, th, arch) => {
    P.rect(g, x - 1, y - 1, w + 2, h + 2, FRAME);
    if (on) {
      P.vgrad(g, x, y, w, h, [CREAM, GOLD, AMBER]);
      if (w >= 4) {
        P.rect(g, x + (w >> 1), y, 1, h, '#8a4a2a');
        P.rect(g, x, y + Math.round(h * 0.35), w, 1, '#8a4a2a');
      }
    } else {
      P.rect(g, x, y, w, h, '#1a1436');
      P.rect(g, x, y, 1, h, '#2c2452');
    }
    if (arch && w >= 4) { P.px(g, x, y, FRAME); P.px(g, x + w - 1, y, FRAME); }
    if (out) out.windows.push({ x: x - 1, y: y - 1, w: w + 2, h: h + 2, th });
  };

  // le corps : deux ailes basses
  block(x0, base - bh, cw, bh);
  P.rect(g, x0, base - 2, cw, 2, '#5a3a4a');
  // pavillons d'angle, plus hauts, coiffés d'un attique en gradin
  for (const ex of [x0, x1 - ew]) {
    block(ex, base - eh, ew, eh);
    P.rect(g, ex + 2, base - eh - 2, ew - 4, 2, '#7a4a56');
    P.rect(g, ex + 2, base - eh - 2, ew - 4, 1, '#f6dca0');
    P.rect(g, ex + (ew >> 1) - 1, base - eh - 4, 3, 2, '#8a8aa8'); // lanterne du projecteur
    const ww = Math.max(2, ew - (small ? 4 : 8));
    win(ex + ((ew - ww) >> 1), base - Math.round(eh * 0.78), ww, Math.round(eh * 0.6), 0, true);
  }
  // fenêtres des ailes, entre pilastres
  const pitch = small ? 5 : 9;
  const winW = small ? 3 : 5;
  for (const side of [0, 1]) {
    const a = side ? cx + half + 1 : x0 + ew;
    const end = side ? x1 - ew : tx0;
    const ww = end - a;
    const n = Math.max(1, Math.floor((ww - 1) / pitch));
    const off = a + ((ww - n * pitch) >> 1);
    for (let i = 0; i < n; i++) {
      const wx = off + i * pitch + ((pitch - winW) >> 1);
      win(wx, base - Math.round(bh * 0.76), winW, Math.round(bh * 0.58), rr.chance(0.55) ? 0 : rr.range(0.3, 0.95), !small);
      P.rect(g, off + i * pitch, base - bh + 2, 1, bh - 4, HL);
    }
    P.rect(g, off + n * pitch, base - bh + 2, 1, bh - 4, HL);
    for (let x = a + 1; x < end - 1; x += 2) P.px(g, x, base - bh + 3, '#f6dca0'); // frise sous la corniche
  }

  // la tour : fût, deux gradins, flèche
  block(tx0, ySh, tw, shaftH);
  block(cx - (s1w - 1) / 2, yS1, s1w, s1h);
  block(cx - (s2w - 1) / 2, yTop, s2w, yS1 - yTop);
  P.rect(g, cx, yTop - sp, 1, sp, '#c9a56a');
  if (!small) {
    const k = Math.round(sp * 0.4);
    P.rect(g, cx - 1, yTop - k, 3, k, '#8a5a4a');
    P.rect(g, cx - 1, yTop - k, 1, k, '#c9a56a');
  }

  // l'entrée : portes dorées sous la marquise
  const doorH = Math.max(6, Math.round(bh * 0.42));
  const nd = small ? (tw >= 19 ? 2 : 1) : 3;
  const dw = Math.max(3, Math.floor((tw - 6 - (nd - 1) * 2) / nd));
  const total = nd * dw + (nd - 1) * 2;
  for (let i = 0; i < nd; i++) {
    const dx = cx - (total >> 1) + i * (dw + 2);
    P.rect(g, dx, base - doorH, dw, doorH, FRAME);
    P.vgrad(g, dx + 1, base - doorH + 1, dw - 2, doorH - 1, [CREAM, GOLD, AMBER]);
    if (dw >= 5) P.rect(g, dx + (dw >> 1), base - doorH + 1, 1, doorH - 1, '#8a4a2a');
  }
  const cnW = tw + (small ? 4 : 10);
  const cnY = base - doorH - 3;
  P.rect(g, cx - (cnW >> 1), cnY, cnW, 3, '#8a1830');
  P.rect(g, cx - (cnW >> 1), cnY, cnW, 1, '#e0304a');
  P.rect(g, cx - (cnW >> 1), cnY + 2, cnW, 1, GOLD);
  for (let x = cx - (cnW >> 1); x <= cx + (cnW >> 1); x += 2) P.px(g, x, cnY + 3, CREAM);

  // l'enseigne
  const sc = tw >= 45 ? 2 : 1;
  const sgW = P.textW('CASINO', sc) + 6;
  const sgH = 5 * sc + 4;
  const sgX = cx - ((sgW - 1) >> 1);
  const sgY = cnY - sgH - 1;
  P.rect(g, sgX - 1, sgY - 1, sgW + 2, sgH + 2, '#c98a2b');
  P.rect(g, sgX, sgY, sgW, sgH, '#1c0a1c');
  P.text(g, 'CASINO', sgX + 3, sgY + 2, '#5a2030', { scale: sc });

  // l'éventail Art déco au-dessus de l'enseigne
  const fanY = sgY - 3;
  let R = Math.min(Math.round(tw * 0.42), fanY - ySh - 2);
  if (R >= 4) {
    const N = R >= 12 ? 11 : 7;
    P.paint(g, cx - R, fanY - R, 2 * R + 1, R + 1, (px, py) => {
      const dx = px - cx;
      const dy = fanY - py;
      const d2 = dx * dx + dy * dy;
      if (dy < 0 || d2 > R * R + R) return null;
      if (d2 <= R * R * 0.09 + 1) return CREAM;
      return Math.floor((Math.atan2(dy, dx) / Math.PI) * N * 0.9999) % 2 ? '#b0203a' : GOLD;
    });
  } else R = 0;
  // hautes baies du fût, quand la tour est élancée
  const stripTop = ySh + 3;
  const stripBot = fanY - R - 3;
  if (stripBot - stripTop >= 6) {
    const ns = tw >= 40 ? 5 : 3;
    const sw = tw >= 40 ? 3 : 1;
    const gap = Math.floor(tw / (ns + 1));
    for (let i = 0; i < ns; i++) win(tx0 + gap * (i + 1) - (sw >> 1), stripTop, sw, stripBot - stripTop, rr.range(0.35, 0.95), false);
  }

  // le dé lumineux, sur le premier gradin
  const ds = s1w >= 17 && s1h >= 15 ? 12 : 7;
  const dX = cx - (ds >> 1);
  const dY = yS1 + ((s1h - ds) >> 1) + 1;
  P.rect(g, dX - 1, dY - 1, ds + 2, ds + 2, '#c98a2b');
  P.rect(g, dX, dY, ds, ds, '#1c0a1c');

  if (!out) return;
  out.sign = { x: sgX + 3, y: sgY + 2, sc };
  out.die = { x: dX, y: dY, s: ds };
  out.beacon = { x: cx, y: yTop - sp - 1 };
  out.search = [[x0 + (ew >> 1), base - eh - 4], [x1 - ew + (ew >> 1), base - eh - 4], [cx, yTop - 1]];
  // chenillard : il part des deux angles de la façade et grimpe jusqu'au sommet de la tour
  const a1 = cx - (s1w - 1) / 2 - 1;
  const a2 = cx - (s2w - 1) / 2 - 1;
  const path = [[x0 - 1, base - 2], [x0 - 1, base - eh - 1], [x0 + ew, base - eh - 1], [x0 + ew, base - bh - 1], [tx0 - 1, base - bh - 1],
    [tx0 - 1, ySh - 1], [a1, ySh - 1], [a1, yS1 - 1], [a2, yS1 - 1], [a2, yTop - 1], [cx + 1, yTop - 1]];
  trace(path, 2, (x, y, k) => {
    const th = y < yS1 ? 0.7 : y < ySh ? 0.45 : 0;
    out.bulbs.push({ x, y, k, grp: 0, th, c: CREAM });
    if (x !== cx) out.bulbs.push({ x: 2 * cx - x, y, k, grp: 0, th, c: CREAM });
  });
  // cadre de l'enseigne
  trace([[sgX - 2, sgY - 2], [sgX + sgW + 1, sgY - 2], [sgX + sgW + 1, sgY + sgH + 1], [sgX - 2, sgY + sgH + 1], [sgX - 2, sgY - 2]], 2,
    (x, y, k) => out.bulbs.push({ x, y, k, grp: 1, th: 0, c: k % 2 ? PINK : CREAM }));
  // arc de l'éventail
  if (R >= 5) {
    const n = Math.round((Math.PI * (R + 1)) / 2.2);
    for (let i = 0; i <= n; i++) {
      const a = Math.PI + (Math.PI * i) / n;
      out.bulbs.push({ x: Math.round(cx + Math.cos(a) * (R + 1)), y: Math.round(fanY + Math.sin(a) * (R + 1)), k: i, grp: 2, th: 0.2, c: GOLD });
    }
  }
}

export default {
  focus: [0.5, 0.45],

  init(S) {
    const { W, H } = S;
    const r = S.rand;
    const G = geometry(W, H);
    const { small, hz, base, quayTop, water, cx, cw } = G;
    const st = {
      G, H, twinkles: [], farLights: [], hotelWins: [], neons: [], garland: [], queue: [], rockets: [],
      wild: 0, blackout: 0, jackpot: 0, glow: 0, glowC: GOLD, chase: 0, face: 5, faceT: 0, nextFw: 6,
    };

    // --- ciel : dégradé tramé, étoiles, croissant de lune -------------------------
    st.sky = S.layer(0, (g, b) => {
      P.vgrad(g, b.x0, b.y0, b.w, hz + 6 - b.y0, SKY);
      P.rect(g, b.x0, hz + 6, b.w, b.y1 - hz - 6, '#0b0e2c');
      P.stars(g, b.x0, b.y0, b.w, Math.round(H * 0.5), Math.round((W * H) / 300), 9, ['#f4f4f4', '#c8d4ff', GOLD, '#8a9ad8']);
      const mr = Math.max(5, Math.round(H * 0.05));
      const mx = Math.round(W * 0.83);
      const my = Math.round(H * 0.15);
      P.veil(g, mx - mr * 3, my - mr * 3, mr * 6, mr * 6, '#35215e', (x, y) => {
        const d = Math.hypot(x - mx, y - my) / (mr * 3);
        return d < 1 ? (1 - d) * 0.55 : 0;
      });
      P.paint(g, mx - mr - 1, my - mr - 1, mr * 2 + 3, mr * 2 + 3, (x, y) => {
        const dx = x - mx;
        const dy = y - my;
        if (dx * dx + dy * dy > mr * mr + mr) return null;
        const ex = dx - mr * 0.5;
        const ey = dy + mr * 0.28;
        if (ex * ex + ey * ey < mr * mr * 0.9) return null; // la part d'ombre
        return dx + dy > mr * 0.2 && P.bayer(x, y) < 0.5 ? '#e6d49a' : '#fff6d8';
      });
    });
    for (let i = 0; i < Math.round((W * H) / 2600); i++) {
      st.twinkles.push({ x: r.int(0, W), y: r.int(0, Math.round(H * 0.5)), c: r.pick(['#f4f4f4', GOLD, '#c8d4ff']), f: r.range(0.7, 2.6), big: r.chance(0.25) });
    }
    st.clouds = S.strip(Math.max(220, W), Math.max(18, Math.round(H * 0.2)), (g, w, h) => {
      for (let i = 0; i < 5; i++) {
        const cl = r.int(24, 60);
        P.cloud(g, r.int(cl, w - cl), r.int(5, h - 5), cl, r.int(3, 5), ['#191c4a', '#272458', '#4a2f6e'], 60 + i);
      }
    });

    // --- collines lointaines : villas éclairées, phare sur le cap -----------------
    st.far = S.layer(0.1, (g, b) => {
      const ys = P.ridge(g, { x0: b.x0, x1: b.x1, base: hz + 3, amp: H * 0.15, seed: 7, freq: 3.2 / W, oct: 3, bottom: hz + 16, color: '#12143a', light: '#252a5c' });
      const rr = P.rng(19);
      for (let i = 0; i < W * 0.3; i++) {
        const x = rr.int(b.x0, b.x1 - 1);
        const top = ys[x - b.x0];
        if (top + 2 >= hz + 4) continue;
        st.farLights.push({ x, y: rr.int(top + 2, hz + 4), c: rr.pick([GOLD, AMBER, '#ffe9a8', PINK]), th: rr() });
      }
      const lx = Math.round(W * 0.91);
      const ly = ys[P.clamp(lx - b.x0, 0, ys.length - 1)];
      const lh = Math.max(6, Math.round(H * 0.06));
      P.rect(g, lx - 1, ly - lh, 3, lh + 1, '#c8c0d8');
      for (let y = ly - lh + 2; y < ly; y += 4) P.rect(g, lx - 1, y, 3, 2, '#b0203a');
      P.rect(g, lx + 1, ly - lh, 1, lh + 1, '#5a5478');
      P.rect(g, lx - 2, ly - lh - 2, 5, 2, '#1c1a44');
      P.px(g, lx, ly - lh - 3, '#1c1a44');
      st.lighthouse = { x: lx, y: ly - lh - 1 };
    });

    // --- la ville : grande roue, hôtels de la promenade ---------------------------
    st.town = S.layer(0.28, (g, b) => {
      const rr = P.rng(31);
      const R = Math.max(9, Math.round(Math.min(H * 0.125, W * 0.2)));
      const wx = Math.round(W * 0.16);
      const wy = base - R - Math.max(5, Math.round(H * 0.06));
      st.wheel = { x: wx, y: wy, R };
      P.line(g, wx, wy, wx - Math.round(R * 0.6), base, '#3a3778', small ? 1 : 2);
      P.line(g, wx, wy, wx + Math.round(R * 0.6), base, '#3a3778', small ? 1 : 2);
      P.ring(g, wx, wy, R, '#5a56a4');
      if (!small) P.ring(g, wx, wy, R - 3, '#3a3778');
      P.disc(g, wx, wy, small ? 1 : 2, '#8a86c8');
      let x = b.x0 - 3;
      while (x < b.x1) {
        const w = rr.int(small ? 7 : 11, small ? 13 : 22);
        const h = Math.round(H * rr.range(0.07, 0.19));
        const wall = rr.pick(['#1b1a46', '#221c4e', '#2a2056']);
        P.rect(g, x, base - h, w, h + 6, wall);
        P.rect(g, x, base - h, 1, h, '#3b2f6e');
        P.rect(g, x + w - 2, base - h, 2, h, '#141236');
        P.rect(g, x, base - h, w, 1, '#4a3a7a');
        let top = base - h;
        if (rr.chance(0.5) && w > 9) { // attique en gradin
          P.rect(g, x + 3, top - 3, w - 6, 3, wall);
          P.rect(g, x + 3, top - 3, w - 6, 1, '#4a3a7a');
          top -= 3;
        }
        if (rr.chance(0.4)) st.neons.push({ x: x + 2, y: top - 2, w: w - 4, c: rr.pick([PINK, CYAN, GOLD]), ph: rr.range(0, 6) });
        for (let wy2 = base - h + 3; wy2 < base - 3; wy2 += 4) {
          for (let wx2 = x + 2; wx2 < x + w - 2; wx2 += 3) {
            P.rect(g, wx2, wy2, 1, 2, '#12102e');
            if (rr.chance(0.7)) st.hotelWins.push({ x: wx2, y: wy2, c: rr.pick([GOLD, AMBER, '#ffe9a8', GOLD, CYAN]), th: rr.chance(0.3) ? 0 : rr() });
          }
        }
        x += w + rr.int(0, 2);
      }
      P.rect(g, b.x0, base, b.w, b.y1 - base, '#0e0f2a');
    });

    // --- le casino : façade éteinte, façade allumée (on y copie les fenêtres), silhouette noire (panne) ---
    const m = 6;
    const casX = G.x0 - m;
    const casY = base - G.tH - G.sp - 4;
    const casW = cw + 2 * m;
    const casH = base - casY;
    const mkCas = (on, out) => {
      const [c, g] = P.mk(casW, casH);
      g.translate(-casX, -casY);
      drawCasino(g, G, on, out);
      g.setTransform(1, 0, 0, 1, 0, 0);
      return c;
    };
    const out = { windows: [], bulbs: [] };
    st.casOff = mkCas(false, out);
    st.casOn = mkCas(true, null);
    st.casDark = P.tint(st.casOff, INK, 0.66);
    st.cas = { x: casX, y: casY };
    Object.assign(st, { windows: out.windows, bulbs: out.bulbs, sign: out.sign, die: out.die, beacon: out.beacon });
    st.search = out.search.map(([x, y], i) => ({ x, y, ph: i * 2.1, k: 0.8 + i * 0.23, tilt: [-0.28, 0.28, 0][i] }));
    // image de la façade toutes lumières allumées, pour son reflet dans l'eau
    const [refl, rg] = P.mk(casW, casH);
    rg.drawImage(st.casOn, 0, 0);
    for (const bl of out.bulbs) P.px(rg, bl.x - casX, bl.y - casY, bl.c);

    st.casinoL = S.layer(0.4, (g, b) => {
      P.rect(g, b.x0, base, b.w, b.y1 - base, '#15143a');
      P.rect(g, b.x0, base, b.w, 1, '#6a5a7a');
      P.rect(g, b.x0, base + 1, b.w, 1, '#3a3458');
      for (let x = b.x0 + 2; x < b.x1; x += 8) P.rect(g, x, base + (G.road >> 1) + 1, 3, 1, '#3d3966');
      // palmiers de part et d'autre de la façade
      const rr = P.rng(5);
      const ph = Math.max(9, Math.round(Math.min(H * 0.13, W * 0.14)));
      const step = Math.max(13, Math.round(ph * 1.15));
      for (let k = 0; k < 12; k++) {
        for (const side of [-1, 1]) {
          const px = side < 0 ? G.x0 - 5 - k * step : G.x1 + 5 + k * step;
          if (px < b.x0 - 10 || px > b.x1 + 10) continue;
          P.palm(g, px, base, Math.round(ph * rr.range(0.8, 1.15)), ['#0c2a2e', '#155a56', '#3aa890'], ['#3a2a30', '#6a4a3a'], 20 + k * 2 + side, side * rr.range(0.1, 0.3));
        }
      }
      g.drawImage(st.casOff, casX, casY);
      // tapis rouge, lueur chaude au pied de la façade
      const hw = small ? 2 : 4;
      P.veil(g, G.x0 - 4, base + 1, cw + 8, G.road, '#8a6a5a', (x, y) => 0.5 - (y - base) / (G.road * 1.5));
      P.rect(g, cx - hw, base, hw * 2 + 1, G.road - 1, '#b0203a');
      P.rect(g, cx - hw + 1, base, hw * 2 - 1, G.road - 1, '#d2263c');
    });

    // --- le quai : balustrade, réverbères, mur, et la mer avec le reflet de la façade ---
    st.quay = S.layer(0.42, (g, b) => {
      P.vgrad(g, b.x0, water, b.w, b.y1 - water, [[0, '#1c2258'], [0.25, '#121640'], [1, '#070818']]);
      const rr = P.rng(41);
      for (let i = 0; i < (b.w * (b.y1 - water)) / 70; i++) {
        const y = rr.int(water + 1, b.y1 - 1);
        P.rect(g, rr.int(b.x0, b.x1), y, rr.int(2, 5 + Math.round((y - water) / 8)), 1, rr.chance(0.5) ? '#232a66' : '#0c1034');
      }
      const rh = Math.min(b.y1 - water, casH);
      for (let i = 0; i < rh; i++) {
        if (i % 3 === 2) continue; // rides de l'eau
        const dx = Math.round(Math.sin(i * 0.9) * (1 + i * 0.05));
        g.globalAlpha = Math.max(0.06, 0.55 - i * (0.5 / rh));
        g.drawImage(refl, 0, casH - 1 - i, casW, 1, casX + dx, water + i, casW, 1);
      }
      g.globalAlpha = 1;
      const wallH = water - quayTop;
      P.rect(g, b.x0, quayTop, b.w, wallH, '#2a2548');
      P.rect(g, b.x0, quayTop, b.w, 1, '#8a7a9a');
      for (let x = b.x0, k = 0; x < b.x1; x += 7, k++) P.rect(g, x + (k % 2 ? 3 : 0), quayTop + 2, 1, Math.max(1, wallH - 3), '#1c1938');
      P.rect(g, b.x0, water - 1, b.w, 1, '#14122e');
      const bal = small ? 2 : 3;
      P.rect(g, b.x0, quayTop - bal - 1, b.w, 1, '#b8a8c0');
      for (let x = b.x0; x < b.x1; x += 2) P.rect(g, x, quayTop - bal, 1, bal, '#6a5e86');
      // réverbères, symétriques autour de l'entrée, et leur reflet
      const gap = Math.max(22, Math.round(H * 0.16));
      const lh = small ? 7 : 12;
      for (let k = 0; k < 20; k++) {
        for (const side of [-1, 1]) {
          const x = Math.round(cx + side * (gap / 2 + k * gap));
          if (x < b.x0 - 8 || x > b.x1 + 8) continue;
          const top = quayTop - bal - 1 - lh;
          P.veil(g, x - 6, top - 7, 13, 13, GOLD, (px, py) => {
            const d = Math.hypot(px - x, py - top + 1) / 6.5;
            return d < 1 ? (1 - d) * 0.5 : 0;
          });
          P.rect(g, x, top, 1, lh, '#3a3560');
          P.rect(g, x - 1, quayTop - bal - 2, 3, 2, '#4a4470');
          if (small) P.rect(g, x, top - 1, 1, 2, CREAM);
          else { P.rect(g, x - 1, top - 2, 3, 3, CREAM); P.px(g, x, top - 3, '#3a3560'); P.px(g, x + 1, top, GOLD); }
          for (let i = 1; water + i < b.y1; i += 2) {
            if (rr() > 1 - i / 46) continue;
            P.rect(g, x - 1 + Math.round(Math.sin(i * 1.3) * 1.5), water + i, i < 12 ? 3 : 2, 1, i < 10 ? GOLD : AMBER);
          }
        }
      }
      // grands palmiers du bord de mer
      const ph = Math.round(Math.min(H * 0.22, W * 0.2));
      for (const [fx, lean, sd] of [[0.07, 0.22, 3], [0.24, -0.16, 4], [0.77, 0.18, 5], [0.95, -0.24, 6]]) {
        P.palm(g, Math.round(W * fx), quayTop - 1, Math.round(ph * (0.85 + (sd % 3) * 0.1)), ['#081e24', '#0f3f40', '#2a8f7e'], ['#241a26', '#4a3438'], sd, lean);
      }
    });

    // --- vagues (deux bandes qui défilent), bateaux ---------------------------------
    const waveStrip = (h, per, c1, c2, seed) => S.strip(Math.max(48, Math.ceil(W / per) * per), h, (g, w) => {
      const rr = P.rng(seed);
      for (let y0 = 2; y0 < h - 1; y0 += 4) {
        const off = rr.int(0, per);
        for (let x = 0; x < w; x++) {
          const k = (((x + off) % per) / per) * Math.PI * 2;
          const y = y0 + Math.round(Math.sin(k) * 1.2);
          if (Math.sin(k + 0.8) > 0.1) P.px(g, x, y, c1);
          if (rr.chance(0.05)) P.px(g, x, y - 1, c2);
        }
      }
    });
    st.wave1 = waveStrip(Math.max(8, Math.round(H * 0.1)), 16, '#2a3276', '#5a66b8', 3);
    st.wave2 = waveStrip(Math.max(10, Math.round(H * 0.16)), 24, '#1c2360', GOLD, 4);
    st.yacht = P.spr(YACHT, { k: INK, w: '#e8dcc0', y: GOLD, b: '#8a1830' });
    const launch = P.spr(LAUNCH, { k: INK, w: '#c8d8e4', c: '#5a6a8a', b: '#6a3a1e', y: CREAM, r: '#e0304a' });
    st.launch = [launch, P.flip(launch)];
    st.boat = { x: W * 0.78, lx: W + 60, lv: -1 };

    // --- voitures anciennes et promeneurs -------------------------------------------
    st.carImgs = ['#8a1830', '#1f6a64', '#c9a56a', '#2c2c66'].map((bc) => {
      const img = P.spr(small ? CAR_S : CAR, { k: INK, b: bc, d: P.shade(bc, -0.35), w: GOLD, g: '#4a4a70', c: '#c8d8e4', y: CREAM, r: '#e0304a' });
      return [img, P.flip(img)];
    });
    st.cars = [0, 1, 2].map((i) => ({ x: r.range(-20, W + 20), v: (i % 2 ? -1 : 1) * r.range(9, 16) * (small ? 0.6 : 1), k: r.int(0, 3) }));
    st.folk = [];
    const nf = small ? 3 : Math.max(4, Math.round(W / 55));
    for (let i = 0; i < nf; i++) {
      const man = r.chance(0.5);
      const cols = man
        ? { k: '#0a0b22', s: '#f2c9a0', w: '#f4f4f4' }
        : { k: '#0a0b22', s: '#f2c9a0', r: r.pick(['#b0203a', '#35215e', '#1f6a64']), d: r.pick([CYAN, PINK, GOLD, '#f4f4f4']), f: CREAM };
      const set = small ? (man ? MAN_S : WOM_S) : (man ? MAN : WOM);
      st.folk.push({ x: r.range(0, W), v: r.sign() * r.range(2.5, 5), img: set.map((f) => P.spr(f, cols)), ph: r.range(0, 2) });
    }

    // --- premier plan : palmes, guirlande d'ampoules, ponton ------------------------
    st.front = S.layer(1.25, (g, b) => {
      const fl = Math.round(Math.min(W * 0.3, H * 0.36));
      for (const [ox, dir] of [[b.x0 - 2, 1], [b.x1 + 2, -1]]) {
        for (const [a, k] of [[0.12, 1], [0.42, 0.9], [0.8, 0.72], [1.12, 0.5]]) frond(g, ox, b.y0 - 3, dir, a, Math.round(fl * k));
      }
      const n = Math.max(2, Math.round(W / 95));
      const seg = b.w / n;
      const sag = Math.max(4, Math.round(H * 0.045));
      const y0 = Math.round(H * 0.025);
      const cols = [GOLD, PINK, CYAN, CREAM];
      let q = 0;
      for (let x = b.x0; x < b.x1; x++) {
        const u = ((x - b.x0) % seg) / seg;
        const y = y0 + Math.round(sag * 4 * u * (1 - u));
        P.px(g, x, y, '#1a1638');
        if ((x - b.x0) % (small ? 4 : 7) === 0) { st.garland.push({ x, y: y + 1, c: cols[q % 4], ph: r.range(0, 6), th: r() * 0.9 }); q++; }
      }
      const py = H - Math.max(3, Math.round(H * 0.035));
      P.rect(g, b.x0, py, b.w, b.y1 - py, '#06060f');
      P.rect(g, b.x0, py, b.w, 1, '#2a2040');
      const pg = Math.max(26, Math.round(W * 0.11));
      const phh = Math.max(6, Math.round(H * 0.05));
      for (let x = b.x0 + 8; x < b.x1; x += pg) {
        P.rect(g, x, py - phh, 3, phh, '#0c0a1a');
        P.rect(g, x, py - phh, 1, phh, '#2a2040');
        P.rect(g, x - 1, py - phh - 1, 5, 2, '#14102a');
        for (let i = 3; i < pg; i++) { // cordage
          const u = i / pg;
          P.px(g, x + i, py - phh + 2 + Math.round(12 * u * (1 - u)), '#3a2e44');
        }
      }
    });

    // --- particules : éclats sur l'eau, poussière dorée, feu d'artifice, étincelles ---
    st.glints = S.emitter({
      max: Math.round(W / 3), rate: W / 5, warm: 1,
      spawn: (p) => {
        p.x = r.chance(0.65) ? cx + r.range(-0.55, 0.55) * cw : r.range(0, W);
        p.y = r.range(water + 1, H);
        p.life = r.range(0.25, 0.9);
        p.s = r.int(1, 3);
        p.c = r.pick([GOLD, CREAM, AMBER, PINK, GOLD]);
      },
      draw: (g, p, x, y) => { g.fillStyle = p.c; g.fillRect(x, y, p.s, 1); },
    });
    st.motes = S.emitter({
      max: small ? 10 : 26, rate: small ? 2 : 5, warm: 4,
      spawn: (p) => {
        p.x = cx + r.range(-0.6, 0.6) * cw;
        p.y = r.range(base - G.bh * 1.2, base);
        p.vx = r.range(-2, 2);
        p.vy = r.range(-7, -2);
        p.life = r.range(2, 5);
        p.c = r.pick([GOLD, CREAM, PINK]);
        p.ph = r.range(0, 6);
      },
      draw: (g, p, x, y, S2) => { if (Math.sin(S2.t * 6 + p.ph) > 0) { g.fillStyle = p.c; g.fillRect(x, y, 1, 1); } },
    });
    st.sparks = S.emitter({
      max: small ? 200 : 700, rate: 0, spawn: () => {},
      tick: (p, dt) => {
        p.vy += p.g * dt;
        const k = 1 - 1.5 * dt;
        p.vx *= k;
        p.vy *= k;
      },
      draw: (g, p, x, y) => {
        const f = p.life / p.max;
        if (f < 0.3 && ((p.age * 24) | 0) % 2) return;
        g.fillStyle = f > 0.72 ? p.c2 : p.c;
        g.fillRect(x, y, 1, 1);
        if (f > 0.4) { g.fillStyle = p.c; g.fillRect(x - Math.round(p.vx * 0.07), y - Math.round(p.vy * 0.07), 1, 1); }
      },
    });
    st.zap = S.emitter({
      max: 80, rate: 0, spawn: () => {},
      tick: (p, dt) => { p.vy += 70 * dt; },
      draw: (g, p, x, y) => { g.fillStyle = p.life > 0.25 ? CREAM : AMBER; g.fillRect(x, y, 1, 1); },
    });
    // deux bouquets déjà épanouis : la fête a commencé (et la vignette du jeu en profite)
    shell(st, W * 0.67, H * 0.3, 0, r);
    for (let i = 0; i < 8; i++) st.sparks.step(0.05);
    shell(st, W * 0.32, H * 0.24, 1, r);
    for (let i = 0; i < 5; i++) st.sparks.step(0.05);
    st.glow = 0;
    return st;
  },

  pulse(S, st, kind, data) {
    const { W, H } = S;
    const volley = (n, span, wide = 1) => {
      for (let i = 0; i < n; i++) {
        st.queue.push({ at: S.t + (i / n) * span + Math.random() * 0.15, x: W * (0.5 + (Math.random() - 0.5) * 0.84 * wide), y: H * (0.08 + Math.random() * 0.24), kind: i % 3 });
      }
    };
    if (kind === 'yams') { volley(9, 2.6); st.wild = Math.max(st.wild, 3); }
    else if (kind === 'win') { volley(24, 6.5); st.wild = 7; st.jackpot = 7; }
    else if (kind === 'over') volley(5, 2.5);
    else if (kind === 'bonus') { volley(4, 1.2, 0.6); st.jackpot = 3; }
    else if (kind === 'big') st.wild = Math.max(st.wild, 3);
    else if (kind === 'zero') {
      st.blackout = 1.1;
      for (let i = 0; i < 26; i++) {
        const b = st.bulbs[Math.floor(Math.random() * st.bulbs.length)];
        st.zap.add(1, (p) => { p.x = b.x; p.y = b.y; p.vx = (Math.random() - 0.5) * 26; p.vy = -4 - Math.random() * 18; p.life = 0.3 + Math.random() * 0.45; });
      }
    } else if (kind === 'roll') {
      const f = Number(data && data.face);
      st.face = f >= 1 && f <= 6 ? f : 1 + Math.floor(Math.random() * 6);
      st.faceT = 0;
    }
  },

  frame(g, S, st) {
    const { W, H, t, dt } = S;
    const G = st.G;
    const { small, hz, quayTop, water } = G;
    const pr = S.p.progress == null ? 1 : P.clamp(S.p.progress);
    const lit = 0.32 + pr * 0.68; // seuil d'allumage des lumières de la ville
    st.wild = Math.max(0, st.wild - dt);
    st.blackout = Math.max(0, st.blackout - dt);
    st.jackpot = Math.max(0, st.jackpot - dt);
    st.glow = Math.max(0, st.glow - dt * 4);
    const wild = st.wild > 0;
    const dark = st.blackout > 0;
    st.chase += dt * (wild || st.jackpot > 0 ? 26 : 9);
    const ph = Math.floor(st.chase);

    S.blit(g, st.sky);
    if (st.glow > 0) { // le ciel s'embrase à chaque bouquet
      g.globalAlpha = st.glow * 0.13;
      g.fillStyle = st.glowC;
      g.fillRect(0, 0, W, hz + 8);
      g.globalAlpha = 1;
    }
    for (const s of st.twinkles) {
      const v = Math.sin(t * s.f + s.x);
      if (v < 0.3) continue;
      g.fillStyle = s.c;
      g.fillRect(s.x, s.y, 1, 1);
      if (s.big && v > 0.8) { g.fillRect(s.x - 1, s.y, 3, 1); g.fillRect(s.x, s.y - 1, 1, 3); }
    }
    S.scroll(g, st.clouds, t * 1.4, H * 0.07, 0.04);
    S.blit(g, st.far);
    const [fx, fy] = S.par(0.1);
    for (const l of st.farLights) {
      if (l.th > lit) continue;
      g.fillStyle = l.c;
      g.fillRect(l.x + fx, l.y + fy, 1, 1);
    }
    // le phare : un éclat tournant
    const lh = st.lighthouse;
    const turn = (t * 0.28 + 0.1) % 1;
    g.fillStyle = CREAM;
    if (turn < 0.1) {
      g.fillRect(lh.x + fx - 1, lh.y + fy - 1, 3, 3);
      g.globalAlpha = 0.45;
      g.fillRect(lh.x + fx - Math.round(W * 0.07), lh.y + fy, Math.round(W * 0.14), 1);
      g.globalAlpha = 1;
    } else if (turn < 0.2 || turn > 0.9) g.fillRect(lh.x + fx, lh.y + fy, 1, 1);

    // feu d'artifice : fusées qui montent, bouquets
    if (dt > 0) {
      st.nextFw -= dt;
      if (st.nextFw <= 0) {
        st.nextFw = 9 + Math.random() * 9;
        st.queue.push({ at: t, x: W * (0.12 + Math.random() * 0.76), y: H * (0.1 + Math.random() * 0.2), kind: (Math.random() * 3) | 0 });
      }
    }
    for (let i = st.queue.length - 1; i >= 0; i--) {
      const q = st.queue[i];
      if (t < q.at) continue;
      st.rockets.push({ x: q.x + (Math.random() - 0.5) * 8, y: hz - 3, tx: q.x, ty: q.y, kind: q.kind });
      st.queue.splice(i, 1);
    }
    for (let i = st.rockets.length - 1; i >= 0; i--) {
      const k = st.rockets[i];
      k.y -= H * 0.85 * dt;
      k.x += (k.tx - k.x) * Math.min(1, dt * 3);
      g.fillStyle = CREAM;
      g.fillRect(Math.round(k.x), Math.round(k.y), 1, 2);
      g.fillStyle = AMBER;
      g.fillRect(Math.round(k.x), Math.round(k.y) + 3, 1, 2);
      if (k.y <= k.ty) {
        shell(st, k.x, k.y, k.kind, Math.random);
        st.rockets.splice(i, 1);
      }
    }
    st.sparks.step(dt);
    st.sparks.draw(g, 0.05);

    // projecteurs qui balaient le ciel
    const [cxo, cyo] = S.par(0.4);
    if (!dark) {
      const nb = wild || pr > 0.75 ? 3 : pr > 0.35 ? 2 : 1;
      for (let i = 0; i < nb; i++) {
        const s = st.search[i];
        s.ph += dt * (wild ? 4.2 : 0.5) * s.k;
        S.at(g, 0.4, () => beam(g, s.x, s.y, -Math.PI / 2 + s.tilt + Math.sin(s.ph) * 0.72, wild ? 0.085 : 0.065, H * 0.68, wild ? 0.17 : 0.1));
      }
    }

    // la ville
    S.blit(g, st.town);
    const [tx, ty] = S.par(0.28);
    for (const w of st.hotelWins) {
      if (w.th > lit) continue;
      g.fillStyle = w.c;
      g.fillRect(w.x + tx, w.y + ty, 1, 2);
    }
    for (const n of st.neons) {
      if (Math.sin(t * 2.2 + n.ph) < -0.55) continue;
      g.fillStyle = n.c;
      g.fillRect(n.x + tx, n.y + ty, n.w, 1);
    }
    // la grande roue tourne, par petits pas
    const wh = st.wheel;
    const rot = (Math.floor(t * 5) / 5) * 0.3;
    const ng = small ? 6 : 10;
    for (let i = 0; i < ng; i++) {
      const a = rot + (i / ng) * Math.PI * 2;
      const ex = Math.round(wh.x + Math.cos(a) * wh.R) + tx;
      const ey = Math.round(wh.y + Math.sin(a) * wh.R) + ty;
      if (i % 2 === 0 || !small) S.at(g, 0.28, () => P.line(g, wh.x, wh.y, ex - tx, ey - ty, '#3f3c80'));
      if (i / ng > lit) continue;
      g.fillStyle = [GOLD, PINK, CYAN][i % 3];
      if (small) g.fillRect(ex, ey, 1, 1);
      else { g.fillRect(ex - 1, ey, 2, 2); g.fillStyle = CREAM; g.fillRect(ex - 1, ey, 1, 1); }
    }
    if (pr > 0.3) {
      const nr = small ? 12 : 28;
      for (let i = 0; i < nr; i++) {
        if (((i - (ph >> 1)) & 3) > 1) continue;
        const a = (i / nr) * Math.PI * 2;
        g.fillStyle = GOLD;
        g.fillRect(Math.round(wh.x + Math.cos(a) * wh.R) + tx, Math.round(wh.y + Math.sin(a) * wh.R) + ty, 1, 1);
      }
    }

    // le casino
    S.blit(g, st.casinoL);
    if (dark) g.drawImage(st.casDark, st.cas.x + cxo, st.cas.y + cyo);
    for (const w of st.windows) {
      if (w.th > lit) continue;
      g.drawImage(st.casOn, w.x - st.cas.x, w.y - st.cas.y, w.w, w.h, w.x + cxo, w.y + cyo, w.w, w.h);
    }
    for (const b of st.bulbs) {
      if (b.th > lit) continue;
      let on;
      if (dark) on = st.blackout < 0.35 && P.hash(S.n, b.x, b.y) < 0.3; // elles se rallument en grésillant
      else if (b.grp === 0) on = ((b.k - ph) & 3) < 2;
      else if (b.grp === 1) on = ((b.k + ph) & 1) === 0;
      else on = (((b.k >> 1) + (ph >> 2)) & 1) === 0;
      g.fillStyle = on ? b.c : OFF;
      g.fillRect(b.x + cxo, b.y + cyo, 1, 1);
    }
    if (!dark) {
      // l'enseigne s'allume lettre à lettre, puis clignote
      const sg = st.sign;
      const cyc = st.jackpot > 0 ? 9 : (t % 3.6);
      const n = Math.min(6, Math.floor(cyc / 0.28));
      const blink = cyc > 2 && Math.floor((st.jackpot > 0 ? t * 9 : cyc * 5)) % 2 === 1;
      if (n > 0 && !(blink && st.jackpot <= 0 && cyc > 3.1)) {
        S.at(g, 0.4, () => P.text(g, 'CASINO'.slice(0, n), sg.x, sg.y, blink ? (st.jackpot > 0 ? PINK : CREAM) : GOLD, { scale: sg.sc }));
      }
      // le dé du fronton : une face toutes les trois secondes, ou celle du dernier lancer
      st.faceT += dt;
      if (st.faceT > 3.2) { st.faceT = 0; st.face = 1 + ((st.face + 1 + Math.floor(t)) % 6); }
      const d = st.die;
      const u = d.s === 12 ? 2 : 1;
      const o = d.s === 12 ? 2 : 1;
      const stp = d.s === 12 ? 3 : 2;
      g.fillStyle = st.faceT < 0.25 ? '#ffffff' : CREAM;
      for (const k of PIPS[st.face]) g.fillRect(d.x + o + (k % 3) * stp + cxo, d.y + o + ((k / 3) | 0) * stp + cyo, u, u);
      // balise au sommet de la flèche
      const bc = st.beacon;
      if (Math.floor(t * 1.5) % 2 === 0) {
        g.fillStyle = '#ff5a6a';
        g.fillRect(bc.x + cxo, bc.y + cyo, 1, 1);
        if (!small) { g.fillRect(bc.x + cxo - 1, bc.y + cyo, 3, 1); g.fillRect(bc.x + cxo, bc.y + cyo - 1, 1, 3); }
      }
    }
    st.zap.step(dt);
    st.zap.draw(g, 0.4);

    // la promenade : voitures (deux files), promeneurs
    for (const c of st.cars) {
      c.x += c.v * dt;
      if (c.v > 0 && c.x > W + 40) { c.x = -40 - Math.random() * W * 0.5; c.k = (Math.random() * 4) | 0; }
      if (c.v < 0 && c.x < -40) { c.x = W + 40 + Math.random() * W * 0.5; c.k = (Math.random() * 4) | 0; }
      const img = st.carImgs[c.k][c.v > 0 ? 0 : 1];
      const x = S.snap(c.x) + cxo;
      const y = quayTop - (c.v > 0 ? 3 : 1) - img.height + cyo;
      g.drawImage(img, x, y);
      g.globalAlpha = 0.22; // phares
      g.fillStyle = CREAM;
      if (c.v > 0) g.fillRect(x + img.width, y + img.height - 5, small ? 4 : 8, 2);
      else g.fillRect(x - (small ? 4 : 8), y + img.height - 5, small ? 4 : 8, 2);
      g.globalAlpha = 1;
    }
    for (const f of st.folk) {
      f.x += f.v * dt;
      if (f.x > W + 10) f.x = -10;
      if (f.x < -10) f.x = W + 10;
      const img = f.img[Math.floor(t * 3 + f.ph) % 2];
      g.drawImage(img, S.snap(f.x) + cxo, quayTop - img.height + cyo);
    }
    st.motes.step(dt);
    st.motes.draw(g, 0.45);

    // le quai et la mer
    S.blit(g, st.quay);
    if (st.glow > 0) {
      g.globalAlpha = st.glow * 0.16;
      g.fillStyle = st.glowC;
      g.fillRect(0, water, W, H - water);
      g.globalAlpha = 1;
    }
    st.glints.step(dt);
    st.glints.draw(g, 0.42);
    S.scroll(g, st.wave1, t * 3, water + H * 0.03, 0.55);
    // voilier au mouillage, canot qui passe
    const [bx, by] = S.par(0.7);
    const bt = st.boat;
    const yy = Math.round(water + H * 0.1 + Math.sin(t * 1.3)) + by;
    const yx = S.snap(bt.x + Math.sin(t * 0.2) * 6) + bx;
    g.drawImage(st.yacht, yx, yy - st.yacht.height);
    g.fillStyle = (Math.floor(t * 3) & 1) ? GOLD : AMBER;
    g.fillRect(yx + 2, yy + 1, 9, 1);
    g.fillRect(yx + 4, yy + 3, 5, 1);
    bt.lx += bt.lv * H * 0.09 * dt;
    if (bt.lx < -80) { bt.lx = W + 30 + Math.random() * W; bt.lv = -1; }
    const lim = st.launch[1];
    const ly2 = Math.round(water + H * 0.2) + by;
    g.drawImage(lim, Math.round(bt.lx) + bx, ly2 - lim.height);
    g.fillStyle = '#c8d4ff';
    for (let i = 0; i < 5; i++) if ((i + Math.floor(t * 6)) % 2) g.fillRect(Math.round(bt.lx) + bx + lim.width + i * 3, ly2 - 1 + (i % 2), 2, 1);
    S.scroll(g, st.wave2, -t * 5, water + H * 0.17, 0.85);

    // premier plan : palmes, guirlande
    S.blit(g, st.front);
    const [gx, gy] = S.par(1.25);
    const bs = small ? 1 : 2;
    for (const b of st.garland) {
      const on = b.th <= lit && Math.sin(t * 2.6 + b.ph) > -0.4;
      g.fillStyle = on ? b.c : '#3a1a2a';
      g.fillRect(b.x + gx, b.y + gy, bs, bs);
      if (on && !small) { g.fillStyle = '#ffffff'; g.fillRect(b.x + gx, b.y + gy, 1, 1); }
    }
  },
};
