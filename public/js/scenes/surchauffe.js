/* Décor de SURCHAUFFE : la course de fusées, vue depuis l'orbite.
   Une planète et son liseré d'atmosphère, une nébuleuse tramée, des étoiles sur plusieurs plans qui défilent,
   une lune, une géante annelée, des astéroïdes, un satellite, des comètes, les fusées rivales au loin, et la
   fusée héros dont le réacteur crache sa flamme. Au premier plan : la verrière du poste de pilotage et ses voyants.
   Paramètre : heat (0..1) — la flamme grossit et vire du bleu au blanc-rouge, tout défile plus vite, les voyants
   passent au rouge. Sans paramètre (vitrine, bandeau, tuile), la chauffe monte et descend toute seule.
   Événements : kick, bust ({ me }), hyper, gel, shield, turbo, round, win, over. */
import * as P from '../pix.js';

const INK = '#05060f';
const SKY = [[0, '#04050e'], [0.4, '#080a1e'], [0.75, '#0e1033'], [1, '#191547']];
const DUST = ['#2a3160', '#3a4478', '#565f96'];
const STAR_MID = ['#7f8cc0', '#9fb0e0', '#5a66a0', '#c8d4f4'];
const STAR_NEAR = ['#f4f4f4', '#bcd0f0', '#73eff7', '#ffcd75'];
const OCEAN = ['#050b22', '#0a1c4a', '#103a86', '#1a5fbe', '#3a94e0'];
const LAND = ['#06141c', '#0f3a3a', '#1f6e52', '#4fa862', '#b4d27e'];
const CLOUD = ['#31508a', '#86acd8', '#e6f4ff'];
const HULL = ['#ffffff', '#e4ebf5', '#b4c2d8', '#7f90b0', '#5fa8e8'];
const NOSE = ['#ffc0a8', '#ff6b5a', '#e0304a', '#a01f3c', '#6b3a8a'];
const ROCK = ['#1c1a2a', '#37324a', '#5a526e', '#8a8098', '#c4b8cc'];
const TEAMS = ['#38e07a', '#ffb53c', '#c86bff', '#ff5a8a'];
const WARP = ['#41a6f6', '#bfefff', '#ffffff'];
// flamme du réacteur : [bord, milieu, cœur], du froid (bleu) au brûlant (rouge et blanc), en 9 paliers
const FLAME_KEYS = [['#2f4fc8', '#41a6f6', '#d8f8ff'], ['#e8622c', '#ffb53c', '#fff3d4'], ['#ff2c3c', '#ff8a3c', '#ffffff']];
const FLAMES = Array.from({ length: 9 }, (_, i) => {
  const f = (i / 8) * 2;
  const k = Math.min(1, Math.floor(f));
  return [0, 1, 2].map((j) => P.mix(FLAME_KEYS[k][j], FLAME_KEYS[k + 1][j], f - k));
});

const RIVAL = [
  '.ff.........',
  'fffwwwwwn...',
  '.dwwwcwwnnn.',
  'fffwwwwwn...',
  '.ff.........',
];
const SAT = [
  '.........a.........',
  '.........a.........',
  'pqpqp..ggggg..pqpqp',
  'qpqpqddgogogddqpqpq',
  'pqpqp..ggggg..pqpqp',
  '.........d.........',
];

// Astéroïde : contour irrégulier, éclairé d'en haut à droite, cratères
function asteroid(size, seed, pal) {
  const s = Math.ceil(size);
  const [c, g] = P.mk(s * 2 + 3, s * 2 + 3);
  const cx = s + 1;
  const cy = s + 1;
  const rr = P.rng(seed * 7 + 1);
  const craters = Array.from({ length: size > 5 ? 3 : size > 3 ? 1 : 0 }, () => ({
    x: rr.range(-0.5, 0.5) * size, y: rr.range(-0.5, 0.5) * size, r: Math.max(1, size * rr.range(0.14, 0.26)),
  }));
  P.paint(g, 0, 0, c.width, c.height, (x, y) => {
    const dx = x - cx;
    const dy = y - cy;
    const a = Math.atan2(dy, dx);
    const rad = size * (0.6 + 0.4 * P.noise2(Math.cos(a) * 1.4 + 7, Math.sin(a) * 1.4 + 7, seed));
    if (Math.hypot(dx, dy) > rad) return null;
    let l = 0.5 + ((dx * 0.6 - dy * 0.7) / size) * 0.6 + (P.noise2(x * 0.5, y * 0.5, seed + 3) - 0.5) * 0.45;
    for (const k of craters) {
      const q = Math.hypot(dx - k.x, dy - k.y) / k.r;
      if (q < 1) l -= 0.3;
      else if (q < 1.5 && dx - k.x < 0 && dy - k.y > 0) l += 0.22;
    }
    const f = P.clamp(l, 0, 0.999) * (pal.length - 1);
    const i = Math.floor(f);
    return f - i > P.bayer(x, y) ? pal[i + 1] : pal[i];
  });
  return c;
}

