// Règles en vidéo de Néon : une vraie partie à trois, dés choisis pour montrer chaque règle.
// Les dés sont lancés par le vrai moteur, puis remplacés par des valeurs choisies (d.s.dice) ;
// les fiches « quelques lancers plus tard » sont posées à la main (d.s.players[i].marks).

const ROWS = ['rose', 'jaune', 'vert', 'bleu'];
const cell = (row, i) => `.tube.${row} [data-i="${i}"]`;
const gain = (row) => `.tube.${row} .gain`;
const seat = (i) => `.etiquette-joueur[data-pid="p${i}"]`;
const sign = (i) => `[data-a="fiche-p${i}"]`;
const [DICE, SUM, ROLL, DONE] = ['[data-a="des"]', '.somme-blanche', '[data-roll]', '[data-done]'];

// lance pour le joueur i, puis impose les dés (un dé de tube fermé reste retiré)
function roll(d, i, dice) {
  d.act(i, { type: 'roll' });
  const out = { w1: dice.w1, w2: dice.w2 };
  for (const r of ROWS) out[r] = d.s.closed[r] ? null : dice[r];
  d.s.dice = out;
}

// fiche posée à la main : marks = { rose: [index…], … }
function setSheet(p, marks, penalties = 0) {
  for (const r of ROWS) p.marks[r] = [...(marks[r] || [])];
  p.penalties = penalties;
}

