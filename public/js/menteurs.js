/* PIXEL TABLE — interface des DÉS MENTEURS. Thème : une auberge dans les Andes.
   Bois sombre sculpté et tissages andins : panneaux de planches, chemin de table tissé (aguayo), gobelets de cuir
   cousus et cloutés, dés en os gravés d'yeux pointés (le paco, joker, porte un soleil), ardoise de l'enchère,
   abaque pour composer son enchère, bandeau PALIFICO brodé, petites plaques de bois pour l'historique.
   Cadres, textures et pièces sont dessinés par le code (defineTheme). Styles : /css/menteurs.css (préfixe dm-). */
import { $, $$, esc, store } from './core.js';
import { defineTheme } from './theme.js';
import * as P from './pix.js';

// ---------------------------------------------------------------------------
// Thème : dés en os, gobelet de cuir, perles d'abaque, tissages, cadres de bois
// ---------------------------------------------------------------------------
const K = '#1e1214'; // encre des contours
const BONE = { hi: '#fffaf0', a: '#f2e8d0', b: '#e0d2b0', c: '#c2aa80', d: '#94784e' };
const RED = '#c8283a';
const YEL = '#f8c838';
const TUR = '#2ab0a8';
const WHT = '#f4f0e0';
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

// corps d'un dé en os vu de trois quarts : dessus (w × face) et tranche (edge), coins arrondis
function boneBody(w, face, edge, seed) {
  const H = face + edge;
  const [c, g] = P.mk(w, H);
  P.rect(g, 2, 0, w - 4, H, K);
  P.rect(g, 1, 1, w - 2, H - 2, K);
  P.rect(g, 0, 2, w, H - 4, K);
  P.rect(g, 1, face - 1, w - 2, edge - 1, BONE.c); // la tranche
  P.rect(g, 2, H - 2, w - 4, 1, BONE.d);
  P.rect(g, Math.round(w * 0.6), face, Math.round(w * 0.4) - 1, edge - 2, BONE.d);
  P.rect(g, 2, 1, w - 4, face - 2, BONE.a); // le dessus
  P.rect(g, 1, 2, w - 2, face - 4, BONE.a);
  P.veil(g, 2, 2, w - 4, face - 4, BONE.b, (x, y) => (x + y - face) / (face * 1.1));
  const r = P.rng(seed);
  for (let i = 0; i < w / 2; i++) P.px(g, r.int(3, w - 4), r.int(3, face - 4), r() < 0.5 ? BONE.c : BONE.b); // pores de l'os
  if (w > 14) for (let i = 0; i < 2; i++) P.rect(g, r.int(3, w - 9), r.int(4, face - 5), r.int(2, 4), 1, BONE.b); // stries
  P.rect(g, 2, 1, w - 4, 1, BONE.hi); // arêtes : lumière en haut à gauche
  P.rect(g, 1, 2, 1, face - 4, BONE.hi);
  P.rect(g, 2, face - 2, w - 4, 1, BONE.c);
  P.rect(g, w - 2, 2, 1, face - 4, BONE.c);
  P.rect(g, 3, 2, 2, 1, '#ffffff');
  return [c, g];
}

// œil gravé (cercle pointé), le décor traditionnel des dés en os
function ocellus(g, x, y) {
  const ink = '#3e1c10';
  P.rect(g, x + 1, y + 1, 3, 3, BONE.c);
  P.rect(g, x + 1, y, 3, 1, ink);
  P.rect(g, x + 1, y + 4, 3, 1, ink);
  P.rect(g, x, y + 1, 1, 3, ink);
  P.rect(g, x + 4, y + 1, 1, 3, ink);
  P.px(g, x + 1, y + 1, BONE.d);
  P.px(g, x + 2, y + 2, '#1e0c06');
  P.px(g, x + 4, y + 4, BONE.hi); // lèvre éclairée de la gravure
}

// Inti, le soleil : la marque du paco (le 1, joker)
function inti(g, cx, cy, R = 4) {
  for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
    for (let k = R + 1; k <= R + 4; k++) {
      P.px(g, cx + dx * k, cy + dy * k, RED);
      if (k === R + 1) { P.px(g, cx + dx * k + dy, cy + dy * k + dx, RED); P.px(g, cx + dx * k - dy, cy + dy * k - dx, RED); }
    }
  }
  for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    P.px(g, cx + dx * (R - 0), cy + dy * (R - 0), '#e07a20');
    P.px(g, cx + dx * (R + 1), cy + dy * (R + 1), YEL);
    P.px(g, cx + dx * (R + 2), cy + dy * (R + 2), '#e07a20');
  }
  P.disc(g, cx, cy, R, '#b85a18');
  P.disc(g, cx, cy, R - 1, YEL);
  P.rect(g, cx - 1, cy - R + 1, 2, 1, '#fff0a0');
  P.px(g, cx - 2, cy - R + 2, '#fff0a0');
  P.px(g, cx + 2, cy + 2, '#e07a20');
  P.px(g, cx - 1, cy - 1, '#6a2a10'); // le visage
  P.px(g, cx + 1, cy - 1, '#6a2a10');
  P.rect(g, cx - 1, cy + 1, 3, 1, '#a8401c');
}

function bigFace(v) {
  const [c, g] = boneBody(21, 21, 3, 30 + v);
  if (v === 1) inti(g, 10, 10, 4);
  else for (const k of PIPS[v]) ocellus(g, [2, 8, 14][k % 3], [2, 8, 14][(k / 3) | 0]);
  return c;
}
function miniFace(v) {
  const [c, g] = boneBody(12, 12, 2, 60 + v);
  if (v === 1) {
    P.rect(g, 5, 2, 2, 1, RED); P.rect(g, 5, 9, 2, 1, RED); P.rect(g, 2, 5, 1, 2, RED); P.rect(g, 9, 5, 1, 2, RED);
    P.rect(g, 4, 4, 4, 4, YEL);
    P.px(g, 4, 4, '#fff0a0'); P.px(g, 7, 7, '#b85a18'); P.px(g, 6, 7, '#e07a20'); P.px(g, 7, 6, '#e07a20');
  } else {
    for (const k of PIPS[v]) {
      const x = [2, 5, 8][k % 3];
      const y = [2, 5, 8][(k / 3) | 0];
      P.rect(g, x, y, 2, 2, '#4a2416');
      P.px(g, x + 1, y + 1, '#8a4a30');
    }
  }
  return c;
}

