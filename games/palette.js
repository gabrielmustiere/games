// PALETTE
// Des peintres pixel complètent leur fresque. Chaque manche, on remplit des pots de 4 pigments tirés du sac.
// À son tour, on prend tous les pigments d'une couleur dans un pot (le reste part au centre) ou au centre
// (le premier à se servir au centre prend le PINCEAU : il jouera en premier la manche suivante, mais -1 au sol).
// On les range sur une ligne de préparation (capacité 1 à 5, une seule couleur) ; le surplus tombe au sol (malus).
// Fin de manche : chaque ligne complète envoie un pigment sur la fresque 5×5 et marque des points d'adjacence.
// La partie s'arrête à la fin de la manche où quelqu'un a complété une ligne horizontale de sa fresque.
const { defaultRng, shuffle, assert, num } = require('./common');

const COLORS = 5; // 0 ROUGE, 1 JAUNE, 2 VERT, 3 BLEU, 4 VIOLET
const COLOR_NAMES = ['rouge', 'jaune', 'vert', 'bleu', 'violet'];
const PER_COLOR = 20;
const PER_POT = 4;
const FLOOR = [-1, -1, -2, -2, -2, -3, -3];
const BRUSH = 'B'; // le jeton PINCEAU, quand il est sur un sol
const BONUS_ROW = 2;
const BONUS_COL = 7;
const BONUS_COLOR = 10;

const potsFor = (n) => ({ 2: 5, 3: 7, 4: 9 }[n] || 5);
// Motif de la fresque : la couleur k est en colonne (k + ligne) % 5
const colOf = (color, row) => (color + row) % COLORS;
const colorAt = (row, col) => (col - row + COLORS) % COLORS;

const meta = {
  id: 'palette',
  name: 'Palette',
  min: 2,
  max: 4,
  pitch: 'Pioche des pigments, complète ta fresque pixel.',
  options: [],
  rules: [
    'Chaque manche, les pots se remplissent de 4 pigments tirés du sac.',
    'À ton tour : prends tous les pigments d’une couleur dans un pot (le reste va au centre) ou au centre.',
    'Le premier qui se sert au centre prend le pinceau : il commence la manche suivante, mais le pinceau occupe une case de son sol.',
    'Range-les sur une ligne de préparation (1 à 5 cases), une seule couleur par ligne, et pas une couleur déjà peinte sur cette ligne de la fresque.',
    'Le surplus tombe au sol : -1 -1 -2 -2 -2 -3 -3. Tu peux aussi tout jeter au sol.',
    'Quand pots et centre sont vides : chaque ligne complète peint 1 case de la fresque, le reste de la ligne est jeté.',
    'Case isolée = 1 pt. Sinon : cases alignées en ligne (si 2+) et cases alignées en colonne (si 2+).',
    'Fin à la manche où une ligne de fresque est complète. Bonus : ligne +2, colonne +7, couleur ×5 +10.',
  ],
};

const emptyLines = () => Array.from({ length: 5 }, () => ({ color: null, n: 0 }));
const emptyWall = () => Array.from({ length: 5 }, () => Array(5).fill(null));

function create(seats, opts = {}, rng = defaultRng) {
  const bag = [];
  for (let c = 0; c < COLORS; c++) for (let i = 0; i < PER_COLOR; i++) bag.push(c);
  const s = {
    players: seats.map((p) => ({ id: p.id, lines: emptyLines(), wall: emptyWall(), floor: [], score: 0 })),
    bag: shuffle(bag, rng),
    box: [], // réserve : pigments défaussés, qui reviennent dans le sac quand il est vide
    pots: Array.from({ length: potsFor(seats.length) }, () => []),
    center: [],
    brush: 'center', // 'center' ou pid de celui qui l'a pris
    first: rng(seats.length),
    turn: 0,
    round: 0,
    phase: 'play',
    recap: null,
    winners: null,
  };
  startRound(s, rng);
  return s;
}

function draw(s, rng) {
  if (!s.bag.length) {
    s.bag = shuffle(s.box, rng);
    s.box = [];
  }
  return s.bag.length ? s.bag.pop() : null;
}

function startRound(s, rng) {
  s.round++;
  for (const pot of s.pots) {
    pot.length = 0;
    for (let i = 0; i < PER_POT; i++) {
      const c = draw(s, rng);
      if (c == null) break;
      pot.push(c);
    }
  }
  s.center = [];
  s.brush = 'center';
  s.turn = s.first;
  s.phase = 'play';
  s.recap = null;
}

const byId = (s, pid) => s.players.find((p) => p.id === pid);
const potsEmpty = (s) => s.pots.every((p) => p.length === 0) && s.center.length === 0;

