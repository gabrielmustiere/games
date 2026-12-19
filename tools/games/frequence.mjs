// EQUIPES=1 : captures du mode équipes ; le contrôle joue toujours en équipes, avec paris
const teams = !!process.env.EQUIPES; let n = 0;
export default { seats: 4, options: { mode: 1 }, sees: true, next: ['[data-emettre]', '[data-lock]', '[data-side]', '[data-next]'], boxes: ['.cadran', '.extreme', '.afficheur', '.reglage .btn', '.champ'], recap: '.results tbody tr', turns: 600,
  // l'émetteur connaît la cible : les régleurs s'en approchent, plus ou moins bien
  async move(page, press, all) {
    const has = async (s) => (await page.locator(s).count()) > 0; const v = all[0].view;
    if (await has('[data-emettre]')) { await page.locator('#emission').fill(`Indice ${'abcdefgh'[n++ % 8]}`); await press(page.locator('[data-emettre]')); return true; }
    if (await has('[data-lock]')) { const target = all.find((x) => x.view.target != null)?.view.target ?? 50; const k = n++; const steps = Math.round((target - v.dial) / 5) + (k % 3 === 2 ? 2 : 0); for (let i = 0; i < Math.min(10, Math.abs(steps)); i++) await press(page.locator(`[data-d="${steps > 0 ? 5 : -5}"]`)); await press(page.locator('[data-lock]')); await page.waitForFunction(() => !document.querySelector('[data-lock]')); return true; } // la position part d'abord, le verrou ensuite
    if (await has('[data-side]')) { await press(page.locator(`[data-side="${n++ % 2 ? 'left' : 'right'}"]`)); return true; }
    if (await has('[data-next]')) { await press(page.locator('[data-next]')); return true; } return false;
  },
  shots: {
    players: teams ? 6 : 5, options: teams ? { mode: 1 } : { mode: 0, rounds: 8 }, turns: 400,
    bot(v, pid, r, all) {
      if (v.phase === 'clue') return v.emitter === pid ? { type: 'clue', clue: ['Un bain chaud', 'Une cantine', 'Un chat', 'Le lundi matin', 'Une crêpe', 'Un bibliothécaire'][r(6)] } : null; if (v.phase === 'reveal') return { type: 'next' }; if (v.phase === 'bet') return v.bettors.includes(pid) ? { type: 'bet', side: r(2) ? 'left' : 'right' } : null;
      if (v.phase !== 'guess' || !v.guessers.includes(pid)) return null; const target = all.find((x) => x.view.target != null)?.view.target ?? 50; return v.dialBy && r(2) ? { type: 'lock' } : { type: 'dial', pos: Math.max(0, Math.min(100, target + r(31) - 15)) };
    },
    want: teams ? { parier: (v, me) => v.phase === 'bet' && v.bettors.includes(me), equipes: (v, me) => v.phase === 'guess' && v.guessers.includes(me) && !!v.dialBy, paris: (v) => v.phase === 'reveal' && v.result.pts < 4 && v.round > 1, finequipes: (v, me, over) => over }
      : { emettre: (v, me) => v.phase === 'clue' && v.emitter === me, regler: (v, me) => v.phase === 'guess' && v.guessers.includes(me) && !!v.dialBy && v.dialBy !== me, attente: (v, me) => v.phase === 'clue' && v.emitter !== me, reveler: (v) => v.phase === 'reveal' && v.result.pts > 1, journal: (v) => v.history.length > 3, fin: (v, me, over) => over },
    covers: ['journal'], before: { journal: (p) => p.locator('[data-k="journal"]').click() }, after: { journal: (p) => p.locator('[data-k="fermer"]').click() },
  },
};
