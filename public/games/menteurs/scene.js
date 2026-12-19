/* SCÈNE des Dés menteurs : un gobelet par joueur, qui cache ses dés jusqu'au « Dudo ! » ; au centre, l'ardoise et
   l'enchère en cours */
import { Group, Vector3 } from '../../vendor/three.js';
import { C } from '../../engine/palette.js';
import { pixmap, textWidth } from '../../engine/pixmap.js';
import { texture } from '../../engine/textures.js';
import { build, MAP } from '../../engine/build.js';
import { steady } from '../../engine/materials.js';
import { ease } from '../../engine/anim.js';
import { Die, dieFace } from '../../engine/props/dice.js';
import { drawCup } from '../../engine/props/cup.js';
import { TABLE_H, YAW, inFront } from '../../engine/props/table.js';

const spot = (u, v, y = 0) => new Vector3((u + v) * Math.SQRT1_2, y, (v - u) * Math.SQRT1_2);
export const SLATE = spot(0, 0.25, TABLE_H); const W = 2.1; const PX = [57, 36];
const free = (o) => o.traverse((m) => { if (!m.geometry?.userData.shared) m.geometry?.dispose(); m.material?.dispose?.(); });
const memo = new Map(); const once = (k, fn) => { if (!memo.has(k)) memo.set(k, fn()); return memo.get(k); };
/** L'ardoise : « 4 × ⚄ » pendant les enchères ; quand on compte, le nombre trouvé, vert s'il suffit */
const slate = (bid, count) => once(`${bid?.qty}:${bid?.face}:${count}`, () => {
  const p = pixmap(...PX, C.nuit1).frame(0, 0, ...PX, C.nuit3).noise('craie', C.nuit2, 0.06, C.nuit1);
  if (!bid) return p.textCenter('?', 6, C.ardoise, { sx: 3, sy: 3 });
  const t = count == null ? String(bid.qty) : `${count}`; const c = C[count == null ? 'creme' : count >= bid.qty ? 'feuille' : 'orange']; p.text(t, 4, 8, c, { sx: 2, sy: 3 }); const x = 4 + textWidth(t) * 2 + 3;
  if (count == null) p.text('×', x, 15, C.creme);
  const die = dieFace(bid.face); for (let j = 0; j < 14; j++) for (let i = 0; i < 14; i++) p.rect(32 + i, 11 + j, 1, 1, die.get(i, j)); return p;
});

export class MenteursScene {
  constructor(place) {
    this.place = place; this.root = new Group(); place.scene.add(this.root); this.hands = new Map(); this.bid = '';
    const d = W * (PX[1] / PX[0]); const tilt = 0.72; this.board = new Group(); this.board.rotation.y = YAW; this.board.position.copy(SLATE); const g = new Group(); g.rotation.x = tilt; g.position.y = (d / 2) * Math.sin(tilt) + 0.08;
    this.face = steady(build((b) => b.quad([-W / 2, 0.08, d / 2], [W / 2, 0.08, d / 2], [W / 2, 0.08, -d / 2], [-W / 2, 0.08, -d / 2], MAP)).mesh({ map: slate(null), shadow: false }));
    g.add(build((b) => b.box(0, -0.06, 0, W + 0.18, 0.12, d + 0.18, { side: C.bois2, top: C.bois3 })).mesh(), this.face); this.board.add(g); this.root.add(this.board);
  }
  scale(n) { return n <= 4 ? 0.95 : n <= 6 ? 0.8 : 0.68; }
  /** Centre de la place d'un joueur : le joueur local est décalé, sa chaise ne cache pas ses dés */
  at(seat, n) { return seat.i === 0 ? inFront(seat, 2.1, -1.45) : inFront(seat, n <= 4 ? 2.25 : 2.35); }
  update(v, { prev, first }) {
    const { place } = this; const { anim } = place; const n = v.players.length; const k = this.scale(n); const shown = !!v.reveal; const waits = []; const opened = shown && !prev?.reveal && !first; const round = !first && prev && prev.round !== v.round;
    const bid = v.reveal ? v.reveal.bid : v.bid; const key = `${bid?.qty}:${bid?.face}:${v.reveal?.count}`;
    const write = () => { this.face.material.uniforms.uMap.value = texture(slate(bid, v.reveal?.count)); place.invalidate(); };
    if (!opened) write(); if (key !== this.bid && !first && bid && !shown) anim.run(260, (q) => this.board.scale.setScalar(1 + 0.12 * (1 - q)), { easing: ease.out }); this.bid = key;
    for (const p of v.players) {
      const seat = place.seats.get(p.id); if (!seat) continue; let h = this.hands.get(p.id);
      if (!h) { const cup = build((b) => drawCup(b, { kind: 'bois2' })).mesh(); h = { cup, dice: [] }; this.root.add(cup); this.hands.set(p.id, h); }
      const at = this.at(seat, n); const aside = inFront(seat, seat.i === 0 ? 2.6 : 3.2, seat.i === 0 ? -2.35 : 1.1); const here = shown ? !!p.dice?.length : p.alive; h.cup.visible = here; h.cup.scale.setScalar(k); h.run?.stop();
      if (!shown) { this.drop(h); h.cup.position.copy(at); h.cup.rotation.set(0, seat.angle, 0); if (round && here) { const i = seat.i; h.run = anim.run(760, (q) => { const a = Math.sin(q * Math.PI); h.cup.position.set(at.x + Math.sin(q * 60 + i) * 0.07 * a, at.y + Math.abs(Math.sin(q * 34 + i)) * 0.16 * a, at.z + Math.cos(q * 52 + i) * 0.07 * a); }); waits.push(h.run); } continue; }
      if (!here) continue;
      if (!h.dice.length) { const size = 0.52 * k; const per = p.dice.length > 3 ? 3 : p.dice.length; const rows = Math.ceil(p.dice.length / per); p.dice.forEach((x, i) => { const row = Math.floor(i / per); const cols = row === rows - 1 ? p.dice.length - row * per : per; const o = spot(((i % per) - (cols - 1) / 2) * size * 1.18, (row - (rows - 1) / 2) * size * 1.35); const die = new Die({ size, value: x }); die.place(new Vector3(at.x + o.x, TABLE_H + 0.004, at.z + o.z), x, YAW); this.root.add(die.object); h.dice.push({ die, x }); }); }
      const r = v.reveal; const light = () => { for (const { die, x } of h.dice) { const hit = x === r.bid.face || (r.bid.face !== 1 && !r.palifico && x === 1); die.object.material.uniforms.uLift.value = hit ? 1 : -1; } place.invalidate(); };
      if (opened) { h.run = anim.run(700, (q) => { const a = Math.sin(Math.min(1, q) * Math.PI); h.cup.position.lerpVectors(at, aside, q * q); h.cup.position.y = TABLE_H + a * 1.5; h.cup.rotation.set(a * 0.5, seat.angle, 0); }, { delay: 120 + seat.i * 90, easing: ease.inOut }); waits.push(h.run.then(light)); } else { h.cup.position.copy(aside); h.cup.rotation.set(0, seat.angle, 0); light(); }
    }
    place.invalidate(); return Promise.all(waits).then(() => { if (opened) write(); });
  }
  drop(h) { for (const { die } of h.dice) { this.root.remove(die.object); die.dispose(); } h.dice = []; }
  dispose() { for (const h of this.hands.values()) { h.run?.stop(); this.drop(h); } this.place.scene.remove(this.root); free(this.root); }
}
