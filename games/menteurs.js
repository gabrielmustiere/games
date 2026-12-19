// DÉS MENTEURS (dudo, perudo)
// Chacun cache ses dés sous un gobelet. On enchérit sur l'ensemble des dés de la table
// (« 4 × 5 » : il y a au moins quatre 5). Les 1 (pacos) sont des jokers.
// À son tour : surenchérir, ou crier DUDO (« menteur ! ») : on révèle, et le perdant perd un dé.
// PILE : on parie que l'enchère est exacte (on regagne un dé si c'est juste, on en perd un sinon).
// PALIFICO : la manche qui suit la chute d'un joueur à 1 dé, pas de joker et la valeur est figée.
const { defaultRng, clampInt, assert, num } = require('./common');

const meta = {
  id: 'menteurs',
  name: 'Dés menteurs',
  min: 2,
  max: 8,
  pitch: 'Bluffe sur les dés de toute la table. Menteur !',
  options: [
    { key: 'dice', label: 'Dés', min: 3, max: 5, default: 5 },
    { key: 'exact', label: 'Pile', min: 0, max: 1, default: 1, labels: ['Non', 'Oui'] },
    { key: 'palifico', label: 'Palifico', min: 0, max: 1, default: 1, labels: ['Non', 'Oui'] },
  ],
  rules: [
    'Chacun secoue ses dés sous son gobelet. Tu ne vois que les tiens.',
    'Enchère « 4 × 5 » : il y a au moins quatre 5 sur toute la table.',
    'Les 1 (pacos) sont des jokers : ils comptent pour toutes les valeurs.',
    'Surenchérir : plus de dés, ou autant de dés d’une valeur plus haute. On n’ouvre pas sur les pacos.',
    'Passer aux pacos : la moitié de la quantité (arrondie au-dessus). En sortir : le double + 1.',
    'Dudo ! (menteur) à ton tour : on révèle. S’il y en a assez, tu perds un dé, sinon c’est l’enchérisseur.',
    'Pile ! (si activé) : n’importe qui sauf l’enchérisseur, même hors de son tour, parie que c’est exact. Juste : +1 dé. Faux : -1 dé. Pas en duel.',
    'Le perdant (ou le crieur de Pile) ouvre la manche suivante. Sans dé, on est éliminé.',
    'Palifico (si activé) : quand un joueur tombe à 1 dé pour la première fois, il ouvre la manche suivante : pas de joker, la valeur ne change plus (seule la quantité monte), on peut ouvrir sur les 1.',
    'Le dernier joueur à avoir des dés gagne.',
  ],
};

const byId = (s, pid) => s.players.find((p) => p.id === pid);
const alive = (s) => s.players.filter((p) => p.count > 0);
const totalDice = (s) => alive(s).reduce((t, p) => t + p.count, 0);

// L'enchère (qty, face) est-elle légale après prev ?
function bidError(prev, qty, face, palifico, total) {
  if (!Number.isInteger(qty) || !Number.isInteger(face) || face < 1 || face > 6) return 'Enchère invalide';
  if (qty < 1) return 'Au moins 1 dé';
  if (qty > total) return `Il n’y a que ${total} dés en jeu`;
  if (!prev) {
    if (face === 1 && !palifico) return 'On n’ouvre pas sur les pacos';
    return null;
  }
  if (palifico) {
    if (face !== prev.face) return 'Palifico : la valeur ne change pas';
    return qty > prev.qty ? null : 'Palifico : monte la quantité';
  }
  if (prev.face !== 1 && face !== 1) {
    if (qty > prev.qty || (qty === prev.qty && face > prev.face)) return null;
    return 'Plus de dés, ou une valeur plus haute';
  }
  if (prev.face !== 1 && face === 1) {
    const min = Math.ceil(prev.qty / 2);
    return qty >= min ? null : `Aux pacos : au moins ${min}`;
  }
  if (face === 1) return qty > prev.qty ? null : 'Il faut plus de pacos';
  const min = prev.qty * 2 + 1;
  return qty >= min ? null : `Sortir des pacos : au moins ${min}`;
}

