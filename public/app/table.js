/* À LA TABLE — la même table, vue de près : chaises, joueurs assis, lampe, tour en cours. Sert au salon d'attente puis
   à la partie ; la scène d'un jeu y ajoute ses cartes, ses dés et ses jetons. */
import { Group, Vector3 } from '../vendor/three.js';
import { Place } from '../engine/place.js';
import { C } from '../engine/palette.js';
import { build } from '../engine/build.js';
import { ease } from '../engine/anim.js';
import { makeRoom, makeRug } from '../engine/props/room.js';
import { makeTable, makeChair, seatAt, TABLE_H } from '../engine/props/table.js';
import { Lamp } from '../engine/props/lamp.js';
import { Avatar } from '../engine/props/avatar.js';
import { Dust, Confetti } from '../engine/particles.js';
import { DRESS } from '../games/dressings.js';
import { encodeLook } from '../engine/look.js';
import { pin } from '../ui/components.js';

const free = (g) => g?.traverse((o) => { if (!o.geometry?.userData.shared) o.geometry?.dispose(); o.material?.dispose?.(); });

export class TablePlace extends Place {
  constructor(engine, gameId) {
    super(engine, { target: new Vector3(0, TABLE_H + 0.35, 0) });
    this.insets = { top: 0, right: 0, bottom: 0, left: 0 }; // place prise par l'interface, en pixels CSS
    this.fit = (w, h) => this.view(w, h).ppu;
    this.layout = ({ camera, pipeline, w, h }) => {
      const v = this.view(w, h);
      camera.inset.x = v.inset.x; camera.inset.y = v.inset.y;
      Object.assign(pipeline.opts, { focus: 0.5 + v.inset.y / h, band: v.tall ? 0.2 : 0.26, tilt: 1.1 });
    };
    makeRoom(this, { tapis: null });
    this.lamp = new Lamp(this);
    new Dust(this);
    this.confetti = new Confetti(this);
    this.places = []; // chaises
    this.seats = new Map(); // pid -> { i, pos, angle, yaw, avatar, look }
    this.tags = new Map();
    this.marker = build((b) => b.glow(0.3, () => { b.cyl(0, 0, 0, 0, 0.3, 0.42, 4, C.laiton, { open: true }); b.cyl(0, 0.42, 0, 0.3, 0, 0.16, 4, C.lueur, { open: true }); })).mesh({ shadow: false });
    this.halo = build((b) => b.glow(0.6, () => b.ring(0, 0.05, 0, 0.98, 1.08, 20, C.laiton))).mesh({ shadow: false });
    this.marker.visible = this.halo.visible = false;
    this.scene.add(this.marker, this.halo);
    this.onFrame((dt, t) => {
      for (const s of this.seats.values()) if (!this.reduced && !s.away) s.avatar.update(t, this.camera.ppu);
      const s = this.seats.get(this.turn);
      if (s) { this.marker.position.set(s.pos.x, 4 + (this.reduced ? 0 : Math.round(Math.sin(t * 3) * 2) / this.camera.ppu), s.pos.z); this.halo.position.set(s.pos.x, 0, s.pos.z); }
    });
    this.dress(gameId);
  }
  /** Cadrage pour une taille d'écran : sert aussi d'arrivée au plongeon depuis la salle */
  view(w = this.engine.w, h = this.engine.h) {
    const { px } = this.engine; const i = this.insets;
    const fw = w - (i.left + i.right) / px; const fh = h - (i.top + i.bottom) / px;
    const tall = fh > fw;
    // autour du centre de la table : 5 unités au-dessus (joueur d'en face et son étiquette), 3,3 en dessous
    const ppu = Math.max(10, Math.floor(Math.min(fw / (tall ? 10.3 : 11.6), fh / 8.3)));
    const drop = fh / ppu < 9.6 ? Math.round(0.85 * ppu) : 0; // place comptée : la table descend, le dos du joueur local passe sous sa main
    return { tall, ppu, inset: { x: Math.round((i.left - i.right) / 2 / px), y: Math.round((i.bottom - i.top) / 2 / px) - drop } };
  }
  setInsets(i) { const a = JSON.stringify(this.insets); this.insets = { ...this.insets, ...i }; if (a !== JSON.stringify(this.insets) && this.visible) this.engine.relayout(); }

  dress(id) {
    this.gameId = id; const d = DRESS[id];
    if (this.decor) { this.scene.remove(this.decor); free(this.decor); }
    const g = this.decor = new Group();
    this.table = makeTable({ felt: d.felt, cotes: d.cotes });
    this.props = build(d.props).mesh(); this.props.position.y = TABLE_H;
    g.add(makeRug(d.tapis), this.table, this.props);
    this.scene.add(g);
  }
  /** Change de jeu : la lampe baisse, la table est redressée dans l'ombre */
  async setGame(id) {
    if (id === this.gameId) return;
    this.gameId = id;
    await this.lamp.dimTo(0.05, 220);
    if (this.disposed) return;
    this.dress(this.gameId);
    this.invalidate();
    await this.lamp.dimTo(1, 360);
  }
  /** Range ou ressort les objets signature (une partie libère le centre de la table) */
  showProps(on, { instant = false } = {}) {
    if (this.propsOn === on) return; this.propsOn = on; const p = this.props;
    if (instant) { p.visible = on; p.scale.setScalar(1); this.invalidate(); return; }
    if (on) p.visible = true;
    this.anim.run(320, (k) => { p.scale.setScalar(Math.max(0.01, on ? k : 1 - k)); if (!on && k >= 1) p.visible = false; });
  }

