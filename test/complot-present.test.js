// Présentation de Complot : déduite de la seule vue du serveur, sur les règles en vidéo et des parties au hasard
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const game = require('../games/complot');
const { build } = require('../games/demos');
const load = () => import(pathToFileURL(path.join(__dirname, '..', 'public', 'games', 'complot', 'present.js')).href);
const seeded = (seed) => { let a = seed; return (n) => { a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff; return (a >> 8) % n; }; };
const name = (x) => x; const bad = /undefined|null|NaN|\[object/;
function check(v, me, P, more = {}) {
  const m = P.present(v, { me, name, ...more }); assert.ok(m.status.length > 5 && !bad.test(m.status), m.status);
  for (const e of v.log) { const l = P.line(e, { me, name }); assert.ok(l && l.text.length > 5 && !bad.test(l.text), JSON.stringify([e, l])); }
  const items = P.layout(v, me); assert.equal(new Set(items.map((i) => i.id)).size, items.length, 'un identifiant par objet');
  for (const p of v.players) { const b = P.badge(v, p); assert.ok(!b || !bad.test(b.text)); if (p.id === me || v.phase === 'over') continue; for (const i of items.filter((x) => x.at === 'seat' && x.pid === p.id)) assert.ok(i.broken || i.role == null, 'les cartes cachées des autres le restent'); }
  return m;
}
const tries = (s, me, a) => { try { game.act(structuredClone(s), me, a, seeded(9)); return true; } catch { return false; } };

test('complot, présentation : tous les plans des règles en vidéo', async () => {
  const P = await load(); let n = 0;
  for (const ch of build('complot').chapters) for (const sh of ch.shots) if (sh.view) { check(sh.view, sh.me, P); n++; }
  assert.ok(n > 25);
});
test('complot, présentation : seules les actions permises sont proposées, parties entières', async () => {
  const P = await load(); const used = new Set();
  for (let seed = 1; seed <= 20; seed++) {
    const rng = seeded(seed * 7919); const ids = 'abcdef'.slice(0, 2 + (seed % 5)).split(''); const s = game.create(ids.map((id) => ({ id, name: id })), {}, rng);
    for (let guard = 0; !game.isOver(s) && guard < 3000; guard++) {
      let acted = false;
      for (const me of [...ids, 'spectateur']) {
        const v = game.view(s, me); const m = check(v, me, P); if (me === 'spectateur') { assert.ok(!m.yours && !m.actions && !m.react && !m.exchange && !m.lose && !m.late.length); continue; } if (acted) continue;
        let a = null;
        if (m.actions) {
          for (const x of m.actions) { if (!x.target) assert.equal(!x.why, tries(s, me, { type: 'action', action: x.id }), x.id); else for (const t of ids) assert.equal(!x.why && x.targets.includes(t), tries(s, me, { type: 'action', action: x.id, target: t }), `${x.id} ${t}`); if (x.claim) assert.equal(x.have, m.mine.cards.some((k) => !k.revealed && k.role === x.claim)); }
          const free = m.actions.filter((x) => !x.why); const x = free[rng(free.length)]; a = { type: 'action', action: x.id }; if (x.target) { const { aim } = check(v, me, P, { pick: x.id }); assert.equal(aim.id, x.id); a.target = aim.targets[rng(aim.targets.length)]; }
        } else if (m.exchange) { const keep = v.options.map((_, k) => k).slice(-m.exchange.need); assert.ok(!m.exchange.ok && check(v, me, P, { keep }).exchange.ok); a = { type: 'exchange', keep }; } else if (m.lose) a = { type: 'lose', index: m.mine.cards.findIndex((x) => !x.revealed) };
        else if (m.react) { assert.equal(!!m.react.challenge, tries(s, me, { type: 'challenge' })); a = m.react.challenge && rng(5) === 0 ? { type: 'challenge' } : m.react.block && rng(3) === 0 ? { type: 'block', role: m.react.block[rng(m.react.block.length)].role } : { type: 'pass' }; }
        if (a) { used.add(a.action || a.type); game.act(s, me, a, rng); acted = true; }
      }
      assert.ok(acted, 'quelqu’un a toujours une commande');
    }
    assert.ok(game.isOver(s)); for (const me of ids) check(game.view(s, me), me, P);
  }
  for (const x of [...P.ACTS.map((y) => y.id), 'challenge', 'block', 'pass', 'lose', 'exchange']) assert.ok(used.has(x), x);
});
test('complot, présentation : joueurs absents, on peut jouer pour eux', async () => {
  const P = await load(); const s = game.create(['a', 'b', 'c'].map((id) => ({ id, name: id })), {}, seeded(5)); const turn = s.turn; const other = turn === 'a' ? 'b' : 'a'; const online = (x) => x !== turn;
  assert.deepEqual(check(game.view(s, other), other, P, { online }).late, [turn]); assert.deepEqual(check(game.view(s, other), other, P).late, []);
});
