// Règles en vidéo de PIMENT : une vraie partie à 4 joueurs, mains choisies pour montrer chaque règle.

const ORDER = { S: 0, H: 1, D: 2, C: 3, P: 4 };
const sortHand = (h) => [...h].sort((a, b) => ORDER[a[0]] - ORDER[b[0]] || Number(a.slice(1)) - Number(b.slice(1)));
const FIRE = ['#ffe08a', '#ff9a3a', '#e8361c'];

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

  d.chapter('LE BUT DU JEU', [
    'UN JEU DE PLIS DE 3 À 8 JOUEURS, EN PLUSIEURS MANCHES.',
    'LES PIMENTS RAMASSÉS DANS LES PLIS COÛTENT DES POINTS.',
    'LE PLUS PETIT TOTAL À LA FIN DE LA PARTIE GAGNE.',
  ]);
  d.shot('PIMENT : UN JEU DE PLIS OÙ IL FAUT ÉVITER DE RAMASSER DES PIMENTS. LE PLUS PETIT TOTAL GAGNE.', { ms: 4200 });
  d.shot('CHACUN VOIT EN DIRECT LES POINTS DE LA MANCHE ET LE TOTAL DE TOUS LES JOUEURS.', { focus: '.seats', mark: '.seat[data-pid="p1"] .seat-stats' });

  // -------------------------------------------------------------------------
  d.chapter('LES CARTES', [
    '60 CARTES : PIQUE, CŒUR, CARREAU ET TRÈFLE DE 1 À 10, ET 20 PIMENTS DE 1 À 20.',
    'LES PIMENTS SONT UNE COULEUR COMME LES AUTRES : IL N’Y A PAS D’ATOUT.',
    'TOUT LE PAQUET EST DISTRIBUÉ. À 7 OU 8 JOUEURS, ON RETIRE LES QUATRE 1.',
  ]);
  d.shot('QUATRE COULEURS CLASSIQUES DE 1 À 10 : PIQUE, CŒUR, CARREAU ET TRÈFLE. ELLES NE COÛTENT RIEN.', { focus: '.pm-hand', mark: '.pm-hand .pm-card-H' });
  d.shot('ET 20 PIMENTS, DE 1 À 20 : UNE CINQUIÈME COULEUR. CHAQUE PIMENT COÛTE SA VALEUR.', { focus: '.pm-hand', mark: '.pm-hand .pm-card-P' });
  d.shot('LES FLAMMES EN BAS DE LA CARTE DISENT À QUEL POINT ELLE PIQUE : UNE PAR TRANCHE DE 5.', { focus: '.pm-hand', mark: '.pm-hand [data-card="P19"]' });

  // -------------------------------------------------------------------------
  d.chapter('1 · L’ÉCART', [
    'CHACUN DONNE DES CARTES À SON VOISIN DE GAUCHE : 5 À 3 OU 4 JOUEURS, 4 À 5 JOUEURS, 3 DE 6 À 8.',
    'ON DONNE FACE CACHÉE, AVANT DE VOIR CE QU’ON REÇOIT. C’EST DÉFINITIF.',
    'L’ÉCHANGE A LIEU QUAND TOUT LE MONDE A DONNÉ.',
  ]);
  d.shot('DÉBUT DE MANCHE : CHOISIS 5 CARTES À DONNER À LÉA, TA VOISINE DE GAUCHE.', { focus: ['.status', '.pm-hand'], mark: '.status' });
  d.shot('TU TE DÉBARRASSES DE TES PLUS GROS PIMENTS : LE 19…', { same: true, focus: '.pm-hand', click: '.pm-hand [data-card="P19"]', ms: 2000 });
  d.shot('…PUIS LE 17…', { same: true, focus: '.pm-hand', click: '.pm-hand [data-card="P17"]', ms: 1200 });
  d.shot('…PUIS LE 14…', { same: true, focus: '.pm-hand', click: '.pm-hand [data-card="P14"]', ms: 1200 });
  d.shot('…PUIS LE 11…', { same: true, focus: '.pm-hand', click: '.pm-hand [data-card="P11"]', ms: 1200 });
  d.shot('…ET ENFIN LE 9.', { same: true, focus: '.pm-hand', click: '.pm-hand [data-card="P9"]', ms: 1400 });
  d.shot('5 CARTES CHOISIES : TU LES DONNES.', { same: true, focus: '.pm-pass-bar', click: '[data-give]' });
  d.act(0, { type: 'pass', cards: ['P19', 'P17', 'P14', 'P11', 'P9'] });
  d.shot('TES CARTES SONT PARTIES. TANT QUE LES AUTRES N’ONT PAS DONNÉ, TU NE VOIS RIEN DE CE QUE TU REÇOIS.', { focus: ['.status', '.pm-given'], mark: '.pm-given' });
  d.act(1, { type: 'pass', cards: ['P13', 'P8', 'D7', 'C9', 'S9'] });
  d.act(2, { type: 'pass', cards: ['P18', 'P15', 'H10', 'S7', 'C6'] });
  d.act(3, { type: 'pass', cards: ['H7', 'P20', 'D10', 'C10', 'S8'] });
  d.shot('TOUT LE MONDE A DONNÉ : ÉCHANGE ! LES CARTES REÇUES DE ZOÉ SONT ENCADRÉES JUSQU’AU PREMIER PLI.', {
    focus: '.pm-hand', mark: '.pm-hand .pm-recv', toast: 'ÉCHANGE : TU REÇOIS 5 CARTES DE ZOÉ',
  });
  d.shot('AÏE : ZOÉ T’A REFILÉ SON PIMENT 20… ET UN 7 DE CŒUR. RETIENS-LE.', { focus: '.pm-hand', mark: ['.pm-hand [data-card="P20"]', '.pm-hand [data-card="H7"]'] });

  // -------------------------------------------------------------------------
  d.chapter('2 · LE PIMENT DU DIABLE', [
    'APRÈS L’ÉCART, LE DONNEUR LANCE LE DÉ : IL DÉSIGNE UNE DES 4 COULEURS.',
    'LE 7 DE CETTE COULEUR DEVIENT LE PIMENT DU DIABLE : IL VAUT 40 POINTS POUR LA MANCHE.',
    'ON NE LE SAIT QU’APRÈS L’ÉCART : IMPOSSIBLE DE LE PRÉVOIR EN DONNANT SES CARTES.',
  ]);
  d.shot('TU ES LE DONNEUR DE CETTE MANCHE : C’EST À TOI DE LANCER LE DÉ.', { focus: '.pm-felt', click: '[data-roll]' });
  d.act(0, { type: 'roll' });
  d.s.suit = 'H';
  d.s.devil = 'H7';
  d.shot('LE DÉ TOMBE SUR CŒUR : LE 7 DE CŒUR DEVIENT LE PIMENT DU DIABLE. IL VAUT 40 POINTS !', {
    focus: ['.pm-head', '.pm-felt'], mark: ['.pm-devil-badge', '.pm-die-corner'], toast: 'PIMENT DU DIABLE : LE 7 DE CŒUR !',
    fx: { burst: '.pm-die-corner .pm-die', colors: FIRE, shape: 'spark' },
  });
  d.shot('ET C’EST TOI QUI L’AS : IL BRÛLE DANS TA MAIN. À TOI DE LE REFILER À UN AUTRE DANS UN PLI !', { focus: '.pm-hand', mark: '.pm-hand .pm-devil' });

  // -------------------------------------------------------------------------
  d.chapter('3 · LES PLIS', [
    'LE DONNEUR ENTAME LE PREMIER PLI. CHACUN JOUE UNE CARTE, VERS LA GAUCHE.',
    'FOURNIS LA COULEUR DEMANDÉE SI TU PEUX. SINON, JOUE CE QUE TU VEUX : C’EST LE MOMENT DE TE DÉFAUSSER.',
    'LA PLUS FORTE CARTE DE LA COULEUR DEMANDÉE REMPORTE LE PLI. LE GAGNANT ENTAME LE SUIVANT.',
    'LES PIMENTS SE JOUENT COMME LES AUTRES COULEURS : UN PIMENT N’EST PAS UN ATOUT.',
  ]);
  rig(d.s, {
    hands: [['S2', 'H7', 'P5'], ['S4', 'D2', 'P19'], ['S5', 'D8', 'P3'], ['S7', 'D4', 'P12']],
    points: [14, 41, 28, 88],
    scores: [0, 0, 0, 0],
    devil: 'H7',
    turn: 0,
    tricks: 12,
  });
  d.shot('QUELQUES PLIS PLUS TARD, IL TE RESTE 3 CARTES. À TOI D’ENTAMER : TU JOUES TON 2 DE PIQUE.', { focus: ['.status', '.pm-hand'], click: '.pm-hand [data-card="S2"]' });
  d.act(0, { type: 'play', card: 'S2' });
  d.act(1, { type: 'play', card: 'S4' });
  d.act(2, { type: 'play', card: 'S5' });
  d.act(3, { type: 'play', card: 'S7' });
  d.shot('LÉA, MAX ET ZOÉ ONT DU PIQUE : ILS DOIVENT FOURNIR. LE 7 DE ZOÉ EST LE PLUS FORT, ELLE RAMASSE.', { focus: '.pm-felt', mark: '.pm-felt .card.win' });
  d.act(3, { type: 'play', card: 'D4' });
  d.shot('ZOÉ ENTAME CARREAU. TU N’AS PAS DE CARREAU : TU TE DÉFAUSSES… DU PIMENT DU DIABLE !', { focus: ['.pm-felt', '.pm-hand'], click: '.pm-hand [data-card="H7"]' });
  d.act(0, { type: 'play', card: 'H7' });
  d.act(1, { type: 'play', card: 'D2' });
  d.act(2, { type: 'play', card: 'D8' });
  d.shot('LE 8 DE MAX EST LE PLUS FORT CARREAU : IL RAMASSE LE PLI… ET LES 40 POINTS DU DIABLE.', {
    focus: ['.pm-felt', '.seats'], mark: ['.pm-felt .card.win', '.seat[data-pid="p2"] .seat-stats'],
    toast: 'MAX RAMASSE LE PIMENT DU DIABLE : +40 !', fx: 'shake',
  });
  d.act(2, { type: 'play', card: 'P3' });
  d.act(3, { type: 'play', card: 'P12' });
  d.shot('MAX ENTAME UN PIMENT, ZOÉ FOURNIT. TU DOIS FOURNIR DU PIMENT AUSSI : TU POSES TON PLUS PETIT, LE 5.', { focus: ['.pm-felt', '.pm-hand'], click: '.pm-hand [data-card="P5"]' });
  d.act(0, { type: 'play', card: 'P5' });
  d.act(1, { type: 'play', card: 'P19' });
  d.shot('LE 19 DE LÉA EST LE PLUS FORT : ELLE RAMASSE 3 + 12 + 5 + 19 = 39 POINTS.', { focus: '.pm-felt', mark: '.pm-felt .card.win' });

  // -------------------------------------------------------------------------
  d.chapter('4 · LE DÉCOMPTE', [
    'QUAND TOUTES LES CARTES SONT JOUÉES, CHACUN COMPTE SES PIMENTS.',
    'CHAQUE PIMENT COÛTE SA VALEUR, LE PIMENT DU DIABLE 40, TOUT LE RESTE 0.',
    'UNE MANCHE DISTRIBUE TOUJOURS 250 POINTS. LE RÔLE DE DONNEUR PASSE À GAUCHE.',
  ]);
  d.shot('FIN DE LA MANCHE : LE TABLEAU DONNE LES POINTS DE LA MANCHE ET LE TOTAL DE CHACUN.', { focus: '.pm-score', mark: '.pm-score .results' });
  d.shot('LE PIMENT MARQUE CELUI QUI A RAMASSÉ LE PIMENT DU DIABLE : MAX, AVEC SES 40 POINTS.', { focus: '.pm-score', mark: '.pm-score .pm-chili' });
  d.shot('TU N’AS QUE 14 POINTS : TU ES EN TÊTE, CAR LE PLUS PETIT TOTAL GAGNE.', { focus: '.pm-score', mark: '.pm-score tr.pm-best' });
  d.shot('MANCHE SUIVANTE : LÉA DEVIENT DONNEUSE, ET TOUT RECOMMENCE PAR L’ÉCART.', { same: true, focus: '.pm-score', click: '[data-next]' });
  d.act(0, { type: 'next' });
  d.shot('NOUVELLE DONNE, NOUVEL ÉCART ET NOUVEAU PIMENT DU DIABLE À CHAQUE MANCHE.', {
    focus: ['.pm-head', '.seats'], mark: '.seat[data-pid="p1"] .tag-dealer', toast: 'MANCHE 2 : LÉA DONNE',
  });

  // -------------------------------------------------------------------------
  d.chapter('LA FIN DE LA PARTIE', [
    'MODE MANCHES : AUTANT DE MANCHES QUE DE JOUEURS, POUR QUE CHACUN DONNE UNE FOIS.',
    'MODE POINTS : LA PARTIE S’ARRÊTE À LA FIN DE LA MANCHE OÙ UN JOUEUR ATTEINT LA LIMITE.',
    'LE PLUS PETIT TOTAL GAGNE. EN CAS D’ÉGALITÉ, LES EX ÆQUO GAGNENT ENSEMBLE.',
    'UN JOUEUR HORS LIGNE NE BLOQUE RIEN : LES AUTRES PEUVENT LE FAIRE JOUER.',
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
  d.shot('DERNIÈRE MANCHE (4 SUR 4 À 4 JOUEURS), DERNIER PLI. TU ENTAMES TON 1 DE PIQUE.', { focus: ['.pm-head', '.pm-hand'], click: '.pm-hand [data-card="S1"]' });
  d.act(0, { type: 'play', card: 'S1' });
  d.act(1, { type: 'play', card: 'S5' });
  d.act(2, { type: 'play', card: 'P20' });
  d.offline(3);
  d.shot('ZOÉ EST HORS LIGNE : N’IMPORTE QUI PEUT LA FAIRE JOUER. ELLE JOUE ALORS PRUDEMMENT.', { focus: ['.seats', '.pm-felt'], click: '[data-auto="p3"]' });
  d.act(0, { type: 'auto', target: 'p3' });
  d.shot('MAX N’AVAIT PLUS DE PIQUE ET S’EST DÉFAUSSÉ DU PIMENT 20. LE 5 DE LÉA RAMASSE LE PLI.', { focus: '.pm-felt', mark: '.pm-felt .card.win' });
  d.shot('C’ÉTAIT LA DERNIÈRE MANCHE : TU FINIS AVEC LE PLUS PETIT TOTAL ET TU GAGNES LA PARTIE !', { focus: '.pm-score', mark: '.pm-score tr.pm-best', fx: 'confetti', ms: 5600 });
};
