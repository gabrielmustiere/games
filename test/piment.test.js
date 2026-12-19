// Tests de PIMENT : node --test test/piment.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const pm = require('../games/piment');
const { GameError } = require('../games/common');

function seeded(seed = 42) {
  let h = seed >>> 0;
  return (n) => {
    h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0;
    return h % n;
  };
}
const seats = (...ids) => ids.map((id) => ({ id, name: id }));
const IDS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const refused = (fn, re) => assert.throws(fn, (e) => e instanceof GameError && (!re || re.test(e.message)));
const offline = { online: () => false };
const online = { online: () => true };

// Manche en cours de jeu, mains imposées
function setup(hands, { lead, devil = 'S7', scores = {}, opts = {} } = {}) {
  const ids = Object.keys(hands);
  const s = pm.create(seats(...ids), opts, seeded());
  s.players.forEach((p) => {
    p.hand = [...hands[p.id]];
    p.received = [];
    if (scores[p.id] != null) p.score = scores[p.id];
  });
  s.phase = 'play';
  s.devil = devil;
  s.suit = devil[0];
  s.turn = lead ?? ids[0];
  return s;
}

// Fait avancer la partie d'un pas, en jouant pour des absents
function step(s, rng) {
  const by = s.players[0].id;
  if (s.phase === 'pass') return pm.act(s, by, { type: 'auto', target: s.players.find((p) => !p.given).id }, rng, offline);
  if (s.phase === 'roll') return pm.act(s, by, { type: 'auto', target: s.players[s.dealer].id }, rng, offline);
  if (s.phase === 'play') return pm.act(s, by, { type: 'auto', target: s.turn }, rng, offline);
  return pm.act(s, by, { type: 'next' }, rng);
}

test('piment : distribution de 3 à 8 joueurs, les quatre 1 retirés à 7 et 8', () => {
  const perPlayer = { 3: 20, 4: 15, 5: 12, 6: 10, 7: 8, 8: 7 };
  for (let n = 3; n <= 8; n++) {
    const s = pm.create(seats(...IDS.slice(0, n)), {}, seeded(n));
    const all = s.players.flatMap((p) => p.hand);
    assert.deepEqual(s.players.map((p) => p.hand.length), Array(n).fill(perPlayer[n]));
    assert.equal(new Set(all).size, all.length);
    assert.equal(all.length, n >= 7 ? 56 : 60);
    for (const one of ['S1', 'H1', 'D1', 'C1']) assert.equal(all.includes(one), n < 7);
    assert.ok(all.includes('P1') && all.includes('P20'));
    assert.equal(pm.view(s, 'a').passCount, pm.PASS[n]);
    assert.equal(s.phase, 'pass');
  }
});

test('piment : options par défaut et bornées', () => {
  const def = pm.create(seats('a', 'b', 'c'), {}, seeded());
  assert.equal(def.mode, 'manches');
  assert.equal(def.limit, 300);
  assert.equal(def.rounds, 3);
  const pts = pm.create(seats('a', 'b', 'c'), { fin: 1, limite: 5000 }, seeded());
  assert.equal(pts.mode, 'points');
  assert.equal(pts.limit, 1000);
  assert.equal(pm.create(seats('a', 'b', 'c'), { fin: 9, limite: 10 }, seeded()).limit, 100);
  refused(() => pm.create(seats('a', 'b'), {}, seeded()), /JOUEURS/i);
});

test('piment : écart refusé si mauvais nombre, carte absente, doublon ou deuxième fois', () => {
  const s = pm.create(seats('a', 'b', 'c', 'd'), {}, seeded());
  const hand = s.players[0].hand;
  refused(() => pm.act(s, 'a', { type: 'pass', cards: hand.slice(0, 4) }), /EXACTEMENT 5/i);
  refused(() => pm.act(s, 'a', { type: 'pass', cards: [hand[0], hand[0], hand[1], hand[2], hand[3]] }), /EXACTEMENT 5/i);
  refused(() => pm.act(s, 'a', { type: 'pass', cards: [...hand.slice(0, 4), s.players[1].hand[0]] }), /PAS CETTE CARTE/i);
  refused(() => pm.act(s, 'a', { type: 'pass', cards: 'S1' }), /EXACTEMENT 5/i);
  pm.act(s, 'a', { type: 'pass', cards: hand.slice(0, 5) });
  refused(() => pm.act(s, 'a', { type: 'pass', cards: s.players[0].hand.slice(0, 5) }), /DÉJÀ DONNÉ/i);
  refused(() => pm.act(s, 'a', { type: 'roll' }), /PAS LE MOMENT/i);
});

