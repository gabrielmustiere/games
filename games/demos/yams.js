// Règles en vidéo du Yams : une vraie partie jouée avec le vrai moteur, dés truqués pour montrer chaque règle.

// Lance les dés du joueur i en imposant le résultat : le temps du lancer, le générateur de hasard tire exactement
// les faces voulues pour les dés relancés. dice = les 5 dés après le lancer ; keep = dés gardés (true par indice).
function roll(d, i, dice, keep = []) {
  const queue = dice.filter((_, k) => !keep[k]).map((v) => v - 1);
  const rng = d.rng;
  d.rng = () => queue.shift();
  try {
    d.act(i, { type: 'roll', keep });
  } finally {
    d.rng = rng;
  }
  if (d.s.dice.join('') !== dice.join('')) throw new Error(`dés inattendus : ${d.s.dice} au lieu de ${dice}`);
}

// un tour express : un seul lancer, puis une case
function quick(d, i, dice, cat) {
  roll(d, i, dice);
  d.act(i, { type: 'score', cat });
}

// carnets déjà entamés (sheets[i] = cases remplies du joueur i)
function sheets(d, list) {
  list.forEach((sheet, i) => { d.s.players[i].sheet = { ...sheet }; });
}

const MINE = '[data-pl="p0"], .cases'; // ma colonne sur grand écran, mes cases sur téléphone
const de = (...list) => list.map((i) => `.de[data-i="${i}"]`);

