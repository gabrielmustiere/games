/* PIXEL TABLE — interface de FRÉQUENCE : un poste de radio vintage (caisse en noyer verni, toile de haut-parleur,
   cadres en laiton, vumètre à aiguille, bouton d'accord), sur fond de station pirate perchée sur la colline.
   Le DOM est construit une fois par partie, puis chaque zone n'est réécrite que si son contenu change :
   le champ d'indice garde sa saisie et son focus, et le glisser de l'aiguille n'est jamais interrompu.
   Le cadran est un canvas dessiné pixel par pixel (paint) : verre, rétro-éclairage, graduations, secteurs de score. */
import { $, esc } from './core.js';
import { defineTheme } from './theme.js';
import * as P from './pix.js';

// cadran : canvas basse résolution agrandi sans lissage (pivot de l'aiguille en CX, CY)
const W = 199;
const H = 110;
const CX = 99;
const CY = 100;
const R = 95;
const R_BAND_OUT = R - 4.5; // bande graduée crème
const R_BAND_IN = R - 14.5;
const R_NUM = R_BAND_IN - 6; // chiffres
const R_ZONE = R_BAND_IN - 11; // les secteurs lumineux s'arrêtent sous les chiffres
const R_HUB = 8;
const ZONE_COLORS = { 4: '#ff5a3c', 3: '#ffa040', 2: '#ffe07a' };
const ZONE_FILL = { 4: ['#a81a26', '#ff6a4a'], 3: ['#b8561a', '#ffa64a'], 2: ['#a8842a', '#ffe48a'] };
const ZONE_BAND = { 4: '#ff9a7a', 3: '#ffc88a', 2: '#fff2a8' };
const DEFAULT_ZONES = [{ max: 3, pts: 4 }, { max: 8, pts: 3 }, { max: 13, pts: 2 }];
const SEND_EVERY = 170; // ms : ~6 envois par seconde au plus pendant le glisser
const REVEAL_MS = 900;
const VU_FRAMES = 21; // vumètre : une image tous les 5 points
const KNOB_FRAMES = 16;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

let cur = null; // dernier contexte reçu
let regions = null; // zones du DOM
let canvas = null;
let builtRoot = null;
const cache = new Map(); // zone -> html affiché
let draft = ''; // indice en cours de saisie
let localPos = null; // position de l'aiguille côté client (glisser en cours)
let dragging = false;
let localUntil = 0;
let lastSent = 0;
let sendTimer = null;
let pendingPos = null;
let anim = { round: null, start: 0 };
let raf = 0;
let roleKey = null;
let needle = null; // position affichée de l'aiguille (glisse en douceur vers la vraie)
let gauge = { vu: -1, knob: -1 };
let lastScore = null;
let lastTick = 0;
let timers = [];

// minuteries nettoyées par reset()
const later = (fn, ms) => { const id = setTimeout(() => { timers = timers.filter((x) => x !== id); fn(); }, ms); timers.push(id); };

// ---------------------------------------------------------------------------
// Couleurs (tableaux RGB) et géométrie du cadran, calculées une fois
// ---------------------------------------------------------------------------
const RGB = {};
const rgb = (c) => (RGB[c] ||= P.rgb(c));
const lum = (d, i) => d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;

let GEO = null;
function geo() {
  if (GEO) return GEO;
  const n = W * H;
  const rr = new Float32Array(n);
  const pp = new Float32Array(n);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dx = x - CX;
      const dy = CY - y;
      const i = y * W + x;
      rr[i] = Math.hypot(dx, dy);
      pp[i] = dy < 0 ? -1 : (1 - Math.atan2(dy, dx) / Math.PI) * 100;
    }
  }
  GEO = { rr, pp };
  GEO.base = { on: dialBase(true), off: dialBase(false) };
  // reflet du verre : deux traînées diagonales en haut à gauche
  GEO.glass = [];
  for (let y = 0; y < CY - 18; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (rr[i] > R - 2.5) continue;
      const u = x * 0.75 + y;
      if ((u > 56 && u < 70) || (u > 76 && u < 80)) GEO.glass.push(i);
    }
  }
  // pivot en laiton (sprite posé par-dessus l'aiguille)
  const [pc, pg] = P.mk(15, 15);
  P.ball(pg, 7, 7, 6, ['#3a2408', '#7a5420', '#c8963e', '#f0c870', '#fff3c4'], { lx: -0.6, ly: -0.7 });
  P.line(pg, 5, 9, 9, 5, '#3a2408');
  P.px(pg, 6, 6, '#fff3c4');
  GEO.hub = pg.getImageData(0, 0, 15, 15).data;
  return GEO;
}

