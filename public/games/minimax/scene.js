/* SCÈNE de Minimax : un pupitre par joueur, incliné vers la caméra ; au centre la pioche, la défausse et la carte piochée */
import { Group, Quaternion, Vector3, Euler } from '../../vendor/three.js';
import { C } from '../../engine/palette.js';
import { Pixmap } from '../../engine/pixmap.js';
import { texture } from '../../engine/textures.js';
import { build, MAP } from '../../engine/build.js';
import { steady } from '../../engine/materials.js';
import { TABLE_H, YAW, inFront } from '../../engine/props/table.js';
import { flat, rack, RACK } from './faces.js';
import { Desks, spot } from '../common/desk.js';
import { board, moves } from './present.js';

export const DECK = spot(-0.56, 0.15); export const DISCARD = spot(0.56, 0.15); export const DRAWN = spot(0, 1.2, TABLE_H + 0.12);
const T = 0.09; // épaisseur d'une tuile
const FLAT = new Quaternion().setFromEuler(new Euler(0, YAW, 0)); const HIDE = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI);
const free = (o) => o.traverse((m) => { m.geometry?.dispose(); m.material?.dispose?.(); });
const sheets = new Map(); const sheet = (v) => { if (!sheets.has(v)) sheets.set(v, new Pixmap(56, 36).blit(flat(v), 0, 0).blit(flat(null), 28, 0)); return sheets.get(v); };

