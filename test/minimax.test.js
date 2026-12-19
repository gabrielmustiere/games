// Tests des règles de MINIMAX : node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const mm = require('../games/minimax');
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
const up = (v) => ({ v, up: true });
const down = (v) => ({ v, up: false });

// Partie prête à jouer : grilles imposées, a commence
function playing(grids, { turn = 0, discard = [5], deck = null } = {}) {
  const s = mm.create(seats(...Object.keys(grids)), {}, seeded());
  s.players.forEach((p) => { p.cells = grids[p.id].map((c) => (c == null ? null : { ...c })); p.revealed = 2; });
  s.phase = 'play';
  s.turn = turn;
  s.discard = [...discard];
  if (deck) s.deck = [...deck];
  return s;
}
const grid12 = (f) => Array.from({ length: 12 }, (_, i) => f(i));

test('minimax : paquet de 132 cartes, 12 cartes cachées chacun, une défausse', () => {
  const deck = mm.newDeck(seeded());
  assert.equal(deck.length, 132);
  assert.equal(deck.filter((v) => v === -2).length, 4);
  assert.equal(deck.filter((v) => v === -1).length, 8);
  assert.equal(deck.filter((v) => v === 0).length, 12);
  for (let v = 1; v <= 12; v++) assert.equal(deck.filter((x) => x === v).length, 9);
  const s = mm.create(seats('a', 'b', 'c'), {}, seeded());
  for (const p of s.players) {
    assert.equal(p.cells.length, 12);
    assert.ok(p.cells.every((c) => !c.up));
  }
  assert.equal(s.discard.length, 1);
  assert.equal(s.deck.length, 132 - 36 - 1);
  assert.equal(s.phase, 'reveal');
});

test('minimax : aucune carte cachée dans la vue, même la sienne', () => {
  const s = mm.create(seats('a', 'b'), {}, seeded());
  for (const pid of ['a', 'b', 'spectateur']) {
    const v = mm.view(s, pid);
    for (const p of v.players) for (const c of p.cells) assert.deepEqual(c, { up: false });
    assert.ok(!('deck' in v));
  }
  mm.act(s, 'a', { type: 'reveal', cell: 3 });
  const v = mm.view(s, 'b');
  assert.equal(v.players[0].cells[3].v, s.players[0].cells[3].v);
  assert.equal(v.players[0].cells[4].v, undefined);
});

test('minimax : départ, 2 cartes chacun, le plus gros total commence', () => {
  const s = mm.create(seats('a', 'b', 'c'), {}, seeded());
  s.players[0].cells[0].v = 1; s.players[0].cells[1].v = 2;
  s.players[1].cells[0].v = 10; s.players[1].cells[1].v = 11;
  s.players[2].cells[0].v = 12; s.players[2].cells[1].v = 9;
  refused(() => mm.act(s, 'a', { type: 'draw' }), /2 CARTES/i);
  mm.act(s, 'a', { type: 'reveal', cell: 0 });
  refused(() => mm.act(s, 'a', { type: 'reveal', cell: 0 }), /DÉJÀ VISIBLE/i);
  mm.act(s, 'a', { type: 'reveal', cell: 1 });
  refused(() => mm.act(s, 'a', { type: 'reveal', cell: 2 }), /DÉJÀ RETOURNÉ/i);
  for (const id of ['b', 'c']) { mm.act(s, id, { type: 'reveal', cell: 0 }); }
  mm.act(s, 'b', { type: 'reveal', cell: 1 });
  assert.equal(s.phase, 'reveal');
  const ev = mm.act(s, 'c', { type: 'reveal', cell: 1 });
  assert.equal(s.phase, 'play');
  // égalité 21 / 21 : b est avant c dans l'ordre de la table (donneur = a)
  assert.equal(s.players[s.turn].id, 'b');
  assert.deepEqual(ev.find((e) => e.type === 'first'), { type: 'first', pid: 'b', sum: 21 });
});

test('minimax : prendre la défausse oblige à échanger, la carte remplacée part à la défausse', () => {
  const s = playing({ a: grid12(() => down(7)), b: grid12(() => down(3)) }, { discard: [4, -2] });
  refused(() => mm.act(s, 'b', { type: 'draw' }), /TOUR/i);
  mm.act(s, 'a', { type: 'swap', cell: 5, from: 'discard' });
  assert.deepEqual(s.players[0].cells[5], up(-2));
  assert.deepEqual(s.discard, [4, 7]);
  assert.equal(s.turn, 1);
});

