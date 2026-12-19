/* SCÈNE du tarot africain : plis (games/common/tricks.js), carte sur le front, vies en perles de laiton, talon */
import { Vector3 } from '../../vendor/three.js';
import { makeDeck } from '../../engine/props/card.js';
import { Stack } from '../../engine/props/token.js';
import { YAW, inFront } from '../../engine/props/table.js';
import { TrickScene } from '../common/tricks.js';
import { face, BACK } from './faces.js';
import { layout } from './present.js';

export class TarotScene extends TrickScene {
  constructor(place) { super(place, { face, back: BACK }); this.lives = new Map(); }
  pose(o) {
    if (o.at !== 'front') return super.pose(o);
    const s = this.place.seats.get(o.pid); // tenue devant le front, tournée vers la table
    const p = s.pos.clone().addScaledVector(new Vector3(-Math.sin(s.angle), 0, -Math.cos(s.angle)), 0.62);
    return { x: p.x, y: 2.95, z: p.z, yaw: s.yaw - YAW, tilt: 1.42, up: true };
  }
  update(v, { me, first, events }) {
    const { place } = this; const n = v.players.length; const spot = this.spot(n);
    if (this.round !== v.round || first) {
      this.round = v.round; this.dropDeck();
      const left = 22 - v.players.filter((p) => p.alive).length * v.cards;
      if (left > 0) { this.deck = makeDeck(left, BACK); this.deck.position.copy(spot); this.deck.rotation.y = YAW + 0.2; place.scene.add(this.deck); }
    }
    const r = this.sync(v, layout(v, me), {
      first, dealt: events.some((e) => e.type === 'round'), from: spot,
      start: (o) => (o.at === 'front' && !first ? { x: spot.x, y: spot.y + 0.5, z: spot.z, yaw: 0.2, up: false } : o.at === 'trick' && v.blind && !this.director.get(o.id) ? { ...this.pose({ ...o, at: 'front' }), up: true } : null),
    });
    for (const p of v.players) {
      const s = place.seats.get(p.id); let k = this.lives.get(p.id);
      if (!k) { k = new Stack({ seed: p.id, radius: 0.2 }); place.scene.add(k.object); this.lives.set(p.id, k); }
      k.object.position.copy(inFront(s, s.i === 0 ? 2.75 : 2.35, s.i === 0 ? -0.8 : 1.45));
      const lives = Math.max(0, p.lives); if (k.count !== lives) k.set(lives, first ? null : place.anim);
      if (!p.alive) place.setAway(s, true); // à refaire à chaque état : la table remet chacun droit
    }
    return r;
  }
  dropDeck() { if (!this.deck) return; this.place.scene.remove(this.deck); this.deck.userData.top.dispose(); this.deck.children[0].geometry.dispose(); this.deck.children[0].material.dispose(); this.deck = null; }
  dispose() { super.dispose(); this.dropDeck(); for (const k of this.lives.values()) this.place.scene.remove(k.object); }
}
