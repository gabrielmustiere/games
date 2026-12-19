/* APPARENCE d'un joueur — module pur. Une apparence est une courte chaîne de chiffres (« 1-3-0-5-2 »), tirée par défaut
   de l'identifiant du joueur. Elle décrit à la fois l'avatar assis dans la scène et son portrait dans l'interface. */
import { rng } from './rng.js';

export const LOOK = {
  peau: ['peau2', 'peau1', 'peau0'],
  coiffure: ['rasé', 'court', 'long', 'piques', 'boule', 'chignon', 'crête', 'frange'],
  cheveux: ['bois0', 'bois2', 'laiton', 'orange', 'nuit2', 'papier1', 'violet', 'vin2'],
  habit: ['rouge', 'lune', 'feutre2', 'violet', 'orange', 'papier1', 'ardoise', 'vin2'],
  accessoire: ['aucun', 'lunettes', 'bonnet', 'casque audio', 'béret', 'écharpe'],
};
const KEYS = Object.keys(LOOK);
export const encodeLook = (l) => KEYS.map((k) => l[k]).join('-');
/** Toute chaîne est acceptée : ce qui est absent ou hors limites retombe sur la valeur par défaut */
export function decodeLook(s, fallback = defaultLook('')) {
  const v = String(s ?? '').split('-');
  return Object.fromEntries(KEYS.map((k, i) => { const n = /^\d{1,2}$/.test(v[i] ?? '') ? Number(v[i]) : -1; return [k, n >= 0 && n < LOOK[k].length ? n : fallback[k]]; }));
}
export function defaultLook(pid) {
  const r = rng(`look:${pid}`);
  return Object.fromEntries(KEYS.map((k) => [k, r.int(0, LOOK[k].length - 1)]));
}
export const colorsOf = (l) => ({ skin: LOOK.peau[l.peau], hair: LOOK.cheveux[l.cheveux], shirt: LOOK.habit[l.habit], style: LOOK.coiffure[l.coiffure], acc: LOOK.accessoire[l.accessoire] });
export const COMBINATIONS = KEYS.reduce((n, k) => n * LOOK[k].length, 1);
