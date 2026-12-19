/* JEUX DE PLIS — cartes des joueurs, pli au centre, plis gagnés. Chaque carte garde son identifiant de la main au pli :
   le régisseur anime la différence. objet : { id, kind: 'face' | 'back', card, at: 'hand' | 'trick' | 'won', pid, k, n }
   plain : les cartes gardent leurs couleurs exactes, quelle que soit la lumière */
import { Vector3 } from '../../vendor/three.js';
import { Director } from '../../engine/director.js';
import { steady } from '../../engine/materials.js';
import { Card, CARD } from '../../engine/props/card.js';
import { TABLE_H, YAW, inFront } from '../../engine/props/table.js';

export const Y = TABLE_H + 0.004;
export class TrickScene {
  constructor(place, { face, back, lift = 0, plain = false }) { this.plain = plain; this.place = place; this.face = face; this.back = back; this.lift = lift; this.director = new Director(place); }
  pose(o) {
    const s = this.place.seats.get(o.pid); const local = s.i === 0;
    if (o.at === 'trick') { const p = inFront(s, local ? 0.86 : 1.02); return { x: p.x, y: Y + this.lift + o.k * 0.004, z: p.z, yaw: ((String(o.card).length * 3 + parseInt(String(o.card).replace(/\D/g, ''), 10) * 7) % 5 - 2) * 0.035, up: true }; }
    if (o.at === 'won') { const p = inFront(s, local ? 2.5 : 2.2, local ? -1.75 : -1.55); return { x: p.x, y: Y + o.k * CARD.t * 1.2, z: p.z, yaw: s.angle - YAW + (o.k % 2 ? Math.PI / 2 : 0.06), up: false }; }
    const off = (o.k - (o.n - 1) / 2) * (o.n > 5 ? 0.3 : 0.42); const p = inFront(s, 2.3, off);
    return { x: p.x, y: Y + o.k * 0.012, z: p.z, yaw: s.angle - YAW - off * 0.1, up: false };
  }
  /** D'où part une carte qui arrive sur la table : la main de celui qui la joue */
  origin(o) { const s = this.place.seats.get(o.pid); const p = inFront(s, s.i === 0 ? 4.4 : 2.3); return { x: p.x, y: TABLE_H + (s.i === 0 ? 0.9 : 0.1), z: p.z, yaw: s.angle - YAW, up: s.i === 0 }; }
  /** Point libre du tapis, entre le joueur local et son voisin */
  spot(n, r = 2.72) { const a = YAW + (Math.PI / n) * 0.82; return new Vector3(Math.sin(a) * r, TABLE_H, Math.cos(a) * r); }
  /** leave(id) : où va un objet qui quitte la table (null : il disparaît, undefined : règle des plis).
      v : { round, trick, trickDone, trickWinner } ; from : point d'où l'on distribue ; start(o) : départ propre au jeu */
  sync(v, items, { first, dealt = false, from, start = () => null, leave = () => undefined }) {
    const { place } = this; const n = place.seats.size; const deal = { x: from.x, y: TABLE_H + 0.5, z: from.z, yaw: 0.2, up: false };
    const winner = v.trickWinner ?? this.lastWinner; this.lastWinner = winner;
    const done = this.director.sync(items.map((o) => {
      const s = place.seats.get(o.pid); let at = start(o); let delay = 0;
      if (!at && o.at === 'hand') { at = deal; delay = dealt ? o.k * n * 55 + s.i * 55 : 0; }
      if (!at && o.at === 'trick') at = this.origin(o);
      if (!at && o.at === 'won') { const p = inFront(s, 1); at = { x: p.x, y: TABLE_H + 0.4, z: p.z, up: false }; }
      const show = o.kind === 'face' ? this.face(o.card) : this.back;
      return { id: o.id, face: show, pose: this.pose(o), from: first ? null : at, delay, make: () => { const card = new Card(show, this.back); if (this.plain) steady(card.mesh); return card; } };
    }), { instant: first, exit: (id, p) => { const own = leave(id, p); if (own !== undefined) return own; // pli ramassé : vers celui qui l'a pris
      const s = id[0] === 'c' && place.seats.get(winner); if (!s) return { ...p, y: p.y + 0.2, x: from.x, z: from.z, up: false };
      const t = inFront(s, 2.4, -1.4); return { x: t.x, y: TABLE_H + 0.05, z: t.z, yaw: s.angle - YAW, up: false };
    } });
    // une fois le pli complet, les cartes battues s'assombrissent
    const win = v.trick.find((t) => v.trickDone && t.pid === v.trickWinner); const key = win ? `${v.round}:${win.card}` : null; this.glowKey = key;
    for (const t of v.trick) this.director.get(`c${t.card}`)?.fade(false);
    if (win) done.then(() => { if (this.glowKey !== key) return; for (const t of v.trick) this.director.get(`c${t.card}`)?.fade(t !== win); place.invalidate(); });
    return { done, win: win && place.seats.get(win.pid) };
  }
  dispose() { this.director.clear(); }
}