// Fond fixe du cadran : jante, bande graduée, verre sombre rétro-éclairé, chiffres, socle gravé
function dialBase(on) {
  const { rr, pp } = GEO;
  const [c, g] = P.mk(W, H);
  const img = g.createImageData(W, H);
  const d = img.data;
  const face = on ? ['#160a06', '#24120a', '#361a0e', '#4c2614'] : ['#0e0604', '#160a06', '#1e0e08', '#26120a'];
  const tw = (r) => 50 / (Math.PI * Math.max(r, 1)); // un demi-pixel, en unités de fréquence
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const r = rr[i];
      const p = pp[i];
      const dx = x - CX;
      let col = null;
      if (p < 0) {
        // socle en laiton brossé sous le pivot
        if (Math.abs(dx) > R + 0.5) continue;
        const row = y - CY;
        if (row === 1) col = '#2a1806';
        else if (row === 2) col = '#f6d88a';
        else if (y === H - 1) col = '#4a2e0c';
        else if (y === H - 2) col = '#8a5e22';
        else col = P.hash(x >> 2, y, 3) < 0.25 ? '#b8862e' : P.hash(x >> 1, y, 4) < 0.15 ? '#e0b458' : '#c8963e';
        if (Math.abs(dx) > R - 0.5) col = '#4a2e0c';
      } else if (r > R + 0.5) continue;
      else if (r > R - 0.5) col = '#2a1806';
      else if (r > R - 2.5) {
        const l = (-dx * 0.55 + (CY - y) * 0.85) / Math.max(1, r);
        col = r > R - 1.5 ? (l > 0.35 ? '#fff0b0' : l > -0.2 ? '#d8a848' : '#8a5e22') : '#6a4416';
      } else if (r > R_BAND_OUT) col = '#0c0604';
      else if (r > R_BAND_IN) {
        // bande crème rétro-éclairée, graduée tous les 2, 10 et 50
        const f = (r - R_BAND_IN) / (R_BAND_OUT - R_BAND_IN);
        col = on ? (f > P.bayer(x, y) ? '#fff2cc' : '#f2c97a') : (f > P.bayer(x, y) ? '#8a7454' : '#6a5438');
        const n2 = Math.round(p / 2) * 2;
        if (Math.abs(p - n2) < tw(r)) {
          const len = n2 % 50 === 0 ? 10 : n2 % 10 === 0 ? 6 : 3;
          if (r > R_BAND_OUT - len) col = n2 % 50 === 0 ? '#b8202a' : '#3a1c0c';
        }
        if (n2 % 10 === 5 && Math.abs(p - n2) < tw(r) && r > R_BAND_OUT - 4) col = '#3a1c0c';
      } else {
        // verre sombre : rétro-éclairage chaud, plus fort près de la bande
        const f = Math.pow(P.clamp((r - R_HUB) / (R_BAND_IN - R_HUB)), 2.2) * (face.length - 1);
        const k = Math.floor(f);
        col = f - k > P.bayer(x, y) ? face[Math.min(face.length - 1, k + 1)] : face[k];
        // rayons discrets tous les 10
        const n10 = Math.round(p / 10) * 10;
        if (r > R_HUB + 5 && r < R_ZONE - 1 && Math.abs(p - n10) < tw(r) && (x + y) % 2 === 0) col = on ? '#3e2214' : '#1e0e08';
      }
      const v = rgb(col);
      d[i * 4] = v[0]; d[i * 4 + 1] = v[1]; d[i * 4 + 2] = v[2]; d[i * 4 + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  // chiffres le long de l'arc
  for (let n = 0; n <= 100; n += 10) {
    const th = (1 - n / 100) * Math.PI;
    const x = CX + Math.cos(th) * R_NUM;
    const y = CY - Math.sin(th) * R_NUM;
    P.text(g, String(n), x + (n === 0 ? 2 : n === 100 ? -2 : 0), Math.min(CY - 5, y - 2), on ? '#ffc45a' : '#7a5a34', { align: 'center', shadow: on ? '#4a1a06' : null });
  }
  // socle : vis et gravure
  for (const sx of [CX - R + 5, CX + R - 7]) { P.rect(g, sx, CY + 4, 3, 3, '#5a3a10'); P.px(g, sx + 1, CY + 5, '#2a1806'); P.px(g, sx, CY + 4, '#f0c870'); }
  for (const sx of [CX - 40, CX + 38]) { P.rect(g, sx, CY + 4, 3, 3, '#5a3a10'); P.px(g, sx + 1, CY + 5, '#2a1806'); P.px(g, sx, CY + 4, '#f0c870'); }
  return g.getImageData(0, 0, W, H).data;
}

// Dessine le cadran : pos = aiguille, target = cible (ou null), k = ouverture des secteurs (0..1)
function paint(g, { pos = 50, target = null, k = 1, zones = DEFAULT_ZONES, on = true }) {
  const { rr, pp, base, glass, hub } = geo();
  const img = g.createImageData(W, H);
  const d = img.data;
  d.set(on ? base.on : base.off);
  const put = (x, y, c) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 4;
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
  };
  // secteurs lumineux autour de la cible, qui s'ouvrent à la révélation
  if (target != null) {
    const zmax = zones.reduce((m, z) => Math.max(m, z.max), 0) + 1;
    for (let y = 0; y < CY; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        const p = pp[i];
        if (p < 0 || Math.abs(p - target) > zmax) continue;
        const r = rr[i];
        if (r < R_HUB + 2 || r > R_BAND_OUT || (r > R_ZONE && r <= R_BAND_IN)) continue;
        const dist = Math.abs(p - target);
        let pts = 0;
        for (let z = zones.length - 1; z >= 0; z--) if (dist <= (zones[z].max + 0.5) * k) pts = zones[z].pts;
        if (!pts) continue;
        const j = i * 4;
        if (r > R_BAND_IN) {
          if (lum(d, j) < 110) continue; // garde les graduations
          const c = rgb(ZONE_BAND[pts]);
          d[j] = c[0]; d[j + 1] = c[1]; d[j + 2] = c[2];
          continue;
        }
        const f = (r - R_HUB) / (R_ZONE - R_HUB);
        const c = rgb(ZONE_FILL[pts][f * f > P.bayer(x, y) ? 1 : 0]);
        d[j] = c[0]; d[j + 1] = c[1]; d[j + 2] = c[2];
      }
    }
    // trait de la cible
    if (k >= 1) {
      const th = (1 - target / 100) * Math.PI;
      const white = rgb('#ffffff');
      for (let t = R_HUB + 2; t < R_BAND_OUT; t += 0.4) put(Math.round(CX + Math.cos(th) * t), Math.round(CY - Math.sin(th) * t), white);
    }
  }
  // aiguille : ombre portée sur le verre, corps rouge, pointe claire, contrepoids en laiton
  const th = (1 - pos / 100) * Math.PI;
  const nx = Math.cos(th);
  const ny = -Math.sin(th);
  const len = R_BAND_OUT - 1;
  for (let t = 3; t <= len; t += 0.5) {
    const x = Math.round(CX + nx * t + 2);
    const y = Math.round(CY + ny * t + 3);
    if (x < 0 || y < 0 || x >= W || y >= CY) continue;
    const i = y * W + x;
    if (rr[i] > R - 2.5) continue;
    const j = i * 4;
    d[j] = d[j] * 0.45; d[j + 1] = d[j + 1] * 0.45; d[j + 2] = d[j + 2] * 0.45;
  }
  const body = rgb('#d0261c');
  const lit = rgb('#ff7a5a');
  const tip = rgb('#ffe0c8');
  const brass = rgb('#c8963e');
  const brassD = rgb('#6a4416');
  for (let t = -9; t <= len; t += 0.4) {
    const x = CX + nx * t;
    const y = CY + ny * t;
    if (t < 0) {
      put(Math.round(x), Math.round(y), brass);
      put(Math.round(x - ny), Math.round(y + nx), brassD);
      continue;
    }
    if (t > len - 7) { put(Math.round(x), Math.round(y), tip); continue; }
    put(Math.round(x), Math.round(y), lit);
    put(Math.round(x - ny * 0.9), Math.round(y + nx * 0.9), body);
  }
  // pivot
  for (let y = 0; y < 15; y++) {
    for (let x = 0; x < 15; x++) {
      const s = (y * 15 + x) * 4;
      if (!hub[s + 3]) continue;
      put(CX - 7 + x, CY - 7 + y, [hub[s], hub[s + 1], hub[s + 2]]);
    }
  }
  // reflet du verre, par-dessus tout
  for (const i of glass) {
    const j = i * 4;
    d[j] += (255 - d[j]) * 0.16; d[j + 1] += (246 - d[j + 1]) * 0.16; d[j + 2] += (224 - d[j + 2]) * 0.16;
  }
  g.putImageData(img, 0, 0);
}

