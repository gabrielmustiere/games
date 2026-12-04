// Test d'intégration du serveur : salon, flux SSE par joueur, lancement, action, secret des mains
const test = require('node:test');
const assert = require('node:assert/strict');
const { server, pidFromKey } = require('../server.js');

let base;
test.before(() => new Promise((r) => server.listen(0, () => { base = `http://localhost:${server.address().port}`; r(); })));
test.after(() => new Promise((r) => { server.closeAllConnections(); server.close(r); }));

const post = (path, body) =>
  fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
    .then(async (r) => ({ status: r.status, body: await r.json() }));

// Client SSE minimal : garde le dernier état reçu
async function join(room, key, name) {
  const ctrl = new AbortController();
  const res = await fetch(`${base}/api/rooms/${room}/stream?key=${key}&name=${name}`, { signal: ctrl.signal });
  const c = { key, pid: pidFromKey(key), state: null, close: () => ctrl.abort() };
  (async () => {
    const dec = new TextDecoder();
    let buf = '';
    try {
      for await (const chunk of res.body) {
        buf += dec.decode(chunk, { stream: true });
        let k;
        while ((k = buf.indexOf('\n\n')) >= 0) {
          const block = buf.slice(0, k);
          buf = buf.slice(k + 2);
          if (/^event: state$/m.test(block)) c.state = JSON.parse(/^data: (.*)$/m.exec(block)[1]);
        }
      }
    } catch { /* fermé */ }
  })();
  return c;
}
const until = async (fn) => { for (let i = 0; i < 100; i++) { if (fn()) return; await new Promise((r) => setTimeout(r, 20)); } throw new Error('timeout'); };

test('salon : deux joueurs, partie de 8 américain, mains secrètes', async () => {
  const { status, body } = await post('/api/rooms', { game: 'huit' });
  assert.equal(status, 201);
  const a = await join(body.id, 'a'.repeat(32), 'ALICE');
  const b = await join(body.id, 'b'.repeat(32), 'BOB');
  await until(() => a.state?.players.length === 2 && b.state?.players.length === 2);
  assert.equal(a.state.game, 'huit');

  // un inconnu ne peut rien faire
  assert.equal((await post(`/api/rooms/${body.id}/start`, { key: 'x'.repeat(32) })).status, 403);

  assert.equal((await post(`/api/rooms/${body.id}/start`, { key: a.key })).status, 200);
  await until(() => a.state.match && b.state.match);
  const va = a.state.match.view;
  const vb = b.state.match.view;
  assert.equal(va.hand.length, 7);
  assert.equal(vb.hand.length, 7);
  // la main de B n'apparaît nulle part dans ce que reçoit A
  const seenByA = JSON.stringify(a.state);
  for (const card of vb.hand) assert.ok(!seenByA.includes(`"${card}"`) || va.hand.includes(card) || va.top === card);

  // seul le joueur dont c'est le tour peut piocher
  const turnKey = va.turn === a.pid ? a.key : b.key;
  const otherKey = turnKey === a.key ? b.key : a.key;
  assert.equal((await post(`/api/rooms/${body.id}/act`, { key: otherKey, match: 1, action: { type: 'draw' } })).status, 409);
  assert.equal((await post(`/api/rooms/${body.id}/act`, { key: turnKey, match: 1, action: { type: 'draw' } })).status, 200);

  // pas de changement de jeu pendant une partie, puis abandon et retour au salon
  assert.equal((await post(`/api/rooms/${body.id}/lobby`, { key: a.key, game: 'yams' })).status, 409);
  assert.equal((await post(`/api/rooms/${body.id}/stop`, { key: b.key, match: 1 })).status, 200);
  assert.equal((await post(`/api/rooms/${body.id}/lobby`, { key: a.key, game: 'yams' })).status, 200);
  await until(() => a.state.match === null && a.state.game === 'yams');
  a.close();
  b.close();
});

test('salon introuvable', async () => {
  const r = await fetch(`${base}/api/rooms/ZZZZZZ`);
  assert.equal(r.status, 404);
});