// La fusée héros, dessinée à la longueur L (pointe à droite) : fuselage ombré, coiffe, ailerons, hublots, tuyère
function buildShip(L) {
  const hb = Math.max(3, Math.round(L * 0.15)); // demi-hauteur du fuselage
  const fin = Math.max(hb + 3, Math.round(L * 0.3)); // envergure des ailerons
  const nz = Math.max(2, Math.round(L * 0.09)); // tuyère
  const tl = Math.max(2, Math.round(L * 0.12)); // rétreint de queue
  const nl = Math.max(6, Math.round(L * 0.3)); // coiffe
  const xb = nz;
  const xn = L - nl;
  const cy = fin;
  const [c, g] = P.mk(L, fin * 2 + 1);
  const dith = hb >= 7;
  const half = (x) => {
    if (x >= xn) { const k = (x - xn) / (nl - 1); return Math.round(hb * (1 - k * k)); }
    if (x < xb + tl) return Math.round(hb * (0.7 + (0.3 * (x - xb)) / tl));
    return hb;
  };
  // ailerons en flèche : celui du haut en pleine lumière, celui du bas dans l'ombre
  const rootA = xb + Math.round(L * 0.02);
  const rootB = xb + Math.round(L * 0.32);
  const tipA = Math.max(0, xb - Math.round(L * 0.06));
  const tipB = xb + Math.round(L * 0.1);
  const J = fin - hb + 1;
  for (let j = 0; j <= J; j++) {
    const k = j / J;
    const xa = Math.round(P.lerp(rootA, tipA, k));
    const xz = Math.round(P.lerp(rootB, tipB, k));
    const yt = cy - hb + 1 - j;
    P.rect(g, xa, yt, xz - xa + 1, 1, j === J ? NOSE[0] : NOSE[2]);
    P.px(g, xz, yt, NOSE[1]);
    P.px(g, xa, yt, NOSE[3]);
    const yb = cy + hb - 1 + j;
    P.rect(g, xa, yb, xz - xa + 1, 1, j === J ? NOSE[4] : NOSE[3]);
    P.px(g, xz, yb, NOSE[2]);
  }
  // tuyère évasée
  for (let x = 0; x < nz; x++) {
    const h = Math.round(hb * (0.78 - (0.3 * x) / nz));
    P.rect(g, x, cy - h, 1, h * 2 + 1, '#2a3352');
    P.px(g, x, cy - h, '#6a7a9c');
    P.px(g, x, cy + h, '#161b2e');
  }
  // fuselage : lumière d'en haut, reflet bleu de la planète en dessous, bande de danger près de la queue
  const hz0 = xb + tl + 1;
  const hzW = Math.max(2, Math.round(L * 0.07));
  for (let x = xb; x < L; x++) {
    const h = half(x);
    const ramp = x >= xn ? NOSE : HULL;
    for (let y = -h; y <= h; y++) {
      const v = h ? y / (h + 0.5) : 0;
      const f = Math.min(4, Math.max(0, v + 0.35) * 3.4);
      let i = Math.floor(f);
      if (dith ? f - i > P.bayer(x, y + 64) : f - i > 0.5) i++;
      let col = ramp[Math.min(4, i)];
      if (x >= hz0 && x < hz0 + hzW) col = ((x - hz0 + y + 64) >> 1) % 2 ? (v > 0.45 ? '#b8862f' : '#ffcd3c') : '#15161e';
      P.px(g, x, cy + y, col);
    }
  }
  P.rect(g, xn - 1, cy - hb, 1, hb * 2 + 1, '#3c4666'); // collier de coiffe
  if (L >= 40) { g.fillStyle = 'rgba(60,70,102,.4)'; g.fillRect(xb + Math.round((xn - xb) * 0.3), cy - hb + 1, 1, hb * 2 - 1); }
  const port = (px0, pr) => {
    const py0 = cy - Math.round(hb * 0.12);
    P.disc(g, px0, py0, pr + 1, '#27304e');
    P.disc(g, px0, py0, pr, '#2f7fd8');
    P.px(g, px0 - 1, py0 - 1, '#c8f4ff');
    if (pr >= 2) { P.px(g, px0 + 1, py0 + 1, '#1b4f9a'); P.px(g, px0 - pr + 1, py0, '#73c8ff'); }
  };
  const pr = Math.max(1, Math.round(hb * 0.3));
  port(xb + Math.round((xn - xb) * 0.72), pr);
  if (L >= 44) port(xb + Math.round((xn - xb) * 0.47), Math.max(1, pr - 1));
  // dérive centrale, vue par la tranche
  P.rect(g, xb, cy, Math.round(L * 0.2), 1, NOSE[3]);
  if (hb >= 6) P.rect(g, xb, cy - 1, Math.round(L * 0.2), 1, NOSE[2]);
  const img = P.outline(c, INK);
  return { img, L, hb, w: img.width, h: img.height, cy: cy + 1, nzH: Math.round(hb * 0.78), lightX: tipA + 1, lightY: 1 };
}

// La flamme : une colonne de pixels par pas, enveloppe qui ondule, losanges de choc dans le cœur
function drawFlame(g, x0, y0, sh, power, t, pal, n) {
  const len = Math.round(sh.L * power * (0.92 + 0.08 * Math.sin(t * 31)));
  const h0 = sh.nzH * (0.75 + Math.min(1, power) * 0.4);
  const period = Math.PI / Math.max(4, sh.hb * 1.6);
  for (let i = 0; i < len; i++) {
    const k = i / len;
    if (k > 0.7 && (i + n) % 2) continue; // la pointe se dissout
    const env = Math.pow(1 - k, 0.75) * (1 + 0.28 * Math.sin(k * 3.2));
    const wob = 1 + 0.22 * Math.sin(i * 0.55 - t * 26) * k + (P.noise1(i * 0.35 - t * 18, 3) - 0.5) * 0.5 * k;
    const hh = h0 * env * wob;
    const x = x0 - i;
    const a = Math.round(hh);
    g.fillStyle = pal[0];
    g.fillRect(x, y0 - a, 1, a * 2 + 1);
    if (k < 0.85) {
      const b = Math.round(hh * 0.6) - (k > 0.6 ? 1 : 0);
      if (b >= 0) { g.fillStyle = pal[1]; g.fillRect(x, y0 - b, 1, b * 2 + 1); }
    }
    if (k < 0.6) {
      const d = Math.round(hh * 0.34 * (0.5 + 0.5 * Math.abs(Math.sin(i * period - t * 9)))) - (k > 0.4 ? 1 : 0);
      if (d >= 0) { g.fillStyle = pal[2]; g.fillRect(x, y0 - d, 1, d * 2 + 1); }
    }
  }
}

// gerbe d'éclats (explosion, feu d'artifice)
function spray(em, x, y, n, cols, power, o = {}) {
  em.add(n, (p) => {
    const a = Math.random() * 6.2832;
    const v = power * (0.3 + Math.random() * 0.7);
    p.x = x;
    p.y = y;
    p.vx = Math.cos(a) * v + (o.push || 0);
    p.vy = Math.sin(a) * v * 0.85;
    p.life = (o.life || 1) * (0.6 + Math.random() * 0.8);
    p.c = cols[(Math.random() * cols.length) | 0];
    p.star = !!o.star && Math.random() < 0.6;
    p.s = !o.star && Math.random() < 0.3 ? 2 : 1;
    p.drag = o.drag ?? 1.2;
    p.g = o.g ?? 0;
  });
}

