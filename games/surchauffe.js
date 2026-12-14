// SURCHAUFFE
// Stop ou encore : chacun alimente son réacteur avec des cartes ÉNERGIE (0 à 12).
// Une valeur en double et le réacteur surchauffe : 0 point pour la manche (sauf avec un BOUCLIER).
// 7 valeurs différentes : HYPERESPACE, +15 et la manche s'arrête pour tout le monde.
// Cartes : énergie (Ek), boost (Bk = +k), multiplicateur (X2), actions (GEL, TURBO, SHIELD).
const { defaultRng, shuffle, clampInt, assert } = require('./common');

const HYPER = 7;
const HYPER_BONUS = 15;

const meta = {
  id: 'surchauffe',
  name: 'SURCHAUFFE',
  min: 2,
  max: 8,
  pitch: 'PIOCHE TANT QUE TU OSES. UN DOUBLON ET TON RÉACTEUR EXPLOSE.',
  options: [{ key: 'goal', label: 'OBJECTIF', min: 100, max: 300, step: 50, default: 200 }],
  rules: [
    'À TON TOUR : PIOCHER (UNE CARTE DE PLUS DANS TON RÉACTEUR) OU STOP (TU ENCAISSES ET TU SORS DE LA MANCHE).',
    'PAS DE STOP SANS AU MOINS UNE CARTE ÉNERGIE.',
    'ÉNERGIE DÉJÀ PRÉSENTE DEVANT TOI = SURCHAUFFE : 0 POINT POUR LA MANCHE. UN BOUCLIER ANNULE LA SURCHAUFFE (IL PART AVEC LE DOUBLON).',
    '7 VALEURS D’ÉNERGIE DIFFÉRENTES = HYPERESPACE : +15 ET LA MANCHE S’ARRÊTE POUR TOUT LE MONDE.',
    'PAQUET : ÉNERGIE 0 ET 1 EN 1 EXEMPLAIRE, PUIS CHAQUE VALEUR N DE 2 À 12 EN N EXEMPLAIRES. PLUS LA VALEUR EST FORTE, PLUS ELLE EST FRÉQUENTE.',
    'BOOSTS +2 À +10 : AJOUTÉS AU SCORE. ×2 : DOUBLE LA SOMME DES ÉNERGIES (PAS LES BOOSTS).',
    'GEL : LA CIBLE CHOISIE ENCAISSE ET SORT DE LA MANCHE.',
    'TURBO : LA CIBLE RETOURNE 3 CARTES D’AFFILÉE. LES ACTIONS PIOCHÉES PENDANT LE TURBO SONT JOUÉES APRÈS.',
    'BOUCLIER : TU LE GARDES. SI TU EN AS DÉJÀ UN, DONNE-LE À UN JOUEUR ACTIF QUI N’EN A PAS.',
    'LES ACTIONS VISENT UN JOUEUR ENCORE ACTIF, TOI COMPRIS.',
    'LA PARTIE S’ARRÊTE À LA FIN DE LA MANCHE OÙ QUELQU’UN ATTEINT L’OBJECTIF. LE PLUS GROS TOTAL GAGNE.',
  ],
};

// ---------------------------------------------------------------------------
// Cartes
// ---------------------------------------------------------------------------
const kind = (c) => (c[0] === 'E' ? 'energy' : c[0] === 'B' ? 'boost' : c === 'X2' ? 'mult' : 'action');
const valueOf = (c) => Number(c.slice(1));

function makeDeck() {
  const deck = ['E0', 'E1'];
  for (let n = 2; n <= 12; n++) for (let i = 0; i < n; i++) deck.push('E' + n);
  for (const b of [2, 4, 6, 8, 10]) deck.push('B' + b);
  deck.push('X2');
  for (let i = 0; i < 3; i++) deck.push('GEL', 'TURBO', 'SHIELD');
  return deck;
}

const energies = (p) => p.cards.filter((c) => kind(c) === 'energy').map(valueOf);

