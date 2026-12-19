// Catalogue des jeux. Chaque module expose :
//   meta                              { id, name, min, max, pitch, options[], rules[] }
//                                     option : { key, label, min, max, default, step?, labels? } (labels[v] remplace la valeur affichée)
//   create(seats, options, rng)       -> état initial (seats = [{ id, name }])
//   act(state, pid, action, rng, env) -> liste d'événements (lève GameError si l'action est refusée)
//                                        env.online(pid) : le joueur a-t-il un onglet ouvert ?
//   view(state, pid)                  -> ce que ce joueur a le droit de voir (jamais la main des autres)
//   isOver(state)
const GAMES = [
  require('./tarot'),
  require('./huit'),
  require('./yams'),
  require('./minimax'),
  require('./surchauffe'),
  require('./oracles'),
  require('./menteurs'),
  require('./frequence'),
  require('./abysses'),
  require('./complot'),
  require('./mutinerie'),
  require('./neon'),
  require('./palette'),
  require('./piment'),
];

module.exports = Object.fromEntries(GAMES.map((g) => [g.meta.id, g]));
