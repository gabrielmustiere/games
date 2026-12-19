/* SCÈNE de Mutinerie : la carte marine et son navire au centre, la poudre et sa mèche derrière, et devant chacun son
   jeton de vote, son pavillon d'équipage, sa carte d'expédition ou le tricorne du capitaine */
import { Group } from '../../vendor/three.js';
import { C } from '../../engine/palette.js';
import { texture } from '../../engine/textures.js';
import { build, MAP, asMesh } from '../../engine/build.js';
import { material, steady } from '../../engine/materials.js';
import { ease } from '../../engine/anim.js';
import { Director } from '../../engine/director.js';
import { Card } from '../../engine/props/card.js';
import { tokenGeometry } from '../../engine/props/token.js';
import { TABLE_H, YAW, inFront } from '../../engine/props/table.js';
import { spot } from '../common/desk.js';
import { BACK, CHART, chart, mission } from './faces.js';
import { isles } from './present.js';

const W = 3.5; const D = W * (CHART.h / CHART.w); export const MAP_AT = spot(0, 0.12); const TOP = TABLE_H + 0.06;
export const isleAt = (q) => { const [x, y] = CHART.at[q]; return spot((x / CHART.w - 0.5) * W, 0.12 + (y / CHART.h - 0.5) * D, TOP); }; export const KEG = spot(-1.42, -1.16);
const free = (o) => o.traverse((m) => { if (!m.geometry?.userData.shared) m.geometry?.dispose(); m.material?.dispose?.(); });

