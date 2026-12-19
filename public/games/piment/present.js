/* PIMENT — présentation : ce qu'il faut montrer, déduit de la seule vue du serveur. Module pur, testé. */
export const SUITS = { S: 'pique', H: 'cœur', D: 'carreau', C: 'trèfle', P: 'piment' };
export const DEVIL = 40;
export const suit = (c) => c[0];
export const rank = (c) => Number(c.slice(1));
export const points = (c, devil) => (c === devil ? DEVIL : suit(c) === 'P' ? rank(c) : 0);
export const cardName = (c) => (suit(c) === 'P' ? `Piment ${rank(c)}` : `${rank(c)} de ${SUITS[suit(c)]}`);
export const pts = (n) => `${n} point${n > 1 ? 's' : ''}`;
/** Flammes au bas d'un piment : une par tranche de 5 */
export const flames = (c) => (suit(c) === 'P' ? Math.ceil(rank(c) / 5) : 0);
/** Cartes choisies pour l'écart : jamais plus que demandé */
export const toggle = (picked, card, max) => (picked.includes(card) ? picked.filter((c) => c !== card) : picked.length < max ? [...picked, card] : picked);
/** Points étalés dans le pli : le gril chauffe avec eux (0 à 1) */
export const inTrick = (v) => v.trick.reduce((t, x) => t + points(x.card, v.devil), 0);
export const heat = (v) => (v.phase === 'play' ? Math.min(1, inTrick(v) / DEVIL) : 0);

/** picked : cartes choisies pour l'écart ; rolling : le dé roule encore, rien ne doit trahir son résultat */
export function present(v, { me, name, online = () => true, picked = [], rolling = false }) {
  const at = v.players.findIndex((p) => p.id === me); const mine = v.players[at] || null; const n = v.players.length;
  const left = mine && v.players[(at + 1) % n].id; const right = mine && v.players[(at + n - 1) % n].id;
  const choosing = !!mine && v.phase === 'pass' && !mine.passed; const ready = picked.length === v.passCount;
  const myTurn = !!mine && v.turn === me && !rolling; const who = v.turn && v.turn !== me ? name(v.turn) : '';
  const away = !!who && !online(v.turn);
  let status = '';
  if (v.phase === 'pass') {
    const wait = v.players.filter((p) => !p.passed).map((p) => name(p.id));
    if (!mine) status = `Chacun donne ${v.passCount} cartes à son voisin de gauche`;
    else if (choosing) status = ready ? `Prêt à donner à ${name(left)} ?` : `Choisis ${v.passCount} cartes à donner à ${name(left)}`;
    else status = wait.length > 2 ? `En attente de ${wait.length} joueurs` : `En attente de ${wait.join(' et ')}`;
  } else if (v.phase === 'roll') status = myTurn ? 'À toi de lancer le dé' : away ? `${who} est hors ligne` : `${name(v.dealer)} va lancer le dé…`;
  else if (rolling) status = 'Le dé roule…';
  else if (v.phase === 'play') {
    const took = v.trickDone ? (v.trickWinner === me ? 'Tu ramasses le pli. ' : `${name(v.trickWinner)} ramasse le pli. `) : '';
    if (!myTurn) status = away ? `${took}${who} est hors ligne` : v.trickDone ? `${who} ramasse le pli et entame…` : `${who} ${v.lead ? 'joue…' : 'entame…'}`; // qui ramasse entame
    else if (!v.lead) status = `${took}À toi d’entamer`;
    else status = v.hand.some((c) => suit(c) === v.lead) ? `À toi : fournis du ${SUITS[v.lead]}` : `À toi : pas de ${SUITS[v.lead]}, défausse-toi !`;
  } else status = v.phase === 'score' ? `Fin de la manche ${v.manche}` : 'Partie terminée';
  if (!mine && v.phase !== 'over') status += ' · Tu regardes la partie';

  // un absent ne bloque pas la table : n'importe quel joueur peut faire son geste
  const gone = (p) => p.id !== me && !online(p.id);
  const autos = !mine || rolling ? [] : v.players.filter((p) => gone(p) && ((v.phase === 'pass' && !p.passed) || ((v.phase === 'roll' || v.phase === 'play') && v.turn === p.id))).map((p) => ({ target: p.id, text: `${{ pass: 'Donner', roll: 'Lancer', play: 'Jouer' }[v.phase]} pour ${name(p.id)}` }));
  let controls = null;
  if (choosing) controls = { kind: 'pass', to: left, n: picked.length, max: v.passCount, ok: ready };
  else if (mine && v.phase === 'pass') controls = { kind: 'given', to: left, cards: v.given || [] };
  else if (v.phase === 'roll' && myTurn) controls = { kind: 'roll' };
  else if (v.phase === 'score') controls = { kind: 'results', rows: results(v), next: !!mine };

  const devil = rolling ? null : v.devil; const playable = new Set(v.playable || []); const got = new Set(v.received || []);
  return {
    mine, myTurn, yours: myTurn || choosing, choosing, status, controls, autos, left, right, devil,
    title: v.mode === 'manches' ? `Manche ${v.manche}/${v.rounds}` : `Manche ${v.manche}`, goal: v.mode === 'manches' ? '' : `Fin à ${pts(v.limit)}`,
    hand: (v.hand || []).map((c) => ({ card: c, devil: c === devil, got: got.has(c), picked: choosing ? picked.includes(c) : null, playable: choosing ? !ready || picked.includes(c) : myTurn && v.phase === 'play' && playable.has(c) })),
  };
}
/** Décompte, du plus petit total au plus grand */
export function results(v) {
  if (!v.results) return [];
  const best = Math.min(...v.results.map((r) => r.score));
  return v.results.map((r) => ({ ...r, best: r.score === best })).sort((a, b) => a.score - b.score);
}

/** Objets posés sur la table (voir games/common/tricks.js). Les dos sont plafonnés : le nombre exact est écrit. */
export function layout(v, me) {
  const out = []; const cap = v.players.length > 6 ? 4 : 6;
  for (const p of v.players) {
    if (p.id !== me || !v.hand) { const n = Math.min(cap, p.count); for (let k = 0; k < n; k++) out.push({ id: `h:${p.id}:${k}`, kind: 'back', at: 'hand', pid: p.id, k, n }); }
    if (v.phase === 'pass' && p.passed) for (let k = 0; k < v.passCount; k++) out.push({ id: `g:${p.id}:${k}`, kind: 'back', at: 'given', pid: p.id, k, n: v.passCount });
  }
  v.trick.forEach((t, k) => out.push({ id: `c${t.card}`, kind: 'face', card: t.card, at: 'trick', pid: t.pid, k }));
  return out;
}
/** Jetons rouges devant un joueur : un par tranche de 20 points ramassés dans la manche */
export const embers = (p) => Math.ceil(p.points / 20);
