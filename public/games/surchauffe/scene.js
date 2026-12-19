/* SCÈNE de Surchauffe : le fourneau au centre rougeoie avec le risque de celui qui hésite ; les cartes de chacun devant
   lui, à la vue de tous ; la pioche à côté */
import { Group, Vector3 } from '../../vendor/three.js';
import { C } from '../../engine/palette.js';
import { build } from '../../engine/build.js';
import { Director } from '../../engine/director.js';
import { Card, makeDeck } from '../../engine/props/card.js';
import { TABLE_H, YAW, inFront } from '../../engine/props/table.js';
import { face, BACK } from './faces.js';
import { heat, layout } from './present.js';

const spot = (u, v, y = TABLE_H) => new Vector3((u + v) * Math.SQRT1_2, y, (v - u) * Math.SQRT1_2);
export const DECK = spot(-0.5, 0.5); export const STOVE = spot(0.5, 0.35); export const ACTION = spot(0, 1.6, TABLE_H + 0.02);
const free = (o) => o.traverse((m) => { if (!m.geometry?.userData.shared) m.geometry?.dispose(); m.material?.dispose?.(); });

export class SurchauffeScene {
  constructor(place) {
    this.place = place; this.director = new Director(place); this.root = new Group(); place.scene.add(this.root); this.heat = 0.1;
    const stove = new Group(); stove.position.copy(STOVE); stove.rotation.y = YAW;
    stove.add(build((b) => { b.cyl(0, 0, 0, 0.5, 0.46, 0.14, 10, C.bois3, { top: C.laiton }); for (let i = 0; i < 5; i++) b.at(0, 0, 0, { ry: (i / 5) * Math.PI * 2 + 0.3 }, () => b.box(0.42, 0.14, 0, 0.06, 0.62, 0.1, C.bois0)); b.cyl(0, 0.76, 0, 0.5, 0.36, 0.14, 10, C.bois3, { top: C.laiton }); b.cyl(0, 0.9, 0, 0.15, 0.12, 0.16, 8, C.laiton); }).mesh());
    this.fire = build((b) => { b.glow(1, () => { b.cyl(0, 0.14, 0, 0.26, 0.36, 0.3, 10, C.orange, { open: true }); b.cyl(0, 0.44, 0, 0.36, 0.26, 0.32, 10, C.laiton, { open: true }); }); }).mesh({ shadow: false }); stove.add(this.fire); this.root.add(stove);
    this.off = place.onFrame((dt, t) => { const p = 0.1 + this.heat * 1.1; this.fire.material.uniforms.uPower.value = p * (place.reduced ? 1 : 0.92 + Math.sin(t * (4 + this.heat * 8)) * 0.08); });
  }
  scale(n) { return n <= 4 ? 0.92 : n <= 6 ? 0.72 : 0.6; }
  pose(o) {
    if (!o.pid) return { x: ACTION.x, y: ACTION.y, z: ACTION.z, yaw: 0, up: true };
    const { seats } = this.place; const s = seats.get(o.pid); const n = seats.size; const k = this.scale(n); const per = n <= 4 ? 4 : 5; const rows = Math.ceil(o.n / per); const row = Math.floor(o.k / per); const cols = row === rows - 1 ? o.n - row * per : per;
    // cartes face à la caméra, en rangs : la colonne de gauche, où se lit la valeur, dépasse toujours
    const p = inFront(s, n <= 4 ? 2.12 : 2.2); const u = ((o.k % per) - (cols - 1) / 2) * 0.47 * k; const v = (row - (rows - 1) / 2) * 0.8 * k; const d = spot(u, v, 0);
    return { x: p.x + d.x, y: TABLE_H + 0.006 + o.k * 0.013, z: p.z + d.z, yaw: 0, up: true };
  }
  update(v, { me, first }) {
    const { place } = this; const n = v.players.length; const k = this.scale(n); this.heat = heat(v);
    const plain = (k * place.view().ppu) / 30 < 0.72; const h = Math.ceil(v.deckCount / 8); if (h !== this.height) { this.height = h; this.dropDeck(); if (h) { this.deck = makeDeck(h * 2.4, BACK); this.deck.scale.setScalar(0.8); this.deck.position.copy(DECK); this.deck.rotation.y = YAW + 0.06; place.scene.add(this.deck); } }
    const top = TABLE_H + 0.1 + (this.deck ? this.deck.userData.height * 0.8 : 0); const from = { x: DECK.x, y: top, z: DECK.z, yaw: 0, up: false }; let fresh = 0;
    const done = this.director.sync(layout(v, me).map((o) => ({ id: o.id, face: face(o.card, plain && !!o.pid), pose: this.pose(o), from: first ? null : from, delay: this.director.get(o.id) ? 0 : 160 * fresh++, make: () => { const c = new Card(face(o.card, plain && !!o.pid), BACK); c.object.scale.setScalar(o.pid ? k : 1); return c; } })), { instant: first, exit: () => ({ x: STOVE.x, y: TABLE_H + 0.5, z: STOVE.z, yaw: 0.4, up: true }) }); // rendues au fourneau
    for (const o of layout(v, me)) this.director.get(o.id)?.fade(!!o.out);
    place.invalidate(); return done;
  }
  dropDeck() { if (!this.deck) return; this.place.scene.remove(this.deck); free(this.deck); this.deck = null; }
  dispose() { this.off(); this.director.clear(); this.dropDeck(); this.place.scene.remove(this.root); free(this.root); }
}
