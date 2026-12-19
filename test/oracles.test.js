// Tests des règles d'ORACLES : node --test test/oracles.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const oracles = require('../games/oracles');
const WORDS = require('../games/data/oracles-mots');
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

// Partie lancée : a,c = SOLEIL (a oracle), b,d = LUNE (b oracle)
function started(seed = 42) {
  const s = oracles.create(seats('a', 'b', 'c', 'd'), {}, seeded(seed));
  oracles.act(s, 'c', { type: 'go' });
  return s;
}
const idx = (s, color) => s.key.map((k, i) => (k === color && !s.revealed[i] ? i : -1)).filter((i) => i >= 0);
const guesser = (s) => (s.turn === 'sun' ? 'c' : 'd');
const oracleOf = (s) => s.oracles[s.turn];
// une révélation = deux clics
function flip(s, pid, i) {
  oracles.act(s, pid, { type: 'point', i });
  return oracles.act(s, pid, { type: 'point', i });
}

test('oracles : liste de mots originale, assez longue, sans doublon', () => {
  assert.ok(WORDS.length >= 400);
  assert.equal(new Set(WORDS.map(oracles.wfold)).size, WORDS.length);
  for (const w of WORDS) assert.ok(oracles.wfold(w).length >= 3 && !/\s/.test(w), w);
});

test('oracles : grille 9/8/7/1 et guildes en alternance', () => {
  const s = oracles.create(seats('a', 'b', 'c', 'd', 'e'), {}, seeded());
  assert.equal(s.words.length, 25);
  assert.equal(new Set(s.words).size, 25);
  const count = (c) => s.key.filter((k) => k === c).length;
  assert.equal(count(s.start), 9);
  assert.equal(count(s.start === 'sun' ? 'moon' : 'sun'), 8);
  assert.equal(count('neutral'), 7);
  assert.equal(count('curse'), 1);
  assert.deepEqual(s.players.map((p) => p.team), ['sun', 'moon', 'sun', 'moon', 'sun']);
  assert.equal(s.oracles.sun, 'a');
  assert.equal(s.oracles.moon, 'b');
  assert.equal(s.phase, 'teams');
});

test('oracles : changer de guilde, se proclamer oracle, conditions de départ', () => {
  const s = oracles.create(seats('a', 'b', 'c', 'd'), {}, seeded());
  // a quitte le SOLEIL : c en devient l'oracle ; il n'y a plus qu'un mage au SOLEIL
  oracles.act(s, 'a', { type: 'team', team: 'moon' });
  assert.equal(s.oracles.sun, 'c');
  assert.equal(s.oracles.moon, 'b');
  refused(() => oracles.act(s, 'a', { type: 'go' }), /AU MOINS 2/i);
  oracles.act(s, 'd', { type: 'team', team: 'sun' });
  oracles.act(s, 'd', { type: 'oracle' });
  assert.equal(s.oracles.sun, 'd');
  refused(() => oracles.act(s, 'd', { type: 'oracle' }), /DÉJÀ/i);
  oracles.act(s, 'a', { type: 'go' });
  assert.equal(s.phase, 'clue');
  refused(() => oracles.act(s, 'a', { type: 'team', team: 'sun' }), /DÉJÀ FORMÉES/i);
});

