// Tests des règles de SURCHAUFFE : node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const sc = require('../games/surchauffe');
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

// Partie dont la pioche est imposée : next = cartes piochées dans cet ordre
function game(ids, next = [], opts = {}) {
  const s = sc.create(seats(...ids), opts, seeded());
  s.first = 0;
  s.turn = ids[0];
  s.deck = [...next].reverse(); // pop() prend la fin : next[0] sort en premier
  s.discard = [];
  return s;
}
const P = (s, id) => s.players.find((p) => p.id === id);
const total = (s) => s.deck.length + s.discard.length + s.players.reduce((t, p) => t + p.cards.length + (p.shield ? 1 : 0), 0) + s.pending.length;

test('surchauffe : paquet de 94 cartes, valeur n en n exemplaires', () => {
  const d = sc.makeDeck();
  assert.equal(d.length, 79 + 6 + 9);
  assert.equal(d.filter((c) => c === 'E12').length, 12);
  assert.equal(d.filter((c) => c === 'E0').length, 1);
  assert.equal(d.filter((c) => c === 'E1').length, 1);
  const s = sc.create(seats('a', 'b', 'c'), {}, seeded());
  assert.equal(s.deck.length, 94);
  assert.equal(s.goal, 200);
  assert.equal(sc.create(seats('a', 'b'), { goal: 999 }, seeded()).goal, 300);
});

test('surchauffe : chacun son tour, pas de STOP sans énergie', () => {
  const s = game(['a', 'b'], ['E5', 'E7', 'E3']);
  refused(() => sc.act(s, 'b', { type: 'draw' }), /TOUR/i);
  refused(() => sc.act(s, 'a', { type: 'stop' }), /ÉNERGIE/i);
  sc.act(s, 'a', { type: 'draw' });
  assert.deepEqual(P(s, 'a').cards, ['E5']);
  assert.equal(s.turn, 'b');
  sc.act(s, 'b', { type: 'draw' });
  sc.act(s, 'a', { type: 'stop' });
  assert.equal(P(s, 'a').status, 'stopped');
  assert.equal(s.turn, 'b');
  // a est sorti : b rejoue tout seul
  sc.act(s, 'b', { type: 'draw' });
  assert.equal(s.turn, 'b');
});

test('surchauffe : un doublon fait surchauffer, 0 point', () => {
  const s = game(['a', 'b'], ['E5', 'E2', 'E5', 'E9']);
  sc.act(s, 'a', { type: 'draw' });
  sc.act(s, 'b', { type: 'draw' });
  const ev = sc.act(s, 'a', { type: 'draw' });
  assert.ok(ev.some((e) => e.type === 'bust' && e.pid === 'a'));
  assert.equal(P(s, 'a').status, 'busted');
  assert.equal(s.turn, 'b');
  sc.act(s, 'b', { type: 'stop' });
  assert.equal(s.phase, 'score');
  const r = Object.fromEntries(s.results.map((x) => [x.pid, x]));
  assert.equal(r.a.points, 0);
  assert.equal(r.a.status, 'busted');
  assert.equal(r.b.points, 2);
  assert.equal(total(s), 4);
});

test('surchauffe : le bouclier absorbe le doublon et part avec lui', () => {
  const s = game(['a', 'b'], ['SHIELD', 'E1', 'E4', 'E1', 'E4']);
  sc.act(s, 'a', { type: 'draw' });
  assert.equal(P(s, 'a').shield, true);
  sc.act(s, 'b', { type: 'draw' });
  sc.act(s, 'a', { type: 'draw' });
  sc.act(s, 'b', { type: 'draw' }); // b : 1 puis 1 -> surchauffe
  assert.equal(P(s, 'b').status, 'busted');
  const ev = sc.act(s, 'a', { type: 'draw' }); // a : 4 puis 4 -> bouclier
  assert.ok(ev.some((e) => e.type === 'shield'));
  assert.equal(P(s, 'a').status, 'active');
  assert.equal(P(s, 'a').shield, false);
  assert.deepEqual(P(s, 'a').cards, ['E4']);
  assert.deepEqual(s.discard, ['E4', 'SHIELD']);
});

test('surchauffe : deuxième bouclier à donner, ou défaussé si personne', () => {
  const s = game(['a', 'b', 'c'], ['SHIELD', 'E3', 'E4', 'SHIELD']);
  sc.act(s, 'a', { type: 'draw' });
  sc.act(s, 'b', { type: 'draw' });
  sc.act(s, 'c', { type: 'draw' });
  // b et c n'ont pas de bouclier : a doit choisir
  sc.act(s, 'a', { type: 'draw' });
  assert.equal(s.phase, 'target');
  assert.deepEqual(sc.view(s, 'b').targets, ['b', 'c']);
  refused(() => sc.act(s, 'a', { type: 'target', target: 'a' }), /CIBLE/i);
  refused(() => sc.act(s, 'b', { type: 'target', target: 'b' }), /TON ACTION/i);
  sc.act(s, 'a', { type: 'target', target: 'c' });
  assert.equal(P(s, 'c').shield, true);
  assert.equal(s.turn, 'b');

  const t = game(['a', 'b'], ['SHIELD', 'SHIELD', 'SHIELD']);
  sc.act(t, 'a', { type: 'draw' });
  sc.act(t, 'b', { type: 'draw' });
  const ev = sc.act(t, 'a', { type: 'draw' }); // b protégé : personne ne peut le prendre
  assert.ok(ev.some((e) => e.type === 'discardShield'));
  assert.equal(t.phase, 'play');
  assert.deepEqual(t.discard, ['SHIELD']);
});

