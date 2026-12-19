// Tests des règles des jeux : node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const tarot = require('../games/tarot');
const huit = require('../games/huit');
const yams = require('../games/yams');
const { GameError } = require('../games/common');

// Hasard reproductible
function seeded(seed = 42) {
  let h = seed >>> 0;
  return (n) => {
    h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0;
    return h % n;
  };
}
const seats = (...ids) => ids.map((id) => ({ id, name: id }));
const refused = (fn, re) => assert.throws(fn, (e) => e instanceof GameError && (!re || re.test(e.message)));

// ---------------------------------------------------------------------------
// Tarot africain
// ---------------------------------------------------------------------------

test('tarot : 5 cartes chacun, le donneur annonce en dernier', () => {
  const s = tarot.create(seats('a', 'b', 'c', 'd'), {}, seeded());
  assert.equal(s.cards, 5);
  for (const p of s.players) assert.equal(p.hand.length, 5);
  assert.equal(s.order[s.order.length - 1], s.players[s.dealer].id);
  const all = s.players.flatMap((p) => p.hand);
  assert.equal(new Set(all).size, 20);
});

test('tarot : le dernier ne peut pas faire tomber le total juste', () => {
  const s = tarot.create(seats('a', 'b', 'c'), { start: 3 }, seeded());
  const [p1, p2, last] = s.order;
  tarot.act(s, p1, { type: 'bid', bid: 1 });
  tarot.act(s, p2, { type: 'bid', bid: 1 });
  assert.equal(tarot.view(s, last).forbidden, 1);
  refused(() => tarot.act(s, last, { type: 'bid', bid: 1 }), /TOTAL/i);
  tarot.act(s, last, { type: 'bid', bid: 0 });
  assert.equal(s.phase, 'play');
});

test('tarot : pas son tour, pas sa carte', () => {
  const s = tarot.create(seats('a', 'b'), { start: 2 }, seeded());
  const [first, second] = s.order;
  refused(() => tarot.act(s, second, { type: 'bid', bid: 0 }), /TOUR/i);
  tarot.act(s, first, { type: 'bid', bid: 0 });
  tarot.act(s, second, { type: 'bid', bid: 0 });
  const other = s.players.find((p) => p.id === second).hand[0];
  refused(() => tarot.act(s, first, { type: 'play', card: other }), /CARTE/i);
});

test('tarot : la plus forte carte gagne le pli, l’Excuse vaut 0 ou 22', () => {
  const s = tarot.create(seats('a', 'b', 'c'), { start: 2 }, seeded());
  const hands = { a: [0, 5], b: [21, 3], c: [10, 2] };
  for (const p of s.players) p.hand = hands[p.id];
  s.order = ['a', 'b', 'c'];
  s.turn = 'a';
  tarot.act(s, 'a', { type: 'bid', bid: 1 });
  tarot.act(s, 'b', { type: 'bid', bid: 1 });
  tarot.act(s, 'c', { type: 'bid', bid: 1 });
  refused(() => tarot.act(s, 'a', { type: 'play', card: 0 }), /EXCUSE/i);
  tarot.act(s, 'a', { type: 'play', card: 0, as: 22 });
  tarot.act(s, 'b', { type: 'play', card: 21 });
  tarot.act(s, 'c', { type: 'play', card: 10 });
  assert.equal(s.trickWinner, 'a');
  assert.equal(s.turn, 'a');
  // pli 2 : a ouvre
  tarot.act(s, 'a', { type: 'play', card: 5 });
  tarot.act(s, 'b', { type: 'play', card: 3 });
  tarot.act(s, 'c', { type: 'play', card: 2 });
  assert.equal(s.phase, 'score');
  const r = Object.fromEntries(s.results.map((x) => [x.pid, x]));
  assert.equal(r.a.won, 2);
  assert.equal(r.a.loss, 1);
  assert.equal(r.b.loss, 1);
  assert.equal(r.c.loss, 1);
});

test('tarot : manche à 1 carte, on voit les autres mais pas la sienne', () => {
  const s = tarot.create(seats('a', 'b', 'c'), { start: 1 }, seeded());
  assert.equal(s.cards, 1);
  const v = tarot.view(s, 'a');
  assert.equal(v.hand, null);
  assert.equal(v.players.find((p) => p.id === 'a').front, null);
  assert.notEqual(v.players.find((p) => p.id === 'b').front, null);
  // un spectateur (2e onglet anonyme d'un joueur ?) ne voit aucune carte
  assert.ok(tarot.view(s, 'intrus').players.every((p) => p.front === null));
});

test('tarot : manche à 1 carte, l’Excuse est choisie après les annonces', () => {
  const s = tarot.create(seats('a', 'b'), { start: 1 }, seeded());
  s.players[0].hand = [0];
  s.players[1].hand = [15];
  s.order = ['a', 'b'];
  s.turn = 'a';
  tarot.act(s, 'a', { type: 'bid', bid: 1 });
  tarot.act(s, 'b', { type: 'bid', bid: 1 });
  assert.equal(s.phase, 'excuse');
  assert.equal(s.turn, 'a');
  tarot.act(s, 'a', { type: 'excuse', as: 22 });
  assert.equal(s.trickWinner, 'a');
  assert.equal(s.players[1].lives, 4);
});

