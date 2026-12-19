// ABYSSES
// Jeu de plis COOPÉRATIF : l'équipage d'un sous-marin plonge de plus en plus profond.
// Paquet : 4 couleurs (CORAIL R, ALGUE G, LAGON B, SABLE Y) de 1 à 9 + 4 SONARS (S1 à S4, l'atout).
// Chaque plongée a des missions : une carte (jamais un sonar) qu'un joueur précis doit remporter dans un pli.
// Le capitaine (celui qui a le SONAR 4) entame. On fournit la couleur demandée si on peut.
// Une fois par plongée, chacun peut révéler une carte en disant (vrai !) si c'est sa plus haute, sa plus basse ou sa seule.
const { defaultRng, shuffle, clampInt, assert, str } = require('./common');

const COLORS = ['R', 'G', 'B', 'Y'];
const COLOR_NAMES = { R: 'Corail', G: 'Algue', B: 'Lagon', Y: 'Sable', S: 'Sonar' };
const TOKENS = ['1', '2', '3']; // missions ordonnées ; 'O' = Ω, en tout dernier

const meta = {
  id: 'abysses',
  name: 'Abysses',
  min: 3,
  max: 5,
  pitch: 'Plis en équipe : remplissez les missions sans vous parler.',
  options: [
    { key: 'goal', label: 'Profondeur', min: 5, max: 20, default: 10 },
  ],
  rules: [
    'Jeu coopératif : tout l’équipage gagne ou perd ensemble.',
    '4 couleurs de 1 à 9 (corail, algue, lagon, sable) et 4 sonars (1 à 4) qui sont l’atout. Tout est distribué.',
    'À 3 joueurs : une carte de couleur tirée au hasard est mise hors jeu (annoncée à tous) pour avoir 13 cartes chacun.',
    'Le capitaine (qui a le sonar 4) entame le premier pli.',
    'Fournis la couleur demandée si tu peux. Sinon, joue ce que tu veux (sonar compris).',
    'Le plus fort sonar gagne le pli, sinon la plus forte carte de la couleur demandée. Le gagnant entame.',
    'Missions : chacun choisit à son tour une carte mission, en commençant par le capitaine. Il doit remporter le pli qui contient cette carte.',
    'Si un autre remporte une carte mission, la plongée est ratée.',
    'Jetons 1, 2, 3 : dans cet ordre. Jeton Ω : en tout dernier.',
    'Missions : 1 à la profondeur 1, 2 en 2-3, 3 en 4-6, 4 en 7-9, 5 au-delà. Ordre dès 4, Ω dès 7, jeton 3 dès 10.',
    'Une fois par plongée, entre deux plis : révèle une carte (pas un sonar) qui est ta plus haute, ta plus basse ou ta seule de sa couleur.',
    'Aucune autre info sur vos cartes : coupez le micro ou parlez d’autre chose !',
    'Plongée ratée : on retente. Réussie : on descend. Atteindre la profondeur choisie gagne la partie.',
  ],
};

const colorOf = (c) => c[0];
const rankOf = (c) => Number(c.slice(1));
const cardName = (c) => `${COLOR_NAMES[colorOf(c)]} ${rankOf(c)}`;

function fullDeck() {
  const d = [];
  for (const col of COLORS) for (let r = 1; r <= 9; r++) d.push(col + r);
  for (let r = 1; r <= 4; r++) d.push('S' + r);
  return d;
}

// Tri d'une main : par couleur puis valeur, sonars à la fin
const ORDER = { R: 0, G: 1, B: 2, Y: 3, S: 4 };
const sortHand = (h) => h.sort((a, b) => ORDER[colorOf(a)] - ORDER[colorOf(b)] || rankOf(a) - rankOf(b));

// Profondeur -> nombre de missions et jetons
function missionPlan(depth) {
  const n = depth <= 1 ? 1 : depth <= 3 ? 2 : depth <= 6 ? 3 : depth <= 9 ? 4 : 5;
  const tokens = [];
  if (depth >= 4) tokens.push('1', '2');
  if (depth >= 10) tokens.push('3');
  if (depth >= 7) tokens.push('O');
  return { n, tokens };
}

