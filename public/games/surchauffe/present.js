/* SURCHAUFFE — présentation : ce qu'il faut montrer, déduit de la seule vue du serveur. Module pur, testé. */
export const kind = (c) => (c[0] === 'E' ? 'energie' : c[0] === 'B' ? 'boost' : c === 'X2' ? 'double' : 'action');
export const valueOf = (c) => Number(c.slice(1));
export const ACTION = { GEL: 'Gel', TURBO: 'Turbo', SHIELD: 'Bouclier' };
export const points = (n) => `${n} point${n > 1 ? 's' : ''}`;
export const cardName = (c) => ({ energie: () => `Énergie ${valueOf(c)}`, boost: () => `Boost +${valueOf(c)}`, double: () => 'Double, ×2', action: () => ACTION[c] })[kind(c)]();
const ASK = { GEL: 'Qui encaisse et s’arrête ?', TURBO: 'Qui retourne 3 cartes d’affilée ?', SHIELD: 'Tu as déjà un bouclier : à qui donnes-tu celui-ci ?' };
const live = (v) => v.phase === 'play' || v.phase === 'target';

/** Cartes devant un joueur ; après la manche, celles du décompte. La manche finie, le serveur a déjà vidé les réacteurs. */
export const cardsOf = (v, p) => [...(live(v) ? p.cards : v.results?.find((r) => r.pid === p.id)?.cards || []), ...(p.shield ? ['SHIELD'] : [])];
export function stateOf(v, p) { if (p.hyper) return { key: 'hyper', text: 'Hyperespace !' }; if (p.status === 'busted') return { key: 'saute', text: 'Surchauffe' }; if (p.status === 'stopped') return { key: 'abri', text: 'À l’abri' }; return { key: 'vol', text: '' }; }

export function present(v, { me, name, online = () => true }) {
  const mine = v.players.find((p) => p.id === me) || null; const play = v.phase === 'play'; const aim = v.phase === 'target';
  const actor = play ? v.turn : aim ? v.chooser : null; const yours = !!mine && actor === me; const away = !!actor && actor !== me && !online(actor); const who = actor && actor !== me ? name(actor) : '';
  const fuel = !!mine && mine.cards.some((c) => kind(c) === 'energie'); let status = '';
  if (aim) status = yours ? `${ACTION[v.pending]} ! Choisis une cible` : away ? `${who} est hors ligne` : `${who} choisit la cible de son ${ACTION[v.pending].toLowerCase()}…`;
  else if (play) status = yours ? (fuel ? 'À toi : encore une carte, ou stop ?' : 'À toi : pioche ta première énergie') : away ? `${who} est hors ligne` : `${who} hésite…`;
  else status = v.phase === 'score' ? 'Fin de la manche' : 'Partie terminée';
  if (!mine && v.phase !== 'over') status += ' · Tu regardes la partie';
  return {
    mine, yours, status, title: `Manche ${v.round}`, goal: v.goal, state: mine && stateOf(v, mine), hot: live(v) && mine?.risk != null ? mine.risk : null,
    draw: play && yours, stop: play && yours ? { ok: fuel, points: mine.potential } : null,
    aim: aim && yours ? { card: v.pending, ask: ASK[v.pending], targets: v.targets } : null, queued: aim ? v.queued - 1 : 0,
    late: mine && away ? actor : null, hand: mine ? cardsOf(v, mine) : [], results: v.results ? [...v.results].sort((a, b) => b.total - a.total) : null, next: v.phase === 'score' && !!mine,
  };
}
/** Chaleur du fourneau, de 0 à 1 : le risque de celui qui hésite */
export const heat = (v) => { const p = v.players.find((x) => x.id === (v.turn ?? v.chooser)); return live(v) && p?.risk != null ? Math.min(1, p.risk / 60) : 0.1; };

/** Objets posés sur la table : [{ id, card, pid, k, n, out }], et l'action qui attend sa cible */
export function layout(v, me) {
  const out = [];
  for (const p of v.players) { if (p.id === me) continue; const list = cardsOf(v, p); const seen = new Map(); list.forEach((card, k) => { const twin = seen.get(card) || 0; seen.set(card, twin + 1); out.push({ id: `${v.round}:${p.id}:${card}:${twin}`, card, pid: p.id, k, n: list.length, out: p.status === 'busted' }); }); }
  if (v.pending) out.push({ id: `a:${v.round}:${v.pending}`, card: v.pending, pid: null, k: 0, n: 1 });
  return out;
}
