/* TABLE, CHAISE et places assises */
import { Group, Vector3 } from '../../vendor/three.js';
import { C } from '../palette.js';
import { felt } from '../pixmap.js';
import { build, MAP } from '../build.js';

export const TABLE_H = 2;
export const YAW = Math.PI / 4; // un objet tourné de YAW présente sa largeur face à la caméra

/** feutre : 'vert' | 'bordeaux' | 'nuit' | null (bois nu) ; cotes : 8 (octogone) à 28 (ronde) */
export function makeTable({ radius = 3.6, felt: kind = 'vert', cotes = 28, pieds = 'bois1' } = {}) {
  const g = new Group();
  const phase = Math.PI / cotes;
  const H = TABLE_H;
  const wood = build((b) => {
    b.cyl(0, H - 0.34, 0, radius - 0.12, radius, 0.22, cotes, C.bois1, { top: C.bois2, phase });
    b.cyl(0, H - 0.12, 0, radius, radius, 0.14, cotes, C.bois2, { open: true, phase });
    b.ring(0, H + 0.02, 0, radius - 0.34, radius, cotes, C.bois3, { phase });
    // filet de laiton entre bois et feutrine
    b.ring(0, H + 0.025, 0, radius - 0.42, radius - 0.34, cotes, C.laiton, { phase });
    b.cyl(0, 0.2, 0, 0.5, 0.34, H - 0.5, 8, C[pieds]);
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, { ry: (i * Math.PI) / 2 }, () => b.box(0.75, 0, 0, 1.3, 0.22, 0.34, { side: C.bois0, top: C.bois1 }));
  }).mesh();
  g.add(wood);
  const tex = kind ? felt(kind) : null;
  const top = build((b) => { for (let i = 0; i < cotes; i++) { const p = (k) => { const a = phase + (k / cotes) * Math.PI * 2; return [Math.cos(a) * (radius - 0.42), H, -Math.sin(a) * (radius - 0.42)]; }; b.fan([0, H, 0], p(i), p(i + 1), tex ? MAP : C.bois2, tex && [tex.w, tex.h], 14); } }).mesh({ map: tex });
  g.add(top);
  g.userData = { radius, top };
  return g;
}

export function makeChair({ tissu = 'vin1' } = {}) {
  return build((b) => {
    for (const x of [-0.48, 0.48]) { b.box(x, 0, 0.42, 0.14, 1.14, 0.14, C.bois1); b.box(x, 0, -0.48, 0.14, 2.45, 0.14, C.bois1); }
    b.box(0, 1.1, -0.02, 1.14, 0.12, 1.06, { side: C.bois2, top: C.bois2 });
    b.box(0, 1.22, 0.02, 0.96, 0.09, 0.9, C[tissu]);
    b.box(0, 2.2, -0.48, 0.9, 0.3, 0.1, C.bois2);
    b.box(0, 1.62, -0.48, 0.9, 0.14, 0.08, C.bois2);
  }).mesh({ floor: 2 });
}

/** Places autour de la table, la première face au joueur (en bas de l'écran), puis dans le sens du jeu */
export function seatAt(i, n, distance) {
  const a = Math.PI / 4 - (i / n) * Math.PI * 2;
  const pos = new Vector3(Math.sin(a) * distance, 0, Math.cos(a) * distance);
  return { pos, yaw: a + Math.PI, angle: a }; // yaw : regarde le centre
}
/** Point de la table devant une place (0 = centre, 1 = bord) */
export const inFront = (seat, r, side = 0) => new Vector3(Math.sin(seat.angle) * r + Math.cos(seat.angle) * side, TABLE_H, Math.cos(seat.angle) * r - Math.sin(seat.angle) * side);
