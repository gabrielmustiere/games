// MUTINERIE
// Rôles cachés à bord d'un navire pirate. Les LOYAUX (majorité) veulent mener 3 expéditions à bien,
// les MUTINS (minorité, ils se connaissent) veulent en faire rater 3.
// Le capitaine (tournant) propose un équipage, tout le monde vote. Les membres de l'équipage jouent
// en secret RÉUSSITE ou SABOTAGE (seuls les mutins peuvent saboter) : on ne révèle que le nombre de sabotages.
// 5 refus d'affilée = victoire des mutins. Option VIGIE : un loyal connaît les mutins ; si les loyaux
// réussissent 3 expéditions, les mutins peuvent encore gagner en démasquant la vigie.
const { defaultRng, shuffle, clampInt, assert, str } = require('./common');

const MAX_REFUSALS = 5;

const meta = {
  id: 'mutinerie',
  name: 'MUTINERIE',
  min: 5,
  max: 10,
  pitch: 'DES MUTINS SE CACHENT À BORD. QUI ENVOIES-TU EN EXPÉDITION ?',
  options: [
    { key: 'vigie', label: 'VIGIE', min: 0, max: 1, default: 1, labels: ['NON', 'OUI'] },
  ],
  rules: [
    'LOYAUX CONTRE MUTINS. LES MUTINS (2 À 4) SE CONNAISSENT, LES LOYAUX NE SAVENT RIEN.',
    'VIGIE (OPTION) : UN LOYAL QUI CONNAÎT LES MUTINS. IL DOIT LES TRAHIR SANS SE FAIRE REPÉRER.',
    '5 EXPÉDITIONS. LE CAPITAINE (À TOUR DE RÔLE) CHOISIT L’ÉQUIPAGE, LUI COMPRIS S’IL VEUT.',
    'TOUT LE MONDE VOTE POUR OU CONTRE. LES VOTES SONT RÉVÉLÉS QUAND TOUS ONT VOTÉ.',
    'MAJORITÉ DE POUR : L’ÉQUIPAGE PART. SINON LE CAPITAINE SUIVANT PROPOSE.',
    '5 REFUS D’AFFILÉE : LA POUDRE EXPLOSE, LES MUTINS GAGNENT.',
    'EN EXPÉDITION, CHAQUE MEMBRE JOUE EN SECRET RÉUSSITE OU SABOTAGE. LES LOYAUX NE PEUVENT PAS SABOTER.',
    'UN SEUL SABOTAGE FAIT RATER L’EXPÉDITION (DÈS 7 JOUEURS, IL EN FAUT 2 À LA 4E).',
    '3 RÉUSSITES : LES LOYAUX GAGNENT... SAUF SI LES MUTINS DÉMASQUENT LA VIGIE.',
    '3 ÉCHECS : LES MUTINS PRENNENT LE NAVIRE.',
  ],
};

// Taille des équipages, par nombre de joueurs
const SIZES = {
  5: [2, 3, 2, 3, 3],
  6: [2, 3, 4, 3, 4],
  7: [2, 3, 3, 4, 4],
  8: [3, 4, 4, 5, 5],
  9: [3, 4, 4, 5, 5],
  10: [3, 4, 4, 5, 5],
};
const mutinyCount = (n) => (n <= 6 ? 2 : n <= 9 ? 3 : 4);
// Nombre de sabotages qui font rater l'expédition q (0..4)
const needed = (n, q) => (n >= 7 && q === 3 ? 2 : 1);

function create(seats, opts = {}, rng = defaultRng) {
  const n = seats.length;
  assert(SIZES[n], 'IL FAUT ENTRE 5 ET 10 JOUEURS');
  const vigie = clampInt(opts.vigie, 0, 1, 1) === 1;
  const roles = Array(n).fill('loyal');
  for (let i = 0; i < mutinyCount(n); i++) roles[i] = 'mutin';
  if (vigie) roles[mutinyCount(n)] = 'vigie';
  shuffle(roles, rng);
  return {
    players: seats.map((p, i) => ({ id: p.id, role: roles[i] })),
    vigie,
    sizes: SIZES[n],
    quest: 0, // expédition en cours (0..4)
    results: [], // { ok, sabotages, need, cards (mélangées), crew }
    captain: rng(n),
    refusals: 0,
    phase: 'pick', // pick | vote | mission | accuse | over
    crew: [],
    votes: {}, // pid -> true/false (secret tant que tous n'ont pas voté)
    cards: {}, // pid -> 'ok' | 'sabo' (secret)
    lastVote: null, // { quest, captain, crew, votes, approved }
    history: [], // tous les votes, pour déduire
    accused: null,
    side: null, // 'loyaux' | 'mutins'
    reason: null,
    winners: null,
  };
}