  /** Assoit les joueurs. list : [{ id, look, online }], la première place est en bas ; total : nombre de chaises */
  setSeats(list, { total = list.length } = {}) {
    const n = Math.max(total, list.length, 2);
    if (this.places.length !== n) {
      for (const p of this.places) { this.scene.remove(p.chair); free(p.chair); }
      this.places = Array.from({ length: n }, (_, i) => { const s = seatAt(i, n, i === 0 ? 5.6 : 4.42); const chair = makeChair(); chair.position.copy(s.pos); chair.rotation.y = s.yaw; this.scene.add(chair); return { ...s, chair }; });
    }
    const first = !this.seated; this.seated = true;
    const here = new Set(list.map((p) => p.id));
    for (const [pid, s] of this.seats) if (!here.has(pid)) { this.seats.delete(pid); this.scene.remove(s.avatar.object); s.avatar.dispose(); }
    list.forEach((p, i) => {
      const place = this.places[i]; const look = encodeLook(p.look); let s = this.seats.get(p.id);
      if (s && s.look !== look) { this.scene.remove(s.avatar.object); s.avatar.dispose(); s = null; }
      const fresh = !s;
      if (!s) { s = { avatar: new Avatar(p.look), look }; this.seats.set(p.id, s); this.scene.add(s.avatar.object); }
      const moved = s.pos && !s.pos.equals(place.pos);
      Object.assign(s, { i, pos: place.pos, yaw: place.yaw, angle: place.angle });
      const o = s.avatar.object; o.position.copy(place.pos); o.rotation.y = place.yaw;
      if ((fresh && !first) || moved) this.anim.run(420, (k) => { o.position.y = (1 - k) * 2.4; }, { easing: ease.bounce });
      this.setAway(s, p.online === false);
    });
    this.invalidate();
  }
  setAway(s, away) {
    if (s.away === away) return; s.away = away;
    s.avatar.head.rotation.x = away ? 0.3 : 0; // tête baissée
    for (const m of [s.avatar.body, s.avatar.head.children[0]]) { m.material.uniforms.uFloor.value = away ? 2 : 3; m.material.uniforms.uLift.value = away ? -1 : 0; }
  }
  /** Tour en cours : repère, halo, lampe inclinée, regards. null = personne */
  setTurn(pid) {
    if (this.turn === pid) return; this.turn = pid;
    const s = this.seats.get(pid);
    this.marker.visible = !!s && s.i !== 0; // ton propre tour est annoncé au-dessus de ta main
    this.halo.visible = !!s;
    this.lamp.aimAt(s ? s.pos : null);
    for (const [id, o] of this.seats) {
      if (o.away) continue;
      if (!s || id === pid) { o.avatar.turnHead(0, this.anim); continue; }
      const a = Math.atan2(s.pos.x - o.pos.x, s.pos.z - o.pos.z) - o.yaw;
      o.avatar.turnHead(Math.atan2(Math.sin(a), Math.cos(a)), this.anim);
    }
    this.invalidate();
  }
  /** Étiquettes du DOM au-dessus des joueurs. make(pid) crée l'élément, fill(el, pid) le met à jour */
  setTags(layer, pids, { make, fill, height = 4.1 }) {
    for (const [pid, t] of this.tags) if (!pids.includes(pid)) { t.off(); t.el.remove(); this.tags.delete(pid); }
    for (const pid of pids) {
      let t = this.tags.get(pid); const s = this.seats.get(pid); if (!s) continue;
      if (!t) { t = { el: make(pid), at: new Vector3() }; layer.append(t.el); t.off = pin(this, t.el, t.at, { top: () => this.insets.top }); this.tags.set(pid, t); }
      const back = this.places.length > 5 && s.pos.x + s.pos.z > 1.5; // vu de dos : l'étiquette descend, elle ne cache pas le visage derrière
      t.at.copy(s.pos).setY(back ? height - 2.1 : height);
      fill?.(t.el, pid);
    }
    this.invalidate();
  }
  clearTags() { for (const t of this.tags.values()) { t.off(); t.el.remove(); } this.tags.clear(); }
  /** Apparition : la pièce sort de l'ombre */
  reveal(ms = 420) { const { lights } = this; const a = lights.ambient; const m = lights.moon.intensity; return this.anim.run(ms, (k) => { lights.ambient = 0.1 + (a - 0.1) * k; lights.moon.intensity = m * k; }); }
  celebrate(seed = 1) { this.confetti.burst(new Vector3(0, TABLE_H + 0.4, 0), { seed }); this.anim.wait(350).then(() => this.confetti.burst(new Vector3(0, TABLE_H + 0.4, 0), { seed: seed + 1, power: 7 })); }
  dispose() { this.clearTags(); super.dispose(); }
}
