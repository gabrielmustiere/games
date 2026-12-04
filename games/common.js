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

function clampInt(v, min, max, def) {
  const n = Math.floor(Number(v));
  if (!Number.isFinite(n)) return def;
  return Math.min(max, Math.max(min, n));
}

function assert(cond, msg) {
  if (!cond) throw new GameError(msg);
}

module.exports = { GameError, defaultRng, shuffle, clampInt, assert };
