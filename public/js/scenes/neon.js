/* Décor de NÉON : la ville des néons, la nuit, sous la pluie.
   Ciel d'orage violet éclairé par en dessous, nuages bas, dirigeable à écran, skyline lointaine en brume,
   tours aux fenêtres vivantes, et au centre la tour de l'HÔTEL avec sa grande enseigne verticale « NÉON »
   (une lettre par tube du jeu : rose, jaune, vert, bleu), cerclée d'ampoules. Un dé de néon sur un toit,
   une passerelle vitrée, le métro aérien sur son viaduc, la rue mouillée : boutiques, enseignes qui grésillent,
   reflets sur la chaussée, voitures, passant sous son parapluie, chat sur un auvent, vapeur des plaques d'égout,
   câbles et guirlande au premier plan, pluie en biais, éclaboussures, ronds dans les flaques, éclairs.
   Paramètres : storm (0..1 : pénalités, la pluie redouble, les éclairs se rapprochent),
                glow (0..1 : cases allumées, la ville s'allume avec toi).
   Événements : roll { v } (le dé de néon roule, les ampoules s'emballent), mark { rows } (les lettres de ces
   tubes s'embrasent), close { row } (surtension : éclair de la couleur du tube, toutes les enseignes changent
   de couleur), penalty (un quartier saute), over, win (fête : projecteurs, gerbes de néon). */
import * as P from '../pix.js';

const INK = '#06050e';
const SKY = [[0, '#06051a'], [0.32, '#0d0b2a'], [0.58, '#181240'], [0.78, '#2a1752'], [0.92, '#42205e'], [1, '#5a2766']];
const ROWS = ['rose', 'jaune', 'vert', 'bleu'];
const TUBE = { rose: '#ff4fa0', jaune: '#ffe14f', vert: '#4fff8a', bleu: '#4fc8ff' };
const VIOLET = '#b45cff';
const ORANGE = '#ff8a3c';
const NEONS = [TUBE.rose, TUBE.bleu, VIOLET, TUBE.jaune, TUBE.vert, ORANGE];
const LIT = ['#ffd27a', '#ffe9b0', '#ffd27a', '#7adfff', '#ff9ad2', '#c2b0ff', '#ffbf6a'];
const TV = ['#4fc8ff', '#7adfff', '#2a6ad8', '#b9e8ff'];
const GLASS = '#0a0920';
const FAR = ['#15133a', '#1c1946', '#2a2560'];
const MID = ['#0e0c27', '#151235', '#26205a'];
const HERO = ['#0f0c2c', '#18143f', '#2f2a6a'];
const NEAR = ['#09081a', '#100e26', '#1f1c44'];
const RAIN = ['#34327a', '#7f8cd8', '#d4daff'];

