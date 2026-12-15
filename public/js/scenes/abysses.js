/* Décor d'ABYSSES : plongée dans les abysses à bord d'un petit sous-marin jaune.
   Rais de lumière qui ondulent sous la surface, baleine au loin, récif de coraux en plusieurs plans, kelp qui se
   balance, bancs de poissons, méduses qui pulsent, raie manta, plancton et bulles. Le sous-marin héros tangue,
   son hélice tourne, son projecteur fouille l'eau.
   Paramètre : depth (0..1) — l'eau s'assombrit, les rais disparaissent, la faune devient bioluminescente,
   une épave et des cheminées hydrothermales apparaissent.
   Événements : mission (banc de poissons), fail (voyant rouge, grosses bulles), success (le sous-marin plonge),
   comm (onde de sonar), win (pluie de bulles et lumière). */
import * as P from '../pix.js';

// palette du thème (cohérente avec public/css/abysses.css)
const C = {
  ink: '#06121e',
  yel: '#ffcd4a', yel2: '#e0902a', yel3: '#8a5418', ylt: '#fff0a0',
  glass: '#1e5a7a', glassL: '#a8f4ff', metal: '#8aa0b0', metalD: '#4a5a64',
  sand: '#c8b07a', sandL: '#e8d8a0', sandD: '#9a8458',
  rock: '#2c4c5c', rockL: '#4a7484', rockD: '#1a3040',
  coral: '#e8566a', coralL: '#ff9a7a', coralD: '#a0304a',
  kelp: '#2f9a5e', kelpL: '#74d080', kelpD: '#1a5e48',
  glow: '#7cf5ff', glowG: '#a7f070', glowV: '#c08aff', sonar: '#7cf5c8', red: '#ff4a4a',
};
const SHALLOW = [[0, '#9be8f0'], [0.07, '#5ccbe0'], [0.28, '#2f9cc4'], [0.52, '#1f74a6'], [0.78, '#155386'], [1, '#0f3d68']];
const DEEP = [[0, '#0c2a50'], [0.35, '#081c3a'], [0.7, '#051228'], [1, '#020814']];
const FOG = '#020a18';

