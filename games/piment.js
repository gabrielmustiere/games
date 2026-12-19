// PIMENT
// Jeu de plis à pénalités. 4 couleurs de 1 à 10 (pique, cœur, carreau, trèfle) + 20 PIMENTS de 1 à 20,
// une 5e couleur comme les autres (pas d'atout). À 7 ou 8 joueurs, on retire les quatre 1.
// Chaque manche : écart à l'aveugle vers la gauche, puis le donneur lance le dé. Le 7 de la couleur tirée
// devient le PIMENT DU DIABLE (40 points). Chaque piment vaut sa valeur, le reste 0 : 250 points par manche.
// Fin : autant de manches que de joueurs, ou dès qu'un joueur atteint la limite en fin de manche.
// Le plus petit total gagne.
// Convention : « à gauche » = siège suivant, le sens du jeu. L'écart y va, le donneur y passe.
const { defaultRng, shuffle, clampInt, assert, str } = require('./common');

const SUITS = ['S', 'H', 'D', 'C'];
const SUIT_NAMES = { S: 'pique', H: 'cœur', D: 'carreau', C: 'trèfle', P: 'piment' };
const PASS = { 3: 5, 4: 5, 5: 4, 6: 3, 7: 3, 8: 3 };
const DEVIL_POINTS = 40;

const meta = {
  id: 'piment',
  name: 'Piment',
  min: 3,
  max: 8,
  pitch: 'Refile tes piments. Gare au Piment du diable !',
  options: [
    { key: 'fin', label: 'Fin', min: 0, max: 1, default: 0, labels: ['Manches', 'Points'] },
    { key: 'limite', label: 'Limite (points)', min: 100, max: 1000, step: 50, default: 300 },
  ],
  rules: [
    '60 cartes : pique, cœur, carreau et trèfle de 1 à 10, plus 20 piments de 1 à 20. À 7 ou 8 joueurs, on retire les quatre 1.',
    'Les piments sont une couleur comme les autres : il n’y a pas d’atout.',
    'Écart : chacun donne 5 cartes (3-4 joueurs), 4 (5 joueurs) ou 3 (6 à 8) à son voisin de gauche, avant de voir celles qu’il reçoit.',
    'Puis le donneur lance le dé : le 7 de la couleur tirée devient le Piment du diable pour la manche.',
    'Le donneur entame. Fournis la couleur demandée si tu peux, sinon joue ce que tu veux.',
    'La plus forte carte de la couleur demandée remporte le pli. Le gagnant entame.',
    'Points : chaque piment vaut sa valeur, le Piment du diable 40, le reste 0. 250 points par manche.',
    'Fin par manches : autant de manches que de joueurs, chacun donne une fois. Fin par points : à la fin de la manche où un joueur atteint la limite.',
    'Le plus petit total gagne.',
  ],
};

const suitOf = (c) => c[0];
const rankOf = (c) => Number(c.slice(1));
const isPiment = (c) => suitOf(c) === 'P';
const passCount = (s) => PASS[s.players.length];

function deckFor(n) {
  const d = [];
  for (const su of SUITS) for (let r = n >= 7 ? 2 : 1; r <= 10; r++) d.push(su + r);
  for (let r = 1; r <= 20; r++) d.push('P' + r);
  return d;
}

const ORDER = { S: 0, H: 1, D: 2, C: 3, P: 4 };
const sortHand = (h) => h.sort((a, b) => ORDER[suitOf(a)] - ORDER[suitOf(b)] || rankOf(a) - rankOf(b));

function points(c, devil) {
  if (c === devil) return DEVIL_POINTS;
  return isPiment(c) ? rankOf(c) : 0;
}

function create(seats, opts = {}, rng = defaultRng) {
  const n = seats.length;
  assert(PASS[n], `Il faut entre ${meta.min} et ${meta.max} joueurs`);
  const s = {
    players: seats.map((p) => ({ id: p.id, hand: [], given: null, received: [], points: 0, score: 0, devil: false })),
    mode: clampInt(opts.fin, 0, 1, 0) === 1 ? 'points' : 'manches',
    limit: clampInt(opts.limite, 100, 1000, 300),
    rounds: n,
    manche: 0,
    dealer: rng(n),
    phase: 'pass',
    suit: null,
    devil: null,
    turn: null,
    trick: [],
    trickDone: false,
    trickWinner: null,
    tricks: 0,
    results: null,
    winners: null,
  };
  startManche(s, rng);
  return s;
}