// ---------------------------------------------------------------------------
// Lettres en tubes de néon (enseigne verticale de l'hôtel)
// ---------------------------------------------------------------------------
const GLYPH = {
  N: ['#...#', '##..#', '##..#', '#.#.#', '#..##', '#..##', '#...#'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
};
const WORD = [['N', 0], ['E', 1], ['O', 0], ['N', 0]]; // [lettre, accent aigu]

// une lettre au pas k : tube éteint (verre sombre), allumé (halo tramé + âme claire) ou en surtension (blanc)
function tubeLetter(ch, accent, color, k, mode) {
  const cells = [];
  GLYPH[ch].forEach((row, y) => { for (let x = 0; x < 5; x++) if (row[x] === '#') cells.push([x, y]); });
  if (accent) cells.push([2, -1], [3, -2]);
  const has = new Set(cells.map(([x, y]) => `${x},${y}`));
  const pad = Math.max(3, k * 3);
  const w = 5 * k + pad * 2;
  const h = 9 * k + pad * 2;
  const ox = pad;
  const oy = pad + 2 * k;
  const [c, g] = P.mk(w, h);
  const off = mode === 'off';
  const base = mode === 'hot' ? P.mix(color, '#ffffff', 0.55) : color;
  if (!off) {
    const halo = P.mix(base, INK, mode === 'hot' ? 0.15 : 0.4);
    P.paint(g, 0, 0, w, h, (x, y) => {
      let best = 1e9;
      for (const [cx, cy] of cells) {
        const dx = x + 0.5 - (ox + cx * k + k / 2);
        const dy = y + 0.5 - (oy + cy * k + k / 2);
        const d = dx * dx + dy * dy;
        if (d < best) best = d;
      }
      const f = 1 - Math.sqrt(best) / (pad + k * 0.8);
      return f > 0 && f * f * (mode === 'hot' ? 0.95 : 0.7) > P.bayer(x, y) ? halo : null;
    });
  }
  const body = off ? P.mix(color, INK, 0.74) : base;
  const core = off ? P.mix(color, INK, 0.52) : P.mix(base, '#ffffff', 0.72);
  for (const [cx, cy] of cells) P.rect(g, ox + cx * k, oy + cy * k, k, k, body);
  if (k >= 2) {
    const m = Math.floor((k - 1) / 2);
    for (const [cx, cy] of cells) {
      const x = ox + cx * k + m;
      const y = oy + cy * k + m;
      P.px(g, x, y, core);
      if (has.has(`${cx + 1},${cy}`)) P.rect(g, x, y, k + 1, 1, core);
      if (has.has(`${cx},${cy + 1}`)) P.rect(g, x, y, 1, k + 1, core);
      if (has.has(`${cx + 1},${cy - 1}`)) for (let i = 0; i <= k; i++) P.px(g, x + i, y - i, core);
    }
  } else if (!off) for (const [cx, cy] of cells) if ((cx + cy) % 3 === 0) P.px(g, ox + cx, oy + cy, core);
  return { c, pad, top: 2 * k };
}

// ---------------------------------------------------------------------------
// Enseignes (texte 3×5) : boîte de métal, texte éteint ; version allumée avec halo
// ---------------------------------------------------------------------------
function neonSign(text, color, { sc = 1, vertical = false, box = true, frame = '#38345e' } = {}) {
  const chars = [...text];
  const tw = vertical ? 3 * sc : P.textW(text, sc);
  const th = vertical ? chars.length * 6 * sc - sc : 5 * sc;
  const bp = box ? sc + 1 : 0;
  const bw = tw + bp * 2;
  const bh = th + bp * 2;
  const pad = Math.max(3, 3 * sc);
  const w = bw + pad * 2;
  const h = bh + pad * 2;
  const write = (g, col) => {
    if (vertical) chars.forEach((ch, i) => P.text(g, ch, pad + bp, pad + bp + i * 6 * sc, col, { scale: sc }));
    else P.text(g, text, pad + bp, pad + bp, col, { scale: sc });
  };
  const plate = (g) => {
    if (!box) return;
    P.rect(g, pad, pad, bw, bh, '#0b0a1e');
    P.box(g, pad, pad, bw, bh, frame);
    P.rect(g, pad, pad, bw, 1, P.shade(frame, 0.3));
  };
  const [off, go] = P.mk(w, h);
  plate(go);
  write(go, P.mix(color, INK, 0.6));
  const make = (col) => {
    const [on, gn] = P.mk(w, h);
    const halo = P.mix(col, INK, 0.42);
    P.paint(gn, 0, 0, w, h, (x, y) => {
      const dx = Math.max(0, Math.abs(x + 0.5 - w / 2) - bw / 2) / pad;
      const dy = Math.max(0, Math.abs(y + 0.5 - h / 2) - bh / 2) / pad;
      const d = Math.sqrt(dx * dx + dy * dy);
      return d > 0 && d < 1 && (1 - d) * 0.55 > P.bayer(x, y) ? halo : null;
    });
    plate(gn);
    if (box) P.veil(gn, pad + 1, pad + 1, bw - 2, bh - 2, P.mix(col, INK, 0.7), 0.35);
    write(gn, col);
    return on;
  };
  return { off, on: make(color), make, w, h, pad, color };
}

// halo tramé rond
function glow(r, color, k = 0.7) {
  const [c, g] = P.mk(r * 2 + 1, r * 2 + 1);
  P.paint(g, 0, 0, r * 2 + 1, r * 2 + 1, (x, y) => {
    const d = Math.hypot(x - r, y - r) / r;
    return d < 1 && (1 - d) * (1 - d) * k > P.bayer(x, y) ? color : null;
  });
  return c;
}

// grésillement : allumé presque tout le temps, avec des salves de coupures
function flick(t, seed, rate = 3.1) {
  const k = (t + seed * 0.37) % rate;
  if (k < rate * 0.7 || k > rate * 0.88) return true;
  return P.hash(Math.floor(t * 15), seed) > 0.5;
}

// ---------------------------------------------------------------------------
// Bâtiments
// ---------------------------------------------------------------------------
// Tour : façade, ombre, liserés de lumière des enseignes, fenêtres éteintes (la lumière est dessinée à chaque image),
// couronnement (parapet et climatiseurs, château d'eau, antenne à balise, gradins, flèche).
function tower(g, o) {
  const r = P.rng(o.seed);
  const x = Math.round(o.x);
  const base = Math.round(o.base);
  const w = Math.max(5, Math.round(o.w));
  const h = Math.round(o.h);
  const top = base - h;
  const [dk, wall, lt] = o.cols;
  const u = o.big ? 2 : 1;
  P.rect(g, x, top, w, h, wall);
  const sh = Math.max(1, Math.round(w * 0.22));
  P.rect(g, x + w - sh, top, sh, h, dk);
  const STY = o.big ? [[2, 2, 1, 2], [1, 3, 1, 1], [3, 1, 1, 2], [1, 1, 1, 1]] : [[1, 1, 1, 1], [1, 2, 1, 1], [2, 1, 1, 1], [1, 1, 1, 2]];
  const style = o.style ?? r.int(0, 3);
  const [ww, wh, gx, gy] = STY[style];
  if (style === 1) for (let px = x + 3; px < x + w - 2; px += 6) P.rect(g, px, top + 1, 1, h - 1, P.mix(wall, lt, 0.35)); // pilastres
  const x0 = x + 2;
  const x1 = x + w - 2;
  const cols = Math.max(0, Math.floor((x1 - x0 + gx) / (ww + gx)));
  const offX = x0 + Math.floor((x1 - x0 - (cols * (ww + gx) - gx)) / 2);
  for (let wy = top + 3; wy + wh <= base - 3; wy += wh + gy) {
    if (gy > 1) P.rect(g, x, wy + wh, w - sh, 1, P.mix(wall, dk, 0.6)); // dalles d'étage
    for (let c = 0; c < cols; c++) {
      const wx = offX + c * (ww + gx);
      if (o.avoid && o.avoid.some((a) => wx + ww > a[0] && wx < a[0] + a[2] && wy + wh > a[1] && wy < a[1] + a[3])) continue;
      P.rect(g, wx, wy, ww, wh, r() < 0.16 ? P.mix(GLASS, o.refl || '#5a2a6a', 0.45) : GLASS);
      o.wins.push({ x: wx, y: wy, w: ww, h: wh, th: r(), c: o.dim ? P.mix(r.pick(LIT), wall, o.dim) : r.pick(LIT), tv: r() < 0.05, ph: r.int(0, 99), bl: wh > 1 && r() < 0.3 });
    }
  }
  if (o.rimL) P.rect(g, x, top, 1, h, o.rimL);
  if (o.rimR) P.rect(g, x + w - 1, top, 1, h, o.rimR);
  P.rect(g, x, top, w, 1, lt);
  const k = o.crown ?? r.int(0, 4);
  if (k === 0) { // parapet et climatiseurs
    P.rect(g, x, top - 1, w, 1, dk);
    P.px(g, x, top - 1, lt);
    for (let i = r.int(1, 2); i > 0; i--) {
      const bx = x + r.int(1, Math.max(1, w - 5));
      P.rect(g, bx, top - 2 - u, 2 + u, 1 + u, dk);
      P.rect(g, bx, top - 2 - u, 2 + u, 1, lt);
    }
  } else if (k === 1) { // château d'eau sur pilotis
    const tw = 3 + u;
    const tt = 3 + u * 2;
    const tx = x + r.int(1, Math.max(1, w - tw - 1));
    P.rect(g, tx, top - tt - 2, tw, tt, dk);
    P.rect(g, tx, top - tt - 2, 1, tt, lt);
    P.rect(g, tx + 1, top - tt - 3, tw - 2, 1, lt);
    P.rect(g, tx, top - 2, 1, 2, dk);
    P.rect(g, tx + tw - 1, top - 2, 1, 2, dk);
  } else if (k === 2) { // antenne à balise
    const ah = r.int(5, 10) * u;
    const ax = x + r.int(2, Math.max(2, w - 3));
    P.rect(g, ax, top - ah, 1, ah, lt);
    P.rect(g, ax - 1, top - Math.round(ah * 0.45), 3, 1, lt);
    o.beacons?.push({ x: ax, y: top - ah - 1, ph: r() * 6, d: o.depth });
  } else if (k === 3) { // gradins
    const s1 = Math.max(1, Math.round(w * 0.14));
    P.rect(g, x + s1, top - 3 * u, w - 2 * s1, 3 * u, wall);
    P.rect(g, x + s1, top - 3 * u, w - 2 * s1, 1, lt);
    P.rect(g, x + w - s1 - sh, top - 3 * u, sh, 3 * u, dk);
    const s2 = s1 * 2 + 1;
    if (w - 2 * s2 > 2) { P.rect(g, x + s2, top - 5 * u, w - 2 * s2, 2 * u, wall); P.rect(g, x + s2, top - 5 * u, w - 2 * s2, 1, lt); }
  } else { // flèche
    const ph = Math.round(w * 0.55);
    P.poly(g, [[x, top], [x + w / 2, top - ph], [x + w - 1, top]], wall);
    P.line(g, x, top, x + w / 2, top - ph, lt);
    o.beacons?.push({ x: Math.round(x + w / 2), y: top - ph - 1, ph: r() * 6, d: o.depth });
  }
  return { x, w, top };
}

// escalier de secours en zigzag
function fireEscape(g, x, w, y0, y1, step, col, dark) {
  let left = true;
  for (let y = y0; y + step <= y1; y += step) {
    P.rect(g, x, y, w, 1, col);
    for (let px = x; px < x + w; px += 2) P.px(g, px, y - 2, dark);
    P.rect(g, x, y - 3, w, 1, dark);
    if (y + step * 2 <= y1) {
      const a = left ? x + 1 : x + w - 2;
      const b = left ? x + w - 2 : x + 1;
      P.line(g, a, y + 1, b, y + step - 1, dark);
    }
    left = !left;
  }
}

// ---------------------------------------------------------------------------
// Véhicules et passants (profil, tournés vers la droite)
// ---------------------------------------------------------------------------
const CAR = [
  '........hhhhhhhh........',
  '.......hwwwwkwwwwh......',
  '......hwwwwwkwwwwwh.....',
  '..hhhhbbbbbbbbbbbbbhhh..',
  '.bbbbbbbbbbbbbbbbbbbbbby',
  'rbbbbbbbbbbbbbbbbbbbbbby',
  'bddddddddddddddddddddddb',
  '..dttd...........dttd...',
  '...tt.............tt....',
];
const VAN = [
  '..hhhhhhhhhhhhhhhhh.....',
  '.hbbbbbbbbbbbbbbbbbh....',
  '.bbbbbbbbbbbbbbbbbwwh...',
  '.bbbbbbbbbbbbbbbbbwwwh..',
  'rbbbbbbbbbbbbbbbbbbbbbby',
  'rbbbbbbbbbbbbbbbbbbbbbby',
  'bddddddddddddddddddddddb',
  '..dttd...........dttd...',
  '...tt.............tt....',
];
const CAR_S = ['...hhhh...', '..hwwkwh..', 'rbbbbbbbby', 'dddddddddd', '.t.....t..'];
const VAN_S = ['.hhhhhh...', '.bbbbbbwh.', 'rbbbbbbbby', 'dddddddddd', '.t.....t..'];
const PAINT = [
  { b: '#2c2858', d: '#17143a', h: '#ff7ac0' },
  { b: '#3a1f4a', d: '#1f1030', h: '#7adfff' },
  { b: '#e8b43c', d: '#8a5a1c', h: '#fff3a0' }, // taxi
  { b: '#1f3a5a', d: '#10203a', h: '#ff9ad2' },
];
const FIX = { w: '#1a2a5a', k: '#0b0a1e', y: '#fff3c0', r: '#ff3c4f', t: '#05040c' };

const PED = [[
  '...uuu...',
  '.uuuUuuu.',
  'uuuuuuuuu',
  '....h....',
  '...ssh...',
  '...cch...',
  '..cccc...',
  '..cccc...',
  '..cccc...',
  '..cccc...',
  '...cc....',
  '...l.l...',
  '..l...l..',
], [
  '...uuu...',
  '.uuuUuuu.',
  'uuuuuuuuu',
  '....h....',
  '...ssh...',
  '...cch...',
  '..cccc...',
  '..cccc...',
  '..cccc...',
  '..cccc...',
  '...cc....',
  '...ll....',
  '...ll....',
]];
const PED_S = [['.uuu.', 'uuuuu', '..h..', '.sc..', '.cc..', '.cc..', '.l.l.'], ['.uuu.', 'uuuuu', '..h..', '.sc..', '.cc..', '.cc..', '..l..']];
const CAT = ['k...k..', 'kk.kk..', 'kkkkk..', '.kkkk..', '.kkkkk.', '.kkkkkk', '..kk..k'];

const flipV = (src) => {
  const [c, g] = P.mk(src.width, src.height);
  g.translate(0, src.height);
  g.scale(1, -1);
  g.drawImage(src, 0, 0);
  return c;
};
const pair = (c) => ({ r: c, l: P.flip(c), w: c.width, h: c.height });

function vehicle(rows, paint) {
  const c = P.outline(P.spr(rows, { ...FIX, ...paint }), INK);
  const ref = flipV(P.tint(c, '#1a1638', 0.55));
  return { ...pair(c), ref: pair(ref) };
}

// rame du métro aérien : voitures éclairées, livrée rose, pantographes
function train(u) {
  const cw = 15 * u;
  const ch = 3 + 2 * u;
  const n = 4;
  const [c, g] = P.mk(n * (cw + u), ch + 3);
  for (let i = 0; i < n; i++) {
    const x = i * (cw + u);
    P.rect(g, x, 3, cw, ch, '#26224a');
    P.rect(g, x, 3, cw, 1, '#5a5690');
    P.rect(g, x, 3 + ch - 1, cw, 1, '#14122c');
    for (let wx = x + 2; wx + u <= x + cw - 2; wx += u + 2) P.rect(g, wx, 4 + (u > 1 ? 1 : 0), u + (u > 1 ? 1 : 0), u, (wx >> 2) % 3 ? '#ffe9b0' : '#7adfff');
    P.rect(g, x, 3 + ch - 2, cw, 1, '#ff4fa0');
    if (i % 2 === 0) { P.line(g, x + 4, 2, x + 6, 0, '#8a86b0'); P.line(g, x + 8, 2, x + 6, 0, '#8a86b0'); }
    if (i < n - 1) P.rect(g, x + cw, 4, u, ch - 2, '#14122c');
  }
  // nez de la motrice (à droite) et feu avant
  const fx = n * (cw + u) - u - 1;
  P.px(g, fx, 3, INK);
  P.rect(g, fx, 3 + ch - 3, 1, 1, '#fff3c0');
  const o = P.outline(c, INK);
  return pair(o);
}

// dirigeable publicitaire : ballon, empennage, nacelle, écran à défilement
function airship(big) {
  const w = big ? 38 : 30;
  const h = big ? 13 : 11;
  const [c, g] = P.mk(w, h + 3);
  const cx = Math.round(w * 0.52);
  const cy = Math.round(h * 0.45);
  P.poly(g, [[1, cy - 4], [6, cy], [1, cy + 4]], '#1c1940'); // empennage
  P.ellipse(g, cx, cy, Math.round(w * 0.44), Math.round(h * 0.45), '#24204c');
  P.ellipse(g, cx, cy - 1, Math.round(w * 0.4), Math.round(h * 0.3), '#2e2a5e');
  for (let x = cx - Math.round(w * 0.32); x < cx + Math.round(w * 0.3); x++) P.px(g, x, cy - Math.round(h * 0.42), '#4a4688');
  P.rect(g, cx - 3, h - 1, 7, 2, '#1c1940'); // nacelle
  P.px(g, cx - 2, h, '#ffe9b0'); P.px(g, cx + 1, h, '#ffe9b0');
  const sw = Math.round(w * 0.5);
  const sx = cx - Math.round(sw / 2);
  const sy = cy - 3;
  P.rect(g, sx - 1, sy - 1, sw + 2, 9, '#46427a');
  P.rect(g, sx, sy, sw, 7, '#05040c');
  return { c: P.outline(c, INK), screen: { x: sx + 1, y: sy + 1, w: sw + 0, h: 7 }, w: w + 2, h: h + 5 };
}

// faisceau de phare tramé (vers la droite)
function beam(len, half) {
  const [c, g] = P.mk(len, half * 2 + 1);
  for (let x = 0; x < len; x++) {
    const f = x / len;
    const hh = Math.round(half * (0.25 + 0.75 * f));
    for (let y = -hh; y <= hh; y++) {
      if ((1 - f) * (1 - (Math.abs(y) / (hh + 1)) * 0.6) * 0.85 > P.bayer(x, y + half)) P.px(g, x, y + half, '#fff3c0');
    }
  }
  return { r: c, l: P.flip(c), len, half };
}

// traînée verticale tramée (reflet d'un feu sur la chaussée mouillée)
function streak(color, len, w = 1) {
  const [c, g] = P.mk(w, len);
  for (let y = 0; y < len; y++) for (let x = 0; x < w; x++) if ((1 - y / len) * 0.9 > P.bayer(x, y)) P.px(g, x, y, color);
  return c;
}

// éclair : un tracé brisé qui descend, avec une branche
function strike(S, st, color = '#e8e0ff') {
  const { W, H } = S;
  let x = W * (0.12 + Math.random() * 0.76);
  let y = 0;
  const end = H * (0.28 + Math.random() * 0.14);
  const pts = [[x, y]];
  while (y < end) { y += 2 + Math.random() * 5; x += (Math.random() - 0.5) * 9; pts.push([x, y]); }
  const k = Math.floor(pts.length * (0.3 + Math.random() * 0.3));
  const br = [pts[k]];
  let [bx, by] = pts[k];
  const dir = Math.random() < 0.5 ? -1 : 1;
  for (let i = 0; i < 5; i++) { by += 2 + Math.random() * 4; bx += dir * (2 + Math.random() * 4); br.push([bx, by]); }
  st.bolt = { pts, br, t: 0.42, color };
  st.flash = 1;
}

export default {
  focus: [0.5, 0.38],

  init(S) {
    const { W, H } = S;
    const r = S.rand;
    const big = H >= 200;
    const u = big ? 2 : 1;
    const street = Math.round(H * 0.8); // pied des bâtiments, haut du trottoir
    const curb = street + Math.max(2, Math.round(H * 0.03));
    const roadH = H - curb;
    const st = {
      big, u, street, curb, flare: { rose: 0, jaune: 0, vert: 0, bleu: 0 }, chase: 0, shiver: 0, black: null, bolt: null,
      flash: 0, shift: null, party: 0, partyT: 0, dieRoll: 0, dieVal: 5, dieNext: 5, train: null, trainWait: 3,
      ripples: [], splashes: [], beacons: [], walkers: [],
    };

    // --- le ciel : orage violet, lueur de la ville sous les nuages, lune voilée
    st.sky = S.layer(0, (g, b) => {
      P.vgrad(g, b.x0, b.y0, b.w, street - b.y0, SKY);
      P.rect(g, b.x0, street, b.w, b.y1 - street, SKY[5][1]);
      const mx = Math.round(W * 0.8);
      const my = Math.round(H * 0.09);
      const mr = Math.max(3, Math.round(H * 0.028));
      P.veil(g, mx - mr * 5, my - mr * 5, mr * 10, mr * 10, '#3a3a7a', (x, y) => {
        const d = Math.hypot(x - mx, y - my) / (mr * 5);
        return d < 1 ? (1 - d) * (1 - d) * 0.7 : 0;
      });
      P.disc(g, mx, my, mr, '#8a8ac4');
      P.disc(g, mx - 1, my - 1, Math.max(1, mr - 1), '#c4c4ea');
      P.veil(g, mx - mr, my - 1, mr * 2 + 1, 2, '#5a5a9a', 0.6);
    });
    const clouds = (seed, n, cols, hh) => S.strip(Math.max(260, W + 80), Math.max(12, Math.round(hh)), (g, w, h) => {
      const rr = P.rng(seed);
      for (let i = 0; i < n; i++) {
        const cw = rr.int(34, 90);
        P.cloud(g, rr.int(Math.ceil(cw / 2) + 3, w - Math.ceil(cw / 2) - 3), rr.int(Math.round(h * 0.45), h - 4), cw, rr.int(3, big ? 8 : 4), cols, seed + i);
      }
    });
    st.cloudsHi = clouds(5, 6, ['#221a4a', '#15113a', '#100c2c'], H * 0.15);
    st.cloudsLo = clouds(9, 7, ['#5a2a6e', '#2a1a52', '#1d1644'], H * 0.13);

    // --- la skyline lointaine, dans la brume
    st.farBeacons = [];
    st.far = S.layer(0.08, (g, b) => {
      const rr = P.rng(21);
      let x = b.x0;
      while (x < b.x1) {
        const w = rr.int(Math.max(4, Math.round(H * 0.04)), Math.max(6, Math.round(H * 0.11)));
        const h = rr.int(Math.round(H * 0.24), Math.round(H * 0.5));
        const top = street - h;
        P.rect(g, x, top, w, h, FAR[1]);
        P.rect(g, x + w - Math.max(1, w >> 2), top, Math.max(1, w >> 2), h, FAR[0]);
        P.rect(g, x, top, w, 1, FAR[2]);
        for (let wy = top + 2; wy < street - 2; wy += 2) {
          for (let wx = x + 1; wx < x + w - 1; wx += 2) if (rr() < 0.13) P.px(g, wx, wy, rr.pick(['#4a3a7a', '#6a4a80', '#3a4a8a', '#7a5a6a']));
        }
        const k = rr.int(0, 4);
        if (k === 0) {
          const ah = rr.int(4, 10) * u;
          P.rect(g, x + (w >> 1), top - ah, 1, ah, FAR[2]);
          st.farBeacons.push({ x: x + (w >> 1), y: top - ah - 1, ph: rr() * 6 });
        } else if (k === 1) {
          P.rect(g, x + 1, top - 2, w - 2, 2, FAR[1]);
          if (w > 6) P.rect(g, x + 2, top - 4, w - 4, 2, FAR[1]);
        } else if (k === 2 && w > 5) P.poly(g, [[x, top], [x + w / 2, top - w * 0.7], [x + w - 1, top]], FAR[1]);
        x += w + rr.int(0, 3);
      }
      const fy = street - H * 0.2;
      P.veil(g, b.x0, fy, b.w, b.y1 - fy, '#3a1f5c', (x, y) => P.clamp((y - fy) / (H * 0.2)) * 0.75);
    });

    // --- les tours (plan moyen) : fenêtres vivantes, quelques enseignes
    st.winMid = { depth: 0.22, list: [], seed: 3 };
    st.signsMid = [];
    const hx = Math.round(W * 0.5);
    const hw = Math.round(Math.max(30, Math.min(W * 0.36, H * 0.3)));
    const MIDTXT = ['HÔTEL', 'BAR', 'CLUB', 'RADIO', 'BILLARD', 'MOTEL', 'CINÉMA', 'DANCING'];
    st.mid = S.layer(0.22, (g, b) => {
      const rr = P.rng(77);
      let x = b.x0 - rr.int(0, 8);
      let ns = 0;
      while (x < b.x1) {
        const w = rr.int(Math.round(H * 0.07), Math.round(H * 0.14));
        let h = rr.int(Math.round(H * 0.2), Math.round(H * 0.55));
        if (x + w > hx - hw * 0.7 && x < hx + hw * 0.7) h = Math.min(h, Math.round(H * 0.45)); // le héros dépasse
        const avoid = [];
        let sg = null;
        if (rr() < 0.45 && ns < Math.max(2, Math.ceil(W / 80))) {
          const col = NEONS[(ns * 5 + 1) % NEONS.length];
          const txt = MIDTXT[(ns * 3 + 2) % MIDTXT.length];
          const vert = rr() < 0.5 && h > H * 0.4;
          sg = neonSign(vert ? txt.slice(0, 5) : txt, col, { sc: 1, vertical: vert });
          const sx = vert ? x + 1 - sg.pad : x + Math.round((w - sg.w) / 2);
          const sy = vert ? street - h + Math.round(h * 0.18) - sg.pad : street - h + 4 - sg.pad;
          avoid.push([sx + sg.pad - 1, sy + sg.pad - 1, sg.w - 2 * sg.pad + 2, sg.h - 2 * sg.pad + 2]);
          sg.x = sx; sg.y = sy;
          ns++;
        }
        tower(g, { x, base: street, w, h, cols: MID, seed: rr.int(1, 1e6), wins: st.winMid.list, beacons: st.beacons, depth: 0.22, big, avoid, dim: 0.4, rimL: '#3a1a52', rimR: '#1c2a5a' });
        if (sg) {
          g.drawImage(sg.off, sg.x, sg.y);
          st.signsMid.push({ s: sg, x: sg.x, y: sg.y, cx: sg.x + sg.w / 2, seed: ns * 7 + 3, mode: ns % 3 === 1 ? 'flick' : 'steady', d: 0.22 });
        }
        x += w + rr.int(2, Math.max(3, Math.round(H * 0.07)));
      }
    });

    // --- le héros : la tour de l'hôtel et sa grande enseigne verticale « NÉON »
    const k = Math.max(1, Math.min(Math.floor((H * 0.43 - 10) / 36), Math.floor((W * 0.2 - 6) / 7)));
    const gapL = 2 * k + 2;
    const bpX = k + 2;
    const bpY = k + 2;
    const bw = 5 * k + bpX * 2;
    const bh = 28 * k + gapL * 3 + bpY * 2;
    const bx = hx - Math.floor(bw / 2);
    const by = Math.round(H * 0.13);
    const htop = Math.round(H * 0.075);
    st.hero = { k, bx, by, bw, bh, letters: [], bulbs: [] };
    st.winHero = { depth: 0.4, list: [], seed: 5, k: 0.75 };
    st.signsHero = [];
    st.die = null;
    st.bridge = null;
    st.heroL = S.layer(0.4, (g) => {
      // immeuble de gauche, son dé de néon sur le toit
      const lx = Math.round(W * 0.19);
      const lw = Math.round(H * 0.17);
      const ltop = Math.round(H * 0.38);
      tower(g, { x: lx - lw / 2, base: street, w: lw, h: street - ltop, cols: HERO, seed: 404, wins: st.winHero.list, big, crown: 0, style: 0, rimL: '#6a2a7a', rimR: '#24407a' });
      const ds = big ? 17 : 11;
      const dx0 = lx - Math.floor(ds / 2);
      const dy0 = ltop - 3 - ds;
      P.rect(g, dx0 + 2, dy0 + ds, 1, 4, '#3a3668');
      P.rect(g, dx0 + ds - 3, dy0 + ds, 1, 4, '#3a3668');
      const dieImg = (on) => {
        const pad = 4;
        const [c, dg] = P.mk(ds + pad * 2, ds + pad * 2);
        const col = on ? '#bff0ff' : '#203a5a';
        if (on) {
          P.paint(dg, 0, 0, ds + pad * 2, ds + pad * 2, (x, y) => {
            const ex = Math.max(0, Math.abs(x + 0.5 - (ds / 2 + pad)) - ds / 2 + 1);
            const ey = Math.max(0, Math.abs(y + 0.5 - (ds / 2 + pad)) - ds / 2 + 1);
            const d = Math.hypot(ex, ey) / (pad + 1);
            return d > 0 && d < 1 && (1 - d) * 0.6 > P.bayer(x, y) ? '#1f4a7a' : null;
          });
        }
        P.rect(dg, pad + 1, pad + 1, ds - 2, ds - 2, '#0b0a1e');
        P.box(dg, pad, pad, ds, ds, col);
        P.px(dg, pad, pad, '#0b0a1e'); P.px(dg, pad + ds - 1, pad, '#0b0a1e'); P.px(dg, pad, pad + ds - 1, '#0b0a1e'); P.px(dg, pad + ds - 1, pad + ds - 1, '#0b0a1e');
        if (on) { P.px(dg, pad + 1, pad + 1, '#ffffff'); P.box(dg, pad + 1, pad + 1, ds - 2, ds - 2, '#1f4a7a'); }
        return c;
      };
      const off = dieImg(false);
      g.drawImage(off, dx0 - 4, dy0 - 4);
      st.die = { x: dx0, y: dy0, s: ds, on: dieImg(true) };
      // immeuble de droite, enseigne de toit
      const rx = Math.round(W * 0.81);
      const rw = Math.round(H * 0.16);
      const rtop = Math.round(H * 0.35);
      tower(g, { x: rx - rw / 2, base: street, w: rw, h: street - rtop, cols: HERO, seed: 505, wins: st.winHero.list, big, crown: 0, style: 2, rimL: '#6a2a7a', rimR: '#24407a' });
      const rs = neonSign('NUIT', TUBE.bleu, { sc: big ? 2 : 1 });
      const rsx = rx - Math.round(rs.w / 2);
      const rsy = rtop - rs.h + rs.pad - 3;
      P.rect(g, rx - Math.round(rs.w / 2) + rs.pad + 2, rtop - 4, 1, 4, '#3a3668');
      P.rect(g, rx + Math.round(rs.w / 2) - rs.pad - 3, rtop - 4, 1, 4, '#3a3668');
      g.drawImage(rs.off, rsx, rsy);
      st.signsHero.push({ s: rs, x: rsx, y: rsy, cx: rx, seed: 41, mode: 'flick', d: 0.4 });

      // la tour de l'hôtel
      const x0 = hx - Math.floor(hw / 2);
      const avoid = [[bx - 2, by - 2, bw + 4, bh + 4]];
      tower(g, { x: x0, base: street, w: hw, h: street - htop, cols: HERO, seed: 99, wins: st.winHero.list, big, crown: 3, style: 1, avoid, rimL: '#8a3a8a', rimR: '#2a5a9a' });
      // flèche art déco et balise
      const sp = Math.round(H * 0.07);
      P.poly(g, [[hx - 3, htop - 5 * u], [hx, htop - 5 * u - sp], [hx + 3, htop - 5 * u]], HERO[1]);
      P.line(g, hx, htop - 5 * u - sp, hx - 3, htop - 5 * u, HERO[2]);
      P.rect(g, hx, htop - 5 * u - sp - 4 * u, 1, 4 * u, '#8a86b0');
      st.beacons.push({ x: hx, y: htop - 5 * u - sp - 4 * u - 1, ph: 0, d: 0.4, big: true });
      // la passerelle vitrée vers l'immeuble de droite
      const bxa = x0 + hw;
      const bxb = rx - Math.round(rw / 2);
      const byy = Math.round(H * 0.47);
      const bth = big ? 5 : 3;
      if (bxb - bxa > 6) {
        P.rect(g, bxa, byy - 1, bxb - bxa, bth + 2, INK);
        P.rect(g, bxa, byy, bxb - bxa, bth, '#16244a');
        P.veil(g, bxa, byy + 1, bxb - bxa, bth - 2, '#7adfff', 0.4);
        for (let x = bxa + 3; x < bxb; x += 5) P.rect(g, x, byy, 1, bth, '#2a3a6a');
        P.rect(g, bxa, byy, bxb - bxa, 1, '#4a8ac0');
        st.bridge = { x0: bxa + 1, x1: bxb - 2, y: byy + bth - 1 };
        for (let i = 0; i < 2; i++) st.walkers.push({ f: r(), v: (r() < 0.5 ? -1 : 1) * r.range(3, 6) });
      }
      // le caisson de l'enseigne : métal sombre, double filet, ampoules
      P.rect(g, bx - 1, by - 1, bw + 2, bh + 2, INK);
      P.rect(g, bx, by, bw, bh, '#0c0a20');
      P.box(g, bx, by, bw, bh, '#4a4680');
      P.rect(g, bx, by, bw, 1, '#7a76b0');
      P.box(g, bx + 2, by + 2, bw - 4, bh - 4, '#1c1940');
      for (const yy of [by + Math.round(bh * 0.2), by + Math.round(bh * 0.75)]) { // pattes de fixation
        P.rect(g, bx - 3, yy, 3, 2, '#3a3668');
        P.rect(g, bx + bw, yy, 3, 2, '#3a3668');
      }
      for (let i = 0; i < 4; i++) {
        const [ch, acc] = WORD[i];
        const col = TUBE[ROWS[i]];
        const off2 = tubeLetter(ch, acc, col, k, 'off');
        const lx2 = bx + bpX - off2.pad;
        const ly2 = by + bpY + i * (7 * k + gapL) - off2.pad - off2.top;
        g.drawImage(off2.c, lx2, ly2);
        st.hero.letters.push({
          row: ROWS[i], x: lx2, y: ly2, on: tubeLetter(ch, acc, col, k, 'on').c, hot: tubeLetter(ch, acc, col, k, 'hot').c,
          cx: lx2 + off2.c.width / 2, cy: ly2 + off2.c.height / 2,
        });
      }
      const stepB = Math.max(2, k);
      for (let x = bx + 1; x < bx + bw - 1; x += stepB) { st.hero.bulbs.push([x, by + 1]); st.hero.bulbs.push([x, by + bh - 2]); }
      for (let y = by + 1 + stepB; y < by + bh - 2; y += stepB) { st.hero.bulbs.push([bx + 1, y]); st.hero.bulbs.push([bx + bw - 2, y]); }
      for (const [x, y] of st.hero.bulbs) P.px(g, x, y, '#3a2e2a');
    });

    // --- le métro aérien
    const ty = Math.round(H * 0.645);
    st.trackY = ty;
    st.viaduct = S.layer(0.5, (g, b) => {
      const th = 2 * u + 1;
      P.rect(g, b.x0, ty - 1, b.w, 1, '#5a5690');
      P.rect(g, b.x0, ty, b.w, th, '#1a1838');
      P.rect(g, b.x0, ty + th, b.w, 1, INK);
      for (let x = b.x0; x < b.x1; x += 4) P.px(g, x, ty + 1, '#2a2650');
      const span = Math.max(30, Math.round(H * 0.2));
      for (let x = Math.floor(b.x0 / span) * span + 7; x < b.x1; x += span) {
        P.rect(g, x, ty + th, 2 * u, street - ty - th, '#141230');
        P.rect(g, x, ty + th, 1, street - ty - th, '#24204a');
        P.line(g, x - 3 * u, ty + th, x, ty + th + 3 * u, '#141230');
        P.line(g, x + 2 * u + 3 * u - 1, ty + th, x + 2 * u - 1, ty + th + 3 * u, '#141230');
        P.px(g, x + Math.round(span / 2), ty + th + 1, ORANGE);
        P.px(g, x + Math.round(span / 2), ty + th + 2, '#6a3a2a');
      }
    });
    st.trainImg = train(u);

    // --- la rue : immeubles en bordure, boutiques, trottoir, chaussée mouillée
    st.winNear = { depth: 0.7, list: [], seed: 7 };
    st.signsStreet = [];
    st.manholes = [];
    st.puddles = [];
    st.refl = [];
    st.catEyes = null;
    const SHOPS = [['RAMEN', TUBE.rose], ['CAFÉ', TUBE.jaune], ['24/24', TUBE.vert], ['LAVERIE', TUBE.bleu], ['DÉS', VIOLET], ['SUSHI', ORANGE], ['TABAC', TUBE.rose], ['CINÉ', TUBE.bleu], ['ARCADE', VIOLET], ['PIZZA', TUBE.jaune]];
    const AWN = [['#ff4fa0', '#3a1030'], ['#4fc8ff', '#0e2a40'], ['#ffe14f', '#3a2a10'], ['#4fff8a', '#0e3a20']];
    st.streetL = S.layer(0.7, (g, b) => {
      const rr = P.rng(31);
      const lw = Math.round(W * 0.16);
      const rwid = Math.round(W * 0.16);
      const xl1 = lw;
      const xr0 = W - rwid;
      const sTop = Math.round(H * 0.05);
      const floorH = Math.max(8, Math.round(H * 0.07));
      const shopH = Math.max(6, Math.round(H * 0.075));
      // immeubles de bordure (cadrent la rue)
      const side = (x0, x1, inner, seed) => {
        const top = sTop + (inner > 0 ? 0 : Math.round(H * 0.03));
        const w = x1 - x0;
        const fe = { x: inner > 0 ? x1 - 9 * u - 2 : x0 + 2, w: 9 * u };
        tower(g, {
          x: x0, base: street - shopH, w, h: street - shopH - top, cols: NEAR, seed, wins: st.winNear.list, big, crown: 0, style: 0,
          avoid: [[fe.x - 1, top + floorH, fe.w + 2, street - top]], rimL: inner < 0 ? '#ff4fa0' : null, rimR: inner > 0 ? '#4fc8ff' : null,
        });
        P.rect(g, x0, top - 2, w, 2, NEAR[2]); // corniche
        for (let x = x0; x < x1; x += 3) P.px(g, x, top, NEAR[0]);
        fireEscape(g, fe.x, fe.w, top + floorH * 2, street - shopH - 2, floorH, '#2a2650', '#1a1838');
        // climatiseurs qui gouttent
        for (let i = 0; i < 3; i++) {
          const ax = x0 + rr.int(2, Math.max(2, w - 8));
          const ay = top + floorH * rr.int(1, 5) + 2;
          if (ax + 5 > fe.x && ax < fe.x + fe.w) continue;
          P.rect(g, ax, ay, 3 + u, 2 + u, '#2a2650');
          P.rect(g, ax, ay, 3 + u, 1, '#4a4680');
          P.px(g, ax + 1, ay + 1 + u, '#14122c');
        }
        return { top };
      };
      side(b.x0, xl1, 1, 61);
      side(xr0, b.x1, -1, 62);
      // enseignes verticales accrochées aux immeubles de bordure
      const vs = (txt, col, x, y, seed) => {
        const s = neonSign(txt, col, { sc: big && W >= 240 ? 2 : 1, vertical: true });
        const sx = x - Math.round(s.w / 2);
        P.rect(g, x - 3 * u, y + s.pad + 2, 6 * u, 1, '#3a3668');
        g.drawImage(s.off, sx, y);
        st.signsStreet.push({ s, x: sx, y, cx: x, seed, mode: seed % 2 ? 'flick' : 'steady', d: 0.7, refl: true });
      };
      vs('HÔTEL', TUBE.rose, xl1 + 2 * u, Math.round(H * 0.18), 3);
      vs('JAZZ', TUBE.vert, xr0 - 2 * u, Math.round(H * 0.24), 8);

      // boutiques au pied des immeubles et entre eux
      const shop = (x, w, i) => {
        const [txt, col] = SHOPS[i % SHOPS.length];
        const top = street - shopH;
        P.rect(g, x, top, w, shopH, NEAR[1]);
        P.rect(g, x, top, w, 1, NEAR[2]);
        const wx = x + 2;
        const wy = top + Math.round(shopH * 0.38);
        const wwid = Math.max(3, w - 4 - Math.max(3, Math.round(w * 0.2)));
        const inn = P.mix(P.mix(col, '#ffd27a', 0.5), INK, 0.5);
        const hi = P.mix(col, '#ffe9b0', 0.55);
        P.rect(g, wx, wy, wwid, street - wy - 1, inn);
        P.veil(g, wx, wy + 1, wwid, Math.max(1, Math.round((street - wy) * 0.45)), P.mix(hi, inn, 0.45), 0.55);
        P.rect(g, wx, wy, wwid, 1, hi); // tube du plafond
        for (let sx = wx + 1; sx < wx + wwid - 1; sx += 3) P.rect(g, sx, street - 3, 2, 2, P.mix(inn, INK, 0.55)); // étalage
        for (let mx = wx + Math.round(wwid / 3); mx < wx + wwid - 1; mx += Math.max(3, Math.round(wwid / 3))) P.rect(g, mx, wy, 1, street - wy - 1, NEAR[1]);
        if (wwid > 9) { // un client, de dos
          const cx = wx + 2 + ((i * 7) % (wwid - 6));
          P.rect(g, cx, street - 1 - 3 * u, 2 + (u - 1), 3 * u, '#14102a');
          P.rect(g, cx, street - 3 - 3 * u, 2, 2, '#14102a');
        }
        P.rect(g, wx, street - 2, wwid, 1, P.mix(inn, INK, 0.3));
        const dx = wx + wwid + 1;
        P.rect(g, dx, wy, Math.max(2, x + w - dx - 1), street - wy, '#1a1838'); // porte
        P.px(g, dx + 1, wy + Math.round((street - wy) / 2), '#ffd27a');
        // auvent rayé
        const [a1, a2] = AWN[i % AWN.length];
        const ay = wy - 2;
        for (let ax = x; ax < x + w; ax++) {
          P.px(g, ax, ay, ((ax - x) >> 1) % 2 ? a1 : a2);
          P.px(g, ax, ay + 1, ((ax - x) >> 1) % 2 ? P.mix(a1, INK, 0.4) : INK);
        }
        for (let ax = x; ax < x + w; ax += 2) P.px(g, ax, ay + 2, P.mix(a1, INK, 0.5));
        // lumière de la vitrine sur le trottoir
        P.veil(g, wx - 1, street, wwid + 2, curb - street, hi, 0.25);
        // enseigne au-dessus de l'auvent
        const s = neonSign(txt, col, { sc: 1 });
        const sx = x + Math.round((w - s.w) / 2);
        const sy = top - Math.round(s.h / 2) + 1;
        g.drawImage(s.off, sx, sy);
        st.signsStreet.push({ s, x: sx, y: sy, cx: x + w / 2, seed: i * 5 + 1, mode: i % 3 === 2 ? 'flick' : i % 4 === 3 ? 'blink' : 'steady', d: 0.7, refl: true });
        return { x, w, top: ay };
      };
      const shops = [];
      let si = rr.int(0, 9);
      let x = b.x0 + 2;
      while (x < b.x1 - 6) {
        const w = Math.round(rr.range(H * 0.12, H * 0.2));
        shops.push(shop(x, Math.min(w, b.x1 - x), si++));
        x += w + rr.int(1, 3);
      }
      // un chat sur l'auvent d'une boutique visible
      const cs = shops.find((s) => s.x > W * 0.18 && s.x + s.w < W * 0.82) || shops[Math.floor(shops.length / 2)];
      if (cs) {
        const cat = P.spr(CAT, { k: INK });
        const cx = cs.x + Math.round(cs.w * 0.6);
        g.drawImage(cat, cx, cs.top - CAT.length);
        st.catEyes = { x: cx + 1, y: cs.top - CAT.length + 3 };
      }

      // trottoir mouillé, bordure
      P.rect(g, b.x0, street, b.w, curb - street, '#141230');
      for (let x2 = b.x0; x2 < b.x1; x2 += 7) P.px(g, x2, street + 1, '#1f1c44');
      P.veil(g, b.x0, street, b.w, curb - street, '#2a2660', 0.2);
      P.rect(g, b.x0, curb - 1, b.w, 1, '#4a4680');
      P.rect(g, b.x0, curb, b.w, 1, '#06050e');
      // la chaussée
      P.rect(g, b.x0, curb + 1, b.w, b.y1 - curb, '#0b0a1a');
      for (let i = 0; i < W * roadH * 0.05; i++) P.px(g, rr.int(b.x0, b.x1), rr.int(curb + 2, b.y1), rr() < 0.5 ? '#121028' : '#08070f');
      const mid = curb + Math.round(roadH * 0.5);
      for (let x2 = Math.floor(b.x0 / 12) * 12; x2 < b.x1; x2 += 12) P.rect(g, x2, mid, 6, 1, '#2a2848');
      // passage piéton
      const zx = Math.round(W * 0.28);
      for (let i = 0; i < 6; i++) P.rect(g, zx + i * 3 * u, curb + 2, 2 * u - 1, roadH - 3, '#1a1836');
      // reflets des enseignes et des vitrines : traînées verticales ondulées
      for (const s of st.signsStreet) {
        const rw = Math.max(2, Math.min(s.s.w - s.s.pad * 2, 8 * u));
        const x0 = Math.round(s.cx - rw / 2);
        const len = Math.round(roadH * 0.85);
        P.veil(g, x0 - 1, curb + 1, rw + 2, len, P.mix(s.s.color, INK, 0.35), (px, py) => {
          const f = (py - curb) / len;
          const wob = Math.round(Math.sin(py * 0.9) * 1.2);
          const inside = px - wob >= x0 && px - wob < x0 + rw;
          return inside ? (1 - f) * 0.5 : 0;
        });
        st.refl.push({ x: x0, w: rw, y0: curb + 2, len, c: s.s.color, seed: s.seed });
      }
      // reflet de la grande enseigne : quatre bandes de couleur, à l'envers
      for (let i = 0; i < 4; i++) {
        const c = TUBE[ROWS[3 - i]];
        const y0 = curb + 2 + Math.round(i * roadH * 0.2);
        P.veil(g, hx - 3 * u, y0, 6 * u, Math.round(roadH * 0.18), P.mix(c, INK, 0.45), (px, py) => ((px + Math.round(Math.sin(py) * 1)) % 3 === 0 ? 0 : 0.32));
      }
      // plaques d'égout (vapeur) et flaques (ciel reflété)
      for (let i = 0; i < Math.max(2, Math.round(W / 120)); i++) {
        const mx = Math.round(W * (0.15 + 0.7 * ((i + 0.5) / Math.max(2, Math.round(W / 120)))) + rr.int(-10, 10));
        const my = curb + Math.round(roadH * rr.range(0.3, 0.75));
        P.ellipse(g, mx, my, 3 * u, u, '#1f1c40');
        P.rect(g, mx - 2 * u, my, 4 * u + 1, 1, '#08070f');
        st.manholes.push({ x: mx, y: my });
      }
      for (let i = 0; i < Math.max(2, Math.round(W / 70)); i++) {
        const px2 = rr.int(Math.round(W * 0.05), Math.round(W * 0.95));
        const py2 = curb + Math.round(roadH * rr.range(0.2, 0.9));
        const rx = rr.int(5, 12) * u;
        const ry = Math.max(1, Math.round(rx * 0.22));
        P.ellipse(g, px2, py2, rx, ry, '#120e2e');
        P.veil(g, px2 - rx, py2 - ry, rx * 2 + 1, ry * 2 + 1, '#3a2266', (qx, qy) => ((qx - px2) ** 2 / (rx * rx) + (qy - py2) ** 2 / (ry * ry + 0.5) < 1 ? 0.5 : 0));
        P.px(g, px2 - Math.round(rx * 0.4), py2 - Math.max(0, ry - 1), '#8a7ac8');
        st.puddles.push({ x: px2, y: py2, rx, ry });
      }
    });

    // --- premier plan : réverbère, câbles et guirlande, gouttière
    st.lamp = null;
    st.bulbs = [];
    st.dripPts = [];
    st.front = S.layer(1.2, (g, b) => {
      const lx = Math.round(W * 0.07);
      const ly = Math.round(H * 0.5);
      P.rect(g, lx, ly, 2 * u, b.y1 - ly, INK);
      P.rect(g, lx + 2 * u - 1, ly, 1, b.y1 - ly, '#1a1838');
      P.rect(g, lx - u, ly + Math.round(H * 0.1), 4 * u, 2, INK);
      const arm = Math.round(H * 0.07);
      P.rect(g, lx, ly, arm, u, INK);
      P.rect(g, lx + arm - 2, ly, 5 * u, 2 * u, INK);
      st.lamp = { x: lx + arm - 2 + Math.round(5 * u / 2), y: ly + 2 * u, w: 5 * u };
      // cône de lumière du réverbère
      const lh = street - ly;
      P.veil(g, st.lamp.x - lh, ly + 2 * u, lh * 2, lh, '#ffd27a', (x, y) => {
        const f = (y - ly) / lh;
        const dx = Math.abs(x - st.lamp.x) / (2 + f * lh * 0.45);
        return dx < 1 ? (1 - dx) * (1 - f) * 0.18 : 0;
      });
      // câbles en chaînette, du coin gauche vers la droite
      const cable = (xa, ya, xb, yb, sag, lights) => {
        let last = null;
        for (let x = xa; x <= xb; x++) {
          const f = (x - xa) / (xb - xa);
          const y = Math.round(ya + (yb - ya) * f + Math.sin(f * Math.PI) * sag);
          P.px(g, x, y, INK);
          if (last !== null && Math.abs(y - last) > 1) P.rect(g, x, Math.min(y, last), 1, Math.abs(y - last), INK);
          last = y;
          if (lights && (x - xa) % (5 * u) === 2) { st.bulbs.push({ x, y: y + 1, i: st.bulbs.length }); P.px(g, x, y + 1, '#1a1838'); }
          if ((x - xa) % 23 === 11) st.dripPts.push({ x, y: y + 1 });
        }
      };
      cable(b.x0, Math.round(H * 0.02), b.x1, Math.round(H * 0.05), Math.round(H * 0.07), false);
      cable(b.x0, Math.round(H * 0.1), Math.round(W * 0.62), -2, Math.round(H * 0.05), true);
      // gouttière à droite
      const gx = W - Math.max(3, Math.round(W * 0.02));
      P.rect(g, gx, b.y0, 2 * u, b.y1 - b.y0, INK);
      for (let y = Math.round(H * 0.15); y < H; y += Math.round(H * 0.2)) P.rect(g, gx - 1, y, 2 * u + 2, 2, INK);
      // bord de trottoir au tout premier plan
      const fy = H - Math.max(2, Math.round(H * 0.02));
      P.rect(g, b.x0, fy, b.w, b.y1 - fy, INK);
      P.rect(g, b.x0, fy, b.w, 1, '#1f1c44');
    });

    // --- éléments vivants
    st.airship = airship(big);
    st.ship = { x: r.range(-st.airship.w, W), y: Math.round(H * 0.15), v: big ? 3.5 : 2.2 };
    st.plane = { x: r.range(0, W), y: Math.round(H * 0.045), v: big ? 9 : 5 };
    const sets = big ? [CAR, VAN] : [CAR_S, VAN_S];
    st.fleet = PAINT.flatMap((p, i) => [vehicle(sets[i === 2 ? 0 : i % 2], p)]);
    st.beam = big ? beam(26, 5) : beam(12, 2);
    st.streakY = streak('#fff3c0', Math.round(roadH * 0.5), u);
    st.streakR = streak('#ff3c4f', Math.round(roadH * 0.4), u);
    st.lanes = [curb + Math.round(roadH * 0.36), curb + Math.round(roadH * 0.72)];
    st.cars = Array.from({ length: W < 200 ? 2 : W < 500 ? 4 : 5 }, (_, i) => {
      const lane = i % 2;
      const sp = (big ? r.range(28, 55) : r.range(12, 24)) * (lane ? 1 : -1);
      return { lane, x: r.range(0, W), v: sp, img: st.fleet[i % st.fleet.length] };
    });
    const umb = [['#ff4fa0', '#ffb0d8'], ['#4fc8ff', '#c0f0ff'], ['#ffe14f', '#fff6b0']];
    st.peds = Array.from({ length: W < 200 ? 1 : 2 }, (_, i) => {
      const [c1, c2] = umb[i % umb.length];
      const frames = (big ? PED : PED_S).map((rows) => P.outline(P.spr(rows, { u: c1, U: c2, h: '#8a86b0', s: '#5a4a5a', c: '#2a2650', l: '#141228' }), INK));
      return { x: r.range(0, W), v: (i ? -1 : 1) * (big ? 7 : 4), fr: frames.map((f) => pair(f)), ph: r.range(0, 3) };
    });
    st.lampGlow = glow(big ? 7 : 4, '#ffd27a', 0.8);
    st.beaconGlow = glow(big ? 3 : 2, '#ff3c4f', 0.9);
    st.glows = new Map();

    // pluie (préallouée pour le maximum de l'orage)
    const nFar = Math.round((W * H) / 520);
    const nNear = Math.round((W * H) / 900);
    st.rainFar = Array.from({ length: nFar * 2 }, () => ({ x: r.range(-20, W + 20), y: r.range(-10, H), v: r.range(90, 130) * (big ? 1 : 0.6) }));
    st.rainNear = Array.from({ length: nNear * 2 }, () => ({ x: r.range(-20, W + 20), y: r.range(-10, H), v: r.range(170, 230) * (big ? 1 : 0.6), gy: r.range(street, H), len: r.int(3, big ? 7 : 4) }));
    st.nFar = nFar;
    st.nNear = nNear;

    st.steam = S.emitter({
      max: 60, rate: 7, warm: 3,
      spawn: (p) => {
        const m = st.manholes[(Math.random() * st.manholes.length) | 0] || { x: W / 2, y: H };
        p.x = m.x + (Math.random() - 0.5) * 6; p.y = m.y; p.vx = 2 + Math.random() * 4; p.vy = -(4 + Math.random() * 6) * (big ? 1 : 0.6);
        p.life = p.max = 1.4 + Math.random() * 1.6; p.c = Math.random() < 0.3 ? '#6a4a8a' : '#3a3668';
      },
      draw: (g, p, x, y) => {
        const k2 = 1 - p.life / p.max;
        const s = 1 + Math.floor(k2 * (big ? 4 : 2));
        g.fillStyle = p.c;
        for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) if ((dx + dy + (k2 > 0.6 ? 1 : 0)) % 2 === 0) g.fillRect(x + dx, y - dy, 1, 1);
      },
    });
    st.sparks = S.emitter({
      max: 320, rate: 0, spawn: () => {},
      tick: (p, dt) => { p.vy += 40 * dt; p.vx *= 1 - dt * 0.8; },
      draw: (g, p, x, y) => {
        if (p.life < 0.25 && Math.floor(p.age * 20) % 2) return;
        g.fillStyle = p.life > p.max * 0.7 ? '#ffffff' : p.c;
        g.fillRect(x, y, 1, 1);
      },
    });
    st.drips = S.emitter({
      max: 30, rate: 3,
      spawn: (p) => {
        const d = st.dripPts[(Math.random() * st.dripPts.length) | 0] || { x: 0, y: 0 };
        p.x = d.x; p.y = d.y; p.vy = 4; p.life = 1.6;
      },
      tick: (p, dt) => { p.vy += 160 * dt; },
      draw: (g, p, x, y) => { g.fillStyle = RAIN[2]; g.fillRect(x, y, 1, 2); },
    });
    return st;
  },

  pulse(S, st, kind, data) {
    if (S.reduced) return; // image fixe : aucun éclat ne doit rester allumé
    const d = data || {};
    if (kind === 'roll') {
      st.chase = 1.6; st.shiver = 0.3; st.dieRoll = 0.9;
      st.dieNext = d.v >= 1 && d.v <= 6 ? d.v : 1 + ((Math.random() * 6) | 0);
    }
    if (kind === 'mark') for (const row of d.rows || []) if (row in st.flare) st.flare[row] = Math.max(st.flare[row], 1.5);
    if (kind === 'close') {
      const row = d.row in st.flare ? d.row : 'rose';
      st.flare[row] = 3.4;
      st.shift = { c: TUBE[row], t: 2.8 };
      strike(S, st, TUBE[row]);
      const L = st.hero.letters[ROWS.indexOf(row)];
      const [ox, oy] = S.par(0.4);
      st.sparks.add(st.big ? 50 : 24, (p) => {
        const a = Math.random() * 6.283;
        const v = (st.big ? 40 : 18) * (0.3 + Math.random() * 0.7);
        p.x = L.cx + ox; p.y = L.cy + oy; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v - 10; p.life = p.max = 0.6 + Math.random() * 0.8; p.c = TUBE[row];
      });
    }
    if (kind === 'penalty') {
      const cx = S.W * (0.2 + Math.random() * 0.6);
      const half = S.W * 0.2;
      st.black = { x0: cx - half, x1: cx + half, t: 1.8 };
      strike(S, st, '#e8e0ff');
      st.sparks.add(st.big ? 30 : 14, (p) => {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
        const v = (st.big ? 36 : 16) * (0.4 + Math.random() * 0.6);
        p.x = cx; p.y = S.H * 0.42; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v; p.life = p.max = 0.5 + Math.random() * 0.6; p.c = Math.random() < 0.5 ? '#ffe14f' : '#7adfff';
      });
    }
    if (kind === 'win') { st.party = 7; st.chase = 7; }
    if (kind === 'over') st.party = Math.max(st.party, 3);
  },

  frame(g, S, st) {
    const { W, H, t, dt } = S;
    const { big, u } = st;
    const storm = P.clamp(S.p.storm ?? 0.15);
    const lim = 0.1 + 0.42 * P.clamp(S.p.glow ?? 0.45);
    const party = st.party > 0;
    if (party) { st.party -= dt; st.partyT += dt; }
    const bl = st.black;
    if (bl) { bl.t -= dt; if (bl.t <= 0) st.black = null; }
    const dark = (x, i) => bl && x >= bl.x0 && x < bl.x1 && (bl.t > 0.55 || P.hash(i, Math.floor(t * 18)) > bl.t * 1.6);
    if (st.shift) { st.shift.t -= dt; if (st.shift.t <= 0) st.shift = null; }
    for (const row of ROWS) if (st.flare[row] > 0) st.flare[row] = Math.max(0, st.flare[row] - dt);
    if (st.chase > 0) st.chase -= dt;
    if (st.shiver > 0) st.shiver -= dt;
    // éclairs spontanés, plus fréquents dans l'orage
    if (!st.bolt && dt > 0 && Math.random() < dt * (0.012 + storm * 0.1)) strike(S, st);

    // ciel, éclair, nuages, dirigeable, avion
    S.blit(g, st.sky);
    if (st.bolt) {
      const b = st.bolt;
      b.t -= dt;
      const vis = b.t > 0.3 || (b.t > 0.12 && b.t < 0.2);
      if (vis) {
        g.globalAlpha = 0.22;
        g.fillStyle = '#9a8ae0';
        g.fillRect(0, 0, W, st.street);
        g.globalAlpha = 1;
        for (const pts of [b.pts, b.br]) {
          for (let i = 0; i + 1 < pts.length; i++) {
            P.line(g, pts[i][0] + 1, pts[i][1], pts[i + 1][0] + 1, pts[i + 1][1], b.color);
            P.line(g, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], '#ffffff');
          }
        }
      }
      if (b.t <= 0) st.bolt = null;
    }
    S.scroll(g, st.cloudsHi, t * (1.5 + storm * 3), 0, 0.03);
    const sh = st.ship;
    sh.x += sh.v * dt;
    if (sh.x > W + 10) sh.x = -st.airship.w - 20;
    {
      const [ox, oy] = S.par(0.06);
      const x = Math.round(sh.x) + ox;
      const y = Math.round(sh.y + Math.sin(t * 0.6) * 1.5) + oy;
      const A = st.airship;
      g.drawImage(A.c, x, y);
      const sc = A.screen;
      const msg = party ? 'BRAVO ! BRAVO !' : 'PLUIE  NUIT  NEON  DES  ';
      const tw = P.textW(msg);
      g.save();
      g.beginPath();
      g.rect(x + sc.x, y + sc.y, sc.w, 5);
      g.clip();
      const col = party ? NEONS[Math.floor(t * 6) % NEONS.length] : TUBE.rose;
      const off = Math.floor((t * 8) % (tw + 6));
      P.text(g, msg, x + sc.x + sc.w - off, y + sc.y, col);
      P.text(g, msg, x + sc.x + sc.w - off + tw + 6, y + sc.y, col);
      g.restore();
      if (Math.floor(t * 1.5) % 2) { g.fillStyle = '#ff3c4f'; g.fillRect(x + 1, y + 4, 1, 1); }
    }
    const pl = st.plane;
    pl.x += pl.v * dt;
    if (pl.x > W + 20) pl.x = -20;
    {
      const [ox, oy] = S.par(0.04);
      g.fillStyle = Math.floor(t * 2) % 2 ? '#ffffff' : '#ff3c4f';
      g.fillRect(Math.round(pl.x) + ox, pl.y + oy, 1, 1);
      if (Math.floor(t * 2.6) % 3 === 0) { g.fillStyle = '#7adfff'; g.fillRect(Math.round(pl.x) + ox - 3, pl.y + oy, 1, 1); }
    }
    S.scroll(g, st.cloudsLo, t * (3 + storm * 6) + 90, H * 0.19, 0.05);

    // projecteurs de la fête
    if (party) {
      g.globalAlpha = 0.13;
      for (let i = 0; i < 2; i++) {
        const sx = W * (0.3 + 0.4 * i);
        const a = -Math.PI / 2 + Math.sin(st.partyT * 0.9 + i * 2.1) * 0.55;
        const L = H;
        const spread = 0.07;
        P.poly(g, [[sx, st.street], [sx + Math.cos(a - spread) * L, st.street + Math.sin(a - spread) * L], [sx + Math.cos(a + spread) * L, st.street + Math.sin(a + spread) * L]], i ? '#c8b0ff' : '#ffb0d8');
      }
      g.globalAlpha = 1;
    }

    S.blit(g, st.far);
    {
      const [ox, oy] = S.par(0.08);
      g.fillStyle = '#ff3c4f';
      for (const bcn of st.farBeacons) if (Math.sin(t * 2.2 + bcn.ph) > 0.4) g.fillRect(bcn.x + ox, bcn.y + oy, 1, 1);
    }
    // pluie lointaine
    const slant = 0.22 + storm * 0.25;
    {
      const n = Math.min(st.rainFar.length, Math.round(st.nFar * (1 + storm)));
      g.fillStyle = RAIN[0];
      for (let i = 0; i < n; i++) {
        const d = st.rainFar[i];
        d.y += d.v * dt;
        d.x -= d.v * slant * dt;
        if (d.y > H) { d.y -= H + 10; d.x = Math.random() * (W + 40); }
        if (d.x < -10) d.x += W + 30;
        const x = Math.round(d.x);
        const y = Math.round(d.y);
        g.fillRect(x, y, 1, 2);
        g.fillRect(x + 1, y - 2, 1, 2);
      }
    }

    // fenêtres et enseignes d'un plan
    const wins = (grp) => {
      const [ox, oy] = S.par(grp.depth);
      const lm = lim * (grp.k || 1);
      const slot = Math.floor(t * 0.15);
      const tvk = Math.floor(t * 5);
      const L = grp.list;
      for (let i = 0; i < L.length; i++) {
        const w = L[i];
        let on = w.th < lm;
        if (P.hash(i, slot + w.ph, grp.seed) < 0.035) on = !on;
        if (!on) continue;
        const x = w.x + ox;
        if (bl && dark(x, i)) continue;
        g.fillStyle = w.tv ? TV[(P.hash(i, tvk) * 4) | 0] : w.c;
        g.fillRect(x, w.y + oy, w.w, w.h);
        if (w.bl) { g.fillStyle = '#5a3a2a'; g.fillRect(x, w.y + oy, w.w, 1); }
      }
    };
    const variant = (s, col) => {
      if (col === s.s.color) return s.s.on;
      s.v ||= new Map();
      let c = s.v.get(col);
      if (!c) { c = s.s.make(col); s.v.set(col, c); }
      return c;
    };
    const signs = (list) => {
      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        const [ox, oy] = S.par(s.d);
        if (bl && dark(s.cx + ox, i + 500)) continue;
        let on = s.mode === 'flick' ? flick(t, s.seed) : s.mode === 'blink' ? Math.floor(t * 1.2 + s.seed) % 3 !== 0 : true;
        if (party) on = true;
        if (!on) continue;
        let col = s.s.color;
        if (party) col = NEONS[(i + Math.floor(st.partyT * 4)) % NEONS.length];
        else if (st.shift && Math.floor(st.shift.t * 10) % 7) col = st.shift.c;
        g.drawImage(variant(s, col), s.x + ox, s.y + oy);
      }
    };
    const beacons = (depth) => {
      const [ox, oy] = S.par(depth);
      for (const bcn of st.beacons) {
        if (bcn.d !== depth) continue;
        if (Math.sin(t * 2.6 + bcn.ph) < 0.3) continue;
        g.fillStyle = '#ff3c4f';
        if (bcn.big) g.drawImage(st.beaconGlow, bcn.x + ox - (st.beaconGlow.width >> 1), bcn.y + oy - (st.beaconGlow.height >> 1));
        g.fillRect(bcn.x + ox, bcn.y + oy, 1, 1);
      }
    };

    S.blit(g, st.mid);
    wins(st.winMid);
    signs(st.signsMid);
    beacons(0.22);

    // le héros
    S.blit(g, st.heroL);
    wins(st.winHero);
    signs(st.signsHero);
    beacons(0.4);
    {
      const [ox, oy] = S.par(0.4);
      const hs = st.hero;
      const sk = party ? 2 : Math.floor(t * (st.chase > 0 ? 16 : 5));
      for (let i = 0; i < hs.bulbs.length; i++) {
        const [x, y] = hs.bulbs[i];
        if (bl && dark(x + ox, 900)) continue;
        const on = party ? (i + Math.floor(st.partyT * 12)) % 2 === 0 : (i + sk) % 3 === 0;
        if (!on) continue;
        g.fillStyle = party ? NEONS[i % NEONS.length] : '#ffe9b0';
        g.fillRect(x + ox, y + oy, 1, 1);
      }
      for (let i = 0; i < 4; i++) {
        const L = hs.letters[i];
        const fl = st.flare[L.row];
        let on = fl > 0 || party || flick(t + i * 1.7, 7 + i * 13, i === 2 ? 2.3 : 4.1 + i);
        if (!fl && bl && dark(L.cx + ox, 901)) on = false;
        if (st.shiver > 0 && Math.floor(t * 20 + i) % 2) on = false;
        if (!on) continue;
        g.drawImage(L.on, L.x + ox, L.y + oy);
        if (fl > 0) {
          g.globalAlpha = Math.min(1, fl) * (Math.floor(t * 14) % 2 ? 1 : 0.7);
          g.drawImage(L.hot, L.x + ox, L.y + oy);
          g.globalAlpha = 1;
        }
      }
      // le dé de néon : il roule quand on lance
      const D = st.die;
      if (D && !(bl && dark(D.x + ox, 902))) {
        let v = st.dieVal;
        if (st.dieRoll > 0) {
          st.dieRoll -= dt;
          v = 1 + (Math.floor(t * 14) % 6);
          if (st.dieRoll <= 0) st.dieVal = st.dieNext;
        }
        const jig = st.dieRoll > 0 ? (Math.floor(t * 20) % 2) : 0;
        g.drawImage(D.on, D.x - 4 + ox, D.y - 4 + oy - jig);
        const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
        const q = Math.floor(D.s / 4);
        const ps = big ? 2 : 1;
        g.fillStyle = party ? NEONS[Math.floor(st.partyT * 5) % NEONS.length] : TUBE.rose;
        for (const p of PIPS[v]) {
          const cx = D.x + q * (1 + (p % 3)) - (ps >> 1);
          const cy = D.y + q * (1 + Math.floor(p / 3)) - (ps >> 1) - jig;
          g.fillRect(cx + ox, cy + oy, ps, ps);
        }
      }
      // silhouettes sur la passerelle
      if (st.bridge) {
        const B = st.bridge;
        g.fillStyle = '#0b0a1e';
        for (const wk of st.walkers) {
          wk.f += (wk.v * dt) / Math.max(10, B.x1 - B.x0);
          if (wk.f > 1 || wk.f < 0) { wk.v = -wk.v; wk.f = P.clamp(wk.f); }
          const x = Math.round(B.x0 + (B.x1 - B.x0) * wk.f) + ox;
          g.fillRect(x, B.y - 2 * u + oy, 1, 2 * u);
          g.fillRect(x, B.y - 2 * u - 1 + oy, 1, 1);
        }
      }
    }

    // le viaduc et le métro aérien
    S.blit(g, st.viaduct);
    {
      st.trainWait -= dt;
      if (!st.train && st.trainWait <= 0 && dt > 0) {
        const dir = Math.random() < 0.5 ? 1 : -1;
        const w = st.trainImg.w;
        st.train = { dir, x: dir > 0 ? -w - 4 : W + 4, v: dir * (big ? 70 : 34) };
      }
      const T = st.train;
      if (T) {
        T.x += T.v * dt;
        const [ox, oy] = S.par(0.5);
        const img = T.dir > 0 ? st.trainImg.r : st.trainImg.l;
        const x = Math.round(T.x) + ox;
        const y = st.trackY - img.height + oy;
        g.drawImage(img, x, y);
        if (Math.random() < dt * 2.5) {
          const sx = T.x + Math.random() * st.trainImg.w;
          st.sparks.add(4, (p) => { p.x = sx; p.y = y - oy + 1; p.vx = (Math.random() - 0.5) * 20; p.vy = -8 - Math.random() * 10; p.life = p.max = 0.3 + Math.random() * 0.3; p.c = '#bff0ff'; });
        }
        if (T.x > W + 20 || T.x < -st.trainImg.w - 20) { st.train = null; st.trainWait = 9 + Math.random() * 10; }
      }
    }

    // la rue
    S.blit(g, st.streetL);
    wins(st.winNear);
    signs(st.signsStreet);
    const [nx, ny] = S.par(0.7);
    // miroitement des reflets
    {
      const k2 = Math.floor(t * 9);
      for (let i = 0; i < st.refl.length; i++) {
        const R = st.refl[i];
        for (let j = 0; j < 3; j++) {
          const hy = P.hash(i * 7 + j, k2, 11);
          const y = R.y0 + Math.round(hy * R.len * 0.8);
          const x = R.x + Math.round(P.hash(i, k2 + j, 5) * R.w) - 1;
          g.fillStyle = R.c;
          g.fillRect(x + nx, y + ny, 1 + ((hy * 3) | 0), 1);
        }
      }
    }
    // chat : il cligne des yeux
    if (st.catEyes && (t % 4.3) > 0.18) {
      g.fillStyle = '#c8ff6a';
      g.fillRect(st.catEyes.x + nx, st.catEyes.y + ny, 1, 1);
      g.fillRect(st.catEyes.x + 2 + nx, st.catEyes.y + ny, 1, 1);
    }
    // voitures, phares, reflets
    for (const lane of [0, 1]) {
      const ly = st.lanes[lane];
      for (const car of st.cars) {
        if (car.lane !== lane) continue;
        car.x += car.v * dt;
        const img = car.img;
        if (car.v > 0 && car.x > W + 40) { car.x = -img.w - 10 - Math.random() * W * 0.6; car.img = st.fleet[(Math.random() * st.fleet.length) | 0]; }
        if (car.v < 0 && car.x < -img.w - 40) { car.x = W + 10 + Math.random() * W * 0.6; car.img = st.fleet[(Math.random() * st.fleet.length) | 0]; }
        const face = car.v > 0 ? 1 : -1;
        const x = Math.round(car.x) + nx;
        const y = ly - img.h + ny;
        g.globalAlpha = 0.45;
        g.drawImage(face > 0 ? img.ref.r : img.ref.l, x, ly + ny);
        g.drawImage(st.streakY, face > 0 ? x + img.w - 2 : x + 1, ly + 1 + ny);
        g.drawImage(st.streakR, face > 0 ? x + 1 : x + img.w - 2, ly + 1 + ny);
        g.globalAlpha = 0.4;
        const B = st.beam;
        if (face > 0) g.drawImage(B.r, x + img.w - 1, y + img.h - 4 - B.half);
        else g.drawImage(B.l, x - B.len + 1, y + img.h - 4 - B.half);
        g.globalAlpha = 1;
        g.drawImage(face > 0 ? img.r : img.l, x, y);
      }
    }
    // passants sous leur parapluie
    for (const p of st.peds) {
      p.x += p.v * dt;
      if (p.x > W + 12) p.x = -12;
      if (p.x < -12) p.x = W + 12;
      const f = p.fr[Math.floor(t * 4 + p.ph) % 2];
      const img = p.v > 0 ? f.r : f.l;
      const x = Math.round(p.x) + nx;
      const y = st.street + Math.round((st.curb - st.street) * 0.6) - img.height + ny;
      g.drawImage(img, x, y);
      g.globalAlpha = 0.22;
      g.save();
      g.translate(x, y + img.height * 2);
      g.scale(1, -1);
      g.drawImage(img, 0, 0);
      g.restore();
      g.globalAlpha = 1;
    }
    st.steam.step(dt);
    st.steam.draw(g, 0.7);
    // ronds dans les flaques
    if (dt > 0 && st.puddles.length && Math.random() < dt * 8) {
      const pd = st.puddles[(Math.random() * st.puddles.length) | 0];
      st.ripples.push({ x: pd.x + (Math.random() - 0.5) * pd.rx * 1.4, y: pd.y + (Math.random() - 0.5) * pd.ry, t: 0 });
    }
    g.fillStyle = '#8a8ad0';
    for (let i = st.ripples.length - 1; i >= 0; i--) {
      const rp = st.ripples[i];
      rp.t += dt;
      if (rp.t > 0.6) { st.ripples.splice(i, 1); continue; }
      const rr = Math.round(rp.t * (big ? 8 : 5));
      const x = Math.round(rp.x) + nx;
      const y = Math.round(rp.y) + ny;
      g.fillRect(x - rr, y, 1, 1);
      g.fillRect(x + rr, y, 1, 1);
      if (rr > 1) { g.fillRect(x - (rr >> 1), y - 1, rr, 1); g.fillRect(x - (rr >> 1), y + 1, rr, 1); }
    }

    // pluie proche et éclaboussures
    {
      const n = Math.min(st.rainNear.length, Math.round(st.nNear * (1 + storm)));
      g.fillStyle = RAIN[1];
      for (let i = 0; i < n; i++) {
        const d = st.rainNear[i];
        d.y += d.v * dt;
        d.x -= d.v * slant * dt;
        if (d.y > d.gy) {
          if (dt > 0 && st.splashes.length < 40) st.splashes.push({ x: d.x, y: d.gy, t: 0 });
          d.y = -Math.random() * 20;
          d.x = Math.random() * (W + 60);
          d.gy = st.street + Math.random() * (H - st.street);
        }
        if (d.x < -10) d.x += W + 40;
        const x = Math.round(d.x);
        const y = Math.round(d.y);
        for (let j = 0; j < d.len; j++) g.fillRect(x + Math.round(j * slant), y - j, 1, 1);
      }
      g.fillStyle = RAIN[2];
      for (let i = st.splashes.length - 1; i >= 0; i--) {
        const s = st.splashes[i];
        s.t += dt;
        if (s.t > 0.14) { st.splashes.splice(i, 1); continue; }
        const k3 = s.t < 0.07 ? 1 : 2;
        const x = Math.round(s.x);
        const y = Math.round(s.y);
        g.fillRect(x - k3, y - k3, 1, 1);
        g.fillRect(x + k3, y - k3, 1, 1);
      }
    }

    // premier plan
    S.blit(g, st.front);
    {
      const [ox, oy] = S.par(1.2);
      const Lm = st.lamp;
      if (Lm && (party || flick(t, 23, 6.3))) {
        g.drawImage(st.lampGlow, Lm.x + ox - (st.lampGlow.width >> 1), Lm.y + oy - (st.lampGlow.height >> 1) + 1);
        g.fillStyle = '#fff3c0';
        g.fillRect(Lm.x + ox - (Lm.w >> 1) + 1, Lm.y + oy - 1, Lm.w - 2, 1);
      }
      const tw = Math.floor(t * 3);
      for (const b of st.bulbs) {
        const c = NEONS[(b.i + (party ? Math.floor(st.partyT * 8) : 0)) % NEONS.length];
        if (!party && P.hash(b.i, tw, 9) < 0.18) continue;
        g.fillStyle = c;
        g.fillRect(b.x + ox, b.y + oy, 1, big ? 2 : 1);
      }
      st.drips.step(dt);
      st.drips.draw(g, 1.2);
    }

    // étincelles (surtension, caténaire, fête)
    if (party && dt > 0 && Math.random() < dt * 3.5) {
      const x = W * (0.1 + Math.random() * 0.8);
      const y = H * (0.1 + Math.random() * 0.25);
      const c = NEONS[(Math.random() * NEONS.length) | 0];
      st.sparks.add(big ? 26 : 12, (p) => {
        const a = Math.random() * 6.283;
        const v = (big ? 34 : 15) * (0.4 + Math.random() * 0.6);
        p.x = x; p.y = y; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v; p.life = p.max = 0.6 + Math.random() * 0.6; p.c = c;
      });
    }
    st.sparks.step(dt);
    st.sparks.draw(g, 0);

    // lumière de l'éclair sur toute la rue, teinte de la surtension
    if (st.bolt && st.bolt.t > 0.3) { g.globalAlpha = 0.08; g.fillStyle = '#c8c0ff'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    if (st.shift && st.shift.t > 2.4) { g.globalAlpha = (st.shift.t - 2.4) * 0.3; g.fillStyle = st.shift.c; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  },
};