// ---------------------------------------------------------------------------
// Sprites : vumètre, bouton d'accord, poste miniature (tuile), icônes
// ---------------------------------------------------------------------------
function vuSheet() {
  const fw = 26;
  const fh = 17;
  const [c, g] = P.mk(fw * VU_FRAMES, fh);
  for (let f = 0; f < VU_FRAMES; f++) {
    const ox = f * fw;
    P.rect(g, ox, 0, fw, fh, '#1a0c06');
    P.paint(g, ox + 1, 1, fw - 2, fh - 2, (x, y) => {
      const d = Math.hypot(x - ox - 13, y - 6) / 14;
      return d < 0.45 ? '#fff4d0' : d - 0.45 > P.bayer(x, y) * 0.6 ? '#e8c77e' : '#f6e2a8';
    });
    // échelle : arc gradué, zone rouge à droite
    for (let a = 0; a <= 20; a++) {
      const ang = Math.PI * (0.82 - 0.64 * (a / 20));
      const x = ox + 13 + Math.cos(ang) * 11;
      const y = 17 - Math.sin(ang) * 11;
      P.px(g, x, y, a >= 15 ? '#c8202e' : '#4a2a14');
      if (a % 5 === 0) P.px(g, ox + 13 + Math.cos(ang) * 9.6, 17 - Math.sin(ang) * 9.6, a >= 15 ? '#c8202e' : '#4a2a14');
    }
    P.text(g, 'VU', ox + 3, 10, '#b89a6a');
    const ang = Math.PI * (0.82 - 0.64 * (f / (VU_FRAMES - 1)));
    P.line(g, ox + 13, 16, ox + 13 + Math.cos(ang) * 12, 16 - Math.sin(ang) * 12, '#1a0c06');
    P.rect(g, ox + 10, 14, 7, 2, '#3a2418');
    P.rect(g, ox + 10, 14, 7, 1, '#6a4a30');
    // verre : liseré clair
    P.rect(g, ox + 1, 1, fw - 2, 1, '#fffbe8');
  }
  return c;
}

function knobSheet() {
  const s = 22;
  const [c, g] = P.mk(s * KNOB_FRAMES, s);
  for (let f = 0; f < KNOB_FRAMES; f++) {
    const rot = (-0.75 + 1.5 * (f / (KNOB_FRAMES - 1))) * Math.PI; // -135° à +135°
    const ox = f * s;
    const cx = ox + 10.5;
    const cy = 10.5;
    P.paint(g, ox, 0, s, s, (x, y) => {
      const dx = x - cx;
      const dy = y - cy;
      const r = Math.hypot(dx, dy);
      if (r > 10.2) return null;
      if (r > 9.2) return '#0a0503';
      const a = Math.atan2(dy, dx) - rot;
      const l = (-dx * 0.6 - dy * 0.8) / Math.max(1, r);
      if (r > 7.6) {
        const ridge = ((Math.floor(((a / (Math.PI * 2)) + 2) * 24)) % 2) === 0;
        return ridge ? (l > 0.3 ? '#6a4a36' : '#3a2418') : (l > 0.3 ? '#4a3020' : '#22140c');
      }
      if (r > 7) return '#120806';
      if (r < 3.2) return r < 1.6 && l > 0 ? '#fff3c4' : l > 0.2 ? '#f0c870' : '#a8762a';
      const v = 0.5 + l * 0.35;
      return v > P.bayer(x, y) * 0.6 + 0.35 ? '#5a3a26' : '#3a2418';
    });
    // index ivoire
    for (let t = 3.6; t < 8; t += 0.5) {
      P.px(g, cx + Math.cos(rot - Math.PI / 2) * t, cy + Math.sin(rot - Math.PI / 2) * t, '#f6e8c0');
    }
  }
  return c;
}

let tileUrl = null;
function tile() {
  if (!tileUrl) {
    const [c, g] = P.mk(46, 30);
    // caisse en noyer, dessus arrondi
    P.rect(g, 2, 3, 42, 25, '#5a3420');
    P.rect(g, 1, 4, 44, 23, '#5a3420');
    P.rect(g, 2, 3, 42, 1, '#a06a3a');
    P.rect(g, 1, 4, 1, 23, '#8a5a32');
    P.rect(g, 44, 4, 1, 23, '#2a160c');
    P.rect(g, 2, 26, 42, 1, '#2a160c');
    for (let y = 5; y < 26; y += 3) P.rect(g, 2, y, 42, 1, '#4a2a18');
    // toile du haut-parleur
    P.rect(g, 4, 6, 14, 18, '#c8a060');
    P.rect(g, 4, 6, 14, 18, '#7a5a38');
    for (let y = 6; y < 24; y++) for (let x = 4; x < 18; x++) if ((x + y) % 2) P.px(g, x, y, '#9a7a50');
    for (let x = 6; x < 18; x += 3) P.rect(g, x, 6, 1, 18, '#3a2416');
    P.rect(g, 4, 6, 14, 1, '#f0c870');
    // cadran : demi-cercle rétro-éclairé, secteur et aiguille
    P.rect(g, 20, 6, 22, 13, '#2a1806');
    P.paint(g, 21, 7, 20, 11, (x, y) => {
      const r = Math.hypot(x - 31, y - 17);
      if (r > 9.6) return '#160a06';
      if (r > 8.6) return '#f0c870';
      if (r > 6.4) return '#f6dc9a';
      const a = Math.atan2(17 - y, x - 31);
      const p = (1 - a / Math.PI) * 100;
      if (Math.abs(p - 64) < 5) return '#ff5a3c';
      if (Math.abs(p - 64) < 11) return '#ffa040';
      return '#2a140c';
    });
    P.line(g, 31, 17, 35, 9, '#ff3b3b');
    P.px(g, 31, 17, '#f0c870');
    // boutons et voyant
    P.ball(g, 25, 23, 2, ['#1a0c06', '#3a2418', '#6a4a36']);
    P.ball(g, 37, 23, 2, ['#1a0c06', '#3a2418', '#6a4a36']);
    P.rect(g, 30, 22, 2, 2, '#ff3b3b');
    P.px(g, 30, 22, '#ffc0b0');
    // pieds
    P.rect(g, 4, 27, 4, 2, '#2a160c');
    P.rect(g, 38, 27, 4, 2, '#2a160c');
    tileUrl = P.outline(c, '#0a0503').toDataURL();
  }
  return `<img class="fq-tile" src="${tileUrl}" alt="">`;
}

let ICONS = null;
function icon(k) {
  if (!ICONS) {
    const mic = P.spr([
      '.kkk.',
      'kawak',
      'kawak',
      'kawak',
      'kawak',
      '.kkk.',
      'k.d.k',
      '.kdk.',
      '..d..',
      '.ddd.',
    ], { k: '#1a0c06', a: '#c8c8d0', w: '#ffffff', d: '#1a0c06' });
    const lock = P.spr([
      '.kkk.',
      'k...k',
      'k...k',
      'kkkkk',
      'kyyyk',
      'kykyk',
      'kyyyk',
      'kkkkk',
    ], { k: '#1a0c06', y: '#ffcd75' });
    ICONS = { mic: P.scaled(mic, 2).toDataURL(), lock: P.scaled(lock, 2).toDataURL() };
  }
  return `<img class="fq-ico" src="${ICONS[k]}" alt="">`;
}

// ---------------------------------------------------------------------------
// Thème : noyer verni, bakélite, laiton, toile de haut-parleur, journal d'antenne
// ---------------------------------------------------------------------------
// veinage de noyer, répétable dans les deux sens
function walnut(w, h, cols, seed) {
  const [c, g] = P.mk(w, h);
  P.paint(g, 0, 0, w, h, (x, y) => {
    const fx = (x / w) * Math.PI * 2;
    const fy = (y / h) * Math.PI * 2;
    const v = Math.sin(fy * 6 + Math.sin(fx) * 0.9 + Math.sin(fx * 2 + fy) * 0.5 + Math.cos(fx * 5 - fy * 3) * 0.3);
    const n = P.clamp(((v + 1) / 2) * 0.7 + P.hash(x >> 1, y, seed) * 0.3, 0, 0.999) * (cols.length - 1);
    const k = Math.floor(n);
    return n - k > P.bayer(x, y) ? cols[k + 1] : cols[k];
  });
  return c;
}

