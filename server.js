// Pixel Table — serveur sans dépendance (Node >= 18)
// - Salons en mémoire, identifiés par un code court partageable
// - Synchronisation temps réel via Server-Sent Events, une vue par joueur (personne ne voit la main des autres)
// - Toute la logique des jeux tourne côté serveur (mélanges et dés avec crypto.randomInt)

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const GAMES = require('./games');
const { GameError } = require('./games/common');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const ROOM_TTL_MS = 12 * 60 * 60 * 1000; // salon supprimé après 12h sans activité ni connexion
const MAX_ROOMS = 5000;
const MAX_PLAYERS = 30;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sans caractères ambigus

/** @type {Map<string, Room>} */
const rooms = new Map();

// ---------------------------------------------------------------------------
// Modèle
// ---------------------------------------------------------------------------

function newCode() {
  let code;
  do {
    code = Array.from({ length: 6 }, () => CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)]).join('');
  } while (rooms.has(code));
  return code;
}

const defaultOptions = (game) => Object.fromEntries(game.meta.options.map((o) => [o.key, o.default]));

function createRoom(gameId) {
  const id = newCode();
  const room = {
    id,
    createdAt: Date.now(),
    lastActivity: Date.now(),
    players: new Map(), // pid -> { id, name, conns, joinedAt }
    game: GAMES[gameId] ? gameId : 'tarot', // jeu choisi dans le salon
    options: Object.fromEntries(Object.values(GAMES).map((g) => [g.meta.id, defaultOptions(g)])),
    match: null, // { n, game, seats: [pid], state }
    matches: 0,
    wins: {}, // pid -> nombre de parties gagnées dans ce salon
    clients: new Set(), // { res, pid }
    seq: 0,
  };
  rooms.set(id, room);
  return room;
}

// L'identifiant public d'un joueur est dérivé de sa clé secrète :
// les autres ne voient que le pid et ne peuvent pas jouer à sa place.
function pidFromKey(key) {
  return crypto.createHash('sha256').update(String(key)).digest('hex').slice(0, 12);
}

function cleanName(name) {
  const n = String(name || '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, 16);
  return n || 'JOUEUR';
}

function catalog() {
  return Object.values(GAMES).map((g) => g.meta);
}

// Les joueurs qui s'assoient : les connectés, par ordre d'arrivée
function candidates(room) {
  return [...room.players.values()].filter((p) => p.conns > 0).sort((a, b) => a.joinedAt - b.joinedAt);
}

function snapshot(room, pid) {
  const { match } = room;
  const seats = match ? match.seats : [];
  return {
    id: room.id,
    seq: room.seq,
    me: pid,
    game: room.game,
    options: room.options,
    wins: room.wins,
    players: [...room.players.values()]
      .filter((p) => p.conns > 0 || seats.includes(p.id))
      .sort((a, b) => a.joinedAt - b.joinedAt)
      .map((p) => ({ id: p.id, name: p.name, online: p.conns > 0, seated: seats.includes(p.id) })),
    match: match && {
      n: match.n,
      game: match.game,
      seats,
      over: GAMES[match.game].isOver(match.state),
      view: GAMES[match.game].view(match.state, pid),
    },
  };
}

function send(res, event, data) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function broadcast(room, event, data) {
  for (const c of room.clients) send(c.res, event, data);
}

function broadcastState(room) {
  room.seq++;
  room.lastActivity = Date.now();
  const cache = new Map(); // une vue par joueur, même s'il a plusieurs onglets
  for (const c of room.clients) {
    if (!cache.has(c.pid)) cache.set(c.pid, JSON.stringify(snapshot(room, c.pid)));
    c.res.write(`event: state\ndata: ${cache.get(c.pid)}\n\n`);
  }
}

// ---------------------------------------------------------------------------
// HTTP
// ---------------------------------------------------------------------------

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
};

function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 10_000) {
        reject(new Error('payload trop gros'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('JSON invalide'));
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(req, res, pathname) {
  // Les routes non-fichier renvoient l'app (SPA) : /, /s/CODE
  const file = pathname === '/' || pathname.startsWith('/s/') ? '/index.html' : pathname;
  const full = path.normalize(path.join(PUBLIC_DIR, file));
  if (!full.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(403).end();
    return;
  }
  fs.readFile(full, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('404');
      return;
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(full)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    res.end(data);
  });
}

function handleStream(req, res, room, url) {
  const key = url.searchParams.get('key');
  if (!key || key.length < 16) return json(res, 400, { error: 'clé manquante' });

  const pid = pidFromKey(key);
  let player = room.players.get(pid);
  if (!player) {
    if (room.players.size >= MAX_PLAYERS) return json(res, 403, { error: 'salon plein' });
    player = { id: pid, name: cleanName(url.searchParams.get('name')), conns: 0, joinedAt: Date.now() };
    room.players.set(pid, player);
  } else if (url.searchParams.get('name')) {
    player.name = cleanName(url.searchParams.get('name'));
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-store',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no', // désactive le buffering derrière un proxy
  });
  res.write('retry: 2000\n\n');

  const client = { res, pid };
  room.clients.add(client);
  player.conns++;

  send(res, 'hello', { pid });
  if (player.conns === 1) broadcast(room, 'join', { pid, name: player.name });
  broadcastState(room);

  const ping = setInterval(() => res.write(': ping\n\n'), 25_000);
  req.on('close', () => {
    clearInterval(ping);
    room.clients.delete(client);
    player.conns = Math.max(0, player.conns - 1);
    if (player.conns === 0) broadcast(room, 'leave', { pid, name: player.name });
    broadcastState(room);
  });
}

