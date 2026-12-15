/* PIXEL TABLE — boîte à outils pixel art : tout ce qui s'affiche est dessiné par le code.
   Hasard déterministe, couleurs, tramage, formes nettes, sprites, paysages, textures, police bitmap.
   Les fonctions qui écrivent pixel par pixel (paint, vgrad, ball…) respectent g.translate(). */

// ---------------------------------------------------------------------------
// Hasard déterministe et bruits
// ---------------------------------------------------------------------------
export function rng(seed = 1) {
  let a = (seed >>> 0) || 0x9e3779b9;
  const f = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (lo, hi) => lo + f() * (hi - lo);
  f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.chance = (p) => f() < p;
  f.sign = () => (f() < 0.5 ? -1 : 1);
  return f;
}

export function hash(x, y = 0, seed = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul((seed | 0) + 1, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const smooth = (t) => t * t * (3 - 2 * t);

export function noise1(x, seed = 0) {
  const i = Math.floor(x);
  const f = smooth(x - i);
  return hash(i, 0, seed) * (1 - f) + hash(i + 1, 0, seed) * f;
}

export function fbm1(x, seed = 0, oct = 4) {
  let v = 0;
  let amp = 0.5;
  let norm = 0;
  for (let o = 0; o < oct; o++) {
    v += noise1(x, seed + o * 101) * amp;
    norm += amp;
    x *= 2;
    amp *= 0.5;
  }
  return v / norm;
}

export function noise2(x, y, seed = 0) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = smooth(x - xi);
  const fy = smooth(y - yi);
  const a = hash(xi, yi, seed);
  const b = hash(xi + 1, yi, seed);
  const c = hash(xi, yi + 1, seed);
  const d = hash(xi + 1, yi + 1, seed);
  return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
}

export function fbm2(x, y, seed = 0, oct = 3) {
  let v = 0;
  let amp = 0.5;
  let norm = 0;
  for (let o = 0; o < oct; o++) {
    v += noise2(x, y, seed + o * 57) * amp;
    norm += amp;
    x *= 2;
    y *= 2;
    amp *= 0.5;
  }
  return v / norm;
}

export const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------------------
// Couleurs
// ---------------------------------------------------------------------------
const RGB = new Map();
export function rgb(c) {
  let v = RGB.get(c);
  if (!v) {
    let h = String(c).replace('#', '');
    if (h.length === 3) h = h.split('').map((x) => x + x).join('');
    v = [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0];
    RGB.set(c, v);
  }
  return v;
}
export const hex = (r, g, b) => '#' + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
export function mix(a, b, t) {
  const A = rgb(a);
  const B = rgb(b);
  return hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
}
// k > 0 éclaircit, k < 0 assombrit
export const shade = (c, k) => (k >= 0 ? mix(c, '#ffffff', k) : mix(c, '#000000', -k));
export const rgba = (c, a) => {
  const [r, g, b] = rgb(c);
  return `rgba(${r},${g},${b},${a})`;
};
// n couleurs interpolées le long d'une liste d'étapes
export function ramp(stops, n) {
  return Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0 : (i / (n - 1)) * (stops.length - 1);
    const k = Math.min(stops.length - 2, Math.floor(t));
    return mix(stops[k], stops[k + 1], t - k);
  });
}

// ---------------------------------------------------------------------------
// Canvas
// ---------------------------------------------------------------------------
export function mk(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  // rendu logiciel : nos canvas sont petits, et on y lit / écrit souvent pixel par pixel
  const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingEnabled = false;
  return [c, g];
}
export const url = (c) => c.toDataURL();

// Tramage ordonné 4×4 : seuil dans ]0, 1[
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x, y) => (B4[((y & 3) << 2) | (x & 3)] + 0.5) / 16;

// Écrit une zone pixel par pixel : fn(x, y) -> couleur '#rrggbb', ou null pour ne pas toucher au pixel
export function paint(g, x, y, w, h, fn) {
  const T = g.getTransform();
  const tx = Math.round(T.e);
  const ty = Math.round(T.f);
  x = Math.round(x);
  y = Math.round(y);
  const cw = g.canvas.width;
  const ch = g.canvas.height;
  const x0 = Math.max(0, x + tx);
  const y0 = Math.max(0, y + ty);
  const x1 = Math.min(cw, x + tx + Math.round(w));
  const y1 = Math.min(ch, y + ty + Math.round(h));
  if (x1 <= x0 || y1 <= y0) return;
  const img = g.getImageData(x0, y0, x1 - x0, y1 - y0);
  const d = img.data;
  let i = 0;
  for (let py = y0; py < y1; py++) {
    for (let px = x0; px < x1; px++, i += 4) {
      const c = fn(px - tx, py - ty);
      if (!c) continue;
      const v = rgb(c);
      d[i] = v[0];
      d[i + 1] = v[1];
      d[i + 2] = v[2];
      d[i + 3] = 255;
    }
  }
  g.putImageData(img, x0, y0);
}

const normStops = (stops) => stops.map((s, i) => (Array.isArray(s) ? s : [stops.length === 1 ? 0 : i / (stops.length - 1), s]));

