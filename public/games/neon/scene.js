/* SCÈNE de Néon : une enseigne par joueur, et les dés au centre, lancés depuis la place du lanceur */
import { Group } from '../../vendor/three.js';
import { C } from '../../engine/palette.js';
import { build } from '../../engine/build.js';
import { Die } from '../../engine/props/dice.js';
import { steady } from '../../engine/materials.js';
import { TABLE_H, YAW, inFront } from '../../engine/props/table.js';
import { Desks, spot } from '../common/desk.js';
import { ROWS } from './present.js';
import { SIGN, sign, colours } from './faces.js';

const KEYS = ['w1', 'w2', ...ROWS]; const SIZE = 0.5; const AT = [[-0.34, 0.1], [0.34, 0.1], [-0.84, 0.82], [-0.28, 0.82], [0.28, 0.82], [0.84, 0.82]];
export const TRAY = spot(0, 0.5);
const free = (o) => o.traverse((m) => { if (!m.geometry?.userData.shared) m.geometry?.dispose(); m.material?.dispose?.(); });

export class NeonScene {
  constructor(place) {
    this.place = place; this.root = new Group(); place.scene.add(this.root); this.desks = new Desks(place, this.root, { ...SIGN, draw: sign });
    this.root.add(build((b) => b.at(0, TABLE_H, 0, { ry: YAW }, () => { b.box(0, 0, 0.48, 2.3, 0.04, 1.5, { side: C.bois1, top: C.nuit1 }); for (const [x, z, w, d] of [[0, -0.28, 2.4, 0.08], [0, 1.24, 2.4, 0.08], [-1.18, 0.48, 0.08, 1.6], [1.18, 0.48, 0.08, 1.6]]) b.box(x, 0, z, w, 0.12, d, { side: C.bois2, top: C.laiton }); })).mesh());
    this.dice = KEYS.map((k, i) => { const d = new Die({ size: SIZE, couleurs: i > 1 ? colours(k) : undefined }); if (i > 1) steady(d.object); d.object.visible = false; this.root.add(d.object); return d; });
  }
  /** rolled : les dés viennent d'être lancés. Renvoie la promesse de leur arrêt, ou null */
  update(v, { me, first, rolled }) {
    const { place } = this; const n = v.players.length;
    for (const p of v.players) { const seat = place.seats.get(p.id); if (!seat || p.id === me) continue; this.desks.show(this.desks.put(p.id, seat, n), { marks: p.marks, locks: p.locks, closed: v.closed, penalties: p.penalties }); }
    const dice = v.dice || v.last?.dice; const from = place.seats.get(v.roller); const runs = [];
    this.dice.forEach((d, i) => {
      const value = dice?.[KEYS[i]]; const on = value != null && !v.closed[KEYS[i]]; const to = spot(...AT[i], TABLE_H + 0.045); d.run?.stop(); d.object.visible = on; if (!on) return;
      if (rolled && !first && from) d.run = d.roll(place.anim, { from: inFront(from, from.i === 0 ? 3.2 : 2.6).setY(TABLE_H + 1), to, value, seed: `${v.rolls}:${i}`, ms: 950, delay: i * 50 }); else { d.place(to, value, YAW); d.run = null; }
      if (d.run) runs.push(d.run); if (i < 2) d.object.material.uniforms.uLift.value = v.dice ? 0 : -1;
    });
    place.invalidate(); return runs.length ? Promise.all(runs) : null;
  }
  dispose() { for (const d of this.dice) d.run?.stop(); this.place.scene.remove(this.root); free(this.root); }
}
