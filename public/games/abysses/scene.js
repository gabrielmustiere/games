/* SCÈNE d'Abysses : l'écran du sonar au centre, où tombent les plis ; le profondimètre et son sous-marin ; les cartes
   révélées, posées devant leur joueur */
import { Group, Vector3 } from '../../vendor/three.js';
import { C } from '../../engine/palette.js';
import { build } from '../../engine/build.js';
import { ease } from '../../engine/anim.js';
import { TABLE_H, YAW, inFront } from '../../engine/props/table.js';
import { TrickScene, Y } from '../common/tricks.js';
import { face, BACK } from './faces.js';
import { layout } from './present.js';

const TUBE = 1.7;
export class AbyssesScene extends TrickScene {
  constructor(place) {
    super(place, { face, back: BACK, lift: 0.07 }); this.root = new Group(); place.scene.add(this.root);
    this.screen = build((b) => b.at(0, TABLE_H, 0, {}, () => {
      b.cyl(0, 0, 0, 1.98, 1.92, 0.05, 28, C.bois3, { top: C.laiton }); b.cyl(0, 0.05, 0, 1.78, 1.78, 0.01, 28, C.feutre0);
      for (const r of [0.6, 1.2, 1.72]) b.ring(0, 0.064, 0, r, r + 0.035, 28, C.feutre2);
      for (let i = 0; i < 8; i++) b.at(0, 0, 0, { ry: (i * Math.PI) / 4 }, () => b.box(1.85, 0.05, 0, 0.09, 0.05, 0.09, C.lueur));
    })).mesh();
    this.sweep = build((b) => b.glow(0.22, () => b.quad([0, 0.068, 0.02], [1.7, 0.068, 0.05], [1.7, 0.068, -0.05], [0, 0.068, -0.02], C.feuille))).mesh({ shadow: false }); this.sweep.position.y = TABLE_H; this.sweep.rotation.y = 2.4;
    this.ping = build((b) => b.glow(0.6, () => b.ring(0, 0, 0, 0.92, 1, 24, C.verre))).mesh({ shadow: false }); this.ping.visible = false;
    this.gauge = new Group();
    this.gauge.add(build((b) => {
      b.cyl(0, 0, 0, 0.46, 0.42, 0.12, 10, C.bois2, { top: C.laiton });
      [['verre', 0.46], ['lune', 0.46], ['ardoise', 0.4], ['nuit3', 0.38]].reduce((y, [c, h]) => { b.box(0, y - h, -0.08, 0.5, h, 0.1, C[c]); return y - h; }, TUBE + 0.12);
      for (const x of [-0.28, 0.28]) b.box(x, 0.12, -0.06, 0.06, TUBE, 0.14, C.laiton);
      for (let i = 1; i < 10; i++) b.box(0.2, 0.12 + (TUBE * i) / 10, 0, 0.1, 0.03, 0.02, C.creme);
      b.box(0, TUBE + 0.12, -0.06, 0.66, 0.1, 0.2, { side: C.bois3, top: C.laiton });
    }).mesh());
    this.sub = build((b) => { b.box(0, 0, 0, 0.34, 0.17, 0.16, { side: C.orange, top: C.laiton }); b.box(-0.2, 0.04, 0, 0.06, 0.1, 0.1, C.rouge); b.box(0.02, 0.17, 0, 0.12, 0.08, 0.1, C.orange); b.glow(0.9, () => b.box(0.09, 0.06, 0.085, 0.07, 0.06, 0.01, C.lueur)); }).mesh({ shadow: false });
    this.gauge.add(this.sub); this.gauge.rotation.y = YAW;
    this.root.add(this.screen, this.sweep, this.ping, this.gauge);
    this.off = place.onFrame((dt) => { if (!place.reduced) this.sweep.rotation.y -= (dt / 1000) * 0.9; });
  }
  pose(o) {
    if (o.at !== 'comm') return super.pose(o);
    const s = this.place.seats.get(o.pid); const p = inFront(s, s.i === 0 ? 2.45 : 2.45, s.i === 0 ? 1.35 : -1.15);
    return { x: p.x, y: Y + 0.02, z: p.z, yaw: 0, up: true };
  }
  depth(v) { return 0.12 + TUBE * (1 - (v.phase === 'over' ? 1 : (v.depth - 0.5) / v.goal)) * 0.86; }
  update(v, { me, first, events }) {
    const { place } = this; // au fond, entre deux joueurs : il ne cache aucune carte
    const n = v.players.length; const a = YAW + Math.PI - (n % 2 ? 0 : Math.PI / n); const spot = new Vector3(Math.sin(a) * 2.75, TABLE_H, Math.cos(a) * 2.75); this.gauge.position.copy(spot);
    const y = this.depth(v); const from = this.sub.position.y; this.dive?.stop();
    if (first || from === y) this.sub.position.set(0, y, 0.06); else this.dive = place.anim.run(1400, (k) => this.sub.position.set(0, from + (y - from) * k, 0.06), { easing: ease.inOut });
    return this.sync({ ...v, round: v.dives }, layout(v, me), { first, dealt: events.some((e) => e.type === 'dive'), from: spot });
  }
  /** Onde du sonar autour d'un joueur */
  pulse(pid) { const s = this.place.seats.get(pid); if (!s) return; const p = inFront(s, 2.4, s.i === 0 ? 1.35 : -1.15); this.ping.position.set(p.x, TABLE_H + 0.12, p.z); this.ping.visible = true; this.place.anim.run(1100, (k) => { this.ping.scale.setScalar(0.3 + k * 2.2); if (k >= 1) this.ping.visible = false; }); }
  dispose() { this.off(); this.dive?.stop(); super.dispose(); this.place.scene.remove(this.root); this.root.traverse((m) => { m.geometry?.dispose(); m.material?.dispose?.(); }); }
}
