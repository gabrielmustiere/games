/* DÉS MENTEURS — présentation : ce qu'il faut montrer, déduit de la seule vue du serveur et de l'enchère en cours de
   composition. Module pur, testé : les règles d'enchère sont comparées à celles du serveur, qui reste l'arbitre. */
const s = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
export const dice = (n) => s(n, 'dé');
export const faceName = (f) => (f === 1 ? 'paco' : String(f));
export const bidName = (b) => `${b.qty} × ${faceName(b.face)}`;
export const wild = (v, face) => face !== 1 && !v.palifico;
export const hits = (v, d, face) => d === face || (wild(v, face) && d === 1);

/** Pourquoi « qty × face » n'est pas permis, ou null */
export function bidError(prev, qty, face, palifico, total) {
  if (qty < 1) return 'Au moins 1 dé';
  if (qty > total) return `Il n’y a que ${total} dés en jeu`;
  if (!prev) return face === 1 && !palifico ? 'On n’ouvre pas sur les pacos' : null;
  if (palifico) { if (face !== prev.face) return 'Palifico : la valeur ne change pas'; return qty > prev.qty ? null : 'Palifico : monte la quantité'; }
  if (prev.face !== 1 && face !== 1) return qty > prev.qty || (qty === prev.qty && face > prev.face) ? null : 'Plus de dés, ou une valeur plus haute';
  if (prev.face !== 1) { const min = Math.ceil(prev.qty / 2); return qty >= min ? null : `Aux pacos : au moins ${min}`; }
  if (face === 1) return qty > prev.qty ? null : 'Il faut plus de pacos';
  const min = prev.qty * 2 + 1; return qty >= min ? null : `Sortir des pacos : au moins ${min}`;
}
/** Plus petite quantité permise pour cette valeur, ou null */
export function minQty(v, face) { for (let n = 1; n <= v.total; n++) if (!bidError(v.bid, n, face, v.palifico, v.total)) return n; return null; }
/** Enchère proposée d'office : la plus petite permise */
export function defaultBid(v) { let best = null; for (const f of [2, 3, 4, 5, 6, 1]) { const n = minQty(v, f); if (n == null) continue; const w = f === 1 ? n * 2 : n; if (!best || w < best.w) best = { qty: n, face: f, w }; } return best ? { qty: best.qty, face: best.face } : { qty: 1, face: 2 }; }
/** Chance, en %, que « qty × face » soit vrai, d'après mes dés et le nombre de dés inconnus */
export function chance(v, { qty, face }) {
  const mine = v.hand || []; const need = qty - mine.filter((d) => hits(v, d, face)).length; const n = v.total - mine.length; const p = wild(v, face) ? 1 / 3 : 1 / 6;
  if (need <= 0) return 100; if (need > n) return 0;
  let pmf = (1 - p) ** n; let below = 0; for (let i = 0; i < need; i++) { below += pmf; pmf = ((pmf * (n - i)) / (i + 1)) * (p / (1 - p)); }
  return Math.max(0, Math.min(100, Math.round((1 - below) * 100)));
}

/** draft : { qty, face } choisi par le joueur ; open : la révélation est finie, on peut donner le verdict */
export function present(v, { me, name, online = () => true, draft = null, open = true }) {
  const mine = v.players.find((p) => p.id === me) || null; const alive = !!mine?.alive; const bid = v.phase === 'bid'; const myTurn = alive && bid && v.turn === me; const who = v.turn && v.turn !== me ? name(v.turn) : '';
  let status = '';
  if (v.phase === 'over') status = 'Partie terminée';
  else if (v.phase === 'reveal') status = open ? 'On compte les dés' : 'Les gobelets se lèvent…';
  else if (myTurn) status = v.bid ? 'À toi : surenchéris, ou crie Dudo !' : v.palifico ? 'À toi d’ouvrir : ta valeur ne changera plus' : 'À toi d’ouvrir les enchères';
  else status = `${mine && !alive ? 'Tu es éliminé · ' : ''}${who} ${online(v.turn) ? 'réfléchit…' : 'est hors ligne'}`;
  if (!mine && v.phase !== 'over') status += ' · Tu regardes la partie';
  let compose = null;
  if (myTurn) { const d = draft || defaultBid(v); compose = { ...d, error: bidError(v.bid, d.qty, d.face, v.palifico, v.total), odds: chance(v, d), faces: [1, 2, 3, 4, 5, 6].map((f) => ({ face: f, min: minQty(v, f) })), max: v.total }; }
  const r = v.reveal; let verdict = null;
  if (r && open) {
    const caller = r.caller === me ? 'Tu' : name(r.caller); const lost = r.loser === me ? 'Tu perds un dé' : r.loser ? `${name(r.loser)} perd un dé` : '';
    verdict = {
      title: r.kind === 'dudo' ? 'Dudo !' : 'Pile !', call: r.kind === 'dudo' ? `${caller} ${r.caller === me ? 'accuses' : 'accuse'} ${r.bidder === me ? 'ton enchère' : name(r.bidder)} de mentir` : `${caller} ${r.caller === me ? 'paries' : 'parie'} que l’enchère est exacte`,
      bid: r.bid, count: r.count, wild: r.bid.face !== 1 && !r.palifico, good: !!r.gainer,
      text: r.gainer ? `${r.gainer === me ? 'Tu tombes' : `${name(r.gainer)} tombe`} pile ${r.full ? '(déjà au maximum)' : ': un dé de plus !'}` : `${lost}${r.eliminated ? (r.loser === me ? ' et tu es éliminé' : ', éliminé !') : ''}`,
      palifico: r.palificoNext ? `${r.palificoNext === me ? 'Il ne te reste' : `Il ne reste à ${name(r.palificoNext)}`} qu’un dé : la prochaine manche sera palifico` : null,
      rows: v.players.filter((p) => p.dice?.length).map((p) => ({ pid: p.id, dice: p.dice.map((d) => ({ d, hit: d === r.bid.face || (r.bid.face !== 1 && !r.palifico && d === 1) })) })),
    };
  }
  const focus = compose ? compose.face : bid ? v.bid?.face ?? null : r?.bid.face ?? null; const counts = r ? { palifico: r.palifico } : v;
  return {
    mine, alive, myTurn, status, compose, verdict, title: `Manche ${v.round}`, total: v.total, palifico: v.palifico, bid: bid ? v.bid : null, dudo: myTurn && !!v.bid, pile: v.canPile,
    bidOdds: bid && v.bid && alive && v.bid.pid !== me ? chance(v, v.bid) : null, late: alive && bid && v.turn !== me && !online(v.turn) ? v.turn : null, next: v.phase === 'reveal' && !!mine && open,
    hand: (v.hand || mine?.dice || []).map((d) => ({ d, hit: focus != null && hits(counts, d, focus) })),
  };
}
/** Dernière enchère d'un joueur dans la manche */
export const said = (v, pid) => (v.phase === 'bid' ? v.history.findLast((h) => h.pid === pid) || null : null);