// Dégradé vertical tramé entre des couleurs de palette. stops : ['#a', '#b'] ou [[0, '#a'], [0.4, '#b'], [1, '#c']]
// dither : 1 = transition sur toute la bande, 0 = bandes franches
export function vgrad(g, x, y, w, h, stops, { dither = 1 } = {}) {
  const st = normStops(stops);
  if (st.length === 1) { rect(g, x, y, w, h, st[0][1]); return; }
  y = Math.round(y);
  h = Math.round(h);
  paint(g, x, y, w, h, (px, py) => {
    const t = h <= 1 ? 0 : (py - y) / (h - 1);
    let i = 0;
    while (i < st.length - 2 && t > st[i + 1][0]) i++;
    const a = st[i];
    const b = st[i + 1];
    let f = clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]));
    if (dither < 1) f = (f - 0.5) / Math.max(dither, 1e-3) + 0.5;
    return f > bayer(px, py) ? b[1] : a[1];
  });
}

// Dégradé horizontal tramé
export function hgrad(g, x, y, w, h, stops, { dither = 1 } = {}) {
  const st = normStops(stops);
  x = Math.round(x);
  w = Math.round(w);
  paint(g, x, y, w, h, (px, py) => {
    const t = w <= 1 ? 0 : (px - x) / (w - 1);
    let i = 0;
    while (i < st.length - 2 && t > st[i + 1][0]) i++;
    const a = st[i];
    const b = st[i + 1];
    let f = clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]));
    if (dither < 1) f = (f - 0.5) / Math.max(dither, 1e-3) + 0.5;
    return f > bayer(px, py) ? b[1] : a[1];
  });
}

// Voile tramé d'une couleur : couvre une part `amount` des pixels (0..1) ; amount peut être une fonction (x, y) -> 0..1
export function veil(g, x, y, w, h, color, amount = 0.5) {
  const fn = typeof amount === 'function' ? amount : () => amount;
  paint(g, x, y, w, h, (px, py) => (fn(px, py) > bayer(px, py) ? color : null));
}

// ---------------------------------------------------------------------------
// Formes nettes (sans anti-aliasing)
// ---------------------------------------------------------------------------
export function px(g, x, y, c) {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), 1, 1);
}
export function rect(g, x, y, w, h, c) {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
// contour de 1 px
export function box(g, x, y, w, h, c) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  g.fillStyle = c;
  g.fillRect(x, y, w, 1);
  g.fillRect(x, y + h - 1, w, 1);
  g.fillRect(x, y, 1, h);
  g.fillRect(x + w - 1, y, 1, h);
}
export function line(g, x0, y0, x1, y1, c, th = 1) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  g.fillStyle = c;
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  const o = Math.floor((th - 1) / 2);
  for (let n = 0; n < 4096; n++) {
    g.fillRect(x0 - o, y0 - o, th, th);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}
// disque plein
export function disc(g, cx, cy, r, c) {
  cx = Math.round(cx); cy = Math.round(cy);
  g.fillStyle = c;
  const r2 = r * r + r;
  for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++) {
    const q = r2 - dy * dy;
    if (q < 0) continue;
    const dx = Math.floor(Math.sqrt(q));
    g.fillRect(cx - dx, cy + dy, dx * 2 + 1, 1);
  }
}
// cercle (contour 1 px)
export function ring(g, cx, cy, r, c) {
  cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r);
  g.fillStyle = c;
  let x = r;
  let y = 0;
  let err = 1 - r;
  while (x >= y) {
    for (const [a, b] of [[x, y], [y, x], [-x, y], [-y, x], [x, -y], [y, -x], [-x, -y], [-y, -x]]) g.fillRect(cx + a, cy + b, 1, 1);
    y++;
    if (err < 0) err += 2 * y + 1;
    else { x--; err += 2 * (y - x) + 1; }
  }
}
export function ellipse(g, cx, cy, rx, ry, c) {
  cx = Math.round(cx); cy = Math.round(cy);
  g.fillStyle = c;
  for (let dy = -Math.ceil(ry); dy <= Math.ceil(ry); dy++) {
    const q = 1 - (dy * dy) / ((ry + 0.5) * (ry + 0.5));
    if (q < 0) continue;
    const dx = Math.floor((rx + 0.5) * Math.sqrt(q));
    g.fillRect(cx - dx, cy + dy, dx * 2 + 1, 1);
  }
}
// polygone plein : pts = [[x, y], …]
export function poly(g, pts, c) {
  g.fillStyle = c;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
  for (let y = Math.ceil(minY); y <= Math.floor(maxY); y++) {
    const xs = [];
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[(i + 1) % pts.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) xs.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const xa = Math.round(xs[k]);
      g.fillRect(xa, y, Math.max(1, Math.round(xs[k + 1]) - xa + 1), 1);
    }
  }
}
// sphère ombrée et tramée ; cols du plus sombre au plus clair
export function ball(g, cx, cy, r, cols, { lx = -0.5, ly = -0.6 } = {}) {
  cx = Math.round(cx); cy = Math.round(cy);
  const n = cols.length;
  paint(g, cx - r - 1, cy - r - 1, 2 * r + 3, 2 * r + 3, (x, y) => {
    const dx = x - cx;
    const dy = y - cy;
    if (dx * dx + dy * dy > r * r + r) return null;
    const l = clamp(0.5 + ((dx / (r + 0.5)) * lx + (dy / (r + 0.5)) * ly) * 0.75, 0, 0.999);
    const f = l * (n - 1);
    const i = Math.floor(f);
    return f - i > bayer(x, y) ? cols[Math.min(n - 1, i + 1)] : cols[i];
  });
}

