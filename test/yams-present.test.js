// Présentation du Yams : déduite de la seule vue du serveur, sur les règles en vidéo et des parties au hasard
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const game = require('../games/yams');
const { build } = require('../games/demos');
const load = () => import(pathToFileURL(path.join(__dirname, '..', 'public', 'games', 'yams', 'present.js')).href);
const seeded = (seed) => { let a = seed; return (n) => { a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff; return (a >> 8) % n; }; };
const name = (x) => x;

test('yams, présentation : les cases portent toutes un nom', async () => {
  const P = await load(); assert.deepEqual(Object.keys(P.CATS), game.CATS);
});
test('yams, présentation : tant que les dés roulent, rien ne trahit le résultat', async () => {
  const P = await load(); let n = 0;
  for (const ch of build('yams').chapters) for (const sh of ch.shots) if (sh.view) {
    const v = sh.view; const m = P.present(v, { me: sh.me, name, rolling: true });
    if (m.dice) { m.dice.forEach((d, i) => assert.equal(d.value, v.kept[i] ? v.dice[i] : 0)); n++; }
    assert.equal(m.preview, null); assert.ok(!m.pick && !m.canRoll && !m.canKeep);
    for (const p of v.players) for (const k of v.cats) if (p.sheet[k] == null) assert.deepEqual(P.cell(v, m, p, k), {});
  }
  assert.ok(n > 10);
});
test('yams, présentation : parties entières avec les seules commandes proposées', async () => {
  const P = await load();
  for (let seed = 1; seed <= 10; seed++) {
    const rng = seeded(seed * 7919); const ids = ['a', 'b', 'c', 'd'].slice(0, 1 + (seed % 4));
    const s = game.create(ids.map((id) => ({ id, name: id })), {}, rng); let prev = game.view(s); let scores = 0; let rolls = 0; let thrown = 0;
    for (let guard = 0; !game.isOver(s) && guard < 3000; guard++) {
      const v = game.view(s); const me = v.turn; const keep = v.kept.map(() => rng(2) === 1);
      for (const other of [...ids, 'x']) if (other !== me) { const m = P.present(v, { me: other, name }); assert.ok(!m.pick && !m.canRoll && !m.canKeep); }
      const m = P.present(v, { me, name, keep }); let a;
      if (m.canRoll && (!m.pick || rng(2))) { a = { type: 'roll', keep }; rolls++; } else { assert.ok(m.pick, 'une commande est toujours proposée'); const free = v.cats.filter((k) => P.cell(v, m, m.mine, k).pick); a = { type: 'score', cat: free[rng(free.length)] }; }
      const kept = [...s.dice]; game.act(s, me, a, rng); const now = game.view(s);
      const t = P.thrown(prev = v, now); if (a.type === 'roll') { assert.deepEqual(t, [0, 1, 2, 3, 4].filter((i) => !now.kept[i])); thrown++; now.kept.forEach((k, i) => k && assert.equal(now.dice[i], kept[i])); } else assert.equal(t, null);
      const sc = P.scored(prev, now); assert.equal(!!sc, a.type === 'score'); if (sc) { scores++; assert.equal(sc.cat, a.cat); assert.equal(now.players.find((p) => p.id === me).sheet[a.cat], sc.pts); }
    }
    assert.ok(game.isOver(s)); assert.equal(scores, 13 * ids.length); assert.equal(thrown, rolls);
    assert.equal(P.present(game.view(s), { me: 'a', name }).status, 'Partie terminée');
  }
});