test('piment : écart à l’aveugle vers le siège suivant, sans rien révéler', () => {
  const s = pm.create(seats('a', 'b', 'c'), {}, seeded(3));
  const given = {};
  for (const p of [...s.players]) {
    given[p.id] = p.hand.slice(-5);
    const events = pm.act(s, p.id, { type: 'pass', cards: given[p.id] });
    for (const e of events) assert.ok(!('cards' in e) && !('card' in e), 'aucune carte dans les événements');
    if (p.id === 'a') {
      assert.deepEqual(pm.view(s, 'a').given, given.a);
      assert.equal(pm.view(s, 'b').given, null);
      assert.ok(!pm.view(s, 'b').hand.some((c) => given.a.includes(c)));
      assert.equal(pm.view(s, 'b').players.find((x) => x.id === 'a').passed, true);
      assert.equal(s.phase, 'pass');
    }
  }
  assert.equal(s.phase, 'roll');
  assert.equal(s.turn, s.players[s.dealer].id);
  assert.deepEqual(pm.view(s, 'b').received, given.a);
  assert.deepEqual(pm.view(s, 'c').received, given.b);
  assert.deepEqual(pm.view(s, 'a').received, given.c);
  for (const p of s.players) assert.equal(p.hand.length, 20);
  assert.ok(given.a.every((c) => s.players[1].hand.includes(c)));
  const spectator = pm.view(s, 'zz');
  assert.equal(spectator.hand, null);
  assert.equal(spectator.given, null);
  assert.equal(spectator.received, null);
});

test('piment : seul le donneur lance le dé, le 7 tiré devient le Piment du diable', () => {
  const s = pm.create(seats('a', 'b', 'c'), {}, seeded(5));
  for (const p of s.players) pm.act(s, p.id, { type: 'pass', cards: p.hand.slice(0, 5) });
  const dealer = s.players[s.dealer].id;
  const other = s.players.find((p) => p.id !== dealer).id;
  refused(() => pm.act(s, other, { type: 'roll' }), /DONNEUR/i);
  const [e] = pm.act(s, dealer, { type: 'roll' }, () => 2);
  assert.deepEqual(e, { type: 'roll', pid: dealer, suit: 'D', card: 'D7' });
  const v = pm.view(s, other);
  assert.equal(v.devil, 'D7');
  assert.equal(v.phase, 'play');
  assert.equal(v.turn, dealer);
  assert.ok(pm.view(s, dealer).received.length === 5);
  pm.act(s, dealer, { type: 'play', card: s.players[s.dealer].hand[0] });
  for (const p of s.players) assert.deepEqual(pm.view(s, p.id).received, [], 'cartes reçues oubliées au premier pli');
});

test('piment : il faut fournir (piments compris), la plus forte de la couleur demandée gagne', () => {
  const s = setup({ a: ['H2', 'S5', 'P1'], b: ['H9', 'P20', 'S6'], c: ['S3', 'P2', 'P4'] });
  pm.act(s, 'a', { type: 'play', card: 'H2' });
  refused(() => pm.act(s, 'a', { type: 'play', card: 'S5' }), /TOUR/i);
  refused(() => pm.act(s, 'b', { type: 'play', card: 'P20' }), /FOURNIR : CŒUR/i);
  pm.act(s, 'b', { type: 'play', card: 'H9' });
  assert.deepEqual(pm.view(s, 'c').playable, ['S3', 'P2', 'P4']);
  const events = pm.act(s, 'c', { type: 'play', card: 'P4' });
  assert.deepEqual(events.at(-1), { type: 'trick', pid: 'b', cards: ['H2', 'H9', 'P4'], points: 4, devil: false });
  assert.equal(s.turn, 'b');
  assert.equal(pm.view(s, 'a').trick.length, 3, 'le pli reste visible');
  assert.equal(pm.view(s, 'a').players.find((p) => p.id === 'b').points, 4);

  pm.act(s, 'b', { type: 'play', card: 'P20' });
  assert.equal(pm.view(s, 'a').trick.length, 1, 'nouveau pli');
  assert.equal(pm.view(s, 'c').lead, 'P');
  assert.deepEqual(pm.view(s, 'c').playable, ['P2']);
  refused(() => pm.act(s, 'c', { type: 'play', card: 'S3' }), /FOURNIR : PIMENT/i);
});

test('piment : un piment plus fort joué en défausse ne remporte pas le pli', () => {
  const s = setup({ a: ['S5', 'H2'], b: ['P20', 'H3'], c: ['S3', 'H4'] });
  pm.act(s, 'a', { type: 'play', card: 'S5' });
  pm.act(s, 'b', { type: 'play', card: 'P20' });
  const events = pm.act(s, 'c', { type: 'play', card: 'S3' });
  assert.equal(events.at(-1).pid, 'a');
  assert.equal(events.at(-1).points, 20);
});

