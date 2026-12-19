// Présentation d'Abysses : déduite de la seule vue du serveur, sur les règles en vidéo et des parties au hasard
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const game = require('../games/abysses');
const { build } = require('../games/demos');
const load = () => import(pathToFileURL(path.join(__dirname, '..', 'public', 'games', 'abysses', 'present.js')).href);
const seeded = (seed) => { let a = seed; return (n) => { a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff; return (a >> 8) % n; }; };
const name = (x) => x;

function check(v, me, P) {
  const m = P.present(v, { me, name }); const items = P.layout(v, me);
  assert.equal(new Set(items.map((i) => i.id)).size, items.length, 'un identifiant par objet');
  const open = new Set([...v.trick.map((t) => t.card), ...v.players.filter((p) => p.comm).map((p) => p.comm.card)]);
  for (const i of items) if (i.kind === 'face') assert.ok(open.has(i.card), `carte ${i.card} montrée sans avoir été révélée`); else assert.equal(i.card, undefined, 'un dos ne porte aucune valeur');
  assert.ok(m.status.length > 5 && !/undefined|null/.test(m.status + (m.controls?.text || '')), m.status);
  return m;
}

test('abysses, présentation : tous les plans des règles en vidéo', async () => {
  const P = await load(); let n = 0;
  for (const ch of build('abysses').chapters) for (const sh of ch.shots) if (sh.view) { check(sh.view, sh.me, P); n++; }
  assert.ok(n > 15);
});

test('abysses, présentation : plongées entières avec les seules commandes proposées', async () => {
  const P = await load(); const ends = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    const rng = seeded(seed * 7919); const ids = ['a', 'b', 'c', 'd', 'e'].slice(0, 3 + (seed % 3)); const s = game.create(ids.map((id) => ({ id, name: id })), { goal: 5 }, rng); let dives = 0;
    for (let guard = 0; dives < 6 && guard < 2000 && !game.isOver(s); guard++) {
      let acted = false;
      for (const me of [...ids, 'spectateur']) {
        const v = game.view(s, me); const m = check(v, me, P);
        if (me === 'spectateur') { assert.ok(!m.controls?.next && m.controls?.kind !== 'draft' && !m.canTalk); continue; } if (acted) continue;
        if (m.controls?.kind === 'end') { ends.add(v.result.reason || 'ok'); game.act(s, me, { type: 'next' }, rng); dives++; acted = true; continue; }
        if (m.canTalk && rng(6) === 0) { const t = P.present(v, { me, name, comm: true }); const c = t.hand.filter((h) => h.playable); assert.ok(c.length && t.controls.kind === 'comm'); const pick = c[rng(c.length)]; game.act(s, me, { type: 'comm', card: pick.card, kind: pick.kind }, rng); acted = true; continue; }
        if (m.controls?.kind === 'draft') { game.act(s, me, { type: 'draft', card: m.controls.cards[rng(m.controls.cards.length)].card }, rng); acted = true; continue; }
        const c = m.hand.filter((h) => h.playable); if (c.length) { game.act(s, me, { type: 'play', card: c[rng(c.length)].card }, rng); acted = true; }
      }
      assert.ok(acted, 'quelqu’un a toujours une commande');
    }
  }
  assert.ok(ends.has('wrong') && ends.size >= 2, [...ends].join());
});

test('abysses, présentation : joueur absent, un équipier joue pour lui', async () => {
  const P = await load(); const s = game.create(['a', 'b', 'c'].map((id) => ({ id, name: id })), {}, seeded(3)); const other = ['a', 'b', 'c'].find((x) => x !== s.turn);
  assert.deepEqual(P.present(game.view(s, other), { me: other, name, online: (x) => x !== s.turn }).controls, { kind: 'auto', target: s.turn });
});
