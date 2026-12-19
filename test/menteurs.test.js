// Tests des DÉS MENTEURS : node --test test/menteurs.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const g = require('../games/menteurs');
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

// Partie avec des dés imposés, a commence
function rig(dice, opts = {}) {
  const ids = Object.keys(dice);
  const s = g.create(seats(...ids), opts, seeded());
  for (const p of s.players) { p.dice = [...dice[p.id]]; p.count = p.dice.length; }
  s.turn = ids[0];
  return s;
}

test('menteurs : 5 dés chacun, une manche commence', () => {
  const s = g.create(seats('a', 'b', 'c'), {}, seeded());
  assert.equal(s.phase, 'bid');
  for (const p of s.players) {
    assert.equal(p.dice.length, 5);
    assert.ok(p.dice.every((d) => d >= 1 && d <= 6));
  }
  assert.ok(['a', 'b', 'c'].includes(s.turn));
  assert.equal(g.create(seats('a', 'b'), { dice: 3 }, seeded()).players[0].dice.length, 3);
});

test('menteurs : on ne voit que ses dés avant la révélation', () => {
  const s = g.create(seats('a', 'b', 'c'), {}, seeded(7));
  const va = g.view(s, 'a');
  assert.deepEqual(va.hand, s.players[0].dice);
  for (const p of va.players) assert.equal(p.dice, null);
  // ni le joueur b, ni un spectateur ne reçoivent les dés des autres
  const vb = g.view(s, 'b');
  assert.deepEqual(vb.hand, s.players[1].dice);
  const spec = g.view(s, 'zz');
  assert.equal(spec.hand, null);
  assert.ok(spec.players.every((p) => p.dice === null));
  assert.equal(JSON.stringify(spec).includes('"dice":['), false);
});

test('menteurs : surenchères légales et refusées', () => {
  const E = (prev, q, f, pal = false, tot = 20) => g.bidError(prev, q, f, pal, tot);
  assert.equal(E(null, 2, 3), null);
  assert.match(E(null, 2, 1), /PACOS/i);
  assert.equal(E(null, 2, 1, true), null);
  const p = { qty: 4, face: 3 };
  assert.equal(E(p, 4, 5), null);
  assert.equal(E(p, 5, 2), null);
  assert.ok(E(p, 4, 3));
  assert.ok(E(p, 4, 2));
  assert.ok(E(p, 3, 6));
  // aux pacos : moitié arrondie au-dessus
  assert.equal(E({ qty: 5, face: 4 }, 3, 1), null);
  assert.ok(E({ qty: 5, face: 4 }, 2, 1));
  // sortir des pacos : double + 1
  assert.equal(E({ qty: 3, face: 1 }, 7, 2), null);
  assert.ok(E({ qty: 3, face: 1 }, 6, 6));
  assert.equal(E({ qty: 3, face: 1 }, 4, 1), null);
  // palifico : valeur figée
  assert.ok(E({ qty: 2, face: 4 }, 3, 5, true));
  assert.equal(E({ qty: 2, face: 4 }, 3, 4, true), null);
  // pas plus que les dés en jeu
  assert.match(E(null, 21, 3), /20/i);
});

test('menteurs : pas son tour, puis DUDO perdu par l’enchérisseur', () => {
  const s = rig({ a: [2, 3, 3, 5, 6], b: [1, 3, 4, 4, 6], c: [2, 2, 5, 5, 6] });
  refused(() => g.act(s, 'b', { type: 'bid', qty: 2, face: 3 }), /TOUR/i);
  refused(() => g.act(s, 'a', { type: 'dudo' }), /ENCHÈRE/i);
  g.act(s, 'a', { type: 'bid', qty: 5, face: 3 });
  assert.equal(s.turn, 'b');
  refused(() => g.act(s, 'b', { type: 'bid', qty: 5, face: 2 }), /PLUS/i);
  // il y a 4 « 3 » (trois 3 + un paco) : l'enchère de 5 est fausse
  const ev = g.act(s, 'b', { type: 'dudo' });
  const r = ev.find((e) => e.type === 'reveal');
  assert.equal(r.count, 4);
  assert.equal(r.loser, 'a');
  assert.equal(s.players[0].count, 4);
  assert.equal(s.phase, 'reveal');
  // à la révélation, tout le monde voit les dés de la manche
  const vc = g.view(s, 'c');
  assert.deepEqual(vc.players.find((p) => p.id === 'b').dice, [1, 3, 4, 4, 6]);
  g.act(s, 'c', { type: 'next' }, seeded());
  assert.equal(s.turn, 'a');
  assert.equal(s.players[0].dice.length, 4);
  assert.ok(g.view(s, 'b').players.every((p) => p.dice === null));
});

test('menteurs : DUDO perdu par celui qui crie si l’enchère tient', () => {
  const s = rig({ a: [1, 1, 4, 5, 6], b: [4, 4, 2, 2, 3] });
  g.act(s, 'a', { type: 'bid', qty: 4, face: 4 });
  g.act(s, 'b', { type: 'dudo' });
  assert.equal(s.reveal.count, 5);
  assert.equal(s.reveal.loser, 'b');
  assert.equal(s.next, 'b');
});

