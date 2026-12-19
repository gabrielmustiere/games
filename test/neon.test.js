// Tests des règles de NÉON : node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const neon = require('../games/neon');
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

// Partie prête à cocher, avec des dés imposés
function game(ids, dice, roller = 0) {
  const s = neon.create(seats(...ids), {}, seeded());
  s.roller = roller;
  s.phase = 'mark';
  s.rolls = 1;
  s.dice = { w1: 3, w2: 4, rose: 1, jaune: 2, vert: 5, bleu: 6, ...dice };
  for (const r of neon.ROWS) if (s.closed[r]) s.dice[r] = null;
  return s;
}
const idx = (row, v) => neon.indexOf(row, v);

test('néon : création, le lanceur lance, puis tout le monde coche', () => {
  const s = neon.create(seats('a', 'b'), {}, seeded());
  assert.equal(s.phase, 'roll');
  const roller = s.players[s.roller].id;
  const other = roller === 'a' ? 'b' : 'a';
  refused(() => neon.act(s, other, { type: 'roll' }), /LANCER/i);
  refused(() => neon.act(s, roller, { type: 'done' }), /LANCE/i);
  const ev = neon.act(s, roller, { type: 'roll' }, seeded(7));
  assert.equal(ev[0].type, 'roll');
  assert.equal(s.phase, 'mark');
  for (const k of ['w1', 'w2', 'rose', 'jaune', 'vert', 'bleu']) assert.ok(s.dice[k] >= 1 && s.dice[k] <= 6);
});

test('néon : somme blanche pour tous, combinaison réservée au lanceur', () => {
  const s = game(['a', 'b'], { w1: 3, w2: 4, rose: 2 });
  refused(() => neon.act(s, 'b', { type: 'done', color: { row: 'rose', w: 0 } }), /LANCEUR/i);
  neon.act(s, 'b', { type: 'done', white: 'vert' });
  assert.equal(s.players[1].done, true);
  refused(() => neon.act(s, 'b', { type: 'done' }), /DÉJÀ/i);
  // a : blanc 7 en rose, puis 4 (w2) + 2 (rose) = 6... à gauche de 7 en rose : refusé
  refused(() => neon.act(s, 'a', { type: 'done', white: 'rose', color: { row: 'rose', w: 1 } }), /IMPOSSIBLE/i);
  // 3 (w1) + 2 = 5 en jaune : ok
  const ev = neon.act(s, 'a', { type: 'done', white: 'rose', color: { row: 'jaune', w: 0 } });
  const r = ev.find((e) => e.type === 'resolve');
  assert.ok(r);
  assert.deepEqual(s.players[0].marks.rose, [idx('rose', 7)]);
  assert.deepEqual(s.players[0].marks.jaune, [idx('jaune', 5)]);
  assert.deepEqual(s.players[1].marks.vert, [idx('vert', 7)]);
  assert.equal(s.players[0].penalties, 0);
  // au suivant de lancer
  assert.equal(s.phase, 'roll');
  assert.equal(s.roller, 1);
});

test('néon : de gauche à droite seulement', () => {
  const s = game(['a'], { w1: 2, w2: 2 }); // somme 4
  s.players[0].marks.rose = [idx('rose', 6)];
  refused(() => neon.act(s, 'a', { type: 'done', white: 'rose' }), /IMPOSSIBLE/i);
  // en vert (12 → 2), 4 est à droite de 9 : ok
  s.players[0].marks.vert = [idx('vert', 9)];
  neon.act(s, 'a', { type: 'done', white: 'vert' });
  assert.deepEqual(s.players[0].marks.vert, [idx('vert', 9), idx('vert', 4)]);
  assert.ok(!neon.canMark(s, s.players[0], 'vert', 9));
  assert.ok(neon.canMark(s, s.players[0], 'vert', 3));
});