test('oracles : la clé n’est visible que des oracles (et de tous en fin de partie)', () => {
  const s = started();
  const secret = (v) => JSON.stringify(v).includes('"curse"');
  // pendant la formation des guildes, personne ne voit rien
  const t = oracles.create(seats('a', 'b', 'c', 'd'), {}, seeded());
  for (const p of ['a', 'b', 'c', 'd', 'zz']) assert.ok(!secret(oracles.view(t, p)) && oracles.view(t, p).key === null);
  assert.ok(oracles.view(s, 'a').key && secret(oracles.view(s, 'a')));
  assert.ok(oracles.view(s, 'b').key);
  for (const p of ['c', 'd', 'spectateur']) {
    const v = oracles.view(s, p);
    assert.equal(v.key, null);
    assert.ok(!secret(v), 'le mot maudit fuit chez ' + p);
    assert.ok(!JSON.stringify(v).includes('"neutral"'));
  }
  // un mot révélé montre sa couleur à tous, les autres restent cachés
  oracles.act(s, oracleOf(s), { type: 'clue', word: 'TRUC', count: 1 });
  const i = idx(s, s.turn)[0];
  flip(s, guesser(s), i);
  const v = oracles.view(s, 'c');
  assert.equal(v.revealed[i].color, s.key[i]);
  assert.equal(v.revealed.filter(Boolean).length, 1);
});

test('oracles : indice refusé s’il touche un mot de la grille', () => {
  const s = started();
  s.words[0] = 'CHÂTEAU';
  s.words[1] = 'ŒUF';
  const o = oracleOf(s);
  const g = guesser(s);
  refused(() => oracles.act(s, g, { type: 'clue', word: 'MER', count: 1 }), /ORACLE/i);
  refused(() => oracles.act(s, o, { type: 'clue', word: 'chateau', count: 1 }), /GRILLE/i);
  refused(() => oracles.act(s, o, { type: 'clue', word: 'CHÂTEAUX', count: 1 }), /PROCHE/i);
  refused(() => oracles.act(s, o, { type: 'clue', word: 'OEUFS', count: 1 }), /PROCHE/i);
  refused(() => oracles.act(s, o, { type: 'clue', word: 'DEUX MOTS', count: 1 }), /UN SEUL MOT/i);
  refused(() => oracles.act(s, o, { type: 'clue', word: '', count: 1 }), /INDICE/i);
  refused(() => oracles.act(s, o, { type: 'clue', word: 'MER', count: 12 }), /NOMBRE/i);
  refused(() => oracles.act(s, s.oracles[s.turn === 'sun' ? 'moon' : 'sun'], { type: 'clue', word: 'MER', count: 1 }), /TOUR/i);
  // un mot déjà révélé redevient utilisable
  s.revealed[0] = { pid: g, team: s.turn };
  oracles.act(s, o, { type: 'clue', word: 'château', count: 2 });
  assert.equal(s.phase, 'guess');
  assert.deepEqual(s.clue, { word: 'CHÂTEAU', count: 2, max: 3, guesses: 0 });
  assert.deepEqual(s.log, [{ team: s.turn, word: 'CHÂTEAU', count: 2, found: 0 }]);
});

test('oracles : pointer puis révéler, seuls les mages de la guilde active', () => {
  const s = started();
  const team = s.turn;
  oracles.act(s, oracleOf(s), { type: 'clue', word: 'TRUC', count: 2 });
  const [i, j] = idx(s, team);
  const enemyGuesser = team === 'sun' ? 'd' : 'c';
  refused(() => oracles.act(s, enemyGuesser, { type: 'point', i }), /TOUR/i);
  refused(() => oracles.act(s, oracleOf(s), { type: 'point', i }), /ORACLE/i);
  refused(() => oracles.act(s, guesser(s), { type: 'pass' }), /AU MOINS UN/i);
  oracles.act(s, guesser(s), { type: 'point', i });
  assert.deepEqual(oracles.view(s, enemyGuesser).pointed, { i, pid: guesser(s) });
  assert.equal(s.revealed[i], null);
  // pointer un autre mot déplace le pointeur
  oracles.act(s, guesser(s), { type: 'point', i: j });
  assert.equal(s.pointed.i, j);
  oracles.act(s, guesser(s), { type: 'point', i: j });
  assert.ok(s.revealed[j]);
  refused(() => oracles.act(s, guesser(s), { type: 'point', i: j }), /DÉJÀ/i);
  assert.equal(s.turn, team);
  assert.equal(s.log[0].found, 1);
  // on peut passer après un mot
  oracles.act(s, guesser(s), { type: 'pass' });
  assert.equal(s.turn, team === 'sun' ? 'moon' : 'sun');
  assert.equal(s.phase, 'clue');
});