// ---------------------------------------------------------------------------
// Sprites
// ---------------------------------------------------------------------------
// rows : lignes de caractères ; colors : { caractère: couleur } ; '.' et ' ' sont transparents
export function spr(rows, colors, scale = 1) {
  const [c, g] = mk(Math.max(...rows.map((r) => r.length)) * scale, rows.length * scale);
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const col = colors[row[x]];
      if (!col) continue;
      g.fillStyle = col;
      g.fillRect(x * scale, y * scale, scale, scale);
    }
  });
  return c;
}
// contour de 1 px autour des pixels opaques (le sprite grandit de 2 px)
export function outline(src, color = '#000', diag = false) {
  const w = src.width;
  const h = src.height;
  const [c, g] = mk(w + 2, h + 2);
  const s = src.getContext('2d').getImageData(0, 0, w, h).data;
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && s[(y * w + x) * 4 + 3] > 0;
  g.fillStyle = color;
  for (let y = -1; y <= h; y++) {
    for (let x = -1; x <= w; x++) {
      if (solid(x, y)) continue;
      if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)
        || (diag && (solid(x - 1, y - 1) || solid(x + 1, y - 1) || solid(x - 1, y + 1) || solid(x + 1, y + 1)))) {
        g.fillRect(x + 1, y + 1, 1, 1);
      }
    }
  }
  g.drawImage(src, 1, 1);
  return c;
}
export function flip(src) {
  const [c, g] = mk(src.width, src.height);
  g.translate(src.width, 0);
  g.scale(-1, 1);
  g.drawImage(src, 0, 0);
  return c;
}
export function scaled(src, k) {
  const [c, g] = mk(src.width * k, src.height * k);
  g.drawImage(src, 0, 0, c.width, c.height);
  return c;
}
// recolore les pixels opaques (a = force)
export function tint(src, color, a = 1) {
  const [c, g] = mk(src.width, src.height);
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.globalAlpha = a;
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}
// ombre portée décalée sous un sprite
export function dropShadow(src, color = 'rgba(0,0,0,.4)', dx = 1, dy = 1) {
  const [c, g] = mk(src.width + Math.abs(dx), src.height + Math.abs(dy));
  g.drawImage(tint(src, '#000'), Math.max(0, dx), Math.max(0, dy));
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'source-over';
  g.drawImage(src, Math.max(0, -dx), Math.max(0, -dy));
  return c;
}

// ---------------------------------------------------------------------------
// Police bitmap 3×5 (enseignes, étiquettes dans les décors et les textures)
// ---------------------------------------------------------------------------
const GLYPHS = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
  P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111',
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001',
  5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110',
  '.': '000000000000010', ',': '000000000010100', ':': '000010000010000', '!': '010010010000010', '?': '110001010000010',
  '-': '000000111000000', '+': '000010111010000', '×': '000101010101000', '/': '001001010100100', "'": '010010000000000',
  '(': '001010010010001', ')': '100010010010100', '=': '000111000111000', '%': '101001010100101', '>': '100010001010100',
  '<': '001010100010001', '*': '000101010101000', '#': '101111101111101', '°': '010101010000000', '_': '000000000000111',
};
const FOLD = { É: 'E', È: 'E', Ê: 'E', Ë: 'E', À: 'A', Â: 'A', Ä: 'A', Î: 'I', Ï: 'I', Ô: 'O', Ö: 'O', Ù: 'U', Û: 'U', Ü: 'U', Ç: 'C', '’': "'" };
export function textW(str, scale = 1, spacing = 1) {
  return String(str).length * (3 + spacing) * scale - spacing * scale;
}
// align : 'left' | 'center' | 'right' ; shadow : couleur d'ombre portée (1 px)
export function text(g, str, x, y, color, { scale = 1, align = 'left', spacing = 1, shadow = null } = {}) {
  const s = String(str).toUpperCase();
  const w = textW(s, scale, spacing);
  let ox = Math.round(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x);
  const draw = (dx, dy, col) => {
    g.fillStyle = col;
    let cx = ox + dx;
    for (const ch0 of s) {
      const ch = FOLD[ch0] || ch0;
      const gl = GLYPHS[ch];
      if (gl) {
        for (let i = 0; i < 15; i++) {
          if (gl[i] === '1') g.fillRect(cx + (i % 3) * scale, Math.round(y) + dy + Math.floor(i / 3) * scale, scale, scale);
        }
      }
      cx += (3 + spacing) * scale;
    }
  };
  if (shadow) draw(scale, scale, shadow);
  draw(0, 0, color);
  return w;
}

