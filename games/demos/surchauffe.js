// Règles en vidéo de Surchauffe : une vraie partie, pioche truquée pour montrer chaque règle.

// Pose des cartes choisies sur le dessus de la pioche : elles sortiront dans cet ordre.
// La composition du paquet ne change pas (on déplace des cartes qui y sont déjà) : le risque affiché reste juste.
function stack(s, ...cards) {
  let top = s.deck.length; // au-delà : les cartes déjà posées sur le dessus
  for (const c of [...cards].reverse()) {
    const i = s.deck.lastIndexOf(c, top - 1);
    if (i < 0) throw new Error(`carte ${c} absente de la pioche`);
    s.deck.splice(i, 1);
    s.deck.push(c);
    top--;
  }
}

// Sort des cartes de la pioche pour les mettre dans le réacteur d'un joueur (une manche déjà entamée)
function give(s, i, ...cards) {
  for (const c of cards) {
    const k = s.deck.lastIndexOf(c);
    if (k < 0) throw new Error(`carte ${c} absente de la pioche`);
    s.deck.splice(k, 1);
    s.players[i].cards.push(c);
  }
}

// Nouvelle table de 4 joueurs : tu commences
function table(d, { seed = 1, round = 1, totals = [0, 0, 0, 0] } = {}) {
  const s = d.start({ players: 4, options: { goal: 200 }, seed });
  s.first = 0;
  s.turn = 'p0';
  s.round = round;
  totals.forEach((t, i) => { s.players[i].total = t; });
  return s;
}

const seat = (i) => `.etiquette-joueur[data-pid="p${i}"]`;
const row = (i) => `.resultats tr[data-pid="p${i}"]`;
const card = (c) => `.hand [data-card="${c}"]`;
const [DRAW, STOP] = ['[data-draw]', '[data-stop]'];

