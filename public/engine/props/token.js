/* JETONS — pièces et piles */
import { Group, Mesh } from '../../vendor/three.js';
import { C } from '../palette.js';
import { Build, asMesh } from '../build.js';
import { material } from '../materials.js';
import { rng } from '../rng.js';
import { ease } from '../anim.js';

const geos = new Map();
const H = 0.09;
export function tokenGeometry(kind = 'laiton', r = 0.25) {
  const key = kind + r;
  if (!geos.has(key)) {
    const b = new Build(); const c = C[kind];
    const rim = { laiton: C.bois3, rouge: C.vin2, lune: C.nuit3, creme: C.papier1, feutre2: C.feutre1 }[kind] ?? c;
    b.cyl(0, 0, 0, r, r, H * 0.86, 12, rim, { top: c });
    b.ring(0, H * 0.87, 0, r * 0.45, r * 0.62, 12, rim);
    const g = b.geometry(); g.userData.shared = true;
    geos.set(key, g);
  }
  return geos.get(key);
}
export class Stack {
  constructor({ kind = 'laiton', seed = 0, radius = 0.25 } = {}) { this.object = new Group(); this.kind = kind; this.r = rng(seed); this.radius = radius; this.mat = material(); }
  get count() { return this.object.children.length; }
  /** Amène la pile à n jetons ; ceux qui arrivent tombent un à un */
  set(n, anim = null) {
    const from = this.count;
    while (this.count > n) this.object.remove(this.object.children.at(-1));
    for (let i = from; i < n; i++) {
      const m = asMesh(tokenGeometry(this.kind, this.radius), this.mat);
      const y = i * H;
      m.position.set(this.r.range(-0.04, 0.04), y, this.r.range(-0.04, 0.04));
      this.object.add(m);
      if (anim) { m.visible = false; anim.run(300, (k) => { m.visible = true; m.position.y = y + (1 - k) * 1.6; }, { delay: (i - from) * 70, easing: ease.bounce }); }
    }
  }
}
export { Mesh };