test('tarot : le nombre de cartes descend puis repart, et on élimine', () => {
  const s = tarot.create(seats('a', 'b'), { start: 2, lives: 1 }, seeded());
  assert.equal(s.cards, 2);
  s.phase = 'score';
  tarot.act(s, 'a', { type: 'next' }, seeded());
  assert.equal(s.cards, 1);
  s.phase = 'score';
  tarot.act(s, 'a', { type: 'next' }, seeded());
  assert.equal(s.cards, 2);
  // a annonce 2, b 1 (0 interdit pour le dernier si a=2) ; on force un écart
  s.players[0].hand = [20, 21];
  s.players[1].hand = [1, 2];
  s.order = ['a', 'b'];
  s.turn = 'a';
  tarot.act(s, 'a', { type: 'bid', bid: 1 });
  tarot.act(s, 'b', { type: 'bid', bid: 0 });
  tarot.act(s, 'a', { type: 'play', card: 20 });
  tarot.act(s, 'b', { type: 'play', card: 1 });
  tarot.act(s, 'a', { type: 'play', card: 21 });
  tarot.act(s, 'b', { type: 'play', card: 2 });
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.winners, ['b']);
});

// ---------------------------------------------------------------------------
// 8 américain
// ---------------------------------------------------------------------------

function huitState(hands, topCard, { turn = 0 } = {}) {
  const s = huit.create(seats(...Object.keys(hands)), {}, seeded());
  s.players.forEach((p) => { p.hand = [...hands[p.id]]; });
  s.discard = [topCard];
  s.suit = huit.suitOf(topCard);
  s.turn = turn;
  s.dir = 1;
  s.penalty = 0;
  s.drawn = null;
  return s;
}

test('8 américain : distribution et carte de départ non spéciale', () => {
  const s = huit.create(seats('a', 'b', 'c'), {}, seeded());
  for (const p of s.players) assert.equal(p.hand.length, 7);
  assert.ok(!['8', '2', 'J', 'A'].includes(huit.rankOf(s.discard[0])));
  assert.equal(s.deck.length, 52 - 21 - 1);
});

test('8 américain : même couleur ou même valeur, sinon refusé', () => {
  const s = huitState({ a: ['5H0', '9S0', 'KC0'], b: ['3D0', '4D0'] }, '5D0');
  refused(() => huit.act(s, 'a', { type: 'play', card: 'KC0' }), /PASSE PAS/i);
  huit.act(s, 'a', { type: 'play', card: '5H0' });
  assert.equal(s.suit, 'H');
  assert.equal(s.turn, 1);
});

test('8 américain : le 8 change la couleur', () => {
  const s = huitState({ a: ['8C0', '9S0'], b: ['3D0'] }, '5H0');
  refused(() => huit.act(s, 'a', { type: 'play', card: '8C0' }), /COULEUR/i);
  huit.act(s, 'a', { type: 'play', card: '8C0', suit: 'S' });
  assert.equal(s.suit, 'S');
});

test('8 américain : les 2 se cumulent, sinon on pioche', () => {
  const s = huitState({ a: ['2H0', '9S0'], b: ['2S0', '4D0'], c: ['7H0', '6C0'] }, '5H0');
  huit.act(s, 'a', { type: 'play', card: '2H0' });
  assert.equal(s.penalty, 2);
  refused(() => huit.act(s, 'b', { type: 'play', card: '4D0' }), /POSE UN 2/i);
  huit.act(s, 'b', { type: 'play', card: '2S0' });
  assert.equal(s.penalty, 4);
  huit.act(s, 'c', { type: 'draw' });
  assert.equal(s.players[2].hand.length, 6);
  assert.equal(s.penalty, 0);
  assert.equal(s.turn, 0);
});

test('8 américain : valet = passe, as = inverse', () => {
  const s = huitState({ a: ['JH0', 'AH0', '3C0'], b: ['4D0', '6D0'], c: ['7S0', '9C0'] }, '5H0');
  huit.act(s, 'a', { type: 'play', card: 'JH0' });
  assert.equal(s.turn, 2);
  s.turn = 0;
  huit.act(s, 'a', { type: 'play', card: 'AH0' });
  assert.equal(s.dir, -1);
  assert.equal(s.turn, 2);
});

test('8 américain : après la pioche on pose la carte ou on passe, jouable ou non (rien ne fuit)', () => {
  const s = huitState({ a: ['9S0'], b: ['3D0'] }, '5H0');
  s.deck = ['KC0', '7H0']; // on pioche par la fin
  huit.act(s, 'a', { type: 'draw' });
  assert.equal(s.drawn, '7H0');
  refused(() => huit.act(s, 'a', { type: 'play', card: '9S0' }), /PIOCHÉE/i);
  huit.act(s, 'a', { type: 'pass' });
  assert.equal(s.turn, 1);
  huit.act(s, 'b', { type: 'draw' });
  assert.equal(s.turn, 1); // KC ne passe pas sur 5H, mais B doit passer lui-même
  assert.equal(huit.view(s, 'a').hasDrawn, true);
  assert.deepEqual(huit.view(s, 'b').playable, []);
  refused(() => huit.act(s, 'b', { type: 'play', card: 'KC0' }));
  huit.act(s, 'b', { type: 'pass' });
  assert.equal(s.turn, 0);
});

