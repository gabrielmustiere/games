// MINIMAX
// Chacun a une grille de 12 cartes face cachée (3 lignes × 4 colonnes). Le but : le score le plus bas.
// À son tour : prendre la carte de la défausse et l'échanger avec une carte de sa grille,
// ou piocher puis échanger la carte piochée, ou la défausser et retourner une carte cachée.
// Une colonne de 3 cartes visibles identiques disparaît. Celui qui a tout retourné ferme la manche :
// les autres jouent un dernier tour. S'il n'a pas le plus petit score de la manche, ses points sont doublés.
const { defaultRng, shuffle, clampInt, assert, num } = require('./common');

const ROWS = 3;
const COLS = 4;
const SIZE = ROWS * COLS; // case i : ligne Math.floor(i / 4), colonne i % 4
const START_REVEAL = 2;

const meta = {
  id: 'minimax',
  name: 'MINIMAX',
  min: 2,
  max: 8,
  pitch: '12 CARTES CACHÉES. VISE LE SCORE LE PLUS BAS.',
  options: [
    { key: 'limit', label: 'FIN À', min: 50, max: 200, step: 10, default: 100 },
  ],
  rules: [
    '132 CARTES DE -2 À 12. CHACUN A UNE GRILLE DE 12 CARTES CACHÉES (3 × 4).',
    'DÉPART : CHACUN RETOURNE 2 CARTES. LE PLUS GROS TOTAL COMMENCE.',
    'À TON TOUR : PRENDS LA CARTE DE LA DÉFAUSSE ET ÉCHANGE-LA AVEC UNE CARTE DE TA GRILLE (CACHÉE OU NON)…',
    '…OU PIOCHE : ÉCHANGE LA CARTE PIOCHÉE, OU DÉFAUSSE-LA ET RETOURNE UNE DE TES CARTES CACHÉES.',
    'LA CARTE REMPLACÉE VA SUR LA DÉFAUSSE, FACE VISIBLE.',
    'UNE COLONNE DE 3 CARTES VISIBLES IDENTIQUES DISPARAÎT : ELLE VAUT 0.',
    'QUAND QUELQU’UN A TOUT RETOURNÉ, LES AUTRES JOUENT UN DERNIER TOUR.',
    'ON RETOURNE TOUT ET ON COMPTE. CELUI QUI A FERMÉ VOIT SES POINTS DOUBLÉS S’IL N’A PAS LE PLUS PETIT SCORE (ET UN SCORE POSITIF).',
    'LA PARTIE S’ARRÊTE QUAND QUELQU’UN ATTEINT LA LIMITE. LE PLUS PETIT TOTAL GAGNE.',
  ],
};

function newDeck(rng) {
  const d = [];
  const add = (v, n) => { for (let i = 0; i < n; i++) d.push(v); };
  add(-2, 4);
  add(-1, 8);
  add(0, 12);
  for (let v = 1; v <= 12; v++) add(v, 9);
  return shuffle(d, rng);
}

function create(seats, opts = {}, rng = defaultRng) {
  const s = {
    players: seats.map((p) => ({ id: p.id, cells: [], total: 0, revealed: 0 })),
    limit: clampInt(opts.limit, 50, 200, 100),
    round: 0,
    dealer: 0,
    deck: [],
    discard: [],
    phase: 'reveal',
    turn: null, // index du joueur dont c'est le tour
    drawn: null, // carte piochée, en attente de décision
    closer: null, // index de celui qui a tout retourné
    starter: null, // { pid, sum } : qui a commencé la manche et avec quel total
    last: null, // dernière case modifiée { pid, cell }
    results: null,
    winners: null,
  };
  startRound(s, rng);
  return s;
}

function startRound(s, rng) {
  const n = s.players.length;
  s.round++;
  if (s.round > 1) s.dealer = (s.dealer + 1) % n;
  s.deck = newDeck(rng);
  for (const p of s.players) {
    p.cells = s.deck.splice(0, SIZE).map((v) => ({ v, up: false }));
    p.revealed = 0;
  }
  s.discard = [s.deck.pop()];
  s.phase = 'reveal';
  s.turn = null;
  s.drawn = null;
  s.closer = null;
  s.starter = null;
  s.last = null;
  s.results = null;
}

const hidden = (p) => p.cells.map((c, i) => (c && !c.up ? i : -1)).filter((i) => i >= 0);
const allUp = (p) => p.cells.every((c) => !c || c.up);
const visibleSum = (p) => p.cells.reduce((t, c) => t + (c && c.up ? c.v : 0), 0);

function cellOf(p, i) {
  const k = num(i);
  assert(Number.isInteger(k) && k >= 0 && k < SIZE, 'CASE INVALIDE');
  assert(p.cells[k], 'CETTE COLONNE A DISPARU');
  return k;
}

