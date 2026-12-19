// Règles en vidéo du 8 américain : une vraie partie, donnes choisies pour montrer chaque règle.

const SUITS = ['S', 'H', 'D', 'C'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const suitOf = (c) => c.slice(-2, -1);
const rankOf = (c) => c.slice(0, -2);
const sorted = (h) => [...h].sort((a, b) => SUITS.indexOf(suitOf(a)) - SUITS.indexOf(suitOf(b)) || RANKS.indexOf(rankOf(a)) - RANKS.indexOf(rankOf(b)));

// Pose une situation choisie : mains (hands[i] = cartes du joueur i), carte du dessus, joueur qui a la main.
// next = les prochaines cartes du talon, dans l'ordre où elles seront piochées.
function setup(s, hands, top, { turn = 0, next = [] } = {}) {
  const used = new Set([top, ...hands.flat(), ...next]);
  const rest = [];
  for (const su of SUITS) for (const r of RANKS) if (!used.has(r + su + '0')) rest.push(r + su + '0');
  s.players.forEach((p, i) => { p.hand = sorted(hands[i]); p.announced = false; });
  s.deck = [...rest, ...[...next].reverse()]; // on pioche par la fin
  s.discard = [top];
  s.suit = suitOf(top);
  s.dir = 1;
  s.turn = turn;
  s.penalty = 0;
  s.drawn = null;
  s.phase = 'play';
  s.results = null;
}

const play = (card, suit) => (suit ? { type: 'play', card, suit } : { type: 'play', card });
const hand = (card) => `.hand [data-card="${card}"]`;
const seat = (pid) => `.etiquette-joueur[data-pid="${pid}"]`;
const bill = (pid) => `.addition tr[data-pid="${pid}"]`;
const PILE = '[data-a="defausse"]';

module.exports = (d) => {
  // -------------------------------------------------------------------------
  d.start({ players: 4, options: { hand: 7, limit: 100 } });
  setup(d.s, [
    ['7S0', 'KS0', '2H0', '9H0', 'JH0', '4D0', '6D0'],
    ['3H0', '5S0', '4C0', 'QH0', '7D0', 'AS0', '10D0'],
    ['3S0', '5C0', 'KC0', '6H0', '8H0', 'JD0', '9S0'],
    ['10S0', 'QC0', '9C0', '2D0', '5D0', 'AH0', '7C0'],
  ], '9D0', { next: ['10C0', 'QD0'] });

  d.chapter('Le but du jeu', [
    'Débarrasse-toi de toutes tes cartes avant les autres.',
    'Quand un joueur vide sa main, la manche s’arrête : les cartes qui te restent se paient en points.',
    'La partie s’arrête quand un joueur atteint la limite de points. Le plus petit score gagne.',
  ]);
  d.shot('8 américain : un jeu de défausse avec 52 cartes, de 2 à 8 joueurs.', { ms: 3400 });
  d.shot('Voici ta main : 7 cartes. Le but : t’en débarrasser avant tout le monde.', { mark: '.hand' });
  d.shot('Au centre : le talon où l’on pioche, et la défausse. On joue toujours sur la carte du dessus.', { mark: ['[data-a="talon"]', PILE] });
  d.shot('L’enseigne rappelle la couleur demandée. Les flèches sur le tapis donnent le sens du jeu.', { mark: ['[data-a="enseigne"]', '[data-a="sens"]'] });
  d.shot('Autour de la table : le nombre de cartes de chacun, et ses points de pénalité.', { mark: [seat('p1'), seat('p2'), seat('p3')] });

  // -------------------------------------------------------------------------
  d.chapter('1 · Poser une carte', [
    'À ton tour, pose une carte de la même couleur ou de la même valeur que celle du dessus.',
    'La carte posée fixe la nouvelle couleur demandée.',
    'Puis c’est au joueur suivant, dans le sens des flèches.',
  ]);
  d.shot('Sur la table : le 9 de carreau. Tu peux poser un carreau… ou un autre 9.', { mark: PILE });
  d.shot('Tes cartes jouables restent claires : deux carreaux (même couleur) et le 9 de cœur (même valeur).', { mark: [hand('4D0'), hand('6D0'), hand('9H0')] });
  d.shot('Tu poses le 9 de cœur sur le 9 de carreau : même valeur.', { same: true, click: hand('9H0') });
  d.act(0, play('9H0'));
  d.shot('La couleur demandée devient cœur. La main passe à Léa.', { mark: ['.demande', seat('p1')] });
  d.act(1, play('3H0'));
  d.act(2, play('3S0'));
  d.act(3, play('10S0'));
  d.shot('Léa suit à cœur avec un 3, Max pose un autre 3, Zoé un pique. À toi : tu te défais du roi de pique.', { click: hand('KS0'), ms: 5200 });
  d.act(0, play('KS0'));

  // -------------------------------------------------------------------------
  d.chapter('2 · Sinon, piocher', [
    'Aucune carte ne passe ? Pioche une carte au talon (tu peux aussi piocher par choix).',
    'Si la carte piochée passe, tu peux la poser aussitôt. Sinon, tu passes ton tour.',
    'Talon vide ? On remélange la défausse, sauf la carte du dessus.',
  ]);
  d.act(1, play('5S0'));
  d.act(2, play('5C0'));
  d.act(3, play('QC0'));
  d.shot('Zoé a posé la dame de trèfle. Tu n’as ni trèfle ni dame : aucune de tes cartes ne passe.', { mark: PILE });
  d.shot('Alors tu pioches, avec le bouton « Piocher ».', { same: true, click: '[data-draw]' });
  d.act(0, { type: 'draw' });
  d.shot('Tu tires le 10 de trèfle. Il passe : tu peux le poser tout de suite.', { click: hand('10C0'), ms: 4600 });
  d.act(0, play('10C0'));
  d.act(1, play('4C0'));
  d.act(2, play('KC0'));
  d.act(3, play('9C0'));
  d.shot('Un tour plus tard, encore du trèfle. Tu es bloqué : tu pioches à nouveau.', { click: '[data-draw]' });
  d.act(0, { type: 'draw' });
  d.shot('Cette fois, la dame de carreau ne passe pas. Il ne te reste qu’à passer ton tour.', { mark: hand('QD0'), click: '[data-pass]', ms: 5000 });
  d.act(0, { type: 'pass' });

  // -------------------------------------------------------------------------
  d.chapter('Le 8 : le joker', [
    'Le 8 se pose sur n’importe quelle carte, sauf sous la menace d’un 2.',
    'Celui qui le pose choisit la nouvelle couleur demandée.',
    'Mais un 8 resté en main à la fin de la manche coûte 50 points.',
  ]);
  setup(d.s, [
    ['8D0', '3H0', '6H0', 'QH0', '5S0'],
    ['9H0', '2S0', '7D0', '4S0', 'JC0'],
    ['4H0', '10D0', '6S0', 'AD0'],
    ['7H0', '3D0', '9S0', 'QS0', '5D0', '2C0'],
  ], 'KC0');
  d.shot('Roi de trèfle sur la table, et tu n’as ni trèfle ni roi… mais tu as un 8.', { mark: hand('8D0') });
  d.shot('Le 8 est un joker : il change la couleur. Clique dessus…', { same: true, click: hand('8D0') });
  d.shot('… puis choisis la couleur qui t’arrange. Cœur : tu en as trois.', { same: true, click: '[data-pick="H"]', ms: 4600 });
  d.act(0, play('8D0', 'H'));
  d.shot('Le 8 est posé, et l’enseigne demande du cœur. Léa doit poser un cœur (ou un autre 8).', { mark: ['[data-a="enseigne"]', '.demande'] });
  d.act(1, play('9H0'));
  d.act(2, play('4H0'));
  d.act(3, play('7H0'));
  d.shot('Tout le monde suit à cœur… et toi, tu écoules tranquillement les tiens.', { click: hand('QH0') });
  d.act(0, play('QH0'));

  // -------------------------------------------------------------------------
  d.chapter('Le 2 : +2', [
    'Après un 2, le joueur suivant pioche 2 cartes et passe son tour…',
    '… sauf s’il pose lui aussi un 2 : la pénalité se cumule (+4, +6, +8) et vise le suivant.',
    'Sous la menace, seul un 2 passe : même le 8 est refusé.',
  ]);
  setup(d.s, [
    ['2D0', '8C0', '6S0', '9S0'],
    ['7H0', 'KD0', '3S0', '10C0'],
    ['2H0', '4D0', 'JS0'],
    ['2S0', 'QD0', '6C0', '9H0'],
  ], '5H0', { turn: 2 });
  d.act(2, play('2H0'));
  d.shot('Max pose un 2 : « +2 » s’allume sur l’enseigne. Zoé est menacée.', { mark: ['[data-a="enseigne"]', '.penalite'] });
  d.act(3, play('2S0'));
  d.shot('Zoé répond par un autre 2 : elle échappe à la pioche… et la pénalité, passée à +4, te vise.', { mark: ['[data-a="enseigne"]', '.penalite'] });
  d.shot('À toi. Sous la menace, seul un 2 passe : même ton 8 reste grisé. Sinon, c’est « Piocher 4 ».', { mark: [hand('2D0'), '[data-draw]'], ms: 5600 });
  d.shot('Tu as un 2 : tu le poses, et la pénalité grimpe à +6.', { same: true, click: hand('2D0') });
  d.act(0, play('2D0'));
  d.shot('Léa n’a pas de 2. Elle n’a plus le choix…', { mark: [seat('p1'), '.penalite'], ms: 3200 });
  d.act(1, { type: 'draw' });
  d.shot('… elle pioche 6 cartes et passe son tour. La pénalité s’éteint, le jeu reprend.', { mark: seat('p1') });

  // -------------------------------------------------------------------------
  d.chapter('Valet et as', [
    'Valet : le joueur suivant passe son tour.',
    'As : le sens du jeu s’inverse.',
    'À deux joueurs, l’as fait passer l’adversaire : tu rejoues.',
  ]);
  setup(d.s, [
    ['JS0', 'AC0', '4C0', '9D0'],
    ['5H0', '8S0', '10D0'],
    ['6S0', '3H0', 'KD0'],
    ['6C0', '2H0', 'QS0', '7D0'],
  ], '7S0');
  d.shot('Deux autres cartes spéciales : le valet et son sens interdit, l’as et ses flèches.', { mark: [hand('JS0'), hand('AC0')] });
  d.shot('Tu poses le valet de pique…', { same: true, click: hand('JS0'), ms: 2600 });
  d.act(0, play('JS0'));
  d.shot('… et Léa passe son tour : c’est directement à Max de jouer.', { mark: seat('p2') });
  d.act(2, play('6S0'));
  d.act(3, play('6C0'));
  d.shot('À toi. Ton as de trèfle va retourner le sens du jeu.', { mark: '[data-a="sens"]', click: hand('AC0') });
  d.act(0, play('AC0'));
  d.shot('Les flèches s’inversent : on tourne dans l’autre sens. C’est Zoé qui rejoue, pas Léa.', { mark: ['[data-a="sens"]', seat('p3')] });

  // -------------------------------------------------------------------------
  d.chapter('3 · « Carte ! »', [
    'Quand il ne te reste qu’une carte, annonce « Carte ! ».',
    'Tu peux l’annoncer juste avant de poser ton avant-dernière carte.',
    'Si tu oublies, n’importe quel adversaire peut te dénoncer : tu pioches 2 cartes.',
  ]);
  setup(d.s, [
    ['6H0', '9D0'],
    ['6D0', '8S0', '5C0'],
    ['7D0', 'KS0'],
    ['3D0', 'QH0', '3C0'],
  ], '4H0', { next: ['AD0', '4S0'] });
  d.shot('Plus que deux cartes ! Avant de poser l’avant-dernière, annonce « Carte ! ».', { mark: '[data-announce]' });
  d.shot('Clique sur le bouton « Carte ! »…', { same: true, click: '[data-announce]', ms: 2600 });
  d.act(0, { type: 'announce' });
  d.shot('… puis pose ton 6 de cœur.', { click: hand('6H0'), ms: 2600 });
  d.act(0, play('6H0'));
  d.shot('Ton annonce reste affichée : personne ne peut te dénoncer.', { mark: '.moi .crie' });
  d.act(1, play('6D0'));
  d.act(2, play('7D0'));
  d.shot('Max pose son avant-dernière carte… sans rien dire. Un bouton apparaît : dénonce-le !', { click: '[data-denounce="p2"]', ms: 5200 });
  d.act(0, { type: 'denounce', target: 'p2' });
  d.shot('Pris sur le fait : Max pioche 2 cartes.', { mark: seat('p2') });

  // -------------------------------------------------------------------------
  d.chapter('La fin de la partie', [
    'La manche s’arrête dès qu’un joueur pose sa dernière carte.',
    'Les cartes restées en main se paient : 8 = 50, as, 2 et valet = 20, dame et roi = 10, les autres leur valeur.',
    'Les points se cumulent de manche en manche.',
    'Dès qu’un joueur atteint la limite (100 par défaut), la partie s’arrête : le plus petit score gagne.',
  ]);
  d.act(3, play('3D0'));
  d.shot('Zoé pose un carreau. Ta dernière carte en est un : elle passe !', { click: hand('9D0') });
  d.act(0, play('9D0'));
  d.shot('Main vide : la manche est pour toi. On fait l’addition.', { mark: '.addition' });
  d.shot('Chacun paie les cartes qui lui restent. Léa gardait un 8 : 50 points d’un coup !', { same: true, mark: bill('p1') });
  d.shot('As, 2 et valet : 20 points. Dame et roi : 10. Les autres cartes : leur valeur.', { same: true, mark: [bill('p2'), bill('p3')] });
  d.shot('On enchaîne : nouvelle donne, et les points se cumulent.', { same: true, click: '[data-next]', ms: 3000 });
  d.act(0, { type: 'next' });
  // quelques manches plus tard : Léa frôle la limite
  d.s.manche = 6;
  [12, 88, 61, 47].forEach((pts, i) => { d.s.players[i].score = pts; });
  setup(d.s, [['5C0'], ['8H0', 'KD0', '3S0'], ['4H0', '9S0'], ['QC0', '2D0', '7S0']], '9C0');
  d.s.players[0].announced = true;
  d.shot('Plusieurs manches plus tard… Léa est à 88 points, toi à 12. Tu poses ta dernière carte.', { click: hand('5C0'), ms: 5200 });
  d.act(0, play('5C0'));
  d.shot('Léa dépasse les 100 points : la partie s’arrête. Le plus petit score gagne… c’est toi !', { fx: 'confetti', ms: 5600 });
};