function roundScore(p) {
  if (p.status === 'busted') return 0;
  let sum = energies(p).reduce((a, b) => a + b, 0);
  if (p.cards.includes('X2')) sum *= 2;
  sum += p.cards.filter((c) => kind(c) === 'boost').reduce((a, c) => a + valueOf(c), 0);
  if (p.hyper) sum += HYPER_BONUS;
  return sum;
}

// ---------------------------------------------------------------------------
// État
// ---------------------------------------------------------------------------
function create(seats, opts = {}, rng = defaultRng) {
  const s = {
    players: seats.map((p) => ({ id: p.id, total: 0, cards: [], shield: false, status: 'active', hyper: false })),
    goal: clampInt(opts.goal, 100, 300, 200),
    deck: shuffle(makeDeck(), rng),
    discard: [],
    round: 0,
    first: rng(seats.length),
    turn: null,
    phase: 'play',
    pending: [], // actions à résoudre : { card, by }
    results: null,
    winners: null,
  };
  startRound(s, true);
  return s;
}

const byId = (s, pid) => s.players.find((p) => p.id === pid);
const active = (s) => s.players.filter((p) => p.status === 'active');

function startRound(s, initial = false) {
  s.round++;
  if (!initial) s.first = (s.first + 1) % s.players.length;
  for (const p of s.players) {
    p.cards = [];
    p.shield = false;
    p.status = 'active';
    p.hyper = false;
  }
  s.phase = 'play';
  s.pending = [];
  s.results = null;
  s.turn = s.players[s.first].id;
}

function draw(s, rng) {
  if (!s.deck.length) {
    s.deck = shuffle(s.discard, rng);
    s.discard = [];
  }
  return s.deck.pop() ?? null;
}

// Joueur suivant encore actif après pid (dans l'ordre de la table)
function nextActive(s, pid) {
  const n = s.players.length;
  const i = s.players.findIndex((p) => p.id === pid);
  for (let k = 1; k <= n; k++) {
    const p = s.players[(i + k) % n];
    if (p.status === 'active') return p.id;
  }
  return null;
}

// Cibles possibles pour l'action en attente
function targetsFor(s, pending) {
  if (!pending) return [];
  if (pending.card === 'SHIELD') return active(s).filter((p) => p.id !== pending.by && !p.shield).map((p) => p.id);
  return active(s).map((p) => p.id);
}

// Une carte arrive devant p. Renvoie 'hyper' si la manche s'arrête.
function receive(s, p, card, events, { queue = null, rng } = {}) {
  const k = kind(card);
  if (k === 'energy') {
    if (energies(p).includes(valueOf(card))) {
      if (p.shield) {
        p.shield = false;
        s.discard.push(card, 'SHIELD');
        events.push({ type: 'shield', pid: p.id, card });
        return null;
      }
      p.cards.push(card);
      p.status = 'busted';
      events.push({ type: 'bust', pid: p.id, card });
      return null;
    }
    p.cards.push(card);
    if (new Set(energies(p)).size >= HYPER) {
      p.hyper = true;
      events.push({ type: 'hyper', pid: p.id });
      return 'hyper';
    }
    return null;
  }
  if (k === 'boost' || k === 'mult') {
    p.cards.push(card);
    return null;
  }
  if (card === 'SHIELD') {
    if (!p.shield) {
      p.shield = true;
      events.push({ type: 'gainShield', pid: p.id });
      return null;
    }
    // déjà protégé : il faudra le donner
    (queue || s.pending).push({ card: 'SHIELD', by: p.id });
    return null;
  }
  // GEL / TURBO : on choisit une cible
  (queue || s.pending).push({ card, by: p.id });
  return null;
}

// Résout les actions en attente tant qu'aucun choix n'est nécessaire.
// Renvoie true si la manche est finie (hyperespace).
function settle(s, events, rng) {
  while (s.pending.length) {
    const pend = s.pending[0];
    const owner = byId(s, pend.by);
    // un joueur sorti de la manche ne joue plus ses actions
    if (owner.status !== 'active') {
      s.pending.shift();
      s.discard.push(pend.card);
      continue;
    }
    const targets = targetsFor(s, pend);
    if (pend.card === 'SHIELD' && targets.length === 0) {
      s.pending.shift();
      s.discard.push('SHIELD');
      events.push({ type: 'discardShield', pid: pend.by });
      continue;
    }
    if (targets.length === 1) {
      s.pending.shift();
      if (resolve(s, pend, targets[0], events, rng)) return true;
      continue;
    }
    s.phase = 'target';
    return false;
  }
  s.phase = 'play';
  return false;
}

