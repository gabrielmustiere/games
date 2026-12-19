/* SCÈNE de Palette : les pots de pigments, la palette du peintre au centre, et le plateau de chacun sur son pupitre */
import { Group } from '../../vendor/three.js';
import { C } from '../../engine/palette.js';
import { build } from '../../engine/build.js';
import { steady } from '../../engine/materials.js';
import { ease } from '../../engine/anim.js';
import { TABLE_H, YAW, inFront } from '../../engine/props/table.js';
import { Desks, spot } from '../common/desk.js';
import { HUE, BOARD, board } from './faces.js';
import { taken } from './present.js';

const S = 0.24; export const CENTER = spot(0, 1.72); const ROWS = { 5: [2, 3], 7: [2, 3, 2], 9: [3, 3, 3] };
const free = (o) => o.traverse((m) => { if (!m.geometry?.userData.shared) m.geometry?.dispose(); m.material?.dispose?.(); });
const cube = (b, x, z, c, y = 0) => b.box(x, y, z, S, S * 0.8, S, { side: C[HUE[c][1]], top: C[HUE[c][0]] });

export class PaletteScene {
  constructor(place) { this.place = place; this.root = new Group(); place.scene.add(this.root); this.desks = new Desks(place, this.root, { ...BOARD, draw: board }); }
  /** Centre d'un pot, dans la salle */
  potAt(i, n = this.n) { const rows = ROWS[n] || [n]; let r = 0; let k = i; while (k >= rows[r]) { k -= rows[r]; r++; } return spot((k - (rows[r] - 1) / 2) * 0.74, -0.42 + (r + (3 - rows.length) / 2) * 0.68); }
  bowls(n) {
    if (this.n === n) return; this.n = n; if (this.base) { this.root.remove(this.base); free(this.base); }
    this.base = build((b) => { for (let i = 0; i < n; i++) { const p = this.potAt(i, n); b.cyl(p.x, TABLE_H, p.z, 0.3, 0.35, 0.1, 10, C.papier1, { top: C.creme }); }
      b.at(CENTER.x, TABLE_H, CENTER.z, { ry: YAW }, () => { b.box(0, 0, 0, 2.3, 0.07, 1, { side: C.bois2, top: C.bois3 }); b.box(1, 0, 0.2, 0.22, 0.075, 0.3, C.bois0); }); }).mesh(); this.root.add(this.base);
  }
  /** Tous les pigments posés, en un seul maillage */
  lay(pots, center, brush) {
    if (this.paint) { this.root.remove(this.paint); free(this.paint); }
    this.paint = steady(build((b) => {
      pots.forEach((pot, i) => { const p = this.potAt(i); b.at(p.x, TABLE_H + 0.1, p.z, { ry: YAW }, () => pot.forEach((c, k) => cube(b, (k % 2 ? 1 : -1) * 0.135, (k > 1 ? 1 : -1) * 0.135, c))); });
      b.at(CENTER.x, TABLE_H + 0.07, CENTER.z, { ry: YAW }, () => { const list = [...center].sort((a, z) => a - z); list.forEach((c, k) => { const layer = Math.floor(k / 18); const j = k % 18; cube(b, -0.98 + (j % 6) * 0.29 + layer * 0.14, -0.3 + Math.floor(j / 6) * 0.3, c, layer * S * 0.8); }); if (brush) b.at(0.92, 0, -0.15, { ry: 0.5 }, () => { b.box(0, 0, 0, 0.07, 0.07, 0.6, C.bois1); b.box(0, 0, -0.36, 0.1, 0.09, 0.14, C.laiton); b.box(0, 0, -0.5, 0.12, 0.1, 0.18, C.rouge); }); });
    }).mesh()); this.root.add(this.paint); this.place.invalidate();
  }
  fly(c, from, to, delay) { const { anim } = this.place; const m = steady(build((b) => cube(b, 0, 0, c)).mesh()); m.rotation.y = YAW; m.visible = false; this.root.add(m); return anim.run(460, (k) => { m.visible = true; m.position.lerpVectors(from, to, k); m.position.y += Math.sin(k * Math.PI) * 0.9; }, { delay, easing: ease.inOut }).then(() => { this.root.remove(m); free(m); }); }
  update(v, { prev, first, me }) {
    const { place } = this; const n = v.players.length; this.bowls(v.pots.length); this.view = v; const move = first ? null : taken(prev, v); const runs = [];
    for (const p of v.players) { const seat = place.seats.get(p.id); if (seat && p.id !== me) { const d = this.desks.put(p.id, seat, n); if (!move || move.pid !== p.id) this.desks.show(d, p); } }
    const land = () => { if (this.view !== v) return; this.lay(v.pots, v.center, v.brush === 'center'); for (const p of v.players) { const d = this.desks.get(p.id); if (d) this.desks.show(d, p); } };
    if (!move) { land(); if (!first && prev && prev.round !== v.round) { const m = this.paint; runs.push(place.anim.run(520, (k) => { m.position.y = (1 - k) * 1.8; }, { easing: ease.bounce })); } return Promise.all(runs); }
    const seat = place.seats.get(move.pid); const from = (move.source === 'center' ? CENTER.clone() : this.potAt(move.source)).setY(TABLE_H + 0.2); const desk = this.desks.get(move.pid); const to = desk ? this.desks.point(desk, 14, 16) : inFront(seat, 4).setY(TABLE_H + 0.4);
    const before = move.source === 'center' ? v.center : prev.center; this.lay(v.pots, before, prev.brush === 'center' && v.brush === 'center');
    for (let i = 0; i < move.n; i++) runs.push(this.fly(move.color, from, to, i * 60)); move.rest.forEach((c, i) => runs.push(this.fly(c, from, CENTER.clone().setY(TABLE_H + 0.1), 120 + i * 60)));
    return Promise.all(runs).then(land);
  }
  dispose() { this.view = null; this.place.scene.remove(this.root); free(this.root); }
}
