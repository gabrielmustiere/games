// Règles en vidéo de Piment : une vraie partie à 4 joueurs, mains choisies pour montrer chaque règle.

const ORDER = { S: 0, H: 1, D: 2, C: 3, P: 4 };
const sortHand = (h) => [...h].sort((a, b) => ORDER[a[0]] - ORDER[b[0]] || Number(a.slice(1)) - Number(b.slice(1)));
const hand = (card) => `.hand [data-card="${card}"]`;
const tag = (i) => `.etiquette-joueur[data-pid="p${i}"]`;
const WIN = '[data-a="gagnant"]';

// Donne choisie, en début de manche (phase d'écart)
function deal(s, hands, dealer) {
  s.dealer = dealer;
  s.players.forEach((p, i) => {
    p.hand = sortHand(hands[i]);
    p.given = null;
    p.received = [];
    p.points = 0;
    p.devil = false;
  });
}

// Fin de manche préparée à la main : mains, points de la manche, totaux, Piment du diable
function rig(s, { hands, points, scores, devil, devilBy = null, turn, manche = 1, dealer = 0, tricks = 0 }) {
  s.manche = manche;
  s.dealer = dealer;
  s.phase = 'play';
  s.suit = devil[0];
  s.devil = devil;
  s.players.forEach((p, i) => {
    p.hand = sortHand(hands[i]);
    p.points = points[i];
    p.score = scores[i];
    p.given = null;
    p.received = [];
    p.devil = devilBy === i;
  });
  s.turn = `p${turn}`;
  s.trick = [];
  s.trickDone = false;
  s.trickWinner = null;
  s.tricks = tricks;
  s.results = null;
  s.winners = null;
}