test('minimax : piocher puis échanger, ou défausser et retourner une carte cachée', () => {
  const s = playing({ a: grid12((i) => (i === 0 ? up(9) : down(6))), b: grid12(() => down(3)) }, { deck: [11, 1] });
  refused(() => mm.act(s, 'a', { type: 'flip', cell: 2 }), /PIOCHE/i);
  refused(() => mm.act(s, 'a', { type: 'swap', cell: 2 }), /PIOCHE/i);
  mm.act(s, 'a', { type: 'draw' });
  assert.equal(s.drawn, 1);
  assert.equal(mm.view(s, 'b').drawn, 1);
  refused(() => mm.act(s, 'a', { type: 'draw' }), /DÉJÀ PIOCHÉ/i);
  refused(() => mm.act(s, 'a', { type: 'swap', cell: 2, from: 'discard' }), /ÉCHANGE OU DÉFAUSSE/i);
  mm.act(s, 'a', { type: 'swap', cell: 0 });
  assert.deepEqual(s.players[0].cells[0], up(1));
  assert.equal(s.discard.at(-1), 9);

  mm.act(s, 'b', { type: 'draw' });
  assert.equal(s.drawn, 11);
  mm.act(s, 'b', { type: 'flip', cell: 4 });
  assert.equal(s.players[1].cells[4].up, true);
  assert.equal(s.discard.at(-1), 11);
  assert.equal(s.turn, 0);
  mm.act(s, 'a', { type: 'draw' });
  refused(() => mm.act(s, 'a', { type: 'flip', cell: 0 }), /CACHÉE/i);
});

test('minimax : une colonne de 3 cartes visibles identiques disparaît', () => {
  const g = grid12((i) => (i === 1 || i === 5 ? up(8) : down(2)));
  const s = playing({ a: g, b: grid12(() => down(3)) }, { deck: [8] });
  mm.act(s, 'a', { type: 'draw' });
  const ev = mm.act(s, 'a', { type: 'swap', cell: 9 });
  assert.ok(ev.some((e) => e.type === 'column' && e.col === 1 && e.v === 8));
  assert.equal(s.players[0].cells[1], null);
  assert.equal(s.players[0].cells[5], null);
  assert.equal(s.players[0].cells[9], null);
  assert.equal(mm.view(s, 'a').players[0].cells[9], null);
  refused(() => mm.act(s, 'a', { type: 'swap', cell: 1, from: 'discard' }), /TOUR/i);
  refused(() => mm.act(s, 'b', { type: 'swap', cell: 12, from: 'discard' }), /CASE/i);
});

test('minimax : la pioche vide est refaite avec la défausse, sauf sa carte du dessus', () => {
  const s = playing({ a: grid12(() => down(1)), b: grid12(() => down(3)) }, { deck: [], discard: [10, 11, 12] });
  mm.act(s, 'a', { type: 'draw' });
  assert.deepEqual(s.discard, [12]);
  assert.equal(s.deck.length, 1);
  assert.ok([10, 11].includes(s.drawn));
});

test('minimax : tout retourner ferme la manche, les autres jouent un dernier tour', () => {
  // a a 11 cartes visibles (total 11), il retourne la dernière
  const a = grid12((i) => (i === 11 ? down(0) : up(1)));
  a[0] = up(0); // évite une colonne identique
  const b = grid12((i) => down([2, 3, 4][Math.floor(i / 4)]));
  const c = grid12((i) => down([-1, -2, 0][Math.floor(i / 4)]));
  const s = playing({ a, b, c }, { deck: [5, 5, 5, 6] });
  mm.act(s, 'a', { type: 'draw' });
  const ev = mm.act(s, 'a', { type: 'flip', cell: 11 });
  assert.ok(ev.some((e) => e.type === 'close' && e.pid === 'a'));
  assert.equal(mm.view(s, 'b').closer, 'a');
  assert.equal(s.phase, 'play');
  mm.act(s, 'b', { type: 'draw' });
  mm.act(s, 'b', { type: 'flip', cell: 0 });
  assert.equal(s.phase, 'play');
  mm.act(s, 'c', { type: 'draw' });
  const end = mm.act(s, 'c', { type: 'flip', cell: 0 });
  assert.equal(s.phase, 'score');
  assert.ok(end.some((e) => e.type === 'roundEnd'));
  const r = Object.fromEntries(s.results.map((x) => [x.pid, x]));
  // tout est retourné ; les colonnes 1 et 2 de a (1,1,1) ont disparu : a = 2 + 2
  assert.ok(s.players.every((p) => p.cells.every((x) => !x || x.up)));
  assert.equal(r.a.raw, 4);
  assert.equal(r.c.raw, -12);
  // a n'a pas le plus petit score : doublé
  assert.equal(r.a.doubled, true);
  assert.equal(r.a.score, r.a.raw * 2);
  assert.equal(r.b.doubled, false);
  // la manche suivante tourne le donneur et repart en phase de départ
  mm.act(s, 'b', { type: 'next' }, seeded());
  assert.equal(s.round, 2);
  assert.equal(s.phase, 'reveal');
  assert.equal(s.dealer, 1);
});

