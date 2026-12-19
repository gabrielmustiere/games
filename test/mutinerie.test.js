// Tests des règles de MUTINERIE : node --test test/mutinerie.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const mut = require('../games/mutinerie');
const { GameError } = require('../games/common');

function seeded(seed = 42) {
  let h = seed >>> 0;
  return (n) => {
    h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0;
    return h % n;
  };
}
const seats = (n) => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i }));
const refused = (fn, re) => assert.throws(fn, (e) => e instanceof GameError && (!re || re.test(e.message)));

// Rôles imposés : roles = chaîne de L (loyal), M (mutin), V (vigie)
function game(roles, { captain = 0, vigie = roles.includes('V') } = {}) {
  const s = mut.create(seats(roles.length), { vigie: vigie ? 1 : 0 }, seeded());
  s.players.forEach((p, i) => { p.role = { L: 'loyal', M: 'mutin', V: 'vigie' }[roles[i]]; });
  s.captain = captain;
  return s;
}
const ids = (s) => s.players.map((p) => p.id);
const voteAll = (s, yes) => {
  let ev = [];
  for (const p of s.players) ev = mut.act(s, p.id, { type: 'vote', yes: typeof yes === 'function' ? yes(p) : yes });
  return ev;
};
// Propose les n premiers joueurs à partir du capitaine, vote pour, joue les cartes
function expedition(s, crew, cards = {}) {
  mut.act(s, ids(s)[s.captain], { type: 'propose', crew });
  voteAll(s, true);
  let ev = [];
  for (const id of crew) ev = mut.act(s, id, { type: 'play', card: cards[id] || 'ok' });
  return ev;
}

test('mutinerie : répartition des rôles selon le nombre de joueurs', () => {
  for (const [n, m] of [[5, 2], [6, 2], [7, 3], [8, 3], [9, 3], [10, 4]]) {
    const s = mut.create(seats(n), { vigie: 1 }, seeded(n));
    const count = (r) => s.players.filter((p) => p.role === r).length;
    assert.equal(count('mutin'), m, `${n} joueurs`);
    assert.equal(count('vigie'), 1);
    assert.equal(count('loyal'), n - m - 1);
    assert.deepEqual(s.sizes, mut.SIZES[n]);
  }
  const s = mut.create(seats(5), { vigie: 0 }, seeded());
  assert.equal(s.players.filter((p) => p.role === 'vigie').length, 0);
  assert.equal(s.players.filter((p) => p.role === 'loyal').length, 3);
});

test('mutinerie : qui voit quels rôles', () => {
  const s = game('LMVLM');
  const rolesSeen = (pid) => mut.view(s, pid).players.map((p) => p.role);
  // loyal : seulement le sien
  assert.deepEqual(rolesSeen('p0'), ['loyal', null, null, null, null]);
  // mutin : les mutins
  assert.deepEqual(rolesSeen('p1'), [null, 'mutin', null, null, 'mutin']);
  // vigie : les mutins (et elle-même)
  assert.deepEqual(rolesSeen('p2'), [null, 'mutin', 'vigie', null, 'mutin']);
  // spectateur : rien du tout
  const spec = mut.view(s, 'zzz');
  assert.deepEqual(spec.players.map((p) => p.role), [null, null, null, null, null]);
  assert.equal(spec.myRole, null);
  assert.ok(!JSON.stringify(spec).includes(':"mutin"'));
  assert.ok(!JSON.stringify(mut.view(s, 'p0')).includes(':"mutin"'));
  assert.ok(!JSON.stringify(mut.view(s, 'p0')).includes(':"vigie"'));
  assert.equal(mut.view(s, 'p1').canSabotage, true);
  assert.equal(mut.view(s, 'p2').canSabotage, false);
});

test('mutinerie : seul le capitaine propose, avec la bonne taille', () => {
  const s = game('LMLLM', { captain: 2 });
  refused(() => mut.act(s, 'p0', { type: 'propose', crew: ['p0', 'p1'] }), /CAPITAINE/i);
  refused(() => mut.act(s, 'p2', { type: 'propose', crew: ['p0'] }), /2 MARINS/i);
  refused(() => mut.act(s, 'p2', { type: 'propose', crew: ['p0', 'p0'] }), /2 MARINS/i);
  refused(() => mut.act(s, 'p2', { type: 'propose', crew: ['p0', 'x'] }), /INCONNU/i);
  refused(() => mut.act(s, 'p2', { type: 'vote', yes: true }), /PAS DE VOTE/i);
  mut.act(s, 'p2', { type: 'propose', crew: ['p3', 'p2'] });
  assert.equal(s.phase, 'vote');
  assert.deepEqual(s.crew, ['p2', 'p3']);
});

