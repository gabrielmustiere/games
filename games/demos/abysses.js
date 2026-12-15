// Règles en vidéo d'ABYSSES : une vraie partie à 3 joueurs, mains et missions choisies pour montrer chaque règle.

const ORDER = { R: 0, G: 1, B: 2, Y: 3, S: 4 };
const sortHand = (h) => [...h].sort((a, b) => ORDER[a[0]] - ORDER[b[0]] || Number(a.slice(1)) - Number(b.slice(1)));

// Prépare une plongée à la main, comme startDive() : mains, carte hors jeu, missions [carte, jeton, propriétaire, faite]
function rig(s, { depth, hands, out, missions, attempt = 1, dives = depth, phase = 'draft', turn = null, captain = null, won = null }) {
  s.depth = depth;
  s.attempt = attempt;
  s.dives = dives;
  s.outCard = out;
  s.players.forEach((p, i) => {
    p.hand = sortHand(hands[i]);
    p.won = won ? won[i] : 0;
    p.comm = null;
    p.commUsed = false;
  });
  s.captain = captain || s.players.find((p) => p.hand.includes('S4')).id;
  let seq = 0;
  s.missions = missions.map(([card, token = null, owner = null, done = false]) => ({ card, owner, token, done, failed: false, seq: done ? ++seq : null }));
  s.doneSeq = seq;
  s.draftOrder = [];
  const n = s.players.length;
  let k = s.players.findIndex((p) => p.id === s.captain);
  for (let i = 0; i < s.missions.length; i++) { s.draftOrder.push(s.players[k].id); k = (k + 1) % n; }
  s.draftIdx = phase === 'draft' ? 0 : s.draftOrder.length;
  s.phase = phase;
  s.turn = turn || s.captain;
  s.trick = [];
  s.trickDone = false;
  s.trickWinner = null;
  s.tricks = won ? won.reduce((a, b) => a + b, 0) : 0;
  s.result = null;
  s.winners = null;
}

const SONAR = ['#7cf5c8', '#c8f6ff', '#ffffff'];
const BUBBLES = ['#c8f6ff', '#7cf5ff', '#ffffff'];