// gobelet de cuir retourné : coutures, clous de laiton, bande tissée
function cupImg() {
  const W = 25;
  const H = 29;
  const [c, g] = P.mk(W, H);
  const L = ['#e0a068', '#b8743e', '#8e5028', '#6a3818', '#4a2410'];
  const cx = 12;
  const top = 3;
  const bot = 27;
  const half = (y) => Math.round(8 + ((y - top) * 4) / (bot - top));
  const shadeAt = (x, y, hw) => {
    const f = (x - (cx - hw)) / (2 * hw);
    const v = P.clamp(f * 4.6 - 0.35 + (P.bayer(x, y) - 0.5) * 0.7, 0, 4);
    return Math.round(v);
  };
  for (let y = top; y <= bot; y++) {
    const hw = half(y);
    for (let x = cx - hw; x <= cx + hw; x++) P.px(g, x, y, L[shadeAt(x, y, hw)]);
  }
  const r = P.rng(7);
  for (let i = 0; i < 40; i++) {
    const y = r.int(top + 2, bot - 2);
    const hw = half(y);
    P.px(g, r.int(cx - hw + 1, cx + hw - 1), y, r() < 0.7 ? L[3] : L[1]); // grain du cuir
  }
  for (let y = top + 6; y < bot - 5; y++) if (P.bayer(3, y) < 0.7) P.px(g, cx - half(y) + 2, y, L[0]); // reflet
  const band = (y0, h, col, studs) => {
    for (let y = y0; y < y0 + h; y++) {
      const hw = half(y);
      for (let x = cx - hw; x <= cx + hw; x++) P.px(g, x, y, P.mix(col, '#000000', shadeAt(x, y, hw) * 0.12));
      P.px(g, cx - hw, y, P.shade(col, 0.25));
    }
    if (studs) {
      const hw = half(y0 + 1);
      for (let x = cx - hw + 2; x <= cx + hw - 2; x += 4) {
        P.rect(g, x, y0 + Math.floor(h / 2) - 1, 2, 2, '#a87018');
        P.px(g, x, y0 + Math.floor(h / 2) - 1, '#fff0a0');
      }
    }
    const hw0 = half(y0 - 1);
    for (let x = cx - hw0 + 1; x <= cx + hw0 - 1; x += 2) P.px(g, x, y0 - 1, '#f0d8a8'); // surpiqûre
  };
  band(top + 2, 3, '#55301a', true);
  // bande tissée : zigzag jaune, points turquoise sur fond rouge
  for (let y = 13; y < 18; y++) {
    const hw = half(y);
    for (let x = cx - hw; x <= cx + hw; x++) {
      const k = (x + 40) % 6;
      const zig = k < 3 ? k : 6 - k;
      let col = RED;
      if (y - 13 === zig + 1) col = YEL;
      else if ((y === 13 || y === 17)) col = '#5a1018';
      else if (y === 15 && k === 0) col = TUR;
      P.px(g, x, y, P.mix(col, '#000000', shadeAt(x, y, hw) * 0.12));
    }
  }
  band(bot - 3, 4, '#4a2410', true);
  P.rect(g, cx - half(bot), bot, half(bot) * 2 + 1, 1, '#2a1208');
  // couture verticale en croix
  for (let y = top + 6; y < bot - 4; y++) if (y < 13 || y > 17) P.px(g, cx + 4 + (y % 2), y, y % 2 ? '#f0d8a8' : '#2a1208');
  // le fond du gobelet, vu d'en haut
  P.ellipse(g, cx, top, 8, 2, L[1]);
  P.ellipse(g, cx, top, 6, 1, L[2]);
  for (let x = cx - 6; x <= cx + 6; x += 2) P.px(g, x, top - 2 + (Math.abs(x - cx) > 4 ? 1 : 0), '#f0d8a8');
  P.rect(g, cx - 3, top - 1, 3, 1, L[0]);
  return P.outline(c, K);
}

function bead(col) {
  const [base, hi, dk] = col;
  const [c, g] = P.mk(7, 5);
  P.rect(g, 1, 0, 5, 5, base);
  P.rect(g, 0, 1, 7, 3, base);
  P.rect(g, 1, 0, 3, 1, hi);
  P.px(g, 0, 1, hi);
  P.px(g, 1, 1, hi);
  P.rect(g, 2, 4, 4, 1, dk);
  P.rect(g, 6, 2, 1, 2, dk);
  P.px(g, 5, 3, dk);
  return P.outline(c, K);
}
const BEADS = {
  r: ['#c8283a', '#f06a6a', '#7a1020'],
  t: ['#2ab0a8', '#7ae8d8', '#14605a'],
  y: ['#f8c838', '#fff0a0', '#b07818'],
  w: ['#efe6d2', '#ffffff', '#a89a80'],
  o: ['#5a3a22', '#7a5232', '#3a2414'],
};

// jeton « dé restant » sous le gobelet
function token(on) {
  const [c, g] = P.mk(6, 6);
  if (on) {
    P.rect(g, 0, 0, 6, 6, BONE.a);
    P.rect(g, 0, 0, 6, 1, BONE.hi);
    P.rect(g, 0, 5, 6, 1, BONE.c);
    P.rect(g, 5, 0, 1, 6, BONE.c);
    P.rect(g, 2, 2, 2, 2, '#4a2416');
  } else {
    P.rect(g, 0, 0, 6, 6, '#2a1a10');
    P.rect(g, 0, 0, 6, 1, '#140a06');
    P.rect(g, 0, 5, 6, 1, '#4a3020');
  }
  return P.outline(c, K);
}