/** Tuile à deux faces, recto vers le haut */
function makeTile(v) {
  const w = 0.475; const d = 0.475;
  const m = build((b) => { b.quad([-w, T / 2, d], [w, T / 2, d], [w, T / 2, -d], [-w, T / 2, -d], MAP, [0, 0, 0.5, 1]); b.quad([-w, -T / 2, -d], [w, -T / 2, -d], [w, -T / 2, d], [-w, -T / 2, d], MAP, [0.5, 0, 1, 1]); for (const [x, z, x2, z2] of [[-w, d, w, d], [w, d, w, -d], [w, -d, -w, -d], [-w, -d, -w, d]]) b.quad([x, -T / 2, z], [x2, -T / 2, z2], [x2, T / 2, z2], [x, T / 2, z], C.papier1); }).mesh({ map: sheet(v) });
  m.quaternion.copy(FLAT); return steady(m);
}
export class MinimaxScene {
  constructor(place) {
    this.place = place; this.root = new Group(); place.scene.add(this.root); this.desks = new Desks(place, this.root, { w: RACK.w, h: RACK.h, draw: (cells, sharp) => rack(cells || Array(12).fill(null), sharp) });
    this.mat = build((b) => b.at(0, TABLE_H, 0, { ry: YAW }, () => { for (const x of [-0.56, 0.56]) { b.box(x, 0, 0.15, 1.08, 0.03, 1.1, { side: C.bois1, top: C.bois2 }); b.box(x, 0.03, 0.15, 1, 0.005, 1, C.bois0); } })).mesh(); this.root.add(this.mat);
    this.deck = build((b) => b.box(0, 0, 0, 0.95, 1, 0.95, { side: C.papier0, top: C.nuit3 })).mesh(); this.deck.quaternion.copy(FLAT); this.deckTop = makeTile(null);
    this.discard = makeTile(0); this.discard.position.copy(DISCARD).setY(TABLE_H + 0.12); this.drawn = makeTile(0); this.drawn.position.copy(DRAWN);
    this.root.add(this.deck, this.deckTop, this.discard, this.drawn);
  }
  /** Centre d'une case du pupitre, dans la salle */
  cellAt(r, i) { const { tw, th } = RACK; return this.desks.point(r, 1 + (i % 4) * (tw + 1) + tw / 2, 1 + Math.floor(i / 4) * (th + 1) + th / 2); }
  set(mesh, v) { mesh.material.uniforms.uMap.value = texture(sheet(v)); }
  /** Une tuile vole d'un point à l'autre ; s0, s1 : échelles ; flip : elle se retourne en chemin */
  fly(v, from, to, { s0 = 1, s1 = 1, flip = false, tilt0 = 0, tilt1 = 0, ms = 560, delay = 0, lift = 0.7 } = {}) {
    const m = makeTile(v); this.root.add(m); m.visible = false; const q = new Quaternion(); const e = new Euler(0, 0, 0, 'YXZ');
    const run = this.place.anim.run(ms, (k) => { m.visible = true; const g = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; m.position.lerpVectors(from, to, g); m.position.y += Math.sin(g * Math.PI) * lift; m.scale.setScalar(s0 + (s1 - s0) * g); m.quaternion.setFromEuler(e.set(tilt0 + (tilt1 - tilt0) * g, YAW, 0)); if (flip) m.quaternion.multiply(q.identity().slerp(HIDE, 1 - g)); }, { delay, easing: (k) => k });
    return run.then(() => { this.root.remove(m); m.geometry.dispose(); m.material.dispose(); });
  }
  /** me : joueur local assis ; sa grille est dans l'interface, pas sur la table */
  update(v, { prev, first, me }) {
    const { place } = this; const n = v.players.length; const list = first ? [] : moves(prev, v); const waits = [];
    const h = Math.max(0.1, v.deckCount * 0.0045); this.deck.visible = this.deckTop.visible = v.deckCount > 0; this.deck.scale.y = h; this.deck.position.copy(DECK).setY(TABLE_H + 0.03); this.deckTop.position.copy(DECK).setY(TABLE_H + 0.03 + h + T / 2); this.deckTop.quaternion.copy(FLAT);
    const local = (pid) => inFront(place.seats.get(pid), 4.2).setY(TABLE_H + 0.5);
    for (const p of v.players) {
      const seat = place.seats.get(p.id); if (!seat) continue; const cells = board(p); const mine = list.filter((m) => m.pid === p.id); const r = p.id === me ? null : this.desks.put(p.id, seat, n);
      if (r && (!r.data || !mine.length)) this.desks.show(r, cells);
      const go = [];
      for (const m of mine) {
        const at = r ? this.cellAt(r, m.cell) : local(p.id); const s = r ? 0.5 * r.g.scale.x : 0.6; const tilt = r ? this.desks.tilt : 0;
        if (m.kind === 'flip') { if (r) go.push(this.fly(m.v, at, at, { s0: s, s1: s, flip: true, tilt0: tilt, tilt1: tilt, ms: 420, lift: 0.5, delay: go.length * 60 })); } else if (m.kind === 'swap') go.push(this.fly(m.v, m.from === 'drawn' ? DRAWN : DISCARD, at, { s1: s, tilt1: tilt })); else if (m.v != null) go.push(this.fly(m.v, at, DISCARD.clone().setY(TABLE_H + 0.14), { s0: s, tilt0: tilt, delay: 520, lift: 1.1 }));
      }
      // la tuile rendue part vers la défausse pendant que l'autre arrive
      if (mine.some((m) => m.kind === 'swap') && v.discardTop != null) { const m = mine.find((x) => x.kind === 'swap'); const at = r ? this.cellAt(r, m.cell) : local(p.id); go.push(this.fly(v.discardTop, at, DISCARD.clone().setY(TABLE_H + 0.14), { s0: r ? 0.5 * r.g.scale.x : 0.6, tilt0: r ? this.desks.tilt : 0, lift: 1 })); }
      if (go.length) { const done = Promise.all(go).then(() => { if (r) this.desks.show(r, board((this.view || v).players.find((x) => x.id === p.id) || p)); }); waits.push(done); }
    }
    this.view = v; const land = () => { if (this.view !== v) return; this.discard.visible = v.discardTop != null; if (v.discardTop != null) this.set(this.discard, v.discardTop); place.invalidate(); };
    if (waits.length) Promise.all(waits).then(land); else land();
    const fresh = v.drawn != null && (!prev || prev.drawn == null || prev.turn !== v.turn) && !first; this.drawn.visible = v.drawn != null && !fresh; if (v.drawn != null) this.set(this.drawn, v.drawn);
    if (fresh) waits.push(this.fly(v.drawn, this.deckTop.position.clone(), DRAWN, { flip: true, ms: 480 }).then(() => { if (this.view === v) { this.drawn.visible = true; place.invalidate(); } }));
    place.invalidate(); return Promise.all(waits);
  }
  dispose() { this.place.scene.remove(this.root); free(this.root); }
}
