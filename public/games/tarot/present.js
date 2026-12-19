/* TAROT AFRICAIN — présentation : ce qu'il faut montrer, déduit de la seule vue du serveur. Module pur, testé. */
const s = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;

export const cardName = (n, value = null) => (n === 0 ? `l’Excuse${value == null ? '' : ` (${value})`}` : `le ${n}`);

export function present(v, { me, name, online = () => true, pending = false }) {
  const mine = v.players.find((p) => p.id === me) || null;
  const myTurn = !!mine && v.turn === me;
  const total = v.players.reduce((t, p) => t + (p.bid ?? 0), 0);
  const who = v.turn && v.turn !== me ? name(v.turn) : '';
  const wait = who && !online(v.turn) ? `${who} est hors ligne, on l’attend.` : null;
  let status = ''; let controls = null;
  switch (v.phase) {
    case 'bid': status = myTurn ? 'À toi d’annoncer tes plis' : wait || `${who} annonce…`; break;
    case 'excuse': status = myTurn ? 'Tu avais l’Excuse ! Combien vaut-elle ?' : wait || `${who} avait l’Excuse et choisit sa valeur…`; break;
    case 'play': // celui qui prend le pli entame le suivant
      if (myTurn) status = pending ? 'L’Excuse vaudra…' : v.trickDone ? 'Tu prends le pli. À toi de jouer' : 'À toi de jouer';
      else status = wait || (v.trickDone ? `${who} prend le pli et entame…` : `${who} joue…`); break;
    case 'score': status = 'Fin de la manche'; break;
    default:
  }
  if (myTurn && v.phase === 'bid') controls = { kind: 'bid', choices: Array.from({ length: v.cards + 1 }, (_, n) => ({ n, ok: n !== v.forbidden })), forbidden: v.forbidden };
  else if (myTurn && v.phase === 'excuse') controls = { kind: 'excuse' };
  else if (myTurn && v.phase === 'play' && pending) controls = { kind: 'playExcuse' };
  else if (v.phase === 'score') controls = { kind: 'results', rows: v.results, next: !!mine };
  if (!mine && v.phase !== 'over') status = `${status} · Tu regardes la partie`;
  return {
    mine, myTurn, status, controls, blind: v.blind && v.phase !== 'score' && v.phase !== 'over',
    title: `Manche ${v.round}`, sub: `${s(v.cards, 'carte')}${v.blind ? ' · sur le front' : ''}`,
    bids: v.phase === 'over' ? '' : `${s(total, 'pli')} annoncé${total > 1 ? 's' : ''} pour ${v.cards}`,
    hand: v.hand && mine?.alive ? v.hand.map((n) => ({ n, playable: myTurn && v.phase === 'play' && !pending })) : [],
  };
}
/** Résumé d'un joueur : annonce faite ou non, plis gagnés, dépassement */
export function score(p) {
  if (!p.alive) return { text: 'Éliminé', tone: 'out' };
  if (p.bid == null) return { text: 'Pas d’annonce', tone: 'wait' };
  return { won: p.won, bid: p.bid, tone: p.won > p.bid ? 'over' : p.won === p.bid ? 'ok' : 'wait', text: `${p.won} sur ${s(p.bid, 'pli')}` };
}

/** Objets posés sur la table. Chaque carte garde son identifiant de la main au pli : la scène n'a plus qu'à l'animer.
    → [{ id, kind: 'back' | 'face', card, at: 'hand' | 'front' | 'trick' | 'won', pid, k, n, win }] */
export function layout(v, me) {
  const out = [];
  for (const p of v.players) {
    if (p.alive && v.phase !== 'over') {
      if (p.front != null) out.push({ id: `c${p.front}`, kind: 'face', card: p.front, at: 'front', pid: p.id });
      else if (p.id !== me || v.hand == null) for (let k = 0; k < p.handCount; k++) out.push({ id: `h:${p.id}:${k}`, kind: 'back', at: v.blind && p.id === me ? 'front' : 'hand', pid: p.id, k, n: p.handCount });
    }
    // plis gagnés : ceux du pli encore étalé ne sont pas comptés deux fois
    const won = p.won - (v.trickDone && v.trickWinner === p.id ? 1 : 0);
    for (let k = 0; k < won; k++) out.push({ id: `w:${v.round}:${p.id}:${k}`, kind: 'back', at: 'won', pid: p.id, k });
  }
  v.trick.forEach((t, k) => out.push({ id: `c${t.card}`, kind: 'face', card: t.card, at: 'trick', pid: t.pid, k, win: v.trickDone && v.trickWinner === t.pid }));
  return out;
}