function drawCard(s, rng) {
  if (!s.deck.length) {
    // pioche vide : on remélange la défausse, sauf sa carte du dessus
    const top = s.discard.pop();
    s.deck = shuffle(s.discard, rng);
    s.discard = [top];
  }
  assert(s.deck.length, 'PLUS DE CARTE À PIOCHER');
  return s.deck.pop();
}

// Colonnes de 3 cartes visibles identiques : retirées, vers la défausse
function removeColumns(s, p, events) {
  for (let col = 0; col < COLS; col++) {
    const ids = [col, col + COLS, col + 2 * COLS];
    const cs = ids.map((i) => p.cells[i]);
    if (cs.some((c) => !c || !c.up) || !cs.every((c) => c.v === cs[0].v)) continue;
    for (const i of ids) p.cells[i] = null;
    for (const c of cs) s.discard.push(c.v);
    events.push({ type: 'column', pid: p.id, col, v: cs[0].v });
  }
}

function beginPlay(s, events) {
  const n = s.players.length;
  let best = null;
  for (let k = 0; k < n; k++) {
    const i = (s.dealer + k) % n;
    const sum = visibleSum(s.players[i]);
    if (!best || sum > best.sum) best = { i, sum };
  }
  s.phase = 'play';
  s.turn = best.i;
  s.starter = { pid: s.players[best.i].id, sum: best.sum };
  events.push({ type: 'first', pid: s.starter.pid, sum: best.sum });
}

function endTurn(s, idx, events) {
  const me = s.players[idx];
  removeColumns(s, me, events);
  if (s.closer == null && allUp(me)) {
    s.closer = idx;
    events.push({ type: 'close', pid: me.id });
  }
  const next = (idx + 1) % s.players.length;
  if (s.closer != null && next === s.closer) {
    endRound(s, events);
    return;
  }
  s.turn = next;
}

function endRound(s, events) {
  for (const p of s.players) {
    for (const c of p.cells) if (c) c.up = true;
    removeColumns(s, p, []);
  }
  const raws = s.players.map((p) => visibleSum(p));
  s.results = s.players.map((p, i) => {
    const raw = raws[i];
    let doubled = false;
    if (i === s.closer) {
      const others = raws.filter((_, k) => k !== i);
      doubled = !(raw < Math.min(...others)) && raw > 0;
    }
    const score = doubled ? raw * 2 : raw;
    p.total += score;
    return { pid: p.id, raw, score, doubled, closer: i === s.closer, total: p.total };
  });
  s.turn = null;
  s.drawn = null;
  if (s.players.some((p) => p.total >= s.limit)) {
    s.phase = 'over';
    const best = Math.min(...s.players.map((p) => p.total));
    s.winners = s.players.filter((p) => p.total === best).map((p) => p.id);
    events.push({ type: 'roundEnd', results: s.results });
    events.push({ type: 'over', winners: s.winners });
  } else {
    s.phase = 'score';
    events.push({ type: 'roundEnd', results: s.results });
  }
}

// Joue à la place d'un absent : choix simple et raisonnable
function autoTurn(s, idx, rng, events) {
  const me = s.players[idx];
  if (s.drawn == null) {
    s.drawn = drawCard(s, rng);
    events.push({ type: 'draw', pid: me.id, v: s.drawn });
  }
  const v = s.drawn;
  let worst = -1;
  me.cells.forEach((c, i) => { if (c && c.up && c.v > v && (worst < 0 || c.v > me.cells[worst].v)) worst = i; });
  const hid = hidden(me);
  if (worst < 0 && v <= 3 && hid.length) worst = hid[0];
  if (worst < 0 && !hid.length) {
    me.cells.forEach((c, i) => { if (c && (worst < 0 || c.v > me.cells[worst].v)) worst = i; });
  }
  if (worst >= 0) {
    const old = me.cells[worst];
    me.cells[worst] = { v, up: true };
    s.discard.push(old.v);
    s.drawn = null;
    s.last = { pid: me.id, cell: worst };
    events.push({ type: 'swap', pid: me.id, cell: worst, v, old: old.v, from: 'deck', auto: true });
  } else {
    const k = hid[0];
    s.discard.push(v);
    s.drawn = null;
    me.cells[k].up = true;
    s.last = { pid: me.id, cell: k };
    events.push({ type: 'flip', pid: me.id, cell: k, v: me.cells[k].v, discarded: v, auto: true });
  }
  endTurn(s, idx, events);
}

