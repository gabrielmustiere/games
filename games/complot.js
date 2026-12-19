// COMPLOT
// Intrigues à la cour d'un royaume : chacun a 2 personnages cachés (ses 2 influences) et de l'or.
// À son tour on fait UNE action. Les actions de personnage peuvent être du bluff : n'importe qui peut
// contester. Certaines actions peuvent être contrées par un personnage, et un contre se conteste aussi.
// Perdre une influence = révéler une de ses cartes. Sans carte cachée, on est éliminé. Le dernier gagne.
const { defaultRng, shuffle, assert, num, str } = require('./common');

const ROLES = ['tresorier', 'empoisonneuse', 'corsaire', 'alchimiste', 'garde'];
const ROLE_NAMES = {
  tresorier: 'TRÉSORIER',
  empoisonneuse: 'EMPOISONNEUSE',
  corsaire: 'CORSAIRE',
  alchimiste: 'ALCHIMISTE',
  garde: 'GARDE ROYAL',
};
const COPIES = 3;
const FORCED_AT = 10; // à 10 pièces ou plus en début de tour : révolte obligatoire

// claim : personnage annoncé (contestable) · blockers : qui peut contrer · blockRoles : avec quel personnage
const ACTIONS = {
  revenu: { name: 'Complot', cost: 0, claim: null, target: false },
  collecte: { name: 'COLLECTE', cost: 0, claim: null, target: false, blockers: 'all', blockRoles: ['tresorier'] },
  revolte: { name: 'RÉVOLTE', cost: 7, claim: null, target: true },
  impot: { name: 'IMPÔT', cost: 0, claim: 'tresorier', target: false },
  poison: { name: 'POISON', cost: 3, claim: 'empoisonneuse', target: true, blockers: 'target', blockRoles: ['garde'] },
  pillage: { name: 'PILLAGE', cost: 0, claim: 'corsaire', target: true, blockers: 'target', blockRoles: ['corsaire', 'alchimiste'] },
  transmutation: { name: 'TRANSMUTATION', cost: 0, claim: 'alchimiste', target: false },
};

const meta = {
  id: 'complot',
  name: 'COMPLOT',
  min: 2,
  max: 6,
  pitch: 'Bluffe sur tes personnages, conteste les menteurs, sois le dernier à la cour.',
  options: [],
  rules: [
    '2 personnages cachés (tes 2 influences) et 2 pièces d’or. Le dernier en jeu gagne.',
    'À ton tour, une action. Revenu : +1. Collecte : +2. Révolte : paie 7, la cible perd une influence.',
    'Trésorier : impôt +3. Empoisonneuse : poison (paie 3), la cible perd une influence.',
    'Corsaire : pillage, prends 2 or à la cible. Alchimiste : transmutation, pioche 2 cartes et garde ce que tu veux.',
    'Contres : Trésorier contre la collecte. Garde royal contre le poison. Corsaire ou Alchimiste contrent le pillage.',
    'Tu peux annoncer un personnage que tu n’as pas : c’est du bluff !',
    'Contester : si l’autre avait le personnage, il le montre, en repioche un, et c’est toi qui perds une influence. Sinon il perd une influence et son coup est annulé.',
    'Perdre une influence : tu révèles une de tes cartes, au choix. 2 cartes révélées : éliminé.',
    'À 10 pièces ou plus, révolte obligatoire. L’or du poison est perdu même si le coup échoue.',
  ],
};

const byId = (s, pid) => s.players.find((p) => p.id === pid);
const alive = (s) => s.players.filter((p) => p.alive);
const hiddenIdx = (p) => p.cards.map((c, i) => (c.revealed ? -1 : i)).filter((i) => i >= 0);
const hasRole = (p, role) => p.cards.some((c) => !c.revealed && c.role === role);

function create(seats, opts = {}, rng = defaultRng) {
  const deck = shuffle(ROLES.flatMap((r) => Array(COPIES).fill(r)), rng);
  const first = rng(seats.length);
  const s = {
    players: seats.map((p, i) => ({
      id: p.id,
      gold: seats.length === 2 && i === first ? 1 : 2,
      alive: true,
      cards: deck.splice(0, 2).map((role) => ({ role, revealed: false })),
    })),
    deck,
    turn: seats[first].id,
    phase: 'action',
    pending: null, // action en cours : { actor, action, target, claim, stage, passed[], block, options, keep }
    losses: [], // joueurs qui doivent perdre une influence, dans l'ordre : [{ pid }]
    log: [],
    winners: null,
  };
  return s;
}

