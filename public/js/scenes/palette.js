/* Décor de PALETTE : l'atelier d'un fresquiste, en plein jour, dans une cour méditerranéenne.
   Ciel d'azur, soleil, petits nuages, mer au loin et village aux toits de tuiles ; au centre, le grand mur
   enduit où une mosaïque avance tesselle par tesselle (sur l'esquisse à la sinopia), derrière un échafaudage
   où travaille le peintre. Dans la cour : pots de pigments, carreaux empilés, échelle, chat qui dort,
   oranger en pot, linge qui sèche, pigeons sur le chaperon, poussière dans les rayons, ombres de la treille.
   Paramètre : progress (0..1) — la fresque du mur avance avec la partie.
   Événements : line { color } (éclaboussure), fresco (confettis de pigments), break (un carreau se brise,
   le chat sursaute), brush (le pinceau brille), round (les pigeons s'envolent), over, win (fête des pigments). */
import * as P from '../pix.js';

const INK = '#2e1c14';
const SKY = [[0, '#2a6cb4'], [0.28, '#3c88cf'], [0.6, '#76bae6'], [0.84, '#b4ddf0'], [1, '#e8f2e2']];
const PIG = ['#c8402e', '#f0b82a', '#3f8f45', '#2a64b8', '#7a44a6'];
const PIG_L = ['#e8704e', '#ffe07a', '#6fbf5a', '#5a94e0', '#a878d0'];
const PIG_D = ['#8a2418', '#b07a12', '#1f5a2a', '#163a7a', '#4a2470'];
const PL = { base: '#f3e3c3', dk: '#e4cc9f', lt: '#fbf1dc', sh: '#c9a87a', grid: '#ead6b0' };
const SINOPIA = '#c0704a';
const GROUT = '#8a7462';
const WOOD = ['#4e301a', '#7a4e2a', '#a8723f', '#d29c60'];
const LEAF = ['#1f4a2a', '#2f6b34', '#4f9440', '#8cc452'];
const ROOF = ['#8e3c22', '#b8583a', '#d9845a'];
const HOUSES = ['#f6e6c4', '#f0d0a0', '#f4d8cc', '#e8dcae', '#fbeee0'];
const SEA = ['#1d5c96', '#2a78b4', '#4b9fd2', '#d4f0fa'];
const COTTO = ['#b45a34', '#c46a40', '#d07a4c', '#e0c09a'];
const BOUG = ['#a01e5c', '#d23c84', '#f07cb4'];
const ORANGE = ['#d86a12', '#f39a2a', '#ffd080'];
const PARTY = [...PIG, ...PIG_L, '#fff6e0'];

// couleurs de la mosaïque du mur
const M = {
  sky1: '#4f8fd2', sky2: '#76b0e4', sky3: '#a8d0ee', sun: '#ffd860', sunC: '#fff3c4', sunO: '#f08a2a',
  ray: '#f0b82a', sea1: '#2a64b8', sea2: '#1d4a8e', sea3: '#163a7a', foam: '#e4f0ff', isl: '#3f8f45',
  isl2: '#6fbf5a', house: '#fbeee0', roof: '#c8402e', sail: '#c8402e', sail2: '#fbe6cc', hull: '#5e3a1e',
  bird: '#2e1c14', cream: '#f6e6c4',
};

// ---------------------------------------------------------------------------
// Sprites
// ---------------------------------------------------------------------------
const PAINTER_C = { r: '#c8402e', h: '#5a3a22', s: '#e8b088', w: '#f4f0e4', p: '#2a64b8', q: '#f0b82a', b: '#3a5a8a', k: '#3a2418' };
const PAINTER = [
  '...rr....', '..rrrrr..', '.rrrrrrr.', '..hhhhh..', '..hhhhh..', '...sss...', '.wwwwwww.', 'wwwwwwwww',
  'wwpwwwwww', '.wwwwwqw.', '.wwwwwww.', '..bbbbb..', '..bb.bb..', '..bb.bb..', '.kkk.kkk.',
];
const PAINTER_S = ['.rr..', 'rrrr.', '.hhh.', 'wwwww', '.wpw.', '.www.', '.b.b.', 'kk.kk'];
const CAT_SLEEP = [
  '..o.o.......',
  '.ooooo.OoOo.',
  '.oeoeooooooO',
  'oonooooOoooo',
  '.wwoooooOooo',
  'OoooooooooOo',
  '.oOOooooooo.',
];
const CAT_SLEEP_B = [
  '............',
  '..o.o..OoOo.',
  '.oooooooooOo',
  '.oeoeooOoooo',
  'oonoooooOooo',
  '.wwoooooooOo',
  'OoOOooooooo.',
];
const CAT_UP = ['o...o..', 'oo.oo..', 'ooooo..', 'okoko..', '.ono..o', '.ooo..o', 'ooOoo.o', 'oooOooo', 'ww.ww..'];
const CAT_C = { o: '#e8903a', O: '#b8601e', w: '#fff4e0', e: '#5a3018', k: '#2e1c14', n: '#e87a8a' };
const PIGEON = ['.dd.', 'ggww', '.gg.'];
const FLY = [['d...d', '.d.d.', '..g..'], ['.....', 'dd.dd', '..g..'], ['..g..', '.d.d.', 'd...d']];
const BIRD_C = { g: '#7c8290', d: '#4a4e5a', w: '#eef0f4' };
const GULL = [['w...w', '.w.w.'], ['.....', 'wwdww']];
const BOAT = ['...m...', '..sm...', '.ssmw..', 'sssmww.', 'hhhhhhh', '.hhhhh.'];
const BOAT_C = { m: '#5e3a1e', s: '#c8402e', w: '#fbe6cc', h: '#6a4224' };

const sprite = (rows, cols, line = INK) => P.outline(P.spr(rows, cols), line);