// chemin de table tissé (aguayo) : bandes rayées, losanges, chevrons, trame visible
function aguayo() {
  const S = 48;
  const [c, g] = P.mk(S, S);
  const red = '#8e1c2a';
  const dred = '#5e1020';
  P.paint(g, 0, 0, S, S, (x, y) => {
    let col = red;
    if (y <= 1 || y === 28 || y === 29 || y >= 46) col = dred;
    else if (y === 2 || y === 27) col = YEL;
    else if (y === 8 || y === 21) col = TUR;
    else if ((y === 5 || y === 24) && x % 3 === 0) col = WHT;
    else if (y >= 9 && y <= 20) {
      // losanges imbriqués sur fond sombre
      const lx = (x % 12) - 5.5;
      const ly = (y - 9) - 5.5;
      const d = Math.abs(lx) + Math.abs(ly);
      col = '#24142a';
      if (d <= 1.5) col = RED;
      else if (d <= 3.5) col = YEL;
      else if (d <= 4.5) col = TUR;
      else if (d >= 9.5 && (x + y) % 2 === 0) col = WHT;
    } else if (y >= 30 && y <= 41) {
      // chevrons
      const k = x % 12;
      const z = k < 6 ? k : 11 - k;
      const ly = y - 30;
      col = '#a82432';
      if (ly === z || ly === z + 1) col = WHT;
      else if (ly === z + 4 || ly === z + 5) col = YEL;
      else if (ly === z - 4 || ly === z - 3) col = TUR;
    } else if (y === 43) col = '#e85a8a';
    // la trame du tissage
    if ((x + y) % 2 === 0 && P.bayer(x, y) < 0.35) col = P.mix(col, '#000000', 0.18);
    else if ((x * 3 + y) % 5 === 0) col = P.mix(col, '#ffffff', 0.06);
    return col;
  });
  return c;
}

// bandeau brodé (fleurs sur velours noir, bordures en zigzag), pour la manche PALIFICO
function embroidery() {
  const [c, g] = P.mk(24, 18);
  P.rect(g, 0, 0, 24, 18, '#1e1418');
  for (let x = 0; x < 24; x++) {
    const z = x % 4 < 2 ? 0 : 1;
    P.px(g, x, z, YEL);
    P.px(g, x, 17 - z, YEL);
    if (x % 2) { P.px(g, x, 2, TUR); P.px(g, x, 15, TUR); }
  }
  const flower = (x, y, col) => {
    P.px(g, x, y - 1, col); P.px(g, x - 1, y, col); P.px(g, x + 1, y, col); P.px(g, x, y + 1, col);
    P.px(g, x, y, YEL);
    P.px(g, x + 2, y + 1, '#4a9a3a');
  };
  flower(4, 4, '#e85a8a');
  flower(12, 4, RED);
  flower(20, 4, '#f08a3a');
  flower(8, 13, RED);
  flower(16, 13, '#e85a8a');
  return c;
}

function intiIcon() {
  const [c, g] = P.mk(13, 13);
  inti(g, 6, 6, 3);
  return c;
}

function slateTex() {
  const c = P.tex.blotch(48, 48, { colors: ['#2c3236', '#252a2e', '#394146'], seed: 9, scale: 0.1, amount: 0.8 });
  const g = c.getContext('2d');
  const r = P.rng(4);
  for (let i = 0; i < 5; i++) P.rect(g, r.int(0, 30), r.int(2, 45), r.int(6, 16), 1, '#434c52'); // craie effacée
  for (let i = 0; i < 30; i++) P.px(g, r.int(0, 47), r.int(0, 47), '#4e575c');
  return c;
}

defineTheme('menteurs', (t) => {
  const css = [];
  const vars = {};
  for (let v = 1; v <= 6; v++) {
    vars[`--dm-b${v}`] = t.img(bigFace(v), 3);
    vars[`--dm-m${v}`] = t.img(bigFace(v), 2);
    vars[`--dm-s${v}`] = t.img(miniFace(v), 2);
    css.push(`.dm-die[data-v="${v}"]{--f:var(--dm-m${v});--fb:var(--dm-b${v});--fs:var(--dm-s${v})}`);
  }
  vars['--dm-cup'] = t.img(cupImg(), 2);
  vars['--dm-cup3'] = t.img(cupImg(), 3);
  for (const [k, col] of Object.entries(BEADS)) vars[`--dm-bead-${k}`] = t.img(bead(col), 2);
  vars['--dm-tok'] = t.img(token(true), 2);
  vars['--dm-tok-off'] = t.img(token(false), 2);
  vars['--dm-inti'] = t.img(intiIcon(), 2);
  vars['--dm-embro'] = t.img(embroidery(), 3);
  vars['--dm-slate-tex'] = t.img(slateTex(), 3);
  vars['--dm-wood'] = t.img(P.tex.planks(32, 32, { colors: ['#6a4026', '#55301a', '#80502e', '#3a2010'], plank: 8, seed: 6 }), 3);
  // losange incrusté aux angles des cadres sculptés
  const inlay = (g, S, B) => {
    for (const [x, y] of [[0, 0], [S - B, 0], [0, S - B], [S - B, S - B]]) {
      P.rect(g, x, y, B, B, K);
      P.rect(g, x + 1, y + 1, B - 2, B - 2, '#4a2a14');
      const m = Math.floor(B / 2);
      const cx = x + m - (B % 2 ? 0 : 1);
      const cy = y + m - (B % 2 ? 0 : 1);
      P.px(g, cx, cy - 2, TUR); P.px(g, cx - 2, cy, TUR); P.px(g, cx + 2, cy, TUR); P.px(g, cx, cy + 2, TUR);
      P.px(g, cx - 1, cy - 1, TUR); P.px(g, cx + 1, cy - 1, TUR); P.px(g, cx - 1, cy + 1, TUR); P.px(g, cx + 1, cy + 1, TUR);
      P.px(g, cx, cy - 1, YEL); P.px(g, cx - 1, cy, YEL); P.px(g, cx + 1, cy, YEL); P.px(g, cx, cy + 1, YEL);
      P.px(g, cx, cy, RED);
    }
  };
  return {
    // bois sombre sculpté : moulure claire, gorge, baguette, losanges de turquoise aux angles
    frame: t.frame([K, ['#e0a868', '#6a3818'], ['#b07838', '#55301a'], '#3a2010', ['#4a2a14', '#c08848'], ['#8a5a30', '#3a2010'], K], { corner: inlay }),
    frame2: t.frame([K, ['#c08848', '#55301a'], K], { round: 1 }),
    frame3: t.frame([K, ['#fff0a0', '#e08a20'], [YEL, RED]], { round: 1 }),
    // lisière du chemin de table : rayures tissées
    'felt-frame': t.frame([K, YEL, RED, TUR, '#5e1020', K], { corner: inlay }),
    'dm-slate': t.frame([K, ['#c08848', '#55301a'], ['#8a5a30', '#3a2010'], K], { stud: YEL }),
    'dm-abaco': t.frame([K, ['#e0a868', '#6a3818'], RED, ['#55301a', '#c08848'], K], { corner: inlay }),
    'dm-plaque': t.frame([K, ['#c08848', '#3a2010'], K], { stud: '#e0b050' }),
    tex: t.P.tex.planks(48, 48, { colors: ['#3c2418', '#2e1a10', '#4c2e1c', '#1e120a'], plank: 12, seed: 4 }),
    tex2: t.P.tex.speckle(32, 32, '#2e1c12', ['#26160e', '#3a2418'], 0.12, 2),
    felt: aguayo(),
    vars,
    css: css.join('\n'),
  };
});