const byId = (s, pid) => s.players.find((p) => p.id === pid);
const seatIdx = (s, pid) => s.players.findIndex((p) => p.id === pid);
const nextPid = (s, pid) => s.players[(seatIdx(s, pid) + 1) % s.players.length].id;
const dealerOf = (s) => s.players[s.dealer];

function startManche(s, rng) {
  const n = s.players.length;
  s.manche++;
  if (s.manche > 1) s.dealer = (s.dealer + 1) % n;
  const deck = shuffle(deckFor(n), rng);
  const per = deck.length / n;
  s.players.forEach((p, i) => {
    p.hand = sortHand(deck.slice(i * per, (i + 1) * per));
    p.given = null;
    p.received = [];
    p.points = 0;
    p.devil = false;
  });
  s.phase = 'pass';
  s.suit = null;
  s.devil = null;
  s.turn = null;
  s.trick = [];
  s.trickDone = false;
  s.trickWinner = null;
  s.tricks = 0;
  s.results = null;
}

const trickOpen = (s) => s.trick.length > 0 && !s.trickDone;
const leadSuit = (s) => (trickOpen(s) ? suitOf(s.trick[0].card) : null);

function legalCards(s, p) {
  const lead = leadSuit(s);
  if (!lead) return [...p.hand];
  const follow = p.hand.filter((c) => suitOf(c) === lead);
  return follow.length ? follow : [...p.hand];
}

function trickWinner(trick) {
  const lead = suitOf(trick[0].card);
  return trick
    .filter((t) => suitOf(t.card) === lead)
    .reduce((a, b) => (rankOf(b.card) > rankOf(a.card) ? b : a)).pid;
}

// Coups « prudents » d'un joueur absent
function danger(c) {
  if (isPiment(c)) return 100 + rankOf(c);
  return rankOf(c) === 7 ? 50 : rankOf(c);
}
const autoPass = (hand, k) => [...hand].sort((a, b) => danger(b) - danger(a)).slice(0, k);

const lowest = (cards) => cards.reduce((a, b) => (rankOf(b) < rankOf(a) ? b : a));
const highest = (cards) => cards.reduce((a, b) => (rankOf(b) > rankOf(a) ? b : a));

function autoCard(s, p) {
  const lead = leadSuit(s);
  if (!lead) {
    const plain = p.hand.filter((c) => !isPiment(c));
    return lowest(plain.length ? plain : p.hand);
  }
  const follow = p.hand.filter((c) => suitOf(c) === lead);
  if (follow.length) return lowest(follow);
  if (p.hand.includes(s.devil)) return s.devil;
  const piments = p.hand.filter(isPiment);
  return highest(piments.length ? piments : p.hand);
}

function pass(s, p, cards, events) {
  assert(s.phase === 'pass', 'Pas le moment de donner des cartes');
  assert(!p.given, 'Tu as déjà donné tes cartes');
  const k = passCount(s);
  assert(cards.length === k && new Set(cards).size === k, `Choisis exactement ${k} cartes à donner`);
  assert(cards.every((c) => p.hand.includes(c)), 'Tu n’as pas cette carte');
  p.given = [...cards];
  p.hand = p.hand.filter((c) => !cards.includes(c));
  events.push({ type: 'pass', pid: p.id });
  if (s.players.every((q) => q.given)) exchange(s, events);
}

function exchange(s, events) {
  const n = s.players.length;
  s.players.forEach((p, i) => { s.players[(i + 1) % n].received = p.given; });
  for (const p of s.players) {
    p.hand = sortHand([...p.hand, ...p.received]);
    p.given = null;
  }
  s.phase = 'roll';
  s.turn = dealerOf(s).id;
  events.push({ type: 'exchange' });
}

function roll(s, p, rng, events) {
  assert(s.phase === 'roll', 'Pas le moment de lancer le dé');
  assert(p === dealerOf(s), 'C’est au donneur de lancer le dé');
  s.suit = SUITS[rng(SUITS.length)];
  s.devil = s.suit + '7';
  s.phase = 'play';
  s.turn = p.id;
  events.push({ type: 'roll', pid: p.id, suit: s.suit, card: s.devil });
}