// ---------------------------------------------------------------------------
// Paysages
// ---------------------------------------------------------------------------
// Silhouette de relief. Renvoie le tableau des hauteurs (y de la surface pour chaque x de x0 à x1).
//   base : y moyen du pied des crêtes ; amp : hauteur max ; freq : étirement horizontal ; peak : 0 doux … 2 pics acérés
//   color : remplissage ; light / dark : versant éclairé (gauche) / à l'ombre (droite) ; snow : { color, line } (neige au-dessus de line)
export function ridge(g, o) {
  const {
    x0 = 0, x1, base, amp, seed = 1, freq = 0.02, oct = 4, bottom, color, light = null, dark = null,
    peak = 0, step = 1, snow = null, depth = 6,
  } = o;
  const n = Math.max(0, Math.round(x1 - x0));
  const ys = new Array(n);
  for (let i = 0; i < n; i++) {
    let v = fbm1((x0 + i) * freq, seed, oct);
    if (peak) v = Math.pow(1 - Math.abs(2 * v - 1), 1 + peak);
    ys[i] = Math.round((base - v * amp) / step) * step;
  }
  g.fillStyle = color;
  for (let i = 0; i < n; i++) g.fillRect(Math.round(x0) + i, ys[i], 1, Math.max(0, Math.round(bottom) - ys[i]));
  if (light || dark || snow) {
    for (let i = 0; i < n; i++) {
      const x = Math.round(x0) + i;
      const y = ys[i];
      const slope = ys[Math.min(n - 1, i + 2)] - ys[Math.max(0, i - 2)];
      if (dark && slope > 0) {
        for (let d = 0; d < depth * 2; d++) {
          if (bayer(x, y + d) < 0.95 - d / (depth * 2)) { g.fillStyle = dark; g.fillRect(x, y + d, 1, 1); }
        }
      }
      if (light && slope <= 0) {
        g.fillStyle = light;
        g.fillRect(x, y, 1, 1);
        for (let d = 1; d < depth; d++) if (bayer(x, y + d) < 0.6 - d / depth) g.fillRect(x, y + d, 1, 1);
      }
      if (snow && y < snow.line) {
        const cap = Math.min(snow.max || 8, Math.round((snow.line - y) * 0.6) + (hash(x, 7, seed) < 0.5 ? 1 : 0));
        g.fillStyle = snow.color;
        g.fillRect(x, y, 1, cap);
        if (snow.shade && slope > 0) { g.fillStyle = snow.shade; g.fillRect(x, y + 1, 1, Math.max(0, cap - 1)); }
      }
    }
  }
  return ys;
}

// Semis d'étoiles : cols = couleurs possibles ; quelques grandes étoiles en croix
export function stars(g, x, y, w, h, n, seed = 1, cols = ['#f4f4f4', '#94b0c2', '#73eff7', '#ffcd75'], big = 0.06) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const sx = Math.round(x + r() * w);
    const sy = Math.round(y + r() * r() * h); // plus denses vers le haut
    const c = r.pick(cols);
    g.fillStyle = c;
    g.fillRect(sx, sy, 1, 1);
    if (r() < big) {
      g.fillRect(sx - 1, sy, 3, 1);
      g.fillRect(sx, sy - 1, 1, 3);
    }
  }
}

// Nuage pixel : cols = [ombre, corps, lumière]
export function cloud(g, cx, cy, w, h, cols, seed = 1) {
  const r = rng(seed);
  const [c, t] = mk(w + 4, h + 4);
  t.fillStyle = '#fff';
  const lobes = Math.max(3, Math.round(w / Math.max(3, h * 0.7)));
  for (let i = 0; i < lobes; i++) {
    const f = lobes === 1 ? 0.5 : i / (lobes - 1);
    const rad = Math.max(1.5, (h / 2) * (0.55 + 0.45 * Math.sin(Math.PI * f)) * r.range(0.8, 1.1));
    const lx = 2 + rad + f * (w - 2 * rad);
    const ly = 2 + h - rad * 0.9;
    const r2 = rad * rad + rad;
    for (let dy = -Math.ceil(rad); dy <= 0; dy++) {
      const q = r2 - dy * dy;
      if (q < 0) continue;
      const dx = Math.floor(Math.sqrt(q));
      t.fillRect(Math.round(lx) - dx, Math.round(ly) + dy, dx * 2 + 1, 1);
    }
  }
  t.fillRect(3, 2 + h - Math.max(1, Math.round(h * 0.25)), w - 2, Math.max(1, Math.round(h * 0.25)));
  const d = t.getImageData(0, 0, c.width, c.height).data;
  const solid = (x, y) => x >= 0 && y >= 0 && x < c.width && y < c.height && d[(y * c.width + x) * 4 + 3] > 0;
  const ox = Math.round(cx - w / 2) - 2;
  const oy = Math.round(cy - h / 2) - 2;
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      if (!solid(x, y)) continue;
      let col = cols[1];
      const fy = (y - 2) / Math.max(1, h);
      if (!solid(x, y - 1) || (!solid(x, y - 2) && bayer(x, y) < 0.6) || (!solid(x - 1, y - 1) && fy < 0.5)) col = cols[2];
      else if (fy > 0.72 || (fy > 0.55 && bayer(x, y) < 0.5)) col = cols[0];
      g.fillStyle = col;
      g.fillRect(ox + x, oy + y, 1, 1);
    }
  }
}

