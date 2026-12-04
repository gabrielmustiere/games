// Catalogue des jeux. Chaque module expose :
//   meta                         { id, name, min, max, pitch, options[], rules[] }
//   create(seats, options, rng)  -> état initial (seats = [{ id, name }])
//   act(state, pid, action, rng) -> liste d'événements (lève GameError si l'action est refusée)
//   view(state, pid)             -> ce que ce joueur a le droit de voir (jamais la main des autres)
//   isOver(state)
const GAMES = [require('./tarot'), require('./huit'), require('./yams')];

module.exports = Object.fromEntries(GAMES.map((g) => [g.meta.id, g]));
