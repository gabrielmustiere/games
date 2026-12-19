// Présentation du 8 américain : déduite de la seule vue du serveur, sur les règles en vidéo et des parties au hasard
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const game = require('../games/huit');
const { build } = require('../games/demos');
const load = () => import(pathToFileURL(path.join(__dirname, '..', 'public', 'games', 'huit', 'present.js')).href);
const seeded = (seed) => { let a = seed; return (n) => { a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff; return (a >> 8) % n; }; };
const name = (x) => x;

function check(v, me, P) {
  const m = P.present(v, { me, name }); const items = P.layout(v, me, [{ id: 'p0', card: v.top, pid: null }]);
  assert.equal(new Set(items.map((i) => i.id)).size, items.length, 'un identifiant par objet');
  for (const i of items) if (i.kind === 'face') assert.equal(i.card, v.top); else assert.equal(i.card, undefined, 'un dos ne porte aucune valeur');
  assert.ok(m.status.length > 5 && !/undefined|null/.test(m.status), m.status); return m;
}

test('8 américain, présentation : tous les plans des règles en vidéo', async () => {
  const P = await load(); let n = 0;
  for (const ch of build('huit').chapters) for (const sh of ch.shots) if (sh.view) { check(sh.view, sh.me, P); n++; }
  assert.ok(n > 20);
});

test('8 américain, présentation : parties entières avec les seules commandes proposées', async () => {
  const P = await load(); const used = new Set();
  for (let seed = 1; seed <= 10; seed++) {
    const rng = seeded(seed * 7919); const ids = 'abcdefgh'.slice(0, 2 + (seed % 7)).split(''); const s = game.create(ids.map((id) => ({ id, name: id })), { hand: 4, limit: 50 }, rng);
    for (let guard = 0; !game.isOver(s) && guard < 5000; guard++) {
      let acted = false; const go = (me, a) => { game.act(s, me, a, rng); used.add(a.type); acted = true; };
      for (const me of [...ids, 'spectateur']) {
        const v = game.view(s, me); const m = check(v, me, P);
        if (me === 'spectateur') { assert.ok(!m.draw && !m.pass && !m.announce && !m.next && !m.denounce.length); continue; } if (acted) continue;
        if (m.next) go(me, { type: 'next' });
        else if (m.announce && rng(2)) go(me, { type: 'announce' });
        else if (m.denounce.length && rng(3) === 0) go(me, { type: 'denounce', target: m.denounce[0] });
        else { const c = m.hand.filter((h) => h.playable); if (c.length && rng(5)) { const card = c[rng(c.length)].card; if (P.rankOf(card) === '8') assert.equal(P.present(v, { me, name, eight: card }).picking, card); go(me, { type: 'play', card, suit: 'SHDC'[rng(4)] }); } else if (m.draw) go(me, { type: 'draw' }); else if (m.pass) go(me, { type: 'pass' }); }
      }
      assert.ok(acted, 'quelqu’un a toujours une commande');
    }
    assert.ok(game.isOver(s));
  }
  assert.deepEqual([...used].sort(), ['announce', 'denounce', 'draw', 'next', 'pass', 'play']);
});