// ---------------------------------------------------------------------------
// État local
// ---------------------------------------------------------------------------
let comp = null; // enchère en cours de composition { qty, face }
let compKey = null;
let turnKey = null;
let proba = store.get('menteurs.proba', '1') === '1';
let shakeAt = 0; // début de manche : les gobelets sont secoués
let slamAt = 0; // dernière enchère : la plaque claque
let revealAt = 0; // révélation : les gobelets se lèvent, les dés qui comptent s'allument un à un
let prev = null; // vue précédente (lecteur de règles : on en déduit les événements)
let rootEl = null;
const q = (sel) => (rootEl && rootEl.isConnected ? $(sel, rootEl) : null);
const fresh = (at, ms) => at && performance.now() - at < ms;

// --- mêmes règles que le serveur (pour guider, le serveur reste l'arbitre) ---
function bidError(prev, qty, face, palifico, total) {
  if (qty < 1) return 'AU MOINS 1 DÉ';
  if (qty > total) return `IL N’Y A QUE ${total} DÉS EN JEU`;
  if (!prev) return face === 1 && !palifico ? 'ON N’OUVRE PAS SUR LES PACOS' : null;
  if (palifico) {
    if (face !== prev.face) return 'PALIFICO : LA VALEUR NE CHANGE PAS';
    return qty > prev.qty ? null : 'PALIFICO : MONTE LA QUANTITÉ';
  }
  if (prev.face !== 1 && face !== 1) {
    return qty > prev.qty || (qty === prev.qty && face > prev.face) ? null : 'PLUS DE DÉS, OU UNE VALEUR PLUS HAUTE';
  }
  if (prev.face !== 1) {
    const min = Math.ceil(prev.qty / 2);
    return qty >= min ? null : `AUX PACOS : AU MOINS ${min}`;
  }
  if (face === 1) return qty > prev.qty ? null : 'PLUS DE PACOS';
  const min = prev.qty * 2 + 1;
  return qty >= min ? null : `SORTIR DES PACOS : AU MOINS ${min}`;
}
// plus petite quantité légale pour cette valeur, ou null
function minQty(v, face) {
  for (let n = 1; n <= v.total; n++) if (!bidError(v.bid, n, face, v.palifico, v.total)) return n;
  return null;
}
function defaultBid(v) {
  let best = null;
  for (const f of [2, 3, 4, 5, 6, 1]) {
    const n = minQty(v, f);
    if (n == null) continue;
    // à quantité égale, la valeur la plus basse ; les pacos valent double
    const w = f === 1 ? n * 2 : n;
    if (!best || w < best.w) best = { qty: n, face: f, w };
  }
  return best ? { qty: best.qty, face: best.face } : { qty: 1, face: 2 };
}

const wild = (v, face) => face !== 1 && !v.palifico;
const hits = (v, d, face) => d === face || (wild(v, face) && d === 1);

// Chance que « qty × face » soit vrai, d'après mes dés et les dés inconnus
function chance(v, qty, face) {
  const mine = v.hand || [];
  const have = mine.filter((d) => hits(v, d, face)).length;
  const n = v.total - mine.length;
  const p = wild(v, face) ? 1 / 3 : 1 / 6;
  const need = qty - have;
  const expected = have + n * p;
  if (need <= 0) return { pct: 100, expected };
  if (need > n) return { pct: 0, expected };
  let pmf = (1 - p) ** n;
  let below = 0;
  for (let i = 0; i < need; i++) {
    below += pmf;
    pmf = (pmf * (n - i) / (i + 1)) * (p / (1 - p));
  }
  return { pct: Math.max(0, Math.min(100, Math.round((1 - below) * 100))), expected };
}

const faceName = (f) => (f === 1 ? 'PACO' : String(f));
const fmt = (x) => x.toFixed(1).replace('.', ',');

// ---------------------------------------------------------------------------
// Pièces
// ---------------------------------------------------------------------------
const bone = (v, cls = '', extra = '') => `<i class="dm-die ${cls}" data-v="${v}" role="img" aria-label="${v === 1 ? 'paco (1)' : 'dé ' + v}" ${extra}></i>`;

function tokens(count, start) {
  return `<span class="dm-left" title="${count} dé(s) sur ${start}">${Array.from({ length: start }, (_, i) => `<i class="${i < count ? 'on' : ''}"></i>`).join('')}</span>`;
}

// une rangée de dés ; face : la valeur dont on compte les dés (mise en valeur), anim : les dés s'allument un à un
function diceRow(v, dice, face, { cls = '', anim = false, base = 0 } = {}) {
  let k = base;
  return `<div class="dm-dice ${cls}">${dice.map((d) => {
    const hit = face != null && hits(v, d, face);
    const st = face == null ? '' : hit ? 'hit' : 'miss';
    const delay = anim && hit ? ` style="animation-delay:${600 + 110 * k++}ms"` : '';
    return bone(d, `${st} ${anim ? 'pop' : ''}`, delay);
  }).join('')}</div>`;
}

function lastBidOf(v, pid) {
  for (let i = v.history.length - 1; i >= 0; i--) if (v.history[i].pid === pid) return v.history[i];
  return null;
}

function tagsOf(p, v) {
  const r = v.reveal;
  return [
    v.bid && v.bid.pid === p.id && v.phase === 'bid' ? '<span class="dm-tag">ENCHÈRE</span>' : '',
    v.palificoPid === p.id && v.palifico ? '<span class="dm-tag pal">PALIFICO</span>' : '',
    r && r.loser === p.id ? `<span class="dm-tag lose">${r.eliminated === p.id ? 'ÉLIMINÉ' : '-1 DÉ'}</span>` : '',
    r && r.gainer === p.id ? `<span class="dm-tag win">${r.full ? 'PILE !' : '+1 DÉ'}</span>` : '',
  ].join('');
}

