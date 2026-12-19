/* COMPLOT — présentation : ce qu'il faut montrer, déduit de la seule vue du serveur, de l'action en cours de choix et des
   cartes cochées. Module pur, testé : les actions proposées sont comparées à ce que le serveur accepte. */
export const ROLE = {
  tresorier: { name: 'Trésorier', un: 'de Trésorier', act: 'Impôt : +3 or', counter: 'la collecte' },
  empoisonneuse: { name: 'Empoisonneuse', un: 'd’Empoisonneuse', act: 'Poison : paie 3, la cible perd une influence', counter: null },
  corsaire: { name: 'Corsaire', un: 'de Corsaire', act: 'Pillage : prends 2 or', counter: 'le pillage' },
  alchimiste: { name: 'Alchimiste', un: 'd’Alchimiste', act: 'Transmutation : pioche 2 cartes, garde les meilleures', counter: 'le pillage' },
  garde: { name: 'Garde royal', un: 'de Garde royal', act: null, counter: 'le poison' },
};
export const ACTS = [
  { id: 'revenu', name: 'Revenu', le: 'le revenu', effect: '+1 or, imparable', cost: 0 },
  { id: 'collecte', name: 'Collecte', le: 'la collecte', effect: '+2 or', cost: 0 },
  { id: 'impot', name: 'Impôt', le: 'l’impôt', effect: '+3 or', claim: 'tresorier', cost: 0 },
  { id: 'pillage', name: 'Pillage', le: 'le pillage', effect: 'Prends 2 or', claim: 'corsaire', target: true, cost: 0 },
  { id: 'transmutation', name: 'Transmutation', le: 'la transmutation', effect: 'Change tes cartes', claim: 'alchimiste', cost: 0 },
  { id: 'poison', name: 'Poison', le: 'le poison', effect: '3 or : −1 influence', claim: 'empoisonneuse', target: true, cost: 3 },
  { id: 'revolte', name: 'Révolte', le: 'la révolte', effect: '7 or : −1 influence, imparable', target: true, cost: 7 },
];
export const ACT = Object.fromEntries(ACTS.map((a) => [a.id, a]));
export const BLOCK = { collecte: ['tresorier'], pillage: ['corsaire', 'alchimiste'], poison: ['garde'] };
const REACT = ['challenge', 'block', 'challengeBlock'];

/** Qui doit agir : ceux qu'on attend, dans toutes les phases */
export function awaited(v) { if (v.phase === 'action') return [v.turn]; if (v.phase === 'lose') return [v.loser]; if (v.phase === 'exchange') return [v.pending.actor]; return REACT.includes(v.phase) ? v.pending.waiting : []; }