// Applique une action à sa cible. Renvoie true si hyperespace.
function resolve(s, pend, target, events, rng) {
  const t = byId(s, target);
  if (pend.card === 'SHIELD') {
    t.shield = true;
    events.push({ type: 'giveShield', pid: pend.by, target });
    return false;
  }
  s.discard.push(pend.card);
  if (pend.card === 'GEL') {
    t.status = 'stopped';
    events.push({ type: 'gel', pid: pend.by, target, score: roundScore(t) });
    return false;
  }
  // TURBO : 3 cartes d'affilée, les actions piochées attendent la fin
  events.push({ type: 'turbo', pid: pend.by, target });
  const queued = [];
  for (let i = 0; i < 3 && t.status === 'active'; i++) {
    const card = draw(s, rng);
    if (!card) break;
    events.push({ type: 'draw', pid: target, card, turbo: i + 1 });
    if (receive(s, t, card, events, { queue: queued, rng }) === 'hyper') {
      for (const q of queued) s.discard.push(q.card);
      return true;
    }
  }
  if (t.status === 'active') s.pending.unshift(...queued);
  else for (const q of queued) s.discard.push(q.card);
  return false;
}

// Après une action : actions en attente, puis joueur suivant ou fin de manche
function advance(s, events, rng, hyper = false) {
  if (!hyper) hyper = settle(s, events, rng);
  if (hyper) return endRound(s, events);
  if (s.phase === 'target') return;
  if (!active(s).length) return endRound(s, events);
  s.turn = nextActive(s, s.turn);
}

