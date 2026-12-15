// Règles en vidéo de MUTINERIE : une vraie partie à 5 marins, rôles choisis pour montrer chaque règle.
// TOI = loyal, LÉA = vigie, MAX et NOA = mutins, ZOÉ = loyale. Le lecteur filme parfois l'écran d'un autre
// joueur (option as) pour montrer ce que voient les rôles cachés.

const ROLES = ['loyal', 'vigie', 'mutin', 'loyal', 'mutin'];
const seat = (pid) => `.mu-seat[data-pid="${pid}"]`;

function rig(s, roles, captain) {
  s.players.forEach((p, i) => { p.role = roles[i]; });
  s.captain = captain;
}

// fait voter tout le monde : yes = liste des indices qui votent POUR
function voteAll(d, n, yes) {
  for (let i = 0; i < n; i++) d.act(i, { type: 'vote', yes: yes.includes(i) });
}

module.exports = (d) => {
  d.start({ players: 5, options: { vigie: 1 } });
  rig(d.s, ROLES, 4); // NOA tient le tricorne pendant la présentation des rôles

  // -------------------------------------------------------------------------
  d.chapter('LE BUT DU JEU', [
    'LES LOYAUX, MAJORITAIRES, VEULENT MENER 3 EXPÉDITIONS À BIEN.',
    'LES MUTINS, CACHÉS PARMI EUX, VEULENT EN FAIRE RATER 3.',
    'LA TRAVERSÉE COMPTE AU PLUS 5 EXPÉDITIONS : LE PREMIER CAMP À 3 L’EMPORTE.',
  ]);
  d.shot('MUTINERIE : DE 5 À 10 MARINS À BORD D’UN TROIS-MÂTS… ET DES MUTINS SE CACHENT PARMI EUX.', { ms: 3600 });
  d.shot('EN DÉBUT DE PARTIE, TON RÔLE SECRET S’AFFICHE. ICI, TU ES LOYAL.', { focus: '.mu-role', mark: '.mu-role-title' });
  d.shot('LIS-LE, PUIS CACHE-LE : PERSONNE NE DOIT VOIR TON ÉCRAN.', { same: true, focus: '.mu-role', click: '[data-ack]' });
  d.shot('LA CARTE AU TRÉSOR : 5 ÎLES, 5 EXPÉDITIONS. SOUS CHAQUE ÎLE, LE NOMBRE DE MARINS À ENVOYER.', { same: true, focus: '.mu-map', mark: '.mu-isle-lbl' });
  d.shot('3 COFFRES REMPLIS ET LES LOYAUX GAGNENT. 3 BARILS QUI SAUTENT ET LES MUTINS PRENNENT LE NAVIRE.', {
    same: true, focus: '.mu-tally', mark: ['.mu-ok-side', '.mu-ko-side'], ms: 5200,
  });

  // -------------------------------------------------------------------------
  d.chapter('LES RÔLES CACHÉS', [
    'LOYAUX CONTRE MUTINS : 2 MUTINS À 5 OU 6 JOUEURS, 3 DE 7 À 9, 4 À 10.',
    'LES MUTINS SE CONNAISSENT. LES LOYAUX NE SAVENT RIEN.',
    'OPTION VIGIE : UN LOYAL CONNAÎT LES MUTINS, MAIS EUX NE SAVENT PAS QUI IL EST.',
  ]);
  d.shot('TOI, TU ES LOYAL : TU NE SAIS RIEN DES AUTRES. À TOI DE DÉMASQUER LES MUTINS PAR LEURS CHOIX.', { focus: ['.mu-role', '.mu-seats'], ms: 5000 });
  d.shot('VOICI L’ÉCRAN DE MAX : IL EST MUTIN, ET IL SAIT QUE NOA EST SON COMPLICE.', { as: 2, focus: '.mu-role', mark: '.mu-role-title' });
  d.shot('MAX CACHE SON RÔLE DÈS QU’IL L’A LU…', { same: true, focus: '.mu-role', click: '[data-ack]' });
  d.shot('« VOIR MON RÔLE » LE RÉAFFICHE EN BANDEAU QUAND TU EN AS BESOIN…', { same: true, focus: '.mu-role', click: '[data-toggle-role]' });
  d.shot('…ET LES COMPLICES DE MAX SONT MARQUÉS SUR LEURS SIÈGES. SEUL LUI LE VOIT.', { same: true, focus: '.mu-seats', mark: `${seat('p4')} .mu-tag.role-mutin`, ms: 4800 });
  d.shot('L’ÉCRAN DE LÉA : ELLE EST LA VIGIE. LOYALE, ELLE CONNAÎT LES MUTINS ET DOIT GUIDER SANS SE TRAHIR.', { as: 1, focus: '.mu-role', mark: '.mu-role-title', ms: 5200 });

  // -------------------------------------------------------------------------
  d.s.captain = 0;
  d.chapter('1 · LE CAPITAINE CHOISIT', [
    'LE CAPITAINE CHANGE À CHAQUE PROPOSITION, À TOUR DE RÔLE.',
    'IL CHOISIT LE NOMBRE DE MARINS INDIQUÉ SUR LA CARTE, LUI COMPRIS S’IL LE VEUT.',
    'PUIS IL PROPOSE CET ÉQUIPAGE AU VOTE DE TOUT LE NAVIRE.',
  ]);
  d.shot('LE TRICORNE DÉSIGNE LE CAPITAINE. CE TOUR-CI, C’EST TOI : IL FAUT 2 MARINS POUR L’EXPÉDITION 1.', {
    focus: ['.status', '.mu-seats'], mark: ['.mu-hat', '.mu-isle[data-quest="0"]'], ms: 5000,
  });
  d.shot('TU PEUX T’INCLURE : CLIQUE SUR TON PROPRE SIÈGE…', { same: true, focus: '.mu-seats', click: seat('p0') });
  d.shot('…PUIS SUR CELUI DE ZOÉ. L’ÉQUIPAGE EST COMPLET : 2/2.', { same: true, focus: ['.mu-seats', '.mu-pad'], click: seat('p3') });
  d.shot('PROPOSE CET ÉQUIPAGE : TOUT LE NAVIRE VA VOTER.', { same: true, focus: ['.mu-pad', '.mu-seats'], click: '[data-propose]' });
  d.act(0, { type: 'propose', crew: ['p0', 'p3'] });

  // -------------------------------------------------------------------------
  d.chapter('2 · TOUT LE MONDE VOTE', [
    'TOUT LE MONDE VOTE POUR OU CONTRE L’ÉQUIPAGE PROPOSÉ, MÊME CEUX QUI RESTENT À BORD.',
    'LES VOTES SONT RÉVÉLÉS QUAND TOUS ONT VOTÉ. D’ICI LÀ, ON PEUT CHANGER D’AVIS.',
    'PLUS DE LA MOITIÉ DE POUR : L’ÉQUIPAGE PART. SINON, LE CAPITAINE SUIVANT PROPOSE.',
  ]);
  d.shot('L’ÉQUIPAGE PROPOSÉ S’AFFICHE : TOI ET ZOÉ. CHACUN VOTE AVEC SES JETONS.', { focus: ['.mu-crew-line', '.mu-votes'], mark: '.mu-crew-line b' });
  d.shot('TU VOTES POUR : LE DOUBLON D’OR.', { same: true, focus: ['.mu-crew-line', '.mu-votes'], click: '[data-vote="1"]' });
  d.act(0, { type: 'vote', yes: true });
  d.act(1, { type: 'vote', yes: true });
  d.act(4, { type: 'vote', yes: false });
  d.shot('LES VOTES RESTENT FACE CACHÉE : ON VOIT SEULEMENT QUI A DÉJÀ VOTÉ.', { focus: '.mu-seats', mark: [`${seat('p1')} .mu-tok`, `${seat('p4')} .mu-tok`] });
  d.act(2, { type: 'vote', yes: false });
  d.act(3, { type: 'vote', yes: true });
  d.shot('TOUS ONT VOTÉ : LES JETONS SE RETOURNENT. 3 POUR SUR 5, C’EST LA MAJORITÉ : L’ÉQUIPAGE PART !', {
    focus: '.mu-seats', mark: [`${seat('p2')} .mu-tok`, `${seat('p4')} .mu-tok`], toast: 'ÉQUIPAGE ACCEPTÉ (3 POUR) : EN ROUTE !', ms: 5400,
  });

  // -------------------------------------------------------------------------
  d.chapter('3 · L’EXPÉDITION', [
    'CHAQUE MEMBRE DE L’ÉQUIPAGE JOUE EN SECRET UNE CARTE : RÉUSSITE OU SABOTAGE.',
    'LES LOYAUX NE PEUVENT JOUER QUE RÉUSSITE. LES MUTINS CHOISISSENT.',
    'UN SEUL SABOTAGE FAIT RATER L’EXPÉDITION. LES CARTES SONT MÉLANGÉES : ON NE SAIT PAS QUI A SABOTÉ.',
  ]);
  d.shot('EN EXPÉDITION, DEUX CARTES T’ATTENDENT : RÉUSSITE OU SABOTAGE. PERSONNE NE VOIT TON CHOIX.', { focus: '.mu-cards' });
  d.shot('TU ES LOYAL : TU JOUES RÉUSSITE. LE JEU REFUSE QU’UN LOYAL SABOTE.', { same: true, focus: '.mu-cards', click: '[data-card="ok"]' });
  d.act(0, { type: 'play', card: 'ok' });
  d.act(3, { type: 'play', card: 'ok' });
  d.shot('CARTES RÉVÉLÉES, MÉLANGÉES : AUCUN SABOTAGE. LA PREMIÈRE ÎLE EST CONQUISE, UN COFFRE SE REMPLIT !', {
    focus: ['.mu-felt', '.mu-last'], mark: ['.mu-isle[data-quest="0"]', '.mu-chest.full'], ms: 5200,
  });
  d.act(1, { type: 'propose', crew: ['p1', 'p2', 'p3'] });
  voteAll(d, 5, [0, 1, 2, 3]);
  d.act(1, { type: 'play', card: 'ok' });
  d.act(3, { type: 'play', card: 'ok' });
  d.shot('EXPÉDITION 2 : LÉA EMMÈNE MAX ET ZOÉ. SUR L’ÉCRAN DE MAX, LE MUTIN, LA CARTE SABOTAGE EST PERMISE…', { as: 2, focus: ['.mu-crew-line', '.mu-cards'], ms: 5000 });
  d.shot('…ET IL LA JOUE, EN SECRET.', { same: true, focus: '.mu-cards', click: '[data-card="sabo"]' });
  d.act(2, { type: 'play', card: 'sabo' });
  d.shot('UN SEUL SABOTAGE SUFFIT : L’EXPÉDITION 2 EST RATÉE, UN BARIL SAUTE. MAIS QUI, DE LÉA, MAX OU ZOÉ, A SABOTÉ ?', {
    focus: ['.mu-felt', '.mu-last'], mark: ['.mu-last', '.mu-keg.blown'], ms: 5600,
  });

  // -------------------------------------------------------------------------
  d.chapter('LES REFUS ET LA POUDRE', [
    'CHAQUE ÉQUIPAGE REFUSÉ FAIT BRÛLER LA MÈCHE D’UN CRAN, ET LE CAPITAINE SUIVANT PROPOSE.',
    '5 REFUS D’AFFILÉE : LA POUDRE EXPLOSE, LES MUTINS GAGNENT.',
    'DÈS QU’UN ÉQUIPAGE PART, LA MÈCHE REVIENT À ZÉRO.',
  ]);
  d.shot('MAX EST CAPITAINE. IL PROPOSE DE PARTIR… AVEC NOA. VOYONS LE VOTE.', { focus: ['.status', '.mu-seats'], mark: seat('p2') });
  d.act(2, { type: 'propose', crew: ['p2', 'p4'] });
  voteAll(d, 5, [2, 4]);
  d.shot('3 CONTRE : REFUSÉ ! LA MÈCHE BRÛLE D’UN CRAN ET LE TRICORNE PASSE À ZOÉ.', { focus: ['.mu-powder', '.mu-seats'], mark: '.mu-powder', ms: 4800 });
  d.shot('LE JOURNAL DE BORD GARDE TOUS LES VOTES : QUI A VOTÉ QUOI. LES DEUX SEULS POUR VENAIENT DE MAX ET NOA…', {
    same: true, focus: '.mu-log', click: '.mu-log summary', ms: 5600,
  });
  d.s.refusals = 4;
  d.shot('ATTENTION : À 4 REFUS D’AFFILÉE, LA FLAMME TOUCHE LE BARIL. UN REFUS DE PLUS ET LA POUDRE EXPLOSE !', { focus: '.mu-powder', mark: '.mu-bomb', ms: 5000 });

  // -------------------------------------------------------------------------
  const saved = structuredClone(d.s);
  d.chapter('CAS PARTICULIERS', [
    'DÈS 7 JOUEURS, LA 4E EXPÉDITION NE RATE QU’AVEC 2 SABOTAGES.',
    'CAPITAINE ABSENT : ON PASSE AU SUIVANT. VOTE OU CARTE D’UN ABSENT : POUR, OU RÉUSSITE.',
  ]);
  d.start({ players: 7, options: { vigie: 1 } });
  rig(d.s, ['loyal', 'vigie', 'mutin', 'loyal', 'mutin', 'loyal', 'mutin'], 3);
  d.shot('À 7 MARINS OU PLUS, L’ÎLE 4 PORTE UN AVERTISSEMENT : IL FAUT 2 SABOTAGES POUR LA FAIRE RATER.', {
    focus: '.mu-map', mark: '.mu-isle[data-quest="3"]', ms: 5000,
  });
  d.offline(3);
  d.shot('ZOÉ EST CAPITAINE MAIS ABSENTE ? CE BOUTON PASSE LE TRICORNE AU SUIVANT POUR NE PAS BLOQUER.', { focus: ['.actions-row', '.status'], click: '[data-afk]', ms: 5000 });
  d.offline(3, false);
  d.s = saved;

  // -------------------------------------------------------------------------
  d.chapter('LA FIN DE LA PARTIE', [
    '3 EXPÉDITIONS RÉUSSIES : LES LOYAUX GAGNENT…',
    '…SAUF AVEC LA VIGIE : LES MUTINS DÉSIGNENT ALORS UN MARIN. SI C’EST LA VIGIE, ILS VOLENT LA VICTOIRE.',
    '3 EXPÉDITIONS SABOTÉES OU 5 REFUS D’AFFILÉE : LES MUTINS GAGNENT.',
  ]);
  d.act(3, { type: 'propose', crew: ['p0', 'p3'] });
  voteAll(d, 5, [0, 1, 3]);
  d.shot('ZOÉ T’EMMÈNE : 3 POUR, L’ÉQUIPAGE PART ET LA MÈCHE REVIENT À ZÉRO.', { focus: ['.mu-powder', '.mu-crew-line'], mark: '.mu-powder' });
  d.act(0, { type: 'play', card: 'ok' });
  d.act(3, { type: 'play', card: 'ok' });
  d.shot('DEUXIÈME RÉUSSITE ! LE NAVIRE MÈNE 2 À 1.', { focus: '.mu-felt', mark: '.mu-isle[data-quest="2"]' });
  d.act(4, { type: 'propose', crew: ['p0', 'p3', 'p4'] });
  voteAll(d, 5, [2, 4]);
  d.act(0, { type: 'propose', crew: ['p0', 'p1', 'p3'] });
  voteAll(d, 5, [0, 1, 3]);
  d.act(0, { type: 'play', card: 'ok' });
  d.act(1, { type: 'play', card: 'ok' });
  d.act(3, { type: 'play', card: 'ok' });
  d.shot('NOA S’EST FAIT REFUSER SON ÉQUIPAGE, LE TIEN EST PARTI : 3 RÉUSSITES ! MAIS LA VIGIE EST EN JEU…', { focus: ['.mu-felt', '.status'], ms: 5200 });
  d.shot('DERNIÈRE CHANCE DES MUTINS : SUR L’ÉCRAN DE MAX, ILS DÉSIGNENT CELUI QU’ILS CROIENT ÊTRE LA VIGIE.', { as: 2, focus: ['.status', '.mu-seats'], ms: 5000 });
  d.shot('MAX SOUPÇONNE ZOÉ ET LA DÉSIGNE. UN SEUL ESSAI !', { same: true, focus: ['.mu-seats', '.mu-pad'], click: seat('p3') });
  d.shot('IL ACCUSE…', { same: true, focus: ['.mu-pad', '.mu-seats'], click: '[data-accuse]' });
  d.act(2, { type: 'accuse', target: 'p3' });
  d.shot('RATÉ : ZOÉ N’ÉTAIT PAS LA VIGIE. LES LOYAUX GARDENT LE NAVIRE : VICTOIRE !', { focus: '.mu-final', fx: 'confetti', ms: 4800 });
  d.shot('À LA FIN, TOUS LES RÔLES SONT RÉVÉLÉS : LÉA ÉTAIT LA VIGIE, MAX ET NOA LES MUTINS.', { focus: '.mu-final .results', ms: 5000 });
};
