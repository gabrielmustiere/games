// Règles en vidéo de Palette : une vraie partie à 3, pots truqués pour montrer chaque règle.
// Couleurs : 0 rouge, 1 jaune, 2 vert, 3 bleu, 4 violet. Sur la fresque, la case (ligne, colonne) attend
// la couleur (colonne - ligne + 5) % 5.

const R = 0;
const J = 1;
const V = 2;
const B = 3;
const VI = 4;
const colorAt = (row, col) => (col - row + 5) % 5;

// peint des cases de la fresque d'un joueur (chaque case reçoit la couleur qu'elle attend)
function paint(p, cells) {
  for (const [r, c] of cells) p.wall[r][c] = colorAt(r, c);
}
function setPots(s, pots) {
  s.pots.forEach((pot, i) => { pot.length = 0; pot.push(...(pots[i] || [])); });
}
const take = (source, color, line) => ({ type: 'take', source, color, line });

const [ME, LINES, WALL, CENTER, HINT] = ['.plateau', '.lignes', '.fresque', '.centre', '.avis-ligne'];
const line = (r) => `${ME} [data-row="${r}"]`;
const cell = (r, c) => `${WALL} [data-cell="${r}-${c}"]`;
const pot = (i) => `.atelier [data-pot="${i}"]`;
const board = (i) => `[data-a="fiche-p${i}"]`;
const row = (i) => `.resultats tr[data-pid="p${i}"]`;

