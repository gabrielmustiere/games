/* MINIMAX — présentation : ce qu'il faut montrer, déduit de la seule vue du serveur et du mode choisi par le joueur
   (échanger, retourner, prendre la défausse). Module pur, testé. */
export const COLS = 4; export const ROWS = 3;
const s = (n, w) => `${n} ${w}${Math.abs(n) > 1 ? 's' : ''}`;
export const points = (n) => s(n, 'point');
export const signed = (n) => (n > 0 ? `+${n}` : String(n));
const column = (i) => [0, 1, 2].map((r) => (i % COLS) + r * COLS);
/** Poser v en i ferait-il disparaître la colonne ? */
export const completes = (cells, i, v) => column(i).every((k) => k === i || (cells[k]?.up && cells[k].v === v));

/** Ce que donnerait un échange : écart de points, « ? » si la carte est cachée, « Colonne ! » */
export function preview(cells, i, v) { const c = cells[i]; if (!c) return null; if (completes(cells, i, v)) return 'Colonne !'; return c.up ? signed(v - c.v) : '?'; }

export function present(v, { me, name, online = () => true, mode = null }) {
  const mine = v.players.find((p) => p.id === me) || null; const myTurn = !!mine && v.phase === 'play' && v.turn === me;
  let now = null; // swap : poser la carte piochée ; flip : la défausser et retourner ; take : poser celle de la défausse
  if (myTurn) now = v.drawn != null ? (mode === 'flip' && mine.hidden ? 'flip' : 'swap') : mode === 'take' && v.discardTop != null ? 'take' : null;
  const held = now === 'take' ? v.discardTop : now === 'swap' ? v.drawn : null;
  const opening = v.phase === 'reveal' && !!mine && mine.revealed < v.reveal; const yours = myTurn || opening;
  const who = v.turn && v.turn !== me ? name(v.turn) : ''; let status = '';
  if (v.phase === 'reveal') { const left = mine ? v.reveal - mine.revealed : 0; status = left > 0 ? `Retourne ${left === 1 ? 'encore une carte' : `${left} de tes cartes`}` : 'Les autres retournent leurs cartes…'; } else if (myTurn) status = now === 'swap' ? `Pose le ${v.drawn} sur une de tes cartes` : now === 'flip' ? 'Choisis une carte cachée à retourner' : now === 'take' ? `Quelle carte remplaces-tu par le ${v.discardTop} ?` : 'À toi : pioche, ou prends la défausse';
  else if (v.phase === 'play') status = online(v.turn) ? `${who} ${v.drawn != null ? `a pioché un ${v.drawn}…` : 'joue…'}` : `${who} est hors ligne`;
  else status = v.phase === 'score' ? 'Fin de la manche' : 'Partie terminée';
  if (!mine && v.phase !== 'over') status += ' · Tu regardes la partie';
  const late = v.players.filter((p) => !online(p.id) && ((v.phase === 'reveal' && p.revealed < v.reveal) || (v.phase === 'play' && v.turn === p.id)));
  const tiles = mine ? mine.cells.map((c, i) => {
    if (!c) return { i, gone: true, can: false, label: 'Colonne disparue' };
    const can = opening ? !c.up : now === 'flip' ? !c.up : held != null; const note = held != null ? preview(mine.cells, i, held) : null;
    const base = `Ligne ${Math.floor(i / COLS) + 1}, colonne ${(i % COLS) + 1} : ${c.up ? c.v : 'cachée'}`;
    return { i, up: c.up, v: c.up ? c.v : null, can, note, last: v.last?.pid === me && v.last.cell === i, label: can ? `${base}. ${held != null ? `Remplacer par ${held}${note === '?' ? '' : ` (${note})`}` : 'Retourner'}` : base };
  }) : [];
  return {
    mine, myTurn, yours, status, mode: now, held, tiles, title: `Manche ${v.round}`, limit: v.limit, lastRound: v.phase === 'play' && v.closer ? v.closer : null,
    draw: myTurn && now === null && v.drawn == null, take: myTurn && now === null && v.discardTop != null ? v.discardTop : null, choose: myTurn && v.drawn != null, canFlip: !!mine && mine.hidden > 0,
    late: mine && late.length ? late.map((p) => p.id) : null, results: v.results ? [...v.results].sort((a, b) => a.total - b.total) : null, next: v.phase === 'score' && !!mine,
  };
}
/** Pupitre d'un joueur : valeur visible, null si cachée, 'x' si la colonne a disparu */
export const board = (p) => p.cells.map((c) => (!c ? 'x' : c.up ? c.v : null));

/** Ce qui a bougé entre deux vues : [{ pid, cell, v, kind: 'flip' | 'swap' | 'gone', from }] */
export function moves(prev, v) {
  if (!prev || prev.round !== v.round) return [];
  const out = [];
  for (const p of v.players) { const old = prev.players.find((x) => x.id === p.id); if (!old) continue;
    p.cells.forEach((c, i) => { const o = old.cells[i]; if (!o) return; if (!c) { out.push({ pid: p.id, cell: i, v: o.up ? o.v : null, kind: 'gone' }); return; } if (c.up === o.up && c.v === o.v) return;
      const flip = !o.up && (prev.phase === 'reveal' || v.phase !== 'play' || (prev.drawn != null && v.discardTop === prev.drawn && c.v !== prev.drawn));
      out.push({ pid: p.id, cell: i, v: c.v, kind: flip ? 'flip' : 'swap', from: prev.drawn != null ? 'drawn' : 'discard' }); }); }
  return out;
}
