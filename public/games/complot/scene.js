/* SCÈNE de Complot : les influences de chacun, leurs piles d'or, la pioche, et l'annonce en cours au centre */
import { Director } from '../../engine/director.js';
import { Card, makeDeck } from '../../engine/props/card.js';
import { Stack } from '../../engine/props/token.js';
import { TABLE_H, YAW, inFront } from '../../engine/props/table.js';
import { spot } from '../common/desk.js';
import { BACK, face, broken, claim, deed } from './faces.js';
import { layout } from './present.js';

const Y = TABLE_H + 0.004; export const DECK = spot(-1.12, 0.1, Y); export const CLAIM = spot(0, 0.1, Y); export const COUNTER = spot(1.12, 0.1, Y);
const at = (p, more) => ({ x: p.x, y: p.y, z: p.z, yaw: 0, up: true, ...more });

export class ComplotScene {
  constructor(place) { this.place = place; this.director = new Director(place); this.gold = new Map(); }
  pose(o, n) { if (o.at === 'claim') return at(CLAIM); if (o.at === 'block') return at(COUNTER); const s = this.place.seats.get(o.pid); const p = inFront(s, 2.3, (o.k - 0.5) * (n <= 4 ? 1.06 : 0.82)); return at(p, { y: Y + o.k * 0.012, yaw: s.angle - YAW, up: o.role != null }); }
  /** Pile d'or d'un joueur, à côté de ses cartes */
  purse(s, n) { return s.i === 0 ? inFront(s, 2.6, -1.1) : inFront(s, n <= 4 ? 2.3 : 2.5, n <= 4 ? 1.42 : 1.16); }
  update(v, { me, first }) {
    const { place } = this; const n = v.players.length; const mark = (this.mark = {}); const items = layout(v, me);
    if (this.left !== v.deckCount) { this.left = v.deckCount; this.dropDeck(); if (v.deckCount) { this.deck = makeDeck(v.deckCount, BACK); this.deck.position.copy(DECK); this.deck.rotation.y = YAW; place.scene.add(this.deck); } }
    const done = this.director.sync(items.map((o) => {
      const s = place.seats.get(o.pid); const show = o.at !== 'seat' ? (o.role ? claim(o.role) : deed(o.action)) : o.role ? (o.broken ? broken(o.role) : face(o.role)) : BACK;
      const from = o.at === 'seat' ? at(DECK, { y: TABLE_H + 0.5, up: false }) : at(inFront(s, s.i === 0 ? 4.2 : 2.6), { y: TABLE_H + 0.9, yaw: s.angle - YAW });
      return { id: o.id, face: show, pose: this.pose(o, n), from: first ? null : from, delay: o.at === 'seat' ? o.k * 90 + s.i * 60 : 0, make: () => new Card(show, BACK) };
    }), { instant: first, exit: (id, p) => { const s = place.seats.get(id.split(':')[1]); return s && /^(annonce|contre):/.test(id) ? at(inFront(s, s.i === 0 ? 4.2 : 2.9), { y: TABLE_H + 0.5, yaw: p.yaw }) : null; } });
    done.then(() => { if (this.mark !== mark) return; for (const o of items) if (o.at === 'seat') this.director.get(o.id)?.fade(o.broken); place.invalidate(); });
    for (const p of v.players) {
      const s = place.seats.get(p.id); if (!s) continue; let g = this.gold.get(p.id); if (!g) { g = new Stack({ seed: p.id, radius: 0.22 }); place.scene.add(g.object); this.gold.set(p.id, g); }
      g.object.position.copy(this.purse(s, n)); if (g.count !== p.gold) g.set(p.gold, first ? null : place.anim); if (!p.alive) place.setAway(s, true); // à refaire à chaque état : la table remet chacun droit
    }
    place.invalidate(); return done;
  }
  dropDeck() { if (!this.deck) return; this.place.scene.remove(this.deck); this.deck.userData.top.dispose(); this.deck.children[0].geometry.dispose(); this.deck.children[0].material.dispose(); this.deck = null; }
  dispose() { this.mark = null; this.director.clear(); this.dropDeck(); for (const g of this.gold.values()) this.place.scene.remove(g.object); }
}
