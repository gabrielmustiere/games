/* SCÈNE d'Oracles : les 25 tablettes du grimoire au centre, la couleur de sa guilde devant chacun, une boule de cristal
   devant les oracles. Les mots se lisent dans l'interface. */
import { Group } from '../../vendor/three.js';
import { C } from '../../engine/palette.js';
import { build, asMesh } from '../../engine/build.js';
import { material } from '../../engine/materials.js';
import { Director } from '../../engine/director.js';
import { Card } from '../../engine/props/card.js';
import { tokenGeometry } from '../../engine/props/token.js';
import { TABLE_H, inFront } from '../../engine/props/table.js';
import { spot } from '../common/desk.js';
import { BACK, open, hint } from './faces.js';
import { tablets } from './present.js';

const Y = TABLE_H + 0.05; const DX = 0.83; const DZ = 0.58; const S = [0.78, 1.6, 0.37];
export const tileAt = (i) => spot(((i % 5) - 2) * DX, (Math.floor(i / 5) - 2) * DZ, Y);
const free = (o) => o.traverse((m) => { if (!m.geometry?.userData.shared) m.geometry?.dispose(); m.material?.dispose?.(); });

export class OraclesScene {
  constructor(place) {
    this.place = place; this.root = new Group(); place.scene.add(this.root); this.mat = material(); this.seats = new Map(); this.director = new Director(place, { parent: this.root, thickness: 0.056 });
    this.tray = build((b) => b.at(0, TABLE_H, 0, { ry: Math.PI / 4 }, () => { b.box(0, 0, 0, DX * 5 + 0.2, 0.04, DZ * 5 + 0.16, { side: C.bois1, top: C.nuit1 }); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(x * (DX * 2.5 + 0.06), 0.04, z * (DZ * 2.5 + 0.04), 0.14, 0.05, 0.14, C.laiton); })).mesh(); this.root.add(this.tray);
  }
  kit(pid) { let k = this.seats.get(pid); if (!k) { k = { token: asMesh(tokenGeometry('laiton', 0.24), this.mat), ball: build((b) => { b.cyl(0, 0, 0, 0.2, 0.16, 0.08, 8, C.bois1, { top: C.laiton }); b.glow(0.35, () => { b.cyl(0, 0.08, 0, 0.1, 0.2, 0.1, 10, C.lune); b.cyl(0, 0.18, 0, 0.2, 0.2, 0.12, 10, C.lune); b.cyl(0, 0.3, 0, 0.2, 0.09, 0.11, 10, C.verre); }); }).mesh() }; this.root.add(k.token, k.ball); this.seats.set(pid, k); } return k; }
  update(v, { first }) {
    const { place } = this; this.tray.visible = !!v.words;
    for (const p of v.players) { const s = place.seats.get(p.id); if (!s) continue; const k = this.kit(p.id); k.token.geometry = tokenGeometry(p.team === 'sun' ? 'laiton' : 'lune', 0.24); k.token.position.copy(inFront(s, 2.86, s.i === 0 ? -0.95 : -0.28)); k.ball.position.copy(inFront(s, 2.86, s.i === 0 ? 0.95 : 0.3)); k.ball.visible = p.oracle; }
    const done = this.director.sync(tablets(v).map((t) => {
      const p = tileAt(t.i); const face = t.open ? open(t.open) : t.key ? hint(t.key) : BACK; const c = spot(0, 0, TABLE_H + 1.3);
      return { id: `t${t.i}`, face, pose: { x: p.x, y: p.y + (t.up ? 0.26 : 0), z: p.z, yaw: 0, up: !!(t.open || t.key) }, ms: t.up ? 240 : 560, from: first ? null : { x: c.x, y: c.y, z: c.z, yaw: 0, up: false }, delay: first || this.dealt ? 0 : t.i * 30, make: () => { const a = new Card(face, BACK); a.object.scale.set(...S); return a; } };
    }), { instant: first });
    this.dealt = !!v.words; place.invalidate(); return done;
  }
  dispose() { this.director.clear(); this.place.scene.remove(this.root); free(this.root); this.mat.dispose(); }
}
