/* PIXEL TABLE — briques communes : identité, sprites, sons, particules, toasts, API */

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
export function sprite(rows, colors, scale = 1) {
  const c = document.createElement('canvas');
  c.width = rows[0].length * scale;
  c.height = rows.length * scale;
  const g = c.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.' || !colors[ch]) return;
    g.fillStyle = colors[ch];
    g.fillRect(x * scale, y * scale, scale, scale);
  }));
  return c;
}
export const spriteUrl = (rows, colors) => sprite(rows, colors).toDataURL();

export const CROWN_URL = spriteUrl([
  '..y...y...y..',
  '.yoy.yoy.yoy.',
  '..y...y...y..',
  '.yy..yyy..yy.',
  '.yyyyyyyyyyy.',
  '.yyrryybbyyy.',
  '.yyrryybbyyy.',
  '.ooooooooooo.',
], { y: '#ffcd75', o: '#ef7d57', r: '#b13e53', b: '#41a6f6' });

export const HEART_URL = spriteUrl([
  '.rr.rr.',
  'rwrrrrr',
  'rrrrrrr',
  '.rrrrr.',
  '..rrr..',
  '...r...',
], { r: '#b13e53', w: '#f4f4f4' });

export const HEART_OFF_URL = spriteUrl([
  '.ss.ss.',
  's..s..s',
  's.....s',
  '.s...s.',
  '..s.s..',
  '...s...',
], { s: '#566c86' });

export const TROPHY_URL = spriteUrl([
  'yyyyyyy',
  'yyyyyyy',
  '.yyyyy.',
  '..yyy..',
  '...y...',
  '..ooo..',
], { y: '#ffcd75', o: '#ef7d57' });

// Haut-parleur (dans le vocal) et sa version coupée
export const SPEAKER_URL = spriteUrl([
  '...w..w..',
  '..ww...w.',
  'www..w..w',
  'www..w..w',
  'www..w..w',
  '..ww...w.',
  '...w..w..',
], { w: '#a7f070' });

export const SPEAKER_OFF_URL = spriteUrl([
  '...s.....',
  '..ss.r.r.',
  'sss...r..',
  'sss..r.r.',
  'sss......',
  '..ss.....',
  '...s.....',
], { s: '#94b0c2', r: '#b13e53' });

// Avatar 5x5 symétrique déterministe à partir de l'id joueur
const avatarCache = new Map();
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function avatar(seed) {
  if (avatarCache.has(seed)) return avatarCache.get(seed);
  let h = hashStr(seed);
  const next = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; h >>>= 0; return h; };
  const fg = BRIGHT[next() % BRIGHT.length];
  const bg = PAL[[0, 8, 15, 1, 7][next() % 5]];
  const eye = next() % 2 ? '#f4f4f4' : '#1a1c2c';
  const rows = [];
  for (let y = 0; y < 5; y++) {
    let left = '';
    for (let x = 0; x < 3; x++) left += next() % 100 < 55 ? 'f' : '.';
    rows.push(left + left[1] + left[0]);
  }
  const r1 = rows[1].split(''); r1[1] = 'e'; r1[3] = 'e'; rows[1] = r1.join('');
  const framed = ['.......', ...rows.map((r) => '.' + r + '.'), '.......'];
  const url = spriteUrl(framed.map((r) => r.replace(/\./g, 'b')), { f: fg, b: bg, e: eye });
  avatarCache.set(seed, url);
  return url;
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
  function noise(dur = 0.15, vol = 0.08, delay = 0) {
    if (muted || !ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime + delay;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let v = 0;
    for (let i = 0; i < len; i++) { if (i % 6 === 0) v = Math.random() * 2 - 1; d[i] = v * (1 - i / len); }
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
  };
})();

// ---------------------------------------------------------------------------
// Fond étoilé + particules (canvas basse résolution, agrandi sans lissage)
// ---------------------------------------------------------------------------
const PX = 4;
const bg = $('#bg');
const fx = $('#fx');
const bgc = bg.getContext('2d');
const fxc = fx.getContext('2d');
let W = 0, H = 0;
let stars = [];
const particles = [];

function resize() {
  W = Math.ceil(innerWidth / PX);
  H = Math.ceil(innerHeight / PX);
  bg.width = fx.width = W;
  bg.height = fx.height = H;
  stars = Array.from({ length: Math.floor((W * H) / 260) }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    z: Math.random() < 0.15 ? 2 : 1,
    t: Math.random() * Math.PI * 2,
    c: Math.random() < 0.1 ? '#73eff7' : Math.random() < 0.1 ? '#ffcd75' : '#94b0c2',
  }));
}
addEventListener('resize', resize);
resize();

export function burst(cx, cy, { count = 40, colors = BRIGHT, speed = 3, gravity = 0.12, life = 60, size = 1 } = {}) {
  if (reduceMotion) count = Math.ceil(count / 4);
  const x = cx / PX, y = cy / PX;
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = Math.random() * speed + 0.4;
    particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - speed * 0.6,
      g: gravity,
      life: life * (0.6 + Math.random() * 0.6),
      c: colors[(Math.random() * colors.length) | 0],
      s: size + (Math.random() < 0.25 ? 1 : 0),
    });
  }
}
export function burstOn(el, opts) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2, opts);
}
export function confettiRain(duration = 2200, colors = BRIGHT) {
  const end = performance.now() + duration;
  const spawn = () => {
    for (let i = 0; i < (reduceMotion ? 1 : 4); i++) {
      particles.push({
        x: Math.random() * W, y: -2,
        vx: (Math.random() - 0.5) * 0.6, vy: Math.random() * 0.8 + 0.4,
        g: 0.01, life: 400, sway: Math.random() * 6,
        c: colors[(Math.random() * colors.length) | 0], s: Math.random() < 0.3 ? 2 : 1,
      });
    }
    if (performance.now() < end) requestAnimationFrame(spawn);
  };
  spawn();
}

let frame = 0;
function loop() {
  frame++;
  bgc.fillStyle = '#1a1c2c';
  bgc.fillRect(0, 0, W, H);
  for (const s of stars) {
    s.y += s.z === 2 ? 0.06 : 0.025;
    if (s.y > H) { s.y = 0; s.x = Math.random() * W; }
    const tw = Math.sin(s.t + frame * 0.03);
    if (tw < -0.6) continue;
    bgc.fillStyle = s.c;
    bgc.fillRect(s.x | 0, s.y | 0, 1, 1);
  }
  fxc.clearRect(0, 0, W, H);
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.vy += p.g;
    p.vx *= 0.985;
    p.x += p.vx + (p.sway ? Math.sin((frame + p.sway * 10) * 0.08) * 0.3 : 0);
    p.y += p.vy;
    p.life--;
    if (p.life <= 0 || p.y > H + 4) { particles.splice(i, 1); continue; }
    if (p.life < 15 && p.life % 4 < 2) continue;
    fxc.fillStyle = p.c;
    fxc.fillRect(p.x | 0, p.y | 0, p.s, p.s);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

export function shake(power = 2, duration = 300) {
  if (reduceMotion) return;
  const app = $('#app');
  const end = performance.now() + duration;
  const step = () => {
    const left = end - performance.now();
    if (left <= 0) { app.style.transform = ''; return; }
    const p = Math.ceil(power * (left / duration));
    const dx = (Math.round(Math.random() * 2 - 1) * p) * PX;
    const dy = (Math.round(Math.random() * 2 - 1) * p) * PX;
    app.style.transform = `translate(${dx}px, ${dy}px)`;
    setTimeout(step, 40);
  };
  step();
}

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
