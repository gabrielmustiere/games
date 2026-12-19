// Présentation de Néon : déduite de la seule vue du serveur, sur les règles en vidéo et des parties au hasard
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const game = require('../games/neon');
const { build } = require('../games/demos');
const load = () => import(pathToFileURL(path.join(__dirname, '..', 'public', 'games', 'neon', 'present.js')).href);
const seeded = (seed) => { let a = seed; return (n) => { a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff; return (a >> 8) % n; }; };
const name = (x) => x;
const check = (v, me, P, more = {}) => { const m = P.present(v, { me, name, ...more }); assert.ok(m.status.length > 5 && !/undefined|null|NaN/.test(m.status + (m.done?.text || '')), m.status); for (const p of v.players) if (p.id !== me) assert.equal(p.choice, null, 'le choix des autres reste secret'); return m; };

test('néon, présentation : tous les plans des règles en vidéo', async () => {
  const P = await load(); let n = 0;
  for (const ch of build('neon').chapters) for (const sh of ch.shots) if (sh.view) { check(sh.view, sh.me, P); n++; }
  assert.ok(n > 18);
});
test('néon, présentation : tant que les dés roulent, aucune case n’est proposée', async () => {
  const P = await load(); const s = game.create(['a', 'b'].map((id) => ({ id, name: id })), {}, seeded(3)); const roller = s.players[s.roller].id; game.act(s, roller, { type: 'roll' }, seeded(4));
  const m = check(game.view(s, roller), roller, P, { rolling: true }); assert.ok(!m.mark && !m.done && !m.skip); assert.ok(m.rows.every((r) => r.cells.every((x) => !x.option)));
});
test('néon, présentation : mêmes cases permises que le serveur, points annoncés exacts, parties entières', async () => {
  const P = await load(); let offers = 0;
  for (let seed = 1; seed <= 14; seed++) {
    const rng = seeded(seed * 7919); const ids = 'abcdefgh'.slice(0, 1 + (seed % 8)).split(''); const s = game.create(ids.map((id) => ({ id, name: id })), {}, rng);
    for (let guard = 0; !game.isOver(s) && guard < 4000; guard++) {
      let acted = false;
      for (const me of [...ids, 'spectateur']) {
        const v = game.view(s, me); let m = check(v, me, P); if (me === 'spectateur') { assert.ok(!m.roll && !m.mark && !m.absent && !m.rows.length); continue; } if (acted) continue;
        if (m.roll) { game.act(s, me, { type: 'roll' }, rng); acted = true; continue; } if (!m.mark) continue;
        const p = s.players.find((x) => x.id === me); for (const r of m.rows) for (const x of r.cells) { assert.equal(!!x.option, x.value === v.whiteSum && game.canMark(s, p, r.row, v.whiteSum)); if (x.option) offers++; }
        const pick = (stage) => { const l = [...P.options(v, m.mine, m.roller, stage).values()]; return l.length && rng(4) ? l[rng(l.length)] : null; }; const w = pick(P.START); const sel = { stage: 'color', white: w?.row ?? null, color: null }; const c = m.roller ? pick(sel) : null; if (c) sel.color = { row: c.row, w: c.w, value: c.value };
        m = check(v, me, P, { sel }); const last = ids.filter((x) => !s.players.find((y) => y.id === x).done).length === 1; game.act(s, me, { type: 'done', white: sel.white, color: c ? { row: c.row, w: c.w } : null }, rng); acted = true;
        if (last) { const now = game.view(s, me).players.find((x) => x.id === me); assert.equal(now.total, m.total - (m.done.penalty ? 5 : 0), 'total annoncé'); }
      }
      assert.ok(acted, 'quelqu’un a toujours une commande');
    }
    assert.ok(game.isOver(s));
  }
  assert.ok(offers > 200);
});
test('néon, présentation : lanceur absent', async () => {
  const P = await load(); const s = game.create(['a', 'b'].map((id) => ({ id, name: id })), {}, seeded(5)); const roller = s.players[s.roller].id; const other = roller === 'a' ? 'b' : 'a';
  assert.equal(check(game.view(s, other), other, P, { online: (x) => x !== roller }).roll, `Lancer pour ${roller}`); assert.equal(check(game.view(s, other), other, P).roll, null);
});