function grille() {
  const s = 24;
  const [c, g] = P.mk(s, s);
  for (let cy = 0; cy < s / 3; cy++) {
    for (let cx = 0; cx < s / 3; cx++) {
      const x = cx * 3;
      const y = cy * 3;
      const gold = cy % 4 === 1;
      if ((cx + cy) % 2 === 0) {
        P.rect(g, x, y, 3, 2, gold ? '#d8b070' : '#8a6a44');
        P.px(g, x, y, gold ? '#f0d090' : '#a07c50');
        P.rect(g, x, y + 2, 3, 1, '#2a1a10');
      } else {
        P.rect(g, x, y, 2, 3, '#6a4c30');
        P.px(g, x, y, '#7a5a38');
        P.rect(g, x + 2, y, 1, 3, '#2a1a10');
      }
    }
  }
  return c;
}

function brass(w, h, seed) {
  const [c, g] = P.mk(w, h);
  const r = P.rng(seed);
  P.rect(g, 0, 0, w, h, '#c8963e');
  for (let i = 0; i < (w * h) / 6; i++) {
    const x = r.int(0, w - 1);
    const len = r.int(3, 10);
    const y = r.int(0, h - 1);
    const col = r() < 0.5 ? '#b8862e' : '#dcae54';
    P.rect(g, x, y, Math.min(len, w - x), 1, col);
    if (x + len > w) P.rect(g, 0, y, x + len - w, 1, col);
  }
  return c;
}

function paper() {
  const [c, g] = P.mk(32, 32);
  const r = P.rng(9);
  P.rect(g, 0, 0, 32, 32, '#efe2bf');
  for (let i = 0; i < 70; i++) P.px(g, r.int(0, 31), r.int(0, 31), r() < 0.6 ? '#e2d2a8' : '#f8eed2');
  return c;
}

defineTheme('frequence', (t) => {
  const { tex } = t.P;
  return {
    // caisse de poste en noyer verni, filet de laiton, clous dorés
    frame: t.frame(['#120806', ['#c08a52', '#5a3018'], ['#8a5a32', '#3a2010'], ['#f0c870', '#8a5e22'], ['#3a2010', '#22120a'], '#120806'], { round: 2, stud: '#ffd27a' }),
    // bakélite brune
    frame2: t.frame(['#120806', ['#8a5a36', '#3a2010'], '#120806'], { round: 1 }),
    // laiton poli (même épaisseur que frame2)
    frame3: t.frame(['#120806', ['#fff0b0', '#b8862e'], ['#ffd27a', '#7a5420']], { round: 1 }),
    // lunette en laiton vissée autour de la façade
    'felt-frame': t.frame(['#120806', ['#fff0b0', '#8a5e22'], ['#e0b458', '#6a4416'], ['#8a5e22', '#c8963e'], '#120806'], {
      corner: (g, S, B) => {
        for (const [x, y] of [[0, 0], [S - B, 0], [0, S - B], [S - B, S - B]]) {
          t.P.rect(g, x + 1, y + 1, B - 2, B - 2, '#c8963e');
          t.P.rect(g, x + 1, y + 1, B - 2, 1, '#fff0b0');
          t.P.line(g, x + 1, y + B - 2, x + B - 2, y + 1, '#5a3a10');
        }
      },
    }),
    tex: walnut(64, 48, ['#2c160b', '#33190e', '#3b1f11', '#452515'], 3),
    tex2: tex.blotch(32, 32, { colors: ['#26140c', '#1c0e08', '#32190f'], seed: 5, scale: 0.16, amount: 0.8 }),
    felt: grille(),
    'fq-vu': vuSheet(),
    'fq-knob': knobSheet(),
    'fq-brass': brass(48, 16, 4),
    'fq-paper': paper(),
  };
});

// ---------------------------------------------------------------------------
// Rôles
// ---------------------------------------------------------------------------
const anyOnline = (c, list) => list.some((pid) => c.online(pid));
const canDial = (v, c) => v.phase === 'guess' && c.seated && v.guessers.includes(c.me);
const canLock = (v, c) => v.phase === 'guess' && c.seated && (v.guessers.includes(c.me) || !anyOnline(c, v.guessers));
const canBet = (v, c) => v.phase === 'bet' && c.seated && v.bettors.includes(c.me);
const teamOf = (v, pid) => v.players.find((p) => p.id === pid)?.team ?? null;
const teamName = (v, t) => v.teams?.[t]?.name || '';
const revealedPhase = (v) => v.phase === 'reveal' || v.phase === 'over';

function shownPos(v) {
  if (localPos != null && (dragging || Date.now() < localUntil) && v.phase === 'guess') return localPos;
  return v.dial;
}

// Redessine le cadran ; renvoie true si une animation est en cours (secteurs qui s'ouvrent, aiguille qui glisse)
function draw() {
  if (!canvas || !cur) return false;
  const v = cur.view;
  let k = 1;
  if (revealedPhase(v) && anim.round === v.round) k = Math.min(1, (performance.now() - anim.start) / REVEAL_MS);
  const want = shownPos(v);
  const local = localPos != null && (dragging || Date.now() < localUntil);
  if (needle == null || local || reduceMotion) needle = want;
  else needle += (want - needle) * 0.3;
  if (Math.abs(needle - want) < 0.25) needle = want;
  const on = v.phase !== 'clue' || v.target != null;
  paint(canvas.getContext('2d'), { pos: needle, target: v.target, k, zones: v.zones, on });
  updateGauges(needle);
  return k < 1 || needle !== want;
}

function kick() {
  if (raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0;
    if (draw()) kick();
  });
}

// vumètre et bouton d'accord suivent l'aiguille (simples changements de variables CSS)
function updateGauges(pos) {
  if (!regions) return;
  const vu = Math.round((P.clamp(pos / 100)) * (VU_FRAMES - 1));
  const kn = Math.round((P.clamp(pos / 100)) * (KNOB_FRAMES - 1));
  if (vu !== gauge.vu) { gauge.vu = vu; regions.vu.style.setProperty('--f', vu); }
  if (kn !== gauge.knob) { gauge.knob = kn; regions.knob.style.setProperty('--f', kn); }
}

// ---------------------------------------------------------------------------
// Envoi de l'aiguille (limité en fréquence)
// ---------------------------------------------------------------------------
function flushDial() {
  clearTimeout(sendTimer);
  sendTimer = null;
  if (pendingPos == null || !cur) return Promise.resolve(true);
  const p = pendingPos;
  pendingPos = null;
  lastSent = Date.now();
  localUntil = Date.now() + 1000;
  return cur.act({ type: 'dial', pos: p });
}

