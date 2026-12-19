/* ABYSSES — présentation : ce qu'il faut montrer, déduit de la seule vue du serveur. Module pur, testé. */
export const SUITS = { R: 'Corail', G: 'Algue', B: 'Lagon', Y: 'Sable', S: 'Sonar' };
export const KIND = { high: 'max', low: 'min', only: 'seule' };
const KIND_LONG = { high: 'la plus haute', low: 'la plus basse', only: 'la seule' };
const ORD = { 1: '1', 2: '2', 3: '3', O: 'Ω' };
export const suit = (c) => c[0];
export const rank = (c) => Number(c.slice(1));
export const cardName = (c) => `${SUITS[suit(c)]} ${rank(c)}`;
export const the = (c) => `${suit(c) === 'G' ? 'l’' : 'le '}${cardName(c).toLowerCase()}`;
export const token = (t) => (t ? ORD[t] : null);
const s = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;

/** Pourquoi la plongée est ratée */
export function failure(r, { me, name }) {
  switch (r.reason) {
    case 'wrong': return `${r.by === me ? 'Tu remportes' : `${name(r.by)} remporte`} ${the(r.card)} ${r.owner === me ? 'à ta place' : `à la place de ${name(r.owner)}`}.`;
    case 'order': return `La mission ${token(r.token)} (${the(r.card)}) passe avant la mission ${token(r.missingToken)} (${the(r.missing)}).`;
    case 'last': return `La mission Ω (${the(r.card)}) devait passer en dernier : il restait ${the(r.missing)}.`;
    case 'unplayed': return `Personne n’a joué ${the(r.card)}.`;
    default: return '';
  }
}
/** Ce qu'un joueur a révélé : « Lagon 9, sa plus haute » */
export const revealed = (c, mine) => `${cardName(c.card)}, ${KIND_LONG[c.kind].replace('la ', mine ? 'ta ' : 'sa ')}`;

export function present(v, { me, name, online = () => true, comm = false }) {
  const mine = v.players.find((p) => p.id === me) || null; const myTurn = !!mine && v.turn === me;
  const who = v.turn && v.turn !== me ? name(v.turn) : ''; const away = !!who && !online(v.turn);
  const options = new Map((v.commOptions || []).map((o) => [o.card, o.kind])); const talking = comm && options.size > 0;
  let status = '';
  const took = v.trickDone ? (v.trickWinner === me ? 'Tu prends le pli. ' : `${name(v.trickWinner)} prend le pli. `) : '';
  if (talking) status = 'Quelle carte révèles-tu ?';
  else if (v.phase === 'draft') status = myTurn ? 'À toi de choisir une mission' : away ? `${who} est hors ligne` : `${who} choisit une mission…`;
  else if (v.phase === 'play') {
    if (myTurn) status = !v.lead ? `${took}À toi d’entamer` : v.hand.some((c) => suit(c) === v.lead) ? `À toi : fournis ${{ G: 'de l’algue', R: 'du corail', B: 'du lagon', Y: 'du sable', S: 'du sonar' }[v.lead]}` : `À toi : pas ${v.lead === 'G' ? 'd’' : 'de '}${SUITS[v.lead].toLowerCase()}, joue ce que tu veux`;
    else status = away ? `${took}${who} est hors ligne` : `${took}${who} ${v.lead ? 'joue…' : 'entame…'}`;
  } else if (v.phase === 'end') status = v.result.ok ? 'Plongée réussie !' : 'Plongée ratée…'; else status = 'Abysses atteintes !';
  if (!mine && v.phase !== 'over') status += ' · Tu regardes la partie';

  let controls = null;
  if (v.phase === 'end') controls = { kind: 'end', ok: v.result.ok, title: v.result.ok ? `${v.depth * 100} m : réussi !` : `${v.depth * 100} m : raté`, text: v.result.ok ? `Toutes les missions sont remplies. Cap sur ${(v.depth + 1) * 100} m.` : `${failure(v.result, { me, name })} On retente la même profondeur.`, next: !!mine };
  else if (talking) controls = { kind: 'comm' };
  else if (myTurn && v.phase === 'draft') controls = { kind: 'draft', cards: v.missions.filter((m) => !m.owner) };
  else if (mine && away && (v.phase === 'draft' || v.phase === 'play')) controls = { kind: 'auto', target: v.turn };
  const owner = new Map(v.missions.filter((m) => m.owner && !m.done && !m.failed).map((m) => [m.card, m.owner]));
  const playable = new Set(v.playable || []);
  return {
    mine, myTurn, status, controls, talking, canTalk: options.size > 0 && v.phase !== 'end', later: !!mine && !mine.commUsed && !options.size && (v.phase === 'play' || v.phase === 'draft'),
    title: `Cap ${v.depth * 100} m`, attempt: v.attempt > 1 ? `Tentative ${v.attempt}` : '', goal: v.goal, depth: v.depth, over: v.phase === 'over',
    missions: v.missions.map((m) => ({ ...m, badge: token(m.token), state: m.done ? 'faite' : m.failed ? 'ratee' : '', label: `${m.token ? `${m.token === 'O' ? 'En dernier' : `Numéro ${m.token}`} : ` : ''}${cardName(m.card)}, ${m.done ? 'réussie' : m.failed ? 'ratée' : m.owner ? `pour ${m.owner === me ? 'toi' : name(m.owner)}` : 'à prendre'}` })),
    ordered: v.missions.some((m) => m.token), out: v.outCard,
    hand: (v.hand || []).map((c) => ({ card: c, playable: talking ? options.has(c) : myTurn && v.phase === 'play' && playable.has(c), kind: talking ? options.get(c) : undefined, owner: owner.get(c) || null })),
  };
}
export const tally = (p) => s(p.won, 'pli');

/** Objets posés sur la table (voir games/common/tricks.js). Les dos sont plafonnés : le nombre exact est écrit. */
export function layout(v, me) {
  const out = []; const inTrick = new Set(v.trick.map((t) => t.card));
  for (const p of v.players) {
    const shown = p.comm && !p.comm.played && !inTrick.has(p.comm.card) ? 1 : 0;
    if (shown) out.push({ id: `c${p.comm.card}`, kind: 'face', card: p.comm.card, at: 'comm', pid: p.id, k: 0 });
    if (p.id !== me || !v.hand) { const n = Math.min(6, p.count - shown); for (let k = 0; k < n; k++) out.push({ id: `h:${p.id}:${k}`, kind: 'back', at: 'hand', pid: p.id, k, n }); }
    const won = p.won - (v.trickDone && v.trickWinner === p.id ? 1 : 0);
    for (let k = 0; k < won; k++) out.push({ id: `w:${v.dives}:${p.id}:${k}`, kind: 'back', at: 'won', pid: p.id, k });
  }
  v.trick.forEach((t, k) => out.push({ id: `c${t.card}`, kind: 'face', card: t.card, at: 'trick', pid: t.pid, k }));
  return out;
}