module.exports = (d) => {
  // -------------------------------------------------------------------------
  d.start({ players: 3, options: { goal: 10 }, seed: 3 });
  rig(d.s, {
    depth: 2,
    dives: 2,
    out: 'G5',
    hands: [
      ['S4', 'S2', 'R2', 'R3', 'R8', 'R9', 'B3', 'B8', 'B9', 'Y2', 'Y5', 'Y9', 'G9'],
      ['R1', 'R4', 'R5', 'R6', 'R7', 'B7', 'Y1', 'Y3', 'Y4', 'Y7', 'G1', 'G3', 'G7'],
      ['B1', 'B2', 'B4', 'B5', 'B6', 'Y6', 'Y8', 'S1', 'S3', 'G2', 'G4', 'G6', 'G8'],
    ],
    missions: [['B7'], ['Y4']],
  });

  d.chapter('LE BUT DU JEU', [
    'JEU COOPÉRATIF : TOUT L’ÉQUIPAGE GAGNE OU PERD ENSEMBLE, DE 3 À 5 JOUEURS.',
    'CHAQUE PLONGÉE A SES MISSIONS : DES CARTES QU’UN JOUEUR PRÉCIS DOIT REMPORTER DANS UN PLI.',
    'PLONGÉE RÉUSSIE : ON DESCEND DE 100 M. ATTEINDRE LA PROFONDEUR CHOISIE GAGNE LA PARTIE.',
  ]);
  d.shot('ABYSSES : UN JEU DE PLIS EN ÉQUIPE. TOUT L’ÉQUIPAGE DU SOUS-MARIN GAGNE OU PERD ENSEMBLE.', { focus: ['.ab-gauge', '.ab-missions'], ms: 3800 });
  d.shot('LE PROFONDIMÈTRE : CHAQUE PLONGÉE RÉUSSIE FAIT DESCENDRE LE SOUS-MARIN DE 100 M.', { focus: '.ab-gauge', mark: '.ab-g-sub' });
  d.shot('L’OBJECTIF EST CHOISI AVANT LE DÉPART : ICI 1000 M. UNE PLONGÉE RATÉE SE RETENTE AUTANT QU’IL FAUT.', { focus: '.ab-gauge', mark: ['.ab-g-chest', '.ab-tick.now'] });
  d.shot('À CHAQUE PLONGÉE, DES MISSIONS : CES CARTES DEVRONT ÊTRE REMPORTÉES PAR UN JOUEUR PRÉCIS.', { focus: '.ab-missions', mark: '.ab-mission' });

  // -------------------------------------------------------------------------
  d.chapter('LES CARTES', [
    '4 COULEURS DE 1 À 9 : CORAIL, ALGUE, LAGON, SABLE. ET 4 SONARS, DE 1 À 4 : C’EST L’ATOUT.',
    'TOUT LE PAQUET EST DISTRIBUÉ. À 3 JOUEURS, UNE CARTE DE COULEUR EST MISE HORS JEU, ANNONCÉE À TOUS.',
    'LE CAPITAINE EST CELUI QUI A LE SONAR 4.',
  ]);
  d.shot('TA MAIN : 13 CARTES. QUATRE COULEURS DE 1 À 9, CHACUNE SA SCÈNE : ICI TES CORAUX.', { focus: '.ab-hand', mark: '.ab-hand .abc-R' });
  d.shot('LES SONARS (1 À 4) SONT L’ATOUT : UN SONAR BAT N’IMPORTE QUELLE COULEUR.', { focus: '.ab-hand', mark: '.ab-hand .abc-S' });
  d.shot('À 3 JOUEURS, UNE CARTE EST MISE DE CÔTÉ ET ANNONCÉE : PERSONNE N’A L’ALGUE 5.', { focus: '.ab-m-head', mark: '.ab-out' });
  d.shot('TU AS LE SONAR 4 : TU ES LE CAPITAINE. TU CHOISIS TA MISSION ET TU ENTAMES EN PREMIER.', {
    focus: '.my-zone', mark: ['.my-zone .ab-captain', '.ab-hand [data-card="S4"]'],
  });

  // -------------------------------------------------------------------------
  d.chapter('1 · RÉPARTIR LES MISSIONS', [
    'CHACUN À SON TOUR PREND UNE MISSION, EN COMMENÇANT PAR LE CAPITAINE.',
    'IL DEVRA REMPORTER LE PLI QUI CONTIENT CETTE CARTE.',
    'SI UN AUTRE JOUEUR LA REMPORTE, LA PLONGÉE EST RATÉE.',
  ]);
  d.shot('À 200 M, DEUX MISSIONS : LE LAGON 7 ET LE SABLE 4. LE CAPITAINE CHOISIT EN PREMIER.', { focus: '.ab-missions', mark: '.ab-mission' });
  d.shot('TU AS LE LAGON 9, LE PLUS FORT : TU PRENDS LE LAGON 7.', { same: true, focus: '.ab-missions', click: '.ab-mission[data-mission="B7"] button' });
  d.act(0, { type: 'draft', card: 'B7' });
  d.shot('À LÉA DE CHOISIR. IL NE RESTE QUE LE SABLE 4 : CE SERA SA MISSION.', { focus: '.ab-missions', mark: '.ab-mission[data-mission="Y4"]' });
  d.act(1, { type: 'draft', card: 'Y4' });
  d.shot('MISSIONS RÉPARTIES : CHAQUE PLAQUETTE PORTE LE NOM DE CELUI QUI DOIT GAGNER LA CARTE.', {
    focus: '.ab-missions', mark: '.ab-mission .ab-owner', toast: 'MISSIONS RÉPARTIES : TOI ENTAMES',
  });

  // -------------------------------------------------------------------------
  d.chapter('2 · JOUER LES PLIS', [
    'LE CAPITAINE ENTAME. CHACUN JOUE UNE CARTE, DANS L’ORDRE DE LA TABLE.',
    'FOURNIS LA COULEUR DEMANDÉE SI TU PEUX. SINON, JOUE CE QUE TU VEUX, SONAR COMPRIS.',
    'LE PLUS FORT SONAR GAGNE LE PLI ; SANS SONAR, LA PLUS FORTE CARTE DE LA COULEUR DEMANDÉE.',
    'LE GAGNANT DU PLI ENTAME LE SUIVANT.',
  ]);
  d.shot('À TOI D’ENTAMER : TU OUVRES AVEC UN PETIT CORAIL, LE 2.', { focus: ['.status', '.ab-hand'], click: '.ab-hand [data-card="R2"]' });
  d.act(0, { type: 'play', card: 'R2' });
  d.act(1, { type: 'play', card: 'R5' });
  d.shot('LÉA A DU CORAIL : ELLE DOIT FOURNIR. ELLE POSE SON 5.', { focus: '.ab-felt', mark: '.trick-slot[data-pid="p1"] .card' });
  d.act(2, { type: 'play', card: 'S1' });
  d.shot('MAX N’A PAS DE CORAIL : IL JOUE CE QU’IL VEUT… ET COUPE AVEC SON SONAR 1 !', {
    focus: '.ab-felt', mark: '.ab-felt .card.win', fx: { burst: '.ab-felt .card.win', colors: SONAR, shape: 'bubble' },
  });
  d.shot('UN SONAR BAT TOUTES LES COULEURS : LE PLI EST POUR MAX, QUI ENTAMERA LE SUIVANT.', { focus: ['.ab-felt', '.seats'], mark: '.seat[data-pid="p2"] .seat-stats' });

  // -------------------------------------------------------------------------
  d.chapter('3 · COMMUNIQUER', [
    'UNE FOIS PAR PLONGÉE, ENTRE DEUX PLIS, TU PEUX RÉVÉLER UNE CARTE (JAMAIS UN SONAR).',
    'ELLE DOIT ÊTRE TA PLUS HAUTE, TA PLUS BASSE OU TA SEULE DE SA COULEUR : TU LE DIS AVEC.',
    'AUCUNE AUTRE INFORMATION : PAS UN MOT SUR TES CARTES !',
  ]);
  d.shot('LE PLI EST FINI : C’EST LE MOMENT DE COMMUNIQUER. TU ALLUMES LE SONAR.', { focus: ['.ab-comm-bar', '.ab-hand'], click: '[data-comm]' });
  d.shot('SEULES S’ALLUMENT TES CARTES « MAX », « MIN » OU « SEULE » DE LEUR COULEUR.', { same: true, focus: '.ab-hand', mark: '.ab-hand .abc.playable' });
  d.shot('TU RÉVÈLES TON LAGON 9 : C’EST TA PLUS HAUTE CARTE DE LAGON.', { same: true, focus: '.ab-hand', click: '.ab-hand [data-card="B9"]' });
  d.act(0, { type: 'comm', card: 'B9', kind: 'high' });
  d.shot('TOUT L’ÉQUIPAGE REÇOIT LE MESSAGE : TU PEUX PRENDRE LE LAGON 7 QUE TU VISES.', {
    focus: '.my-zone .seat', mark: '.my-zone .ab-comm', toast: 'TOI : LAGON 9 EST SA PLUS HAUTE',
    fx: { burst: '.my-zone .ab-comm', colors: SONAR, shape: 'bubble' },
  });

  // -------------------------------------------------------------------------
  d.chapter('4 · RÉUSSIR OU RATER', [
    'GAGNER LE PLI QUI CONTIENT SA CARTE MISSION : LA MISSION EST RÉUSSIE.',
    'SI UN AUTRE QUE SON PROPRIÉTAIRE LA REMPORTE, LA PLONGÉE EST RATÉE.',
    'PLONGÉE RATÉE : ON REDISTRIBUE ET ON RETENTE LA MÊME PROFONDEUR, AVEC DE NOUVELLES MISSIONS.',
  ]);
  d.act(2, { type: 'play', card: 'B2' });
  d.shot('MAX ENTAME LE LAGON 2. TU DOIS FOURNIR DU LAGON : TU POSES TON 9.', { focus: ['.ab-felt', '.ab-hand'], click: '.ab-hand [data-card="B9"]' });
  d.act(0, { type: 'play', card: 'B9' });
  d.act(1, { type: 'play', card: 'B7' });
  d.shot('LÉA N’A QUE LE LAGON 7, ELLE DOIT LE FOURNIR. TON 9 REMPORTE LE PLI…', { focus: '.ab-felt', mark: '.ab-felt .card.win' });
  d.shot('…ET AVEC LUI LE LAGON 7 : TA MISSION EST RÉUSSIE !', {
    focus: '.ab-missions', mark: '.ab-mission[data-mission="B7"]', toast: 'MISSION LAGON 7 RÉUSSIE PAR TOI !',
    fx: { burst: '.ab-mission[data-mission="B7"]', colors: BUBBLES, shape: 'bubble' },
  });
  d.shot('À TOI D’ENTAMER. TU JOUES TON SABLE 2 POUR LAISSER LÉA GAGNER SON SABLE 4.', { focus: ['.status', '.ab-hand'], click: '.ab-hand [data-card="Y2"]' });
  d.act(0, { type: 'play', card: 'Y2' });
  d.act(1, { type: 'play', card: 'Y4' });
  d.act(2, { type: 'play', card: 'Y8' });
  d.shot('MAIS MAX DOIT FOURNIR DU SABLE, ET IL N’A QUE PLUS FORT : SON 8 PREND LE PLI.', { focus: '.ab-felt', mark: '.ab-felt .card.win', fx: 'shake' });
  d.shot('LE SABLE 4 EST TOMBÉ CHEZ MAX ET NON CHEZ LÉA : PLONGÉE RATÉE !', { focus: '.ab-missions', mark: '.ab-mission[data-mission="Y4"]', fx: 'flash' });
  d.shot('PAS DE PANIQUE : ON REDISTRIBUE ET ON RETENTE LES 200 M.', { same: true, focus: '.ab-end', click: '[data-next]' });
  d.act(0, { type: 'next' });
  d.shot('NOUVELLES MAINS, NOUVELLES MISSIONS : TENTATIVE 2, À LA MÊME PROFONDEUR.', {
    focus: ['.g-head', '.ab-gauge'], mark: '.g-head .muted', toast: 'PLONGÉE VERS 200 M · TENTATIVE 2',
  });

  // -------------------------------------------------------------------------
  d.chapter('LES JETONS D’ORDRE', [
    'DÈS 400 M, LES MISSIONS À JETON 1 PUIS 2 SE RÉUSSISSENT DANS CET ORDRE. LE JETON 3 ARRIVE À 1000 M.',
    'DÈS 700 M, LE JETON Ω : CETTE MISSION DOIT ÊTRE LA TOUTE DERNIÈRE.',
    'LES MISSIONS SANS JETON SE FONT QUAND ON VEUT.',
  ]);
  d.start({ players: 3, options: { goal: 10 }, seed: 7 });
  rig(d.s, {
    depth: 7,
    dives: 9,
    out: 'G5',
    hands: [['R6', 'G2', 'Y5'], ['B4', 'R1', 'Y9'], ['G7', 'R2', 'Y1']],
    missions: [['R6', '1', 'p0'], ['B4', '2', 'p1'], ['G7', 'O', 'p2'], ['Y3', null, 'p0', true]],
    phase: 'play',
    captain: 'p1',
    turn: 'p1',
    won: [4, 3, 3],
  });
  d.shot('À 700 M, 4 MISSIONS. LES JETONS 1 ET 2 FIXENT L’ORDRE, Ω PASSE EN TOUT DERNIER.', { focus: '.ab-missions', mark: '.ab-token' });
  d.shot('LA MISSION SANS JETON, LE SABLE 3, EST DÉJÀ FAITE : ELLE POUVAIT L’ÊTRE À TOUT MOMENT.', { focus: '.ab-missions', mark: '.ab-mission[data-mission="Y3"]' });
  d.act(1, { type: 'play', card: 'B4' });
  d.act(2, { type: 'play', card: 'R2' });
  d.shot('LÉA ENTAME SON LAGON 4 (MISSION 2). TU N’AS PAS DE LAGON : TU TE DÉFAUSSES DE TON ALGUE 2.', {
    focus: ['.ab-felt', '.ab-hand'], click: '.ab-hand [data-card="G2"]',
  });
  d.act(0, { type: 'play', card: 'G2' });
  d.shot('LÉA GAGNE BIEN SA MISSION 2… MAIS LA MISSION 1 N’EST PAS FAITE : PLONGÉE RATÉE !', {
    focus: '.ab-missions', mark: ['.ab-mission[data-mission="B4"]', '.ab-mission[data-mission="R6"]'], fx: 'shake',
  });
  d.shot('IL FALLAIT D’ABORD QUE TU REMPORTES TON CORAIL 6, LA MISSION 1.', { focus: '.ab-end', mark: '.ab-end p' });

  // -------------------------------------------------------------------------
  d.chapter('LA FIN DE LA PARTIE', [
    'PLONGÉE RÉUSSIE : ON DESCEND DE 100 M, AVEC PLUS DE MISSIONS.',
    'MISSIONS : 1 À 100 M, 2 DE 200 À 300 M, 3 DE 400 À 600 M, 4 DE 700 À 900 M, 5 AU-DELÀ.',
    'ATTEINDRE LA PROFONDEUR CHOISIE AU DÉPART (DE 500 À 2000 M) : TOUT L’ÉQUIPAGE GAGNE.',
  ]);
  d.start({ players: 3, options: { goal: 10 }, seed: 11 });
  rig(d.s, {
    depth: 2,
    dives: 3,
    attempt: 2,
    out: 'Y7',
    hands: [['G2'], ['G8'], ['G6']],
    missions: [['R3', null, 'p0', true], ['G8', null, 'p1']],
    phase: 'play',
    captain: 'p2',
    turn: 'p0',
    won: [5, 4, 3],
  });
  d.shot('DERNIER PLI DE LA TENTATIVE 2 À 200 M. LÉA DOIT ENCORE GAGNER SON ALGUE 8.', { focus: ['.ab-missions', '.ab-felt'], mark: '.ab-mission[data-mission="G8"]' });
  d.shot('TU JOUES TON ALGUE 2, TROP FAIBLE POUR LUI VOLER LE PLI.', { same: true, focus: ['.ab-felt', '.ab-hand'], click: '.ab-hand [data-card="G2"]' });
  d.act(0, { type: 'play', card: 'G2' });
  d.act(1, { type: 'play', card: 'G8' });
  d.act(2, { type: 'play', card: 'G6' });
  d.shot('L’ALGUE 8 DE LÉA L’EMPORTE : TOUTES LES MISSIONS SONT RÉUSSIES !', { focus: '.ab-end', mark: '.ab-end-title', fx: { rain: 'bubbles' } });
  d.shot('CAP SUR 300 M : LE SOUS-MARIN DESCEND D’UN CRAN.', { same: true, focus: '.ab-end', click: '[data-next]' });
  d.act(0, { type: 'next' });
  d.shot('PLUS ON DESCEND, PLUS IL Y A DE MISSIONS. L’EAU S’ASSOMBRIT…', { focus: '.ab-gauge', mark: '.ab-g-sub', toast: 'PLONGÉE VERS 300 M · TENTATIVE 1' });

  // la dernière plongée : 1000 M, il ne reste que la mission Ω
  rig(d.s, {
    depth: 10,
    dives: 14,
    out: 'B3',
    hands: [['G6'], ['G2'], ['G4']],
    missions: [['R4', '1', 'p1', true], ['B6', '2', 'p0', true], ['Y8', '3', 'p2', true], ['R9', null, 'p1', true], ['G6', 'O', 'p0']],
    phase: 'play',
    captain: 'p1',
    turn: 'p0',
    won: [4, 5, 3],
  });
  d.shot('1000 M, DERNIER PLI DE LA DERNIÈRE PLONGÉE : IL NE RESTE QUE TA MISSION Ω.', { focus: '.ab-missions', mark: '.ab-mission[data-mission="G6"]' });
  d.shot('TU ENTAMES TON ALGUE 6 : PERSONNE NE PEUT LA BATTRE.', { same: true, focus: ['.ab-felt', '.ab-hand'], click: '.ab-hand [data-card="G6"]' });
  d.act(0, { type: 'play', card: 'G6' });
  d.act(1, { type: 'play', card: 'G2' });
  d.act(2, { type: 'play', card: 'G4' });
  d.shot('MISSION Ω RÉUSSIE : LES ABYSSES SONT ATTEINTES. TOUT L’ÉQUIPAGE A GAGNÉ !', { focus: ['.ab-gauge', '.ab-missions'], mark: '.ab-g-sub', fx: 'confetti', ms: 5600 });
};
