// Test d'intégration du serveur : salon, flux SSE par joueur, lancement, action, secret des mains
const test = require('node:test');
const assert = require('node:assert/strict');
process.env.AWAY_GRACE_MS = '300'; // délai de grâce court pour les tests
const { server, pidFromKey, rooms } = require('../server.js');

let base;
test.before(() => new Promise((r) => server.listen(0, () => { base = `http://localhost:${server.address().port}`; r(); })));
test.after(() => new Promise((r) => { server.closeAllConnections(); server.close(r); }));

const post = (path, body) =>
  fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
    .then(async (r) => ({ status: r.status, body: await r.json() }));

// Client SSE minimal : garde le dernier état reçu
async function join(room, key, name) {
  const ctrl = new AbortController();
  // la clé passe par cookie, jamais dans l'URL
  const res = await fetch(`${base}/api/rooms/${room}/stream?name=${name}`, { signal: ctrl.signal, headers: { cookie: `pt_key=${key}` } });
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

test('salon : deux joueurs, apparence partagée, partie de 8 américain, mains secrètes', async () => {
  const { status, body } = await post('/api/rooms', { game: 'huit' });
  assert.equal(status, 201);
  const a = await join(body.id, 'a'.repeat(32), 'ALICE&look=1-2-3-4-5');
  const b = await join(body.id, 'b'.repeat(32), 'BOB&look=%3Cimg%3E');
  await until(() => a.state?.players.length === 2 && b.state?.players.length === 2);
  assert.equal(a.state.game, 'huit');

  // apparence : visible des autres, modifiable, et seules les valeurs bien formées passent
  const look = (c, of) => c.state.players.find((p) => p.id === of.pid)?.look;
  const rename = (extra) => post(`/api/rooms/${body.id}/rename`, { key: a.key, name: 'ALICE', ...extra });
  assert.equal(look(b, a), '1-2-3-4-5');
  assert.equal(look(b, b), '');
  for (const bad of ['1-2-3', '1-2-3-4-555', 'a-b-c-d-e', { x: 1 }, 12]) {
    await rename({ look: '0-7-1-0-4' });
    await until(() => look(b, a) === '0-7-1-0-4');
    await rename({ look: bad });
    await until(() => look(b, a) === '');
  }
  await rename({ look: '2-2-2-2-2' });
  await rename({ name: 'ALICE' }); // renommage sans apparence (ancienne page) : elle reste
  await until(() => look(b, a) === '2-2-2-2-2');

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

test('catalogue : chaque jeu garde son nom, et les actions de Complot les leurs', async () => {
  const games = await fetch(base + '/api/games').then((r) => r.json());
  assert.deepEqual(games.map((g) => g.name), ['Tarot africain', '8 américain', 'Yams', 'Minimax', 'Surchauffe', 'Oracles', 'Dés menteurs', 'Fréquence', 'Abysses', 'Complot', 'Mutinerie', 'Néon', 'Palette']);
  const source = require('node:fs').readFileSync(require.resolve('../games/complot.js'), 'utf8');
  assert.match(source, /revenu: \{ name: 'revenu'/i);
});

test('salon introuvable', async () => {
  const r = await fetch(`${base}/api/rooms/ZZZZZZ`);
  assert.equal(r.status, 404);
});

test('pages de l’application : accueil, salon, règles en vidéo, décor seul', async () => {
  for (const path of ['/', '/s/ABC234', '/regles', '/regles/tarot', '/scene/abysses']) {
    const r = await fetch(base + path);
    assert.equal(r.status, 200, path);
    assert.match(r.headers.get('content-type'), /text\/html/, path);
    assert.match(await r.text(), /<div id="ui">/, path);
  }
  // rien d'autre ne tombe sur l'application : un chemin inconnu reste une 404
  assert.equal((await fetch(`${base}/regles/tarot/extra`)).status, 404);
  assert.equal((await fetch(`${base}/scene/..%2fserver.js`)).status, 404);
});

test('règles en vidéo : le scénario d’un jeu est servi en JSON, joué avec le vrai moteur', async () => {
  const r = await fetch(`${base}/api/demos/tarot`);
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /application\/json/);
  const demo = await r.json();
  assert.equal(demo.id, 'tarot');
  assert.equal(demo.me, 'p0');
  assert.ok(demo.chapters.length >= 4);
  const shot = demo.chapters[0].shots[0];
  assert.ok(shot.caption && shot.view && Array.isArray(shot.view.players));
  // la vue est celle d'UN joueur : sa main, pas celle des autres
  assert.ok(Array.isArray(shot.view.hand));
  assert.ok(shot.view.players.every((p) => !('hand' in p)));

  assert.equal((await fetch(`${base}/api/demos/inconnu`)).status, 404);
  assert.equal((await fetch(`${base}/api/demos/__proto__`)).status, 404);
  assert.equal((await fetch(`${base}/api/demos/constructor`)).status, 404);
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

// ---------------------------------------------------------------------------
// Sécurité
// ---------------------------------------------------------------------------
const raw = (path, text) =>
  fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: text })
    .then(async (r) => ({ status: r.status, body: await r.json().catch(() => null) }));

test('sécurité : requêtes piégées refusées sans faire tomber le serveur', async () => {
  const { body } = await post('/api/rooms', { game: '__proto__' });
  const id = body.id;
  assert.equal(rooms.get(id).game, 'tarot', 'un nom hérité du prototype n’est pas un jeu');
  const a = await join(id, 'f'.repeat(32), 'ALICE');
  const b = await join(id, 'g'.repeat(32), 'BOB');
  await until(() => a.state?.players.length === 2);

  for (const text of ['null', '[]', '42', '"x"', '{"key":{"toString":1}}', '{"key":["a"]}']) {
    assert.equal((await raw(`/api/rooms/${id}/rename`, text)).status >= 400, true, text);
    assert.equal((await raw(`/api/rooms/${id}/voice`, text)).status >= 400, true, text);
  }
  for (const game of ['__proto__', 'constructor', 'toString', 'hasOwnProperty']) {
    assert.equal((await post(`/api/rooms/${id}/lobby`, { key: a.key, game, options: {} })).status, 409, game);
  }
  assert.equal((await post(`/api/rooms/${id}/lobby`, { key: a.key, game: 'minimax' })).status, 200);
  assert.equal((await post(`/api/rooms/${id}/start`, { key: a.key, match: { toString: 1 } })).status, 200);
  await until(() => a.state.match?.game === 'minimax');
  const trap = { type: 'reveal', cell: { valueOf: 1, toString: 1 } };
  assert.equal((await post(`/api/rooms/${id}/act`, { key: a.key, match: 1, action: trap })).status, 409);
  assert.equal((await post(`/api/rooms/${id}/act`, { key: a.key, match: 1, action: [1, 2] })).status, 409);
  // le serveur répond toujours
  assert.equal((await fetch(`${base}/api/games`)).status, 200);
  a.close();
  b.close();
});

test('sécurité : un spectateur ne peut pas arrêter la partie, un joueur déconnecté ne peut pas agir', async () => {
  const { body } = await post('/api/rooms', { game: 'huit' });
  const id = body.id;
  const a = await join(id, 'h'.repeat(32), 'ALICE');
  const b = await join(id, 'i'.repeat(32), 'BOB');
  await until(() => a.state?.players.length === 2);
  assert.equal((await post(`/api/rooms/${id}/start`, { key: a.key })).status, 200);
  const spy = await join(id, 'j'.repeat(32), 'SPY');
  await until(() => spy.state?.match);
  assert.equal((await post(`/api/rooms/${id}/stop`, { key: spy.key, match: 1 })).status, 409);

  // B ferme son onglet : il reste présent pendant le délai de grâce, puis devient absent
  b.close();
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(a.state.players.find((p) => p.id === b.pid).online, true);
  assert.equal((await post(`/api/rooms/${id}/act`, { key: b.key, match: 1, action: { type: 'draw' } })).status, 409);
  await until(() => a.state.players.find((p) => p.id === b.pid).online === false);

  // A part aussi : plus aucun joueur présent, le spectateur peut libérer la table
  a.close();
  await until(() => spy.state.players.every((p) => p.id === spy.pid || !p.online));
  assert.equal((await post(`/api/rooms/${id}/stop`, { key: spy.key, match: 1 })).status, 200);
  spy.close();
});

test('sécurité : en-têtes, clé hors URL, limite de création de salons', async () => {
  const r = await fetch(`${base}/`);
  assert.match(r.headers.get('content-security-policy'), /script-src 'self'/);
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  const { body } = await post('/api/rooms', {});
  // l'ancienne clé en paramètre d'URL n'est plus acceptée
  assert.equal((await fetch(`${base}/api/rooms/${body.id}/stream?key=${'k'.repeat(32)}`)).status, 400);

  let limited = false;
  for (let i = 0; i < 20 && !limited; i++) limited = (await post('/api/rooms', {})).status === 429;
  assert.ok(limited, 'la création de salons est limitée par IP');
});

test('statiques : compressés si le navigateur l’accepte, identiques après décompression, polices typées', async () => {
  const zlib = require('node:zlib');
  const http = require('node:http');
  const get = (path, enc) => new Promise((ok, ko) => http.get(base + path, { headers: enc ? { 'accept-encoding': enc } : {} }, (r) => {
    const b = []; r.on('data', (d) => b.push(d)); r.on('end', () => ok({ h: r.headers, body: Buffer.concat(b) }));
  }).on('error', ko));
  const plain = await get('/style.css');
  assert.equal(plain.h['content-encoding'], undefined);
  for (const [enc, un] of [['br', zlib.brotliDecompressSync], ['gzip', zlib.gunzipSync]]) {
    for (let i = 0; i < 2; i++) { // la deuxième fois vient du cache
      const r = await get('/style.css', enc);
      assert.equal(r.h['content-encoding'], enc);
      assert.equal(r.h['content-type'], 'text/css; charset=utf-8');
      assert.ok(un(r.body).equals(plain.body));
      assert.ok(r.body.length < plain.body.length / 2);
    }
  }
  const font = await get('/fonts/pixelify-sans-latin-wght-normal.woff2', 'br');
  assert.equal(font.h['content-type'], 'font/woff2');
  assert.equal(font.h['content-encoding'], undefined);
});
