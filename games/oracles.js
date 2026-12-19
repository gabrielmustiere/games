// ORACLES
// Deux guildes de mages (Soleil et Lune) se disputent un grimoire de 25 mots.
// Chaque guilde a un oracle, le seul à voir quels mots sont ses runes.
// L'oracle donne un indice d'un seul mot et un nombre ; sa guilde révèle des mots.
// Bon mot : on continue (nombre + 1 essais max). Mot neutre ou adverse : fin du tour.
// Mot maudit : défaite immédiate. La première guilde à révéler toutes ses runes gagne.
const { defaultRng, shuffle, assert, cleanText, fold, num, str } = require('./common');
const WORDS = require('./data/oracles-mots');

const TEAMS = ['sun', 'moon'];
const TEAM_NAME = { sun: 'Soleil', moon: 'Lune' };
const other = (t) => (t === 'sun' ? 'moon' : 'sun');
const INF = 'inf';

const meta = {
  id: 'oracles',
  name: 'Oracles',
  min: 4,
  max: 10,
  pitch: 'Deux guildes de mages. Un indice, un nombre, et gare au mot maudit.',
  options: [],
  rules: [
    'Deux guildes : Soleil et Lune. Chacune a un oracle, les autres sont ses mages.',
    'Le grimoire : 25 mots. 9 runes pour la guilde qui commence, 8 pour l’autre, 7 neutres, 1 maudit.',
    'Seuls les oracles voient à qui appartient chaque mot.',
    'À son tour, l’oracle donne un indice : un seul mot et un nombre (0 à 9 ou ∞).',
    'L’indice ne peut pas être un mot de la grille, ni en contenir un, ni y être contenu.',
    'Les mages choisissent un mot pour le pointer, puis une seconde fois pour le révéler.',
    'Bonne rune : on continue, jusqu’à nombre + 1 essais (illimité avec 0 ou ∞).',
    'Mot neutre ou rune adverse : fin du tour. La rune adverse compte pour l’adversaire.',
    'Mot maudit : la guilde perd aussitôt.',
    'On peut passer après au moins un mot révélé.',
    'La première guilde dont toutes les runes sont révélées gagne.',
  ],
};

// fold de common supprime Œ/Æ (pas de décomposition Unicode) : on les développe d'abord
const wfold = (w) => fold(str(w).replace(/œ/gi, 'OE').replace(/æ/gi, 'AE'));

function create(seats, opts = {}, rng = defaultRng) {
  const start = TEAMS[rng(2)];
  const words = shuffle([...WORDS], rng).slice(0, 25);
  const colors = [
    ...Array(9).fill(start),
    ...Array(8).fill(other(start)),
    ...Array(7).fill('neutral'),
    'curse',
  ];
  shuffle(colors, rng);
  const players = seats.map((p, i) => ({ id: p.id, team: TEAMS[i % 2] }));
  const s = {
    players,
    oracles: {
      sun: players.find((p) => p.team === 'sun')?.id ?? null,
      moon: players.find((p) => p.team === 'moon')?.id ?? null,
    },
    phase: 'teams',
    start,
    words,
    key: colors,
    revealed: Array(25).fill(null), // null ou { pid, team } (qui l'a révélé, pour quelle guilde)
    turn: start,
    clue: null, // { word, count, max, guesses }
    pointed: null, // { i, pid }
    log: [], // { team, word, count, found } (les LOG_MAX derniers)
    clues: 0, // nombre d'indices donnés depuis le début
    // Joueurs qui ont vu la clé (oracles, remplaçants) : ils ne peuvent plus deviner,
    // sinon prendre la place d'un oracle absent permettrait de lire la grille puis de redevenir mage
    seers: [],
    lastReveal: null,
    winTeam: null,
    reason: null, // 'runes' | 'curse'
    winners: null,
  };
  return s;
}

const LOG_MAX = 40;
const byId = (s, pid) => s.players.find((p) => p.id === pid);
const isSeer = (s, pid) => s.seers.includes(pid);
// Ceux qui peuvent encore deviner dans une guilde
const guessersOf = (s, team) => members(s, team).filter((p) => p.id !== s.oracles[team] && !isSeer(s, p.id));
const members = (s, team) => s.players.filter((p) => p.team === team);
const total = (s, team) => (team === s.start ? 9 : 8);
const remaining = (s, team) => s.key.filter((k, i) => k === team && !s.revealed[i]).length;

function teamsReady(s) {
  return TEAMS.every((t) => members(s, t).length >= 2 && s.oracles[t] && byId(s, s.oracles[t])?.team === t);
}

