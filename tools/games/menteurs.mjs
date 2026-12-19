import { chance, defaultBid } from '../../public/games/menteurs/present.js';
let n = 0;
export default { options: { dice: 3 }, seats: 3, next: ['[data-next]', '[data-bid]:not([disabled])', '[data-dudo]'], boxes: ['.mes-des span', '.valeur'], recap: '.main-levee li', turns: 900,
  // annonce la plus petite enchère, change parfois de valeur, crie Dudo ou Pile de temps en temps
  async move(page, press) {
    const go = page.locator('[data-next]'); if (await go.count()) { await press(go.first()); return true; }
    const k = n++; const dudo = page.locator('[data-dudo]'); const bid = page.locator('[data-bid]:not([disabled])'); const pile = page.locator('[data-pile]');
    if (!(await bid.count()) && !(await dudo.count())) return false;
    if (k % 7 === 6 && await pile.count()) { await press(pile); return true; }
    if (await dudo.count() && (k % 4 === 3 || !(await bid.count()))) { await press(dudo); return true; }
    if (k % 3 === 1) { const f = page.locator('.valeur:not([disabled])'); await press(f.nth(k % await f.count())); }
    await press(page.locator('[data-bid]')); return true;
  },
  shots: {
    options: { dice: 5 }, players: 4,
    bot(v, pid, r) { if (v.phase === 'reveal') return { type: 'next' }; if (v.turn !== pid) return null; if (v.bid && chance(v, v.bid) < 35 + r(15)) return { type: 'dudo' }; const b = defaultBid(v); return r(3) || !v.bid ? { type: 'bid', ...b } : { type: 'dudo' }; },
    want: { ouvrir: (v, me) => v.turn === me && !v.bid, encherir: (v, me) => v.turn === me && v.history.length >= 3, pile: (v, me) => v.canPile && v.turn !== me && v.history.length > 1, dudo: (v) => v.phase === 'reveal', fin: (v, me, over) => over },
  },
};
