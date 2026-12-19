/* 8 AMÉRICAIN — présentation : ce qu'il faut montrer, déduit de la seule vue du serveur. Module pur, testé. */
export const SUITS = { S: 'Pique', H: 'Cœur', D: 'Carreau', C: 'Trèfle' };
const RANKS = { A: 'As', J: 'Valet', Q: 'Dame', K: 'Roi' };
export const rankOf = (c) => c.slice(0, -2);
export const suitOf = (c) => c.slice(-2, -1);
/** Lettre écrite sur la carte : V, D, R comme sur un jeu français */
export const letter = (r) => ({ J: 'V', Q: 'D', K: 'R' })[r] || r;
export const cardName = (c) => `${RANKS[rankOf(c)] || rankOf(c)} de ${SUITS[suitOf(c)].toLowerCase()}`;
const EFFECT = { 8: 'change la couleur', 2: 'le suivant pioche 2', J: 'le suivant passe', A: 'change le sens' };
export const effect = (c) => EFFECT[rankOf(c)] || '';
const s = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;

/** eight : le 8 choisi, en attente de sa couleur */
export function present(v, { me, name, online = () => true, eight = null }) {
  const mine = v.players.find((p) => p.id === me) || null; const play = v.phase === 'play'; const myTurn = !!mine && play && v.turn === me;
  const picking = myTurn && eight && v.playable.includes(eight) ? eight : null; const playable = new Set(picking ? [] : v.playable);
  const who = v.turn && v.turn !== me ? name(v.turn) : '';
  let status = '';
  if (picking) status = 'Quelle couleur demandes-tu ?';
  else if (play) {
    if (myTurn) status = v.penalty ? (playable.size ? `Pose un 2, ou pioche ${v.penalty}` : `Pas de 2 : pioche ${v.penalty}`) : v.drawn ? (playable.size ? `${cardName(v.drawn)} : pose-la ou passe` : 'Elle ne passe pas : passe ton tour') : playable.size ? 'À toi de jouer' : 'Rien ne passe : pioche';
    else status = online(v.turn) ? `${who} ${v.hasDrawn ? 'a pioché…' : v.penalty ? `risque +${v.penalty}…` : 'joue…'}` : `${who} est hors ligne, on l’attend.`;
  } else status = v.phase === 'score' ? (v.winnerOfManche === me ? 'Tu remportes la manche !' : `${name(v.winnerOfManche)} remporte la manche`) : 'Partie terminée';
  if (!mine && v.phase !== 'over') status += ' · Tu regardes la partie';
  return {
    mine, myTurn, status, picking, title: `Manche ${v.manche}`, limit: v.limit, suit: v.suit, asked: rankOf(v.top) === '8', dir: v.dir, penalty: v.penalty,
    draw: myTurn && !picking && !v.drawn ? (v.penalty ? `Piocher ${v.penalty}` : 'Piocher') : null, pass: myTurn && !picking && !!v.drawn,
    announce: play && !!mine && !picking && !mine.announced && (mine.count === 1 || (mine.count === 2 && myTurn)),
    denounce: play && mine ? v.players.filter((p) => p.id !== me && p.count === 1 && !p.announced).map((p) => p.id) : [],
    results: v.results ? [...v.results].sort((a, b) => a.score - b.score) : null, next: v.phase === 'score' && !!mine,
    hand: (v.hand || []).map((c) => ({ card: c, playable: playable.has(c), chosen: c === picking, label: `${cardName(c)}${effect(c) ? `, ${effect(c)}` : ''}` })),
  };
}
export const cards = (n) => s(n, 'carte');
export const MAX_BACKS = 8;
/** Objets posés sur la table : mains des autres (plafonnées, le nombre exact est écrit) et défausse connue.
    pile : cartes du dessus vues jusqu'ici, la dernière est v.top */
export function layout(v, me, pile) {
  const out = [];
  if (v.phase === 'play') for (const p of v.players) if (p.id !== me || !v.hand) { const n = Math.min(MAX_BACKS, p.count); for (let k = 0; k < n; k++) out.push({ id: `h:${p.id}:${k}`, kind: 'back', at: 'hand', pid: p.id, k, n }); }
  pile.forEach((x, k) => out.push({ id: x.id, kind: 'face', card: x.card, at: 'pile', pid: x.pid, k }));
  return out;
}