test('piment : le Piment du diable vaut 40 et son porteur est connu de tous', () => {
  const s = setup({ a: ['D2', 'S2'], b: ['D7', 'S3'], c: ['D9', 'S4'] }, { devil: 'D7' });
  pm.act(s, 'a', { type: 'play', card: 'D2' });
  pm.act(s, 'b', { type: 'play', card: 'D7' });
  const events = pm.act(s, 'c', { type: 'play', card: 'D9' });
  assert.deepEqual(events.at(-1), { type: 'trick', pid: 'c', cards: ['D2', 'D7', 'D9'], points: 40, devil: true });
  const p = pm.view(s, 'a').players.find((x) => x.id === 'c');
  assert.equal(p.points, 40);
  assert.equal(p.devil, true);
});

test('piment : une manche distribue toujours 250 points', () => {
  for (const n of [3, 4, 7, 8]) {
    const rng = seeded(n * 7);
    const s = pm.create(seats(...IDS.slice(0, n)), { fin: 1, limite: 1000 }, rng);
    while (s.phase !== 'score' && s.phase !== 'over') step(s, rng);
    assert.equal(s.results.reduce((t, r) => t + r.points, 0), 250);
    assert.equal(s.results.filter((r) => r.devil).length, 1);
    for (const r of s.results) assert.deepEqual(Object.keys(r).sort(), ['devil', 'pid', 'points', 'score']);
  }
});

test('piment : en mode MANCHES, autant de manches que de joueurs, chacun donne une fois', () => {
  for (const n of [3, 5]) {
    const rng = seeded(n);
    const s = pm.create(seats(...IDS.slice(0, n)), {}, rng);
    const dealers = [s.dealer];
    let over = null;
    while (s.phase !== 'over') {
      const events = step(s, rng);
      if (events.some((e) => e.type === 'manche')) dealers.push(s.dealer);
      over = events.find((e) => e.type === 'over') || over;
    }
    assert.equal(s.manche, n);
    assert.equal(new Set(dealers).size, n);
    assert.equal(dealers[1], (dealers[0] + 1) % n, 'le donneur passe au siège suivant');
    const best = Math.min(...s.players.map((p) => p.score));
    assert.deepEqual(over.winners, s.players.filter((p) => p.score === best).map((p) => p.id));
    assert.deepEqual(s.winners, over.winners);
    refused(() => step(s, rng), /TERMINÉE/i);
  }
});

test('piment : en mode POINTS, fin en fin de manche seulement, dès la limite atteinte', () => {
  const s = setup(
    { a: ['S5', 'H2'], b: ['P20', 'H3'], c: ['S3', 'H4'] },
    { scores: { a: 95 }, opts: { fin: 1, limite: 100 } }
  );
  pm.act(s, 'a', { type: 'play', card: 'S5' });
  pm.act(s, 'b', { type: 'play', card: 'P20' });
  pm.act(s, 'c', { type: 'play', card: 'S3' });
  assert.equal(s.phase, 'play', 'pas de fin en cours de manche');
  assert.equal(pm.view(s, 'b').players.find((p) => p.id === 'a').score, 95, 'score cumulé inchangé avant la fin de manche');
  pm.act(s, 'a', { type: 'play', card: 'H2' });
  pm.act(s, 'b', { type: 'play', card: 'H3' });
  const events = pm.act(s, 'c', { type: 'play', card: 'H4' });
  assert.deepEqual(events.slice(-2).map((e) => e.type), ['mancheEnd', 'over']);
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.results.find((r) => r.pid === 'a'), { pid: 'a', points: 20, score: 115, devil: false });
  assert.deepEqual(s.winners, ['b', 'c'], 'ex æquo au plus petit total');
});

test('piment : en mode POINTS sous la limite, on passe au récapitulatif puis à la manche suivante', () => {
  const s = setup({ a: ['S5'], b: ['P20'], c: ['S3'] }, { opts: { fin: 1, limite: 300 } });
  pm.act(s, 'a', { type: 'play', card: 'S5' });
  pm.act(s, 'b', { type: 'play', card: 'P20' });
  pm.act(s, 'c', { type: 'play', card: 'S3' });
  assert.equal(s.phase, 'score');
  refused(() => pm.act(s, 'a', { type: 'play', card: 'S5' }), /PAS LE MOMENT/i);
  const dealer = s.dealer;
  const events = pm.act(s, 'c', { type: 'next' });
  assert.equal(events[0].type, 'manche');
  assert.equal(s.manche, 2);
  assert.equal(s.dealer, (dealer + 1) % 3);
  assert.equal(s.phase, 'pass');
  assert.equal(s.results, null);
  assert.deepEqual(s.players.map((p) => p.points), [0, 0, 0]);
  assert.equal(s.players[0].score, 20);
  refused(() => pm.act(s, 'a', { type: 'next' }), /PAS FINIE/i);
});