function act(s, pid, a, rng = defaultRng, env = {}) {
  const idx = s.players.findIndex((p) => p.id === pid);
  assert(idx >= 0, 'TU NE JOUES PAS CETTE PARTIE');
  const me = s.players[idx];
  const online = (id) => (env.online ? env.online(id) : true);
  const events = [];

  if (a.type === 'next') {
    assert(s.phase === 'score', 'LA MANCHE N’EST PAS FINIE');
    startRound(s, rng);
    events.push({ type: 'round', round: s.round });
    return events;
  }

  assert(s.phase !== 'over', 'PARTIE TERMINÉE');

  if (a.type === 'afk') {
    if (s.phase === 'reveal') {
      const late = s.players.filter((p) => p.revealed < START_REVEAL && !online(p.id));
      assert(late.length, 'PERSONNE À ATTENDRE');
      for (const p of late) {
        while (p.revealed < START_REVEAL) {
          const hid = hidden(p);
          const k = hid[rng(hid.length)];
          p.cells[k].up = true;
          p.revealed++;
          events.push({ type: 'reveal', pid: p.id, cell: k, v: p.cells[k].v, auto: true });
        }
      }
      if (s.players.every((p) => p.revealed >= START_REVEAL)) beginPlay(s, events);
      return events;
    }
    assert(s.phase === 'play', 'PERSONNE À ATTENDRE');
    const cur = s.players[s.turn];
    assert(!online(cur.id), 'LE JOUEUR EST LÀ : ATTENDS SON COUP');
    autoTurn(s, s.turn, rng, events);
    return events;
  }

  if (a.type === 'reveal') {
    assert(s.phase === 'reveal', 'LA MANCHE A COMMENCÉ');
    assert(me.revealed < START_REVEAL, `TU AS DÉJÀ RETOURNÉ ${START_REVEAL} CARTES`);
    const k = cellOf(me, a.cell);
    assert(!me.cells[k].up, 'CETTE CARTE EST DÉJÀ VISIBLE');
    me.cells[k].up = true;
    me.revealed++;
    s.last = { pid, cell: k };
    events.push({ type: 'reveal', pid, cell: k, v: me.cells[k].v });
    if (s.players.every((p) => p.revealed >= START_REVEAL)) beginPlay(s, events);
    return events;
  }

  assert(s.phase === 'play', 'RETOURNE D’ABORD TES 2 CARTES');
  assert(s.turn === idx, 'CE N’EST PAS TON TOUR');

  if (a.type === 'draw') {
    assert(s.drawn == null, 'TU AS DÉJÀ PIOCHÉ');
    s.drawn = drawCard(s, rng);
    events.push({ type: 'draw', pid, v: s.drawn });
    return events;
  }

  if (a.type === 'swap') {
    const k = cellOf(me, a.cell);
    let v;
    const from = a.from === 'discard' ? 'discard' : 'deck';
    if (from === 'discard') {
      assert(s.drawn == null, 'TU AS PIOCHÉ : ÉCHANGE OU DÉFAUSSE CETTE CARTE');
      assert(s.discard.length, 'LA DÉFAUSSE EST VIDE');
      v = s.discard.pop();
    } else {
      assert(s.drawn != null, 'PIOCHE OU PRENDS LA DÉFAUSSE D’ABORD');
      v = s.drawn;
      s.drawn = null;
    }
    const old = me.cells[k];
    me.cells[k] = { v, up: true };
    s.discard.push(old.v);
    s.last = { pid, cell: k };
    events.push({ type: 'swap', pid, cell: k, v, old: old.v, wasHidden: !old.up, from });
    endTurn(s, idx, events);
    return events;
  }

  if (a.type === 'flip') {
    assert(s.drawn != null, 'PIOCHE D’ABORD');
    const k = cellOf(me, a.cell);
    assert(!me.cells[k].up, 'CHOISIS UNE CARTE CACHÉE');
    const v = s.drawn;
    s.discard.push(v);
    s.drawn = null;
    me.cells[k].up = true;
    s.last = { pid, cell: k };
    events.push({ type: 'flip', pid, cell: k, v: me.cells[k].v, discarded: v });
    endTurn(s, idx, events);
    return events;
  }

  assert(false, 'ACTION INCONNUE');
}

function view(s) {
  // aucune carte cachée n'est jamais envoyée, même à son propriétaire
  return {
    phase: s.phase,
    round: s.round,
    limit: s.limit,
    dealer: s.players[s.dealer].id,
    turn: s.turn == null ? null : s.players[s.turn].id,
    drawn: s.drawn,
    discardTop: s.discard.length ? s.discard[s.discard.length - 1] : null,
    deckCount: s.deck.length,
    closer: s.closer == null ? null : s.players[s.closer].id,
    starter: s.starter,
    last: s.last,
    reveal: START_REVEAL,
    players: s.players.map((p) => ({
      id: p.id,
      total: p.total,
      revealed: p.revealed,
      visible: visibleSum(p),
      hidden: hidden(p).length,
      cells: p.cells.map((c) => (c ? (c.up ? { v: c.v, up: true } : { up: false }) : null)),
    })),
    results: s.results,
    winners: s.winners,
  };
}

const isOver = (s) => s.phase === 'over';

module.exports = { meta, create, act, view, isOver, newDeck, ROWS, COLS, SIZE };
