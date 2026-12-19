/* RÉGISSEUR — reçoit la liste des objets que l'état décrit et anime la différence avec ce qui est en place.
   Il ne décide rien : même état, mêmes poses. Un changement en cours de mouvement repart de la position courante.

   objet : { id, make(): acteur, pose: { x, y, z, yaw, up, tilt }, from?: pose de départ, delay?, face? }
   acteur : { object, setFace?(face), dispose?() } */
import { Quaternion, Vector3, Euler } from '../vendor/three.js';
import { YAW } from './props/table.js';

const quat = (p) => new Quaternion().setFromEuler(new Euler(p.tilt || 0, YAW + (p.yaw || 0), 0, 'YXZ')).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), p.up === false ? Math.PI : 0));
const same = (a, b) => ['x', 'y', 'z', 'yaw', 'tilt'].every((k) => Math.abs((a[k] || 0) - (b[k] || 0)) < 1e-4) && (a.up !== false) === (b.up !== false);

export class Director {
  constructor(engine, { parent = engine.scene, thickness = 0.035 } = {}) { this.engine = engine; this.parent = parent; this.actors = new Map(); this.t = thickness; }
  get(id) { return this.actors.get(id)?.actor; }
  sync(items, { instant = false, exit = null } = {}) {
    const moves = [];
    const seen = new Set();
    for (const it of items) {
      seen.add(it.id);
      let a = this.actors.get(it.id);
      if (!a) {
        a = { actor: it.make(), pose: it.from || it.pose, face: it.face };
        this.actors.set(it.id, a);
        this.parent.add(a.actor.object);
        this.put(a, a.pose);
        if (it.from && !instant) moves.push(this.move(a, it.pose, it)); else { a.pose = it.pose; this.put(a, it.pose); }
        continue;
      }
      if (it.face !== a.face || !same(a.pose, it.pose)) moves.push(this.move(a, it.pose, { ...it, ms: instant ? 0 : it.ms }));
    }
    for (const [id, a] of [...this.actors]) {
      if (seen.has(id)) continue;
      this.actors.delete(id);
      const gone = () => { this.parent.remove(a.actor.object); a.actor.dispose?.(); };
      const out = exit && !instant ? exit(id, a.pose) : null;
      if (out) moves.push(this.move(a, out, {}).then(gone)); else { a.run?.stop(); gone(); }
    }
    this.engine.invalidate();
    return Promise.all(moves);
  }
  put(a, p) { a.actor.object.position.set(p.x, p.y + (p.up === false ? this.t : 0), p.z); a.actor.object.quaternion.copy(quat(p)); }
  /** Arc, rotation, petit rebond à l'arrivée */
  move(a, pose, { ms = 520, delay = 0, face = a.face, arc = null } = {}) {
    const o = a.actor.object; const p0 = o.position.clone(); const q0 = o.quaternion.clone();
    const flip = (a.pose.up !== false) !== (pose.up !== false);
    const end = new Vector3(pose.x, pose.y + (pose.up === false ? this.t : 0), pose.z); const q1 = quat(pose);
    const dist = p0.distanceTo(end);
    const h = arc ?? Math.min(1.6, 0.25 + dist * 0.22) + (flip ? 0.45 : 0);
    const roll = new Quaternion(); const axis = new Vector3(0, 0, 1); const toYaw = quat({ ...pose, up: true }); const fromYaw = quat({ ...a.pose, up: true });
    const r0 = a.pose.up === false ? Math.PI : 0; const r1 = pose.up === false ? Math.PI : 0;
    a.run?.stop();
    let swapped = face === a.face;
    a.pose = pose; a.face = face;
    a.run = this.engine.anim.run(ms, (k) => {
      const g = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      o.position.lerpVectors(p0, end, g);
      const bounce = k > 0.82 ? Math.sin(((k - 0.82) / 0.18) * Math.PI) * 0.05 : 0;
      o.position.y += Math.sin(Math.min(1, k / 0.82) * Math.PI) * h + bounce;
      if (flip) { roll.setFromAxisAngle(axis, r0 + (r1 - r0) * g); o.quaternion.copy(fromYaw).slerp(toYaw, g).multiply(roll); } else o.quaternion.slerpQuaternions(q0, q1, g);
      // la nouvelle face n'apparaît que lorsque le recto est caché
      if (!swapped && (!flip || g > 0.5 || r0 > r1)) { a.actor.setFace?.(face); swapped = true; }
      if (k >= 1) { o.position.copy(end); o.quaternion.copy(q1); } else this.engine.camera.snap(o.position);
    }, { delay, easing: (k) => k });
    return a.run;
  }
  clear() { this.sync([], { instant: true }); }
}
