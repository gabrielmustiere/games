// Règles en vidéo du 8 AMÉRICAIN : une vraie partie, donnes choisies pour montrer chaque règle.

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
const TABLE = ['.h8-felt', '.h8-hand'];

module.exports = (d) => {
  // -------------------------------------------------------------------------
  d.start({ players: 4, options: { hand: 7, limit: 100 } });
  setup(d.s, [
    ['7S0', 'KS0', '2H0', '9H0', 'JH0', '4D0', '6D0'],
    ['3H0', '5S0', '4C0', 'QH0', '7D0', 'AS0', '10D0'],
    ['3S0', '5C0', 'KC0', '6H0', '8H0', 'JD0', '9S0'],
    ['10S0', 'QC0', '9C0', '2D0', '5D0', 'AH0', '7C0'],
  ], '9D0', { next: ['10C0', 'QD0'] });

  d.chapter('LE BUT DU JEU', [
    'DÉBARRASSE-TOI DE TOUTES TES CARTES AVANT LES AUTRES.',
    'QUAND UN JOUEUR VIDE SA MAIN, LA MANCHE S’ARRÊTE : LES CARTES QUI TE RESTENT SE PAIENT EN POINTS.',
    'LA PARTIE S’ARRÊTE QUAND UN JOUEUR ATTEINT LA LIMITE DE POINTS. LE PLUS PETIT SCORE GAGNE.',
  ]);
  d.shot('8 AMÉRICAIN : UN JEU DE DÉFAUSSE AVEC 52 CARTES, DE 2 À 8 JOUEURS.', { ms: 3400 });
  d.shot('VOICI TA MAIN : 7 CARTES. LE BUT : T’EN DÉBARRASSER AVANT TOUT LE MONDE.', { focus: '.h8-hand' });
  d.shot('AU CENTRE : LE TALON OÙ L’ON PIOCHE, ET LA DÉFAUSSE. ON JOUE TOUJOURS SUR LA CARTE DU DESSUS.', { focus: '.h8-felt', mark: ['.h8-pile', '.h8-discard .h8c'] });
  d.shot('L’ENSEIGNE RAPPELLE LA COULEUR DEMANDÉE. LA FLÈCHE DE NÉON INDIQUE LE SENS DU JEU.', { focus: '.h8-felt', mark: ['.h8-suit', '.h8-dir'] });
  d.shot('AUTOUR DE LA TABLE : LE NOMBRE DE CARTES DE CHACUN, ET SES POINTS DE PÉNALITÉ.', { focus: '.h8-seats' });

  // -------------------------------------------------------------------------
  d.chapter('1 · POSER UNE CARTE', [
    'À TON TOUR, POSE UNE CARTE DE LA MÊME COULEUR OU DE LA MÊME VALEUR QUE CELLE DU DESSUS.',
    'LA CARTE POSÉE FIXE LA NOUVELLE COULEUR DEMANDÉE.',
    'PUIS C’EST AU JOUEUR SUIVANT, DANS LE SENS DE LA FLÈCHE.',
  ]);
  d.shot('SUR LA TABLE : LE 9 DE CARREAU. TU PEUX POSER UN CARREAU… OU UN AUTRE 9.', { focus: TABLE, mark: '.h8-discard .h8c' });
  d.shot('TES CARTES JOUABLES SE SOULÈVENT : DEUX CARREAUX (MÊME COULEUR) ET LE 9 DE CŒUR (MÊME VALEUR).', {
    focus: '.h8-hand', mark: ['.h8-hand [data-card="4D0"]', '.h8-hand [data-card="6D0"]', '.h8-hand [data-card="9H0"]'],
  });
  d.shot('TU POSES LE 9 DE CŒUR SUR LE 9 DE CARREAU : MÊME VALEUR.', { same: true, focus: TABLE, click: '.h8-hand [data-card="9H0"]' });
  d.act(0, play('9H0'));
  d.shot('LA COULEUR DEMANDÉE DEVIENT CŒUR. LA MAIN PASSE À LÉA.', { focus: ['.h8-seats', '.h8-felt'], mark: ['.h8-suit', '.h8-seat[data-pid="p1"]'] });
  d.act(1, play('3H0'));
  d.act(2, play('3S0'));
  d.act(3, play('10S0'));
  d.shot('LÉA SUIT À CŒUR AVEC UN 3, MAX POSE UN AUTRE 3, ZOÉ UN PIQUE. À TOI : TU TE DÉFAIS DU ROI DE PIQUE.', { focus: TABLE, click: '.h8-hand [data-card="KS0"]', ms: 5200 });
  d.act(0, play('KS0'));

  // -------------------------------------------------------------------------
  d.chapter('2 · SINON, PIOCHER', [
    'AUCUNE CARTE NE PASSE ? PIOCHE UNE CARTE AU TALON (TU PEUX AUSSI PIOCHER PAR CHOIX).',
    'SI LA CARTE PIOCHÉE PASSE, TU PEUX LA POSER AUSSITÔT. SINON, TU PASSES TON TOUR.',
    'TALON VIDE ? ON REMÉLANGE LA DÉFAUSSE, SAUF LA CARTE DU DESSUS.',
  ]);
  d.act(1, play('5S0'));
  d.act(2, play('5C0'));
  d.act(3, play('QC0'));
  d.shot('ZOÉ A POSÉ LA DAME DE TRÈFLE. TU N’AS NI TRÈFLE NI DAME : AUCUNE DE TES CARTES NE PASSE.', { focus: TABLE, mark: '.h8-discard .h8c' });
  d.shot('ALORS TU PIOCHES : CLIQUE SUR LE TALON (OU SUR LE BOUTON « PIOCHER »).', { same: true, focus: ['.h8-felt', '.actions-row'], click: '.h8-pile' });
  d.act(0, { type: 'draw' });
  d.shot('TU TIRES LE 10 DE TRÈFLE. IL PASSE : TU PEUX LE POSER TOUT DE SUITE.', { focus: ['.status', '.h8-hand'], click: '.h8-hand [data-card="10C0"]', ms: 4600 });
  d.act(0, play('10C0'));
  d.act(1, play('4C0'));
  d.act(2, play('KC0'));
  d.act(3, play('9C0'));
  d.shot('UN TOUR PLUS TARD, ENCORE DU TRÈFLE. TU ES BLOQUÉ : TU PIOCHES À NOUVEAU.', { focus: ['.h8-felt', '.actions-row'], click: '.actions-row [data-draw]' });
  d.act(0, { type: 'draw' });
  d.shot('CETTE FOIS, LA DAME DE CARREAU NE PASSE PAS. IL NE TE RESTE QU’À PASSER TON TOUR.', {
    focus: ['.status', '.actions-row', '.h8-hand'], mark: '.h8-hand [data-card="QD0"]', click: '[data-pass]', ms: 5000,
  });
  d.act(0, { type: 'pass' });

  // -------------------------------------------------------------------------
  d.chapter('LE 8 : LE JOKER', [
    'LE 8 SE POSE SUR N’IMPORTE QUELLE CARTE.',
    'CELUI QUI LE POSE CHOISIT LA NOUVELLE COULEUR DEMANDÉE.',
    'MAIS UN 8 RESTÉ EN MAIN À LA FIN DE LA MANCHE COÛTE 50 POINTS.',
  ]);
  setup(d.s, [
    ['8D0', '3H0', '6H0', 'QH0', '5S0'],
    ['9H0', '2S0', '7D0', '4S0', 'JC0'],
    ['4H0', '10D0', '6S0', 'AD0'],
    ['7H0', '3D0', '9S0', 'QS0', '5D0', '2C0'],
  ], 'KC0');
  d.shot('ROI DE TRÈFLE SUR LA TABLE, ET TU N’AS NI TRÈFLE NI ROI… MAIS TU AS UN 8.', { focus: TABLE, mark: '.h8-hand [data-card="8D0"]' });
  d.shot('LE 8 EST UN JOKER : IL SE POSE SUR TOUT. CLIQUE DESSUS…', { same: true, focus: TABLE, click: '.h8-hand [data-card="8D0"]' });
  d.shot('…PUIS CHOISIS LE JETON DE LA COULEUR QUI T’ARRANGE. CŒUR : TU EN AS TROIS.', { same: true, focus: ['.h8-picker', '.h8-hand'], click: '[data-pick="H"]', ms: 4600 });
  d.act(0, play('8D0', 'H'));
  d.shot('LE 8 EST POSÉ, ET L’ENSEIGNE DEMANDE DU CŒUR. LÉA DOIT POSER UN CŒUR (OU UN AUTRE 8).', {
    focus: '.h8-felt', mark: '.h8-suit', toast: 'TOI JOUE UN 8 : CŒUR !', fx: { burst: '.h8-suit', colors: ['#ff4f7b', '#ff9aa4', '#ffffff'], shape: 'star', count: 34 },
  });
  d.act(1, play('9H0'));
  d.act(2, play('4H0'));
  d.act(3, play('7H0'));
  d.shot('TOUT LE MONDE SUIT À CŒUR… ET TOI, TU ÉCOULES TRANQUILLEMENT LES TIENS.', { focus: TABLE, click: '.h8-hand [data-card="QH0"]' });
  d.act(0, play('QH0'));

  // -------------------------------------------------------------------------
  d.chapter('LE 2 : +2', [
    'APRÈS UN 2, LE JOUEUR SUIVANT PIOCHE 2 CARTES ET PASSE SON TOUR…',
    '…SAUF S’IL POSE LUI AUSSI UN 2 : LA PÉNALITÉ SE CUMULE (+4, +6, +8) ET VISE LE SUIVANT.',
    'SOUS LA MENACE, SEUL UN 2 PASSE : MÊME LE 8 EST REFUSÉ.',
  ]);
  setup(d.s, [
    ['2D0', '8C0', '6S0', '9S0'],
    ['7H0', 'KD0', '3S0', '10C0'],
    ['2H0', '4D0', 'JS0'],
    ['2S0', 'QD0', '6C0', '9H0'],
  ], '5H0', { turn: 2 });
  d.act(2, play('2H0'));
  d.shot('MAX POSE UN 2 : LE PANNEAU « +2 » S’ALLUME SUR LE TALON. ZOÉ EST MENACÉE.', { focus: '.h8-felt', mark: '.h8-penalty', fx: 'shake', toast: 'MAX POSE UN 2' });
  d.act(3, play('2S0'));
  d.shot('ZOÉ RÉPOND PAR UN AUTRE 2 : ELLE ÉCHAPPE À LA PIOCHE… ET LA PÉNALITÉ, PASSÉE À +4, TE VISE.', {
    focus: '.h8-felt', mark: '.h8-penalty', fx: { burst: '.h8-penalty', colors: ['#ff4f7b', '#ffd166', '#c8324a'], shape: 'spark' },
  });
  d.shot('À TOI. SOUS LA MENACE, SEUL UN 2 PASSE : MÊME TON 8 RESTE GRISÉ. SINON, C’EST « PIOCHER 4 ».', {
    focus: ['.status', '.actions-row', '.h8-hand'], mark: ['.h8-hand [data-card="2D0"]', '.actions-row [data-draw]'], ms: 5600,
  });
  d.shot('TU AS UN 2 : TU LE POSES, ET LA PÉNALITÉ GRIMPE À +6.', { same: true, focus: TABLE, click: '.h8-hand [data-card="2D0"]' });
  d.act(0, play('2D0'));
  d.shot('LÉA N’A PAS DE 2. ELLE N’A PLUS LE CHOIX…', { focus: ['.h8-seats', '.h8-felt'], mark: ['.h8-seat[data-pid="p1"]', '.h8-penalty'], ms: 3200 });
  d.act(1, { type: 'draw' });
  d.shot('…ELLE PIOCHE 6 CARTES ET PASSE SON TOUR. LE PANNEAU S’ÉTEINT, LE JEU REPREND.', { focus: '.h8-seats', mark: '.h8-seat[data-pid="p1"]', toast: 'LÉA PIOCHE 6', fx: 'shake' });

  // -------------------------------------------------------------------------
  d.chapter('VALET ET AS', [
    'VALET : LE JOUEUR SUIVANT PASSE SON TOUR.',
    'AS : LE SENS DU JEU S’INVERSE.',
    'À DEUX JOUEURS, L’AS FAIT PASSER L’ADVERSAIRE : TU REJOUES.',
  ]);
  setup(d.s, [
    ['JS0', 'AC0', '4C0', '9D0'],
    ['5H0', '8S0', '10D0'],
    ['6S0', '3H0', 'KD0'],
    ['6C0', '2H0', 'QS0', '7D0'],
  ], '7S0');
  d.shot('DEUX AUTRES CARTES SPÉCIALES, AVEC LEUR CARTOUCHE : LE VALET « PASSE » ET L’AS « SENS ».', {
    focus: '.h8-hand', mark: ['.h8-hand [data-card="JS0"]', '.h8-hand [data-card="AC0"]'],
  });
  d.shot('TU POSES LE VALET DE PIQUE…', { same: true, focus: TABLE, click: '.h8-hand [data-card="JS0"]', ms: 2600 });
  d.act(0, play('JS0'));
  d.shot('…ET LÉA PASSE SON TOUR : C’EST DIRECTEMENT À MAX DE JOUER.', { focus: '.h8-seats', mark: '.h8-seat[data-pid="p2"]', toast: 'LÉA PASSE SON TOUR' });
  d.act(2, play('6S0'));
  d.act(3, play('6C0'));
  d.shot('À TOI. TON AS DE TRÈFLE VA RETOURNER LE SENS DU JEU.', { focus: TABLE, mark: '.h8-dir', click: '.h8-hand [data-card="AC0"]' });
  d.act(0, play('AC0'));
  d.shot('LA FLÈCHE S’INVERSE : ON TOURNE DANS L’AUTRE SENS. C’EST ZOÉ QUI REJOUE, PAS LÉA.', {
    focus: ['.h8-seats', '.h8-felt'], mark: ['.h8-dir', '.h8-seat[data-pid="p3"]'], toast: 'CHANGEMENT DE SENS !', fx: { burst: '.h8-dir', colors: ['#7dffb0', '#ff9a4f', '#ffffff'], shape: 'spark' },
  });

  // -------------------------------------------------------------------------
  d.chapter('3 · « CARTE ! »', [
    'QUAND IL NE TE RESTE QU’UNE CARTE, ANNONCE « CARTE ! ».',
    'TU PEUX L’ANNONCER JUSTE AVANT DE POSER TON AVANT-DERNIÈRE CARTE.',
    'SI TU OUBLIES, N’IMPORTE QUEL ADVERSAIRE PEUT TE DÉNONCER : TU PIOCHES 2 CARTES.',
  ]);
  setup(d.s, [
    ['6H0', '9D0'],
    ['6D0', '8S0', '5C0'],
    ['7D0', 'KS0'],
    ['3D0', 'QH0', '3C0'],
  ], '4H0', { next: ['AD0', '4S0'] });
  d.shot('PLUS QUE DEUX CARTES ! AVANT DE POSER L’AVANT-DERNIÈRE, ANNONCE « CARTE ! ».', { focus: ['.actions-row', '.h8-hand'], mark: '[data-announce]' });
  d.shot('CLIQUE SUR LE BOUTON « CARTE ! »…', { same: true, focus: ['.actions-row', '.h8-hand'], click: '[data-announce]', ms: 2600 });
  d.act(0, { type: 'announce' });
  d.shot('…PUIS POSE TON 6 DE CŒUR.', { focus: TABLE, click: '.h8-hand [data-card="6H0"]', ms: 2600 });
  d.act(0, play('6H0'));
  d.shot('TA BULLE « CARTE ! » EST AFFICHÉE : PERSONNE NE PEUT TE DÉNONCER.', {
    focus: '.my-zone', mark: '.my-zone .h8-shout', toast: 'TOI : CARTE !', fx: { burst: '.my-zone .h8-shout', colors: ['#ffe14f', '#fff3d4', '#ff4f7b'], shape: 'star' },
  });
  d.act(1, play('6D0'));
  d.act(2, play('7D0'));
  d.shot('MAX POSE SON AVANT-DERNIÈRE CARTE… SANS RIEN DIRE. UN BOUTON APPARAÎT SUR SON SIÈGE : DÉNONCE-LE !', {
    focus: '.h8-seats', click: '[data-denounce="p2"]', ms: 5200,
  });
  d.act(0, { type: 'denounce', target: 'p2' });
  d.shot('PRIS SUR LE FAIT : MAX PIOCHE 2 CARTES.', { focus: '.h8-seats', mark: '.h8-seat[data-pid="p2"]', toast: 'TOI DÉNONCE MAX : +2 !', fx: 'flash' });

  // -------------------------------------------------------------------------
  d.chapter('LA FIN DE LA PARTIE', [
    'LA MANCHE S’ARRÊTE DÈS QU’UN JOUEUR POSE SA DERNIÈRE CARTE.',
    'LES CARTES RESTÉES EN MAIN SE PAIENT : 8 = 50, AS, 2 ET VALET = 20, DAME ET ROI = 10, LES AUTRES LEUR VALEUR.',
    'LES POINTS SE CUMULENT DE MANCHE EN MANCHE.',
    'DÈS QU’UN JOUEUR ATTEINT LA LIMITE (100 PAR DÉFAUT), LA PARTIE S’ARRÊTE : LE PLUS PETIT SCORE GAGNE.',
  ]);
  d.act(3, play('3D0'));
  d.shot('ZOÉ POSE UN CARREAU. TA DERNIÈRE CARTE EN EST UN : ELLE PASSE !', { focus: TABLE, click: '.h8-hand [data-card="9D0"]' });
  d.act(0, play('9D0'));
  d.shot('MAIN VIDE : LA MANCHE EST POUR TOI. ON FAIT L’ADDITION.', {
    focus: ['.status', '.h8-bill'], fx: { burst: '.h8-bill', colors: ['#ffd166', '#fff3d4', '#f9a03a'], shape: 'coin', count: 34 },
  });
  d.shot('CHACUN PAIE LES CARTES QUI LUI RESTENT. LÉA GARDAIT UN 8 : 50 POINTS D’UN COUP !', { focus: '.h8-bill', mark: '.h8-bill tr[data-pid="p1"]' });
  d.shot('AS, 2 ET VALET : 20 POINTS. DAME ET ROI : 10. LES AUTRES CARTES : LEUR VALEUR.', { focus: '.h8-bill', mark: ['.h8-bill tr[data-pid="p2"]', '.h8-bill tr[data-pid="p3"]'] });
  d.shot('ON ENCHAÎNE : NOUVELLE DONNE, ET LES POINTS SE CUMULENT.', { same: true, focus: ['.h8-bill', '[data-next]'], click: '[data-next]', ms: 3000 });
  d.act(0, { type: 'next' });
  // quelques manches plus tard : LÉA frôle la limite
  d.s.manche = 6;
  [12, 88, 61, 47].forEach((pts, i) => { d.s.players[i].score = pts; });
  setup(d.s, [['5C0'], ['8H0', 'KD0', '3S0'], ['4H0', '9S0'], ['QC0', '2D0', '7S0']], '9C0');
  d.s.players[0].announced = true;
  d.shot('PLUSIEURS MANCHES PLUS TARD… LÉA EST À 88 POINTS, TOI À 12. TU POSES TA DERNIÈRE CARTE.', {
    focus: ['.h8-seats', '.h8-felt', '.h8-hand'], click: '.h8-hand [data-card="5C0"]', ms: 5200,
  });
  d.act(0, play('5C0'));
  d.shot('LÉA DÉPASSE LES 100 POINTS : LA PARTIE S’ARRÊTE. LE PLUS PETIT SCORE GAGNE… C’EST TOI !', { fx: 'confetti', ms: 5600 });
};
