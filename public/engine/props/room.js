/* SALLE — plancher, deux murs du fond, fenêtre sur la nuit, étagère à jeux, tapis, guirlande, chat endormi */
import { Group, Vector3 } from '../../vendor/three.js';
import { C } from '../palette.js';
import { planks, pixmap } from '../pixmap.js';
import { build, MAP } from '../build.js';
import { rng } from '../rng.js';

const W = 7; // distance des murs au centre
const TOP = 13;

export function makeRoom(engine, { tapis = 'bordeaux' } = {}) {
  const g = new Group();
  const floorTex = planks({ w: 64, h: 32, across: 8, tones: ['bois1', 'bois1', 'bois0'], gap: 'nuit1', grain: 'bois0', seed: 'sol' });
  g.add(build((b) => b.quad([-W, 0, 30], [30, 0, 30], [30, 0, -W], [-W, 0, -W], MAP, [0, 0, ((30 + W) * 9) / 64, ((30 + W) * 9) / 32])).mesh({ map: floorTex }));

  const tones = { bordeaux: ['vin1', 'vin2', 'laiton'], vert: ['feutre0', 'feutre1', 'laiton'], nuit: ['nuit2', 'nuit3', 'verre'] }[tapis];
  g.add(build((b) => {
    b.cyl(0, 0, 0, 5.9, 5.9, 0.03, 32, C[tones[0]], { top: C[tones[0]] });
    b.ring(0, 0.035, 0, 5.2, 5.45, 32, C[tones[2]]);
    b.ring(0, 0.035, 0, 4.4, 5.0, 32, C[tones[1]]);
  }).mesh());

  // mur de gauche (x = -W), percé d'une fenêtre ; mur de droite (z = -W)
  const wall = C.nuit3; const win = { z0: -2, z1: 1.4, y0: 2.5, y1: 5.5 };
  g.add(build((b) => {
    const { z0, z1, y0, y1 } = win; const x = -W - 0.2;
    const seg = (za, zb, ya, yb) => b.box(x, ya, (za + zb) / 2, 0.4, yb - ya, zb - za, wall);
    seg(-W - 0.4, z0, 0, TOP); seg(z1, 30, 0, TOP); seg(z0, z1, 0, y0); seg(z0, z1, y1, TOP);
    b.box(11.3, 0, -W - 0.2, 37.4, TOP, 0.4, wall);
    // soubassement et cimaise
    b.box(-W + 0.06, 0, 11.5, 0.12, 1.9, 37, C.bois1); b.box(-W + 0.1, 1.9, 11.5, 0.2, 0.14, 37, C.bois2);
    b.box(11.5, 0, -W + 0.06, 37, 1.9, 0.12, C.bois1); b.box(11.5, 1.9, -W + 0.1, 37, 0.14, 0.2, C.bois2);
    for (let i = 0; i < 16; i++) { b.box(-W + 0.14, 0.1, -W + 1 + i * 1.5, 0.06, 1.7, 0.1, C.bois0); b.box(-W + 1 + i * 1.5, 0.1, -W + 0.14, 0.1, 1.7, 0.06, C.bois0); }
    // encadrement et croisillons
    const t = 0.16; const xf = -W + 0.02;
    b.box(xf, y0 - t, (z0 + z1) / 2, 0.36, t, z1 - z0 + 0.5, C.bois3); b.box(xf, y1, (z0 + z1) / 2, 0.3, t, z1 - z0 + 0.4, C.bois2);
    for (const z of [z0 - t / 2, z1 + t / 2]) b.box(xf, y0, z, 0.3, y1 - y0, t, C.bois2);
    b.box(-W - 0.1, y0, (z0 + z1) / 2, 0.1, y1 - y0, 0.12, C.bois2); b.box(-W - 0.1, (y0 + y1) / 2, (z0 + z1) / 2, 0.1, 0.12, z1 - z0, C.bois2);
  }).mesh());
  // plafond invisible, qui ne compte que pour les ombres : la lune n'entre que par la fenêtre
  g.add(build((b) => b.box(11.3, TOP, 11.3, 37.4, 0.2, 37.4, wall)).mesh({ visible: false }));
  // dehors : ciel, étoiles, lune (ne font pas d'ombre)
  const sky = pixmap(64, 64, C.nuit2).noise('ciel', C.nuit3, 0.02).noise('etoiles', C.creme, 0.012);
  for (let y = 44; y < 64; y++) sky.rect(0, y, 64, 1, C.nuit1);
  g.add(build((b) => { b.glow(0.3, () => b.quad([-W - 0.7, 1.5, 4], [-W - 0.7, 1.5, -4], [-W - 0.7, 8.4, -4], [-W - 0.7, 8.4, 4], MAP, [0, 0, 1, 1])); }).mesh({ map: sky, shadow: false }));
  g.add(build((b) => { b.glow(0.3, () => b.at(-W - 0.6, 4.2, 0.1, { rz: -Math.PI / 2 }, () => b.cyl(0, 0, 0, 0.5, 0.5, 0.02, 14, C.verre))); }).mesh({ shadow: false }));

  // étagère de la ludothèque, contre le mur de droite
  const r = rng('boites');
  g.add(build((b) => {
    const [x0, z, w, h] = [2.6, -W + 0.62, 5.2, 5.6];
    b.box(x0, 0, z - 0.4, w, h, 0.08, C.bois0);
    for (const s of [-1, 1]) b.box(x0 + (s * w) / 2, 0, z, 0.16, h + 0.1, 0.9, C.bois2);
    for (const y of [0.1, 1.45, 2.8, 4.15, h]) b.box(x0, y, z, w, 0.13, 0.9, { top: C.bois3, side: C.bois2 });
    for (const y of [0.23, 1.58, 2.93, 4.28]) {
      let x = x0 - w / 2 + 0.16;
      while (x < x0 + w / 2 - 0.5) {
        const c = C[r.pick(['rouge', 'lune', 'feutre2', 'laiton', 'violet', 'vin2', 'papier1', 'orange', 'ardoise'])];
        if (r.chance(0.45)) { // pile de boîtes à plat
          const bw = r.range(0.8, 1.2); if (x + bw > x0 + w / 2 - 0.12) break;
          let yy = y; for (let k = 0; k < r.int(2, 4); k++) { const hh = r.range(0.17, 0.28); const cc = C[r.pick(['rouge', 'lune', 'feutre2', 'laiton', 'violet', 'papier1'])]; b.box(x + bw / 2, yy, z, bw - r.range(0, 0.15), hh, 0.68, { side: cc }); yy += hh; }
          x += bw + 0.06;
        } else { const bw = r.range(0.2, 0.36); const hh = r.range(0.75, 1.1); b.box(x + bw / 2, y, z, bw, hh, 0.62, { side: c }); b.box(x + bw / 2, y + hh * 0.6, z + 0.32, bw * 0.6, 0.12, 0.02, C.creme); x += bw + 0.03; }
      }
    }
  }).mesh());

  // bougie sur l'étagère
  const candle = build((b) => { b.cyl(0, 0, 0, 0.14, 0.12, 0.42, 6, C.creme); b.glow(1, () => b.cyl(0, 0.44, 0, 0.09, 0, 0.26, 4, C.lueur)); }).mesh({ shadow: false });
  candle.position.set(4.3, 5.75, -W + 0.6);
  g.add(candle);
  engine.lights.addPoint({ pos: new Vector3(4.3, 6.5, -W + 1.3), intensity: 0.75, range: 4.6, flicker: 0.3 });

  // guirlande : ampoules le long des deux murs
  g.add(build((b) => {
    const bulb = (x, y, z) => { b.box(x, y, z, 0.05, 0.12, 0.05, C.bois0); b.glow(1, () => b.box(x, y - 0.16, z, 0.16, 0.18, 0.16, C.lueur)); };
    for (let i = 0; i < 12; i++) { const k = (i % 4) / 4; const sag = 6.9 - Math.sin(k * Math.PI) * 0.55; bulb(-W + 1 + i * 0.95, sag, -W + 0.3); bulb(-W + 0.3, sag, -W + 1 + i * 0.95); }
  }).mesh({ shadow: false }));
  engine.lights.addPoint({ pos: new Vector3(-W + 1.4, 6.2, -W + 1.4), intensity: 0.5, range: 5.2 });

  // plante, et le chat qui dort sur son coussin
  g.add(build((b) => {
    b.cyl(-5.9, 0, 3.6, 0.36, 0.5, 0.8, 8, C.orange, { top: C.bois0 });
    const rp = rng('plante');
    for (let i = 0; i < 11; i++) b.at(-5.9, 0.8, 3.6, { ry: i * 2.4, rx: rp.range(0.15, 0.75) }, () => b.box(0, 0, 0, 0.2, rp.range(0.9, 1.7), 0.06, rp.chance(0.5) ? C.feutre2 : C.feuille));
  }).mesh());
  const cat = new Group();
  cat.add(build((b) => {
    b.cyl(0, 0, 0, 0.95, 0.9, 0.22, 12, C.lune, { top: C.lune });
    // roulé en boule : dos rond, rayures, tête posée sur la queue
    b.cyl(-0.08, 0.2, -0.08, 0.66, 0.6, 0.24, 12, C.orange); b.cyl(-0.08, 0.44, -0.08, 0.6, 0.3, 0.16, 12, C.orange);
    for (const a of [2.1, 2.7, 3.3]) b.at(-0.08, 0.36, -0.08, { ry: a }, () => b.box(0.42, 0, 0, 0.34, 0.2, 0.1, C.bois2));
    b.at(0.42, 0.24, 0.2, { ry: Math.PI / 4 }, () => {
      b.box(0, 0, 0, 0.56, 0.42, 0.44, C.orange);
      for (const s of [-1, 1]) { b.cyl(s * 0.18, 0.42, 0, 0.12, 0, 0.2, 4, C.orange); b.box(s * 0.14, 0.2, 0.225, 0.12, 0.05, 0.02, C.nuit0); }
      b.box(0, 0.04, 0.23, 0.2, 0.12, 0.04, C.creme); b.box(0, 0.14, 0.25, 0.07, 0.05, 0.02, C.vin2);
    });
    b.at(0.02, 0.2, 0.6, { ry: 0.25 }, () => { b.box(0, 0, 0, 0.8, 0.16, 0.2, C.orange); b.box(0.46, 0, 0, 0.16, 0.16, 0.2, C.creme); });
  }).mesh({ floor: 3 }));
  cat.position.set(6.3, 0, 0.1);
  g.add(cat);
  engine.onFrame((dt, t) => { if (engine.reduced) return; cat.children[0].scale.y = Math.sin(t * 1.5) > 0.3 ? 1.06 : 1; });
  engine.scene.add(g);
  return g;
}