// Sapin : cols = [sombre, moyen, clair], tronc
export function pine(g, x, base, h, cols, trunk = '#3a2a2a') {
  x = Math.round(x); base = Math.round(base);
  const tw = Math.max(1, Math.round(h / 12));
  rect(g, x - Math.floor(tw / 2), base - Math.round(h * 0.18), tw, Math.round(h * 0.18), trunk);
  const tiers = h > 14 ? 4 : 3;
  const top = base - h;
  const bodyH = h * 0.86;
  for (let t = 0; t < tiers; t++) {
    const y0 = top + (bodyH * t) / (tiers + 0.6);
    const th = bodyH / tiers + bodyH / (tiers * 2.2);
    const half = (h * 0.14) + (h * 0.26 * (t + 1)) / tiers;
    for (let yy = 0; yy < th; yy++) {
      const hw = Math.round((half * (yy + 1)) / th);
      const y = Math.round(y0 + yy);
      g.fillStyle = cols[1];
      g.fillRect(x - hw, y, hw * 2 + 1, 1);
      g.fillStyle = cols[0];
      g.fillRect(x + Math.round(hw * 0.25), y, hw - Math.round(hw * 0.25) + 1, 1);
      g.fillStyle = cols[2];
      g.fillRect(x - hw, y, Math.max(1, Math.round(hw * 0.35)), 1);
    }
  }
}

// Palmier : cols = [sombre, moyen, clair], tronc = [sombre, clair]
export function palm(g, x, base, h, cols, trunk = ['#5a3a2a', '#8a5a3a'], seed = 1, lean = 0.25) {
  const r = rng(seed);
  let tx = x;
  let topX = x;
  for (let i = 0; i < h; i++) {
    const f = i / h;
    tx = x + Math.round(Math.sin(f * 1.3) * h * lean);
    const y = Math.round(base - i);
    g.fillStyle = i % 3 === 0 ? trunk[0] : trunk[1];
    g.fillRect(tx, y, Math.max(1, Math.round(2 - f)), 1);
    topX = tx;
  }
  const topY = Math.round(base - h);
  const fr = Math.max(5, Math.round(h * 0.55));
  for (let k = 0; k < 7; k++) {
    const ang = -Math.PI * (0.05 + (0.9 * k) / 6) + r.range(-0.12, 0.12);
    for (let i = 0; i <= fr; i++) {
      const f = i / fr;
      const fx = Math.round(topX + Math.cos(ang) * i);
      const fy = Math.round(topY + Math.sin(ang) * i * 0.55 + f * f * fr * 0.55);
      g.fillStyle = k % 2 ? cols[1] : cols[0];
      g.fillRect(fx, fy, 1, f < 0.75 ? 2 : 1);
      if (i % 2 === 0 && f > 0.2) { g.fillStyle = cols[2]; g.fillRect(fx, fy - 1, 1, 1); }
    }
  }
  disc(g, topX, topY, 1, trunk[0]);
}

// Cactus saguaro : cols = [sombre, moyen, clair]
export function cactus(g, x, base, h, cols, seed = 1) {
  const r = rng(seed);
  x = Math.round(x); base = Math.round(base);
  const w = Math.max(2, Math.round(h / 7));
  const col = (cx, y0, y1, ww) => {
    for (let y = y0; y < y1; y++) {
      const round = y === y0 ? 1 : 0;
      g.fillStyle = cols[1];
      g.fillRect(cx + round, y, ww - round * 2, 1);
      g.fillStyle = cols[2];
      g.fillRect(cx + round, y, 1, 1);
      if (ww > 2) { g.fillStyle = cols[0]; g.fillRect(cx + ww - 1 - round, y, 1, 1); }
    }
  };
  col(x - Math.floor(w / 2), base - h, base, w);
  const arm = (side) => {
    const ay = base - Math.round(h * r.range(0.35, 0.6));
    const len = Math.max(2, Math.round(w * r.range(1.2, 2)));
    const up = Math.round(h * r.range(0.2, 0.35));
    const ax = side < 0 ? x - Math.floor(w / 2) - len : x + Math.ceil(w / 2);
    rect(g, ax, ay, len, Math.max(1, w - 1), cols[1]);
    col(side < 0 ? ax : ax + len - Math.max(1, w - 1), ay - up, ay + 1, Math.max(1, w - 1));
  };
  if (h > 8) { arm(-1); if (r() < 0.75) arm(1); }
}

// Touffes d'herbe le long d'un sol : ys = hauteurs (ridge) ou nombre
export function tufts(g, x0, x1, ys, cols, seed = 1, density = 0.2, maxH = 4) {
  const r = rng(seed);
  for (let x = Math.round(x0); x < x1; x++) {
    if (r() > density) continue;
    const y = Array.isArray(ys) ? ys[x - Math.round(x0)] ?? ys[ys.length - 1] : ys;
    const hgt = r.int(1, maxH);
    g.fillStyle = r.pick(cols);
    g.fillRect(x, y - hgt, 1, hgt);
    if (r() < 0.4) g.fillRect(x + r.sign(), y - Math.max(1, hgt - 1), 1, 1);
  }
}

