/* PIXEL TABLE — briques communes : identité, sprites, avatars, sons, toasts, API.
   Les décors sont dans scene.js, les effets dans fx.js, les thèmes dans theme.js, le dessin pixel dans pix.js. */
import { mk, spr, outline, rng as seeded, rect, px } from './pix.js';
import { currentTheme } from './theme.js';

export { burst, burstOn, confettiRain, shake, rain, ring, ringOn, flash, floatText, fly } from './fx.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const PAL = ['#1a1c2c', '#5d275d', '#b13e53', '#ef7d57', '#ffcd75', '#a7f070', '#38b764', '#257179',
  '#29366f', '#3b5dc9', '#41a6f6', '#73eff7', '#f4f4f4', '#94b0c2', '#566c86', '#333c57'];
export const BRIGHT = ['#b13e53', '#ef7d57', '#ffcd75', '#a7f070', '#38b764', '#41a6f6', '#73eff7', '#3b5dc9', '#5d275d'];
export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const upper = (s) => String(s).toLocaleUpperCase('fr-FR');
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------------------------------------------------------------------------
// Identité locale (clé secrète -> le serveur en dérive un id public)
// ---------------------------------------------------------------------------
export const store = {
  get(k, d = null) { try { return localStorage.getItem('pixeltable.' + k) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('pixeltable.' + k, v); } catch { /* mode privé */ } },
};
function randomHex(bytes) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, '0')).join('');
}
export const me = { key: store.get('key'), name: store.get('name', ''), pid: null };
if (!me.key) { me.key = randomHex(16); store.set('key', me.key); }

// ---------------------------------------------------------------------------
// Sprites pixel art (définis en chaînes, rendus sur canvas)
// ---------------------------------------------------------------------------
export const sprite = spr;
export const spriteUrl = (rows, colors) => spr(rows, colors).toDataURL();
const inked = (rows, colors, ink = '#10121f') => outline(spr(rows, colors), ink).toDataURL();

export const CROWN_URL = inked([
  '..y....y....y..',
  '.yly..yly..yly.',
  '.yoy..yoy..yoy.',
  '.yyy.yyyyy.yyy.',
  '.yyyyyyyyyyyyy.',
  '.ylyyyyyyyyyyo.',
  '.yyrryybbyyggo.',
  '.yyrdyybnyygeo.',
  '.ooooooooooooo.',
  '.ddddddddddddd.',
], { y: '#ffcd75', l: '#fff3d4', o: '#ef7d57', d: '#b13e53', r: '#b13e53', b: '#41a6f6', n: '#29366f', g: '#a7f070', e: '#38b764' });

export const HEART_URL = inked([
  '.rr...rr.',
  'rllr.rrrr',
  'rlrrrrrrd',
  'rrrrrrrrd',
  '.rrrrrrd.',
  '..rrrrd..',
  '...rrd...',
  '....d....',
], { r: '#e0475c', l: '#ffb4a0', d: '#8f2a46' });

export const HEART_OFF_URL = inked([
  '.ss...ss.',
  's..s.s..s',
  's...s...s',
  's.......s',
  '.s.....s.',
  '..s...s..',
  '...s.s...',
  '....s....',
], { s: '#566c86' }, '#1a1c2c');

export const TROPHY_URL = inked([
  '..yyyyyyy..',
  '.oyyyyyyyo.',
  'o.ylyyyyy.o',
  'o.ylyyyyy.o',
  '.oyyyyyyyo.',
  '...yyyyy...',
  '....yyy....',
  '.....y.....',
  '....ooo....',
  '...ooooo...',
  '..ddddddd..',
], { y: '#ffcd75', l: '#fff3d4', o: '#ef7d57', d: '#b13e53' });

// Haut-parleur (dans le vocal) et sa version coupée
export const SPEAKER_URL = inked([
  '....g...l..',
  '...gg....l.',
  'gggwg.l...l',
  'gwggg..l..l',
  'ggggg..l..l',
  'ggggg.l...l',
  '...gg....l.',
  '....g...l..',
], { g: '#a7f070', w: '#f4f4f4', l: '#38b764' });