test('néon : la combinaison va après la somme blanche dans le même tube', () => {
  const s = game(['a'], { w1: 1, w2: 2, bleu: 6 }); // blanc 3, combos 7 et 8
  // en bleu (12 → 2) : 3 puis 7 serait revenir en arrière
  refused(() => neon.act(s, 'a', { type: 'done', white: 'bleu', color: { row: 'bleu', w: 0 } }), /IMPOSSIBLE/i);
  // combinaison seule : ok, pas de pénalité
  neon.act(s, 'a', { type: 'done', color: { row: 'bleu', w: 1 } });
  assert.deepEqual(s.players[0].marks.bleu, [idx('bleu', 8)]);
  assert.equal(s.players[0].penalties, 0);
});

test('néon : le lanceur qui n’allume rien prend une pénalité, pas les autres', () => {
  const s = game(['a', 'b']);
  neon.act(s, 'b', { type: 'done' });
  const ev = neon.act(s, 'a', { type: 'done' });
  const r = ev.find((e) => e.type === 'resolve');
  assert.equal(r.marks.find((m) => m.pid === 'a').penalty, true);
  assert.equal(s.players[0].penalties, 1);
  assert.equal(s.players[1].penalties, 0);
  assert.equal(neon.scoreOf(s.players[0]).total, -5);
});

test('néon : fermer un tube demande 5 cases, donne le cadenas et retire le dé', () => {
  const s = game(['a', 'b'], { w1: 6, w2: 6 }); // 12
  const a = s.players[0];
  const b = s.players[1];
  a.marks.rose = [0, 1, 2, 3].map((i) => i); // 4 cases : pas assez
  b.marks.rose = [0, 1, 2, 3, 4];
  assert.ok(!neon.canMark(s, a, 'rose', 12));
  refused(() => neon.act(s, 'a', { type: 'done', white: 'rose' }), /IMPOSSIBLE/i);
  // a : 6 (w1) + rose 6 ? rose = 1 → 7 ; il prend 12 en jaune ? il n'a rien en jaune : impossible aussi
  refused(() => neon.act(s, 'a', { type: 'done', white: 'jaune' }), /IMPOSSIBLE/i);
  // mais 4 cases + la somme blanche dans ce tube permettent la combinaison finale
  const s2 = game(['a'], { w1: 5, w2: 6, rose: 6 }); // blanc 11, combo 12 avec w2
  s2.players[0].marks.rose = [0, 1, 2, 3];
  neon.act(s2, 'a', { type: 'done', white: 'rose', color: { row: 'rose', w: 1 } });
  assert.equal(s2.players[0].locks.rose, true);
  assert.equal(s2.closed.rose, true);
  assert.equal(neon.scoreOf(s2.players[0]).rows.rose, 28); // 6 cases + cadenas = 7

  // b ferme le rose ; a coche ailleurs
  neon.act(s, 'a', { type: 'done', white: 'vert' });
  neon.act(s, 'b', { type: 'done', white: 'rose' });
  assert.equal(s.closed.rose, true);
  assert.equal(b.locks.rose, true);
  assert.equal(neon.scoreOf(b).rows.rose, 28);
  // tube fermé : plus de dé rose, plus de case rose
  neon.act(s, s.players[s.roller].id, { type: 'roll' }, seeded(3));
  assert.equal(s.dice.rose, null);
  assert.ok(s.dice.jaune >= 1);
  assert.ok(!neon.canMark(s, a, 'rose', 9));
  refused(() => neon.act(s, 'a', { type: 'done', white: 'rose' }), /FERMÉ/i);
  refused(() => neon.act(s, 'b', { type: 'done', color: { row: 'rose', w: 0 } }), /RETIRÉ/i);
});