test('oracles : nombre + 1 essais au plus, puis la main passe', () => {
  const s = started();
  const team = s.turn;
  oracles.act(s, oracleOf(s), { type: 'clue', word: 'TRUC', count: 1 });
  const [i, j] = idx(s, team);
  flip(s, guesser(s), i);
  assert.equal(s.turn, team);
  const ev = flip(s, guesser(s), j);
  assert.ok(ev.some((e) => e.type === 'endTurn' && e.why === 'max'));
  assert.notEqual(s.turn, team);
});

test('oracles : 0 ou ∞ = essais illimités', () => {
  const s = started();
  const team = s.turn;
  oracles.act(s, oracleOf(s), { type: 'clue', word: 'TRUC', count: 'inf' });
  assert.equal(s.clue.max, null);
  for (const i of idx(s, team).slice(0, 5)) flip(s, guesser(s), i);
  assert.equal(s.turn, team);
  assert.equal(s.phase, 'guess');
});

test('oracles : mot neutre ou adverse = fin du tour, la rune adverse compte pour l’adversaire', () => {
  const s = started();
  const team = s.turn;
  const foe = team === 'sun' ? 'moon' : 'sun';
  oracles.act(s, oracleOf(s), { type: 'clue', word: 'TRUC', count: 3 });
  const before = oracles.view(s, 'c').left[foe];
  const ev = flip(s, guesser(s), idx(s, foe)[0]);
  assert.ok(ev.some((e) => e.type === 'endTurn' && e.why === 'enemy'));
  assert.equal(oracles.view(s, 'c').left[foe], before - 1);
  assert.equal(s.turn, foe);
  oracles.act(s, oracleOf(s), { type: 'clue', word: 'MACHIN', count: 3 });
  const ev2 = flip(s, guesser(s), idx(s, 'neutral')[0]);
  assert.ok(ev2.some((e) => e.type === 'endTurn' && e.why === 'neutral'));
  assert.equal(s.turn, team);
});

test('oracles : le mot maudit fait perdre la guilde active', () => {
  const s = started();
  const team = s.turn;
  const foe = team === 'sun' ? 'moon' : 'sun';
  oracles.act(s, oracleOf(s), { type: 'clue', word: 'TRUC', count: 1 });
  const ev = flip(s, guesser(s), idx(s, 'curse')[0]);
  assert.equal(s.phase, 'over');
  assert.equal(s.winTeam, foe);
  assert.equal(s.reason, 'curse');
  const over = ev.find((e) => e.type === 'over');
  assert.deepEqual(over.winners.sort(), s.players.filter((p) => p.team === foe).map((p) => p.id).sort());
  assert.ok(oracles.isOver(s));
  assert.ok(oracles.view(s, 'c').key, 'toute la clé est montrée en fin de partie');
  refused(() => oracles.act(s, 'a', { type: 'pass' }), /TERMINÉE/i);
});

test('oracles : révéler la dernière rune adverse fait gagner l’adversaire', () => {
  const s = started();
  const team = s.turn;
  const foe = team === 'sun' ? 'moon' : 'sun';
  // il ne reste qu'une rune adverse
  for (const i of idx(s, foe).slice(1)) s.revealed[i] = { pid: 'x', team: foe };
  oracles.act(s, oracleOf(s), { type: 'clue', word: 'TRUC', count: 1 });
  flip(s, guesser(s), idx(s, foe)[0]);
  assert.equal(s.phase, 'over');
  assert.equal(s.winTeam, foe);
  assert.equal(s.reason, 'runes');
});

