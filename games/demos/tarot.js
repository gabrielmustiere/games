// Règles en vidéo du TAROT AFRICAIN : une vraie partie, mains choisies pour montrer chaque règle.

// Distribue des mains choisies (hands[i] = cartes du joueur i), comme le ferait startRound()
function deal(s, hands, dealer) {
  const n = s.players.length;
  s.dealer = dealer;
  s.order = [];
  for (let i = 1; i <= n; i++) {
    const p = s.players[(dealer + i) % n];
    if (p.alive) s.order.push(p.id);
  }
  s.players.forEach((p, i) => {
    p.hand = p.alive ? [...hands[i]].sort((a, b) => a - b) : [];
    p.bid = null;
    p.won = 0;
  });
  s.cards = hands[s.players.findIndex((p) => p.alive)].length;
  s.phase = 'bid';
  s.turn = s.order[0];
  s.trick = [];
  s.trickDone = false;
  s.trickWinner = null;
  s.excuseAs = null;
  s.results = null;
}

module.exports = (d) => {
  // -------------------------------------------------------------------------
  d.start({ players: 4, options: { lives: 5, start: 5 } });
  // TOI donnes : LÉA parle la première, TOI en dernier
  deal(d.s, [[2, 8, 12, 16, 20], [1, 5, 11, 15, 19], [4, 7, 9, 13, 21], [3, 6, 10, 14, 17]], 0);

  d.chapter('LE BUT DU JEU', [
    'À CHAQUE MANCHE, TU PARIES SUR LE NOMBRE DE PLIS QUE TU VAS GAGNER.',
    'CHAQUE PLI D’ÉCART AVEC TON ANNONCE TE COÛTE UNE VIE.',
    'À 0 VIE, TU ES ÉLIMINÉ. LE DERNIER EN VIE GAGNE.',
  ]);
  d.shot('TAROT AFRICAIN : UN JEU DE PLIS ET DE PARIS, DE 2 À 5 JOUEURS.', { ms: 3400 });
  d.shot('VOICI TA MAIN. LE JEU COMPTE 22 CARTES : LES ATOUTS DE 1 À 21, ET L’EXCUSE.', { focus: '.hand' });
  d.shot('PLUS LE NOMBRE EST GRAND, PLUS LA CARTE EST FORTE. TON 20 EST PRESQUE IMBATTABLE.', { focus: '.hand', mark: '.hand [data-card="20"]' });
  d.shot('TU AS 5 VIES. CHAQUE ANNONCE RATÉE EN FAIT FONDRE.', { focus: '.my-zone .seat', mark: '.my-zone .lives' });
  d.shot('AUTOUR DE LA TABLE : LES VIES DES AUTRES, LEURS ANNONCES, LEURS PLIS… ET LEURS CARTES CACHÉES.', { focus: '.seats' });

  // -------------------------------------------------------------------------
  d.chapter('1 · ANNONCER', [
    'CHACUN SON TOUR, ON ANNONCE COMBIEN DE PLIS ON PENSE GAGNER (0 EST PERMIS).',
    'LE DERNIER À PARLER NE PEUT PAS FAIRE TOMBER LE TOTAL DES ANNONCES SUR LE NOMBRE DE PLIS.',
    'RÉSULTAT : IL Y A TOUJOURS AU MOINS UN JOUEUR QUI SE TROMPE.',
  ]);
  d.shot('ON ANNONCE À TOUR DE RÔLE. LÉA PARLE LA PREMIÈRE.', { focus: '.seats', mark: '.seat[data-pid="p1"]' });
  d.act(1, { type: 'bid', bid: 1 });
  d.shot('LÉA ANNONCE 1 PLI.', { focus: '.seats', mark: '.seat[data-pid="p1"] .seat-stats', toast: 'LÉA ANNONCE 1', ms: 2600 });
  d.act(2, { type: 'bid', bid: 2 });
  d.act(3, { type: 'bid', bid: 1 });
  d.shot('MAX EN ANNONCE 2, ZOÉ 1. LE TOTAL EST DÉJÀ DE 4 PLIS.', { focus: ['.g-head', '.seats'], mark: '.g-head .muted' });
  d.shot('À TOI, EN DERNIER. LE TOTAL NE DOIT PAS FAIRE PILE 5 : ANNONCER 1 T’EST INTERDIT.', { focus: '.bid-pad', mark: '[data-bid="1"]', ms: 5200 });
  d.shot('AVEC TON 16 ET TON 20, TU VISES 2 PLIS.', { same: true, focus: ['.bid-pad', '.hand'], click: '[data-bid="2"]' });
  d.act(0, { type: 'bid', bid: 2 });
  d.shot('6 PLIS ANNONCÉS POUR 5 À PRENDRE : QUELQU’UN PERDRA FORCÉMENT UNE VIE.', { focus: ['.g-head', '.seats'], mark: '.g-head .muted' });

  // -------------------------------------------------------------------------
  d.chapter('2 · JOUER LES PLIS', [
    'CHACUN POSE UNE CARTE, DANS L’ORDRE DE LA TABLE.',
    'LA CARTE LA PLUS FORTE REMPORTE LE PLI.',
    'AUCUNE OBLIGATION : TU JOUES LA CARTE QUE TU VEUX.',
    'LE GAGNANT DU PLI ENTAME LE SUIVANT.',
  ]);
  d.act(1, { type: 'play', card: 15 });
  d.shot('LÉA ENTAME LE PREMIER PLI AVEC SON 15.', { focus: '.felt', ms: 2800 });
  d.act(2, { type: 'play', card: 7 });
  d.act(3, { type: 'play', card: 17 });
  d.shot('MAX SE DÉBARRASSE D’UN PETIT 7. ZOÉ MONTE AU 17.', { focus: '.felt' });
  d.shot('À TOI. RIEN NE T’OBLIGE À MONTER… MAIS TU VEUX CE PLI.', { focus: ['.felt', '.hand'], point: '.hand [data-card="20"]' });
  d.shot('TU POSES TON 20.', { same: true, focus: ['.felt', '.hand'], click: '.hand [data-card="20"]', ms: 2400 });
  d.act(0, { type: 'play', card: 20 });
  d.shot('LE 20 EST LA PLUS FORTE : LE PLI EST POUR TOI !', {
    focus: '.felt', mark: '.trick .card.win', fx: { burst: '.trick .card.win', colors: ['#ffcd75', '#a7f070', '#f4f4f4'] },
  });
  d.shot('TON COMPTEUR PASSE À 1 PLI, SUR 2 ANNONCÉS. C’EST TOI QUI ENTAMES LE SUIVANT.', { focus: '.my-zone', mark: '.my-zone .seat-stats' });
  d.shot('POUR NE PAS DÉPASSER TON ANNONCE, TU ENTAMES PETIT : TON 2.', { same: true, focus: ['.felt', '.hand'], click: '.hand [data-card="2"]' });
  d.act(0, { type: 'play', card: 2 });
  d.act(1, { type: 'play', card: 1 });
  d.act(2, { type: 'play', card: 4 });
  d.act(3, { type: 'play', card: 3 });
  d.shot('CE PLI-LÀ PART CHEZ MAX, AVEC SON 4. EXACTEMENT CE QUE TU VOULAIS.', { focus: '.felt', mark: '.trick .card.win' });

  // la manche se termine : TOI 2/2, LÉA 1/1, MAX 2/2, ZOÉ 0/1
  d.act(2, { type: 'play', card: 21 });
  d.act(3, { type: 'play', card: 6 });
  d.act(0, { type: 'play', card: 8 });
  d.act(1, { type: 'play', card: 5 });
  d.act(2, { type: 'play', card: 9 });
  d.act(3, { type: 'play', card: 14 });
  d.shot('PLUS TARD… ZOÉ A POSÉ UN 14. IL TE MANQUE UN PLI : C’EST LE MOMENT.', { focus: ['.felt', '.hand'], point: '.hand [data-card="16"]' });
  d.shot('TON 16 PASSE DEVANT.', { same: true, focus: ['.felt', '.hand'], click: '.hand [data-card="16"]', ms: 2400 });
  d.act(0, { type: 'play', card: 16 });
  d.act(1, { type: 'play', card: 11 });
  d.shot('DEUXIÈME PLI : TON ANNONCE EST REMPLIE.', { focus: ['.felt', '.my-zone .seat'], mark: '.my-zone .seat-stats', fx: { burst: '.trick .card.win', colors: ['#ffcd75', '#f4f4f4'] } });

  // -------------------------------------------------------------------------
  d.chapter('3 · COMPTER LES VIES', [
    'À LA FIN DE LA MANCHE, ON COMPARE L’ANNONCE ET LES PLIS DE CHACUN.',
    'UN PLI DE TROP OU DE MOINS : UNE VIE PERDUE. DEUX D’ÉCART : DEUX VIES.',
    'LES MANCHES RACCOURCISSENT : 5 CARTES, PUIS 4, 3, 2, 1… ET ON REPART À 5.',
  ]);
  d.act(0, { type: 'play', card: 12 });
  d.act(1, { type: 'play', card: 19 });
  d.act(2, { type: 'play', card: 13 });
  d.act(3, { type: 'play', card: 10 });
  d.shot('FIN DE LA MANCHE : ON COMPARE LES ANNONCES ET LES PLIS.', { focus: '.results' });
  d.shot('TOI : 2 ANNONCÉS, 2 GAGNÉS. PARFAIT, AUCUNE VIE PERDUE.', { focus: '.results', mark: '.results tbody tr:nth-child(1)' });
  d.shot('ZOÉ AVAIT ANNONCÉ 1 PLI ET N’EN FAIT AUCUN : UNE VIE EN MOINS.', {
    focus: '.results', mark: '.results tbody tr:nth-child(4)', fx: 'shake',
  });
  d.shot('ON PASSE À LA MANCHE SUIVANTE…', { same: true, focus: ['.results', '[data-next]'], click: '[data-next]', ms: 2600 });
  d.act(0, { type: 'next' });
  d.shot('…AVEC UNE CARTE DE MOINS : 4 CARTES. PUIS 3, 2, 1, ET ON REPART À 5.', { focus: ['.g-head', '.hand'], mark: '.round-label', toast: 'MANCHE 2 · 4 CARTES' });

  // -------------------------------------------------------------------------
  d.chapter('L’EXCUSE', [
    'L’EXCUSE EST LA 22ᵉ CARTE. ELLE VAUT 0 OU 22 : TU CHOISIS AU MOMENT DE LA JOUER.',
    '22 : ELLE BAT TOUTES LES AUTRES. 0 : ELLE PERD À COUP SÛR.',
    'ELLE TE PERMET DE GAGNER OU DE REFUSER UN PLI, SELON CE QUI T’ARRANGE.',
  ]);
  d.start({ players: 4, options: { lives: 5, start: 5 }, seed: 5 });
  d.s.round = 3;
  deal(d.s, [[0, 6, 13], [2, 10, 18], [5, 9, 16], [3, 11, 20]], 3); // TOI parles et joues en premier
  d.act(0, { type: 'bid', bid: 1 });
  d.act(1, { type: 'bid', bid: 1 });
  d.act(2, { type: 'bid', bid: 0 });
  d.act(3, { type: 'bid', bid: 2 });
  d.shot('L’EXCUSE EST UNE CARTE À PART : ELLE VAUT 0 OU 22, AU CHOIX.', { focus: '.hand', mark: '.hand [data-card="0"]' });
  d.shot('TU AS ANNONCÉ 1 PLI. POUR L’ASSURER TOUT DE SUITE, TU JOUES L’EXCUSE…', { same: true, focus: ['.hand', '.my-zone .seat'], click: '.hand [data-card="0"]' });
  d.shot('…ET TU CHOISIS SA VALEUR : 22, LA PLUS FORTE DU JEU.', { same: true, focus: '.bid-pad', click: '[data-play-exc="22"]', ms: 4200 });
  d.act(0, { type: 'play', card: 0, as: 22 });
  d.act(1, { type: 'play', card: 18 });
  d.act(2, { type: 'play', card: 5 });
  d.act(3, { type: 'play', card: 20 });
  d.shot('MÊME LE 20 DE ZOÉ S’INCLINE : L’EXCUSE À 22 REMPORTE LE PLI.', {
    focus: '.felt', mark: '.trick .card.win', fx: { burst: '.trick .card.win', colors: ['#73eff7', '#ffcd75', '#f4f4f4'] },
  });
  d.shot('À L’INVERSE, JOUÉE À 0, ELLE PERD TOUJOURS : IDÉAL POUR ÉVITER UN PLI DE TROP.', { focus: ['.felt', '.hand'] });

  // -------------------------------------------------------------------------
  d.chapter('LA MANCHE À 1 CARTE', [
    'À LA MANCHE D’UNE SEULE CARTE, CHACUN POSE SA CARTE SUR SON FRONT.',
    'TU VOIS LES CARTES DES AUTRES, JAMAIS LA TIENNE.',
    'ON ANNONCE 0 OU 1 PLI, PUIS TOUT LE MONDE RÉVÈLE EN MÊME TEMPS.',
  ]);
  d.start({ players: 4, options: { lives: 5, start: 5 }, seed: 9 });
  d.s.round = 5;
  d.s.players[1].lives = 3;
  d.s.players[2].lives = 4;
  d.s.players[3].lives = 2;
  deal(d.s, [[9], [18], [3], [12]], 0);
  d.shot('À 1 CARTE, TOUT CHANGE : TA CARTE EST COLLÉE SUR TON FRONT. TU NE LA VOIS PAS !', { focus: '.my-zone', mark: '.hand .card' });
  d.shot('EN REVANCHE, TU VOIS CELLES DE TOUS LES AUTRES.', { focus: '.seats', mark: ['.seat[data-pid="p1"] .front', '.seat[data-pid="p2"] .front', '.seat[data-pid="p3"] .front'] });
  d.act(1, { type: 'bid', bid: 0 });
  d.act(2, { type: 'bid', bid: 0 });
  d.act(3, { type: 'bid', bid: 0 });
  d.shot('LÉA NE SAIT PAS QU’ELLE PORTE UN 18 : ELLE ANNONCE 0. MAX ET ZOÉ AUSSI.', { focus: '.seats', mark: '.seat[data-pid="p1"]' });
  d.shot('TOI, TU VOIS CE 18 : TU NE FERAS PAS LE PLI. TU ANNONCES 0.', { focus: ['.bid-pad', '.seats'], click: '[data-bid="0"]', ms: 4600 });
  d.act(0, { type: 'bid', bid: 0 });
  d.shot('ON RÉVÈLE : LE 18 DE LÉA GAGNE LE PLI… ELLE QUI AVAIT ANNONCÉ 0 PERD UNE VIE.', {
    focus: ['.felt', '.results'], mark: '.trick .card.win', fx: 'shake', ms: 5200,
  });

  // -------------------------------------------------------------------------
  d.chapter('LA FIN DE LA PARTIE', [
    'UN JOUEUR À 0 VIE EST ÉLIMINÉ : IL REGARDE LA SUITE.',
    'LE DERNIER JOUEUR EN VIE REMPORTE LA PARTIE.',
    'SI TOUS TOMBENT EN MÊME TEMPS, CELUI QUI EST LE MOINS BAS L’EMPORTE.',
  ]);
  d.start({ players: 4, options: { lives: 5, start: 5 }, seed: 11 });
  d.s.round = 10;
  for (const i of [2, 3]) { d.s.players[i].lives = 0; d.s.players[i].alive = false; }
  d.s.players[0].lives = 2;
  d.s.players[1].lives = 1;
  deal(d.s, [[5], [3], [], []], 0);
  d.shot('MAX ET ZOÉ SONT ÉLIMINÉS. IL NE RESTE QUE LÉA ET TOI : ELLE N’A PLUS QU’UNE VIE.', { focus: ['.seats', '.my-zone .seat'], mark: '.seat[data-pid="p1"] .lives' });
  d.act(1, { type: 'bid', bid: 1 });
  d.shot('LÉA VOIT TON PETIT 5 ET TENTE LE PLI. TOI, TU VOIS SON 3 : TU ANNONCES 1.', { focus: ['.bid-pad', '.seats'], click: '[data-bid="1"]', ms: 5000 });
  d.act(0, { type: 'bid', bid: 1 });
  d.shot('TON 5 BAT SON 3. LÉA PERD SA DERNIÈRE VIE : TU ES LE DERNIER EN VIE, C’EST GAGNÉ !', { fx: 'confetti', ms: 5600 });
};