// ---------------------------------------------------------------------------
// La mosaïque : chaque tesselle a une couleur et un « motif » (pour l'esquisse des contours)
// ---------------------------------------------------------------------------
function mural(i, j, cols, rows) {
  if (i === 0 || j === 0 || i === cols - 1 || j === rows - 1) return [PIG[(i + j) % 5], 'border' + ((i + j) % 5)];
  if (i === 1 || j === 1 || i === cols - 2 || j === rows - 2) return [M.cream, 'cream'];
  const u = (i - 1.5) / (cols - 4);
  const v = (j - 1.5) / (rows - 4);
  const asp = (cols - 4) / (rows - 4);
  const h = P.hash(i, j, 11);
  // le soleil et ses rayons
  const dx = (u - 0.22) * asp;
  const dy = v - 0.34;
  const d = Math.hypot(dx, dy);
  const R = 0.2;
  if (d < R * 0.42) return [M.sunC, 'sun'];
  if (d < R * 0.72) return [M.sun, 'sun'];
  if (d < R * 0.9) return [M.sunO, 'sun'];
  const seaY = 0.66 + 0.025 * Math.sin(u * 17);
  if (v < seaY && d < R * 1.55 && d > R * 1.04 && Math.cos(Math.atan2(dy, dx) * 8) > 0.55) return [M.ray, 'ray'];
  // des oiseaux
  for (const [bx, by] of [[0.55, 0.16], [0.63, 0.24]]) {
    const ox = Math.round((u - bx) * (cols - 4));
    const oy = Math.round((v - by) * (rows - 4));
    if ((oy === 0 && Math.abs(ox) === 1) || (oy === 1 && ox === 0)) return [M.bird, 'bird'];
  }
  // la barque
  const bu = 0.72;
  if (v > seaY - 0.07 && v < seaY + 0.03 && Math.abs(u - bu) < 0.11 - (v - (seaY - 0.07)) * 0.6) return [M.hull, 'hull'];
  if (v > 0.26 && v < seaY - 0.07) {
    const k = (v - 0.26) / (seaY - 0.33);
    if (u >= bu && u < bu + 0.012 + 0.0001) return [M.hull, 'mast'];
    if (u < bu && u > bu - 0.11 * k) return [M.sail, 'sail'];
    if (u > bu && u < bu + 0.07 * k) return [M.sail2, 'sail2'];
  }
  // l'île et sa maison
  const isl = seaY - 0.15 * Math.max(0, Math.sin(Math.PI * (u - 0.3) / 0.34));
  if (u > 0.3 && u < 0.64 && v > isl && v <= seaY) {
    const hu = (u - 0.42) * (cols - 4);
    const hv = (v - (seaY - 0.12)) * (rows - 4);
    if (hu >= 0 && hu < 3 && hv >= 0 && hv < 2) return [M.house, 'house'];
    if (hu >= 0 && hu < 3 && hv >= -1 && hv < 0) return [M.roof, 'roof'];
    return [h < 0.3 ? M.isl2 : M.isl, 'isl'];
  }
  // la mer, ses vagues
  if (v > seaY) {
    const w = Math.sin(u * 30 + v * 9) + Math.sin(u * 11 - v * 20) * 0.6;
    if (v - seaY < 0.05 && w > 0.4) return [M.foam, 'foam'];
    if (w > 1.05) return [M.foam, 'foam'];
    return [v > 0.88 ? M.sea3 : w > 0.2 ? M.sea1 : M.sea2, 'sea'];
  }
  // le ciel, tramé
  const t = v * 2.2 + (h - 0.5) * 0.5;
  return [t < 0.45 ? M.sky1 : t < 1.0 ? M.sky2 : M.sky3, 'sky'];
}

// ---------------------------------------------------------------------------
// Éléments dessinés à l'initialisation
// ---------------------------------------------------------------------------
function house(g, x, base, w, h, rr) {
  const wall = rr.pick(HOUSES);
  P.rect(g, x, base - h, w, h, wall);
  P.rect(g, x + w - Math.max(1, Math.round(w * 0.25)), base - h, Math.max(1, Math.round(w * 0.25)), h, P.shade(wall, -0.12));
  // toit de tuiles canal : une ligne claire, une sombre
  const rh = Math.max(1, Math.round(h * 0.22));
  P.rect(g, x - 1, base - h - rh, w + 2, rh, ROOF[1]);
  P.rect(g, x - 1, base - h - rh, w + 2, 1, ROOF[2]);
  for (let k = x; k < x + w + 1; k += 2) P.px(g, k, base - h - 1, ROOF[0]);
  // fenêtres à volets
  for (let wy = base - h + 2; wy < base - 2; wy += 4) {
    for (let wx = x + 1; wx < x + w - 2; wx += 4) {
      if (rr() < 0.55) {
        P.px(g, wx, wy, rr.chance(0.5) ? '#3f8f45' : '#2a64b8');
        P.px(g, wx + 1, wy, '#3a2418');
      }
    }
  }
}

function campanile(g, x, base, w, h) {
  P.rect(g, x, base - h, w, h, '#f2dcb0');
  P.rect(g, x + w - 2, base - h, 2, h, '#dcc090');
  P.rect(g, x, base - h, 1, h, '#fff4dc');
  // baie des cloches
  const by = base - h + 3;
  P.rect(g, x + 1, by, w - 2, Math.max(3, Math.round(w * 0.6)), '#3a2418');
  P.rect(g, x + Math.floor(w / 2) - 1, by + 1, 2, 2, '#d0a040');
  // toit pyramidal
  P.poly(g, [[x - 1, base - h], [x + w, base - h], [x + w / 2 - 0.5, base - h - Math.round(w * 0.9)]], ROOF[1]);
  P.line(g, x - 1, base - h, x + Math.round(w / 2) - 1, base - h - Math.round(w * 0.9), ROOF[2]);
  P.rect(g, x - 1, base - h, w + 2, 1, ROOF[0]);
  P.px(g, x + Math.round(w / 2) - 1, base - h - Math.round(w * 0.9) - 1, '#d0a040');
}

function orangeTree(g, cx, base, R, big) {
  const rr = P.rng(91);
  // jarre de terre cuite
  const pw = Math.max(5, Math.round(R * 0.7));
  const ph = Math.max(4, Math.round(R * 0.55));
  const px0 = cx - Math.round(pw / 2);
  P.poly(g, [[px0, base - ph], [px0 + pw, base - ph], [px0 + pw - 2, base], [px0 + 2, base]], COTTO[1]);
  P.rect(g, px0 - 1, base - ph - 2, pw + 2, 2, COTTO[2]);
  P.rect(g, px0 - 1, base - ph - 2, pw + 2, 1, '#f0b088');
  P.rect(g, px0 + pw - 3, base - ph, 2, ph - 1, COTTO[0]);
  P.rect(g, px0 + 2, base - ph + Math.round(ph * 0.4), pw - 4, 1, '#2a64b8'); // un filet bleu peint
  // tronc
  const top = base - ph - 2 - Math.round(R * 0.9);
  P.rect(g, cx - 1, top, big ? 3 : 2, base - ph - top, WOOD[1]);
  P.px(g, cx - 1, top + 2, WOOD[2]);
  // feuillage : plusieurs boules ombrées
  const cy = top - Math.round(R * 0.55);
  const blobs = [[0, 0, 1], [-0.55, 0.2, 0.7], [0.55, 0.22, 0.7], [-0.25, -0.45, 0.65], [0.3, -0.4, 0.62]];
  for (const [bx, by, br] of blobs) P.ball(g, cx + bx * R, cy + by * R, Math.max(2, Math.round(R * br * 0.62)), LEAF, { lx: -0.6, ly: -0.7 });
  // feuilles en dentelle sur le pourtour et dans la masse
  for (let i = 0; i < R * R * 0.5; i++) {
    const a = rr() * 6.283;
    const d = rr() * R * 0.95;
    P.px(g, cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.85, rr.pick(LEAF));
  }
  // oranges
  const n = Math.max(4, Math.round(R * 0.7));
  for (let i = 0; i < n; i++) {
    const a = rr() * 6.283;
    const d = rr.range(0.2, 0.8) * R;
    const ox = Math.round(cx + Math.cos(a) * d);
    const oy = Math.round(cy + Math.sin(a) * d * 0.8);
    if (big) { P.rect(g, ox, oy, 2, 2, ORANGE[1]); P.px(g, ox, oy, ORANGE[2]); P.px(g, ox + 1, oy + 1, ORANGE[0]); } else P.px(g, ox, oy, ORANGE[1]);
  }
  return { cx, cy, R };
}

