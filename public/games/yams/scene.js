/* SCÈNE du Yams : piste bordée de bois, réglette de laiton pour les dés gardés, trois ampoules (lancers restants),
   gobelet devant le joueur qui a la main, un carnet de marque par joueur */
import { Group, Vector3 } from '../../vendor/three.js';
import { C } from '../../engine/palette.js';
import { pixmap } from '../../engine/pixmap.js';
import { texture } from '../../engine/textures.js';
import { build, MAP } from '../../engine/build.js';
import { rng } from '../../engine/rng.js';
import { Die, dieQuat } from '../../engine/props/dice.js';
import { drawCup } from '../../engine/props/cup.js';
import { TABLE_H, YAW, inFront } from '../../engine/props/table.js';
import { UPPER, thrown, turnOf } from './present.js';

const FLOOR = TABLE_H + 0.07; const SIZE = 0.72;
/** Point de la table vu de la caméra : u vers la droite, v vers le bas de l'écran */
export const spot = (u, v, y = FLOOR) => new Vector3((u + v) * Math.SQRT1_2, y, (v - u) * Math.SQRT1_2);
const RAIL = 0.92;
const free = (o) => o.traverse((m) => { if (!m.geometry?.userData.shared) m.geometry?.dispose(); m.material?.dispose?.(); });

/** Carnet : 13 lignes, encre pour une case marquée, rouge pour une case barrée */
function notePix(sheet) {
  const p = pixmap(12, 15, C.creme).frame(0, 0, 12, 15, C.papier1).rect(0, 0, 12, 2, C.vin2); const order = Object.keys(sheet);
  [...UPPER, 'brelan', 'carre', 'full', 'petite', 'grande', 'yams', 'chance'].forEach((k, i) => { const low = i > 5; const x = low ? 7 : 2; const y = 3 + (low ? i - 6 : i) * 1.7; p.rect(x, Math.floor(y), 3, 1, C[order.includes(k) ? (sheet[k] ? 'nuit2' : 'rouge') : 'papier1']); });
  return p;
}

