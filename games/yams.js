// YAMS
// 5 dés, 3 lancers par tour : on garde les dés qu'on veut entre deux lancers,
// puis on inscrit le résultat dans une case libre de sa grille (13 cases).
// Bonus de 35 si les cases 1 à 6 totalisent 63 ou plus. Le plus gros total gagne.
const { defaultRng, assert } = require('./common');

const CATS = ['n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'brelan', 'carre', 'full', 'petite', 'grande', 'yams', 'chance'];
const UPPER = CATS.slice(0, 6);
const BONUS_AT = 63;
const BONUS = 35;

const meta = {
  id: 'yams',
  name: 'Yams',
  min: 1,
  max: 8,
  pitch: '5 dés, 3 lancers, 13 cases à remplir.',
  options: [],
  rules: [
    '3 lancers par tour. Choisis les dés que tu gardes.',
    'Inscris ton résultat dans une case libre (un 0 si ça ne colle pas).',
    '1 à 6 : somme des dés de cette valeur. 63 ou plus : bonus de 35.',
    'Brelan, carré, chance : somme des 5 dés.',
    'Full 25 · petite suite (4) 30 · grande suite (5) 40 · yams 50.',
  ],
};

function counts(dice) {
  const c = [0, 0, 0, 0, 0, 0, 0];
  for (const d of dice) c[d]++;
  return c;
}

function scoreFor(cat, dice) {
  const c = counts(dice);
  const sum = dice.reduce((a, b) => a + b, 0);
  const max = Math.max(...c);
  const has = (...v) => v.every((x) => c[x] > 0);
  switch (cat) {
    case 'n1': case 'n2': case 'n3': case 'n4': case 'n5': case 'n6': {
      const v = Number(cat[1]);
      return c[v] * v;
    }
    case 'brelan': return max >= 3 ? sum : 0;
    case 'carre': return max >= 4 ? sum : 0;
    case 'full': return c.includes(3) && c.includes(2) ? 25 : 0;
    case 'petite': return has(1, 2, 3, 4) || has(2, 3, 4, 5) || has(3, 4, 5, 6) ? 30 : 0;
    case 'grande': return has(1, 2, 3, 4, 5) || has(2, 3, 4, 5, 6) ? 40 : 0;
    case 'yams': return max === 5 ? 50 : 0;
    case 'chance': return sum;
    default: return 0;
  }
}

function totals(sheet) {
  const upper = UPPER.reduce((t, k) => t + (sheet[k] ?? 0), 0);
  const bonus = upper >= BONUS_AT ? BONUS : 0;
  const lower = CATS.slice(6).reduce((t, k) => t + (sheet[k] ?? 0), 0);
  return { upper, bonus, lower, total: upper + bonus + lower };
}

function create(seats) {
  return {
    players: seats.map((p) => ({ id: p.id, sheet: {} })),
    turn: 0,
    dice: [1, 1, 1, 1, 1],
    kept: [false, false, false, false, false],
    rollsLeft: 3,
    phase: 'play',
    lastScore: null,
    winners: null,
  };
}

function act(s, pid, a, rng = defaultRng) {
  assert(s.phase === 'play', 'La partie est terminée');
  const idx = s.players.findIndex((p) => p.id === pid);
  assert(idx >= 0, 'Tu ne joues pas cette partie');
  assert(idx === s.turn, 'Ce n’est pas ton tour');
  const me = s.players[idx];

  if (a.type === 'roll') {
    assert(s.rollsLeft > 0, 'Plus de lancer : inscris un score');
    const first = s.rollsLeft === 3;
    const keep = first ? [false, false, false, false, false] : [0, 1, 2, 3, 4].map((i) => !!(a.keep && a.keep[i]));
    assert(!keep.every(Boolean), 'Tu gardes tout : inscris un score');
    s.dice = s.dice.map((d, i) => (keep[i] ? d : 1 + rng(6)));
    s.kept = keep;
    s.rollsLeft--;
    return [{ type: 'roll', pid, dice: s.dice, kept: keep, left: s.rollsLeft }];
  }

  if (a.type === 'score') {
    assert(s.rollsLeft < 3, 'Lance les dés d’abord');
    assert(CATS.includes(a.cat), 'Case inconnue');
    assert(me.sheet[a.cat] == null, 'Case déjà remplie');
    const pts = scoreFor(a.cat, s.dice);
    me.sheet[a.cat] = pts;
    s.lastScore = { pid, cat: a.cat, pts, dice: [...s.dice] };
    const events = [{ type: 'score', pid, cat: a.cat, pts, yams: a.cat === 'yams' && pts > 0 }];
    // joueur suivant
    s.turn = (s.turn + 1) % s.players.length;
    s.rollsLeft = 3;
    s.kept = [false, false, false, false, false];
    if (s.players.every((p) => CATS.every((k) => p.sheet[k] != null))) {
      s.phase = 'over';
      s.turn = null;
      const best = Math.max(...s.players.map((p) => totals(p.sheet).total));
      s.winners = s.players.filter((p) => totals(p.sheet).total === best).map((p) => p.id);
      events.push({ type: 'over', winners: s.winners });
    }
    return events;
  }

  assert(false, 'Action inconnue');
}

function view(s) {
  const current = s.turn == null ? null : s.players[s.turn];
  const rolled = s.rollsLeft < 3;
  return {
    phase: s.phase,
    turn: current ? current.id : null,
    dice: rolled ? s.dice : null,
    kept: s.kept,
    rollsLeft: s.rollsLeft,
    // ce que vaudrait chaque case libre avec les dés actuels
    preview: current && rolled ? Object.fromEntries(CATS.filter((k) => current.sheet[k] == null).map((k) => [k, scoreFor(k, s.dice)])) : null,
    players: s.players.map((p) => ({ id: p.id, sheet: p.sheet, ...totals(p.sheet), filled: CATS.filter((k) => p.sheet[k] != null).length })),
    lastScore: s.lastScore,
    winners: s.winners,
    cats: CATS,
  };
}

const isOver = (s) => s.phase === 'over';

module.exports = { meta, create, act, view, isOver, scoreFor, totals, CATS };
