// Symboles absents de « Press Start 2P » (flèches, triangles, ✓ ✕ ∞ ≤…) : une petite police TrueType fabriquée ici,
// pixel par pixel, sur la même grille 8×8. Elle passe juste après la police du site (voir --font dans style.css).
export const GLYPHS = {
  '→': '....... ....#.. ....##. ####### ....##. ....#.. .......',
  '←': '....... ..#.... .##.... ####### .##.... ..#.... .......',
  '↔': '....... .#...#. ##...## ####### ##...## .#...#. .......',
  '▶': '##..... ####... ######. ####### ######. ####... ##.....',
  '◀': '.....## ...#### .###### ####### .###### ...#### .....##',
  '▲': '....... ...#... ..###.. ..###.. .#####. .#####. #######',
  '▼': '....... ####### .#####. .#####. ..###.. ..###.. ...#...',
  '●': '....... ..###.. .#####. .#####. .#####. ..###.. .......',
  '✓': '....... ......# .....## #...##. ##.##.. .###... ..#....',
  '✕': '....... ##...## .##.##. ..###.. .##.##. ##...## .......',
  '∞': '....... .##.##. #..#..# #..#..# #..#..# .##.##. .......',
  '≡': '....... ####### ....... ####### ....... ####### .......',
  '≤': '....##. ..##... ##..... ..##... ....##. ....... ######.',
  '−': '....... ....... ....... ######. ....... ....... .......',
  'ᵉ': '.###... ##.##.. #####.. ##..... .###... ....... .......',
};
export const ALIAS = { '►': '▶', '◄': '◀' };
const PX = 125; // 8 pixels par cadratin de 1000
const ADV = 1000;

// contours d'un glyphe : les rangées ET les colonnes de pixels, superposées (aucune couture entre deux pixels voisins)
function rects(art) {
  const rows = art.split(' ');
  const on = (x, y) => rows[y]?.[x] === '#';
  const out = [];
  for (let y = 0; y < 7; y++) {
    for (let x = 0; x < 7; x++) {
      if (!on(x, y)) continue;
      if (!on(x - 1, y)) { let n = 1; while (on(x + n, y)) n++; out.push([x, y, n, 1]); }
      if (!on(x, y - 1)) { let n = 1; while (on(x, y + n)) n++; if (n > 1) out.push([x, y, 1, n]); }
    }
  }
  // rangée 0 = haut des capitales (7 pixels au-dessus de la ligne de base)
  return out.map(([x, y, w, h]) => [x * PX, (7 - y - h) * PX, (x + w) * PX, (7 - y) * PX]);
}

