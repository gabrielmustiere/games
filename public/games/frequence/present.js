/* FRÉQUENCE — présentation : ce qu'il faut montrer, déduit de la seule vue du serveur. Module pur, testé : la cible ne sort
   que si le serveur la donne, les zones dessinées valent les points du serveur. */
export const many = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
/** Les spectres arrivent en capitales : on les montre en casse normale */
export const phrase = (t) => { const s = String(t).toLocaleLowerCase('fr-FR').replace('hercule', 'Hercule'); return s[0].toLocaleUpperCase('fr-FR') + s.slice(1); };
export const VERDICT = { 4: 'En plein sur la fréquence !', 3: 'Très bonne réception', 2: 'Ça grésille, mais ça passe', 0: 'Friture sur la ligne' };
/** Secteurs autour de la cible, du centre vers l'extérieur, coupés aux bords : { pts, from, to } en unités du cadran */
export function sectors(target, zones) {
  if (target == null) return []; const out = []; let inner = -1; const cut = (a, b, pts) => { const from = Math.max(0, a); const to = Math.min(100, b); if (to >= from) out.push({ pts, from, to }); };
  for (const z of zones) { if (inner < 0) cut(target - z.max, target + z.max, z.pts); else { cut(target - z.max, target - inner - 1, z.pts); cut(target + inner + 1, target + z.max, z.pts); } inner = z.max; } return out;
}
export function present(v, { me, name, online = () => true }) {
  const mine = v.players.find((p) => p.id === me) || null; const over = v.phase === 'over'; const shown = over || v.phase === 'reveal'; const teams = v.mode === 'teams'; const emitter = v.emitter === me && !!mine; const gone = (l) => !l.some(online);
  const form = v.phase === 'clue' && emitter ? { reroll: v.canReroll } : null; const tune = v.phase === 'guess' && !!mine && v.guessers.includes(me); const lock = v.phase === 'guess' && !!mine && (tune || gone(v.guessers)); const bet = v.phase === 'bet' && !!mine && v.bettors.includes(me);
  const skip = !mine ? null : v.phase === 'clue' && !emitter && !online(v.emitter) ? `${name(v.emitter)} est hors ligne : passer la main` : v.phase === 'bet' && !bet && gone(v.bettors) ? 'L’équipe adverse est hors ligne : passer le pari' : null;
  const active = teams ? v.teams[v.activeTeam].name : ''; const rival = teams ? v.teams[1 - v.activeTeam].name : ''; let status = '';
  if (over) status = 'Fin des émissions';
  else if (v.phase === 'clue') status = emitter ? 'À toi d’émettre : vise la cible' : `${name(v.emitter)} ${online(v.emitter) ? 'cherche un indice…' : 'est hors ligne'}`;
  else if (v.phase === 'guess') status = tune ? 'Réglez ensemble, puis verrouillez' : emitter ? 'Ils règlent. Plus un mot !' : teams && mine ? `${active} règle : préparez votre pari` : 'L’aiguille tourne…';
  else if (v.phase === 'bet') status = bet ? 'La cible est-elle à gauche ou à droite ?' : `${rival} parie : gauche ou droite ?`;
  else status = VERDICT[v.result.pts];
  if (!mine && !over) status += ' · Tu regardes la partie';
  const r = shown ? v.result : null;
  return {
    mine, emitter, form, tune, lock, bet, skip, next: v.phase === 'reveal' && !!mine, yours: !!form || tune || bet, status, title: `Manche ${v.round}${v.rounds ? `/${v.rounds}` : ''}`, left: phrase(v.spectrum[0]), right: phrase(v.spectrum[1]),
    clue: v.clue, by: v.emitter, dial: v.dial, live: v.phase === 'guess' || v.phase === 'bet' || shown, sectors: sectors(v.target, v.zones), target: v.target, secret: !shown && v.target != null,
    score: teams ? v.teams.map((t, i) => ({ name: t.name, score: t.score, goal: v.goal, active: i === v.activeTeam && !over, mine: t.members.includes(me) })) : null, common: teams ? null : { score: v.score, max: v.maxScore, need: v.need, rating: v.finalRating || v.rating },
    result: r && { pts: r.pts, target: r.target, dial: r.dial, gap: r.gap, text: VERDICT[r.pts], team: teams ? active : null, bet: !teams || r.pts === 4 ? null : r.bet ? { by: r.betBy, side: r.bet === 'left' ? 'à gauche' : 'à droite', ok: r.betOk, team: rival } : { none: true } },
  };
}
/** Rôle d'un joueur dans la manche */
export function duty(v, pid) { if (v.phase === 'over') return null; if (pid === v.emitter) return 'Émet'; if (v.phase === 'guess' && v.guessers.includes(pid)) return 'Règle'; return v.phase === 'bet' && v.bettors.includes(pid) ? 'Parie' : null; }
export const history = (v) => [...v.history].reverse().map((h) => ({ round: h.round, left: phrase(h.left), right: phrase(h.right), clue: h.clue, emitter: h.emitter, team: h.team == null ? null : v.teams[h.team].name, target: h.target, dial: h.dial, pts: h.pts, bet: h.bet == null ? null : h.betOk ? '+1' : '0' }));
export const ending = (v) => (v.mode === 'teams' ? `${v.teams[0].name} ${v.teams[0].score}, ${v.teams[1].name} ${v.teams[1].score}` : `${v.score} points sur ${v.maxScore}. ${v.winners.length ? 'Objectif atteint' : `Il en fallait ${v.need}`}`);
export const headline = (v) => (v.mode === 'teams' ? `${v.teams.find((t) => t.members.includes(v.winners[0])).name} gagne` : v.finalRating);
