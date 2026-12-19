// Présentation du tarot africain : déduite de la seule vue du serveur, sur tous les plans des règles en vidéo
// et sur des parties jouées au hasard
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const game = require('../games/tarot');
const { build } = require('../games/demos');
const load = () => import(pathToFileURL(path.join(__dirname, '..', 'public', 'games', 'tarot', 'present.js')).href);
const seeded = (seed) => { let a = seed; return (n) => { a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff; return a % n; }; };

function checkLayout(v, me, L) {
  const items = L.layout(v, me);
  assert.equal(new Set(items.map((i) => i.id)).size, items.length, 'un identifiant par objet');
  const faces = items.filter((i) => i.kind === 'face').map((i) => i.card);
  const allowed = new Set([...v.trick.map((t) => t.card), ...v.players.map((p) => p.front).filter((x) => x != null)]);
  for (const f of faces) assert.ok(allowed.has(f), `carte ${f} montrée sans que le serveur l'ait révélée`);
  assert.ok(items.every((i) => i.kind === 'face' || i.card === undefined), 'un dos ne porte aucune valeur');
  for (const p of v.players) assert.equal(items.filter((i) => i.at === 'won' && i.pid === p.id).length + (v.trickDone && v.trickWinner === p.id ? 1 : 0), Math.max(0, p.won), 'plis gagnés');
}

test('tarot, présentation : tous les plans des règles en vidéo', async () => {
  const L = await load(); const demo = build('tarot'); let n = 0;
  for (const ch of demo.chapters) for (const sh of ch.shots) if (sh.view) { const m = L.present(sh.view, { me: sh.me, name: (x) => x }); assert.equal(typeof m.status, 'string'); checkLayout(sh.view, sh.me, L); n++; }
  assert.ok(n > 20);
});

test('tarot, présentation : parties entières jouées avec les seules commandes proposées', async () => {
  const L = await load();
  for (let seed = 1; seed <= 12; seed++) {
    const rng = seeded(seed * 7919); const ids = ['a', 'b', 'c', 'd', 'e'].slice(0, 2 + (seed % 4));
    const s = game.create(ids.map((id) => ({ id, name: id })), { lives: 2, start: 5 }, rng); let guard = 0;
    while (!game.isOver(s) && guard++ < 2000) {
      let acted = false;
      for (const me of [...ids, 'spectateur']) {
        const v = game.view(s, me); const m = L.present(v, { me, name: (x) => x }); checkLayout(v, me, L);
        if (me === 'spectateur') { assert.equal(m.mine, null); assert.ok(!m.controls || !m.controls.next); continue; }
        if (acted) continue;
        const playable = m.hand.filter((c) => c.playable); let a = null;
        if (m.controls?.kind === 'bid') { const ok = m.controls.choices.filter((c) => c.ok); a = { type: 'bid', bid: ok[rng(ok.length)].n }; } else if (m.controls?.kind === 'excuse') a = { type: 'excuse', as: rng(2) * 22 };
        else if (m.controls?.next) a = { type: 'next' };
        else if (playable.length) { const c = playable[rng(playable.length)].n; if (c === 0) assert.equal(L.present(v, { me, name: (x) => x, pending: true }).controls.kind, 'playExcuse'); a = { type: 'play', card: c, as: 22 }; }
        if (a) { game.act(s, me, a, rng); acted = true; }
      }
      assert.ok(acted, 'quelqu’un a toujours une commande');
    }
    assert.ok(game.isOver(s));
  }
});
