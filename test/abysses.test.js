// Tests d'ABYSSES : node --test test/abysses.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const ab = require('../games/abysses');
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

// Plongée prête à jouer : mains et missions imposées, draft terminé
function setup(hands, missions, { lead = 'a', depth = 1 } = {}) {
  const s = ab.create(seats(...Object.keys(hands)), {}, seeded());
  s.depth = depth;
  s.players.forEach((p) => { p.hand = [...hands[p.id]]; });
  s.missions = missions.map(([card, owner, token = null]) => ({ card, owner, token, done: false, failed: false, seq: null }));
  s.phase = 'play';
  s.captain = lead;
  s.turn = lead;
  return s;
}

test('abysses : à 3 joueurs, une carte de couleur hors jeu annoncée, 13 cartes chacun, jamais en mission', () => {
  for (let seed = 1; seed < 40; seed++) {
    const s = ab.create(seats('a', 'b', 'c'), { goal: 20 }, seeded(seed));
    s.depth = 12; s.phase = 'end'; s.result = { ok: false };
    ab.act(s, 'a', { type: 'next' }, seeded(seed + 100)); // 5 missions
    const all = s.players.flatMap((p) => p.hand);
    assert.ok(s.outCard && !s.outCard.startsWith('S'));
    assert.equal(ab.view(s, 'zz').outCard, s.outCard);
    assert.equal(all.length, 39);
    assert.equal(new Set([...all, s.outCard]).size, 40);
    assert.deepEqual(s.players.map((p) => p.hand.length), [13, 13, 13]);
    assert.ok(!s.missions.some((m) => m.card === s.outCard));
  }
  const four = ab.create(seats('a', 'b', 'c', 'd'), {}, seeded(2));
  assert.equal(four.outCard, null);
  assert.equal(four.players.flatMap((p) => p.hand).length, 40);
});

test('abysses : le capitaine a le SONAR 4 et choisit en premier', () => {
  const s = ab.create(seats('a', 'b', 'c'), {}, seeded(7));
  assert.ok(s.players.find((p) => p.id === s.captain).hand.includes('S4'));
  assert.equal(s.phase, 'draft');
  assert.equal(s.turn, s.captain);
  assert.equal(s.missions.length, 1);
  assert.ok(s.missions.every((m) => !m.card.startsWith('S')));
});

test('abysses : nombre de missions et jetons selon la profondeur', () => {
  assert.deepEqual(ab.missionPlan(1), { n: 1, tokens: [] });
  assert.deepEqual(ab.missionPlan(3), { n: 2, tokens: [] });
  assert.deepEqual(ab.missionPlan(4), { n: 3, tokens: ['1', '2'] });
  assert.deepEqual(ab.missionPlan(7), { n: 4, tokens: ['1', '2', 'O'] });
  assert.deepEqual(ab.missionPlan(10), { n: 5, tokens: ['1', '2', '3', 'O'] });
});

test('abysses : draft à tour de rôle depuis le capitaine, puis le capitaine entame', () => {
  const s = ab.create(seats('a', 'b', 'c', 'd'), {}, seeded(3));
  s.phase = 'end'; s.result = { ok: true }; s.depth = 1;
  ab.act(s, 'a', { type: 'next' }, seeded(5)); // profondeur 2 : 2 missions
  assert.equal(s.depth, 2);
  assert.equal(s.missions.length, 2);
  const first = s.turn;
  assert.equal(first, s.captain);
  refused(() => ab.act(s, s.draftOrder[1], { type: 'draft', card: s.missions[0].card }), /CHOISIR/i);
  refused(() => ab.act(s, first, { type: 'play', card: s.players.find((p) => p.id === first).hand[0] }), /pas le moment/i);
  ab.act(s, first, { type: 'draft', card: s.missions[0].card });
  refused(() => ab.act(s, s.turn, { type: 'draft', card: s.missions[0].card }), /DÉJÀ PRISE/i);
  const second = s.turn;
  assert.equal(second, s.draftOrder[1]);
  ab.act(s, second, { type: 'draft', card: s.missions[1].card });
  assert.equal(s.phase, 'play');
  assert.equal(s.turn, s.captain);
  assert.equal(s.missions[1].owner, second);
});

