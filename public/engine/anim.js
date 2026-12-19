/* ANIMATIONS — un seul chronomètre, celui du moteur. Mouvement réduit : tout arrive aussitôt à sa place. */
export const ease = {
  linear: (k) => k,
  out: (k) => 1 - (1 - k) ** 3,
  in: (k) => k ** 3,
  inOut: (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2),
  back: (k) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2,
  bounce: (k) => { const n = 7.5625; const d = 2.75; if (k < 1 / d) return n * k * k; if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75; if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375; return n * (k -= 2.625 / d) * k + 0.984375; },
};
export const lerp = (a, b, k) => a + (b - a) * k;
export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

export class Animator {
  constructor() { this.list = new Set(); this.reduced = false; this.onStart = null; }
  get busy() { return this.list.size > 0; }
  /** Appelle fn(k) de 0 à 1 ; renvoie une promesse { done } avec stop() */
  run(ms, fn, { delay = 0, easing = ease.out } = {}) {
    let finish;
    const promise = new Promise((r) => { finish = r; });
    if (this.reduced || ms <= 0) { fn(1); finish(true); this.onStart?.(); promise.stop = () => {}; return promise; }
    const a = { t: -delay, ms, fn, easing, finish };
    this.list.add(a);
    this.onStart?.();
    promise.stop = () => { if (this.list.delete(a)) finish(false); };
    return promise;
  }
  wait(ms) { return this.run(ms, () => {}, { easing: ease.linear }); }
  update(dt) {
    for (const a of [...this.list]) {
      a.t += dt;
      if (a.t < 0) continue;
      const k = Math.min(1, a.t / a.ms);
      a.fn(a.easing(k));
      if (k >= 1) { this.list.delete(a); a.finish(true); }
    }
  }
  /** Attend que plus rien ne bouge */
  async idle() { while (this.busy) await Promise.all([...this.list].map((a) => new Promise((r) => { const f = a.finish; a.finish = (v) => { f(v); r(); }; }))); }
  /** Termine tout de suite les animations en cours */
  flush() { while (this.list.size) for (const a of [...this.list]) { this.list.delete(a); a.fn(1); a.finish(true); } }
}
