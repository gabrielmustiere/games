// Règles en vidéo du YAMS : une vraie partie jouée avec le vrai moteur, dés truqués pour montrer chaque règle.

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

const TOP = ['.ym-sheet thead', '.ym-sheet tr.bonus']; // le haut du carnet
const BOTTOM = ['.ym-sheet tr.bonus', '.ym-sheet tr.total']; // le bas du carnet
const GOLD = ['#ffcd75', '#fff3c4', '#e0a030'];

module.exports = (d) => {
  // -------------------------------------------------------------------------
  d.start({ players: 3 });
  sheets(d, [
    { n1: 2, n3: 9, n6: 18 },
    { n5: 15, brelan: 17, petite: 30 },
    { n2: 6, carre: 0, chance: 22 },
  ]);

  d.chapter('LE BUT DU JEU', [
    'À TON TOUR, TU LANCES 5 DÉS, JUSQU’À 3 FOIS, POUR FORMER LA MEILLEURE COMBINAISON.',
    'PUIS TU INSCRIS TON RÉSULTAT DANS UNE CASE LIBRE DE TON CARNET : 13 CASES, UNE PAR TOUR.',
    'QUAND TOUS LES CARNETS SONT PLEINS, LE PLUS GROS TOTAL GAGNE.',
  ]);
  d.shot('YAMS : 5 DÉS, 3 LANCERS PAR TOUR, 13 CASES À REMPLIR. DE 1 À 8 JOUEURS.', { focus: ['.yams-felt', '.ym-sheet thead'], ms: 3600 });
  d.shot('LA PISTE : TES DÉS Y ROULENT. LE PLATEAU DORÉ ACCUEILLE CEUX QUE TU GARDES.', { focus: '.yams-felt', mark: '.ym-tray' });
  d.shot('LE CARNET DE MARQUE : UNE COLONNE PAR JOUEUR, UNE LIGNE PAR COMBINAISON. TA COLONNE EST SURLIGNÉE.', {
    focus: '.ym-book', mark: '.ym-pl[data-pid="p0"]',
  });
  d.shot('UNE CASE NE SE REMPLIT QU’UNE FOIS. À LA FIN, ON ADDITIONNE : LE PLUS GROS TOTAL L’EMPORTE.', {
    focus: BOTTOM, mark: '.ym-sheet tr.total',
  });

  // -------------------------------------------------------------------------
  d.chapter('1 · LANCER LES DÉS', [
    'À TON TOUR, LANCE LES 5 DÉS.',
    'TU AS DROIT À 3 LANCERS PAR TOUR, PAS UN DE PLUS.',
    'TU PEUX T’ARRÊTER AVANT : DÈS LE PREMIER LANCER, TU AS LE DROIT D’INSCRIRE UN SCORE.',
  ]);
  d.shot('C’EST TON TOUR. LES DÉS ATTENDENT DANS LE GOBELET, LES TROIS LAMPES SONT ALLUMÉES.', { focus: '.yams-felt', mark: '.ym-top' });
  d.shot('APPUIE SUR « LANCER ! » : LES 5 DÉS ROULENT SUR LA PISTE.', { same: true, focus: '.yams-felt', click: '[data-roll]' });
  roll(d, 0, [4, 4, 2, 6, 1]);
  d.shot('PREMIER LANCER : 4, 4, 2, 6 ET 1. UNE LAMPE S’ÉTEINT, IL TE RESTE 2 LANCERS.', { focus: '.yams-felt', mark: '.ym-lamps', ms: 5200 });
  d.shot('LE CARNET AFFICHE DÉJÀ CE QUE CES DÉS RAPPORTERAIENT DANS CHACUNE DE TES CASES LIBRES.', { same: true, focus: '.ym-book' });

  // -------------------------------------------------------------------------
  d.chapter('2 · GARDER ET RELANCER', [
    'ENTRE DEUX LANCERS, CLIQUE SUR LES DÉS QUE TU VEUX GARDER : ILS PASSENT SUR LE PLATEAU DORÉ.',
    'UN NOUVEAU CLIC SUR UN DÉ GARDÉ LE REMET EN JEU.',
    'SEULS LES DÉS RESTÉS SUR LA PISTE SONT RELANCÉS.',
    'APRÈS LE TROISIÈME LANCER, LES DÉS SONT DÉFINITIFS.',
  ]);
  d.shot('TU AS DÉJÀ DEUX 4. POUR VISER LE CARRÉ, METS-LES DE CÔTÉ.', {
    focus: '.ym-piste', mark: ['.ym-die[data-i="0"]', '.ym-die[data-i="1"]'],
  });
  d.shot('UN CLIC SUR LE PREMIER 4 : IL DESCEND SUR LE PLATEAU DORÉ.', { same: true, focus: '.ym-piste', click: '.ym-die[data-i="0"]' });
  d.shot('PUIS LE SECOND. UN NOUVEAU CLIC SUR UN DÉ GARDÉ LE REMETTRAIT EN JEU.', { same: true, focus: '.ym-piste', click: '.ym-die[data-i="1"]' });
  d.shot('RELANCE : SEULS LES TROIS DÉS RESTÉS SUR LA PISTE REPARTENT.', { same: true, focus: '.yams-felt', click: '[data-roll]' });
  roll(d, 0, [4, 4, 4, 3, 5], [true, true, false, false, false]);
  d.shot('UN TROISIÈME 4 ! TU LE GARDES AUSSI.', { focus: '.ym-piste', click: '.ym-die[data-i="2"]', ms: 4200 });
  d.shot('DERNIER LANCER, POUR LES DEUX DÉS QUI RESTENT…', { same: true, focus: '.yams-felt', click: '[data-roll]' });
  roll(d, 0, [4, 4, 4, 4, 2], [true, true, true, false, false]);
  d.shot('UN QUATRIÈME 4 ! LES TROIS LAMPES SONT ÉTEINTES : TES DÉS SONT DÉFINITIFS.', {
    focus: '.yams-felt', mark: '.ym-lamps', ms: 5200, fx: { burst: '.ym-dice', colors: GOLD, shape: 'star', count: 30 },
  });

  // -------------------------------------------------------------------------
  d.chapter('3 · INSCRIRE SON SCORE', [
    'CHOISIS UNE CASE LIBRE DE TA COLONNE : LE SCORE AFFICHÉ Y EST INSCRIT, ET TON TOUR SE TERMINE.',
    'DE AS À SIX : LA SOMME DES DÉS DE CETTE VALEUR.',
    'BRELAN, CARRÉ ET CHANCE : LA SOMME DES 5 DÉS.',
    'UNE CASE REMPLIE NE CHANGE PLUS JAMAIS.',
  ]);
  d.shot('À TOI D’INSCRIRE. TES CASES LIBRES S’ALLUMENT, AVEC LES POINTS QUE TU Y MARQUERAIS.', { focus: '.ym-book' });
  d.shot('EN « QUATRE », SEULS LES 4 COMPTENT : 4 × 4 = 16 POINTS.', { same: true, focus: TOP, mark: '[data-cat="n4"]' });
  d.shot('EN « CARRÉ » (4 DÉS IDENTIQUES), TU MARQUES LA SOMME DES 5 DÉS : 18 POINTS.', { same: true, focus: BOTTOM, mark: '[data-cat="carre"]' });
  d.shot('TU CHOISIS LE CARRÉ : UN CLIC, ET LE SCORE EST INSCRIT À L’ENCRE.', { same: true, focus: BOTTOM, click: '[data-cat="carre"]' });
  d.act(0, { type: 'score', cat: 'carre' });
  d.shot('C’EST NOTÉ, ET C’EST DÉFINITIF : UNE CASE REMPLIE NE CHANGE PLUS. AU TOUR DE LÉA.', { focus: BOTTOM, mark: '[data-cell="p0:carre"]' });
  roll(d, 1, [6, 6, 3, 5, 1]);
  d.shot('PENDANT LE TOUR DES AUTRES, TU VOIS LEURS DÉS ET, EN GRIS, LES POINTS QU’ILS POURRAIENT MARQUER.', {
    focus: ['.status', '.ym-sub'], mark: '.ym-pl[data-pid="p1"]', ms: 5600,
  });
  d.act(1, { type: 'score', cat: 'n6' });
  quick(d, 2, [5, 5, 2, 3, 1], 'n5');

  // -------------------------------------------------------------------------
  d.chapter('LES COMBINAISONS', [
    'BRELAN : 3 DÉS IDENTIQUES. CARRÉ : 4 DÉS IDENTIQUES. ON MARQUE LA SOMME DES 5 DÉS.',
    'FULL : UN BRELAN ET UNE PAIRE, 25 POINTS.',
    'PETITE SUITE : 4 DÉS QUI SE SUIVENT, 30 POINTS. GRANDE SUITE : 5 DÉS QUI SE SUIVENT, 40 POINTS.',
    'YAMS : 5 DÉS IDENTIQUES, 50 POINTS.',
    'CHANCE : LA SOMME DES 5 DÉS, SANS AUCUNE CONDITION.',
  ]);
  roll(d, 0, [5, 5, 5, 2, 6]);
  d.shot('TROIS 5 : C’EST UN BRELAN, TROIS DÉS IDENTIQUES.', { focus: '.ym-piste', mark: ['.ym-die[data-i="0"]', '.ym-die[data-i="1"]', '.ym-die[data-i="2"]'] });
  d.shot('LE BRELAN RAPPORTE LA SOMME DES 5 DÉS : 5 + 5 + 5 + 2 + 6 = 23 POINTS.', { same: true, focus: BOTTOM, click: '[data-cat="brelan"]' });
  d.act(0, { type: 'score', cat: 'brelan' });
  quick(d, 1, [1, 1, 3, 4, 6], 'n1');
  quick(d, 2, [1, 1, 1, 4, 6], 'n1');
  roll(d, 0, [3, 3, 3, 6, 6]);
  d.shot('TROIS 3 ET DEUX 6 : UN BRELAN PLUS UNE PAIRE, C’EST UN FULL.', { focus: '.ym-piste' });
  d.shot('LE FULL VAUT TOUJOURS 25 POINTS, QUELS QUE SOIENT LES DÉS.', { same: true, focus: BOTTOM, click: '[data-cat="full"]' });
  d.act(0, { type: 'score', cat: 'full' });
  quick(d, 1, [2, 2, 2, 5, 6], 'n2');
  quick(d, 2, [3, 3, 4, 5, 6], 'n3');
  roll(d, 0, [1, 2, 3, 4, 6]);
  d.shot('1, 2, 3, 4 : QUATRE DÉS QUI SE SUIVENT. C’EST UNE PETITE SUITE.', {
    focus: '.ym-piste', mark: ['.ym-die[data-i="0"]', '.ym-die[data-i="1"]', '.ym-die[data-i="2"]', '.ym-die[data-i="3"]'],
  });
  d.shot('LA PETITE SUITE RAPPORTE 30 POINTS.', { same: true, focus: BOTTOM, click: '[data-cat="petite"]', ms: 3000 });
  d.act(0, { type: 'score', cat: 'petite' });
  quick(d, 1, [3, 3, 3, 3, 1], 'n3');
  quick(d, 2, [4, 4, 4, 2, 2], 'n4');
  roll(d, 0, [2, 3, 4, 5, 6]);
  d.shot('2, 3, 4, 5, 6 : LES CINQ DÉS SE SUIVENT. GRANDE SUITE !', { focus: '.ym-piste' });
  d.shot('LA GRANDE SUITE RAPPORTE 40 POINTS.', { same: true, focus: BOTTOM, click: '[data-cat="grande"]', ms: 3000 });
  d.act(0, { type: 'score', cat: 'grande' });
  quick(d, 1, [4, 4, 1, 2, 6], 'n4');
  quick(d, 2, [6, 6, 6, 1, 2], 'n6');
  roll(d, 0, [6, 5, 5, 3, 1]);
  d.shot('RIEN DE SPÉCIAL ? LA CHANCE PREND N’IMPORTE QUELS DÉS ET RAPPORTE LEUR SOMME : ICI, 20 POINTS.', {
    focus: BOTTOM, click: '[data-cat="chance"]', ms: 5600,
  });
  d.act(0, { type: 'score', cat: 'chance' });
  quick(d, 1, [6, 5, 4, 3, 1], 'chance');
  quick(d, 2, [2, 2, 2, 4, 5], 'brelan');

  // -------------------------------------------------------------------------
  d.chapter('SACRIFIER UNE CASE', [
    'À CHAQUE TOUR, TU DOIS INSCRIRE UN SCORE DANS UNE CASE LIBRE, MÊME SI RIEN NE COLLE.',
    'UNE COMBINAISON RATÉE VAUT 0 : LA CASE EST BARRÉE.',
    'CHOISIS BIEN LA CASE QUE TU SACRIFIES : ELLE EST PERDUE JUSQU’À LA FIN DE LA PARTIE.',
  ]);
  roll(d, 0, [6, 6, 1, 3, 2]);
  roll(d, 0, [6, 6, 3, 3, 1], [true, true, false, false, false]);
  roll(d, 0, [6, 6, 5, 1, 3], [true, true, false, false, false]);
  d.shot('TROIS LANCERS, ET RIEN DE BON POUR TES CASES LIBRES : NI 2, NI 4, UN SEUL 5… ET PAS DE YAMS.', { focus: '.yams-felt' });
  d.shot('IL FAUT POURTANT REMPLIR UNE CASE. CELLES QUI SONT GRISÉES NE RAPPORTERAIENT RIEN.', {
    same: true, focus: '.ym-book', mark: ['[data-cat="n2"]', '[data-cat="n4"]', '[data-cat="yams"]'],
  });
  d.shot('TU SACRIFIES LE YAMS, LA COMBINAISON LA PLUS RARE : 0 POINT.', { same: true, focus: BOTTOM, click: '[data-cat="yams"]' });
  d.act(0, { type: 'score', cat: 'yams' });
  d.shot('LA CASE EST BARRÉE D’UNE CROIX ROUGE : TU N’Y MARQUERAS PLUS RIEN DE LA PARTIE.', { focus: BOTTOM, mark: '[data-cell="p0:yams"]' });

  // -------------------------------------------------------------------------
  d.chapter('LE BONUS ET LE YAMS', [
    'LE HAUT DU CARNET, CE SONT LES SIX CASES DE AS À SIX.',
    'SI LEUR SOUS-TOTAL ATTEINT 63 POINTS OU PLUS, TU GAGNES UN BONUS DE 35 POINTS.',
    '63, C’EST TROIS DÉS DE CHAQUE VALEUR : UN BON REPÈRE POUR REMPLIR LE HAUT.',
    'LE YAMS, 5 DÉS IDENTIQUES, RAPPORTE 50 POINTS : LA CASE LA PLUS RARE.',
  ]);
  d.start({ players: 3, seed: 7 });
  sheets(d, [
    { n1: 3, n2: 6, n3: 9, n4: 12, n5: 15, brelan: 22, full: 25 },
    { n1: 2, n3: 9, n6: 18, carre: 26, petite: 30, chance: 23, full: 0 },
    { n2: 4, n4: 16, n5: 15, brelan: 14, grande: 40, chance: 17, yams: 0 },
  ]);
  d.shot('LE HAUT DU CARNET : LES CASES AS À SIX. LA JAUGE MONTRE TON SOUS-TOTAL : 45 SUR 63.', { focus: TOP, mark: '[data-sub="p0"]' });
  roll(d, 0, [6, 6, 6, 2, 3]);
  d.shot('TU LANCES… TROIS 6 !', { focus: '.ym-piste', mark: ['.ym-die[data-i="0"]', '.ym-die[data-i="1"]', '.ym-die[data-i="2"]'], ms: 3200 });
  d.shot('EN « SIX », ÇA FAIT 18 POINTS : PILE CE QU’IL TE MANQUE POUR ATTEINDRE 63.', { same: true, focus: TOP, click: '[data-cat="n6"]' });
  d.act(0, { type: 'score', cat: 'n6' });
  d.shot('63 POINTS EN HAUT : LE BONUS DE 35 TOMBE, ET S’AJOUTE À TON TOTAL !', {
    focus: ['.ym-sheet tr[data-row="n4"]', '.ym-sheet tr[data-row="brelan"]'], mark: ['[data-sub="p0"]', '[data-bonus="p0"]'], ms: 5200,
    toast: '63 POINTS EN HAUT : BONUS DE 35 !',
  });
  quick(d, 1, [5, 5, 1, 2, 3], 'n5');
  quick(d, 2, [3, 3, 1, 4, 6], 'n3');
  roll(d, 0, [2, 2, 2, 5, 2]);
  d.shot('AUTRE TOUR. QUATRE 2 D’UN COUP ! TU LES POSES SUR LE PLATEAU ET TU RELANCES LE DERNIER DÉ…', {
    focus: '.yams-felt', mark: '.ym-die[data-i="3"]',
  });
  roll(d, 0, [2, 2, 2, 2, 2], [true, true, true, false, true]);
  d.shot('…ET LE CINQUIÈME 2 TOMBE : CINQ DÉS IDENTIQUES, C’EST UN YAMS !', {
    focus: '.yams-felt', ms: 4800, fx: { burst: '.ym-dice', colors: GOLD, shape: 'star', count: 40 },
  });
  d.shot('TU L’INSCRIS DANS LA CASE YAMS : 50 POINTS, LE PLUS GROS COUP DU JEU.', { same: true, focus: BOTTOM, click: '[data-cat="yams"]' });
  d.act(0, { type: 'score', cat: 'yams' });
  d.shot('50 POINTS D’UN COUP ! DEHORS, LE CASINO TIRE SON FEU D’ARTIFICE.', { focus: BOTTOM, mark: '[data-cell="p0:yams"]', toast: 'YAMS ! TOI MARQUE 50 POINTS', ms: 5200 });

  // -------------------------------------------------------------------------
  d.chapter('LA FIN DE LA PARTIE', [
    'LA PARTIE S’ARRÊTE QUAND TOUS LES CARNETS SONT PLEINS : 13 TOURS CHACUN.',
    'TOTAL = LE HAUT DU CARNET + LE BONUS ÉVENTUEL + LE BAS DU CARNET.',
    'LE PLUS GROS TOTAL GAGNE. EN CAS D’ÉGALITÉ, LA VICTOIRE EST PARTAGÉE.',
  ]);
  d.start({ players: 3, seed: 9 });
  sheets(d, [
    { n1: 3, n2: 6, n3: 9, n4: 12, n5: 15, n6: 18, brelan: 22, carre: 0, full: 25, petite: 30, grande: 0, yams: 0 },
    { n1: 2, n2: 8, n3: 9, n4: 12, n5: 10, n6: 18, brelan: 19, carre: 26, full: 25, petite: 30, grande: 0, yams: 0, chance: 23 },
    { n1: 1, n2: 4, n3: 6, n4: 16, n5: 15, n6: 12, brelan: 0, carre: 0, full: 25, petite: 30, grande: 40, yams: 0, chance: 17 },
  ]);
  d.shot('DERNIER TOUR. IL NE TE RESTE QUE LA CASE CHANCE, ET LÉA MÈNE : 182 POINTS CONTRE 175.', {
    focus: BOTTOM, mark: ['[data-total="p0"]', '[data-total="p1"]'], ms: 5600,
  });
  roll(d, 0, [6, 6, 5, 5, 4]);
  d.shot('TU LANCES : 6, 6, 5, 5 ET 4. EN CHANCE, CELA FERA 26 POINTS. TU PRENDS !', { focus: '.yams-felt' });
  d.act(0, { type: 'score', cat: 'chance' });
  d.shot('TOUS LES CARNETS SONT PLEINS. 201 POINTS : TU DOUBLES LÉA SUR LE FIL, C’EST GAGNÉ !', { focus: BOTTOM, mark: '[data-total="p0"]', fx: 'confetti', ms: 6000 });
};