test('piment : écart prudent d’un absent, les plus dangereuses d’abord', () => {
  assert.deepEqual(pm.autoPass(['S2', 'S7', 'H10', 'D3', 'C9', 'P3', 'P20'], 5), ['P20', 'P3', 'S7', 'H10', 'C9']);
  const s = pm.create(seats('a', 'b', 'c'), {}, seeded());
  const expected = pm.autoPass(s.players[1].hand, 5);
  refused(() => pm.act(s, 'a', { type: 'auto', target: 'b' }, undefined, online), /CONNECTÉ/i);
  refused(() => pm.act(s, 'a', { type: 'auto', target: 'b' }), /CONNECTÉ/i);
  refused(() => pm.act(s, 'a', { type: 'auto', target: 'zz' }, undefined, offline), /INCONNU/i);
  const events = pm.act(s, 'a', { type: 'auto', target: 'b' }, undefined, offline);
  assert.deepEqual(events, [{ type: 'auto', pid: 'b', by: 'a' }, { type: 'pass', pid: 'b' }]);
  assert.deepEqual(pm.view(s, 'b').given, expected);
  refused(() => pm.act(s, 'a', { type: 'auto', target: 'b' }, undefined, offline), /DÉJÀ DONNÉ/i);
});

test('piment : un absent donneur lance le dé, mais pas un autre absent', () => {
  const s = pm.create(seats('a', 'b', 'c'), {}, seeded(9));
  for (const p of s.players) pm.act(s, p.id, { type: 'pass', cards: p.hand.slice(0, 5) });
  const dealer = s.players[s.dealer].id;
  const other = s.players.find((p) => p.id !== dealer).id;
  refused(() => pm.act(s, dealer, { type: 'auto', target: other }, undefined, offline), /PAS À LUI/i);
  const events = pm.act(s, other, { type: 'auto', target: dealer }, () => 0, offline);
  assert.deepEqual(events.map((e) => e.type), ['auto', 'roll']);
  assert.equal(s.devil, 'S7');
});

test('piment : coups prudents d’un absent en entame, pour fournir et en défausse', () => {
  const lead = setup({ a: ['P1', 'S9', 'H4', 'C4'], b: ['S2'], c: ['S3'] });
  assert.equal(pm.autoCard(lead, lead.players[0]), 'H4', 'entame : plus petite hors piments');
  const onlyPiments = setup({ a: ['P9', 'P2'], b: ['S2'], c: ['S3'] });
  assert.equal(pm.autoCard(onlyPiments, onlyPiments.players[0]), 'P2');

  const s = setup({ a: ['H5'], b: ['H9', 'H2', 'S1'], c: ['P3', 'D7', 'P12'], d: ['S8', 'C10', 'P1'] }, { devil: 'D7' });
  pm.act(s, 'a', { type: 'play', card: 'H5' });
  refused(() => pm.act(s, 'a', { type: 'auto', target: 'c' }, undefined, offline), /PAS SON TOUR/i);
  pm.act(s, 'a', { type: 'auto', target: 'b' }, undefined, offline);
  assert.equal(s.trick.at(-1).card, 'H2', 'fournit sa plus petite');
  pm.act(s, 'a', { type: 'auto', target: 'c' }, undefined, offline);
  assert.equal(s.trick.at(-1).card, 'D7', 'se défausse du Piment du diable');
  assert.equal(pm.autoCard(s, s.players[3]), 'P1', 'sinon le plus gros piment');
  s.players[3].hand = ['S8', 'C10'];
  assert.equal(pm.autoCard(s, s.players[3]), 'C10', 'sinon sa carte la plus haute');
});

test('piment : actions inconnues ou hors partie refusées', () => {
  const s = pm.create(seats('a', 'b', 'c'), {}, seeded());
  refused(() => pm.act(s, 'zz', { type: 'pass', cards: [] }), /NE JOUES PAS/i);
  refused(() => pm.act(s, 'a', { type: 'boom' }), /INCONNUE/i);
  refused(() => pm.act(s, 'a', { type: 'play', card: s.players[0].hand[0] }), /PAS LE MOMENT/i);
});

