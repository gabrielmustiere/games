let n = 0;
export default { options: { goal: 100 }, next: ['[data-next]', '[data-target]', '[data-draw]'], boxes: ['.carte'], recap: '.results tbody tr', turns: 900,
  async move(page, press) {
    for (const s of ['[data-next]', '[data-target]']) { const x = page.locator(s); const k = await x.count(); if (k) { await press(x.nth(n++ % k)); return true; } }
    const stop = page.locator('[data-stop]:not([disabled])'); if (await stop.count() && await page.locator('.hand .carte').count() >= 3 + (n++ % 3)) { await press(stop); return true; }
    const draw = page.locator('[data-draw]'); if (!(await draw.count())) return false; await press(draw); return true;
  },
  shots: {
    options: { goal: 200 }, players: 4,
    bot(v, pid, r) { const p = v.players.find((x) => x.id === pid); if (v.phase === 'score') return { type: 'next' }; if (v.chooser === pid) return { type: 'target', target: v.targets[r(v.targets.length)] }; if (v.phase !== 'play' || v.turn !== pid) return null; return p.risk > 32 || p.potential > 45 ? { type: 'stop' } : { type: 'draw' }; },
    want: { choix: (v, me) => v.turn === me && v.players.find((p) => p.id === me).cards.length >= 4 && v.players.filter((p) => p.cards.length > 2).length >= 3, cible: (v, me) => v.chooser === me, surchauffe: (v) => v.phase === 'play' && v.players.some((p) => p.status === 'busted') && v.players.some((p) => p.status === 'stopped'), manche: (v) => v.phase === 'score', fin: (v, me, over) => over },
  },
};