module.exports = (d) => {
  // -------------------------------------------------------------------------
  d.start({ players: 4, seed: 5 });
  deal(d.s, [
    ['S2', 'S6', 'S10', 'H3', 'H5', 'H9', 'D6', 'C2', 'C7', 'P5', 'P9', 'P11', 'P14', 'P17', 'P19'],
    ['S1', 'S4', 'S9', 'H1', 'H8', 'D1', 'D2', 'D7', 'C1', 'C5', 'C9', 'P1', 'P4', 'P8', 'P13'],
    ['S3', 'S5', 'S7', 'H2', 'H6', 'H10', 'D3', 'D8', 'C3', 'C6', 'P3', 'P6', 'P10', 'P15', 'P18'],
    ['S8', 'H4', 'H7', 'D4', 'D5', 'D9', 'D10', 'C4', 'C8', 'C10', 'P2', 'P7', 'P12', 'P16', 'P20'],
  ], 0);

  d.chapter('Le but du jeu', [
    'Un jeu de plis de 3 à 8 joueurs, en plusieurs manches.',
    'Les piments ramassés dans les plis coûtent des points.',
    'Le plus petit total à la fin de la partie gagne.',
  ]);
  d.shot('Piment : un jeu de plis où il faut éviter de ramasser des piments. Le plus petit total gagne.', { ms: 4200 });
  d.shot('Les points de la manche et le total de chacun restent toujours affichés.', { mark: [tag(1), '.moi'] });

  // -------------------------------------------------------------------------
  d.chapter('Les cartes', [
    '60 cartes : pique, cœur, carreau et trèfle de 1 à 10, et 20 piments de 1 à 20.',
    'Les piments sont une couleur comme les autres : il n’y a pas d’atout.',
    'Tout le paquet est distribué. À 7 ou 8 joueurs, on retire les quatre 1.',
  ]);
  d.shot('Quatre couleurs classiques de 1 à 10 : pique, cœur, carreau et trèfle. Elles ne coûtent rien.', { mark: '.hand [data-suit="H"]' });
  d.shot('Et 20 piments, de 1 à 20 : une cinquième couleur. Chaque piment coûte sa valeur.', { mark: '.hand [data-suit="P"]' });
  d.shot('Les flammes en bas de la carte disent à quel point elle pique : une par tranche de 5.', { mark: hand('P19') });

  // -------------------------------------------------------------------------
  d.chapter('1 · L’écart', [
    'Chacun donne des cartes à son voisin de gauche : 5 à 3 ou 4 joueurs, 4 à 5 joueurs, 3 de 6 à 8.',
    'On donne face cachée, avant de voir ce qu’on reçoit. C’est définitif.',
    'L’échange a lieu quand tout le monde a donné.',
  ]);
  d.shot('Début de manche : choisis 5 cartes à donner à Léa, ta voisine de gauche.', { mark: '.statut' });
  d.shot('Tu te débarrasses de tes plus gros piments : le 19…', { same: true, click: hand('P19'), ms: 2000 });
  d.shot('…puis le 17…', { same: true, click: hand('P17'), ms: 1200 });
  d.shot('…puis le 14…', { same: true, click: hand('P14'), ms: 1200 });
  d.shot('…puis le 11…', { same: true, click: hand('P11'), ms: 1200 });
  d.shot('…et enfin le 9.', { same: true, click: hand('P9'), ms: 1400 });
  d.shot('5 cartes choisies : tu les donnes.', { same: true, click: '[data-give]' });
  d.act(0, { type: 'pass', cards: ['P19', 'P17', 'P14', 'P11', 'P9'] });
  d.shot('Tes cartes sont parties. Tant que les autres n’ont pas donné, tu ne vois rien de ce que tu reçois.', { mark: ['.donnees', '[data-a="ecart-p0"]'] });
  d.act(1, { type: 'pass', cards: ['P13', 'P8', 'D7', 'C9', 'S9'] });
  d.act(2, { type: 'pass', cards: ['P18', 'P15', 'H10', 'S7', 'C6'] });
  d.act(3, { type: 'pass', cards: ['H7', 'P20', 'D10', 'C10', 'S8'] });
  d.shot('Tout le monde a donné : échange ! Les cartes reçues de Zoé sont encadrées jusqu’au premier pli.', { mark: '.hand [data-recue]', toast: 'Échange : tu reçois 5 cartes de Zoé' });
  d.shot('Aïe : Zoé t’a refilé son piment 20… et un 7 de cœur. Retiens-le.', { mark: [hand('P20'), hand('H7')] });

  // -------------------------------------------------------------------------
  d.chapter('2 · Le Piment du diable', [
    'Après l’écart, le donneur lance le dé : il désigne une des 4 couleurs.',
    'Le 7 de cette couleur devient le Piment du diable : il vaut 40 points pour la manche.',
    'On ne le sait qu’après l’écart : impossible de le prévoir en donnant ses cartes.',
  ]);
  d.shot('Tu es le donneur de cette manche : c’est à toi de lancer le dé.', { click: '[data-roll]' });
  d.act(0, { type: 'roll' });
  d.s.suit = 'H';
  d.s.devil = 'H7';
  d.shot('Le dé tombe sur cœur : le 7 de cœur devient le Piment du diable. Il vaut 40 points !', { mark: ['.sept', '[data-a="de"]'], toast: 'Piment du diable : le 7 de cœur !' });
  d.shot('Et c’est toi qui l’as ! À toi de le refiler à un autre dans un pli.', { mark: '.hand [data-diable]' });

  // -------------------------------------------------------------------------
  d.chapter('3 · Les plis', [
    'Le donneur entame le premier pli. Chacun joue une carte, vers la gauche.',
    'Fournis la couleur demandée si tu peux. Sinon, joue ce que tu veux : c’est le moment de te défausser.',
    'La plus forte carte de la couleur demandée remporte le pli. Le gagnant entame le suivant.',
    'Les piments se jouent comme les autres couleurs : un piment n’est pas un atout.',
  ]);
  rig(d.s, {
    hands: [['S2', 'H7', 'P5'], ['S4', 'D2', 'P19'], ['S5', 'D8', 'P3'], ['S7', 'D4', 'P12']],
    points: [14, 41, 28, 88],
    scores: [0, 0, 0, 0],
    devil: 'H7',
    turn: 0,
    tricks: 12,
  });
  d.shot('Quelques plis plus tard, il te reste 3 cartes. À toi d’entamer : tu joues ton 2 de pique.', { click: hand('S2') });
  d.act(0, { type: 'play', card: 'S2' });
  d.act(1, { type: 'play', card: 'S4' });
  d.act(2, { type: 'play', card: 'S5' });
  d.act(3, { type: 'play', card: 'S7' });
  d.shot('Léa, Max et Zoé ont du pique : il faut fournir. Le 7 de Zoé est le plus fort, elle ramasse.', { mark: WIN });
  d.act(3, { type: 'play', card: 'D4' });
  d.shot('Zoé entame carreau. Tu n’as pas de carreau : tu te défausses… du Piment du diable !', { click: hand('H7') });
  d.act(0, { type: 'play', card: 'H7' });
  d.act(1, { type: 'play', card: 'D2' });
  d.act(2, { type: 'play', card: 'D8' });
  d.shot('Le 8 de Max est le plus fort carreau : il ramasse le pli… et les 40 points du diable.', { mark: [WIN, tag(2)], toast: 'Max ramasse le Piment du diable : +40 !' });
  d.act(2, { type: 'play', card: 'P3' });
  d.act(3, { type: 'play', card: 'P12' });
  d.shot('Max entame un piment, Zoé fournit. Tu dois fournir du piment aussi : il ne te reste que le 5.', { click: hand('P5') });
  d.act(0, { type: 'play', card: 'P5' });
  d.act(1, { type: 'play', card: 'P19' });
  d.shot('Le 19 de Léa est le plus fort : elle ramasse 3 + 12 + 5 + 19 = 39 points.', { mark: tag(1) });

  // -------------------------------------------------------------------------
  d.chapter('4 · Le décompte', [
    'Quand toutes les cartes sont jouées, chacun compte ses piments.',
    'Chaque piment coûte sa valeur, le Piment du diable 40, tout le reste 0.',
    'Une manche distribue toujours 250 points. Le rôle de donneur passe à gauche.',
  ]);
  d.shot('Fin de la manche : le tableau donne les points de la manche et le total de chacun.', { mark: '.resultats .results' });
  d.shot('Le petit piment marque celui qui a ramassé le Piment du diable : Max, avec ses 40 points.', { mark: '.resultats .diable' });
  d.shot('Tu n’as que 14 points : tu es en tête, car le plus petit total gagne.', { mark: '.resultats .tete-de-course' });
  d.shot('Manche suivante : Léa devient donneuse, et tout recommence par l’écart.', { same: true, click: '[data-next]' });
  d.act(0, { type: 'next' });
  d.shot('Nouvelle donne, nouvel écart et nouveau Piment du diable à chaque manche.', { mark: `${tag(1)} .donneur`, toast: 'Manche 2 : Léa donne' });

  // -------------------------------------------------------------------------
  d.chapter('La fin de la partie', [
    'Fin par manches : autant de manches que de joueurs, pour que chacun donne une fois.',
    'Fin par points : la partie s’arrête à la fin de la manche où un joueur atteint la limite.',
    'Le plus petit total gagne. En cas d’égalité, les ex æquo gagnent ensemble.',
    'Un joueur hors ligne ne bloque rien : les autres peuvent le faire jouer.',
  ]);
  rig(d.s, {
    hands: [['S1'], ['S5'], ['P20'], ['S2']],
    points: [20, 60, 70, 80],
    scores: [120, 230, 170, 230],
    devil: 'C7',
    devilBy: 2,
    turn: 0,
    manche: 4,
    dealer: 3,
    tricks: 14,
  });
  d.shot('Dernière manche (4 sur 4 à 4 joueurs), dernier pli. Tu entames ton 1 de pique.', { click: hand('S1') });
  d.act(0, { type: 'play', card: 'S1' });
  d.act(1, { type: 'play', card: 'S5' });
  d.act(2, { type: 'play', card: 'P20' });
  d.offline(3);
  d.shot('Zoé est hors ligne : n’importe qui peut la faire jouer. Elle joue alors prudemment.', { click: '[data-auto="p3"]' });
  d.act(0, { type: 'auto', target: 'p3' });
  d.shot('Max n’avait plus de pique et s’est défaussé du piment 20. Le 5 de Léa ramasse le pli.', { mark: WIN });
  d.shot('C’était la dernière manche : tu finis avec le plus petit total et tu gagnes la partie !', { fx: 'confetti', ms: 5600 });
};