export class MutinerieScene {
  constructor(place) {
    this.place = place; this.root = new Group(); place.scene.add(this.root); this.director = new Director(place, { parent: this.root }); this.seats = new Map(); this.mat = material();
    this.sheet = steady(build((b) => b.quad([-W / 2, 0.05, D / 2], [W / 2, 0.05, D / 2], [W / 2, 0.05, -D / 2], [-W / 2, 0.05, -D / 2], MAP)).mesh({ map: chart([0, 1, 2, 3, 4].map(() => ({ state: 'loin' }))), shadow: false }));
    const g = new Group(); g.add(build((b) => b.box(0, 0.006, 0, W + 0.08, 0.04, D + 0.08, C.papier0)).mesh(), this.sheet); for (const x of [-1, 1]) g.add(build((b) => b.box((x * (W + 0.1)) / 2, 0, 0, 0.14, 0.13, D + 0.2, { side: C.bois2, top: C.bois3 })).mesh()); g.position.copy(MAP_AT); g.rotation.y = YAW; this.root.add(g);
    this.ship = build((b) => { b.box(0, 0.04, 0, 0.5, 0.12, 0.2, { side: C.bois1, top: C.bois3 }); b.box(-0.2, 0.16, 0, 0.12, 0.08, 0.2, C.bois2); b.box(0.29, 0.1, 0, 0.1, 0.06, 0.1, C.bois1); b.box(0, 0.16, 0, 0.04, 0.5, 0.04, C.bois0); b.box(0.02, 0.26, 0.01, 0.3, 0.28, 0.03, C.creme); b.box(0.07, 0.62, 0, 0.14, 0.07, 0.02, C.rouge); }).mesh(); this.ship.rotation.y = YAW; this.root.add(this.ship);
    this.hat = build((b) => { b.cyl(0, 0, 0, 0.36, 0.4, 0.07, 3, C.laiton, { top: C.nuit2 }); b.cyl(0, 0.07, 0, 0.17, 0.14, 0.16, 8, C.nuit2, { top: C.nuit3 }); b.box(0, 0.09, 0.17, 0.08, 0.08, 0.02, C.rouge); }).mesh(); this.hat.scale.setScalar(0.95); this.root.add(this.hat);
  }
  /** Coffre ou épave sur chaque île visitée, baril et mèche */
  props(v) {
    if (this.extra) { this.root.remove(this.extra); free(this.extra); }
    this.extra = build((b) => {
      v.results.forEach((r, q) => { const p = isleAt(q); b.at(p.x, TOP, p.z, { ry: YAW }, () => { if (r.ok) { b.box(0, 0, -0.16, 0.34, 0.16, 0.22, { side: C.bois2, top: C.laiton }); b.box(0, 0.16, -0.26, 0.34, 0.12, 0.05, C.bois1); b.glow(0.5, () => b.box(0, 0.16, -0.15, 0.24, 0.05, 0.14, C.lueur)); } else { b.cyl(0, 0, -0.16, 0.15, 0.17, 0.14, 8, C.nuit1, { top: C.nuit0 }); b.glow(0.9, () => b.cyl(0, 0.1, -0.16, 0.08, 0.02, 0.2, 5, C.orange)); } }); });
      const boom = v.reason === 'refus'; b.at(KEG.x, TABLE_H, KEG.z, { ry: YAW }, () => {
        if (boom) b.glow(1, () => b.cyl(0, 0, 0, 0.5, 0.1, 0.7, 7, C.orange, { top: C.lueur })); else { b.cyl(0, 0, 0, 0.2, 0.24, 0.2, 10, C.bois1); b.cyl(0, 0.2, 0, 0.24, 0.2, 0.2, 10, C.bois1, { top: C.bois2 }); b.ring(0, 0.41, 0, 0.1, 0.15, 10, C.nuit0); }
        for (let i = 0; i < v.maxRefusals; i++) { const burnt = i >= v.maxRefusals - v.refusals; b.box(0.36 + i * 0.22, 0, 0, 0.18, 0.05, 0.07, C[burnt ? 'nuit0' : 'creme']); } // la mèche brûle vers le baril
        if (v.refusals && !boom) b.glow(1, () => b.cyl(0.36 + (v.maxRefusals - v.refusals) * 0.22 - 0.08, 0.02, 0, 0.09, 0.01, 0.28, 5, C.orange, { top: C.lueur }));
      });
    }).mesh(); this.root.add(this.extra);
  }
  /** Le petit matériel d'un joueur */
  kit(pid) {
    let k = this.seats.get(pid); if (k) return k;
    k = { token: asMesh(tokenGeometry('bois3', 0.24), this.mat), flag: build((b) => { b.cyl(0, 0, 0, 0.13, 0.15, 0.05, 8, C.bois1); b.box(0, 0.05, 0, 0.04, 0.6, 0.04, C.bois3); b.box(0.17, 0.42, 0, 0.3, 0.2, 0.03, C.lune); b.box(0.17, 0.49, 0.02, 0.3, 0.05, 0.01, C.creme); }).mesh(), vote: null };
    k.token.visible = k.flag.visible = false; k.flag.rotation.y = YAW; this.root.add(k.token, k.flag); this.seats.set(pid, k); return k;
  }
  items(v) { return v.phase !== 'mission' ? [] : v.players.filter((p) => p.played).map((p) => { const s = this.place.seats.get(p.id); const q = inFront(s, 2.1); return { id: `m:${p.id}`, face: BACK, pose: { x: q.x, y: TOP, z: q.z, yaw: s.angle - YAW, up: false }, from: { ...inFront(s, 3), y: TABLE_H + 0.6, yaw: s.angle - YAW, up: false }, make: () => { const c = new Card(BACK, BACK); c.object.scale.setScalar(0.52); return c; } }; }); }
  update(v, { prev, first }) {
    const { place } = this; const { anim } = place; const run = (this.run = {}); const fresh = !first && prev && v.results.length > prev.results.length ? v.results.at(-1) : null; const waits = [];
    for (const p of v.players) {
      const s = place.seats.get(p.id); const k = this.kit(p.id); const local = s.i === 0; const crew = v.crew.includes(p.id) && v.phase !== 'over'; const last = (v.phase === 'pick' || v.phase === 'mission') && v.lastVote ? v.lastVote.votes[p.id] : null; const vote = v.phase === 'vote' ? (p.voted ? 'bois3' : null) : last == null ? null : last ? 'laiton' : 'rouge';
      k.token.position.copy(inFront(s, 2.62, local ? -1 : -0.5)); if (vote !== k.vote) { k.vote = vote; k.token.visible = !!vote; if (vote) { k.token.geometry = tokenGeometry(vote, 0.24); if (!first) { const y = TABLE_H; anim.run(340, (q) => { k.token.position.y = y + Math.sin(q * Math.PI) * 0.6; k.token.rotation.x = v.phase === 'vote' ? 0 : (1 - q) * Math.PI; }, { delay: s.i * 50, easing: ease.out }); } } }
      k.flag.position.copy(inFront(s, 2.62, local ? 1 : 0.42)); if (crew !== k.flag.visible) { k.flag.visible = crew; if (crew && !first) { const at = k.flag.position.y; anim.run(360, (q) => { k.flag.position.y = at + (1 - q) * 1.2; }, { delay: s.i * 40, easing: ease.bounce }); } }
    }
    const cap = place.seats.get(v.captain); const to = inFront(cap, 2.95, cap.i === 0 ? -0.4 : 0); this.hat.visible = v.phase !== 'over';
    if (first || !prev || prev.captain === v.captain) { this.sail?.stop(); this.hat.position.copy(to); } else { const a = this.hat.position.clone(); this.sail?.stop(); this.sail = anim.run(620, (q) => { this.hat.position.lerpVectors(a, to, q); this.hat.position.y = TABLE_H + Math.sin(q * Math.PI) * 1.3; }, { easing: ease.inOut }); }
    const settle = () => {
      if (this.run !== run) return; this.sheet.material.uniforms.uMap.value = texture(chart(isles(v))); this.props(v); const there = isleAt(Math.min(v.quest, 4)); there.add(spot(0, 0.36, 0)); this.trip?.stop();
      if (first || !prev || prev.quest === v.quest) this.ship.position.copy(there); else { const a = this.ship.position.clone(); this.trip = anim.run(1100, (q) => { this.ship.position.lerpVectors(a, there, q); this.ship.position.y = TOP + Math.abs(Math.sin(q * Math.PI * 4)) * 0.05; }, { easing: ease.inOut }); } place.invalidate();
    };
    if (!fresh || place.reduced) { settle(); this.director.sync(this.items(v), { instant: first }); place.invalidate(); return Promise.resolve(); }
    // les cartes de l'équipage se mélangent au-dessus de la carte marine, puis se retournent une à une
    const n = fresh.cards.length; const pose = (i, up) => { const p = spot((i - (n - 1) / 2) * 0.66, 0.12); return { x: p.x, y: TOP + 0.75, z: p.z, yaw: 0, tilt: 0.5, up }; }; const make = () => { const c = new Card(BACK, BACK); c.object.scale.setScalar(0.62); return c; }; const centre = { ...spot(0, 0.12), y: TOP + 0.7, yaw: 0, up: false };
    const row = (up) => fresh.cards.map((x, i) => ({ id: `r:${i}`, face: up ? mission(x) : BACK, pose: pose(i, up), from: centre, delay: up ? i * 260 : 0, make })); this.director.sync(row(false), { exit: () => centre });
    return anim.wait(620).then(() => (this.run === run ? this.director.sync(row(true)) : null)).then(() => { const held = anim.wait(900); if (this.run === run) held.then(() => { if (this.run === run) { this.director.sync(this.items(v), { exit: (id, p) => ({ ...p, ...isleAt(v.results.length - 1), tilt: 0 }) }); settle(); } }); });
  }
  dispose() { this.run = null; this.director.clear(); this.place.scene.remove(this.root); free(this.root); this.mat.dispose(); }
}
