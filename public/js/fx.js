/* PIXEL TABLE — effets : particules pixel (formes variées), pluies, ondes de choc, textes flottants,
   flash, secousse, vol d'un élément vers un autre. Canvas basse résolution agrandi sans lissage. */
import { pixelSize } from './scene.js';

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const BRIGHT = ['#b13e53', '#ef7d57', '#ffcd75', '#a7f070', '#38b764', '#41a6f6', '#73eff7', '#3b5dc9', '#5d275d'];

const fx = document.getElementById('fx');
const g = fx ? fx.getContext('2d') : null;
let PX = 3;
let W = 0;
let H = 0;
const parts = [];
const rings = [];

function resize() {
  if (!fx) return;
  PX = pixelSize();
  W = Math.ceil(innerWidth / PX);
  H = Math.ceil(innerHeight / PX);
  fx.width = W;
  fx.height = H;
}
addEventListener('resize', resize);
resize();

// ---------------------------------------------------------------------------
// Formes
// ---------------------------------------------------------------------------
const SHAPES = {
  px(p, x, y) { g.fillStyle = p.c; g.fillRect(x, y, p.s, p.s); },
  // étincelle : tête claire et traînée
  spark(p, x, y) {
    g.fillStyle = p.c;
    g.fillRect(x, y, 1, 1);
    g.fillRect(Math.round(x - p.vx * 0.6), Math.round(y - p.vy * 0.6), 1, 1);
    if (p.life > p.max * 0.5) { g.fillStyle = '#fff'; g.fillRect(x, y, 1, 1); }
  },
  // bulle : anneau avec un reflet
  bubble(p, x, y) {
    g.fillStyle = p.c;
    if (p.s <= 1) { g.fillRect(x, y, 1, 1); return; }
    g.fillRect(x, y - 1, 2, 1);
    g.fillRect(x, y + 2, 2, 1);
    g.fillRect(x - 1, y, 1, 2);
    g.fillRect(x + 2, y, 1, 2);
    g.fillStyle = '#fff';
    g.fillRect(x, y, 1, 1);
  },
  // pièce qui tourne
  coin(p, x, y) {
    const f = Math.floor(p.age / 4) % 4;
    const w = [3, 2, 1, 2][f];
    g.fillStyle = p.c2 || '#ef7d57';
    g.fillRect(x - Math.floor(w / 2), y - 1, w, 3);
    g.fillStyle = p.c;
    g.fillRect(x - Math.floor(w / 2), y - 1, Math.max(1, w - 1), 2);
  },
  // étoile qui scintille
  star(p, x, y) {
    g.fillStyle = p.c;
    g.fillRect(x, y, 1, 1);
    if (Math.floor(p.age / 5) % 2 === 0) {
      g.fillRect(x - 1, y, 3, 1);
      g.fillRect(x, y - 1, 1, 3);
    }
  },
  // fumée : grossit puis se dissout en damier
  smoke(p, x, y) {
    const k = 1 - p.life / p.max;
    const s = 1 + Math.floor(k * 3);
    g.fillStyle = p.c;
    for (let dy = 0; dy < s; dy++) {
      for (let dx = 0; dx < s; dx++) {
        if (k > 0.5 && (dx + dy + (p.age >> 2)) % 2) continue;
        g.fillRect(x + dx - (s >> 1), y + dy - (s >> 1), 1, 1);
      }
    }
  },
  // pétale / feuille / confetti allongé qui tournoie
  petal(p, x, y) {
    g.fillStyle = p.c;
    if (Math.floor(p.age / 6) % 2) g.fillRect(x, y, 2, 1);
    else g.fillRect(x, y, 1, 2);
  },
  snow(p, x, y) {
    g.fillStyle = p.c;
    g.fillRect(x, y, 1, 1);
    if (p.s > 1) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
  },
  // goutte : trait vertical
  drop(p, x, y) { g.fillStyle = p.c; g.fillRect(x, y, 1, 2 + p.s); },
  // petit sprite fourni (canvas)
  sprite(p, x, y) { g.drawImage(p.img, x - (p.img.width >> 1), y - (p.img.height >> 1)); },
};

// ---------------------------------------------------------------------------
// Explosions et pluies
// ---------------------------------------------------------------------------
// cx, cy en pixels CSS. shape : px | spark | bubble | coin | star | smoke | petal | snow | drop | sprite (avec img)
// angle / spread (radians) : cône d'émission ; par défaut dans toutes les directions avec un élan vers le haut
export function burst(cx, cy, {
  count = 40, colors = BRIGHT, speed = 3, gravity = 0.12, life = 60, size = 1, shape = 'px',
  angle = null, spread = Math.PI * 2, drag = 0.985, lift = 0.6, img = null, sway = 0,
} = {}) {
  if (!g) return;
  if (reduceMotion) count = Math.ceil(count / 4);
  const x = cx / PX;
  const y = cy / PX;
  for (let i = 0; i < count; i++) {
    const a = angle == null ? Math.random() * Math.PI * 2 : angle + (Math.random() - 0.5) * spread;
    const s = Math.random() * speed + 0.4;
    const L = life * (0.6 + Math.random() * 0.6);
    parts.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - (angle == null ? speed * lift : 0),
      g: gravity, drag, life: L, max: L, age: 0,
      c: colors[(Math.random() * colors.length) | 0],
      s: size + (Math.random() < 0.25 ? 1 : 0),
      shape: SHAPES[shape] ? shape : 'px', img,
      sway: sway ? Math.random() * 6 + 0.1 : 0,
    });
  }
  if (parts.length > 1400) parts.splice(0, parts.length - 1400);
}
export function burstOn(el, opts) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2, opts);
}