function setLocal(pos) {
  const p = Math.max(0, Math.min(100, Math.round(pos)));
  if (p === localPos && (dragging || Date.now() < localUntil)) return;
  if (cur && p !== localPos && Date.now() - lastTick > 60) { lastTick = Date.now(); cur.sfx.tick(); }
  localPos = p;
  localUntil = Date.now() + 1000;
  pendingPos = p;
  draw();
  updateReadout();
  if (canvas) {
    canvas.setAttribute('aria-valuenow', String(p));
    if (cur) canvas.setAttribute('aria-valuetext', `${p} : ENTRE ${cur.view.spectrum[0]} ET ${cur.view.spectrum[1]}`);
  }
  const wait = SEND_EVERY - (Date.now() - lastSent);
  if (wait <= 0) flushDial();
  else if (!sendTimer) sendTimer = setTimeout(flushDial, wait);
}

function posFromPointer(e) {
  const r = canvas.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * W;
  const y = ((e.clientY - r.top) / r.height) * H;
  const dx = x - CX;
  const dy = Math.max(0, CY - y);
  const theta = dy === 0 ? (dx >= 0 ? 0 : Math.PI) : Math.atan2(dy, dx);
  return (1 - theta / Math.PI) * 100;
}

// ---------------------------------------------------------------------------
// Construction du DOM (une fois par partie) et délégation des événements
// ---------------------------------------------------------------------------
function bind(root) {
  regions = Object.fromEntries([...root.querySelectorAll('[data-r]')].map((el) => [el.dataset.r, el]));
  canvas = $('.fq-dial', root);
  builtRoot = root;
  gauge = { vu: -1, knob: -1 };
}

function build(root) {
  cache.clear();
  root.innerHTML = `
    <div class="fq">
      <div class="g-head" data-r="head"></div>
      <div class="fq-scores" data-r="scores"></div>
      <div class="felt fq-felt">
        <div class="fq-radio">
          <div class="fq-lamps" data-r="lamps"></div>
          <div class="fq-ends"><span class="fq-end fq-left" data-r="left"></span><span class="fq-end fq-right" data-r="right"></span></div>
          <div class="fq-window" data-r="window">
            <canvas class="fq-dial" width="${W}" height="${H}" role="slider" aria-label="Bouton de réglage" aria-valuemin="0" aria-valuemax="100"></canvas>
          </div>
          <div class="fq-deck">
            <div class="fq-gauge" aria-hidden="true"><i class="fq-vu" data-r="vu"></i><span>RÉGLAGE</span></div>
            <div class="fq-display" data-r="clue" aria-live="polite"></div>
            <div class="fq-gauge" aria-hidden="true"><i class="fq-knob" data-r="knob"></i><span>ACCORD</span></div>
          </div>
          <div class="fq-readout tiny" data-r="readout"></div>
        </div>
      </div>
      <div class="status" data-r="status"></div>
      <div data-r="result"></div>
      <div class="fq-controls" data-r="controls"></div>
      <div data-r="history"></div>
    </div>`;
  bind(root);

  canvas.addEventListener('pointerdown', (e) => {
    if (!cur || !canDial(cur.view, cur)) return;
    e.preventDefault();
    dragging = true;
    canvas.setPointerCapture(e.pointerId);
    if (!cur.demo) canvas.focus({ preventScroll: true });
    setLocal(posFromPointer(e));
  });
  canvas.addEventListener('pointermove', (e) => { if (dragging) setLocal(posFromPointer(e)); });
  const release = () => {
    if (!dragging) return;
    dragging = false;
    localUntil = Date.now() + 1000;
    flushDial();
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('keydown', (e) => {
    if (!cur) return;
    const v = cur.view;
    if (e.key === 'Enter' && canLock(v, cur)) { e.preventDefault(); lock(); return; }
    if (!canDial(v, cur)) return;
    const step = e.shiftKey ? 5 : 1;
    const delta = { ArrowLeft: -step, ArrowDown: -step, ArrowRight: step, ArrowUp: step, PageDown: -10, PageUp: 10, Home: -100, End: 100 }[e.key];
    if (delta == null) return;
    e.preventDefault();
    setLocal(shownPos(v) + delta);
  });

  root.addEventListener('input', (e) => { if (e.target.matches('[data-clue]')) draft = e.target.value; });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('[data-clue]')) { e.preventDefault(); sendClue(); }
  });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled || !cur) return;
    const c = cur;
    switch (b.dataset.act) {
      case 'clue': sendClue(); break;
      case 'reroll': c.act({ type: 'reroll' }); break;
      case 'nudge': if (canDial(c.view, c)) setLocal(shownPos(c.view) + Number(b.dataset.d)); break;
      case 'lock': lock(); break;
      case 'bet': c.act({ type: 'bet', side: b.dataset.side }); break;
      case 'skip': c.act({ type: 'skip' }); break;
      case 'next': c.act({ type: 'next' }); break;
      default:
    }
  });
}

async function sendClue() {
  if (!cur) return;
  const input = regions?.controls.querySelector('[data-clue]');
  const clue = (input ? input.value : draft).trim();
  if (!clue) { cur.sfx.error(); cur.toast('ÉCRIS UN INDICE'); if (!cur.demo) input?.focus(); return; }
  if (await cur.act({ type: 'clue', clue })) draft = '';
}

async function lock() {
  if (!cur) return;
  const c = cur;
  await flushDial();
  c.act({ type: 'lock' });
}

// Réécrit une zone seulement si son contenu change, en gardant saisie et focus du champ d'indice
function set(name, html) {
  if (cache.get(name) === html) return false;
  cache.set(name, html);
  const el = regions[name];
  const a = document.activeElement;
  const focus = a && el.contains(a) && a.matches('[data-clue]') ? [a.selectionStart, a.selectionEnd] : null;
  el.innerHTML = html;
  const input = el.querySelector('[data-clue]');
  if (input) {
    input.value = draft;
    if (focus) { input.focus(); input.setSelectionRange(...focus); }
  }
  return true;
}

// ---------------------------------------------------------------------------
// Contenu des zones
// ---------------------------------------------------------------------------
const digits = (n, min = 2, label = '') => `<span class="fq-digits" ${label ? `role="img" aria-label="${label}"` : ''}>${String(n).padStart(min, '0').split('').map((d) => `<i>${d}</i>`).join('')}</span>`;

function headHtml(v) {
  return `<span class="round-label">MANCHE ${v.round}${v.rounds ? `/${v.rounds}` : ''}</span>
    <span class="muted tiny">${v.mode === 'coop' ? `COOP · OBJECTIF ${v.need} PTS` : `ÉQUIPES · PREMIÈRE À ${v.goal} PTS`}</span>`;
}

function roleTag(v, pid) {
  if (pid === v.emitter) return '<span class="fq-tag fq-tag-em" title="Émetteur de la manche"><i class="fq-led"></i>ON AIR</span>';
  if (v.phase === 'guess' && v.guessers.includes(pid)) return '<span class="fq-tag">RÈGLE</span>';
  if (v.phase === 'bet' && v.bettors.includes(pid)) return '<span class="fq-tag fq-tag-bet">PARIE</span>';
  return '';
}

const member = (v, c, pid) => `<span class="fq-member ${pid === v.emitter ? 'em' : ''}" data-pid="${pid}">${c.chip(pid)}${roleTag(v, pid)}</span>`;