test('oracles : toutes ses runes révélées = victoire', () => {
  const s = started();
  const team = s.turn;
  for (const i of idx(s, team).slice(1)) s.revealed[i] = { pid: 'x', team };
  oracles.act(s, oracleOf(s), { type: 'clue', word: 'TRUC', count: 1 });
  const ev = flip(s, guesser(s), idx(s, team)[0]);
  assert.equal(s.winTeam, team);
  assert.deepEqual(ev.find((e) => e.type === 'over').winners.sort(), team === 'sun' ? ['a', 'c'] : ['b', 'd']);
});

test('oracles : un oracle absent est remplacé par un mage connecté', () => {
  const s = oracles.create(seats('a', 'b', 'c', 'd', 'e', 'f'), {}, seeded());
  oracles.act(s, 'a', { type: 'go' });
  const team = s.turn;
  const o = s.oracles[team];
  const env = (offline) => ({ online: (id) => !offline.includes(id) });
  refused(() => oracles.act(s, 'b', { type: 'replace', team }, undefined, env([])), /CONNECTÉ/i);
  const mates = s.players.filter((p) => p.team === team && p.id !== o).map((p) => p.id);
  oracles.act(s, 'b', { type: 'replace', team }, undefined, env([o, mates[0]]));
  assert.equal(s.oracles[team], mates[1]);
  assert.ok(oracles.view(s, mates[1]).key);
});

test('oracles : si tous les mages actifs sont absents, n’importe qui peut passer', () => {
  const s = started();
  const team = s.turn;
  oracles.act(s, oracleOf(s), { type: 'clue', word: 'TRUC', count: 1 });
  const g = guesser(s);
  const foe = team === 'sun' ? 'd' : 'c';
  refused(() => oracles.act(s, foe, { type: 'pass' }, undefined, { online: () => true }), /TOUR/i);
  oracles.act(s, foe, { type: 'pass' }, undefined, { online: (id) => id !== g });
  assert.notEqual(s.turn, team);
});

test('oracles : remplacer l’oracle absent fait voir la clé, et on ne devine plus ensuite', () => {
  const s = started();
  s.turn = 'sun';
  const away = { online: (id) => id !== 'a' };
  // a (oracle SOLEIL) est absent : c le remplace et voit la clé
  oracles.act(s, 'c', { type: 'replace', team: 'sun' }, undefined, away);
  assert.equal(s.oracles.sun, 'c');
  assert.ok(oracles.view(s, 'c').key);
  // a revient, c s'absente : a reprend la place (il avait déjà vu la clé)
  oracles.act(s, 'a', { type: 'replace', team: 'sun' }, undefined, { online: (id) => id !== 'c' });
  assert.equal(s.oracles.sun, 'a');
  oracles.act(s, 'a', { type: 'clue', word: 'ZZTOP', count: 1 });
  // c a vu la clé : il ne peut plus pointer, et la vue le signale
  refused(() => oracles.act(s, 'c', { type: 'point', i: idx(s, 'sun')[0] }), /VU LA CLÉ/i);
  assert.equal(oracles.view(s, 'c').players.find((p) => p.id === 'c').seer, true);
  // plus aucun mage capable de deviner chez SOLEIL : n'importe qui peut passer la main
  oracles.act(s, 'b', { type: 'pass' });
  assert.equal(s.turn, 'moon');
});

test('oracles : journal borné, objets piégés refusés proprement', () => {
  const s = started();
  for (let i = 0; i < 60; i++) {
    const team = s.turn;
    oracles.act(s, s.oracles[team], { type: 'clue', word: 'ZZTOP', count: 1 });
    oracles.act(s, team === 'sun' ? 'c' : 'd', { type: 'pass' }, undefined, { online: () => false });
  }
  assert.ok(s.log.length <= 40);
  assert.equal(oracles.view(s, 'a').clues, 60);
  refused(() => oracles.act(s, s.oracles[s.turn], { type: 'clue', word: { toString: 1 }, count: 1 }));
  refused(() => oracles.act(s, s.oracles[s.turn], { type: 'clue', word: 'ZZTOP', count: { valueOf: 1, toString: 1 } }));
});