// Pluie plein écran. kind : confetti | bubbles | embers | snow | coins | petals | stars | rain | ash
const RAIN = {
  confetti: { shape: 'petal', colors: BRIGHT, from: 'top', vy: [0.4, 1.2], vx: 0.6, g: 0.01, sway: 1, n: 4 },
  bubbles: { shape: 'bubble', colors: ['#73eff7', '#41a6f6', '#f4f4f4'], from: 'bottom', vy: [-1.1, -0.4], vx: 0.2, g: -0.004, sway: 1, n: 2, size: 2 },
  embers: { shape: 'spark', colors: ['#ffcd75', '#ef7d57', '#b13e53'], from: 'bottom', vy: [-1.6, -0.6], vx: 0.5, g: -0.003, sway: 1, n: 3 },
  snow: { shape: 'snow', colors: ['#f4f4f4', '#c8e4f4'], from: 'top', vy: [0.3, 0.8], vx: 0.3, g: 0, sway: 1, n: 3 },
  coins: { shape: 'coin', colors: ['#ffcd75'], from: 'top', vy: [0.6, 1.4], vx: 0.3, g: 0.03, sway: 0, n: 2 },
  petals: { shape: 'petal', colors: ['#f4a0c0', '#ffcd75', '#f4f4f4'], from: 'top', vy: [0.3, 0.7], vx: 0.8, g: 0.004, sway: 1, n: 2 },
  stars: { shape: 'star', colors: ['#ffcd75', '#f4f4f4', '#73eff7'], from: 'top', vy: [0.3, 0.9], vx: 0.2, g: 0.004, sway: 0, n: 2 },
  rain: { shape: 'drop', colors: ['#41a6f6', '#73eff7'], from: 'top', vy: [3, 4.5], vx: 0.1, g: 0.02, sway: 0, n: 6 },
  ash: { shape: 'px', colors: ['#566c86', '#333c57', '#94b0c2'], from: 'top', vy: [0.2, 0.6], vx: 0.5, g: 0, sway: 1, n: 3 },
};
export function rain(kind = 'confetti', duration = 2200, { colors = null, density = 1 } = {}) {
  if (!g) return;
  const k = RAIN[kind] || RAIN.confetti;
  const cols = colors || k.colors;
  const end = performance.now() + duration;
  const spawn = () => {
    const n = reduceMotion ? 1 : Math.max(1, Math.round(k.n * density));
    for (let i = 0; i < n; i++) {
      parts.push({
        x: Math.random() * W,
        y: k.from === 'top' ? -2 : H + 2,
        vx: (Math.random() - 0.5) * k.vx * 2,
        vy: k.vy[0] + Math.random() * (k.vy[1] - k.vy[0]),
        g: k.g, drag: 1, life: 420, max: 420, age: 0,
        sway: k.sway ? Math.random() * 6 + 0.1 : 0,
        c: cols[(Math.random() * cols.length) | 0],
        s: (k.size || 1) + (Math.random() < 0.3 ? 1 : 0) - (k.size && Math.random() < 0.4 ? 1 : 0),
        shape: k.shape,
      });
    }
    if (performance.now() < end) requestAnimationFrame(spawn);
  };
  spawn();
}
export const confettiRain = (duration = 2200, colors = BRIGHT) => rain('confetti', duration, { colors });

// Onde de choc : anneau pixel qui s'élargit. x, y en pixels CSS
export function ring(x, y, { color = '#f4f4f4', r = 18, life = 22, width = 1 } = {}) {
  if (!g || reduceMotion) return;
  rings.push({ x: x / PX, y: y / PX, r, life, max: life, c: color, w: width });
}
export function ringOn(el, opts) {
  if (!el) return;
  const b = el.getBoundingClientRect();
  ring(b.left + b.width / 2, b.top + b.height / 2, opts);
}

