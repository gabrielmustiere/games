/* NÉON — présentation : ce qu'il faut montrer, déduit de la seule vue du serveur et des cases choisies par le joueur avant
   de valider. Module pur, testé : les cases permises sont comparées à celles du serveur, qui reste l'arbitre. */
export const ROWS = ['rose', 'jaune', 'vert', 'bleu'];
export const LABEL = { rose: 'Rose', jaune: 'Jaune', vert: 'Vert', bleu: 'Bleu' };
export const LAST = 10;
const UP = { rose: true, jaune: true, vert: false, bleu: false }; const MIN = 5;
export const valueAt = (row, i) => (UP[row] ? i + 2 : 12 - i);
export const indexOf = (row, value) => (UP[row] ? value - 2 : 12 - value);
export const tri = (n) => (n * (n + 1)) / 2;
export const count = (p, r) => p.marks[r].length + (p.locks[r] ? 1 : 0);
export const points = (n) => `${n} point${Math.abs(n) > 1 ? 's' : ''}`;
export const START = { stage: 'white', white: null, color: null };

/** Peut-on allumer `value` dans ce tube ? extra : case déjà choisie dans ce tube pendant ce tour */
export function canMark(v, p, row, value, extra = -1) {
  if (v.closed[row] || !Number.isInteger(value) || value < 2 || value > 12) return false; const i = indexOf(row, value);
  if (i <= Math.max(-1, extra, ...p.marks[row])) return false;
  return i !== LAST || p.marks[row].length + (extra >= 0 ? 1 : 0) >= MIN;
}
/** Cases proposées à cette étape : Map « tube:case » → { kind, row, w, value } */
export function options(v, p, roller, sel) {
  const out = new Map();
  if (sel.stage === 'white') { for (const row of ROWS) if (canMark(v, p, row, v.whiteSum)) out.set(`${row}:${indexOf(row, v.whiteSum)}`, { kind: 'white', row, value: v.whiteSum }); } else if (roller) {
    for (const row of ROWS) { if (v.dice[row] == null) continue; const extra = sel.white === row ? indexOf(row, v.whiteSum) : -1; [v.dice.w1, v.dice.w2].forEach((d, w) => { const value = d + v.dice[row]; const k = `${row}:${indexOf(row, value)}`; if (!out.has(k) && canMark(v, p, row, value, extra)) out.set(k, { kind: 'color', row, w, value }); }); }
  }
  return out;
}
/** Choix en cours, ou déjà validés : Map « tube:case » → 'white' | 'color' */
export function chosen(v, p, sel) {
  const white = p.done && p.choice ? p.choice.white?.row ?? null : sel.white; const color = p.done && p.choice ? p.choice.color : sel.color; const out = new Map();
  if (v.phase !== 'mark') return out; if (white) out.set(`${white}:${indexOf(white, v.whiteSum)}`, 'white'); if (color) out.set(`${color.row}:${indexOf(color.row, color.value)}`, 'color'); return out;
}
const list = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} et ${names.at(-1)}` : names[0] || '');

/** sel : { stage, white, color } ; rolling : les dés roulent encore, rien ne révèle le résultat */
export function present(v, { me, name, online = () => true, sel = START, rolling = false }) {
  const mine = v.players.find((p) => p.id === me) || null; const roller = v.roller === me; const away = !online(v.roller); const mark = v.phase === 'mark' && !!mine && !mine.done && !rolling;
  const opts = mark ? options(v, mine, roller, sel) : new Map(); const picked = mine && !rolling ? chosen(v, mine, sel) : new Map(); const what = [...picked].map(([k]) => { const [row, i] = k.split(':'); return `${valueAt(row, Number(i))} ${LABEL[row].toLowerCase()}`; });
  let status = 'Partie terminée';
  if (v.phase === 'roll') status = roller ? 'À toi : lance les dés !' : away && mine ? `${name(v.roller)} est hors ligne : lance à sa place` : `${name(v.roller)} va lancer les dés…`;
  else if (rolling) status = 'Les dés roulent…';
  else if (mark) status = !roller ? (opts.size ? `Allume le ${v.whiteSum} dans un tube, ou passe` : `Aucune case pour le ${v.whiteSum} : passe`) : sel.stage === 'white' ? (opts.size ? `1/2 · Allume le ${v.whiteSum}, ou passe à la suite` : `1/2 · Rien pour le ${v.whiteSum} : passe à la suite`) : opts.size || sel.color ? '2/2 · Un blanc + un dé de couleur' : '2/2 · Aucune combinaison possible';
  else if (v.phase === 'mark') status = `On attend ${list(v.players.filter((p) => !p.done).map((p) => name(p.id)))}`;
  if (!mine && v.phase !== 'over') status += ' · Tu regardes la partie';
  const rows = mine ? ROWS.map((row) => {
    const n = count(mine, row); const extra = [...picked.keys()].reduce((t, k) => t + (k.startsWith(`${row}:`) ? (k.endsWith(`:${LAST}`) ? 2 : 1) : 0), 0); const last = Math.max(-1, ...mine.marks[row]);
    return { row, closed: v.closed[row], points: tri(n), after: tri(n + extra), lock: mine.locks[row] || picked.has(`${row}:${LAST}`), cells: Array.from({ length: LAST + 1 }, (_, i) => { const k = `${row}:${i}`; const lit = mine.marks[row].includes(i); return { i, value: valueAt(row, i), lit, lost: !lit && i < last, picked: picked.get(k) || null, option: opts.get(k) || null }; }) };
  }) : [];
  const penalty = mark && roller && !what.length;
  return {
    mine, roller, mark, status, yours: mark || (v.phase === 'roll' && roller), rows, title: `Lancer ${v.rolls + (v.phase === 'roll' ? 1 : 0)}`, shut: ROWS.filter((r) => v.closed[r]).length,
    roll: v.phase === 'roll' && !!mine && (roller || away) ? (roller ? 'Lancer les dés' : `Lancer pour ${name(v.roller)}`) : null,
    skip: mark && roller && sel.stage === 'white' ? (sel.white ? 'Combinaison' : 'Passer à la suite') : null, clear: mark && (what.length > 0 || sel.stage === 'color'),
    done: mark ? { text: penalty ? 'Terminé : pénalité −5' : what.length ? `Terminé : ${what.join(' + ')}` : 'Passer', penalty } : null,
    absent: v.phase === 'mark' && !!mine && v.players.some((p) => !p.done && !online(p.id)),
    total: mine ? rows.reduce((t, r) => t + r.after, 0) - 5 * mine.penalties : 0,
    log: v.last && v.phase !== 'mark' ? v.last.marks.map((m) => ({ pid: m.pid, text: moves(m) })) : null, ranking: [...v.players].sort((a, b) => b.total - a.total),
  };
}
/** Ce qu'un joueur a fait d'un lancer */
export const moves = (m) => (m.penalty ? 'pénalité −5' : [m.white, m.color].filter(Boolean).map((x) => `${x.value} ${LABEL[x.row].toLowerCase()}`).join(' + ') || (m.afk ? 'absent' : 'rien'));
