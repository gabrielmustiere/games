/* SONS — bois, papier, laiton. Tout est synthétisé : du bruit filtré pour les matières, des cordes pincées pour les
   annonces. Aucun fichier. */
const KEY = 'pixeltable.muted';
let ctx = null; let out = null;
let muted = (() => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } })();

function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    out = ctx.createDynamicsCompressor(); out.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume().then(changed); else changed();
}
const watchers = new Set(); const changed = () => { for (const fn of watchers) fn(); };
for (const e of ['pointerdown', 'keydown']) addEventListener(e, unlock, { passive: true });
const ready = () => !muted && ctx?.state === 'running';

/** Bruit filtré : papier (aigu, bref), feutre, bois (grave) */
function brush(dur, { vol = 0.12, freq = 2500, q = 0.8, to = null, delay = 0, type = 'bandpass' } = {}) {
  if (!ready()) return;
  const t = ctx.currentTime + delay; const n = Math.ceil(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate); const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ctx.createBufferSource(); s.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ctx.createGain(); g.gain.value = vol;
  s.connect(f).connect(g).connect(out); s.start(t);
}
/** Note pincée, douce */
function pluck(freq, { dur = 0.5, vol = 0.07, delay = 0, type = 'triangle', slide = null } = {}) {
  if (!ready()) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(freq * 6, t); f.frequency.exponentialRampToValueAtTime(freq * 1.5, t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
}
const tune = (notes, step, o = {}) => notes.forEach((f, i) => f && pluck(f, { ...o, delay: i * step }));
const knock = (delay = 0, vol = 0.2, f = 170) => { brush(0.05, { vol, freq: f * 4, q: 1.2, delay }); pluck(f, { dur: 0.09, vol: vol * 0.7, type: 'sine', slide: f * 0.6, delay }); };
const [C4, E4, G4, C5, D5, E5, G5, A5, C6, E6] = [262, 330, 392, 523, 587, 659, 784, 880, 1047, 1319];

export const sfx = {
  unlock,
  get muted() { return muted; },
  toggle() { muted = !muted; try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch { /* mode privé */ } changed(); return muted; },
  /** Pour le fond sonore : le contexte une fois débloqué par un geste, et les changements de réglage */
  audio: () => (ctx?.state === 'running' ? { ctx, out } : null), onChange(fn) { watchers.add(fn); },
  crackle: (freq, vol) => brush(0.03, { vol, freq, q: 2 }),
  click: () => knock(0, 0.12, 260),
  hover: () => brush(0.03, { vol: 0.03, freq: 3200 }),
  card: () => { brush(0.09, { vol: 0.16, freq: 3800, to: 1400 }); knock(0.05, 0.07, 200); },
  draw: (n = 1) => { for (let i = 0; i < Math.min(n, 12); i++) brush(0.07, { vol: 0.12, freq: 4200, to: 1800, delay: i * 0.09 }); },
  flip: () => brush(0.06, { vol: 0.14, freq: 5200, to: 2400 }),
  dice: () => { for (const [d, v] of [[0.25, 0.2], [0.48, 0.15], [0.62, 0.1], [0.7, 0.06]]) { knock(d, v, 240); knock(d + 0.03, v * 0.7, 320); } },
  token: (n = 1) => { for (let i = 0; i < Math.min(n, 6); i++) pluck(1900 + (i % 3) * 180, { dur: 0.12, vol: 0.04, delay: 0.18 + i * 0.07 }); },
  turn: () => tune([E5, A5], 0.11, { vol: 0.06 }),
  trick: () => tune([C5, E5, G5], 0.08, { vol: 0.06 }),
  good: () => tune([G4, C5, E5, G5], 0.09, { vol: 0.07 }),
  bad: () => tune([E4, D5 / 2, C4 * 0.94], 0.16, { vol: 0.09, dur: 0.6 }),
  alert: () => tune([A5, E5, A5], 0.1, { vol: 0.06 }),
  win: () => { tune([C5, E5, G5, C6, G5, C6, E6], 0.11, { vol: 0.08, dur: 0.9 }); tune([C4, null, G4, null, C5], 0.22, { vol: 0.08, dur: 1.2 }); },
  join: () => { knock(0, 0.14, 150); tune([C5, G5], 0.09, { vol: 0.05 }); },
  leave: () => tune([G5, C5], 0.09, { vol: 0.04 }),
  coin: () => { pluck(2100, { dur: 0.35, vol: 0.05 }); pluck(2800, { dur: 0.5, vol: 0.04, delay: 0.06 }); },
  error: () => { knock(0, 0.2, 110); knock(0.1, 0.16, 100); },
  whoosh: () => brush(0.55, { vol: 0.1, freq: 300, to: 1600, q: 0.6 }),
  thud: () => knock(0, 0.3, 80),
  tick: () => brush(0.02, { vol: 0.08, freq: 3000 }),
  boom: () => { brush(0.8, { vol: 0.3, freq: 400, to: 60, type: 'lowpass' }); pluck(70, { dur: 0.8, vol: 0.2, type: 'sine', slide: 34 }); },
  chime: () => tune([E6, C6, E6], 0.12, { vol: 0.04, dur: 0.8 }),
};