function seat(p, v, c, order) {
  const r = v.reveal;
  const face = r ? r.bid.face : null;
  const lb = v.phase === 'bid' ? lastBidOf(v, p.id) : null;
  const tags = tagsOf(p, v);
  const anim = fresh(revealAt, 4000);
  let inner;
  if (!p.alive && !(p.dice && p.dice.length)) inner = '<div class="dm-gone">ÉLIMINÉ</div>';
  else if (p.dice) {
    inner = `<div class="dm-cupzone open"><i class="dm-cup up ${anim ? 'lift' : ''}" aria-hidden="true"></i>${diceRow(v, p.dice, face, { cls: 'dm-mini', anim })}</div>`;
  } else {
    const shake = fresh(shakeAt, 1400) ? ' shake' : '';
    inner = `<div class="dm-cupzone"><i class="dm-cup${shake}" style="animation-delay:${order * 90}ms" role="img" aria-label="gobelet : ${p.count} dé(s)"></i>${tokens(p.count, v.start)}</div>`;
  }
  return `<div class="seat dm-seat ${v.turn === p.id ? 'turn' : ''} ${p.alive ? '' : 'dead'}" data-pid="${p.id}">
    <div class="seat-head">${c.chip(p.id)}</div>
    <div class="seat-stats"><span>DÉS <b>${p.count}</b></span>${lb ? `<span class="dm-said">A DIT <b>${lb.qty}×</b>${bone(lb.face, 'dm-s')}</span>` : ''}</div>
    ${tags ? `<div class="dm-tags">${tags}</div>` : ''}
    ${inner}
  </div>`;
}

// l'ardoise : l'enchère en cours, en grand, avec le dé illustré
function slate(v, c) {
  if (!v.bid) {
    return `<div class="dm-slate empty">
      <span class="dm-chalk-s">AUCUNE ENCHÈRE</span>
      <span class="dm-chalk">${v.turn === c.me ? 'C’EST TOI' : esc(c.name(v.turn))}</span>
      <span class="dm-chalk-s">${v.turn === c.me ? 'QUI OUVRES' : 'OUVRE'} LA MANCHE${v.palifico ? ' · SUR LA VALEUR DE SON CHOIX' : ''}</span>
    </div>`;
  }
  const ch = proba ? chance(v, v.bid.qty, v.bid.face) : null;
  const slam = fresh(slamAt, 900) ? ' slam' : '';
  return `<div class="dm-slate${slam}">
    <span class="dm-chalk-s">ENCHÈRE DE ${esc(c.name(v.bid.pid))}</span>
    <div class="dm-bid"><span class="dm-qty">${v.bid.qty}</span><span class="dm-x">×</span>${bone(v.bid.face, 'dm-b')}</div>
    <span class="dm-chalk-s">${v.bid.face === 1 ? 'DES PACOS' : wild(v, v.bid.face) ? `« AU MOINS ${v.bid.qty} DÉS DE ${v.bid.face} », PACOS COMPRIS` : `AU MOINS ${v.bid.qty} DÉS DE ${v.bid.face}, SANS JOKER`}</span>
    ${ch ? `<span class="dm-odds">EN MOYENNE : ${fmt(ch.expected)} · CHANCE QU’ELLE SOIT VRAIE : <b class="${ch.pct >= 50 ? 'ok' : 'ko'}">${ch.pct} %</b></span>` : ''}
  </div>`;
}

// la révélation : l'appel, l'enchère contestée, les dés qui comptent alignés, le verdict
function reveal(v, c) {
  const r = v.reveal;
  const anim = fresh(revealAt, 4000);
  const who = esc(c.name(r.caller));
  let verdict;
  const me = (pid) => pid === c.me;
  if (r.gainer) verdict = `${me(r.gainer) ? 'TU TOMBES' : `${esc(c.name(r.gainer))} TOMBE`} PILE${r.full ? ' ! (DÉJÀ AU MAXIMUM)' : ' : +1 DÉ !'}`;
  else if (me(r.loser)) verdict = `TU PERDS UN DÉ${r.eliminated ? ' ET TU ES ÉLIMINÉ' : ''}`;
  else verdict = `${esc(c.name(r.loser))} PERD UN DÉ${r.eliminated ? ' ET EST ÉLIMINÉ' : ''}`;
  const counted = [];
  for (const p of v.players) for (const d of r.dice[p.id] || []) if (d === r.bid.face || (!r.palifico && r.bid.face !== 1 && d === 1)) counted.push(d);
  counted.sort((a, b) => b - a);
  const tally = counted.length
    ? counted.map((d, i) => bone(d, `dm-s ${anim ? 'pop' : ''}`, anim ? `style="animation-delay:${600 + 110 * i}ms"` : '')).join('')
    : '<span class="dm-chalk-s">AUCUN !</span>';
  return `<div class="dm-reveal">
    <div class="dm-call ${r.kind} ${anim ? 'boom' : ''}"><b>${r.kind === 'dudo' ? '¡DUDO!' : '¡PILE!'}</b><span>${me(r.caller) ? (r.kind === 'dudo' ? 'TU CRIES AU MENSONGE' : 'TU PARIES QUE C’EST EXACT') : `${who} ${r.kind === 'dudo' ? 'CRIE AU MENSONGE' : 'PARIE QUE C’EST EXACT'}`}</span></div>
    <div class="dm-slate small">
      <span class="dm-chalk-s">ENCHÈRE DE ${esc(c.name(r.bidder))}</span>
      <div class="dm-bid"><span class="dm-qty">${r.bid.qty}</span><span class="dm-x">×</span>${bone(r.bid.face, 'dm-m')}</div>
    </div>
    <div class="dm-count"><span>IL Y EN A</span><b class="${anim ? 'pop' : ''}" style="animation-delay:${700 + 110 * counted.length}ms">${r.count}</b><span>${r.palifico ? '(PALIFICO : SANS JOKER)' : r.bid.face !== 1 ? '(PACOS COMPRIS)' : ''}</span></div>
    <div class="dm-tally">${tally}</div>
    <div class="dm-verdict ${r.gainer ? 'good' : 'bad'} ${anim ? 'pop' : ''}" style="animation-delay:${900 + 110 * counted.length}ms">${verdict}</div>
    ${r.palificoNext ? `<div class="dm-palnote">${me(r.palificoNext) ? 'TU N’AS' : `${esc(c.name(r.palificoNext))} N’A`} PLUS QU’UN DÉ : LA PROCHAINE MANCHE SERA PALIFICO !</div>` : ''}
  </div>`;
}

