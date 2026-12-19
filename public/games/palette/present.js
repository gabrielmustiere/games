/* PALETTE — présentation : ce qu'il faut montrer, déduit de la seule vue du serveur et des pigments que le joueur a en main
   avant de choisir une ligne. Module pur, testé : lignes permises et points annoncés sont comparés à ceux du serveur. */
export const NAMES = ['rouge', 'jaune', 'vert', 'bleu', 'violet']; export const BRUSH = 'B';
const FLOOR = [-1, -1, -2, -2, -2, -3, -3];
export const colOf = (color, row) => (color + row) % 5; export const colorAt = (row, col) => (col - row + 5) % 5;
export const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
export const pigments = (n, color) => `${n} ${NAMES[color]}${n > 1 ? 's' : ''}`;

export function adjacency(wall, row, col) {
  const has = (r, c) => r >= 0 && r < 5 && c >= 0 && c < 5 && (wall[r][c] != null || (r === row && c === col)); let h = 1; let v = 1;
  for (let c = col - 1; has(row, c); c--) h++; for (let c = col + 1; has(row, c); c++) h++; for (let r = row - 1; has(r, col); r--) v++; for (let r = row + 1; has(r, col); r++) v++;
  return h === 1 && v === 1 ? 1 : (h > 1 ? h : 0) + (v > 1 ? v : 0);
}
/** Points de chaque ligne complète en fin de manche : celles du haut sont peintes d'abord */
export function roundPoints(lines, wall) { const w = wall.map((r) => [...r]); return lines.map((l, row) => { if (l.n !== row + 1) return null; const col = colOf(l.color, row); const pts = adjacency(w, row, col); w[row][col] = l.color; return pts; }); }
/** Pourquoi cette ligne refuse cette couleur, ou null */
export function lineProblem(p, row, color) { const l = p.lines[row]; if (p.wall[row][colOf(color, row)] != null) return `le ${NAMES[color]} y est déjà peint`; if (l.color != null && l.color !== color) return `elle porte déjà du ${NAMES[l.color]}`; return l.n > row ? 'elle est pleine' : null; }
export const malus = (from, n) => FLOOR.slice(from, Math.min(FLOOR.length, from + n)).reduce((a, b) => a + b, 0);
const source = (v, s) => (s === 'center' ? v.center : v.pots[s] || []);
export const countOf = (v, s, color) => source(v, s).filter((c) => c === color).length;
/** Effet de la sélection sur une ligne (-1 : tout au sol) : points gagnés, cases manquantes, malus au sol */
export function preview(v, p, sel, row) {
  const n = countOf(v, sel.source, sel.color); const brush = sel.source === 'center' && v.brush === 'center' ? 1 : 0; let placed = 0; let points = null; let missing = 0;
  if (row >= 0) { placed = Math.min(n, row + 1 - p.lines[row].n); const lines = p.lines.map((l, i) => (i === row ? { color: sel.color, n: l.n + placed } : l)); missing = row + 1 - lines[row].n; if (!missing) points = roundPoints(lines, p.wall)[row]; }
  return { n, placed, missing, points, floor: malus(p.floor.length, brush + n - placed) };
}
/** sel : { source: numéro de pot | 'center', color } */
export function present(v, { me, name, online = () => true, sel = null }) {
  const mine = v.players.find((p) => p.id === me) || null; const myTurn = !!mine && v.phase === 'play' && v.turn === me; const pick = myTurn && sel && countOf(v, sel.source, sel.color) ? sel : null; const who = v.turn && v.turn !== me ? name(v.turn) : '';
  let status = v.phase === 'score' ? 'Fin de la manche' : 'Partie terminée';
  if (v.phase === 'play') status = pick ? `${pigments(countOf(v, pick.source, pick.color), pick.color)} : choisis une ligne` : myTurn ? 'À toi : choisis une couleur' : online(v.turn) ? `${who} choisit ses pigments…` : `${who} est hors ligne`;
  if (!mine && v.phase !== 'over') status += ' · Tu regardes la partie';
  const now = mine ? roundPoints(mine.lines, mine.wall) : []; const fresh = new Set(v.phase !== 'play' ? (v.recap?.find((r) => r.pid === me)?.placed || []).map((x) => `${x.row}-${x.col}`) : []);
  const lines = mine ? mine.lines.map((l, row) => { const why = pick ? lineProblem(mine, row, pick.color) : null; const look = pick && !why ? preview(v, mine, pick, row) : null; return { row, color: l.color, n: l.n, size: row + 1, target: !!look, why, look, points: now[row] }; }) : [];
  return {
    mine, myTurn, pick, status, lines, title: `Manche ${v.round}`, fresh, floorPen: mine ? malus(0, mine.floor.length) : 0, floorAll: pick ? preview(v, mine, pick, -1).floor : null, stuck: !!pick && lines.every((l) => !l.target),
    wall: mine ? mine.wall.map((r, row) => r.map((color, col) => ({ color: color ?? colorAt(row, col), done: color != null }))) : [], center: [0, 1, 2, 3, 4].map((color) => ({ color, n: countOf(v, 'center', color) })).filter((g) => g.n), brush: v.brush === 'center',
    late: mine && v.phase === 'play' && v.turn !== me && !online(v.turn) ? v.turn : null, next: v.phase === 'score' && !!mine, recap: v.phase !== 'play' && v.recap ? [...v.recap].sort((a, b) => b.after - a.after) : null,
  };
}
/** Le coup joué entre deux vues : { pid, source, color, rest }, ou null quand il n'y en a pas exactement un */
export function taken(prev, v) {
  if (!prev || prev.round !== v.round || prev.phase !== 'play') return null; const gone = prev.pots.map((p, i) => i).filter((i) => prev.pots[i].length && !v.pots[i].length); const less = [0, 1, 2, 3, 4].filter((c) => countOf(prev, 'center', c) && !countOf(v, 'center', c));
  if (gone.length + (gone.length ? 0 : less.length) !== 1) return null; if (!gone.length) return { pid: prev.turn, source: 'center', color: less[0], n: countOf(prev, 'center', less[0]), rest: [] };
  const pot = prev.pots[gone[0]]; const color = [...new Set(pot)].find((c) => countOf(v, 'center', c) === countOf(prev, 'center', c)); if (color == null) return null; return { pid: prev.turn, source: gone[0], color, n: pot.filter((c) => c === color).length, rest: pot.filter((c) => c !== color) };
}
