// Présentation d'Oracles : déduite de la seule vue du serveur, sur les règles en vidéo et des parties au hasard
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const game = require('../games/oracles');
const WORDS = require('../games/data/oracles-mots');
const { build } = require('../games/demos');
const load = () => import(pathToFileURL(path.join(__dirname, '..', 'public', 'games', 'oracles', 'present.js')).href);
const seeded = (seed) => { let a = seed; return (n) => { a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff; return (a >> 8) % n; }; };
const name = (x) => x; const bad = /undefined|null|NaN|\[object/; const seats = (n) => 'abcdefghij'.slice(0, n).split('').map((id) => ({ id, name: id }));
function check(v, me, P, more = {}) {
  const m = P.present(v, { me, name, ...more }); assert.ok(m.status.length > 5 && !bad.test(m.status + m.title), m.status); if (m.clue) assert.ok(!bad.test(m.clue.word + m.clue.count + m.clue.text));
  const t = P.tablets(v); assert.equal(t.length, v.words ? 25 : 0); if (m.grid) for (const g of m.grid) { assert.equal(g.key, v.key && !v.revealed[g.i] ? v.key[g.i] : null, 'la clé ne sort que pour l’oracle'); assert.equal(g.open, v.revealed[g.i]?.color ?? null); assert.equal(t[g.i].key, g.key); }
  if (v.phase === 'over') assert.ok(!bad.test(P.ending(v))); return m;
}
const tries = (s, me, a, env) => { try { game.act(structuredClone(s), me, a, seeded(9), env); return true; } catch { return false; } };

test('oracles, présentation : tous les plans des règles en vidéo', async () => {
  const P = await load(); let n = 0;
  for (const ch of build('oracles').chapters) for (const sh of ch.shots) if (sh.view) { check(sh.view, sh.me, P); n++; }
  assert.ok(n > 18);
});
test('oracles, présentation : un indice est jugé comme par le serveur', async () => {
  const P = await load(); let refused = 0; let fine = 0; const rng = seeded(11);
  for (let k = 0; k < 40; k++) {
    const s = game.create(seats(4), {}, seeded(k + 1)); game.act(s, 'a', { type: 'go' }); s.revealed[rng(25)] = { pid: 'a', team: 'sun' }; const v = game.view(s, s.oracles[s.turn]);
    const list = [...s.words, ...s.words.map((w) => `${w}S`), ...s.words.map((w) => w.slice(0, 3)), ...WORDS.slice(k * 8, k * 8 + 40), 'œuf', 'deux mots', 'a', '!!', 'l’île', 'été', 'X', 'peut-être', 'ÉTÉ', '42'];
    for (const w of list) { const mine = P.clueProblem(v, w); assert.equal(mine === null, game.clueProblem(s, w.trim().toLocaleUpperCase('fr-FR')) === null, w); if (mine === null) fine++; else { refused++; assert.ok(!bad.test(mine)); } }
  }
  assert.ok(refused > 500 && fine > 200);
});
test('oracles, présentation : commandes acceptées par le serveur, parties entières', async () => {
  const P = await load(); const reasons = new Set();
  for (let seed = 1; seed <= 24; seed++) {
    const rng = seeded(seed * 7919); const list = seats(4 + (seed % 7)); const s = game.create(list, {}, rng);
    for (let guard = 0; !game.isOver(s) && guard < 900; guard++) {
      let acted = false;
      for (const { id: me } of [...list, { id: 'spectateur' }]) {
        if (game.isOver(s)) break; const v = game.view(s, me); const m = check(v, me, P); if (me === 'spectateur') { assert.ok(!m.yours && !m.pass && !m.lobby?.can && !m.replace.length && !m.seer && !m.grid?.some((t) => t.can)); continue; } if (acted) continue; let a = null;
        if (m.lobby) { for (const g of m.lobby.guilds) { if (g.join) assert.ok(tries(s, me, { type: 'team', team: g.team })); assert.equal(g.rise, g.list.some((p) => p.id === me) && tries(s, me, { type: 'oracle' })); } assert.equal(m.lobby.ready, tries(s, me, { type: 'go' })); a = m.lobby.ready ? { type: 'go' } : null; } else if (m.form) { let w; do w = WORDS[rng(WORDS.length)]; while (P.clueProblem(v, w) !== null); a = { type: 'clue', word: w, count: [0, 1, 2, 3, P.INF][rng(5)] }; } else {
          for (const t of m.grid ?? []) assert.equal(t.can, tries(s, me, { type: 'point', i: t.i })); assert.equal(!!m.pass, tries(s, me, { type: 'pass' })); if (m.guess) { const free = m.grid.filter((t) => t.can && (seed % 3 ? s.key[t.i] !== 'curse' : true)); a = m.pass && rng(5) === 0 ? { type: 'pass' } : { type: 'point', i: v.pointed ? v.pointed.i : free[rng(free.length)].i }; }
        }
        if (a) { game.act(s, me, a, rng); acted = true; }
      }
      assert.ok(acted, 'quelqu’un a toujours une commande');
    }
    assert.ok(game.isOver(s)); reasons.add(s.reason); for (const p of list) check(game.view(s, p.id), p.id, P);
  }
  assert.ok(reasons.has('runes') && reasons.has('curse'));
});
test('oracles, présentation : oracle ou mages absents', async () => {
  const P = await load(); const s = game.create(seats(4), {}, seeded(5)); game.act(s, 'a', { type: 'go' }); const team = s.turn; const oracle = s.oracles[team]; const foe = s.players.find((p) => p.team !== team).id; const online = (x) => x !== oracle;
  assert.deepEqual(check(game.view(s, foe), foe, P, { online }).replace, [team]); assert.ok(tries(s, foe, { type: 'replace', team }, { online })); assert.deepEqual(check(game.view(s, foe), foe, P).replace, []);
  game.act(s, oracle, { type: 'clue', word: 'ZIGZAG', count: 1 }); const gone = (x) => s.players.find((p) => p.id === x).team !== team || x === oracle; assert.match(check(game.view(s, foe), foe, P, { online: gone }).pass, /absents/); assert.ok(tries(s, foe, { type: 'pass' }, { online: gone }));
});