function create(seats, opts = {}, rng = defaultRng) {
  const s = {
    players: seats.map((p) => ({ id: p.id, hand: [], won: 0, comm: null, commUsed: false })),
    goal: clampInt(opts.goal, 5, 20, 10),
    depth: 1,
    attempt: 0,
    dives: 0,
    captain: null,
    outCard: null,
    phase: 'draft',
    missions: [],
    draftOrder: [],
    draftIdx: 0,
    turn: null,
    trick: [],
    trickDone: false,
    trickWinner: null,
    tricks: 0,
    doneSeq: 0,
    result: null,
    winners: null,
  };
  startDive(s, rng);
  return s;
}

const byId = (s, pid) => s.players.find((p) => p.id === pid);
const seatIdx = (s, pid) => s.players.findIndex((p) => p.id === pid);
const nextPid = (s, pid) => s.players[(seatIdx(s, pid) + 1) % s.players.length].id;

function startDive(s, rng) {
  s.attempt++;
  s.dives++;
  const n = s.players.length;
  // à 3 joueurs, une carte de couleur est mise hors jeu (annoncée) : 39 cartes, 13 chacun
  const colorCards = fullDeck().filter((c) => colorOf(c) !== 'S');
  s.outCard = 40 % n ? colorCards[rng(colorCards.length)] : null;
  const deck = shuffle(fullDeck().filter((c) => c !== s.outCard), rng);
  for (const p of s.players) { p.hand = []; p.won = 0; p.comm = null; p.commUsed = false; }
  deck.forEach((c, i) => s.players[i % n].hand.push(c));
  for (const p of s.players) sortHand(p.hand);
  s.captain = s.players.find((p) => p.hand.includes('S4')).id;

  // missions : des cartes de couleur tirées au hasard
  const { n: count, tokens } = missionPlan(s.depth);
  const pool = shuffle(colorCards.filter((c) => c !== s.outCard), rng).slice(0, count);
  s.missions = pool.map((card, i) => ({ card, owner: null, token: tokens[i] || null, done: false, failed: false, seq: null }));
  // draft : en partant du capitaine, à tour de rôle
  s.draftOrder = [];
  let pid = s.captain;
  for (let i = 0; i < count; i++) { s.draftOrder.push(pid); pid = nextPid(s, pid); }
  s.draftIdx = 0;
  s.phase = 'draft';
  s.turn = s.draftOrder[0];
  s.trick = [];
  s.trickDone = false;
  s.trickWinner = null;
  s.tricks = 0;
  s.doneSeq = 0;
  s.result = null;
}

const trickOpen = (s) => s.trick.length > 0 && !s.trickDone;
const leadColor = (s) => (trickOpen(s) ? colorOf(s.trick[0].card) : null);

function legalCards(s, p) {
  const lead = leadColor(s);
  if (!lead) return [...p.hand];
  const follow = p.hand.filter((c) => colorOf(c) === lead);
  return follow.length ? follow : [...p.hand];
}

// Ce que le joueur peut dire d'une carte : 'only', 'high', 'low' ou null (carte du milieu, sonar)
function commKind(hand, card) {
  if (!hand.includes(card) || colorOf(card) === 'S') return null;
  const same = hand.filter((c) => colorOf(c) === colorOf(card)).map(rankOf);
  if (same.length === 1) return 'only';
  if (rankOf(card) === Math.max(...same)) return 'high';
  if (rankOf(card) === Math.min(...same)) return 'low';
  return null;
}

function canComm(s, p) {
  return (s.phase === 'draft' || s.phase === 'play') && !p.commUsed && !trickOpen(s);
}

function trickWinner(trick) {
  const sonars = trick.filter((t) => colorOf(t.card) === 'S');
  const pool = sonars.length ? sonars : trick.filter((t) => colorOf(t.card) === colorOf(trick[0].card));
  return pool.reduce((a, b) => (rankOf(b.card) > rankOf(a.card) ? b : a)).pid;
}

function fail(s, events, result) {
  s.result = { ok: false, depth: s.depth, ...result };
  s.phase = 'end';
  s.turn = null;
  events.push({ type: 'fail', ...s.result });
}

