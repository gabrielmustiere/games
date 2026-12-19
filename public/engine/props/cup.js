/* GOBELET à dés, en cuir cerclé de laiton. down : retourné sur la table */
import { C } from '../palette.js';

export function drawCup(b, { kind = 'bois2', down = true } = {}) {
  if (down) { b.cyl(0, 0, 0, 0.52, 0.4, 0.9, 12, C[kind], { top: C.bois1 }); b.cyl(0, 0.06, 0, 0.55, 0.54, 0.12, 12, C.laiton, { open: true }); } else { b.cyl(0, 0, 0, 0.38, 0.5, 0.9, 12, C[kind], { top: C.bois0 }); b.cyl(0, 0.72, 0, 0.5, 0.53, 0.14, 12, C.laiton, { open: true }); }
}
