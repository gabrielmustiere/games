/* MUTINERIE — présentation : ce qu'il faut montrer, déduit de la seule vue du serveur et des marins cochés.
   Module pur, testé : un rôle que le serveur ne donne pas n'apparaît nulle part, les commandes proposées sont acceptées. */
export const ROLE = { loyal: { name: 'Loyal' }, mutin: { name: 'Mutin' }, vigie: { name: 'Vigie' } };
export const CARD = { ok: 'Réussite', sabo: 'Sabotage' };
export const many = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
const and = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l.at(-1)}` : l[0] || '');

/** Qui doit encore agir. Pendant l'accusation, seuls les mutins : on ne dit pas qui ils sont. */
export function waitingOn(v) { if (v.phase === 'pick') return [v.captain]; if (v.phase === 'vote') return v.players.filter((p) => !p.voted).map((p) => p.id); if (v.phase === 'mission') return v.crew.filter((id) => !v.players.find((p) => p.id === id).played); return []; }
/** Les cinq îles de la traversée */
export const isles = (v) => v.sizes.map((size, q) => { const r = v.results[q]; return { q, size, need: v.double[q], state: r ? (r.ok ? 'ok' : 'ko') : q === v.quest && v.phase !== 'over' ? 'ici' : 'loin', sabotages: r?.sabotages ?? null }; });

/** picked : marins cochés par le capitaine ; target : marin accusé */
export function present(v, { me, name, online = () => true, picked = [], target = null }) {
  const mine = v.players.find((p) => p.id === me) || null; const size = v.sizes[v.quest]; const mates = v.players.filter((p) => p.role === 'mutin' && p.id !== me).map((p) => p.id); const n = (pid) => (pid === me ? 'toi' : name(pid)); const over = v.phase === 'over';
  const pick = !!mine && v.phase === 'pick' && v.captain === me ? { size, list: v.players.map((p) => ({ pid: p.id, on: picked.includes(p.id) })), ok: picked.length === size } : null;
  const vote = v.phase === 'vote' ? { mine: v.myVote, can: !!mine, left: waitingOn(v).length } : null; const aboard = !!mine && v.phase === 'mission' && v.crew.includes(me); const play = aboard ? { done: v.myCard } : null;
  const accuse = !!mine && v.phase === 'accuse' && v.canSabotage ? { list: v.players.filter((p) => p.role !== 'mutin').map((p) => ({ pid: p.id, on: p.id === target })), ok: !!target } : null;
  const yours = !!(pick || (vote?.can && vote.mine == null) || (play && !play.done) || accuse); let status = '';
  if (over) status = 'Fin de la traversée';
  else if (v.phase === 'pick') status = pick ? `Tu es capitaine : choisis ${many(size, 'marin')} (${picked.length}/${size})` : `${name(v.captain)} ${online(v.captain) ? `choisit ${many(size, 'marin')}…` : 'est hors ligne'}`;
  else if (v.phase === 'vote') status = !mine ? 'Le navire vote…' : v.myVote == null ? 'Cet équipage part-il en expédition ?' : `Tu as voté ${v.myVote ? 'pour' : 'contre'}. On attend ${many(vote.left, 'vote')}`;
  else if (v.phase === 'mission') status = play && !play.done ? 'En expédition : joue ta carte en secret' : play ? 'Carte jouée. On attend les autres…' : 'L’équipage est en expédition…';
  else status = accuse ? 'Démasquez la vigie pour voler la victoire !' : mine && v.myRole === 'vigie' ? 'Les mutins te cherchent : ne te trahis pas…' : 'Les mutins cherchent la vigie…';
  if (!mine && !over) status += ' · Tu regardes la partie';
  const role = mine && !over ? { id: v.myRole, title: v.myRole === 'mutin' ? `Tu es mutin.${mates.length ? ` ${mates.length > 1 ? 'Tes complices' : 'Ton complice'} : ${and(mates.map(name))}` : ''}` : v.myRole === 'vigie' ? `Tu es la vigie. Les mutins : ${and(mates.map(name))}` : 'Tu es loyal.',
    goal: v.myRole === 'mutin' ? `Fais rater 3 expéditions sans te faire repérer : toi seul, avec tes complices, peux saboter.${v.vigie ? ' Une vigie loyale vous connaît : démasquez-la à la fin.' : ''}` : v.myRole === 'vigie' ? 'Tu es dans le camp des loyaux. Guide-les sans te trahir : si les mutins te démasquent à la fin, ils gagnent.' : 'Fais réussir 3 expéditions. Observe les votes et les sabotages pour démasquer les mutins.' } : null;
  const gone = !mine || over ? [] : (v.phase === 'accuse' ? v.players.map((p) => p.id) : waitingOn(v)).filter((id) => id !== me && !online(id));
  return {
    mine, yours, status, pick, vote, play, accuse, role, isles: isles(v), title: over ? 'Fin de la traversée' : `Expédition ${v.quest + 1}/5`, refusals: v.refusals, max: v.maxRefusals, danger: v.refusals >= v.maxRefusals - 1,
    crew: v.phase === 'vote' || v.phase === 'mission' ? { by: v.captain, list: v.crew, text: and(v.crew.map(n)), two: v.double[v.quest] > 1 } : null, last: v.phase === 'pick' ? lastMission(v) : null,
    late: gone.length ? { list: gone, text: { pick: 'Passer au capitaine suivant', vote: `Voter pour à la place de ${and(gone.map(name))}`, mission: `Jouer réussite à la place de ${and(gone.map(name))}`, accuse: 'Terminer si les mutins sont partis' }[v.phase] } : null,
  };
}
export function lastMission(v) { const r = v.results.at(-1); return r ? { n: v.results.length, ok: r.ok, cards: r.cards, crew: r.crew, text: `${r.ok ? 'Réussie' : 'Ratée'} · ${r.sabotages ? many(r.sabotages, 'sabotage') : 'aucun sabotage'}` } : null; }
/** Ce que dit l'étiquette d'un joueur ; shown : mon rôle est affiché, ce que je sais des autres aussi */
export function marks(v, p, shown) {
  const over = v.phase === 'over'; const last = v.lastVote && (v.phase === 'pick' || v.phase === 'mission') ? v.lastVote.votes[p.id] : null;
  return { captain: !over && v.captain === p.id, crew: !over && v.crew.includes(p.id), role: p.role && (shown || over) ? p.role : null, accused: over && v.accused === p.id, vote: last == null ? null : last ? 'pour' : 'contre', state: v.phase === 'vote' ? (p.voted ? 'A voté' : 'Réfléchit…') : v.phase === 'mission' && v.crew.includes(p.id) ? (p.played ? 'Carte jouée' : 'En expédition…') : null };
}
/** Journal de bord : tous les votes, du plus récent au plus ancien */
export function logbook(v) { let done = 0; return v.history.map((h) => { const r = h.approved ? v.results[done++] : null; const ids = Object.keys(h.votes); return { quest: h.quest, captain: h.captain, crew: h.crew, yes: ids.filter((i) => h.votes[i]), no: ids.filter((i) => !h.votes[i]), approved: h.approved, state: !h.approved ? 'refuse' : !r ? 'cours' : r.ok ? 'ok' : 'ko', result: !h.approved ? 'Refusé' : r ? `${r.ok ? 'Réussie' : 'Ratée'}, ${r.sabotages ? many(r.sabotages, 'sabotage') : 'aucun sabotage'}` : 'En expédition' }; }).reverse(); }
export function ending(v, { me, name }) {
  if (v.reason === 'refus') return '5 refus d’affilée : la poudre a explosé'; if (v.reason === 'sabotages') return '3 expéditions sabotées : les mutins prennent le navire'; const who = v.accused === me ? 't’ont accusé' : v.accused ? `ont accusé ${name(v.accused)}` : '';
  return v.reason === 'vigie' ? `Les mutins ${who} : c’était la vigie !` : who ? `Les mutins ${who}, mais ce n’était pas la vigie` : '3 expéditions réussies : les loyaux gardent le navire';
}
