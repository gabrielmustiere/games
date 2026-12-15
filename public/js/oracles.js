/* PIXEL TABLE — interface d'ORACLES (deux guildes de mages, un grimoire de 25 mots).
   Thème : l'observatoire des mages, la guilde du Soleil contre la guilde de la Lune. Grimoire de cuir relié
   à coins d'or, table de pierre gravée, tablettes runiques de grès aux coins ornés : retournées, elles montrent
   l'emblème du Soleil, de la Lune, une pierre neutre fissurée ou le crâne maudit dans sa fumée violette.
   Bannières brodées pour les guildes, phylactère pour l'indice, plume sur parchemin pour l'oracle.
   Tout est dessiné par le code (defineTheme). Styles : /css/oracles.css. */
import { $, $$, esc } from './core.js';
import { defineTheme } from './theme.js';
import * as P from './pix.js';

const TEAM = { sun: 'SOLEIL', moon: 'LUNE' };
const DU = { sun: 'DU SOLEIL', moon: 'DE LA LUNE' };
const LE = { sun: 'LE SOLEIL', moon: 'LA LUNE' };
const other = (t) => (t === 'sun' ? 'moon' : 'sun');
const INF = 'inf';
const countLabel = (n) => (n === INF ? '∞' : String(n));

// ---------------------------------------------------------------------------
// Palette (commune avec le décor, public/js/scenes/oracles.js)
// ---------------------------------------------------------------------------
const INK = '#0c0a1c';
const ST = [INK, '#272142', '#463c68', '#7a6e9e', '#b4a8d0'];
const NIGHT = ['#070920', '#141a52', '#2a4488', '#4a86c4', '#7fdcf0', '#d4ecf8', '#f4f8ff'];
const DUSK = ['#24124a', '#6a2462', '#c8486e', '#f08a4b', '#ffc35a', '#fff0b8'];
const VIOLET = '#a54ee8';
const PLUM = '#3a0d4a';
const SAND = ['#4a3628', '#8a7058', '#b89e7a', '#d8c4a0', '#f0e4c8'];
const LEATHER = ['#160f1a', '#22172a', '#2e2036', '#3e2c48'];

// ---------------------------------------------------------------------------
// Emblèmes et icônes (dessinés pixel à pixel)
// ---------------------------------------------------------------------------
function sunEmblem() {
  const N = 21;
  const c0 = 10;
  const [c, g] = P.mk(N, N);
  const k8 = Math.PI / 4;
  P.paint(g, 0, 0, N, N, (x, y) => {
    const dx = x - c0;
    const dy = y - c0;
    const d = Math.hypot(dx, dy);
    if (d <= 6 || d > 10.4) return null;
    const fr = (((Math.atan2(dy, dx) / k8) % 1) + 1) % 1;
    const da = Math.min(fr, 1 - fr) * k8; // écart au rayon principal
    const db = Math.abs(fr - 0.5) * k8; // écart au rayon secondaire
    if (da < 0.36 * (1 - (d - 6) / 4.6)) return d < 7.5 ? DUSK[4] : dx + dy < 0 ? DUSK[5] : DUSK[3];
    if (d < 8.8 && db < 0.24 * (1 - (d - 6) / 3)) return DUSK[3];
    return null;
  });
  P.ball(g, c0, c0, 6, [DUSK[3], DUSK[4], DUSK[4], DUSK[5]], { lx: -0.6, ly: -0.6 });
  // visage du soleil des alchimistes
  P.px(g, 8, 9, DUSK[1]); P.px(g, 12, 9, DUSK[1]);
  P.px(g, 8, 8, DUSK[3]); P.px(g, 12, 8, DUSK[3]);
  P.px(g, 8, 12, DUSK[2]); P.rect(g, 9, 13, 3, 1, DUSK[1]); P.px(g, 12, 12, DUSK[2]);
  P.px(g, 7, 11, DUSK[2]); P.px(g, 13, 11, DUSK[2]);
  return P.outline(c, '#3a0f24');
}

function moonEmblem() {
  const N = 21;
  const [c, g] = P.mk(N, N);
  P.paint(g, 0, 0, N, N, (x, y) => {
    const dA = Math.hypot(x - 9.5, y - 10);
    const dB = Math.hypot(x - 13.5, y - 7);
    if (dA > 8.6 || dB < 7.2) return null;
    if (dB < 8.2) return NIGHT[3]; // bord intérieur, dans l'ombre
    if (dA > 7.8) return x < 9 ? NIGHT[6] : NIGHT[5];
    const f = (x - 1) / 12;
    return f > 0.55 + (P.bayer(x, y) - 0.5) * 0.4 ? NIGHT[4] : NIGHT[5];
  });
  // cratères et œil du profil
  P.px(g, 4, 12, NIGHT[4]); P.px(g, 5, 13, NIGHT[3]);
  P.px(g, 7, 16, NIGHT[4]);
  P.px(g, 6, 8, NIGHT[2]); P.px(g, 7, 8, NIGHT[2]); P.px(g, 6, 7, NIGHT[3]);
  // étoile
  const sx = 16;
  const sy = 15;
  P.rect(g, sx - 2, sy, 5, 1, NIGHT[4]);
  P.rect(g, sx, sy - 2, 1, 5, NIGHT[4]);
  P.px(g, sx, sy, NIGHT[6]);
  return P.outline(c, NIGHT[0]);
}

function skullEmblem() {
  const N = 19;
  const [c, g] = P.mk(N, N);
  P.paint(g, 0, 0, N, N, (x, y) => {
    const crane = ((x - 9) / 7.4) ** 2 + ((y - 7.5) / 6.6) ** 2 <= 1;
    const jaw = y >= 11 && y <= 16 && x >= 5 && x <= 13 && !(y === 16 && (x === 5 || x === 13));
    if (!crane && !jaw) return null;
    if (y >= 11 && y <= 12 && (x <= 3 || x >= 15)) return null;
    const l = (x - 9) * 0.5 + (y - 7) * 0.45;
    if (l < -3.2) return NIGHT[6];
    if (l > 2.4 && P.bayer(x, y) < 0.7) return ST[3];
    return ST[4];
  });
  // orbites qui luisent
  for (const ex of [6, 12]) {
    P.ellipse(g, ex, 8, 1, 1.4, INK);
    P.px(g, ex - 1, 9, INK); P.px(g, ex + 1, 9, INK);
    P.px(g, ex, 8, VIOLET);
  }
  P.px(g, 6, 9, PLUM); P.px(g, 12, 9, PLUM);
  // nez, dents, fêlure
  P.px(g, 9, 11, INK); P.px(g, 8, 12, INK); P.px(g, 10, 12, INK);
  P.rect(g, 6, 14, 7, 1, INK);
  for (const tx of [7, 9, 11]) P.rect(g, tx, 13, 1, 3, INK);
  P.px(g, 11, 1, INK); P.px(g, 11, 2, INK); P.px(g, 10, 3, INK); P.px(g, 10, 4, INK); P.px(g, 11, 5, INK);
  return P.outline(c, INK);
}

