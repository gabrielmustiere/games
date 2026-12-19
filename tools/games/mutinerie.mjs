let n = 0;
export default { seats: 5, next: ['[data-ack]', '[data-propose]', '.votes:not(.fait) [data-vote]', '[data-card]', '[data-accuse]'], boxes: ['.marin', '.ile', '.role', '.carte-mission', '.poudre'], recap: '.results tbody tr', turns: 1500,
  // équipages variés, quelques refus, un mutin sur deux sabote
  async move(page, press) {
    const has = async (s) => (await page.locator(s).count()) > 0; const ack = page.locator('[data-ack]'); if (await ack.count()) await press(ack);
    if (await has('[data-propose]')) { const all = page.locator('[data-marin]'); const size = await all.count(); let i = n++; while (await has('[data-propose][disabled]')) { const b = all.nth(i++ % size); if ((await b.getAttribute('aria-pressed')) === 'false') await press(b); } await press(page.locator('[data-propose]')); return true; }
    if (await has('.votes:not(.fait)')) { await press(page.locator(`[data-vote="${n++ % 4 === 3 ? 0 : 1}"]`)); return true; }
    if (await has('[data-card]')) { const bad = await page.evaluate(() => window.pixeltable.state.match.view.canSabotage); await press(page.locator(`[data-card="${bad && n++ % 2 ? 'sabo' : 'ok'}"]`)); return true; }
    if (await has('[data-accuse]')) { await press(page.locator('[data-marin]').first()); await press(page.locator('[data-accuse]')); return true; }
    return false;
  },
  shots: {
    players: 7, turns: 900,
    bot(v, pid, r) {
      const me = v.players.find((p) => p.id === pid); if (v.phase === 'pick') { if (v.captain !== pid) return null; const crew = [pid]; const ids = v.players.map((p) => p.id); while (crew.length < v.sizes[v.quest]) { const x = ids[r(ids.length)]; if (!crew.includes(x)) crew.push(x); } return { type: 'propose', crew }; }
      if (v.phase === 'vote') return me.voted ? null : { type: 'vote', yes: r(100) < 56 }; if (v.phase === 'mission') return v.crew.includes(pid) && !me.played ? { type: 'play', card: v.canSabotage && r(3) === 0 ? 'sabo' : 'ok' } : null;
      if (v.phase === 'accuse' && v.canSabotage) { const l = v.players.filter((p) => p.role !== 'mutin'); return { type: 'accuse', target: l[r(l.length)].id }; } return null;
    },
    want: {
      role: () => true, equipage: (v, me) => v.phase === 'pick' && v.captain === me, vote: (v, me) => v.phase === 'vote' && v.myVote == null && v.players.filter((p) => p.voted).length > 2, expedition: (v, me) => v.phase === 'mission' && v.crew.includes(me) && !v.myCard,
      resultat: (v, me) => v.phase === 'pick' && v.captain !== me && v.results.length > 1, refus: (v) => v.refusals > 0 && v.results.length > 0, journal: (v) => v.history.length > 4, accuser: (v) => v.phase === 'accuse', fin: (v, me, over) => over,
    },
    covers: ['journal'], before: { equipage: (p) => p.locator('[data-marin]').nth(1).click(), refus: (p) => p.locator('[data-role]').click(), journal: (p) => p.locator('[data-k="journal"]').click() }, after: { role: (p) => p.locator('[data-ack]').click(), refus: (p) => p.locator('[data-role]').click(), journal: (p) => p.locator('[data-k="fermer"]').click() },
  },
};
