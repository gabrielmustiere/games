// Tests des règles de PALETTE : node --test test/palette.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const palette = require('../games/palette');
const { GameError } = require('../games/common');

function seeded(seed = 42) {
  let h = seed >>> 0;
  return (n) => {
    h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0;
    return h % n;
  };
}
const seats = (...ids) => ids.map((id) => ({ id, name: id }));
const refused = (fn, re) => assert.throws(fn, (e) => e instanceof GameError && (!re || re.test(e.message)));
const total = (s) => s.bag.length + s.box.length + s.pots.flat().length + s.center.length
  + s.players.reduce((t, p) => t + p.lines.reduce((a, l) => a + l.n, 0) + p.floor.filter((x) => x !== palette.BRUSH).length + p.wall.flat().filter((x) => x != null).length, 0);

// Table maîtrisée : a joue, pots donnés
function table(pots, { center = [], n = 2 } = {}) {
  const s = palette.create(seats(...['a', 'b', 'c', 'd'].slice(0, n)), {}, seeded());
  s.pots = pots.map((p) => [...p]);
  s.center = [...center];
  s.turn = 0;
  return s;
}

test('palette : nombre de pots selon les joueurs, 4 pigments chacun, 100 pigments en tout', () => {
  for (const [n, pots] of [[2, 5], [3, 7], [4, 9]]) {
    const s = palette.create(seats(...['a', 'b', 'c', 'd'].slice(0, n)), {}, seeded(n));
    assert.equal(s.pots.length, pots);
    for (const p of s.pots) assert.equal(p.length, 4);
    assert.equal(total(s), 100);
    assert.equal(s.brush, 'center');
  }
});

test('palette : prendre dans un pot, le reste part au centre', () => {
  const s = table([[0, 0, 1, 2], [3, 3, 3, 3], [4, 4, 4, 4], [1, 1, 1, 1], [2, 2, 2, 2]]);
  const ev = palette.act(s, 'a', { type: 'take', source: 0, color: 0, line: 1 });
  assert.deepEqual(s.pots[0], []);
  assert.deepEqual(s.center.sort(), [1, 2]);
  assert.deepEqual(s.players[0].lines[1], { color: 0, n: 2 });
  assert.equal(ev[0].taken, 2);
  assert.equal(ev[0].dropped, 0);
  assert.equal(s.turn, 1);
  refused(() => palette.act(s, 'a', { type: 'take', source: 1, color: 3, line: 0 }), /TOUR/i);
});

test('palette : se servir au centre en premier donne le PINCEAU (−1)', () => {
  const s = table([[3, 3, 3, 3]], { center: [1, 1, 2] });
  const ev = palette.act(s, 'a', { type: 'take', source: 'center', color: 1, line: 2 });
  assert.equal(s.brush, 'a');
  assert.deepEqual(s.players[0].floor, [palette.BRUSH]);
  assert.equal(ev[0].brush, true);
  assert.equal(ev[0].penalty, -1);
  assert.deepEqual(s.center, [2]);
  // le suivant au centre ne reprend pas le pinceau
  palette.act(s, 'b', { type: 'take', source: 'center', color: 2, line: 0 });
  assert.deepEqual(s.players[1].floor, []);
  assert.equal(s.brush, 'a');
});

test('palette : une seule couleur par ligne, pas une couleur déjà peinte sur la fresque', () => {
  const s = table([[0, 0, 0, 0], [1, 1, 1, 1], [2, 2, 2, 2]]);
  s.players[0].lines[3] = { color: 4, n: 1 };
  s.players[0].wall[2][palette.colOf(0, 2)] = 0;
  refused(() => palette.act(s, 'a', { type: 'take', source: 0, color: 0, line: 3 }), /VIOLET/i);
  refused(() => palette.act(s, 'a', { type: 'take', source: 0, color: 0, line: 2 }), /DÉJÀ PEINT/i);
  refused(() => palette.act(s, 'a', { type: 'take', source: 0, color: 9, line: 0 }), /COULEUR/i);
  refused(() => palette.act(s, 'a', { type: 'take', source: 0, color: 1, line: 0 }), /PAS DE JAUNE/i);
  s.players[0].lines[0] = { color: 0, n: 1 };
  refused(() => palette.act(s, 'a', { type: 'take', source: 0, color: 0, line: 0 }), /PLEINE/i);
  palette.act(s, 'a', { type: 'take', source: 0, color: 0, line: 4 });
  assert.deepEqual(s.players[0].lines[4], { color: 0, n: 4 });
});

