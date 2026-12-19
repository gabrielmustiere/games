// Règles en vidéo de Fréquence : une vraie partie, cibles et spectres choisis pour montrer chaque règle.
const SPECTRES = require('../data/frequence-spectres');

const spec = (left) => {
  const i = SPECTRES.findIndex(([l]) => l === left);
  if (i < 0) throw new Error(`spectre inconnu : ${left}`);
  return i;
};

// Prépare la manche en cours : spectre, cible secrète
function tune(s, left, target) {
  s.spectrum = spec(left);
  s.used = [s.spectrum];
  s.target = target;
}

const [CLUE, DIAL, ENDS, READ, FIELD, LOCK, JOURNAL] = ['.afficheur', '.cadran', '.extremes', '.lecture-cadran', '#emission', '[data-lock]', '[data-k="journal"]'];
const tag = (i) => `.etiquette-joueur[data-pid="p${i}"]`;
const station = (i) => `[data-station="${i}"]`;

module.exports = (d) => {
  // -------------------------------------------------------------------------
  // Partie coopérative à 4 : Léa émet la première, puis Max, Zoé, toi…
  d.start({ players: 4, options: { mode: 0, rounds: 6 }, seed: 4 });
  d.s.emitter = 'p1';
  d.s.next = 2;
  tune(d.s, 'GLACÉ', 78);

  d.chapter('Le but du jeu', [
    'Un émetteur connaît une fréquence secrète, cachée entre les deux extrêmes d’un spectre.',
    'Il donne un indice ; les autres tournent l’aiguille pour la retrouver.',
    'Plus l’aiguille tombe près de la cible, plus on marque.',
  ]);
  d.shot('Fréquence : un jeu d’ondes et d’intuition, de 2 à 10 joueurs, sur un vieux poste de radio.', { ms: 3600 });
  d.shot('Sous la réglette, le spectre : deux extrêmes opposés. Ici, de glacé à brûlant.', { mark: ENDS });
  d.shot('Entre les deux, la réglette va de 0 à 100. La cible secrète s’y cache quelque part.', { mark: DIAL });
  d.shot('En coop, tout le monde joue ensemble : les points s’ajoutent au score commun.', { mark: '.commun' });

  // -------------------------------------------------------------------------
  d.chapter('1 · Émettre un indice', [
    'À chaque manche, un émetteur (à tour de rôle) voit la cible secrète.',
    'Il écrit un indice libre qui, selon lui, tombe à cet endroit du spectre.',
    'Ni nombre ni commentaire ! Il peut changer de spectre une fois par manche.',
  ]);
  d.shot('Cette manche, c’est Léa qui émet : le micro est devant elle. Elle seule voit la cible.', { mark: tag(1) });
  d.shot('Sur l’écran de Léa, la cible apparaît : 78, entourée de ses zones de points.', { as: 1, mark: [DIAL, '.secret'] });
  d.shot('Au centre 4 points, puis 3, puis 2. Plus loin, plus rien.', { as: 1, mark: '.secteurs i' });
  d.shot('Spectre trop difficile ? L’émetteur peut en tirer un autre, une seule fois.', { as: 1, mark: '[data-reroll]' });
  d.shot('78, de glacé à brûlant… Léa écrit son indice : « Un bain chaud ».', { as: 1, type: [FIELD, 'Un bain chaud'], ms: 4200 });
  d.shot('Et elle l’envoie sur les ondes.', { as: 1, same: true, click: '[data-emettre]', ms: 2400 });
  d.act(1, { type: 'clue', clue: 'Un bain chaud' });

  // -------------------------------------------------------------------------
  d.chapter('2 · Régler ensemble', [
    'Tous les autres tournent la même aiguille, en direct : la glisser, ou les flèches ← →.',
    'Discutez, argumentez : l’aiguille est commune à tous.',
    'L’émetteur, lui, ne touche à rien et se tait.',
  ]);
  d.shot('L’indice s’allume sur l’afficheur : « Un bain chaud ». À vous de trouver la fréquence.', { mark: CLUE });
  d.act(2, { type: 'dial', pos: 60 });
  d.shot('Max tourne le premier : 60. Tout le monde voit l’aiguille bouger.', { mark: '.tourneur' });
  d.shot('À toi : glisse l’aiguille au doigt ou à la souris, ou utilise les flèches.', { point: DIAL });
  d.shot('Un bain chaud, c’est plus chaud que ça : +5 !', { same: true, click: '[data-d="5"]', ms: 2600 });
  d.act(0, { type: 'dial', pos: 65 });
  d.act(0, { type: 'dial', pos: 70 });
  d.shot('Tu pousses jusqu’à 70. Le poste sur la table suit.', { mark: [READ, '[data-a="radio"]'] });
  d.act(3, { type: 'dial', pos: 75 });
  d.shot('Zoé affine à 75. Pas un mot de Léa : l’émetteur ne commente jamais le réglage.', { mark: '.tourneur' });

  // -------------------------------------------------------------------------
  d.chapter('3 · Verrouiller et révéler', [
    'Quand vous êtes d’accord, n’importe quel régleur verrouille l’aiguille.',
    'La cible est alors révélée, avec ses zones de points autour.',
  ]);
  d.shot('Tout le monde est d’accord sur 75 ? On verrouille.', { point: LOCK });
  d.shot('Clac ! L’aiguille ne bouge plus.', { same: true, click: LOCK, ms: 2400 });
  d.act(0, { type: 'lock' });
  d.shot('Les secteurs s’ouvrent autour de la cible : 78. L’aiguille est à 75, à 3 d’écart.', { mark: [DIAL, READ], ms: 4600 });
  d.shot('En plein dans la zone centrale : 4 points !', { mark: '.points' });
  d.shot('Le score commun grimpe. Il faudra atteindre l’objectif avant la dernière manche.', { mark: '.commun' });

  // -------------------------------------------------------------------------
  d.chapter('Les points', [
    'Écart de 3 ou moins : 4 points. Jusqu’à 8 : 3 points. Jusqu’à 13 : 2 points.',
    'Au-delà de 13 d’écart : friture sur la ligne, 0 point.',
    'À chaque manche, l’émetteur change et un nouveau spectre est tiré.',
  ]);
  d.shot('La manche est finie : n’importe qui passe à la suivante.', { click: '[data-next]', ms: 2800 });
  d.act(0, { type: 'next' });
  tune(d.s, 'MINUSCULE', 22);
  d.act(2, { type: 'clue', clue: 'Un chat' });
  d.shot('Manche 2 : c’est Max qui émet, de minuscule à gigantesque. Son indice : « Un chat ».', { mark: [tag(2), CLUE, ENDS] });
  d.act(1, { type: 'dial', pos: 45 });
  d.act(0, { type: 'dial', pos: 41 });
  d.act(3, { type: 'lock' });
  d.shot('Cible 22, aiguille 41 : 19 d’écart. Au-delà de 13, c’est la friture : 0 point.', { mark: [READ, '.points'], ms: 4600 });
  d.shot('Le journal d’antenne garde chaque manche : indice, cible, aiguille et points.', { click: JOURNAL });

  // -------------------------------------------------------------------------
  // Partie en équipes : toi et Max (Ondes courtes) contre Léa et Zoé (Ondes longues)
  d.start({ players: 4, options: { mode: 1 }, seed: 6 });
  d.s.activeTeam = 0;
  d.s.emitter = 'p2';
  d.s.next = [0, 0];
  tune(d.s, 'SILENCIEUX', 70);

  d.chapter('Le mode équipes', [
    'Dès 4 joueurs : Ondes courtes contre Ondes longues.',
    'Les équipes jouent en alternance : un émetteur de l’équipe active, ses coéquipiers règlent.',
    'Après le verrouillage, l’équipe adverse parie : cible à gauche ou à droite ?',
  ]);
  d.shot('En équipes, deux stations s’affrontent : Ondes courtes contre Ondes longues.', { mark: '.stations' });
  d.shot('Tu es chez Ondes courtes avec Max. Votre station est à l’antenne : Max émet.', { mark: [station(0), tag(2)] });
  d.act(2, { type: 'clue', clue: 'Une cantine' });
  d.shot('« Une cantine », de silencieux à assourdissant. Toi seul règles pour ton équipe.', { point: DIAL });
  d.act(0, { type: 'dial', pos: 62 });
  d.shot('Plutôt bruyant, une cantine : tu verrouilles à 62.', { click: LOCK, ms: 3000 });
  d.act(0, { type: 'lock' });
  d.shot('Verrouillé ! Mais avant la révélation, l’équipe adverse doit parier.', { mark: '.statut' });
  d.act(1, { type: 'bet', side: 'right' });
  d.shot('Cible 70 : 3 points pour ton équipe. Léa avait parié à droite : +1 pour Ondes longues.', { mark: ['.points', '.pari'], ms: 5200 });
  d.shot('Les scores avancent : la première équipe à 10 points gagne.', { mark: [station(0), station(1)] });

  // -------------------------------------------------------------------------
  d.chapter('Le pari gauche / droite', [
    'Quand l’autre équipe a verrouillé, la tienne parie : la cible est-elle à gauche ou à droite de l’aiguille ?',
    'Bon pari : +1 point pour ton équipe.',
    'Si l’aiguille tombe dans la zone à 4 points, il n’y a pas de pari.',
  ]);
  d.act(0, { type: 'next' });
  tune(d.s, 'TIMIDE', 30);
  d.act(1, { type: 'clue', clue: 'Un bibliothécaire' });
  d.act(3, { type: 'dial', pos: 40 });
  d.act(3, { type: 'lock' });
  d.shot('À Ondes longues de jouer : Léa émet « Un bibliothécaire », Zoé verrouille sur 40.', { mark: [CLUE, READ] });
  d.shot('À ton équipe de parier : la cible est-elle plus à gauche, ou plus à droite ?', { mark: '.paris' });
  d.shot('Un bibliothécaire, c’est plutôt timide… Tu paries à gauche.', { same: true, click: '[data-side="left"]', ms: 3000 });
  d.act(0, { type: 'bet', side: 'left' });
  d.shot('Cible 30 : bien vu ! +1 pour ton équipe. Ondes longues marque 2 points (10 d’écart).', { mark: '.pari', ms: 5200 });
  d.shot('Au journal, la colonne Pari garde la trace des paris gagnés (+1) et perdus (0).', { click: JOURNAL });

  // -------------------------------------------------------------------------
  // Fin d'une partie coop : dernière manche
  d.start({ players: 4, options: { mode: 0, rounds: 6 }, seed: 8 });
  d.s.round = 6;
  d.s.score = 11;
  d.s.history = [
    { round: 1, left: 'GLACÉ', right: 'BRÛLANT', clue: 'Un bain chaud', emitter: 'p1', team: null, target: 78, dial: 76, pts: 4, bet: null, betOk: null },
    { round: 2, left: 'LENT', right: 'RAPIDE', clue: 'Un vélo', emitter: 'p2', team: null, target: 40, dial: 46, pts: 3, bet: null, betOk: null },
    { round: 3, left: 'MINUSCULE', right: 'GIGANTESQUE', clue: 'Un chat', emitter: 'p3', team: null, target: 22, dial: 41, pts: 0, bet: null, betOk: null },
    { round: 4, left: 'MOCHE', right: 'MAGNIFIQUE', clue: 'Un coucher de soleil', emitter: 'p0', team: null, target: 90, dial: 80, pts: 2, bet: null, betOk: null },
    { round: 5, left: 'SALÉ', right: 'SUCRÉ', clue: 'Une crêpe', emitter: 'p1', team: null, target: 70, dial: 58, pts: 2, bet: null, betOk: null },
  ];
  d.s.emitter = 'p2';
  d.s.next = 3;
  tune(d.s, 'CALME', 88);

  d.chapter('La fin de la partie', [
    'Coop : après la dernière manche, il faut 60 % du score maximum pour gagner ensemble.',
    'Équipes : la première à 10 points gagne. Égalité à 10 ou plus : on joue une manche de plus.',
  ]);
  d.shot('Dernière manche ! 11 points sur 20 possibles. Il en faut 15 pour gagner.', { mark: '.commun' });
  d.act(2, { type: 'clue', clue: 'Une cour de récré' });
  d.act(1, { type: 'dial', pos: 80 });
  d.act(0, { type: 'dial', pos: 85 });
  d.shot('« Une cour de récré », de calme à chaotique : très chaotique ! Tu verrouilles à 85.', { click: LOCK, ms: 4400 });
  d.act(0, { type: 'lock' });
  d.shot('Cible 88 : 4 points ! 15 sur 24, le cap des 60 % est atteint : victoire collective !', { fx: 'confetti', ms: 5400 });
  d.shot('Le journal d’antenne raconte toute la soirée. Fin des émissions… à la prochaine !', { mark: '.fin .journal-antenne', fx: 'confetti' });
};