test('mutinerie : votes secrets jusqu’au dernier, majorité stricte', () => {
  const s = game('LMLLLM', { captain: 0 });
  mut.act(s, 'p0', { type: 'propose', crew: ['p0', 'p1'] });
  mut.act(s, 'p0', { type: 'vote', yes: true });
  const seen = mut.view(s, 'p1');
  assert.equal(seen.players[0].voted, true);
  assert.equal(seen.myVote, null);
  assert.ok(!JSON.stringify(seen).includes('"p0":true'));
  // 3 pour / 3 contre à 6 : refusé
  for (const [p, y] of [['p1', true], ['p2', true], ['p3', false], ['p4', false]]) mut.act(s, p, { type: 'vote', yes: y });
  const ev = mut.act(s, 'p5', { type: 'vote', yes: false });
  assert.equal(ev.find((e) => e.type === 'voteResult').approved, false);
  assert.equal(s.refusals, 1);
  assert.equal(s.phase, 'pick');
  assert.equal(s.captain, 1);
  assert.deepEqual(mut.view(s, 'p2').lastVote.votes, { p0: true, p1: true, p2: true, p3: false, p4: false, p5: false });
});

test('mutinerie : 5 refus d’affilée, les mutins gagnent', () => {
  const s = game('LMLLM');
  for (let i = 0; i < 5; i++) {
    mut.act(s, ids(s)[s.captain], { type: 'propose', crew: ['p0', 'p2'] });
    voteAll(s, false);
  }
  assert.equal(s.phase, 'over');
  assert.equal(s.reason, 'refus');
  assert.deepEqual(s.winners, ['p1', 'p4']);
});

test('mutinerie : un vote accepté remet les refus à zéro', () => {
  const s = game('LMLLM');
  for (let i = 0; i < 4; i++) {
    mut.act(s, ids(s)[s.captain], { type: 'propose', crew: ['p0', 'p2'] });
    voteAll(s, false);
  }
  assert.equal(s.refusals, 4);
  expedition(s, ['p0', 'p2']);
  assert.equal(s.refusals, 0);
  assert.equal(s.quest, 1);
});

test('mutinerie : les loyaux ne peuvent pas saboter, cartes anonymes', () => {
  const s = game('LMLLM');
  mut.act(s, 'p0', { type: 'propose', crew: ['p0', 'p1'] });
  voteAll(s, true);
  refused(() => mut.act(s, 'p2', { type: 'play', card: 'ok' }), /ÉQUIPAGE/i);
  refused(() => mut.act(s, 'p0', { type: 'play', card: 'sabo' }), /LOYAL/i);
  mut.act(s, 'p1', { type: 'play', card: 'sabo' });
  refused(() => mut.act(s, 'p1', { type: 'play', card: 'ok' }), /DÉJÀ/i);
  // pendant l'expédition, personne ne voit les cartes des autres
  assert.equal(mut.view(s, 'p0').players[1].played, true);
  assert.ok(!JSON.stringify(mut.view(s, 'p0')).includes('sabo'));
  assert.equal(mut.view(s, 'p1').myCard, 'sabo');
  const ev = mut.act(s, 'p0', { type: 'play', card: 'ok' });
  const m = ev.find((e) => e.type === 'mission');
  assert.equal(m.ok, false);
  assert.equal(m.sabotages, 1);
  assert.ok(!('pid' in m));
  const r = mut.view(s, 'p2').results[0];
  assert.deepEqual([...r.cards].sort(), ['ok', 'sabo']);
  assert.equal(r.sabotages, 1);
});