const u16 = (...v) => v.flatMap((n) => [(n >> 8) & 255, n & 255]);
const u32 = (...v) => v.flatMap((n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);

function glyph(art) {
  if (!art) return [];
  const rs = rects(art);
  const box = [0, 1].map((i) => Math.min(...rs.map((r) => r[i]))).concat([2, 3].map((i) => Math.max(...rs.map((r) => r[i]))));
  const pts = rs.flatMap(([a, b, c, d]) => [[a, b], [a, d], [c, d], [c, b]]); // sens horaire
  const delta = (i) => pts.flatMap((p, k) => u16(p[i] - (k ? pts[k - 1][i] : 0)));
  const g = [...u16(rs.length, ...box), ...u16(...rs.map((_, i) => i * 4 + 3)), ...u16(0), ...pts.map(() => 1), ...delta(0), ...delta(1)];
  while (g.length % 4) g.push(0);
  return g;
}

export function buildFont() {
  const arts = Object.keys(GLYPHS);
  const glyphs = [[], ...arts.map((c) => glyph(GLYPHS[c]))];
  const n = glyphs.length;
  const codes = [...arts.map((c, i) => [c.codePointAt(0), i + 1]), ...Object.entries(ALIAS).map(([c, to]) => [c.codePointAt(0), arts.indexOf(to) + 1])]
    .sort((a, b) => a[0] - b[0]);
  const loca = [0];
  for (const g of glyphs) loca.push(loca.at(-1) + g.length);
  const points = Math.max(...arts.map((c) => rects(GLYPHS[c]).length));
  const name = [...'PixelSymbols'].flatMap((c) => u16(c.charCodeAt(0)));
  const names = [1, 4, 6];

  // table cmap, format 4 : un segment par caractère
  const segs = [...codes.map(([c, g]) => [c, c, (g - c) & 0xffff]), [0xffff, 0xffff, 1]];
  const log = Math.floor(Math.log2(segs.length));
  const search = [2 * 2 ** log, log, 2 * segs.length - 2 * 2 ** log];
  const sub = [...u16(0, segs.length * 2, ...search), ...u16(...segs.map((s) => s[1])), ...u16(0), ...u16(...segs.map((s) => s[0])),
    ...u16(...segs.map((s) => s[2])), ...u16(...segs.map(() => 0))];

  const tables = {
    'OS/2': [...u16(4, ADV, 400, 5, 0, 650, 700, 0, 140, 650, 700, 0, 480, 50, 300, 0), ...Array(10).fill(0), ...u32(0, 0, 0, 0),
      ...[...'PIXL'].map((c) => c.charCodeAt(0)), ...u16(0x40, codes[0][0], codes.at(-1)[0], 1000, 0, 0, 1000, 0), ...u32(0, 0), ...u16(500, 875, 0, 32, 0)],
    cmap: [...u16(0, 1, 3, 1), ...u32(12), ...u16(4, sub.length + 4), ...sub],
    glyf: glyphs.flat(),
    head: [...u32(0x10000, 0x10000, 0, 0x5f0f3cf5), ...u16(3, ADV), ...u32(0, 0, 0, 0), ...u16(0, 0, 875, 875, 0, 8, 2, 1, 0)],
    hhea: [...u32(0x10000), ...u16(1000, 0, 0, ADV, 0, 0, 875, 1, 0, 0, 0, 0, 0, 0, 0, n)],
    hmtx: glyphs.flatMap((g) => [...u16(ADV), g[2] || 0, g[3] || 0]), // marge gauche = xMin du glyphe
    loca: u32(...loca),
    maxp: [...u32(0x10000), ...u16(n, points * 4, points, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0)],
    name: [...u16(0, names.length, 6 + 12 * names.length), ...names.flatMap((id) => u16(3, 1, 0x409, id, name.length, 0)), ...name],
    post: [...u32(0x30000, 0), ...u16(0, 0), ...u32(1, 0, 0, 0, 0)],
  };
  const sum = (b) => { let s = 0; for (let i = 0; i < b.length; i += 4) s = (s + (((b[i] << 24) | ((b[i + 1] || 0) << 16) | ((b[i + 2] || 0) << 8) | (b[i + 3] || 0)) >>> 0)) >>> 0; return s; };
  const tags = Object.keys(tables);
  const e = Math.floor(Math.log2(tags.length));
  const dir = [...u32(0x10000), ...u16(tags.length, 16 * 2 ** e, e, 16 * tags.length - 16 * 2 ** e)];
  const body = [];
  for (const tag of tags) {
    dir.push(...[...tag].map((c) => c.charCodeAt(0)), ...u32(sum(tables[tag]), 12 + 16 * tags.length + body.length, tables[tag].length));
    for (const b of tables[tag]) body.push(b);
    while (body.length % 4) body.push(0);
  }
  return Uint8Array.from([...dir, ...body]);
}

try {
  const face = new FontFace('Pixel Symbols', buildFont().buffer);
  face.load().then((f) => document.fonts.add(f)).catch((err) => console.warn('police de symboles indisponible', err));
} catch (err) {
  if (typeof FontFace !== 'undefined') console.warn('police de symboles indisponible', err);
}