test('8 américain : oubli de « CARTE ! » = dénonciation, puis fin de manche', () => {
  const s = huitState({ a: ['9H0', '3C0'], b: ['4D0', '6D0'] }, '5H0');
  huit.act(s, 'a', { type: 'play', card: '9H0' });
  huit.act(s, 'b', { type: 'denounce', target: 'a' });
  assert.equal(s.players[0].hand.length, 3);
  refused(() => huit.act(s, 'b', { type: 'denounce', target: 'a' }), /TROP TARD/i);
  // avec annonce, plus de dénonciation possible
  const t = huitState({ a: ['9H0', '3H0'], b: ['4D0', '8S0'] }, '5H0');
  huit.act(t, 'a', { type: 'announce' });
  huit.act(t, 'a', { type: 'play', card: '9H0' });
  refused(() => huit.act(t, 'b', { type: 'denounce', target: 'a' }));
  huit.act(t, 'b', { type: 'play', card: '8S0', suit: 'H' });
  huit.act(t, 'a', { type: 'play', card: '3H0' });
  assert.equal(t.phase, 'score');
  assert.equal(t.players[1].score, 4);
});

test('8 américain : fin de partie à la limite, le plus petit score gagne', () => {
  const s = huitState({ a: ['9H0'], b: ['8D0', '8S0'] }, '5H0');
  s.limit = 100;
  s.players[1].score = 10;
  s.players[0].announced = true;
  huit.act(s, 'a', { type: 'play', card: '9H0' });
  assert.equal(s.phase, 'over');
  assert.equal(s.players[1].score, 110);
  assert.deepEqual(s.winners, ['a']);
});

test('8 américain : la main des autres reste secrète', () => {
  const s = huit.create(seats('a', 'b'), {}, seeded());
  const v = huit.view(s, 'a');
  assert.equal(v.hand.length, 7);
  assert.ok(!JSON.stringify(v).includes(s.players[1].hand[0] + '"'));
});

// ---------------------------------------------------------------------------
// Yams
// ---------------------------------------------------------------------------

test('yams : combinaisons', () => {
  assert.equal(yams.scoreFor('n3', [3, 3, 1, 3, 6]), 9);
  assert.equal(yams.scoreFor('brelan', [3, 3, 1, 3, 6]), 16);
  assert.equal(yams.scoreFor('carre', [3, 3, 1, 3, 6]), 0);
  assert.equal(yams.scoreFor('full', [2, 2, 5, 5, 5]), 25);
  assert.equal(yams.scoreFor('full', [5, 5, 5, 5, 5]), 0);
  assert.equal(yams.scoreFor('petite', [1, 3, 2, 4, 4]), 30);
  assert.equal(yams.scoreFor('grande', [6, 3, 2, 4, 5]), 40);
  assert.equal(yams.scoreFor('yams', [4, 4, 4, 4, 4]), 50);
  assert.equal(yams.scoreFor('chance', [1, 2, 3, 4, 6]), 16);
});

test('yams : bonus à 63', () => {
  const t = yams.totals({ n1: 3, n2: 6, n3: 9, n4: 12, n5: 15, n6: 18 });
  assert.equal(t.upper, 63);
  assert.equal(t.bonus, 35);
});

test('yams : 3 lancers max, dés gardés, tour suivant', () => {
  const s = yams.create(seats('a', 'b'));
  refused(() => yams.act(s, 'a', { type: 'score', cat: 'chance' }), /lance/i);
  refused(() => yams.act(s, 'b', { type: 'roll' }), /tour/i);
  const rng = seeded(7);
  yams.act(s, 'a', { type: 'roll' }, rng);
  const kept = s.dice[0];
  yams.act(s, 'a', { type: 'roll', keep: [true, false, false, false, false] }, rng);
  assert.equal(s.dice[0], kept);
  yams.act(s, 'a', { type: 'roll' }, rng);
  refused(() => yams.act(s, 'a', { type: 'roll' }), /plus de lancer/i);
  yams.act(s, 'a', { type: 'score', cat: 'chance' });
  refused(() => yams.act(s, 'a', { type: 'roll' }), /tour/i);
  assert.equal(s.turn, 1);
  assert.equal(s.rollsLeft, 3);
});

test('yams : la partie se termine quand toutes les grilles sont pleines', () => {
  const s = yams.create(seats('a'));
  const rng = seeded(3);
  for (const cat of yams.CATS) {
    yams.act(s, 'a', { type: 'roll' }, rng);
    yams.act(s, 'a', { type: 'score', cat });
  }
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.winners, ['a']);
});
