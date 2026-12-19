// Règles en vidéo de Minimax : de vraies manches jouées avec le vrai moteur, grilles truquées pour montrer chaque règle.

const up = (v) => ({ v, up: true });
const down = (v) => ({ v, up: false });

// Une grille de 12 cases : nombre = carte visible, [n] = carte cachée de valeur n, null = colonne disparue
const cells = (list) => list.map((c) => (c == null ? null : Array.isArray(c) ? down(c[0]) : up(c)));

// Installe une situation en cours de manche. deck : les prochaines cartes piochées, dans l'ordre.
function setup(d, grids, { turn = 0, round = 1, discard = [5], deck = [], totals = null } = {}) {
  const s = d.s;
  s.players.forEach((p, i) => {
    p.cells = cells(grids[i]);
    p.revealed = 2;
    if (totals) p.total = totals[i];
  });
  s.round = round;
  s.phase = 'play';
  s.turn = turn;
  s.drawn = null;
  s.closer = null;
  s.last = null;
  s.results = null;
  s.discard = [...discard];
  stack(s, deck);
}

// Pose des cartes choisies sur le dessus de la pioche (on en retire autant du dessous)
function stack(s, deck) {
  s.deck.splice(0, deck.length);
  s.deck.push(...[...deck].reverse());
}

const cell = (i) => `.grille [data-cell="${i}"]`;
const seat = (pid) => `.etiquette-joueur[data-pid="${pid}"]`;
const row = (pid) => `.resultats tr[data-pid="${pid}"]`;
const [DECK, DISCARD, DRAWN] = ['pioche', 'defausse', 'piochee'].map((a) => `[data-a="${a}"]`);

