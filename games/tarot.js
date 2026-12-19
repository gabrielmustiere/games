// TAROT AFRICAIN
// 22 cartes : les atouts 1 à 21 et l'Excuse (qui vaut 0 ou 22, au choix de celui qui la joue).
// Chaque manche : on annonce combien de plis on va faire, puis on joue. On perd une vie par pli d'écart.
// Le nombre de cartes descend à chaque manche (5, 4, 3, 2, 1, puis on recommence).
// À 1 carte, on la pose sur le front : on voit celles des autres, pas la sienne.
// Le dernier à annoncer ne peut pas faire tomber le total des annonces sur le nombre de plis.
const { defaultRng, shuffle, clampInt, assert, num } = require('./common');

const EXCUSE = 0; // carte 0 = l'Excuse, 1..21 = atouts

const meta = {
  id: 'tarot',
  name: 'Tarot africain',
  min: 2,
  max: 5,
  pitch: 'Annonce tes plis. À 1 carte, elle est sur ton front.',
  options: [
    { key: 'lives', label: 'Vies', min: 1, max: 15, default: 5 },
    { key: 'start', label: 'Cartes au départ', min: 1, max: 5, default: 5 },
  ],
  rules: [
    '22 cartes : atouts 1 à 21, plus l’Excuse (0 ou 22, au choix).',
    'Chacun annonce son nombre de plis. Le dernier ne peut pas faire tomber le total juste.',
    'La plus forte carte remporte le pli. Pas d’obligation de monter.',
    'Une vie perdue par pli d’écart. À 0 vie, on est éliminé.',
    'Les manches descendent : 5, 4, 3, 2, 1 carte, puis on recommence.',
    'À 1 carte, tu vois celles des autres, pas la tienne !',
  ],
};

const maxCards = (n) => Math.min(5, Math.floor(22 / n));

function create(seats, opts = {}, rng = defaultRng) {
  const n = seats.length;
  const lives = clampInt(opts.lives, 1, 15, 5);
  const s = {
    players: seats.map((p) => ({ id: p.id, lives, alive: true, hand: [], bid: null, won: 0 })),
    lives,
    start: clampInt(opts.start, 1, maxCards(n), maxCards(n)),
    round: 0,
    cards: 0,
    dealer: rng(n),
    phase: 'bid',
    order: [],
    turn: null,
    trick: [],
    trickDone: false,
    trickWinner: null,
    excuseAs: null,
    results: null,
    winners: null,
  };
  startRound(s, rng);
  return s;
}

const byId = (s, pid) => s.players.find((p) => p.id === pid);
const alive = (s) => s.players.filter((p) => p.alive);

function startRound(s, rng) {
  const n = s.players.length;
  // le donneur tourne parmi les vivants
  let d = s.round === 0 ? s.dealer : (s.dealer + 1) % n;
  while (!s.players[d].alive) d = (d + 1) % n;
  s.dealer = d;
  s.round++;
  const max = maxCards(alive(s).length);
  s.cards = s.cards <= 1 ? Math.min(s.start, max) : Math.min(s.cards - 1, max);

  const deck = shuffle(Array.from({ length: 22 }, (_, i) => i), rng);
  // ordre de parole : à gauche du donneur, le donneur en dernier
  s.order = [];
  for (let i = 1; i <= n; i++) {
    const p = s.players[(d + i) % n];
    if (p.alive) s.order.push(p.id);
  }
  for (const p of s.players) {
    p.hand = p.alive ? deck.splice(0, s.cards).sort((a, b) => a - b) : [];
    p.bid = null;
    p.won = 0;
  }
  s.phase = 'bid';
  s.turn = s.order[0];
  s.trick = [];
  s.trickDone = false;
  s.trickWinner = null;
  s.excuseAs = null;
  s.results = null;
}

const blind = (s) => s.cards === 1;

// Annonce interdite pour le dernier : celle qui ferait tomber le total juste
function forbiddenBid(s) {
  if (s.phase !== 'bid' || s.turn !== s.order[s.order.length - 1]) return null;
  const sum = s.order.reduce((t, id) => t + (byId(s, id).bid ?? 0), 0);
  const f = s.cards - sum;
  return f >= 0 && f <= s.cards ? f : null;
}

function nextInOrder(s, pid) {
  return s.order[(s.order.indexOf(pid) + 1) % s.order.length];
}