// Points d'une case peinte en (row, col) sur une fresque (la case est supposée peinte)
function adjacency(wall, row, col) {
  const has = (r, c) => r >= 0 && r < 5 && c >= 0 && c < 5 && (wall[r][c] != null || (r === row && c === col));
  let h = 1;
  for (let c = col - 1; has(row, c); c--) h++;
  for (let c = col + 1; has(row, c); c++) h++;
  let v = 1;
  for (let r = row - 1; has(r, col); r--) v++;
  for (let r = row + 1; has(r, col); r++) v++;
  const pts = h === 1 && v === 1 ? 1 : (h > 1 ? h : 0) + (v > 1 ? v : 0);
  return { pts, h, v };
}

// Ligne de préparation valable pour cette couleur ? (sinon message d'erreur)
function lineProblem(p, line, color) {
  const l = p.lines[line];
  if (p.wall[line][colOf(color, line)] != null) return `Le ${COLOR_NAMES[color]} est déjà peint sur la ligne ${line + 1} de ta fresque`;
  if (l.color != null && l.color !== color) return `La ligne ${line + 1} contient déjà du ${COLOR_NAMES[l.color]}`;
  if (l.n >= line + 1) return `La ligne ${line + 1} est déjà pleine`;
  return null;
}

function dropToFloor(s, p, items) {
  let dropped = 0;
  for (const it of items) {
    if (p.floor.length < FLOOR.length) {
      p.floor.push(it);
      dropped++;
    } else if (it !== BRUSH) s.box.push(it);
  }
  return dropped;
}

function take(s, p, source, color, line) {
  assert(Number.isInteger(color) && color >= 0 && color < COLORS, 'Couleur inconnue');
  let taken;
  let brush = false;
  if (source === 'center') {
    taken = s.center.filter((c) => c === color).length;
    assert(taken > 0, `Pas de ${COLOR_NAMES[color]} au centre`);
  } else {
    const i = num(source);
    assert(Number.isInteger(i) && i >= 0 && i < s.pots.length, 'Pot inconnu');
    taken = s.pots[i].filter((c) => c === color).length;
    assert(taken > 0, `Pas de ${COLOR_NAMES[color]} dans ce pot`);
  }
  const ln = num(line);
  assert(Number.isInteger(ln) && ln >= -1 && ln < 5, 'Ligne inconnue');
  if (ln >= 0) {
    const pb = lineProblem(p, ln, color);
    assert(!pb, pb);
  }

  const floorStart = p.floor.length;
  // on retire les pigments de la table
  if (source === 'center') {
    s.center = s.center.filter((c) => c !== color);
    if (s.brush === 'center') {
      s.brush = p.id;
      brush = true;
      dropToFloor(s, p, [BRUSH]);
    }
  } else {
    const pot = s.pots[Number(source)];
    s.center.push(...pot.filter((c) => c !== color));
    pot.length = 0;
  }

  let placed = 0;
  let overflow = taken;
  if (ln >= 0) {
    const l = p.lines[ln];
    placed = Math.min(taken, ln + 1 - l.n);
    l.color = color;
    l.n += placed;
    overflow = taken - placed;
  }
  dropToFloor(s, p, Array(overflow).fill(color));
  const penalty = FLOOR.slice(floorStart, p.floor.length).reduce((a, b) => a + b, 0);
  return { taken, placed, dropped: overflow, penalty, brush };
}

// Comparaison lexicographique de deux clés de tri
function less(a, b) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i];
  return false;
}

// Coup automatique (joueur absent) : le moins de pigments au sol, puis de quoi compléter une ligne, puis le plus de pigments
function autoMove(s, p) {
  const sources = [];
  s.pots.forEach((pot, i) => new Set(pot).forEach((c) => sources.push({ source: i, color: c, n: pot.filter((x) => x === c).length })));
  new Set(s.center).forEach((c) => sources.push({ source: 'center', color: c, n: s.center.filter((x) => x === c).length }));
  let best = null;
  for (const src of sources) {
    for (let line = -1; line < 5; line++) {
      if (line >= 0 && lineProblem(p, line, src.color)) continue;
      const room = line >= 0 ? line + 1 - p.lines[line].n : 0;
      const drop = Math.max(0, src.n - room) + (src.source === 'center' && s.brush === 'center' ? 1 : 0);
      const fills = line >= 0 && src.n >= room ? 1 : 0;
      const key = [drop, -fills, -src.n, line < 0 ? 1 : 0];
      if (!best || less(key, best.key)) best = { ...src, line, key };
    }
  }
  return best;
}

