/* PORTRAITS — buste et visage des cartes à personnage (30 × 42), centrés sur x = 15. Chaque jeu ajoute coiffe et costume. */
import { C } from '../../engine/palette.js';

/** Épaules, à partir de la ligne y */
export function bust(p, y, c, dark) { [9, 13, 17, 19, 21, 22, 23, 23, 23, 23].forEach((w, j) => { const x = 15 - (w >> 1); p.rect(x, y + j, w, 1, C[c]).rect(x + w - Math.ceil(w / 4), y + j, Math.ceil(w / 4), 1, C[dark]); }); }
/** Visage de face, lumière à gauche */
export function head(p, y, s, sd, { eye = 'nuit0', mouth = 'vin2' } = {}) { p.rect(11, y + 1, 9, 8, C[s]).rect(12, y, 7, 10, C[s]).rect(18, y + 1, 2, 8, C[sd]).rect(13, y + 10, 5, 2, C[sd]).set(13, y + 4, C[eye]).set(17, y + 4, C[eye]).set(15, y + 6, C[sd]).rect(14, y + 8, 3, 1, C[mouth]); }