// Rocher : cols = [sombre, moyen, clair]
export function rock(g, x, base, w, h, cols, seed = 1) {
  const r = rng(seed);
  x = Math.round(x); base = Math.round(base);
  const pts = [[x, base]];
  const n = 5;
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    pts.push([x + f * w, base - h * (0.45 + 0.55 * Math.sin(Math.PI * f)) * r.range(0.75, 1)]);
  }
  pts.push([x + w, base]);
  poly(g, pts, cols[1]);
  // lumière en haut à gauche, ombre à droite
  for (let i = 1; i < pts.length - 2; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    line(g, ax, ay, bx, by, by <= ay || i < n / 2 ? cols[2] : cols[0]);
  }
  veil(g, x + w * 0.55, base - h, w * 0.45 + 1, h, cols[0], (qx, qy) => {
    // seulement à l'intérieur de la forme : approx. par la hauteur locale
    const f = clamp((qx - x) / w);
    const top = base - h * (0.45 + 0.55 * Math.sin(Math.PI * f)) * 0.8;
    return qy > top + 1 ? 0.6 : 0;
  });
}

// Immeuble : fenêtres allumées au hasard. o = { wall, dark, light, win, lit: [couleurs], seed, roof }
export function building(g, x, base, w, h, o = {}) {
  const { wall = '#1b2140', dark = '#141833', light = '#2a3160', win = '#10142a', lit = ['#ffcd75', '#73eff7'], seed = 1, litP = 0.35, cell = 3 } = o;
  const r = rng(seed);
  x = Math.round(x); base = Math.round(base); w = Math.round(w); h = Math.round(h);
  rect(g, x, base - h, w, h, wall);
  rect(g, x + w - Math.max(1, Math.round(w * 0.2)), base - h, Math.max(1, Math.round(w * 0.2)), h, dark);
  rect(g, x, base - h, 1, h, light);
  rect(g, x, base - h, w, 1, light);
  const lights = [];
  for (let wy = base - h + 2; wy < base - 2; wy += cell) {
    for (let wx = x + 2; wx < x + w - 2; wx += cell) {
      const on = r() < litP;
      const c = on ? r.pick(lit) : win;
      rect(g, wx, wy, cell - 1 > 1 ? cell - 2 : 1, cell - 1 > 1 ? cell - 2 : 1, c);
      if (on) lights.push({ x: wx, y: wy, c });
    }
  }
  if (o.roof !== false && w > 6) {
    const k = r.int(0, 3);
    if (k === 0) rect(g, x + r.int(1, w - 2), base - h - r.int(3, 8), 1, 8, light); // antenne
    if (k === 1) { rect(g, x + 2, base - h - 3, Math.max(2, Math.round(w / 3)), 3, dark); rect(g, x + 2, base - h - 3, Math.max(2, Math.round(w / 3)), 1, light); }
    if (k === 2) rect(g, x + Math.round(w / 4), base - h - 2, Math.round(w / 2), 2, wall);
  }
  return lights;
}