export const SPEAKER_OFF_URL = inked([
  '....s......',
  '...ss.r...r',
  'sssws..r.r.',
  'swsss...r..',
  'sssss..r.r.',
  'sssss.r...r',
  '...ss......',
  '....s......',
], { s: '#94b0c2', w: '#f4f4f4', r: '#e0475c' });

// ---------------------------------------------------------------------------
// Avatars : un petit personnage 16×16 tiré de l'id du joueur, costumé selon le thème du jeu
// ---------------------------------------------------------------------------
const SKINS = ['#f6d3b3', '#eab88f', '#d39a6a', '#a8704a', '#7d4e30', '#5a3520'];
const HAIRS = ['#1a1c2c', '#3a2a22', '#6a4a2a', '#c98a2b', '#ffcd75', '#b13e53', '#94b0c2', '#f4f4f4', '#41a6f6', '#a7f070', '#ef7d57', '#5d275d'];
const BACKS = ['#3b5dc9', '#257179', '#5d275d', '#b13e53', '#38b764', '#566c86', '#c7622f', '#29366f', '#7b3fa0', '#1f7a8c'];
const darker = (c, k = 0.22) => {
  const n = parseInt(c.slice(1), 16);
  const f = (v) => Math.max(0, Math.round(v * (1 - k))).toString(16).padStart(2, '0');
  return `#${f(n >> 16)}${f((n >> 8) & 255)}${f(n & 255)}`;
};
const lighter = (c, k = 0.25) => {
  const n = parseInt(c.slice(1), 16);
  const f = (v) => Math.min(255, Math.round(v + (255 - v) * k)).toString(16).padStart(2, '0');
  return `#${f(n >> 16)}${f((n >> 8) & 255)}${f(n & 255)}`;
};