function status(v, c) {
  const meP = v.players.find((p) => p.id === c.me);
  if (v.phase === 'over') return 'PARTIE TERMINÉE';
  if (v.phase === 'reveal') return 'RÉVÉLATION ! TOUS LES GOBELETS SONT LEVÉS';
  if (meP && !meP.alive) return `TU ES ÉLIMINÉ · ${esc(c.name(v.turn))} JOUE...`;
  if (v.turn === c.me) {
    if (!v.bid) return v.palifico ? 'À TOI D’OUVRIR (PALIFICO) : CHOISIS BIEN TA VALEUR, ELLE NE CHANGERA PLUS' : 'À TOI D’OUVRIR : ANNONCE UNE ENCHÈRE';
    return 'À TOI : SURENCHÉRIS OU CRIE DUDO !';
  }
  return `${esc(c.name(v.turn))} RÉFLÉCHIT...`;
}

// l'abaque : la quantité en perles (rangées de 10), la valeur en dés d'os enfilés sur une tringle
function composer(v) {
  const key = `${v.round}:${v.history.length}:${v.total}`;
  if (key !== compKey || !comp) { compKey = key; comp = defaultBid(v); }
  const err = bidError(v.bid, comp.qty, comp.face, v.palifico, v.total);
  const cols = ['r', 't', 'y', 'w'];
  const rows = [];
  for (let r0 = 0; r0 < v.total; r0 += 10) {
    let row = '';
    for (let n = r0 + 1; n <= Math.min(v.total, r0 + 10); n++) {
      row += `<i class="dm-bead ${n <= comp.qty ? 'on' : ''}" data-bead="${n}" style="--b:var(--dm-bead-${n <= comp.qty ? cols[(r0 / 10) % 4] : 'o'})" title="${n}"></i>`;
    }
    rows.push(`<span class="dm-rod">${row}</span>`);
  }
  const faces = [1, 2, 3, 4, 5, 6].map((f) => {
    const n = minQty(v, f);
    return `<span class="dm-face ${n == null ? 'off' : ''} ${f === comp.face ? 'sel' : ''}">
      <button type="button" class="dm-die dm-pick" data-i="${f}" data-v="${f}" aria-pressed="${f === comp.face}" aria-label="valeur ${faceName(f)}" title="${n == null ? 'IMPOSSIBLE' : `${faceName(f)} : À PARTIR DE ${n}`}" ${n == null ? 'disabled' : ''}></button>
      <small>${n == null ? '—' : `${n}+`}</small>
    </span>`;
  }).join('');
  const ch = proba ? chance(v, comp.qty, comp.face) : null;
  return `<div class="dm-abaco">
    <div class="dm-ab-q">
      <span class="dm-ab-lbl">COMBIEN ?</span>
      <div class="dm-ab-num">
        <button type="button" class="dm-knob" data-q="-1" ${comp.qty <= 1 ? 'disabled' : ''} aria-label="un dé de moins">-</button>
        <b class="dm-cq" aria-live="polite">${comp.qty}</b>
        <button type="button" class="dm-knob" data-q="1" ${comp.qty >= v.total ? 'disabled' : ''} aria-label="un dé de plus">+</button>
      </div>
      <div class="dm-beads" aria-hidden="true">${rows.join('')}</div>
    </div>
    <div class="dm-ab-f">
      <span class="dm-ab-lbl">DE QUELLE VALEUR ?</span>
      <div class="dm-faces">${faces}</div>
    </div>
    <div class="dm-ab-msg">
      <p class="${err ? 'dm-err' : 'dm-okmsg'}">${err || `ENCHÈRE VALIDE : ${comp.qty} × ${faceName(comp.face)}${comp.face === 1 ? ' (PACOS)' : ''}`}</p>
      ${ch ? `<p class="dm-odds">EN MOYENNE : ${fmt(ch.expected)} · CHANCE : <b class="${ch.pct >= 50 ? 'ok' : 'ko'}">${ch.pct} %</b></p>` : ''}
    </div>
    <div class="actions-row dm-ab-go">
      <button class="btn btn-green" data-bid ${err ? 'disabled' : ''}>ENCHÉRIR ${comp.qty} × ${faceName(comp.face)}</button>
      ${v.bid ? '<button class="btn btn-red dm-dudo" data-dudo>¡DUDO! (MENTEUR)</button>' : ''}
    </div>
  </div>`;
}

