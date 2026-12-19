/* SCÈNE du tarot africain : cartes des joueurs, pli, carte sur le front, plis gagnés, vies en perles de laiton, talon */
import { Vector3 } from '../../vendor/three.js';
import { Director } from '../../engine/director.js';
import { Card, makeDeck, CARD } from '../../engine/props/card.js';
import { Stack } from '../../engine/props/token.js';
import { TABLE_H, YAW, inFront } from '../../engine/props/table.js';
import { face, BACK } from './faces.js';
import { layout } from './present.js';

const Y = TABLE_H + 0.004;
export class TarotScene {
  constructor(place) { this.place = place; this.director = new Director(place); this.lives = new Map(); this.glowing = null; }

  pose(o, lift = 0) {
    const s = this.place.seats.get(o.pid); const local = s.i === 0;
    if (o.at === 'trick') { const p = inFront(s, local ? 0.86 : 1.02); return { x: p.x, y: Y + o.k * 0.004 + lift, z: p.z, yaw: ((o.card * 7) % 5 - 2) * 0.035, up: true }; }
    if (o.at === 'won') { const p = inFront(s, local ? 2.5 : 2.2, local ? -1.75 : -1.55); return { x: p.x, y: Y + o.k * CARD.t * 1.2, z: p.z, yaw: s.angle - YAW + (o.k % 2 ? Math.PI / 2 : 0.06), up: false }; }
    if (o.at === 'front') { // tenue devant le front, tournée vers la table
      const f = new Vector3(-Math.sin(s.angle), 0, -Math.cos(s.angle)); const p = s.pos.clone().addScaledVector(f, 0.62);
      return { x: p.x, y: 2.95, z: p.z, yaw: s.yaw - YAW, tilt: 1.42, up: true };
    }
    const off = (o.k - (o.n - 1) / 2) * 0.42; const p = inFront(s, 2.3, off);
    return { x: p.x, y: Y + o.k * 0.012, z: p.z, yaw: s.angle - YAW - off * 0.1, up: false };
  }
  /** Le talon : entre le joueur local et son voisin, là où personne ne pose rien */
  deckSpot(n) { const a = YAW + (Math.PI / n) * 0.82; return new Vector3(Math.sin(a) * 2.72, TABLE_H, Math.cos(a) * 2.72); }

  update(v, { me, first, events }) {
    const { place } = this; const dealt = events.some((e) => e.type === 'round'); const n = v.players.length;
    if (this.round !== v.round || first) {
      this.round = v.round;
      if (this.deck) { place.scene.remove(this.deck); this.deck.userData.top.dispose(); this.deck.children[0].geometry.dispose(); this.deck.children[0].material.dispose(); }
      const left = 22 - v.players.filter((p) => p.alive).length * v.cards;
      this.deck = left > 0 ? makeDeck(left, BACK) : null;
      if (this.deck) { this.deck.position.copy(this.deckSpot(n)); this.deck.rotation.y = YAW + 0.2; place.scene.add(this.deck); }
    }
    const spot = this.deckSpot(n); const from = { x: spot.x, y: TABLE_H + 0.5, z: spot.z, yaw: 0.2, up: false };
    const items = layout(v, me).map((o, i) => {
      const s = place.seats.get(o.pid); const pose = this.pose(o); let start = null; let delay = 0;
      if (o.at === 'hand' || (o.at === 'front' && !first)) { start = from; delay = dealt ? (o.k || 0) * n * 55 + s.i * 55 : 0; }
      if (o.at === 'trick') { // jouée depuis la main : elle se retourne en vol
        const p = inFront(s, s.i === 0 ? 4.4 : 2.3); start = { x: p.x, y: TABLE_H + (s.i === 0 ? 0.9 : 0.1), z: p.z, yaw: s.angle - YAW, up: s.i === 0 };
        if (v.blind && this.director.get(`c${o.card}`) == null) start = { ...this.pose({ ...o, at: 'front' }), up: true };
      }
      if (o.at === 'won') { const p = inFront(place.seats.get(o.pid), 1); start = { x: p.x, y: TABLE_H + 0.4, z: p.z, up: false }; }
      const show = o.kind === 'face' ? face(o.card) : BACK;
      return { id: o.id, face: show, pose, from: first ? null : start, delay, make: () => new Card(show, BACK), i };
    });
    const winner = v.trickWinner ?? this.lastWinner; this.lastWinner = v.trickWinner ?? this.lastWinner;
    const done = this.director.sync(items, { instant: first, exit: (id, p) => { // pli ramassé : vers celui qui l'a pris
      const s = id[0] === 'c' && place.seats.get(winner); if (!s) return { ...p, y: p.y + 0.2, x: spot.x, z: spot.z, up: false };
      const t = inFront(s, 2.4, -1.4); return { x: t.x, y: TABLE_H + 0.05, z: t.z, yaw: s.angle - YAW, up: false };
    } });
    // une fois le pli complet, les cartes battues s'assombrissent
    const win = v.trick.find((t) => v.trickDone && t.pid === v.trickWinner);
    for (const t of v.trick) this.director.get(`c${t.card}`)?.fade(false);
    if (win) done.then(() => { if (this.glowKey !== `${v.round}:${win.card}`) return; for (const t of v.trick) this.director.get(`c${t.card}`)?.fade(t !== win); place.invalidate(); });
    this.glowKey = win ? `${v.round}:${win.card}` : null;

    for (const p of v.players) {
      const s = place.seats.get(p.id); let k = this.lives.get(p.id);
      if (!k) { k = new Stack({ seed: p.id, radius: 0.2 }); place.scene.add(k.object); this.lives.set(p.id, k); }
      k.object.position.copy(inFront(s, s.i === 0 ? 2.75 : 2.35, s.i === 0 ? -0.8 : 1.45));
      const lives = Math.max(0, p.lives); if (k.count !== lives) k.set(lives, first ? null : place.anim);
      const avatar = s.avatar.object; if (!p.alive && !s.out) { s.out = true; place.setAway(s, true); } void avatar;
    }
    return { done, win: win && this.place.seats.get(win.pid) };
  }
  dispose() {
    this.director.clear(); if (this.deck) this.place.scene.remove(this.deck);
    for (const k of this.lives.values()) this.place.scene.remove(k.object);
  }
}
