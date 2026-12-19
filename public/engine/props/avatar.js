/* AVATAR assis, et son portrait 2D. Petit corps, grosse tête : l'expression se lit à 25 texels. */
import { Group } from '../../vendor/three.js';
import { C } from '../palette.js';
import { pixmap } from '../pixmap.js';
import { build } from '../build.js';
import { colorsOf } from '../look.js';

const SEAT = 1.3;
const darker = { peau2: 'peau1', peau1: 'peau0', peau0: 'bois0' };

export class Avatar {
  constructor(look) {
    const k = colorsOf(look);
    const [skin, hair, shirt] = [C[k.skin], C[k.hair], C[k.shirt]];
    this.object = new Group(); // regarde vers +z, assis en (0, 0, 0)
    this.body = build((b) => {
      for (const s of [-1, 1]) {
        b.box(s * 0.22, SEAT, 0.34, 0.3, 0.28, 0.8, C.nuit2);
        b.box(s * 0.22, 0.12, 0.62, 0.26, SEAT, 0.26, C.nuit2);
        b.box(s * 0.22, 0, 0.7, 0.28, 0.16, 0.46, C.bois0);
        // bras : épaule, avant-bras posé sur la table, main
        b.at(s * 0.54, 1.72, 0, {}, () => b.box(0, -0.1, 0.08, 0.22, 0.5, 0.3, shirt));
        b.at(s * 0.5, 2.06, 0.34, { ry: -s * 0.3 }, () => { b.box(0, 0, 0.1, 0.2, 0.2, 0.56, shirt); b.box(0, 0, 0.46, 0.2, 0.16, 0.18, skin); });
      }
      b.box(0, SEAT, 0, 0.86, 1.02, 0.5, shirt);
      b.box(0, SEAT + 1.0, 0, 0.34, 0.14, 0.3, C[darker[k.skin]]);
      if (k.acc === 'écharpe') { b.box(0, SEAT + 0.92, 0.02, 0.72, 0.2, 0.62, C.rouge); b.box(0.2, SEAT + 0.42, 0.3, 0.2, 0.56, 0.08, C.rouge); }
    }).mesh({ floor: 3 });
    this.head = new Group();
    this.head.position.y = SEAT + 1.08;
    this.head.add(build((b) => {
      const [w, h, d] = [0.98, 0.86, 0.86];
      b.box(0, 0, 0, w, h, d, skin);
      b.box(-w / 2, 0.3, 0, 0.12, 0.2, 0.2, skin).box(w / 2, 0.3, 0, 0.12, 0.2, 0.2, skin);
      const z = d / 2 + 0.012;
      const face = (x, y, fw, fh, c) => b.quad([x - fw / 2, y, z], [x + fw / 2, y, z], [x + fw / 2, y + fh, z], [x - fw / 2, y + fh, z], c);
      for (const s of [-1, 1]) { face(s * 0.22, 0.32, 0.12, 0.22, C.nuit0); face(s * 0.34, 0.2, 0.12, 0.08, C[darker[k.skin]]); }
      face(0, 0.14, 0.2, 0.07, C.vin1);
      const H = (x, y, zz, ww, hh, dd) => b.box(x, y, zz, ww, hh, dd, hair);
      const cap = () => { H(0, h - 0.06, 0, w + 0.08, 0.2, d + 0.08); H(0, 0.3, -d / 2 - 0.02, w + 0.08, h - 0.3, 0.14); };
      if (k.style !== 'rasé') cap();
      if (k.style === 'court') H(0, h - 0.16, d / 2 + 0.03, w + 0.06, 0.14, 0.08);
      if (k.style === 'long') { H(0, -0.24, -d / 2 - 0.02, w + 0.12, 0.7, 0.2); for (const s of [-1, 1]) H(s * (w / 2 + 0.03), -0.1, -0.16, 0.14, 0.96, 0.5); }
      if (k.style === 'piques') for (const [x, zz] of [[-0.32, 0.2], [0, 0.26], [0.32, 0.18], [-0.2, -0.16], [0.2, -0.2]]) b.cyl(x, h + 0.1, zz, 0.18, 0, 0.3, 4, hair);
      if (k.style === 'boule') { H(0, h - 0.1, -0.04, w + 0.34, 0.42, d + 0.26); H(0, 0.28, -0.22, w + 0.34, 0.6, d - 0.18); }
      if (k.style === 'chignon') { H(0, h + 0.1, -0.12, 0.44, 0.3, 0.44); H(0, h - 0.16, d / 2 + 0.03, 0.5, 0.14, 0.08); }
      if (k.style === 'crête') for (let i = 0; i < 4; i++) H(0, h + 0.08, 0.34 - i * 0.24, 0.2, 0.34 - Math.abs(i - 1) * 0.06, 0.2);
      if (k.style === 'frange') { H(0, h - 0.28, d / 2 + 0.03, w + 0.06, 0.26, 0.08); for (const s of [-1, 1]) H(s * (w / 2 + 0.03), 0.14, 0.02, 0.1, 0.7, 0.5); }
      if (k.acc === 'lunettes') for (const s of [-1, 1]) { face(s * 0.22, 0.27, 0.3, 0.31, C.bois0); b.quad([s * 0.22 - 0.1, 0.32, z + 0.01], [s * 0.22 + 0.1, 0.32, z + 0.01], [s * 0.22 + 0.1, 0.53, z + 0.01], [s * 0.22 - 0.1, 0.53, z + 0.01], C.verre); b.quad([s * 0.22 - 0.05, 0.36, z + 0.02], [s * 0.22 + 0.05, 0.36, z + 0.02], [s * 0.22 + 0.05, 0.5, z + 0.02], [s * 0.22 - 0.05, 0.5, z + 0.02], C.nuit0); }
      if (k.acc === 'bonnet') { b.box(0, h - 0.18, 0, w + 0.16, 0.2, d + 0.18, C.creme); b.box(0, h + 0.02, 0, w + 0.08, 0.3, d + 0.1, shirt); b.box(0, h + 0.32, 0, 0.5, 0.12, 0.44, shirt); b.box(0, h + 0.42, 0, 0.24, 0.2, 0.24, C.creme); }
      if (k.acc === 'casque audio') { b.box(0, h + 0.08, 0, w + 0.26, 0.1, 0.2, C.nuit3); for (const s of [-1, 1]) { b.box(s * (w / 2 + 0.1), 0.44, 0, 0.08, h - 0.3, 0.16, C.nuit3); b.box(s * (w / 2 + 0.12), 0.18, 0, 0.18, 0.42, 0.42, C.laiton); } }
      if (k.acc === 'béret') { b.cyl(0.08, h + 0.02, -0.02, 0.6, 0.66, 0.16, 8, C.vin2); b.cyl(0.08, h + 0.18, -0.02, 0.66, 0.3, 0.08, 8, C.vin2); b.box(0.08, h + 0.24, -0.02, 0.08, 0.12, 0.08, C.vin2); }
    }).mesh({ floor: 3 }));
    this.object.add(this.body, this.head);
    this.phase = (look.peau * 7 + look.coiffure * 3 + look.habit * 5) % 11;
    this.look = look;
  }
  /** Respiration par paliers d'un texel, et tête qui se tourne vers un angle (radians, relatif au corps) */
  update(time, ppu) {
    const up = Math.sin(time * 1.7 + this.phase) > 0.2 ? 1 : 0;
    this.head.position.y = SEAT + 1.08 + (up / ppu) * 1.16;
  }
  turnHead(angle, anim) { const a = this.head.rotation.y; const to = Math.max(-0.9, Math.min(0.9, angle)); return anim.run(380, (k) => { this.head.rotation.y = a + (to - a) * k; }); }
  dispose() { this.object.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); }
}

