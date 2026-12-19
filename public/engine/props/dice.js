/* DÉS — le lancer est une mise en scène : trajectoire et rebonds sont calculés, la face finale est imposée. */
import { Quaternion, Vector3, Matrix4 } from '../../vendor/three.js';
import { C } from '../palette.js';
import { pixmap } from '../pixmap.js';
import { texture } from '../textures.js';
import { Build, asMesh, MAP } from '../build.js';
import { material } from '../materials.js';
import { rng } from '../rng.js';
import { clamp, lerp } from '../anim.js';
import { TABLE_H } from './table.js';

export const DIE = 0.66;
const N = 14;
const PIPS = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]] };
// normale de chaque face dans le repère du dé (faces opposées : total 7)
export const FACE = { 1: [0, 1, 0], 6: [0, -1, 0], 2: [0, 0, 1], 5: [0, 0, -1], 3: [1, 0, 0], 4: [-1, 0, 0] };

/** Une face, aussi utilisée dans le DOM. couleurs : fond, points, bord */
export function dieFace(v, { fond = 'creme', point = 'bois0', bord = 'papier1' } = {}) {
  const p = pixmap(N, N, C[fond]).frame(0, 0, N, N, C[bord]);
  for (const [x, y] of PIPS[v] || []) p.rect(2 + x * 4, 2 + y * 4, 2, 2, C[point]);
  return p;
}
/** Orientation qui met la face v au-dessus, tournée de yaw */
export function dieQuat(v, yaw = 0) {
  const q = new Quaternion().setFromUnitVectors(new Vector3(...FACE[v]), new Vector3(0, 1, 0));
  return new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw).multiply(q);
}
/** Face visible au-dessus pour une orientation donnée */
export function topFace(q) {
  return Number(Object.entries(FACE).map(([v, n]) => [v, new Vector3(...n).applyQuaternion(q).y]).sort((a, b) => b[1] - a[1])[0][0]);
}
const geos = new Map();
function geometry(size) {
  if (geos.has(size)) return geos.get(size);
  const b = new Build(); const s = size / 2; const m = new Matrix4();
  for (const [v, n] of Object.entries(FACE)) {
    const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(...n));
    const p = (x, z) => new Vector3(x, s, z).applyMatrix4(m.makeRotationFromQuaternion(q)).toArray();
    b.quad(p(-s, s), p(s, s), p(s, -s), p(-s, -s), MAP, [(v - 1) / 6, 0, v / 6, 1]);
  }
  const g = b.geometry(); g.userData.shared = true;
  geos.set(size, g);
  return geos.get(size);
}
const halfHeight = (q, s) => { const m = new Matrix4().makeRotationFromQuaternion(q).elements; return (Math.abs(m[1]) + Math.abs(m[5]) + Math.abs(m[9])) * s; };

export class Die {
  /** faces : six dessins de 14 × 14, à la place des points */
  constructor({ value = 1, size = DIE, couleurs, faces = null } = {}) {
    const strip = pixmap(N * 6, N);
    for (let v = 1; v <= 6; v++) strip.blit(faces?.[v - 1] || dieFace(v, couleurs), (v - 1) * N, 0);
    this.size = size;
    this.object = asMesh(geometry(size), material({ map: texture(strip) }));
    this.value = value;
    this.place(new Vector3(0, TABLE_H, 0), value, Math.PI / 4);
  }
  place(pos, value = this.value, yaw = Math.PI / 4) {
    this.value = value; this.rest = pos.clone(); this.yaw = yaw;
    this.object.quaternion.copy(dieQuat(value, yaw));
    this.object.position.set(pos.x, pos.y + this.size / 2, pos.z);
  }
  glow(v) { this.object.material.uniforms.uGlow.value = v; }
  /** Roule de `from` jusqu'à `to` et s'arrête sur `value` (donnée par le serveur) */
  roll(anim, { from, to, value, seed = 0, ms = 1100, delay = 0 }) {
    const r = rng(seed);
    const s = this.size / 2;
    const yaw = Math.PI / 4 + r.range(-0.5, 0.5);
    const end = dieQuat(value, yaw);
    const dir = to.clone().sub(from).setY(0).normalize();
    const axis = new Vector3(dir.z, 0, -dir.x).applyAxisAngle(new Vector3(0, 1, 0), r.range(-0.5, 0.5)); // roule dans le sens du trajet
    const turns = r.range(2.2, 3.2) * Math.PI * 2;
    const lift = r.range(1.1, 1.7);
    const drop = from.y - to.y;
    const q = new Quaternion();
    this.value = value; this.yaw = yaw; this.rest = to.clone();
    return anim.run(ms, (k) => {
      const go = 1 - (1 - k) ** 2.2;
      q.setFromAxisAngle(axis, -turns * (1 - go) * (1 - clamp((k - 0.86) / 0.14) ** 2));
      this.object.quaternion.copy(q).multiply(end);
      // trois rebonds de plus en plus bas, à partir de la main
      const hop = [[0, 0.34, 1], [0.34, 0.62, 0.45], [0.62, 0.8, 0.16]].reduce((h, [a, b, f]) => (k >= a && k < b ? Math.sin(((k - a) / (b - a)) * Math.PI) * lift * f : h), 0);
      const fall = k < 0.34 ? drop * (1 - (k / 0.34) ** 2) : 0;
      this.object.position.set(lerp(from.x, to.x, go), to.y + halfHeight(this.object.quaternion, s) + hop + fall, lerp(from.z, to.z, go));
    }, { delay, easing: (k) => k });
  }
  dispose() { this.object.material.dispose(); }
}