// costumes par thème : dessinés par-dessus la tête (g, r, c) ; c = { hair, skin, shirt }
const COSTUMES = {
  tarot(g, r) { // bandeau tissé et collier de perles
    const cols = ['#ef7d57', '#ffcd75', '#257179'];
    for (let x = 4; x <= 11; x++) px(g, x, 4, cols[(x + r.int(0, 2)) % 3]);
    for (let x = 5; x <= 10; x++) px(g, x, 13, cols[x % 3]);
  },
  huit(g, r) { // casquette de routier, lunettes noires parfois
    const cap = r.pick(['#b13e53', '#3b5dc9', '#257179']);
    rect(g, 4, 2, 8, 3, cap);
    rect(g, 6, 2, 4, 2, '#f4f4f4');
    rect(g, 4, 5, 10, 1, darker(cap, 0.35));
    if (r.chance(0.4)) { rect(g, 5, 8, 6, 1, '#10121f'); px(g, 5, 8, '#566c86'); }
  },
  yams(g, r) { // haut-de-forme ou visière de croupier, nœud papillon
    if (r.chance(0.5)) {
      rect(g, 5, 0, 6, 4, '#10121f');
      rect(g, 5, 3, 6, 1, '#b13e53');
      rect(g, 3, 4, 10, 1, '#10121f');
    } else {
      rect(g, 3, 4, 10, 2, '#38b764');
      rect(g, 3, 4, 10, 1, '#a7f070');
    }
    px(g, 6, 12, '#b13e53'); px(g, 9, 12, '#b13e53'); rect(g, 7, 12, 2, 1, '#ffcd75');
  },
  minimax(g, r) { // bonnet à pompon, écharpe
    const c = r.pick(['#41a6f6', '#b13e53', '#38b764', '#7b3fa0']);
    rect(g, 4, 2, 8, 3, c);
    rect(g, 5, 1, 6, 1, c);
    rect(g, 4, 5, 8, 1, '#f4f4f4');
    rect(g, 7, 0, 2, 1, '#f4f4f4');
    for (let x = 4; x <= 11; x++) px(g, x, 12, x % 2 ? '#f4f4f4' : c);
  },
  surchauffe(g) { // casque d'astronaute
    rect(g, 4, 2, 8, 3, '#f4f4f4');
    rect(g, 5, 1, 6, 1, '#f4f4f4');
    rect(g, 3, 4, 1, 8, '#f4f4f4');
    rect(g, 12, 4, 1, 8, '#94b0c2');
    rect(g, 4, 12, 8, 1, '#94b0c2');
    px(g, 5, 5, '#73eff7'); px(g, 6, 5, '#73eff7'); px(g, 5, 6, '#73eff7');
    px(g, 12, 2, '#b13e53'); px(g, 12, 1, '#94b0c2');
  },
  oracles(g, r) { // chapeau de mage
    const c = r.pick(['#5d275d', '#29366f', '#7b3fa0']);
    px(g, 8, 0, c);
    rect(g, 7, 1, 2, 1, c);
    rect(g, 6, 2, 4, 1, c);
    rect(g, 5, 3, 6, 1, c);
    rect(g, 2, 4, 12, 1, darker(c, 0.3));
    px(g, 8, 2, '#ffcd75');
    px(g, 6, 3, '#73eff7');
  },
  menteurs(g, r) { // bonnet andin à rabats
    const cols = ['#b13e53', '#ffcd75', '#257179', '#f4f4f4'];
    rect(g, 4, 2, 8, 3, '#b13e53');
    rect(g, 5, 1, 6, 1, '#b13e53');
    for (let x = 4; x <= 11; x++) px(g, x, 3, cols[(x + r.int(0, 3)) % 4]);
    rect(g, 3, 5, 1, 5, '#b13e53'); rect(g, 12, 5, 1, 5, '#b13e53');
    px(g, 3, 10, '#ffcd75'); px(g, 12, 10, '#ffcd75');
    px(g, 8, 0, '#ffcd75');
  },
  frequence(g, r) { // casque audio et micro
    const c = r.pick(['#ef7d57', '#a7f070', '#73eff7']);
    rect(g, 5, 2, 6, 1, '#333c57');
    px(g, 4, 3, '#333c57'); px(g, 11, 3, '#333c57');
    rect(g, 2, 6, 2, 4, c); rect(g, 12, 6, 2, 4, c);
    px(g, 2, 6, '#f4f4f4');
    rect(g, 3, 11, 3, 1, '#333c57'); px(g, 6, 11, '#10121f');
  },
  abysses(g) { // masque de plongée et tuba
    rect(g, 4, 7, 8, 3, '#ffcd75');
    rect(g, 5, 8, 6, 1, '#73eff7');
    px(g, 6, 8, '#10121f'); px(g, 9, 8, '#10121f');
    px(g, 5, 8, '#f4f4f4');
    rect(g, 13, 3, 1, 7, '#ef7d57');
    px(g, 12, 9, '#ef7d57');
    px(g, 13, 2, '#f4f4f4');
  },
  complot(g, r) { // couronne ou toque à plume, fraise
    if (r.chance(0.5)) {
      rect(g, 4, 3, 8, 2, '#ffcd75');
      px(g, 4, 2, '#ffcd75'); px(g, 6, 2, '#ffcd75'); rect(g, 7, 1, 2, 2, '#ffcd75'); px(g, 9, 2, '#ffcd75'); px(g, 11, 2, '#ffcd75');
      px(g, 7, 3, '#b13e53'); px(g, 10, 3, '#41a6f6'); px(g, 5, 3, '#38b764');
      rect(g, 4, 4, 8, 1, '#ef7d57');
    } else {
      rect(g, 4, 2, 8, 2, '#5d275d');
      rect(g, 3, 4, 10, 1, '#3a1a3a');
      px(g, 11, 1, '#f4f4f4'); px(g, 12, 0, '#f4f4f4'); px(g, 12, 1, '#94b0c2');
    }
    for (let x = 3; x <= 12; x++) px(g, x, 12 + (x % 2), '#f4f4f4');
  },
  mutinerie(g, r) { // bandana ou tricorne, cache-œil parfois
    if (r.chance(0.5)) {
      rect(g, 4, 3, 8, 2, '#b13e53');
      px(g, 6, 3, '#f4f4f4'); px(g, 9, 4, '#f4f4f4'); px(g, 5, 4, '#f4f4f4');
      px(g, 12, 4, '#b13e53'); px(g, 13, 5, '#b13e53'); px(g, 12, 6, '#8f2a46');
    } else {
      rect(g, 6, 1, 4, 1, '#10121f');
      rect(g, 4, 2, 8, 1, '#10121f');
      rect(g, 2, 3, 12, 2, '#10121f');
      rect(g, 3, 4, 10, 1, '#ffcd75');
      rect(g, 7, 2, 2, 1, '#f4f4f4');
    }
    if (r.chance(0.35)) { rect(g, 5, 7, 2, 2, '#10121f'); rect(g, 4, 6, 8, 1, '#10121f'); }
  },
  neon(g, r) { // visière lumineuse
    const c = r.pick(['#ff4fa0', '#4fc8ff', '#4fff8a', '#ffe14f']);
    rect(g, 4, 7, 8, 2, '#10121f');
    rect(g, 4, 8, 8, 1, c);
    px(g, 5, 7, '#f4f4f4');
    px(g, 3, 8, c); px(g, 12, 8, c);
  },
  piment(g, r) { // foulard noué de marchand et tablier
    const c = r.pick(['#d83a2a', '#ef7d57', '#38b764']);
    rect(g, 4, 3, 8, 2, c);
    rect(g, 5, 2, 6, 1, c);
    px(g, 6, 3, '#f4f4f4'); px(g, 9, 4, '#f4f4f4'); px(g, 11, 3, '#f4f4f4');
    px(g, 12, 4, c); px(g, 13, 5, darker(c, 0.3)); px(g, 12, 6, darker(c, 0.3));
    rect(g, 5, 13, 6, 3, '#f4e8d0');
    px(g, 5, 12, '#f4e8d0'); px(g, 10, 12, '#f4e8d0');
  },
  palette(g, r) { // béret et tache de peinture
    const c = r.pick(['#10121f', '#b13e53', '#29366f']);
    rect(g, 4, 2, 9, 2, c);
    rect(g, 5, 1, 7, 1, c);
    rect(g, 3, 3, 3, 1, c);
    px(g, 8, 0, c);
    px(g, 10, 9, r.pick(['#41a6f6', '#ffcd75', '#38b764', '#b13e53']));
    px(g, 10, 10, r.pick(['#41a6f6', '#ffcd75', '#38b764', '#b13e53']));
  },
};

