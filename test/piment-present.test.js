// Présentation de Piment : déduite de la seule vue du serveur, sur les règles en vidéo et des parties au hasard
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const game = require('../games/piment');
const { build } = require('../games/demos');
const load = () => import(pathToFileURL(path.join(__dirname, '..', 'public', 'games', 'piment', 'present.js')).href);
const seeded = (seed) => { let a = seed; return (n) => { a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff; return (a >> 8) % n; }; };
const name = (x) => `nom-${x}`;

function check(v, me, P, o = {}) {
  const m = P.present(v, { me, name, ...o }); const items = P.layout(v, me); const open = new Set(v.trick.map((t) => t.card));
  assert.equal(new Set(items.map((i) => i.id)).size, items.length, 'un identifiant par objet');
  for (const i of items) if (i.kind === 'face') assert.ok(open.has(i.card), `carte ${i.card} montrée sans avoir été jouée`); else assert.equal(i.card, undefined, 'un dos ne porte aucune valeur');
  assert.ok(m.status.length > 5 && !/undefined|null|NaN/.test(m.status + m.title + m.goal), m.status);
  return m;
}

test('piment, présentation : points et flammes, comme le serveur', async () => {
  const P = await load();
  for (const c of game.deckFor(4)) for (const devil of [null, 'S7', 'H7', 'D7', 'C7']) assert.equal(P.points(c, devil), game.points(c, devil), `${c} ${devil}`);
  assert.deepEqual(['P1', 'P5', 'P6', 'P15', 'P20', 'S9'].map(P.flames), [1, 1, 2, 3, 4, 0]);
  assert.deepEqual(P.toggle(['S1'], 'S1', 3), []); assert.deepEqual(P.toggle(['S1', 'S2'], 'S3', 2), ['S1', 'S2'], 'jamais plus que demandé');
});

test('piment, présentation : tous les plans des règles en vidéo', async () => {
  const P = await load(); let n = 0;
  for (const ch of build('piment').chapters) for (const sh of ch.shots) if (sh.view) { check(sh.view, sh.me, P); n++; }
  assert.ok(n > 15);
});

test('piment, présentation : parties entières de 3 à 8 joueurs avec les seules commandes proposées', async () => {
  const P = await load();
  for (let n = 3; n <= 8; n++) for (const fin of [0, 1]) {
    const rng = seeded(n * 7919 + fin); const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].slice(0, n); const s = game.create(ids.map((id) => ({ id, name: id })), { fin, limite: 200 }, rng);
    for (let guard = 0; !game.isOver(s); guard++) {
      assert.ok(guard < 3000, 'partie bloquée'); let acted = false;
      for (const me of [...ids, 'spectateur']) {
        const v = game.view(s, me); const m = check(v, me, P);
        if (me === 'spectateur') { assert.ok(!m.controls?.next && !['pass', 'given', 'roll'].includes(m.controls?.kind) && !m.autos.length && !m.hand.length); continue; } if (acted) continue;
        const k = m.controls?.kind;
        if (k === 'pass') {
          let picked = []; while (picked.length < v.passCount) { const t = P.present(v, { me, name, picked }); assert.equal(t.controls.ok, false); const free = t.hand.filter((h) => h.playable && !h.picked); picked = P.toggle(picked, free[rng(free.length)].card, v.passCount); }
          assert.ok(P.present(v, { me, name, picked }).controls.ok); game.act(s, me, { type: 'pass', cards: picked }, rng); acted = true;
        } else if (k === 'roll') { game.act(s, me, { type: 'roll' }, rng); acted = true; } else if (k === 'results') { assert.ok(m.controls.rows.every((r, i, l) => !i || l[i - 1].score <= r.score)); game.act(s, me, { type: 'next' }, rng); acted = true; } else {
          const c = m.hand.filter((h) => h.playable); if (c.length) { assert.equal(m.hand.filter((h) => h.devil).length, v.hand.includes(v.devil) ? 1 : 0); game.act(s, me, { type: 'play', card: c[rng(c.length)].card }, rng); acted = true; }
        }
      }
      assert.ok(acted, 'quelqu’un a toujours une commande');
    }
    assert.ok(P.results(game.view(s, 'a')).filter((r) => r.best).every((r) => s.winners.includes(r.pid)));
  }
});

test('piment, présentation : tant que le dé roule, rien ne trahit le Piment du diable', async () => {
  const P = await load(); const rng = seeded(4); const s = game.create(['a', 'b', 'c'].map((id) => ({ id, name: id })), {}, rng);
  for (const p of s.players) game.act(s, p.id, { type: 'pass', cards: p.hand.slice(0, 5) }, rng);
  const dealer = s.turn; game.act(s, dealer, { type: 'roll' }, rng);
  const m = check(game.view(s, dealer), dealer, P, { rolling: true });
  assert.equal(m.devil, null); assert.ok(m.hand.every((h) => !h.devil && !h.playable)); assert.equal(m.controls, null); assert.equal(m.status, 'Le dé roule…');
});

test('piment, présentation : les absents, à chaque étape', async () => {
  const P = await load(); const rng = seeded(9); const ids = ['a', 'b', 'c', 'd']; const s = game.create(ids.map((id) => ({ id, name: id })), {}, rng); const env = { online: (id) => id === 'a' }; const seen = new Set();
  for (let guard = 0; guard < 400 && s.phase !== 'score'; guard++) {
    const v = game.view(s, 'a'); const m = P.present(v, { me: 'a', name, online: env.online }); const auto = m.autos[0];
    if (auto) { seen.add(auto.text.split(' ')[0]); game.act(s, 'a', { type: 'auto', target: auto.target }, rng, env); continue; }
    if (v.phase === 'pass') game.act(s, 'a', { type: 'pass', cards: v.hand.slice(0, 5) }, rng); else if (v.phase === 'roll') game.act(s, 'a', { type: 'roll' }, rng); else game.act(s, 'a', { type: 'play', card: m.hand.find((h) => h.playable).card }, rng);
  }
  assert.equal(s.phase, 'score'); assert.ok(seen.has('Donner') && seen.has('Jouer'), [...seen].join());
});