function stoneEmblem() {
  const N = 19;
  const [c, g] = P.mk(N, N);
  P.paint(g, 0, 0, N, N, (x, y) => {
    if (x < 2 || y < 2 || x > 16 || y > 16) return null;
    const corner = Math.min(x - 2, 16 - x) + Math.min(y - 2, 16 - y);
    if (corner < 2) return null;
    const l = (x + y) / 30;
    if (corner < 3 && x + y < 19) return ST[4];
    return l < 0.45 ? ST[3] : l < 0.75 ? (P.bayer(x, y) < 0.5 ? ST[3] : ST[2]) : ST[2];
  });
  // fissure qui fend la pierre, éclats
  const crack = [[9, 2], [8, 5], [10, 8], [8, 11], [9, 14], [8, 16]];
  for (let i = 0; i + 1 < crack.length; i++) {
    P.line(g, crack[i][0], crack[i][1], crack[i + 1][0], crack[i + 1][1], INK);
    P.line(g, crack[i][0] + 1, crack[i][1] + 1, crack[i + 1][0] + 1, crack[i + 1][1] + 1, ST[4]);
  }
  P.line(g, 10, 8, 13, 10, INK);
  P.px(g, 5, 5, ST[1]); P.px(g, 13, 4, ST[1]); P.px(g, 4, 13, ST[1]); P.px(g, 14, 14, ST[1]);
  return P.outline(c, INK);
}

const ICONS = {
  sun: [[
    '....o....',
    '.o..y..o.',
    '...yyy...',
    '..yppyy..',
    'oyypyyyyo',
    '..yyyyo..',
    '...yoo...',
    '.o..y..o.',
    '....o....',
  ], { y: DUSK[4], o: DUSK[3], p: DUSK[5] }, '#3a0f24'],
  moon: [[
    '..www....',
    '.wwcc....',
    'wwc......',
    'wwc......',
    'wwc....s.',
    'wwc...sws',
    '.wwcc..s.',
    '..www....',
  ], { w: NIGHT[6], c: NIGHT[4], s: NIGHT[5] }, NIGHT[0]],
  curse: [[
    '.wwwww.',
    'wwwwwww',
    'wvvwvvw',
    'wvkwvkw',
    'wwwkwww',
    '.wwwww.',
    '.w.w.w.',
  ], { w: ST[4], v: VIOLET, k: INK }, INK],
  neutral: [[
    '.sssss.',
    'sllskss',
    'slssks.',
    'ssskss.',
    'sssskss',
    '.sskss.',
  ], { s: ST[3], l: ST[4], k: INK }, INK],
  oracle: [[
    '..www..',
    '.wkkkw.',
    'wkvvvkw',
    'wkvkvkw',
    'wkvvvkw',
    '.wkkkw.',
    '..www..',
  ], { w: DUSK[5], k: '#3a0f24', v: NIGHT[4] }, INK],
  mage: [[
    '......s',
    '.....s.',
    '....w..',
    '...w...',
    '..w....',
    '.w.....',
    'w......',
  ], { w: SAND[2], s: DUSK[5] }, INK],
};
const icon16 = (k) => { const [rows, cols, ink] = ICONS[k]; return P.outline(P.spr(rows, cols), ink); };

// plume d'oie, pour l'oracle qui écrit
function quill() {
  const [c, g] = P.mk(16, 16);
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const x = Math.round(2 + t * 11);
    const y = Math.round(14 - t * 12.5);
    const w = t < 0.22 ? 0 : Math.round(Math.sin(Math.PI * (t - 0.22) / 0.78) * 3.2);
    for (let k = 1; k <= w; k++) {
      P.px(g, x - k, y - k + 1, i % 3 === 0 ? ST[3] : NIGHT[6]);
      P.px(g, x + k - 1, y + k, i % 3 === 1 ? ST[3] : ST[4]);
    }
    P.px(g, x, y, SAND[1]);
  }
  P.px(g, 1, 15, INK); P.px(g, 2, 14, ST[1]);
  return P.outline(c, INK);
}

// sceau de cire (le nombre de l'indice s'écrit dessus)
function seal(wax, hi, lo) {
  const [c, g] = P.mk(15, 15);
  P.paint(g, 0, 0, 15, 15, (x, y) => {
    const a = Math.atan2(y - 7, x - 7);
    const d = Math.hypot(x - 7, y - 7);
    const rim = 6.4 + Math.sin(a * 5) * 0.7;
    if (d > rim) return null;
    if (d > rim - 1.2) return x + y < 13 ? hi : lo;
    if (Math.abs(d - 4.6) < 0.6) return lo;
    return x + y < 11 && d > 3 ? P.mix(wax, hi, 0.4) : wax;
  });
  return P.outline(c, INK);
}

// gemme de rune (compteur de runes des guildes)
function pip(on, team) {
  const cols = team === 'sun' ? [DUSK[5], DUSK[4], DUSK[2]] : [NIGHT[6], NIGHT[4], NIGHT[2]];
  return P.outline(P.spr([
    '..a..',
    '.abb.',
    'abbbc',
    '.bcc.',
    '..c..',
  ], on ? { a: cols[0], b: cols[1], c: cols[2] } : { a: ST[3], b: ST[2], c: ST[1] }), INK);
}

// ---------------------------------------------------------------------------
// Textures
// ---------------------------------------------------------------------------
// grès des tablettes : strates, grain ; motif (selon la clé) répété discrètement
function sandstone(base, dark, light, motif = null, seed = 1) {
  const [c, g] = P.mk(24, 24);
  const r = P.rng(seed);
  P.rect(g, 0, 0, 24, 24, base);
  for (let i = 0; i < 70; i++) P.px(g, r.int(0, 23), r.int(0, 23), r() < 0.6 ? dark : light);
  for (let i = 0; i < 4; i++) {
    const y = r.int(0, 23);
    const x = r.int(0, 23);
    const len = r.int(4, 10);
    for (let k = 0; k < len; k++) P.px(g, (x + k) % 24, y, dark);
  }
  if (motif) motif(g);
  return c;
}
function fabric(base, lattice, thread, thread2) {
  const [c, g] = P.mk(12, 12);
  P.rect(g, 0, 0, 12, 12, base);
  for (let i = 0; i < 12; i++) { P.px(g, i, i, lattice); P.px(g, 11 - i, i, lattice); }
  for (let i = 0; i < 12; i += 2) P.px(g, i, (i + 6) % 12, P.mix(base, lattice, 0.5));
  P.px(g, 0, 0, thread); P.px(g, 6, 6, thread); P.px(g, 5, 6, thread2); P.px(g, 7, 6, thread2); P.px(g, 6, 5, thread2); P.px(g, 6, 7, thread2);
  P.px(g, 11, 0, thread2); P.px(g, 0, 11, thread2);
  return c;
}
function fringe(a, b, knot) {
  const [c, g] = P.mk(4, 7);
  P.rect(g, 0, 0, 4, 2, knot);
  P.px(g, 0, 0, b);
  for (let y = 2; y < 7; y++) { P.px(g, 0, y, y % 2 ? a : b); P.px(g, 2, y, y % 2 ? b : a); }
  P.px(g, 1, 6, a);
  return c;
}

