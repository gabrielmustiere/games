// FRÉQUENCE
// Radio pixel : un ÉMETTEUR voit une fréquence secrète (0 à 100) sur un spectre à deux extrêmes
// (« GLACÉ ↔ BRÛLANT »…). Il donne un indice libre, les autres tournent ensemble le bouton
// de réglage et verrouillent l'aiguille. Plus elle est proche de la cible, plus on marque.
// COOP : tout le monde ensemble sur un nombre de manches. ÉQUIPES : deux équipes en alternance,
// l'adverse parie GAUCHE / DROITE, la première à 10 points gagne.
const { defaultRng, clampInt, assert, cleanText, GameError, num } = require('./common');
const SPECTRES = require('./data/frequence-spectres');

const TEAM_NAMES = ['ONDES COURTES', 'ONDES LONGUES'];
const GOAL = 10; // points pour gagner en mode équipes
const CLUE_MAX = 30;
const ZONES = [{ max: 3, pts: 4 }, { max: 8, pts: 3 }, { max: 13, pts: 2 }];
const RATINGS = [
  [0.9, 'STUDIO PARFAIT'],
  [0.75, 'HAUTE FIDÉLITÉ'],
  [0.6, 'BONNE RÉCEPTION'],
  [0.45, 'SIGNAL FAIBLE'],
  [0.3, 'GRÉSILLEMENTS'],
  [0, 'ONDES BROUILLÉES'],
];

const meta = {
  id: 'frequence',
  name: 'FRÉQUENCE',
  min: 2,
  max: 10,
  pitch: 'UN INDICE, UN BOUTON À TOURNER : TROUVEZ LA FRÉQUENCE CACHÉE.',
  options: [
    { key: 'mode', label: 'MODE', min: 0, max: 1, default: 0, labels: ['COOP', 'ÉQUIPES'] },
    { key: 'rounds', label: 'MANCHES (COOP)', min: 4, max: 15, default: 8 },
  ],
  rules: [
    'À CHAQUE MANCHE, UN ÉMETTEUR (À TOUR DE RÔLE) VOIT UNE FRÉQUENCE SECRÈTE ENTRE LES DEUX EXTRÊMES DU SPECTRE.',
    'IL ÉCRIT UN INDICE LIBRE QUI, SELON LUI, SE SITUE À CET ENDROIT DU SPECTRE. IL PEUT CHANGER DE SPECTRE UNE FOIS.',
    'LES AUTRES DISCUTENT ET TOURNENT ENSEMBLE LE BOUTON (GLISSER OU FLÈCHES), PUIS QUELQU’UN VERROUILLE L’AIGUILLE.',
    'ÉCART ≤ 3 : 4 PTS · ≤ 8 : 3 PTS · ≤ 13 : 2 PTS · AU-DELÀ : 0.',
    'COOP : TOUT LE MONDE JOUE ENSEMBLE. 60 % DU SCORE MAXIMUM POUR GAGNER.',
    'ÉQUIPES (4+) : ONDES COURTES CONTRE ONDES LONGUES, EN ALTERNANCE. APRÈS LE VERROUILLAGE, L’ÉQUIPE ADVERSE PARIE : CIBLE À GAUCHE OU À DROITE ? +1 SI ELLE A RAISON.',
    'ÉQUIPES : LA PREMIÈRE À 10 POINTS GAGNE. ÉGALITÉ À 10 OU PLUS : ON JOUE UNE MANCHE DE PLUS.',
    'L’ÉMETTEUR NE DOIT NI DONNER DE NOMBRE NI COMMENTER LE RÉGLAGE !',
  ],
};

function pointsFor(dial, target) {
  const d = Math.abs(dial - target);
  for (const z of ZONES) if (d <= z.max) return z.pts;
  return 0;
}

function rating(score, max) {
  const r = max ? score / max : 0;
  return RATINGS.find(([min]) => r >= min)[1];
}

function create(seats, opts = {}, rng = defaultRng) {
  const mode = clampInt(opts.mode, 0, 1, 0) === 1 ? 'teams' : 'coop';
  if (mode === 'teams' && seats.length < 4) throw new GameError('MODE ÉQUIPES : IL FAUT AU MOINS 4 JOUEURS');
  const s = {
    mode,
    rounds: clampInt(opts.rounds, 4, 15, 8),
    players: seats.map((p, i) => ({ id: p.id, team: mode === 'teams' ? i % 2 : null })),
    teams: mode === 'teams' ? TEAM_NAMES.map((name) => ({ name, score: 0 })) : null,
    score: 0, // score commun (coop)
    round: 0,
    activeTeam: mode === 'teams' ? rng(2) : null,
    next: mode === 'teams' ? [0, 0] : rng(seats.length), // prochain émetteur (index dans l'équipe / dans la table)
    emitter: null,
    phase: 'clue',
    spectrum: null,
    used: [],
    rerolled: false,
    target: null,
    clue: null,
    dial: 50,
    dialBy: null,
    bet: null,
    betBy: null,
    result: null,
    history: [],
    winners: null,
  };
  startRound(s, rng);
  return s;
}

