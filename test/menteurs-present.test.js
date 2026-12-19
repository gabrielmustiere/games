// Présentation des Dés menteurs : déduite de la seule vue du serveur, sur les règles en vidéo et des parties au hasard
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const game = require('../games/menteurs');
const { build } = require('../games/demos');
const load = () => import(pathToFileURL(path.join(__dirname, '..', 'public', 'games', 'menteurs', 'present.js')).href);
const seeded = (seed) => { let a = seed; return (n) => { a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff; return (a >> 8) % n; }; };
const name = (x) => x;

function check(v, me, P) {
  const m = P.present(v, { me, name }); assert.ok(m.status.length > 5 && !/undefined|null/.test(m.status + (m.verdict ? m.verdict.call + m.verdict.text : '')), m.status);
  if (v.phase === 'bid') for (const p of v.players) assert.equal(p.dice, null, 'les dés des autres restent cachés');
  if (m.verdict) assert.equal(m.verdict.rows.flatMap((r) => r.dice).filter((d) => d.hit).length, v.reveal.count, 'les dés mis en avant sont ceux que le serveur compte');
  return m;
}
test('menteurs, présentation : mêmes règles d’enchère que le serveur', async () => {
  const P = await load(); let n = 0;
  for (const palifico of [false, true]) for (let pq = 0; pq <= 8; pq++) for (let pf = 1; pf <= 6; pf++) for (let q = 1; q <= 17; q++) for (let f = 1; f <= 6; f++) { const prev = pq ? { qty: pq, face: pf } : null; assert.equal(P.bidError(prev, q, f, palifico, 16), game.bidError(prev, q, f, palifico, 16)); n++; }
  assert.ok(n > 5000);
});
test('menteurs, présentation : tous les plans des règles en vidéo', async () => {
  const P = await load(); let n = 0;
  for (const ch of build('menteurs').chapters) for (const sh of ch.shots) if (sh.view) { check(sh.view, sh.me, P); n++; }
  assert.ok(n > 15);
});
test('menteurs, présentation : parties entières avec les seules commandes proposées', async () => {
  const P = await load(); const used = new Set();
  for (let seed = 1; seed <= 14; seed++) {
    const rng = seeded(seed * 7919); const ids = 'abcdefgh'.slice(0, 2 + (seed % 7)).split(''); const s = game.create(ids.map((id) => ({ id, name: id })), { dice: 3 }, rng);
    for (let guard = 0; !game.isOver(s) && guard < 4000; guard++) {
      let acted = false; const go = (me, a) => { game.act(s, me, a, rng); used.add(a.type); acted = true; };
      for (const me of [...ids, 'spectateur']) {
        const v = game.view(s, me); const m = check(v, me, P); if (me === 'spectateur') { assert.ok(!m.compose && !m.dudo && !m.pile && !m.next && !m.late && !m.hand.length); continue; } if (acted) continue;
        if (m.next) go(me, { type: 'next' }); else if (m.pile && rng(12) === 0) go(me, { type: 'pile' }); else if (m.dudo && (rng(4) === 0 || m.compose.error)) go(me, { type: 'dudo' });
        else if (m.compose) { const f = m.compose.faces.filter((x) => x.min != null); const d = f.length && rng(2) ? f[rng(f.length)] : null; const bid = d ? { qty: d.min, face: d.face } : { qty: m.compose.qty, face: m.compose.face }; assert.equal(P.present(v, { me, name, draft: bid }).compose.error, null); go(me, { type: 'bid', ...bid }); }
      }
      assert.ok(acted, 'quelqu’un a toujours une commande');
    }
    assert.ok(game.isOver(s));
  }
  assert.deepEqual([...used].sort(), ['bid', 'dudo', 'next', 'pile']);
});
test('menteurs, présentation : chances et joueur absent', async () => {
  const P = await load(); const v = { total: 2, hand: [3], palifico: false, bid: null };
  assert.equal(P.chance(v, { qty: 1, face: 3 }), 100); assert.equal(P.chance(v, { qty: 2, face: 3 }), 33); assert.equal(P.chance(v, { qty: 3, face: 3 }), 0); assert.equal(P.chance({ ...v, palifico: true }, { qty: 2, face: 3 }), 17);
  const s = game.create(['a', 'b', 'c'].map((id) => ({ id, name: id })), {}, seeded(5)); const other = ['a', 'b', 'c'].find((x) => x !== s.turn); assert.equal(P.present(game.view(s, other), { me: other, name, online: (x) => x !== s.turn }).late, s.turn);
});
