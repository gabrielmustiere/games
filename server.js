// Pixel Table — serveur sans dépendance (Node >= 18)
// - Salons en mémoire, identifiés par un code court partageable
// - Synchronisation temps réel via Server-Sent Events, une vue par joueur (personne ne voit la main des autres)
// - Toute la logique des jeux tourne côté serveur (mélanges et dés avec crypto.randomInt)
// - Chat audio en WebRTC pair à pair : le serveur ne fait que relayer la signalisation (SDP, ICE)
// - Sécurité : corps JSON assainis, état de partie restauré si une action échoue, débit limité par IP,
//   délai de grâce avant de considérer un joueur absent, en-têtes CSP & co

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const crypto = require('node:crypto');
const GAMES = require('./games');
const DEMOS = require('./games/demos');
const { GameError } = require('./games/common');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const ROOM_TTL_MS = 12 * 60 * 60 * 1000; // salon supprimé après 12h sans activité ni connexion
const MAX_ROOMS = 5000;
const MAX_PLAYERS = 30;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sans caractères ambigus
const MAX_VOICE = 10; // maillage pair à pair : chaque participant envoie son micro à tous les autres
const EMPTY_ROOM_TTL_MS = 10 * 60 * 1000; // salon sans aucune partie jouée et sans connexion : supprimé après 10 min
// Un joueur déconnecté reste « présent » ce temps-là : une page rechargée ou un téléphone en veille
// ne doit pas permettre aux autres de jouer à sa place
const AWAY_GRACE_MS = Number(process.env.AWAY_GRACE_MS ?? 20_000);
const MAX_TABS = 5; // connexions simultanées pour un même joueur
const MAX_STREAMS_PER_IP = 30;
// Derrière Caddy (déploiement), l'IP du client est le dernier maillon de X-Forwarded-For
const TRUST_PROXY = process.env.TRUST_PROXY === '1';
// Vocal sans révéler les IP entre participants : tout passe par le TURN (ICE_SERVERS doit en contenir un)
const ICE_RELAY_ONLY = process.env.ICE_RELAY_ONLY === '1';