// ---------------------------------------------------------------------------
// Textures répétables (panneaux, tapis de jeu). Chaque fonction renvoie un canvas « tuile ».
// ---------------------------------------------------------------------------
export const tex = {
  // fond uni moucheté : cols = couleurs des mouchetures
  speckle(w, h, base, cols, density = 0.08, seed = 1) {
    const [c, g] = mk(w, h);
    const r = rng(seed);
    rect(g, 0, 0, w, h, base);
    for (let i = 0; i < w * h * density; i++) px(g, r.int(0, w - 1), r.int(0, h - 1), r.pick(cols));
    return c;
  },
  // planches : colors = [bois, veine sombre, veine claire, joint]
  planks(w, h, { colors, plank = 8, seed = 1, vertical = false, nails = true } = {}) {
    const [c, g] = mk(w, h);
    const r = rng(seed);
    const [base, dk, lt, gap] = colors;
    const L = vertical ? h : w;
    const N = vertical ? w : h;
    const put = (a, b, lw, lh, col) => (vertical ? rect(g, b, a, lh, lw, col) : rect(g, a, b, lw, lh, col));
    for (let p = 0; p * plank < N; p++) {
      const y = p * plank;
      const tone = r() < 0.5 ? base : mix(base, r() < 0.5 ? dk : lt, 0.25);
      put(0, y, L, plank, tone);
      for (let i = 0; i < L / 5; i++) {
        const gx = r.int(0, L - 1);
        const len = r.int(3, Math.max(4, L / 3));
        const gy = y + r.int(1, Math.max(1, plank - 3));
        const col = r() < 0.6 ? dk : lt;
        put(gx, gy, Math.min(len, L - gx), 1, col);
        if (gx + len > L) put(0, gy, gx + len - L, 1, col);
      }
      put(0, y + plank - 1, L, 1, gap);
      put(0, y, L, 1, mix(tone, lt, 0.35));
      const joint = r.int(2, L - 3);
      put(joint, y, 1, plank, gap);
      if (nails && plank >= 6) {
        put((joint + 2) % L, y + 2, 1, 1, gap);
        put((joint + L - 2) % L, y + 2, 1, 1, gap);
      }
    }
    return c;
  },
  // pierres / briques : colors = [pierre, ombre, lumière, joint]
  stone(w, h, { colors, bw = 16, bh = 8, seed = 1, jitter = 0.18 } = {}) {
    const [c, g] = mk(w, h);
    const r = rng(seed);
    const [base, dk, lt, mortar] = colors;
    rect(g, 0, 0, w, h, mortar);
    for (let row = 0; row * bh < h; row++) {
      const off = row % 2 ? Math.round(bw / 2) : 0;
      for (let col = -1; col * bw < w; col++) {
        const x = col * bw + off;
        const y = row * bh;
        const tone = mix(base, r() < 0.5 ? dk : lt, r() * jitter);
        for (const xx of [x, x + w, x - w]) {
          rect(g, xx + 1, y + 1, bw - 1, bh - 1, tone);
          rect(g, xx + 1, y + 1, bw - 1, 1, lt);
          rect(g, xx + 1, y + 1, 1, bh - 1, lt);
          rect(g, xx + 1, y + bh - 1, bw - 1, 1, dk);
          rect(g, xx + bw - 1, y + 1, 1, bh - 1, dk);
        }
        if (r() < 0.35) {
          const sx = x + r.int(3, Math.max(3, bw - 4));
          const sy = y + r.int(2, Math.max(2, bh - 3));
          for (const xx of [sx, sx + w, sx - w]) rect(g, xx, sy, r.int(1, 3), 1, dk);
        }
      }
    }
    return c;
  },
  // tissage : colors = [fil A, fil B, ombre]
  weave(w, h, { colors, size = 4 } = {}) {
    const [c, g] = mk(w, h);
    const [a, b, dk] = colors;
    for (let y = 0; y < h; y += size) {
      for (let x = 0; x < w; x += size) {
        const even = ((x / size) + (y / size)) % 2 === 0;
        rect(g, x, y, size, size, even ? a : b);
        if (even) rect(g, x, y + size - 1, size, 1, dk);
        else rect(g, x + size - 1, y, 1, size, dk);
      }
    }
    return c;
  },
  // feutrine : colors = [fond, sombre, clair]
  felt(w, h, { colors, seed = 1, density = 0.16 } = {}) {
    const [c, g] = mk(w, h);
    const r = rng(seed);
    const [base, dk, lt] = colors;
    rect(g, 0, 0, w, h, base);
    for (let i = 0; i < w * h * density; i++) px(g, r.int(0, w - 1), r.int(0, h - 1), r() < 0.6 ? dk : lt);
    return c;
  },
  checker(w, h, a, b, size = 4) {
    const [c, g] = mk(w, h);
    for (let y = 0; y < h; y += size) for (let x = 0; x < w; x += size) rect(g, x, y, size, size, ((x / size) + (y / size)) % 2 ? b : a);
    return c;
  },
  // losanges : colors = [fond, losange, filet]
  diamonds(size, { colors } = {}) {
    const [c, g] = mk(size, size);
    const [bg, fg, ln] = colors;
    rect(g, 0, 0, size, size, bg);
    const m = size / 2;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const d = Math.abs(x + 0.5 - m) + Math.abs(y + 0.5 - m);
        if (d < m - 1) px(g, x, y, fg);
        else if (d < m) px(g, x, y, ln || fg);
      }
    }
    return c;
  },
  // écailles / tuiles : colors = [fond, écaille, lumière]
  scales(w, h, { colors, size = 8 } = {}) {
    const [c, g] = mk(w, h);
    const [bg, fg, lt] = colors;
    rect(g, 0, 0, w, h, bg);
    const r2 = size / 2;
    for (let row = -1; row * r2 < h + size; row++) {
      for (let col = -1; col * size < w + size; col++) {
        const cx = col * size + (row % 2 ? r2 : 0);
        const cy = row * r2;
        disc(g, cx, cy, r2, fg);
        ring(g, cx, cy, r2, bg);
        px(g, cx - 1, cy + r2 - 2, lt);
      }
    }
    return c;
  },
  // lignes ondulées horizontales : colors = [fond, ligne, reflet]
  waves(w, h, { colors, period = 8, amp = 1, gap = 6 } = {}) {
    const [c, g] = mk(w, h);
    const [bg, fg, lt] = colors;
    rect(g, 0, 0, w, h, bg);
    for (let y0 = 0; y0 < h; y0 += gap) {
      for (let x = 0; x < w; x++) {
        const y = y0 + Math.round(Math.sin((x / w) * Math.PI * 2 * Math.round(w / period)) * amp);
        px(g, x, ((y % h) + h) % h, fg);
        if (lt && x % period === 0) px(g, x, (((y - 1) % h) + h) % h, lt);
      }
    }
    return c;
  },
  // quadrillage : colors = [fond, trait, point]
  grid(size, { colors } = {}) {
    const [c, g] = mk(size, size);
    rect(g, 0, 0, size, size, colors[0]);
    rect(g, 0, 0, size, 1, colors[1]);
    rect(g, 0, 0, 1, size, colors[1]);
    if (colors[2]) px(g, 0, 0, colors[2]);
    return c;
  },
  // métal brossé riveté : colors = [métal, sombre, clair]
  metal(w, h, { colors, seed = 1, rivets = true } = {}) {
    const [c, g] = mk(w, h);
    const r = rng(seed);
    const [base, dk, lt] = colors;
    rect(g, 0, 0, w, h, base);
    for (let i = 0; i < (w * h) / 14; i++) {
      const x = r.int(0, w - 1);
      const len = r.int(2, 7);
      const y = r.int(0, h - 1);
      rect(g, x, y, Math.min(len, w - x), 1, r() < 0.5 ? dk : lt);
    }
    rect(g, 0, 0, w, 1, lt);
    rect(g, 0, h - 1, w, 1, dk);
    rect(g, 0, 0, 1, h, lt);
    rect(g, w - 1, 0, 1, h, dk);
    if (rivets) {
      for (const [x, y] of [[2, 2], [w - 4, 2], [2, h - 4], [w - 4, h - 4]]) { rect(g, x, y, 2, 2, dk); px(g, x, y, lt); }
    }
    return c;
  },
  // parchemin / pierre patinée : colors = [fond, tache sombre, tache claire]
  blotch(w, h, { colors, seed = 1, scale = 0.12, amount = 0.5 } = {}) {
    const [c, g] = mk(w, h);
    const [base, dk, lt] = colors;
    rect(g, 0, 0, w, h, base);
    // bruit périodique : on mélange deux échantillons décalés d'une tuile
    const per = (x, y) => {
      const fx = x / w;
      const fy = y / h;
      const a = fbm2(x * scale, y * scale, seed);
      const b = fbm2((x - w) * scale, y * scale, seed);
      const cc = fbm2(x * scale, (y - h) * scale, seed);
      const dd = fbm2((x - w) * scale, (y - h) * scale, seed);
      return (a * (1 - fx) + b * fx) * (1 - fy) + (cc * (1 - fx) + dd * fx) * fy;
    };
    paint(g, 0, 0, w, h, (x, y) => {
      const v = per(x, y);
      if (v < 0.5 - 0.08 && (0.5 - v) * 4 * amount > bayer(x, y)) return dk;
      if (v > 0.5 + 0.08 && (v - 0.5) * 4 * amount > bayer(x, y)) return lt;
      return null;
    });
    return c;
  },
};

