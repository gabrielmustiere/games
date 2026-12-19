/* AMBIANCE — un fond sonore discret, coupé par défaut : le feu dans la salle, la mer, la pluie ou la friture selon le jeu.
   Tout est synthétisé : un souffle filtré en boucle, et de petits bruits posés au hasard dessus. */
import { sfx } from './sfx.js';
import { store } from './core.js';

// freq : couleur du souffle ; vol : niveau ; sway : respiration lente (secondes) ; pop : petits bruits, intervalle moyen (ms)
const BEDS = { foyer: { freq: 240, vol: 0.05, sway: 9, pop: 900, spark: 2600 }, mer: { freq: 520, vol: 0.06, sway: 7 }, pluie: { freq: 2400, vol: 0.012, sway: 13, pop: 260, spark: 5200 }, radio: { freq: 1500, vol: 0.008, sway: 4, pop: 1700, spark: 3400 } };
const PLACE = { mutinerie: 'mer', abysses: 'mer', neon: 'pluie', frequence: 'radio' };
let on = store.get('ambiance') === '1'; let kind = 'foyer'; let bed = null; let timer = null;

function stop() { clearTimeout(timer); timer = null; if (!bed) return; const { src, lfo, gain, ctx } = bed; bed = null; gain.gain.setTargetAtTime(0, ctx.currentTime, 0.25); src.stop(ctx.currentTime + 1.2); lfo.stop(ctx.currentTime + 1.2); }
function start(ctx, out) {
  const b = BEDS[kind]; const n = ctx.sampleRate * 4; const buf = ctx.createBuffer(1, n, ctx.sampleRate); const d = buf.getChannelData(0); let v = 0;
  for (let i = 0; i < n; i++) { v = (v + (Math.random() * 2 - 1) * 0.04) * 0.996; d[i] = v * 3 * Math.min(1, i / 4000, (n - i) / 4000); } // bords adoucis : la boucle ne claque pas
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; const f = ctx.createBiquadFilter(); f.type = b.freq > 1000 ? 'highpass' : 'lowpass'; f.frequency.value = b.freq;
  const gain = ctx.createGain(); gain.gain.value = 0; gain.gain.setTargetAtTime(b.vol * (b.freq > 1000 ? 6 : 1), ctx.currentTime, 0.8); const wave = ctx.createGain(); wave.gain.value = 0.75; const lfo = ctx.createOscillator(); lfo.frequency.value = 1 / b.sway; const depth = ctx.createGain(); depth.gain.value = 0.25;
  lfo.connect(depth).connect(wave.gain); src.connect(f).connect(wave).connect(gain).connect(out); src.start(); lfo.start(); bed = { src, lfo, gain, ctx, kind };
  const pop = () => { if (!bed) return; sfx.crackle(b.spark * (0.6 + Math.random() * 0.8), 0.015 + Math.random() * 0.03); timer = setTimeout(pop, b.pop * (0.25 + Math.random() * 1.5)); }; if (b.pop) timer = setTimeout(pop, b.pop);
}
/** Met le fond en accord avec les réglages : appelé au moindre changement, sans effet si rien ne bouge */
function tune() { const a = sfx.audio(); const want = on && !sfx.muted && !document.hidden && a; if (bed && (!want || bed.kind !== kind)) stop(); if (want && !bed) start(a.ctx, a.out); }
sfx.onChange(tune); document.addEventListener('visibilitychange', tune);

export const ambience = {
  get on() { return on; }, get playing() { return bed?.kind ?? null; },
  set(v) { on = v; store.set('ambiance', v ? '1' : '0'); tune(); },
  /** Lieu affiché : un jeu, ou null pour la salle */
  scene(game) { kind = PLACE[game] || 'foyer'; tune(); },
};