module.exports = (d) => {
  d.start({ players: 3, seed: 7 });
  d.s.roller = 2; // Max lance en premier : la main te reviendra ensuite

  // -------------------------------------------------------------------------
  d.chapter('Le but du jeu', [
    'Allume le plus de cases possible sur les 4 tubes de ta fiche.',
    'Plus un tube a de cases, plus il rapporte : 1, 3, 6, 10, 15… points.',
    'Le plus gros total gagne. Chaque pénalité coûte 5 points.',
  ]);
  d.shot('Néon : un jeu de dés où chacun allume les tubes de sa fiche. De 1 à 8 joueurs.', { ms: 3600 });
  d.shot('Voici ta fiche : quatre tubes de onze cases, chacun terminé par un cadenas.', { mark: '.fiche' });
  d.shot('Rose et jaune vont de 2 à 12. Vert et bleu, à l’envers : de 12 à 2.', { mark: ['.tube.rose .cellules', '.tube.vert .cellules'] });
  d.shot('Chaque tube a sa couleur et son symbole : cœur, éclair, trèfle, goutte.', { mark: '.fiche .symbole' });
  d.shot('Au centre, les dés : 2 dés blancs et 4 dés de couleur, un par tube.', { mark: DICE });
  d.shot('Devant Léa et Max, leurs enseignes : tu vois leurs tubes s’allumer.', { mark: [sign(1), sign(2)] });

  // -------------------------------------------------------------------------
  d.chapter('1 · Le lancer', [
    'À chaque tour, un joueur est le lanceur. Le rôle tourne autour de la table.',
    'Il lance les 2 dés blancs et les dés de couleur encore en jeu.',
  ]);
  d.shot('Ce tour-ci, c’est Max qui lance : la lampe se penche vers lui.', { mark: seat(2) });
  roll(d, 2, { w1: 2, w2: 1, rose: 5, jaune: 3, vert: 6, bleu: 4 });
  d.shot('Les dés roulent : les deux blancs, puis un dé par tube.', { mark: DICE });
  d.shot('Les deux blancs font 2 + 1 = 3 : c’est la somme blanche.', { same: true, mark: '.blancs' });

  // -------------------------------------------------------------------------
  d.chapter('2 · La somme blanche, pour tous', [
    'Tout le monde peut allumer la somme blanche, dans le tube de son choix.',
    'On allume toujours vers la droite : on peut sauter des cases, mais elles sont perdues.',
    'On peut aussi passer : seul le lanceur risque une pénalité.',
  ]);
  d.shot('Le 3 clignote dans les quatre tubes : tu peux l’allumer où tu veux.', { mark: '.cellule.possible' });
  d.shot('En vert ou en bleu, le 3 est presque au bout : 9 cases seraient perdues. Choisis rose !', { click: cell('rose', 1), ms: 5200 });
  d.shot('La case choisie est cerclée. Confirme avec le bouton « Terminé ».', { same: true, click: DONE });
  d.act(0, { type: 'done', white: 'rose' });
  d.act(1, { type: 'done', white: 'jaune' });
  d.act(2, { type: 'done', white: 'rose', color: { row: 'rose', w: 0 } });
  d.shot('Quand tout le monde a validé, les cases s’allument. Le 2 de rose, sauté, est perdu.', { mark: cell('rose', 0), ms: 5000 });
  d.shot('Le résumé du lancer : chacun a joué en même temps, sans voir le choix des autres.', { same: true, mark: '.bilan' });

  // -------------------------------------------------------------------------
  d.chapter('3 · La combinaison du lanceur', [
    'Le lanceur peut en plus combiner 1 dé blanc + 1 dé de couleur.',
    'Le total s’allume dans le tube de cette couleur, après la somme blanche s’il y en a une.',
    'Il peut faire les deux, l’un ou l’autre.',
  ]);
  d.shot('À ton tour d’être lanceur : clique sur « Lancer les dés ».', { click: ROLL });
  roll(d, 0, { w1: 5, w2: 6, rose: 2, jaune: 4, vert: 5, bleu: 1 });
  d.shot('5 + 6 = 11. Étape 1 : allume le 11 dans le tube vert, qui descend de 12 à 2.', { mark: SUM, click: cell('vert', 1), ms: 5000 });
  d.shot('Étape 2 : les combinaisons clignotent. Blanc 5 + vert 5 = 10, juste après ton 11 !', { same: true, mark: '[data-c="vert"]', click: cell('vert', 2), ms: 5200 });
  d.shot('La flèche annonce déjà tes points. Valide : « Terminé : 11 vert + 10 vert ».', { same: true, mark: gain('vert'), click: DONE, ms: 5000 });
  d.act(0, { type: 'done', white: 'vert', color: { row: 'vert', w: 0 } });
  d.act(1, { type: 'done' });
  d.act(2, { type: 'done', white: 'bleu' });
  d.shot('Deux cases en un tour : ton tube vert vaut 3 points. Chaque case rapporte plus que la précédente.', { mark: gain('vert'), ms: 5200 });

  // -------------------------------------------------------------------------
  d.chapter('4 · Rien allumé ? Pénalité', [
    'Le lanceur qui n’allume rien du tout prend une pénalité : −5 points.',
    'Les autres joueurs peuvent passer sans risque.',
  ]);
  const [me, lea, max] = d.s.players;
  setSheet(me, { rose: [1, 3, 5, 7, 8], jaune: [2, 4, 6], vert: [1, 2, 4, 6], bleu: [0, 3, 5] });
  setSheet(lea, { rose: [0, 2, 4], jaune: [1, 3], vert: [0, 3, 5], bleu: [1, 2, 6] });
  setSheet(max, { rose: [2, 5], jaune: [0, 1, 5], vert: [], bleu: [] });
  d.s.roller = 0;
  d.shot('Un peu plus tard dans la partie. Tes tubes se remplissent… À toi de lancer.', { click: ROLL, ms: 4400 });
  roll(d, 0, { w1: 1, w2: 1, rose: 4, jaune: 3, vert: 6, bleu: 6 });
  d.shot('Double 1 : somme 2. Trop tard en rose et en jaune, et le dernier 2 demande 5 cases.', { mark: SUM, ms: 5000 });
  d.shot('Rien pour la somme blanche : passe aux combinaisons…', { same: true, click: '[data-skip]' });
  d.shot('… aucune ne passe non plus. Le bouton rouge prévient : tu n’allumes rien.', { same: true, click: DONE, ms: 4600 });
  d.act(0, { type: 'done' });
  d.act(1, { type: 'done' });
  d.act(2, { type: 'done' });
  d.shot('Une pénalité : −5 points. À la quatrième, la partie s’arrête.', { mark: '.moi .fusibles', toast: 'Pénalité : −5 points', ms: 5000 });
  roll(d, 1, { w1: 3, w2: 4, rose: 2, jaune: 5, vert: 1, bleu: 3 });
  d.shot('Léa lance : 7. Aucune case pour toi, mais tu n’es pas lanceur : tu passes sans risque.', { click: DONE, ms: 5200 });
  d.act(0, { type: 'done' });
  d.act(1, { type: 'done', white: 'rose' });
  d.act(2, { type: 'done' });

  // -------------------------------------------------------------------------
  d.chapter('5 · Fermer un tube', [
    'Pour allumer la dernière case (12 ou 2), il faut déjà 5 cases dans le tube.',
    'Tu gagnes le cadenas en bonus : une case de plus.',
    'Le tube se ferme pour tout le monde et son dé est retiré.',
  ]);
  roll(d, 2, { w1: 6, w2: 6, rose: 3, jaune: 2, vert: 4, bleu: 5 });
  d.shot('Max lance un double 6 : somme 12.', { mark: SUM });
  d.shot('Ton tube rose a déjà 5 cases : tu as le droit d’allumer le 12. Clique dessus !', { same: true, click: cell('rose', 10), ms: 4800 });
  d.shot('Le cadenas s’allume avec lui. Valide.', { same: true, mark: '.tube.rose .serrure', click: DONE });
  d.act(0, { type: 'done', white: 'rose' });
  d.act(1, { type: 'done' });
  d.act(2, { type: 'done', white: 'bleu' });
  d.shot('Tube rose fermé : 5 cases + le 12 + le cadenas = 7 cases, soit 28 points !', { mark: gain('rose'), toast: 'Tube rose fermé par toi', ms: 5200 });
  d.shot('Le dé rose est retiré du jeu : plus personne ne peut allumer de rose.', { same: true, mark: DICE });
  d.shot('Chez Léa et Max aussi, le tube rose s’est éteint.', { same: true, mark: [sign(1), sign(2)] });

  // -------------------------------------------------------------------------
  d.chapter('Les absents', [
    'Un joueur absent ne bloque jamais la partie.',
    'Si le lanceur est absent, n’importe quel joueur peut lancer à sa place.',
    'Le bouton « Les absents passent » valide pour ceux qui n’ont pas joué.',
    'Un lanceur absent qui n’a rien allumé prend quand même la pénalité.',
  ]);
  roll(d, 0, { w1: 2, w2: 3, rose: 1, jaune: 4, vert: 2, bleu: 6 });
  d.act(0, { type: 'done', white: 'vert' });
  d.act(1, { type: 'done' });
  d.act(2, { type: 'done' });
  d.offline(1, true);
  d.shot('C’est à Léa de lancer… mais elle s’est déconnectée.', { mark: seat(1) });
  d.shot('Pas besoin de l’attendre : lance à sa place.', { same: true, click: ROLL });
  roll(d, 0, { w1: 4, w2: 4, rose: 1, jaune: 1, vert: 3, bleu: 2 });
  d.act(0, { type: 'done' });
  d.act(2, { type: 'done' });
  d.shot('Max et toi avez validé. Il ne manque que Léa : fais passer les absents.', { click: '[data-afk]', ms: 4600 });
  d.act(0, { type: 'afk' });
  d.offline(1, false);
  d.shot('Léa était lanceuse et n’a rien allumé : même absente, elle prend une pénalité.', { mark: seat(1), ms: 4800 });

  // -------------------------------------------------------------------------
  d.chapter('La fin de la partie', [
    'La partie s’arrête dès que 2 tubes sont fermés, ou qu’un joueur a 4 pénalités.',
    'Un tube rapporte selon ses cases, cadenas compris : 1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66, 78.',
    'On additionne les 4 tubes, moins 5 par pénalité. Le plus gros total gagne.',
  ]);
  setSheet(me, { rose: [1, 3, 5, 7, 8, 10], jaune: [2, 4, 6, 7, 8], vert: [1, 2, 4, 6, 7], bleu: [0, 3, 5, 6] }, 1);
  setSheet(lea, { rose: [0, 2, 4, 5], jaune: [1, 3, 5], vert: [0, 3, 5, 6], bleu: [1, 2, 6, 7] }, 1);
  setSheet(max, { rose: [2, 5], jaune: [0, 1, 5, 6], vert: [], bleu: [0, 2, 4] }, 0);
  d.shot('Quelques lancers plus tard. Un seul tube fermé : la partie continue.', { mark: '.fermes' });
  roll(d, 2, { w1: 6, w2: 6, jaune: 1, vert: 2, bleu: 3 });
  d.shot('Nouveau double 6 ! Ton tube jaune a 5 cases : ferme-le avec le 12.', { click: cell('jaune', 10) });
  d.shot('Un deuxième tube va se fermer : c’est la fin. Valide !', { same: true, click: DONE });
  d.act(0, { type: 'done', white: 'jaune' });
  d.act(1, { type: 'done' });
  d.act(2, { type: 'done', white: 'vert' });
  d.shot('Deux tubes fermés : la partie est finie. Le tableau fait le décompte de chaque tube.', { mark: '.fin .results', ms: 5000 });
  d.shot('76 points, le plus gros total : tu gagnes la partie !', { same: true, mark: '.fin tr[data-pid="p0"]', fx: 'confetti', ms: 5000 });
};
