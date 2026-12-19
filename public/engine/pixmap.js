/* PIXMAP — petites images en couleurs de palette (un octet par texel), dessinées par le code. La même image sert de
   texture à la scène (textures.js) et d'image au DOM (toCanvas) : une carte en main est celle qu'on pose sur la table. */
import { C, HOLE, RGB } from './palette.js';
import { rng } from './rng.js';

// Police 5×7 des objets de la scène (chiffres des cartes, plaques). Une chaîne par glyphe, lignes séparées par des espaces.
const G = {
  A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110', C: '01111 10000 10000 10000 10000 10000 01111',
  D: '11110 10001 10001 10001 10001 10001 11110', E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000',
  G: '01111 10000 10000 10011 10001 10001 01111', H: '10001 10001 10001 11111 10001 10001 10001', I: '111 010 010 010 010 010 111',
  J: '00111 00010 00010 00010 00010 10010 01100', K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10101 10011 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110',
  P: '11110 10001 10001 11110 10000 10000 10000', Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001',
  S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100', U: '10001 10001 10001 10001 10001 10001 01110',
  V: '10001 10001 10001 10001 10001 01010 00100', W: '10001 10001 10001 10101 10101 11011 10001', X: '10001 10001 01010 00100 01010 10001 10001',
  Y: '10001 10001 01010 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111',
  0: '01110 10001 10011 10101 11001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110', 2: '01110 10001 00001 00110 01000 10000 11111',
  3: '11110 00001 00001 01110 00001 00001 11110', 4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110',
  6: '01110 10000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000', 8: '01110 10001 10001 01110 10001 10001 01110',
  9: '01110 10001 10001 01111 00001 00001 01110', '-': '000 000 000 111 000 000 000', '+': '00000 00100 00100 11111 00100 00100 00000',
  '×': '00000 10001 01010 00100 01010 10001 00000', '?': '01110 10001 00001 00110 00100 00000 00100', '!': '1 1 1 1 1 0 1', '.': '0 0 0 0 0 0 1', "'": '1 1 0 0 0 0 0', ' ': '00 00 00 00 00 00 00',
};
const glyph = (ch) => (G[ch] || G[ch.normalize('NFD')[0]] || G['?']).split(' ');
export const textWidth = (s) => [...s].reduce((w, ch) => w + glyph(ch)[0].length + 1, -1);

export class Pixmap {
  constructor(w, h, fill = HOLE) { this.w = w; this.h = h; this.data = new Uint8Array(w * h).fill(fill); }
  get(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? HOLE : this.data[y * this.w + x]; }
  set(x, y, c) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.data[(y | 0) * this.w + (x | 0)] = c; return this; }
  rect(x, y, w, h, c) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, c); return this; }
  frame(x, y, w, h, c) { return this.rect(x, y, w, 1, c).rect(x, y + h - 1, w, 1, c).rect(x, y, 1, h, c).rect(x + w - 1, y, 1, h, c); }
  disc(cx, cy, r, c) { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) this.set(x, y, c); return this; }
  line(x0, y0, x1, y1, c) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.set(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), c);
    return this;
  }
  /** Dessin en chaînes : chaque caractère est une clé de `key` (nom de couleur) ; le reste est transparent */
  art(x, y, rows, key) { rows.forEach((row, j) => [...row].forEach((ch, i) => { if (key[ch]) this.set(x + i, y + j, C[key[ch]]); })); return this; }
  /** Texte 5×7 ; sx et sy étirent les pixels (les cartes posées sont vues écrasées de moitié : sy = 2) */
  text(s, x, y, c, { sx = 1, sy = 1 } = {}) {
    let cx = x;
    for (const ch of s) {
      const g = glyph(ch);
      g.forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') this.rect(cx + i * sx, y + j * sy, sx, sy, c); }));
      cx += (g[0].length + 1) * sx;
    }
    return this;
  }
  textCenter(s, y, c, o = {}) { return this.text(s, Math.round((this.w - textWidth(s) * (o.sx || 1)) / 2), y, c, o); }
  blit(src, x, y) { for (let j = 0; j < src.h; j++) for (let i = 0; i < src.w; i++) { const c = src.data[j * src.w + i]; if (c !== HOLE) this.set(x + i, y + j, c); } return this; }
  rot180() { const p = new Pixmap(this.w, this.h); p.data.set(Uint8Array.from(this.data).reverse()); return p; }
  noise(seed, c, density, only = null) { const r = rng(seed); for (let i = 0; i < this.data.length; i++) if (r() < density && (only == null || this.data[i] === only)) this.data[i] = c; return this; }
  toCanvas() {
    const cv = document.createElement('canvas');
    cv.width = this.w; cv.height = this.h;
    const g = cv.getContext('2d');
    const im = g.createImageData(this.w, this.h);
    this.data.forEach((c, i) => { if (c !== HOLE) im.data.set([...RGB[c], 255], i * 4); });
    g.putImageData(im, 0, 0);
    return cv;
  }
  toURL() { return (this.url ??= this.toCanvas().toDataURL()); }
}
export const pixmap = (w, h, fill) => new Pixmap(w, h, fill);

// --- matières répétables ---
const FELTS = { vert: ['feutre1', 'feutre2', 'feutre0'], bordeaux: ['vin1', 'vin2', 'vin0'], nuit: ['nuit2', 'nuit3', 'nuit1'] };
export function felt(kind = 'vert') {
  const [base, hi, lo] = FELTS[kind].map((n) => C[n]);
  return pixmap(32, 32, base).noise('feutre-a', hi, 0.045).noise('feutre-b', lo, 0.07);
}
/** Lames de bois ; `along` = longueur d'une lame, `across` = sa largeur */
export function planks({ w = 48, h = 32, across = 8, tones = ['bois1', 'bois1', 'bois2'], gap = 'bois0', grain = 'bois0', seed = 'bois' } = {}) {
  const p = pixmap(w, h);
  const r = rng(seed);
  for (let y = 0; y < h; y += across) {
    const shift = r.int(0, w - 1);
    const tone = [r.pick(tones), r.pick(tones)];
    for (let x = 0; x < w; x++) for (let j = 0; j < across; j++) p.set((x + shift) % w, y + j, C[tone[x < w / 2 ? 0 : 1]]);
    for (let k = 0; k < 5; k++) { const gx = r.int(0, w); const gy = y + r.int(1, across - 2); for (let x = 0; x < r.int(4, 12); x++) p.set((gx + x) % w, gy, C[grain]); }
    p.rect(0, y + across - 1, w, 1, C[gap]);
    for (const jx of [shift, (shift + w / 2) % w]) p.rect(jx, y, 1, across, C[gap]);
  }
  return p;
}