test('mutinerie : dès 7 joueurs, la 4e expédition demande 2 sabotages', () => {
  assert.equal(mut.needed(6, 3), 1);
  assert.equal(mut.needed(7, 3), 2);
  assert.equal(mut.needed(7, 2), 1);
  const s = game('LMLMLML');
  s.quest = 3;
  s.results = [{ ok: true }, { ok: false }, { ok: true }].map((r) => ({ ...r, sabotages: 0, need: 1, cards: [], crew: [] }));
  assert.deepEqual(mut.view(s, 'p0').double, [1, 1, 1, 2, 1]);
  const ev = expedition(s, ['p0', 'p1', 'p2', 'p4'], { p1: 'sabo' });
  assert.equal(ev.find((e) => e.type === 'mission').ok, true);
  assert.equal(s.phase, 'over');
  assert.equal(s.side, 'loyaux');
});

test('mutinerie : 3 échecs, les mutins gagnent', () => {
  const s = game('LMLLM');
  for (const crew of [['p0', 'p1'], ['p0', 'p1', 'p2'], ['p1', 'p2']]) expedition(s, crew, { p1: 'sabo' });
  assert.equal(s.phase, 'over');
  assert.equal(s.side, 'mutins');
  assert.deepEqual(s.winners, ['p1', 'p4']);
  // à la fin, tous les rôles sont révélés, même aux spectateurs
  assert.deepEqual(mut.view(s, 'zzz').players.map((p) => p.role), ['loyal', 'mutin', 'loyal', 'loyal', 'mutin']);
});

test('mutinerie : 3 réussites sans vigie, les loyaux gagnent', () => {
  const s = game('LMLLM', { vigie: false });
  for (const crew of [['p0', 'p2'], ['p0', 'p2', 'p3'], ['p2', 'p3']]) expedition(s, crew);
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.winners, ['p0', 'p2', 'p3']);
});

test('mutinerie : avec la vigie, les mutins peuvent voler la victoire', () => {
  const win = (target) => {
    const s = game('LMVLM');
    let ev;
    for (const crew of [['p0', 'p2'], ['p0', 'p2', 'p3'], ['p2', 'p3']]) ev = expedition(s, crew);
    assert.ok(ev.some((e) => e.type === 'hunt'));
    assert.equal(s.phase, 'accuse');
    refused(() => mut.act(s, 'p0', { type: 'accuse', target: 'p2' }), /MUTINS/i);
    refused(() => mut.act(s, 'p1', { type: 'accuse', target: 'p4' }), /MUTIN/i);
    mut.act(s, 'p4', { type: 'accuse', target });
    return s;
  };
  const found = win('p2');
  assert.equal(found.side, 'mutins');
  assert.deepEqual(found.winners, ['p1', 'p4']);
  const missed = win('p3');
  assert.equal(missed.side, 'loyaux');
  assert.deepEqual(missed.winners, ['p0', 'p2', 'p3']);
});

test('mutinerie : les absents ne bloquent pas la partie', () => {
  const s = game('LMLLM', { captain: 0 });
  const away = new Set(['p0', 'p3']);
  const env = { online: (id) => !away.has(id) };
  refused(() => mut.act(s, 'p1', { type: 'vote', yes: true }, undefined, env), /PAS DE VOTE/i);
  // capitaine absent : la main passe au suivant présent
  mut.act(s, 'p2', { type: 'afk' }, undefined, env);
  assert.equal(s.captain, 1);
  refused(() => mut.act(s, 'p2', { type: 'afk' }, undefined, env), /CAPITAINE EST LÀ/i);
  mut.act(s, 'p1', { type: 'propose', crew: ['p1', 'p3'] }, undefined, env);
  for (const p of ['p1', 'p2', 'p4']) mut.act(s, p, { type: 'vote', yes: false }, undefined, env);
  // les absents votent POUR par défaut : 2 pour, 3 contre
  mut.act(s, 'p4', { type: 'afk' }, undefined, env);
  assert.equal(s.refusals, 1);
  assert.equal(s.lastVote.votes.p0, true);
  // expédition : l'absent joue RÉUSSITE
  mut.act(s, 'p2', { type: 'propose', crew: ['p2', 'p3'] }, undefined, env);
  voteAll(s, true);
  mut.act(s, 'p2', { type: 'play', card: 'ok' }, undefined, env);
  refused(() => mut.act(s, 'p2', { type: 'afk' }, undefined, { online: () => true }), /ABSENT/i);
  mut.act(s, 'p1', { type: 'afk' }, undefined, env);
  assert.equal(s.results[0].ok, true);
});
