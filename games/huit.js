// 8 AMÉRICAIN
// Jeu de 52 cartes (deux jeux à partir de 6 joueurs). On pose une carte de la même couleur
// ou de la même valeur que celle du dessus ; le premier qui n'a plus de cartes gagne la manche.
// Cartes spéciales : 8 = change la couleur (se pose sur tout), 2 = le suivant pioche 2 (cumulable),
// Valet = le suivant passe son tour, As = change le sens. Avec une seule carte en main, il faut
// annoncer « CARTE ! », sinon un adversaire peut te dénoncer et tu pioches 2.
// Les cartes restantes en main comptent en points de pénalité ; la partie s'arrête quand
// quelqu'un atteint la limite, le plus petit score gagne.
const { defaultRng, shuffle, clampInt, assert, str } = require('./common');

const SUITS = ['S', 'H', 'D', 'C']; // pique, cœur, carreau, trèfle
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

const meta = {
  id: 'huit',
  name: '8 américain',
  min: 2,
  max: 8,
  pitch: 'Vide ta main. +2, passe, inverse, joker.',
  options: [
    { key: 'hand', label: 'Cartes en main', min: 4, max: 10, default: 7 },
    { key: 'limit', label: 'Fin à (points)', min: 50, max: 500, step: 50, default: 100 },
  ],
  rules: [
    'Pose une carte de la même couleur ou de la même valeur.',
    '8 : se pose sur tout et choisit la couleur.',
    '2 : le suivant pioche 2, sauf s’il répond par un 2 (ça cumule).',
    'Valet : le suivant passe. As : on change de sens.',
    'Bloqué ? Pioche 1. Si elle passe, tu peux la poser ; sinon, passe.',
    'À 1 carte, crie « Carte ! » ou un adversaire te fait piocher 2.',
    'Pénalités : 8 = 50, As, 2 et Valet = 20, Dame et Roi = 10, sinon la valeur.',
  ],
};

const rankOf = (c) => c.slice(0, -2);
const suitOf = (c) => c.slice(-2, -1);
// identifiant de carte : rang + couleur + n° de jeu, ex. "10H0", "QS1"
function makeDeck(decks) {
  const d = [];
  for (let k = 0; k < decks; k++) for (const s of SUITS) for (const r of RANKS) d.push(r + s + k);
  return d;
}

function points(c) {
  const r = rankOf(c);
  if (r === '8') return 50;
  if (r === 'A' || r === '2' || r === 'J') return 20;
  if (r === 'Q' || r === 'K') return 10;
  return Number(r);
}

function sortHand(h) {
  return h.sort((a, b) => SUITS.indexOf(suitOf(a)) - SUITS.indexOf(suitOf(b)) || RANKS.indexOf(rankOf(a)) - RANKS.indexOf(rankOf(b)));
}

function create(seats, opts = {}, rng = defaultRng) {
  const s = {
    players: seats.map((p) => ({ id: p.id, hand: [], score: 0, announced: false })),
    handSize: clampInt(opts.hand, 4, 10, 7),
    limit: clampInt(opts.limit, 50, 500, 100),
    manche: 0,
    dealer: rng(seats.length),
    phase: 'play',
    results: null,
    winners: null,
  };
  startManche(s, rng);
  return s;
}

const byId = (s, pid) => s.players.find((p) => p.id === pid);
const top = (s) => s.discard[s.discard.length - 1];

function startManche(s, rng) {
  const n = s.players.length;
  s.manche++;
  if (s.manche > 1) s.dealer = (s.dealer + 1) % n;
  s.deck = shuffle(makeDeck(n > 5 ? 2 : 1), rng);
  for (const p of s.players) {
    p.hand = sortHand(s.deck.splice(0, s.handSize));
    p.announced = false;
  }
  // on ne commence pas sur une carte spéciale
  let i = s.deck.findIndex((c) => !['8', '2', 'J', 'A'].includes(rankOf(c)));
  if (i < 0) i = 0;
  s.discard = s.deck.splice(i, 1);
  s.suit = suitOf(top(s));
  s.dir = 1;
  s.turn = (s.dealer + 1) % n;
  s.penalty = 0;
  s.drawn = null;
  s.phase = 'play';
  s.results = null;
}

function step(s, from, k = 1) {
  const n = s.players.length;
  return (((from + s.dir * k) % n) + n) % n;
}

function canPlay(s, card) {
  const r = rankOf(card);
  if (s.penalty > 0) return r === '2';
  return r === '8' || suitOf(card) === s.suit || r === rankOf(top(s));
}

function draw(s, p, k, rng) {
  const got = [];
  for (let i = 0; i < k; i++) {
    if (s.deck.length === 0) {
      // on remélange la défausse, sauf la carte du dessus
      const keep = s.discard.pop();
      s.deck = shuffle(s.discard, rng);
      s.discard = [keep];
      if (s.deck.length === 0) break;
    }
    got.push(s.deck.pop());
  }
  p.hand.push(...got);
  sortHand(p.hand);
  if (p.hand.length > 1) p.announced = false;
  return got;
}

