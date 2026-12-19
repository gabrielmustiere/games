/* QUALITÉ — complet ou lite. Bascule automatique quand les images par seconde chutent, réglage manuel mémorisé. */
const KEY = 'pixeltable.qualite';
export const readQuality = () => { try { return localStorage.getItem(KEY) || 'auto'; } catch { return 'auto'; } };

export class Quality {
  constructor({ mode = readQuality(), onChange = () => {} } = {}) {
    this.mode = mode; this.onChange = onChange;
    this.tier = mode === 'lite' ? 'lite' : 'full';
    this.reset();
  }
  reset() { this.acc = 0; this.n = 0; this.slow = 0; this.grace = 1500; }
  set(mode, { save = true } = {}) {
    this.mode = mode;
    if (save) try { localStorage.setItem(KEY, mode); } catch { /* mode privé */ }
    this.reset();
    this.apply(mode === 'lite' ? 'lite' : 'full');
  }
  apply(tier) { if (tier === this.tier) return; this.tier = tier; this.onChange(tier); }
  /** Durée réelle de l'image précédente, en ms. Deux secondes de suite sous 40 images/s : mode lite. */
  frame(dt) {
    if (dt > 400) { this.reset(); return; } // onglet en arrière-plan
    if (this.grace > 0) { this.grace -= dt; return; } // compilation des shaders
    this.acc += dt; this.n++;
    if (this.acc < 1000) return;
    this.fps = (this.n * 1000) / this.acc;
    this.acc = 0; this.n = 0;
    if (this.mode !== 'auto' || this.tier === 'lite') return;
    this.slow = this.fps < 40 ? this.slow + 1 : 0;
    if (this.slow >= 2) this.apply('lite');
  }
}