// La plus petite surenchère légale (pour faire jouer un absent), ou null
function minimalBid(s) {
  const total = totalDice(s);
  const prev = s.bid;
  const tries = [];
  if (!prev) tries.push({ qty: 1, face: s.palifico ? 1 : 2 });
  else if (s.palifico) tries.push({ qty: prev.qty + 1, face: prev.face });
  else if (prev.face === 1) tries.push({ qty: prev.qty + 1, face: 1 }, { qty: prev.qty * 2 + 1, face: 2 });
  else {
    if (prev.face < 6) tries.push({ qty: prev.qty, face: prev.face + 1 });
    tries.push({ qty: prev.qty + 1, face: 2 }, { qty: Math.ceil(prev.qty / 2), face: 1 });
  }
  return tries.find((b) => !bidError(prev, b.qty, b.face, s.palifico, total)) || null;
}

// Nombre de dés qui comptent pour cette valeur
function countFace(s, face) {
  const wild = face !== 1 && !s.palifico;
  let n = 0;
  for (const p of alive(s)) for (const d of p.dice) if (d === face || (wild && d === 1)) n++;
  return n;
}

function create(seats, opts = {}, rng = defaultRng) {
  const start = clampInt(opts.dice, 3, 5, 5);
  const s = {
    start,
    exact: clampInt(opts.exact, 0, 1, 1) === 1,
    usePalifico: clampInt(opts.palifico, 0, 1, 1) === 1,
    players: seats.map((p) => ({ id: p.id, count: start, dice: [], palificoDone: false })),
    round: 0,
    phase: 'bid',
    turn: null,
    bid: null, // { pid, qty, face }
    history: [],
    palifico: false,
    palificoPid: null,
    reveal: null,
    next: null, // qui ouvrira la manche suivante
    winners: null,
  };
  startRound(s, s.players[rng(s.players.length)].id, rng);
  return s;
}

function startRound(s, opener, rng) {
  s.round++;
  for (const p of s.players) {
    p.dice = Array.from({ length: p.count }, () => 1 + rng(6)).sort((a, b) => a - b);
  }
  s.phase = 'bid';
  s.turn = opener;
  s.bid = null;
  s.history = [];
  s.reveal = null;
}

function nextAlive(s, pid) {
  const n = s.players.length;
  const i = s.players.findIndex((p) => p.id === pid);
  for (let k = 1; k <= n; k++) {
    const p = s.players[(i + k) % n];
    if (p.count > 0) return p.id;
  }
  return pid;
}

function placeBid(s, pid, qty, face, events, auto = false) {
  const err = bidError(s.bid, qty, face, s.palifico, totalDice(s));
  assert(!err, err);
  s.bid = { pid, qty, face };
  s.history.push({ pid, qty, face });
  s.turn = nextAlive(s, pid);
  events.push({ type: 'bid', pid, qty, face, auto });
}

// Résout DUDO ou PILE : révélation, dé perdu ou gagné, manche suivante préparée
function resolve(s, kind, caller, events) {
  const { bid } = s;
  const count = countFace(s, bid.face);
  let loser = null;
  let gainer = null;
  if (kind === 'dudo') loser = count >= bid.qty ? caller : bid.pid;
  else if (count === bid.qty) gainer = caller;
  else loser = caller;

  const dice = Object.fromEntries(alive(s).map((p) => [p.id, [...p.dice]]));
  const res = {
    kind, caller, bidder: bid.pid, bid: { qty: bid.qty, face: bid.face }, count,
    palifico: s.palifico, loser, gainer, dice, eliminated: null, palificoNext: null,
  };

  if (gainer) {
    const g = byId(s, gainer);
    if (g.count < s.start) g.count++;
    else res.full = true;
  }
  let opener = gainer || loser;
  s.palifico = false;
  s.palificoPid = null;
  if (loser) {
    const l = byId(s, loser);
    l.count--;
    if (l.count === 0) {
      res.eliminated = loser;
      opener = nextAlive(s, loser);
    } else if (l.count === 1 && !l.palificoDone && s.usePalifico && alive(s).length > 2) {
      l.palificoDone = true;
      s.palifico = true;
      s.palificoPid = loser;
      res.palificoNext = loser;
    }
  }
  s.reveal = res;
  s.turn = null;
  s.next = opener;
  events.push({ type: 'reveal', ...res });

  const left = alive(s);
  if (left.length <= 1) {
    s.phase = 'over';
    s.winners = left.map((p) => p.id);
    events.push({ type: 'over', winners: s.winners });
  } else {
    s.phase = 'reveal';
  }
}

