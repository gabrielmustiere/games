/* ORACLES — présentation : ce qu'il faut montrer, déduit de la seule vue du serveur. Module pur, testé : la clé ne sort que
   si le serveur la donne, et un indice est jugé comme il le jugera. */
export const INF = 'inf'; export const TEAMS = ['sun', 'moon'];
export const TEAM = { sun: { name: 'Soleil', le: 'le Soleil', du: 'du Soleil' }, moon: { name: 'Lune', le: 'la Lune', du: 'de la Lune' } };
export const COLOR = { sun: 'rune du Soleil', moon: 'rune de la Lune', neutral: 'mot neutre', curse: 'mot maudit' };
export const other = (t) => (t === 'sun' ? 'moon' : 'sun');
export const many = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
export const cap = (t) => t[0].toLocaleUpperCase('fr-FR') + t.slice(1);
/** Les mots arrivent en capitales : on les montre en casse normale */
export const word = (w) => (w ? cap(String(w).toLocaleLowerCase('fr-FR')) : '');
export const countLabel = (n) => (n === INF ? '∞' : String(n));
const flat = (w) => String(w).replace(/œ/gi, 'oe').replace(/æ/gi, 'ae').normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '').toUpperCase();

/** Pourquoi cet indice est refusé : '' s'il est vide, null s'il est bon */
export function clueProblem(v, text) {
  const w0 = text.trim(); if (!w0) return ''; if (/\s/.test(w0)) return 'Un seul mot, sans espace'; if (!/^[\p{L}\p{N}'’-]+$/u.test(w0)) return 'Lettres seulement'; const f = flat(w0); if (f.length < 2) return 'Indice trop court';
  for (let i = 0; i < 25; i++) { if (v.revealed[i]) continue; const w = flat(v.words[i]); if (f === w) return `Interdit : « ${word(v.words[i])} » est dans la grille`; if ((w.length >= 3 && f.includes(w)) || (f.length >= 3 && w.includes(f))) return `Interdit : trop proche de « ${word(v.words[i])} »`; }
  return null;
}
export const tries = (count) => (count === INF || count === 0 ? 'Tes mages auront des essais illimités' : `Tes mages auront ${many(count + 1, 'essai')} au plus`);

export function present(v, { me, name, online = () => true }) {
  const mine = v.players.find((p) => p.id === me) || null; const { turn } = v; const over = v.phase === 'over'; const playing = v.phase === 'clue' || v.phase === 'guess'; const oracle = turn ? v.oracles[turn] : null;
  const form = v.phase === 'clue' && !!mine && oracle === me; const guesser = !!mine && mine.team === turn && !mine.oracle && !mine.seer; const guess = v.phase === 'guess' && guesser;
  const away = v.phase === 'guess' && v.players.filter((p) => p.team === turn && !p.oracle && !p.seer).every((p) => !online(p.id));
  const pass = v.phase === 'guess' && !!mine && ((guesser && v.clue.guesses >= 1) || away) ? (away && !guesser ? 'Passer : les mages sont absents' : 'Passer la main') : null;
  const replace = playing && mine ? TEAMS.filter((t) => v.oracles[t] && !online(v.oracles[t]) && v.players.some((p) => p.team === t && p.id !== v.oracles[t] && online(p.id))) : [];
  const at = v.pointed; let status = '';
  if (over) status = 'Partie terminée';
  else if (v.phase === 'teams') status = v.ready ? 'Les guildes sont prêtes' : 'Il faut 2 joueurs et un oracle par guilde';
  else if (v.phase === 'clue') status = form ? `Oracle ${TEAM[turn].du} : donne ton indice` : `${name(oracle)} ${online(oracle) ? `cherche un indice pour ${mine?.team === turn ? 'vous' : TEAM[turn].le}…` : 'est hors ligne'}`;
  else if (guess) status = at ? `Révéler « ${word(v.words[at.i])} » ? Touche encore` : 'À vous : touche un mot pour le pointer';
  else if (mine && oracle === me) status = 'Tes mages cherchent. Plus un mot !';
  else if (mine?.seer && !mine.oracle && mine.team === turn) status = 'Tu as vu la clé : tu ne devines plus'; else status = `${cap(TEAM[turn].le)} cherche ses runes…`;
  if (!mine && !over) status += ' · Tu regardes la partie';
  const k = v.clue; const left = k && k.max != null ? k.max - k.guesses : null;
  return {
    mine, status, form, guess, pass, replace, yours: form || guess, title: v.phase === 'teams' ? 'Les guildes' : over ? 'Grimoire ouvert' : `Indice n° ${Math.max(1, v.clues)}`,
    lobby: v.phase === 'teams' ? { can: !!mine, ready: v.ready, guilds: TEAMS.map((t) => ({ team: t, first: v.start === t, list: v.players.filter((p) => p.team === t), join: !!mine && mine.team !== t, rise: !!mine && mine.team === t && !mine.oracle })) } : null,
    clue: v.phase === 'guess' ? { team: turn, word: word(k.word), count: countLabel(k.count), text: left == null ? 'essais illimités' : `${many(left, 'essai')} restant${left > 1 ? 's' : ''}` } : null,
    grid: v.words ? v.words.map((w, i) => { const r = v.revealed[i]; return { i, word: word(w), open: r ? r.color : null, key: !r && v.key ? v.key[i] : null, pointed: !r && at?.i === i ? at.pid : null, can: guess && !r }; }) : null, seer: !!v.key && !over,
    score: v.phase === 'teams' ? null : TEAMS.map((t) => ({ team: t, left: v.left[t], total: v.total[t], turn: turn === t })),
  };
}
export const ending = (v) => (v.reason === 'curse' ? `${cap(TEAM[other(v.winTeam)].le)} a révélé le mot maudit` : `Toutes les runes ${TEAM[v.winTeam].du} sont révélées`);
/** Tablettes posées sur la table : rien avant l'ouverture du grimoire */
export const tablets = (v) => (v.words ? v.words.map((_, i) => ({ i, open: v.revealed[i]?.color || null, key: !v.revealed[i] && v.key ? v.key[i] : null, up: v.pointed?.i === i })) : []);
