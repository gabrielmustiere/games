// Présentation de Surchauffe : déduite de la seule vue du serveur, sur les règles en vidéo et des parties au hasard
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const game = require('../games/surchauffe');
const { build } = require('../games/demos');
const load = () => import(pathToFileURL(path.join(__dirname, '..', 'public', 'games', 'surchauffe', 'present.js')).href);
const seeded = (seed) => { let a = seed; return (n) => { a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff; return (a >> 8) % n; }; };
const name = (x) => x;

function check(v, me, P) {
  const m = P.present(v, { me, name }); const items = P.layout(v, me);
  assert.equal(new Set(items.map((i) => i.id)).size, items.length, 'un identifiant par objet'); assert.ok(m.status.length > 5 && !/undefined|null/.test(m.status), m.status);
  for (const p of v.players) if (p.id !== me) assert.equal(items.filter((i) => i.pid === p.id).length, P.cardsOf(v, p).length, 'toutes les cartes de chacun sont posées');
  const h = P.heat(v); assert.ok(h >= 0 && h <= 1); for (const c of m.hand) assert.ok(!/undefined|NaN/.test(P.cardName(c))); return m;
}
test('surchauffe, présentation : tous les plans des règles en vidéo', async () => {
  const P = await load(); let n = 0;
  for (const ch of build('surchauffe').chapters) for (const sh of ch.shots) if (sh.view) { check(sh.view, sh.me, P); n++; }
  assert.ok(n > 20);
});
test('surchauffe, présentation : parties entières avec les seules commandes proposées', async () => {
  const P = await load(); const used = new Set();
  for (let seed = 1; seed <= 14; seed++) {
    const rng = seeded(seed * 7919); const ids = 'abcdefgh'.slice(0, 2 + (seed % 7)).split(''); const s = game.create(ids.map((id) => ({ id, name: id })), { goal: 100 }, rng);
    for (let guard = 0; !game.isOver(s) && guard < 4000; guard++) {
      let acted = false;
      for (const me of [...ids, 'spectateur']) {
        const v = game.view(s, me); const m = check(v, me, P); if (me === 'spectateur') { assert.ok(!m.draw && !m.stop && !m.aim && !m.next && !m.late); continue; } if (acted) continue;
        const a = m.next ? { type: 'next' } : m.aim ? { type: 'target', target: m.aim.targets[rng(m.aim.targets.length)] } : m.stop?.ok && rng(3) === 0 ? { type: 'stop' } : m.draw ? { type: 'draw' } : null;
        if (a) { if (a.type === 'stop') assert.equal(m.stop.points, v.players.find((p) => p.id === me).potential); if (a.type === 'target') used.add(m.aim.card); used.add(a.type); game.act(s, me, a, rng); acted = true; }
      }
      assert.ok(acted, 'quelqu’un a toujours une commande');
    }
    assert.ok(game.isOver(s));
  }
  for (const x of ['next', 'target', 'stop', 'draw', 'GEL', 'TURBO']) assert.ok(used.has(x), x);
});
test('surchauffe, présentation : joueur absent, on peut jouer pour lui', async () => {
  const P = await load(); const s = game.create(['a', 'b'].map((id) => ({ id, name: id })), {}, seeded(5)); const other = s.turn === 'a' ? 'b' : 'a';
  assert.equal(P.present(game.view(s, other), { me: other, name, online: (x) => x !== s.turn }).late, s.turn);
});