function succeed(s, events) {
  s.result = { ok: true, depth: s.depth };
  s.turn = null;
  events.push({ type: 'success', depth: s.depth });
  if (s.depth >= s.goal) {
    s.phase = 'over';
    s.winners = s.players.map((p) => p.id);
    events.push({ type: 'over', winners: s.winners });
  } else {
    s.phase = 'end';
  }
}

// Résout les missions contenues dans le pli qui vient d'être remporté
function resolveMissions(s, winner, events) {
  const cards = new Set(s.trick.map((t) => t.card));
  const hit = s.missions.filter((m) => !m.done && cards.has(m.card));
  // mauvais preneur : échec
  const wrong = hit.find((m) => m.owner !== winner);
  if (wrong) {
    wrong.failed = true;
    return fail(s, events, { reason: 'wrong', card: wrong.card, owner: wrong.owner, by: winner });
  }
  // plusieurs missions dans le même pli : les jetons numérotés d'abord, dans l'ordre, Ω en dernier
  const rank = (m) => (m.token === 'O' ? 99 : m.token ? Number(m.token) : 50);
  hit.sort((a, b) => rank(a) - rank(b));
  for (const m of hit) {
    if (m.token && m.token !== 'O') {
      const before = s.missions.find((x) => x.token && x.token !== 'O' && Number(x.token) < Number(m.token) && !x.done);
      if (before) {
        m.failed = true;
        return fail(s, events, { reason: 'order', card: m.card, token: m.token, missing: before.card, missingToken: before.token });
      }
    }
    if (m.token === 'O') {
      const other = s.missions.find((x) => x !== m && !x.done);
      if (other) {
        m.failed = true;
        return fail(s, events, { reason: 'last', card: m.card, missing: other.card });
      }
    }
    m.done = true;
    m.seq = ++s.doneSeq;
    events.push({ type: 'mission', card: m.card, pid: winner, token: m.token });
  }
  if (s.missions.every((m) => m.done)) return succeed(s, events);
  // sécurité : plus personne ne peut jouer alors qu'une mission reste (ne devrait pas arriver)
  if (s.players.some((p) => p.hand.length === 0)) {
    const left = s.missions.find((m) => !m.done);
    left.failed = true;
    fail(s, events, { reason: 'unplayed', card: left.card });
  }
}

function play(s, p, card, events) {
  assert(s.phase === 'play', 'Ce n’est pas le moment de jouer');
  assert(s.turn === p.id, 'Ce n’est pas ton tour');
  assert(p.hand.includes(card), 'Tu n’as pas cette carte');
  if (s.trickDone) {
    s.trick = [];
    s.trickDone = false;
    s.trickWinner = null;
  }
  const lead = leadColor(s);
  if (lead && colorOf(card) !== lead) {
    assert(!p.hand.some((c) => colorOf(c) === lead), `Tu dois fournir : ${COLOR_NAMES[lead].toLowerCase()}`);
  }
  p.hand = p.hand.filter((c) => c !== card);
  s.trick.push({ pid: p.id, card });
  events.push({ type: 'play', pid: p.id, card });
  if (s.trick.length < s.players.length) {
    s.turn = nextPid(s, p.id);
    return;
  }
  const w = trickWinner(s.trick);
  byId(s, w).won++;
  s.tricks++;
  s.trickDone = true;
  s.trickWinner = w;
  s.turn = w;
  events.push({ type: 'trick', pid: w, cards: s.trick.map((t) => t.card) });
  resolveMissions(s, w, events);
}

function draft(s, p, card, events) {
  assert(s.phase === 'draft', 'Ce n’est pas le moment de choisir une mission');
  assert(s.turn === p.id, 'Ce n’est pas à toi de choisir');
  const m = s.missions.find((x) => x.card === card);
  assert(m, 'Mission inconnue');
  assert(!m.owner, 'Mission déjà prise');
  m.owner = p.id;
  events.push({ type: 'draft', pid: p.id, card });
  s.draftIdx++;
  if (s.draftIdx < s.draftOrder.length) {
    s.turn = s.draftOrder[s.draftIdx];
  } else {
    s.phase = 'play';
    s.turn = s.captain;
    events.push({ type: 'dive-start', captain: s.captain });
  }
}

