// Règles en vidéo de COMPLOT : une vraie partie à trois, personnages choisis pour montrer chaque règle.

const ROLES = ['tresorier', 'empoisonneuse', 'corsaire', 'alchimiste', 'garde'];

// Pose une situation : hands[i] = personnages du joueur i ('garde!' = déjà révélé), gold[i] = son or.
// next = les prochaines cartes de la pioche (la transmutation pioche par le début).
function setup(s, hands, gold, { turn = 0, next = [] } = {}) {
  const pool = ROLES.flatMap((r) => [r, r, r]);
  const take = (r) => { const k = pool.indexOf(r); if (k < 0) throw new Error(`trop de ${r}`); pool.splice(k, 1); };
  s.players.forEach((p, i) => {
    p.cards = hands[i].map((c) => ({ role: c.replace('!', ''), revealed: c.endsWith('!') }));
    p.cards.forEach((c) => take(c.role));
    p.alive = p.cards.some((c) => !c.revealed);
    p.gold = p.alive ? gold[i] : 0;
  });
  next.forEach(take);
  s.deck = [...next, ...pool];
  s.turn = `p${turn}`;
  s.phase = 'action';
  s.pending = null;
  s.losses = [];
  s.winners = null;
}

const act = (action, target) => (target ? { type: 'action', action, target } : { type: 'action', action });
const PASS = { type: 'pass' };
const seatOf = (i) => `.cp-seat[data-pid="p${i}"]`;
const button = (id) => `.cp-act[data-act="${id}"]`;

