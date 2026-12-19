/* LA SALLE — les 14 tables de la ludothèque. Elle se réorganise selon l'écran : autant de colonnes que la largeur le
   permet, et un défilement vertical quand tout ne tient pas. La caméra plonge vers la table choisie. */
import { Group, Vector3 } from '../vendor/three.js';
import { Place } from '../engine/place.js';
import { C } from '../engine/palette.js';
import { build } from '../engine/build.js';
import { makeRoom, makeRug } from '../engine/props/room.js';
import { makeTable, TABLE_H } from '../engine/props/table.js';
import { DRESS } from '../games/dressings.js';
import { lerp } from '../engine/anim.js';

const PPU = 9; const CELL = 92; const ROWS = [82, 94]; // en texels : largeur d'une case, hauteur d'une rangée (mini, maxi)
const S = Math.SQRT1_2; const BIG = 1.5; // objets agrandis : ils doivent se lire de loin
export const FOOT = 34; // du pied d'une table au bas de son étiquette

export class Hall extends Place {
  /** pads() : place prise par l'interface en haut et en bas, en pixels CSS */
  constructor(engine, games, { pads }) {
    super(engine, { fit: () => PPU, target: new Vector3() });
    this.layout = () => this.arrange();
    this.pads = pads; this.scroll = 0; this.focused = -1;
    this.lights.lamp.intensity = 0; this.lights.lamp.range = 8; this.lights.lamp.cone = [0.5, 0.86];
    this.tables = games.map((g, i) => {
      const d = DRESS[g.id]; const root = new Group();
      root.add(makeTable({ felt: d.felt, cotes: d.cotes }));
      const props = build(d.props).mesh(); props.position.y = TABLE_H; props.scale.setScalar(BIG); root.add(props);
      // ombre au sol et petite suspension
      root.add(makeRug(d.tapis, 5.1), build((b) => b.cyl(0, 0.04, 0, 3.2, 3.2, 0.02, 20, C.nuit1)).mesh({ shadow: false }));
      const lamp = build((b) => b.at(0, 5.1, 0, {}, () => { b.cyl(0, 0.4, 0, 0.05, 0.05, 2.2, 4, C.nuit0, { open: true }); b.glow(0.2, () => b.cyl(0, 0, 0, 0.75, 0.2, 0.42, 8, d.felt === 'bordeaux' ? C.rouge : C.feutre2, { open: true })); b.glow(1, () => b.cyl(0, -0.12, 0, 0.72, 0.75, 0.12, 8, C.lueur, { top: C.lueur })); })).mesh({ shadow: false });
      root.add(lamp);
      this.scene.add(root);
      const light = this.lights.addPoint({ pos: new Vector3(), intensity: 1.08, range: 13 });
      return { id: g.id, i, root, props, lamp, light, k: 0, on: 1 };
    });
    this.onFrame((dt) => {
      for (const t of this.tables) {
        const to = t.i === this.focused ? 1 : 0;
        t.k = this.reduced ? to : t.k + (to - t.k) * Math.min(1, dt / 90);
        t.light.intensity = (1.08 + 0.3 * t.k) * t.on;
        t.props.position.y = TABLE_H + t.k * 0.35;
        t.lamp.material.uniforms.uPower.value = t.on;
        if (t.i === this.focused) { this.lights.lamp.intensity = t.k * 0.22; this.lights.lamp.pos.copy(t.root.position).setY(7); this.lights.lamp.aim.copy(t.root.position).setY(0); }
      }
      if (this.focused < 0) this.lights.lamp.intensity *= 0.8;
    });
  }
  focus(i) { if (i !== this.focused) { this.focused = i; this.invalidate(); } }
  /** Rangées complètes en bas, le reste sous l'angle de la pièce */
  arrange() {
    const { w, h, px, camera, pipeline } = this.engine;
    const n = this.tables.length;
    const cols = Math.max(2, Math.min(5, Math.floor((w - 8) / CELL)));
    const cell = Math.min(CELL + 14, Math.floor((w - 6) / cols));
    const rows = []; let left = n;
    while (left > 0) { const k = left % cols || cols; rows.push(k); left -= k; }
    const deep = rows.length - 1;
    const top = this.pads().top / px; const bottom = this.pads().bottom / px;
    // l'angle des murs doit passer derrière la table la plus excentrée de chaque rangée
    const corner = Math.max(...rows.map((k, r) => ((k - 1) * cell / 2 + 38) / 2 + 12 - r * ROWS[0]));
    const first = Math.max(top + 34, corner - 26);
    const ROW = this.row = Math.max(ROWS[0], Math.min(ROWS[1], deep ? Math.floor((h - first - FOOT - 8 - bottom) / deep) : ROWS[1])); // rangées serrées si cela évite de défiler
    const height = first + deep * ROW + FOOT + 8 + bottom;
    const slack = Math.max(0, h - height);
    this.y0 = first + slack * 0.45;
    this.contentHeight = height;
    const mur = Math.ceil((corner / PPU / S) * 2) / 2;
    const depth = (deep * ROW + h) / PPU / 0.5;
    const long = Math.ceil(mur + depth * S + w / PPU);
    const key = [mur, long].join();
    if (key !== this.roomKey) {
      this.roomKey = key;
      if (this.room) { this.scene.remove(this.room); this.room.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }); this.lights.points = this.tables.map((t) => t.light); }
const wide = w > 300; // les murs ne se voient que sur les côtés, sous l'enseigne
      const [p, q] = wide ? [19, 29] : [8, 15];
      this.room = makeRoom(this, { mur, long, densite: 5, tapis: null, fenetres: [-mur + p, -mur + q], etageres: [-mur + p, -mur + q + (wide ? 1 : 0)], plante: [-mur + 1.4, -mur + p + 5], chat: wide ? [2.4, -8.5] : [6.2, -6.2], guirlande: 0 });
      this.lights.moon.at.set(-mur + 6, 0, -mur + p + 3);
    }
    let i = 0;
    rows.forEach((k, r) => { for (let c = 0; c < k; c++, i++) { const u = ((c - (k - 1) / 2) * cell) / PPU; const v = (r * ROW) / PPU / 0.5; this.tables[i].root.position.set((u + v) * S, 0, (v - u) * S); this.tables[i].light.pos.copy(this.tables[i].root.position).setY(6.2); } });
    this.cell = cell;
    pipeline.opts.focus = 0.5; pipeline.opts.band = 0.34; pipeline.opts.tilt = 0.9;
    this.scroll = Math.min(this.scroll, this.scrollMax);
    this.scrollTo(this.scroll);
    this.onArrange?.();
  }
  /** Vue d'ensemble : on avance le long du plancher, la profondeur de la caméra suit */
  overview() { const v = (this.scroll / this.engine.px + this.engine.h / 2 - this.y0) / PPU / 0.5; return this.target.set(v * S, 0, v * S); }
  glide(camera) { camera.target.copy(this.overview()); camera.inset.x = camera.inset.y = 0; camera.ppu = PPU; }
  get scrollMax() { return Math.max(0, this.contentHeight - this.engine.h) * this.engine.px; }
  /** Défilement de la salle, en pixels CSS */
  scrollTo(y) {
    this.scroll = y;
    if (this.diving) return;
    this.glide(this.engine.camera);
    this.invalidate();
  }
  /** Position à l'écran du pied d'une table */
  spot(i) { return this.engine.toScreen(this.tables[i].root.position); }
  index(id) { return this.tables.findIndex((t) => t.id === id); }

  /** Glisse et plonge vers la table i jusqu'au cadrage `view` { ppu, inset } ; back = chemin inverse */
  async dive(i, view, { back = false, ms = 780 } = {}) {
    const { camera } = this.engine; const t = this.tables[i];
    this.diving = true;
    this.focus(i);
    const near = { target: t.root.position.clone().setY(TABLE_H + 0.35), ppu: view.ppu, x: view.inset.x, y: view.inset.y };
    const far = { target: this.overview().clone(), ppu: PPU, x: 0, y: 0 };
    const amb = 0.275;
    const pose = (k) => { // 0 = vue d'ensemble, 1 = à la table
      camera.target.lerpVectors(far.target, near.target, k);
      camera.ppu = far.ppu * (near.ppu / far.ppu) ** k;
      camera.inset.x = lerp(far.x, near.x, k); camera.inset.y = lerp(far.y, near.y, k);
      this.lights.ambient = lerp(amb, 0.1, k); this.lights.moon.intensity = 0.75 * (1 - k);
      for (const o of this.tables) { if (o !== t) o.on = 1 - k; }
      t.props.scale.setScalar(lerp(BIG, 1, k));
    };
    const smooth = (k) => k * k * (3 - 2 * k);
    await this.anim.run(ms, (k) => pose(back ? 1 - smooth(k) : smooth(k)), { easing: (k) => k });
    this.diving = false;
    if (back) { this.focus(-1); this.glide(camera); }
  }
  /** Remet la salle en état après un départ */
  rest() { this.lights.ambient = 0.275; this.lights.moon.intensity = 0.75; for (const t of this.tables) { t.on = 1; t.props.scale.setScalar(BIG); } this.focused = -1; this.diving = false; }
}
