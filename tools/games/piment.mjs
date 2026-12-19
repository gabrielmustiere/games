// Écart en plusieurs clics, dé, puis plis : le robot joue la première carte permise
const CARD = '.hand .carte:not([aria-disabled])'; const EDGE = { x: 14, y: 40 }; const next = ['[data-next]', '[data-roll]', '[data-give]', CARD];
export default { seats: 3, turns: 900, next, boxes: ['.carte', '.sept', '.donnees'], recap: '.results tbody tr',
  async move(page, press) {
    for (const s of ['[data-next]', '[data-roll]']) { const x = page.locator(s); if (await x.count()) { await press(x.first()); return true; } }
    const give = page.locator('[data-give]');
    if (await give.count()) { for (let i = 0; i < 8 && await give.isDisabled(); i++) await press(page.locator('.hand .carte[aria-pressed="false"]').nth(i), EDGE); await press(give); return true; }
    const card = page.locator(CARD); if (!(await card.count())) return false; await press(card.first(), EDGE); return true;
  },
  shots: {
    players: 4, turns: 900,
    bot(v, pid, r) {
      if (v.phase === 'score') return v.players.some((p) => p.id === pid) ? { type: 'next' } : null;
      if (v.phase === 'pass') return v.given ? null : { type: 'pass', cards: v.hand.slice(-v.passCount) };
      if (v.turn !== pid) return null; return v.phase === 'roll' ? { type: 'roll' } : { type: 'play', card: v.playable[r(v.playable.length)] };
    },
    want: {
      ecart: (v, me) => v.phase === 'pass' && v.players.some((p) => p.passed) && !v.players.find((p) => p.id === me).passed,
      de: (v, me) => v.phase === 'roll' && v.dealer === me, jeu: (v, me) => v.phase === 'play' && v.turn === me && v.trick.length > 1 && !v.trickDone && v.tricks > 3,
      diable: (v) => v.phase === 'play' && v.trickDone && v.trick.some((t) => t.card === v.devil), manche: (v) => v.phase === 'score' && v.manche > 1, fin: (v, me, over) => over,
    },
    before: { async ecart(p) { for (let i = 0; i < 3; i++) await p.locator('.hand .carte[aria-pressed="false"]').last().click({ position: EDGE }); } },
  },
};