test('minimax : celui qui ferme avec le plus petit score n’est pas doublé ; à égalité, il l’est', () => {
  // a ferme avec -6 (négatif, et le plus bas)
  const a = grid12((i) => (i === 11 ? down(0) : up(0)));
  a[0] = up(-1); a[1] = up(-2); a[2] = up(-1); a[3] = up(-2);
  const s = playing({ a, b: grid12(() => down(5)) }, { deck: [9] });
  mm.act(s, 'a', { type: 'draw' });
  mm.act(s, 'a', { type: 'flip', cell: 11 });
  mm.act(s, 'b', { type: 'swap', cell: 0, from: 'discard' });
  assert.equal(s.results.find((x) => x.pid === 'a').doubled, false);

  // a ferme avec 10, b finit aussi à 10 : égalité, a est doublé
  const a2 = grid12((i) => (i < 4 ? up(i + 1) : up(0)));
  a2[11] = down(0);
  const b2 = grid12(() => up(0));
  b2[0] = up(10); // colonnes 1 à 3 de b : 0,0,0 -> retirées à la fin
  const s2 = playing({ a: a2, b: b2 }, { deck: [10, 9] });
  mm.act(s2, 'a', { type: 'draw' });
  mm.act(s2, 'a', { type: 'flip', cell: 11 });
  mm.act(s2, 'b', { type: 'draw' });
  mm.act(s2, 'b', { type: 'swap', cell: 0 });
  const r = Object.fromEntries(s2.results.map((x) => [x.pid, x]));
  assert.equal(r.a.raw, 10);
  assert.equal(r.b.raw, 10);
  assert.equal(r.a.doubled, true);
  assert.equal(r.a.score, 20);
  assert.equal(s2.players[0].total, 20);
});

test('minimax : la partie s’arrête à la limite, le plus petit total gagne', () => {
  const a = grid12((i) => (i === 11 ? down(12) : up(12)));
  a[0] = up(11); a[1] = up(10); a[2] = up(9); a[3] = up(8);
  const s = playing({ a, b: grid12(() => down(1)) }, { deck: [12] });
  s.players[1].total = 40;
  mm.act(s, 'a', { type: 'draw' });
  mm.act(s, 'a', { type: 'flip', cell: 11 });
  const ev = mm.act(s, 'b', { type: 'swap', cell: 0, from: 'discard' });
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.winners, ['b']);
  assert.deepEqual(ev.find((e) => e.type === 'over'), { type: 'over', winners: ['b'] });
  assert.ok(mm.isOver(s));
  refused(() => mm.act(s, 'a', { type: 'draw' }), /TERMINÉE/i);
  refused(() => mm.act(s, 'a', { type: 'next' }), /PAS FINIE/i);
});

test('minimax : un absent ne bloque ni le départ ni son tour', () => {
  const s = mm.create(seats('a', 'b', 'c'), {}, seeded());
  const off = new Set(['c']);
  const env = { online: (id) => !off.has(id) };
  refused(() => mm.act(s, 'a', { type: 'afk' }, seeded(), { online: () => true }), /PERSONNE/i);
  mm.act(s, 'a', { type: 'reveal', cell: 0 });
  mm.act(s, 'a', { type: 'reveal', cell: 1 });
  mm.act(s, 'b', { type: 'reveal', cell: 0 });
  mm.act(s, 'b', { type: 'afk' }, seeded(), env);
  assert.equal(s.players[2].revealed, 2);
  assert.equal(s.phase, 'reveal'); // b n'a pas fini
  mm.act(s, 'b', { type: 'reveal', cell: 1 });
  assert.equal(s.phase, 'play');
  // c'est à c ? on force son tour
  s.turn = 2;
  refused(() => mm.act(s, 'a', { type: 'afk' }, seeded(), { online: () => true }), /ATTENDS/i);
  const ev = mm.act(s, 'a', { type: 'afk' }, seeded(), env);
  assert.ok(ev.some((e) => e.auto));
  assert.equal(s.turn, 0);
  assert.equal(s.drawn, null);
});

test('minimax : options bornées', () => {
  assert.equal(mm.create(seats('a', 'b'), { limit: 999 }, seeded()).limit, 200);
  assert.equal(mm.create(seats('a', 'b'), { limit: 1 }, seeded()).limit, 50);
  refused(() => mm.act(mm.create(seats('a', 'b'), {}, seeded()), 'x', { type: 'reveal', cell: 0 }), /NE JOUES PAS/i);
  refused(() => mm.act(mm.create(seats('a', 'b'), {}, seeded()), 'a', { type: 'reveal', cell: 12 }), /CASE/i);
});
