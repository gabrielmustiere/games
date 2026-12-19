/* GÉOMÉTRIE — assemble boîtes, cylindres et plans en un seul maillage, une couleur de palette par face.
   Unité : 1 ≈ la largeur d'une carte. y vers le haut. */
import { BufferGeometry, BufferAttribute, Matrix4, Vector3, Euler, Mesh } from '../vendor/three.js';
import { FROM_MAP } from './palette.js';
import { material } from './materials.js';
import { texture } from './textures.js';
import { LAYER } from './lights.js';

export class Build {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.mat = []; this.m = new Matrix4(); this.stack = []; this.emit = 0; }
  /** Applique une transformation à ce que dessine fn */
  at(x, y, z, { ry = 0, rx = 0, rz = 0, s = 1 } = {}, fn) {
    this.stack.push(this.m.clone());
    this.m.multiply(new Matrix4().makeRotationFromEuler(new Euler(rx, ry, rz, 'YXZ')).scale(new Vector3(s, s, s)).setPosition(x, y, z));
    fn(this);
    this.m = this.stack.pop();
    return this;
  }
  glow(v, fn) { const e = this.emit; this.emit = v; fn(this); this.emit = e; return this; }
  quad(a, b, c, d, idx, uv = [0, 0, 1, 1]) {
    const P = [a, b, c, d].map((p) => new Vector3(...p).applyMatrix4(this.m));
    const n = new Vector3().subVectors(P[1], P[0]).cross(new Vector3().subVectors(P[2], P[0])).normalize();
    const U = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]];
    for (const i of [0, 1, 2, 0, 2, 3]) { this.pos.push(...P[i].toArray()); this.nor.push(...n.toArray()); this.uv.push(...U[i]); this.mat.push(idx, this.emit); }
    return this;
  }
  /** Boîte centrée en x et z, posée sur y. idx : une couleur, ou { top, side, front, back, left, right, bottom } ;
      `tex` : texels par unité quand la face vient de la texture ([largeur, hauteur] de l'image) */
  box(x, y, z, w, h, d, idx, { tex = null, density = 16 } = {}) {
    const f = typeof idx === 'number' ? { side: idx } : idx;
    const c = (k) => f[k] ?? (k === 'bottom' ? f.side : f.side ?? f.top);
    const [x0, x1, y0, y1, z0, z1] = [x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2];
    const uv = (a, b) => (tex ? [0, 0, (a * density) / tex[0], (b * density) / tex[1]] : undefined);
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], c('top') ?? f.side, uv(w, d));
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], c('front'), uv(w, h));
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], c('back'), uv(w, h));
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], c('right'), uv(d, h));
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], c('left'), uv(d, h));
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], c('bottom'), uv(w, d));
    return this;
  }
  /** Tronc de cône posé sur y, axe vertical. top / side : couleurs ; density : texels par unité du dessus texturé */
  cyl(x, y, z, r0, r1, h, seg, side, { top = side, bottom = null, phase = 0, tex = null, density = 16, open = false } = {}) {
    const p = (r, i, yy) => { const a = phase + (i / seg) * Math.PI * 2; return [x + Math.cos(a) * r, yy, z - Math.sin(a) * r]; };
    for (let i = 0; i < seg; i++) {
      this.quad(p(r0, i, y), p(r0, i + 1, y), p(r1, i + 1, y + h), p(r1, i, y + h), side);
      if (!open && r1 > 0) this.fan([x, y + h, z], p(r1, i, y + h), p(r1, i + 1, y + h), top, tex, density);
      if (bottom != null) this.fan([x, y, z], p(r0, i + 1, y), p(r0, i, y), bottom);
    }
    return this;
  }
  fan(o, a, b, idx, tex = null, density = 16) {
    const P = [o, a, b].map((q) => new Vector3(...q).applyMatrix4(this.m));
    const n = new Vector3().subVectors(P[1], P[0]).cross(new Vector3().subVectors(P[2], P[0])).normalize();
    [o, a, b].forEach((q, i) => { this.pos.push(...P[i].toArray()); this.nor.push(...n.toArray()); this.uv.push(...(tex ? [(q[0] * density) / tex[0], (-q[2] * density) / tex[1]] : [0, 0])); this.mat.push(idx, this.emit); });
    return this;
  }
  /** Anneau plat (rebord de table, halo) */
  ring(x, y, z, r0, r1, seg, idx, { phase = 0 } = {}) {
    const p = (r, i) => { const a = phase + (i / seg) * Math.PI * 2; return [x + Math.cos(a) * r, y, z - Math.sin(a) * r]; };
    for (let i = 0; i < seg; i++) this.quad(p(r0, i), p(r1, i), p(r1, i + 1), p(r0, i + 1), idx);
    return this;
  }
  geometry() {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.nor), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(this.uv), 2));
    g.setAttribute('aMat', new BufferAttribute(new Float32Array(this.mat), 2));
    g.computeBoundingSphere();
    return g;
  }
  mesh({ map = null, double = false, shadow = true, visible = true, floor = 0 } = {}) {
    return asMesh(this.geometry(), material({ map: map && texture(map), double, floor }), { shadow, visible });
  }
}
export function asMesh(geometry, mat, { shadow = true, visible = true } = {}) {
  const m = new Mesh(geometry, mat);
  if (!visible) m.layers.set(LAYER.shadow);
  else if (shadow) m.layers.enable(LAYER.shadow);
  return m;
}
export const build = (fn) => { const b = new Build(); fn(b); return b; };
export const MAP = FROM_MAP;