const byId = (s, pid) => s.players.find((p) => p.id === pid);
const members = (s, team) => s.players.filter((p) => p.team === team).map((p) => p.id);

function pickSpectrum(s, rng) {
  if (s.used.length >= SPECTRES.length) s.used = [];
  const free = SPECTRES.map((_, i) => i).filter((i) => !s.used.includes(i));
  const i = free[rng(free.length)];
  s.used.push(i);
  s.spectrum = i;
}

// Émetteur suivant : rotation dans la table (coop) ou dans l'équipe active (équipes)
function nextEmitter(s) {
  if (s.mode === 'coop') {
    const id = s.players[s.next % s.players.length].id;
    s.next = (s.next + 1) % s.players.length;
    return id;
  }
  const team = members(s, s.activeTeam);
  const id = team[s.next[s.activeTeam] % team.length];
  s.next[s.activeTeam] = (s.next[s.activeTeam] + 1) % team.length;
  return id;
}

function startRound(s, rng) {
  s.round++;
  if (s.mode === 'teams' && s.round > 1) s.activeTeam = 1 - s.activeTeam;
  s.emitter = nextEmitter(s);
  s.phase = 'clue';
  pickSpectrum(s, rng);
  s.rerolled = false;
  s.target = rng(101);
  s.clue = null;
  s.dial = 50;
  s.dialBy = null;
  s.bet = null;
  s.betBy = null;
  s.result = null;
}

// Qui tourne le bouton : tout le monde sauf l'émetteur (coop), son équipe sauf lui (équipes)
function guessers(s) {
  return s.players
    .filter((p) => p.id !== s.emitter && (s.mode === 'coop' || p.team === s.activeTeam))
    .map((p) => p.id);
}
const bettors = (s) => (s.mode === 'teams' ? members(s, 1 - s.activeTeam) : []);

function resolve(s, events) {
  const pts = pointsFor(s.dial, s.target);
  let betOk = null;
  if (s.mode === 'coop') s.score += pts;
  else {
    s.teams[s.activeTeam].score += pts;
    if (s.bet) {
      betOk = (s.bet === 'left' && s.target < s.dial) || (s.bet === 'right' && s.target > s.dial);
      if (betOk) s.teams[1 - s.activeTeam].score += 1;
    }
  }
  const [left, right] = SPECTRES[s.spectrum];
  s.result = { target: s.target, dial: s.dial, gap: Math.abs(s.dial - s.target), pts, bet: s.bet, betBy: s.betBy, betOk };
  s.history.push({
    round: s.round, left, right, clue: s.clue, emitter: s.emitter, team: s.activeTeam,
    target: s.target, dial: s.dial, pts, bet: s.bet, betOk,
  });
  s.phase = 'reveal';
  events.push({ type: 'reveal', ...s.result, team: s.activeTeam });

  // fin de partie ?
  if (s.mode === 'coop') {
    if (s.round >= s.rounds) {
      const max = s.rounds * 4;
      s.winners = s.score >= Math.ceil(max * 0.6) ? s.players.map((p) => p.id) : [];
      s.phase = 'over';
    }
  } else {
    const [a, b] = s.teams.map((t) => t.score);
    if (Math.max(a, b) >= GOAL && a !== b) {
      s.winners = members(s, a > b ? 0 : 1);
      s.phase = 'over';
    }
  }
  if (s.phase === 'over') events.push({ type: 'over', winners: s.winners });
}