function endRound(s, events) {
  s.pending.forEach((p) => s.discard.push(p.card));
  s.pending = [];
  s.results = s.players.map((p) => {
    const points = roundScore(p);
    p.total += points;
    return {
      pid: p.id,
      status: p.hyper ? 'hyper' : p.status === 'busted' ? 'busted' : 'banked',
      cards: [...p.cards],
      points,
      total: p.total,
    };
  });
  for (const p of s.players) {
    s.discard.push(...p.cards);
    if (p.shield) s.discard.push('SHIELD');
    p.cards = [];
    p.shield = false;
  }
  s.turn = null;
  const best = Math.max(...s.players.map((p) => p.total));
  if (best >= s.goal) {
    s.phase = 'over';
    s.winners = s.players.filter((p) => p.total === best).map((p) => p.id);
    events.push({ type: 'roundEnd', results: s.results });
    events.push({ type: 'over', winners: s.winners });
  } else {
    s.phase = 'score';
    events.push({ type: 'roundEnd', results: s.results });
  }
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------
function act(s, pid, a, rng = defaultRng, env = {}) {
  const me = byId(s, pid);
  assert(me, 'TU NE JOUES PAS CETTE PARTIE');
  assert(s.phase !== 'over', 'PARTIE TERMINÉE');
  const events = [];

  if (a.type === 'next') {
    assert(s.phase === 'score', 'LA MANCHE N’EST PAS FINIE');
    startRound(s);
    events.push({ type: 'round', round: s.round, first: s.turn });
    return events;
  }

  if (a.type === 'afk') {
    // un absent bloque la partie : on décide à sa place (STOP, ou cible par défaut)
    const online = env.online || (() => true);
    if (s.phase === 'play') {
      assert(!online(s.turn), 'CE JOUEUR EST LÀ : ATTENDS-LE');
      const p = byId(s, s.turn);
      p.status = 'stopped';
      events.push({ type: 'stop', pid: p.id, afk: true, score: roundScore(p) });
      advance(s, events, rng);
      return events;
    }
    if (s.phase === 'target') {
      const pend = s.pending[0];
      assert(!online(pend.by), 'CE JOUEUR EST LÀ : ATTENDS-LE');
      const targets = targetsFor(s, pend);
      // GEL sur lui-même (il encaisse), TURBO sur quelqu'un d'autre, BOUCLIER au premier venu
      let target = targets[0];
      if (pend.card === 'GEL' && targets.includes(pend.by)) target = pend.by;
      if (pend.card === 'TURBO') target = targets.find((t) => t !== pend.by) || targets[0];
      s.pending.shift();
      events.push({ type: 'afk', pid: pend.by });
      const hyper = resolve(s, pend, target, events, rng);
      advance(s, events, rng, hyper);
      return events;
    }
    assert(false, 'PERSONNE À REMPLACER');
  }

  if (a.type === 'target') {
    assert(s.phase === 'target', 'PAS D’ACTION À JOUER');
    const pend = s.pending[0];
    assert(pend.by === pid, 'CE N’EST PAS TON ACTION');
    assert(targetsFor(s, pend).includes(a.target), 'CIBLE IMPOSSIBLE');
    s.pending.shift();
    const hyper = resolve(s, pend, a.target, events, rng);
    advance(s, events, rng, hyper);
    return events;
  }

  assert(s.phase === 'play', s.phase === 'target' ? 'UNE ACTION ATTEND SA CIBLE' : 'LA MANCHE EST FINIE');
  assert(s.turn === pid, 'CE N’EST PAS TON TOUR');

  if (a.type === 'stop') {
    assert(energies(me).length > 0, 'PIOCHE AU MOINS UNE ÉNERGIE AVANT DE T’ARRÊTER');
    me.status = 'stopped';
    events.push({ type: 'stop', pid, score: roundScore(me) });
    advance(s, events, rng);
    return events;
  }

  if (a.type === 'draw') {
    const card = draw(s, rng);
    if (!card) {
      // plus aucune carte disponible : on encaisse
      me.status = 'stopped';
      events.push({ type: 'stop', pid, empty: true, score: roundScore(me) });
      advance(s, events, rng);
      return events;
    }
    events.push({ type: 'draw', pid, card });
    const hyper = receive(s, me, card, events, { rng }) === 'hyper';
    advance(s, events, rng, hyper);
    return events;
  }

  assert(false, 'ACTION INCONNUE');
}

// ---------------------------------------------------------------------------
// Vue (tout est public sauf l'ordre de la pioche)
// ---------------------------------------------------------------------------
// Risque de surchauffe à la prochaine carte : part de la pioche qui ferait doublon.
// La composition de la pioche est connue de tous (chaque carte sortie a été montrée), pas son ordre.
function riskOf(s, p) {
  if (p.status !== 'active') return null;
  const pool = s.deck.length ? s.deck : s.discard;
  if (!pool.length) return 0;
  const have = new Set(energies(p));
  const bad = pool.filter((c) => kind(c) === 'energy' && have.has(valueOf(c))).length;
  return Math.round((bad / pool.length) * 100);
}

const SORT = (c) => (kind(c) === 'energy' ? valueOf(c) : kind(c) === 'mult' ? 100 : 50 + valueOf(c));

function view(s) {
  const pend = s.phase === 'target' ? s.pending[0] : null;
  return {
    phase: s.phase,
    round: s.round,
    goal: s.goal,
    turn: s.turn,
    first: s.players[s.first].id,
    chooser: pend ? pend.by : null,
    pending: pend ? pend.card : null,
    targets: pend ? targetsFor(s, pend) : [],
    queued: s.pending.length,
    deckCount: s.deck.length,
    discardCount: s.discard.length,
    players: s.players.map((p) => ({
      id: p.id,
      status: p.status,
      cards: [...p.cards].sort((a, b) => SORT(a) - SORT(b)),
      shield: p.shield,
      hyper: p.hyper,
      distinct: new Set(energies(p)).size,
      potential: roundScore(p),
      total: p.total,
      risk: riskOf(s, p),
    })),
    results: s.results,
    winners: s.winners,
  };
}

const isOver = (s) => s.phase === 'over';

module.exports = { meta, create, act, view, isOver, makeDeck, roundScore, kind, valueOf };