// Qui doit encore répondre dans la fenêtre de réaction en cours
function waitingFor(s) {
  const pd = s.pending;
  if (!pd) return [];
  const others = (except) => alive(s).filter((p) => p.id !== except && !pd.passed.includes(p.id)).map((p) => p.id);
  switch (pd.stage) {
    case 'challenge':
      return others(pd.actor);
    case 'block': {
      const def = ACTIONS[pd.action];
      if (def.blockers === 'all') return others(pd.actor);
      const t = byId(s, pd.target);
      return t && t.alive && !pd.passed.includes(t.id) ? [t.id] : [];
    }
    case 'challengeBlock':
      return others(pd.block.pid);
    default:
      return [];
  }
}

function reveal(s, p, i, ev) {
  p.cards[i].revealed = true;
  ev.push({ type: 'lose', pid: p.id, role: p.cards[i].role });
  if (!hiddenIdx(p).length) {
    p.alive = false;
    p.gold = 0;
    ev.push({ type: 'eliminated', pid: p.id });
  }
}

function finish(s, ev) {
  s.phase = 'over';
  s.pending = null;
  s.losses = [];
  s.turn = null;
  s.winners = alive(s).map((p) => p.id);
  ev.push({ type: 'over', winners: s.winners });
}

function endTurn(s, ev) {
  const n = s.players.length;
  let i = s.players.findIndex((p) => p.id === s.turn);
  do i = (i + 1) % n; while (!s.players[i].alive);
  s.turn = s.players[i].id;
  s.phase = 'action';
  ev.push({ type: 'turn', pid: s.turn });
}

function resolve(s, pd, ev) {
  const actor = byId(s, pd.actor);
  const target = pd.target ? byId(s, pd.target) : null;
  pd.stage = 'done';
  if (!actor.alive) return;
  switch (pd.action) {
    case 'revenu':
    case 'collecte':
    case 'impot': {
      const amount = { revenu: 1, collecte: 2, impot: 3 }[pd.action];
      actor.gold += amount;
      ev.push({ type: 'gain', pid: actor.id, amount, action: pd.action });
      break;
    }
    case 'revolte':
    case 'poison':
      if (target.alive) {
        s.losses.push({ pid: target.id });
        ev.push({ type: 'hit', pid: actor.id, target: target.id, action: pd.action });
      }
      break;
    case 'pillage':
      if (target.alive) {
        const amount = Math.min(2, target.gold);
        target.gold -= amount;
        actor.gold += amount;
        ev.push({ type: 'steal', pid: actor.id, target: target.id, amount });
      }
      break;
    case 'transmutation': {
      const drawn = s.deck.splice(0, 2);
      pd.keep = hiddenIdx(actor).length;
      pd.options = [...hiddenIdx(actor).map((i) => actor.cards[i].role), ...drawn];
      pd.stage = 'exchange';
      break;
    }
    default:
      break;
  }
}

// Fait avancer la partie jusqu'à la prochaine décision d'un joueur
function step(s, ev, rng) {
  for (;;) {
    if (alive(s).length <= 1) { finish(s, ev); return; }
    const loss = s.losses[0];
    if (loss) {
      const p = byId(s, loss.pid);
      const hidden = p.alive ? hiddenIdx(p) : [];
      if (hidden.length === 0) { s.losses.shift(); continue; }
      if (hidden.length === 1) { reveal(s, p, hidden[0], ev); s.losses.shift(); continue; }
      s.phase = 'lose';
      return;
    }
    const pd = s.pending;
    if (!pd) { endTurn(s, ev); return; }
    const def = ACTIONS[pd.action];
    switch (pd.stage) {
      case 'challenge':
        if (waitingFor(s).length) { s.phase = 'challenge'; return; }
        pd.stage = def.blockers ? 'block' : 'resolve';
        pd.passed = [];
        continue;
      case 'block':
        if (waitingFor(s).length) { s.phase = 'block'; return; }
        pd.stage = 'resolve';
        continue;
      case 'challengeBlock':
        if (waitingFor(s).length) { s.phase = 'challengeBlock'; return; }
        ev.push({ type: 'blocked', pid: pd.block.pid, role: pd.block.role, actor: pd.actor, action: pd.action });
        pd.stage = 'done';
        continue;
      case 'resolve':
        resolve(s, pd, ev);
        continue;
      case 'exchange':
        s.phase = 'exchange';
        return;
      default: // done
        s.pending = null;
        endTurn(s, ev);
        return;
    }
  }
}