const avatarCache = new Map();
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function drawAvatar(seed, theme) {
  const r = seeded(hashStr(String(seed)));
  const skin = r.pick(SKINS);
  const skinD = darker(skin);
  const hair = r.pick(HAIRS);
  const hairL = lighter(hair, 0.3);
  const shirt = r.pick(BRIGHT);
  const back = r.pick(BACKS.filter((b) => b !== shirt));
  const style = r.int(0, 7);
  const eyes = r.int(0, 3);
  const mouth = r.int(0, 3);
  const beard = r.chance(0.14);
  const blush = r.chance(0.5);
  const [c, g] = mk(16, 16);

  // buste
  rect(g, 6, 12, 4, 1, skinD);
  rect(g, 3, 13, 10, 1, shirt);
  rect(g, 2, 14, 12, 2, shirt);
  rect(g, 2, 15, 12, 1, darker(shirt));
  px(g, 7, 13, skinD); px(g, 8, 13, skinD);
  // tête
  rect(g, 4, 5, 8, 6, skin);
  rect(g, 5, 4, 6, 1, skin);
  rect(g, 5, 11, 6, 1, skin);
  rect(g, 11, 5, 1, 6, skinD);
  rect(g, 6, 11, 5, 1, skinD);
  px(g, 3, 8, skin); px(g, 12, 8, skinD);
  // cheveux
  const H = (x, y, w = 1, h = 1) => rect(g, x, y, w, h, hair);
  if (style === 1) { H(5, 3, 6); H(4, 4, 8); H(4, 5); H(11, 5); }
  if (style === 2) { H(5, 3, 6); H(4, 4, 8); H(3, 5, 2, 7); H(11, 5, 2, 7); }
  if (style === 3) { H(5, 2); H(7, 2); H(9, 2); H(4, 3, 8); H(4, 4, 8); }
  if (style === 4) { H(4, 1, 8); H(3, 2, 10, 3); H(3, 5, 1, 3); H(12, 5, 1, 3); H(4, 5); H(11, 5); }
  if (style === 5) { H(7, 1, 2, 2); H(5, 3, 6); H(4, 4, 8); H(4, 5); H(11, 5); }
  if (style === 6) { H(7, 1, 2, 4); H(6, 3, 4); H(5, 4, 6); }
  if (style === 7) { H(5, 3, 6); H(4, 4, 8); H(4, 5, 5); H(3, 5, 1, 5); H(12, 5, 1, 5); H(11, 5); }
  if (style !== 0) { px(g, 6, style === 4 ? 2 : 3, hairL); px(g, 7, style === 4 ? 2 : 3, hairL); }
  // visage
  const ink = '#1a1c2c';
  if (eyes === 0) { px(g, 6, 8, ink); px(g, 9, 8, ink); }
  if (eyes === 1) { rect(g, 6, 7, 1, 2, ink); rect(g, 9, 7, 1, 2, ink); }
  if (eyes === 2) { px(g, 6, 8, ink); px(g, 9, 8, ink); px(g, 5, 8, '#f4f4f4'); px(g, 8, 8, '#f4f4f4'); }
  if (eyes === 3) { // lunettes
    rect(g, 5, 7, 3, 3, ink); rect(g, 8, 7, 3, 3, ink);
    px(g, 6, 8, '#c8e4f4'); px(g, 9, 8, '#c8e4f4');
  }
  if (eyes !== 3 && r.chance(0.5)) { px(g, 6, 6, darker(skin, 0.4)); px(g, 9, 6, darker(skin, 0.4)); }
  if (blush && eyes !== 3) { px(g, 5, 9, '#ef9a8a'); px(g, 10, 9, '#ef9a8a'); }
  const lip = '#8f2a46';
  if (mouth === 0) rect(g, 7, 10, 2, 1, lip);
  if (mouth === 1) { rect(g, 7, 10, 2, 1, lip); px(g, 6, 9, lip); px(g, 9, 9, lip); }
  if (mouth === 2) { rect(g, 7, 10, 2, 1, '#f4f4f4'); px(g, 6, 10, lip); px(g, 9, 10, lip); }
  if (mouth === 3) px(g, 8, 10, lip);
  if (beard) { rect(g, 5, 10, 6, 2, hair); rect(g, 7, 10, 2, 1, lip); px(g, 4, 9, hair); px(g, 11, 9, hair); }
  // costume du thème
  COSTUMES[theme]?.(g, seeded(hashStr(String(seed)) ^ 0x51ed), { hair, skin, shirt });

  // fond + contour
  const [out, o] = mk(16, 16);
  rect(o, 0, 0, 16, 16, back);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if ((x + y) % 2 === 0 && x + y > 19) px(o, x, y, darker(back, 0.18));
  rect(o, 0, 0, 16, 1, lighter(back, 0.22));
  rect(o, 0, 0, 1, 16, lighter(back, 0.22));
  o.drawImage(outline(c, '#10121f'), -1, -1);
  return out;
}
export function avatar(seed, theme = currentTheme()) {
  const key = `${theme}:${seed}`;
  if (!avatarCache.has(key)) avatarCache.set(key, drawAvatar(seed, theme).toDataURL());
  return avatarCache.get(key);
}