function act(s, pid, a, rng = defaultRng, env = {}) {
  const me = byId(s, pid);
  assert(me, 'Tu ne joues pas cette partie');
  assert(s.phase !== 'over', 'La partie est terminée');
  const events = [];

  switch (a.type) {
    case 'draft':
      draft(s, me, str(a.card), events);
      return events;

    case 'play':
      play(s, me, str(a.card), events);
      return events;

    case 'comm': {
      assert(s.phase === 'draft' || s.phase === 'play', 'Ce n’est pas le moment');
      assert(!me.commUsed, 'Tu as déjà communiqué pendant cette plongée');
      assert(!trickOpen(s), 'Attends la fin du pli pour communiquer');
      const card = str(a.card);
      assert(me.hand.includes(card), 'Tu n’as pas cette carte');
      assert(colorOf(card) !== 'S', 'On ne révèle pas un sonar');
      const kind = commKind(me.hand, card);
      assert(kind, 'Cette carte n’est ni ta plus haute, ni ta plus basse, ni ta seule');
      if (a.kind != null) assert(a.kind === kind, 'Indication fausse : interdit');
      me.commUsed = true;
      me.comm = { card, kind };
      events.push({ type: 'comm', pid, card, kind });
      return events;
    }

    case 'auto': {
      // faire jouer un équipier hors ligne : première mission libre, ou sa plus petite carte légale
      const target = byId(s, a.target);
      assert(target, 'Joueur inconnu');
      assert(s.turn === target.id && (s.phase === 'draft' || s.phase === 'play'), 'Ce n’est pas son tour');
      assert(env.online && !env.online(target.id), 'Ce joueur est connecté : à lui de jouer');
      if (s.phase === 'draft') {
        draft(s, target, s.missions.find((m) => !m.owner).card, events);
      } else {
        const legal = legalCards(s, target).sort((x, y) => (colorOf(x) === 'S') - (colorOf(y) === 'S') || rankOf(x) - rankOf(y));
        play(s, target, legal[0], events);
      }
      events.unshift({ type: 'auto', pid: target.id, by: pid });
      return events;
    }

    case 'next': {
      assert(s.phase === 'end', 'La plongée n’est pas finie');
      if (s.result.ok) {
        s.depth++;
        s.attempt = 0;
      }
      startDive(s, rng);
      events.push({ type: 'dive', depth: s.depth, attempt: s.attempt, outCard: s.outCard });
      return events;
    }

    default:
      assert(false, 'Action inconnue');
  }
  return events;
}

function view(s, pid) {
  const me = byId(s, pid);
  const myTurn = me && s.turn === pid;
  return {
    phase: s.phase,
    goal: s.goal,
    depth: s.depth,
    attempt: s.attempt,
    dives: s.dives,
    captain: s.captain,
    outCard: s.outCard,
    turn: s.turn,
    lead: leadColor(s),
    trick: s.trick,
    trickDone: s.trickDone,
    trickWinner: s.trickWinner,
    tricks: s.tricks,
    missions: s.missions.map((m) => ({ ...m })),
    draftOrder: s.draftOrder,
    players: s.players.map((p) => ({
      id: p.id,
      count: p.hand.length,
      won: p.won,
      // la carte communiquée reste visible tant qu'elle est en main
      comm: p.comm ? { ...p.comm, played: !p.hand.includes(p.comm.card) } : null,
      commUsed: p.commUsed,
    })),
    hand: me ? [...me.hand] : null,
    playable: myTurn && s.phase === 'play' ? legalCards(s, me) : [],
    commOptions: me && canComm(s, me)
      ? me.hand.map((c) => ({ card: c, kind: commKind(me.hand, c) })).filter((x) => x.kind)
      : [],
    result: s.result,
    winners: s.winners,
  };
}

const isOver = (s) => s.phase === 'over';

module.exports = { meta, create, act, view, isOver, missionPlan, commKind, trickWinner, cardName, COLOR_NAMES };