test('menteurs : PILE exact regagne un dé, faux en fait perdre un', () => {
  const s = rig({ a: [2, 3], b: [3, 3, 5, 6, 6], c: [1, 4, 4, 5, 6] }, {});
  s.players[0].count = 2;
  g.act(s, 'a', { type: 'bid', qty: 3, face: 3 });
  refused(() => g.act(s, 'a', { type: 'pile' }), /PROPRE/i);
  assert.equal(g.view(s, 'c').canPile, true);
  // c pile hors de son tour : 3 « 3 » + 1 paco = 4, ce n'est pas exact
  g.act(s, 'c', { type: 'pile' });
  assert.equal(s.reveal.loser, 'c');
  assert.equal(s.players[2].count, 4);

  const t = rig({ a: [2, 3], b: [3, 3, 5, 6, 6], c: [1, 4, 4, 5, 6] }, {});
  t.players[0].count = 2;
  g.act(t, 'a', { type: 'bid', qty: 4, face: 3 });
  g.act(t, 'b', { type: 'pile' });
  assert.equal(t.reveal.gainer, 'b');
  assert.equal(t.players[1].count, 5); // déjà au maximum : pas plus
  g.act(t, 'a', { type: 'next' }, seeded());
  assert.equal(t.turn, 'b');
});

test('menteurs : pas de PILE en duel ni si l’option est coupée', () => {
  const s = rig({ a: [2, 3, 4], b: [3, 5, 6] });
  g.act(s, 'a', { type: 'bid', qty: 2, face: 3 });
  refused(() => g.act(s, 'b', { type: 'pile' }), /DUEL/i);
  const t = rig({ a: [2], b: [3], c: [4] }, { exact: 0 });
  g.act(t, 'a', { type: 'bid', qty: 1, face: 3 });
  refused(() => g.act(t, 'c', { type: 'pile' }), /PILE/i);
});

test('menteurs : palifico à la première chute à 1 dé', () => {
  const s = rig({ a: [1, 2], b: [3, 3, 4], c: [4, 5, 6] });
  g.act(s, 'a', { type: 'bid', qty: 2, face: 6 });
  g.act(s, 'b', { type: 'dudo' }); // un seul 6 + un paco = 2 : b perd
  assert.equal(s.reveal.loser, 'b');
  assert.equal(s.palifico, false); // b a encore 2 dés
  // a perd à son tour pour tomber à 1
  const t = rig({ a: [1, 2], b: [3, 3, 4], c: [4, 5, 6] });
  g.act(t, 'a', { type: 'bid', qty: 5, face: 4 });
  g.act(t, 'b', { type: 'dudo' });
  assert.equal(t.reveal.loser, 'a');
  assert.equal(t.players[0].count, 1);
  assert.equal(t.palifico, true);
  assert.equal(t.reveal.palificoNext, 'a');
  g.act(t, 'c', { type: 'next' }, seeded());
  assert.equal(t.turn, 'a');
  t.players[0].dice = [1];
  t.players[1].dice = [1, 1, 3];
  t.players[2].dice = [1, 5, 6];
  // on peut ouvrir sur les 1 ; la valeur est figée
  g.act(t, 'a', { type: 'bid', qty: 2, face: 1 });
  refused(() => g.act(t, 'b', { type: 'bid', qty: 3, face: 4 }), /PALIFICO/i);
  g.act(t, 'b', { type: 'bid', qty: 3, face: 1 });
  // pas de joker pour une autre valeur en palifico
  assert.equal(g.countFace(t, 6), 1);
  g.act(t, 'c', { type: 'dudo' });
  assert.equal(t.reveal.count, 4);
  assert.equal(t.reveal.loser, 'c');
  assert.equal(t.palifico, false);
});

test('menteurs : élimination et victoire du dernier', () => {
  const s = rig({ a: [5], b: [2, 2] });
  g.act(s, 'a', { type: 'bid', qty: 3, face: 5 });
  const ev = g.act(s, 'b', { type: 'dudo' });
  assert.equal(s.reveal.eliminated, 'a');
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.winners, ['b']);
  assert.deepEqual(ev.at(-1), { type: 'over', winners: ['b'] });
  refused(() => g.act(s, 'b', { type: 'next' }), /TERMINÉE/i);
  assert.ok(g.isOver(s));
});

test('menteurs : un éliminé est sauté, le suivant ouvre', () => {
  const s = rig({ a: [2, 2], b: [5], c: [3, 4] });
  s.turn = 'b';
  g.act(s, 'b', { type: 'bid', qty: 3, face: 5 });
  g.act(s, 'c', { type: 'dudo' });
  assert.equal(s.reveal.eliminated, 'b');
  g.act(s, 'a', { type: 'next' }, seeded());
  assert.equal(s.turn, 'c');
  g.act(s, 'c', { type: 'bid', qty: 1, face: 2 });
  assert.equal(s.turn, 'a');
  refused(() => g.act(s, 'b', { type: 'pile' }), /ÉLIMINÉ/i);
});

test('menteurs : faire jouer un absent', () => {
  const s = rig({ a: [2, 3], b: [3, 4], c: [5, 6] });
  const here = { online: () => true };
  const gone = { online: (id) => id !== 'a' };
  refused(() => g.act(s, 'b', { type: 'auto' }, undefined, here), /LÀ/i);
  refused(() => g.act(s, 'a', { type: 'auto' }, undefined, gone), /TON TOUR/i);
  g.act(s, 'b', { type: 'auto' }, undefined, gone);
  assert.deepEqual(s.bid, { pid: 'a', qty: 1, face: 2 });
  assert.equal(s.turn, 'b');
  // plus aucune surenchère possible : l'absent crie DUDO
  s.bid = { pid: 'b', qty: 6, face: 6 };
  s.turn = 'a';
  assert.deepEqual(g.minimalBid(s), { qty: 3, face: 1 }); // aux pacos
  s.bid = { pid: 'b', qty: 6, face: 1 };
  assert.equal(g.minimalBid(s), null);
  const ev = g.act(s, 'c', { type: 'auto' }, undefined, gone);
  assert.ok(ev.some((e) => e.type === 'dudo' && e.pid === 'a'));
});
