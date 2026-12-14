// NÉON
// Jeu de dés « lance et coche » : chacun allume des cases sur 4 tubes néon de sa fiche.
// ROSE et JAUNE vont de 2 à 12, VERT et BLEU de 12 à 2 ; on allume toujours de gauche à droite.
// Le lanceur lance 2 dés blancs et les dés de couleur encore en jeu. Tout le monde peut allumer
// la somme des 2 blancs ; le lanceur peut en plus allumer un blanc + le dé d'une couleur, dans ce tube.
// Le lanceur qui n'allume rien prend une pénalité. Un tube se ferme quand on allume sa dernière case
// (avec au moins 5 cases déjà allumées) : son dé est retiré. Fin à 2 tubes fermés ou 4 pénalités.
const { defaultRng, assert, num, str } = require('./common');

const ROWS = ['rose', 'jaune', 'vert', 'bleu'];
const ASC = { rose: true, jaune: true, vert: false, bleu: false };
const LAST = 10; // index de la dernière case (11 cases : 2..12)
const MIN_TO_CLOSE = 5;
const MAX_PENALTIES = 4;
const PENALTY = 5;
const CLOSE_TO_END = 2;

const meta = {
  id: 'neon',
  name: 'NÉON',
  min: 1,
  max: 8,
  pitch: 'LANCE, ALLUME TES TUBES, FERME-LES AVANT LES AUTRES.',
  options: [],
  rules: [
    '4 TUBES : ROSE ET JAUNE DE 2 À 12, VERT ET BLEU DE 12 À 2.',
    'ON ALLUME DE GAUCHE À DROITE : ON PEUT SAUTER DES CASES, JAMAIS REVENIR EN ARRIÈRE.',
    'LE LANCEUR LANCE 2 DÉS BLANCS ET LES DÉS DE COULEUR ENCORE EN JEU.',
    'TOUT LE MONDE PEUT ALLUMER LA SOMME DES 2 BLANCS, DANS LE TUBE DE SON CHOIX.',
    'LE LANCEUR PEUT EN PLUS ALLUMER 1 BLANC + 1 DÉ DE COULEUR, DANS LE TUBE DE CETTE COULEUR.',
    'LE LANCEUR QUI N’ALLUME RIEN PREND UNE PÉNALITÉ (-5), MÊME S’IL EST ABSENT.',
    'DERNIÈRE CASE (12 OU 2) : IL FAUT DÉJÀ 5 CASES DANS LE TUBE. +1 CASE BONUS ET LE TUBE FERME POUR TOUS.',
    'FIN : 2 TUBES FERMÉS OU 4 PÉNALITÉS. TUBE : 1, 3, 6, 10, 15… POINTS SELON LE NOMBRE DE CASES.',
  ],
};

const valueAt = (row, idx) => (ASC[row] ? idx + 2 : 12 - idx);
const indexOf = (row, value) => (ASC[row] ? value - 2 : 12 - value);
const tri = (n) => (n * (n + 1)) / 2;

// Nombre de cases d'un tube (cadenas compris)
const rowCount = (p, row) => p.marks[row].length + (p.locks[row] ? 1 : 0);

function scoreOf(p) {
  const rows = Object.fromEntries(ROWS.map((r) => [r, tri(rowCount(p, r))]));
  const total = ROWS.reduce((t, r) => t + rows[r], 0) - PENALTY * p.penalties;
  return { rows, total };
}

// Peut-on allumer `value` dans `row` ? extraIdx : case déjà choisie dans ce tube pendant ce tour (somme blanche)
function canMark(s, p, row, value, extraIdx = -1) {
  if (!ROWS.includes(row) || s.closed[row]) return false;
  if (!Number.isInteger(value) || value < 2 || value > 12) return false;
  const idx = indexOf(row, value);
  const last = Math.max(-1, extraIdx, ...p.marks[row]);
  if (idx <= last) return false;
  if (idx === LAST) {
    const count = p.marks[row].length + (extraIdx >= 0 ? 1 : 0);
    if (count < MIN_TO_CLOSE) return false;
  }
  return true;
}

function create(seats, _opts = {}, rng = defaultRng) {
  return {
    players: seats.map((p) => ({
      id: p.id,
      marks: Object.fromEntries(ROWS.map((r) => [r, []])),
      locks: Object.fromEntries(ROWS.map((r) => [r, false])),
      penalties: 0,
      done: false,
      choice: null,
    })),
    closed: Object.fromEntries(ROWS.map((r) => [r, false])),
    roller: rng(seats.length),
    rolls: 0,
    phase: 'roll',
    dice: null,
    last: null,
    winners: null,
  };
}

const byId = (s, pid) => s.players.find((p) => p.id === pid);

function roll(s, rng) {
  const d = () => 1 + rng(6);
  s.dice = { w1: d(), w2: d() };
  for (const r of ROWS) s.dice[r] = s.closed[r] ? null : d();
  s.rolls++;
  s.phase = 'mark';
  for (const p of s.players) {
    p.done = false;
    p.choice = null;
  }
}