test('abysses : obligation de fournir, sinon libre', () => {
  const s = setup({ a: ['R5', 'G2'], b: ['R1', 'B9'], c: ['G7', 'Y3'] }, [['Y9', 'a']]);
  ab.act(s, 'a', { type: 'play', card: 'R5' });
  refused(() => ab.act(s, 'b', { type: 'play', card: 'B9' }), /FOURNIR/i);
  assert.deepEqual(ab.view(s, 'b').playable, ['R1']);
  ab.act(s, 'b', { type: 'play', card: 'R1' });
  assert.deepEqual(ab.view(s, 'c').playable.sort(), ['G7', 'Y3']);
  ab.act(s, 'c', { type: 'play', card: 'G7' });
  assert.equal(s.trickWinner, 'a');
  assert.equal(s.turn, 'a');
});

test('abysses : le sonar coupe, la plus haute couleur demandée sinon', () => {
  assert.equal(ab.trickWinner([{ pid: 'a', card: 'R9' }, { pid: 'b', card: 'S1' }, { pid: 'c', card: 'R2' }]), 'b');
  assert.equal(ab.trickWinner([{ pid: 'a', card: 'R3' }, { pid: 'b', card: 'B9' }, { pid: 'c', card: 'R7' }]), 'c');
  assert.equal(ab.trickWinner([{ pid: 'a', card: 'S2' }, { pid: 'b', card: 'S4' }, { pid: 'c', card: 'R9' }]), 'b');
});

test('abysses : mission remplie -> plongée réussie, profondeur suivante', () => {
  const s = setup({ a: ['R5', 'G2'], b: ['R1', 'B9'], c: ['R7', 'Y3'] }, [['R1', 'c']]);
  ab.act(s, 'a', { type: 'play', card: 'R5' });
  ab.act(s, 'b', { type: 'play', card: 'R1' });
  const ev = ab.act(s, 'c', { type: 'play', card: 'R7' });
  assert.ok(ev.some((e) => e.type === 'mission'));
  assert.ok(ev.some((e) => e.type === 'success'));
  assert.equal(s.phase, 'end');
  ab.act(s, 'b', { type: 'next' }, seeded(11));
  assert.equal(s.depth, 2);
  assert.equal(s.attempt, 1);
  assert.equal(s.phase, 'draft');
});

test('abysses : carte mission prise par le mauvais joueur -> échec, on retente la même profondeur', () => {
  const s = setup({ a: ['R5', 'G2'], b: ['R1', 'B9'], c: ['R7', 'Y3'] }, [['R1', 'a']]);
  ab.act(s, 'a', { type: 'play', card: 'R5' });
  ab.act(s, 'b', { type: 'play', card: 'R1' });
  const ev = ab.act(s, 'c', { type: 'play', card: 'R7' });
  const f = ev.find((e) => e.type === 'fail');
  assert.equal(f.reason, 'wrong');
  assert.equal(f.by, 'c');
  assert.equal(s.phase, 'end');
  const attempt = s.attempt;
  ab.act(s, 'a', { type: 'next' }, seeded(12));
  assert.equal(s.depth, 1);
  assert.equal(s.attempt, attempt + 1);
});

test('abysses : missions ordonnées 1 puis 2, et Ω en dernier', () => {
  // la 2 avant la 1 : échec
  const s = setup({ a: ['R9', 'B9'], b: ['R1', 'B1'], c: ['R2', 'B2'] }, [['B1', 'a', '1'], ['R1', 'a', '2']], { depth: 4 });
  ab.act(s, 'a', { type: 'play', card: 'R9' });
  ab.act(s, 'b', { type: 'play', card: 'R1' });
  const ev = ab.act(s, 'c', { type: 'play', card: 'R2' });
  assert.equal(ev.find((e) => e.type === 'fail').reason, 'order');

  // Ω avant une autre : échec
  const t = setup({ a: ['R9', 'B9'], b: ['R1', 'B1'], c: ['R2', 'B2'] }, [['R1', 'a', 'O'], ['B1', 'a']], { depth: 7 });
  ab.act(t, 'a', { type: 'play', card: 'R9' });
  ab.act(t, 'b', { type: 'play', card: 'R1' });
  assert.equal(ab.act(t, 'c', { type: 'play', card: 'R2' }).find((e) => e.type === 'fail').reason, 'last');

  // dans le bon ordre : réussite
  const u = setup({ a: ['R9', 'B9'], b: ['R1', 'B1'], c: ['R2', 'B2'] }, [['R1', 'a', '1'], ['B1', 'a', 'O']], { depth: 7 });
  for (const [p, c] of [['a', 'R9'], ['b', 'R1'], ['c', 'R2'], ['a', 'B9'], ['b', 'B1'], ['c', 'B2']]) ab.act(u, p, { type: 'play', card: c });
  assert.equal(u.result.ok, true);
});