function act(s, pid, a, rng = defaultRng) {
  const me = byId(s, pid);
  assert(me, 'Tu ne joues pas cette partie');
  const events = [];

  if (a.type === 'next') {
    assert(s.phase === 'score', 'La manche n’est pas finie');
    startRound(s, rng);
    events.push({ type: 'round', round: s.round, cards: s.cards });
    return events;
  }

  assert(s.phase !== 'over', 'Partie terminée');
  assert(s.turn === pid, 'Ce n’est pas ton tour');

  if (a.type === 'bid') {
    assert(s.phase === 'bid', 'Ce n’est pas le moment d’annoncer');
    const bid = num(a.bid);
    assert(Number.isInteger(bid) && bid >= 0 && bid <= s.cards, 'Annonce invalide');
    const f = forbiddenBid(s);
    assert(bid !== f, `Interdit : le total ferait ${s.cards}`);
    me.bid = bid;
    events.push({ type: 'bid', pid, bid });
    const last = s.order[s.order.length - 1];
    if (pid !== last) {
      s.turn = nextInOrder(s, pid);
      return events;
    }
    if (blind(s)) {
      const holder = alive(s).find((p) => p.hand[0] === EXCUSE);
      if (holder) {
        s.phase = 'excuse';
        s.turn = holder.id;
        return events;
      }
      resolveBlind(s, events);
      return events;
    }
    s.phase = 'play';
    s.turn = s.order[0];
    return events;
  }

  if (a.type === 'excuse') {
    assert(s.phase === 'excuse', 'Ce n’est pas le moment');
    const v = num(a.as);
    assert(v === 0 || v === 22, 'L’Excuse vaut 0 ou 22');
    s.excuseAs = v;
    events.push({ type: 'excuse', pid, as: v });
    resolveBlind(s, events);
    return events;
  }

  if (a.type === 'play') {
    assert(s.phase === 'play', 'Ce n’est pas le moment de jouer');
    const card = num(a.card);
    assert(me.hand.includes(card), 'Tu n’as pas cette carte');
    let value = card;
    if (card === EXCUSE) {
      value = num(a.as);
      assert(value === 0 || value === 22, 'Choisis : l’Excuse vaut 0 ou 22');
    }
    if (s.trickDone) {
      s.trick = [];
      s.trickDone = false;
      s.trickWinner = null;
    }
    me.hand = me.hand.filter((c) => c !== card);
    s.trick.push({ pid, card, value });
    events.push({ type: 'play', pid, card, value });

    if (s.trick.length < s.order.length) {
      s.turn = nextInOrder(s, pid);
      return events;
    }
    // pli complet : la plus forte valeur l'emporte, il reste affiché jusqu'à la carte suivante
    const best = s.trick.reduce((a2, b) => (b.value > a2.value ? b : a2));
    byId(s, best.pid).won++;
    s.trickDone = true;
    s.trickWinner = best.pid;
    s.turn = best.pid;
    events.push({ type: 'trick', pid: best.pid });
    // l'ordre du pli suivant part du gagnant
    const i = s.order.indexOf(best.pid);
    s.order = [...s.order.slice(i), ...s.order.slice(0, i)];
    if (me.hand.length === 0) endRound(s, events);
    return events;
  }

  assert(false, 'Action inconnue');
}

function resolveBlind(s, events) {
  s.trick = s.order.map((pid) => {
    const card = byId(s, pid).hand[0];
    return { pid, card, value: card === EXCUSE ? s.excuseAs : card };
  });
  for (const t of s.trick) byId(s, t.pid).hand = [];
  const best = s.trick.reduce((a, b) => (b.value > a.value ? b : a));
  byId(s, best.pid).won = 1;
  s.trickDone = true;
  s.trickWinner = best.pid;
  events.push({ type: 'trick', pid: best.pid });
  endRound(s, events);
}

function endRound(s, events) {
  const before = alive(s);
  s.results = before.map((p) => {
    const loss = Math.abs(p.bid - p.won);
    p.lives -= loss;
    return { pid: p.id, bid: p.bid, won: p.won, loss, lives: p.lives };
  });
  for (const p of before) if (p.lives <= 0) p.alive = false;
  s.turn = null;
  const left = alive(s);
  if (left.length <= 1) {
    s.phase = 'over';
    // si tout le monde tombe en même temps, le moins bas l'emporte
    if (left.length === 1) s.winners = [left[0].id];
    else {
      const top = Math.max(...before.map((p) => p.lives));
      s.winners = before.filter((p) => p.lives === top).map((p) => p.id);
    }
    events.push({ type: 'over', winners: s.winners });
  } else {
    s.phase = 'score';
    events.push({ type: 'roundEnd', results: s.results });
  }
}

function view(s, pid) {
  const seated = !!byId(s, pid);
  const hideOwn = blind(s) && s.phase !== 'score' && s.phase !== 'over';
  return {
    phase: s.phase,
    round: s.round,
    cards: s.cards,
    blind: blind(s),
    lives: s.lives,
    dealer: s.players[s.dealer].id,
    order: s.order,
    turn: s.turn,
    forbidden: forbiddenBid(s),
    players: s.players.map((p) => ({
      id: p.id,
      lives: p.lives,
      alive: p.alive,
      bid: p.bid,
      won: p.won,
      handCount: p.hand.length,
      // manche à l'aveugle : un joueur voit les cartes des autres, jamais la sienne.
      // Un spectateur ne voit rien : sinon un joueur ouvrirait un 2e onglet anonyme pour voir sa propre carte
      front: hideOwn && seated && p.id !== pid && p.alive ? p.hand[0] ?? null : null,
    })),
    hand: seated && !hideOwn ? byId(s, pid).hand : null,
    trick: s.trick,
    trickDone: s.trickDone,
    trickWinner: s.trickWinner,
    excuseAs: s.excuseAs,
    results: s.results,
    winners: s.winners,
  };
}

const isOver = (s) => s.phase === 'over';

module.exports = { meta, create, act, view, isOver, EXCUSE, maxCards };