function act(s, pid, a, rng = defaultRng, env = {}) {
  assert(s.phase !== 'over', 'PARTIE TERMINÉE');
  const me = byId(s, pid);
  assert(me, 'TU NE JOUES PAS CETTE PARTIE');
  const online = env.online || (() => true);
  const events = [];

  switch (a.type) {
    case 'reroll': {
      assert(s.phase === 'clue', 'TROP TARD POUR CHANGER DE SPECTRE');
      assert(pid === s.emitter, 'SEUL L’ÉMETTEUR CHANGE DE SPECTRE');
      assert(!s.rerolled, 'UN SEUL CHANGEMENT DE SPECTRE PAR MANCHE');
      s.rerolled = true;
      pickSpectrum(s, rng);
      return [{ type: 'reroll', pid }];
    }

    case 'clue': {
      assert(s.phase === 'clue', 'L’INDICE EST DÉJÀ DONNÉ');
      assert(pid === s.emitter, 'CE N’EST PAS TOI L’ÉMETTEUR');
      const clue = cleanText(a.clue, CLUE_MAX);
      assert(clue.length > 0, 'ÉCRIS UN INDICE');
      s.clue = clue;
      s.phase = 'guess';
      return [{ type: 'clue', pid, clue }];
    }

    case 'dial': {
      assert(s.phase === 'guess', 'PAS LE MOMENT DE RÉGLER');
      assert(guessers(s).includes(pid), pid === s.emitter ? 'L’ÉMETTEUR NE TOUCHE PAS AU BOUTON' : 'C’EST À L’AUTRE ÉQUIPE DE RÉGLER');
      const pos = Math.round(num(a.pos));
      assert(Number.isFinite(pos), 'POSITION INVALIDE');
      s.dial = Math.min(100, Math.max(0, pos));
      s.dialBy = pid;
      return [{ type: 'dial', pid, pos: s.dial }];
    }

    case 'lock': {
      assert(s.phase === 'guess', 'PAS LE MOMENT DE VERROUILLER');
      const g = guessers(s);
      // si tous ceux qui règlent sont partis, n'importe quel joueur peut verrouiller à leur place
      assert(g.includes(pid) || !g.some(online), pid === s.emitter ? 'L’ÉMETTEUR NE VERROUILLE PAS' : 'C’EST À L’AUTRE ÉQUIPE DE VERROUILLER');
      events.push({ type: 'lock', pid, dial: s.dial });
      // en équipes, l'adversaire parie, sauf si l'aiguille est pile dans la zone à 4 (rien à parier)
      if (s.mode === 'teams' && pointsFor(s.dial, s.target) < 4) {
        s.phase = 'bet';
        return events;
      }
      resolve(s, events);
      return events;
    }

    case 'bet': {
      assert(s.phase === 'bet', 'PAS LE MOMENT DE PARIER');
      assert(bettors(s).includes(pid), 'C’EST L’ÉQUIPE ADVERSE QUI PARIE');
      assert(a.side === 'left' || a.side === 'right', 'GAUCHE OU DROITE ?');
      s.bet = a.side;
      s.betBy = pid;
      events.push({ type: 'bet', pid, side: a.side });
      resolve(s, events);
      return events;
    }

    case 'skip': {
      // un absent bloque : l'émetteur hors ligne passe la main, ou l'équipe adverse hors ligne ne parie pas
      if (s.phase === 'clue') {
        assert(!online(s.emitter), 'L’ÉMETTEUR EST LÀ : ATTENDS SON INDICE');
        const from = s.emitter;
        // le suivant dans la rotation, en sautant les autres absents si possible
        const pool = s.mode === 'coop' ? s.players.length : members(s, s.activeTeam).length;
        for (let i = 0; i < pool; i++) {
          s.emitter = nextEmitter(s);
          if (s.emitter !== from && online(s.emitter)) break;
        }
        s.target = rng(101);
        pickSpectrum(s, rng);
        s.rerolled = false;
        return [{ type: 'skip', pid, from, to: s.emitter }];
      }
      if (s.phase === 'bet') {
        assert(!bettors(s).some(online), 'L’ÉQUIPE ADVERSE EST LÀ : ATTENDS SON PARI');
        events.push({ type: 'skip', pid, bet: true });
        resolve(s, events);
        return events;
      }
      assert(false, 'RIEN À PASSER');
      break;
    }

    case 'next': {
      assert(s.phase === 'reveal', 'LA MANCHE N’EST PAS FINIE');
      startRound(s, rng);
      return [{ type: 'round', round: s.round, emitter: s.emitter, team: s.activeTeam }];
    }

    default:
      assert(false, 'ACTION INCONNUE');
  }
  return events;
}

function view(s, pid) {
  const revealed = s.phase === 'reveal' || s.phase === 'over';
  const [left, right] = SPECTRES[s.spectrum];
  const max = s.rounds * 4;
  return {
    phase: s.phase,
    mode: s.mode,
    round: s.round,
    rounds: s.mode === 'coop' ? s.rounds : null,
    goal: s.mode === 'teams' ? GOAL : null,
    score: s.score,
    maxScore: s.mode === 'coop' ? max : null,
    // appréciation en cours (coop), calculée sur les manches jouées
    rating: s.mode === 'coop' ? rating(s.score, (revealed ? s.round : s.round - 1) * 4) : null,
    finalRating: s.mode === 'coop' && s.phase === 'over' ? rating(s.score, max) : null,
    need: s.mode === 'coop' ? Math.ceil(max * 0.6) : null,
    players: s.players.map((p) => ({ id: p.id, team: p.team })),
    teams: s.teams && s.teams.map((t, i) => ({ ...t, members: members(s, i) })),
    activeTeam: s.activeTeam,
    emitter: s.emitter,
    spectrum: [left, right],
    canReroll: s.phase === 'clue' && pid === s.emitter && !s.rerolled,
    clue: s.clue,
    dial: s.dial,
    dialBy: s.dialBy,
    guessers: guessers(s),
    bettors: bettors(s),
    bet: s.bet,
    betBy: s.betBy,
    // la cible : seulement l'émetteur avant la révélation, tout le monde après
    target: revealed || pid === s.emitter ? s.target : null,
    result: s.result,
    zones: ZONES,
    history: s.history,
    winners: s.winners,
  };
}

const isOver = (s) => s.phase === 'over';

module.exports = { meta, create, act, view, isOver, pointsFor, SPECTRES, GOAL };