// ---------------------------------------------------------------------------
// Thème
// ---------------------------------------------------------------------------
defineTheme('oracles', (t) => {
  const { tex } = t.P;
  const img1 = (c) => t.img(c, 1);
  const em = { sun: sunEmblem(), moon: moonEmblem(), curse: skullEmblem(), neutral: stoneEmblem() };

  // faces des tablettes (dos = grès gravé, faces révélées = emblème)
  const plain = sandstone(SAND[3], SAND[2], SAND[4], null, 3);
  const sunKey = sandstone('#e8c89a', '#d0a070', SAND[4], (g) => {
    for (const [x, y] of [[5, 5], [17, 17]]) {
      P.px(g, x, y, DUSK[3]); P.px(g, x - 2, y, '#d0a070'); P.px(g, x + 2, y, '#d0a070'); P.px(g, x, y - 2, '#d0a070'); P.px(g, x, y + 2, '#d0a070');
      P.px(g, x - 1, y - 1, '#d0a070'); P.px(g, x + 1, y + 1, '#d0a070'); P.px(g, x + 1, y - 1, '#d0a070'); P.px(g, x - 1, y + 1, '#d0a070');
    }
  }, 4);
  const moonKey = sandstone('#c8cce4', '#a0a8cc', '#e4e8f4', (g) => {
    for (const [x, y] of [[5, 5], [17, 17]]) { P.px(g, x, y - 1, '#8a94c0'); P.px(g, x - 1, y, '#8a94c0'); P.px(g, x - 1, y + 1, '#8a94c0'); P.px(g, x, y + 2, '#8a94c0'); }
  }, 5);
  const neutralKey = sandstone('#b8b0a6', '#9a9288', '#cec6ba', null, 6);
  const curseKey = (() => {
    const [c, g] = P.mk(12, 12);
    P.rect(g, 0, 0, 12, 12, '#2a1838');
    for (let i = 0; i < 12; i++) { P.px(g, i, i, '#4a2260'); P.px(g, 11 - i, i, '#4a2260'); }
    P.px(g, 6, 2, PLUM); P.px(g, 2, 9, PLUM);
    return c;
  })();
  const sunFace = (() => {
    const c = tex.diamonds(8, { colors: [DUSK[3], '#f49a5a', DUSK[4]] });
    const g = c.getContext('2d');
    P.px(g, 0, 0, DUSK[5]);
    return c;
  })();
  const moonFace = tex.speckle(24, 24, '#1a2266', [NIGHT[2], NIGHT[5], '#222c78', NIGHT[2]], 0.08, 9);
  const neutralFace = (() => {
    const c = tex.stone(24, 24, { colors: ['#6e6680', '#5a5270', '#8a84a0', '#3e3854'], bw: 12, bh: 8, seed: 3 });
    const g = c.getContext('2d');
    P.line(g, 3, 0, 6, 9, '#3e3854'); P.line(g, 6, 9, 4, 15, '#3e3854'); P.line(g, 18, 12, 22, 23, '#3e3854');
    return c;
  })();
  const curseFace = tex.blotch(32, 32, { colors: ['#1c0c2a', '#120818', '#3a1650'], seed: 13, scale: 0.12, amount: 0.9 });
  // fumée violette (transparente, elle monte en boucle au-dessus du crâne)
  const smoke = (() => {
    const [c, g] = P.mk(24, 32);
    P.veil(g, 0, 0, 24, 32, '#6a2a8a', (x, y) => {
      const a = P.fbm2(x * 0.16, y * 0.12, 5);
      const b = P.fbm2((x - 24) * 0.16, y * 0.12, 5);
      const cc = P.fbm2(x * 0.16, (y - 32) * 0.12, 5);
      const d = P.fbm2((x - 24) * 0.16, (y - 32) * 0.12, 5);
      const fx = x / 24;
      const fy = y / 32;
      const v = (a * (1 - fx) + b * fx) * (1 - fy) + (cc * (1 - fx) + d * fx) * fy;
      return P.clamp((v - 0.48) * 3.5);
    });
    return c;
  })();

  // cadres des tablettes (3 anneaux, ×2) : grès, or, argent, pierre, maudit
  const tabCorner = (stud) => (g, S, B) => {
    for (const [x, y] of [[1, 1], [S - 3, 1], [1, S - 3], [S - 3, S - 3]]) { P.px(g, x, y, stud); P.px(g, x + 1, y + 1, P.shade(stud, -0.35)); }
  };
  const tab = (rings, stud) => t.frame(rings, { round: 1, corner: tabCorner(stud) }, 2);

  // phylactère : deux rouleaux de parchemin en 9 tranches (bords gauche et droit), bande centrale = fond
  const scroll = (() => {
    const [c, g] = P.mk(24, 24);
    const roll = [INK, SAND[1], SAND[2], SAND[3], SAND[4], SAND[3], SAND[2], SAND[1]];
    for (let x = 0; x < 8; x++) {
      P.rect(g, x, 2, 1, 20, roll[x]);
      P.rect(g, 23 - x, 2, 1, 20, roll[x]);
    }
    for (const x0 of [0, 16]) {
      P.rect(g, x0, 2, 8, 1, INK); P.rect(g, x0, 21, 8, 1, INK);
      P.rect(g, x0 + 2, 0, 4, 2, '#5a2a1a'); P.rect(g, x0 + 2, 22, 4, 2, '#5a2a1a');
      P.px(g, x0 + 3, 0, '#a0602a'); P.px(g, x0 + 3, 22, '#a0602a');
      P.rect(g, x0 + 1, 8, 6, 1, SAND[2]); P.rect(g, x0 + 1, 15, 6, 1, SAND[2]);
    }
    P.rect(g, 8, 6, 8, 1, INK); P.rect(g, 8, 7, 8, 1, SAND[2]);
    P.rect(g, 8, 16, 8, 1, SAND[1]); P.rect(g, 8, 17, 8, 1, INK);
    return c;
  })();
  const parchment = tex.blotch(32, 32, { colors: ['#e6d4aa', '#d4bc8a', '#f2e6c6'], seed: 21, scale: 0.14, amount: 0.7 });

  // table de pierre gravée : dalles, cartes du ciel incisées
  const table = (() => {
    const c = tex.stone(48, 48, { colors: ['#36304c', '#2b2640', '#423b5c', '#1e1a30'], bw: 24, bh: 16, seed: 8, jitter: 0.3 });
    const g = c.getContext('2d');
    const r = P.rng(4);
    const pts = Array.from({ length: 5 }, () => [r.int(3, 44), r.int(3, 44)]);
    for (let i = 0; i + 1 < pts.length; i++) P.line(g, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], '#4c4468');
    for (const [x, y] of pts) { P.px(g, x, y, '#7a6e9e'); P.px(g, x + 1, y + 1, '#1e1a30'); }
    P.ring(g, 36, 12, 5, '#4c4468');
    P.px(g, 36, 12, '#6a5e8a');
    return c;
  })();

  const css = [];
  const bg = (sel, c, scale = 1) => css.push(`${sel}{background-image:${t.img(c, scale)}}`);
  for (const k of ['sun', 'moon', 'curse', 'neutral']) {
    css.push(`.or-em-${k}{--or-em:${img1(em[k])}}`);
    bg(`.or-ico.i-${k}`, icon16(k), 2);
  }
  bg('.or-ico.i-oracle', icon16('oracle'), 2);
  bg('.or-ico.i-mage', icon16('mage'), 2);
  bg('.or-quill', quill(), 3);
  bg('.or-seal.g-sun', seal(DUSK[2], DUSK[4], DUSK[1]), 2);
  bg('.or-seal.g-moon', seal(NIGHT[2], NIGHT[5], NIGHT[1]), 2);
  bg('.or-pip.p-sun.on', pip(true, 'sun'), 2);
  bg('.or-pip.p-moon.on', pip(true, 'moon'), 2);
  bg('.or-pip', pip(false), 2);
  // tablettes de la tuile d'accueil : 16×23, montrées ×2
  const mini = (face, emblem, frameCols) => {
    const [c, g] = P.mk(16, 23);
    const pat = g.createPattern(face, 'repeat');
    g.fillStyle = pat;
    g.fillRect(0, 0, 16, 23);
    P.box(g, 0, 0, 16, 23, INK);
    P.box(g, 1, 1, 14, 21, frameCols[0]);
    P.rect(g, 1, 21, 14, 1, frameCols[1]);
    P.rect(g, 14, 1, 1, 21, frameCols[1]);
    g.drawImage(emblem, 8 - (emblem.width >> 1), 11 - (emblem.height >> 1));
    return c;
  };
  bg('.or-mini.m-sun', mini(sunFace, icon16('sun'), [DUSK[5], DUSK[2]]), 2);
  bg('.or-mini.m-moon', mini(moonFace, icon16('moon'), [NIGHT[5], NIGHT[2]]), 2);
  bg('.or-mini.m-curse', mini(curseFace, icon16('curse'), [VIOLET, PLUM]), 2);

  return {
    // grimoire : cuir relié, filet d'or et filet d'argent, coins de métal
    frame: t.frame([INK, [DUSK[5], DUSK[3]], [DUSK[4], '#8a4a2a'], INK, [NIGHT[5], NIGHT[2]], INK], {
      round: 2,
      corner: (g, S, B) => {
        for (const [fx, fy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
          for (let k = 0; k < B + 1; k++) {
            for (let j = 0; j < B + 1 - k; j++) {
              const x = fx ? S - 1 - j : j;
              const y = fy ? S - 1 - k : k;
              if (j + k < 2) continue;
              P.px(g, x, y, j + k === B ? INK : j === 0 || k === 0 ? DUSK[3] : (j + k) % 3 ? DUSK[4] : DUSK[5]);
            }
          }
          const sx = fx ? S - 4 : 2;
          const sy = fy ? S - 4 : 2;
          P.rect(g, sx, sy, 2, 2, NIGHT[6]);
          P.px(g, sx + 1, sy + 1, NIGHT[3]);
        }
      },
    }),
    frame2: t.frame([INK, [ST[3], ST[1]], INK], { round: 1 }),
    frame3: t.frame([INK, [DUSK[5], DUSK[3]], [DUSK[4], DUSK[1]]], { round: 1 }),
    // table de pierre : pierre taillée, filet or (haut-gauche) et argent (bas-droite), médaillons aux coins
    'felt-frame': t.frame([INK, [ST[4], ST[2]], [ST[3], ST[1]], INK, [DUSK[4], NIGHT[4]], INK], {
      corner: (g, S, B) => {
        for (const [x, y, left] of [[0, 0, 1], [S - B, 0, 0], [0, S - B, 1], [S - B, S - B, 0]]) {
          P.rect(g, x, y, B, B, INK);
          P.rect(g, x + 1, y + 1, B - 2, B - 2, left ? DUSK[3] : NIGHT[3]);
          P.rect(g, x + 2, y + 2, B - 4, B - 4, left ? DUSK[4] : NIGHT[5]);
          P.px(g, x + (B >> 1), y + (B >> 1), left ? DUSK[5] : NIGHT[6]);
        }
      },
    }),
    // bannières brodées des guildes (épaisseur de frame2)
    'or-ban-sun': t.frame([INK, [DUSK[5], DUSK[2]], ['#8a3448', '#4a1430']], { round: 1, stud: DUSK[4] }),
    'or-ban-moon': t.frame([INK, [NIGHT[6], NIGHT[2]], ['#24307a', '#0e1238']], { round: 1, stud: NIGHT[5] }),
    // tablettes
    'or-tab': tab([INK, [SAND[4], SAND[1]], [SAND[3], SAND[2]]], DUSK[4]),
    'or-tab-sun': tab([INK, [DUSK[5], DUSK[2]], [DUSK[4], DUSK[3]]], DUSK[5]),
    'or-tab-moon': tab([INK, [NIGHT[6], NIGHT[2]], [NIGHT[5], NIGHT[3]]], NIGHT[6]),
    'or-tab-neutral': tab([INK, [ST[4], ST[1]], [ST[3], ST[2]]], ST[4]),
    'or-tab-curse': tab([INK, [VIOLET, PLUM], ['#5a1a7a', INK]], VIOLET),
    tex: tex.blotch(48, 48, { colors: [LEATHER[2], LEATHER[1], LEATHER[3]], seed: 7, scale: 0.1, amount: 0.85 }),
    tex2: tex.speckle(32, 32, LEATHER[1], [LEATHER[0], LEATHER[2]], 0.1, 3),
    felt: table,
    vars: {
      '--or-face': t.img(plain, 2),
      '--or-face-k-sun': t.img(sunKey, 2),
      '--or-face-k-moon': t.img(moonKey, 2),
      '--or-face-k-neutral': t.img(neutralKey, 2),
      '--or-face-k-curse': t.img(curseKey, 2),
      '--or-face-sun': t.img(sunFace, 3),
      '--or-face-moon': t.img(moonFace, 2),
      '--or-face-neutral': t.img(neutralFace, 2),
      '--or-face-curse': t.img(curseFace, 2),
      '--or-smoke': t.img(smoke, 2),
      '--or-fab-sun': t.img(fabric('#4a1430', '#6a2440', DUSK[4], DUSK[3]), 3),
      '--or-fab-moon': t.img(fabric('#0e1238', '#1c2a6a', NIGHT[5], NIGHT[3]), 3),
      '--or-fringe-sun': t.img(fringe(DUSK[4], DUSK[3], DUSK[2]), 3),
      '--or-fringe-moon': t.img(fringe(NIGHT[5], NIGHT[3], NIGHT[2]), 3),
      '--or-scroll': t.img(scroll, 3),
      '--or-parchment': t.img(parchment, 2),
    },
    css: css.join('\n'),
  };
});