const smooth01 = (a, b, v) => {
  const t = P.clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// ---------------------------------------------------------------------------
// Sprites dessinés par le code
// ---------------------------------------------------------------------------
// Le sous-marin, proue à droite. L = longueur de coque en pixels.
function makeSub(L) {
  const rx = Math.round(L / 2);
  const ry = Math.max(5, Math.round(L * 0.19));
  const tw = Math.max(9, Math.round(L * 0.3));
  const th = Math.max(4, Math.round(L * 0.15));
  const per = Math.max(3, Math.round(L * 0.1));
  const w = L + 10;
  const h = ry * 2 + th + per + 4;
  const [c, g] = P.mk(w, h);
  const cx = 6 + rx;
  const cy = h - ry - 2;
  // gouvernails arrière (derrière la coque)
  P.poly(g, [[cx - rx + 5, cy - ry + 2], [cx - rx, cy - ry - 2], [cx - rx - 3, cy - ry - 2], [cx - rx - 1, cy - 1]], C.yel2);
  P.poly(g, [[cx - rx + 5, cy + ry - 2], [cx - rx, cy + ry + 1], [cx - rx - 3, cy + ry + 1], [cx - rx - 1, cy + 1]], C.yel3);
  // coque : capsule ombrée et tramée, éclairée d'en haut
  P.paint(g, cx - rx - 1, cy - ry - 1, rx * 2 + 3, ry * 2 + 3, (x, y) => {
    const nx = (x - cx) / rx;
    const ny = (y - cy) / ry;
    const e = Math.pow(Math.abs(nx), nx > 0 ? 2.2 : 3.2) + ny * ny;
    if (e > 1) return null;
    const k = -ny * 0.78 - nx * 0.18 + (1 - e) * 0.22 + (P.bayer(x, y) - 0.5) * 0.28;
    return k > 0.6 ? C.ylt : k > 0.02 ? C.yel : k > -0.5 ? C.yel2 : C.yel3;
  });
  // kiosque
  const tx0 = cx - Math.round(tw * 0.55);
  const ty0 = cy - ry - th + 2;
  for (let y = 0; y < th; y++) {
    for (let x = 0; x < tw; x++) {
      if (y === 0 && (x === 0 || x === tw - 1)) continue;
      P.px(g, tx0 + x, ty0 + y, x <= 1 ? C.ylt : x >= tw - 2 ? C.yel2 : y === 0 ? C.ylt : C.yel);
    }
  }
  P.rect(g, tx0 + tw - 5, ty0 + 2, 3, 2, C.glass);
  P.px(g, tx0 + tw - 5, ty0 + 2, C.glassL);
  // périscope
  P.rect(g, tx0 + 3, ty0 - per, 1, per, C.metal);
  P.rect(g, tx0 + 3, ty0 - per, 3, 1, C.metal);
  P.px(g, tx0 + 5, ty0 - per, C.glassL);
  // tôles et rivets
  const seamY = cy + Math.round(ry * 0.4);
  for (let x = cx - rx + 4; x < cx + rx - 3; x++) {
    if (g.getImageData(x, seamY, 1, 1).data[3]) P.px(g, x, seamY, C.yel2);
  }
  const rivY = cy - Math.round(ry * 0.55);
  for (let x = cx - rx + 5; x < cx + rx - 5; x += 3) P.px(g, x, rivY, C.yel2);
  // hublots
  const pr = L >= 44 ? 3 : 2;
  const ports = [];
  for (let i = -1; i <= 1; i++) {
    const x = cx + i * Math.round(rx * 0.48) - 1;
    const y = cy;
    P.disc(g, x, y, pr, C.yel3);
    P.disc(g, x, y, pr - 1, C.glass);
    P.px(g, x - 1, y - 1, C.glassL);
    if (pr > 2) P.px(g, x, y - 1, '#5ab8d8');
    ports.push([x, y]);
  }
  // projecteur à la proue, moyeu d'hélice à la poupe
  const lx = cx + rx - 3;
  const ly = cy + Math.round(ry * 0.35);
  P.rect(g, lx, ly - 1, 3, 3, C.metalD);
  P.px(g, lx + 2, ly, '#fff6c8');
  P.rect(g, cx - rx - 3, cy - 1, 3, 3, C.metalD);
  P.px(g, cx - rx - 3, cy - 1, C.metal);
  const img = P.outline(c, C.ink);
  // +1 : le contour décale tout d'un pixel
  return {
    img,
    w: img.width,
    h: img.height,
    lamp: [lx + 3, ly + 1],
    prop: [cx - rx - 3, cy + 1],
    top: [tx0 + Math.round(tw / 2) + 1, ty0],
    ports: ports.map(([x, y]) => [x + 1, y + 1]),
  };
}

// tangage : décale les colonnes du sprite (k = pente), sans rotation floue
function shear(src, k) {
  const [c, g] = P.mk(src.width, src.height + 4);
  for (let x = 0; x < src.width; x++) g.drawImage(src, x, 0, 1, src.height, x, 2 + Math.round((x - src.width / 2) * k), 1, src.height);
  return c;
}

// cône de lumière du projecteur (origine à gauche, au milieu)
function makeBeam(len) {
  const h = Math.round(len * 0.78) + 4;
  const [c, g] = P.mk(len, h);
  const oy = Math.round(h * 0.3);
  P.paint(g, 0, 0, len, h, (x, y) => {
    const cyy = oy + x * 0.2;
    const spread = 1.2 + x * 0.3;
    const dy = Math.abs(y - cyy);
    if (dy > spread) return null;
    const a = Math.pow(1 - x / len, 1.3) * (1 - (dy / spread) * 0.7) * 0.75;
    return a > P.bayer(x, y) ? (a > 0.45 ? '#fffbe0' : '#fff0b0') : null;
  });
  return { c, oy };
}

// halo tramé (lumière bioluminescente)
function makeGlow(r, color, power = 0.6) {
  const [c, g] = P.mk(r * 2 + 1, r * 2 + 1);
  P.veil(g, 0, 0, r * 2 + 1, r * 2 + 1, color, (x, y) => {
    const q = Math.hypot(x - r, y - r) / r;
    return q < 1 ? (1 - q) * (1 - q) * power : 0;
  });
  return c;
}

// petits poissons : regard à gauche ; deux images (queue ouverte / fermée)
function fishFrames(body, fin) {
  const cols = { a: body, b: fin, e: C.ink, l: P.shade(body, 0.45) };
  const L = [P.spr(['.lla.b.b', 'eaaaabbb', '.aaab.b.'], cols), P.spr(['.llab...', 'eaaaabbb', '.aaab...'], cols)];
  return { L, R: L.map((f) => P.flip(f)) };
}

// méduse : 4 images de pulsation
function jellyFrames(bell, rim, inner, tent) {
  const out = [];
  for (let k = 0; k < 4; k++) {
    const ph = (k / 4) * Math.PI * 2;
    const s = (Math.sin(ph) + 1) / 2;
    const [c, g] = P.mk(13, 18);
    const rx = 4 + Math.round(s * 1.4);
    const ry = 4 + Math.round((1 - s) * 1.2);
    const cx = 6;
    const by = 1 + ry;
    // tentacules
    for (let j = 0; j < 4; j++) {
      const x0 = cx - rx + 1 + Math.round((j * (rx * 2 - 2)) / 3);
      for (let y = 0; y < 9 + (j % 2) * 2; y++) {
        P.px(g, x0 + Math.round(Math.sin(ph + y * 0.7 + j) * 0.9), by + 1 + y, y % 3 === 2 ? inner : tent);
      }
    }
    // cloche
    for (let y = -ry; y <= 0; y++) {
      const hw = Math.round(rx * Math.sqrt(1 - (y * y) / ((ry + 0.5) * (ry + 0.5))));
      P.rect(g, cx - hw, by + y, hw * 2 + 1, 1, bell);
    }
    P.rect(g, cx - rx, by, rx * 2 + 1, 1, rim);
    P.rect(g, cx - Math.max(1, rx - 3), by - ry + 2, Math.max(2, rx - 2), 1, inner);
    P.px(g, cx - 2, by - ry + 1, '#ffffff');
    out.push(c);
  }
  return out;
}

// raie manta vue de dessus, nez à gauche : 4 images de battement d'ailes
function rayFrames() {
  const out = [];
  for (const f of [0, 1, 2, 1]) {
    const [c, g] = P.mk(30, 16);
    const cy = 7;
    P.poly(g, [[1, cy], [9, 1 + f], [12, 1 + f], [19, cy], [12, 13 - f], [9, 13 - f]], '#24445e');
    P.poly(g, [[1, cy], [9, 1 + f], [12, 1 + f], [15, cy - 1], [4, cy - 1]], '#3a6a86');
    P.rect(g, 4, cy - 1, 10, 1, '#4f86a2');
    P.px(g, 0, cy - 2, '#24445e');
    P.px(g, 0, cy + 2, '#24445e');
    P.px(g, 7, cy - 3, '#cfe4ee');
    P.px(g, 8, cy + 3, '#cfe4ee');
    for (let x = 19; x < 29; x++) P.px(g, x, cy + Math.round(Math.sin(x * 0.6 + f) * 0.7), '#1a3448');
    out.push(c);
  }
  return out;
}

// baleine au loin, en silhouette (tête à gauche)
function makeWhale(L, col, lt) {
  const h = Math.round(L * 0.34);
  const [c, g] = P.mk(L, h + 4);
  const mid = Math.round(h * 0.5);
  const bodyL = L * 0.8;
  for (let x = 0; x < bodyL; x++) {
    const f = x / bodyL;
    const top = Math.round(mid - h * 0.42 * Math.pow(Math.sin(Math.PI * Math.min(1, f * 1.15 + 0.08)), 0.7) * (1 - f * 0.55));
    const bot = Math.round(mid + h * 0.3 * Math.pow(Math.sin(Math.PI * Math.min(1, f * 1.1 + 0.1)), 0.8) * (1 - f * 0.6));
    P.rect(g, x, top, 1, Math.max(1, bot - top), col);
    if (f > 0.05 && f < 0.5 && x % 2 === 0) P.rect(g, x, bot - 2, 1, 1, lt);
  }
  // nageoire caudale
  const tx = Math.round(bodyL);
  P.poly(g, [[tx - 4, mid - 1], [L - 1, mid - h * 0.38], [L - 3, mid], [L - 1, mid + h * 0.3], [tx - 4, mid + 2]], col);
  // nageoire pectorale, œil, bouche
  P.poly(g, [[L * 0.2, mid + h * 0.2], [L * 0.32, mid + h * 0.48], [L * 0.3, mid + h * 0.2]], col);
  P.px(g, Math.round(L * 0.12), mid, lt);
  P.line(g, 2, mid + 2, L * 0.16, mid + 3, lt);
  return c;
}

// poisson-lanterne des grands fonds (le leurre est dessiné à part, lumineux)
function makeAngler() {
  const [c, g] = P.mk(18, 13);
  P.disc(g, 8, 7, 4, '#24243a');
  P.ellipse(g, 9, 8, 5, 3, '#24243a');
  P.rect(g, 6, 9, 6, 1, '#34344e');
  P.poly(g, [[13, 6], [17, 3], [17, 11], [13, 9]], '#1a1a2c');
  P.rect(g, 3, 8, 4, 2, '#0a0a14');
  for (const x of [3, 5]) { P.px(g, x, 8, '#e8e8f0'); P.px(g, x + 1, 9, '#e8e8f0'); }
  P.px(g, 6, 5, '#e8e8f0');
  P.line(g, 8, 3, 5, 0, '#4a4a66');
  P.px(g, 3, 1, '#4a4a66');
  return P.outline(c, '#04040a');
}

function bubble(g, x, y, s, col = '#c8f6ff') {
  g.fillStyle = col;
  if (s <= 1) { g.fillRect(x, y, 1, 1); return; }
  if (s === 2) {
    g.fillRect(x, y - 1, 2, 1); g.fillRect(x, y + 2, 2, 1); g.fillRect(x - 1, y, 1, 2); g.fillRect(x + 2, y, 1, 2);
    g.fillStyle = '#ffffff'; g.fillRect(x, y, 1, 1);
    return;
  }
  g.save();
  g.translate(x, y);
  P.ring(g, 0, 0, s, col);
  g.restore();
  g.fillStyle = '#ffffff';
  g.fillRect(x - Math.floor(s / 2), y - Math.floor(s / 2), 1, 1);
}

// ---------------------------------------------------------------------------
// Récif : coraux et éponges (dans les calques)
// ---------------------------------------------------------------------------
function branchCoral(g, x, base, h, cols, r) {
  const grow = (x0, y0, ang, len, th, depth) => {
    const x1 = x0 + Math.cos(ang) * len;
    const y1 = y0 + Math.sin(ang) * len;
    P.line(g, x0, y0, x1, y1, depth === 0 ? cols[2] : cols[0], th);
    if (depth === 0 || th === 1) P.line(g, x0 - 1, y0, x1 - 1, y1, cols[1]);
    if (depth >= 3 || len < 2) { P.px(g, x1, y1 - 1, cols[1]); return; }
    const n = r.int(2, 3);
    for (let i = 0; i < n; i++) grow(x1, y1, ang + r.range(-0.75, 0.75), len * r.range(0.55, 0.8), Math.max(1, th - 1), depth + 1);
  };
  grow(x, base, -Math.PI / 2 + r.range(-0.2, 0.2), h * 0.42, h > 14 ? 2 : 1, 0);
}

function brainCoral(g, x, base, rr, cols) {
  P.ellipse(g, x, base - rr * 0.55, rr, rr * 0.65, cols[0]);
  P.ellipse(g, x - 1, base - rr * 0.7, rr * 0.7, rr * 0.4, cols[1]);
  for (let i = -rr + 2; i < rr - 1; i += 2) P.px(g, x + i, base - rr * 0.55 + ((i >> 1) & 1), cols[2]);
  P.rect(g, x - rr + 1, base - 1, rr * 2 - 1, 1, cols[2]);
}

function seaFan(g, x, base, h, col, lt, r) {
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.24 + r.range(-0.05, 0.05);
    P.line(g, x, base, x + Math.cos(a) * h, base + Math.sin(a) * h, i % 2 ? col : lt);
  }
  for (let k = 3; k < h; k += 3) {
    P.line(g, x + Math.cos(-Math.PI / 2 - 0.7) * k, base - Math.sin(Math.PI / 2 + 0.7) * k, x + Math.cos(-Math.PI / 2 + 0.7) * k, base - Math.sin(Math.PI / 2 - 0.7) * k, col);
  }
}

