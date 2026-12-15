// Règles en vidéo de PALETTE : une vraie partie à 3, pots truqués pour montrer chaque règle.
// Couleurs : 0 ROUGE, 1 JAUNE, 2 VERT, 3 BLEU, 4 VIOLET. Sur la fresque, la case (ligne, colonne) attend
// la couleur (colonne - ligne + 5) % 5.

const R = 0;
const J = 1;
const V = 2;
const B = 3;
const VI = 4;
const colorAt = (row, col) => (col - row + 5) % 5;

// peint des cases de la fresque d'un joueur (chaque case reçoit la couleur qu'elle attend)
function paint(p, cells) {
  for (const [r, c] of cells) p.wall[r][c] = colorAt(r, c);
}
function setPots(s, pots) {
  s.pots.forEach((pot, i) => { pot.length = 0; pot.push(...(pots[i] || [])); });
}
const take = (source, color, line) => ({ type: 'take', source, color, line });

const ME = '.pa-board.mine';
const line = (r) => `${ME} .pa-line[data-row="${r}"]`;
const cell = (r, c) => `${ME} [data-cell="${r}-${c}"]`;
const pot = (i) => `.pa-pot[data-pot="${i}"]`;

module.exports = (d) => {
  d.start({ players: 3, seed: 7 });
  const s = d.s;
  const [me, lea, max] = s.players;
  // une partie déjà commencée : manche 3, quelques carreaux sur chaque fresque
  s.round = 3;
  s.box = s.bag.splice(0, 30);
  paint(me, [[0, 4], [1, 2], [1, 3], [2, 0], [2, 2]]);
  paint(lea, [[0, 0], [0, 1], [1, 2], [2, 2], [3, 3]]);
  paint(max, [[0, 0], [1, 1], [2, 2], [2, 3], [4, 1]]);
  me.score = 9;
  lea.score = 7;
  max.score = 6;
  s.first = 0;
  s.turn = 0;
  s.center = [];
  s.brush = 'center';
  setPots(s, [[B, B, R, J], [V, V, V, VI], [R, R, J, B], [J, J, VI, VI], [B, V, R, R], [VI, J, V, B], [R, B, B, B]]);

  // -------------------------------------------------------------------------
  d.chapter('LE BUT DU JEU', [
    'CHAQUE JOUEUR DÉCORE SA FRESQUE : UN MUR DE 5 × 5 CARREAUX DE FAÏENCE.',
    'TU MARQUES DES POINTS EN PEIGNANT DES CASES VOISINES LES UNES DES AUTRES.',
    'LA PARTIE S’ARRÊTE À LA FIN DE LA MANCHE OÙ QUELQU’UN COMPLÈTE UNE LIGNE DE SA FRESQUE.',
  ]);
  d.shot('PALETTE : DES PEINTRES SE DISPUTENT LES PIGMENTS POUR DÉCORER LEUR FRESQUE. DE 2 À 4 JOUEURS.', { ms: 3600 });
  d.shot('EN BAS, TON PLATEAU : À GAUCHE 5 LIGNES DE PRÉPARATION, À DROITE TA FRESQUE DE 5 × 5 CASES.', {
    focus: ME, mark: [`${ME} .pa-lines`, `${ME} .pa-wall`],
  });
  d.shot('CHAQUE CASE N’ACCEPTE QU’UNE COULEUR : SON MOTIF Y EST DÉJÀ ESQUISSÉ, EN PÂLE.', {
    focus: `${ME} .pa-wall`, mark: [cell(0, 0), cell(0, 1), cell(0, 2), cell(0, 3)],
  });
  d.shot('UN MOTIF PAR COULEUR : ROSACE ROUGE, SOLEIL JAUNE, FEUILLE VERTE, VAGUES BLEUES, LOSANGE VIOLET.', {
    focus: `${ME} .pa-wall`, mark: [cell(0, 0), cell(0, 1), cell(0, 2), cell(0, 3), cell(0, 4)], ms: 5200,
  });
  d.shot('EN HAUT, LES PLATEAUX DE LÉA ET MAX : CHACUN A DÉJÀ POSÉ QUELQUES CARREAUX SUR SA FRESQUE.', {
    focus: '.pa-seats', mark: ['.pa-seat[data-pid="p1"] .pa-wall', '.pa-seat[data-pid="p2"] .pa-wall'],
  });

  // -------------------------------------------------------------------------
  d.chapter('LA MISE EN PLACE', [
    'AU DÉBUT DE CHAQUE MANCHE, CHAQUE POT REÇOIT 4 PIGMENTS TIRÉS DU SAC.',
    '5 POTS À 2 JOUEURS, 7 À 3, 9 À 4.',
    'LE PINCEAU REVIENT AU CENTRE, SUR LA PALETTE.',
  ]);
  d.shot('À 3 JOUEURS, 7 BOLS DE FAÏENCE : CHACUN REÇOIT 4 PIGMENTS.', { focus: '.pa-felt', mark: [pot(0), pot(1), pot(2), pot(3), pot(4), pot(5), pot(6)] });
  d.shot('AU CENTRE, LA PALETTE DU PEINTRE : VIDE POUR L’INSTANT, À PART LE PINCEAU.', { focus: '.pa-center', mark: '.pa-center .pa-brush' });
  d.shot('LE SAC DONNE LES PIGMENTS. CEUX QUI SONT JETÉS VONT DANS LA RÉSERVE, QUI REMPLIT LE SAC QUAND IL EST VIDE.', {
    focus: '.pa-head', mark: ['.pa-ico.bag', '.pa-ico.crate'], ms: 5600,
  });

  // -------------------------------------------------------------------------
  d.chapter('1 · PRENDRE DES PIGMENTS', [
    'À TON TOUR, CHOISIS UN POT ET UNE COULEUR : TU PRENDS TOUS LES PIGMENTS DE CETTE COULEUR.',
    'LES AUTRES PIGMENTS DU POT GLISSENT AU CENTRE, SUR LA PALETTE.',
  ]);
  d.shot('C’EST TON TOUR. DANS LE POT 1 : DEUX BLEUS, UN ROUGE ET UN JAUNE.', { focus: [pot(0), '.pa-center'], mark: pot(0) });
  d.shot('CLIQUE SUR UN BLEU : TU PRENDRAS LES DEUX.', { focus: [pot(0), '.pa-center'], click: `${pot(0)} [data-color="3"]` });
  d.shot('LES BLEUS SE SOULÈVENT. LE ROUGE ET LE JAUNE PARTIRONT AU CENTRE.', {
    same: true, focus: [pot(0), '.pa-center'], mark: `${pot(0)} .to-center`,
  });
  d.shot('SUR TON PLATEAU, LES LIGNES POSSIBLES S’ALLUMENT, AVEC CE QU’ELLES RAPPORTERAIENT.', {
    same: true, focus: ME, mark: `${ME} .pa-line.target`,
  });
  d.shot('CHOISIS LA LIGNE 2 : ELLE A DEUX CASES, TES DEUX BLEUS LA REMPLISSENT.', { same: true, focus: `${ME} .pa-lines`, click: line(1) });
  d.act(0, take(0, B, 1));
  d.shot('LA LIGNE 2 EST PLEINE. LE ROUGE ET LE JAUNE SONT PARTIS AU CENTRE.', { focus: `${ME} .pa-lines`, mark: line(1) });

  // -------------------------------------------------------------------------
  d.act(1, take(1, V, 2));
  d.act(2, take(3, J, 1));
  d.chapter('2 · RANGER SUR UNE LIGNE', [
    'POSE TES PIGMENTS SUR UNE LIGNE DE PRÉPARATION : LA LIGNE 1 A 1 CASE… LA LIGNE 5 EN A 5.',
    'UNE LIGNE NE PORTE QU’UNE SEULE COULEUR.',
    'ET PAS UNE COULEUR DÉJÀ PEINTE SUR LA MÊME LIGNE DE TA FRESQUE.',
    'UNE LIGNE INCOMPLÈTE RESTE EN ATTENTE, D’UNE MANCHE À L’AUTRE.',
  ]);
  d.shot('LÉA A PRIS 3 VERTS, MAX 2 JAUNES. LEURS RESTES ONT REJOINT LE CENTRE. À TOI.', { focus: ['.pa-seats', '.pa-felt'], mark: '.pa-center' });
  d.shot('TU PRENDS LES DEUX ROUGES DU POT 3.', { focus: [pot(2), '.pa-center'], click: `${pot(2)} [data-color="0"]` });
  d.shot('LIGNE 2 ÉTEINTE : ELLE PORTE DÉJÀ DU BLEU. LIGNE 3 ÉTEINTE : SA CASE ROUGE EST DÉJÀ PEINTE SUR TA FRESQUE.', {
    same: true, focus: ME, mark: [line(1), line(2), cell(2, 2)], ms: 6400,
  });
  d.shot('TU CHOISIS LA LIGNE 4 : QUATRE CASES, TES DEUX ROUGES EN REMPLISSENT LA MOITIÉ.', { same: true, focus: `${ME} .pa-lines`, click: line(3) });
  d.act(0, take(2, R, 3));
  d.shot('LA LIGNE 4 ATTEND DEUX AUTRES ROUGES. TU POURRAS LA FINIR PLUS TARD, MÊME À UNE AUTRE MANCHE.', { focus: `${ME} .pa-lines`, mark: line(3) });

  // -------------------------------------------------------------------------
  d.act(1, take(4, R, 1));
  d.act(2, take(5, VI, 0));
  d.chapter('3 · LE CENTRE ET LE PINCEAU', [
    'TU PEUX AUSSI PRENDRE AU CENTRE TOUS LES PIGMENTS D’UNE COULEUR.',
    'LE PREMIER QUI SE SERT AU CENTRE PREND LE PINCEAU : IL COMMENCERA LA MANCHE SUIVANTE.',
    'MAIS LE PINCEAU OCCUPE UNE CASE DE SON SOL : -1.',
  ]);
  d.shot('LE CENTRE S’EST BIEN REMPLI. PERSONNE N’Y A ENCORE TOUCHÉ : LE PINCEAU Y EST TOUJOURS.', { focus: '.pa-center', mark: '.pa-center .pa-brush' });
  d.shot('TU PRENDS LES TROIS JAUNES DU CENTRE.', { focus: '.pa-center', click: '.pa-center [data-color="1"]' });
  d.shot('L’APERÇU DES LIGNES COMPTE DÉJÀ LE -1 DU PINCEAU, QUI PARTIRA SUR TON SOL.', {
    same: true, focus: ME, mark: `${ME} .pa-line.target .pa-hint`,
  });
  d.shot('LIGNE 5 : TES TROIS JAUNES Y TIENNENT. SEUL LE PINCEAU TOMBE AU SOL.', { same: true, focus: `${ME} .pa-lines`, click: line(4) });
  d.act(0, take('center', J, 4));
  d.shot('TU AS LE PINCEAU : -1 SUR TON SOL, MAIS TU OUVRIRAS LA PROCHAINE MANCHE.', {
    focus: [`${ME} .pa-floor-row`, '.pa-zone .seat-head'], mark: [`${ME} .pa-floor .pa-brush`, '.pa-zone .tag-dealer'],
  });

  // -------------------------------------------------------------------------
  d.act(1, take(6, B, 3));
  d.act(2, take('center', VI, 2));
  d.chapter('LE SOL : LES PÉNALITÉS', [
    'CE QUI NE TIENT PAS SUR LA LIGNE CHOISIE TOMBE AU SOL… ET SE BRISE.',
    'CHAQUE CASE DU SOL COÛTE DES POINTS : -1 -1 -2 -2 -2 -3 -3.',
    'TU PEUX AUSSI TOUT JETER AU SOL, SI AUCUNE LIGNE NE TE CONVIENT.',
  ]);
  d.shot('LES POTS SONT VIDES. AU CENTRE, IL RESTE 3 BLEUS, 2 ROUGES ET 2 VERTS.', { focus: '.pa-felt', mark: '.pa-center .pa-group' });
  d.shot('TU PRENDS LES TROIS BLEUS.', { focus: '.pa-center', click: '.pa-center [data-color="3"]' });
  d.shot('SEULE LA LIGNE 1 ACCEPTE DU BLEU : UN SEUL Y TIENT, LES DEUX AUTRES TOMBERONT. L’APERÇU ANNONCE -3.', {
    same: true, focus: ME, mark: line(0), ms: 6000,
  });
  d.shot('LE BOUTON « TOUT AU SOL » JETTERAIT LES TROIS BLEUS : -5. MIEUX VAUT EN SAUVER UN.', { same: true, focus: ME, mark: '.pa-floor-btn' });
  d.shot('VA POUR LA LIGNE 1.', { same: true, focus: ME, click: line(0) });
  d.act(0, take('center', B, 0));
  d.shot('TON SOL : LE PINCEAU (-1) ET DEUX CARREAUX CASSÉS (-1, -2). IL TE COÛTERA -4 EN FIN DE MANCHE.', {
    focus: `${ME} .pa-floor-row`, mark: `${ME} .pa-floor`, ms: 5600,
  });

  // -------------------------------------------------------------------------
  d.act(1, take('center', R, 4));
  d.act(2, take('center', V, 3));
  d.chapter('4 · PEINDRE LA FRESQUE', [
    'QUAND POTS ET CENTRE SONT VIDES, LA MANCHE S’ARRÊTE.',
    'CHAQUE LIGNE PLEINE PEINT 1 CARREAU SUR SA CASE DE LA FRESQUE ; LE RESTE DE LA LIGNE EST JETÉ.',
    'CASE ISOLÉE : 1 PT. SINON : CASES ALIGNÉES EN LIGNE (SI 2 OU PLUS) + EN COLONNE (SI 2 OU PLUS).',
    'LES LIGNES INCOMPLÈTES RESTENT. LE SOL EST COMPTÉ PUIS VIDÉ.',
  ]);
  d.shot('LÉA ET MAX ONT VIDÉ LE CENTRE : LA MANCHE EST FINIE. PLACE AU DÉCOMPTE.', { focus: ['.pa-recap', ME] });
  d.shot('TES LIGNES 1 ET 2 ÉTAIENT PLEINES : DEUX CARREAUX BLEUS REJOIGNENT TA FRESQUE.', { focus: ME, mark: [cell(0, 3), cell(1, 4)] });
  d.shot('LE BLEU DE LA LIGNE 1 : 2 CASES ALIGNÉES EN LIGNE + 2 EN COLONNE = 4 POINTS.', {
    focus: `${ME} .pa-wall`, mark: [cell(0, 3), cell(0, 4), cell(1, 3)],
  });
  d.shot('CELUI DE LA LIGNE 2 : 3 EN LIGNE + 2 EN COLONNE = 5 POINTS. LE 2E BLEU DE LA LIGNE EST JETÉ.', {
    focus: `${ME} .pa-wall`, mark: [cell(1, 2), cell(1, 3), cell(1, 4), cell(0, 4)],
  });
  d.shot('LES LIGNES 4 ET 5, INCOMPLÈTES, RESTENT POUR LA MANCHE SUIVANTE. TON SOL EST VIDÉ.', {
    focus: ME, mark: [line(3), line(4), `${ME} .pa-floor`],
  });
  d.shot('LE TABLEAU RÉSUME : +9 PEINTS, -4 AU SOL. TON SCORE PASSE DE 9 À 14.', {
    focus: '.pa-recap', mark: '.pa-recap tr[data-pid="p0"]',
  });
  d.shot('PRÊT ? « MANCHE SUIVANTE » REMPLIT LES POTS.', { focus: ['.pa-recap', '[data-next]'], click: '[data-next]' });
  d.act(0, { type: 'next' });
  d.shot('NOUVELLE MANCHE : LES POTS SE REMPLISSENT. TU AS LE PINCEAU, DONC TU JOUES EN PREMIER.', { focus: '.pa-felt', toast: 'MANCHE 4 : TU COMMENCES (PINCEAU)' });

  // -------------------------------------------------------------------------
  // quelques manches plus tard : il ne reste qu'un rouge, et il manque un rouge à la ligne 2 de ta fresque
  s.round = 6;
  for (const p of s.players) {
    p.wall = Array.from({ length: 5 }, () => Array(5).fill(null));
    p.lines = Array.from({ length: 5 }, () => ({ color: null, n: 0 }));
    p.floor = [];
  }
  paint(me, [[0, 1], [0, 3], [0, 4], [1, 0], [1, 2], [1, 3], [1, 4], [2, 0], [2, 1], [2, 2], [2, 4], [3, 2], [3, 4], [4, 3], [4, 4]]);
  paint(lea, [[0, 0], [0, 1], [0, 2], [1, 1], [1, 2], [2, 2], [2, 3], [3, 3], [3, 0], [4, 0], [4, 4]]);
  paint(max, [[0, 4], [1, 0], [1, 4], [2, 1], [3, 0], [3, 3], [4, 4], [2, 2]]);
  me.lines[1] = { color: R, n: 1 };
  me.lines[3] = { color: J, n: 2 };
  lea.lines[4] = { color: B, n: 3 };
  max.lines[2] = { color: V, n: 1 };
  lea.floor = ['B'];
  me.score = 38;
  lea.score = 41;
  max.score = 33;
  setPots(s, []);
  s.center = [R];
  s.brush = 'p1';
  s.turn = 0;
  s.phase = 'play';
  d.chapter('LA FIN DE LA PARTIE', [
    'LA PARTIE S’ARRÊTE À LA FIN DE LA MANCHE OÙ UN JOUEUR COMPLÈTE UNE LIGNE DE SA FRESQUE.',
    'BONUS : CHAQUE LIGNE COMPLÈTE +2, CHAQUE COLONNE +7, CHAQUE COULEUR PEINTE 5 FOIS +10.',
    'LE PLUS GRAND SCORE GAGNE. ÉGALITÉ : LE PLUS DE LIGNES COMPLÈTES.',
  ]);
  d.shot('QUELQUES MANCHES PLUS TARD… IL MANQUE UN SEUL CARREAU ROUGE À LA LIGNE 2 DE TA FRESQUE.', { focus: ME, mark: cell(1, 1) });
  d.shot('IL RESTE JUSTEMENT UN ROUGE AU CENTRE : TU LE PRENDS…', { focus: '.pa-center', click: '.pa-center [data-color="0"]' });
  d.shot('… ET TU COMPLÈTES TA LIGNE 2 DE PRÉPARATION.', { same: true, focus: `${ME} .pa-lines`, click: line(1) });
  d.act(0, take('center', R, 1));
  d.shot('FIN DE MANCHE : LE ROUGE EST PEINT, LA LIGNE 2 DE TA FRESQUE EST COMPLÈTE. C’EST LA DERNIÈRE MANCHE.', {
    focus: `${ME} .pa-wall`, mark: [cell(1, 0), cell(1, 1), cell(1, 2), cell(1, 3), cell(1, 4)],
  });
  d.shot('CE ROUGE RAPPORTE 5 EN LIGNE + 3 EN COLONNE = 8 POINTS.', { focus: `${ME} .pa-wall`, mark: [cell(1, 1), cell(0, 1), cell(2, 1)] });
  d.shot('BONUS : LIGNE COMPLÈTE +2, COLONNE 5 COMPLÈTE +7, CINQ VIOLETS +10.', { focus: ['.pa-recap', `${ME} .pa-wall`], mark: '.pa-recap tr[data-pid="p0"] .pa-bonus' });
  d.shot('AVEC 65 POINTS, TA FRESQUE L’EMPORTE. VICTOIRE !', { focus: '.pa-recap', fx: 'confetti' });
};
