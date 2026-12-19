export default { options: { lives: 2, start: 3 }, next: ['[data-next]', '[data-bid]:not([disabled])', '[data-exc]', '[data-play-exc]', '.hand .carte:not([aria-disabled])'], boxes: ['.carte'], recap: '.results tbody tr',
  // l'Excuse se joue en deux temps : le premier clic ne parle pas encore au serveur
  async move(page, press) { const el = page.locator(this.next.join(', ')).first(); if (!(await el.count())) return false; const excuse = await el.getAttribute('data-card') === '0'; await press(el); if (excuse) await press(page.locator('[data-play-exc]').first()); return true; },
  shots: {
    options: { lives: 3, start: 4 },
    bot(v, pid) { if (v.phase === 'score') return v.players.some((p) => p.id === pid) ? { type: 'next' } : null; if (v.turn !== pid) return null; if (v.phase === 'bid') return { type: 'bid', bid: v.forbidden === 1 ? 0 : 1 }; if (v.phase === 'excuse') return { type: 'excuse', as: 22 }; return { type: 'play', card: v.hand.at(-1), as: 22 }; },
    want: { annonce: (v, me) => v.phase === 'bid' && v.turn === me && v.cards > 1, jeu: (v, me) => v.phase === 'play' && v.turn === me && v.trick.length > 0 && !v.trickDone, pli: (v) => v.phase === 'play' && v.trickDone, resultats: (v) => v.phase === 'score', front: (v, me) => v.phase === 'bid' && v.cards === 1 && v.turn === me, fin: (v, me, over) => over },
  },
};
