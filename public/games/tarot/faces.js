/* CARTES du tarot africain — 22 cartes à masque. Quatre familles de force, plus l'Excuse. */
import { C } from '../../engine/palette.js';
import { pixmap } from '../../engine/pixmap.js';
import { rng } from '../../engine/rng.js';
import { CARD, cardBase, cardBack } from '../../engine/props/card.js';

export const BACK = cardBack({ fond: 'nuit2', motif: 'nuit3', filet: 'laiton' });
const TIER = (n) => (n === 0 ? { paper: 'verre', band: 'nuit3', zig: 'creme', ink: 'nuit0', m: ['violet', 'nuit3'], p: ['laiton', 'creme'] }
  : n >= 19 ? { paper: 'lueur', band: 'vin1', zig: 'laiton', ink: 'nuit0', m: ['vin2', 'vin1'], p: ['laiton', 'creme'] }
    : n >= 13 ? { paper: 'creme', band: 'rouge', zig: 'lueur', ink: 'nuit0', m: ['rouge', 'vin2'], p: ['laiton', 'creme'] }
      : n >= 7 ? { paper: 'creme', band: 'nuit3', zig: 'lune', ink: 'nuit0', m: ['lune', 'nuit3'], p: ['creme', 'laiton'] }
        : { paper: 'creme', band: 'bois2', zig: 'laiton', ink: 'nuit0', m: ['bois3', 'bois2'], p: ['creme', 'rouge'] });

/** Petit masque symétrique de 13 × 12, propre à chaque carte */
function mask(n, T) {
  const r = rng(`masque ${n}`); const p = pixmap(13, 12); const W = [3, 4, 4, 4, 4, 4, 3, 3, 2, 1];
  for (let y = 0; y < 10; y++) for (let x = 0; x <= W[y]; x++) for (const s of [-1, 1]) p.set(6 + s * x, y + 2, C[s > 0 && x === W[y] ? T.m[1] : T.m[0]]);
  for (let y = 0; y < 10; y++) for (let x = 0; x < W[y]; x++) { const v = r(); if (v < 0.26) for (const s of [-1, 1]) p.set(6 + s * x, y + 2, C[T.p[v < 0.15 ? 0 : 1]]); }
  for (const s of [-1, 1]) { p.rect(6 + (s > 0 ? 1 : -2), 5, 2, 1, C.nuit0); if (n >= 13 || n === 0) p.set(6 + s * 4, 1, C[T.p[0]]).set(6 + s * 5, 0, C[T.p[0]]); if (n >= 19) p.set(6 + s * 2, 0, C[T.p[1]]).set(6 + s * 2, 1, C[T.p[0]]); }
  return p.rect(6, 6, 1, 2, C[T.m[1]]).rect(5, 9, 3, 1, C.nuit0).set(6, n >= 19 ? 0 : 1, C[T.p[0]]);
}
const faces = new Map();
export function face(n) {
  if (faces.has(n)) return faces.get(n);
  const T = TIER(n); const { px: w, py: h } = CARD; const p = cardBase(C[T.paper], C.papier1);
  for (const y of [2, h - 5]) { p.rect(2, y, w - 4, 3, C[T.band]); for (let x = 3; x < w - 3; x++) p.set(x, y + [2, 1, 0, 1][x % 4], C[T.zig]); }
  const s = n === 0 ? 'EX' : String(n);
  p.textCenter(s, 7, C[T.ink], { sx: 2, sy: 3 });
  p.blit(mask(n, T), 9, 27 - 1);
  for (const [x, y] of [[4, 30], [5, 33], [4, 36], [25, 30], [24, 33], [25, 36]]) p.set(x, y, C[T.band]);
  faces.set(n, p);
  return p;
}
