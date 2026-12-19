// Tests des règles de FRÉQUENCE : node --test test/frequence.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fq = require('../games/frequence');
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
const others = (s, pid) => s.players.map((p) => p.id).filter((id) => id !== pid);

test('fréquence : au moins 150 spectres, tous distincts', () => {
  assert.ok(fq.SPECTRES.length >= 150);
  assert.equal(new Set(fq.SPECTRES.map(([a, b]) => a + '|' + b)).size, fq.SPECTRES.length);
  for (const [a, b] of fq.SPECTRES) assert.ok(a && b && a !== b);
});

test('fréquence : barème selon l’écart', () => {
  assert.equal(fq.pointsFor(50, 50), 4);
  assert.equal(fq.pointsFor(53, 50), 4);
  assert.equal(fq.pointsFor(46, 50), 3);
  assert.equal(fq.pointsFor(58, 50), 3);
  assert.equal(fq.pointsFor(37, 50), 2);
  assert.equal(fq.pointsFor(63, 50), 2);
  assert.equal(fq.pointsFor(64, 50), 0);
  assert.equal(fq.pointsFor(0, 100), 0);
});

test('fréquence : la cible n’est visible que par l’émetteur avant la révélation', () => {
  const s = fq.create(seats('a', 'b', 'c'), {}, seeded());
  const e = s.emitter;
  const [g1, g2] = others(s, e);
  assert.equal(fq.view(s, e).target, s.target);
  for (const pid of [g1, g2, 'spectateur']) {
    const v = fq.view(s, pid);
    assert.equal(v.target, null);
    // pas de fuite ailleurs dans la vue
    assert.equal(v.result, null);
    assert.ok(!('target' in (v.history[0] || {})));
  }
  fq.act(s, e, { type: 'clue', clue: 'Un bon café' });
  fq.act(s, g1, { type: 'dial', pos: 30 });
  assert.equal(fq.view(s, g2).target, null);
  assert.equal(fq.view(s, 'spectateur').target, null);
  fq.act(s, g2, { type: 'lock' });
  assert.equal(s.phase, 'reveal');
  for (const pid of [e, g1, g2, 'spectateur']) assert.equal(fq.view(s, pid).target, s.target);
});

test('fréquence : en équipes, l’équipe adverse ne voit pas la cible pendant son pari', () => {
  const s = fq.create(seats('a', 'b', 'c', 'd'), { mode: 1 }, seeded(7));
  s.target = 80;
  const e = s.emitter;
  const v0 = fq.view(s, e);
  const g = v0.guessers[0];
  fq.act(s, e, { type: 'clue', clue: 'piment' });
  fq.act(s, g, { type: 'dial', pos: 20 });
  fq.act(s, g, { type: 'lock' });
  assert.equal(s.phase, 'bet');
  for (const pid of [...fq.view(s, e).bettors, g, 'spectateur']) assert.equal(fq.view(s, pid).target, null);
});

test('fréquence : rôles respectés (indice, réglage, verrouillage)', () => {
  const s = fq.create(seats('a', 'b', 'c'), {}, seeded(3));
  const e = s.emitter;
  const [g1] = others(s, e);
  refused(() => fq.act(s, g1, { type: 'clue', clue: 'x' }), /ÉMETTEUR/i);
  refused(() => fq.act(s, e, { type: 'clue', clue: '   ' }), /INDICE/i);
  refused(() => fq.act(s, g1, { type: 'dial', pos: 10 }), /PAS LE MOMENT/i);
  refused(() => fq.act(s, 'zz', { type: 'lock' }), /NE JOUES PAS/i);
  fq.act(s, e, { type: 'clue', clue: '  la   plage en août, sans crème solaire du tout ' });
  assert.ok(s.clue.length <= 30);
  assert.ok(!/\s{2}/.test(s.clue));
  refused(() => fq.act(s, e, { type: 'dial', pos: 10 }), /BOUTON/i);
  refused(() => fq.act(s, e, { type: 'lock' }), /ÉMETTEUR/i);
  fq.act(s, g1, { type: 'dial', pos: 140 });
  assert.equal(s.dial, 100);
  fq.act(s, g1, { type: 'dial', pos: -5 });
  assert.equal(s.dial, 0);
  assert.equal(s.dialBy, g1);
});