const byId = (s, pid) => s.players.find((p) => p.id === pid);
const isMutin = (p) => p.role === 'mutin';
const captainId = (s) => s.players[s.captain].id;
const score = (s) => ({
  ok: s.results.filter((r) => r.ok).length,
  ko: s.results.filter((r) => !r.ok).length,
});

function finish(s, side, reason, events) {
  s.phase = 'over';
  s.side = side;
  s.reason = reason;
  s.winners = s.players.filter((p) => (side === 'mutins') === isMutin(p)).map((p) => p.id);
  events.push({ type: 'over', winners: s.winners, side, reason });
}

function nextCaptain(s) {
  s.captain = (s.captain + 1) % s.players.length;
  s.crew = [];
  s.votes = {};
  s.phase = 'pick';
}

function resolveVote(s, events) {
  const yes = s.players.filter((p) => s.votes[p.id]).length;
  const approved = yes * 2 > s.players.length;
  s.lastVote = { quest: s.quest, captain: captainId(s), crew: [...s.crew], votes: { ...s.votes }, approved };
  s.history.push(s.lastVote);
  s.votes = {};
  if (approved) {
    s.refusals = 0;
    s.phase = 'mission';
    s.cards = {};
    events.push({ type: 'voteResult', approved, yes, votes: s.lastVote.votes, refusals: 0 });
    return;
  }
  s.refusals++;
  events.push({ type: 'voteResult', approved, yes, votes: s.lastVote.votes, refusals: s.refusals });
  if (s.refusals >= MAX_REFUSALS) {
    finish(s, 'mutins', 'refus', events);
    return;
  }
  nextCaptain(s);
}

function resolveMission(s, rng, events) {
  const list = s.crew.map((pid) => s.cards[pid]);
  const sabotages = list.filter((c) => c === 'sabo').length;
  const need = needed(s.players.length, s.quest);
  const ok = sabotages < need;
  // les cartes sont mélangées : on ne sait pas qui a saboté
  s.results.push({ ok, sabotages, need, cards: shuffle([...list], rng), crew: [...s.crew] });
  s.cards = {};
  events.push({ type: 'mission', quest: s.quest, ok, sabotages });
  const sc = score(s);
  if (sc.ko >= 3) return finish(s, 'mutins', 'sabotages', events);
  if (sc.ok >= 3) {
    if (s.vigie) {
      s.phase = 'accuse';
      s.crew = [];
      events.push({ type: 'hunt' });
      return;
    }
    return finish(s, 'loyaux', 'expeditions', events);
  }
  s.quest++;
  nextCaptain(s);
}