test('néon : deux joueurs peuvent fermer le même tube sur le même lancer', () => {
  const s = game(['a', 'b'], { w1: 6, w2: 6 });
  for (const p of s.players) p.marks.jaune = [0, 2, 4, 6, 8];
  neon.act(s, 'a', { type: 'done', white: 'jaune' });
  neon.act(s, 'b', { type: 'done', white: 'jaune' });
  assert.equal(s.players[0].locks.jaune, true);
  assert.equal(s.players[1].locks.jaune, true);
  assert.equal(s.closed.jaune, true);
  assert.equal(s.phase, 'roll');
});

test('néon : fin à 2 tubes fermés, le plus gros total gagne', () => {
  const s = game(['a', 'b'], { w1: 1, w2: 1 }); // 2 : dernière case de vert et bleu
  s.closed.rose = true;
  s.dice.rose = null;
  s.players[0].marks.vert = [0, 1, 2, 3, 4, 5];
  s.players[1].marks.rose = [0, 1];
  const ev = neon.act(s, 'a', { type: 'done', white: 'vert' }) ;
  assert.equal(ev.length, 1);
  const ev2 = neon.act(s, 'b', { type: 'done' });
  const over = ev2.find((e) => e.type === 'over');
  assert.ok(over);
  assert.equal(s.phase, 'over');
  assert.deepEqual(over.winners, ['a']);
  assert.equal(neon.scoreOf(s.players[0]).total, 36); // 7 cases + cadenas = 8
  refused(() => neon.act(s, 'a', { type: 'roll' }), /TERMINÉE/i);
});

test('néon : fin à 4 pénalités', () => {
  const s = game(['a']);
  s.players[0].penalties = 3;
  s.players[0].marks.rose = [0];
  const ev = neon.act(s, 'a', { type: 'done' });
  assert.ok(ev.some((e) => e.type === 'over'));
  assert.equal(neon.scoreOf(s.players[0]).total, 1 - 20);
});

test('néon : score triangulaire', () => {
  const p = { marks: { rose: [0, 1, 2], jaune: [], vert: [0], bleu: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }, locks: { rose: false, jaune: false, vert: false, bleu: true }, penalties: 2 };
  const sc = neon.scoreOf(p);
  assert.deepEqual(sc.rows, { rose: 6, jaune: 0, vert: 1, bleu: 78 });
  assert.equal(sc.total, 85 - 10);
});

test('néon : un absent ne bloque pas la partie', () => {
  const s = neon.create(seats('a', 'b', 'c'), {}, seeded());
  s.roller = 1;
  const env = { online: (id) => id !== 'b' };
  // b est absent : a peut lancer à sa place
  refused(() => neon.act(s, 'a', { type: 'roll' }, seeded()), /LANCER/i);
  neon.act(s, 'a', { type: 'roll' }, seeded(), env);
  assert.equal(s.phase, 'mark');
  refused(() => neon.act(s, 'a', { type: 'afk' }, seeded()), /ABSENT/i);
  neon.act(s, 'a', { type: 'done' }, seeded(), env);
  neon.act(s, 'c', { type: 'done' }, seeded(), env);
  const ev = neon.act(s, 'a', { type: 'afk' }, seeded(), env);
  const r = ev.find((e) => e.type === 'resolve');
  assert.ok(r);
  // le lanceur absent n'a rien allumé : pénalité quand même (pas d'esquive en se déconnectant)
  assert.equal(s.players[1].penalties, 1);
  assert.equal(r.marks.find((m) => m.pid === 'b').penalty, true);
  assert.equal(s.roller, 2);
});

test('néon : la vue cache les choix des autres avant la résolution', () => {
  const s = game(['a', 'b']);
  neon.act(s, 'b', { type: 'done', white: 'rose' });
  const va = neon.view(s, 'a');
  const vb = neon.view(s, 'b');
  assert.equal(va.players[1].choice, null);
  assert.equal(va.players[1].done, true);
  assert.deepEqual(vb.players[1].choice.white, { row: 'rose', value: 7 });
  // spectateur
  const vx = neon.view(s, 'zz');
  assert.equal(vx.players.length, 2);
  assert.equal(vx.whiteSum, 7);
});
