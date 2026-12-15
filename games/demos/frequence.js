// Règles en vidéo de FRÉQUENCE : une vraie partie, cibles et spectres choisis pour montrer chaque règle.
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

const GOLD = ['#fff3c4', '#ffcd75', '#f09a3c', '#ffffff'];

module.exports = (d) => {
  // -------------------------------------------------------------------------
  // Partie coopérative à 4 : LÉA émet la première, puis MAX, ZOÉ, TOI…
  d.start({ players: 4, options: { mode: 0, rounds: 6 }, seed: 4 });
  d.s.emitter = 'p1';
  d.s.next = 2;
  tune(d.s, 'GLACÉ', 78);

  d.chapter('LE BUT DU JEU', [
    'UN ÉMETTEUR CONNAÎT UNE FRÉQUENCE SECRÈTE, CACHÉE ENTRE LES DEUX EXTRÊMES D’UN SPECTRE.',
    'IL DONNE UN INDICE ; LES AUTRES TOURNENT L’AIGUILLE POUR LA RETROUVER.',
    'PLUS L’AIGUILLE TOMBE PRÈS DE LA CIBLE, PLUS ON MARQUE.',
  ]);
  d.shot('FRÉQUENCE : UN JEU D’ONDES ET D’INTUITION, DE 2 À 10 JOUEURS, SUR UN VIEUX POSTE DE RADIO.', { ms: 3600 });
  d.shot('EN HAUT, LE SPECTRE : DEUX EXTRÊMES OPPOSÉS. ICI, DE GLACÉ À BRÛLANT.', { focus: '.fq-ends', mark: ['.fq-left', '.fq-right'] });
  d.shot('ENTRE LES DEUX, LE CADRAN VA DE 0 À 100. LA CIBLE SECRÈTE S’Y CACHE QUELQUE PART.', { focus: '.fq-window' });
  d.shot('EN COOP, TOUT LE MONDE JOUE ENSEMBLE : LES POINTS S’AJOUTENT AU SCORE COMMUN.', { focus: '.fq-scores', mark: '.fq-counter' });

  // -------------------------------------------------------------------------
  d.chapter('1 · ÉMETTRE UN INDICE', [
    'À CHAQUE MANCHE, UN ÉMETTEUR (À TOUR DE RÔLE) VOIT LA CIBLE SECRÈTE.',
    'IL ÉCRIT UN INDICE LIBRE QUI, SELON LUI, TOMBE À CET ENDROIT DU SPECTRE.',
    'NI NOMBRE NI COMMENTAIRE ! IL PEUT CHANGER DE SPECTRE UNE FOIS PAR MANCHE.',
  ]);
  d.shot('CETTE MANCHE, C’EST LÉA QUI ÉMET : SON VOYANT ON AIR EST ALLUMÉ. ELLE SEULE VOIT LA CIBLE.', { focus: '.fq-scores', mark: '.fq-member.em' });
  d.shot('SUR L’ÉCRAN DE LÉA, LA CIBLE APPARAÎT : 78, ENTOURÉE DE SES ZONES DE POINTS.', { as: 1, focus: '.fq-window', mark: '.fq-secret' });
  d.shot('AU CENTRE 4 POINTS, PUIS 3, PUIS 2. PLUS LOIN, PLUS RIEN.', { as: 1, focus: ['.fq-window', '.fq-readout'], mark: '.fq-legend' });
  d.shot('SPECTRE TROP DIFFICILE ? L’ÉMETTEUR PEUT EN TIRER UN AUTRE, UNE SEULE FOIS.', { as: 1, focus: '.fq-controls', mark: '[data-act="reroll"]' });
  d.shot('78 SUR GLACÉ ↔ BRÛLANT… LÉA ÉCRIT SON INDICE : « UN BAIN CHAUD ».', { as: 1, focus: '.fq-controls', type: ['[data-clue]', 'UN BAIN CHAUD'], ms: 4200 });
  d.shot('ET ELLE L’ENVOIE SUR LES ONDES.', { as: 1, same: true, focus: '.fq-controls', click: '[data-act="clue"]', ms: 2400 });
  d.act(1, { type: 'clue', clue: 'UN BAIN CHAUD' });

  // -------------------------------------------------------------------------
  d.chapter('2 · RÉGLER ENSEMBLE', [
    'TOUS LES AUTRES TOURNENT LE MÊME BOUTON, EN DIRECT : GLISSER L’AIGUILLE, OU FLÈCHES ← →.',
    'DISCUTEZ, ARGUMENTEZ : L’AIGUILLE EST COMMUNE À TOUS.',
    'L’ÉMETTEUR, LUI, NE TOUCHE À RIEN ET SE TAIT.',
  ]);
  d.shot('L’INDICE S’ALLUME SUR L’AFFICHEUR : « UN BAIN CHAUD ». À VOUS DE TROUVER LA FRÉQUENCE.', {
    focus: ['.fq-display', '.fq-window'], mark: '.fq-display', fx: { ring: '.fq-display', color: '#ffcd75' },
  });
  d.act(2, { type: 'dial', pos: 60 });
  d.shot('MAX TOURNE LE BOUTON LE PREMIER : 60. TOUT LE MONDE VOIT L’AIGUILLE BOUGER.', { focus: ['.fq-window', '.fq-readout'], mark: '.fq-turner' });
  d.shot('À TOI : GLISSE L’AIGUILLE AU DOIGT OU À LA SOURIS, OU UTILISE LES FLÈCHES.', { focus: ['.fq-window', '.fq-nudge'], point: '.fq-dial' });
  d.shot('UN BAIN CHAUD, C’EST PLUS CHAUD QUE ÇA : +5 !', { same: true, focus: ['.fq-window', '.fq-nudge'], click: '[data-act="nudge"][data-d="5"]', ms: 2600 });
  d.act(0, { type: 'dial', pos: 65 });
  d.act(0, { type: 'dial', pos: 70 });
  d.shot('TU POUSSES JUSQU’À 70. LE VUMÈTRE ET LE BOUTON D’ACCORD SUIVENT.', { focus: ['.fq-window', '.fq-deck'], mark: '.fq-readout' });
  d.act(3, { type: 'dial', pos: 75 });
  d.shot('ZOÉ AFFINE À 75. PAS UN MOT DE LÉA : L’ÉMETTEUR NE COMMENTE JAMAIS LE RÉGLAGE.', { focus: ['.fq-window', '.fq-readout'], mark: '.fq-turner' });

  // -------------------------------------------------------------------------
  d.chapter('3 · VERROUILLER ET RÉVÉLER', [
    'QUAND VOUS ÊTES D’ACCORD, N’IMPORTE QUEL RÉGLEUR VERROUILLE L’AIGUILLE.',
    'LA CIBLE EST ALORS RÉVÉLÉE, AVEC SES ZONES DE POINTS AUTOUR.',
  ]);
  d.shot('TOUT LE MONDE EST D’ACCORD SUR 75 ? ON VERROUILLE.', { focus: ['.fq-window', '.fq-nudge'], point: '[data-act="lock"]' });
  d.shot('CLAC ! L’AIGUILLE NE BOUGE PLUS.', { same: true, focus: ['.fq-window', '.fq-nudge'], click: '[data-act="lock"]', ms: 2400 });
  d.act(0, { type: 'lock' });
  d.shot('LES SECTEURS S’ALLUMENT AUTOUR DE LA CIBLE : 78. L’AIGUILLE EST À 75, À 3 D’ÉCART.', {
    focus: '.fq-window', mark: '.fq-readout', fx: { burst: '.fq-dial', colors: GOLD, shape: 'star' }, ms: 4600,
  });
  d.shot('EN PLEIN DANS LA ZONE CENTRALE : 4 POINTS !', { focus: '.fq-result', mark: '.fq-result b', fx: { rain: 'stars', ms: 1400 } });
  d.shot('LE SCORE COMMUN GRIMPE, ET LE VUMÈTRE DE RÉCEPTION AVEC LUI.', { focus: '.fq-scores', mark: ['.fq-counter', '.fq-rx'] });

  // -------------------------------------------------------------------------
  d.chapter('LES POINTS', [
    'ÉCART DE 3 OU MOINS : 4 POINTS. JUSQU’À 8 : 3 POINTS. JUSQU’À 13 : 2 POINTS.',
    'AU-DELÀ DE 13 D’ÉCART : FRITURE SUR LA LIGNE, 0 POINT.',
    'À CHAQUE MANCHE, L’ÉMETTEUR CHANGE ET UN NOUVEAU SPECTRE EST TIRÉ.',
  ]);
  d.shot('LA MANCHE EST FINIE : N’IMPORTE QUI PASSE À LA SUIVANTE.', { focus: '.fq-controls', click: '[data-act="next"]', ms: 2800 });
  d.act(0, { type: 'next' });
  tune(d.s, 'MINUSCULE', 22);
  d.act(2, { type: 'clue', clue: 'UN CHAT' });
  d.shot('MANCHE 2 : C’EST MAX QUI ÉMET, SUR MINUSCULE ↔ GIGANTESQUE. SON INDICE : « UN CHAT ».', { focus: ['.fq-scores', '.fq-ends'], mark: ['.fq-member.em', '.fq-display'] });
  d.act(1, { type: 'dial', pos: 45 });
  d.act(0, { type: 'dial', pos: 41 });
  d.act(3, { type: 'lock' });
  d.shot('CIBLE 22, AIGUILLE 41 : 19 D’ÉCART. AU-DELÀ DE 13, C’EST LA FRITURE : 0 POINT.', { focus: ['.fq-window', '.fq-result'], mark: '.fq-result', fx: 'shake', ms: 4600 });
  d.shot('LE JOURNAL D’ANTENNE GARDE CHAQUE MANCHE : INDICE, CIBLE, AIGUILLE ET POINTS.', { focus: '.fq-log', mark: '.fq-log-table' });

  // -------------------------------------------------------------------------
  // Partie en équipes : TOI et MAX (ONDES COURTES) contre LÉA et ZOÉ (ONDES LONGUES)
  d.start({ players: 4, options: { mode: 1 }, seed: 6 });
  d.s.activeTeam = 0;
  d.s.emitter = 'p2';
  d.s.next = [0, 0];
  tune(d.s, 'SILENCIEUX', 70);

  d.chapter('LE MODE ÉQUIPES', [
    'DÈS 4 JOUEURS : ONDES COURTES CONTRE ONDES LONGUES.',
    'LES ÉQUIPES JOUENT EN ALTERNANCE : UN ÉMETTEUR DE L’ÉQUIPE ACTIVE, SES COÉQUIPIERS RÈGLENT.',
    'APRÈS LE VERROUILLAGE, L’ÉQUIPE ADVERSE PARIE : CIBLE À GAUCHE OU À DROITE ?',
  ]);
  d.shot('EN ÉQUIPES, DEUX STATIONS S’AFFRONTENT : ONDES COURTES CONTRE ONDES LONGUES.', { focus: '.fq-teams' });
  d.shot('TU ES CHEZ ONDES COURTES AVEC MAX. VOTRE STATION EST À L’ANTENNE : MAX ÉMET.', { focus: '.fq-teams', mark: '.fq-team.team-0' });
  d.act(2, { type: 'clue', clue: 'UNE CANTINE' });
  d.shot('« UNE CANTINE », SUR SILENCIEUX ↔ ASSOURDISSANT. TOI SEUL RÈGLES POUR TON ÉQUIPE.', { focus: ['.fq-display', '.fq-window'], point: '.fq-dial' });
  d.act(0, { type: 'dial', pos: 62 });
  d.shot('PLUTÔT BRUYANT, UNE CANTINE : TU VERROUILLES À 62.', { focus: ['.fq-window', '.fq-nudge'], click: '[data-act="lock"]', ms: 3000 });
  d.act(0, { type: 'lock' });
  d.shot('VERROUILLÉ ! MAIS AVANT LA RÉVÉLATION, L’ÉQUIPE ADVERSE DOIT PARIER.', { focus: ['.fq-lamps', '.fq-window'], mark: ['.fq-lamp.l-lock', '.fq-lamp.l-bet'] });
  d.act(1, { type: 'bet', side: 'right' });
  d.shot('CIBLE 70 : 3 POINTS POUR TON ÉQUIPE. LÉA AVAIT PARIÉ À DROITE : +1 POUR ONDES LONGUES.', { focus: ['.fq-window', '.fq-result'], mark: '.fq-betres', ms: 5200 });
  d.shot('LES JAUGES DES STATIONS AVANCENT : LA PREMIÈRE ÉQUIPE À 10 POINTS GAGNE.', { focus: '.fq-teams', mark: ['.fq-team.team-0 .fq-meter', '.fq-team.team-1 .fq-meter'] });

  // -------------------------------------------------------------------------
  d.chapter('LE PARI GAUCHE / DROITE', [
    'QUAND L’AUTRE ÉQUIPE A VERROUILLÉ, LA TIENNE PARIE : LA CIBLE EST-ELLE À GAUCHE OU À DROITE DE L’AIGUILLE ?',
    'BON PARI : +1 POINT POUR TON ÉQUIPE.',
    'SI L’AIGUILLE TOMBE DANS LA ZONE À 4 POINTS, IL N’Y A PAS DE PARI.',
  ]);
  d.act(0, { type: 'next' });
  tune(d.s, 'TIMIDE', 30);
  d.act(1, { type: 'clue', clue: 'UN BIBLIOTHÉCAIRE' });
  d.act(3, { type: 'dial', pos: 40 });
  d.act(3, { type: 'lock' });
  d.shot('À ONDES LONGUES DE JOUER : LÉA ÉMET « UN BIBLIOTHÉCAIRE », ZOÉ VERROUILLE SUR 40.', { focus: ['.fq-display', '.fq-window'], mark: '.fq-display' });
  d.shot('À TON ÉQUIPE DE PARIER : LA CIBLE EST-ELLE PLUS À GAUCHE, OU PLUS À DROITE ?', { focus: ['.fq-window', '.fq-bet'], mark: '.fq-bet' });
  d.shot('UN BIBLIOTHÉCAIRE, C’EST PLUTÔT TIMIDE… TU PARIES À GAUCHE.', { same: true, focus: ['.fq-window', '.fq-bet'], click: '[data-act="bet"][data-side="left"]', ms: 3000 });
  d.act(0, { type: 'bet', side: 'left' });
  d.shot('CIBLE 30 : BIEN VU ! +1 POUR TON ÉQUIPE. ONDES LONGUES MARQUE 2 POINTS (10 D’ÉCART).', {
    focus: ['.fq-window', '.fq-result'], mark: '.fq-betres', fx: { burst: '.fq-betres', colors: ['#a7f070', '#ffcd75', '#ffffff'], shape: 'star' }, ms: 5200,
  });
  d.shot('AU JOURNAL, LA COLONNE PARI GARDE LA TRACE DES PARIS GAGNÉS (+1) ET PERDUS (0).', { focus: '.fq-log', mark: '.fq-log-table' });

  // -------------------------------------------------------------------------
  // Fin d'une partie coop : dernière manche
  d.start({ players: 4, options: { mode: 0, rounds: 6 }, seed: 8 });
  d.s.round = 6;
  d.s.score = 11;
  d.s.history = [
    { round: 1, left: 'GLACÉ', right: 'BRÛLANT', clue: 'UN BAIN CHAUD', emitter: 'p1', team: null, target: 78, dial: 76, pts: 4, bet: null, betOk: null },
    { round: 2, left: 'LENT', right: 'RAPIDE', clue: 'UN VÉLO', emitter: 'p2', team: null, target: 40, dial: 46, pts: 3, bet: null, betOk: null },
    { round: 3, left: 'MINUSCULE', right: 'GIGANTESQUE', clue: 'UN CHAT', emitter: 'p3', team: null, target: 22, dial: 41, pts: 0, bet: null, betOk: null },
    { round: 4, left: 'MOCHE', right: 'MAGNIFIQUE', clue: 'UN COUCHER DE SOLEIL', emitter: 'p0', team: null, target: 90, dial: 80, pts: 2, bet: null, betOk: null },
    { round: 5, left: 'SALÉ', right: 'SUCRÉ', clue: 'UNE CRÊPE', emitter: 'p1', team: null, target: 70, dial: 58, pts: 2, bet: null, betOk: null },
  ];
  d.s.emitter = 'p2';
  d.s.next = 3;
  tune(d.s, 'CALME', 88);

  d.chapter('LA FIN DE LA PARTIE', [
    'COOP : APRÈS LA DERNIÈRE MANCHE, IL FAUT 60 % DU SCORE MAXIMUM POUR GAGNER ENSEMBLE.',
    'ÉQUIPES : LA PREMIÈRE À 10 POINTS GAGNE. ÉGALITÉ À 10 OU PLUS : ON JOUE UNE MANCHE DE PLUS.',
  ]);
  d.shot('DERNIÈRE MANCHE ! 11 POINTS SUR 20 POSSIBLES. IL EN FAUT 15 POUR GAGNER.', { focus: ['.g-head', '.fq-scores'], mark: '.fq-counter' });
  d.act(2, { type: 'clue', clue: 'UNE COUR DE RÉCRÉ' });
  d.act(1, { type: 'dial', pos: 80 });
  d.act(0, { type: 'dial', pos: 85 });
  d.shot('« UNE COUR DE RÉCRÉ » SUR CALME ↔ CHAOTIQUE : TRÈS CHAOTIQUE ! TU VERROUILLES À 85.', { focus: ['.fq-display', '.fq-window', '.fq-nudge'], click: '[data-act="lock"]', ms: 4400 });
  d.act(0, { type: 'lock' });
  d.shot('CIBLE 88 : 4 POINTS ! 15 SUR 24, LE CAP DES 60 % EST ATTEINT : VICTOIRE COLLECTIVE !', { focus: ['.fq-window', '.fq-result'], fx: 'confetti', ms: 5400 });
  d.shot('LE JOURNAL D’ANTENNE RACONTE TOUTE LA SOIRÉE. FIN DES ÉMISSIONS… À LA PROCHAINE !', { focus: '.fq-log', fx: 'confetti' });
};