function matchOpen(room) {
  return room.match && !GAMES[room.match.game].isOver(room.match.state);
}

function startMatch(room, by) {
  const game = GAMES[room.game];
  const seats = candidates(room).slice(0, game.meta.max);
  if (seats.length < game.meta.min) throw new GameError(`IL FAUT AU MOINS ${game.meta.min} JOUEURS`);
  room.matches++;
  room.match = {
    n: room.matches,
    game: game.meta.id,
    seats: seats.map((p) => p.id),
    state: game.create(
      seats.map((p) => ({ id: p.id, name: p.name })),
      room.options[game.meta.id]
    ),
  };
  broadcast(room, 'events', { by: by.id, game: game.meta.id, list: [{ type: 'start', game: game.meta.id }] });
}

async function handleAction(req, res, room, action) {
  let body;
  try {
    body = await readBody(req);
  } catch (e) {
    return json(res, 400, { error: e.message });
  }
  const pid = pidFromKey(body.key || '');
  const player = room.players.get(pid);
  if (!player) return json(res, 403, { error: 'rejoins le salon d’abord' });

  try {
    switch (action) {
      case 'lobby': {
        // Choix du jeu et des options : seulement entre deux parties
        if (matchOpen(room)) throw new GameError('UNE PARTIE EST EN COURS');
        if (body.game) {
          if (!GAMES[body.game]) throw new GameError('JEU INCONNU');
          room.game = body.game;
        }
        if (body.options && typeof body.options === 'object') {
          const game = GAMES[room.game];
          for (const o of game.meta.options) {
            if (!(o.key in body.options)) continue;
            const v = Math.floor(Number(body.options[o.key]));
            if (Number.isFinite(v)) room.options[room.game][o.key] = Math.min(o.max, Math.max(o.min, v));
          }
        }
        if (room.match) room.match = null; // une partie finie laisse la place au salon
        break;
      }
      case 'start': {
        // REVANCHE ou LANCER : le jeu choisi, avec les joueurs connectés
        if (matchOpen(room)) throw new GameError('UNE PARTIE EST DÉJÀ EN COURS');
        if (body.match != null && room.match && Number(body.match) !== room.match.n) {
          throw new GameError('PARTIE DÉJÀ RELANCÉE');
        }
        startMatch(room, player);
        break;
      }
      case 'stop': {
        // ABANDONNER : retour au salon
        if (!room.match || Number(body.match) !== room.match.n) throw new GameError('PARTIE DÉJÀ TERMINÉE');
        room.match = null;
        broadcast(room, 'events', { by: pid, list: [{ type: 'stop' }] });
        break;
      }
      case 'act': {
        const { match } = room;
        if (!match || Number(body.match) !== match.n) throw new GameError('CETTE PARTIE EST TERMINÉE');
        if (!match.seats.includes(pid)) throw new GameError('TU REGARDES CETTE PARTIE');
        const game = GAMES[match.game];
        const a = body.action && typeof body.action === 'object' ? body.action : {};
        const events = game.act(match.state, pid, a);
        if (game.isOver(match.state)) {
          const over = events.find((e) => e.type === 'over');
          for (const w of over?.winners || []) room.wins[w] = (room.wins[w] || 0) + 1;
        }
        broadcast(room, 'events', { by: pid, game: match.game, list: events });
        break;
      }
      case 'rename': {
        player.name = cleanName(body.name);
        break;
      }
      default:
        return json(res, 404, { error: 'action inconnue' });
    }
  } catch (e) {
    if (e instanceof GameError) return json(res, 409, { error: e.message });
    throw e;
  }
  broadcastState(room);
  return json(res, 200, { ok: true });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const { pathname } = url;

  try {
    if (pathname === '/api/games' && req.method === 'GET') return json(res, 200, catalog());

    if (pathname === '/api/rooms' && req.method === 'POST') {
      if (rooms.size >= MAX_ROOMS) return json(res, 503, { error: 'trop de salons actifs' });
      const body = await readBody(req).catch(() => ({}));
      const r = createRoom(body.game);
      return json(res, 201, { id: r.id });
    }

    const m = pathname.match(/^\/api\/rooms\/([A-Z0-9]{6})(?:\/([a-z-]+))?$/);
    if (m) {
      const room = rooms.get(m[1]);
      if (!room) return json(res, 404, { error: 'salon introuvable' });
      const sub = m[2];
      if (!sub && req.method === 'GET') return json(res, 200, { id: room.id });
      if (sub === 'stream' && req.method === 'GET') return handleStream(req, res, room, url);
      if (sub && req.method === 'POST') return handleAction(req, res, room, sub);
      return json(res, 405, { error: 'méthode non autorisée' });
    }

    if (req.method === 'GET' || req.method === 'HEAD') return serveStatic(req, res, pathname);
    res.writeHead(405).end();
  } catch (err) {
    console.error(err);
    if (!res.headersSent) json(res, 500, { error: 'erreur serveur' });
  }
});

// Ménage des salons abandonnés
setInterval(() => {
  const now = Date.now();
  for (const [id, r] of rooms) {
    if (r.clients.size === 0 && now - r.lastActivity > ROOM_TTL_MS) rooms.delete(id);
  }
}, 10 * 60 * 1000).unref();

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`🃏 Pixel Table prêt sur http://localhost:${PORT}`);
  });
}

// Exporté pour les tests
module.exports = { server, rooms, createRoom, snapshot, pidFromKey };