function scoresHtml(v, c) {
  const bump = lastScore !== null && lastScore !== scoreKey(v);
  if (v.mode === 'coop') {
    const played = revealedPhase(v) ? v.round : v.round - 1;
    const ratio = played > 0 ? v.score / (played * 4) : 0;
    return `<div class="fq-coop">
      <div class="fq-counter ${bump ? 'bump' : ''}"><span class="fq-cap">SCORE COMMUN</span>${digits(v.score, 2, `${v.score} POINTS`)}<span class="fq-cap">/ ${v.maxScore}</span></div>
      <div class="fq-rx"><i class="fq-vu" style="--f:${Math.round(P.clamp(ratio) * (VU_FRAMES - 1))}" aria-hidden="true"></i>
        <span class="fq-rx-txt"><span class="fq-cap">RÉCEPTION</span><b>${v.finalRating || v.rating}</b></span></div>
      <div class="fq-members">${v.players.map((p) => member(v, c, p.id)).join('')}</div>
    </div>`;
  }
  return `<div class="fq-teams">${v.teams.map((t, i) => {
    const lit = Math.min(v.goal, t.score);
    const active = i === v.activeTeam && v.phase !== 'over';
    return `
    <div class="fq-team team-${i} ${active ? 'active' : ''} ${t.members.includes(c.me) ? 'mine' : ''} ${bump && active ? 'bump' : ''}">
      <div class="fq-team-head"><i class="fq-band">${i ? 'GO' : 'OC'}</i><span>${t.name}</span>${digits(t.score, 2, `${t.score} POINTS`)}</div>
      <div class="fq-meter" role="img" aria-label="${t.score} POINTS SUR ${v.goal}">${Array.from({ length: v.goal }, (_, k) => `<i class="${k < lit ? 'on' : ''}"></i>`).join('')}<small>/${v.goal}</small></div>
      ${active ? '<div class="fq-onair">À L’ANTENNE</div>' : ''}
      <div class="fq-members">${t.members.map((pid) => member(v, c, pid)).join('')}</div>
    </div>`;
  }).join('')}</div>`;
}
const scoreKey = (v) => (v.mode === 'coop' ? v.score : v.teams.map((t) => t.score).join(':'));

function lampsHtml(v) {
  const air = v.phase === 'guess' || v.phase === 'bet' ? 'on' : v.phase === 'clue' ? 'wait' : '';
  const locked = v.phase === 'bet' || revealedPhase(v) ? 'on' : '';
  const lamp = (cls, state, label, title) => `<span class="fq-lamp ${cls} ${state}" title="${title}"><i></i>${label}</span>`;
  return lamp('l-air', air, 'ON AIR', 'L’indice est à l’antenne')
    + lamp('l-lock', locked, 'VERROU', 'Aiguille verrouillée')
    + (v.mode === 'teams' ? lamp('l-bet', v.phase === 'bet' ? 'on' : '', 'PARI', 'Pari de l’équipe adverse') : '');
}

function clueHtml(v, c) {
  if (v.clue) return `<span class="fq-quote">«&nbsp;${esc(v.clue)}&nbsp;»</span><span class="fq-by">INDICE DE ${esc(c.name(v.emitter))}</span>`;
  if (v.phase === 'clue') return `<span class="fq-wait">EN ATTENTE DU SIGNAL<i>.</i><i>.</i><i>.</i></span><span class="fq-by">${v.emitter === c.me ? 'TON INDICE S’AFFICHERA ICI' : `${esc(c.name(v.emitter))} CHERCHE UN INDICE`}</span>`;
  return '';
}

function readoutHtml(v, c) {
  const pos = shownPos(v);
  const parts = [];
  if (v.phase === 'guess' || v.phase === 'bet') {
    parts.push(`AIGUILLE <b>${pos}</b>`);
    if (v.dialBy && v.phase === 'guess') parts.push(`<span class="fq-turner"><img class="avatar" src="${c.avatar(v.dialBy)}" alt=""> ${esc(c.name(v.dialBy))} TOURNE</span>`);
  }
  if (v.target != null && (v.phase === 'clue' || v.phase === 'guess' || v.phase === 'bet')) {
    parts.push(`<span class="fq-secret">CIBLE <b>${v.target}</b> (TOI SEUL LA VOIS)</span>`);
  }
  if (v.result && revealedPhase(v)) {
    parts.push(`CIBLE <b>${v.result.target}</b>`, `AIGUILLE <b>${v.result.dial}</b>`, `ÉCART <b>${v.result.gap}</b>`);
  }
  if (v.target != null) {
    parts.push(`<span class="fq-legend">${v.zones.map((z) => `<i style="background:${ZONE_COLORS[z.pts]}"></i>${z.pts}`).join(' ')}</span>`);
  }
  return parts.join(' <span class="fq-sep">·</span> ');
}

function updateReadout() {
  if (cur && regions) set('readout', readoutHtml(cur.view, cur));
}

const PTS_TEXT = {
  4: 'EN PLEIN SUR LA FRÉQUENCE !',
  3: 'TRÈS BONNE RÉCEPTION !',
  2: 'ÇA GRÉSILLE, MAIS ÇA PASSE.',
  0: 'FRITURE SUR LA LIGNE...',
};

function statusHtml(v, c) {
  const em = esc(c.name(v.emitter));
  const myTeam = teamOf(v, c.me);
  const active = v.mode === 'teams' ? teamName(v, v.activeTeam) : '';
  const opp = v.mode === 'teams' ? teamName(v, 1 - v.activeTeam) : '';
  switch (v.phase) {
    case 'clue':
      if (v.emitter === c.me) return 'À TOI D’ÉMETTRE ! ÉCRIS UN INDICE QUI TOMBE SUR LA CIBLE BLANCHE.';
      return v.mode === 'teams' ? `${em} (${active}) CHERCHE UN INDICE...` : `${em} CHERCHE UN INDICE...`;
    case 'guess':
      if (canDial(v, c)) return 'TOURNEZ LE BOUTON ENSEMBLE, PUIS VERROUILLEZ !';
      if (v.emitter === c.me) return 'ILS RÈGLENT... PAS UN MOT SUR LE RÉGLAGE !';
      if (v.mode === 'teams' && myTeam != null && myTeam !== v.activeTeam) return `${active} RÈGLE. PRÉPAREZ VOTRE PARI : GAUCHE OU DROITE ?`;
      return 'RÉGLAGE EN COURS...';
    case 'bet':
      if (canBet(v, c)) return `${opp} : LA CIBLE EST-ELLE À GAUCHE OU À DROITE DE L’AIGUILLE ?`;
      return `${opp} PARIE : GAUCHE OU DROITE ?`;
    case 'reveal':
    case 'over': {
      const r = v.result;
      if (!r) return '';
      const who = v.mode === 'teams' ? `${active} ` : '';
      let txt = `${PTS_TEXT[r.pts]} ${who}+${r.pts} PT${r.pts > 1 ? 'S' : ''}`;
      if (v.phase === 'over') {
        txt = v.mode === 'coop'
          ? `FIN DES ÉMISSIONS : ${v.finalRating} (${v.score}/${v.maxScore})`
          : `${teamName(v, teamOf(v, v.winners[0]))} REMPORTE LA PARTIE !`;
      }
      return txt;
    }
    default: return '';
  }
}