module.exports = (d) => {
  let s;

  // -------------------------------------------------------------------------
  s = table(d, { round: 3, totals: [62, 85, 40, 71] });
  give(s, 0, 'E7', 'E3');
  give(s, 1, 'E10');
  give(s, 2, 'E4', 'E9');
  give(s, 3, 'E12');

  d.chapter('Le but du jeu', [
    'Chacun alimente son réacteur avec des cartes énergie (0 à 12) : elles valent leur valeur en points.',
    'À la fin de chaque manche, les points de ton réacteur s’ajoutent à ton total.',
    'La partie s’arrête à la fin de la manche où quelqu’un atteint l’objectif. Le plus gros total gagne.',
  ]);
  d.shot('Surchauffe : de 2 à 8 joueurs. Pioche tant que tu oses… sans faire exploser ton réacteur.', { ms: 4200 });
  d.shot('La pioche : surtout des cartes énergie, numérotées de 0 à 12. Chacune vaut sa valeur en points.', { mark: '[data-a="pioche"]' });
  d.shot('Ton réacteur : les cartes que tu as piochées pendant cette manche. Ici, 7 + 3 = 10 points en jeu.', { mark: [card('E3'), card('E7')] });
  d.shot('Au-dessus de chacun : ce qu’il gagnerait en s’arrêtant maintenant, son risque, et son total.', { mark: [seat(1), seat(2), seat(3)] });
  d.shot('La partie s’arrête à la fin de la manche où un joueur atteint l’objectif : ici, 200 points.', { mark: '.manche' });

  // -------------------------------------------------------------------------
  d.chapter('1 · Piocher', [
    'À ton tour : piocher (une carte de plus dans ton réacteur) ou t’arrêter.',
    'Il faut au moins une carte énergie pour pouvoir s’arrêter.',
    'Plus une valeur est forte, plus elle est fréquente : douze cartes « 12 », mais un seul « 1 » et un seul « 0 ».',
  ]);
  s = table(d, { seed: 2 });
  // la manche entière est écrite d'avance : chapitres 1, 2 et 3
  stack(s, 'E8', 'E11', 'E5', 'E12', 'E4', 'E11', 'E9', 'E10', 'E12', 'E3', 'E9', 'E10', 'E7', 'E2', 'E11', 'E6', 'E5', 'E12');
  d.shot('Nouvelle manche : ton réacteur est vide. À ton tour, deux boutons : piocher ou stop.', { mark: [DRAW, STOP] });
  d.shot('Sans carte énergie, impossible de t’arrêter : « Stop » est grisé. Tu pioches.', { same: true, click: DRAW });
  d.act(0, { type: 'draw' });
  d.shot('Un 8 ! Il tombe dans ton réacteur : 8 points en jeu.', { mark: card('E8') });
  d.act(1, { type: 'draw' });
  d.act(2, { type: 'draw' });
  d.act(3, { type: 'draw' });
  d.shot('On joue chacun son tour. Léa tire un 11, Max un 5, Zoé un 12.', { mark: [seat(1), seat(2), seat(3)] });
  d.shot('C’est de nouveau à toi. Tu repioches.', { same: true, click: DRAW, ms: 2600 });
  d.act(0, { type: 'draw' });
  d.shot('Un 4. Ton réacteur vaut maintenant 8 + 4 = 12 points.', { mark: '.moi .plis' });

  // -------------------------------------------------------------------------
  d.chapter('2 · Le doublon : surchauffe !', [
    'Si tu pioches une valeur d’énergie que tu as déjà, ton réacteur surchauffe.',
    'Tu marques 0 point pour la manche et tu ne joues plus jusqu’à la suivante.',
    'Le risque affiché est la part de la pioche qui te ferait surchauffer à la prochaine carte.',
  ]);
  d.shot('Ton risque : la part de la pioche qui ferait doublon avec tes cartes. Pour l’instant, tout va bien.', { mark: '.risque' });
  d.act(1, { type: 'draw' }); // Léa : un deuxième 11
  d.shot('Léa pioche… un deuxième 11 ! Une valeur en double : son réacteur surchauffe.', { mark: seat(1), toast: 'Léa surchauffe : deux fois 11 !' });
  d.shot('Elle perd tout : 0 point pour cette manche, et elle ne joue plus jusqu’à la suivante.', { same: true, mark: seat(1) });
  d.act(2, { type: 'draw' }); // Max 9
  d.act(3, { type: 'draw' }); // Zoé 10
  d.act(0, { type: 'draw' }); // toi 12
  d.act(2, { type: 'draw' }); // Max 3
  d.act(3, { type: 'draw' }); // Zoé 9
  d.act(0, { type: 'draw' }); // toi 10
  d.act(2, { type: 'draw' }); // Max 7
  d.act(3, { type: 'draw' }); // Zoé 2
  d.act(0, { type: 'draw' }); // toi 11
  d.shot('Toi, tu as continué : 12, 10, 11… Chaque carte fait grimper ton risque, et rougir le fourneau.', { mark: ['.risque', '[data-a="fourneau"]'], ms: 5600 });

  // -------------------------------------------------------------------------
  d.chapter('3 · S’arrêter à temps', [
    'Stop : tu encaisses les points de ton réacteur et tu sors de la manche, à l’abri.',
    'La manche continue pour les autres, jusqu’à ce que chacun soit arrêté ou en surchauffe.',
    'Alors chacun ajoute les points de son réacteur à son total.',
  ]);
  d.act(2, { type: 'draw' }); // Max 6
  d.act(3, { type: 'draw' }); // Zoé 5
  d.shot('À toi. 45 points en jeu… mais presque une chance sur deux de tout perdre à la prochaine carte.', { mark: '.risque' });
  d.shot('Tu préfères assurer : stop. Le bouton rappelle ce que tu encaisses.', { same: true, click: STOP });
  d.act(0, { type: 'stop' });
  d.shot('Tes 45 points sont à l’abri : plus rien ne peut te les enlever. Tu ne pioches plus de la manche.', { mark: '.moi' });
  d.act(2, { type: 'draw' }); // Max 12
  d.act(3, { type: 'stop' }); // Zoé s'arrête
  d.shot('La manche continue pour les autres : Max pioche encore, Zoé s’arrête à son tour.', { mark: [seat(2), seat(3)] });
  d.act(2, { type: 'stop' });
  d.shot('Tout le monde est arrêté ou en surchauffe : la manche est finie. Chacun ajoute ses points à son total.', { mark: '.resultats', ms: 5200 });

  // -------------------------------------------------------------------------
  d.chapter('Boost et ×2', [
    'Boost (+2 à +10) : ses points s’ajoutent à ceux de ta manche.',
    '×2 : double la somme de tes énergies, pas les boosts.',
    'Ces cartes ne font jamais surchauffer : seule une énergie en double est dangereuse.',
  ]);
  s = table(d, { seed: 3, round: 2, totals: [45, 0, 42, 38] });
  give(s, 0, 'E9', 'E6');
  give(s, 1, 'E12', 'E7');
  give(s, 2, 'E10');
  give(s, 3, 'E8', 'E2');
  // la suite de la manche : chapitres Boost et ×2, puis Gel, turbo, bouclier
  stack(s, 'B6', 'E5', 'E3', 'E11', 'X2', 'SHIELD', 'E4', 'E12', 'TURBO', 'E6', 'E9', 'E8', 'E7', 'GEL');
  d.shot('Manche suivante. Tu as un 9 et un 6 : 15 points en jeu.', { mark: [card('E6'), card('E9')] });
  d.shot('Tu pioches…', { same: true, click: DRAW, ms: 2400 });
  d.act(0, { type: 'draw' });
  d.shot('Un boost +6 ! Il s’ajoute à ta manche : 15 + 6 = 21 points. Et il ne peut jamais faire doublon.', { mark: card('B6') });
  d.act(1, { type: 'draw' });
  d.act(2, { type: 'draw' });
  d.act(3, { type: 'draw' });
  d.act(0, { type: 'draw' });
  d.shot('Le ×2 ! Il double la somme de tes énergies : (9 + 6) × 2 = 30. Le boost s’ajoute ensuite : 36 points.', { mark: card('X2'), ms: 5600 });

  // -------------------------------------------------------------------------
  d.chapter('Gel, turbo, bouclier', [
    'Gel : le joueur ciblé encaisse ses points et sort de la manche.',
    'Turbo : le joueur ciblé retourne 3 cartes d’affilée (il s’arrête s’il surchauffe).',
    'Bouclier : il annule une surchauffe et part avec le doublon. Si tu en as déjà un, tu donnes le nouveau à un autre joueur.',
    'Gel et turbo visent un joueur encore en jeu, toi compris.',
  ]);
  d.act(1, { type: 'draw' }); // Léa : BOUCLIER
  d.shot('Léa pioche un bouclier. Elle le garde devant elle : il annulera sa prochaine surchauffe.', { mark: seat(1) });
  d.act(2, { type: 'draw' }); // Max 4
  d.act(3, { type: 'draw' }); // Zoé 12
  d.act(0, { type: 'draw' }); // toi : TURBO
  d.shot('Tu pioches un turbo : le joueur de ton choix devra retourner 3 cartes d’affilée.', { mark: '[data-a="action"]' });
  d.shot('Zoé a déjà 4 valeurs : trois cartes de plus, c’est dangereux pour elle. Tu la vises.', { same: true, click: '[data-target="p3"]' });
  d.act(0, { type: 'target', target: 'p3' });
  d.shot('Zoé retourne un 6, un 9… puis un deuxième 8 : surchauffe !', { mark: seat(3), toast: 'Zoé surchauffe : deux fois 8 !' });
  d.act(1, { type: 'draw' }); // Léa : un deuxième 7, absorbé
  d.shot('Léa tire un deuxième 7… mais son bouclier absorbe le doublon. Elle reste en jeu, sans bouclier.', { mark: seat(1), toast: 'Le bouclier de Léa absorbe le 7' });
  d.act(2, { type: 'draw' }); // Max : GEL
  d.shot('Max pioche un gel : le joueur qu’il vise est arrêté d’office et encaisse ses points.', { mark: '[data-a="action"]' });
  d.act(2, { type: 'target', target: 'p0' });
  d.shot('Il te vise, toi : tu encaisses tes 36 points, mais tu ne peux plus en gagner.', { mark: '.moi', toast: 'Gel : tu encaisses 36 points', ms: 5600 });

  // -------------------------------------------------------------------------
  d.chapter('L’hyperespace', [
    '7 valeurs d’énergie différentes dans ton réacteur : hyperespace !',
    'Tu gagnes 15 points de bonus, en plus de tes cartes.',
    'La manche s’arrête aussitôt pour tout le monde : les joueurs encore en jeu encaissent leurs points.',
  ]);
  s = table(d, { seed: 4, round: 3, totals: [81, 124, 55, 38] });
  give(s, 0, 'E1', 'E3', 'E5', 'E7', 'E9', 'E12');
  give(s, 1, 'E10', 'E8', 'B4');
  give(s, 2, 'E11', 'E6');
  give(s, 3, 'E4', 'E2');
  s.players[3].status = 'stopped'; // Zoé s'est déjà arrêtée
  stack(s, 'E8');
  d.shot('Six valeurs différentes dans ton réacteur : six perles allumées. À la septième, c’est l’hyperespace.', { mark: '.valeurs' });
  d.shot('Plus d’une chance sur trois de surchauffer… mais le bonus vaut le coup. Tu pioches.', { same: true, click: DRAW });
  d.act(0, { type: 'draw' });
  d.shot('Un 8 : septième valeur ! Tu passes en hyperespace : +15 points de bonus.', { mark: row(0) });
  d.shot('La manche s’arrête aussitôt pour tous : Léa et Max, encore en jeu, encaissent ce qu’ils ont.', { same: true, mark: [row(1), row(2)] });
  d.shot('Le décompte : la somme des énergies (×2 si tu as la carte), plus les boosts, plus 15 en hyperespace.', { same: true, mark: '.resultats', ms: 5600 });

  // -------------------------------------------------------------------------
  d.chapter('La fin de la partie', [
    'Tant que personne n’a atteint l’objectif, on enchaîne les manches. Le premier joueur change à chaque fois.',
    'Quand un joueur atteint l’objectif, on termine la manche en cours, puis la partie s’arrête.',
    'Le plus gros total gagne : on peut encore te doubler pendant cette dernière manche.',
  ]);
  d.shot('Fin de manche : tu es à 141 points, Léa à 146. Personne n’a encore 200 : on repart.', { mark: [row(0), row(1)] });
  d.shot('Manche suivante !', { same: true, click: '[data-next]', ms: 2400 });
  d.act(0, { type: 'next' });
  // la dernière manche, écrite d'avance : Léa commence
  stack(s, 'E12', 'E9', 'E10', 'E12', 'E10', 'E5', 'E7', 'X2', 'E9', 'E3', 'E11', 'E7', 'E8', 'E6', 'E10');
  d.shot('Nouvelle manche : réacteurs vides. Cette fois, c’est Léa qui commence : le premier joueur tourne.', { mark: seat(1) });
  d.act(1, { type: 'draw' }); // Léa 12
  d.act(2, { type: 'draw' }); // Max 9
  d.act(3, { type: 'draw' }); // Zoé 10
  d.act(0, { type: 'draw' }); // toi 12
  d.act(1, { type: 'draw' }); // Léa 10
  d.act(2, { type: 'draw' }); // Max 5
  d.act(3, { type: 'draw' }); // Zoé 7
  d.act(0, { type: 'draw' }); // toi ×2
  d.act(1, { type: 'draw' }); // Léa 9
  d.act(2, { type: 'stop' }); // Max s'arrête
  d.act(3, { type: 'draw' }); // Zoé 3
  d.act(0, { type: 'draw' }); // toi 11
  d.act(1, { type: 'draw' }); // Léa 7
  d.act(3, { type: 'stop' }); // Zoé s'arrête
  d.act(0, { type: 'draw' }); // toi 8
  d.shot('Plus tard… Avec ton ×2, tu as 62 points en jeu. 141 + 62 = 203 : tu passerais l’objectif.', { mark: '.moi', ms: 5200 });
  d.act(1, { type: 'draw' }); // Léa 6
  d.shot('À toi. Tu t’arrêtes : 203 points, l’objectif est atteint. Mais on termine d’abord la manche…', { click: STOP });
  d.act(0, { type: 'stop' });
  d.shot('Léa est seule en jeu. Pour te doubler, il lui faut 58 points : elle en a 44. Elle doit piocher.', { mark: seat(1) });
  d.act(1, { type: 'draw' }); // Léa : un deuxième 10
  d.shot('Un deuxième 10 : surchauffe ! La manche est finie, et quelqu’un a atteint l’objectif.', { mark: row(1) });
  d.shot('Avec 203 points, le plus gros total, tu remportes la partie !', { fx: 'confetti', ms: 5600 });
};