// ---------------------------------------------------------------------------
// Règles de l'indice (même pliage que le serveur : sans accents, Œ -> OE, majuscules, lettres et chiffres)
// ---------------------------------------------------------------------------
const wfold = (w) => String(w ?? '')
  .replace(/œ/gi, 'OE').replace(/æ/gi, 'AE')
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toUpperCase().replace(/[^A-Z0-9]/g, '');

// État local (survit aux rendus déclenchés par les autres joueurs)
let draft = '';
let count = 1;
let turnKey = null;
let seen = new Set(); // mots déjà affichés révélés (l'animation ne joue qu'une fois)
let autoFocused = null; // le champ indice prend le focus une seule fois par tour
let boardSeen = false; // le grimoire est déjà ouvert à l'écran (les tablettes n'arrivent qu'une fois)

function clueProblem(v, word) {
  const w0 = word.trim();
  if (!w0) return '';
  if (/\s/.test(w0)) return 'UN SEUL MOT, SANS ESPACE';
  if (!/^[\p{L}\p{N}'’-]+$/u.test(w0)) return 'LETTRES SEULEMENT';
  const f = wfold(w0);
  if (f.length < 2) return 'INDICE TROP COURT';
  for (let i = 0; i < 25; i++) {
    if (v.revealed[i]) continue;
    const w = wfold(v.words[i]);
    if (f === w) return `INTERDIT : C’EST UN MOT DE LA GRILLE (${v.words[i]})`;
    if ((w.length >= 3 && f.includes(w)) || (f.length >= 3 && w.includes(f))) return `INTERDIT : TROP PROCHE DE ${v.words[i]}`;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Morceaux d'interface
// ---------------------------------------------------------------------------
const ico = (k, extra = '') => `<i class="or-ico i-${k} ${extra}" aria-hidden="true"></i>`;
const emblem = (k, extra = '') => `<i class="or-em or-em-${k} ${extra}" aria-hidden="true"></i>`;

function pips(v, t) {
  const total = v.total[t];
  const found = total - v.left[t];
  let h = '';
  for (let i = 0; i < total; i++) h += `<i class="or-pip p-${t} ${i < found ? 'on' : ''}"></i>`;
  return `<span class="or-pips" title="${found} RUNE${found > 1 ? 'S' : ''} RÉVÉLÉE${found > 1 ? 'S' : ''} SUR ${total}">${h}</span>`;
}

function guild(t, v, c) {
  const list = v.players.filter((p) => p.team === t);
  const meP = v.players.find((p) => p.id === c.me);
  const teams = v.phase === 'teams';
  const oracle = v.oracles[t];
  const playing = v.phase === 'clue' || v.phase === 'guess';
  const canReplace = playing && c.seated && oracle && !c.online(oracle) && list.some((p) => p.id !== oracle && c.online(p.id));
  return `<section class="or-guild g-${t} ${v.turn === t ? 'turn' : ''} ${v.winTeam === t ? 'won' : ''} ${meP?.team === t ? 'mine' : ''}" aria-label="Guilde ${DU[t]}">
    <div class="or-guild-head">${emblem(t, 'or-ban-em')}
      <div class="or-guild-title"><b>${TEAM[t]}</b>
        <span class="or-runes" title="Runes restantes">${teams ? `${list.length} MAGE${list.length > 1 ? 'S' : ''}` : `${v.left[t]} RUNE${v.left[t] > 1 ? 'S' : ''} <i>À TROUVER</i>`}</span>
      </div>
      ${v.turn === t ? '<span class="or-turn-tag">À SON TOUR</span>' : ''}
    </div>
    ${teams ? '' : pips(v, t)}
    <ul class="or-members">
      ${list.map((p) => `<li class="${p.id === c.me ? 'me' : ''} ${p.oracle ? 'is-oracle' : ''}" data-pid="${p.id}">${c.chip(p.id)}<span class="or-role ${p.oracle ? 'oracle' : ''}">${ico(p.oracle ? 'oracle' : 'mage')}${p.oracle ? 'ORACLE' : 'MAGE'}</span></li>`).join('') || '<li class="muted tiny">PERSONNE</li>'}
    </ul>
    ${teams && meP ? `<div class="or-guild-actions">
      ${meP.team !== t ? `<button class="btn btn-small ${t === 'sun' ? 'btn-yellow' : 'btn-blue'}" data-team="${t}">REJOINDRE ${LE[t]}</button>` : ''}
      ${meP.team === t && !meP.oracle ? '<button class="btn btn-small btn-dark" data-oracle>DEVENIR ORACLE</button>' : ''}
    </div>` : ''}
    ${canReplace ? `<button class="btn btn-small btn-red" data-replace="${t}" title="L’oracle est hors ligne">REMPLACER L’ORACLE ABSENT</button>` : ''}
  </section>`;
}

function tileHtml(v, i, canGuess, c, enter) {
  const r = v.revealed[i];
  const k = v.key ? v.key[i] : null;
  const pointed = v.pointed && v.pointed.i === i;
  const cls = ['or-word'];
  const word = String(v.words[i]);
  if (word.length >= 8) cls.push('long');
  if (word.length >= 10) cls.push('xl');
  if (r) cls.push('rev', 'rev-' + r.color, 'or-em-' + r.color, seen.has(i) ? '' : 'fresh');
  else if (k) cls.push('k-' + k);
  if (pointed) cls.push('pointed', 'by-' + v.turn);
  const clickable = canGuess && !r;
  if (clickable) cls.push('can');
  if (enter) cls.push('enter');
  const mark = r ? '' : k ? ico(k, 'or-mark') : '';
  const who = pointed ? `<img class="avatar or-pointer" src="${c.avatar(v.pointed.pid)}" alt="" title="${esc(c.name(v.pointed.pid))}">` : '';
  const title = clickable ? (pointed ? 'RECLIQUE POUR RÉVÉLER' : 'CLIQUE POUR POINTER') : '';
  const tag = clickable ? 'button' : 'div';
  const label = r ? ` (${r.color === 'curse' ? 'MOT MAUDIT' : r.color === 'neutral' ? 'NEUTRE' : 'RUNE ' + DU[r.color]})` : k ? ` (${k === 'curse' ? 'MAUDIT' : k === 'neutral' ? 'NEUTRE' : DU[k]})` : '';
  return `<${tag} class="${cls.filter(Boolean).join(' ')}" data-i="${i}" ${tag === 'button' ? 'type="button"' : ''} ${title ? `title="${title}"` : ''} ${enter ? `style="animation-delay:${i * 35}ms"` : ''} aria-label="${esc(word)}${label}">
    <span class="or-text">${esc(word)}</span>${mark}${who}${pointed && clickable ? '<span class="or-confirm">RÉVÉLER ?</span>' : ''}
  </${tag}>`;
}

function status(v, c) {
  const meP = v.players.find((p) => p.id === c.me);
  const myTeam = meP?.team;
  switch (v.phase) {
    case 'teams':
      return v.ready
        ? 'GUILDES PRÊTES : APPUYEZ SUR C’EST PARTI !'
        : 'FORMEZ LES GUILDES : AU MOINS 2 MAGES ET UN ORACLE DE CHAQUE CÔTÉ';
    case 'clue': {
      const o = v.oracles[v.turn];
      if (o === c.me) return `ORACLE ${DU[v.turn]} : DONNE UN INDICE`;
      if (myTeam === v.turn) return `TON ORACLE (${c.name(o)}) CHERCHE UN INDICE...`;
      return `L’ORACLE ${DU[v.turn]} (${c.name(o)}) CHERCHE UN INDICE...`;
    }
    case 'guess': {
      const cl = v.clue;
      const left = cl.max == null ? null : cl.max - cl.guesses;
      const goal = cl.count === INF || cl.count === 0
        ? 'ESSAIS ILLIMITÉS'
        : `${cl.count} MOT${cl.count > 1 ? 'S' : ''}, ${left} ESSAI${left > 1 ? 'S' : ''} RESTANT${left > 1 ? 'S' : ''}`;
      if (v.oracles[v.turn] === c.me) return `TES MAGES CHERCHENT (${goal}). PAS UN MOT, ORACLE !`;
      if (myTeam === v.turn) return `${TEAM[v.turn]} : TROUVEZ VOS RUNES (${goal})`;
      return `${LE[v.turn]} CHERCHE SES RUNES (${goal})...`;
    }
    case 'over': {
      const loser = other(v.winTeam);
      return v.reason === 'curse'
        ? `${LE[loser]} A RÉVÉLÉ LE MOT MAUDIT : VICTOIRE ${DU[v.winTeam]} !`
        : `TOUTES LES RUNES ${DU[v.winTeam]} SONT RÉVÉLÉES : VICTOIRE !`;
    }
    default: return '';
  }
}

function clueForm(v) {
  const problem = clueProblem(v, draft);
  const ok = problem === null;
  const counts = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, INF];
  return `<div class="or-form g-${v.turn}">
    <div class="or-form-row">
      <i class="or-quill" aria-hidden="true"></i>
      <input id="or-clue" class="input or-input" maxlength="24" placeholder="TON INDICE" autocomplete="off" spellcheck="false" aria-label="Indice d’un seul mot">
      <button class="btn btn-green or-send" data-send ${ok ? '' : 'disabled'}>DONNER L’INDICE</button>
    </div>
    <div class="or-counts" role="group" aria-label="Nombre de mots visés">
      <span class="or-counts-label tiny">NOMBRE DE MOTS :</span>
      ${counts.map((n) => `<button class="btn btn-small or-count ${n === count ? 'on' : ''}" data-count="${n}" aria-pressed="${n === count}">${countLabel(n)}</button>`).join('')}
    </div>
    <p class="or-hint tiny ${problem ? 'bad' : ''}" id="or-hint" aria-live="polite">${hintText(problem)}</p>
  </div>`;
}

function hintText(problem) {
  if (problem) return problem;
  if (problem === '') return 'UN SEUL MOT, QUI NE SOIT NI DANS LA GRILLE NI PROCHE D’UN MOT DE LA GRILLE. 0 OU ∞ = ESSAIS ILLIMITÉS.';
  return `TES MAGES AURONT ${count === INF || count === 0 ? 'DES ESSAIS ILLIMITÉS' : `${count + 1} ESSAIS AU PLUS`}.`;
}

function clueBanner(v) {
  if (v.phase === 'guess') {
    const cl = v.clue;
    return `<div class="or-clue g-${v.turn}" role="status">
      ${ico(v.turn)}<span class="or-clue-word">${esc(cl.word)}</span><span class="or-seal or-clue-n g-${v.turn}" title="Nombre de mots visés">${countLabel(cl.count)}</span>
      <span class="or-clue-meta tiny">${cl.guesses} RÉVÉLÉ${cl.guesses > 1 ? 'S' : ''}${cl.max != null ? ` / ${cl.max} MAX` : ''}</span>
    </div>`;
  }
  if (v.phase === 'clue') {
    return `<div class="or-clue g-${v.turn} waiting" role="status"><i class="or-quill" aria-hidden="true"></i><span class="tiny">L’ORACLE ${DU[v.turn]} ÉCRIT<span class="or-dots">...</span></span></div>`;
  }
  return '';
}

function logHtml(v) {
  if (!v.log.length) return '';
  return `<div class="or-log">
    <span class="or-log-title tiny">INDICES DONNÉS</span>
    <ol>${[...v.log].reverse().map((e) => `<li class="g-${e.team}">${ico(e.team)}<b>${esc(e.word)}</b> ${countLabel(e.count)}<span class="or-log-found"> → ${e.found} TROUVÉ${e.found > 1 ? 'S' : ''}</span></li>`).join('')}</ol>
  </div>`;
}

// ---------------------------------------------------------------------------
// Rendu
// ---------------------------------------------------------------------------
function render(root, c) {
  const v = c.view;
  const meP = v.players.find((p) => p.id === c.me);
  // le décor : le côté du ciel de la guilde qui joue domine (en fin de partie : celui des vainqueurs)
  const side = v.turn || v.winTeam;
  c.scene.param('turn', side === 'sun' ? 0 : side === 'moon' ? 1 : 0.5);

  // Préserver la saisie de l'indice (focus, curseur) à travers les rendus
  const prev = $('#or-clue', root);
  const focused = !!prev && document.activeElement === prev;
  const sel = focused ? [prev.selectionStart, prev.selectionEnd] : null;

  // nouveau tour d'indice : on repart d'une saisie vide
  const key = `${v.phase}:${v.turn}:${v.clues}`;
  if (key !== turnKey) {
    if (turnKey !== null && v.phase === 'clue' && v.oracles[v.turn] === c.me) c.sfx.turn();
    if (v.phase === 'clue') { draft = ''; count = 1; }
    turnKey = key;
  }

  const myOracleTurn = v.phase === 'clue' && v.oracles[v.turn] === c.me;
  // un mage qui a remplacé l'oracle a vu la clé : il ne devine plus
  const isGuesser = !!meP && meP.team === v.turn && !meP.oracle && !meP.seer;
  const canGuess = v.phase === 'guess' && isGuesser;
  const guessers = v.players.filter((p) => p.team === v.turn && !p.oracle && !p.seer);
  const allAway = v.phase === 'guess' && guessers.every((p) => !c.online(p.id));
  const canPass = v.phase === 'guess' && ((isGuesser && v.clue.guesses >= 1) || (c.seated && allAway));

  let center;
  if (v.phase === 'teams') {
    boardSeen = false;
    center = `<div class="felt or-felt or-lobby">
      <div class="or-duel">${emblem('sun', 'or-duel-em')}<span class="or-vs">CONTRE</span>${emblem('moon', 'or-duel-em')}</div>
      <p class="or-intro">CHAQUE GUILDE A SON <b>ORACLE</b> : LUI SEUL VOIT QUELS MOTS SONT SES RUNES.<br>LES AUTRES SONT LES <b>MAGES</b> : ILS DEVINENT À PARTIR DE SES INDICES.</p>
      ${c.seated ? `<button class="btn btn-big btn-green" data-go ${v.ready ? '' : 'disabled'}>C’EST PARTI !</button>` : ''}
    </div>`;
  } else {
    const enter = !boardSeen && !c.demo;
    boardSeen = true;
    center = `<div class="felt or-felt ${v.isOracle && v.phase !== 'over' ? 'seer' : ''}">
      ${clueBanner(v)}
      <div class="or-board ${canGuess ? 'guessing' : ''}">${v.words.map((_, i) => tileHtml(v, i, canGuess, c, enter)).join('')}</div>
      ${v.isOracle && v.phase !== 'over' ? `<p class="or-legend tiny">${ico('sun')}SOLEIL ${ico('moon')}LUNE ${ico('neutral')}NEUTRE ${ico('curse')}MAUDIT</p>` : ''}
    </div>`;
  }

  let controls = '';
  if (myOracleTurn) controls = clueForm(v);
  else if (canGuess) {
    controls = '<p class="or-tip tiny center">CLIQUE UN MOT POUR LE POINTER (TA GUILDE LE VOIT), PUIS RECLIQUE POUR LE RÉVÉLER.</p>';
  }
  if (canPass) {
    controls += `<div class="actions-row"><button class="btn btn-dark or-pass" data-pass>${allAway && !isGuesser ? 'PASSER (MAGES ABSENTS)' : 'PASSER LA MAIN'}</button></div>`;
  }
  if (v.isOracle && v.phase !== 'over' && v.phase !== 'teams' && !myOracleTurn) {
    controls += '<p class="or-tip tiny center">TU ES ORACLE : TU VOIS LA COULEUR DE CHAQUE MOT. NE DIS RIEN D’AUTRE QUE TES INDICES !</p>';
  }
  if (meP?.seer && !meP.oracle && v.phase !== 'over') {
    controls += '<p class="or-tip tiny center">TU AS VU LA CLÉ EN REMPLAÇANT L’ORACLE : TU NE DEVINES PLUS, AIDE TA GUILDE SANS RIEN DÉVOILER.</p>';
  }
  if (!c.seated) controls += '<p class="or-tip tiny center">TU REGARDES CETTE PARTIE.</p>';

  root.innerHTML = `
    <div class="g-head">
      <span class="round-label">${v.phase === 'teams' ? 'LES GUILDES SE FORMENT' : `INDICE N° ${Math.max(1, v.clues)}`}</span>
      ${v.phase !== 'teams' ? `<span class="or-score" title="Runes restantes à trouver">
        <span class="or-sc g-sun ${v.turn === 'sun' ? 'turn' : ''}">${ico('sun')}<b>${v.left.sun}</b></span>
        <span class="or-sc-sep tiny">RUNES<br>À TROUVER</span>
        <span class="or-sc g-moon ${v.turn === 'moon' ? 'turn' : ''}"><b>${v.left.moon}</b>${ico('moon')}</span>
      </span>` : `<span class="or-starts tiny">${ico(v.start)} ${LE[v.start]} COMMENCERA (9 RUNES)</span>`}
    </div>
    <div class="or-guilds">${guild('sun', v, c)}${guild('moon', v, c)}</div>
    <div class="status ${myOracleTurn || canGuess ? 'my-turn' : ''}">${status(v, c)}</div>
    ${center}
    ${controls}
    ${logHtml(v)}
  `;

  v.revealed.forEach((r, i) => { if (r) seen.add(i); });

  // --- interactions ---
  for (const b of $$('[data-team]', root)) b.addEventListener('click', () => c.act({ type: 'team', team: b.dataset.team }));
  $('[data-oracle]', root)?.addEventListener('click', () => c.act({ type: 'oracle' }));
  $('[data-go]', root)?.addEventListener('click', () => c.act({ type: 'go' }));
  for (const b of $$('[data-replace]', root)) b.addEventListener('click', () => c.act({ type: 'replace', team: b.dataset.replace }));
  $('[data-pass]', root)?.addEventListener('click', () => c.act({ type: 'pass' }));
  for (const b of $$('.or-board button.or-word', root)) {
    b.addEventListener('click', () => { c.sfx.click(); c.act({ type: 'point', i: Number(b.dataset.i) }); });
  }

  const input = $('#or-clue', root);
  if (input) {
    input.value = draft;
    if (focused && !c.demo) {
      input.focus();
      try { input.setSelectionRange(sel[0], sel[1]); } catch { /* ignore */ }
    }
    const refresh = () => {
      const problem = clueProblem(v, draft);
      const hint = $('#or-hint', root);
      hint.textContent = hintText(problem);
      hint.classList.toggle('bad', !!problem);
      $('[data-send]', root).disabled = problem !== null;
    };
    input.addEventListener('input', () => { draft = input.value; refresh(); });
    const send = async () => {
      if (clueProblem(v, draft) !== null) { c.sfx.error(); return; }
      const ok = await c.act({ type: 'clue', word: draft.trim(), count });
      if (ok) draft = '';
    };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } });
    $('[data-send]', root).addEventListener('click', send);
    for (const b of $$('[data-count]', root)) {
      b.addEventListener('click', () => {
        count = b.dataset.count === INF ? INF : Number(b.dataset.count);
        c.sfx.click();
        render(root, c);
        if (!c.demo) $('#or-clue', root)?.focus();
      });
    }
    if (!c.demo && !focused && autoFocused !== turnKey && !matchMedia('(pointer: coarse)').matches) input.focus();
    autoFocused = turnKey;
  }
}