function controlsHtml(v, c) {
  if (!c.seated) return v.phase === 'over' ? '' : '<p class="muted tiny center">TU REGARDES CETTE PARTIE.</p>';
  const em = esc(c.name(v.emitter));
  switch (v.phase) {
    case 'clue':
      if (v.emitter === c.me) {
        return `<div class="fq-clue-form">
            <label class="fq-mic">${icon('mic')}<input class="input" data-clue maxlength="30" placeholder="TON INDICE" autocomplete="off" spellcheck="false" aria-label="Ton indice"></label>
            <button class="btn btn-red fq-emit" data-act="clue" type="button">ÉMETTRE</button>
          </div>
          ${v.canReroll ? '<button class="btn btn-small btn-dark" data-act="reroll" type="button">AUTRE SPECTRE (1 FOIS)</button>' : ''}
          <p class="muted tiny center">UN MOT OU UNE COURTE IDÉE (30 CARACTÈRES), JAMAIS DE NOMBRE.<br>EX. « GLACÉ ↔ BRÛLANT », CIBLE AUX 3/4 : « UN BAIN CHAUD ».</p>`;
      }
      if (!c.online(v.emitter)) return `<button class="btn btn-small btn-red" data-act="skip" type="button">${em} EST ABSENT : PASSER LA MAIN</button>`;
      return '';
    case 'guess': {
      if (canDial(v, c)) {
        return `<div class="fq-nudge">
            <button class="btn btn-small btn-dark" data-act="nudge" data-d="-5" type="button" aria-label="moins 5" title="-5">&lt;&lt;</button>
            <button class="btn btn-small btn-dark" data-act="nudge" data-d="-1" type="button" aria-label="moins 1" title="-1">&lt;</button>
            <button class="btn btn-big btn-yellow fq-lock" data-act="lock" type="button">${icon('lock')} VERROUILLER</button>
            <button class="btn btn-small btn-dark" data-act="nudge" data-d="1" type="button" aria-label="plus 1" title="+1">&gt;</button>
            <button class="btn btn-small btn-dark" data-act="nudge" data-d="5" type="button" aria-label="plus 5" title="+5">&gt;&gt;</button>
          </div>
          <p class="muted tiny center">GLISSE L’AIGUILLE (SOURIS OU DOIGT), OU FLÈCHES ← → (MAJ = ×5). ENTRÉE VERROUILLE.</p>`;
      }
      if (canLock(v, c)) return '<button class="btn btn-red" data-act="lock" type="button">LES RÉGLEURS SONT ABSENTS : VERROUILLER</button>';
      return '';
    }
    case 'bet':
      if (canBet(v, c)) {
        return `<div class="fq-bet">
          <button class="btn btn-big btn-blue" data-act="bet" data-side="left" type="button">◄ À GAUCHE</button>
          <button class="btn btn-big btn-blue" data-act="bet" data-side="right" type="button">À DROITE ►</button>
        </div><p class="muted tiny center">+1 POINT POUR VOTRE ÉQUIPE SI VOUS AVEZ RAISON.</p>`;
      }
      if (!anyOnline(c, v.bettors)) return '<button class="btn btn-small btn-red" data-act="skip" type="button">ÉQUIPE ADVERSE ABSENTE : PASSER LE PARI</button>';
      return '';
    case 'reveal':
      return '<button class="btn btn-big btn-green" data-act="next" type="button">MANCHE SUIVANTE</button>';
    default: return '';
  }
}

function resultHtml(v, c) {
  if (!revealedPhase(v) || !v.result) return '';
  const r = v.result;
  let bet = '';
  if (v.mode === 'teams' && r.pts < 4) {
    bet = r.bet
      ? `<div class="fq-betres ${r.betOk ? 'ok' : 'ko'}">PARI DE ${esc(c.name(r.betBy))} (${teamName(v, 1 - v.activeTeam)}) : ${r.bet === 'left' ? 'À GAUCHE' : 'À DROITE'} — ${r.betOk ? 'GAGNÉ, +1' : 'PERDU'}</div>`
      : '<div class="fq-betres">PAS DE PARI</div>';
  }
  return `<div class="fq-result pts-${r.pts}"><b>+${r.pts}</b><span>${PTS_TEXT[r.pts]}</span>${bet}</div>`;
}

function historyHtml(v, c) {
  if (!v.history.length) return '';
  const teams = v.mode === 'teams';
  return `<div class="fq-log">
    <h3 class="fq-log-title">JOURNAL D’ANTENNE</h3>
    <div class="fq-log-scroll"><table class="fq-log-table">
      <thead><tr><th>#</th>${teams ? '<th>ÉQUIPE</th>' : ''}<th>SPECTRE</th><th>INDICE</th><th>CIBLE</th><th>AIGUILLE</th><th>PTS</th>${teams ? '<th>PARI</th>' : ''}</tr></thead>
      <tbody>${[...v.history].reverse().map((h) => `<tr>
        <td>${h.round}</td>
        ${teams ? `<td class="fq-h-team team-${h.team}">${teamName(v, h.team)}</td>` : ''}
        <td class="fq-h-spec">${esc(h.left)} ↔ ${esc(h.right)}</td>
        <td class="fq-h-clue">«&nbsp;${esc(h.clue)}&nbsp;»<br><span>${esc(c.name(h.emitter))}</span></td>
        <td class="fq-h-n" data-l="CIBLE">${h.target}</td><td class="fq-h-n" data-l="AIGUILLE">${h.dial}</td>
        <td class="fq-h-pts pts-${h.pts}"><b>${h.pts}</b></td>
        ${teams ? `<td class="fq-h-n" data-l="PARI">${h.pts === 4 ? '-' : h.bet == null ? '—' : h.betOk ? '+1' : '0'}</td>` : ''}
      </tr>`).join('')}</tbody>
    </table></div></div>`;
}

// intensité des ondes du décor selon la phase
function signalOf(v) {
  if (v.phase === 'clue') return 0.25;
  if (v.phase === 'guess') return 0.6;
  if (v.phase === 'bet') return 0.7;
  if (v.phase === 'over' && v.mode === 'coop') return v.winners?.length ? 1 : 0.1;
  if (v.result) return 0.2 + (v.result.pts / 4) * 0.8;
  return 0.5;
}