export class YamsScene {
  constructor(place) {
    this.place = place; this.root = new Group(); place.scene.add(this.root); this.notes = new Map();
    this.tray = build((b) => b.at(0, TABLE_H, 0, { ry: YAW }, () => {
      b.box(0, 0, 0.1, 4.7, 0.06, 2.7, { side: C.bois1, top: C.vin2 });
      for (const [x, z, w, d] of [[0, -1.3, 4.9, 0.14], [0, 1.5, 4.9, 0.14], [-2.4, 0.1, 0.14, 2.9], [2.4, 0.1, 0.14, 2.9]]) b.box(x, 0, z, w, 0.2, d, { side: C.bois2, top: C.bois3 });
      for (const x of [-2.4, 2.4]) for (const z of [-1.3, 1.5]) b.box(x, 0, z, 0.22, 0.24, 0.22, { side: C.bois3, top: C.laiton });
      b.box(0, 0.06, RAIL, 4.6, 0.03, 0.94, { side: C.bois3, top: C.laiton }); b.box(0, 0.06, RAIL, 4.4, 0.045, 0.76, { side: C.bois3, top: C.bois1 });
    })).mesh();
    this.bulbs = [-0.5, 0, 0.5].map((u) => { const m = build((b) => { b.cyl(0, 0, 0, 0.13, 0.13, 0.08, 8, C.laiton); b.glow(1, () => b.cyl(0, 0.08, 0, 0.11, 0.07, 0.17, 6, C.lueur, { top: C.creme })); }).mesh({ shadow: false }); m.position.copy(spot(u, 1.5, TABLE_H + 0.2)); return m; });
    this.cup = new Group(); this.cup.rotation.order = 'YXZ';
    this.load = build((b) => { b.at(-0.14, 0.72, 0.05, { ry: 0.4, rx: 0.3 }, () => b.box(0, 0, 0, 0.42, 0.42, 0.42, { side: C.papier1, top: C.creme })); b.at(0.2, 0.66, -0.1, { ry: 1, rz: 0.3 }, () => b.box(0, 0, 0, 0.42, 0.42, 0.42, { side: C.papier1, top: C.creme })); }).mesh();
    this.cup.add(build((b) => drawCup(b, { kind: 'vin2', down: false })).mesh(), this.load);
    this.dice = Array.from({ length: 5 }, () => { const d = new Die({ size: SIZE }); d.object.visible = false; return d; });
    this.root.add(this.tray, ...this.bulbs, this.cup, ...this.dice.map((d) => d.object));
  }
  slot(i, kept) { return kept ? { at: spot((i - 2) * 0.86, RAIL, FLOOR + 0.04), yaw: YAW } : { at: spot((i - 2) * 0.86 + this.jit[i][0], -0.42 + this.jit[i][1]), yaw: this.jit[i][2] }; }
  cupAt(s) { const wide = this.place.seats.size <= 6; return s.i === 0 ? inFront(s, wide ? 2.1 : 2.4, wide ? 1.85 : 1.15) : inFront(s, 2.35, -1.05); }
  /** Amène un dé à sa place, face inchangée */
  slide(d, to, ms = 320) {
    const { anim } = this.place; const o = d.object; const p0 = o.position.clone(); const q0 = o.quaternion.clone(); const q1 = dieQuat(d.value, to.yaw); const p1 = to.at.clone().setY(to.at.y + SIZE / 2);
    d.run?.stop(); d.rest = to.at.clone(); d.yaw = to.yaw;
    d.run = anim.run(ms, (k) => { o.position.lerpVectors(p0, p1, k); o.position.y += Math.sin(k * Math.PI) * 0.5; o.quaternion.slerpQuaternions(q0, q1, k); });
    return d.run;
  }
  /** keep : dés à montrer sur la réglette. Renvoie la promesse de l'arrêt des dés, ou null si personne ne lance */
  update(v, { prev, first, keep }) {
    const { place } = this; const { anim } = place; const s = place.seats.get(v.turn);
    const turn = turnOf(v); const fresh = turn !== this.turn; this.turn = turn;
    this.bulbs.forEach((b, i) => { b.visible = v.phase === 'play' && i < v.rollsLeft; });
    for (const p of v.players) {
      const seat = place.seats.get(p.id); if (!seat) continue; let n = this.notes.get(p.id); const key = JSON.stringify(p.sheet);
      if (!n) { n = { mesh: build((b) => b.box(0, 0, 0, 0.78, 0.06, 0.98, { side: C.papier0, top: MAP })).mesh({ map: notePix({}) }) }; this.root.add(n.mesh); this.notes.set(p.id, n); }
      if (n.key !== key) { n.pix?.tex?.dispose(); n.pix = notePix(p.sheet); n.key = key; n.mesh.material.uniforms.uMap.value = texture(n.pix); }
      n.mesh.position.copy(inFront(seat, seat.i === 0 ? 2.35 : 2.62, seat.i === 0 ? -1.15 : 0.1)); n.mesh.rotation.y = seat.angle;
    }
    const roll = first ? null : thrown(prev, v);
    if (fresh || first) this.jit = Array.from({ length: 5 }, () => [0, 0, YAW]);
    if (roll) for (const i of roll) { const r = rng(`${turn}:${v.rollsLeft}:${i}`); this.jit[i] = [r.range(-0.05, 0.05), r.range(-0.22, 0.22), YAW]; }
    // le gobelet passe au joueur suivant, les dés dedans
    this.cup.visible = !!s; this.load.visible = !v.dice;
    if (s && (this.holder !== v.turn || first)) {
      this.holder = v.turn; const to = this.cupAt(s); const from = this.cup.position.clone(); this.cupRun?.stop();
      if (first) { this.cup.position.copy(to); this.cup.rotation.set(0, s.angle, 0); } else this.cupRun = anim.run(460, (k) => { this.cup.position.lerpVectors(from, to, k); this.cup.position.y += Math.sin(k * Math.PI) * 0.9; this.cup.rotation.set(0, s.angle, 0); });
    }
    for (const d of this.dice) d.glow(0);
    if (!v.dice) { for (const d of this.dice) { d.run?.stop(); d.object.visible = false; } place.invalidate(); return null; }
    const moves = [];
    this.dice.forEach((d, i) => {
      const to = this.slot(i, keep[i]);
      if (roll?.includes(i)) {
        d.run?.stop(); const from = this.cupAt(s).setY(TABLE_H + 1.1); d.value = v.dice[i];
        d.object.visible = false; const r = `${turn}:${v.rollsLeft}:${i}`;
        d.run = anim.run(180 + i * 55, () => {}); const mine = d.run;
        moves.push(mine.then((ok) => { if (!ok || d.run !== mine) return null; d.object.visible = true; d.run = d.roll(anim, { from, to: to.at, value: v.dice[i], seed: r, ms: 1050 }); return d.run; }));
        return;
      }
      if (first || !d.object.visible) { d.run?.stop(); d.place(to.at, v.dice[i], to.yaw); d.object.visible = true; return; }
      if (d.value !== v.dice[i]) d.place(d.rest, v.dice[i], d.yaw);
      if (!d.rest || d.rest.distanceTo(to.at) > 0.01) this.slide(d, to);
    });
    place.invalidate();
    if (!roll) return null;
    this.tip(s);
    return Promise.all(moves).then(() => { if (this.turn === turn && v.dice.every((x) => x === v.dice[0])) { for (const d of this.dice) d.glow(0.35); place.invalidate(); } });
  }
  /** Le gobelet se secoue et se renverse vers la piste */
  tip(s) {
    const { anim } = this.place; const at = this.cupAt(s); const r = new Vector3(-Math.sin(s.angle), 0, -Math.cos(s.angle)); this.cupRun?.stop();
    this.cupRun = anim.run(760, (k) => {
      const up = Math.sin(Math.min(1, k * 1.15) * Math.PI); const shake = k < 0.25 ? Math.sin(k * 75) * 0.12 : 0;
      this.cup.position.copy(at).addScaledVector(r, up * 0.35).setY(at.y + up * 0.75); this.cup.rotation.set(-up * 1.7 + shake, s.angle, shake);
    }, { easing: (k) => k });
  }
  dispose() { for (const d of this.dice) d.run?.stop(); this.cupRun?.stop(); for (const n of this.notes.values()) n.pix?.tex?.dispose(); this.place.scene.remove(this.root); free(this.root); }
}