const canPile = (s, pid) => {
  const p = byId(s, pid);
  return s.exact && s.phase === 'bid' && !!s.bid && !!p && p.count > 0 && s.bid.pid !== pid && alive(s).length > 2;
};

function act(s, pid, a, rng = defaultRng, env = {}) {
  const me = byId(s, pid);
  assert(me, 'Tu ne joues pas cette partie');
  assert(s.phase !== 'over', 'La partie est terminée');
  const events = [];

  if (a.type === 'next') {
    assert(s.phase === 'reveal', 'La manche est en cours');
    startRound(s, s.next, rng);
    events.push({ type: 'round', round: s.round, opener: s.turn, palifico: s.palifico });
    return events;
  }

  assert(s.phase === 'bid', 'Ce n’est pas le moment');

  if (a.type === 'pile') {
    assert(s.exact, 'Le Pile n’est pas activé');
    assert(me.count > 0, 'Tu es éliminé');
    assert(s.bid, 'Aucune enchère à contester');
    assert(s.bid.pid !== pid, 'Tu ne peux pas crier Pile sur ta propre enchère');
    assert(alive(s).length > 2, 'Pas de Pile en duel');
    events.push({ type: 'pile', pid });
    resolve(s, 'pile', pid, events);
    return events;
  }

  if (a.type === 'auto') {
    // faire jouer un absent : la plus petite surenchère légale, sinon DUDO
    const absent = s.turn;
    assert(absent !== pid, 'C’est ton tour : joue !');
    assert(me.count > 0, 'Tu es éliminé');
    assert(env.online && !env.online(absent), 'Ce joueur est là');
    const b = minimalBid(s);
    if (b) placeBid(s, absent, b.qty, b.face, events, true);
    else {
      events.push({ type: 'dudo', pid: absent, auto: true });
      resolve(s, 'dudo', absent, events);
    }
    return events;
  }

  assert(s.turn === pid, 'Ce n’est pas ton tour');

  if (a.type === 'bid') {
    placeBid(s, pid, num(a.qty), num(a.face), events);
    return events;
  }

  if (a.type === 'dudo') {
    assert(s.bid, 'Il faut d’abord une enchère');
    events.push({ type: 'dudo', pid });
    resolve(s, 'dudo', pid, events);
    return events;
  }

  assert(false, 'Action inconnue');
}

function view(s, pid) {
  const me = byId(s, pid);
  const shown = s.reveal ? s.reveal.dice : null;
  return {
    phase: s.phase,
    round: s.round,
    start: s.start,
    exact: s.exact,
    usePalifico: s.usePalifico,
    palifico: s.palifico,
    palificoPid: s.palificoPid,
    turn: s.turn,
    bid: s.bid,
    history: s.history,
    total: totalDice(s),
    players: s.players.map((p) => ({
      id: p.id,
      count: p.count,
      alive: p.count > 0,
      // dés des autres : seulement après la révélation (les dés de la manche révélée)
      dice: shown ? shown[p.id] || null : null,
    })),
    // mes dés de la manche en cours (pendant les enchères)
    hand: me && me.count > 0 && s.phase === 'bid' ? me.dice : null,
    canPile: canPile(s, pid),
    reveal: s.reveal,
    winners: s.winners,
  };
}

const isOver = (s) => s.phase === 'over';

module.exports = { meta, create, act, view, isOver, bidError, minimalBid, countFace };