// ---------------------------------------------------------------------------
// Événements (toasts, sons, particules, décor)
// ---------------------------------------------------------------------------
const COLORS = {
  sun: [DUSK[4], DUSK[5], DUSK[3], '#ffffff'],
  moon: [NIGHT[4], NIGHT[5], NIGHT[6], NIGHT[3]],
  neutral: [ST[3], ST[4], ST[2]],
  curse: [VIOLET, PLUM, '#5a1a7a', INK],
};
const TINT = { sun: DUSK[4], moon: NIGHT[4], neutral: ST[4], curse: VIOLET };
const later = (fn, ms = 90) => setTimeout(fn, ms);
const wordEl = (i) => $(`.or-word[data-i="${i}"]`);

function onEvents(list, by, c) {
  const v = c.view;
  const meP = v?.players.find((p) => p.id === c.me);
  for (const e of list) {
    switch (e.type) {
      case 'team':
        c.sfx.pop();
        if (e.pid !== c.me) c.toast(`${c.name(e.pid)} REJOINT ${LE[e.team]}`);
        later(() => c.fx.burstOn($(`.or-guild.g-${e.team} li[data-pid="${e.pid}"]`), { count: 14, speed: 1.4, colors: COLORS[e.team], shape: 'star' }));
        break;
      case 'oracle':
        c.sfx.sparkle();
        c.toast(`${c.name(e.pid)} DEVIENT L’ORACLE ${DU[e.team]}`);
        later(() => c.fx.ringOn($(`.or-guild.g-${e.team} li[data-pid="${e.pid}"] .or-role`), { color: TINT[e.team], r: 14 }));
        break;
      case 'go':
        c.sfx.chime();
        c.toast(`LE GRIMOIRE S’OUVRE : ${LE[e.start]} COMMENCE !`, 3000);
        c.scene.pulse('go', { team: e.start });
        c.fx.rain('stars', 1400, { colors: [...COLORS.sun.slice(0, 2), ...COLORS.moon.slice(0, 2)] });
        break;
      case 'clue':
        c.sfx.chime();
        c.toast(`${TEAM[e.team]} : « ${e.word} » ${countLabel(e.count)}`, 3500);
        c.scene.pulse('clue', { team: e.team });
        later(() => {
          const el = $('.or-clue');
          c.fx.ringOn(el, { color: TINT[e.team], r: 46, life: 26 });
          c.fx.ringOn(el, { color: '#f4f8ff', r: 28, life: 18 });
          c.burstOn(el, { count: 28, speed: 2, colors: COLORS[e.team], shape: 'star', gravity: 0.02 });
        });
        break;
      case 'point':
        if (e.pid !== c.me) c.sfx.tick();
        later(() => c.fx.ringOn(wordEl(e.i), { color: TINT[v?.turn] || '#f4f8ff', r: 16, life: 14 }), 40);
        break;
      case 'reveal': {
        const mine = meP && meP.team === e.team;
        c.sfx.flip();
        if (e.color === 'curse') {
          c.scene.pulse('curse');
          c.sfx.boom();
          setTimeout(() => c.sfx.bad(), 250);
          c.fx.flash(PLUM, 520);
          c.shake(5, 700);
          c.toast(`${c.name(e.pid)} RÉVÈLE ${e.word} : LE MOT MAUDIT !`, 3500);
          later(() => {
            const el = wordEl(e.i);
            c.burstOn(el, { count: 60, speed: 1.6, colors: COLORS.curse, shape: 'smoke', gravity: -0.03, life: 80 });
            c.burstOn(el, { count: 30, speed: 3, colors: [VIOLET, '#f4f8ff'], shape: 'spark' });
            c.fx.floatText(el, 'MAUDIT !', { color: VIOLET, size: 18 });
          });
        } else if (e.color === e.team) {
          c.scene.pulse(e.team);
          if (mine || !meP) { c.sfx.sparkle(); c.sfx.good(); } else c.sfx.card();
          c.toast(`${e.word} : RUNE ${DU[e.team]} !`);
          later(() => {
            const el = wordEl(e.i);
            c.burstOn(el, { count: 34, speed: 2.2, colors: COLORS[e.team], shape: 'star' });
            c.fx.ringOn(el, { color: TINT[e.team], r: 24 });
            c.fx.floatText(el, '+1 RUNE', { color: TINT[e.team], size: 14 });
          });
        } else if (e.color === 'neutral') {
          c.scene.pulse('neutral');
          c.sfx.thud();
          c.toast(`${e.word} : MOT NEUTRE`);
          later(() => {
            const el = wordEl(e.i);
            c.burstOn(el, { count: 26, speed: 1.2, colors: COLORS.neutral, shape: 'smoke', gravity: -0.01 });
            c.burstOn(el, { count: 18, speed: 1.6, colors: COLORS.neutral, shape: 'px', gravity: 0.1 });
          });
        } else {
          // rune de la guilde adverse : elle compte pour l'adversaire
          c.scene.pulse(e.color);
          if (mine) { c.sfx.bad(); c.shake(2, 300); } else c.sfx.good();
          c.toast(`${e.word} : RUNE ${DU[e.color]} !`);
          later(() => {
            const el = wordEl(e.i);
            c.burstOn(el, { count: 26, speed: 2.4, colors: COLORS[e.color], shape: 'spark' });
            c.fx.floatText(el, `+1 ${TEAM[e.color]}`, { color: TINT[e.color], size: 12 });
          });
        }
        break;
      }
      case 'pass':
        c.sfx.whoosh();
        c.toast(`${c.name(e.pid)} PASSE LA MAIN`);
        break;
      case 'endTurn':
        if (meP && meP.team === other(e.team)) c.sfx.turn(); else c.sfx.whoosh();
        c.toast(`AU TOUR ${DU[other(e.team)]}`);
        c.scene.pulse('turn', { team: other(e.team) });
        later(() => c.fx.ringOn($(`.or-guild.g-${other(e.team)} .or-ban-em`), { color: TINT[other(e.team)], r: 22 }), 140);
        break;
      case 'replace':
        c.sfx.alert();
        c.toast(`${c.name(e.pid)} REMPLACE L’ORACLE ${DU[e.team]}`, 3000);
        break;
      case 'over':
        c.scene.pulse('victory', { team: e.team });
        c.fx.rain('stars', 2600, { colors: COLORS[e.team] });
        later(() => c.burstOn($(`.or-guild.g-${e.team} .or-ban-em`), { count: 40, speed: 2.4, colors: COLORS[e.team], shape: 'star' }), 200);
        break;
      default:
    }
  }
}

function reset() { draft = ''; count = 1; turnKey = null; autoFocused = null; seen = new Set(); boardSeen = false; }

const tile = () => '<span class="or-tile-art"><i class="or-mini m-sun"></i><i class="or-mini m-curse"></i><i class="or-mini m-moon"></i></span>';

export default { render, onEvents, reset, tile };