function act(s, pid, a, rng = defaultRng) {
  const idx = s.players.findIndex((p) => p.id === pid);
  assert(idx >= 0, 'Tu ne joues pas cette partie');
  const me = s.players[idx];
  const events = [];

  if (a.type === 'next') {
    assert(s.phase === 'score', 'La manche n’est pas finie');
    startManche(s, rng);
    events.push({ type: 'manche', manche: s.manche });
    return events;
  }
  assert(s.phase === 'play', 'Ce n’est pas le moment');

  // Hors tour : annoncer ou dénoncer
  if (a.type === 'announce') {
    assert(me.hand.length === 1 || (me.hand.length === 2 && s.turn === idx), 'On annonce avec 1 carte (ou 2 avant de jouer)');
    assert(!me.announced, 'Déjà annoncé');
    me.announced = true;
    events.push({ type: 'announce', pid });
    return events;
  }
  if (a.type === 'denounce') {
    const target = byId(s, a.target);
    assert(target && target !== me, 'Joueur inconnu');
    assert(target.hand.length === 1 && !target.announced, 'Trop tard, ou déjà annoncé');
    draw(s, target, 2, rng);
    events.push({ type: 'denounce', pid, target: target.id });
    return events;
  }

  assert(s.turn === idx, 'Ce n’est pas ton tour');

  if (a.type === 'play') {
    const card = str(a.card);
    assert(me.hand.includes(card), 'Tu n’as pas cette carte');
    assert(!s.drawn || card === s.drawn, 'Pose la carte piochée ou passe');
    assert(canPlay(s, card), s.penalty > 0 ? `Pose un 2 ou pioche ${s.penalty}` : 'Cette carte ne passe pas');
    const r = rankOf(card);
    if (r === '8') assert(SUITS.includes(a.suit), 'Choisis une couleur');
    me.hand = me.hand.filter((c) => c !== card);
    s.discard.push(card);
    s.suit = r === '8' ? a.suit : suitOf(card);
    s.drawn = null;
    if (me.hand.length > 1) me.announced = false;
    events.push({ type: 'play', pid, card, suit: s.suit });

    if (me.hand.length === 0) {
      endManche(s, me, events);
      return events;
    }
    let skip = 1;
    if (r === '2') s.penalty += 2;
    if (r === 'J') skip = 2;
    if (r === 'A') {
      if (s.players.length === 2) skip = 2;
      else s.dir = -s.dir;
    }
    if (skip === 2) events.push({ type: 'skip', pid: s.players[step(s, idx)].id });
    if (r === 'A' && s.players.length > 2) events.push({ type: 'reverse' });
    s.turn = step(s, idx, skip);
    return events;
  }

  if (a.type === 'draw') {
    assert(!s.drawn, 'Tu as déjà pioché');
    if (s.penalty > 0) {
      const got = draw(s, me, s.penalty, rng);
      events.push({ type: 'draw', pid, count: got.length, penalty: true });
      s.penalty = 0;
      s.turn = step(s, idx);
      return events;
    }
    const [card] = draw(s, me, 1, rng);
    events.push({ type: 'draw', pid, count: card ? 1 : 0 });
    // On attend toujours que le joueur pose ou passe, que la carte passe ou non :
    // passer la main automatiquement révélerait aux autres si la carte piochée est jouable
    if (card) s.drawn = card;
    else s.turn = step(s, idx);
    return events;
  }

  if (a.type === 'pass') {
    assert(s.drawn, 'Pioche d’abord');
    s.drawn = null;
    events.push({ type: 'pass', pid });
    s.turn = step(s, idx);
    return events;
  }

  assert(false, 'Action inconnue');
}

function endManche(s, winner, events) {
  s.results = s.players.map((p) => {
    const pts = p.hand.reduce((t, c) => t + points(c), 0);
    p.score += pts;
    return { pid: p.id, points: pts, score: p.score, hand: [...p.hand] };
  });
  s.winnerOfManche = winner.id;
  s.turn = null;
  if (s.players.some((p) => p.score >= s.limit)) {
    s.phase = 'over';
    const best = Math.min(...s.players.map((p) => p.score));
    s.winners = s.players.filter((p) => p.score === best).map((p) => p.id);
    events.push({ type: 'over', winners: s.winners });
  } else {
    s.phase = 'score';
    events.push({ type: 'mancheEnd', pid: winner.id });
  }
}

function view(s, pid) {
  const me = byId(s, pid);
  const myTurn = me && s.phase === 'play' && s.players[s.turn]?.id === pid;
  return {
    phase: s.phase,
    manche: s.manche,
    limit: s.limit,
    top: top(s),
    suit: s.suit,
    dir: s.dir,
    turn: s.turn == null ? null : s.players[s.turn].id,
    penalty: s.penalty,
    deckCount: s.deck.length,
    drawn: myTurn ? s.drawn : null,
    hasDrawn: !!s.drawn,
    players: s.players.map((p) => ({ id: p.id, count: p.hand.length, score: p.score, announced: p.announced })),
    hand: me ? me.hand : null,
    playable: myTurn ? me.hand.filter((c) => (!s.drawn || c === s.drawn) && canPlay(s, c)) : [],
    results: s.results,
    winnerOfManche: s.phase !== 'play' ? s.winnerOfManche : null,
    winners: s.winners,
  };
}

const isOver = (s) => s.phase === 'over';

module.exports = { meta, create, act, view, isOver, rankOf, suitOf, points, canPlay };