test('surchauffe : GEL fait encaisser la cible', () => {
  const s = game(['a', 'b', 'c'], ['E8', 'E6', 'E2', 'GEL']);
  sc.act(s, 'a', { type: 'draw' });
  sc.act(s, 'b', { type: 'draw' });
  sc.act(s, 'c', { type: 'draw' });
  sc.act(s, 'a', { type: 'draw' });
  assert.equal(s.phase, 'target');
  assert.equal(sc.view(s, 'a').chooser, 'a');
  refused(() => sc.act(s, 'b', { type: 'draw' }), /CIBLE/i);
  sc.act(s, 'a', { type: 'target', target: 'b' });
  assert.equal(P(s, 'b').status, 'stopped');
  assert.equal(s.phase, 'play');
  assert.equal(s.turn, 'c'); // b est sorti, on passe à c
});

test('surchauffe : seul joueur actif, l’action se résout toute seule', () => {
  const s = game(['a', 'b'], ['E8', 'E6', 'GEL']);
  sc.act(s, 'a', { type: 'draw' });
  sc.act(s, 'b', { type: 'draw' });
  sc.act(s, 'a', { type: 'stop' });
  const ev = sc.act(s, 'b', { type: 'draw' });
  assert.ok(ev.some((e) => e.type === 'gel' && e.target === 'b'));
  assert.equal(s.phase, 'score');
});

test('surchauffe : TURBO retourne 3 cartes, les actions attendent la fin', () => {
  const s = game(['a', 'b'], ['E1', 'E2', 'TURBO', 'E3', 'GEL', 'E4']);
  sc.act(s, 'a', { type: 'draw' });
  sc.act(s, 'b', { type: 'draw' });
  sc.act(s, 'a', { type: 'draw' });
  sc.act(s, 'a', { type: 'target', target: 'b' });
  // b retourne E3, GEL (en attente), E4, puis choisit la cible du GEL
  assert.deepEqual(P(s, 'b').cards, ['E2', 'E3', 'E4']);
  assert.equal(s.phase, 'target');
  assert.equal(sc.view(s, 'a').chooser, 'b');
  assert.equal(sc.view(s, 'a').pending, 'GEL');
  sc.act(s, 'b', { type: 'target', target: 'a' });
  assert.equal(P(s, 'a').status, 'stopped');
  assert.equal(s.turn, 'b');
});

test('surchauffe : TURBO s’arrête à la surchauffe, actions en attente perdues', () => {
  const s = game(['a', 'b'], ['E1', 'E2', 'TURBO', 'GEL', 'E2', 'E9']);
  sc.act(s, 'a', { type: 'draw' });
  sc.act(s, 'b', { type: 'draw' });
  sc.act(s, 'a', { type: 'draw' });
  sc.act(s, 'a', { type: 'target', target: 'b' });
  assert.equal(P(s, 'b').status, 'busted');
  assert.equal(s.phase, 'play');
  assert.equal(s.turn, 'a');
  assert.deepEqual(s.deck, ['E9']); // la 3e carte n'est pas retournée
  assert.ok(s.discard.includes('GEL'));
  assert.equal(total(s), 6);
});