module.exports = (d) => {
  d.start({ players: 3, seed: 7 });
  const s = d.s;
  const [me, lea, max] = s.players;
  // une partie déjà commencée : manche 3, quelques carreaux sur chaque fresque
  s.round = 3;
  s.box = s.bag.splice(0, 30);
  paint(me, [[0, 4], [1, 2], [1, 3], [2, 0], [2, 2]]);
  paint(lea, [[0, 0], [0, 1], [1, 2], [2, 2], [3, 3]]);
  paint(max, [[0, 0], [1, 1], [2, 2], [2, 3], [4, 1]]);
  me.score = 9;
  lea.score = 7;
  max.score = 6;
  s.first = 0;
  s.turn = 0;
  s.center = [];
  s.brush = 'center';
  setPots(s, [[B, B, R, J], [V, V, V, VI], [R, R, J, B], [J, J, VI, VI], [B, V, R, R], [VI, J, V, B], [R, B, B, B]]);

  // -------------------------------------------------------------------------
  d.chapter('Le but du jeu', [
    'Chaque joueur décore sa fresque : un mur de 5 × 5 carreaux de faïence.',
    'Tu marques des points en peignant des cases voisines les unes des autres.',
    'La partie s’arrête à la fin de la manche où quelqu’un complète une ligne de sa fresque.',
  ]);
  d.shot('Palette : des peintres se disputent les pigments pour décorer leur fresque. De 2 à 4 joueurs.', { ms: 3600 });
  d.shot('Voici ton plateau : à gauche 5 lignes de préparation, à droite ta fresque de 5 × 5 cases.', { mark: [LINES, WALL] });
  d.shot('Chaque case n’accepte qu’une couleur : son motif y est déjà esquissé, en pâle.', { mark: [cell(0, 0), cell(0, 1), cell(0, 2), cell(0, 3)] });
  d.shot('Un motif par couleur : rosace rouge, soleil jaune, feuille verte, vagues bleues, losange violet.', { mark: [cell(0, 0), cell(0, 1), cell(0, 2), cell(0, 3), cell(0, 4)], ms: 5200 });
  d.shot('Devant Léa et Max, leurs plateaux : chacun a déjà posé quelques carreaux sur sa fresque.', { mark: [board(1), board(2)] });

  // -------------------------------------------------------------------------
  d.chapter('La mise en place', [
    'Au début de chaque manche, chaque pot reçoit 4 pigments tirés du sac.',
    '5 pots à 2 joueurs, 7 à 3, 9 à 4.',
    'Le pinceau revient au centre, sur la palette.',
  ]);
  d.shot('À 3 joueurs, 7 pots de faïence : chacun reçoit 4 pigments.', { mark: [pot(0), pot(1), pot(2), pot(3), pot(4), pot(5), pot(6)] });
  d.shot('Au centre, la palette du peintre : vide pour l’instant, à part le pinceau.', { mark: `${CENTER} .pinceau` });
  d.shot('Le sac donne les pigments. Ceux qui sont jetés vont dans la réserve, qui remplit le sac quand il est vide.', { mark: '.reserve', ms: 5600 });

  // -------------------------------------------------------------------------
  d.chapter('1 · Prendre des pigments', [
    'À ton tour, choisis un pot et une couleur : tu prends tous les pigments de cette couleur.',
    'Les autres pigments du pot glissent au centre, sur la palette.',
  ]);
  d.shot('C’est ton tour. Dans le premier pot : deux bleus, un rouge et un jaune.', { mark: pot(0) });
  d.shot('Clique sur un bleu : tu prendras les deux.', { click: `${pot(0)} [data-color="3"]` });
  d.shot('Les bleus sont choisis. Le rouge et le jaune partiront au centre.', { same: true, mark: `${pot(0)} .part` });
  d.shot('Sur ton plateau, les lignes possibles s’allument, avec ce qu’elles rapporteraient.', { same: true, mark: `${ME} .cible` });
  d.shot('Choisis la ligne 2 : elle a deux cases, tes deux bleus la remplissent.', { same: true, click: line(1) });
  d.act(0, take(0, B, 1));
  d.shot('La ligne 2 est pleine. Le rouge et le jaune sont partis au centre.', { mark: [line(1), CENTER] });

  // -------------------------------------------------------------------------
  d.act(1, take(1, V, 2));
  d.act(2, take(3, J, 1));
  d.chapter('2 · Ranger sur une ligne', [
    'Pose tes pigments sur une ligne de préparation : la ligne 1 a 1 case… la ligne 5 en a 5.',
    'Une ligne ne porte qu’une seule couleur.',
    'Et pas une couleur déjà peinte sur la même ligne de ta fresque.',
    'Une ligne incomplète reste en attente, d’une manche à l’autre.',
  ]);
  d.shot('Léa a pris 3 verts, Max 2 jaunes. Leurs restes ont rejoint le centre. À toi.', { mark: CENTER });
  d.shot('Tu prends les deux rouges du troisième pot.', { click: `${pot(2)} [data-color="0"]` });
  d.shot('Ligne 2 refusée : elle porte déjà du bleu. Ligne 3 refusée : sa case rouge est déjà peinte sur ta fresque.', { same: true, mark: [line(1), line(2), cell(2, 2)], ms: 6400 });
  d.shot('Tu choisis la ligne 4 : quatre cases, tes deux rouges en remplissent la moitié.', { same: true, click: line(3) });
  d.act(0, take(2, R, 3));
  d.shot('La ligne 4 attend deux autres rouges. Tu pourras la finir plus tard, même à une autre manche.', { mark: line(3) });

  // -------------------------------------------------------------------------
  d.act(1, take(4, R, 1));
  d.act(2, take(5, VI, 0));
  d.chapter('3 · Le centre et le pinceau', [
    'Tu peux aussi prendre au centre tous les pigments d’une couleur.',
    'Le premier qui se sert au centre prend le pinceau : il commencera la manche suivante.',
    'Mais le pinceau occupe une case de son sol : −1.',
  ]);
  d.shot('Le centre s’est bien rempli. Personne n’y a encore touché : le pinceau y est toujours.', { mark: `${CENTER} .pinceau` });
  d.shot('Tu prends les trois jaunes du centre.', { click: `${CENTER} [data-color="1"]` });
  d.shot('L’aperçu des lignes compte déjà le −1 du pinceau, qui partira sur ton sol.', { same: true, mark: `${ME} .cible ${HINT}` });
  d.shot('Ligne 5 : tes trois jaunes y tiennent. Seul le pinceau tombe au sol.', { same: true, click: line(4) });
  d.act(0, take('center', J, 4));
  d.shot('Tu as le pinceau : −1 sur ton sol, mais tu ouvriras la prochaine manche.', { mark: ['.sol .pinceau', '.moi .tient'] });

  // -------------------------------------------------------------------------
  d.act(1, take(6, B, 3));
  d.act(2, take('center', VI, 2));
  d.chapter('Le sol : les pénalités', [
    'Ce qui ne tient pas sur la ligne choisie tombe au sol… et se brise.',
    'Chaque case du sol coûte des points : −1 −1 −2 −2 −2 −3 −3.',
    'Tu peux aussi tout jeter au sol, si aucune ligne ne te convient.',
  ]);
  d.shot('Les pots sont vides. Au centre, il reste 3 bleus, 2 rouges et 2 verts.', { mark: `${CENTER} .tas` });
  d.shot('Tu prends les trois bleus.', { click: `${CENTER} [data-color="3"]` });
  d.shot('Seule la ligne 1 accepte du bleu : un seul y tient, les deux autres tomberont. L’aperçu annonce −3.', { same: true, mark: line(0), ms: 6000 });
  d.shot('Le bouton « Tout au sol » jetterait les trois bleus : −5. Mieux vaut en sauver un.', { same: true, mark: '[data-sol]' });
  d.shot('Va pour la ligne 1.', { same: true, click: line(0) });
  d.act(0, take('center', B, 0));
  d.shot('Ton sol : le pinceau (−1) et deux carreaux cassés (−1, −2). Il te coûtera −4 en fin de manche.', { mark: '.sol', ms: 5600 });

  // -------------------------------------------------------------------------
  d.act(1, take('center', R, 4));
  d.act(2, take('center', V, 3));
  d.chapter('4 · Peindre la fresque', [
    'Quand pots et centre sont vides, la manche s’arrête.',
    'Chaque ligne pleine peint 1 carreau sur sa case de la fresque ; le reste de la ligne est jeté.',
    'Case isolée : 1 point. Sinon : cases alignées en ligne (si 2 ou plus) + en colonne (si 2 ou plus).',
    'Les lignes incomplètes restent. Le sol est compté puis vidé.',
  ]);
  d.shot('Léa et Max ont vidé le centre : la manche est finie. Place au décompte.', { mark: '.decompte' });
  d.shot('Tes lignes 1 et 2 étaient pleines : deux carreaux bleus rejoignent ta fresque.', { mark: [cell(0, 3), cell(1, 4)] });
  d.shot('Le bleu de la ligne 1 : 2 cases alignées en ligne + 2 en colonne = 4 points.', { mark: [cell(0, 3), cell(0, 4), cell(1, 3)] });
  d.shot('Celui de la ligne 2 : 3 en ligne + 2 en colonne = 5 points. Le 2e bleu de la ligne est jeté.', { mark: [cell(1, 2), cell(1, 3), cell(1, 4), cell(0, 4)] });
  d.shot('Les lignes 4 et 5, incomplètes, restent pour la manche suivante. Ton sol est vidé.', { mark: [line(3), line(4), '.sol'] });
  d.shot('Le tableau résume : +9 peints, −4 au sol. Ton score passe de 9 à 14.', { mark: row(0) });
  d.shot('Prêt ? « Manche suivante » remplit les pots.', { click: '[data-next]' });
  d.act(0, { type: 'next' });
  d.shot('Nouvelle manche : les pots se remplissent. Tu as le pinceau, donc tu joues en premier.', { toast: 'Tu commences : tu avais le pinceau' });

  // -------------------------------------------------------------------------
  // quelques manches plus tard : il ne reste qu'un rouge, et il manque un rouge à la ligne 2 de ta fresque
  s.round = 6;
  for (const p of s.players) {
    p.wall = Array.from({ length: 5 }, () => Array(5).fill(null));
    p.lines = Array.from({ length: 5 }, () => ({ color: null, n: 0 }));
    p.floor = [];
  }
  paint(me, [[0, 1], [0, 3], [0, 4], [1, 0], [1, 2], [1, 3], [1, 4], [2, 0], [2, 1], [2, 2], [2, 4], [3, 2], [3, 4], [4, 3], [4, 4]]);
  paint(lea, [[0, 0], [0, 1], [0, 2], [1, 1], [1, 2], [2, 2], [2, 3], [3, 3], [3, 0], [4, 0], [4, 4]]);
  paint(max, [[0, 4], [1, 0], [1, 4], [2, 1], [3, 0], [3, 3], [4, 4], [2, 2]]);
  me.lines[1] = { color: R, n: 1 };
  me.lines[3] = { color: J, n: 2 };
  lea.lines[4] = { color: B, n: 3 };
  max.lines[2] = { color: V, n: 1 };
  lea.floor = ['B'];
  me.score = 38;
  lea.score = 41;
  max.score = 33;
  setPots(s, []);
  s.center = [R];
  s.brush = 'p1';
  s.turn = 0;
  s.phase = 'play';
  d.chapter('La fin de la partie', [
    'La partie s’arrête à la fin de la manche où un joueur complète une ligne de sa fresque.',
    'Bonus : chaque ligne complète +2, chaque colonne +7, chaque couleur peinte 5 fois +10.',
    'Le plus grand score gagne. Égalité : le plus de lignes complètes.',
  ]);
  d.shot('Quelques manches plus tard… il manque un seul carreau rouge à la ligne 2 de ta fresque.', { mark: cell(1, 1) });
  d.shot('Il reste justement un rouge au centre : tu le prends…', { click: `${CENTER} [data-color="0"]` });
  d.shot('… et tu complètes ta ligne 2 de préparation.', { same: true, click: line(1) });
  d.act(0, take('center', R, 1));
  d.shot('Fin de manche : le rouge est peint, la ligne 2 de ta fresque est complète. C’est la dernière manche.', { mark: [cell(1, 0), cell(1, 1), cell(1, 2), cell(1, 3), cell(1, 4)] });
  d.shot('Ce rouge rapporte 5 en ligne + 3 en colonne = 8 points.', { mark: [cell(1, 1), cell(0, 1), cell(2, 1)] });
  d.shot('Bonus : ligne complète +2, colonne 5 complète +7, cinq violets +10.', { mark: '.bonus[data-bonus="p0"]' });
  d.shot('Avec 65 points, ta fresque l’emporte. Victoire !', { fx: 'confetti' });
};
