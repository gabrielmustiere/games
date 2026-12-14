// DÉS MENTEURS (dudo, perudo)
// Chacun cache ses dés sous un gobelet. On enchérit sur l'ensemble des dés de la table
// (« 4 × 5 » : il y a au moins quatre 5). Les 1 (pacos) sont des jokers.
// À son tour : surenchérir, ou crier DUDO (« menteur ! ») : on révèle, et le perdant perd un dé.
// PILE : on parie que l'enchère est exacte (on regagne un dé si c'est juste, on en perd un sinon).
// PALIFICO : la manche qui suit la chute d'un joueur à 1 dé, pas de joker et la valeur est figée.
const { defaultRng, clampInt, assert, num } = require('./common');

const meta = {
  id: 'menteurs',
  name: 'DÉS MENTEURS',
  min: 2,
  max: 8,
  pitch: 'BLUFFE SUR LES DÉS DE TOUTE LA TABLE. MENTEUR !',
  options: [
    { key: 'dice', label: 'DÉS', min: 3, max: 5, default: 5 },
    { key: 'exact', label: 'PILE', min: 0, max: 1, default: 1, labels: ['NON', 'OUI'] },
    { key: 'palifico', label: 'PALIFICO', min: 0, max: 1, default: 1, labels: ['NON', 'OUI'] },
  ],
  rules: [
    'CHACUN SECOUE SES DÉS SOUS SON GOBELET. TU NE VOIS QUE LES TIENS.',
    'ENCHÈRE « 4 × 5 » : IL Y A AU MOINS QUATRE 5 SUR TOUTE LA TABLE.',
    'LES 1 (PACOS) SONT DES JOKERS : ILS COMPTENT POUR TOUTES LES VALEURS.',
    'SURENCHÉRIR : PLUS DE DÉS, OU AUTANT DE DÉS D’UNE VALEUR PLUS HAUTE. ON N’OUVRE PAS SUR LES PACOS.',
    'PASSER AUX PACOS : LA MOITIÉ DE LA QUANTITÉ (ARRONDIE AU-DESSUS). EN SORTIR : LE DOUBLE + 1.',
    'DUDO ! (MENTEUR) À TON TOUR : ON RÉVÈLE. S’IL Y EN A ASSEZ, TU PERDS UN DÉ, SINON C’EST L’ENCHÉRISSEUR.',
    'PILE ! (SI ACTIVÉ) : N’IMPORTE QUI SAUF L’ENCHÉRISSEUR, MÊME HORS DE SON TOUR, PARIE QUE C’EST EXACT. JUSTE : +1 DÉ. FAUX : -1 DÉ. PAS EN DUEL.',
    'LE PERDANT (OU LE CRIEUR DE PILE) OUVRE LA MANCHE SUIVANTE. SANS DÉ, ON EST ÉLIMINÉ.',
    'PALIFICO (SI ACTIVÉ) : QUAND UN JOUEUR TOMBE À 1 DÉ POUR LA 1RE FOIS, IL OUVRE LA MANCHE SUIVANTE : PAS DE JOKER, LA VALEUR NE CHANGE PLUS (SEULE LA QUANTITÉ MONTE), ON PEUT OUVRIR SUR LES 1.',
    'LE DERNIER JOUEUR À AVOIR DES DÉS GAGNE.',
  ],
};

const byId = (s, pid) => s.players.find((p) => p.id === pid);
const alive = (s) => s.players.filter((p) => p.count > 0);
const totalDice = (s) => alive(s).reduce((t, p) => t + p.count, 0);

// L'enchère (qty, face) est-elle légale après prev ?
function bidError(prev, qty, face, palifico, total) {
  if (!Number.isInteger(qty) || !Number.isInteger(face) || face < 1 || face > 6) return 'ENCHÈRE INVALIDE';
  if (qty < 1) return 'AU MOINS 1 DÉ';
  if (qty > total) return `IL N’Y A QUE ${total} DÉS EN JEU`;
  if (!prev) {
    if (face === 1 && !palifico) return 'ON N’OUVRE PAS SUR LES PACOS';
    return null;
  }
  if (palifico) {
    if (face !== prev.face) return 'PALIFICO : LA VALEUR NE CHANGE PAS';
    return qty > prev.qty ? null : 'PALIFICO : MONTE LA QUANTITÉ';
  }
  if (prev.face !== 1 && face !== 1) {
    if (qty > prev.qty || (qty === prev.qty && face > prev.face)) return null;
    return 'PLUS DE DÉS, OU UNE VALEUR PLUS HAUTE';
  }
  if (prev.face !== 1 && face === 1) {
    const min = Math.ceil(prev.qty / 2);
    return qty >= min ? null : `AUX PACOS : AU MOINS ${min}`;
  }
  if (face === 1) return qty > prev.qty ? null : 'PLUS DE PACOS';
  const min = prev.qty * 2 + 1;
  return qty >= min ? null : `SORTIR DES PACOS : AU MOINS ${min}`;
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
  assert(me, 'TU NE JOUES PAS CETTE PARTIE');
  assert(s.phase !== 'over', 'PARTIE TERMINÉE');
  const events = [];

  if (a.type === 'next') {
    assert(s.phase === 'reveal', 'LA MANCHE EST EN COURS');
    startRound(s, s.next, rng);
    events.push({ type: 'round', round: s.round, opener: s.turn, palifico: s.palifico });
    return events;
  }

  assert(s.phase === 'bid', 'PAS LE MOMENT');

  if (a.type === 'pile') {
    assert(s.exact, 'LE PILE N’EST PAS ACTIVÉ');
    assert(me.count > 0, 'TU ES ÉLIMINÉ');
    assert(s.bid, 'AUCUNE ENCHÈRE À CONTESTER');
    assert(s.bid.pid !== pid, 'TU NE PEUX PAS PILER TA PROPRE ENCHÈRE');
    assert(alive(s).length > 2, 'PAS DE PILE EN DUEL');
    events.push({ type: 'pile', pid });
    resolve(s, 'pile', pid, events);
    return events;
  }

  if (a.type === 'auto') {
    // faire jouer un absent : la plus petite surenchère légale, sinon DUDO
    const absent = s.turn;
    assert(absent !== pid, 'C’EST TON TOUR : JOUE !');
    assert(me.count > 0, 'TU ES ÉLIMINÉ');
    assert(env.online && !env.online(absent), 'CE JOUEUR EST LÀ');
    const b = minimalBid(s);
    if (b) placeBid(s, absent, b.qty, b.face, events, true);
    else {
      events.push({ type: 'dudo', pid: absent, auto: true });
      resolve(s, 'dudo', absent, events);
    }
    return events;
  }

  assert(s.turn === pid, 'CE N’EST PAS TON TOUR');

  if (a.type === 'bid') {
    placeBid(s, pid, num(a.qty), num(a.face), events);
    return events;
  }

  if (a.type === 'dudo') {
    assert(s.bid, 'IL FAUT D’ABORD UNE ENCHÈRE');
    events.push({ type: 'dudo', pid });
    resolve(s, 'dudo', pid, events);
    return events;
  }

  assert(false, 'ACTION INCONNUE');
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