let frame = 0;
let wasEmpty = true;
function loop() {
  frame++;
  if (g && (parts.length || rings.length || !wasEmpty)) {
    g.clearRect(0, 0, W, H);
    wasEmpty = !parts.length && !rings.length;
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.vy += p.g;
      p.vx *= p.drag;
      p.x += p.vx + (p.sway ? Math.sin((frame + p.sway * 10) * 0.08) * 0.3 : 0);
      p.y += p.vy;
      p.life--;
      p.age++;
      if (p.life <= 0 || p.y > H + 6 || p.y < -8) { parts.splice(i, 1); continue; }
      if (p.life < 15 && p.life % 4 < 2) continue; // clignote avant de disparaître
      SHAPES[p.shape](p, p.x | 0, p.y | 0);
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      const q = rings[i];
      q.life--;
      if (q.life <= 0) { rings.splice(i, 1); continue; }
      const k = 1 - q.life / q.max;
      const rad = Math.max(1, Math.round(q.r * (1 - (1 - k) * (1 - k))));
      g.fillStyle = q.c;
      // cercle en pointillés quand il s'éteint
      let x = rad;
      let y = 0;
      let err = 1 - rad;
      let n = 0;
      while (x >= y) {
        if (k < 0.6 || n % 2 === 0) {
          for (const [a, b] of [[x, y], [y, x], [-x, y], [-y, x], [x, -y], [y, -x], [-x, -y], [-y, -x]]) {
            g.fillRect((q.x + a) | 0, (q.y + b) | 0, q.w, q.w);
          }
        }
        n++;
        y++;
        if (err < 0) err += 2 * y + 1;
        else { x--; err += 2 * (y - x) + 1; }
      }
    }
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// ---------------------------------------------------------------------------
// Effets de page
// ---------------------------------------------------------------------------
export function shake(power = 2, duration = 300) {
  if (reduceMotion) return;
  const app = document.getElementById('app');
  if (!app) return;
  const end = performance.now() + duration;
  const step = () => {
    const left = end - performance.now();
    if (left <= 0) { app.style.transform = ''; return; }
    const p = Math.ceil(power * (left / duration));
    const dx = (Math.round(Math.random() * 2 - 1) * p) * 4;
    const dy = (Math.round(Math.random() * 2 - 1) * p) * 4;
    app.style.transform = `translate(${dx}px, ${dy}px)`;
    setTimeout(step, 40);
  };
  step();
}

let flashEl = null;
export function flash(color = '#f4f4f4', ms = 350) {
  if (reduceMotion) return;
  if (!flashEl) {
    flashEl = document.createElement('div');
    flashEl.className = 'flash';
    flashEl.setAttribute('aria-hidden', 'true');
    document.body.append(flashEl);
  }
  flashEl.style.background = color;
  flashEl.style.animationDuration = `${ms}ms`;
  flashEl.classList.remove('on');
  void flashEl.offsetWidth; // relance l'animation
  flashEl.classList.add('on');
}

const center = (t) => {
  if (!t) return null;
  if (t.getBoundingClientRect) {
    const r = t.getBoundingClientRect();
    if (!r.width && !r.height) return null;
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
  }
  return { x: t.x, y: t.y, w: t.w || 0, h: t.h || 0 };
};

// Texte qui s'envole (« +3 », « RATÉ »…). target : élément ou { x, y } en pixels CSS
export function floatText(target, text, { color = '#ffcd75', size = 14, rise = 46, ms = 1100 } = {}) {
  const c = center(target);
  if (!c) return;
  const el = document.createElement('div');
  el.className = 'fx-float';
  el.textContent = text;
  el.style.cssText = `left:${Math.round(c.x)}px;top:${Math.round(c.y)}px;color:${color};font-size:${size}px;--rise:${-rise}px;animation-duration:${ms}ms`;
  document.body.append(el);
  setTimeout(() => el.remove(), ms + 60);
}

// Fait voler une copie d'un élément (ou du HTML donné) de `from` vers `to` (éléments ou { x, y }).
export function fly(from, to, { html = null, ms = 420, scale = 1, onDone = null, className = '' } = {}) {
  const a = center(from);
  const b = center(to);
  if (!a || !b || reduceMotion) { onDone?.(); return; }
  let el;
  if (html != null) {
    el = document.createElement('div');
    el.innerHTML = html;
  } else if (from.cloneNode) {
    el = document.createElement('div');
    const copy = from.cloneNode(true);
    copy.style.margin = '0';
    el.append(copy);
  } else { onDone?.(); return; }
  el.className = `fx-fly ${className}`;
  el.style.left = `${a.x}px`;
  el.style.top = `${a.y}px`;
  document.body.append(el);
  const anim = el.animate([
    { transform: 'translate(-50%, -50%) scale(1)' },
    { transform: `translate(calc(-50% + ${(b.x - a.x) / 2}px), calc(-50% + ${(b.y - a.y) / 2 - 26}px)) scale(${(1 + scale) / 2})`, offset: 0.5 },
    { transform: `translate(calc(-50% + ${b.x - a.x}px), calc(-50% + ${b.y - a.y}px)) scale(${scale})` },
  ], { duration: ms, easing: 'steps(8, end)', fill: 'forwards' });
  anim.onfinish = () => { el.remove(); onDone?.(); };
}

export default { burst, burstOn, rain, confettiRain, ring, ringOn, shake, flash, floatText, fly, BRIGHT };