test('palette : le surplus tombe au sol avec malus, au-delà de 7 il est jeté', () => {
  const s = table([[2, 2, 2, 2], [3, 3, 3, 3], [1, 1, 1, 1]]);
  const ev = palette.act(s, 'a', { type: 'take', source: 0, color: 2, line: 0 });
  assert.equal(ev[0].placed, 1);
  assert.equal(ev[0].dropped, 3);
  assert.equal(ev[0].penalty, -4); // -1 -1 -2
  assert.equal(s.players[0].floor.length, 3);
  s.turn = 0;
  const box = s.box.length;
  palette.act(s, 'a', { type: 'take', source: 1, color: 3, line: -1 }); // tout au sol
  assert.equal(s.players[0].floor.length, 7);
  assert.equal(s.box.length, box);
  s.turn = 0;
  s.pots.push([4, 4]);
  palette.act(s, 'a', { type: 'take', source: 3, color: 4, line: -1 });
  assert.equal(s.players[0].floor.length, 7);
  assert.equal(s.box.length, box + 2);
});

test('palette : décompte d’adjacence', () => {
  const w = Array.from({ length: 5 }, () => Array(5).fill(null));
  assert.deepEqual(palette.adjacency(w, 2, 2), { pts: 1, h: 1, v: 1 });
  w[2][1] = 0; w[2][3] = 0;
  assert.equal(palette.adjacency(w, 2, 2).pts, 3);
  w[1][2] = 0;
  assert.equal(palette.adjacency(w, 2, 2).pts, 5); // 3 en ligne + 2 en colonne
  w[2][0] = 0; // ligne continue de 4 : 4 + 2
  assert.equal(palette.adjacency(w, 2, 2).pts, 6);
});

test('palette : fin de manche, lignes complètes vers la fresque, malus du sol, pinceau', () => {
  const s = table([[1, 1]], { center: [] });
  const a = s.players[0];
  a.lines[0] = { color: 0, n: 1 };
  a.lines[2] = { color: 2, n: 3 };
  a.lines[3] = { color: 4, n: 2 }; // incomplète : reste
  a.score = 1;
  s.brush = 'b';
  s.players[1].floor = [palette.BRUSH];
  const ev = palette.act(s, 'a', { type: 'take', source: 0, color: 1, line: 1 });
  assert.equal(s.phase, 'score');
  assert.ok(ev.some((e) => e.type === 'roundEnd'));
  assert.equal(a.wall[0][palette.colOf(0, 0)], 0);
  assert.equal(a.wall[1][palette.colOf(1, 1)], 1);
  assert.equal(a.wall[2][palette.colOf(2, 2)], 2);
  assert.deepEqual(a.lines[3], { color: 4, n: 2 });
  assert.deepEqual(a.lines[0], { color: null, n: 0 });
  // colonnes : rouge ligne 0 col 0, jaune ligne 1 col 2, vert ligne 2 col 4 : toutes isolées
  // 3 cases isolées : 1 + 1 + 1, plus le point de départ
  assert.equal(a.score, 4);
  const r = s.recap.find((x) => x.pid === 'a');
  assert.equal(r.placed.length, 3);
  assert.equal(s.recap.find((x) => x.pid === 'b').floorPen, -1);
  assert.equal(s.players[1].score, 0); // jamais sous 0
  assert.equal(s.players[s.first].id, 'b'); // le pinceau commence
  // les pigments restants des lignes complètes sont dans la réserve
  assert.equal(s.box.filter((x) => x === 2).length >= 2, true);
  // manche suivante (n'importe quel joueur)
  palette.act(s, 'a', { type: 'next' }, seeded(3));
  assert.equal(s.phase, 'play');
  assert.equal(s.round, 2);
  assert.equal(s.players[s.turn].id, 'b');
  assert.equal(s.brush, 'center');
});

test('palette : le sac se remplit avec la réserve quand il est vide', () => {
  const s = palette.create(seats('a', 'b'), {}, seeded());
  s.box.push(...s.bag.splice(0, s.bag.length - 3));
  const inBox = s.box.length;
  s.phase = 'score';
  palette.act(s, 'a', { type: 'next' }, seeded(5));
  assert.equal(s.pots.flat().length, 20);
  assert.equal(s.bag.length + s.box.length, inBox + 3 - 20);
  assert.equal(s.box.length, 0);
});

