/* SCÈNE de Fréquence : un vieux poste de radio. Sa réglette montre l'aiguille, et la cible à qui a le droit de la voir ;
   ses voyants disent où en est la manche. Un micro est posé devant celui qui émet. */
import { Group } from '../../vendor/three.js';
import { C } from '../../engine/palette.js';
import { texture } from '../../engine/textures.js';
import { build, MAP, asMesh } from '../../engine/build.js';
import { material, steady } from '../../engine/materials.js';
import { ease } from '../../engine/anim.js';
import { tokenGeometry } from '../../engine/props/token.js';
import { TABLE_H, YAW, inFront } from '../../engine/props/table.js';
import { spot } from '../common/desk.js';
import { PANEL, panel } from './faces.js';
import { sectors } from './present.js';

const W = 3.5; const H = W * (PANEL.h / PANEL.w); const Z = 0.62; export const RADIO = spot(0, -0.35);
const free = (o) => o.traverse((m) => { if (!m.geometry?.userData.shared) m.geometry?.dispose(); m.material?.dispose?.(); });
const lampMesh = (c) => build((b) => b.glow(1, () => b.cyl(0, 0, 0, 0.09, 0.05, 0.12, 8, C[c], { top: C.creme }))).mesh({ shadow: false });

export class FrequenceScene {
  constructor(place) {
    this.place = place; this.root = new Group(); place.scene.add(this.root); this.mat = material(); this.tokens = new Map(); const g = (this.radio = new Group()); g.position.copy(RADIO); g.rotation.y = YAW; this.root.add(g);
    g.add(build((b) => {
      b.box(0, 0, 0, W + 0.5, 0.12, 1.2, C.bois0); b.box(0, 0.12, 0, W + 0.4, H + 0.72, 1.1, { side: C.bois2, top: C.bois3 }); b.box(0, 0.12, 0.55, W + 0.2, 0.42, 0.03, C.bois1);
      for (let i = 0; i < 9; i++) b.box(-0.85 + i * 0.21, 0.18, 0.575, 0.1, 0.28, 0.02, C.bois0); // haut-parleur
      for (const x of [-1.5, 1.5]) b.at(x, 0.33, 0.56, { rx: Math.PI / 2 }, () => { b.cyl(0, 0, 0, 0.17, 0.19, 0.14, 10, C.laiton, { top: C.lueur }); });
      b.box(W / 2 - 0.1, H + 0.84, -0.3, 0.05, 1.1, 0.05, C.laiton); b.box(W / 2 - 0.1, H + 1.94, -0.3, 0.11, 0.11, 0.11, C.rouge);
    }).mesh());
    const y = 0.58; this.face = steady(build((b) => b.quad([-W / 2, y, Z - 0.05], [W / 2, y, Z - 0.05], [W / 2, y + H, Z - 0.05], [-W / 2, y + H, Z - 0.05], MAP)).mesh({ map: panel([], false), shadow: false }));
    this.needle = steady(build((b) => { b.box(0, y - 0.04, Z - 0.03, 0.06, H + 0.1, 0.03, C.rouge); b.box(0, y + H, Z - 0.03, 0.14, 0.09, 0.06, C.rouge); }).mesh({ shadow: false })); this.lamps = [['air', 'rouge', -0.3], ['lock', 'laiton', 0.05]].map(([id, c, x]) => { const m = lampMesh(c); m.position.set(x - 1.2, H + 0.84, 0.2); g.add(m); return [id, m]; });
    g.add(this.face, this.needle); this.needle.position.x = this.xOf(50); this.mic = build((b) => { b.cyl(0, 0, 0, 0.18, 0.2, 0.06, 10, C.bois0, { top: C.laiton }); b.cyl(0, 0.06, 0, 0.03, 0.03, 0.4, 6, C.laiton); b.cyl(0, 0.46, 0, 0.1, 0.13, 0.12, 8, C.ardoise); b.cyl(0, 0.58, 0, 0.13, 0.07, 0.16, 8, C.verre); }).mesh(); this.root.add(this.mic);
  }
  xOf(pos) { return ((PANEL.x0 + pos + 0.5) / PANEL.w - 0.5) * W; }
  /** Amène l'aiguille à une position (0 à 100) ; l'interface l'appelle aussi pendant qu'on la glisse */
  tune(pos, instant = false) {
    if (this.pos === pos && !instant) return; this.pos = pos; const to = this.xOf(pos); const from = this.needle.position.x; this.turn?.stop(); if (instant || this.place.reduced) { this.needle.position.x = to; this.place.invalidate(); return; }
    this.turn = this.place.anim.run(160, (k) => { this.needle.position.x = from + (to - from) * k; }, { easing: ease.out });
  }
  update(v, { prev, first, pos }) {
    const { place } = this; const { anim } = place; const run = (this.run = {}); const live = v.phase !== 'clue' || v.target != null; const all = sectors(v.target, v.zones); const opened = !first && prev && v.result && !prev.result; this.tune(pos, first); this.needle.visible = v.phase !== 'clue';
    const show = (list) => { this.face.material.uniforms.uMap.value = texture(panel(list, live)); place.invalidate(); };
    for (const [id, m] of this.lamps) m.visible = id === 'air' ? v.phase === 'guess' || v.phase === 'bet' : v.phase === 'bet' || !!v.result;
    for (const p of v.players) { const s = place.seats.get(p.id); if (!s || p.team == null) continue; let t = this.tokens.get(p.id); if (!t) { t = asMesh(tokenGeometry('laiton', 0.24), this.mat); this.root.add(t); this.tokens.set(p.id, t); } t.geometry = tokenGeometry(p.team ? 'lune' : 'laiton', 0.24); t.position.copy(inFront(s, 2.75, s.i === 0 ? -0.95 : -0.35)); }
    const em = place.seats.get(v.emitter); if (em) { const to = inFront(em, 2.7, em.i === 0 ? 0.95 : 0.32); if (first || !prev || prev.emitter === v.emitter) { this.mic.position.copy(to); this.mic.rotation.y = em.angle; } else { const a = this.mic.position.clone(); this.hop?.stop(); this.hop = anim.run(620, (k) => { this.mic.position.lerpVectors(a, to, k); this.mic.position.y = TABLE_H + Math.sin(k * Math.PI) * 2; }, { easing: ease.inOut }); } }
    if (!opened || place.reduced) { show(all); return Promise.resolve(); }
    // révélation : les secteurs s'ouvrent un à un, du plus large au plus précis
    show([]); return [2, 3, 4].reduce((p, pts) => p.then(() => anim.wait(230)).then(() => { if (this.run === run) show(all.filter((s) => s.pts <= pts)); }), Promise.resolve());
  }
  dispose() { this.run = null; this.turn?.stop(); this.hop?.stop(); this.place.scene.remove(this.root); free(this.root); this.mat.dispose(); }
}