// Serveurs ICE donnés aux navigateurs. Un STUN public suffit le plus souvent ;
// derrière des NAT stricts il faut un TURN : ICE_SERVERS='[{"urls":"turn:…","username":"…","credential":"…"}]'
const ICE_SERVERS = (() => {
  try {
    const list = JSON.parse(process.env.ICE_SERVERS || 'null');
    if (Array.isArray(list) && list.length) return list;
  } catch {
    console.warn('ICE_SERVERS invalide, STUN par défaut');
  }
  return [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
})();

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

// Jeu par identifiant, sans jamais tomber sur une propriété héritée (__proto__, constructor…)
const gameOf = (id) => (typeof id === 'string' && Object.hasOwn(GAMES, id) ? GAMES[id] : null);

const defaultOptions = (game) => Object.fromEntries(game.meta.options.map((o) => [o.key, o.default]));

function createRoom(gameId) {
  const id = newCode();
  const room = {
    id,
    createdAt: Date.now(),
    lastActivity: Date.now(),
    players: new Map(), // pid -> { id, name, look, conns, joinedAt, leftAt }
    game: gameOf(gameId) ? gameId : 'tarot', // jeu choisi dans le salon
    options: Object.fromEntries(Object.values(GAMES).map((g) => [g.meta.id, defaultOptions(g)])),
    match: null, // { n, game, seats: [pid], state }
    matches: 0,
    wins: {}, // pid -> nombre de parties gagnées dans ce salon
    clients: new Set(), // { res, pid, cid, voice: null | { muted } }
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
    .replace(/[<>&"'`]/g, '') // les jeux insèrent les pseudos dans du HTML
    .trim()
    .slice(0, 16);
  return n || 'Joueur';
}

// Apparence de l'avatar : cinq petits nombres séparés par des tirets (voir public/engine/look.js), sinon rien
const cleanLook = (v) => (typeof v === 'string' && /^\d{1,2}(-\d{1,2}){4}$/.test(v) ? v : '');

function catalog() {
  return Object.values(GAMES).map((g) => g.meta);
}

// Présent : un onglet ouvert, ou parti depuis moins que le délai de grâce
function present(p) {
  return !!p && (p.conns > 0 || Date.now() - (p.leftAt || 0) < AWAY_GRACE_MS);
}

// Les joueurs qui s'assoient : les connectés, par ordre d'arrivée
function candidates(room) {
  return [...room.players.values()].filter((p) => p.conns > 0).sort((a, b) => a.joinedAt - b.joinedAt);
}

// État vocal d'un joueur (plusieurs onglets possibles) : 'on', 'muted' ou null
function voiceOf(room, pid) {
  let state = null;
  for (const c of room.clients) {
    if (c.pid !== pid || !c.voice) continue;
    if (!c.voice.muted) return 'on';
    state = 'muted';
  }
  return state;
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
      .filter((p) => present(p) || seats.includes(p.id))
      .sort((a, b) => a.joinedAt - b.joinedAt)
      .map((p) => ({
        id: p.id,
        name: p.name,
        look: p.look,
        online: present(p),
        seated: seats.includes(p.id),
        voice: voiceOf(room, p.id),
      })),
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
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
};

// En-têtes de sécurité, sur toutes les réponses. Les styles inline restent permis (attributs style=
// générés par les jeux) ; les scripts, eux, ne viennent que du site.
const SECURITY_HEADERS = {
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data:",
    "connect-src 'self'",
    "media-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; '),
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'same-origin', // le code du salon est dans l'URL
  'Permissions-Policy': 'microphone=(self), camera=(), geolocation=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

// Copie d'une valeur venue du client, réduite à des données JSON « inertes » :
// pas de clés héritées d'Object.prototype (__proto__, constructor, toString, valueOf…) qui feraient
// planter String()/Number() ou tromperaient les jeux, profondeur et tailles bornées.
function sanitize(v, depth = 0) {
  if (v === null || typeof v === 'boolean' || typeof v === 'string') return v;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (depth >= 6) return null;
  if (Array.isArray(v)) return v.slice(0, 200).map((x) => sanitize(x, depth + 1));
  if (typeof v === 'object') {
    const out = {};
    for (const k of Object.keys(v).slice(0, 50)) {
      if (k in Object.prototype) continue;
      out[k] = sanitize(v[k], depth + 1);
    }
    return out;
  }
  return null;
}

function readBody(req, limit = 10_000) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error('payload trop gros'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      let data;
      try {
        data = size ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {};
      } catch {
        reject(new Error('JSON invalide'));
        return;
      }
      // toujours un objet simple : null, un tableau ou un nombre ne passent pas
      if (!data || typeof data !== 'object' || Array.isArray(data)) return reject(new Error('JSON invalide'));
      resolve(sanitize(data));
    });
    req.on('error', reject);
  });
}

// La clé secrète, en texte : jamais un objet (String() d'un objet piégé lèverait une exception)
const keyOf = (body) => (typeof body.key === 'string' ? body.key : '');

// ---------------------------------------------------------------------------
// Limites de débit par IP (seau à jetons)
// ---------------------------------------------------------------------------
const LIMITS = {
  room: { cap: 10, perSec: 1 / 30 }, // créations de salon : 10 d'un coup, puis 2 par minute
  miss: { cap: 30, perSec: 0.5 }, // codes de salon inexistants (deviner un code)
  post: { cap: 60, perSec: 20 }, // actions dans un salon
  stream: { cap: 20, perSec: 1 }, // ouvertures de flux (reconnexions)
};
const buckets = new Map(); // `${nom}|${ip}` -> { tokens, t }

function allow(name, ip) {
  const { cap, perSec } = LIMITS[name];
  const id = name + '|' + ip;
  const now = Date.now();
  const b = buckets.get(id) || { tokens: cap, t: now };
  b.tokens = Math.min(cap, b.tokens + ((now - b.t) / 1000) * perSec);
  b.t = now;
  buckets.set(id, b);
  if (b.tokens < 1) return false;
  b.tokens -= 1;
  return true;
}

function clientIp(req) {
  if (TRUST_PROXY) {
    const xff = String(req.headers['x-forwarded-for'] || '').split(',').map((x) => x.trim()).filter(Boolean);
    if (xff.length) return xff[xff.length - 1];
  }
  return req.socket.remoteAddress || '?';
}

const streamsByIp = new Map(); // ip -> flux SSE ouverts

const tooMany = (res) => json(res, 429, { error: 'Trop de requêtes, réessaie dans un instant' });

function cookie(req, name) {
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

// Fichiers texte compressés une fois (Brotli, sinon gzip), gardés en mémoire tant que le fichier ne change pas.
// Seuls les statiques passent ici : ni l'API ni les flux SSE.
const COMPRESSIBLE = new Set(['.html', '.js', '.css', '.svg', '.json']);
const packed = new Map();
function pack(full, data, encoding, done) {
  const key = `${encoding}:${full}`;
  const hit = packed.get(key);
  if (hit && hit.src.equals(data)) return done(hit.out);
  const end = (err, out) => { if (err) return done(null); packed.set(key, { src: data, out }); done(out); };
  if (encoding === 'br') zlib.brotliCompress(data, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } }, end);
  else zlib.gzip(data, end);
}