module.exports = (d) => {
  // -------------------------------------------------------------------------
  d.start({ players: 3 });
  sheets(d, [
    { n1: 2, n3: 9, n6: 18 },
    { n5: 15, brelan: 17, petite: 30 },
    { n2: 6, carre: 0, chance: 22 },
  ]);

  d.chapter('Le but du jeu', [
    'À ton tour, tu lances 5 dés, jusqu’à 3 fois, pour former la meilleure combinaison.',
    'Puis tu inscris ton résultat dans une case libre de ton carnet : 13 cases, une par tour.',
    'Quand tous les carnets sont pleins, le plus gros total gagne.',
  ]);
  d.shot('Yams : 5 dés, 3 lancers par tour, 13 cases à remplir. De 1 à 8 joueurs.', { ms: 3600 });
  d.shot('La piste : tes dés y roulent. La réglette de laiton accueille ceux que tu gardes.', { mark: '[data-a="reglette"]' });
  d.shot('Le carnet de marque : une colonne par joueur, une ligne par combinaison. Ta colonne est surlignée.', { mark: MINE });
  d.shot('Une case ne se remplit qu’une fois. À la fin, on additionne : le plus gros total l’emporte.', { mark: '[data-total="p0"]' });

  // -------------------------------------------------------------------------
  d.chapter('1 · Lancer les dés', [
    'À ton tour, lance les 5 dés.',
    'Tu as droit à 3 lancers par tour, pas un de plus.',
    'Tu peux t’arrêter avant : dès le premier lancer, tu as le droit d’inscrire un score.',
  ]);
  d.shot('C’est ton tour. Les dés attendent dans le gobelet, les trois perles sont allumées.', { mark: '.lancers' });
  d.shot('Appuie sur « Lancer les dés » : les 5 dés roulent sur la piste.', { same: true, click: '[data-roll]' });
  roll(d, 0, [4, 4, 2, 6, 1]);
  d.shot('Premier lancer : 4, 4, 2, 6 et 1. Une perle s’éteint, il te reste 2 lancers.', { mark: '.lancers', ms: 5200 });
  d.shot('Le carnet affiche déjà ce que ces dés rapporteraient dans chacune de tes cases libres.', { same: true, mark: ['[data-cat="n2"]', '[data-cat="n4"]', '[data-cat="chance"]'] });

  // -------------------------------------------------------------------------
  d.chapter('2 · Garder et relancer', [
    'Entre deux lancers, clique sur les dés que tu veux garder : ils passent sur la réglette de laiton.',
    'Un nouveau clic sur un dé gardé le remet en jeu.',
    'Seuls les dés restés sur la piste sont relancés.',
    'Après le troisième lancer, les dés sont définitifs.',
  ]);
  d.shot('Tu as déjà deux 4. Pour viser le carré, mets-les de côté.', { mark: de(0, 1) });
  d.shot('Un clic sur le premier 4 : il glisse sur la réglette.', { same: true, click: de(0)[0] });
  d.shot('Puis le second. Un nouveau clic sur un dé gardé le remettrait en jeu.', { same: true, click: de(1)[0] });
  d.shot('Relance : seuls les trois dés restés sur la piste repartent.', { same: true, click: '[data-roll]' });
  roll(d, 0, [4, 4, 4, 3, 5], [true, true, false, false, false]);
  d.shot('Un troisième 4 ! Tu le gardes aussi.', { click: de(2)[0], ms: 4200 });
  d.shot('Dernier lancer, pour les deux dés qui restent…', { same: true, click: '[data-roll]' });
  roll(d, 0, [4, 4, 4, 4, 2], [true, true, true, false, false]);
  d.shot('Un quatrième 4 ! Les trois perles sont éteintes : tes dés sont définitifs.', { mark: '.lancers', ms: 5200 });

  // -------------------------------------------------------------------------
  d.chapter('3 · Inscrire son score', [
    'Choisis une case libre de ta colonne : le score affiché y est inscrit, et ton tour se termine.',
    'De as à six : la somme des dés de cette valeur.',
    'Brelan, carré et chance : la somme des 5 dés.',
    'Une case remplie ne change plus jamais.',
  ]);
  d.shot('À toi d’inscrire. Tes cases libres s’allument, avec les points que tu y marquerais.', { mark: MINE });
  d.shot('En « Quatre », seuls les 4 comptent : 4 × 4 = 16 points.', { same: true, mark: '[data-cat="n4"]' });
  d.shot('En « Carré » (4 dés identiques), tu marques la somme des 5 dés : 18 points.', { same: true, mark: '[data-cat="carre"]' });
  d.shot('Tu choisis le carré : un clic, et le score est inscrit à l’encre.', { same: true, click: '[data-cat="carre"]' });
  d.act(0, { type: 'score', cat: 'carre' });
  d.shot('C’est noté, et c’est définitif : une case remplie ne change plus. Au tour de Léa.', { mark: '[data-cell="p0:carre"]' });
  roll(d, 1, [6, 6, 3, 5, 1]);
  d.shot('Pendant le tour des autres, tu vois leurs dés. Sur grand écran, tu vois aussi les points qu’ils pourraient marquer.', { mark: '.des', ms: 5600 });
  d.act(1, { type: 'score', cat: 'n6' });
  quick(d, 2, [5, 5, 2, 3, 1], 'n5');

  // -------------------------------------------------------------------------
  d.chapter('Les combinaisons', [
    'Brelan : 3 dés identiques. Carré : 4 dés identiques. On marque la somme des 5 dés.',
    'Full : un brelan et une paire, 25 points.',
    'Petite suite : 4 dés qui se suivent, 30 points. Grande suite : 5 dés qui se suivent, 40 points.',
    'Yams : 5 dés identiques, 50 points.',
    'Chance : la somme des 5 dés, sans aucune condition.',
  ]);
  roll(d, 0, [5, 5, 5, 2, 6]);
  d.shot('Trois 5 : c’est un brelan, trois dés identiques.', { mark: de(0, 1, 2) });
  d.shot('Le brelan rapporte la somme des 5 dés : 5 + 5 + 5 + 2 + 6 = 23 points.', { same: true, click: '[data-cat="brelan"]' });
  d.act(0, { type: 'score', cat: 'brelan' });
  quick(d, 1, [1, 1, 3, 4, 6], 'n1');
  quick(d, 2, [1, 1, 1, 4, 6], 'n1');
  roll(d, 0, [3, 3, 3, 6, 6]);
  d.shot('Trois 3 et deux 6 : un brelan plus une paire, c’est un full.', { mark: '.des' });
  d.shot('Le full vaut toujours 25 points, quels que soient les dés.', { same: true, click: '[data-cat="full"]' });
  d.act(0, { type: 'score', cat: 'full' });
  quick(d, 1, [2, 2, 2, 5, 6], 'n2');
  quick(d, 2, [3, 3, 4, 5, 6], 'n3');
  roll(d, 0, [1, 2, 3, 4, 6]);
  d.shot('1, 2, 3, 4 : quatre dés qui se suivent. C’est une petite suite.', { mark: de(0, 1, 2, 3) });
  d.shot('La petite suite rapporte 30 points.', { same: true, click: '[data-cat="petite"]', ms: 3000 });
  d.act(0, { type: 'score', cat: 'petite' });
  quick(d, 1, [3, 3, 3, 3, 1], 'n3');
  quick(d, 2, [4, 4, 4, 2, 2], 'n4');
  roll(d, 0, [2, 3, 4, 5, 6]);
  d.shot('2, 3, 4, 5, 6 : les cinq dés se suivent. Grande suite !', { mark: '.des' });
  d.shot('La grande suite rapporte 40 points.', { same: true, click: '[data-cat="grande"]', ms: 3000 });
  d.act(0, { type: 'score', cat: 'grande' });
  quick(d, 1, [4, 4, 1, 2, 6], 'n4');
  quick(d, 2, [6, 6, 6, 1, 2], 'n6');
  roll(d, 0, [6, 5, 5, 3, 1]);
  d.shot('Rien de spécial ? La chance prend n’importe quels dés et rapporte leur somme : ici, 20 points.', { click: '[data-cat="chance"]', ms: 5600 });
  d.act(0, { type: 'score', cat: 'chance' });
  quick(d, 1, [6, 5, 4, 3, 1], 'chance');
  quick(d, 2, [2, 2, 2, 4, 5], 'brelan');

  // -------------------------------------------------------------------------
  d.chapter('Sacrifier une case', [
    'À chaque tour, tu dois inscrire un score dans une case libre, même si rien ne colle.',
    'Une combinaison ratée vaut 0 : la case est barrée.',
    'Choisis bien la case que tu sacrifies : elle est perdue jusqu’à la fin de la partie.',
  ]);
  roll(d, 0, [6, 6, 1, 3, 2]);
  roll(d, 0, [6, 6, 3, 3, 1], [true, true, false, false, false]);
  roll(d, 0, [6, 6, 5, 1, 3], [true, true, false, false, false]);
  d.shot('Trois lancers, et rien de bon pour tes cases libres : ni 2, ni 4, un seul 5… et pas de yams.', { mark: '.des' });
  d.shot('Il faut pourtant remplir une case. Celles qui sont grisées ne rapporteraient rien.', { same: true, mark: ['[data-cat="n2"]', '[data-cat="n4"]', '[data-cat="yams"]'] });
  d.shot('Tu sacrifies le yams, la combinaison la plus rare : 0 point.', { same: true, click: '[data-cat="yams"]' });
  d.act(0, { type: 'score', cat: 'yams' });
  d.shot('La case est barrée : tu n’y marqueras plus rien de la partie.', { mark: '[data-cell="p0:yams"]' });

  // -------------------------------------------------------------------------
  d.chapter('Le bonus et le yams', [
    'Le haut du carnet, ce sont les six cases de as à six.',
    'Si leur total atteint 63 points ou plus, tu gagnes un bonus de 35 points.',
    '63, c’est trois dés de chaque valeur : un bon repère pour remplir le haut.',
    'Le yams, 5 dés identiques, rapporte 50 points : la case la plus rare.',
  ]);
  d.start({ players: 3, seed: 7 });
  sheets(d, [
    { n1: 3, n2: 6, n3: 9, n4: 12, n5: 15, brelan: 22, full: 25 },
    { n1: 2, n3: 9, n6: 18, carre: 26, petite: 30, chance: 23, full: 0 },
    { n2: 4, n4: 16, n5: 15, brelan: 14, grande: 40, chance: 17, yams: 0 },
  ]);
  d.shot('Le haut du carnet : les cases as à six. La ligne « Haut » montre ton total : 45 sur 63.', { mark: '[data-sub="p0"]' });
  roll(d, 0, [6, 6, 6, 2, 3]);
  d.shot('Tu lances… Trois 6 !', { mark: de(0, 1, 2), ms: 3200 });
  d.shot('En « Six », ça fait 18 points : pile ce qu’il te manque pour atteindre 63.', { same: true, click: '[data-cat="n6"]' });
  d.act(0, { type: 'score', cat: 'n6' });
  d.shot('63 points en haut : le bonus de 35 tombe, et s’ajoute à ton total !', { mark: ['[data-sub="p0"]', '[data-total="p0"]'], ms: 5200 });
  quick(d, 1, [5, 5, 1, 2, 3], 'n5');
  quick(d, 2, [3, 3, 1, 4, 6], 'n3');
  roll(d, 0, [2, 2, 2, 5, 2]);
  d.shot('Autre tour. Quatre 2 d’un coup ! Tu les gardes et tu relances le dernier dé…', { mark: de(3)[0] });
  roll(d, 0, [2, 2, 2, 2, 2], [true, true, true, false, true]);
  d.shot('… et le cinquième 2 tombe : cinq dés identiques, c’est un yams !', { mark: '.des', ms: 4800 });
  d.shot('Tu l’inscris dans la case Yams : 50 points, le plus gros coup du jeu.', { same: true, click: '[data-cat="yams"]' });
  d.act(0, { type: 'score', cat: 'yams' });
  d.shot('50 points d’un coup ! Une case comme celle-là change une partie.', { mark: '[data-cell="p0:yams"]', ms: 5200 });

  // -------------------------------------------------------------------------
  d.chapter('La fin de la partie', [
    'La partie s’arrête quand tous les carnets sont pleins : 13 tours chacun.',
    'Total = le haut du carnet + le bonus éventuel + le bas du carnet.',
    'Le plus gros total gagne. En cas d’égalité, la victoire est partagée.',
  ]);
  d.start({ players: 3, seed: 9 });
  sheets(d, [
    { n1: 3, n2: 6, n3: 9, n4: 12, n5: 15, n6: 18, brelan: 22, carre: 0, full: 25, petite: 30, grande: 0, yams: 0 },
    { n1: 2, n2: 8, n3: 9, n4: 12, n5: 10, n6: 18, brelan: 19, carre: 26, full: 25, petite: 30, grande: 0, yams: 0, chance: 23 },
    { n1: 1, n2: 4, n3: 6, n4: 16, n5: 15, n6: 12, brelan: 0, carre: 0, full: 25, petite: 30, grande: 40, yams: 0, chance: 17 },
  ]);
  d.shot('Dernier tour. Il ne te reste que la case Chance, et Léa mène : 182 points contre 175.', { mark: ['[data-total="p0"]', '.etiquette-joueur[data-pid="p1"]'], ms: 5600 });
  roll(d, 0, [6, 6, 5, 5, 4]);
  d.shot('Tu lances : 6, 6, 5, 5 et 4. En chance, cela fera 26 points. Tu prends !', { mark: '[data-cat="chance"]' });
  d.act(0, { type: 'score', cat: 'chance' });
  d.shot('Tous les carnets sont pleins. 201 points : tu doubles Léa sur le fil, c’est gagné !', { mark: '[data-total="p0"]', fx: 'confetti', ms: 6000 });
};
