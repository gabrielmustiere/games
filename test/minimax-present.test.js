// Présentation de Minimax : déduite de la seule vue du serveur, sur les règles en vidéo et des parties au hasard
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const game = require('../games/minimax');
const { build } = require('../games/demos');
const load = () => import(pathToFileURL(path.join(__dirname, '..', 'public', 'games', 'minimax', 'present.js')).href);
const seeded = (seed) => { let a = seed; return (n) => { a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff; return (a >> 8) % n; }; };
const name = (x) => x;

function check(v, me, P, mode) {
  const m = P.present(v, { me, name, mode }); assert.ok(m.status.length > 5 && !/undefined|null/.test(m.status), m.status);
  for (const p of v.players) P.board(p).forEach((x, i) => { const c = p.cells[i]; assert.equal(x, !c ? 'x' : c.up ? c.v : null); });
  for (const t of m.tiles) if (!t.gone && !t.up) assert.equal(t.v, null, 'une carte cachée reste cachée');
  return m;
}
test('minimax, présentation : tous les plans des règles en vidéo', async () => {
  const P = await load(); let n = 0;
  for (const ch of build('minimax').chapters) for (const sh of ch.shots) if (sh.view) { check(sh.view, sh.me, P); n++; }
  assert.ok(n > 20);
});
test('minimax, présentation : l’aperçu annonce le vrai changement de score', async () => {
  const P = await load();
  for (let seed = 1; seed <= 12; seed++) {
    const rng = seeded(seed * 7919); const ids = 'abcdefgh'.slice(0, 2 + (seed % 7)).split(''); const s = game.create(ids.map((id) => ({ id, name: id })), { limit: 50 }, rng); let prev = null;
    for (let guard = 0; !game.isOver(s) && guard < 6000; guard++) {
      let acted = false;
      for (const me of [...ids, 'spectateur']) {
        const v = game.view(s, me); const mode = ['swap', 'flip', 'take', null][rng(4)]; const m = check(v, me, P, mode);
        if (me === 'spectateur') { assert.ok(!m.draw && m.take == null && !m.next && !m.late && !m.tiles.length); continue; } if (acted) continue;
        const can = m.tiles.filter((t) => t.can); let a = null; let t = null;
        if (m.next) a = { type: 'next' };
        else if (can.length) { t = can[rng(can.length)]; a = v.phase === 'reveal' ? { type: 'reveal', cell: t.i } : m.mode === 'flip' ? { type: 'flip', cell: t.i } : { type: 'swap', cell: t.i, ...(m.mode === 'take' ? { from: 'discard' } : {}) }; } else if (m.draw) a = { type: 'draw' };
        if (!a) continue;
        game.act(s, me, a, rng); acted = true; const now = game.view(s, me); const before = m.mine?.visible; const after = now.players.find((p) => p.id === me);
        const list = P.moves(v, now); if (a.type === 'reveal' || (a.type === 'flip' && now.phase === 'play')) assert.ok(list.some((x) => x.pid === me && x.cell === a.cell), 'le mouvement est vu');
        if (a.type === 'swap' && now.phase === 'play') { const gone = !after.cells[a.cell]; assert.equal(t.note === 'Colonne !', gone, `colonne annoncée : ${t.note}`); if (!gone && t.note !== '?') assert.equal(P.signed(after.visible - before), t.note); }
        prev = v;
      }
      assert.ok(acted, 'quelqu’un a toujours une commande');
    }
    assert.ok(game.isOver(s) && prev);
  }
});
test('minimax, présentation : joueur absent, on peut jouer pour lui', async () => {
  const P = await load(); const s = game.create(['a', 'b'].map((id) => ({ id, name: id })), {}, seeded(3));
  assert.deepEqual(P.present(game.view(s, 'a'), { me: 'a', name, online: (x) => x !== 'b' }).late, ['b']); assert.equal(P.present(game.view(s, 'a'), { me: 'a', name }).late, null);
});
