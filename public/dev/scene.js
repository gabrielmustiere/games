/* Scène du bac à sable : une table de démonstration, pilotée par un petit état imité du serveur */
import { Vector3 } from '../vendor/three.js';
import { Engine } from '../engine/engine.js';
import { Place } from '../engine/place.js';
import { makeTable, makeChair, seatAt, inFront, TABLE_H } from '../engine/props/table.js';
import { Lamp } from '../engine/props/lamp.js';
import { makeRoom } from '../engine/props/room.js';
import { Card, makeDeck, cardBack, numberFace } from '../engine/props/card.js';
import { Die } from '../engine/props/dice.js';
import { Stack } from '../engine/props/token.js';
import { Avatar } from '../engine/props/avatar.js';
import { Dust, Confetti } from '../engine/particles.js';
import { Director } from '../engine/director.js';
import { build } from '../engine/build.js';
import { felt } from '../engine/pixmap.js';
import { texture } from '../engine/textures.js';
import { C } from '../engine/palette.js';

export const BACK = cardBack();
const faces = new Map();
export const faceOf = (n) => { if (!faces.has(n)) faces.set(n, numberFace(n, { accent: n > 14 ? 'rouge' : n > 7 ? 'laiton' : 'feutre2' })); return faces.get(n); };

// repère de la table vu par la caméra : u vers la droite, v vers le bas de l'écran
const S = Math.SQRT1_2;
export const onTable = (u, v, y = TABLE_H) => ({ x: (u + v) * S, y, z: (v - u) * S });

export function createDemo(host, { looks, quality, onQuality, onLost, free = () => 0 }) {
  const portrait = () => host.clientHeight > host.clientWidth * 1.15;
  const base = new Engine(host, { quality, onQuality, onLost });
  const side = () => free() / base.px; // largeur prise par le tiroir, en texels
  const engine = new Place(base, {
    target: new Vector3(0, TABLE_H + 0.35, 0),
    fit: (w, h) => Math.floor(portrait() ? w / 10.2 : Math.min((w - side()) / 11.5, h / 9.8)),
    layout: ({ camera, pipeline, h }) => {
      camera.inset.x = -Math.round(side() / 2);
      camera.inset.y = Math.round(h * (portrait() ? 0.12 : 0.05)); // la main occupe le bas de l'écran
      pipeline.opts.focus = portrait() ? 0.62 : 0.56; pipeline.opts.band = portrait() ? 0.2 : 0.26;
    },
  });
  makeRoom(engine);
  const table = makeTable();
  engine.scene.add(table);
  const lamp = new Lamp(engine);
  new Dust(engine);
  const confetti = new Confetti(engine);

  const n = looks.length;
  const seats = looks.map((look, i) => {
    const s = seatAt(i, n, i === 0 ? 5.3 : 4.42); // le joueur local est en retrait : il ne cache pas sa table
    const chair = makeChair(); chair.position.copy(s.pos); chair.rotation.y = s.yaw;
    const avatar = new Avatar(look); avatar.object.position.copy(s.pos); avatar.object.rotation.y = s.yaw;
    engine.scene.add(chair, avatar.object);
    const stack = new Stack({ seed: i }); stack.object.position.copy(inFront(s, 2.55, 1.35)); stack.set(3 + ((i * 2) % 5)); engine.scene.add(stack.object);
    return { ...s, chair, avatar, stack };
  });
  engine.onFrame((dt, t) => { if (!engine.reduced) for (const s of seats) s.avatar.update(t, base.camera.ppu); });

  // repère du tour : un losange de laiton qui flotte au-dessus du joueur, et un halo sur le bord de la table
  const marker = build((b) => b.glow(0.3, () => { b.cyl(0, 0, 0, 0, 0.3, 0.42, 4, C.laiton, { open: true }); b.cyl(0, 0.42, 0, 0.3, 0, 0.16, 4, C.lueur, { open: true }); })).mesh({ shadow: false });
  const halo = build((b) => b.glow(0.6, () => { b.ring(0, 0.05, 0, 0.98, 1.08, 20, C.laiton); })).mesh({ shadow: false });
  engine.scene.add(marker, halo);
  let active = 0;
  engine.onFrame((dt, t) => { const s = seats[active]; marker.position.set(s.pos.x, 4.0 + (engine.reduced ? 0 : Math.round(Math.sin(t * 3) * 2) / base.camera.ppu), s.pos.z); halo.position.set(s.pos.x, 0, s.pos.z); });

  base.show(engine);
  const director = new Director(engine);
  const deckPos = onTable(1.15, -0.95);
  const deck = makeDeck(16, BACK);
  deck.position.set(deckPos.x, deckPos.y, deckPos.z); deck.rotation.y = Math.PI / 4;
  engine.scene.add(deck);
  const fromDeck = { ...deckPos, y: TABLE_H + deck.userData.height, up: false };

  const dice = Array.from({ length: 5 }, (_, i) => { const d = new Die({ value: i + 1 }); engine.scene.add(d.object); d.object.visible = false; return d; });
  const slots = [[-1.9, 0.75], [-0.95, 1.15], [0, 0.8], [0.95, 1.2], [1.9, 0.75]];

  return {
    engine: base, place: engine, lamp, seats, confetti, director, dice, deck,
    /** état → poses. cards : [{ id, seat | trick, k, n, value, up }] */
    sync(cards, opts = {}) {
      return director.sync(cards.map((c, i) => {
        const s = seats[c.seat];
        let pose;
        if (c.trick) { const p = inFront(s, 1.05); pose = { x: p.x, y: TABLE_H + 0.001 + i * 0.002, z: p.z, yaw: (c.k - 1) * 0.07, up: c.up }; } else {
          const off = (c.k - (c.n - 1) / 2) * 0.46; const p = inFront(s, 2.35, off - 0.25);
          pose = { x: p.x, y: TABLE_H + 0.004 + c.k * 0.012, z: p.z, yaw: s.angle - Math.PI / 4 + off * -0.08, up: c.up };
        }
        return { id: c.id, face: c.up ? faceOf(c.value) : BACK, from: fromDeck, pose, delay: c.delay || 0, make: () => new Card(c.up ? faceOf(c.value) : BACK, BACK) };
      }), opts);
    },
    async roll(values, { seed = 0, seat = 0 } = {}) {
      deck.visible = false; const s = seats[seat]; const hand = inFront(s, 3.3).setY(TABLE_H + 1.5);
      await Promise.all(dice.map((d, i) => { d.object.visible = true; const p = onTable(...slots[i]); return d.roll(engine.anim, { from: hand.clone().add(new Vector3((i - 2) * 0.2, 0, 0)), to: new Vector3(p.x, p.y, p.z), value: values[i], seed: `${seed}:${i}`, delay: i * 55 }); }));
    },
    // le paquet cède la place aux dés
    hideDice() { deck.visible = true; for (const d of dice) d.object.visible = false; engine.invalidate(); },
    setTurn(i) { active = i; lamp.aimAt(seats[i].pos); seats.forEach((s, j) => { const to = new Vector3().subVectors(seats[i].pos, s.pos); const a = Math.atan2(to.x, to.z) - s.yaw; s.avatar.turnHead(j === i ? 0 : Math.atan2(Math.sin(a), Math.cos(a)), engine.anim); }); engine.invalidate(); },
    setFelt(kind) { table.userData.top.material.uniforms.uMap.value = texture(felt(kind)); engine.invalidate(); },
  };
}