test('palette : fin de partie, bonus et vainqueur', () => {
  const s = table([[0]], { center: [] });
  const a = s.players[0];
  const b = s.players[1];
  // a : ligne 0 de la fresque complète sauf le rouge, et colonne du rouge presque complète
  for (let col = 0; col < 5; col++) if (col !== palette.colOf(0, 0)) a.wall[0][col] = palette.colorAt(0, col);
  a.score = 10;
  b.score = 30;
  const ev = palette.act(s, 'a', { type: 'take', source: 0, color: 0, line: 0 });
  assert.equal(s.phase, 'over');
  const over = ev.find((e) => e.type === 'over');
  assert.ok(over);
  const r = s.recap.find((x) => x.pid === 'a');
  assert.equal(r.placed[0].pts, 5);
  assert.equal(r.bonus.rows, 1);
  assert.equal(r.bonus.rowPts, 2);
  assert.equal(a.score, 10 + 5 + 2);
  assert.deepEqual(s.winners, ['b']);
  refused(() => palette.act(s, 'a', { type: 'next' }), /TERMINÉE/i);
});

test('palette : bonus colonne et couleur, égalité départagée par les lignes', () => {
  const s = table([[0]], { center: [] });
  const a = s.players[0];
  const b = s.players[1];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) b.wall[r][c] = r === 0 ? palette.colorAt(r, c) : null;
  for (let r = 0; r < 5; r++) a.wall[r][palette.colOf(1, r)] = 1; // le jaune en diagonale : couleur complète (+10), pas de colonne
  a.score = 0;
  b.score = 0;
  palette.act(s, 'a', { type: 'take', source: 0, color: 0, line: -1 });
  assert.equal(s.phase, 'over');
  const ra = s.recap.find((x) => x.pid === 'a');
  assert.equal(ra.bonus.colors, 1);
  assert.equal(ra.bonus.colorPts, 10);
  assert.equal(ra.bonus.cols, 0);
  // a : 0 -1 (sol) => 0 puis +10 ; b : 0 + 2 (ligne)
  assert.equal(a.score, 10);
  assert.equal(b.score, 2);
  assert.deepEqual(s.winners, ['a']);
});

test('palette : un absent peut être joué automatiquement par un autre', () => {
  const s = table([[0, 0, 1, 1], [2, 2, 2, 2]]);
  const env = (off) => ({ online: (id) => id !== off });
  refused(() => palette.act(s, 'b', { type: 'auto' }, undefined, env('x')), /CONNECTÉ/i);
  refused(() => palette.act(s, 'a', { type: 'auto' }, undefined, env('a')), /TON TOUR/i);
  const ev = palette.act(s, 'b', { type: 'auto' }, undefined, env('a'));
  assert.equal(ev[0].type, 'auto');
  const take = ev.find((e) => e.type === 'take');
  assert.equal(take.pid, 'a');
  assert.equal(take.dropped, 0);
  assert.equal(s.turn, 1);
});

test('palette : vue publique sans le contenu du sac', () => {
  const s = palette.create(seats('a', 'b', 'c'), {}, seeded());
  const v = palette.view(s, 'zzz');
  assert.equal(v.bag, undefined);
  assert.equal(typeof v.bagCount, 'number');
  assert.equal(v.pots.length, 7);
  assert.equal(v.players.length, 3);
});

test('palette : une partie complète jouée en automatique se termine, sans perdre de pigment', () => {
  for (const n of [2, 3, 4]) {
    const ids = ['a', 'b', 'c', 'd'].slice(0, n);
    const rng = seeded(7 + n);
    const s = palette.create(seats(...ids), {}, rng);
    const env = { online: () => false };
    let guard = 0;
    while (s.phase !== 'over' && guard++ < 2000) {
      if (s.phase === 'score') { palette.act(s, 'a', { type: 'next' }, rng); continue; }
      const cur = s.players[s.turn].id;
      const other = ids.find((x) => x !== cur);
      palette.act(s, other, { type: 'auto' }, rng, env);
      assert.equal(total(s), 100);
    }
    assert.equal(s.phase, 'over');
    assert.ok(s.winners.length >= 1);
  }
});