module.exports = (d) => {
  d.start({ players: 3 });
  setup(d.s, [['garde', 'alchimiste'], ['corsaire', 'empoisonneuse'], ['tresorier', 'corsaire']], [2, 2, 2], { next: ['empoisonneuse', 'tresorier'] });

  // -------------------------------------------------------------------------
  d.chapter('LE BUT DU JEU', [
    'CHACUN A 2 PERSONNAGES CACHÉS (SES 2 INFLUENCES) ET 2 PIÈCES D’OR.',
    'PERDRE UNE INFLUENCE, C’EST RÉVÉLER UNE DE SES CARTES. SANS CARTE CACHÉE, ON QUITTE LA COUR.',
    'LE DERNIER JOUEUR EN JEU GAGNE.',
  ]);
  d.shot('COMPLOT : INTRIGUES À LA COUR, DE 2 À 6 JOUEURS. ON BLUFFE SUR SES PERSONNAGES.', { ms: 3600 });
  d.shot('TES DEUX PERSONNAGES : LE GARDE ROYAL ET L’ALCHIMISTE. TOI SEUL LES VOIS.', { focus: '.cp-zone' });
  d.shot('LES AUTRES CACHENT LES LEURS. TU VOIS LEUR OR ET LEURS INFLUENCES (LES GOUTTES DE CIRE).', { focus: '.cp-seats', mark: [`${seatOf(1)} .cp-row`, `${seatOf(2)} .cp-row`] });
  d.shot('CINQ PERSONNAGES EN TROIS EXEMPLAIRES. CE QUI N’EST PAS EN MAIN RESTE DANS LA PIOCHE.', { focus: '.cp-felt', mark: '.cp-deck' });
  d.shot('L’AIDE-MÉMOIRE RAPPELLE LE POUVOIR ET LE CONTRE DE CHAQUE PERSONNAGE.', { focus: '.cp-help' });

  // -------------------------------------------------------------------------
  d.chapter('1 · REVENU ET COLLECTE', [
    'À TON TOUR, TU FAIS UNE SEULE ACTION.',
    'REVENU : +1 OR. PERSONNE NE PEUT L’EMPÊCHER.',
    'COLLECTE : +2 OR. N’IMPORTE QUI PEUT LA CONTRER EN SE DISANT TRÉSORIER.',
  ]);
  d.shot('À TOI. LES ACTIONS LES PLUS SIMPLES NE DEMANDENT AUCUN PERSONNAGE.', { focus: '.cp-actions', mark: [button('revenu'), button('collecte')] });
  d.shot('REVENU : +1 PIÈCE D’OR, SANS RISQUE.', { same: true, focus: '.cp-actions', click: button('revenu') });
  d.act(0, act('revenu'));
  d.shot('TA BOURSE PASSE À 3 PIÈCES. C’EST AU TOUR DE LÉA.', { focus: ['.cp-zone .cp-seat', '.cp-seats'], mark: '.cp-zone .cp-gold' });
  d.act(1, act('collecte'));
  d.shot('LÉA DEMANDE LA COLLECTE : +2. QUICONQUE SE DIT TRÉSORIER PEUT LA CONTRER.', { focus: '.cp-felt', mark: '.cp-decree' });
  d.shot('TU N’AS PAS DE TRÉSORIER ET TU NE VEUX PAS BLUFFER : TU LAISSES PASSER.', { same: true, focus: '.cp-felt', click: '[data-pass]' });
  d.act(0, PASS);
  d.act(2, PASS);
  d.shot('MAX LAISSE PASSER AUSSI : LÉA EMPOCHE SES 2 PIÈCES.', { focus: '.cp-seats', mark: `${seatOf(1)} .cp-gold` });

  // -------------------------------------------------------------------------
  d.chapter('2 · ANNONCER UN PERSONNAGE', [
    'LES AUTRES ACTIONS SE RÉCLAMENT D’UN PERSONNAGE : IMPÔT (TRÉSORIER), PILLAGE (CORSAIRE), TRANSMUTATION (ALCHIMISTE), POISON (EMPOISONNEUSE).',
    'TU PEUX ANNONCER UN PERSONNAGE QUE TU N’AS PAS : C’EST DU BLUFF.',
    'SI PERSONNE NE CONTESTE, LE POUVOIR S’APPLIQUE.',
  ]);
  d.act(2, act('impot'));
  d.shot('MAX ANNONCE LE TRÉSORIER POUR L’IMPÔT (+3). LE SCEAU « ? » : DIT-IL VRAI ?', { focus: '.cp-felt', mark: '.cp-claimed' });
  d.shot('TU PEUX CONTESTER OU LAISSER PASSER. CETTE FOIS, TU LAISSES PASSER.', { same: true, focus: '.cp-felt', click: '[data-pass]' });
  d.act(0, PASS);
  d.act(1, PASS);
  d.shot('PERSONNE N’A CONTESTÉ : MAX PREND 3 PIÈCES.', { focus: '.cp-seats', mark: `${seatOf(2)} .cp-gold` });
  d.shot('À TOI. CHAQUE BOUTON DIT « TU L’AS » OU « BLUFF » SELON TES CARTES.', { focus: '.cp-actions', mark: [button('transmutation'), button('impot')] });
  d.shot('TU AS L’ALCHIMISTE : TRANSMUTATION, EN TOUTE HONNÊTETÉ.', { same: true, focus: '.cp-actions', click: button('transmutation') });
  d.act(0, act('transmutation'));
  d.act(1, PASS);
  d.act(2, PASS);
  d.shot('PERSONNE NE CONTESTE. TU PIOCHES 2 CARTES : GARDES-EN 2 PARMI LES 4.', { focus: '.cp-exchange' });
  d.shot('TU GARDES LE GARDE ROYAL…', { same: true, focus: '.cp-exchange', click: '[data-keep="0"]' });
  d.shot('…ET L’EMPOISONNEUSE. LES DEUX AUTRES RETOURNENT DANS LA PIOCHE.', { same: true, focus: '.cp-exchange', click: '[data-keep="2"]' });
  d.shot('TU VALIDES. PERSONNE NE SAIT CE QUE TU AS GARDÉ.', { same: true, focus: '.cp-exchange', click: '[data-exchange]' });
  d.act(0, { type: 'exchange', keep: [0, 2] });
  d.shot('TES NOUVEAUX PERSONNAGES : GARDE ROYAL ET EMPOISONNEUSE.', { focus: '.cp-zone', mark: '.cp-mine' });

  // -------------------------------------------------------------------------
  d.chapter('3 · CONTESTER', [
    'QUAND UN JOUEUR ANNONCE UN PERSONNAGE, CHACUN PEUT LE CONTESTER.',
    'IL BLUFFAIT ? IL PERD UNE INFLUENCE ET SON ACTION EST ANNULÉE.',
    'IL L’AVAIT ? IL LE MONTRE, EN REPIOCHE UN AUTRE, ET C’EST TOI QUI PERDS UNE INFLUENCE.',
    'PERDRE UNE INFLUENCE : ON CHOISIT LA CARTE À RÉVÉLER.',
  ]);
  d.act(1, act('impot'));
  d.shot('LÉA ANNONCE À SON TOUR LE TRÉSORIER POUR L’IMPÔT. TU N’Y CROIS PAS.', { focus: '.cp-felt', mark: '.cp-claimed' });
  d.shot('TU CONTESTES !', { same: true, focus: '.cp-felt', click: '[data-challenge]' });
  d.act(0, { type: 'challenge' });
  d.shot('BLUFF DÉMASQUÉ ! SON IMPÔT EST ANNULÉ, ET LÉA CHOISIT LA CARTE QU’ELLE PERD.', { focus: ['.cp-seats', '.cp-felt'], mark: seatOf(1) });
  d.act(1, { type: 'lose', index: 1 });
  d.shot('ELLE RÉVÈLE SON EMPOISONNEUSE : LA CARTE EST BRISÉE, À LA VUE DE TOUS. IL LUI RESTE UNE INFLUENCE.', { focus: '.cp-seats', mark: `${seatOf(1)} .cp-cards` });
  d.act(2, act('pillage', 'p0'));
  d.shot('MAX SE DIT CORSAIRE ET VEUT TE PILLER 2 PIÈCES. TU CONTESTES ENCORE…', { focus: '.cp-felt', click: '[data-challenge]' });
  d.act(0, { type: 'challenge' });
  d.shot('MAIS MAX AVAIT BIEN UN CORSAIRE : IL LE MONTRE ET EN REPIOCHE UN. C’EST TOI QUI PERDS UNE INFLUENCE.', { focus: ['.cp-felt', '.cp-mine'] });
  d.shot('CLIQUE SUR LA CARTE À SACRIFIER : TU RÉVÈLES TON EMPOISONNEUSE.', { same: true, focus: '.cp-mine', click: '.cp-mine [data-lose="1"]' });
  d.act(0, { type: 'lose', index: 1 });
  d.shot('LE PILLAGE CONTINUE. TU POURRAIS LE CONTRER, MAIS SANS CORSAIRE NI ALCHIMISTE : TU LAISSES PASSER.', { focus: '.cp-felt', click: '[data-pass]' });
  d.act(0, PASS);
  d.shot('MAX TE PREND 2 PIÈCES. TON EMPOISONNEUSE RESTE BRISÉE DEVANT TOI.', { focus: ['.cp-seats', '.cp-zone'], mark: ['.cp-zone .cp-gold', `${seatOf(2)} .cp-gold`] });

  // -------------------------------------------------------------------------
  d.chapter('4 · CONTRER', [
    'TRÉSORIER CONTRE LA COLLECTE. GARDE ROYAL CONTRE LE POISON. CORSAIRE OU ALCHIMISTE CONTRENT LE PILLAGE.',
    'UN CONTRE EST LUI AUSSI UNE ANNONCE : ON PEUT LE CONTESTER.',
    'L’OR DU POISON EST PERDU MÊME SI LE COUP ÉCHOUE.',
  ]);
  d.act(0, act('revenu'));
  d.act(1, act('poison', 'p0'));
  d.shot('LÉA PAIE 3 PIÈCES ET TE MENACE DE POISON, AU NOM DE L’EMPOISONNEUSE.', { focus: '.cp-felt', mark: '.cp-decree' });
  d.shot('PLUTÔT QUE CONTESTER, TU LAISSES PASSER : TU AS MIEUX À FAIRE.', { same: true, focus: '.cp-felt', click: '[data-pass]' });
  d.act(0, PASS);
  d.act(2, PASS);
  d.shot('TU ES LA CIBLE : LE GARDE ROYAL CONTRE LE POISON. ET TU L’AS !', { focus: '.cp-felt', mark: '[data-block="garde"]' });
  d.shot('TU CONTRES AVEC TON GARDE ROYAL.', { same: true, focus: '.cp-felt', click: '[data-block="garde"]' });
  d.act(0, { type: 'block', role: 'garde' });
  d.shot('TON CONTRE EST UNE ANNONCE : LÉA ET MAX PEUVENT LE CONTESTER. ILS N’OSENT PAS.', { focus: '.cp-felt', mark: '.cp-counter-claim' });
  d.act(1, PASS);
  d.act(2, PASS);
  d.shot('LE POISON EST CONTRÉ. LÉA A DÉPENSÉ SES 3 PIÈCES POUR RIEN.', { focus: ['.cp-seats', '.cp-log'], mark: `${seatOf(1)} .cp-gold` });

  // -------------------------------------------------------------------------
  d.chapter('LA RÉVOLTE', [
    'RÉVOLTE : PAIE 7 PIÈCES, LA CIBLE PERD UNE INFLUENCE.',
    'ELLE NE SE RÉCLAME D’AUCUN PERSONNAGE : PERSONNE NE PEUT LA CONTESTER NI LA CONTRER.',
    'À 10 PIÈCES OU PLUS EN DÉBUT DE TOUR, LA RÉVOLTE EST OBLIGATOIRE.',
  ]);
  setup(d.s, [['garde', 'empoisonneuse!'], ['corsaire', 'empoisonneuse!'], ['tresorier', 'alchimiste']], [10, 1, 5]);
  d.shot('QUELQUES TOURS PLUS TARD, TU AS 10 PIÈCES : TOUTES LES AUTRES ACTIONS SONT BLOQUÉES.', { focus: '.cp-actions', mark: button('revolte') });
  d.shot('RÉVOLTE OBLIGATOIRE !', { same: true, focus: '.cp-actions', click: button('revolte') });
  d.shot('TU VISES MAX, LE PLUS RICHE.', { same: true, focus: '.cp-panel', click: '[data-target="p2"]' });
  d.act(0, act('revolte', 'p2'));
  d.shot('PAS DE RÉPLIQUE POSSIBLE : MAX DOIT RÉVÉLER UNE CARTE.', { focus: ['.cp-seats', '.cp-felt'], mark: seatOf(2) });
  d.act(2, { type: 'lose', index: 0 });
  d.shot('IL SACRIFIE SON TRÉSORIER. TA BOURSE, ELLE, EST REDESCENDUE À 3 PIÈCES.', { focus: ['.cp-seats', '.cp-zone'], mark: [`${seatOf(2)} .cp-cards`, '.cp-zone .cp-gold'] });

  // -------------------------------------------------------------------------
  d.chapter('LA FIN DE LA PARTIE', [
    'SANS CARTE CACHÉE, UN JOUEUR EST ÉLIMINÉ ET QUITTE LA COUR.',
    'LE DERNIER JOUEUR EN JEU GAGNE LA PARTIE.',
  ]);
  setup(d.s, [['garde', 'empoisonneuse!'], ['corsaire', 'empoisonneuse!'], ['tresorier!', 'alchimiste!']], [3, 2, 0]);
  d.shot('MAX A DÉJÀ QUITTÉ LA COUR. FACE À LÉA, IL TE RESTE 3 PIÈCES ET UNE IDÉE.', { focus: '.cp-seats', mark: seatOf(2) });
  d.shot('LE POISON… AU BLUFF : TON EMPOISONNEUSE EST DÉJÀ RÉVÉLÉE !', { same: true, focus: '.cp-actions', click: button('poison') });
  d.act(0, act('poison', 'p1'));
  d.act(1, PASS);
  d.shot('LÉA N’A PAS OSÉ CONTESTER. ELLE POURRAIT CONTRER AVEC UN GARDE ROYAL… ELLE LAISSE PASSER.', { focus: '.cp-felt', mark: '.cp-decree' });
  d.act(1, PASS);
  d.shot('LÉA PERD SA DERNIÈRE INFLUENCE ET QUITTE LA COUR. TU ES LE DERNIER : VICTOIRE !', { focus: ['.cp-felt', '.cp-seats'], fx: 'confetti', ms: 5200 });
};
