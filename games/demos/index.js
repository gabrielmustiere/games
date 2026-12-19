// RÈGLES EN VIDÉO
// Pour chaque jeu, un scénario (games/demos/<jeu>.js) joue une vraie partie avec le vrai moteur du jeu,
// mains truquées, et note plan par plan ce que voit un joueur. Le client rejoue ces vues dans l'interface
// réelle du jeu, avec une caméra, un pointeur et une légende : de petites vidéos faites d'images du jeu.
//
// Un scénario :  module.exports = (d) => { … }
//   d.start({ players, options, seed })  crée la partie (joueurs p0…pN ; p0 = « TOI », celui dont on voit l'écran)
//   d.s                                  état du jeu, modifiable à la main pour truquer une donne
//   d.act(i, action)                     joue une vraie action pour le joueur i (erreur si le jeu la refuse)
//   d.offline(i, true)                   marque un joueur absent
//   d.chapter(titre, [lignes])           ouvre un chapitre (une étape des règles)
//   d.shot(légende, options)             enregistre un plan : la vue du joueur à cet instant
//
// Options d'un plan (toutes facultatives) :
//   focus : sélecteur CSS (ou liste) que la caméra cadre ; sans focus, toute la table
//   click : sélecteur de l'élément sur lequel le pointeur vient cliquer (un vrai clic dans l'interface)
//   point : sélecteur que le pointeur désigne, sans cliquer
//   mark  : sélecteur (ou liste) entouré d'un cadre clignotant
//   type  : [sélecteur, texte] saisi lettre à lettre dans un champ
//   toast : message affiché comme en partie
//   fx    : 'confetti' | 'shake' | 'flash' | { burst: sélecteur, colors: [...], shape } | { rain: 'bubbles' }
//   ms    : durée du plan (sinon calculée d'après la longueur de la légende)
//   as    : indice du joueur dont on montre l'écran (0 par défaut)
//   same  : true = garde l'écran du plan précédent (pour montrer un choix local avant la réponse du serveur)
//   zoom  : agrandissement maximal de la caméra (1.6 par défaut)
//   seated: false = vue d'un spectateur
const GAMES = require('../index');

const NAMES = ['Toi', 'Léa', 'Max', 'Zoé', 'Noa', 'Inès', 'Tom', 'Jade', 'Hugo', 'Lina'];

// rng(n) -> entier dans [0, n), déterministe
function seeded(seed = 1) {
  let a = (seed >>> 0) || 1;
  return (n) => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n);
  };
}

class Demo {
  constructor(game) {
    this.game = game;
    this.chapters = [];
    this.cur = null;
    this.s = null;
    this.seats = [];
    this.away = new Set();
    this.rng = seeded(1);
  }

  pid(i) { return typeof i === 'number' ? `p${i}` : i; }

  start({ players = this.game.meta.min, options = {}, seed = 1 } = {}) {
    this.seats = Array.from({ length: players }, (_, i) => ({ id: `p${i}`, name: NAMES[i] }));
    this.rng = seeded(seed);
    this.away = new Set();
    const defaults = Object.fromEntries(this.game.meta.options.map((o) => [o.key, o.default]));
    this.s = this.game.create(this.seats, { ...defaults, ...options }, this.rng);
    return this.s;
  }

  offline(i, off = true) {
    if (off) this.away.add(this.pid(i));
    else this.away.delete(this.pid(i));
  }

  act(i, action) {
    const env = { online: (id) => !this.away.has(id) };
    return this.game.act(this.s, this.pid(i), action, this.rng, env);
  }

  chapter(title, lines = []) {
    this.cur = { title, lines, shots: [] };
    this.chapters.push(this.cur);
    return this.cur;
  }

  shot(caption, o = {}) {
    if (!this.cur) this.chapter('RÈGLES');
    const { as = 0, same = false, ...rest } = o;
    const me = this.pid(as);
    const shot = { caption, me, ...rest };
    if (same) shot.same = true;
    else {
      if (!this.s) throw new Error('d.start() avant le premier plan');
      shot.view = structuredClone(this.game.view(this.s, shot.seated === false ? 'spectateur' : me));
      if (this.game.isOver(this.s)) shot.over = true;
    }
    if (this.away.size) shot.offline = [...this.away];
    this.cur.shots.push(shot);
    return shot;
  }
}

// Construit la démonstration d'un jeu : { id, name, me, players, chapters }
function build(id) {
  const game = GAMES[id];
  if (!game) return null;
  const script = require(`./${id}.js`);
  const d = new Demo(game);
  script(d);
  const players = new Map();
  // tous les joueurs apparus dans le scénario (une démo peut relancer une partie avec plus de monde)
  for (const ch of d.chapters) {
    for (const sh of ch.shots) for (const p of sh.view?.players || []) if (p && p.id) players.set(p.id, null);
  }
  for (let i = 0; i < NAMES.length; i++) if (players.has(`p${i}`) || d.seats.some((s) => s.id === `p${i}`)) players.set(`p${i}`, NAMES[i]);
  return {
    id,
    name: game.meta.name,
    me: 'p0',
    players: [...players].filter(([, n]) => n).map(([pid, name]) => ({ id: pid, name })),
    chapters: d.chapters,
  };
}

const cache = new Map();
function get(id) {
  if (typeof id !== 'string' || !Object.hasOwn(GAMES, id)) return null;
  if (!cache.has(id)) {
    let demo = null;
    try {
      demo = build(id);
    } catch (e) {
      if (e.code !== 'MODULE_NOT_FOUND') console.error(`[démo ${id}]`, e);
    }
    cache.set(id, demo ? JSON.stringify(demo) : null);
  }
  return cache.get(id);
}

module.exports = { get, build, Demo, NAMES };