function render(root, c) {
  const v = c.view;
  rootEl = root;
  if (c.demo) derive(v, c);
  prev = c.demo ? v : null;
  const meP = v.players.find((p) => p.id === c.me);
  const i = v.players.findIndex((p) => p.id === c.me);
  const others = i < 0 ? v.players : [...v.players.slice(i + 1), ...v.players.slice(0, i)];
  const myTurn = v.phase === 'bid' && v.turn === c.me;
  const tk = `${v.round}:${v.history.length}:${v.turn}`;
  if (myTurn && tk !== turnKey && !c.demo) c.sfx.turn();
  turnKey = tk;
  if (!myTurn) comp = null;
  // le soir tombe sur la cordillère à mesure que les dés quittent la table
  const all = v.start * v.players.length;
  c.scene.param('dusk', all ? P.clamp(1 - v.total / all) : 0);

  let controls = '';
  if (v.phase === 'bid') {
    const parts = [];
    if (myTurn) parts.push(composer(v));
    if (v.canPile) {
      parts.push(`<div class="dm-pile"><button class="btn btn-yellow" data-pile title="Tu paries que l’enchère est exacte">¡PILE! (C’EST EXACT)</button>
        <p class="tiny">PILE : TU PEUX LE CRIER MÊME HORS DE TON TOUR. JUSTE = +1 DÉ, FAUX = -1 DÉ.</p></div>`);
    }
    if (meP && meP.alive && v.turn !== c.me && !c.online(v.turn)) {
      parts.push(`<div class="actions-row"><button class="btn btn-dark" data-auto>FAIRE JOUER ${esc(c.name(v.turn))} (ABSENT)</button></div>`);
    }
    controls = parts.join('');
  } else if (v.phase === 'reveal' && meP) {
    controls = '<button class="btn btn-big btn-green dm-next" data-next>MANCHE SUIVANTE</button>';
  }

  const slam = fresh(slamAt, 900);
  const history = v.phase === 'bid' && v.history.length
    ? `<div class="dm-history"><span class="dm-hl">ENCHÈRES</span>${v.history.map((h, k) => `<span class="dm-plaque ${k === v.history.length - 1 ? `last${slam ? ' slam' : ''}` : ''}"><img class="avatar" src="${c.avatar(h.pid)}" alt="" title="${esc(c.name(h.pid))}"><b>${h.qty}×</b>${bone(h.face, 'dm-s')}</span>`).join('<i class="dm-arrow" aria-hidden="true"></i>')}</div>`
    : '';

  // mes dés : sous mon gobelet levé pendant les enchères, révélés ensuite
  let mine = '';
  if (meP) {
    const hl = v.reveal ? v.reveal.bid.face : myTurn && comp ? comp.face : v.bid ? v.bid.face : null;
    const dice = v.hand || meP.dice || null;
    const shake = fresh(shakeAt, 1400) && v.hand;
    mine = `<div class="my-zone">
      <div class="seat mine dm-seat ${v.turn === c.me ? 'turn' : ''} ${meP.alive ? '' : 'dead'}" data-pid="${meP.id}">
        <div class="seat-head">${c.chip(c.me)}</div>
        <div class="seat-stats"><span>DÉS <b>${meP.count}</b>/${v.start}</span>${tokens(meP.count, v.start)}</div>
        ${tagsOf(meP, v) ? `<div class="dm-tags">${tagsOf(meP, v)}</div>` : ''}
      </div>
      ${dice && dice.length
        ? `<div class="dm-mycup ${shake ? 'shake' : ''}"><i class="dm-cup big" aria-hidden="true"></i>${diceRow(v, dice, hl, { cls: 'dm-hand', anim: !v.hand && fresh(revealAt, 4000) })}
           <p class="dm-note">${v.hand ? 'TES DÉS (TOI SEUL LES VOIS)' : 'TES DÉS RÉVÉLÉS'}${hl != null ? ` · EN SURBRILLANCE : CE QUI COMPTE POUR LES ${faceName(hl)}${wild(v, hl) ? ' (PACOS COMPRIS)' : ''}` : ''}</p></div>`
        : `<p class="muted center">${meP.alive ? '' : 'PLUS DE DÉS : TU ES ÉLIMINÉ.'}</p>`}
    </div>`;
  } else {
    mine = '<p class="muted tiny center">TU REGARDES CETTE PARTIE : LES DÉS SE DÉVOILENT À CHAQUE DUDO.</p>';
  }

  root.innerHTML = `
    <div class="g-head dm-head">
      <span class="round-label">MANCHE ${v.round}</span>
      <span class="dm-info"><i class="dm-inti" aria-hidden="true"></i>${v.total} DÉS EN JEU · ${v.palifico ? 'PACOS PAS JOKERS' : 'PACOS = JOKERS'}</span>
      <button class="btn btn-small ${proba ? 'btn-blue' : 'btn-dark'}" data-proba title="Aide au calcul des chances" aria-pressed="${proba}">PROBA:${proba ? 'ON' : 'OFF'}</button>
    </div>
    ${v.palifico ? `<div class="dm-palifico ${fresh(shakeAt, 1400) ? 'unfurl' : ''}" role="note"><b>PALIFICO</b><span>${v.palificoPid === c.me ? 'TU N’AS' : `${esc(c.name(v.palificoPid))} N’A`} PLUS QU’UN DÉ · PAS DE JOKER · LA VALEUR NE CHANGE PLUS</span></div>` : ''}
    <div class="seats">${others.map((p, k) => seat(p, v, c, k)).join('')}</div>
    <div class="felt dm-felt">${v.reveal ? reveal(v, c) : slate(v, c)}</div>
    <div class="status ${myTurn ? 'my-turn' : ''}">${status(v, c)}</div>
    ${controls}
    ${history}
    ${mine}
  `;

  $('[data-proba]', root).addEventListener('click', () => {
    proba = !proba;
    store.set('menteurs.proba', proba ? '1' : '0');
    c.sfx.click();
    render(root, c);
  });
  const setQty = (n) => {
    comp.qty = Math.max(1, Math.min(v.total, n));
    c.sfx.tick();
    render(root, c);
  };
  for (const b of $$('[data-q]', root)) b.addEventListener('click', () => setQty(comp.qty + Number(b.dataset.q)));
  for (const b of $$('[data-bead]', root)) b.addEventListener('click', () => setQty(Number(b.dataset.bead)));
  for (const b of $$('.dm-faces button.dm-pick', root)) {
    b.addEventListener('click', () => {
      const f = Number(b.dataset.i);
      comp.face = f;
      // si la quantité ne passe plus pour cette valeur, on prend la plus petite légale
      if (bidError(v.bid, comp.qty, f, v.palifico, v.total)) comp.qty = minQty(v, f) ?? comp.qty;
      c.sfx.click();
      render(root, c);
    });
  }
  $('[data-bid]', root)?.addEventListener('click', () => c.act({ type: 'bid', qty: comp.qty, face: comp.face }));
  $('[data-dudo]', root)?.addEventListener('click', () => c.act({ type: 'dudo' }));
  $('[data-pile]', root)?.addEventListener('click', () => c.act({ type: 'pile' }));
  $('[data-auto]', root)?.addEventListener('click', () => c.act({ type: 'auto' }));
  $('[data-next]', root)?.addEventListener('click', () => c.act({ type: 'next' }));
}

// ---------------------------------------------------------------------------
// Effets
// ---------------------------------------------------------------------------
const GOLDS = ['#f8c838', '#fff0a0', '#e08a20'];
const BONES = ['#f2e8d0', '#c2aa80', '#fffaf0'];
const CHALK = ['#f4f0e8', '#c8ccd0', '#8a949a'];
const WOVEN = [RED, YEL, TUR, WHT];

// Dans le lecteur de règles, personne n'envoie d'événements : on les déduit de deux vues successives
function derive(v, c) {
  const p = prev;
  if (!p || p === v) return;
  const list = [];
  if (v.phase === 'bid' && (v.round !== p.round || p.phase !== 'bid')) list.push({ type: 'round', round: v.round, opener: v.turn, palifico: v.palifico });
  else if (v.phase === 'bid' && v.history.length > p.history.length) list.push({ type: 'bid', ...v.history[v.history.length - 1] });
  if (v.reveal && (p.phase === 'bid' || v.round !== p.round)) {
    list.push({ type: v.reveal.kind, pid: v.reveal.caller });
    list.push({ type: 'reveal', ...v.reveal });
    if (v.phase === 'over') list.push({ type: 'over', winners: v.winners || [] });
  }
  if (list.length) play(list, c);
}