test('fréquence : un seul changement de spectre par manche, par l’émetteur', () => {
  const s = fq.create(seats('a', 'b'), {}, seeded(5));
  const e = s.emitter;
  const before = s.spectrum;
  refused(() => fq.act(s, others(s, e)[0], { type: 'reroll' }), /ÉMETTEUR/i);
  fq.act(s, e, { type: 'reroll' }, seeded(9));
  assert.notEqual(s.spectrum, before);
  refused(() => fq.act(s, e, { type: 'reroll' }), /UN SEUL/i);
  assert.equal(fq.view(s, e).canReroll, false);
});

test('fréquence : coop, score commun, rotation de l’émetteur, victoire à 60 %', () => {
  const s = fq.create(seats('a', 'b', 'c'), { rounds: 4 }, seeded(11));
  const emitters = [];
  for (let r = 0; r < 4; r++) {
    const e = s.emitter;
    emitters.push(e);
    const g = others(s, e)[0];
    fq.act(s, e, { type: 'clue', clue: 'indice ' + r });
    fq.act(s, g, { type: 'dial', pos: s.target }); // pile dessus : 4 pts
    fq.act(s, g, { type: 'lock' });
    if (r < 3) {
      assert.equal(s.phase, 'reveal');
      fq.act(s, g, { type: 'next' });
    }
  }
  assert.equal(new Set(emitters.slice(0, 3)).size, 3);
  assert.equal(emitters[3], emitters[0]);
  assert.equal(s.score, 16);
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.winners.sort(), ['a', 'b', 'c']);
  assert.equal(fq.view(s, 'a').finalRating, 'Studio parfait');
  assert.equal(s.history.length, 4);
  refused(() => fq.act(s, 'a', { type: 'next' }), /TERMINÉE/i);
});

test('fréquence : coop, sous 60 % personne ne gagne', () => {
  const s = fq.create(seats('a', 'b'), { rounds: 4 }, seeded(12));
  for (let r = 0; r < 4; r++) {
    const e = s.emitter;
    const g = others(s, e)[0];
    fq.act(s, e, { type: 'clue', clue: 'x' });
    fq.act(s, g, { type: 'dial', pos: s.target > 50 ? 0 : 100 });
    const ev = fq.act(s, g, { type: 'lock' });
    if (r === 3) assert.deepEqual(ev.find((x) => x.type === 'over').winners, []);
    else fq.act(s, g, { type: 'next' });
  }
  assert.equal(s.score, 0);
  assert.deepEqual(s.winners, []);
});

test('fréquence : équipes, 4 joueurs minimum', () => {
  refused(() => fq.create(seats('a', 'b', 'c'), { mode: 1 }, seeded()), /4 JOUEURS/i);
  const s = fq.create(seats('a', 'b', 'c', 'd'), { mode: 1 }, seeded());
  assert.deepEqual(s.players.map((p) => p.team), [0, 1, 0, 1]);
});