// Le personnage contesté est montré, remis dans la pioche, et remplacé par une nouvelle carte
function swapProof(s, p, role, rng) {
  const i = p.cards.findIndex((c) => !c.revealed && c.role === role);
  s.deck.push(role);
  shuffle(s.deck, rng);
  p.cards[i].role = s.deck.shift();
}

function declare(s, me, a, ev) {
  assert(s.phase === 'action', 'PAS LE MOMENT DE CHOISIR UNE ACTION');
  assert(s.turn === me.id, 'CE N’EST PAS TON TOUR');
  const def = Object.hasOwn(ACTIONS, str(a.action)) ? ACTIONS[str(a.action)] : null;
  assert(def, 'ACTION INCONNUE');
  if (me.gold >= FORCED_AT) assert(a.action === 'revolte', '10 PIÈCES OU PLUS : RÉVOLTE OBLIGATOIRE');
  assert(me.gold >= def.cost, `IL FAUT ${def.cost} PIÈCES`);
  let target = null;
  if (def.target) {
    const t = byId(s, a.target);
    assert(t && t.id !== me.id && t.alive, 'CHOISIS UNE CIBLE EN JEU');
    if (a.action === 'pillage') assert(t.gold > 0, 'CETTE CIBLE N’A PAS D’OR');
    target = t.id;
  }
  me.gold -= def.cost;
  s.pending = {
    actor: me.id,
    action: a.action,
    target,
    claim: def.claim,
    stage: def.claim ? 'challenge' : def.blockers ? 'block' : 'resolve',
    passed: [],
    block: null,
    options: null,
    keep: 0,
  };
  ev.push({ type: 'declare', pid: me.id, action: a.action, target, claim: def.claim, cost: def.cost });
}

function challenge(s, me, ev, rng) {
  const pd = s.pending;
  const onBlock = s.phase === 'challengeBlock';
  const claimant = byId(s, onBlock ? pd.block.pid : pd.actor);
  const role = onBlock ? pd.block.role : pd.claim;
  const truth = hasRole(claimant, role);
  ev.push({ type: 'challenge', pid: me.id, target: claimant.id, role, truth, onBlock });
  if (truth) {
    swapProof(s, claimant, role, rng);
    s.losses.push({ pid: me.id });
    if (onBlock) {
      ev.push({ type: 'blocked', pid: claimant.id, role, actor: pd.actor, action: pd.action });
      pd.stage = 'done';
    } else {
      pd.stage = ACTIONS[pd.action].blockers ? 'block' : 'resolve';
      pd.passed = [];
    }
  } else {
    s.losses.push({ pid: claimant.id });
    if (onBlock) {
      pd.block = null;
      pd.stage = 'resolve';
    } else {
      pd.stage = 'done';
    }
  }
}

// Choix par défaut à la place des joueurs absents
function afk(s, ev, online, rng) {
  const pd = s.pending;
  if (['challenge', 'block', 'challengeBlock'].includes(s.phase)) {
    const gone = waitingFor(s).filter((id) => !online(id));
    assert(gone.length, 'PERSONNE N’EST ABSENT');
    pd.passed.push(...gone);
    ev.push({ type: 'afk', pids: gone });
    return;
  }
  if (s.phase === 'lose') {
    const p = byId(s, s.losses[0].pid);
    assert(!online(p.id), 'PERSONNE N’EST ABSENT');
    ev.push({ type: 'afk', pids: [p.id] });
    reveal(s, p, hiddenIdx(p)[0], ev);
    s.losses.shift();
    return;
  }
  if (s.phase === 'exchange') {
    assert(!online(pd.actor), 'PERSONNE N’EST ABSENT');
    ev.push({ type: 'afk', pids: [pd.actor] });
    s.deck.push(...pd.options.slice(pd.keep));
    shuffle(s.deck, rng);
    pd.stage = 'done';
    return;
  }
  if (s.phase === 'action') {
    const p = byId(s, s.turn);
    assert(!online(p.id), 'PERSONNE N’EST ABSENT');
    ev.push({ type: 'afk', pids: [p.id] });
    if (p.gold >= FORCED_AT) {
      const t = alive(s).find((x) => x.id !== p.id);
      declare(s, p, { action: 'revolte', target: t.id }, ev);
    } else {
      declare(s, p, { action: 'revenu' }, ev);
    }
    return;
  }
  assert(false, 'PERSONNE N’EST ABSENT');
}