function act(s, pid, a, rng = defaultRng, env = {}) {
  assert(s.phase !== 'over', 'PARTIE TERMINÉE');
  const me = byId(s, pid);
  assert(me, 'TU NE JOUES PAS CETTE PARTIE');
  const online = env.online || (() => true);
  const events = [];

  switch (a.type) {
    case 'propose': {
      assert(s.phase === 'pick', 'PAS LE MOMENT DE PROPOSER UN ÉQUIPAGE');
      assert(captainId(s) === pid, 'SEUL LE CAPITAINE CHOISIT L’ÉQUIPAGE');
      const size = s.sizes[s.quest];
      const crew = Array.isArray(a.crew) ? [...new Set(a.crew.map(str))] : [];
      assert(crew.every((id) => byId(s, id)), 'MARIN INCONNU');
      assert(crew.length === size, `IL FAUT ${size} MARINS DANS L’ÉQUIPAGE`);
      // garde l'ordre de la table
      s.crew = s.players.map((p) => p.id).filter((id) => crew.includes(id));
      s.votes = {};
      s.phase = 'vote';
      events.push({ type: 'propose', pid, crew: s.crew });
      return events;
    }

    case 'vote': {
      assert(s.phase === 'vote', 'PAS DE VOTE EN COURS');
      assert(typeof a.yes === 'boolean', 'VOTE POUR OU CONTRE');
      const first = !(pid in s.votes);
      s.votes[pid] = a.yes;
      if (first) events.push({ type: 'voted', pid });
      if (s.players.every((p) => p.id in s.votes)) resolveVote(s, events);
      return events;
    }

    case 'play': {
      assert(s.phase === 'mission', 'PAS D’EXPÉDITION EN COURS');
      assert(s.crew.includes(pid), 'TU NE FAIS PAS PARTIE DE L’ÉQUIPAGE');
      assert(!(pid in s.cards), 'TU AS DÉJÀ JOUÉ TA CARTE');
      assert(a.card === 'ok' || a.card === 'sabo', 'RÉUSSITE OU SABOTAGE ?');
      assert(a.card === 'ok' || isMutin(me), 'TU ES LOYAL : TU NE PEUX PAS SABOTER');
      s.cards[pid] = a.card;
      events.push({ type: 'played', pid });
      if (s.crew.every((id) => id in s.cards)) resolveMission(s, rng, events);
      return events;
    }

    case 'accuse': {
      assert(s.phase === 'accuse', 'PAS LE MOMENT D’ACCUSER');
      assert(isMutin(me), 'SEULS LES MUTINS CHERCHENT LA VIGIE');
      const target = byId(s, str(a.target));
      assert(target, 'JOUEUR INCONNU');
      assert(!isMutin(target), 'C’EST UN MUTIN, PAS LA VIGIE !');
      s.accused = target.id;
      const found = target.role === 'vigie';
      events.push({ type: 'accuse', pid, target: target.id, found });
      finish(s, found ? 'mutins' : 'loyaux', found ? 'vigie' : 'expeditions', events);
      return events;
    }

    case 'afk': {
      // Débloque la partie quand des joueurs attendus sont hors ligne
      if (s.phase === 'pick') {
        assert(!online(captainId(s)), 'LE CAPITAINE EST LÀ');
        const from = captainId(s);
        let guard = 0;
        do { nextCaptain(s); guard++; } while (!online(captainId(s)) && guard < s.players.length);
        events.push({ type: 'skipCaptain', pid: from, captain: captainId(s) });
        return events;
      }
      if (s.phase === 'vote') {
        const absent = s.players.filter((p) => !(p.id in s.votes) && !online(p.id));
        assert(absent.length, 'PERSONNE N’EST ABSENT');
        for (const p of absent) s.votes[p.id] = true;
        events.push({ type: 'afk', pids: absent.map((p) => p.id), what: 'vote' });
        if (s.players.every((p) => p.id in s.votes)) resolveVote(s, events);
        return events;
      }
      if (s.phase === 'mission') {
        const absent = s.crew.filter((id) => !(id in s.cards) && !online(id));
        assert(absent.length, 'PERSONNE N’EST ABSENT');
        for (const id of absent) s.cards[id] = 'ok';
        events.push({ type: 'afk', pids: absent, what: 'mission' });
        if (s.crew.every((id) => id in s.cards)) resolveMission(s, rng, events);
        return events;
      }
      if (s.phase === 'accuse') {
        assert(s.players.filter(isMutin).every((p) => !online(p.id)), 'UN MUTIN EST LÀ POUR ACCUSER');
        events.push({ type: 'afk', pids: s.players.filter(isMutin).map((p) => p.id), what: 'accuse' });
        finish(s, 'loyaux', 'expeditions', events);
        return events;
      }
      assert(false, 'RIEN À DÉBLOQUER');
    }
    // fallthrough impossible : assert lève

    default:
      assert(false, 'ACTION INCONNUE');
  }
  return events;
}

function view(s, pid) {
  const me = byId(s, pid);
  const over = s.phase === 'over';
  // mutins et vigie connaissent les mutins ; à la fin, tout le monde voit tout
  const knowsMutins = me && (isMutin(me) || me.role === 'vigie');
  const roleSeen = (p) => {
    if (over) return p.role;
    if (me && p.id === pid) return p.role;
    if (knowsMutins && isMutin(p)) return 'mutin';
    return null;
  };
  return {
    phase: s.phase,
    n: s.players.length,
    vigie: s.vigie,
    sizes: s.sizes,
    double: s.sizes.map((_, q) => needed(s.players.length, q)),
    quest: s.quest,
    captain: captainId(s),
    refusals: s.refusals,
    maxRefusals: MAX_REFUSALS,
    crew: s.crew,
    myRole: me ? me.role : null,
    canSabotage: !!me && isMutin(me),
    players: s.players.map((p) => ({
      id: p.id,
      role: roleSeen(p),
      voted: s.phase === 'vote' ? p.id in s.votes : false,
      played: s.phase === 'mission' && s.crew.includes(p.id) ? p.id in s.cards : false,
    })),
    myVote: s.phase === 'vote' && me && pid in s.votes ? s.votes[pid] : null,
    myCard: s.phase === 'mission' && me && pid in s.cards ? s.cards[pid] : null,
    results: s.results.map((r) => ({ ok: r.ok, sabotages: r.sabotages, need: r.need, cards: r.cards, crew: r.crew })),
    lastVote: s.lastVote,
    history: s.history,
    score: score(s),
    accused: s.accused,
    side: s.side,
    reason: s.reason,
    winners: s.winners,
  };
}

const isOver = (s) => s.phase === 'over';

module.exports = { meta, create, act, view, isOver, SIZES, mutinyCount, needed };
