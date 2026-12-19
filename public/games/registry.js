/* REGISTRE des jeux côté client : habillage de chaque table et jeux déjà portés dans la nouvelle interface.
   Un jeu absent de READY se joue encore dans l'ancienne page (/ancien.html). */
export const READY = {
  // tarot: () => import('./tarot/index.js'),
};
export const isReady = (id) => Object.hasOwn(READY, id);

/** Durée indicative d'une partie, pour l'info-bulle */
export const DURATION = { tarot: '30 min', huit: '20 min', yams: '25 min', minimax: '30 min', surchauffe: '20 min', oracles: '20 min', menteurs: '20 min', frequence: '20 min', abysses: '30 min', complot: '15 min', mutinerie: '30 min', neon: '15 min', palette: '30 min' };