function act(s, pid, a, rng = defaultRng, env = {}) {
  assert(s.phase !== 'over', 'PARTIE TERMINÉE');
  const me = byId(s, pid);
  assert(me, 'TU NE JOUES PAS CETTE PARTIE');
  const online = typeof env?.online === 'function' ? env.online : () => true;
  const pd = s.pending;
  const ev = [];

  switch (a.type) {
    case 'action':
      assert(me.alive, 'TU ES ÉLIMINÉ');
      declare(s, me, a, ev);
      break;

    case 'pass': {
      assert(['challenge', 'block', 'challengeBlock'].includes(s.phase), 'RIEN À LAISSER PASSER');
      assert(waitingFor(s).includes(pid), 'ON N’ATTEND PAS TA RÉPONSE');
      pd.passed.push(pid);
      ev.push({ type: 'pass', pid });
      break;
    }

    case 'challenge':
      assert(s.phase === 'challenge' || s.phase === 'challengeBlock', 'RIEN À CONTESTER');
      assert(waitingFor(s).includes(pid), 'TU NE PEUX PAS CONTESTER');
      challenge(s, me, ev, rng);
      break;

    case 'block': {
      assert(s.phase === 'block', 'RIEN À CONTRER');
      assert(waitingFor(s).includes(pid), 'TU NE PEUX PAS CONTRER CETTE ACTION');
      const roles = ACTIONS[pd.action].blockRoles;
      const role = roles.length === 1 && !a.role ? roles[0] : a.role;
      assert(roles.includes(role), `CONTRE AVEC : ${roles.map((r) => ROLE_NAMES[r]).join(' OU ')}`);
      pd.block = { pid, role };
      pd.stage = 'challengeBlock';
      pd.passed = [];
      ev.push({ type: 'block', pid, role, actor: pd.actor, action: pd.action });
      break;
    }

    case 'lose': {
      assert(s.phase === 'lose' && s.losses[0]?.pid === pid, 'TU N’AS PAS DE CARTE À RÉVÉLER');
      const i = num(a.index);
      assert(hiddenIdx(me).includes(i), 'CHOISIS UNE DE TES CARTES CACHÉES');
      reveal(s, me, i, ev);
      s.losses.shift();
      break;
    }

    case 'exchange': {
      assert(s.phase === 'exchange' && pd.actor === pid, 'PAS DE TRANSMUTATION EN COURS');
      const keep = Array.isArray(a.keep) ? a.keep.map(num) : [];
      assert(keep.length === pd.keep, `GARDE EXACTEMENT ${pd.keep} CARTE${pd.keep > 1 ? 'S' : ''}`);
      assert(new Set(keep).size === keep.length && keep.every((k) => Number.isInteger(k) && k >= 0 && k < pd.options.length), 'CHOIX INVALIDE');
      const kept = keep.map((k) => pd.options[k]);
      const back = pd.options.filter((_, k) => !keep.includes(k));
      hiddenIdx(me).forEach((ci, j) => { me.cards[ci].role = kept[j]; });
      s.deck.push(...back);
      shuffle(s.deck, rng);
      pd.stage = 'done';
      ev.push({ type: 'exchange', pid });
      break;
    }

    case 'afk':
      afk(s, ev, online, rng);
      break;

    default:
      assert(false, 'ACTION INCONNUE');
  }

  step(s, ev, rng);
  // journal public : jamais de carte cachée dedans
  for (const e of ev) if (e.type !== 'pass' && e.type !== 'turn') s.log.push(e);
  if (s.log.length > 12) s.log.splice(0, s.log.length - 12);
  return ev;
}

function view(s, pid) {
  const pd = s.pending;
  const over = s.phase === 'over';
  return {
    phase: s.phase,
    turn: s.turn,
    deckCount: s.deck.length,
    forcedAt: FORCED_AT,
    players: s.players.map((p) => ({
      id: p.id,
      gold: p.gold,
      alive: p.alive,
      influence: hiddenIdx(p).length,
      // on voit ses propres cartes ; celles des autres seulement une fois révélées (ou en fin de partie)
      cards: p.cards.map((c) => ({ role: c.revealed || p.id === pid || over ? c.role : null, revealed: c.revealed })),
    })),
    pending: pd && {
      actor: pd.actor,
      action: pd.action,
      target: pd.target,
      claim: pd.claim,
      stage: pd.stage,
      block: pd.block,
      passed: [...pd.passed],
      waiting: waitingFor(s),
      keep: pd.keep,
    },
    loser: s.phase === 'lose' ? s.losses[0].pid : null,
    options: s.phase === 'exchange' && pd.actor === pid ? [...pd.options] : null,
    log: s.log,
    winners: s.winners,
  };
}

const isOver = (s) => s.phase === 'over';

module.exports = { meta, create, act, view, isOver, ROLES, ROLE_NAMES, ACTIONS, waitingFor };
