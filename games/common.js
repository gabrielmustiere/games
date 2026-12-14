// Outils partagés par les jeux (côté serveur)
const crypto = require('node:crypto');

// Erreur "métier" : renvoyée telle quelle au joueur (409)
class GameError extends Error {}

// rng(n) -> entier dans [0, n). Par défaut : hasard cryptographique, personne ne peut prédire.
const defaultRng = (n) => crypto.randomInt(n);

function shuffle(arr, rng = defaultRng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = rng(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Conversions sûres d'une valeur envoyée par un client : seuls les nombres et les textes comptent.
// String()/Number() sur un objet piégé ({"toString":1}) lèveraient une exception.
const num = (v) => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN);
const str = (v) => (typeof v === 'string' ? v : typeof v === 'number' && Number.isFinite(v) ? String(v) : '');
// Index entier dans [0, n) ou -1
const index = (v, n) => {
  const i = num(v);
  return Number.isInteger(i) && i >= 0 && i < n ? i : -1;
};

function clampInt(v, min, max, def) {
  const n = Math.floor(num(v));
  if (!Number.isFinite(n)) return def;
  return Math.min(max, Math.max(min, n));
}

function assert(cond, msg) {
  if (!cond) throw new GameError(msg);
}

// Texte libre saisi par un joueur (indice, mot…) : sans caractères de contrôle, espaces réduits, tronqué
function cleanText(v, max = 40) {
  return str(v)
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

// Pour comparer des mots : majuscules, sans accents ni ponctuation ("Éléphant !" -> "ELEPHANT")
function fold(v) {
  return str(v)
    .replace(/œ/gi, 'OE')
    .replace(/æ/gi, 'AE')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

module.exports = { GameError, defaultRng, shuffle, clampInt, assert, cleanText, fold, num, str, index };