/** pick : action choisie qui attend sa cible ; keep : cartes cochées pendant la transmutation */
export function present(v, { me, name, online = () => true, pick = null, keep = [] }) {
  const mine = v.players.find((p) => p.id === me) || null; const alive = !!mine?.alive; const pd = v.pending; const over = v.phase === 'over'; const wait = awaited(v); const yours = alive && wait.includes(me);
  const mineRoles = mine ? mine.cards.filter((x) => !x.revealed).map((x) => x.role) : []; const foes = v.players.filter((p) => p.alive && p.id !== me); const forced = alive && mine.gold >= v.forcedAt;
  const reach = (id) => foes.filter((p) => id !== 'pillage' || p.gold > 0).map((p) => p.id); const who = (pid) => name(pid); const act = pd && ACT[pd.action];
  const myTurn = yours && v.phase === 'action';
  const actions = !myTurn ? null : ACTS.map((a) => ({ ...a, have: a.claim ? mineRoles.includes(a.claim) : null, targets: a.target ? reach(a.id) : null, why: forced && a.id !== 'revolte' ? 'Révolte obligatoire' : mine.gold < a.cost ? `Il faut ${a.cost} or` : a.id === 'pillage' && !reach('pillage').length ? 'Personne n’a d’or' : null }));
  const aim = actions && pick && actions.find((a) => a.id === pick && a.target && !a.why) || null;
  let react = null;
  if (yours && REACT.includes(v.phase)) react = v.phase === 'block' ? { block: BLOCK[pd.action].map((role) => ({ role, have: mineRoles.includes(role) })) } : { challenge: v.phase === 'challenge' ? { pid: pd.actor, role: pd.claim } : { pid: pd.block.pid, role: pd.block.role } };
  const exchange = yours && v.phase === 'exchange' && v.options ? { options: v.options.map((role, k) => ({ role, k, on: keep.includes(k) })), need: pd.keep, ok: keep.length === pd.keep } : null;
  let status = '';
  if (over) status = 'Partie terminée';
  else if (v.phase === 'action') status = !myTurn ? `${who(v.turn)} ${online(v.turn) ? 'choisit une action…' : 'est hors ligne'}` : aim ? `${aim.name} : choisis ta cible` : forced ? `${v.forcedAt} pièces ou plus : révolte obligatoire` : 'À toi : choisis une action';
  else if (v.phase === 'lose') status = v.loser === me ? 'Tu perds une influence : choisis la carte à révéler' : `${who(v.loser)} choisit la carte à révéler…`;
  else if (v.phase === 'exchange') status = exchange ? `Garde ${pd.keep} carte${pd.keep > 1 ? 's' : ''} (${keep.length}/${pd.keep})` : `${who(pd.actor)} choisit ses nouvelles cartes…`;
  else if (v.phase === 'challenge') status = react ? `${who(pd.actor)} se dit ${ROLE[pd.claim].name}. Tu contestes ?` : pd.actor === me ? `Tu te dis ${ROLE[pd.claim].name}. Qui va contester ?` : `${who(pd.actor)} se dit ${ROLE[pd.claim].name}`;
  else if (v.phase === 'block') status = react ? `Tu contres ${act.le} ?` : pd.action === 'collecte' ? 'Quelqu’un va-t-il contrer la collecte ?' : `${who(pd.target)} peut contrer ${act.le}`;
  else status = react ? `${who(pd.block.pid)} contre : ${ROLE[pd.block.role].name}. Tu contestes ?` : pd.block.pid === me ? `Tu contres ${act.le}. Qui va contester ?` : `${who(pd.block.pid)} contre ${act.le}`;
  if (mine && !alive && !over) status = `Tu es éliminé · ${status}`; if (!mine && !over) status += ' · Tu regardes la partie';
  const passed = pd ? pd.passed.filter((id) => v.players.find((p) => p.id === id)?.alive) : [];
  return {
    mine, alive, yours, myTurn, forced, status, actions: aim ? null : actions, aim, react, exchange, lose: yours && v.phase === 'lose', left: v.players.filter((p) => p.alive).length,
    deed: pd && act && !over ? { actor: pd.actor, act, target: pd.target, claim: pd.claim, block: pd.block, answers: REACT.includes(v.phase) ? [...passed.map((pid) => ({ pid, done: true })), ...pd.waiting.map((pid) => ({ pid, done: false }))] : [] } : null,
    late: mine && !over ? wait.filter((pid) => pid && pid !== me && !online(pid)) : [],
  };
}
/** État d'un joueur, pour son étiquette */
export function badge(v, p, me = null) {
  const pd = v.pending; if (!p.alive) return { key: 'sorti', text: 'Éliminé' }; if (v.phase === 'over') return null; if (v.phase === 'lose' && v.loser === p.id) return { key: 'vise', text: p.id === me ? 'Choisis une carte' : 'Perd une influence' };
  if (!pd) return null; if (pd.block?.pid === p.id) return { key: 'dit', text: `Contre : ${ROLE[pd.block.role].name}` }; if (pd.actor === p.id) return { key: 'dit', text: pd.claim ? `${p.id === me ? 'Tu te dis' : 'Se dit'} ${ROLE[pd.claim].name}` : ACT[pd.action].name };
  if (REACT.includes(v.phase) && pd.passed.includes(p.id)) return { key: 'passe', text: p.id === me ? 'Tu laisses passer' : 'Laisse passer' }; if (pd.target === p.id) return { key: 'vise', text: p.id === me ? 'Tu es visé' : 'Visé' }; return null;
}
/** Une ligne de chronique. tone : 'bon' | 'mal' | '' */
export function line(e, { me, name }) {
  const n = (pid) => (pid === me ? 'toi' : name(pid)); const s = (pid, tu, il) => (pid === me ? `Tu ${tu}` : `${name(pid)} ${il}`); const role = e.role && ROLE[e.role].name;
  switch (e.type) {
    case 'declare': return { text: `${cap(n(e.pid))} : ${ACT[e.action].name.toLowerCase()}${e.target ? ` contre ${n(e.target)}` : ''}${e.claim ? ` (${e.pid === me ? 'te dis' : 'se dit'} ${ROLE[e.claim].name})` : ''}`, tone: '' };
    case 'challenge': return { text: `${s(e.pid, 'contestes', 'conteste')} ${e.target === me ? 'ton annonce' : n(e.target)} : ${e.truth ? `${role} montré !` : 'bluff démasqué !'}`, tone: e.truth ? 'bon' : 'mal' };
    case 'block': return { text: `${s(e.pid, 'contres', 'contre')} et ${e.pid === me ? 'te' : 'se'} ${e.pid === me ? 'dis' : 'dit'} ${role}`, tone: '' };
    case 'blocked': { const { le, name: act } = ACT[e.action]; const f = /^la /.test(le); return { text: `${e.actor === me ? `${f ? 'Ta' : 'Ton'} ${act.toLowerCase()}` : `${cap(le)} de ${n(e.actor)}`} est contré${f ? 'e' : ''}`, tone: 'mal' }; }
    case 'lose': return { text: `${s(e.pid, 'révèles', 'révèle')} : ${role}`, tone: 'mal' };
    case 'eliminated': return { text: `${s(e.pid, 'quittes', 'quitte')} la cour`, tone: 'mal' };
    case 'gain': return { text: `${s(e.pid, 'gagnes', 'gagne')} ${e.amount} or`, tone: 'bon' };
    case 'steal': return { text: `${s(e.pid, 'prends', 'prend')} ${e.amount} or à ${n(e.target)}`, tone: 'bon' };
    case 'hit': return { text: `${e.action === 'poison' ? 'Le poison' : 'La révolte'} touche ${n(e.target)}`, tone: 'mal' };
    case 'exchange': return { text: `${s(e.pid, 'changes', 'change')} ${e.pid === me ? 'tes' : 'ses'} cartes`, tone: '' };
    case 'afk': return { text: `Choix automatique pour ${e.pids.map(n).join(', ')}`, tone: '' };
    case 'over': return { text: `${e.winners.map((w) => cap(n(w))).join(', ')} : dernier à la cour`, tone: 'bon' };
    default: return null;
  }
}
const cap = (t) => t[0].toUpperCase() + t.slice(1);
/** Objets posés sur la table : deux cartes par adversaire, puis l'annonce et son contre au centre */
export function layout(v, me) {
  const items = v.players.filter((p) => p.id !== me).flatMap((p) => p.cards.map((x, k) => ({ id: `${p.id}:${k}`, at: 'seat', pid: p.id, k, role: x.role, broken: x.revealed }))); const pd = v.phase === 'over' ? null : v.pending;
  if (pd) items.push({ id: `annonce:${pd.actor}:${pd.action}`, at: 'claim', pid: pd.actor, role: pd.claim, action: pd.action }); if (pd?.block) items.push({ id: `contre:${pd.block.pid}:${pd.block.role}`, at: 'block', pid: pd.block.pid, role: pd.block.role });
  return items;
}
