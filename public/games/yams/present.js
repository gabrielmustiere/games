/* YAMS — présentation : ce qu'il faut montrer, déduit de la seule vue du serveur et des dés que le joueur garde
   (choix local avant la relance). Module pur, testé. */
export const UPPER = ['n1', 'n2', 'n3', 'n4', 'n5', 'n6'];
export const CATS = {
  n1: ['As', 'Somme des 1'], n2: ['Deux', 'Somme des 2'], n3: ['Trois', 'Somme des 3'], n4: ['Quatre', 'Somme des 4'], n5: ['Cinq', 'Somme des 5'], n6: ['Six', 'Somme des 6'],
  brelan: ['Brelan', '3 dés identiques : somme des 5 dés', 'somme'], carre: ['Carré', '4 dés identiques : somme des 5 dés', 'somme'], full: ['Full', 'Un brelan et une paire', '25'],
  petite: ['Petite suite', '4 dés qui se suivent', '30'], grande: ['Grande suite', '5 dés qui se suivent', '40'], yams: ['Yams', '5 dés identiques', '50'], chance: ['Chance', 'Somme des 5 dés, sans condition', 'somme'],
};
export const label = (k) => CATS[k][0];
export const turnOf = (v) => `${v.turn}:${v.players.find((p) => p.id === v.turn)?.filled ?? ''}`;

/** Dés qui roulent entre deux vues : leurs indices, ou null si personne n'a lancé */
export function thrown(prev, v) {
  if (!v.dice) return null;
  if (prev?.dice && turnOf(prev) === turnOf(v) && prev.rollsLeft <= v.rollsLeft) return null;
  return [0, 1, 2, 3, 4].filter((i) => !v.kept[i]);
}
/** Score inscrit entre deux vues, avec le bonus s'il vient de tomber */
export function scored(prev, v) {
  const id = (s) => (s ? `${s.pid}:${s.cat}` : ''); const s = v.lastScore;
  if (!prev || !s || id(s) === id(prev.lastScore)) return null;
  const was = prev.players.find((p) => p.id === s.pid); const now = v.players.find((p) => p.id === s.pid);
  return { ...s, yams: s.cat === 'yams' && s.pts > 0, bonus: now.bonus > 0 && !was?.bonus };
}

/** keep : dés gardés par le joueur local ; rolling : les dés roulent encore, rien ne révèle le résultat */
export function present(v, { me, name, online = () => true, keep = v.kept, rolling = false }) {
  const mine = v.players.find((p) => p.id === me) || null; const cur = v.players.find((p) => p.id === v.turn) || null;
  const play = v.phase === 'play'; const myTurn = !!mine && play && v.turn === me; const rolled = !!v.dice; const left = play ? v.rollsLeft : 0;
  const all = rolled && keep.every(Boolean);
  let status = 'Partie terminée';
  if (play) {
    if (rolling) status = myTurn ? 'Les dés roulent…' : `${name(v.turn)} lance les dés…`;
    else if (myTurn) status = !rolled ? 'À toi : lance les dés !' : !left ? 'Choisis une case' : all ? 'Tu gardes tout : choisis une case' : 'Relance, ou choisis une case';
    else status = online(v.turn) ? `${name(v.turn)} ${rolled ? 'réfléchit…' : 'va lancer…'}` : `${name(v.turn)} est hors ligne, on l’attend.`;
    if (!mine) status += ' · Tu regardes la partie';
  }
  return {
    mine, cur, myTurn, status, left,
    title: play ? `Tour ${Math.min(13, (cur?.filled ?? 0) + 1)}/13` : 'Partie terminée',
    dice: rolled ? v.dice.map((d, i) => ({ value: rolling && !v.kept[i] ? 0 : d, kept: !!(myTurn ? keep : v.kept)[i] })) : null,
    canKeep: myTurn && rolled && left > 0 && !rolling,
    canRoll: myTurn && left > 0 && !all && !rolling,
    rollText: rolled ? (left ? `Relancer (${left})` : 'Plus de lancer') : 'Lancer les dés',
    pick: myTurn && rolled && !rolling,
    preview: rolling ? null : v.preview,
  };
}
/** Une case du carnet : { value } inscrite, { value, ghost } points possibles, {} vide */
export function cell(v, m, p, k) {
  if (p.sheet[k] != null) return { value: p.sheet[k] };
  if (p.id === v.turn && m.preview && k in m.preview) return { value: m.preview[k], ghost: true, pick: m.pick };
  return {};
}