function serveStatic(req, res, pathname) {
  // Les routes non-fichier renvoient l'app (SPA) : /, /s/CODE, /regles/JEU (règles en vidéo), /scene/JEU (décor seul)
  const spa = pathname === '/' || /^\/(s|regles|scene)\/[A-Za-z0-9]{1,16}\/?$/.test(pathname) || pathname === '/regles';
  const file = spa ? '/index.html' : pathname;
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
    const headers = { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream', 'Cache-Control': 'no-cache' };
    const accept = String(req.headers['accept-encoding'] || '');
    const encoding = /\bbr\b/.test(accept) ? 'br' : /\bgzip\b/.test(accept) ? 'gzip' : null;
    if (!COMPRESSIBLE.has(path.extname(full))) return res.writeHead(200, headers).end(data);
    headers.Vary = 'Accept-Encoding';
    if (!encoding) return res.writeHead(200, headers).end(data);
    pack(full, data, encoding, (out) => {
      if (out) headers['Content-Encoding'] = encoding;
      res.writeHead(200, headers).end(out || data);
    });
  });
}

function handleStream(req, res, room, url, ip) {
  // La clé arrive par cookie (posé par le client juste avant) : jamais dans l'URL, donc jamais dans les logs
  const key = cookie(req, 'pt_key');
  if (!key || key.length < 16 || key.length > 128) return json(res, 400, { error: 'Clé manquante' });
  if (!allow('stream', ip)) return tooMany(res);
  if ((streamsByIp.get(ip) || 0) >= MAX_STREAMS_PER_IP) return tooMany(res);

  const pid = pidFromKey(key);
  let player = room.players.get(pid);
  if (!player) {
    if (room.players.size >= MAX_PLAYERS) return json(res, 403, { error: 'Salon plein' });
    player = { id: pid, name: cleanName(url.searchParams.get('name')), look: cleanLook(url.searchParams.get('look')), conns: 0, joinedAt: Date.now(), leftAt: 0 };
    room.players.set(pid, player);
  } else {
    if (player.conns >= MAX_TABS) return json(res, 429, { error: 'Trop d’onglets ouverts' });
    if (url.searchParams.get('name')) player.name = cleanName(url.searchParams.get('name'));
    if (url.searchParams.has('look')) player.look = cleanLook(url.searchParams.get('look'));
  }
  const wasPresent = present(player);

  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-store',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no', // désactive le buffering derrière un proxy
  });
  res.write('retry: 2000\n\n');

  // cid : identifiant de cette connexion (un onglet), utilisé pour router la signalisation audio
  const client = { res, pid, cid: crypto.randomBytes(8).toString('hex'), voice: null };
  room.clients.add(client);
  player.conns++;
  streamsByIp.set(ip, (streamsByIp.get(ip) || 0) + 1);

  send(res, 'hello', { pid, cid: client.cid });
  // une reconnexion dans le délai de grâce (page rechargée) n'est pas une arrivée
  if (player.conns === 1 && !wasPresent) broadcast(room, 'join', { pid, name: player.name });
  broadcastState(room);

  const ping = setInterval(() => res.write(': ping\n\n'), 25_000);
  req.on('close', () => {
    clearInterval(ping);
    room.clients.delete(client);
    const n = (streamsByIp.get(ip) || 1) - 1;
    if (n > 0) streamsByIp.set(ip, n);
    else streamsByIp.delete(ip);
    if (client.voice) broadcast(room, 'voice-leave', { cid: client.cid });
    player.conns = Math.max(0, player.conns - 1);
    if (player.conns === 0) {
      player.leftAt = Date.now();
      // fin du délai de grâce : le joueur devient absent pour tous (ou part du salon s'il ne joue pas)
      setTimeout(() => {
        // (une reconnexion suivie d'un nouveau départ a relancé son propre minuteur)
        if (player.conns > 0 || present(player) || rooms.get(room.id) !== room) return;
        broadcast(room, 'leave', { pid, name: player.name });
        if (!room.match?.seats.includes(pid)) room.players.delete(pid);
        broadcastState(room);
      }, AWAY_GRACE_MS + 50).unref();
    }
    broadcastState(room);
  });
}