function sponge(g, x, base, h, cols) {
  for (let i = 0; i < 3; i++) {
    const hh = Math.round(h * (1 - i * 0.22));
    const xx = x + i * 3;
    P.rect(g, xx, base - hh, 3, hh, cols[0]);
    P.rect(g, xx, base - hh, 1, hh, cols[1]);
    P.rect(g, xx, base - hh, 3, 1, cols[2]);
  }
}

function anemone(g, x, base, cols, r) {
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.35;
    const L = r.int(3, 5);
    P.line(g, x, base - 1, x + Math.cos(a) * L, base - 1 + Math.sin(a) * L, i % 2 ? cols[0] : cols[1]);
  }
  P.rect(g, x - 1, base - 1, 3, 2, cols[2]);
}

function starfish(g, x, y, col, lt) {
  P.px(g, x, y - 2, col); P.px(g, x, y - 1, col);
  P.rect(g, x - 2, y, 5, 1, col);
  P.px(g, x - 1, y + 1, col); P.px(g, x + 1, y + 1, col);
  P.px(g, x - 2, y + 2, col); P.px(g, x + 2, y + 2, col);
  P.px(g, x, y, lt);
}

// kelp qui se balance : images pré-dessinées
function kelpFrames(h, amp, cols, seed, n = 8) {
  const r = P.rng(seed);
  const leaves = [];
  for (let y = 4; y < h - 2; y += r.int(3, 5)) leaves.push({ y, side: leaves.length % 2 ? 1 : -1, len: r.int(3, 5) });
  const w = amp * 2 + 14;
  const out = [];
  for (let f = 0; f < n; f++) {
    const ph = (f / n) * Math.PI * 2;
    const [c, g] = P.mk(w, h + 1);
    const xAt = (j) => Math.round(w / 2 + Math.sin(ph + j * 0.08) * Math.pow(j / h, 1.3) * amp);
    for (let j = 0; j < h; j++) {
      const x = xAt(j);
      const y = h - j;
      P.rect(g, x, y, 2, 1, cols[0]);
      P.px(g, x, y, cols[1]);
    }
    for (const L of leaves) {
      const x = xAt(L.y);
      const y = h - L.y;
      const tip = Math.round(Math.sin(ph + L.y * 0.1) * 1.2);
      P.line(g, x + (L.side > 0 ? 2 : -1), y, x + L.side * L.len + (L.side > 0 ? 1 : 0), y - 2 + tip, cols[1]);
      P.px(g, x + L.side * 2 + (L.side > 0 ? 1 : 0), y - 1, cols[2]);
    }
    P.px(g, xAt(h - 1), 1, cols[2]);
    out.push(c);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Scène
// ---------------------------------------------------------------------------
export default {
  focus: [0.5, 0.42],

  init(S) {
    const { W, H } = S;
    const r = S.rand;
    const st = {
      rings: [], big: [], schools: [], burstFish: [], dive: 0, alarm: 0, flash: 0, gold: 0, win: 0,
    };

    // --- fonds : eau claire et eau profonde (fondu selon la profondeur)
    st.bg = S.layer(0, (g, b) => P.vgrad(g, b.x0, b.y0, b.w, b.h, SHALLOW));
    st.bgDeep = S.layer(0, (g, b) => {
      P.vgrad(g, b.x0, b.y0, b.w, b.h, DEEP);
      // neige marine figée, très discrète
      const rr = P.rng(9);
      for (let i = 0; i < (W * H) / 180; i++) P.px(g, rr.int(b.x0, b.x1), rr.int(b.y0, b.y1), rr.chance(0.5) ? '#0f2a4a' : '#123458');
    });

    // --- rais de lumière (deux jeux, qui ondulent en alternance)
    const rays = (seed) => S.layer(0.04, (g, b) => {
      const rr = P.rng(seed);
      const bands = Array.from({ length: Math.max(4, Math.round(W / 70)) }, () => ({
        x: rr.range(b.x0 - W * 0.1, b.x1), slope: rr.range(0.25, 0.45), w: rr.range(1.5, 4.5), grow: rr.range(0.08, 0.16), k: rr.range(0.25, 0.45),
      }));
      const reach = H * 0.8;
      P.paint(g, b.x0, b.y0, b.w, Math.round(reach - b.y0), (x, y) => {
        let a = 0;
        for (const q of bands) {
          const dx = Math.abs(x - (q.x + (y - b.y0) * q.slope));
          const hw = q.w + (y - b.y0) * q.grow;
          if (dx < hw) a = Math.max(a, q.k * (1 - dx / hw) * 1.6);
        }
        a *= 1 - P.clamp((y - b.y0) / reach);
        return a > P.bayer(x, y) ? (a > 0.5 ? '#e8fcff' : '#bdf2fa') : null;
      });
    });
    st.raysA = rays(31);
    st.raysB = rays(77);
    // la surface, vue d'en dessous : ondulation claire
    st.surface = S.strip(48, 5, (g, w) => {
      for (let x = 0; x < w; x++) {
        const y = Math.round(1.5 + Math.sin((x / w) * Math.PI * 4) * 1.4);
        P.rect(g, x, 0, 1, y + 1, '#d8fbff');
        P.px(g, x, y + 1, x % 5 === 0 ? '#ffffff' : '#9be8f0');
        if (x % 7 === 3) P.px(g, x, y + 3, '#bdf2fa');
      }
    });

    // --- baleine au loin
    const wl = Math.round(P.clamp(W * 0.3, 44, 110));
    st.whale = { img: makeWhale(wl, '#1a5a86', '#2a6e98'), x: W * 0.7, y: H * 0.17 };

    // --- relief lointain
    st.far = S.layer(0.16, (g, b) => {
      P.ridge(g, { x0: b.x0, x1: b.x1, base: H * 0.8, amp: H * 0.24, seed: 5, freq: 0.012, oct: 3, peak: 0.5, bottom: b.y1, color: '#1d5f82', light: '#2a7496' });
      const rr = P.rng(12);
      for (let i = 0; i < W / 40; i++) {
        const x = rr.int(b.x0, b.x1);
        P.rect(g, x, H * 0.7 + rr.int(0, 10), 2, H, '#1a5878');
      }
    });

    // --- grands fonds : épave et cheminées hydrothermales (visibles en profondeur)
    st.vents = [];
    st.deep = S.layer(0.3, (g, b) => {
      // épave
      const L = P.clamp(W * 0.32, 46, 140);
      const ex = W * 0.76;
      const eb = H * 0.86;
      P.poly(g, [[ex - L / 2, eb - L * 0.1], [ex + L * 0.5, eb - L * 0.24], [ex + L * 0.4, eb + 2], [ex - L * 0.44, eb + 4]], '#3a2a30');
      P.poly(g, [[ex - L / 2, eb - L * 0.1], [ex + L * 0.5, eb - L * 0.24], [ex + L * 0.48, eb - L * 0.2], [ex - L * 0.48, eb - L * 0.07]], '#6a4438');
      for (let i = 1; i < 6; i++) {
        const t = i / 6;
        P.disc(g, ex - L / 2 + L * t, eb - L * 0.08 - L * 0.12 * t + 3, 1, '#140c12');
      }
      const mx = ex - L * 0.08;
      const my = eb - L * 0.17;
      P.line(g, mx, my, mx + L * 0.06, my - L * 0.45, '#4a3238', 2);
      P.line(g, mx - L * 0.12, my - L * 0.3, mx + L * 0.2, my - L * 0.36, '#4a3238');
      P.line(g, mx + L * 0.06, my - L * 0.45, ex + L * 0.45, eb - L * 0.25, '#2a1c22');
      P.rect(g, ex + L * 0.2, eb - L * 0.32, L * 0.12, L * 0.1, '#4a3238');
      const rr = P.rng(4);
      for (let i = 0; i < L / 2; i++) P.px(g, ex - L / 2 + rr() * L, eb - rr() * L * 0.2, rr.chance(0.5) ? '#8a5a40' : '#24181e');
      // cheminées
      for (let i = 0; i < 3; i++) {
        const cx = Math.round(W * 0.14 + i * Math.max(7, W * 0.025));
        const ch = Math.round(H * (0.1 + 0.06 * ((i * 7) % 3)));
        const base = Math.round(H * 0.88);
        for (let y = 0; y < ch; y++) {
          const f = y / ch;
          const hw = Math.round(3 - f * 1.6 + Math.sin(y * 0.9 + i) * 0.6);
          P.rect(g, cx - hw, base - y, hw * 2 + 1, 1, '#2e2a36');
          P.px(g, cx - hw, base - y, '#4a4454');
          P.px(g, cx + hw, base - y, '#1a1820');
        }
        P.px(g, cx, base - ch, '#ff7a2a');
        P.px(g, cx - 1, base - ch + 1, '#c04a1a');
        st.vents.push([cx, base - ch]);
      }
      P.ridge(g, { x0: b.x0, x1: b.x1, base: H * 0.9, amp: H * 0.04, seed: 41, freq: 0.03, bottom: b.y1, color: '#1a1a26', light: '#2e2e40' });
    });

    // --- récif du milieu (silhouettes bleutées)
    st.mid = S.layer(0.34, (g, b) => {
      const ys = P.ridge(g, { x0: b.x0, x1: b.x1, base: H * 0.86, amp: H * 0.12, seed: 9, freq: 0.02, bottom: b.y1, color: '#1f6a86', light: '#2f86a0', dark: '#195a74' });
      const rr = P.rng(17);
      for (let i = 0; i < W / 22; i++) {
        const x = rr.int(b.x0 + 2, b.x1 - 2);
        const y = ys[Math.min(ys.length - 1, x - b.x0)] + 1;
        const k = rr.int(0, 2);
        if (k === 0) seaFan(g, x, y, rr.int(5, 10), '#2a5a86', '#3a6e96', rr);
        else if (k === 1) branchCoral(g, x, y, rr.int(8, 14), ['#3a6a8e', '#4a82a2', '#2a5a7a'], rr);
        else sponge(g, x, y, rr.int(5, 9), ['#2a6a8a', '#3a82a0', '#185070']);
      }
    });

    // --- récif proche : sable, rochers, coraux colorés
    st.reef = S.layer(0.58, (g, b) => {
      const ys = P.ridge(g, { x0: b.x0, x1: b.x1, base: H * 0.93, amp: H * 0.07, seed: 23, freq: 0.018, bottom: b.y1, color: C.sand, light: C.sandL, dark: C.sandD });
      const at = (x) => ys[P.clamp(Math.round(x - b.x0), 0, ys.length - 1)];
      const rr = P.rng(29);
      for (let i = 0; i < W * 0.6; i++) {
        const x = rr.int(b.x0, b.x1);
        P.px(g, x, at(x) + rr.int(2, 30), rr.chance(0.5) ? C.sandD : C.sandL);
      }
      for (let i = 0; i < W / 60 + 1; i++) {
        const x = rr.int(b.x0, b.x1);
        const w = rr.int(10, 24);
        P.rock(g, x, at(x) + 3, w, rr.int(6, 12), [C.rockD, C.rock, C.rockL], 50 + i);
      }
      const palettes = [
        [C.coral, C.coralL, C.coralD], ['#e08a3a', '#ffc070', '#a05a20'], ['#c05ab0', '#f090e0', '#7a2a80'], ['#e8566a', '#ffb0a0', '#8a2040'],
      ];
      for (let i = 0; i < W / 14; i++) {
        const x = rr.int(b.x0 + 3, b.x1 - 3);
        const y = at(x) + 1;
        const k = rr.int(0, 5);
        const pal = rr.pick(palettes);
        if (k <= 1) branchCoral(g, x, y, rr.int(9, 18), pal, rr);
        else if (k === 2) brainCoral(g, x, y, rr.int(3, 6), ['#d8903a', '#f0b860', '#8a5a20']);
        else if (k === 3) seaFan(g, x, y, rr.int(6, 11), '#a04a9a', '#d070c0', rr);
        else if (k === 4) anemone(g, x, y, ['#ff8aa0', '#ffd0e0', '#c04a6a'], rr);
        else sponge(g, x, y, rr.int(5, 10), ['#e0a040', '#ffd070', '#8a5a18']);
      }
      for (let i = 0; i < W / 50; i++) {
        const x = rr.int(b.x0, b.x1);
        starfish(g, x, at(x) + rr.int(4, 12), '#ff7a4a', '#ffd0a0');
      }
    });

    // --- premier plan : gros rochers qui encadrent, sol sombre
    st.near = S.layer(0.82, (g, b) => {
      const ys = P.ridge(g, { x0: b.x0, x1: b.x1, base: H * 1.0, amp: H * 0.06, seed: 61, freq: 0.03, bottom: b.y1, color: '#123848', light: '#1f5466' });
      const rr = P.rng(63);
      const rw = Math.max(26, W * 0.16);
      P.rock(g, b.x0 - 4, H + 2, rw, H * 0.2, ['#0e2a38', '#173c4c', '#2a5a6a'], 7);
      P.rock(g, W - rw * 0.8, H + 2, rw * 0.9 + 6, H * 0.16, ['#0e2a38', '#173c4c', '#2a5a6a'], 8);
      for (let i = 0; i < W / 30; i++) {
        const x = rr.int(b.x0, b.x1);
        branchCoral(g, x, ys[P.clamp(x - b.x0, 0, ys.length - 1)] + 1, rr.int(6, 12), ['#7a2a4a', '#a8405a', '#5a1a3a'], rr);
      }
    });
    st.fg = S.layer(1.22, (g, b) => {
      const col = '#04121c';
      const rw = Math.max(20, W * 0.11);
      P.poly(g, [[b.x0, H * 0.62], [b.x0 + rw * 0.6, H * 0.7], [b.x0 + rw, H * 0.86], [b.x0 + rw * 1.4, b.y1], [b.x0, b.y1]], col);
      P.poly(g, [[b.x1, H * 0.7], [b.x1 - rw * 0.7, H * 0.78], [b.x1 - rw * 1.2, H * 0.92], [b.x1 - rw * 1.6, b.y1], [b.x1, b.y1]], col);
      P.rect(g, b.x0, H - 2, b.w, b.y1 - H + 2, col);
      P.line(g, b.x0, H * 0.62, b.x0 + rw * 0.6, H * 0.7, '#0e2a38');
      P.line(g, b.x1, H * 0.7, b.x1 - rw * 0.7, H * 0.78, '#0e2a38');
    });

    // --- kelp (images de balancement) : sur les côtés et quelques-uns au milieu
    const kelpCols = [C.kelpD, C.kelp, C.kelpL];
    const kx = [0.06, 0.12, 0.27, 0.71, 0.86, 0.94];
    st.kelp = kx.map((f, i) => {
      const h = Math.round(H * (0.24 + ((i * 37) % 17) / 100));
      return { x: Math.round(W * f), base: Math.round(H * 0.97), frames: kelpFrames(h, Math.max(3, Math.round(h * 0.08)), kelpCols, 100 + i), off: i * 3, speed: 5 + (i % 3) };
    });

    // --- faune
    st.fishKinds = [fishFrames('#ffd84a', '#e09a2a'), fishFrames('#ff8a5a', '#c04a3a'), fishFrames('#7cd8ff', '#3a8ad8'), fishFrames('#d8f0f8', '#8ab0c0')];
    const school = (y, n, kind, vx) => ({
      x: r.range(0, W), y, vx, kind,
      fish: Array.from({ length: n }, () => ({ dx: r.range(-n * 1.6, n * 1.6), dy: r.range(-5, 5), ph: r.range(0, 6) })),
    });
    st.schools = [school(H * 0.27, Math.max(5, Math.round(W / 45)), 0, 7), school(H * 0.55, Math.max(4, Math.round(W / 60)), 3, -5), school(H * 0.66, 4, 1, 9)];
    st.jelly = jellyFrames('#f0a8e0', '#c868c0', '#ffe0f8', '#e090d8');
    st.jellyGlow = jellyFrames('#5ae0ff', '#2a9ad8', '#d8ffff', '#5ac8ff');
    st.halo = makeGlow(10, '#2aa8d8', 0.55);
    st.haloG = makeGlow(5, '#a7f070', 0.8);
    st.haloY = makeGlow(4, '#fff0a0', 0.9);
    st.haloO = makeGlow(3, '#ff8a3a', 0.9);
    st.jellies = [0.18, 0.62, 0.84].map((f, i) => ({ x: W * f, y: H * (0.3 + i * 0.13), ph: i * 1.3, v: 1.5 + i * 0.4 }));
    st.ray = { frames: rayFrames(), x: -30, y: H * 0.47, v: 6 };
    st.rayR = st.ray.frames.map((f) => P.flip(f));
    st.angler = { img: makeAngler(), x: W * 0.24, y: H * 0.6 };

    // --- le sous-marin
    const L = W >= 260 ? 50 : W >= 170 ? 42 : 36;
    st.sub = makeSub(L);
    st.subTilt = [shear(st.sub.img, -0.06), shear(st.sub.img, 0), shear(st.sub.img, 0.06)];
    st.subDark = st.subTilt.map((c) => P.tint(c, FOG));
    st.beam = makeBeam(Math.round(P.clamp(W * 0.38, 46, 150)));
    st.subX = 0;
    st.subY = 0;

    // --- particules : plancton, bulles du récif, sillage de l'hélice, fumée des cheminées
    st.plankton = S.emitter({
      max: Math.round((W * H) / 420), rate: (W * H) / 2600, warm: 6,
      spawn: (p) => { p.x = r.range(0, W); p.y = r.range(0, H); p.vx = r.range(-1.5, 1.5); p.vy = r.range(-1, 1.2); p.life = r.range(4, 9); p.ph = r.range(0, 6); p.k = r.int(0, 2); },
    });
    st.bubbles = S.emitter({
      max: 40, rate: 3, warm: 6,
      spawn: (p) => { p.x = r.range(W * 0.05, W * 0.95); p.y = H * r.range(0.85, 1); p.vx = 0; p.vy = r.range(-14, -7); p.life = r.range(4, 8); p.s = r.chance(0.3) ? 2 : 1; p.ph = r.range(0, 6); },
      tick: (p, dt, S2) => { p.vx = Math.sin(S2.t * 3 + p.ph) * 3; },
    });
    st.wake = S.emitter({
      max: 30, rate: 7, warm: 1,
      spawn: (p) => {
        p.x = st.subX + st.sub.prop[0] - 3; p.y = st.subY + st.sub.prop[1] + r.range(-2, 2);
        p.vx = r.range(-10, -4); p.vy = r.range(-9, -3); p.life = r.range(1, 2.4); p.s = r.chance(0.25) ? 2 : 1;
      },
    });
    st.smoke = S.emitter({
      max: 50, rate: 8, warm: 5,
      spawn: (p) => {
        const v = r.pick(st.vents);
        p.x = v[0]; p.y = v[1]; p.vx = r.range(-1.5, 1.5); p.vy = r.range(-7, -4); p.life = r.range(2.5, 5); p.c = r.pick(['#2a2a36', '#3a3646', '#1e1e28']);
      },
      tick: (p, dt) => { p.vx += Math.sin(p.age * 2) * dt * 2; },
      draw: (g, p, x, y) => { const s = p.age > 2 ? 2 : 1; g.fillStyle = p.c; g.fillRect(x, y, s, s); },
    });
    return st;
  },

  pulse(S, st, kind) {
    // mouvement réduit : image fixe, pas d'effets temporisés (ils ne s'éteindraient jamais)
    if (S.reduced) return;
    const { W, H } = S;
    const cx = st.subX + st.sub.w / 2;
    const cy = st.subY + st.sub.h / 2;
    if (kind === 'mission' || kind === 'win') {
      // un banc de poissons file près du sous-marin
      const dir = Math.random() < 0.5 ? 1 : -1;
      const n = kind === 'win' ? 26 : 14;
      for (let i = 0; i < n; i++) {
        st.burstFish.push({ x: dir > 0 ? -10 - Math.random() * 60 : W + 10 + Math.random() * 60, y: cy + (Math.random() - 0.5) * H * 0.22, vx: dir * (34 + Math.random() * 16), ph: Math.random() * 6, kind: (Math.random() * 3) | 0 });
      }
    }
    if (kind === 'fail') {
      st.alarm = 2.4;
      st.flash = 0.5;
      for (let i = 0; i < 14; i++) st.big.push({ x: cx + (Math.random() - 0.5) * st.sub.w, y: cy, vy: -(18 + Math.random() * 22), r: 2 + ((Math.random() * 3) | 0), ph: Math.random() * 6 });
    }
    if (kind === 'success' || kind === 'win') {
      st.dive = 0.001;
      for (let i = 0; i < 26; i++) st.big.push({ x: cx + (Math.random() - 0.5) * st.sub.w * 1.2, y: cy - 4, vy: -(14 + Math.random() * 30), r: 1 + ((Math.random() * 3) | 0), ph: Math.random() * 6 });
    }
    if (kind === 'comm') {
      st.rings.push({ r: 2, max: Math.max(W, H) * 0.7 });
      st.rings.push({ r: -14, max: Math.max(W, H) * 0.7 });
    }
    if (kind === 'win') {
      st.win = 5;
      st.gold = 0.6;
      st.rings.push({ r: 2, max: Math.max(W, H) * 0.8 });
      for (let i = 0; i < 40; i++) st.big.push({ x: Math.random() * W, y: H + Math.random() * 30, vy: -(20 + Math.random() * 30), r: 1 + ((Math.random() * 4) | 0), ph: Math.random() * 6 });
    }
  },

  frame(g, S, st) {
    const { W, H, t, dt } = S;
    const d = P.clamp(S.p.depth ?? 0.1);
    const deepA = smooth01(0.28, 0.75, d);
    const fog = (a) => {
      if (a <= 0.01) return;
      g.globalAlpha = a;
      g.fillStyle = FOG;
      g.fillRect(0, 0, W, H);
      g.globalAlpha = 1;
    };
    if (st.win > 0) st.win -= dt;

    // --- l'eau
    S.blit(g, st.bg);
    if (d > 0.01) { g.globalAlpha = Math.min(1, d * 1.15); S.blit(g, st.bgDeep); g.globalAlpha = 1; }
    const light = Math.min(1, Math.pow(1 - d, 1.5) + (st.win > 0 ? 0.6 : 0));
    if (light > 0.02) {
      const sw = Math.round(Math.sin(t * 0.35) * 2);
      g.globalAlpha = light * (0.55 + 0.35 * Math.sin(t * 0.9));
      S.blit(g, st.raysA, sw, 0);
      g.globalAlpha = light * (0.55 + 0.35 * Math.sin(t * 0.9 + 2.3));
      S.blit(g, st.raysB, -sw, 0);
      g.globalAlpha = light;
      S.scroll(g, st.surface, t * 5, -1, 0.04);
      g.globalAlpha = 1;
    }

    // --- loin : baleine, relief, grands fonds
    const wh = st.whale;
    wh.x -= dt * 3.2;
    if (wh.x < -wh.img.width - 20) wh.x = W + 30;
    const [wx, wy] = S.par(0.12);
    g.globalAlpha = 1 - d * 0.65;
    g.drawImage(wh.img, S.snap(wh.x) + wx, S.snap(wh.y + Math.sin(t * 0.3) * 2) + wy);
    g.globalAlpha = 1;
    S.blit(g, st.far);
    fog(d * 0.5);
    if (deepA > 0.02) {
      g.globalAlpha = deepA;
      S.blit(g, st.deep);
      st.smoke.step(dt);
      st.smoke.draw(g, 0.3);
      // bouches des cheminées : lueur orangée
      const [vx, vy] = S.par(0.3);
      g.globalAlpha = deepA * (0.6 + 0.3 * Math.sin(t * 4));
      for (const v of st.vents) g.drawImage(st.haloO, v[0] - 3 + vx, v[1] - 3 + vy);
      g.globalAlpha = 1;
    }

    // --- milieu : récif bleuté, raie, méduses, bancs
    S.blit(g, st.mid);
    const ray = st.ray;
    ray.x += ray.v * dt;
    if (ray.x > W + 40) { ray.x = -40; ray.v = 5 + Math.random() * 3; ray.y = H * (0.42 + Math.random() * 0.14); }
    const [mx, my] = S.par(0.45);
    g.drawImage(st.rayR[Math.floor(t * 2.2) % 4], S.snap(ray.x) + mx, S.snap(ray.y + Math.sin(t * 0.8) * 3) + my);
    if (deepA > 0.2) {
      const an = st.angler;
      an.x += dt * 1.6;
      if (an.x > W + 20) an.x = -24;
      g.globalAlpha = smooth01(0.45, 0.85, d);
      g.drawImage(an.img, S.snap(an.x) + mx, S.snap(an.y + Math.sin(t * 0.6) * 2) + my);
      g.globalAlpha = 1;
    }
    const jf = (j) => Math.floor(t * 3 + j.ph * 2) % 4;
    for (const j of st.jellies) {
      j.y -= j.v * dt * (jf(j) === 1 ? 2.2 : 0.6);
      if (j.y < -20) { j.y = H * 0.9; j.x = W * (0.1 + Math.random() * 0.8); }
      g.drawImage(st.jelly[jf(j)], S.snap(j.x + Math.sin(t * 0.5 + j.ph) * 3) + mx, S.snap(j.y) + my);
    }
    const fr = Math.floor(t * 6) % 2;
    for (const s of st.schools) {
      s.x += s.vx * dt;
      if (s.vx > 0 && s.x > W + 50) s.x = -50;
      if (s.vx < 0 && s.x < -50) s.x = W + 50;
      const set = s.vx > 0 ? st.fishKinds[s.kind].R : st.fishKinds[s.kind].L;
      for (const f of s.fish) {
        g.drawImage(set[(fr + (f.ph > 3 ? 1 : 0)) % 2], S.snap(s.x + f.dx + Math.sin(t * 1.7 + f.ph) * 2) + mx, S.snap(s.y + f.dy + Math.sin(t * 1.3 + f.ph) * 1.5) + my);
      }
    }
    fog(d * 0.4);

    // --- proche : récif coloré, bulles, kelp, rochers
    S.blit(g, st.reef);
    st.bubbles.step(dt);
    for (const p of st.bubbles.list) {
      const [bx, by] = S.par(0.6);
      bubble(g, S.snap(p.x) + bx, S.snap(p.y) + by, p.s);
    }
    const [kx, ky] = S.par(0.85);
    for (const k of st.kelp) {
      const img = k.frames[Math.floor(t * k.speed * 0.25 * k.frames.length / 2 + k.off) % k.frames.length];
      g.drawImage(img, k.x - (img.width >> 1) + kx, k.base - img.height + ky);
    }
    S.blit(g, st.near);
    S.blit(g, st.fg);
    fog(d * 0.5);

    // --- le sous-marin (héros) : tangage, plongée, hélice, projecteur
    let dive = 0;
    if (st.dive > 0) {
      st.dive += dt / 2.6;
      if (st.dive >= 1) st.dive = 0;
      else dive = Math.sin(Math.PI * st.dive) * H * 0.09;
    }
    const pitch = Math.sin(t * 0.9);
    const tilt = pitch > 0.45 ? 2 : pitch < -0.45 ? 0 : 1;
    const sub = st.sub;
    const [sx, sy] = S.par(0.5);
    st.subX = S.snap(W * 0.5 - sub.w / 2 + Math.sin(t * 0.37) * W * 0.03);
    st.subY = S.snap(H * 0.36 - sub.h / 2 + Math.sin(t * 1.1) * 1.6 + dive);
    const X = st.subX + sx;
    const Y = st.subY + sy - 2;
    st.wake.step(dt);
    for (const p of st.wake.list) bubble(g, S.snap(p.x) + sx, S.snap(p.y) + sy, p.s);
    // faisceau du projecteur
    g.globalAlpha = 0.18 + d * 0.62;
    g.drawImage(st.beam.c, X + sub.lamp[0], Y + 2 + sub.lamp[1] - st.beam.oy + (tilt - 1));
    g.globalAlpha = 1;
    g.drawImage(st.subTilt[tilt], X, Y);
    if (d > 0.05) { g.globalAlpha = d * 0.4; g.drawImage(st.subDark[tilt], X, Y); g.globalAlpha = 1; }
    // hélice
    const pf = Math.floor(t * 14) % 3;
    const px0 = X + sub.prop[0];
    const py0 = Y + 2 + sub.prop[1];
    g.fillStyle = '#c8d8e0';
    if (pf === 0) g.fillRect(px0, py0 - 3, 1, 7);
    else if (pf === 1) { g.fillRect(px0, py0 - 2, 1, 2); g.fillRect(px0 - 1, py0 + 1, 1, 2); }
    else { g.fillRect(px0 - 1, py0 - 1, 1, 1); g.fillRect(px0, py0 + 1, 1, 1); }
    g.fillStyle = C.metalD;
    g.fillRect(px0, py0 - 1, 1, 1);
    // hublots allumés en profondeur, voyant du kiosque
    if (d > 0.3) {
      g.globalAlpha = smooth01(0.3, 0.8, d);
      for (const [hx, hy] of sub.ports) g.drawImage(st.haloY, X + hx - 4, Y + 2 + hy - 4 + Math.round((hx - sub.w / 2) * (tilt - 1) * 0.06));
      g.globalAlpha = 1;
    }
    const lamp = st.alarm > 0 ? (Math.floor(t * 6) % 2 ? C.red : '#5a1010') : Math.floor(t * 1.5) % 3 === 0 ? C.glowG : '#2a5a2a';
    g.fillStyle = lamp;
    g.fillRect(X + sub.top[0], Y + 2 + sub.top[1] - 1, 2, 1);
    if (st.alarm > 0) {
      st.alarm -= dt;
      if (Math.floor(t * 6) % 2) {
        g.globalAlpha = 0.5;
        g.drawImage(makeRedHalo(st), X + sub.top[0] - 6, Y + sub.top[1] - 6);
        g.globalAlpha = 1;
      }
    }

    // --- lumières des profondeurs : méduses, leurre, plancton
    if (d > 0.3) {
      const k = smooth01(0.3, 0.85, d);
      g.globalAlpha = k;
      for (const j of st.jellies) {
        const x = S.snap(j.x + Math.sin(t * 0.5 + j.ph) * 3) + mx;
        const y = S.snap(j.y) + my;
        g.drawImage(st.halo, x - 4, y - 6);
        g.drawImage(st.jellyGlow[jf(j)], x, y);
      }
      if (deepA > 0.2) {
        const an = st.angler;
        const lx = S.snap(an.x) + mx + 3;
        const ly = S.snap(an.y + Math.sin(t * 0.6) * 2) + my + 1;
        g.globalAlpha = smooth01(0.45, 0.85, d) * (0.7 + 0.3 * Math.sin(t * 3));
        g.drawImage(st.haloG, lx - 5, ly - 5);
        g.fillStyle = '#e8ffc0';
        g.fillRect(lx, ly, 1, 1);
      }
      g.globalAlpha = 1;
    }
    st.plankton.step(dt);
    const glowing = d > 0.4;
    const PC = [C.glow, C.glowG, C.glowV];
    const [ppx, ppy] = S.par(0.7);
    for (const p of st.plankton.list) {
      const on = Math.sin(t * 2.5 + p.ph);
      if (on < -0.4) continue;
      g.fillStyle = glowing ? PC[p.k] : on > 0.6 ? '#ffffff' : '#cfefff';
      g.fillRect(S.snap(p.x) + ppx, S.snap(p.y) + ppy, 1, 1);
    }

    // --- grosses bulles (plongée, alerte, victoire)
    for (let i = st.big.length - 1; i >= 0; i--) {
      const b = st.big[i];
      b.y += b.vy * dt;
      b.x += Math.sin(t * 4 + b.ph) * dt * 8;
      if (b.y < -8) { st.big.splice(i, 1); continue; }
      bubble(g, Math.round(b.x), Math.round(b.y), b.r);
    }
    for (let i = st.burstFish.length - 1; i >= 0; i--) {
      const f = st.burstFish[i];
      f.x += f.vx * dt;
      if (f.x < -80 || f.x > W + 80) { st.burstFish.splice(i, 1); continue; }
      const set = f.vx > 0 ? st.fishKinds[f.kind].R : st.fishKinds[f.kind].L;
      g.drawImage(set[(fr + (f.ph > 3 ? 1 : 0)) % 2], Math.round(f.x), Math.round(f.y + Math.sin(t * 5 + f.ph) * 2));
    }

    // --- sonar
    const scx = X + (sub.w >> 1);
    const scy = Y + (sub.h >> 1);
    for (let i = st.rings.length - 1; i >= 0; i--) {
      const q = st.rings[i];
      q.r += dt * 70;
      if (q.r >= q.max) { st.rings.splice(i, 1); continue; }
      if (q.r < 2) continue;
      const k = 1 - q.r / q.max;
      g.globalAlpha = Math.min(1, k * 1.4);
      S.shift(g, scx, scy, () => {
        P.ring(g, 0, 0, q.r, C.sonar);
        if (q.r > 6) P.ring(g, 0, 0, q.r - 3, '#2a8a6a');
      });
      g.globalAlpha = 1;
    }

    // --- voiles d'événement
    if (st.flash > 0) {
      g.globalAlpha = st.flash * 0.5;
      g.fillStyle = '#c0202a';
      g.fillRect(0, 0, W, H);
      g.globalAlpha = 1;
      st.flash = Math.max(0, st.flash - dt * 0.8);
    }
    if (st.gold > 0) {
      g.globalAlpha = st.gold * 0.35;
      g.fillStyle = '#fff0a0';
      g.fillRect(0, 0, W, H);
      g.globalAlpha = 1;
      st.gold = Math.max(0, st.gold - dt * 0.5);
    }
  },
};

// halo rouge du voyant d'alerte (créé une fois)
function makeRedHalo(st) {
  if (!st.redHalo) st.redHalo = makeGlow(6, '#ff3a3a', 0.8);
  return st.redHalo;
}