// Simulation : parties complètes au hasard, coups des joueurs et des absents mêlés
const CARD = /^[SHDCP]\d{1,2}$/;
const PRIVATE = new Set(['hand', 'given', 'received', 'playable', 'devil']);

function cardsIn(value, skipTop = false, out = []) {
  if (typeof value === 'string') {
    if (CARD.test(value)) out.push(value);
  } else if (Array.isArray(value)) {
    for (const v of value) cardsIn(v, false, out);
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) if (!(skipTop && PRIVATE.has(k))) cardsIn(v, false, out);
  }
  return out;
}

function checkSecrets(s, events) {
  const secretOf = new Map(s.players.map((p) => [p.id, new Set([...p.hand, ...(p.given || [])])]));
  const secret = new Set([...secretOf.values()].flatMap((x) => [...x]));
  for (const e of events) {
    if (e.type === 'roll') continue; // le Piment du diable est annoncé à tous
    for (const c of cardsIn(e)) assert.ok(!secret.has(c), `événement ${e.type} : ${c} est cachée`);
  }
  for (const pid of [...secretOf.keys(), 'spectateur']) {
    const v = pm.view(s, pid);
    for (const c of cardsIn(v, true)) assert.ok(!secret.has(c), `vue de ${pid} : ${c} est cachée`);
    const mine = secretOf.get(pid) || new Set();
    for (const k of ['hand', 'given', 'received', 'playable']) {
      for (const c of cardsIn(v[k])) {
        assert.ok(mine.has(c) || (k === 'received' && s.players.find((p) => p.id === pid).hand.includes(c)), `vue de ${pid} : ${k} contient ${c}`);
      }
    }
    if (!secretOf.has(pid)) {
      assert.equal(v.hand, null);
      assert.equal(v.given, null);
      assert.equal(v.received, null);
    }
  }
}

function randomStep(s, rng) {
  const ids = s.players.map((p) => p.id);
  const anyone = () => ids[rng(ids.length)];
  const viaAuto = (target) => pm.act(s, anyone(), { type: 'auto', target }, rng, offline);
  if (s.phase === 'pass') {
    const waiting = s.players.filter((p) => !p.given);
    const p = waiting[rng(waiting.length)];
    if (rng(4) === 0) return viaAuto(p.id);
    const hand = [...p.hand];
    const cards = [];
    for (let k = 0; k < pm.view(s, p.id).passCount; k++) cards.push(hand.splice(rng(hand.length), 1)[0]);
    return pm.act(s, p.id, { type: 'pass', cards }, rng, online);
  }
  const dealer = s.players[s.dealer].id;
  if (s.phase === 'roll') return rng(4) === 0 ? viaAuto(dealer) : pm.act(s, dealer, { type: 'roll' }, rng, online);
  if (s.phase === 'play') {
    if (rng(4) === 0) return viaAuto(s.turn);
    const legal = pm.view(s, s.turn).playable;
    return pm.act(s, s.turn, { type: 'play', card: legal[rng(legal.length)] }, rng, online);
  }
  return pm.act(s, anyone(), { type: 'next' }, rng, online);
}

test('piment : simulation de 3 à 8 joueurs, deux modes de fin, sans blocage ni fuite', () => {
  for (let n = 3; n <= 8; n++) {
    for (const fin of [0, 1]) {
      for (let seed = 1; seed <= 5; seed++) {
        const rng = seeded(seed * 101 + n * 7 + fin);
        const s = pm.create(seats(...IDS.slice(0, n)), { fin, limite: 300 }, rng);
        let steps = 0;
        let mancheEnds = 0;
        while (!pm.isOver(s)) {
          assert.ok(++steps < 5000, `partie bloquée (${n} joueurs, graine ${seed})`);
          const events = randomStep(s, rng);
          checkSecrets(s, events);
          if (events.some((e) => e.type === 'mancheEnd')) {
            mancheEnds++;
            assert.equal(s.results.reduce((t, r) => t + r.points, 0), 250, 'une manche distribue 250 points');
            assert.equal(s.results.filter((r) => r.devil).length, 1, 'un seul porteur du Piment du diable');
          }
        }
        assert.equal(mancheEnds, s.manche);
        if (fin === 0) assert.equal(s.manche, n);
        else {
          assert.ok(s.players.some((p) => p.score >= 300));
          assert.ok(s.manche === 1 || s.results.every((r) => r.score - r.points < 300), 'la limite n’était pas atteinte avant');
        }
        const best = Math.min(...s.players.map((p) => p.score));
        assert.deepEqual(s.winners, s.players.filter((p) => p.score === best).map((p) => p.id));
      }
    }
  }
});
