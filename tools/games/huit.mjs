let n = 0; const act = '.commandes [data-draw], .commandes [data-pass]'; const card = '.hand .carte:not([aria-disabled])';
export default { options: { hand: 4, limit: 50 }, next: ['[data-next]', '[data-pick]', card, act], boxes: ['.carte'], recap: '.results tbody tr', turns: 900,
  // une carte jouable (couleur choisie si c'est un 8), sinon pioche ou passe ; une annonce de temps en temps
  async move(page, press) {
    const go = page.locator('[data-next]'); if (await go.count()) { await press(go.first()); return true; }
    const shout = page.locator('[data-announce]'); if (n++ % 2 && await shout.count()) { await press(shout); return true; }
    const c = page.locator(card).first(); if (await c.count()) { const eight = /^8/.test(await c.getAttribute('data-card')); await press(c); if (eight) await press(page.locator('[data-pick]').nth(n % 4)); return true; }
    const a = page.locator(act).first(); if (!(await a.count())) return false; await press(a); return true;
  },
  shots: {
    options: { hand: 9, limit: 150 }, players: 4,
    bot(v, pid, r) { if (v.phase === 'score') return { type: 'next' }; if (v.turn !== pid) return null; const c = v.playable[r(Math.max(1, v.playable.length))]; return c ? { type: 'play', card: c, suit: 'SHDC'[r(4)] } : { type: v.drawn ? 'pass' : 'draw' }; },
    want: { jeu: (v, me) => v.turn === me && v.phase === 'play' && v.playable.length > 1 && !v.penalty && v.players.some((p) => p.count < 6), huit: (v, me) => v.turn === me && !v.penalty && !v.drawn && v.playable.some((c) => c[0] === '8'), penalite: (v, me) => v.turn === me && v.penalty > 0, denonce: (v, me) => v.phase === 'play' && v.players.some((p) => p.id !== me && p.count === 1 && !p.announced), addition: (v) => v.phase === 'score', fin: (v, me, over) => over },
    before: { huit: (p) => p.locator('.hand [data-card^="8"]:not([aria-disabled])').first().click() }, after: { huit: (p) => p.locator('[data-k="annuler"]').click() },
  },
};
