/* SCÈNE de Piment : un gril au centre, où tombent les plis et qui rougeoie avec les points étalés ; le dé du diable dans
   sa coupelle ; devant chacun, les braises ramassées, et une flamme pour qui tient le Piment du diable */
import { Group, Vector3 } from '../../vendor/three.js';
import { C } from '../../engine/palette.js';
import { build } from '../../engine/build.js';
import { Die } from '../../engine/props/dice.js';
import { Stack } from '../../engine/props/token.js';
import { TABLE_H, YAW, inFront } from '../../engine/props/table.js';
import { TrickScene, Y } from '../common/tricks.js';
import { face, BACK, DICE, dieFaces } from './faces.js';
import { embers, heat, layout } from './present.js';

const R = 1.62; const SIZE = 0.82;
const free = (o) => o.traverse((m) => { if (!m.geometry?.userData.shared) m.geometry?.dispose(); m.material?.dispose?.(); });

export class PimentScene extends TrickScene {
  constructor(place) {
    super(place, { face, back: BACK, lift: 0.12, plain: true }); this.root = new Group(); place.scene.add(this.root); this.kits = new Map(); this.heat = 0; this.now = 0;
    const grill = new Group(); grill.position.y = TABLE_H; grill.rotation.y = YAW;
    grill.add(build((b) => {
      b.cyl(0, 0, 0, R, R - 0.04, 0.05, 20, C.nuit1, { top: C.bois0 }); b.ring(0, 0.1, 0, R - 0.16, R, 20, C.nuit2); b.cyl(0, 0.04, 0, R, R, 0.06, 20, C.nuit1, { open: true });
      for (let i = -4; i <= 4; i++) { const x = i * 0.33; b.box(x, 0.07, 0, 0.1, 0.035, 2 * Math.sqrt(Math.max(0, (R - 0.12) ** 2 - x * x)), C.nuit0); }
      for (const s of [-1, 1]) b.box(s * (R + 0.14), 0.03, 0, 0.3, 0.07, 0.5, { side: C.bois1, top: C.bois2 });
    }).mesh());
    this.coals = build((b) => b.glow(1, () => b.cyl(0, 0.052, 0, R - 0.14, R - 0.14, 0.008, 20, C.rouge))).mesh({ shadow: false }); grill.add(this.coals);
    this.cup = build((b) => { b.cyl(0, 0, 0, 0.62, 0.7, 0.06, 8, C.bois1, { top: C.vin1 }); b.ring(0, 0.065, 0, 0.6, 0.7, 8, C.laiton); }).mesh(); this.cup.rotation.y = YAW;
    this.die = new Die({ size: SIZE, faces: dieFaces(), value: DICE.rien }); this.root.add(grill, this.cup, this.die.object);
    this.off = place.onFrame((dt, t) => {
      this.now = place.reduced ? this.heat : this.now + (this.heat - this.now) * Math.min(1, dt / 240);
      const flick = place.reduced ? 1 : 0.92 + Math.sin(t * (3 + this.now * 6)) * 0.08;
      this.coals.material.uniforms.uPower.value = (0.12 + this.now * 0.62) * flick;
      for (const k of this.kits.values()) if (k.flame.visible) k.flame.material.uniforms.uPower.value = 0.9 * (place.reduced ? 1 : 0.9 + Math.sin(t * 7 + k.seed) * 0.1);
    });
  }
  pose(o) {
    const s = this.place.seats.get(o.pid); const n = this.place.seats.size; const many = n > 5;
    if (o.at === 'trick' && many) { const p = inFront(s, n > 6 ? 1.42 : 1.22); return { ...super.pose(o), x: p.x, z: p.z }; } // à six et plus, le pli s'élargit
    if (o.at !== 'given') return super.pose(o); const off = (o.k - (o.n - 1) / 2) * (many ? 0.16 : 0.24); const p = inFront(s, many ? 1.45 : 1.2, off);
    return { x: p.x, y: Y + this.lift + o.k * 0.012, z: p.z, yaw: s.angle - YAW - off * 0.25, up: false };
  }
  kit(pid, i) {
    let k = this.kits.get(pid);
    if (!k) { k = { seed: i, stack: new Stack({ kind: 'rouge', seed: pid, radius: 0.2 }), flame: build((b) => { b.cyl(0, 0, 0, 0.16, 0.2, 0.12, 8, C.nuit1); b.glow(1, () => { b.cyl(0, 0.12, 0, 0.15, 0.1, 0.2, 6, C.orange); b.cyl(0, 0.32, 0, 0.1, 0, 0.26, 5, C.lueur); }); }).mesh({ shadow: false }) }; this.root.add(k.stack.object, k.flame); this.kits.set(pid, k); }
    return k;
  }
  /** Renvoie { done, win, roll } ; roll : promesse de l'arrêt du dé, ou null s'il ne roule pas */
  update(v, { me, first, events }) {
    const { place } = this; const n = v.players.length; const spot = this.spot(n); this.view = v; this.heat = heat(v);
    this.cup.position.copy(spot); const rest = spot.clone().setY(TABLE_H + 0.06); let roll = null;
    const key = v.suit ? `${v.manche}:${v.suit}` : `${v.manche}:`;
    if (first || (key !== this.dieKey && !v.suit)) { this.die.run?.stop(); this.die.place(rest, DICE[v.suit || 'rien'], YAW); } else if (key !== this.dieKey) {
      const s = place.seats.get(v.dealer); const from = inFront(s, 2.3).setY(TABLE_H + 1); this.die.run?.stop();
      roll = this.die.run = this.die.roll(place.anim, { from, to: rest, value: DICE[v.suit], seed: `${v.manche}:${v.dealer}`, ms: 1200 });
    } else if (!this.die.rest || this.die.rest.distanceTo(rest) > 0.01) this.die.place(rest, this.die.value, YAW);
    this.dieKey = key;
    const order = [...place.seats.values()];
    const r = this.sync({ ...v, round: `${v.manche}:${v.tricks}` }, layout(v, me), {
      first, dealt: events.some((e) => e.type === 'manche'), from: spot,
      start: (o) => (o.at === 'given' ? { ...this.origin(o), up: false } : null),
      // l'écart passe dans la main du voisin
      leave: (id) => { if (id[0] !== 'g') return undefined; const s = place.seats.get(id.split(':')[1]); const to = s && order.find((x) => x.i === (s.i + 1) % n); if (!to) return null; const p = inFront(to, to.i === 0 ? 4 : 2.3); return { x: p.x, y: TABLE_H + (to.i === 0 ? 0.8 : 0.1), z: p.z, yaw: to.angle - YAW, up: false }; },
    });
    this.die.object.scale.setScalar(n > 6 ? 0.8 : 1);
    v.players.forEach((p, i) => { const s = place.seats.get(p.id); const k = this.kit(p.id, i); k.stack.object.position.copy(inFront(s, s.i === 0 ? 2.75 : 2.35, s.i === 0 ? -0.8 : 1.45)); k.flame.position.copy(inFront(s, s.i === 0 ? 2.75 : 2.35, s.i === 0 ? -1.4 : 1.95)); });
    // les braises arrivent avec le pli, pas avant
    const settle = (anim) => { for (const p of this.view.players) { const k = this.kits.get(p.id); const c = embers(p); if (k.stack.count !== c) k.stack.set(c, anim); k.flame.visible = p.devil; } place.invalidate(); };
    if (first) settle(null); else r.done.then(() => { if (this.view === v && !this.dead) settle(place.anim); });
    return { ...r, roll };
  }
  dispose() { this.dead = true; this.off(); this.die.run?.stop(); super.dispose(); this.place.scene.remove(this.root); free(this.root); }
}
