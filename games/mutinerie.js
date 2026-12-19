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
  name: 'Mutinerie',
  min: 5,
  max: 10,
  pitch: 'Des mutins se cachent à bord. Qui envoies-tu en expédition ?',
  options: [
    { key: 'vigie', label: 'Vigie', min: 0, max: 1, default: 1, labels: ['Non', 'Oui'] },
  ],
  rules: [
    'Loyaux contre mutins. Les mutins (2 à 4) se connaissent, les loyaux ne savent rien.',
    'Vigie (option) : un loyal qui connaît les mutins. Il doit les trahir sans se faire repérer.',
    '5 expéditions. Le capitaine (à tour de rôle) choisit l’équipage, lui compris s’il veut.',
    'Tout le monde vote pour ou contre. Les votes sont révélés quand tous ont voté.',
    'Majorité de pour : l’équipage part. Sinon le capitaine suivant propose.',
    '5 refus d’affilée : la poudre explose, les mutins gagnent.',
    'En expédition, chaque membre joue en secret réussite ou sabotage. Les loyaux ne peuvent pas saboter.',
    'Un seul sabotage fait rater l’expédition (dès 7 joueurs, il en faut 2 à la 4e).',
    '3 réussites : les loyaux gagnent… sauf si les mutins démasquent la vigie.',
    '3 échecs : les mutins prennent le navire.',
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
  assert(SIZES[n], 'Il faut entre 5 et 10 joueurs');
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
  assert(s.phase !== 'over', 'Partie terminée');
  const me = byId(s, pid);
  assert(me, 'Tu ne joues pas cette partie');
  const online = env.online || (() => true);
  const events = [];

  switch (a.type) {
    case 'propose': {
      assert(s.phase === 'pick', 'Pas le moment de proposer un équipage');
      assert(captainId(s) === pid, 'Seul le capitaine choisit l’équipage');
      const size = s.sizes[s.quest];
      const crew = Array.isArray(a.crew) ? [...new Set(a.crew.map(str))] : [];
      assert(crew.every((id) => byId(s, id)), 'Marin inconnu');
      assert(crew.length === size, `Il faut ${size} marins dans l’équipage`);
      // garde l'ordre de la table
      s.crew = s.players.map((p) => p.id).filter((id) => crew.includes(id));
      s.votes = {};
      s.phase = 'vote';
      events.push({ type: 'propose', pid, crew: s.crew });
      return events;
    }

    case 'vote': {
      assert(s.phase === 'vote', 'Pas de vote en cours');
      assert(typeof a.yes === 'boolean', 'Vote pour ou contre');
      const first = !(pid in s.votes);
      s.votes[pid] = a.yes;
      if (first) events.push({ type: 'voted', pid });
      if (s.players.every((p) => p.id in s.votes)) resolveVote(s, events);
      return events;
    }

    case 'play': {
      assert(s.phase === 'mission', 'Pas d’expédition en cours');
      assert(s.crew.includes(pid), 'Tu ne fais pas partie de l’équipage');
      assert(!(pid in s.cards), 'Tu as déjà joué ta carte');
      assert(a.card === 'ok' || a.card === 'sabo', 'Réussite ou sabotage ?');
      assert(a.card === 'ok' || isMutin(me), 'Tu es loyal : tu ne peux pas saboter');
      s.cards[pid] = a.card;
      events.push({ type: 'played', pid });
      if (s.crew.every((id) => id in s.cards)) resolveMission(s, rng, events);
      return events;
    }

    case 'accuse': {
      assert(s.phase === 'accuse', 'Pas le moment d’accuser');
      assert(isMutin(me), 'Seuls les mutins cherchent la vigie');
      const target = byId(s, str(a.target));
      assert(target, 'Joueur inconnu');
      assert(!isMutin(target), 'C’est un mutin, pas la vigie !');
      s.accused = target.id;
      const found = target.role === 'vigie';
      events.push({ type: 'accuse', pid, target: target.id, found });
      finish(s, found ? 'mutins' : 'loyaux', found ? 'vigie' : 'expeditions', events);
      return events;
    }

    case 'afk': {
      // Débloque la partie quand des joueurs attendus sont hors ligne
      if (s.phase === 'pick') {
        assert(!online(captainId(s)), 'Le capitaine est là');
        const from = captainId(s);
        let guard = 0;
        do { nextCaptain(s); guard++; } while (!online(captainId(s)) && guard < s.players.length);
        events.push({ type: 'skipCaptain', pid: from, captain: captainId(s) });
        return events;
      }
      if (s.phase === 'vote') {
        const absent = s.players.filter((p) => !(p.id in s.votes) && !online(p.id));
        assert(absent.length, 'Personne n’est absent');
        for (const p of absent) s.votes[p.id] = true;
        events.push({ type: 'afk', pids: absent.map((p) => p.id), what: 'vote' });
        if (s.players.every((p) => p.id in s.votes)) resolveVote(s, events);
        return events;
      }
      if (s.phase === 'mission') {
        const absent = s.crew.filter((id) => !(id in s.cards) && !online(id));
        assert(absent.length, 'Personne n’est absent');
        for (const id of absent) s.cards[id] = 'ok';
        events.push({ type: 'afk', pids: absent, what: 'mission' });
        if (s.crew.every((id) => id in s.cards)) resolveMission(s, rng, events);
        return events;
      }
      if (s.phase === 'accuse') {
        assert(s.players.filter(isMutin).every((p) => !online(p.id)), 'Un mutin est là pour accuser');
        events.push({ type: 'afk', pids: s.players.filter(isMutin).map((p) => p.id), what: 'accuse' });
        finish(s, 'loyaux', 'expeditions', events);
        return events;
      }
      assert(false, 'Rien à débloquer');
    }
    // fallthrough impossible : assert lève

    default:
      assert(false, 'Action inconnue');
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
