/* REGISTRE des jeux côté client : habillage de chaque table et jeux déjà portés dans la nouvelle interface.
   Un jeu absent de READY se joue encore dans l'ancienne page (/ancien.html). */
export const READY = {
  tarot: () => import('./tarot/index.js'),
  frequence: () => import('./frequence/index.js'),
  oracles: () => import('./oracles/index.js'),
  mutinerie: () => import('./mutinerie/index.js'),
  complot: () => import('./complot/index.js'),
  palette: () => import('./palette/index.js'),
  neon: () => import('./neon/index.js'),
  menteurs: () => import('./menteurs/index.js'),
  surchauffe: () => import('./surchauffe/index.js'),
  minimax: () => import('./minimax/index.js'),
  huit: () => import('./huit/index.js'),
  abysses: () => import('./abysses/index.js'),
  yams: () => import('./yams/index.js'),
};
export const isReady = (id) => Object.hasOwn(READY, id);
const sheets = new Map();
const sheet = (href) => { if (!sheets.has(href)) sheets.set(href, new Promise((ok, ko) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; l.onload = ok; l.onerror = () => { sheets.delete(href); l.remove(); ko(new Error(href)); }; document.head.append(l); })); return sheets.get(href); };
/** Module d'un jeu et sa feuille de style (export `css`, facultatif) : rien n'est chargé avant qu'on y joue */
export async function loadGame(id) { const m = await READY[id](); if (m.css) await sheet(m.css); return m; }

/** Durée indicative d'une partie, pour l'info-bulle */
export const DURATION = { tarot: '30 min', huit: '20 min', yams: '25 min', minimax: '30 min', surchauffe: '20 min', oracles: '20 min', menteurs: '20 min', frequence: '20 min', abysses: '30 min', complot: '15 min', mutinerie: '30 min', neon: '15 min', palette: '30 min' };