/** Portrait 20×20 pour l'interface : mêmes couleurs, même coiffure, même accessoire */
export function portrait(look, { fond = 'nuit2' } = {}) {
  const k = colorsOf(look);
  const [s, sd, h, t] = [C[k.skin], C[darker[k.skin]], C[k.hair], C[k.shirt]];
  const p = pixmap(20, 20, C[fond]);
  p.rect(3, 17, 14, 3, t).rect(5, 16, 10, 1, t).rect(8, 15, 4, 2, sd);
  p.rect(5, 6, 10, 9, s).rect(4, 9, 1, 3, s).rect(15, 9, 1, 3, sd).rect(14, 6, 1, 9, sd);
  p.rect(7, 9, 1, 2, C.nuit0).rect(12, 9, 1, 2, C.nuit0).rect(9, 12, 2, 1, C.vin1);
  if (k.style !== 'rasé') p.rect(5, 4, 10, 3, h).rect(4, 5, 1, 4, h).rect(15, 5, 1, 4, h);
  if (k.style === 'long') p.rect(3, 6, 2, 10, h).rect(15, 6, 2, 10, h);
  if (k.style === 'piques') for (const x of [5, 8, 11, 14]) p.rect(x, 2, 1, 2, h).set(x - 1, 3, h);
  if (k.style === 'boule') p.rect(3, 2, 14, 5, h).rect(2, 4, 3, 7, h).rect(15, 4, 3, 7, h);
  if (k.style === 'chignon') p.rect(8, 1, 4, 3, h);
  if (k.style === 'crête') p.rect(9, 1, 2, 4, h);
  if (k.style === 'frange') p.rect(5, 7, 10, 1, h).rect(4, 6, 1, 6, h).rect(15, 6, 1, 6, h);
  if (k.acc === 'lunettes') p.frame(6, 8, 4, 4, C.bois0).frame(11, 8, 4, 4, C.bois0).set(10, 9, C.bois0);
  if (k.acc === 'bonnet') p.rect(4, 5, 12, 2, C.creme).rect(5, 2, 10, 3, t).rect(9, 0, 2, 2, C.creme);
  if (k.acc === 'casque audio') p.rect(5, 2, 10, 1, C.nuit3).rect(3, 3, 1, 5, C.nuit3).rect(16, 3, 1, 5, C.nuit3).rect(2, 8, 2, 5, C.laiton).rect(16, 8, 2, 5, C.laiton);
  if (k.acc === 'béret') p.rect(4, 3, 13, 2, C.vin2).rect(6, 2, 10, 1, C.vin2).set(11, 1, C.vin2);
  if (k.acc === 'écharpe') p.rect(5, 15, 10, 2, C.rouge).rect(12, 17, 2, 3, C.rouge);
  return p;
}
