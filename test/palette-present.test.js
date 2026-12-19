// Présentation de Palette : déduite de la seule vue du serveur, sur les règles en vidéo et des parties au hasard
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const game = require('../games/palette');
const { build } = require('../games/demos');
const load = () => import(pathToFileURL(path.join(__dirname, '..', 'public', 'games', 'palette', 'present.js')).href);
const seeded = (seed) => { let a = seed; return (n) => { a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff; return (a >> 8) % n; }; };
const name = (x) => x; const seats = (n) => 'abcd'.slice(0, n).split('').map((id) => ({ id, name: id })); const copy = (x) => JSON.parse(JSON.stringify(x));
const check = (v, me, P, more = {}) => { const m = P.present(v, { me, name, ...more }); assert.ok(m.status.length > 5 && !/undefined|null|NaN/.test(m.status), m.status); return m; };

test('palette, présentation : tous les plans des règles en vidéo', async () => {
  const P = await load(); let n = 0;
  for (const ch of build('palette').chapters) for (const sh of ch.shots) if (sh.view) { check(sh.view, sh.me, P); n++; }
  assert.ok(n > 20);
});
test('palette, présentation : mêmes lignes permises que le serveur, points et malus exacts, parties entières', async () => {
  const P = await load(); let refused = 0; let painted = 0; let drops = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const rng = seeded(seed * 7919); const list = seats(2 + (seed % 3)); const s = game.create(list, {}, rng);
    for (let guard = 0; !game.isOver(s) && guard < 3000; guard++) {
      const v = copy(game.view(s)); const watch = check(v, 'spectateur', P); assert.ok(!watch.myTurn && !watch.next && !watch.late && !watch.lines.length);
      if (v.phase === 'score') { const m = check(v, 'a', P); assert.ok(m.next && m.recap.length === list.length); game.act(s, 'a', { type: 'next' }, rng); assert.equal(P.taken(v, copy(game.view(s))), null); continue; }
      const me = v.turn; for (const p of list) if (p.id !== me) assert.ok(!check(v, p.id, P, { sel: { source: 'center', color: 0 } }).pick);
      const all = [...v.pots.map((x, i) => [i, x]), ['center', v.center]].filter(([, x]) => x.length); const [source, from] = all[rng(all.length)]; const sel = { source, color: from[rng(from.length)] }; const m = check(v, me, P, { sel });
      assert.deepEqual(m.pick, sel); const rows = m.lines.filter((l) => l.target).map((l) => l.row);
      for (const l of m.lines) if (!l.target) { assert.ok(l.why); assert.throws(() => game.act(s, me, { type: 'take', ...sel, line: l.row }, rng)); refused++; }
      assert.equal(m.stuck, !rows.length); const line = rows.length && rng(9) ? rows[rng(rows.length)] : -1; const look = line < 0 ? { floor: m.floorAll, placed: 0 } : m.lines[line].look; const lines = copy(m.mine.lines); if (line >= 0) lines[line] = { color: sel.color, n: lines[line].n + look.placed };
      const due = v.players.map((p) => ({ points: P.roundPoints(p.id === me ? lines : p.lines, p.wall).filter((x) => x != null), floor: P.malus(0, p.floor.length) + (p.id === me ? look.floor : 0) }));
      const take = game.act(s, me, { type: 'take', ...sel, line }, rng).find((e) => e.type === 'take'); const now = copy(game.view(s)); if (look.floor) drops++;
      assert.equal(take.penalty, look.floor, 'malus annoncé'); assert.equal(take.placed, look.placed);
      const t = P.taken(v, now); assert.deepEqual([t.pid, t.source, t.color, t.n], [me, sel.source, sel.color, take.taken]);
      if (now.recap) now.recap.forEach((r, i) => { assert.deepEqual(r.placed.map((x) => x.pts), due[i].points, 'points annoncés'); assert.equal(r.floorPen, due[i].floor); painted += r.placed.length; });
    }
    assert.ok(game.isOver(s)); check(copy(game.view(s)), 'a', P);
  }
  assert.ok(refused > 200 && painted > 200 && drops > 100);
});
test('palette, présentation : joueur absent', async () => {
  const P = await load(); const s = game.create(seats(2), {}, seeded(5)); const v = game.view(s); const other = v.turn === 'a' ? 'b' : 'a';
  assert.equal(check(v, other, P, { online: (x) => x !== v.turn }).late, v.turn); assert.equal(check(v, other, P).late, null); assert.equal(check(v, v.turn, P, { online: () => false }).late, null);
});
