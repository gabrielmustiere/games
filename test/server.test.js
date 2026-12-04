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
  const c = { key, pid: pidFromKey(key), cid: null, state: null, events: [], close: () => ctrl.abort() };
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
          const type = /^event: (.*)$/m.exec(block)?.[1];
          if (!type) continue;
          const data = JSON.parse(/^data: (.*)$/m.exec(block)[1]);
          if (type === 'state') c.state = data;
          else if (type === 'hello') c.cid = data.cid;
          else c.events.push({ type, data });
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

test('vocal : entrée, relais de signalisation ciblé, micro coupé, départ', async () => {
  const rtc = await fetch(`${base}/api/rtc`).then((r) => r.json());
  assert.ok(Array.isArray(rtc.iceServers) && rtc.iceServers.length > 0);

  const { body } = await post('/api/rooms', {});
  const id = body.id;
  const a = await join(id, 'c'.repeat(32), 'ALICE');
  const b = await join(id, 'd'.repeat(32), 'BOB');
  const c = await join(id, 'e'.repeat(32), 'CHLOE');
  await until(() => a.cid && b.cid && c.cid && a.state?.players.length === 3);
  const voice = (who, extra) => post(`/api/rooms/${id}/voice`, { key: who.key, cid: who.cid, ...extra });

  // la clé doit correspondre à la connexion
  assert.equal((await post(`/api/rooms/${id}/voice`, { key: b.key, cid: a.cid, type: 'join' })).status, 403);
  // pas de signal hors du vocal
  assert.equal((await voice(a, { type: 'signal', to: b.cid, data: {} })).status, 409);

  const ja = await voice(a, { type: 'join' });
  assert.deepEqual(ja.body.peers, []);
  const jb = await voice(b, { type: 'join', muted: true });
  assert.deepEqual(jb.body.peers, [{ cid: a.cid, pid: a.pid }]);
  await until(() => c.state.players.find((p) => p.id === b.pid)?.voice === 'muted');
  assert.equal(c.state.players.find((p) => p.id === a.pid).voice, 'on');
  assert.equal(c.state.players.find((p) => p.id === c.pid).voice, null);

  // B envoie une offre à A : seul A la reçoit, avec l'expéditeur
  const offer = { sdp: { type: 'offer', sdp: 'v=0' } };
  assert.equal((await voice(b, { type: 'signal', to: a.cid, data: offer })).status, 200);
  await until(() => a.events.some((e) => e.type === 'signal'));
  assert.deepEqual(a.events.find((e) => e.type === 'signal').data, { from: b.cid, pid: b.pid, data: offer });
  assert.ok(!c.events.some((e) => e.type === 'signal'));
  // C n'est pas dans le vocal : on ne peut pas lui envoyer de signal
  assert.equal((await voice(a, { type: 'signal', to: c.cid, data: offer })).status, 404);

  assert.equal((await voice(b, { type: 'mute', muted: false })).status, 200);
  await until(() => c.state.players.find((p) => p.id === b.pid)?.voice === 'on');

  // fermer l'onglet fait quitter le vocal
  b.close();
  await until(() => a.events.some((e) => e.type === 'voice-leave' && e.data.cid === b.cid));
  await until(() => !a.state.players.some((p) => p.id === b.pid && p.voice));

  // le vocal est limité
  const extra = [];
  for (let i = 0; i < 9; i++) extra.push(await join(id, String(i).repeat(32), 'P' + i));
  await until(() => extra.every((x) => x.cid));
  for (const x of extra) assert.equal((await voice(x, { type: 'join' })).status, 200, 'join ' + x.key[0]);
  assert.equal((await voice(c, { type: 'join' })).status, 409);
  assert.equal((await voice(a, { type: 'leave' })).status, 200);
  assert.equal((await voice(c, { type: 'join' })).status, 200);

  for (const x of [a, c, ...extra]) x.close();
});