test('surchauffe : hyperespace = +15 et la manche s’arrête pour tous', () => {
  const s = game(['a', 'b'], []);
  P(s, 'a').cards = ['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'X2', 'B4'];
  P(s, 'b').cards = ['E9', 'B2'];
  s.deck = ['E8'];
  const ev = sc.act(s, 'a', { type: 'draw' });
  assert.ok(ev.some((e) => e.type === 'hyper' && e.pid === 'a'));
  assert.equal(s.phase, 'score');
  const r = Object.fromEntries(s.results.map((x) => [x.pid, x]));
  // (1+2+3+4+5+6+8) x2 + 4 + 15
  assert.equal(r.a.points, 29 * 2 + 4 + 15);
  assert.equal(r.a.status, 'hyper');
  assert.equal(r.b.points, 11);
  assert.equal(r.b.status, 'banked');
});

test('surchauffe : calcul du score (×2 ne double que les énergies)', () => {
  const p = { cards: ['E7', 'E3', 'X2', 'B6'], status: 'stopped', hyper: false };
  assert.equal(sc.roundScore(p), 26);
  assert.equal(sc.roundScore({ ...p, status: 'busted' }), 0);
});

test('surchauffe : manche suivante, le premier joueur tourne, fin à l’objectif', () => {
  const s = game(['a', 'b'], ['E12', 'E11', 'E10'], { goal: 100 });
  sc.act(s, 'a', { type: 'draw' });
  sc.act(s, 'b', { type: 'draw' });
  sc.act(s, 'a', { type: 'stop' });
  sc.act(s, 'b', { type: 'stop' });
  assert.equal(s.phase, 'score');
  refused(() => sc.act(s, 'a', { type: 'draw' }), /FINIE/i);
  sc.act(s, 'b', { type: 'next' });
  assert.equal(s.round, 2);
  assert.equal(s.turn, 'b');
  assert.equal(P(s, 'a').cards.length, 0);
  assert.equal(s.discard.length, 2);
  // a atteint l'objectif
  P(s, 'a').total = 95;
  s.deck = ['E6', 'E7'];
  sc.act(s, 'b', { type: 'draw' });
  sc.act(s, 'a', { type: 'draw' });
  sc.act(s, 'b', { type: 'stop' });
  const ev = sc.act(s, 'a', { type: 'stop' });
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.winners, ['a']);
  assert.deepEqual(ev.at(-1), { type: 'over', winners: ['a'] });
  assert.ok(sc.isOver(s));
  refused(() => sc.act(s, 'a', { type: 'next' }), /TERMIN/i);
});

test('surchauffe : pioche vide, on remélange la défausse', () => {
  const s = game(['a', 'b'], []);
  s.deck = [];
  s.discard = ['E3'];
  sc.act(s, 'a', { type: 'draw' }, seeded());
  assert.deepEqual(P(s, 'a').cards, ['E3']);
  assert.equal(s.discard.length, 0);
  // plus rien du tout : on encaisse
  const ev = sc.act(s, 'b', { type: 'draw' }, seeded());
  assert.ok(ev.some((e) => e.type === 'stop' && e.empty));
});

test('surchauffe : un absent ne bloque pas la partie', () => {
  const s = game(['a', 'b', 'c'], ['E8', 'E6', 'E2', 'TURBO', 'E1', 'E3', 'E4']);
  const online = (id) => id !== 'b';
  sc.act(s, 'a', { type: 'draw' });
  refused(() => sc.act(s, 'c', { type: 'afk' }, undefined, { online: () => true }), /ATTENDS/i);
  sc.act(s, 'c', { type: 'afk' }, undefined, { online });
  assert.equal(P(s, 'b').status, 'stopped');
  assert.equal(s.turn, 'c');
  sc.act(s, 'c', { type: 'draw' });
  // b est sorti : TURBO de a -> cible par défaut si a est absent
  sc.act(s, 'a', { type: 'draw' }); // E2 pour a
  sc.act(s, 'c', { type: 'draw' }); // TURBO pour c, cibles a et c
  assert.equal(s.phase, 'target');
  sc.act(s, 'a', { type: 'afk' }, undefined, { online: (id) => id !== 'c' });
  assert.deepEqual(P(s, 'a').cards, ['E8', 'E2', 'E1', 'E3', 'E4']);
  assert.equal(s.phase, 'play');
});

test('surchauffe : la vue ne dévoile pas l’ordre de la pioche, risque calculé', () => {
  const s = game(['a', 'b'], ['E5', 'E2', 'E5', 'E5']);
  sc.act(s, 'a', { type: 'draw' });
  const v = sc.view(s, 'b');
  const spect = sc.view(s, 'zzz');
  assert.deepEqual(v, spect);
  assert.equal(v.deckCount, 3);
  assert.ok(!('deck' in v));
  assert.ok(!JSON.stringify(v).includes('"E2"')); // E2 est encore dans la pioche
  const a = v.players.find((p) => p.id === 'a');
  assert.equal(a.risk, 67); // 2 cinq sur 3 cartes
  assert.equal(v.players.find((p) => p.id === 'b').risk, 0);
});

test('surchauffe : partie simulée jusqu’au bout, cartes conservées', () => {
  const rng = seeded(7);
  const s = sc.create(seats('a', 'b', 'c', 'd'), { goal: 100 }, rng);
  let guard = 0;
  while (!sc.isOver(s) && guard++ < 5000) {
    if (s.phase === 'score') { sc.act(s, 'a', { type: 'next' }, rng); continue; }
    if (s.phase === 'target') {
      const v = sc.view(s, 'a');
      sc.act(s, v.chooser, { type: 'target', target: v.targets[rng(v.targets.length)] }, rng);
    } else {
      const p = P(s, s.turn);
      const energy = p.cards.some((c) => c[0] === 'E');
      sc.act(s, s.turn, { type: energy && rng(3) === 0 ? 'stop' : 'draw' }, rng);
    }
    assert.equal(total(s), 94);
  }
  assert.ok(sc.isOver(s));
  assert.ok(s.winners.length >= 1);
  assert.ok(s.players.some((p) => p.total >= 100));
});