// Raison qui interdit un indice (null si valide)
function clueProblem(s, word) {
  if (!word) return 'Écris un indice';
  if (/\s/.test(word)) return 'Un seul mot, sans espace';
  if (!/^[\p{L}\p{N}'’-]+$/u.test(word)) return 'Lettres seulement';
  const f = wfold(word);
  if (f.length < 2) return 'Indice trop court';
  for (let i = 0; i < 25; i++) {
    if (s.revealed[i]) continue;
    const w = wfold(s.words[i]);
    if (f === w) return `Interdit : c’est un mot de la grille (${s.words[i]})`;
    if ((w.length >= 3 && f.includes(w)) || (f.length >= 3 && w.includes(f))) {
      return `Interdit : trop proche de ${s.words[i]}`;
    }
  }
  return null;
}

function endTurn(s, events, why) {
  events.push({ type: 'endTurn', team: s.turn, why });
  s.turn = other(s.turn);
  s.phase = 'clue';
  s.clue = null;
  s.pointed = null;
}

function finish(s, team, reason, events) {
  s.phase = 'over';
  s.winTeam = team;
  s.reason = reason;
  s.pointed = null;
  s.winners = members(s, team).map((p) => p.id);
  events.push({ type: 'over', winners: s.winners, team, reason });
}

function reveal(s, i, pid, events) {
  const team = s.turn;
  const color = s.key[i];
  s.revealed[i] = { pid, team };
  s.pointed = null;
  s.clue.guesses++;
  s.lastReveal = { i, pid, color };
  const entry = s.log[s.log.length - 1];
  if (entry && color === team) entry.found++;
  events.push({ type: 'reveal', i, word: s.words[i], color, pid, team });

  if (color === 'curse') return finish(s, other(team), 'curse', events);
  for (const t of [team, other(team)]) {
    if (remaining(s, t) === 0) return finish(s, t, 'runes', events);
  }
  if (color !== team) return endTurn(s, events, color === 'neutral' ? 'neutral' : 'enemy');
  if (s.clue.max != null && s.clue.guesses >= s.clue.max) return endTurn(s, events, 'max');
}

function act(s, pid, a, rng = defaultRng, env = {}) {
  const online = typeof env.online === 'function' ? env.online : () => true;
  const me = byId(s, pid);
  assert(me, 'Tu ne joues pas cette partie');
  assert(s.phase !== 'over', 'Partie terminée');
  const events = [];

  // --- Composition des guildes ---
  if (a.type === 'team') {
    assert(s.phase === 'teams', 'Les guildes sont déjà formées');
    assert(TEAMS.includes(a.team), 'Guilde inconnue');
    if (me.team === a.team) return events;
    const old = me.team;
    me.team = a.team;
    if (s.oracles[old] === pid) s.oracles[old] = members(s, old)[0]?.id ?? null;
    if (!s.oracles[a.team]) s.oracles[a.team] = pid;
    events.push({ type: 'team', pid, team: a.team });
    return events;
  }
  if (a.type === 'oracle') {
    assert(s.phase === 'teams', 'Les guildes sont déjà formées');
    assert(s.oracles[me.team] !== pid, 'Tu es déjà l’oracle');
    s.oracles[me.team] = pid;
    events.push({ type: 'oracle', pid, team: me.team });
    return events;
  }
  if (a.type === 'go') {
    assert(s.phase === 'teams', 'La partie a déjà commencé');
    for (const t of TEAMS) {
      assert(members(s, t).length >= 2, `Il faut au moins 2 mages chez ${TEAM_NAME[t]}`);
      assert(s.oracles[t], `Il manque un oracle chez ${TEAM_NAME[t]}`);
    }
    s.phase = 'clue';
    s.turn = s.start;
    s.seers = TEAMS.map((t) => s.oracles[t]);
    events.push({ type: 'go', start: s.start });
    return events;
  }

  // --- Oracle absent : un mage connecté de la guilde prend sa place ---
  if (a.type === 'replace') {
    assert(s.phase === 'clue' || s.phase === 'guess', 'Pas le moment');
    const team = TEAMS.includes(a.team) ? a.team : s.turn;
    const cur = s.oracles[team];
    assert(!online(cur), 'L’oracle est connecté');
    // de préférence quelqu'un qui a déjà vu la clé (l'ancien oracle revenu) : aucun mage de plus ne la découvre
    const avail = members(s, team).filter((p) => p.id !== cur && online(p.id));
    const next = avail.find((p) => isSeer(s, p.id)) || avail[0];
    assert(next, `Personne de connecté chez ${TEAM_NAME[team]}`);
    s.oracles[team] = next.id;
    if (!isSeer(s, next.id)) s.seers.push(next.id);
    if (s.pointed && s.pointed.pid === next.id) s.pointed = null;
    events.push({ type: 'replace', team, pid: next.id, old: cur });
    return events;
  }

  // --- Indice ---
  if (a.type === 'clue') {
    assert(s.phase === 'clue', 'Pas le moment de donner un indice');
    assert(s.oracles[s.turn] === pid, s.oracles[me.team] === pid ? 'Ce n’est pas le tour de ta guilde' : 'Seul l’oracle donne l’indice');
    const word = cleanText(a.word, 24).toLocaleUpperCase('fr-FR');
    const problem = clueProblem(s, word);
    assert(!problem, problem);
    const count = a.count === INF ? INF : num(a.count);
    assert(count === INF || (Number.isInteger(count) && count >= 0 && count <= 9), 'Nombre : 0 à 9 ou ∞');
    s.clue = { word, count, max: count === INF || count === 0 ? null : count + 1, guesses: 0 };
    s.log.push({ team: s.turn, word, count, found: 0 });
    if (s.log.length > LOG_MAX) s.log.shift();
    s.clues = (s.clues || 0) + 1;
    s.phase = 'guess';
    events.push({ type: 'clue', pid, team: s.turn, word, count });
    return events;
  }

  // --- Les mages pointent puis révèlent ---
  if (a.type === 'point') {
    assert(s.phase === 'guess', s.phase === 'clue' ? 'Attends l’indice de l’oracle' : 'Pas le moment');
    assert(me.team === s.turn, 'Ce n’est pas le tour de ta guilde');
    assert(s.oracles[me.team] !== pid, 'L’oracle ne choisit pas : il a déjà parlé');
    assert(!isSeer(s, pid), 'Tu as vu la clé en remplaçant l’oracle : tu ne peux plus deviner');
    const i = num(a.i);
    assert(Number.isInteger(i) && i >= 0 && i < 25, 'Mot inconnu');
    assert(!s.revealed[i], 'Mot déjà révélé');
    if (s.pointed && s.pointed.i === i) {
      reveal(s, i, pid, events);
      return events;
    }
    s.pointed = { i, pid };
    events.push({ type: 'point', i, pid });
    return events;
  }

  if (a.type === 'pass') {
    assert(s.phase === 'guess', 'Pas le moment');
    // plus personne pour deviner (absents, ou tous ont vu la clé) : n'importe qui peut passer
    const absent = guessersOf(s, s.turn).every((p) => !online(p.id));
    if (!absent) {
      assert(me.team === s.turn, 'Ce n’est pas le tour de ta guilde');
      assert(s.oracles[me.team] !== pid && !isSeer(s, pid), 'Seuls les mages peuvent passer');
      assert(s.clue.guesses >= 1, 'Révèle au moins un mot avant de passer');
    }
    events.push({ type: 'pass', pid, team: s.turn });
    endTurn(s, events, 'pass');
    return events;
  }

  assert(false, 'Action inconnue');
}

function view(s, pid) {
  const me = byId(s, pid);
  const isOracle = !!me && s.oracles[me.team] === pid;
  const showKey = s.phase === 'over' || (isOracle && s.phase !== 'teams');
  return {
    phase: s.phase,
    start: s.start,
    turn: s.phase === 'teams' || s.phase === 'over' ? null : s.turn,
    players: s.players.map((p) => ({ id: p.id, team: p.team, oracle: s.oracles[p.team] === p.id, seer: isSeer(s, p.id) })),
    oracles: s.oracles,
    myTeam: me ? me.team : null,
    isOracle,
    ready: s.phase === 'teams' ? teamsReady(s) : true,
    words: s.phase === 'teams' ? null : s.words,
    // couleur d'un mot : seulement s'il est révélé (ou pour l'oracle, ou en fin de partie)
    revealed: s.revealed.map((r, i) => (r ? { color: s.key[i], pid: r.pid } : null)),
    key: showKey ? s.key : null,
    clue: s.clue,
    pointed: s.phase === 'guess' ? s.pointed : null,
    log: s.log,
    clues: s.clues || 0,
    lastReveal: s.lastReveal,
    left: { sun: remaining(s, 'sun'), moon: remaining(s, 'moon') },
    total: { sun: total(s, 'sun'), moon: total(s, 'moon') },
    winTeam: s.winTeam,
    reason: s.reason,
    winners: s.winners,
  };
}

const isOver = (s) => s.phase === 'over';

module.exports = { meta, create, act, view, isOver, clueProblem, wfold, TEAM_NAME };