module.exports = (d) => {
  // -------------------------------------------------------------------------
  d.chapter('Le but du jeu', [
    'Chacun a devant lui 12 cartes face cachée : 3 lignes de 4.',
    'Chaque carte vaut de -2 à 12, comme une température : plus c’est froid, mieux c’est.',
    'Ton score est la somme de tes cartes. Le plus petit total gagne.',
  ]);
  d.start({ players: 4 });
  d.shot('Minimax : 12 cartes cachées devant chaque joueur. De 2 à 8 joueurs.', { ms: 3800 });
  d.shot('Voici ta grille : 3 lignes de 4 cartes, toutes face cachée.', { same: true, mark: '.grille' });
  setup(d, [
    [-2, 0, [5], 3, 7, 12, [1], 1, [6], 9, 5, -1],
    [4, [2], 1, [3], [5], 0, 2, [1], 3, [6], [4], 2],
    [[7], 6, [2], 10, 3, [5], [8], 1, [4], 2, 11, [3]],
    [0, [1], 5, [2], [3], -1, [4], 8, 2, [6], [1], 4],
  ], { turn: 1, round: 3, discard: [4], totals: [18, 25, 41, 30] });
  d.shot('Chaque carte est une température : du -2 glacial au 12 brûlant. Sa couleur te le rappelle.', { mark: [cell(0), cell(5)], ms: 5400 });
  d.shot('Ton score, c’est la somme de tes cartes. Le but : en avoir le moins possible.', { mark: '.moi' });
  d.shot('Les grilles des autres sont sur leurs pupitres : leurs cartes visibles, et leur total au-dessus d’eux.', { mark: [seat('p1'), seat('p2'), seat('p3')] });

  // -------------------------------------------------------------------------
  d.chapter('La mise en place', [
    'Chacun reçoit 12 cartes cachées. Une carte est retournée au centre : la défausse.',
    'Tout le monde retourne 2 cartes de son choix.',
    'Celui qui montre le plus gros total commence.',
  ]);
  d.start({ players: 4, seed: 7 });
  [
    [2, 6, 3, 8, 5, 4, 7, 1, 10, 2, 9, 0],
    [12, 9, 3, 5, 1, 6, 2, 4, 7, 0, 8, 3],
    [3, 2, 7, 5, 9, 6, 1, 4, 8, 10, 2, 0],
    [0, 7, 4, 11, 2, 5, 3, 6, 1, 8, 5, 2],
  ].forEach((g, i) => { d.s.players[i].cells = g.map(down); });
  d.s.discard = [6];
  stack(d.s, [2, 8, 10, 1, 0, 3, 12, 11, 4, 1, -2]);
  d.shot('Au début de chaque manche, tu retournes 2 cartes de ton choix.', { mark: '.grille' });
  d.shot('Clique sur une carte cachée pour la retourner.', { same: true, click: cell(5), ms: 3000 });
  d.act(0, { type: 'reveal', cell: 5 });
  d.shot('Un 4. Encore une carte.', { click: cell(10), ms: 3200 });
  d.act(0, { type: 'reveal', cell: 10 });
  d.shot('Un 9… Tu montres 13 points. Les autres retournent aussi leurs 2 cartes.', { mark: '.moi' });
  for (const i of [1, 2, 3]) { d.act(i, { type: 'reveal', cell: 0 }); d.act(i, { type: 'reveal', cell: 1 }); }
  d.shot('Léa montre le plus gros total, 21 : c’est elle qui commence.', { mark: seat('p1') });

  // -------------------------------------------------------------------------
  d.chapter('1 · Piocher et échanger', [
    'À ton tour, tu prends une carte : celle de la pioche ou celle de la défausse.',
    'La carte piochée peut remplacer n’importe quelle carte de ta grille, cachée ou non.',
    'La carte remplacée part sur la défausse, face visible.',
  ]);
  d.act(1, { type: 'draw' });
  d.act(1, { type: 'swap', cell: 0 }); // Léa remplace son 12 par un 2
  d.act(2, { type: 'draw' });
  d.act(2, { type: 'flip', cell: 5 });
  d.act(3, { type: 'draw' });
  d.act(3, { type: 'flip', cell: 4 });
  d.shot('À ton tour. Premier choix : la pioche.', { mark: DECK });
  d.shot('Tu pioches…', { same: true, click: '[data-draw]', ms: 2400 });
  d.act(0, { type: 'draw' });
  d.shot('… un 1 ! La carte piochée s’affiche au centre, à la vue de tous.', { mark: DRAWN });
  d.shot('Sur chaque carte, un aperçu de l’échange : -8 sur ton 9, « ? » sur une carte cachée.', { same: true, mark: [cell(10), cell(9)], ms: 5200 });
  d.shot('Tu remplaces ton 9 par ce 1.', { same: true, click: cell(10), ms: 2800 });
  d.act(0, { type: 'swap', cell: 10 });
  d.shot('Le 9 part sur la défausse, face visible. Ton tour est fini : 8 points de moins.', { mark: DISCARD });

  // -------------------------------------------------------------------------
  d.chapter('2 · … ou défausser et retourner', [
    'La carte piochée ne te plaît pas ? Tu peux la défausser.',
    'Tu dois alors retourner une de tes cartes cachées.',
  ]);
  d.act(1, { type: 'draw' });
  d.act(1, { type: 'swap', cell: 1 }); // Léa remplace son 9 par un 0
  d.act(2, { type: 'draw' });
  d.act(2, { type: 'swap', cell: 5 });
  d.act(3, { type: 'draw' });
  d.act(3, { type: 'flip', cell: 5 });
  d.act(0, { type: 'draw' });
  d.shot('Au tour suivant, tu pioches un 11. Brûlant : tu n’en veux pas.', { mark: DRAWN });
  d.shot('Choisis « Défausser et retourner ».', { same: true, click: '[data-mode="flip"]', ms: 3000 });
  d.shot('Puis une carte : seules tes cartes cachées sont proposées.', { same: true, click: cell(0) });
  d.act(0, { type: 'flip', cell: 0 });
  d.shot('Le 11 part à la défausse, et tu découvres un 2. Pas mal !', { mark: cell(0) });

  // -------------------------------------------------------------------------
  d.chapter('3 · Prendre la défausse', [
    'Au lieu de piocher, tu peux prendre la carte visible de la défausse.',
    'Tu dois alors l’échanger avec une carte de ta grille : pas question de la rejeter.',
  ]);
  d.act(1, { type: 'draw' });
  d.act(1, { type: 'flip', cell: 4 });
  d.act(2, { type: 'draw' });
  d.act(2, { type: 'swap', cell: 0 });
  d.act(3, { type: 'draw' });
  d.act(3, { type: 'swap', cell: 0 }); // Zoé pioche un -2 et le met à la place de son 0
  d.shot('Zoé vient de remplacer son 0 par un -2 : le 0 est sur la défausse. Il t’intéresse !', { mark: DISCARD });
  d.shot('Clique sur « Prendre le 0 »…', { same: true, click: '[data-discard]', ms: 3000 });
  d.shot('… puis sur la carte à remplacer. Ton 4 : l’aperçu annonce -4.', { same: true, click: cell(5) });
  d.act(0, { type: 'swap', cell: 5, from: 'discard' });
  d.shot('Retiens : une carte prise à la défausse doit être posée dans ta grille.', { mark: cell(5) });

  // -------------------------------------------------------------------------
  d.chapter('La colonne de trois', [
    'Trois cartes visibles identiques dans une même colonne : la colonne disparaît.',
    'Elle ne compte plus : elle vaut 0.',
    'Même de grosses cartes peuvent ainsi devenir une aubaine.',
  ]);
  setup(d, [
    [2, 8, [5], 1, [3], 8, 0, [7], -1, 6, [4], 3],
    [3, [2], 5, 1, [4], 2, [6], 0, 1, [3], 2, [5]],
    [[6], 4, 9, [2], 5, [7], 3, 1, [8], 6, [2], 4],
    [1, 0, [3], 4, [2], 5, 1, [6], 3, [1], 2, 0],
  ], { turn: 0, round: 2, discard: [7], deck: [8], totals: [9, 14, 20, 11] });
  d.shot('Tu as deux 8 dans la même colonne. 16 points… pour l’instant.', { mark: [cell(1), cell(5)] });
  d.shot('Tu pioches…', { same: true, click: '[data-draw]', ms: 2400 });
  d.act(0, { type: 'draw' });
  d.shot('… un troisième 8 ! Sur le 6, l’aperçu annonce « Colonne ! ».', { mark: cell(9) });
  d.shot('Tu le poses à la place du 6.', { same: true, click: cell(9), ms: 2800 });
  d.act(0, { type: 'swap', cell: 9 });
  d.shot('Trois 8 alignés : la colonne disparaît. 22 points de moins d’un seul coup !', { mark: [cell(1), cell(5), cell(9)], toast: 'Tu élimines une colonne !', ms: 5200 });

  // -------------------------------------------------------------------------
  d.chapter('Fermer la manche', [
    'Dès qu’un joueur a toutes ses cartes visibles, il ferme la manche.',
    'Chacun des autres joue encore un tour, puis on retourne tout et on compte.',
    'Si le fermeur n’a pas le plus petit score de la manche, ses points sont doublés.',
    'À égalité aussi, il est doublé. Un score nul ou négatif n’est jamais doublé.',
  ]);
  setup(d, [
    [0, 1, -1, 2, 1, [3], 0, 2, 3, 1, [2], -2],
    [1, 2, 0, 3, 2, 1, 4, 0, -1, 3, 2, [1]],
    [5, [6], 4, 7, [8], 3, 6, [2], 5, [9], 1, 4],
    [2, 3, [4], 1, 0, [5], 2, 3, [1], 2, 6, 0],
  ], { turn: 1, round: 3, discard: [7], deck: [5, 9, 4, 0], totals: [12, 20, 25, 18] });
  d.shot('Léa n’a plus qu’une carte cachée. Si elle la retourne, elle ferme la manche.', { mark: seat('p1') });
  d.act(1, { type: 'draw' });
  d.act(1, { type: 'flip', cell: 11 });
  d.shot('C’est fait : tout est visible chez elle. Dernier tour pour les autres !', { mark: '.dernier', ms: 4600 });
  d.act(2, { type: 'draw' });
  d.act(2, { type: 'flip', cell: 1 });
  d.act(3, { type: 'draw' });
  d.act(3, { type: 'swap', cell: 10 });
  d.shot('Max et Zoé ont joué. À toi : ta dernière chance de baisser ton score.', { click: '[data-draw]' });
  d.act(0, { type: 'draw' });
  d.shot('Un 0 : tu le mets à la place de ton 3.', { click: cell(8), ms: 3200 });
  d.act(0, { type: 'swap', cell: 8 });
  d.shot('La manche est finie : toutes les cartes encore cachées se retournent, et on compte.', { mark: '.resultats' });
  d.shot('Tu marques 9 points : le plus petit score de la manche.', { same: true, mark: row('p0') });
  d.shot('Léa a fermé avec 18 : ce n’est pas le plus bas. Ses points sont doublés : 36 !', { same: true, mark: row('p1'), ms: 5200 });
  d.shot('Les points s’ajoutent au total de chacun. En route pour la manche suivante.', { same: true, click: '[data-next]' });

  // -------------------------------------------------------------------------
  d.chapter('La fin de la partie', [
    'On enchaîne les manches : les points s’additionnent.',
    'Dès qu’un joueur atteint la limite (100 points, réglable), la partie s’arrête.',
    'Le plus petit total gagne.',
  ]);
  d.act(0, { type: 'next' });
  d.shot('Nouvelle manche, nouvelles cartes. Les totaux restent, et celui de Max grimpe.', { mark: seat('p2') });
  setup(d, [
    [0, -1, 1, 0, -2, 2, 0, 1, 1, 0, -1, [0]],
    [3, [5], 2, 4, 1, 6, [2], 3, 5, 2, 4, 1],
    [6, 5, [7], 3, [4], 8, 2, 6, 3, [9], 5, 1],
    [1, 2, [3], 0, 4, [1], 3, 2, [5], 1, 2, 3],
  ], { turn: 0, round: 5, discard: [8], deck: [6, 7, 10, 3] });
  d.shot('Plus tard… Max est à 85 points, tout près de la limite de 100. Il te reste une carte cachée.', { mark: [seat('p2'), cell(11)], ms: 5400 });
  d.act(0, { type: 'draw' });
  d.shot('Tu pioches un 6 : tu le défausses…', { click: '[data-mode="flip"]', ms: 3200 });
  d.shot('… et tu retournes ta dernière carte.', { same: true, click: cell(11), ms: 3000 });
  d.act(0, { type: 'flip', cell: 11 });
  d.shot('Tout est visible : tu fermes avec 1 seul point. Les autres jouent leur dernier tour.', { mark: '.dernier' });
  d.act(1, { type: 'draw' });
  d.act(1, { type: 'flip', cell: 1 });
  d.act(2, { type: 'draw' });
  d.act(2, { type: 'flip', cell: 2 });
  d.act(3, { type: 'draw' });
  d.act(3, { type: 'swap', cell: 4 });
  d.shot('Max dépasse 100 points : la partie s’arrête. Toi, tu as le plus petit score : pas de double.', { mark: row('p2'), ms: 5400 });
  d.shot('Le plus petit total l’emporte : 22 points, c’est toi. Victoire !', { fx: 'confetti', ms: 5600 });
};