test('abysses : profondeur visée atteinte -> tout le monde gagne', () => {
  const s = setup({ a: ['R5'], b: ['R1'], c: ['R7'] }, [['R1', 'c']]);
  s.goal = 5; s.depth = 5;
  ab.act(s, 'a', { type: 'play', card: 'R5' });
  ab.act(s, 'b', { type: 'play', card: 'R1' });
  const ev = ab.act(s, 'c', { type: 'play', card: 'R7' });
  assert.ok(ab.isOver(s));
  assert.deepEqual(ev.find((e) => e.type === 'over').winners, ['a', 'b', 'c']);
});

test('abysses : communication véridique, une fois, hors pli en cours', () => {
  const s = setup({ a: ['R2', 'R5', 'R8', 'G4', 'S3'], b: ['R1', 'B9', 'B3'], c: ['R7', 'Y3', 'Y4'] }, [['Y9', 'a']]);
  assert.equal(ab.commKind(s.players[0].hand, 'R8'), 'high');
  assert.equal(ab.commKind(s.players[0].hand, 'R2'), 'low');
  assert.equal(ab.commKind(s.players[0].hand, 'G4'), 'only');
  refused(() => ab.act(s, 'a', { type: 'comm', card: 'R5' }), /NI TA PLUS HAUTE/i);
  refused(() => ab.act(s, 'a', { type: 'comm', card: 'S3' }), /SONAR/i);
  refused(() => ab.act(s, 'a', { type: 'comm', card: 'R8', kind: 'low' }), /FAUSSE/i);
  ab.act(s, 'a', { type: 'comm', card: 'R8', kind: 'high' });
  assert.deepEqual(ab.view(s, 'b').players[0].comm, { card: 'R8', kind: 'high', played: false });
  refused(() => ab.act(s, 'a', { type: 'comm', card: 'G4' }), /DÉJÀ/i);
  // pli en cours : interdit
  ab.act(s, 'a', { type: 'play', card: 'R2' });
  refused(() => ab.act(s, 'c', { type: 'comm', card: 'Y4' }), /FIN DU PLI/i);
  assert.deepEqual(ab.view(s, 'c').commOptions, []);
});

test('abysses : la vue ne révèle jamais la main des autres', () => {
  const s = ab.create(seats('a', 'b', 'c', 'd'), {}, seeded(21));
  const va = ab.view(s, 'a');
  assert.equal(va.hand.length, 10);
  const json = JSON.stringify(va);
  const missionCards = new Set(s.missions.map((m) => m.card));
  for (const p of s.players.filter((x) => x.id !== 'a')) {
    for (const c of p.hand) if (!missionCards.has(c)) assert.ok(!json.includes(`"${c}"`), `fuite de ${c}`);
  }
  const spect = ab.view(s, 'zz');
  assert.equal(spect.hand, null);
  assert.deepEqual(spect.commOptions, []);
});

test('abysses : faire jouer un équipier hors ligne', () => {
  const s = setup({ a: ['R5', 'G2'], b: ['R1', 'R3', 'B9'], c: ['G7', 'Y3'] }, [['Y9', 'a']]);
  ab.act(s, 'a', { type: 'play', card: 'R5' });
  const online = (id) => id !== 'b';
  refused(() => ab.act(s, 'c', { type: 'auto', target: 'b' }, undefined, { online: () => true }), /CONNECTÉ/i);
  refused(() => ab.act(s, 'a', { type: 'auto', target: 'c' }, undefined, { online }), /SON TOUR/i);
  ab.act(s, 'c', { type: 'auto', target: 'b' }, undefined, { online });
  assert.deepEqual(s.trick.map((t) => t.card), ['R5', 'R1']);
  // draft automatique
  const d = ab.create(seats('a', 'b', 'c'), {}, seeded(4));
  ab.act(d, 'a', { type: 'auto', target: d.turn }, undefined, { online: () => false });
  assert.equal(d.phase, 'play');
  assert.equal(d.missions[0].owner, d.captain);
});