function matchOpen(room) {
  return room.match && !GAMES[room.match.game].isOver(room.match.state);
}

function startMatch(room, by) {
  const game = gameOf(room.game);
  const seats = candidates(room).slice(0, game.meta.max);
  if (seats.length < game.meta.min) throw new GameError(`Il faut au moins ${game.meta.min} joueurs`);
  // create() peut refuser (option incompatible avec le nombre de joueurs) : on numérote après
  const state = game.create(
    seats.map((p) => ({ id: p.id, name: p.name })),
    room.options[game.meta.id]
  );
  room.matches++;
  room.match = { n: room.matches, game: game.meta.id, seats: seats.map((p) => p.id), state };
  broadcast(room, 'events', { by: by.id, game: game.meta.id, list: [{ type: 'start', game: game.meta.id }] });
}

async function handleAction(req, res, room, action) {
  let body;
  try {
    body = await readBody(req);
  } catch (e) {
    return json(res, 400, { error: e.message });
  }
  const pid = pidFromKey(keyOf(body));
  const player = room.players.get(pid);
  if (!player) return json(res, 403, { error: 'Rejoins le salon d’abord' });
  // Jouer demande un onglet ouvert : on ne peut pas se faire passer pour absent tout en agissant
  if (action !== 'rename' && player.conns === 0) {
    return json(res, 409, { error: 'Tu es déconnecté : recharge la page' });
  }

  try {
    switch (action) {
      case 'lobby': {
        // Choix du jeu et des options : seulement entre deux parties
        if (matchOpen(room)) throw new GameError('Une partie est en cours');
        if (body.game) {
          if (!gameOf(body.game)) throw new GameError('Jeu inconnu');
          room.game = body.game;
        }
        if (body.options && typeof body.options === 'object') {
          const game = gameOf(room.game);
          for (const o of game.meta.options) {
            if (!Object.hasOwn(body.options, o.key)) continue;
            const v = Math.floor(Number(body.options[o.key]));
            if (Number.isFinite(v)) room.options[room.game][o.key] = Math.min(o.max, Math.max(o.min, v));
          }
        }
        if (room.match) room.match = null; // une partie finie laisse la place au salon
        break;
      }
      case 'start': {
        // REVANCHE ou LANCER : le jeu choisi, avec les joueurs connectés
        if (matchOpen(room)) throw new GameError('Une partie est déjà en cours');
        if (body.match != null && room.match && Number(body.match) !== room.match.n) {
          throw new GameError('Partie déjà relancée');
        }
        startMatch(room, player);
        break;
      }
      case 'stop': {
        // ABANDONNER : retour au salon. Réservé aux joueurs assis, sauf s'il n'en reste aucun de présent
        if (!room.match || Number(body.match) !== room.match.n) throw new GameError('Partie déjà terminée');
        const { seats } = room.match;
        const anySeated = seats.some((id) => present(room.players.get(id)));
        if (!seats.includes(pid) && anySeated) throw new GameError('Seuls les joueurs peuvent arrêter la partie');
        room.match = null;
        broadcast(room, 'events', { by: pid, list: [{ type: 'stop' }] });
        break;
      }
      case 'act': {
        const { match } = room;
        if (!match || Number(body.match) !== match.n) throw new GameError('Cette partie est terminée');
        if (!match.seats.includes(pid)) throw new GameError('Tu regardes cette partie');
        const game = GAMES[match.game];
        const a = body.action && typeof body.action === 'object' && !Array.isArray(body.action) ? body.action : {};
        // env : ce que le jeu peut savoir du salon (qui est présent), pour ne pas rester bloqué sur un absent
        const env = { online: (id) => present(room.players.get(id)) };
        // Une action refusée ou un bug dans un jeu ne doit jamais laisser une partie à moitié modifiée
        const backup = structuredClone(match.state);
        let events;
        try {
          events = game.act(match.state, pid, a, undefined, env);
        } catch (e) {
          match.state = backup;
          if (e instanceof GameError) throw e;
          console.error(`[${match.game}] action refusée sur exception`, e);
          throw new GameError('Action invalide');
        }
        if (game.isOver(match.state)) {
          const over = events.find((e) => e.type === 'over');
          for (const w of over?.winners || []) room.wins[w] = (room.wins[w] || 0) + 1;
        }
        broadcast(room, 'events', { by: pid, game: match.game, list: events });
        break;
      }
      case 'rename': {
        player.name = cleanName(body.name);
        if (body.look !== undefined) player.look = cleanLook(body.look);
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

// Chat audio : entrée / sortie du vocal, micro coupé, et relais de la signalisation WebRTC
async function handleVoice(req, res, room) {
  let body;
  try {
    body = await readBody(req, 64_000); // une offre SDP peut dépasser 10 Ko
  } catch (e) {
    return json(res, 400, { error: e.message });
  }
  const pid = pidFromKey(keyOf(body));
  const client = [...room.clients].find((c) => c.cid === body.cid && c.pid === pid);
  if (!client) return json(res, 403, { error: 'connexion inconnue' });

  const inVoice = () => [...room.clients].filter((c) => c.voice);
  switch (body.type) {
    case 'join': {
      if (!client.voice && inVoice().length >= MAX_VOICE) return json(res, 409, { error: `Vocal plein (${MAX_VOICE} au maximum)` });
      client.voice = { muted: !!body.muted };
      const peers = inVoice()
        .filter((c) => c !== client)
        .map((c) => ({ cid: c.cid, pid: c.pid }));
      broadcastState(room);
      return json(res, 200, { peers });
    }
    case 'leave': {
      if (client.voice) {
        client.voice = null;
        broadcast(room, 'voice-leave', { cid: client.cid });
        broadcastState(room);
      }
      return json(res, 200, { ok: true });
    }
    case 'mute': {
      if (!client.voice) return json(res, 409, { error: 'Tu n’es pas dans le vocal' });
      client.voice.muted = !!body.muted;
      broadcastState(room);
      return json(res, 200, { ok: true });
    }
    case 'signal': {
      if (!client.voice) return json(res, 409, { error: 'Tu n’es pas dans le vocal' });
      const target = [...room.clients].find((c) => c.cid === body.to && c.voice);
      if (!target) return json(res, 404, { error: 'participant parti' });
      if (!body.data || typeof body.data !== 'object') return json(res, 400, { error: 'signal invalide' });
      send(target.res, 'signal', { from: client.cid, pid, data: body.data });
      return json(res, 200, { ok: true });
    }
    default:
      return json(res, 404, { error: 'action inconnue' });
  }
}

async function route(req, res) {
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.setHeader(k, v);
  const url = new URL(req.url, 'http://localhost');
  const { pathname } = url;
  const ip = clientIp(req);

  if (pathname === '/api/games' && req.method === 'GET') return json(res, 200, catalog());
  // Règles en vidéo : le scénario d'un jeu, rejoué par le client dans l'interface du jeu
  const dm = pathname.match(/^\/api\/demos\/([a-z]{1,16})$/);
  if (dm && req.method === 'GET') {
    const demo = DEMOS.get(dm[1]);
    if (!demo) return json(res, 404, { error: 'pas de démonstration pour ce jeu' });
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
    return res.end(demo);
  }
  if (pathname === '/api/rtc' && req.method === 'GET') {
    return json(res, 200, { iceServers: ICE_SERVERS, ...(ICE_RELAY_ONLY && { iceTransportPolicy: 'relay' }) });
  }

  if (pathname === '/api/rooms' && req.method === 'POST') {
    if (!allow('room', ip)) return tooMany(res);
    if (rooms.size >= MAX_ROOMS) return json(res, 503, { error: 'Trop de salons actifs' });
    const body = await readBody(req).catch(() => ({}));
    const r = createRoom(body.game);
    return json(res, 201, { id: r.id });
  }

  const m = pathname.match(/^\/api\/rooms\/([A-Z0-9]{6})(?:\/([a-z-]+))?$/);
  if (m) {
    const room = rooms.get(m[1]);
    if (!room) return allow('miss', ip) ? json(res, 404, { error: 'Salon introuvable' }) : tooMany(res);
    const sub = m[2];
    if (!sub && req.method === 'GET') return json(res, 200, { id: room.id });
    if (sub === 'stream' && req.method === 'GET') return handleStream(req, res, room, url, ip);
    if (sub && req.method === 'POST') {
      if (!allow('post', ip)) return tooMany(res);
      if (sub === 'voice') return await handleVoice(req, res, room);
      return await handleAction(req, res, room, sub);
    }
    return json(res, 405, { error: 'méthode non autorisée' });
  }

  if (req.method === 'GET' || req.method === 'HEAD') return serveStatic(req, res, pathname);
  res.writeHead(405).end();
}

const server = http.createServer(async (req, res) => {
  // Tout est attendu ici : aucune erreur d'une requête ne peut devenir un rejet non géré
  try {
    await route(req, res);
  } catch (err) {
    console.error(err);
    if (!res.headersSent) json(res, 500, { error: 'erreur serveur' });
    else res.end();
  }
});

// Ménage : salons abandonnés, salons vides (créés mais jamais rejoints), seaux de débit pleins
setInterval(() => {
  const now = Date.now();
  for (const [id, r] of rooms) {
    if (r.clients.size > 0) continue;
    const idle = now - r.lastActivity;
    if (idle > ROOM_TTL_MS || (r.matches === 0 && idle > EMPTY_ROOM_TTL_MS)) rooms.delete(id);
  }
  for (const [id, b] of buckets) {
    const { cap, perSec } = LIMITS[id.slice(0, id.indexOf('|'))];
    if (b.tokens + ((now - b.t) / 1000) * perSec >= cap) buckets.delete(id);
  }
}, 60 * 1000).unref();

// Filet de sécurité : un salon perdu vaut mieux que tous les salons perdus
process.on('unhandledRejection', (err) => console.error('rejet non géré', err));
process.on('uncaughtException', (err) => console.error('exception non gérée', err));

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`🃏 Pixel Table prêt sur http://localhost:${PORT}`);
  });
}

// Exporté pour les tests
module.exports = { server, rooms, createRoom, snapshot, pidFromKey, sanitize };