test('fréquence : équipes, alternance, pari gauche/droite et victoire à 10', () => {
  const s = fq.create(seats('a', 'b', 'c', 'd', 'e', 'f'), { mode: 1 }, seeded(21));
  const first = s.activeTeam;
  const e = s.emitter;
  assert.equal(s.players.find((p) => p.id === e).team, first);
  const v = fq.view(s, e);
  assert.ok(!v.guessers.includes(e));
  assert.ok(v.guessers.every((id) => s.players.find((p) => p.id === id).team === first));
  const opp = v.bettors[0];
  fq.act(s, e, { type: 'clue', clue: 'chaud' });
  refused(() => fq.act(s, opp, { type: 'dial', pos: 10 }), /AUTRE ÉQUIPE/i);
  s.target = 70;
  fq.act(s, v.guessers[0], { type: 'dial', pos: 60 }); // écart 10 -> 2 pts
  refused(() => fq.act(s, opp, { type: 'lock' }), /AUTRE ÉQUIPE/i);
  fq.act(s, v.guessers[1], { type: 'lock' });
  assert.equal(s.phase, 'bet');
  refused(() => fq.act(s, v.guessers[0], { type: 'bet', side: 'right' }), /ADVERSE/i);
  fq.act(s, opp, { type: 'bet', side: 'right' });
  assert.equal(s.teams[first].score, 2);
  assert.equal(s.teams[1 - first].score, 1);
  assert.equal(s.result.betOk, true);
  fq.act(s, opp, { type: 'next' });
  assert.equal(s.activeTeam, 1 - first);
  assert.equal(s.players.find((p) => p.id === s.emitter).team, 1 - first);

  // pile dans la zone à 4 : pas de pari
  const e2 = s.emitter;
  const g2 = fq.view(s, e2).guessers[0];
  fq.act(s, e2, { type: 'clue', clue: 'tiède' });
  fq.act(s, g2, { type: 'dial', pos: s.target });
  fq.act(s, g2, { type: 'lock' });
  assert.equal(s.phase, 'reveal');
  assert.equal(s.teams[1 - first].score, 5);

  // l'équipe qui atteint 10 seule gagne ; égalité à 10+ : on continue
  fq.act(s, g2, { type: 'next' });
  s.teams[0].score = 8;
  s.teams[1].score = 8;
  const t = s.activeTeam;
  const e3 = s.emitter;
  const g3 = fq.view(s, e3).guessers[0];
  fq.act(s, e3, { type: 'clue', clue: 'x' });
  s.target = 50;
  fq.act(s, g3, { type: 'dial', pos: 45 }); // 3 pts -> 11
  fq.act(s, g3, { type: 'lock' });
  fq.act(s, fq.view(s, e3).bettors[0], { type: 'bet', side: 'right' }); // juste : 9
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.winners, s.players.filter((p) => p.team === t).map((p) => p.id));

  const s2 = fq.create(seats('a', 'b', 'c', 'd'), { mode: 1 }, seeded(22));
  s2.teams[0].score = 9;
  s2.teams[1].score = 9;
  const e4 = s2.emitter;
  const g4 = fq.view(s2, e4).guessers[0];
  fq.act(s2, e4, { type: 'clue', clue: 'x' });
  s2.target = 50;
  fq.act(s2, g4, { type: 'dial', pos: 40 }); // 2 pts -> 11 ; pari juste -> 10 : pas d'égalité
  fq.act(s2, g4, { type: 'lock' });
  s2.teams[1 - s2.activeTeam].score = 10; // on force 11 contre 10 avant le pari
  fq.act(s2, fq.view(s2, e4).bettors[0], { type: 'bet', side: 'right' }); // juste : 11 partout
  assert.equal(s2.teams[0].score, s2.teams[1].score);
  assert.equal(s2.phase, 'reveal');
});

test('fréquence : un émetteur absent ne bloque pas la partie', () => {
  const s = fq.create(seats('a', 'b', 'c'), {}, seeded(30));
  const e = s.emitter;
  const g = others(s, e)[0];
  const onlineAll = { online: () => true };
  refused(() => fq.act(s, g, { type: 'skip' }, undefined, onlineAll), /ATTENDS/i);
  const env = { online: (id) => id !== e };
  const ev = fq.act(s, g, { type: 'skip' }, seeded(2), env);
  assert.equal(ev[0].type, 'skip');
  assert.notEqual(s.emitter, e);
  assert.equal(s.phase, 'clue');
});

test('fréquence : des régleurs absents ou une équipe adverse absente ne bloquent pas', () => {
  const s = fq.create(seats('a', 'b', 'c', 'd'), { mode: 1 }, seeded(31));
  const e = s.emitter;
  const v = fq.view(s, e);
  fq.act(s, e, { type: 'clue', clue: 'x' });
  s.target = 90;
  s.dial = 10;
  // le seul régleur est parti : l'émetteur peut verrouiller pour lui
  const gone = { online: (id) => !v.guessers.includes(id) && !v.bettors.includes(id) };
  refused(() => fq.act(s, e, { type: 'lock' }, undefined, { online: () => true }), /ÉMETTEUR/i);
  fq.act(s, e, { type: 'lock' }, undefined, gone);
  assert.equal(s.phase, 'bet');
  refused(() => fq.act(s, e, { type: 'skip' }, undefined, { online: () => true }), /ATTENDS/i);
  fq.act(s, e, { type: 'skip' }, undefined, gone);
  assert.equal(s.phase, 'reveal');
  assert.equal(s.result.bet, null);
});
