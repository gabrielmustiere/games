/* SCÈNE du 8 américain : talon, défausse un peu en désordre, flèches du sens de jeu sur le tapis, enseigne au fond */
import { Group, Vector3 } from '../../vendor/three.js';
import { C } from '../../engine/palette.js';
import { build, MAP } from '../../engine/build.js';
import { rng } from '../../engine/rng.js';
import { texture } from '../../engine/textures.js';
import { makeDeck, CARD } from '../../engine/props/card.js';
import { TABLE_H, YAW } from '../../engine/props/table.js';
import { TrickScene, Y } from '../common/tricks.js';
import { face, BACK, board } from './faces.js';
import { layout } from './present.js';

/** Point de la table vu de la caméra : u vers la droite, v vers le bas de l'écran */
const spot = (u, v, y = TABLE_H) => new Vector3((u + v) * Math.SQRT1_2, y, (v - u) * Math.SQRT1_2);
export const TALON = spot(-0.68, 0); export const PILE = spot(0.68, 0);
const KEPT = 5; // cartes visibles sous celle du dessus
const free = (o) => o.traverse((m) => { if (!m.geometry?.userData.shared) m.geometry?.dispose(); m.material?.dispose?.(); });

export class HuitScene extends TrickScene {
  constructor(place) {
    super(place, { face, back: BACK }); this.root = new Group(); place.scene.add(this.root); this.pile = []; this.n = 0;
    // deux rondes de flèches, une par sens : on montre celle qui compte
    this.arrows = [1, -1].map((d) => { const m = build((b) => { b.ring(0, 0, 0, 1.5, 1.56, 32, C.laiton); for (let i = 0; i < 6; i++) b.at(0, 0.002, 0, { ry: ((i + 0.5) / 6) * Math.PI * 2 }, () => b.quad([1.25, 0, 0], [1.81, 0, 0], [1.53, 0, -0.52 * d], [1.53, 0, -0.52 * d], C.lueur)); }).mesh({ double: true, shadow: false }); m.position.y = TABLE_H + 0.012; this.root.add(m); return m; });
    this.sign = new Group(); this.sign.rotation.y = YAW;
    this.screen = build((b) => b.quad([-0.65, 0.42, 0.07], [0.65, 0.42, 0.07], [0.65, 1.42, 0.07], [-0.65, 1.42, 0.07], MAP)).mesh({ map: board('S', 0), shadow: false }); this.screen.material.uniforms.uGlow.value = 0.5;
    this.sign.add(build((b) => { b.cyl(0, 0, 0, 0.36, 0.32, 0.1, 10, C.bois2, { top: C.laiton }); b.box(0, 0.1, 0, 0.1, 0.3, 0.08, C.laiton); b.box(0, 0.36, 0, 1.44, 1.12, 0.12, { side: C.bois3, front: C.laiton, top: C.laiton }); }).mesh(), this.screen);
    this.root.add(this.sign);
    this.off = place.onFrame((dt) => { if (!place.reduced) for (const [i, m] of this.arrows.entries()) m.rotation.y += (dt / 1000) * (i ? -0.22 : 0.22); });
  }
  pose(o) {
    if (o.at !== 'pile') return super.pose(o);
    const r = rng(o.id); const top = o.k === this.pile.length - 1;
    return { x: PILE.x + (top ? 0 : r.range(-0.09, 0.09)), y: Y + o.k * CARD.t * 0.8, z: PILE.z + (top ? 0 : r.range(-0.09, 0.09)), yaw: top ? r.range(-0.05, 0.05) : r.range(-0.4, 0.4), up: true };
  }
  /** by : qui vient de poser la carte du dessus */
  update(v, { me, first, events, by }) {
    const { place } = this; const n = v.players.length; const fresh = first || v.manche !== this.manche; this.manche = v.manche;
    if (fresh) this.pile = [];
    if (this.pile.at(-1)?.card !== v.top) this.pile.push({ id: `p${this.n++}:${v.top}`, card: v.top, pid: by }); // deux cartes pareilles de suite : jamais, chaque jeu est numéroté
    this.pile = this.pile.slice(-KEPT);
    const a = YAW + Math.PI - (n % 2 ? 0 : Math.PI / n); this.sign.position.set(Math.sin(a) * 2.85, TABLE_H, Math.cos(a) * 2.85);
    this.screen.material.uniforms.uMap.value = texture(board(v.suit, v.penalty)); this.arrows[0].visible = v.dir === -1; this.arrows[1].visible = v.dir === 1;
    const h = Math.ceil(v.deckCount / 4);
    if (h !== this.height) { this.height = h; this.dropDeck(); if (h) { this.deck = makeDeck(h * 4 * 0.6, BACK); this.deck.position.copy(TALON); this.deck.rotation.y = YAW - 0.05; place.scene.add(this.deck); } }
    const opening = this.pile.length === 1 && fresh;
    return this.sync({ round: v.manche, trick: [] }, layout(v, me, this.pile), {
      first, dealt: events.some((e) => e.type === 'manche'), from: TALON,
      start: (o) => (o.at !== 'pile' ? null : opening || !o.pid || !place.seats.has(o.pid) ? { x: TALON.x, y: TABLE_H + 0.6, z: TALON.z, yaw: 0, up: false } : this.origin(o)),
      leave: (id) => (id[0] === 'h' ? null : undefined), // la carte quitte la main au moment où elle s'envole
    }).done;
  }
  dropDeck() { if (!this.deck) return; this.place.scene.remove(this.deck); free(this.deck); this.deck = null; }
  dispose() { this.off(); super.dispose(); this.dropDeck(); this.place.scene.remove(this.root); free(this.root); }
}