// ---------------------------------------------------------------------------
// Sons 8-bit (WebAudio, générés à la volée)
// ---------------------------------------------------------------------------
export const sfx = (() => {
  let ctx = null;
  let muted = store.get('muted') === '1';
  const unlock = () => {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
  };
  ['pointerdown', 'keydown'].forEach((e) => addEventListener(e, unlock, { passive: true }));

  function tone(freq, dur = 0.1, { type = 'square', vol = 0.06, slide = null, delay = 0 } = {}) {
    if (muted || !ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  function noise(dur = 0.15, vol = 0.08, delay = 0, hold = 6) {
    if (muted || !ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime + delay;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let v = 0;
    for (let i = 0; i < len; i++) { if (i % hold === 0) v = Math.random() * 2 - 1; d[i] = v * (1 - i / len); }
    const s = ctx.createBufferSource();
    const g = ctx.createGain();
    g.gain.value = vol;
    s.buffer = buf;
    s.connect(g).connect(ctx.destination);
    s.start(t);
  }
  const seq = (notes, step = 0.08, opts = {}) => notes.forEach((f, i) => f && tone(f, step * 1.4, { ...opts, delay: i * step }));
  const N = { C4: 262, E4: 330, G4: 392, A4: 440, C5: 523, D5: 587, E5: 659, F5: 698, G5: 784, A5: 880, B5: 988, C6: 1047, E6: 1319, G6: 1568 };

  return {
    unlock,
    get muted() { return muted; },
    toggle() { muted = !muted; store.set('muted', muted ? '1' : '0'); return muted; },
    click() { tone(880, 0.05, { vol: 0.04 }); tone(1320, 0.05, { vol: 0.03, delay: 0.04 }); },
    card() { noise(0.05, 0.07); tone(600, 0.04, { vol: 0.025, delay: 0.02 }); },
    draw(n = 1) { for (let i = 0; i < Math.min(n, 6); i++) { noise(0.04, 0.05, i * 0.08); tone(420 - i * 30, 0.04, { vol: 0.02, delay: i * 0.08 }); } },
    dice() { for (let i = 0; i < 6; i++) { noise(0.03, 0.06, i * 0.05); tone(300 + Math.random() * 600, 0.03, { vol: 0.025, delay: i * 0.05 }); } },
    turn() { seq([N.E5, N.A5], 0.07, { vol: 0.04 }); },
    trick() { seq([N.C5, N.E5, N.G5], 0.06, { vol: 0.045 }); },
    good() { seq([N.G4, N.C5, N.E5, N.G5], 0.07, { vol: 0.05 }); },
    bad() {
      tone(330, 0.2, { type: 'sawtooth', vol: 0.045, slide: 165 });
      tone(220, 0.35, { type: 'sawtooth', vol: 0.05, slide: 70, delay: 0.2 });
    },
    alert() { seq([N.A5, N.E5, N.A5, N.E5], 0.06, { vol: 0.05 }); },
    win() {
      seq([N.C5, N.E5, N.G5, N.C6, N.E6, N.G6, N.C6, N.G6], 0.07, { vol: 0.06 });
      seq([N.C4, null, N.G4, null, N.C5], 0.14, { type: 'triangle', vol: 0.1 });
    },
    join() { seq([N.C5, N.G5], 0.06, { vol: 0.035 }); },
    leave() { seq([N.G5, N.C5], 0.06, { vol: 0.03 }); },
    coin() { tone(N.B5, 0.08, { vol: 0.05 }); tone(N.E6, 0.35, { vol: 0.05, delay: 0.08 }); },
    error() { tone(160, 0.18, { type: 'square', vol: 0.05 }); },
    // --- sons d'ambiance supplémentaires, à la disposition des jeux ---
    flip() { noise(0.03, 0.06); tone(1100, 0.03, { vol: 0.02, delay: 0.02 }); },
    whoosh() { noise(0.22, 0.05, 0, 14); tone(240, 0.2, { type: 'triangle', vol: 0.03, slide: 720 }); },
    pop() { tone(420, 0.07, { type: 'sine', vol: 0.07, slide: 900 }); },
    splash() { noise(0.25, 0.06, 0, 10); tone(520, 0.2, { type: 'sine', vol: 0.05, slide: 140 }); },
    zap() { tone(1400, 0.16, { type: 'sawtooth', vol: 0.04, slide: 120 }); noise(0.08, 0.03); },
    chime() { seq([N.E6, N.G6, N.C6, N.G6], 0.09, { type: 'triangle', vol: 0.06 }); },
    thud() { tone(120, 0.16, { type: 'sine', vol: 0.12, slide: 50 }); noise(0.06, 0.05, 0, 20); },
    tick() { tone(1500, 0.02, { vol: 0.03 }); },
    boom() { noise(0.5, 0.12, 0, 24); tone(90, 0.5, { type: 'sawtooth', vol: 0.08, slide: 30 }); },
    sparkle() { seq([N.C6, N.E6, N.G6, N.E6, N.G6], 0.05, { type: 'triangle', vol: 0.04 }); },
  };
})();

// ---------------------------------------------------------------------------
// UI utilitaires
// ---------------------------------------------------------------------------
export function toast(text, ms = 2200) {
  const box = $('#toasts');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  box.append(el);
  while (box.children.length > 4) box.firstChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, ms);
}

export async function api(path, body) {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'erreur'), { status: res.status });
  return data;
}
