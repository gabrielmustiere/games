const ACT = '[data-act]:not([disabled])'; let n = 0;
export default { seats: 3, next: [ACT, '[data-pass]', '[data-lose]', '[data-exchange]'], boxes: ['.action', '.perso', '.decret', '.echange'], recap: '.results tbody tr', turns: 900,
  // attaque dès qu'il peut, bluffe sinon ; conteste et contre de temps en temps
  async move(page, press) {
    const has = async (s) => (await page.locator(s).count()) > 0; const k = n++;
    if (await has('[data-lose]')) { await press(page.locator('[data-lose]').first()); return true; }
    if (await has('[data-exchange]')) { while (await has('[data-exchange][disabled]')) await press(page.locator('[data-keep][aria-pressed="false"]').last()); await press(page.locator('[data-exchange]')); return true; }
    if (await has('[data-pass]')) { if (k % 5 === 2 && await has('[data-challenge]')) await press(page.locator('[data-challenge]')); else if (k % 3 === 1 && await has('[data-block]')) await press(page.locator('[data-block]').first()); else await press(page.locator('[data-pass]')); return true; }
    if (!(await has(ACT))) return false;
    const pickOne = ['revolte', 'poison', ['impot', 'transmutation', 'pillage', 'collecte', 'revenu'][k % 5], 'revenu']; for (const a of pickOne) { const b = page.locator(`[data-act="${a}"]:not([disabled])`); if (await b.count()) { await press(b); break; } }
    if (await has('[data-target]')) await press(page.locator('[data-target]').first()); return true;
  },
  shots: {
    players: 4, turns: 1500,
    bot(v, pid, r) {
      const p = v.players.find((x) => x.id === pid); if (!p.alive) return null; const mine = p.cards.filter((x) => !x.revealed).map((x) => x.role); const pd = v.pending;
      if (v.phase === 'lose') return v.loser === pid ? { type: 'lose', index: p.cards.findIndex((x) => !x.revealed) } : null;
      if (v.phase === 'exchange') return pd.actor === pid ? { type: 'exchange', keep: [...v.options.keys()].slice(0, pd.keep) } : null;
      if (v.phase === 'action') { if (v.turn !== pid) return null; const foes = v.players.filter((x) => x.alive && x.id !== pid); const t = foes[r(foes.length)]; const go = (action, target) => ({ type: 'action', action, ...(target ? { target: target.id } : {}) }); if (p.gold >= 7) return go('revolte', t); if (p.gold >= 3 && r(6) === 0) return go('poison', t); if (r(3) === 0) return go('transmutation'); if (t.gold && r(3) === 0) return go('pillage', t); return go(['impot', 'collecte', 'revenu'][r(3)]); }
      if (!pd?.waiting.includes(pid)) return null;
      if (v.phase === 'block') { const role = { collecte: ['tresorier'], pillage: ['corsaire', 'alchimiste'], poison: ['garde'] }[pd.action].find((x) => mine.includes(x) || r(6) === 0); return role ? { type: 'block', role } : { type: 'pass' }; }
      return r(9) === 0 ? { type: 'challenge' } : { type: 'pass' };
    },
    want: {
      cible: (v, me) => { const p = v.players.find((x) => x.id === me); return v.phase === 'action' && v.turn === me && p.gold < 10 && v.players.filter((x) => x.gold && x.id !== me).length > 1; },
      action: (v, me) => v.phase === 'action' && v.turn === me && v.log.length > 4,
      contester: (v, me) => v.phase === 'challenge' && v.pending.waiting.includes(me) && !!v.pending.target, contrer: (v, me) => v.phase === 'block' && v.pending.waiting.includes(me), contre: (v, me) => v.phase === 'challengeBlock' && v.pending.waiting.includes(me),
      transmuter: (v, me) => v.phase === 'exchange' && v.pending.actor === me, perdre: (v, me) => v.phase === 'lose' && v.loser === me, aide: (v) => v.log.length > 8, fin: (v, me, over) => over,
    },
    covers: ['aide'], before: { cible: (p) => p.locator('[data-act="pillage"]').click(), transmuter: (p) => p.locator('[data-keep="1"]').click(), aide: (p) => p.locator('[data-k="aide"]').click() }, after: { aide: (p) => p.locator('[data-k="fermer"]').click() },
  },
};