// tissu qui sèche : rectangle détouré, une colonne = une tranche qui ondule
function cloth(w, h, kind) {
  const [c, g] = P.mk(w, h);
  if (kind === 0) { // drap blanc
    P.rect(g, 0, 0, w, h, '#fbf6ea');
    P.rect(g, 0, h - 1, w, 1, '#d8ccb4');
    P.rect(g, w - 1, 0, 1, h, '#e4dac4');
  } else if (kind === 1) { // torchon rayé bleu
    P.rect(g, 0, 0, w, h, '#eef2f8');
    for (let y = 1; y < h; y += 3) P.rect(g, 0, y, w, 1, '#2a64b8');
  } else { // étoffe rouge à motif
    P.rect(g, 0, 0, w, h, '#c8402e');
    for (let y = 1; y < h; y += 2) for (let x = (y >> 1) % 2; x < w; x += 2) P.px(g, x, y, '#e8704e');
    P.rect(g, 0, h - 1, w, 1, '#f0b82a');
  }
  P.rect(g, 0, 0, w, 1, '#3a2418'); // pli de la corde
  return c;
}

// ---------------------------------------------------------------------------
export default {
  focus: [0.5, 0.36],

  init(S) {
    const { W, H } = S;
    const r = S.rand;
    const big = H >= 200;
    const hz = Math.round(H * 0.4); // horizon marin
    const gy = Math.round(H * 0.66); // sol de la cour
    const WD = 0.42; // profondeur du grand mur
    const wallW = Math.round(Math.min(W * 0.8, Math.max(W * 0.5, H * 0.75)));
    const wx0 = Math.round(W / 2 - wallW / 2);
    const wx1 = wx0 + wallW;
    const wy0 = Math.round(H * 0.15);
    const capH = big ? 4 : 3;
    const cp = big ? 4 : 3; // pas d'une tesselle (joint compris)
    const mx = Math.max(3, Math.round(wallW * 0.06));
    const fy0 = wy0 + capH + Math.max(3, Math.round(H * 0.025));
    const cols = Math.max(8, Math.floor((wallW - 2 * mx) / cp));
    const rows = Math.max(6, Math.floor(((gy - fy0) * 0.72) / cp));
    const fw = cols * cp + 1;
    const fh = rows * cp + 1;
    const fx = wx0 + Math.round((wallW - fw) / 2);
    const fy = fy0;
    const st = {
      big, hz, gy, WD, wx0, wx1, wy0, fx, fy, fw, fh, cols, rows, cp,
      shown: 0, glints: [], splats: [], birds: [], cheer: 0, glow: 0, party: 0, startle: 0, fall: null,
      pigeonsAway: 0, swallowT: 3,
    };

    // ----- ciel, soleil
    st.sky = S.layer(0, (g, b) => {
      P.vgrad(g, b.x0, b.y0, b.w, hz - b.y0 + 2, SKY);
      const sx = Math.round(W * 0.86);
      const sy = Math.round(H * 0.1);
      const sr = Math.max(4, Math.round(H * 0.04));
      st.sun = { x: sx, y: sy, r: sr };
      P.veil(g, sx - sr * 3, sy - sr * 3, sr * 6, sr * 6, '#fff6d8', (x, y) => {
        const d = Math.hypot(x - sx, y - sy) / (sr * 3);
        return d < 1 ? (1 - d) * (1 - d) * 0.6 : 0;
      });
      P.disc(g, sx, sy, sr + 2, '#d4ecf6');
      P.disc(g, sx, sy, sr + 1, '#ffe9a0');
      P.disc(g, sx, sy, sr, '#fff8e0');
      P.disc(g, sx - 1, sy - 1, Math.max(1, sr - 2), '#ffffff');
    });
    const clouds = (seed, n, cols2, hh) => S.strip(Math.max(240, W), hh, (g, w, h) => {
      const rr = P.rng(seed);
      for (let i = 0; i < n; i++) {
        const cw = rr.int(big ? 22 : 12, big ? 50 : 26);
        const ch = rr.int(big ? 6 : 4, big ? 10 : 6);
        P.cloud(g, rr.int(cw, w - cw), h - ch / 2 - 3, cw, ch, cols2, seed + i);
      }
    });
    st.cloudsA = clouds(17, 3, ['#cfe3f2', '#f2f8fb', '#ffffff'], Math.max(14, Math.round(H * 0.1)));
    st.cloudsB = clouds(29, 4, ['#a8cfe9', '#d4e9f5', '#f4fafc'], Math.max(12, Math.round(H * 0.08)));

    // ----- cap lointain et mer
    st.far = S.layer(0.06, (g, b) => {
      P.ridge(g, { x0: b.x0, x1: Math.round(W * 0.42), base: hz + 1, amp: H * 0.05, seed: 3, freq: 0.035, bottom: hz + 2, color: '#9dbdd4', light: '#bdd6e6' });
      P.ridge(g, { x0: Math.round(W * 0.7), x1: b.x1, base: hz + 1, amp: H * 0.025, seed: 8, freq: 0.05, bottom: hz + 2, color: '#a9c6da', light: '#c6dcea' });
    });
    st.sea = S.layer(0.1, (g, b) => {
      P.vgrad(g, b.x0, hz, b.w, b.y1 - hz, [[0, SEA[2]], [0.25, SEA[1]], [1, SEA[0]]]);
      P.rect(g, b.x0, hz, b.w, 1, '#cfe8f4');
      const rr = P.rng(5);
      for (let i = 0; i < W * 0.6; i++) P.rect(g, rr.int(b.x0, b.x1), rr.int(hz + 2, Math.round(H * 0.56)), rr.int(1, 3), 1, rr.chance(0.5) ? SEA[2] : SEA[0]);
    });
    st.seaGlints = Array.from({ length: Math.max(6, Math.round(W / 14)) }, () => ({ x: r.int(0, W), y: r.int(hz + 1, Math.round(H * 0.5)), f: r.range(1, 3), ph: r.range(0, 6) }));
    st.boat = { img: sprite(BOAT, BOAT_C, '#1d4a8e'), x: r.range(0, W), y: hz + Math.max(2, Math.round(H * 0.02)) };

    // ----- le village étagé, le campanile
    const townBase = Math.round(H * 0.6);
    st.town = S.layer(0.2, (g, b) => {
      const rr = P.rng(23);
      const hill = (x) => townBase - Math.round(H * 0.06 * (0.5 + 0.5 * Math.sin(x * 0.018 + 1.3)));
      for (let pass = 0; pass < 2; pass++) {
        let x = b.x0 - rr.int(0, 6);
        while (x < b.x1) {
          const w = rr.int(big ? 7 : 4, big ? 15 : 8);
          const h = rr.int(big ? 6 : 3, big ? 13 : 7);
          const base = hill(x) + pass * Math.round(H * 0.035);
          if (pass === 0 || rr() < 0.8) house(g, x, base, w, h, rr);
          x += w + rr.int(0, 2);
        }
      }
      // cyprès
      for (let i = 0; i < W / 40; i++) {
        const cx = rr.int(b.x0, b.x1);
        const ch = rr.int(big ? 10 : 6, big ? 18 : 10);
        const base = hill(cx) + 2;
        P.poly(g, [[cx, base - ch], [cx + 2, base - ch * 0.3], [cx + 1, base], [cx - 1, base], [cx - 2, base - ch * 0.3]], LEAF[0]);
        P.px(g, cx - 1, base - Math.round(ch * 0.6), LEAF[1]);
      }
      P.rect(g, b.x0, townBase + Math.round(H * 0.035), b.w, b.y1, '#e8d0a4');
      // le campanile, du côté le plus large
      const right = W - wx1 >= wx0;
      const cw = big ? 7 : 4;
      const tx = right ? Math.round(wx1 + (W - wx1) * 0.55) : Math.round(wx0 * 0.4);
      const th = Math.round(H * (big ? 0.2 : 0.16));
      campanile(g, tx, hill(tx) + 2, cw, th);
      st.bell = { x: tx + Math.floor(cw / 2) - 1, y: hill(tx) + 2 - th + 4 };
    });

    // ----- le muret de la cour, géraniums
    const pY = Math.round(H * 0.585);
    st.parapet = S.layer(0.32, (g, b) => {
      P.rect(g, b.x0, pY, b.w, b.y1 - pY, '#f2e0bc');
      P.rect(g, b.x0, pY, b.w, 2, '#fbf1dc');
      P.rect(g, b.x0, pY + 2, b.w, 1, '#d8bc8c');
      const rr = P.rng(41);
      for (let x = b.x0 + rr.int(4, 12); x < b.x1; x += rr.int(big ? 18 : 12, big ? 34 : 22)) {
        if (x > wx0 - 6 && x < wx1 + 2) continue;
        P.rect(g, x, pY - 3, 4, 3, COTTO[1]);
        P.rect(g, x, pY - 3, 4, 1, COTTO[2]);
        for (let k = 0; k < 7; k++) P.px(g, x + rr.int(-1, 4), pY - 4 - rr.int(0, 2), k < 3 ? LEAF[2] : rr.chance(0.5) ? '#e03a3a' : '#ff6a5a');
      }
    });

    // ----- le grand mur enduit
    st.wall = S.layer(WD, (g) => {
      const top = wy0;
      P.rect(g, wx0, top, wallW, gy + 6 - top, PL.base);
      // enduit irrégulier
      P.paint(g, wx0, top, wallW, gy + 6 - top, (x, y) => {
        const n = P.fbm2(x * 0.09, y * 0.09, 4);
        if (n < 0.4 && P.bayer(x, y) < (0.4 - n) * 3) return PL.dk;
        if (n > 0.62 && P.bayer(x, y) < (n - 0.62) * 3) return PL.lt;
        return null;
      });
      P.rect(g, wx1 - 2, top, 2, gy + 6 - top, PL.sh);
      P.rect(g, wx0, top, 1, gy + 6 - top, PL.lt);
      // un pan d'enduit tombé : briques
      const bx = wx1 - Math.round(wallW * 0.16);
      const by = gy - Math.round((gy - top) * 0.2);
      for (let k = 0; k < 3; k++) {
        for (let q = 0; q < 2 + k; q++) {
          const xx = bx + q * 4 - k * 2;
          const yy = by + k * 2;
          if (xx + 3 > wx1 - 2) continue;
          P.rect(g, xx, yy, 3, 1, '#c4704a');
          P.px(g, xx + 3, yy, '#b8a080');
        }
      }
      // chaperon de tuiles
      P.rect(g, wx0 - 2, top - 1, wallW + 4, capH, ROOF[1]);
      for (let x = wx0 - 2; x < wx1 + 2; x += 3) {
        P.rect(g, x, top - 1, 2, 1, ROOF[2]);
        P.px(g, x + 2, top - 1 + capH - 1, ROOF[0]);
      }
      P.rect(g, wx0 - 2, top - 1 + capH, wallW + 4, 1, '#9a6a4a');
      P.rect(g, wx0, top + capH, wallW, 1, PL.sh);
      // filet ocre autour de la fresque
      P.box(g, fx - 2, fy - 2, fw + 4, fh + 4, '#d89a50');
      P.box(g, fx - 1, fy - 1, fw + 2, fh + 2, '#f8ead0');
      // soubassement
      const sb = Math.round(gy - (gy - top) * 0.1);
      P.rect(g, wx0, sb, wallW, gy + 6 - sb, '#dcc49a');
      P.rect(g, wx0, sb, wallW, 1, '#c4a070');
      // ombre de la treille sur le haut du mur
      P.veil(g, wx0, top + capH, wallW, 3, PL.sh, 0.4);
    });

    // ----- la fresque : esquisse (sinopia) et mosaïque achevée, puis l'état courant
    const total = cols * rows;
    const colors = new Array(total);
    const feats = new Array(total);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) [colors[j * cols + i], feats[j * cols + i]] = mural(i, j, cols, rows);
    st.colors = colors;
    const [done, dg] = P.mk(fw, fh);
    P.rect(dg, 0, 0, fw, fh, GROUT);
    const [sketch, sg] = P.mk(fw, fh);
    P.rect(sg, 0, 0, fw, fh, PL.base);
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const k = j * cols + i;
        const x = i * cp + 1;
        const y = j * cp + 1;
        const c = P.shade(colors[k], (P.hash(i, j, 5) - 0.5) * 0.14);
        P.rect(dg, x, y, cp - 1, cp - 1, c);
        if (cp >= 4) { P.px(dg, x, y, P.shade(c, 0.25)); P.px(dg, x + cp - 2, y + cp - 2, P.shade(c, -0.18)); }
        // esquisse à la sinopia : seuls les contours des formes sont tracés, au trait d'ocre rouge
        const fk = feats[k] === 'foam' ? 'sea' : feats[k];
        const fr = i + 1 < cols ? (feats[k + 1] === 'foam' ? 'sea' : feats[k + 1]) : fk;
        const fb = j + 1 < rows ? (feats[k + cols] === 'foam' ? 'sea' : feats[k + cols]) : fk;
        if (fk.startsWith('border')) {
          if ((i + j) % 2 === 0) P.rect(sg, x, y, cp - 1, cp - 1, P.mix(colors[k], PL.base, 0.72));
        } else {
          if (fr !== fk && !fr.startsWith('border')) P.rect(sg, x + cp - 1, y - 1, 1, cp + 1, SINOPIA);
          if (fb !== fk && !fb.startsWith('border')) P.rect(sg, x - 1, y + cp - 1, cp + 1, 1, SINOPIA);
          if (fk === 'sun' && (i + j) % 3 === 0) P.px(sg, x + 1, y + 1, '#e0a080'); // hachures légères
        }
      }
    }
    st.done = done;
    st.sketch = sketch;
    const [mos, mg] = P.mk(fw, fh);
    mg.drawImage(sketch, 0, 0);
    st.mos = mos;
    st.mg = mg;
    // ordre de peinture : de haut en bas, par « journées » (giornate) de quelques tesselles
    const key = (k) => {
      const i = k % cols;
      const j = (k / cols) | 0;
      return (j / rows) * 0.78 + P.hash(i >> 2, j >> 2, 7) * 0.26 + P.hash(i, j, 3) * 0.03;
    };
    st.order = Array.from({ length: total }, (_, k) => k).sort((a, b) => key(a) - key(b));
    st.total = total;

    // ----- échafaudage (devant la fresque, même plan que le mur), échelle
    const levels = big ? [fy + Math.round(fh * 0.34), fy + Math.round(fh * 0.68), fy + fh + 1] : [fy + Math.round(fh * 0.52), fy + fh + 1];
    st.levels = levels;
    st.scaffold = S.layer(WD, (g) => {
      const poles = [fx - 3, fx + fw + 2];
      if (big) poles.push(fx + Math.round(fw / 2));
      for (const x of poles) {
        P.rect(g, x, levels[0] - 6, big ? 2 : 1, gy + 4 - levels[0] + 6, WOOD[2]);
        P.rect(g, x + (big ? 1 : 0), levels[0] - 6, 1, gy + 4 - levels[0] + 6, WOOD[1]);
      }
      for (const L of levels) {
        P.rect(g, fx - 6, L, fw + 12, big ? 2 : 1, WOOD[3]);
        P.rect(g, fx - 6, L + (big ? 2 : 1), fw + 12, 1, WOOD[0]);
      }
      // croisillons sous la fresque
      const lb = levels[levels.length - 1] + 2;
      if (gy - lb > 4) {
        P.line(g, poles[0], lb, poles[1], gy + 2, WOOD[1]);
        P.line(g, poles[1], lb, poles[0], gy + 2, WOOD[1]);
      }
      // échelle appuyée contre l'échafaudage
      const lx = fx + Math.round(fw * 0.08);
      const ltop = levels[0] - 2;
      const lw = big ? 4 : 3;
      P.line(g, lx - 2, gy + 3, lx, ltop, WOOD[1]);
      P.line(g, lx + lw - 1, gy + 3, lx + lw + 1, ltop, WOOD[1]);
      for (let y = ltop + 2; y < gy + 2; y += big ? 4 : 3) {
        const f = (y - ltop) / (gy + 3 - ltop);
        P.rect(g, Math.round(lx - 2 * f) + 1, y, lw - 1, 1, WOOD[3]);
      }
      // pots et chiffons sur les planches
      const rr = P.rng(61);
      for (const L of levels.slice(0, -1)) {
        for (let k = 0; k < (big ? 3 : 2); k++) {
          const x = fx + rr.int(4, fw - 8);
          const c = rr.int(0, 4);
          P.rect(g, x, L - 3, 3, 3, '#e8e0d0');
          P.rect(g, x, L - 3, 3, 1, PIG[c]);
          P.px(g, x + 2, L - 2, '#b8b0a0');
        }
      }
    });

    // ----- le sol de la cour : tomettes en perspective, accessoires
    st.stacks = [];
    st.ground = S.layer(0.62, (g, b) => {
      const top = gy - 1;
      P.paint(g, b.x0, top, b.w, b.y1 - top, (x, y) => {
        const z = Math.max(1, y - hz);
        const row = ((H * 5) / z) | 0;
        const fr = ((H * 5) / z) % 1;
        const u = ((x - W / 2) / z) * 7 + (row % 2) * 0.5;
        const col = Math.floor(u);
        if (fr < 0.1 * (z / 50) || u - col < 0.08) return COTTO[3];
        const t = P.hash(col, row, 9);
        return t < 0.33 ? COTTO[0] : t < 0.75 ? COTTO[1] : COTTO[2];
      });
      // ombre au pied du mur
      P.veil(g, wx0 - 2, gy - 1, wallW + 4, 3, '#8a4a2a', 0.5);
      const rr = P.rng(77);
      const s = big ? 1 : 0;
      // pots de pigments (bocaux de terre cuite, pigment en dôme)
      let x = wx0 + Math.round(wallW * 0.04);
      const jw = big ? 6 : 4;
      const jh = big ? 6 : 4;
      for (let k = 0; k < 5; k++) {
        const base = gy + 3 + (k % 2) * (1 + s);
        P.rect(g, x, base - jh, jw, jh, COTTO[1]);
        P.rect(g, x + jw - 1, base - jh, 1, jh, COTTO[0]);
        P.rect(g, x, base - jh, jw, 1, '#f0b088');
        P.rect(g, x + 1, base - jh - 1, jw - 2, 1, PIG[k]);
        if (big) { P.rect(g, x + 2, base - jh - 2, jw - 4, 1, PIG[k]); P.px(g, x + 2, base - jh - 2, PIG_L[k]); }
        P.px(g, x + 1, base - jh + Math.round(jh / 2), PIG[k]);
        x += jw + 1;
      }
      // grand pot à pinceaux de cuivre
      const bx = x + 2;
      const bh = big ? 8 : 5;
      P.rect(g, bx, gy + 3 - bh, big ? 5 : 3, bh, '#c8783a');
      P.rect(g, bx, gy + 3 - bh, 1, bh, '#f0b070');
      P.rect(g, bx + (big ? 4 : 2), gy + 3 - bh, 1, bh, '#8a4a22');
      for (let k = 0; k < 3; k++) {
        const hx = bx + 1 + k;
        P.line(g, hx, gy + 3 - bh, hx - 1 + k, gy + 3 - bh - (big ? 6 : 4), WOOD[2]);
        P.px(g, hx - 1 + k, gy + 3 - bh - (big ? 7 : 5), PIG[(k * 2) % 5]);
      }
      // seau d'enduit
      const sx = bx + (big ? 9 : 6);
      P.rect(g, sx, gy + 3 - (big ? 6 : 4), big ? 6 : 4, big ? 6 : 4, '#9aa4b0');
      P.rect(g, sx, gy + 3 - (big ? 6 : 4), big ? 6 : 4, 1, '#f8f4ea');
      P.rect(g, sx + (big ? 5 : 3), gy + 3 - (big ? 6 : 4), 1, big ? 6 : 4, '#6a7480');
      // carreaux empilés (tranches colorées)
      let tx = wx1 - Math.round(wallW * 0.26);
      const tw = big ? 8 : 5;
      for (let k = 0; k < 3; k++) {
        const n = rr.int(3, big ? 7 : 5);
        let y = gy + 3;
        let topC = 0;
        for (let q = 0; q < n; q++) {
          const c = rr.int(0, 4);
          topC = c;
          P.rect(g, tx, y - 1 - s, tw, 1 + s, PIG_D[c]);
          P.rect(g, tx, y - 1 - s, tw, 1, PIG[c]);
          y -= 1 + s;
        }
        P.rect(g, tx, y - 1, tw, 1, PIG_L[topC]);
        st.stacks.push({ x: tx, y: y - 1, w: tw, c: topC });
        tx += tw + 2;
      }
      // chiffon taché
      P.rect(g, tx + 1, gy + 2, big ? 6 : 4, 2, '#f4f0e4');
      P.px(g, tx + 2, gy + 2, PIG[0]);
      P.px(g, tx + 4, gy + 3, PIG[3]);
      // taches de peinture sur les tomettes
      for (let k = 0; k < W / 10; k++) {
        const px = rr.int(wx0 - 10, wx1 + 10);
        const py = rr.int(gy + 4, Math.min(H - 1, gy + Math.round(H * 0.18)));
        const c = rr.pick(PIG);
        P.px(g, px, py, c);
        if (rr() < 0.4) P.px(g, px + 1, py, c);
      }
    });
    st.cat = {
      sleep: [sprite(CAT_SLEEP, CAT_C), sprite(CAT_SLEEP_B, CAT_C)],
      up: sprite(CAT_UP, CAT_C),
      x: Math.round(wx0 + wallW * 0.56),
      y: gy + (big ? 7 : 5),
    };

    // ----- l'oranger (premier plan à gauche), le linge (à droite)
    const R = Math.max(7, Math.round(H * (big ? 0.11 : 0.12)));
    const treeX = Math.round(Math.min(W * 0.12, wx0 - R * 0.35));
    st.tree = S.layer(0.85, (g) => { st.treeAt = orangeTree(g, treeX, gy + Math.round(H * 0.05), R, big); });
    st.laundry = null;
    if (W - wx1 > (big ? 40 : 26)) {
      const ax = wx1 - 4;
      const ay = Math.round(H * 0.26);
      const bx = W + 6;
      const by = Math.round(H * 0.22);
      const items = [];
      let x = ax + 6;
      const kinds = [0, 2, 1, 0];
      for (let k = 0; x < W - 4 && k < kinds.length; k++) {
        const w = big ? r.int(12, 18) : r.int(7, 10);
        const h = big ? r.int(10, 16) : r.int(6, 9);
        items.push({ x, w, h, img: cloth(w, h, kinds[k]), ph: r.range(0, 6) });
        x += w + r.int(3, 7);
      }
      st.laundry = { ax, ay, bx, by, items, sag: big ? 4 : 2 };
      st.post = S.layer(0.85, (g) => {
        const px = Math.round(W - Math.max(6, W * 0.02));
        P.rect(g, px, by - 3, 2, gy + 20 - by, WOOD[1]);
        P.rect(g, px, by - 3, 1, gy + 20 - by, WOOD[2]);
      });
    }

    // ----- treille du premier plan : poutre, vigne, bougainvillée
    const beam = big ? 5 : 3;
    st.front = S.layer(1.2, (g, b) => {
      P.rect(g, b.x0, b.y0, b.w, -b.y0 + beam, WOOD[1]);
      P.rect(g, b.x0, beam - 1, b.w, 1, WOOD[0]);
      P.rect(g, b.x0, beam - 2, b.w, 1, WOOD[2]);
      const rr = P.rng(97);
      for (let x = b.x0; x < b.x1; x++) {
        const edge = Math.min(x - b.x0, b.x1 - x) / W;
        const lenMax = edge < 0.18 ? H * (0.13 - edge * 0.5) : H * 0.025;
        if (rr() < 0.55) {
          const len = Math.round(rr() * lenMax);
          for (let y = beam - 1; y < beam + len; y++) {
            if (rr() < 0.75) P.px(g, x + Math.round(Math.sin(y * 0.4 + x) * 0.6), y, rr.pick(LEAF));
          }
          if (edge < 0.16 && rr() < 0.3) {
            const fy2 = beam + rr.int(0, Math.max(1, len));
            P.px(g, x, fy2, rr.pick(BOUG));
            P.px(g, x + 1, fy2, BOUG[1]);
            P.px(g, x, fy2 + 1, BOUG[0]);
          }
        }
      }
    });

    // ----- lumière : rayons obliques et ombre mouvante de la treille
    st.beams = S.layer(0, (g, b) => {
      // trois rayons obliques, pleins : on les pose en voile translucide (pas de trame bruyante)
      g.fillStyle = '#fff4d0';
      const sx = Math.round(W * 0.86);
      const sy = Math.round(H * 0.1);
      for (const [a, w] of [[2.25, 0.05], [2.55, 0.035], [2.85, 0.045]]) {
        const L = Math.hypot(W, H) * 1.2;
        const ex = sx + Math.cos(a) * L;
        const ey = sy + Math.sin(a) * L;
        const nx = -Math.sin(a) * L * w;
        const ny = Math.cos(a) * L * w;
        P.poly(g, [[sx, sy], [ex - nx, ey - ny], [ex + nx, ey + ny]], '#fff4d0');
      }
    });
    st.dapple = S.layer(WD, (g) => {
      P.veil(g, wx0, wy0 + capH, wallW, Math.round((gy - wy0) * 0.5), '#b08a5a', (x, y) => {
        const n = P.fbm2(x * 0.12, y * 0.2, 13);
        const fade = 1 - (y - wy0) / ((gy - wy0) * 0.5);
        return n > 0.56 ? 0.75 * fade : 0;
      });
    });

    // ----- vivants
    st.painter = {
      img: big ? sprite(PAINTER, PAINTER_C) : sprite(PAINTER_S, PAINTER_C),
      x: fx + 4, y: levels[0], ph: 0,
    };
    st.pigeon = [sprite(PIGEON, BIRD_C), P.flip(sprite(PIGEON, BIRD_C))];
    st.fly = FLY.map((f) => P.spr(f, BIRD_C));
    st.gull = GULL.map((f) => P.spr(f, { w: '#ffffff', d: '#c8d4dc' }));
    st.perch = Array.from({ length: big ? 4 : 2 }, (_, k) => ({ x: wx0 + Math.round(wallW * (0.12 + k * (big ? 0.24 : 0.5) + r.range(0, 0.08))), f: k % 2 }));
    st.gulls = [{ x: r.range(0, W), y: H * 0.2, v: 4 }, { x: r.range(0, W), y: H * 0.27, v: -3 }];

    st.motes = S.emitter({
      max: Math.round(W / 6), rate: 5, warm: 6,
      spawn: (p) => { p.x = r.range(0, W); p.y = r.range(H * 0.1, H * 0.85); p.vx = r.range(-1.5, 1.5); p.vy = r.range(-1.2, 0.6); p.life = r.range(3, 8); p.ph = r.range(0, 6); p.c = r.chance(0.7) ? '#fff6d8' : '#ffe0a0'; },
      tick: (p, dt, S2) => { p.vx += Math.sin(S2.t * 0.7 + p.ph) * dt * 0.8; },
      draw: (g, p, x, y, S2) => { if (Math.sin(S2.t * 2 + p.ph) > -0.4) { g.fillStyle = p.c; g.fillRect(x, y, 1, 1); } },
    });
    st.zz = S.emitter({
      max: 4, rate: 0.35, warm: 4,
      spawn: (p) => { p.x = st.cat.x + 2; p.y = st.cat.y - 6; p.vx = 1.5; p.vy = -2.2; p.life = 3; p.c = '#ffffff'; },
      draw: (g, p, x, y) => {
        if (st.startle > 0) return;
        g.fillStyle = INK;
        g.fillRect(x, y, 3, 1); g.fillRect(x + 1, y + 1, 1, 1); g.fillRect(x, y + 2, 3, 1);
      },
    });
    st.drops = S.emitter({
      max: 160, rate: 0, spawn: () => {},
      tick: (p, dt) => { p.vy += 60 * dt; },
      draw: (g, p, x, y) => { g.fillStyle = p.c; g.fillRect(x, y, p.s, p.s); },
    });
    st.conf = S.emitter({
      max: 260, rate: 0, spawn: () => {},
      tick: (p, dt, S2) => { p.vy += 18 * dt; p.vy = Math.min(p.vy, 14); p.vx += Math.sin(S2.t * 4 + p.ph) * dt * 10; },
      draw: (g, p, x, y, S2) => { g.fillStyle = p.c; g.fillRect(x, y, Math.sin(S2.t * 9 + p.ph) > 0 ? 2 : 1, 1); },
    });
    return st;
  },

  pulse(S, st, kind, data) {
    if (S.reduced) return; // image fixe : pas d'effet passager
    const d = data || {};
    const c = Number.isInteger(d.color) && PIG[d.color] ? d.color : 0;
    const p = st.painter;
    const hx = p.hx ?? st.fx + st.fw / 2;
    const hy = p.hy ?? st.fy + st.fh / 2;
    if (kind === 'line') { // éclaboussure de peinture sur le mur
      st.drops.add(18, (q) => { const a = Math.random() * 6.283; const v = 8 + Math.random() * 22; q.x = hx; q.y = hy; q.vx = Math.cos(a) * v; q.vy = Math.sin(a) * v - 14; q.life = 0.8 + Math.random() * 0.5; q.c = Math.random() < 0.3 ? PIG_L[c] : PIG[c]; q.s = Math.random() < 0.3 ? 2 : 1; });
      st.splats.push({ x: Math.round(hx + (Math.random() - 0.5) * 10), y: Math.round(hy + (Math.random() - 0.5) * 6), c, life: 3.5, seed: (Math.random() * 999) | 0 });
      if (st.splats.length > 6) st.splats.shift();
    }
    if (kind === 'fresco' || kind === 'win' || kind === 'over') {
      const n = kind === 'win' ? 120 : kind === 'over' ? 50 : 40;
      st.conf.add(n, (q) => { q.x = st.fx + Math.random() * st.fw; q.y = st.fy + Math.random() * st.fh * 0.5; q.vx = (Math.random() - 0.5) * 30; q.vy = -10 - Math.random() * 26; q.life = 2 + Math.random() * 2.5; q.c = PARTY[(Math.random() * PARTY.length) | 0]; q.ph = Math.random() * 6; });
      st.cheer = kind === 'fresco' ? 1.6 : 4;
    }
    if (kind === 'win') st.party = 5;
    if (kind === 'break') { // un carreau glisse de la pile et se brise ; le chat sursaute
      const s = st.stacks[(Math.random() * st.stacks.length) | 0];
      if (s) st.fall = { x: s.x, y: s.y, y0: s.y, w: s.w, c: s.c, vy: -10, t: 0 };
      st.startle = 2.2;
    }
    if (kind === 'brush') st.glow = 1.4;
    if (kind === 'round' || kind === 'win' || kind === 'over') {
      st.pigeonsAway = 9;
      for (const pc of st.perch) {
        st.birds.push({ x: pc.x, y: st.wy0 - 4, vx: (Math.random() - 0.3) * 40, vy: -14 - Math.random() * 14, ph: Math.random() * 3 });
      }
    }
  },

  frame(g, S, st) {
    const { W, H, t, dt } = S;
    const { big, fx, fy, cols, cp } = st;
    const prog = P.clamp(S.p.progress ?? 0.42);

    // ----- ciel, nuages, mer, village
    S.blit(g, st.sky);
    S.scroll(g, st.cloudsB, t * 0.8, H * 0.03, 0.03);
    S.scroll(g, st.cloudsA, t * 1.6 + 70, H * 0.17, 0.05);
    S.blit(g, st.far);
    S.blit(g, st.sea);
    const [sx, sy] = S.par(0.1);
    g.fillStyle = '#ffffff';
    for (const q of st.seaGlints) {
      const v = Math.sin(t * q.f + q.ph);
      if (v > 0.6) g.fillRect(q.x + sx, q.y + sy, v > 0.9 ? 2 : 1, 1);
    }
    const bt = st.boat;
    bt.x += dt * 1.6;
    if (bt.x > W + 12) bt.x = -12;
    g.drawImage(bt.img, S.snap(bt.x) + sx, bt.y - bt.img.height + 2 + sy + (Math.sin(t * 1.4) > 0.6 ? 1 : 0));
    // goélands
    const [gx, gyy] = S.par(0.12);
    for (const q of st.gulls) {
      q.x += q.v * dt;
      if (q.x > W + 10) q.x = -10;
      if (q.x < -10) q.x = W + 10;
      g.drawImage(st.gull[Math.floor(t * 2 + q.v) % 2 ? 1 : 0], S.snap(q.x) + gx, S.snap(q.y + Math.sin(t * 0.6 + q.v) * 2) + gyy);
    }
    S.blit(g, st.town);
    S.blit(g, st.parapet);

    // ----- le mur et la fresque qui avance
    S.blit(g, st.wall);
    const target = Math.min(st.total, Math.round(st.total * (0.04 + 0.96 * prog)));
    if (target < st.shown) { st.mg.drawImage(st.sketch, 0, 0); st.shown = 0; }
    if (target > st.shown) {
      const quiet = st.shown === 0 || target - st.shown > 60;
      for (let k = st.shown; k < target; k++) {
        const cell = st.order[k];
        const i = cell % cols;
        const j = (cell / cols) | 0;
        st.mg.drawImage(st.done, i * cp, j * cp, cp + 1, cp + 1, i * cp, j * cp, cp + 1, cp + 1);
        if (!quiet && st.glints.length < 40) st.glints.push({ x: i * cp + 1, y: j * cp + 1, t: 0.6 });
      }
      st.shown = target;
    }
    const [wx, wy] = S.par(st.WD);
    g.drawImage(st.mos, fx + wx, fy + wy);
    for (let k = st.glints.length - 1; k >= 0; k--) {
      const q = st.glints[k];
      q.t -= dt;
      if (q.t <= 0 || S.reduced) { st.glints.splice(k, 1); continue; }
      g.fillStyle = q.t > 0.3 ? '#ffffff' : '#fff3c4';
      g.fillRect(fx + wx + q.x, fy + wy + q.y, cp - 1, cp - 1);
    }
    // taches de peinture fraîche
    for (let k = st.splats.length - 1; k >= 0; k--) {
      const q = st.splats[k];
      q.life -= dt;
      if (q.life <= 0) { st.splats.splice(k, 1); continue; }
      const rr = P.rng(q.seed);
      g.fillStyle = PIG[q.c];
      const n = big ? 9 : 5;
      for (let m = 0; m < n; m++) g.fillRect(q.x + wx + rr.int(-2, 2), q.y + wy + rr.int(-2, 2), 1 + (m < 3 ? 1 : 0), 1);
      g.fillRect(q.x + wx, q.y + wy + 2, 1, 2 + Math.min(3, Math.floor((3.5 - q.life) * 2))); // une coulure
    }
    g.globalAlpha = 0.22 + Math.sin(t * 0.35) * 0.05;
    S.blit(g, st.dapple, Math.round(Math.sin(t * 0.4) * 2), 0);
    g.globalAlpha = 1;
    S.blit(g, st.scaffold);

    // ----- le peintre : il monte et descend sur l'échafaudage, au fil de la fresque
    const pt = st.painter;
    const last = st.order[Math.max(0, st.shown - 1)];
    const ci = last % cols;
    const cj = (last / cols) | 0;
    const tx = fx + ci * cp + 1;
    const ty = fy + cj * cp + 1;
    const ph = pt.img.height;
    const finished = st.shown >= st.total;
    let lvl = st.levels[st.levels.length - 1];
    for (const L of st.levels) if (ty <= L - 3 && ty >= L - ph - 6) { lvl = L; break; }
    if (ty < st.levels[0] - ph - 6) lvl = st.levels[0];
    const goalX = finished ? st.wx0 + (st.wx1 - st.wx0) * 0.5 - pt.img.width / 2 : P.clamp(tx - pt.img.width + 2, fx - 2, fx + st.fw - pt.img.width + 1);
    const goalY = finished ? st.gy + 2 : lvl;
    const mvx = goalX - pt.x;
    const mvy = goalY - pt.y;
    pt.x += Math.sign(mvx) * Math.min(Math.abs(mvx), dt * (big ? 14 : 8));
    pt.y += Math.sign(mvy) * Math.min(Math.abs(mvy), dt * (big ? 22 : 12));
    const walking = Math.abs(mvx) > 1 || Math.abs(mvy) > 1;
    const cheer = st.cheer > 0;
    if (st.cheer > 0) st.cheer -= dt;
    const hop = (walking && Math.floor(t * 6) % 2) || (cheer && Math.floor(t * 5) % 2) ? 1 : 0;
    S.at(g, st.WD, () => {
      const px0 = Math.round(pt.x);
      const py0 = Math.round(pt.y) - ph - hop;
      g.drawImage(pt.img, px0, py0);
      // le bras et le pinceau
      const shx = px0 + (big ? 8 : 4);
      const shy = py0 + (big ? 7 : 4);
      const reach = big ? 6 : 4;
      let hx;
      let hy;
      if (cheer || finished) { hx = shx + 1; hy = shy - reach; } else {
        const ax = tx - shx;
        const ay = ty - shy;
        const al = Math.max(1, Math.hypot(ax, ay));
        const k = Math.min(1, reach / al);
        const wig = walking ? 0 : 1;
        hx = Math.round(shx + ax * k + Math.sin(t * 7) * 1.2 * wig);
        hy = Math.round(shy + ay * k + Math.cos(t * 5) * wig);
      }
      P.line(g, shx, shy, hx, hy, PAINTER_C.w, big ? 2 : 1);
      P.px(g, hx, hy, PAINTER_C.s);
      const tipC = st.colors[last];
      P.px(g, hx + 1, hy - 1, WOOD[2]);
      P.px(g, hx + 2, hy - 2, st.glow > 0 && Math.floor(t * 10) % 2 ? '#ffffff' : tipC);
      if (cheer) { P.line(g, px0 + 1, shy, px0 - 1, shy - reach, PAINTER_C.w, big ? 2 : 1); P.px(g, px0 - 1, shy - reach, PAINTER_C.s); }
      pt.hx = hx + 2;
      pt.hy = hy - 2;
      if (st.glow > 0) {
        st.glow -= dt;
        g.fillStyle = '#fff6c0';
        const s = Math.floor(t * 8) % 2 ? 3 : 2;
        g.fillRect(hx + 2 - s, hy - 2, s * 2 + 1, 1);
        g.fillRect(hx + 2, hy - 2 - s, 1, s * 2 + 1);
      }
    });

    // ----- pigeons sur le chaperon (ils s'envolent aux fins de manche)
    if (st.pigeonsAway > 0) st.pigeonsAway -= dt;
    else {
      for (const q of st.perch) {
        const peck = Math.sin(t * 0.9 + q.x) > 0.93 ? 1 : 0;
        g.drawImage(st.pigeon[q.f], q.x + wx, st.wy0 - 4 + wy + peck);
      }
    }
    // martinets qui passent
    st.swallowT -= dt;
    if (st.swallowT <= 0 && st.birds.length < 10) {
      st.swallowT = 6 + Math.random() * 9;
      const y = H * (0.06 + Math.random() * 0.14);
      const dir = Math.random() < 0.5 ? 1 : -1;
      for (let k = 0; k < 3; k++) st.birds.push({ x: dir > 0 ? -6 - k * 7 : W + 6 + k * 7, y: y + k * 2, vx: dir * (22 + k * 2), vy: 0, ph: k, arc: true });
    }
    for (let k = st.birds.length - 1; k >= 0; k--) {
      const q = st.birds[k];
      q.x += q.vx * dt;
      q.y += (q.arc ? Math.sin(t * 3 + q.ph) * 6 : q.vy) * dt;
      if (!q.arc) q.vy *= 1 - dt * 0.4;
      if (q.x > W + 12 || q.x < -50 || q.y < -8) { st.birds.splice(k, 1); continue; }
      g.drawImage(st.fly[Math.floor(t * 8 + q.ph) % 3], S.snap(q.x) + wx, S.snap(q.y) + wy);
    }

    // ----- la cour : sol, chat, carreau qui tombe
    S.blit(g, st.ground);
    const [gx2, gy2] = S.par(0.62);
    const cat = st.cat;
    if (st.startle > 0) {
      st.startle -= dt;
      const jump = st.startle > 1.9 ? 3 : 0;
      g.drawImage(cat.up, cat.x + gx2 + 2, cat.y - cat.up.height + 1 - jump + gy2);
      if (Math.floor(t * 6) % 2) { g.fillStyle = INK; g.fillRect(cat.x + gx2 + 10, cat.y - 12 + gy2, 1, 3); g.fillRect(cat.x + gx2 + 10, cat.y - 8 + gy2, 1, 1); }
    } else {
      const breath = Math.sin(t * 2.2) > 0 ? 1 : 0;
      g.drawImage(cat.sleep[breath], cat.x + gx2, cat.y - cat.sleep[0].height + 1 + gy2);
      st.zz.step(dt);
      st.zz.draw(g, 0.62);
    }
    if (st.fall) {
      const f = st.fall;
      f.t += dt;
      f.vy += 70 * dt;
      f.y += f.vy * dt;
      f.x += dt * 10;
      if (f.y >= st.gy + 4) {
        st.drops.add(big ? 16 : 9, (q) => { q.x = f.x + Math.random() * f.w; q.y = st.gy + 3; q.vx = (Math.random() - 0.5) * 34; q.vy = -10 - Math.random() * 18; q.life = 0.7 + Math.random() * 0.4; q.c = Math.random() < 0.5 ? PIG[f.c] : PIG_L[f.c]; q.s = 1; });
        st.fall = null;
      } else {
        g.fillStyle = PIG[f.c];
        g.fillRect(S.snap(f.x) + gx2, S.snap(f.y) + gy2, f.w, big ? 2 : 1);
      }
    }
    st.drops.step(dt);
    st.drops.draw(g, st.WD);

    // ----- premier plan : oranger, linge qui ondule
    S.blit(g, st.tree);
    if (st.laundry) {
      const L = st.laundry;
      S.blit(g, st.post);
      const [lx, ly] = S.par(0.85);
      const yAt = (x) => L.ay + ((x - L.ax) / (L.bx - L.ax)) * (L.by - L.ay) + Math.sin(((x - L.ax) / (L.bx - L.ax)) * Math.PI) * L.sag;
      g.fillStyle = '#e8e0d0';
      for (let x = L.ax; x < W + 2; x += 1) g.fillRect(x + lx, Math.round(yAt(x)) + ly, 1, 1);
      for (const it of L.items) {
        const base = yAt(it.x);
        for (let c = 0; c < it.w; c++) {
          const off = Math.round(Math.sin(t * 2.1 + it.ph + c * 0.45) * (c / it.w) * (big ? 2 : 1));
          const dy = Math.round(yAt(it.x + c) - base);
          g.drawImage(it.img, c, 0, 1, it.h, it.x + c + lx + (c > it.w / 2 ? 0 : 0), Math.round(base) + dy + ly + 1, 1, it.h + off);
        }
        g.fillStyle = WOOD[2];
        g.fillRect(it.x + lx + 1, Math.round(base) + ly, 1, 2);
        g.fillRect(it.x + it.w - 2 + lx, Math.round(yAt(it.x + it.w - 2)) + ly, 1, 2);
      }
    }

    // ----- lumière, poussière, confettis, treille
    g.globalAlpha = 0.11 + Math.sin(t * 0.5) * 0.04;
    S.blit(g, st.beams);
    g.globalAlpha = 1;
    st.motes.step(dt);
    st.motes.draw(g, 0.5);
    if (st.party > 0) {
      st.party -= dt;
      if (Math.random() < dt * 14) st.conf.add(3, (q) => { q.x = Math.random() * W; q.y = -2; q.vx = (Math.random() - 0.5) * 10; q.vy = 4 + Math.random() * 8; q.life = 4 + Math.random() * 2; q.c = PARTY[(Math.random() * PARTY.length) | 0]; q.ph = Math.random() * 6; });
    }
    st.conf.step(dt);
    st.conf.draw(g, 0.7);
    S.blit(g, st.front);
  },
};