function play(list, c) {
  const lag = c.demo ? 640 : 90; // le temps que le nouvel écran soit en place (et la caméra, dans les règles)
  const now = performance.now() + (c.demo ? 300 : 0);
  const seatEl = (pid) => q(`.seat[data-pid="${pid}"]`);
  for (const e of list) {
    if (e.type === 'round') {
      shakeAt = now;
      c.sfx.dice();
      setTimeout(() => c.sfx.dice(), 380);
      c.scene.pulse('roll');
      if (e.palifico) {
        if (!c.demo) c.toast('MANCHE PALIFICO : PAS DE JOKER, LA VALEUR NE CHANGE PLUS', 3200);
        setTimeout(() => { c.sfx.chime(); c.burstOn(q('.dm-palifico'), { count: 30, speed: 2, colors: WOVEN, shape: 'petal' }); }, lag + 200);
      }
    }
    if (e.type === 'bid') {
      slamAt = now;
      c.sfx.thud();
      c.sfx.card();
      c.scene.pulse('bid');
      if (e.pid !== c.me && !c.demo) c.toast(`${c.name(e.pid)} : ${e.qty} × ${faceName(e.face)}${e.auto ? ' (ABSENT)' : ''}`);
      setTimeout(() => {
        c.burstOn(q('.dm-slate .dm-bid'), { count: 14, speed: 1.4, colors: CHALK, shape: 'smoke', life: 30, gravity: -0.01 });
        c.burstOn(q('.dm-plaque.last'), { count: 8, speed: 1.2, colors: ['#8a5a30', '#c08848', '#3a2010'], shape: 'px' });
      }, lag + 120);
    }
    if (e.type === 'dudo') {
      c.sfx.alert();
      c.sfx.boom();
      c.shake(3, 400);
      c.fx.flash('#d02c3c', 320);
      c.scene.pulse('dudo');
      if (!c.demo) c.toast(`${c.name(e.pid)} : ¡DUDO! MENTEUR !${e.auto ? ' (ABSENT)' : ''}`, 2600);
      setTimeout(() => {
        const el = q('.dm-call') || q('.dm-felt');
        c.fx.floatText(el, '¡DUDO!', { color: '#ff5a4a', size: 36, rise: 70, ms: 1500 });
        c.fx.ringOn(el, { color: '#ff5a4a', r: 40, life: 26, width: 2 });
      }, lag);
    }
    if (e.type === 'pile') {
      c.sfx.chime();
      c.fx.flash('#f8c838', 300);
      c.scene.pulse('pile');
      if (!c.demo) c.toast(`${c.name(e.pid)} : ¡PILE! C’EST EXACT ?`, 2600);
      setTimeout(() => {
        const el = q('.dm-call') || q('.dm-felt');
        c.fx.floatText(el, '¡PILE!', { color: '#f8c838', size: 34, rise: 70, ms: 1500 });
        c.fx.ringOn(el, { color: '#f8c838', r: 36, life: 26, width: 2 });
      }, lag);
    }
    if (e.type === 'reveal') {
      revealAt = now;
      c.scene.pulse('reveal');
      setTimeout(() => c.sfx.whoosh(), lag + 100); // les gobelets se lèvent
      const n = Math.min(12, e.count);
      for (let k = 0; k < n; k++) setTimeout(() => c.sfx.tick(), lag + 600 + k * 110);
      const after = lag + 950 + n * 110;
      setTimeout(() => {
        if (e.gainer) {
          const el = seatEl(e.gainer);
          if (e.gainer === c.me) { c.sfx.good(); c.confettiRain(900); } else c.sfx.trick();
          c.burstOn(el, { count: 30, speed: 2.2, colors: GOLDS, shape: 'star' });
          c.fx.ringOn(el, { color: '#f8c838', r: 30 });
          c.fx.floatText(el, e.full ? 'PILE !' : '+1 DÉ', { color: '#f8c838', size: 18 });
          c.scene.pulse('gain');
          if (!c.demo) c.toast(`IL Y EN A ${e.count} : ${c.name(e.gainer)} TOMBE PILE !`, 3000);
        } else {
          const el = seatEl(e.loser);
          if (e.loser === c.me) { c.sfx.bad(); c.shake(3, 350); } else c.sfx.thud();
          c.burstOn(el, { count: 22, speed: 1.9, colors: BONES, shape: 'px' }); // le dé perdu vole en éclats
          c.fx.floatText(el, '-1 DÉ', { color: '#ff6a5a', size: 18 });
          c.scene.pulse('lose');
          if (!c.demo) c.toast(`IL Y EN A ${e.count} : ${c.name(e.loser)} PERD UN DÉ`, 3000);
        }
        c.burstOn(q('.dm-count b'), { count: 16, speed: 1.6, colors: e.gainer ? GOLDS : CHALK, shape: 'star' });
      }, after);
      if (e.eliminated) {
        setTimeout(() => {
          c.sfx.boom();
          c.burstOn(seatEl(e.eliminated), { count: 36, speed: 1.8, colors: ['#8a7a88', '#5a4a58', '#c4b0b8'], shape: 'smoke', gravity: -0.03, life: 70 });
          c.scene.pulse('elim');
          if (!c.demo) c.toast(`${c.name(e.eliminated)} EST ÉLIMINÉ !`, 3000);
        }, after + 450);
      }
      if (e.palificoNext && !c.demo) setTimeout(() => c.toast(`${c.name(e.palificoNext)} : PALIFICO !`, 3000), after + 600);
    }
    if (e.type === 'over') {
      // dans les règles, le décor tire aussi son feu d'artifice (en partie, la table s'en charge)
      if (c.demo) c.scene.pulse('win');
      setTimeout(() => {
        for (const w of e.winners || []) {
          const el = seatEl(w);
          c.burstOn(el, { count: 40, speed: 2.6, colors: GOLDS, shape: 'coin' });
          c.fx.ringOn(el, { color: '#f8c838', r: 40, life: 30 });
        }
      }, lag + 1800);
    }
  }
}

function onEvents(list, by, c) {
  play(list, c);
}

function reset() {
  comp = null;
  compKey = null;
  turnKey = null;
  shakeAt = 0;
  slamAt = 0;
  revealAt = 0;
  prev = null;
}

const tile = () => `<span class="dm-tile"><i class="dm-cup"></i>${bone(1, 'dm-m')}${bone(5, 'dm-m')}</span>`;

export default { render, onEvents, reset, tile };
