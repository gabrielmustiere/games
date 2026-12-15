// Règles en vidéo de NÉON : une vraie partie à trois, dés choisis pour montrer chaque règle.
// Les dés sont lancés par le vrai moteur, puis remplacés par des valeurs choisies (d.s.dice) ;
// les fiches « quelques lancers plus tard » sont posées à la main (d.s.players[i].marks).

const ROWS = ['rose', 'jaune', 'vert', 'bleu'];
const SHEET = '.ne-sheet.mine';
const cellSel = (row, i) => `${SHEET} button.ne-cell[data-row="${row}"][data-i="${i}"]`;
const rowSel = (row) => `${SHEET} .ne-row[data-row="${row}"]`;

// lance pour le joueur i, puis impose les dés (un dé de tube fermé reste retiré)
function roll(d, i, dice) {
  d.act(i, { type: 'roll' });
  const out = { w1: dice.w1, w2: dice.w2 };
  for (const r of ROWS) out[r] = d.s.closed[r] ? null : dice[r];
  d.s.dice = out;
}

// fiche posée à la main : marks = { rose: [index…], … }
function setSheet(p, marks, penalties = 0) {
  for (const r of ROWS) p.marks[r] = [...(marks[r] || [])];
  p.penalties = penalties;
}

module.exports = (d) => {
  d.start({ players: 3, seed: 7 });
  d.s.roller = 2; // MAX lance en premier : la main passera ensuite à TOI

  // -------------------------------------------------------------------------
  d.chapter('LE BUT DU JEU', [
    'ALLUME LE PLUS DE CASES POSSIBLE SUR LES 4 TUBES DE TA FICHE.',
    'PLUS UN TUBE A DE CASES, PLUS IL RAPPORTE : 1, 3, 6, 10, 15… POINTS.',
    'LE PLUS GROS TOTAL GAGNE. CHAQUE PÉNALITÉ COÛTE 5 POINTS.',
  ]);
  d.shot('NÉON : UN JEU DE DÉS OÙ CHACUN ALLUME LES TUBES DE SA FICHE. DE 1 À 8 JOUEURS.', { ms: 3600 });
  d.shot('VOICI TA FICHE : QUATRE TUBES DE NÉON DE ONZE CASES, CHACUN TERMINÉ PAR UN CADENAS.', { focus: SHEET });
  d.shot('ROSE ET JAUNE VONT DE 2 À 12. VERT ET BLEU, À L’ENVERS : DE 12 À 2.', {
    focus: SHEET, mark: [`${rowSel('rose')} .ne-cells`, `${rowSel('vert')} .ne-cells`],
  });
  d.shot('CHAQUE TUBE A SA COULEUR ET SON SYMBOLE : CŒUR, ÉCLAIR, TRÈFLE, GOUTTE.', { focus: SHEET, mark: `${SHEET} .ne-label .ne-sym` });
  d.shot('AU CENTRE, L’ÉCRAN DES DÉS : 2 DÉS BLANCS ET 4 DÉS DE COULEUR, UN PAR TUBE.', { focus: '.ne-tray' });
  d.shot('PLUS BAS, LES FICHES DE LÉA ET DE MAX : TU VOIS LEURS TUBES S’ALLUMER.', { focus: '.ne-others' });

  // -------------------------------------------------------------------------
  d.chapter('1 · LE LANCER', [
    'À CHAQUE TOUR, UN JOUEUR EST LE LANCEUR. LE RÔLE TOURNE AUTOUR DE LA TABLE.',
    'IL LANCE LES 2 DÉS BLANCS ET LES DÉS DE COULEUR ENCORE EN JEU.',
  ]);
  d.shot('CE TOUR-CI, C’EST MAX QUI LANCE : SON CADRE S’ALLUME EN BLEU.', { focus: ['.status', '.ne-others'], mark: '.ne-seat[data-pid="p2"]' });
  roll(d, 2, { w1: 2, w2: 1, rose: 5, jaune: 3, vert: 6, bleu: 4 });
  d.shot('LES DÉS ROULENT : LES DEUX BLANCS, PUIS UN DÉ PAR TUBE.', { focus: '.ne-tray' });
  d.shot('LES DEUX BLANCS FONT 2 + 1 = 3 : C’EST LA SOMME BLANCHE.', { focus: '.ne-whites', mark: '.ne-sum' });

  // -------------------------------------------------------------------------
  d.chapter('2 · LA SOMME BLANCHE, POUR TOUS', [
    'TOUT LE MONDE PEUT ALLUMER LA SOMME BLANCHE, DANS LE TUBE DE SON CHOIX.',
    'ON ALLUME TOUJOURS VERS LA DROITE : ON PEUT SAUTER DES CASES, MAIS ELLES SONT PERDUES.',
    'ON PEUT AUSSI PASSER : SEUL LE LANCEUR RISQUE UNE PÉNALITÉ.',
  ]);
  d.shot('LE 3 CLIGNOTE DANS LES QUATRE TUBES : TU PEUX L’ALLUMER OÙ TU VEUX.', { focus: SHEET, mark: `${SHEET} button.ne-cell.opt` });
  d.shot('EN VERT OU EN BLEU, LE 3 EST PRESQUE AU BOUT : 9 CASES SERAIENT PERDUES. CHOISIS ROSE !', { focus: SHEET, click: cellSel('rose', 1), ms: 5200 });
  d.shot('LA CASE CHOISIE CLIGNOTE. CONFIRME AVEC LE BOUTON « TERMINÉ ».', { same: true, focus: ['.ne-actions', rowSel('rose')], click: '[data-done]' });
  d.act(0, { type: 'done', white: 'rose' });
  d.act(1, { type: 'done', white: 'jaune' });
  d.act(2, { type: 'done', white: 'rose', color: { row: 'rose', w: 0 } });
  d.shot('QUAND TOUT LE MONDE A VALIDÉ, LES CASES S’ALLUMENT. LE 2 DE ROSE, SAUTÉ, EST PERDU.', {
    focus: rowSel('rose'), mark: `${rowSel('rose')} .ne-cell[data-i="0"]`, ms: 5000,
  });
  d.shot('LE BANDEAU RÉSUME LE LANCER : CHACUN A JOUÉ EN MÊME TEMPS, SANS VOIR LE CHOIX DES AUTRES.', { focus: '.ne-log' });

  // -------------------------------------------------------------------------
  d.chapter('3 · LA COMBINAISON DU LANCEUR', [
    'LE LANCEUR PEUT EN PLUS COMBINER 1 DÉ BLANC + 1 DÉ DE COULEUR.',
    'LE TOTAL S’ALLUME DANS LE TUBE DE CETTE COULEUR, APRÈS LA SOMME BLANCHE S’IL Y EN A UNE.',
    'IL PEUT FAIRE LES DEUX, L’UN OU L’AUTRE.',
  ]);
  d.shot('À TON TOUR D’ÊTRE LANCEUR : CLIQUE SUR « LANCER ! ».', { focus: ['.status', '[data-roll]'], click: '[data-roll]' });
  roll(d, 0, { w1: 5, w2: 6, rose: 2, jaune: 4, vert: 5, bleu: 1 });
  d.shot('5 + 6 = 11. ÉTAPE 1 : ALLUME LE 11 DANS LE TUBE VERT, QUI DESCEND DE 12 À 2.', { focus: SHEET, mark: '.ne-sum', click: cellSel('vert', 1), ms: 5000 });
  d.shot('ÉTAPE 2 : LES COMBINAISONS CLIGNOTENT. BLANC 5 + VERT 5 = 10, JUSTE APRÈS TON 11 !', {
    same: true, focus: SHEET, mark: '.ne-cd[data-c="vert"]', click: cellSel('vert', 2), ms: 5200,
  });
  d.shot('LA FLÈCHE BLANCHE ANNONCE DÉJÀ TES POINTS. VALIDE : « TERMINÉ : 11 VERT + 10 VERT ».', {
    same: true, focus: ['.ne-actions', rowSel('vert')], mark: `${rowSel('vert')} .ne-pts`, click: '[data-done]', ms: 5000,
  });
  d.act(0, { type: 'done', white: 'vert', color: { row: 'vert', w: 0 } });
  d.act(1, { type: 'done' });
  d.act(2, { type: 'done', white: 'bleu' });
  d.shot('DEUX CASES EN UN TOUR : TON TUBE VERT VAUT 3 POINTS. CHAQUE CASE RAPPORTE PLUS QUE LA PRÉCÉDENTE.', {
    focus: rowSel('vert'), mark: `${rowSel('vert')} .ne-pts`, ms: 5200,
  });

  // -------------------------------------------------------------------------
  d.chapter('4 · RIEN ALLUMÉ ? PÉNALITÉ', [
    'LE LANCEUR QUI N’ALLUME RIEN DU TOUT GRILLE UN FUSIBLE : -5 POINTS.',
    'LES AUTRES JOUEURS PEUVENT PASSER SANS RISQUE.',
  ]);
  const [me, lea, max] = d.s.players;
  setSheet(me, { rose: [1, 3, 5, 7, 8], jaune: [2, 4, 6], vert: [1, 2, 4, 6], bleu: [0, 3, 5] });
  setSheet(lea, { rose: [0, 2, 4], jaune: [1, 3], vert: [0, 3, 5], bleu: [1, 2, 6] });
  setSheet(max, { rose: [2, 5], jaune: [0, 1, 5], vert: [], bleu: [] });
  d.s.roller = 0;
  d.shot('UN PEU PLUS TARD DANS LA PARTIE. TES TUBES SE REMPLISSENT… À TOI DE LANCER.', { focus: ['.status', SHEET], click: '[data-roll]', ms: 4400 });
  roll(d, 0, { w1: 1, w2: 1, rose: 4, jaune: 3, vert: 6, bleu: 6 });
  d.shot('DOUBLE 1 : SOMME 2. TROP TARD EN ROSE ET EN JAUNE, ET LE DERNIER 2 DEMANDE 5 CASES.', { focus: SHEET, mark: '.ne-sum', ms: 5000 });
  d.shot('RIEN POUR LA SOMME BLANCHE : PASSE AUX COMBINAISONS…', { same: true, focus: ['.status', '.ne-actions'], click: '[data-skip]' });
  d.shot('…AUCUNE NE PASSE NON PLUS. LE BOUTON ROUGE PRÉVIENT : TU N’ALLUMES RIEN.', { same: true, focus: ['.status', '.ne-actions'], click: '[data-done]', ms: 4600 });
  d.act(0, { type: 'done' });
  d.act(1, { type: 'done' });
  d.act(2, { type: 'done' });
  d.shot('UN FUSIBLE GRILLE : -5 POINTS. AU QUATRIÈME FUSIBLE GRILLÉ, LA PARTIE S’ARRÊTE.', {
    focus: `${SHEET} .ne-foot`, mark: `${SHEET} .ne-fuse.blown`, toast: 'TOI : PÉNALITÉ -5 !', ms: 5000,
  });
  roll(d, 1, { w1: 3, w2: 4, rose: 2, jaune: 5, vert: 1, bleu: 3 });
  d.shot('LÉA LANCE : 7. AUCUNE CASE POUR TOI, MAIS TU N’ES PAS LANCEUR : TU PASSES SANS RISQUE.', {
    focus: ['.status', '.ne-actions'], click: '[data-done]', ms: 5200,
  });
  d.act(0, { type: 'done' });
  d.act(1, { type: 'done', white: 'rose' });
  d.act(2, { type: 'done' });

  // -------------------------------------------------------------------------
  d.chapter('5 · FERMER UN TUBE', [
    'POUR ALLUMER LA DERNIÈRE CASE (12 OU 2), IL FAUT DÉJÀ 5 CASES DANS LE TUBE.',
    'TU GAGNES LE CADENAS EN BONUS : UNE CASE DE PLUS.',
    'LE TUBE SE FERME POUR TOUT LE MONDE ET SON DÉ EST RETIRÉ.',
  ]);
  roll(d, 2, { w1: 6, w2: 6, rose: 3, jaune: 2, vert: 4, bleu: 5 });
  d.shot('MAX LANCE UN DOUBLE 6 : SOMME 12.', { focus: '.ne-whites', mark: '.ne-sum' });
  d.shot('TON TUBE ROSE A DÉJÀ 5 CASES : TU AS LE DROIT D’ALLUMER LE 12. CLIQUE DESSUS !', { focus: rowSel('rose'), click: cellSel('rose', 10), ms: 4800 });
  d.shot('LE CADENAS S’ALLUME AVEC LUI. VALIDE.', { same: true, focus: [rowSel('rose'), '.ne-actions'], mark: `${rowSel('rose')} .ne-lock`, click: '[data-done]' });
  d.act(0, { type: 'done', white: 'rose' });
  d.act(1, { type: 'done' });
  d.act(2, { type: 'done', white: 'bleu' });
  d.shot('TUBE ROSE FERMÉ : 5 CASES + LE 12 + LE CADENAS = 7 CASES, SOIT 28 POINTS !', {
    focus: rowSel('rose'), mark: `${rowSel('rose')} .ne-pts`, toast: 'TUBE ROSE FERMÉ PAR TOI ! SON DÉ EST RETIRÉ', ms: 5200,
  });
  d.shot('LE DÉ ROSE EST RETIRÉ DU JEU : PLUS PERSONNE NE PEUT ALLUMER DE ROSE.', { focus: '.ne-tray', mark: '.ne-cd[data-c="rose"]' });
  d.shot('CHEZ LÉA ET MAX AUSSI, LE TUBE ROSE S’EST ÉTEINT.', { focus: '.ne-others', mark: '.ne-seat .ne-mrow.ne-r-rose' });

  // -------------------------------------------------------------------------
  d.chapter('LES ABSENTS', [
    'UN JOUEUR ABSENT NE BLOQUE JAMAIS LA PARTIE.',
    'SI LE LANCEUR EST ABSENT, N’IMPORTE QUEL JOUEUR PEUT LANCER À SA PLACE.',
    'LE BOUTON « LES ABSENTS PASSENT » VALIDE POUR CEUX QUI N’ONT PAS JOUÉ.',
    'UN LANCEUR ABSENT QUI N’A RIEN ALLUMÉ PREND QUAND MÊME LA PÉNALITÉ.',
  ]);
  roll(d, 0, { w1: 2, w2: 3, rose: 1, jaune: 4, vert: 2, bleu: 6 });
  d.act(0, { type: 'done', white: 'vert' });
  d.act(1, { type: 'done' });
  d.act(2, { type: 'done' });
  d.offline(1, true);
  d.shot('C’EST À LÉA DE LANCER… MAIS ELLE S’EST DÉCONNECTÉE.', { focus: ['.status', '.ne-others'], mark: '.ne-seat[data-pid="p1"]' });
  d.shot('PAS BESOIN DE L’ATTENDRE : LANCE À SA PLACE.', { focus: ['.status', '.actions-row'], click: '[data-roll]' });
  roll(d, 0, { w1: 4, w2: 4, rose: 1, jaune: 1, vert: 3, bleu: 2 });
  d.act(0, { type: 'done' });
  d.act(2, { type: 'done' });
  d.shot('MAX ET TOI AVEZ VALIDÉ. IL NE MANQUE QUE LÉA : FAIS PASSER LES ABSENTS.', { focus: ['.status', '.actions-row'], click: '[data-afk]', ms: 4600 });
  d.act(0, { type: 'afk' });
  d.offline(1, false);
  d.shot('LÉA ÉTAIT LANCEUSE ET N’A RIEN ALLUMÉ : MÊME ABSENTE, ELLE GRILLE UN FUSIBLE.', {
    focus: '.ne-seat[data-pid="p1"]', mark: '.ne-seat[data-pid="p1"] .ne-mfuses', ms: 4800,
  });

  // -------------------------------------------------------------------------
  d.chapter('LA FIN DE LA PARTIE', [
    'LA PARTIE S’ARRÊTE DÈS QUE 2 TUBES SONT FERMÉS, OU QU’UN JOUEUR A 4 PÉNALITÉS.',
    'UN TUBE RAPPORTE SELON SES CASES, CADENAS COMPRIS : 1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66, 78.',
    'ON ADDITIONNE LES 4 TUBES, MOINS 5 PAR PÉNALITÉ. LE PLUS GROS TOTAL GAGNE.',
  ]);
  setSheet(me, { rose: [1, 3, 5, 7, 8, 10], jaune: [2, 4, 6, 7, 8], vert: [1, 2, 4, 6, 7], bleu: [0, 3, 5, 6] }, 1);
  setSheet(lea, { rose: [0, 2, 4, 5], jaune: [1, 3, 5], vert: [0, 3, 5, 6], bleu: [1, 2, 6, 7] }, 1);
  setSheet(max, { rose: [2, 5], jaune: [0, 1, 5, 6], vert: [], bleu: [0, 2, 4] }, 0);
  d.shot('QUELQUES LANCERS PLUS TARD. UN SEUL TUBE FERMÉ : LA PARTIE CONTINUE.', { focus: '.ne-head', mark: '.ne-closed' });
  roll(d, 2, { w1: 6, w2: 6, jaune: 1, vert: 2, bleu: 3 });
  d.shot('NOUVEAU DOUBLE 6 ! TON TUBE JAUNE A 5 CASES : FERME-LE AVEC LE 12.', { focus: rowSel('jaune'), click: cellSel('jaune', 10) });
  d.shot('UN DEUXIÈME TUBE VA SE FERMER : C’EST LA FIN. VALIDE !', { same: true, focus: [rowSel('jaune'), '.ne-actions'], click: '[data-done]' });
  d.act(0, { type: 'done', white: 'jaune' });
  d.act(1, { type: 'done' });
  d.act(2, { type: 'done', white: 'vert' });
  d.shot('DEUX TUBES FERMÉS : LA PARTIE EST FINIE. LE TABLEAU FAIT LE DÉCOMPTE DE CHAQUE TUBE.', { focus: '.ne-board', ms: 5000 });
  d.shot('76 POINTS, LE PLUS GROS TOTAL : TU GAGNES LA PARTIE !', { focus: '.ne-board', mark: '.ne-board tr.ne-win', fx: 'confetti', ms: 5000 });
};
