// Présentation de Mutinerie : déduite de la seule vue du serveur, sur les règles en vidéo et des parties au hasard
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const game = require('../games/mutinerie');
const { build } = require('../games/demos');
const load = () => import(pathToFileURL(path.join(__dirname, '..', 'public', 'games', 'mutinerie', 'present.js')).href);
const seeded = (seed) => { let a = seed; return (n) => { a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff; return (a >> 8) % n; }; };
const name = (x) => x; const bad = /undefined|null|NaN|\[object/; const seats = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `p${i}` }));
function check(v, me, P, more = {}) {
  const m = P.present(v, { me, name, ...more }); assert.ok(m.status.length > 5 && !bad.test(m.status), m.status); assert.equal(m.isles.length, 5); if (m.role) assert.ok(!bad.test(m.role.title + m.role.goal));
  for (const p of v.players) { const k = P.marks(v, p, true); assert.ok(!bad.test([k.state, k.vote].join(''))  || (k.state == null || k.vote == null)); if (!P.marks(v, p, false).role !== (v.phase !== 'over')) assert.fail('rôle affiché alors qu’il est caché'); }
  for (const h of P.logbook(v)) assert.equal(h.yes.length + h.no.length, v.n); if (v.phase === 'over') assert.ok(!bad.test(P.ending(v, { me, name }))); return m;
}
const tries = (s, me, a) => { try { game.act(structuredClone(s), me, a, seeded(9)); return true; } catch { return false; } };

test('mutinerie, présentation : tous les plans des règles en vidéo', async () => {
  const P = await load(); let n = 0;
  for (const ch of build('mutinerie').chapters) for (const sh of ch.shots) if (sh.view) { check(sh.view, sh.me, P); n++; }
  assert.ok(n > 18);
});
test('mutinerie, présentation : commandes acceptées par le serveur, rôles gardés secrets, parties entières', async () => {
  const P = await load(); const reasons = new Set();
  for (let seed = 1; seed <= 30; seed++) {
    const rng = seeded(seed * 7919); const list = seats(5 + (seed % 6)); const s = game.create(list, { vigie: seed % 3 ? 1 : 0 }, rng); const truth = new Map(s.players.map((p) => [p.id, p.role])); const stubborn = seed % 5 === 0;
    for (let guard = 0; !game.isOver(s) && guard < 900; guard++) {
      let acted = false;
      for (const { id: me } of [...list, { id: 'spectateur' }]) {
        if (game.isOver(s)) break; // à la fin, tous les rôles sont publics
        const v = game.view(s, me); const m = check(v, me, P); const role = truth.get(me);
        for (const p of v.players) { const k = P.marks(v, p, true).role; if (p.id === me) assert.equal(k, role); else assert.equal(k, role && role !== 'loyal' && truth.get(p.id) === 'mutin' ? 'mutin' : null, 'un rôle ne fuit pas'); }
        if (me === 'spectateur') { assert.ok(!m.yours && !m.pick && !m.accuse && !m.role && !m.late && !m.vote?.can && !m.play); continue; } if (acted) continue; let a = null;
        if (m.pick) { const ids = list.map((p) => p.id); const picked = []; while (picked.length < m.pick.size) { const x = ids[rng(ids.length)]; if (!picked.includes(x)) picked.push(x); } assert.ok(!m.pick.ok); const full = check(v, me, P, { picked }); assert.ok(full.pick.ok); a = { type: 'propose', crew: picked }; } else if (m.vote?.can && m.vote.mine == null) a = { type: 'vote', yes: stubborn ? false : rng(4) > 0 };
        else if (m.play && !m.play.done) { assert.equal(tries(s, me, { type: 'play', card: 'sabo' }), v.canSabotage); a = { type: 'play', card: v.canSabotage && rng(2) ? 'sabo' : 'ok' }; } else if (m.accuse) { for (const p of list) assert.equal(m.accuse.list.some((x) => x.pid === p.id), tries(s, me, { type: 'accuse', target: p.id })); const target = m.accuse.list[rng(m.accuse.list.length)].pid; assert.ok(check(v, me, P, { target }).accuse.ok); a = { type: 'accuse', target }; }
        if (a) { assert.ok(m.yours); game.act(s, me, a, rng); acted = true; }
      }
      assert.ok(acted, 'quelqu’un a toujours une commande');
    }
    assert.ok(game.isOver(s)); reasons.add(s.reason); for (const p of list) check(game.view(s, p.id), p.id, P);
  }
  for (const r of ['refus', 'sabotages', 'vigie', 'expeditions']) assert.ok(reasons.has(r), r);
});
test('mutinerie, présentation : joueurs absents, sans trahir les mutins', async () => {
  const P = await load(); const s = game.create(seats(5), { vigie: 1 }, seeded(5)); const cap = s.players[s.captain].id; const other = s.players[(s.captain + 1) % 5].id; const online = (x) => x !== cap;
  assert.deepEqual(check(game.view(s, other), other, P, { online }).late.list, [cap]); assert.equal(check(game.view(s, other), other, P).late, null);
  const loyal = s.players.find((p) => p.role === 'loyal').id; s.phase = 'accuse'; const gone = s.players.filter((p) => p.id !== loyal).map((p) => p.id); assert.deepEqual(check(game.view(s, loyal), loyal, P, { online: (x) => x === loyal }).late.list, gone);
});
