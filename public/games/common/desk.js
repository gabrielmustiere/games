/* PUPITRES — un panneau incliné vers la caméra devant chaque joueur, pour ce qui doit se lire de loin (grille, fiche).
   Le dessin garde ses couleurs à l'ombre comme sous la lampe. Seul en petit comité, un texel du dessin vaut un texel de
   l'écran : `sharp` dit s'il reste assez de pixels pour des chiffres. */
import { Group, Vector3 } from '../../vendor/three.js';
import { C } from '../../engine/palette.js';
import { texture } from '../../engine/textures.js';
import { build, MAP } from '../../engine/build.js';
import { steady } from '../../engine/materials.js';
import { TABLE_H, YAW, inFront } from '../../engine/props/table.js';

const TILT = 0.85; const W = 2.2;
/** Point de la table vu de la caméra : u vers la droite, v vers le bas de l'écran */
export const spot = (u, v, y = TABLE_H) => new Vector3((u + v) * Math.SQRT1_2, y, (v - u) * Math.SQRT1_2);

export class Desks {
  /** w, h : taille du dessin en texels ; draw(data, sharp) : Pixmap */
  constructor(place, root, { w, h, draw }) { this.place = place; this.root = root; this.w = w; this.h = h; this.draw = draw; this.list = new Map(); this.size = [W, W * (h / w)]; }
  get tilt() { return TILT; }
  get(pid) { return this.list.get(pid); }
  /** Pose (ou déplace) le pupitre d'un joueur ; n : nombre de joueurs */
  put(pid, seat, n) {
    let r = this.list.get(pid); const [w, d] = this.size; const { ppu } = this.place.view();
    if (!r) {
      const g = new Group(); const tilt = new Group(); tilt.rotation.x = TILT; tilt.position.y = (d / 2 + 0.07) * Math.sin(TILT) + 0.08;
      const face = steady(build((b) => b.quad([-w / 2, 0.061, d / 2], [w / 2, 0.061, d / 2], [w / 2, 0.061, -d / 2], [-w / 2, 0.061, -d / 2], MAP)).mesh({ map: this.draw(null, false), shadow: false }));
      tilt.add(build((b) => b.box(0, -0.06, 0, w + 0.14, 0.119, d + 0.14, { side: C.bois2, top: C.bois3 })).mesh(), face);
      g.add(tilt, build((b) => { for (const x of [-w / 2 + 0.2, w / 2 - 0.2]) b.box(x, 0, -d * 0.28, 0.16, d * 0.8 * Math.sin(TILT), 0.16, C.bois1); }).mesh()); g.rotation.y = YAW; this.root.add(g);
      r = { g, tilt, face, data: null, sharp: false }; this.list.set(pid, r);
    }
    const k = n <= 4 ? Math.max(0.92, Math.min(1, this.w / (W * ppu))) : n <= 6 ? 0.77 : 0.65;
    const sharp = (k * W * ppu) / this.w > 0.9; if (r.sharp !== sharp) { r.sharp = sharp; if (r.data) this.show(r, r.data); }
    const far = n <= 4 ? 2.22 : 2.14; const p = inFront(seat, far); const v = (p.x + p.z) * Math.SQRT1_2;
    const push = (n <= 4 ? 0.62 : 0.3) * (1 - Math.min(1, Math.abs(v) / far)); // ceux de côté avancent : ils ne cachent pas celui du fond
    r.g.scale.setScalar(k); r.g.position.copy(p).add(spot(0, push, 0)).setY(TABLE_H); this.place.camera.snap(r.g.position); return r;
  }
  show(r, data) { r.data = data; r.face.material.uniforms.uMap.value = texture(this.draw(data, r.sharp)); this.place.invalidate(); }
  /** Point de la salle sous un texel du dessin */
  point(r, x, y) { r.g.updateMatrixWorld(true); return r.tilt.localToWorld(new Vector3((x / this.w - 0.5) * this.size[0], 0.1, (y / this.h - 0.5) * this.size[1])); }
}
