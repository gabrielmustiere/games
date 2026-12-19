/* HABILLAGE DES TABLES — feutrine, forme, tapis et objets signature de chaque jeu. Les objets tiennent dans un rayon de
   1,9 autour du centre ; la salle les montre agrandis, la table de jeu à leur taille. `b` : engine/build.js */
import { C } from '../engine/palette.js';
import { rng } from '../engine/rng.js';
import { drawCup } from '../engine/props/cup.js';

const Q = Math.PI / 4; // face à la caméra
/** Point du plateau vu de la caméra : u vers la droite, v vers le bas de l'écran */
const at = (b, u, v, o, fn) => b.at((u + v) * Math.SQRT1_2, o.y || 0, (v - u) * Math.SQRT1_2, { ry: Q + (o.r || 0), rx: o.rx || 0, rz: o.rz || 0, s: o.s || 1 }, fn);
const card = (b, u, v, r, face, mark, y = 0) => at(b, u, v, { r, y }, () => {
  b.box(0, 0, 0, 0.9, 0.04, 1.26, { side: C.papier1, top: C[face] });
  if (mark) { b.box(0, 0.04, 0, 0.42, 0.01, 0.6, C[mark]); }
});
const back = (b, u, v, r, fond = 'vin1', y = 0) => at(b, u, v, { r, y }, () => { b.box(0, 0, 0, 0.9, 0.04, 1.26, { side: C.papier1, top: C.creme }); b.box(0, 0.04, 0, 0.74, 0.01, 1.1, C[fond]); b.box(0, 0.05, 0, 0.24, 0.01, 0.4, C.laiton); });
const coins = (b, u, v, n, kind = 'laiton') => at(b, u, v, {}, () => { for (let i = 0; i < n; i++) b.cyl((i % 2) * 0.04, i * 0.1, 0, 0.27, 0.27, 0.09, 10, i % 2 ? C.bois3 : C[kind], { top: C[kind] }); });
const candle = (b, u, v, h = 0.7, wax = 'creme', flame = 'lueur') => at(b, u, v, {}, () => { b.cyl(0, 0, 0, 0.3, 0.26, 0.08, 8, C.laiton); b.cyl(0, 0.08, 0, 0.14, 0.12, h, 6, C[wax]); b.glow(1, () => b.cyl(0, h + 0.12, 0, 0.11, 0, 0.34, 4, C[flame])); });
const die = (b, u, v, r, pips = 5) => at(b, u, v, { r }, () => { b.box(0, 0, 0, 0.56, 0.56, 0.56, { top: C.creme, side: C.papier1 }); const P = { 1: [[0, 0]], 3: [[-1, -1], [0, 0], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[pips]; for (const [x, z] of P) b.box(x * 0.15, 0.56, z * 0.15, 0.1, 0.01, 0.1, C.bois0); });
const chili = (b, u, v, r, y = 0) => at(b, u, v, { r, y: y + 0.12 }, () => { b.at(0, 0, 0, { rx: Math.PI / 2 }, () => { b.cyl(0, -0.05, 0, 0.13, 0.11, 0.3, 6, C.rouge); b.cyl(0, 0.25, 0, 0.11, 0.02, 0.32, 6, C.orange); b.cyl(0, -0.22, 0, 0.04, 0.09, 0.18, 5, C.feuille); }); });
const cup = (b, u, v, kind = 'bois2', down = true) => at(b, u, v, {}, () => drawCup(b, { kind, down }));

export const DRESS = {
  tarot: { felt: 'bordeaux', tapis: 'bordeaux', cotes: 28, props(b) {
    card(b, -0.75, 0.2, 0.28, 'creme', 'rouge'); card(b, 0, 0, 0, 'creme', 'laiton', 0.05); card(b, 0.75, 0.2, -0.28, 'creme', 'lune', 0.1);
    candle(b, -1.5, -0.7, 0.8); coins(b, 1.35, -0.8, 5);
  } },
  huit: { felt: 'vert', tapis: 'vert', cotes: 28, props(b) {
    at(b, 0.85, -0.5, { r: -0.2 }, () => { b.box(0, 0, 0, 1.2, 0.75, 1.5, C.bois2); b.box(0, 0.75, 0, 1.3, 0.1, 1.6, C.bois3); b.box(0, 0.1, 0.8, 0.9, 0.5, 0.06, C.creme); });
    card(b, -0.75, 0.1, 0.15, 'creme', 'rouge'); card(b, -0.55, 0.5, -0.1, 'creme', 'feutre2', 0.05);
    b.ring(0, 0.02, 0, 1.75, 1.95, 24, C.laiton);
  } },
  yams: { felt: 'vert', tapis: 'bordeaux', cotes: 8, props(b) {
    cup(b, 1.1, -0.6, 'bois2', false); die(b, -1.1, 0.1, 0.3, 5); die(b, -0.35, 0.55, -0.2, 6); die(b, 0.4, 0.2, 0.5, 5); die(b, -0.45, -0.45, 0.1, 3); die(b, 1.1, 0.75, -0.35, 1);
  } },
  minimax: { felt: 'nuit', tapis: 'nuit', cotes: 28, props(b) {
    for (let x = 0; x < 4; x++) for (let y = 0; y < 3; y++) { const open = (x + y * 2) % 5 === 1; at(b, (x - 1.5) * 0.72, (y - 1) * 0.98, {}, () => { b.box(0, 0, 0, 0.62, 0.04, 0.86, { side: C.papier1, top: C.creme }); b.box(0, 0.04, 0, 0.48, 0.01, 0.7, C[open ? ['feuille', 'lune', 'orange'][y] : 'ardoise']); }); }
  } },
  surchauffe: { felt: 'bordeaux', tapis: 'vert', cotes: 8, props(b) {
    at(b, 0, -0.5, {}, () => { b.cyl(0, 0, 0, 0.7, 0.55, 0.3, 10, C.laiton, { top: C.bois3 }); b.glow(0.5, () => { b.cyl(0, 0.3, 0, 0.42, 0.62, 0.5, 10, C.orange); b.cyl(0, 0.8, 0, 0.62, 0.25, 0.5, 10, C.orange); }); b.cyl(0, 1.3, 0, 0.2, 0.16, 0.16, 8, C.laiton); });
    card(b, -1.15, 0.5, 0.3, 'creme', 'orange'); card(b, 1.15, 0.5, -0.3, 'creme', 'rouge'); card(b, 0, 0.95, 0, 'creme', 'laiton');
  } },
  oracles: { felt: 'bordeaux', tapis: 'nuit', cotes: 28, props(b) {
    at(b, 0, -0.35, {}, () => { b.cyl(0, 0, 0, 0.6, 0.4, 0.3, 8, C.laiton); b.glow(0.25, () => { b.cyl(0, 0.3, 0, 0.36, 0.62, 0.35, 10, C.verre); b.cyl(0, 0.65, 0, 0.62, 0.52, 0.35, 10, C.verre); b.cyl(0, 1, 0, 0.52, 0.18, 0.2, 10, C.creme); }); });
    for (let i = 0; i < 5; i++) at(b, (i - 2) * 0.72, 1.05 - Math.abs(i - 2) * 0.12, { r: (2 - i) * 0.08 }, () => { b.box(0, 0, 0, 0.62, 0.04, 0.42, C.creme); b.box(0, 0.04, 0, 0.4, 0.01, 0.08, C.bois1); });
    candle(b, -1.5, -0.6, 0.7, 'creme', 'laiton'); candle(b, 1.5, -0.6, 0.7, 'verre', 'lune');
  } },
  menteurs: { felt: null, tapis: 'bordeaux', cotes: 28, props(b) {
    cup(b, -1.15, 0.1); cup(b, 1.1, -0.1); cup(b, 0.1, -0.9); die(b, -0.35, 0.75, 0.4, 5); die(b, 0.45, 0.8, -0.2, 1); candle(b, 0, 0, 0.5);
  } },
  frequence: { felt: 'vert', tapis: 'nuit', cotes: 28, props(b) {
    at(b, 0, -0.3, {}, () => {
      b.box(0, 0, 0, 2.7, 1.35, 1, { side: C.bois2, top: C.bois3 }); b.box(0, 0.12, 0.5, 2.5, 1.1, 0.04, C.bois1);
      b.glow(0.35, () => b.box(0.35, 0.5, 0.53, 1.6, 0.6, 0.03, C.lueur)); b.glow(0.4, () => b.box(0.62, 0.5, 0.56, 0.07, 0.6, 0.03, C.rouge));
      for (const y of [0.3, 0.75]) b.at(-0.9, y, 0.53, { rx: Math.PI / 2 }, () => b.cyl(0, 0, 0, 0.17, 0.17, 0.12, 8, C.laiton, { top: C.lueur }));
      b.box(1.1, 1.35, -0.2, 0.05, 1, 0.05, C.laiton);
    });
    at(b, -0.5, 1, { r: 0.15 }, () => { b.box(0, 0, 0, 1.1, 0.03, 0.7, C.creme); b.box(0, 0.03, 0, 0.8, 0.01, 0.08, C.bois1); });
  } },
  abysses: { felt: 'nuit', tapis: 'nuit', cotes: 8, props(b) {
    b.cyl(0, 0, 0, 1.2, 1.2, 0.18, 16, C.laiton, { top: C.bois3 }); b.glow(0.15, () => b.cyl(0, 0.18, 0, 0.92, 0.92, 0.03, 16, C.lune)); for (let i = 0; i < 8; i++) b.at(0, 0, 0, { ry: i * Q }, () => b.box(1.06, 0.18, 0, 0.13, 0.08, 0.13, C.lueur));
    at(b, 1.55, -0.5, {}, () => { b.cyl(0, 0, 0, 0.36, 0.36, 0.14, 8, C.bois0); b.glow(0.7, () => b.cyl(0, 0.14, 0, 0.26, 0.26, 0.6, 8, C.lueur)); b.cyl(0, 0.74, 0, 0.38, 0.12, 0.26, 8, C.bois0); });
    card(b, -1.5, 0.35, 0.25, 'creme', 'orange'); card(b, 0.4, 1.4, -0.1, 'creme', 'feutre2');
  } },
  complot: { felt: 'bordeaux', tapis: 'bordeaux', cotes: 8, props(b) {
    at(b, 0, -0.6, {}, () => { b.cyl(0, 0, 0, 0.5, 0.3, 0.14, 8, C.laiton); b.cyl(0, 0.14, 0, 0.09, 0.09, 1.1, 6, C.laiton); b.box(0, 0.9, 0, 1.5, 0.1, 0.1, C.laiton); for (const x of [-0.7, 0, 0.7]) { b.cyl(x, x ? 1 : 1.2, 0, 0.1, 0.1, 0.36, 6, C.creme); b.glow(1, () => b.cyl(x, (x ? 1 : 1.2) + 0.4, 0, 0.1, 0, 0.3, 4, C.lueur)); } });
    coins(b, -1.2, 0.4, 6); coins(b, -0.65, 0.75, 3); coins(b, 1.4, 0.1, 4); back(b, 0.35, 0.7, 0.1, 'vin2'); back(b, 0.95, 0.85, -0.15, 'vin2', 0.05);
  } },
  mutinerie: { felt: null, tapis: 'vert', cotes: 8, props(b) {
    at(b, -0.1, 0.15, { r: 0.12 }, () => { b.box(0, 0, 0, 2.9, 0.03, 1.9, C.papier1); b.box(-0.5, 0.03, -0.1, 0.8, 0.01, 0.6, C.feuille); b.box(0.7, 0.03, 0.35, 0.6, 0.01, 0.5, C.feuille); for (let i = 0; i < 5; i++) b.box(-0.2 + i * 0.22, 0.03, 0.55 - i * 0.12, 0.12, 0.012, 0.06, C.rouge); for (const x of [-1.5, 1.5]) b.box(x, 0, 0, 0.14, 0.16, 2, C.creme); });
    at(b, 1.35, -0.85, {}, () => { b.cyl(0, 0, 0, 0.36, 0.46, 0.45, 10, C.bois1); b.cyl(0, 0.45, 0, 0.46, 0.36, 0.45, 10, C.bois2, { top: C.bois0 }); b.cyl(0, 0.2, 0, 0.44, 0.45, 0.08, 10, C.nuit2, { open: true }); b.cyl(0, 0.66, 0, 0.45, 0.43, 0.08, 10, C.nuit2, { open: true }); });
    at(b, -1.35, -0.85, {}, () => { b.cyl(0, 0, 0, 0.34, 0.34, 0.12, 6, C.laiton); b.glow(0.8, () => b.cyl(0, 0.12, 0, 0.24, 0.24, 0.6, 6, C.lueur)); b.cyl(0, 0.72, 0, 0.38, 0.1, 0.28, 6, C.laiton); });
  } },
  neon: { felt: 'nuit', tapis: 'nuit', cotes: 28, props(b) {
    ['vin2', 'laiton', 'feuille', 'lune'].forEach((c, i) => at(b, 0, -0.95 + i * 0.52, {}, () => { b.box(0, 0, 0, 3, 0.1, 0.34, C.nuit0); b.glow(0.45, () => b.box(0, 0.12, 0, 2.6, 0.14, 0.14, C[c === 'vin2' ? 'rouge' : c])); for (const x of [-1.42, 1.42]) b.box(x, 0.08, 0, 0.2, 0.22, 0.24, C.laiton); }));
    die(b, -0.6, 1.25, 0.2, 6); die(b, 0.35, 1.2, -0.3, 3);
  } },
  palette: { felt: null, tapis: 'vert', cotes: 8, props(b) {
    at(b, 0, 0.35, {}, () => { b.box(0, 0, 0, 1.7, 0.08, 1.7, C.bois3); const r = rng('fresque'); for (let x = 0; x < 5; x++) for (let z = 0; z < 5; z++) b.box((x - 2) * 0.32, 0.08, (z - 2) * 0.32, 0.27, 0.04, 0.27, C[r.chance(0.35) ? 'papier1' : ['rouge', 'lune', 'laiton', 'feutre2', 'violet'][(x + z * 2) % 5]]); });
    [['rouge', -1.5, -0.1], ['lune', -1.2, -0.95], ['laiton', -0.3, -1.25], ['violet', 0.6, -1.2], ['feutre2', 1.35, -0.7]].forEach(([c, u, v]) => at(b, u, v, {}, () => { b.cyl(0, 0, 0, 0.3, 0.36, 0.44, 8, C.verre, { top: C[c] }); b.cyl(0, 0.44, 0, 0.3, 0.3, 0.04, 8, C[c]); }));
  } },
  piment: { felt: 'vert', tapis: 'bordeaux', cotes: 8, props(b) {
    at(b, 0.1, -0.45, {}, () => { b.cyl(0, 0, 0, 0.55, 0.8, 0.34, 10, C.nuit1, { top: C.nuit0 }); b.glow(0.8, () => b.cyl(0, 0.34, 0, 0.66, 0.66, 0.02, 10, C.orange)); for (let i = -2; i < 3; i++) b.box(i * 0.26, 0.37, 0, 0.07, 0.05, 1.4 - Math.abs(i) * 0.2, C.nuit1); });
    [[-0.25, -0.5, 0.3], [0.2, -0.3, -0.2], [0.5, -0.6, 0.5]].forEach(([u, v, r]) => chili(b, u, v, r, 0.42)); // sur le gril
    card(b, -1.25, 0.6, 0.2, 'lueur', 'rouge'); card(b, -0.45, 0.95, -0.08, 'creme', 'lune', 0.05); chili(b, 1.2, 0.5, 0.5); chili(b, 0.75, 1, -0.35); chili(b, 1.4, 1, 0.1);
  } },
};
