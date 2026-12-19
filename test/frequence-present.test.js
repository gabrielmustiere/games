// Présentation de Fréquence : déduite de la seule vue du serveur, sur les règles en vidéo et des parties au hasard
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const game = require('../games/frequence');
const { build } = require('../games/demos');
const load = () => import(pathToFileURL(path.join(__dirname, '..', 'public', 'games', 'frequence', 'present.js')).href);
const seeded = (seed) => { let a = seed; return (n) => { a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff; return (a >> 8) % n; }; };
const name = (x) => x; const bad = /undefined|null|NaN|\[object/; const seats = (n) => 'abcdefghij'.slice(0, n).split('').map((id) => ({ id, name: id }));
const texts = (o) => (typeof o === 'string' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(texts) : []);
function check(v, me, P, more = {}) {
  const m = P.present(v, { me, name, ...more }); assert.ok(m.status.length > 5); for (const t of texts([m, P.history(v)])) assert.ok(!bad.test(t), t);
  const open = v.phase === 'reveal' || v.phase === 'over'; assert.equal(m.target, v.target); if (!open && me !== v.emitter) assert.ok(m.target == null && !m.sectors.length, 'la cible reste secrète'); assert.equal(!!m.result, open); if (v.phase === 'over') assert.ok(!bad.test(P.ending(v) + P.headline(v))); return m;
}
const tries = (s, me, a, env) => { try { game.act(structuredClone(s), me, a, seeded(9), env); return true; } catch { return false; } };

test('fréquence, présentation : tous les plans des règles en vidéo', async () => {
  const P = await load(); let n = 0;
  for (const ch of build('frequence').chapters) for (const sh of ch.shots) if (sh.view) { check(sh.view, sh.me, P); n++; }
  assert.ok(n > 20);
});
test('fréquence, présentation : les secteurs dessinés valent les points du serveur', async () => {
  const P = await load(); const { zones } = game.view(game.create(seats(2), {}, seeded(1)), 'a');
  for (let t = 0; t <= 100; t++) { const l = P.sectors(t, zones); for (let d = 0; d <= 100; d++) { const hit = l.filter((s) => d >= s.from && d <= s.to); assert.ok(hit.length < 2); assert.equal(hit[0]?.pts ?? 0, game.pointsFor(d, t), `${d} pour ${t}`); } }
});
test('fréquence, présentation : spectres en casse normale', async () => { const P = await load(); for (const s of game.SPECTRES.flat()) { const t = P.phrase(s); assert.equal(t.toLocaleUpperCase('fr-FR'), s); assert.ok(!/[A-ZÉÈÀÊÇŒ]{2}/.test(t)); } });
test('fréquence, présentation : commandes acceptées par le serveur, parties entières', async () => {
  const P = await load(); let bets = 0;
  for (let seed = 1; seed <= 24; seed++) {
    const rng = seeded(seed * 7919); const mode = seed % 2; const list = seats(mode ? 4 + (seed % 7) : 2 + (seed % 9)); const s = game.create(list, { mode, rounds: 5 }, rng);
    for (let guard = 0; !game.isOver(s) && guard < 2000; guard++) {
      let acted = false;
      for (const { id: me } of [...list, { id: 'spectateur' }]) {
        if (game.isOver(s)) break; const v = game.view(s, me); const m = check(v, me, P); if (me === 'spectateur') { assert.ok(!m.yours && !m.lock && !m.next && !m.skip); continue; }
        assert.equal(!!m.form, tries(s, me, { type: 'clue', clue: 'x' })); assert.equal(!!m.form?.reroll, tries(s, me, { type: 'reroll' })); assert.equal(m.tune, tries(s, me, { type: 'dial', pos: 3 })); assert.equal(m.lock, tries(s, me, { type: 'lock' })); assert.equal(m.bet, tries(s, me, { type: 'bet', side: 'left' })); assert.equal(m.next, tries(s, me, { type: 'next' })); if (acted) continue;
        const a = m.form ? { type: m.form.reroll && rng(4) === 0 ? 'reroll' : 'clue', clue: 'Un chat' } : m.tune ? (rng(3) ? { type: 'dial', pos: Math.max(0, Math.min(100, s.target + rng(41) - 20)) } : { type: 'lock' }) : m.bet ? { type: 'bet', side: rng(2) ? 'left' : 'right' } : m.next ? { type: 'next' } : null;
        if (a) { if (a.type === 'bet') bets++; game.act(s, me, a, rng); acted = true; }
      }
      assert.ok(acted, 'quelqu’un a toujours une commande');
    }
    assert.ok(game.isOver(s)); for (const p of list) check(game.view(s, p.id), p.id, P);
  }
  assert.ok(bets > 20);
});
test('fréquence, présentation : joueurs absents', async () => {
  const P = await load(); const s = game.create(seats(4), { mode: 1 }, seeded(5)); const v0 = game.view(s, 'a'); const foe = v0.bettors[0]; const online = (x) => v0.bettors.includes(x);
  assert.ok(check(game.view(s, foe), foe, P, { online }).skip && tries(s, foe, { type: 'skip' }, { online })); assert.equal(check(game.view(s, foe), foe, P).skip, null);
  game.act(s, s.emitter, { type: 'clue', clue: 'x' }); assert.ok(check(game.view(s, foe), foe, P, { online }).lock && tries(s, foe, { type: 'lock' }, { online })); s.target = 90; s.dial = 10; const g = v0.guessers[0]; game.act(s, g, { type: 'lock' }); const away = (x) => !v0.bettors.includes(x); assert.ok(check(game.view(s, g), g, P, { online: away }).skip && tries(s, g, { type: 'skip' }, { online: away }));
});