// Vérifie et enregistre les choix d'un joueur (rien n'est appliqué avant que tout le monde ait validé)
function choose(s, p, isRoller, a) {
  const white = a.white == null || a.white === '' ? null : str(a.white);
  const color = a.color && typeof a.color === 'object' ? a.color : null;
  const sum = s.dice.w1 + s.dice.w2;
  let whiteIdx = -1;
  if (white) {
    assert(ROWS.includes(white), 'TUBE INCONNU');
    assert(!s.closed[white], 'CE TUBE EST FERMÉ');
    assert(canMark(s, p, white, sum), `IMPOSSIBLE D’ALLUMER ${sum} DANS CE TUBE`);
    whiteIdx = indexOf(white, sum);
  }
  let colorChoice = null;
  if (color) {
    assert(isRoller, 'SEUL LE LANCEUR COMBINE UN DÉ DE COULEUR');
    const row = str(color.row);
    const w = num(color.w);
    assert(ROWS.includes(row), 'TUBE INCONNU');
    assert(w === 0 || w === 1, 'CHOISIS UN DÉ BLANC');
    assert(!s.closed[row] && s.dice[row] != null, 'CE DÉ EST RETIRÉ');
    const value = (w === 0 ? s.dice.w1 : s.dice.w2) + s.dice[row];
    assert(canMark(s, p, row, value, white === row ? whiteIdx : -1), `IMPOSSIBLE D’ALLUMER ${value} DANS CE TUBE`);
    colorChoice = { row, w, value };
  }
  p.choice = { white: white ? { row: white, value: sum } : null, color: colorChoice };
  p.done = true;
}

function resolve(s, events) {
  const roller = s.players[s.roller];
  const toClose = new Set();
  const marks = [];
  for (const p of s.players) {
    const c = p.choice || { white: null, color: null };
    const locked = [];
    for (const m of [c.white, c.color]) {
      if (!m) continue;
      const idx = indexOf(m.row, m.value);
      p.marks[m.row].push(idx);
      if (idx === LAST) {
        p.locks[m.row] = true;
        toClose.add(m.row);
        locked.push(m.row);
      }
    }
    // le lanceur qui n'allume rien est pénalisé, même absent : sinon se déconnecter permettrait d'esquiver
    const penalty = p === roller && !c.white && !c.color;
    if (penalty) p.penalties++;
    marks.push({ pid: p.id, white: c.white, color: c.color, penalty, locked, afk: !!c.afk });
  }
  for (const r of toClose) s.closed[r] = true;
  s.last = { roller: roller.id, dice: s.dice, marks, closed: [...toClose] };
  events.push({ type: 'resolve', roller: roller.id, marks, closed: [...toClose] });

  const closedCount = ROWS.filter((r) => s.closed[r]).length;
  if (closedCount >= CLOSE_TO_END || s.players.some((p) => p.penalties >= MAX_PENALTIES)) {
    s.phase = 'over';
    const totals = s.players.map((p) => scoreOf(p).total);
    const best = Math.max(...totals);
    s.winners = s.players.filter((_, i) => totals[i] === best).map((p) => p.id);
    events.push({ type: 'over', winners: s.winners });
    return;
  }
  s.roller = (s.roller + 1) % s.players.length;
  s.phase = 'roll';
  s.dice = null;
  for (const p of s.players) {
    p.done = false;
    p.choice = null;
  }
}

function act(s, pid, a, rng = defaultRng, env) {
  assert(s.phase !== 'over', 'PARTIE TERMINÉE');
  const me = byId(s, pid);
  assert(me, 'TU NE JOUES PAS CETTE PARTIE');
  const online = env?.online || (() => true);
  const roller = s.players[s.roller];

  if (a.type === 'roll') {
    assert(s.phase === 'roll', 'LES DÉS SONT DÉJÀ LANCÉS');
    assert(pid === roller.id || !online(roller.id), 'CE N’EST PAS À TOI DE LANCER');
    roll(s, rng);
    return [{ type: 'roll', pid: roller.id, by: pid, dice: s.dice }];
  }

  if (a.type === 'done') {
    assert(s.phase === 'mark', 'LANCE LES DÉS D’ABORD');
    assert(!me.done, 'TU AS DÉJÀ VALIDÉ');
    choose(s, me, me === roller, a);
    const events = [{ type: 'done', pid }];
    if (s.players.every((p) => p.done)) resolve(s, events);
    return events;
  }

  if (a.type === 'afk') {
    assert(s.phase === 'mark', 'PERSONNE À ATTENDRE');
    const absent = s.players.filter((p) => !p.done && !online(p.id));
    assert(absent.length > 0, 'PERSONNE N’EST ABSENT');
    const events = [];
    for (const p of absent) {
      p.choice = { white: null, color: null, afk: true };
      p.done = true;
      events.push({ type: 'done', pid: p.id, afk: true });
    }
    if (s.players.every((p) => p.done)) resolve(s, events);
    return events;
  }

  assert(false, 'ACTION INCONNUE');
}

function view(s, pid) {
  return {
    phase: s.phase,
    rolls: s.rolls,
    roller: s.players[s.roller].id,
    dice: s.dice,
    whiteSum: s.dice ? s.dice.w1 + s.dice.w2 : null,
    closed: s.closed,
    rows: ROWS,
    players: s.players.map((p) => {
      const sc = scoreOf(p);
      return {
        id: p.id,
        marks: p.marks,
        locks: p.locks,
        penalties: p.penalties,
        done: p.done,
        // ses propres choix restent visibles pour lui (rechargement de page) ; ceux des autres sont secrets jusqu'à la résolution
        choice: p.id === pid ? p.choice : null,
        rowScores: sc.rows,
        total: sc.total,
      };
    }),
    last: s.last,
    winners: s.winners,
  };
}

const isOver = (s) => s.phase === 'over';

module.exports = { meta, create, act, view, isOver, canMark, scoreOf, valueAt, indexOf, ROWS };