// ---------------------------------------------------------------------------
// Rendu
// ---------------------------------------------------------------------------
function render(root, c) {
  cur = c;
  const v = c.view;
  if (!root.querySelector('.fq')) build(root);
  else if (root !== builtRoot) {
    // même DOM, autre conteneur (retour du lecteur de règles) : on se rebranche et on réécrit tout
    const input = root.querySelector('[data-clue]');
    if (input) draft = input.value;
    cache.clear();
    bind(root);
    needle = null;
  }
  c.scene.param('signal', signalOf(v));

  // nouveau rôle à jouer : petit son et focus sur le champ d'indice
  const key = `${v.round}:${v.phase}:${v.emitter}`;
  const myAction = c.seated && ((v.phase === 'clue' && v.emitter === c.me) || canDial(v, c) || canBet(v, c));
  if (key !== roleKey) {
    if (roleKey !== null && myAction) c.sfx.turn();
    if (v.phase !== 'guess') { localPos = null; dragging = false; pendingPos = null; clearTimeout(sendTimer); sendTimer = null; }
    roleKey = key;
  }

  set('head', headHtml(v));
  set('scores', scoresHtml(v, c));
  lastScore = scoreKey(v);
  set('lamps', lampsHtml(v));
  set('left', `<span class="fq-arrow">◄</span> ${esc(v.spectrum[0])}`);
  set('right', `${esc(v.spectrum[1])} <span class="fq-arrow">►</span>`);
  set('clue', clueHtml(v, c));
  set('readout', readoutHtml(v, c));
  regions.status.classList.toggle('my-turn', myAction);
  set('status', statusHtml(v, c));
  const fresh = set('controls', controlsHtml(v, c));
  set('result', resultHtml(v, c));
  set('history', historyHtml(v, c));

  if (fresh && !c.demo && v.phase === 'clue' && v.emitter === c.me) {
    const input = regions.controls.querySelector('[data-clue]');
    if (input && !document.activeElement?.matches('input, textarea')) input.focus({ preventScroll: true });
  }

  const dial = canDial(v, c);
  canvas.classList.toggle('can', dial);
  regions.window.classList.toggle('live', dial);
  regions.vu.classList.toggle('live', v.phase === 'guess');
  canvas.tabIndex = dial ? 0 : -1;
  canvas.setAttribute('aria-disabled', dial ? 'false' : 'true');
  canvas.setAttribute('aria-valuenow', String(shownPos(v)));
  canvas.setAttribute('aria-valuetext', `${shownPos(v)} : ENTRE ${v.spectrum[0]} ET ${v.spectrum[1]}`);

  if (revealedPhase(v) && anim.round !== v.round) anim = { round: v.round, start: performance.now() };
  if (draw()) kick();
}

// ---------------------------------------------------------------------------
// Effets
// ---------------------------------------------------------------------------
const GOLD = ['#fff3c4', '#ffcd75', '#f09a3c', '#ffffff'];
const AMBER = ['#ffb347', '#ffe7a8', '#ff7a3c'];

function flick(el, cls, ms) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  later(() => el.classList.remove(cls), ms);
}

function onEvents(list, by, c) {
  const v = c.view;
  for (const e of list) {
    switch (e.type) {
      case 'clue': {
        c.sfx.chime();
        c.scene.pulse('clue');
        if (e.pid !== c.me) c.toast(`INDICE : « ${e.clue} »`, 3000);
        later(() => {
          const disp = regions?.clue;
          c.fx.ringOn(disp, { color: '#ffcd75', r: 30 });
          later(() => c.fx.ringOn(disp, { color: '#73eff7', r: 44 }), 160);
          c.burstOn(disp, { count: 24, speed: 1.8, colors: AMBER, shape: 'spark' });
          flick(disp, 'fq-incoming', 900);
        }, 40);
        break;
      }
      case 'reroll':
        c.sfx.whoosh();
        c.scene.pulse('reroll');
        flick(regions?.left, 'fq-tune', 600);
        flick(regions?.right, 'fq-tune', 600);
        if (e.pid !== c.me) c.toast(`${c.name(e.pid)} CHANGE DE SPECTRE`);
        break;
      case 'dial':
        // le bouton tourne chez un autre : petit cliquetis (limité)
        if (e.pid !== c.me && Date.now() - lastTick > 120) { lastTick = Date.now(); c.sfx.tick(); }
        break;
      case 'lock':
        c.sfx.thud();
        c.sfx.click();
        c.scene.pulse('lock');
        c.toast(`${c.name(e.pid)} VERROUILLE SUR ${e.dial}`);
        flick(regions?.window, 'fq-clac', 400);
        later(() => {
          c.fx.ringOn(canvas, { color: '#ffcd75', r: 34 });
          c.burstOn($('.fq-lamp.l-lock'), { count: 14, speed: 1.4, colors: AMBER, shape: 'spark' });
        }, 60);
        break;
      case 'bet':
        c.sfx.flip();
        c.sfx.pop();
        c.toast(`${c.name(e.pid)} PARIE ${e.side === 'left' ? 'À GAUCHE' : 'À DROITE'}`);
        c.fx.floatText(canvas, e.side === 'left' ? '◄ GAUCHE' : 'DROITE ►', { color: '#73eff7', size: 16 });
        break;
      case 'reveal': {
        c.sfx.whoosh();
        later(() => {
          const dial = canvas;
          const txt = { color: e.pts ? '#ffcd75' : '#94b0c2', size: e.pts === 4 ? 30 : 22, rise: 60 };
          if (e.pts === 4) {
            c.sfx.win();
            c.fx.flash('#ffcd75', 320);
            c.burstOn(dial, { count: 70, speed: 3.2, colors: GOLD, shape: 'star' });
            c.fx.ringOn(dial, { color: '#fff3c4', r: 60 });
            c.fx.rain('stars', 1400);
            c.shake(2, 250);
          } else if (e.pts > 0) {
            if (e.pts === 3) c.sfx.good(); else c.sfx.coin();
            c.burstOn(dial, { count: e.pts * 12, speed: 2.2, colors: [ZONE_COLORS[e.pts], '#fff3c4', '#ffffff'], shape: 'spark' });
            c.fx.ringOn(dial, { color: ZONE_COLORS[e.pts], r: 40 });
          } else {
            c.sfx.zap();
            c.sfx.bad();
            c.shake(3, 420);
            c.fx.flash('#566c86', 220);
            c.burstOn(dial, { count: 30, speed: 1.6, colors: ['#94b0c2', '#566c86', '#333c57'], shape: 'smoke', gravity: -0.02 });
            flick(regions?.window, 'fq-zap', 1300);
          }
          c.scene.pulse('reveal', { pts: e.pts });
          c.fx.floatText(dial, e.pts ? `+${e.pts}` : 'FRITURE', txt);
          if (e.bet) c.toast(`PARI ${e.bet === 'left' ? 'À GAUCHE' : 'À DROITE'} : ${e.betOk ? 'GAGNÉ, +1' : 'PERDU'}`, 2600);
        }, REVEAL_MS - 200);
        break;
      }
      case 'skip':
        c.sfx.alert();
        c.toast(e.bet ? 'PARI PASSÉ (ÉQUIPE ABSENTE)' : `${c.name(e.from)} EST ABSENT : ${c.name(e.to)} ÉMET`, 3000);
        break;
      case 'round': {
        c.sfx.flip();
        const team = v?.mode === 'teams' && v.teams ? ` (${v.teams[e.team]?.name || ''})` : '';
        c.toast(`MANCHE ${e.round} : ${c.name(e.emitter)} ÉMET${team}`);
        flick(regions?.left, 'fq-tune', 600);
        flick(regions?.right, 'fq-tune', 600);
        break;
      }
      default:
    }
  }
}

function reset() {
  cur = null; regions = null; canvas = null; builtRoot = null;
  cache.clear();
  draft = ''; localPos = null; dragging = false; localUntil = 0; lastSent = 0;
  clearTimeout(sendTimer); sendTimer = null; pendingPos = null;
  cancelAnimationFrame(raf); raf = 0;
  anim = { round: null, start: 0 };
  roleKey = null;
  needle = null;
  gauge = { vu: -1, knob: -1 };
  lastScore = null;
  lastTick = 0;
  timers.forEach(clearTimeout);
  timers = [];
}

export default { render, onEvents, reset, tile };