function act(s, pid, a, rng = defaultRng, env) {
  const me = byId(s, pid);
  assert(me, 'Tu ne joues pas cette partie');
  assert(s.phase !== 'over', 'La partie est terminée');

  if (a.type === 'next') {
    assert(s.phase === 'score', 'La manche n’est pas finie');
    startRound(s, rng);
    if (potsEmpty(s)) return finish(s, []); // plus aucun pigment nulle part : on s'arrête
    return [{ type: 'round', round: s.round, first: s.players[s.first].id }];
  }

  assert(s.phase === 'play', 'Ce n’est pas le moment de jouer');
  const current = s.players[s.turn];
  let actor = me;
  // normalisé : 'center' ou un numéro de pot (la valeur brute du client n'est jamais renvoyée aux autres)
  let source = a.source === 'center' ? 'center' : num(a.source);
  let color = num(a.color);
  let line = a.line;
  const events = [];

  if (a.type === 'auto') {
    assert(current.id !== pid, 'C’est ton tour : joue toi-même');
    assert(env && typeof env.online === 'function' && !env.online(current.id), 'Ce joueur est connecté : à lui de jouer');
    const mv = autoMove(s, current);
    actor = current;
    ({ source, color, line } = mv);
    events.push({ type: 'auto', pid: current.id, by: pid });
  } else {
    assert(a.type === 'take', 'Action inconnue');
    assert(current.id === pid, 'Ce n’est pas ton tour');
  }

  const r = take(s, actor, source, color, line);
  events.push({ type: 'take', pid: actor.id, source, color, line: num(line), ...r });

  if (potsEmpty(s)) {
    endRound(s, events);
  } else {
    s.turn = (s.turn + 1) % s.players.length;
  }
  return events;
}

function endRound(s, events) {
  s.recap = s.players.map((p) => {
    const before = p.score;
    const placed = [];
    for (let row = 0; row < 5; row++) {
      const l = p.lines[row];
      if (l.n !== row + 1) continue;
      const col = colOf(l.color, row);
      const { pts, h, v } = adjacency(p.wall, row, col);
      p.wall[row][col] = l.color;
      p.score += pts;
      for (let i = 0; i < row; i++) s.box.push(l.color);
      placed.push({ row, col, color: l.color, pts, h, v });
      p.lines[row] = { color: null, n: 0 };
    }
    const floorPen = FLOOR.slice(0, p.floor.length).reduce((a, b) => a + b, 0);
    const floorCount = p.floor.length;
    for (const it of p.floor) if (it !== BRUSH) s.box.push(it);
    p.floor = [];
    p.score = Math.max(0, p.score + floorPen);
    return { pid: p.id, placed, floorPen, floorCount, before, after: p.score, bonus: null };
  });
  // le PINCEAU donne la main pour la manche suivante
  if (s.brush !== 'center') s.first = s.players.findIndex((p) => p.id === s.brush);
  s.turn = null;

  if (s.players.some((p) => p.wall.some((row) => row.every((c) => c != null)))) {
    finish(s, events);
    return;
  }
  s.phase = 'score';
  events.push({ type: 'roundEnd', round: s.round, recap: s.recap });
}

function stats(p) {
  const rows = p.wall.filter((row) => row.every((c) => c != null)).length;
  let cols = 0;
  for (let c = 0; c < 5; c++) if (p.wall.every((row) => row[c] != null)) cols++;
  let colors = 0;
  for (let k = 0; k < COLORS; k++) if (p.wall.flat().filter((x) => x === k).length === 5) colors++;
  return { rows, cols, colors };
}

function finish(s, events) {
  if (!s.recap) s.recap = s.players.map((p) => ({ pid: p.id, placed: [], floorPen: 0, floorCount: 0, before: p.score, after: p.score }));
  for (const p of s.players) {
    const st = stats(p);
    const bonus = { ...st, rowPts: st.rows * BONUS_ROW, colPts: st.cols * BONUS_COL, colorPts: st.colors * BONUS_COLOR };
    bonus.total = bonus.rowPts + bonus.colPts + bonus.colorPts;
    p.score += bonus.total;
    const r = s.recap.find((x) => x.pid === p.id);
    r.bonus = bonus;
    r.after = p.score;
  }
  s.phase = 'over';
  s.turn = null;
  const best = Math.max(...s.players.map((p) => p.score));
  let top = s.players.filter((p) => p.score === best);
  const bestRows = Math.max(...top.map((p) => stats(p).rows));
  top = top.filter((p) => stats(p).rows === bestRows);
  s.winners = top.map((p) => p.id);
  events.push({ type: 'over', winners: s.winners, recap: s.recap });
  return events;
}

function view(s) {
  return {
    phase: s.phase,
    round: s.round,
    turn: s.turn == null ? null : s.players[s.turn].id,
    first: s.players[s.first].id,
    order: s.players.map((p) => p.id),
    pots: s.pots,
    center: s.center,
    brush: s.brush,
    bagCount: s.bag.length,
    boxCount: s.box.length,
    floorValues: FLOOR,
    players: s.players.map((p) => ({
      id: p.id,
      lines: p.lines,
      wall: p.wall,
      floor: p.floor,
      score: p.score,
      rows: stats(p).rows,
    })),
    recap: s.recap,
    winners: s.winners,
  };
}

const isOver = (s) => s.phase === 'over';

module.exports = { meta, create, act, view, isOver, adjacency, colOf, colorAt, FLOOR, BRUSH, potsFor };