const FIREWORK = [['#ffcd75', '#fff3d4', '#ff8a3c'], ['#73eff7', '#f4f4f4', '#41a6f6'], ['#ff5a8a', '#ffc0a8', '#c86bff'], ['#5cf08a', '#eaffea', '#38e07a']];

export default {
  focus: [0.5, 0.45],

  init(S) {
    const { W, H } = S;
    const r = S.rand;
    const u = Math.min(W, H);
    const st = {
      scroll: 0, speedK: 1, kick: 0, turbo: 0, shield: 0, frost: 0, out: 0, warp: 0, flash: 0, flashC: '#ffffff',
      fw: 0, fwT: 0, booms: [], comet: null, nextComet: 4 + r() * 6, cities: [], lamps: [],
    };

    // --- le fond : dégradé de l'espace, nébuleuse en écharpe, poussière d'étoiles fixes ---
    st.sky = S.layer(0, (g, b) => {
      P.vgrad(g, b.x0, b.y0, b.w, b.h, SKY);
      const band = (x, y) => Math.max(0, 1 - Math.abs((y - H * 0.3) + (x - W * 0.5) * 0.22) / (H * 0.34));
      const veil = (col, fn) => P.veil(g, b.x0, b.y0, b.w, b.h, col, (x, y) => { const bd = band(x, y); return bd > 0 ? bd * fn(x, y) : 0; });
      veil('#241a5e', (x, y) => 0.15 + P.fbm2(x * 0.018, y * 0.03, 11) * 0.75);
      veil('#5e2378', (x, y) => Math.max(0, P.fbm2(x * 0.026 + 31, y * 0.04 + 7, 5) - 0.44) * 2);
      veil('#14507c', (x, y) => Math.max(0, P.fbm2(x * 0.03 + 3, y * 0.05 + 50, 17) - 0.5) * 2.2);
      veil('#b0508f', (x, y) => Math.max(0, P.fbm2(x * 0.05 + 80, y * 0.07, 23) - 0.62) * 2.6);
      const rr = P.rng(41);
      for (let i = 0; i < (W * H) / 150; i++) P.px(g, rr.int(b.x0, b.x1), rr.int(b.y0, b.y1), rr.pick(DUST));
    });
    // étoiles lointaines : une bande qui défile lentement
    st.far = S.strip(Math.max(240, W + 40), H, (g, w, h) => {
      const rr = P.rng(7);
      for (let i = 0; i < (w * h) / 420; i++) P.px(g, rr.int(0, w - 1), rr.int(0, h - 1), rr.pick(STAR_MID));
    });
    // étoiles proches : animées une à une (elles s'étirent en traits de lumière avec la vitesse)
    st.stars = [];
    for (let i = 0; i < Math.round((W * H) / 1100); i++) {
      const z = r.range(0.25, 1);
      st.stars.push({
        x: r.range(0, W), y: r.range(0, H), z, ph: r.range(0, 6), big: z > 0.82 && r.chance(0.5),
        c: z > 0.7 ? r.pick(STAR_NEAR) : r.pick(['#bcd0f0', '#9fb0e0', '#73eff7']),
      });
    }

    // --- la lune et une géante annelée, très loin ---
    const mr = Math.max(6, Math.round(u * 0.075));
    st.moonL = S.layer(0.08, (g) => {
      const mx = Math.round(W * 0.83);
      const my = Math.round(H * 0.17);
      P.veil(g, mx - mr * 2, my - mr * 2, mr * 4, mr * 4, '#3a4478', (x, y) => {
        const d = Math.hypot(x - mx, y - my) / (mr * 2);
        return d < 1 ? (1 - d) * 0.5 : 0;
      });
      P.ball(g, mx, my, mr, ['#3a3f5e', '#6a7396', '#a4aec8', '#d8deee', '#f6f8ff'], { lx: 0.6, ly: -0.55 });
      const rr = P.rng(19);
      for (let i = 0; i < Math.max(3, Math.round(mr * 0.5)); i++) {
        const a = rr.range(0, 6.28);
        const d = rr.range(0, mr * 0.7);
        const cx = Math.round(mx + Math.cos(a) * d);
        const cy = Math.round(my + Math.sin(a) * d);
        const cr = mr > 10 && rr.chance(0.4) ? 2 : 1;
        P.disc(g, cx, cy, cr, '#8089a8');
        P.px(g, cx - cr, cy + cr, '#f6f8ff');
      }
      // la géante gazeuse et son anneau (moitié arrière, planète, moitié avant)
      const gr = Math.max(3, Math.round(u * 0.035));
      const gx = Math.round(W * 0.13);
      const gy = Math.round(H * 0.23);
      const ringPart = (front) => {
        for (let a = 0; a < 6.283; a += 0.05) {
          if ((Math.sin(a) > 0) !== front) continue;
          const x = Math.round(gx + Math.cos(a) * gr * 2.1 + Math.sin(a) * gr * 0.35);
          const y = Math.round(gy + Math.sin(a) * gr * 0.55 - Math.cos(a) * gr * 0.35);
          P.px(g, x, y, front ? '#e0b88a' : '#8a6a5a');
        }
      };
      ringPart(false);
      P.ball(g, gx, gy, gr, ['#4a2740', '#9a4f4a', '#d88a52', '#ffd9a0'], { lx: 0.6, ly: -0.55 });
      if (gr >= 5) { P.rect(g, gx - gr + 2, gy - 1, gr * 2 - 3, 1, '#b8663f'); P.rect(g, gx - gr + 1, gy + 2, gr * 2 - 2, 1, '#7a3f45'); }
      ringPart(true);
    });

    // --- la planète : grand arc en bas de l'écran, continents, nuages, face nuit à gauche, atmosphère ---
    const ax = Math.round(W * 0.4);
    const ay = Math.round(H * 0.53);
    const pm = Math.ceil(S.maxX * 0.3) + 2;
    const span = Math.max(ax + pm, W + pm - ax);
    const sag = Math.min(H * 0.2, span * 0.3);
    const R = (span * span + sag * sag) / (2 * sag);
    const pcy = ay + R;
    const A = Math.max(3, Math.round(H * 0.04)); // épaisseur de l'atmosphère
    const kf = 4.6 / W;
    const limbY = (x) => pcy - Math.sqrt(Math.max(0, R * R - (x - ax) * (x - ax)));
    st.planetL = S.layer(0.3, (g, b) => {
      const top = ay - A - 2;
      P.paint(g, b.x0, top, b.w, b.y1 - top, (x, y) => {
        const dx = x - ax;
        const dy = y - pcy;
        const d = Math.sqrt(dx * dx + dy * dy);
        const sun = P.clamp(0.55 + (dx / span) * 0.8); // le soleil est à droite : la nuit tombe à gauche
        if (d > R) {
          const a = 1 - (d - R) / A;
          if (a <= 0) return null;
          if (d - R < 1 && sun > 0.35) return '#8fe4ff';
          const v = a * a * (0.25 + sun * 0.75);
          return v > P.bayer(x, y) ? (v > 0.4 ? '#3f9be0' : '#2456b8') : null;
        }
        const h = R - d;
        if (h < 1.3) return sun > 0.3 ? '#c8f4ff' : '#3f7fd0';
        if (h < A && (1 - h / A) * 0.85 * (0.3 + sun * 0.7) > P.bayer(x, y)) return '#5fb8f0'; // brume de l'horizon
        const s = Math.sqrt(2 * R * h); // distance le long de la surface depuis l'horizon : le relief s'écrase au loin
        const nx = Math.atan2(dx, -dy) * R * kf;
        const ny = s * kf * 0.8;
        const land = P.fbm2(nx + 3.7, ny + 1.3, 71, 4);
        const cl = P.fbm2(nx * 1.6 + 20, ny * 2.6 + 9, 29, 3);
        let pal;
        let lvl;
        if ((cl - 0.55) * 12 > P.bayer(x, y)) { pal = CLOUD; lvl = sun * 0.9 + (cl - 0.6) * 1.2; }
        else if ((land - 0.52) * 25 > P.bayer(x + 2, y + 1)) { pal = LAND; lvl = sun * 0.75 + (land - 0.54) * 1.6; }
        else { pal = OCEAN; lvl = sun * 0.8 + (land - 0.3) * 0.4; }
        const f = P.clamp(lvl, 0, 0.999) * (pal.length - 1);
        const i = Math.floor(f);
        return f - i > P.bayer(x, y) ? pal[i + 1] : pal[i];
      });
      // les lumières des villes, sur la face nuit
      const rr = P.rng(53);
      for (let k = 0; k < Math.max(2, Math.round(W / 55)); k++) {
        const cx = rr.int(b.x0, Math.round(ax - span * 0.12));
        const cy = Math.round(limbY(cx) + rr.range(A * 2, H * 0.3));
        const n = rr.int(3, 8);
        for (let i = 0; i < n; i++) {
          const x = cx + rr.int(-5, 5);
          const y = cy + rr.int(-2, 2);
          P.px(g, x, y, i % 3 ? '#ffb53c' : '#ffe9a8');
          if (i % 2 === 0) st.cities.push({ x, y, f: rr.range(1.5, 4), ph: rr.range(0, 6) });
        }
      }
    });

    // --- astéroïdes : petits et sombres au loin, gros et détourés au premier plan ---
    st.rocks = [];
    for (let i = 0; i < Math.max(3, Math.round(W / 60)); i++) {
      st.rocks.push({
        img: asteroid(r.range(1.6, 2.2 + u * 0.018), 100 + i, ROCK.slice(0, 4)), near: false,
        x: r.range(0, W), lo: H * 0.04, hi: H * 0.48, y: r.range(H * 0.04, H * 0.48), v: r.range(3, 8), vy: r.range(-0.6, 0.6),
      });
    }
    for (let i = 0; i < (W > 200 ? 3 : 2); i++) {
      const lo = i % 2 ? H * 0.64 : H * 0.05;
      const hi = i % 2 ? H * 0.86 : H * 0.2;
      st.rocks.push({
        img: P.outline(asteroid(r.range(u * 0.03, u * 0.06) + 3, 200 + i, ROCK), INK), near: true,
        x: r.range(0, W), lo, hi, y: r.range(lo, hi), v: r.range(10, 18), vy: r.range(-1, 1),
      });
    }

    // --- les concurrentes, le satellite ---
    const teams = TEAMS.slice(0, W > 200 ? 4 : 2);
    st.rivalImg = teams.map((c) => P.outline(P.spr(RIVAL, { f: c, n: c, w: '#e4ebf5', c: '#41a6f6', d: '#2a3352' }), INK));
    st.rivals = teams.map((c, i) => ({
      k: i, x: r.range(-0.1, 1.1) * W, y: H * (0.07 + 0.075 * i) + r.range(-3, 3), v: r.range(2.5, 6) * (i % 2 ? -1 : 1), dead: 0,
    }));
    st.satImg = P.outline(P.spr(SAT, { p: '#2f5fd0', q: '#73b8ff', g: '#c8d4e4', o: '#ffb53c', d: '#5a6a8a', a: '#8a9bb8' }), INK);
    st.sat = { x: W * 0.28, y: H * 0.1 };

    // --- la fusée héros ---
    st.ship = buildShip(P.clamp(Math.round(Math.min(H * 0.2, W * 0.36)), 24, 72));
    st.hx = Math.round(W * 0.56);
    st.hy = Math.round(H * 0.44);
    st.exh = { x: st.hx - (st.ship.w >> 1), y: st.hy, h: st.ship.nzH, pow: 1, pal: FLAMES[4] };

    // --- la verrière du poste de pilotage : goussets rivetés, traverse, pupitre et ses voyants ---
    const cw = Math.round(u * 0.2);
    const ch = Math.round(u * 0.15);
    const chB = Math.max(8, Math.round(H * 0.085));
    const consoleTop = (x) => H - 1 - Math.round(chB * (0.32 + 0.68 * Math.pow(Math.min(1, Math.abs(x - W / 2) / (W / 2)), 1.7)));
    st.frame = S.layer(1.2, (g, b) => {
      const M = '#0c0f1a';
      const M2 = '#1a2033';
      const HI = '#3c4666';
      P.rect(g, b.x0, b.y0, b.w, 2 - b.y0, M);
      P.rect(g, b.x0, 2, b.w, 1, HI);
      for (let y = b.y0; y < ch * 3; y++) {
        const xin = Math.round(cw * (1 - y / ch));
        if (xin <= b.x0) break;
        const xr = W - 1 - xin;
        P.rect(g, b.x0, y, xin - b.x0, 1, M);
        P.rect(g, xin - 3, y, 2, 1, M2);
        P.px(g, xin - 1, y, HI);
        P.rect(g, xr + 1, y, b.x1 - xr - 1, 1, M);
        P.rect(g, xr + 2, y, 2, 1, M2);
        P.px(g, xr + 1, y, HI);
        if (y > 2 && y % 6 === 0 && xin > 8) { P.px(g, xin - 6, y, '#566c86'); P.px(g, xr + 6, y, '#566c86'); }
      }
      for (let x = b.x0; x < b.x1; x++) {
        const yt = consoleTop(P.clamp(x, 0, W - 1));
        P.rect(g, x, yt, 1, b.y1 - yt, M);
        P.px(g, x, yt, HI);
        P.px(g, x, yt + 1, M2);
        if (x > W * 0.34 && x < W * 0.66) { // bande de danger
          P.px(g, x, yt + 3, (x >> 1) % 2 ? '#ffcd3c' : '#15161e');
          P.px(g, x, yt + 4, ((x + 1) >> 1) % 2 ? '#ffcd3c' : '#15161e');
        }
      }
      if (W >= 180) {
        const sw = Math.round(u * 0.075);
        const sh = Math.max(4, Math.round(chB * 0.38));
        for (const fx of [0.1, 0.84]) {
          const x = Math.round(W * fx);
          const y = H - sh - 3;
          P.rect(g, x - 1, y - 1, sw + 2, sh + 2, HI);
          P.rect(g, x, y, sw, sh, '#06231c');
          for (let i = 1; i < sw - 1; i++) P.px(g, x + i, y + Math.round(sh / 2 - 0.5 + Math.sin(i * 0.9) * (sh / 2 - 1.5)), '#38e07a');
        }
      }
    });
    for (const sx of [-1, 1]) {
      const X = (f) => (sx < 0 ? Math.round(f) : W - 2 - Math.round(f));
      st.lamps.push({ x: X(cw * 0.22), y: Math.round(ch * 0.3), thr: 0.35 }, { x: X(cw * 0.5), y: Math.max(4, Math.round(ch * 0.14)), thr: 0.6 });
      for (let i = 0; i < 3; i++) {
        const lx = X(W * 0.22 + i * 5);
        st.lamps.push({ x: lx, y: consoleTop(lx) + 4, thr: 0.3 + i * 0.22 });
      }
    }
    // le givre du GEL : il gagne la verrière par les bords
    st.frostL = S.layer(1.2, (g, b) => {
      const edge = (x, y) => 1 - Math.min(x - b.x0, b.x1 - x, y - b.y0, b.y1 - y) / (u * 0.3);
      P.veil(g, b.x0, b.y0, b.w, b.h, '#4fa8e8', (x, y) => { const e = edge(x, y); return e > 0 ? e * e * (0.35 + P.fbm2(x * 0.07, y * 0.07, 61, 2) * 1.1) : 0; });
      P.veil(g, b.x0, b.y0, b.w, b.h, '#dff6ff', (x, y) => { const e = edge(x, y) - 0.2; return e > 0 ? e * e * (0.2 + P.fbm2(x * 0.11 + 9, y * 0.11, 67, 2) * 1.6) : 0; });
      const rr = P.rng(88);
      for (let i = 0; i < Math.round((W + H) / 9); i++) {
        const side = rr.int(0, 3);
        const x = side < 2 ? rr.int(b.x0, b.x1) : side === 2 ? b.x0 : b.x1;
        const y = side === 0 ? b.y0 : side === 1 ? b.y1 : rr.int(b.y0, b.y1);
        const a = Math.atan2(H / 2 - y, W / 2 - x) + rr.range(-0.6, 0.6);
        const len = rr.range(u * 0.07, u * 0.2);
        P.line(g, x, y, x + Math.cos(a) * len, y + Math.sin(a) * len, '#eafaff');
        for (const f of [0.45, 0.72]) {
          const bx = x + Math.cos(a) * len * f;
          const by = y + Math.sin(a) * len * f;
          for (const s of [-1, 1]) P.line(g, bx, by, bx + Math.cos(a + s) * len * 0.22, by + Math.sin(a + s) * len * 0.22, '#9fdcff');
        }
      }
    });

    // --- particules ---
    // poussières qui filent devant la verrière (traits d'autant plus longs qu'on va vite)
    st.dust = S.emitter({
      max: 46, rate: 2, warm: 1.5,
      spawn: (p) => { p.x = W + 8; p.y = r.range(0, H); p.z = r.range(0.5, 1); p.vx = -r.range(70, 170) * p.z; p.vy = 0; p.life = 6; p.c = p.z > 0.8 ? '#9fb0e0' : '#4a5688'; },
      tick: (p, dt) => { p.x += p.vx * dt * (st.speedK - 1); if (p.x < -20) p.life = 0; },
      draw: (g, p, x, y) => { g.fillStyle = p.c; g.fillRect(x, y, Math.max(2, Math.min(60, Math.round(-p.vx * st.speedK * 0.035))), 1); },
    });
    // étincelles du réacteur
    st.sparks = S.emitter({
      max: 90, rate: 0,
      spawn: (p) => { const k = st.exh; p.x = k.x; p.y = k.y + r.range(-k.h, k.h); p.vx = -r.range(30, 90) * k.pow; p.vy = r.range(-16, 16); p.life = r.range(0.25, 0.8); p.c = r.pick(k.pal); },
      tick: (p, dt) => { p.vy *= 1 - dt * 1.5; },
      draw: (g, p, x, y) => { g.fillStyle = p.life < 0.15 ? '#8a3a4a' : p.c; g.fillRect(x, y, p.vx < -60 ? 2 : 1, 1); },
    });
    // panache de fumée (réacteur poussé à bout, panne après une surchauffe)
    st.smoke = S.emitter({
      max: 70, rate: 0,
      spawn: (p) => { const k = st.exh; p.x = k.x - r.range(2, 8); p.y = k.y + r.range(-k.h, k.h); p.vx = -r.range(14, 34); p.vy = r.range(-5, 5); p.life = r.range(0.9, 1.8); p.max = p.life; p.c = r.pick(['#4a4260', '#352f4a', '#5d5674']); },
      draw: (g, p, x, y) => {
        const k = 1 - p.life / (p.max || 1);
        const s = 1 + Math.floor(k * 4);
        g.fillStyle = p.c;
        for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) if (k < 0.45 || (dx + dy) % 2 === 0) g.fillRect(x + dx - (s >> 1), y + dy - (s >> 1), 1, 1);
      },
    });
    // éclats : débris d'explosion (plan de la fusée) et feux d'artifice (dans le ciel)
    const bits = (max) => S.emitter({
      max, rate: 0,
      spawn: (p) => { p.life = 1; p.s = 1; },
      tick: (p, dt) => { const k = 1 - dt * (p.drag || 1); p.vx *= k; p.vy = p.vy * k + (p.g || 0) * dt; },
      draw: (g, p, x, y) => {
        if (p.life < 0.25 && ((p.age * 20) | 0) % 2) return;
        g.fillStyle = p.c;
        g.fillRect(x, y, p.s, p.s);
        if (p.star && ((p.age * 8) | 0) % 2 === 0) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
      },
    });
    st.debris = bits(160);
    st.fwP = bits(240);
    // flocons du GEL
    st.snow = S.emitter({
      max: 70, rate: 0,
      spawn: (p) => { p.x = r.range(0, W * 1.2); p.y = r.range(-H * 0.2, H); p.vx = -r.range(10, 40); p.vy = r.range(5, 16); p.life = r.range(2, 3.6); p.s = r.chance(0.3) ? 2 : 1; p.c = r.chance(0.5) ? '#f4fbff' : '#9fdcff'; },
      draw: (g, p, x, y) => { g.fillStyle = p.c; g.fillRect(x, y, 1, 1); if (p.s > 1) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); } },
    });
    // quelques étincelles déjà en vol dès la première image (couvertures des tuiles)
    st.sparks.rate = 24;
    for (let i = 0; i < 14; i++) st.sparks.step(1 / 20);
    return st;
  },

  pulse(S, st, kind, data) {
    if (S.reduced) return; // image fixe : pas d'effet qui resterait figé à l'écran
    const sh = st.ship;
    switch (kind) {
      case 'kick': st.kick = 1; break; // une carte de plus dans le réacteur : coup de flamme
      case 'turbo': st.turbo = 1.6; st.kick = 1; break;
      case 'round': st.nextComet = 0; st.kick = 1; break;
      case 'hyper': st.warp = 2.4; st.kick = 1; break;
      case 'shield': st.shield = 1; st.flash = 0.3; st.flashC = '#5cf08a'; break;
      case 'gel': st.frost = 1; st.snow.add(60); break;
      case 'win': st.fw = 9; st.fwT = 0; st.kick = 1; break;
      case 'over': st.fw = 4; st.fwT = 0; break;
      case 'bust': {
        if (data && data.me) {
          // notre réacteur explose : boule de feu, débris, panne et fumée
          const x = st.exh.x + sh.L * 0.1;
          const y = st.exh.y;
          st.booms.push({ x, y, r: sh.L * 0.75, t: 0, dur: 0.7, depth: 0.6 });
          st.out = 2.8;
          st.flash = 1;
          st.flashC = '#ff5a3c';
          spray(st.debris, x, y, 46, ['#ffe9a8', '#ffb53c', '#e0304a', '#e4ebf5', '#7f90b0', '#3c4666'], 95, { push: -22, life: 1.5, drag: 0.9 });
          st.smoke.add(18, (p) => { p.x = x + (Math.random() - 0.5) * 14; p.y = y + (Math.random() - 0.5) * 12; p.vx = -24 + Math.random() * 30; p.vy = (Math.random() - 0.5) * 26; });
        } else {
          // une concurrente part en fumée au loin
          const pool = st.rivals.filter((q) => q.dead <= 0);
          const seen = pool.filter((q) => q.x > 8 && q.x < S.W - 20);
          const q = (seen.length ? seen : pool)[0];
          if (!q) break;
          if (!seen.length) q.x = S.W * (0.25 + Math.random() * 0.5);
          st.booms.push({ x: q.x + 7, y: q.y + 3, r: 9, t: 0, dur: 0.55, depth: 0.2 });
          spray(st.fwP, q.x + 7, q.y + 3, 18, ['#ffe9a8', '#ffb53c', '#e0304a', TEAMS[q.k]], 40, { life: 1.1, drag: 1.4 });
          q.dead = 7;
          st.flash = 0.45;
          st.flashC = '#ff8a3c';
        }
        break;
      }
      default:
    }
  },

  frame(g, S, st) {
    const { W, H, t, dt } = S;
    const auto = S.p.heat == null;
    let heat = auto ? 0.42 + 0.3 * Math.sin(t * 0.3) : P.clamp(S.p.heat);

    // minuteries des événements
    st.kick = Math.max(0, st.kick - dt * 2.8);
    st.turbo = Math.max(0, st.turbo - dt);
    st.shield = Math.max(0, st.shield - dt * 0.9);
    st.frost = Math.max(0, st.frost - dt * 0.3);
    st.flash = Math.max(0, st.flash - dt * 2.2);
    const wasOut = st.out > 0;
    st.out = Math.max(0, st.out - dt);
    if (wasOut && st.out === 0) st.kick = 1; // le réacteur repart
    let warp = 0; // saut en hyperespace : 0..1
    if (st.warp > 0) {
      const before = 2.4 - st.warp;
      st.warp = Math.max(0, st.warp - dt);
      const now = 2.4 - st.warp;
      if (before < 1.5 && now >= 1.5) { st.flash = 1.2; st.flashC = '#ffffff'; }
      warp = now < 0.5 ? now / 0.5 : now < 1.5 ? 1 : Math.max(0, 1 - (now - 1.5) / 0.6);
    }
    if (st.frost > 0.25) heat *= 1 - Math.min(1, (st.frost - 0.25) * 2); // gelé : le réacteur se calme
    const speedK = (1 + heat * 2.2) * (1 + 2.5 * Math.min(1, st.turbo)) * (1 + warp * 40);
    st.speedK = speedK;
    st.scroll += dt * 6 * speedK;

    // --- le fond et les étoiles ---
    S.blit(g, st.sky);
    S.scroll(g, st.far, st.scroll * 0.18, 0, 0.03);
    for (let i = 1; i <= Math.round(warp * 7); i++) S.scroll(g, st.far, st.scroll * 0.18 - i, 0, 0.03);
    const [sx0, sy0] = S.par(0.06);
    for (const s of st.stars) {
      const v = 14 * s.z * speedK;
      s.x -= v * dt;
      if (s.x < -2) { s.x += W + 4 + Math.random() * 20; s.y = Math.random() * H; }
      const x = Math.round(s.x) + sx0;
      const y = Math.round(s.y) + sy0;
      const len = Math.max(1, Math.min(W * 0.5, Math.round(v * 0.045)));
      g.fillStyle = s.c;
      g.fillRect(x, y, len, 1);
      if (len > 6) { g.fillStyle = '#ffffff'; g.fillRect(x, y, 2, 1); }
      else if (s.big && Math.sin(t * 2.2 + s.ph) > 0.2) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
    }
    S.blit(g, st.moonL);

    // --- comète ---
    st.nextComet -= dt;
    if (st.nextComet <= 0 && !st.comet) {
      st.comet = { x: W * (0.35 + Math.random() * 0.8), y: -6, vx: -(26 + Math.random() * 18), vy: 11 + Math.random() * 8 };
      st.nextComet = 14 + Math.random() * 16;
    }
    if (st.comet) {
      const c = st.comet;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      const [cx0, cy0] = S.par(0.1);
      const il = 1.4 / Math.hypot(c.vx, c.vy);
      for (let i = 22; i >= 0; i--) {
        if (i > 9 && i % 2) continue; // la queue se dissout
        g.fillStyle = i < 2 ? '#ffffff' : i < 6 ? '#bfefff' : i < 13 ? '#41a6f6' : '#2b3f9a';
        g.fillRect(Math.round(c.x - c.vx * il * i) + cx0, Math.round(c.y - c.vy * il * i) + cy0, i < 2 ? 2 : 1, i < 2 ? 2 : 1);
      }
      if (c.y > H * 0.8 || c.x < -40) st.comet = null;
    }

    // --- les concurrentes et le satellite ---
    const [rx0, ry0] = S.par(0.2);
    for (const q of st.rivals) {
      if (q.dead > 0) {
        q.dead -= dt;
        if (q.dead <= 0) q.x = q.v > 0 ? -20 : W + 20;
        continue;
      }
      q.x += (q.v - warp * 70) * dt; // en hyperespace, on les laisse sur place
      if (q.x > W + 24) q.x = -20;
      if (q.x < -24) q.x = W + 20;
      const x = Math.round(q.x) + rx0;
      const y = Math.round(q.y + Math.sin(t * 1.1 + q.k * 2) * 1.5) + ry0;
      g.drawImage(st.rivalImg[q.k], x, y);
      const fl = 2 + ((S.n + q.k) % 3);
      g.fillStyle = '#ef7d57';
      g.fillRect(x + 1 - fl, y + 3, fl, 1);
      g.fillStyle = '#ffe9a8';
      g.fillRect(x, y + 3, 2, 1);
    }
    const sa = st.sat;
    sa.x -= (3.5 + speedK * 0.8) * dt;
    if (sa.x < -30) { sa.x = W + 30 + Math.random() * W * 0.8; sa.y = H * (0.05 + Math.random() * 0.26); }
    g.drawImage(st.satImg, Math.round(sa.x) + rx0, Math.round(sa.y) + ry0);
    if (Math.sin(t * 5) > 0.3) { g.fillStyle = '#ff3c4a'; g.fillRect(Math.round(sa.x) + rx0 + 10, Math.round(sa.y) + ry0 + 1, 1, 1); }
    st.fwP.step(dt);
    st.fwP.draw(g, 0.2);

    // --- la planète ---
    S.blit(g, st.planetL);
    const [px0, py0] = S.par(0.3);
    g.fillStyle = '#fff3d4';
    for (const c of st.cities) if (Math.sin(t * c.f + c.ph) > 0.2) g.fillRect(c.x + px0, c.y + py0, 1, 1);

    // --- astéroïdes lointains ---
    for (const k of st.rocks) {
      k.x -= k.v * speedK * dt * (k.near ? 1 : 0.5);
      k.y += k.vy * dt;
      if (k.x < -k.img.width - 30) { k.x = W + 30 + Math.random() * W * 0.5; k.y = k.lo + Math.random() * (k.hi - k.lo); }
      if (k.near) continue;
      const [ox, oy] = S.par(0.45);
      g.drawImage(k.img, Math.round(k.x) + ox, Math.round(k.y) + oy);
    }

    // --- la fusée héros ---
    const sh = st.ship;
    const [hx0, hy0] = S.par(0.6);
    const lit = st.out <= 0;
    const bx = st.hx + Math.round(Math.sin(t * 0.7) * 2) + Math.round(warp * W * 0.06);
    const by = st.hy + Math.round(Math.sin(t * 1.3) * 1.5) + (heat > 0.7 && S.n % 2 ? 1 : 0) + (lit ? 0 : Math.round(Math.sin(st.out * 1.1) * 3));
    const left = bx - (sh.w >> 1);
    const top = by - sh.cy;
    const pal = warp > 0.3 ? WARP : FLAMES[Math.round(P.clamp(heat + st.kick * 0.25) * 8)];
    st.exh = { x: left, y: by, h: sh.nzH, pow: 0.6 + heat, pal };
    st.smoke.rate = lit ? Math.max(0, heat - 0.55) * 60 : 26;
    st.smoke.step(dt);
    st.smoke.draw(g, 0.6);
    g.drawImage(sh.img, left + hx0, top + hy0);
    if (lit) drawFlame(g, left + hx0, by + hy0, sh, 0.42 + heat * 1.05 + st.kick * 0.5 + warp * 0.9 + Math.min(1, st.turbo) * 0.4, t, pal, S.n);
    else if (S.n % 9 < 2) drawFlame(g, left + hx0, by + hy0, sh, 0.2, t, FLAMES[2], S.n); // le réacteur tousse
    st.sparks.rate = lit ? 5 + heat * 45 + st.kick * 60 : 3;
    st.sparks.step(dt);
    st.sparks.draw(g, 0.6);
    // feu de position : vert, puis rouge qui clignote quand ça chauffe
    if (heat > 0.6 ? Math.sin(t * 12) > 0 : Math.sin(t * 2) > 0.6) {
      g.fillStyle = heat > 0.6 ? '#ff3c4a' : '#5cf08a';
      g.fillRect(left + sh.lightX + hx0, top + sh.lightY + hy0, 1, 1);
    }
    // bouclier : bulle d'énergie qui encaisse puis se dissipe
    if (st.shield > 0) {
      const k = 1 - st.shield;
      const cx = bx + hx0;
      const cy = by + hy0;
      for (const [f, cols] of [[1, ['#5cf08a', '#eaffea']], [0.84, ['#2fa85a', '#5cf08a']]]) {
        const rx = sh.L * (0.62 + k * 0.25) * f;
        const ry = sh.L * (0.38 + k * 0.2) * f;
        const n = Math.round(rx * 4);
        for (let i = 0; i < n; i++) {
          if ((f < 1 || st.shield < 0.5) && (i + S.n) % 3) continue;
          const a = (i / n) * 6.2832;
          g.fillStyle = cols[(i + (S.n >> 1)) % 4 === 0 ? 1 : 0];
          g.fillRect(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), 1, 1);
        }
      }
    }
    // explosions : boule de feu, puis anneau de choc
    for (let i = st.booms.length - 1; i >= 0; i--) {
      const b = st.booms[i];
      b.t += dt;
      const k = b.t / b.dur;
      if (k >= 1) { st.booms.splice(i, 1); continue; }
      const [ox, oy] = S.par(b.depth);
      const rad = b.r * (1 - (1 - k) * (1 - k));
      const x = Math.round(b.x) + ox;
      const y = Math.round(b.y) + oy;
      if (k < 0.7) P.disc(g, x, y, rad, k < 0.5 ? '#e0304a' : '#6b2a3a');
      if (k < 0.5) P.disc(g, x, y, rad * 0.72, '#ffb53c');
      if (k < 0.3) P.disc(g, x, y, rad * 0.45, '#fff3d4');
      P.ring(g, x, y, Math.round(b.r * 1.5 * k) + 1, k < 0.6 ? '#ffe9a8' : '#8a5a6a');
    }
    st.debris.step(dt);
    st.debris.draw(g, 0.6);

    // --- premier plan : gros astéroïdes, poussières, givre, verrière ---
    const [nx0, ny0] = S.par(0.9);
    for (const k of st.rocks) if (k.near) g.drawImage(k.img, Math.round(k.x) + nx0, Math.round(k.y) + ny0);
    st.dust.rate = 2 + heat * 10 + Math.min(1, st.turbo) * 30 + warp * 40;
    st.dust.step(dt);
    st.dust.draw(g, 1);
    // feux d'artifice de fin de course
    if (st.fw > 0) {
      st.fwT -= dt;
      if (st.fwT <= 0) {
        st.fw--;
        st.fwT = 0.28 + Math.random() * 0.25;
        spray(st.fwP, W * (0.1 + Math.random() * 0.8), H * (0.06 + Math.random() * 0.32), 30, FIREWORK[(Math.random() * FIREWORK.length) | 0], 46, { star: true, life: 1.4, drag: 1.6, g: 9 });
      }
    }
    if (st.snow.list.length) { st.snow.step(dt); st.snow.draw(g, 1); }
    if (st.frost > 0.01) {
      g.globalAlpha = Math.min(1, st.frost * 1.6);
      S.blit(g, st.frostL);
      g.globalAlpha = 1;
    }
    S.blit(g, st.frame);
    const [fx0, fy0] = S.par(1.2);
    for (let i = 0; i < st.lamps.length; i++) {
      const l = st.lamps[i];
      const hot = heat > l.thr;
      const on = hot ? heat < 0.72 || Math.sin(t * 9 + i * 1.7) > -0.2 : Math.sin(t * 1.5 + i) > -0.6;
      g.fillStyle = hot ? (on ? '#ff3c4a' : '#4a1420') : heat > l.thr - 0.15 ? '#ffb53c' : on ? '#38e07a' : '#1f7a48';
      g.fillRect(l.x + fx0, l.y + fy0, 2, 2);
      if (hot && on) { g.fillStyle = '#ffb4a0'; g.fillRect(l.x + fx0, l.y + fy0, 1, 1); }
    }

    // --- voiles : alerte rouge, froid du gel, saut, éclair ---
    if (!auto && heat > 0.78) {
      g.globalAlpha = (heat - 0.78) * 0.45 * (0.5 + 0.5 * Math.sin(t * 6));
      g.fillStyle = '#ff2c3c';
      g.fillRect(0, 0, W, H);
    }
    if (st.frost > 0.02) { g.globalAlpha = st.frost * 0.22; g.fillStyle = '#3f9be0'; g.fillRect(0, 0, W, H); }
    if (warp > 0.02) { g.globalAlpha = warp * 0.16; g.fillStyle = '#9fd8ff'; g.fillRect(0, 0, W, H); }
    if (st.flash > 0) { g.globalAlpha = Math.min(1, st.flash) * 0.7; g.fillStyle = st.flashC; g.fillRect(0, 0, W, H); }
    g.globalAlpha = 1;
  },
};
