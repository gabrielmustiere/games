// Un équipage qui sait jouer : il réunit les mains de tous et essaie chaque coup avec le vrai moteur de règles
import { createRequire } from 'node:module';
const engine = createRequire(import.meta.url)('../../games/abysses.js');
let seed = 1; const rng = (n) => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return (seed >> 8) % n; };
function state(all) {
  const v = all[0].view; const hands = new Map(all.map((x) => [x.me, x.view.hand]));
  return { goal: v.goal, depth: v.depth, attempt: v.attempt, dives: v.dives, captain: v.captain, outCard: v.outCard, phase: v.phase, turn: v.turn, trick: structuredClone(v.trick), trickDone: v.trickDone, trickWinner: v.trickWinner, tricks: v.tricks, doneSeq: v.missions.filter((m) => m.done).length, missions: structuredClone(v.missions), draftOrder: v.draftOrder, draftIdx: v.missions.filter((m) => m.owner).length, result: null, winners: null, players: v.players.map((p) => ({ id: p.id, hand: [...hands.get(p.id)], won: p.won, comm: p.comm, commUsed: true })) };
}
const moves = (s) => { const v = engine.view(s, s.turn); return s.phase === 'draft' ? s.missions.filter((m) => !m.owner).map((m) => ({ type: 'draft', card: m.card })) : v.playable.map((card) => ({ type: 'play', card })); };
export function best(all, tries = 60) {
  const s0 = state(all); const list = moves(s0); if (list.length === 1) return list[0]; let top = null;
  for (const a of list) { let won = 0; for (let i = 0; i < tries; i++) { const s = structuredClone(s0); engine.act(s, s.turn, a, rng); while (s.phase === 'draft' || s.phase === 'play') { const m = moves(s); engine.act(s, s.turn, m[rng(m.length)], rng); } if (s.result?.ok) won++; } if (!top || won > top.won) top = { a, won }; }
  return top.a;
}
let n = 0;
const next = ['[data-next]', '[data-draft]', '.hand .carte:not([aria-disabled])'];
export default { options: { goal: 5 }, seats: 3, turns: 2500, sees: true, next, boxes: ['.carte', '.mission'], recap: '.recap',
  async move(page, press, all) {
    const again = page.locator('[data-next]'); if (await again.count()) { await press(again.first()); return true; }
    if (!(await page.locator(next.join(', ')).count())) return false;
    const comm = page.locator('[data-comm]');
    if (n++ % 9 === 0 && await comm.count()) { await press(comm); await press(page.locator('.hand .carte:not([aria-disabled])').first()); return true; } // de temps en temps, il révèle une carte
    const a = best(all); await press(page.locator(a.type === 'draft' ? `[data-draft="${a.card}"]` : `.hand [data-card="${a.card}"]`)); return true;
  },
  shots: {
    options: { goal: 5 }, players: 4, turns: 2500,
    bot(v, pid, r, all) { if (v.phase === 'end') return { type: 'next' }; if (v.phase === 'play' && v.commOptions.length && v.tricks === 1 && v.trickDone) return { type: 'comm', card: v.commOptions[0].card, kind: v.commOptions[0].kind }; return v.turn === pid ? best(all, 40) : null; },
    want: { missions: (v, me) => v.phase === 'draft' && v.turn === me && v.depth > 1, jeu: (v, me) => v.phase === 'play' && v.turn === me && v.trick.length > 1 && !v.trickDone && v.depth > 1 && v.players.some((p) => p.comm), pli: (v) => v.phase === 'play' && v.trickDone && v.depth > 2 && v.tricks > 2, plongee: (v) => v.phase === 'end', ordre: (v, me) => v.depth >= 4 && v.phase === 'play' && v.turn === me, fin: (v, me, over) => over },
  },
};