function play(s, p, card, events) {
  assert(s.phase === 'play', 'Pas le moment de jouer');
  assert(s.turn === p.id, 'Ce n’est pas ton tour');
  assert(p.hand.includes(card), 'Tu n’as pas cette carte');
  if (s.trickDone) {
    s.trick = [];
    s.trickDone = false;
    s.trickWinner = null;
  }
  const lead = leadSuit(s);
  if (lead && suitOf(card) !== lead) {
    assert(!p.hand.some((c) => suitOf(c) === lead), `Tu dois fournir : ${SUIT_NAMES[lead]}`);
  }
  if (s.tricks === 0 && s.trick.length === 0) for (const q of s.players) q.received = [];
  p.hand = p.hand.filter((c) => c !== card);
  s.trick.push({ pid: p.id, card });
  events.push({ type: 'play', pid: p.id, card });
  if (s.trick.length < s.players.length) {
    s.turn = nextPid(s, p.id);
    return;
  }
  const w = byId(s, trickWinner(s.trick));
  const cards = s.trick.map((t) => t.card);
  const pts = cards.reduce((t, c) => t + points(c, s.devil), 0);
  const devil = cards.includes(s.devil);
  w.points += pts;
  if (devil) w.devil = true;
  s.tricks++;
  s.trickDone = true;
  s.trickWinner = w.id;
  s.turn = w.id;
  events.push({ type: 'trick', pid: w.id, cards, points: pts, devil });
  if (s.players.every((q) => q.hand.length === 0)) endManche(s, events);
}

function endManche(s, events) {
  for (const p of s.players) p.score += p.points;
  s.results = s.players.map((p) => ({ pid: p.id, points: p.points, score: p.score, devil: p.devil }));
  s.turn = null;
  events.push({ type: 'mancheEnd', manche: s.manche });
  const done = s.mode === 'manches' ? s.manche >= s.rounds : s.players.some((p) => p.score >= s.limit);
  if (!done) {
    s.phase = 'score';
    return;
  }
  s.phase = 'over';
  const best = Math.min(...s.players.map((p) => p.score));
  s.winners = s.players.filter((p) => p.score === best).map((p) => p.id);
  events.push({ type: 'over', winners: s.winners });
}

function act(s, pid, a, rng = defaultRng, env = {}) {
  const me = byId(s, pid);
  assert(me, 'Tu ne joues pas cette partie');
  assert(s.phase !== 'over', 'Partie terminée');
  const events = [];

  switch (a.type) {
    case 'pass':
      pass(s, me, Array.isArray(a.cards) ? a.cards.map(str) : [], events);
      return events;

    case 'roll':
      roll(s, me, rng, events);
      return events;

    case 'play':
      play(s, me, str(a.card), events);
      return events;

    case 'next':
      assert(s.phase === 'score', 'La manche n’est pas finie');
      startManche(s, rng);
      events.push({ type: 'manche', manche: s.manche, dealer: dealerOf(s).id });
      return events;

    case 'auto': {
      const target = byId(s, str(a.target));
      assert(target, 'Joueur inconnu');
      assert(env.online && !env.online(target.id), 'Ce joueur est connecté : laisse-le jouer');
      if (s.phase === 'pass') {
        assert(!target.given, 'Il a déjà donné ses cartes');
        pass(s, target, autoPass(target.hand, passCount(s)), events);
      } else if (s.phase === 'roll') {
        assert(target === dealerOf(s), 'Ce n’est pas à lui de lancer le dé');
        roll(s, target, rng, events);
      } else {
        assert(s.phase === 'play' && s.turn === target.id, 'Ce n’est pas son tour');
        play(s, target, autoCard(s, target), events);
      }
      events.unshift({ type: 'auto', pid: target.id, by: pid });
      return events;
    }

    default:
      assert(false, 'Action inconnue');
  }
  return events;
}

function view(s, pid) {
  const me = byId(s, pid);
  const myTurn = me && s.phase === 'play' && s.turn === pid;
  return {
    phase: s.phase,
    mode: s.mode,
    limit: s.limit,
    rounds: s.rounds,
    manche: s.manche,
    dealer: dealerOf(s).id,
    turn: s.turn,
    suit: s.suit,
    devil: s.devil,
    lead: leadSuit(s),
    trick: s.trick.map((t) => ({ ...t })),
    trickDone: s.trickDone,
    trickWinner: s.trickWinner,
    tricks: s.tricks,
    passCount: passCount(s),
    players: s.players.map((p) => ({
      id: p.id,
      count: p.hand.length,
      points: p.points,
      score: p.score,
      devil: p.devil,
      passed: !!p.given,
    })),
    hand: me ? [...me.hand] : null,
    given: me && me.given ? [...me.given] : null,
    received: me ? [...me.received] : null,
    playable: myTurn ? legalCards(s, me) : [],
    results: s.results && s.results.map((r) => ({ ...r })),
    winners: s.winners,
  };
}

const isOver = (s) => s.phase === 'over';

module.exports = {
  meta, create, act, view, isOver,
  deckFor, points, trickWinner, autoPass, autoCard, legalCards, suitOf, rankOf, SUIT_NAMES, PASS, DEVIL_POINTS,
};