// ---------------------------------------------------------------------------
// Cadre 9 tranches (bordures de panneaux)
// ---------------------------------------------------------------------------
// rings : anneaux de 1 px de l'extérieur vers l'intérieur. Chaque anneau : couleur, ou [haut-gauche, bas-droite] (biseau), ou null.
// opts : round (pixels de coin retirés : 0, 1, 2), fill (couleur du centre, sinon transparent),
//        corner : (g, S, B) => dessin libre par-dessus (appelé une fois ; utiliser les 4 coins soi-même)
//        stud : couleur d'un clou dans chaque coin
// Renvoie { canvas, slice } : canvas carré de côté S = 3 × épaisseur, slice = épaisseur.
export function frame9(rings, opts = {}) {
  const B = rings.length;
  const S = B * 3;
  const [c, g] = mk(S, S);
  rings.forEach((ringCol, i) => {
    if (!ringCol) return;
    const [a, b] = Array.isArray(ringCol) ? ringCol : [ringCol, ringCol];
    const s = S - 2 * i;
    g.fillStyle = a;
    g.fillRect(i, i, s, 1);
    g.fillRect(i, i, 1, s);
    g.fillStyle = b;
    g.fillRect(i, i + s - 1, s, 1);
    g.fillRect(i + s - 1, i, 1, s);
  });
  if (opts.fill) rect(g, B, B, S - 2 * B, S - 2 * B, opts.fill);
  const round = opts.round || 0;
  if (round) {
    // coins en escalier : on retire les pixels de coin et on referme le contour extérieur
    const outer = Array.isArray(rings[0]) ? rings[0][0] : rings[0];
    for (const [fx, fy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      for (let k = 0; k < round; k++) {
        for (let j = 0; j < round - k; j++) {
          const x = fx ? S - 1 - j : j;
          const y = fy ? S - 1 - k : k;
          g.clearRect(x, y, 1, 1);
        }
      }
      if (outer) {
        g.fillStyle = outer;
        for (let k = 0; k <= round; k++) {
          const j = round - k;
          const x = fx ? S - 1 - j : j;
          const y = fy ? S - 1 - k : k;
          g.fillRect(x, y, 1, 1);
        }
      }
    }
  }
  if (opts.stud) {
    for (const [fx, fy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const x = fx ? S - B + Math.floor((B - 2) / 2) : Math.floor((B - 2) / 2);
      const y = fy ? S - B + Math.floor((B - 2) / 2) : Math.floor((B - 2) / 2);
      rect(g, x, y, 2, 2, opts.stud);
      px(g, x, y, shade(opts.stud, 0.5));
      px(g, x + 1, y + 1, shade(opts.stud, -0.4));
    }
  }
  if (opts.corner) opts.corner(g, S, B);
  return { canvas: c, slice: B };
}
