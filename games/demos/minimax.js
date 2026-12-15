// Règles en vidéo de MINIMAX : de vraies manches jouées avec le vrai moteur, grilles truquées pour montrer chaque règle.

const up = (v) => ({ v, up: true });
const down = (v) => ({ v, up: false });

// Une grille de 12 cases : nombre = carte visible, [n] = carte cachée de valeur n, null = colonne disparue
const cells = (list) => list.map((c) => (c == null ? null : Array.isArray(c) ? down(c[0]) : up(c)));

// Installe une situation en cours de manche. deck : les prochaines cartes piochées, dans l'ordre.
function setup(d, grids, { turn = 0, round = 1, discard = [5], deck = [], totals = null } = {}) {
  const s = d.s;
  s.players.forEach((p, i) => {
    p.cells = cells(grids[i]);
    p.revealed = 2;
    if (totals) p.total = totals[i];
  });
  s.round = round;
  s.phase = 'play';
  s.turn = turn;
  s.drawn = null;
  s.closer = null;
  s.last = null;
  s.results = null;
  s.discard = [...discard];
  stack(s, deck);
}

// Pose des cartes choisies sur le dessus de la pioche (on en retire autant du dessous)
function stack(s, deck) {
  s.deck.splice(0, deck.length);
  s.deck.push(...[...deck].reverse());
}

const ICE = ['#f4fcff', '#c8ecf8', '#8fd0ea', '#5aa0d4'];

module.exports = (d) => {
  // -------------------------------------------------------------------------
  d.chapter('LE BUT DU JEU', [
    'CHACUN A DEVANT LUI 12 CARTES FACE CACHÉE : 3 LIGNES DE 4.',
    'CHAQUE CARTE VAUT DE -2 À 12, COMME UNE TEMPÉRATURE : PLUS C’EST FROID, MIEUX C’EST.',
    'TON SCORE EST LA SOMME DE TES CARTES. LE PLUS PETIT TOTAL GAGNE.',
  ]);
  d.start({ players: 4 });
  d.shot('MINIMAX : 12 CARTES CACHÉES SOUS LA GLACE, DEVANT CHAQUE JOUEUR. DE 2 À 8 JOUEURS.', { ms: 3800 });
  d.shot('VOICI TA GRILLE : 3 LIGNES DE 4 CARTES, TOUTES FACE CACHÉE.', { same: true, focus: '.mm-mine' });
  setup(d, [
    [-2, 0, [5], 3, 7, 12, [1], 1, [6], 9, 5, -1],
    [4, [2], 1, [3], [5], 0, 2, [1], 3, [6], [4], 2],
    [[7], 6, [2], 10, 3, [5], [8], 1, [4], 2, 11, [3]],
    [0, [1], 5, [2], [3], -1, [4], 8, 2, [6], [1], 4],
  ], { turn: 1, round: 3, discard: [4], totals: [18, 25, 41, 30] });
  d.shot('CHAQUE CARTE EST UNE TEMPÉRATURE : DU -2 GLACIAL AU 12 BRÛLANT. LE THERMOMÈTRE DE LA TUILE LE RAPPELLE.', {
    focus: '.mm-mine', mark: ['.mm-mine [data-cell="0"]', '.mm-mine [data-cell="5"]'], ms: 5400,
  });
  d.shot('TON SCORE, C’EST LA SOMME DE TES CARTES. LE BUT : EN AVOIR LE MOINS POSSIBLE.', { focus: ['.my-zone .seat', '.mm-mine'], mark: '.mm-me .mm-stats' });
  d.shot('LES GRILLES DES AUTRES SONT SOUS TES YEUX : LEURS CARTES VISIBLES, LEUR TOTAL.', { focus: '.seats' });

  // -------------------------------------------------------------------------
  d.chapter('LA MISE EN PLACE', [
    'CHACUN REÇOIT 12 CARTES CACHÉES. UNE CARTE EST RETOURNÉE AU CENTRE : LA DÉFAUSSE.',
    'TOUT LE MONDE RETOURNE 2 CARTES DE SON CHOIX.',
    'CELUI QUI MONTRE LE PLUS GROS TOTAL COMMENCE.',
  ]);
  d.start({ players: 4, seed: 7 });
  [
    [2, 6, 3, 8, 5, 4, 7, 1, 10, 2, 9, 0],
    [12, 9, 3, 5, 1, 6, 2, 4, 7, 0, 8, 3],
    [3, 2, 7, 5, 9, 6, 1, 4, 8, 10, 2, 0],
    [0, 7, 4, 11, 2, 5, 3, 6, 1, 8, 5, 2],
  ].forEach((g, i) => { d.s.players[i].cells = g.map(down); });
  d.s.discard = [6];
  stack(d.s, [2, 8, 10, 1, 0, 3, 12, 11, 4, 1, -2]);
  d.shot('AU DÉBUT DE CHAQUE MANCHE, TU RETOURNES 2 CARTES DE TON CHOIX.', { focus: ['.status', '.mm-mine'] });
  d.shot('CLIQUE SUR UN BLOC DE GLACE POUR LE RETOURNER.', { same: true, focus: '.mm-mine', click: '.mm-mine [data-cell="5"]', ms: 3000 });
  d.act(0, { type: 'reveal', cell: 5 });
  d.shot('LA GLACE SE FEND : UN 4. ENCORE UNE CARTE.', {
    focus: '.mm-mine', click: '.mm-mine [data-cell="10"]', fx: { burst: '.mm-mine [data-cell="5"]', colors: ICE, count: 14 }, ms: 3200,
  });
  d.act(0, { type: 'reveal', cell: 10 });
  d.shot('UN 9… TU MONTRES 13 POINTS. LES AUTRES RETOURNENT AUSSI LEURS 2 CARTES.', {
    focus: ['.my-zone .seat', '.mm-mine'], mark: '.mm-me .mm-stats', fx: { burst: '.mm-mine [data-cell="10"]', colors: ICE, count: 14 },
  });
  for (const i of [1, 2, 3]) { d.act(i, { type: 'reveal', cell: 0 }); d.act(i, { type: 'reveal', cell: 1 }); }
  d.shot('LÉA MONTRE LE PLUS GROS TOTAL, 21 : C’EST ELLE QUI COMMENCE.', {
    focus: '.seats', mark: '.mm-seat[data-pid="p1"]', toast: 'LÉA COMMENCE (PLUS GROS TOTAL : 21)',
  });

  // -------------------------------------------------------------------------
  d.chapter('1 · PIOCHER ET ÉCHANGER', [
    'À TON TOUR, TU PRENDS UNE CARTE : CELLE DE LA PIOCHE OU CELLE DE LA DÉFAUSSE.',
    'LA CARTE PIOCHÉE PEUT REMPLACER N’IMPORTE QUELLE CARTE DE TA GRILLE, CACHÉE OU NON.',
    'LA CARTE REMPLACÉE PART SUR LA DÉFAUSSE, FACE VISIBLE.',
  ]);
  d.act(1, { type: 'draw' });
  d.act(1, { type: 'swap', cell: 0 }); // LÉA remplace son 12 par un 2
  d.act(2, { type: 'draw' });
  d.act(2, { type: 'flip', cell: 5 });
  d.act(3, { type: 'draw' });
  d.act(3, { type: 'flip', cell: 4 });
  d.shot('À TON TOUR. PREMIER CHOIX : LA PIOCHE, CE TROU DANS LA GLACE.', { focus: '.mm-felt', mark: '.mm-deck' });
  d.shot('TU PIOCHES…', { same: true, focus: '.mm-felt', click: '[data-draw]', ms: 2400 });
  d.act(0, { type: 'draw' });
  d.shot('…UN 1 ! LA CARTE PIOCHÉE S’AFFICHE AU CENTRE, À LA VUE DE TOUS.', { focus: '.mm-felt', mark: '.mm-drawn' });
  d.shot('SOUS CHAQUE CARTE, UN APERÇU DE L’ÉCHANGE : -8 SUR TON 9, « ? » SUR UNE CARTE CACHÉE.', {
    same: true, focus: '.mm-mine', mark: ['.mm-mine [data-cell="10"] .mm-hint', '.mm-mine [data-cell="9"] .mm-hint'], ms: 5200,
  });
  d.shot('TU REMPLACES TON 9 PAR CE 1.', { same: true, focus: ['.mm-felt', '.mm-mine'], click: '.mm-mine [data-cell="10"]', ms: 2800 });
  d.act(0, { type: 'swap', cell: 10 });
  d.shot('LE 9 PART SUR LA DÉFAUSSE, FACE VISIBLE. TON TOUR EST FINI : 8 POINTS DE MOINS.', { focus: ['.mm-felt', '.mm-mine'], mark: '.mm-disc' });

  // -------------------------------------------------------------------------
  d.chapter('2 · … OU DÉFAUSSER ET RETOURNER', [
    'LA CARTE PIOCHÉE NE TE PLAÎT PAS ? TU PEUX LA DÉFAUSSER.',
    'TU DOIS ALORS RETOURNER UNE DE TES CARTES CACHÉES.',
  ]);
  d.act(1, { type: 'draw' });
  d.act(1, { type: 'swap', cell: 1 }); // LÉA remplace son 9 par un 0
  d.act(2, { type: 'draw' });
  d.act(2, { type: 'swap', cell: 5 });
  d.act(3, { type: 'draw' });
  d.act(3, { type: 'flip', cell: 5 });
  d.act(0, { type: 'draw' });
  d.shot('AU TOUR SUIVANT, TU PIOCHES UN 11. BRÛLANT : TU N’EN VEUX PAS.', { focus: '.mm-felt', mark: '.mm-drawn' });
  d.shot('CHOISIS « DÉFAUSSER ET RETOURNER ».', { same: true, focus: ['.mm-felt', '.actions-row'], click: '[data-mode="flip"]', ms: 3000 });
  d.shot('PUIS UN BLOC DE GLACE : SEULES TES CARTES CACHÉES SONT PROPOSÉES.', { same: true, focus: '.mm-mine', click: '.mm-mine [data-cell="0"]' });
  d.act(0, { type: 'flip', cell: 0 });
  d.shot('LE 11 PART À LA DÉFAUSSE, ET TU DÉCOUVRES UN 2. PAS MAL !', {
    focus: ['.mm-felt', '.mm-mine'], mark: '.mm-mine [data-cell="0"]', fx: { burst: '.mm-mine [data-cell="0"]', colors: ICE, count: 14 },
  });

  // -------------------------------------------------------------------------
  d.chapter('3 · PRENDRE LA DÉFAUSSE', [
    'AU LIEU DE PIOCHER, TU PEUX PRENDRE LA CARTE VISIBLE DE LA DÉFAUSSE.',
    'TU DOIS ALORS L’ÉCHANGER AVEC UNE CARTE DE TA GRILLE : PAS QUESTION DE LA REJETER.',
  ]);
  d.act(1, { type: 'draw' });
  d.act(1, { type: 'flip', cell: 4 });
  d.act(2, { type: 'draw' });
  d.act(2, { type: 'swap', cell: 0 });
  d.act(3, { type: 'draw' });
  d.act(3, { type: 'swap', cell: 0 }); // ZOÉ pioche un -2 et le met à la place de son 0
  d.shot('ZOÉ VIENT DE REMPLACER SON 0 PAR UN -2 : LE 0 EST SUR LA DÉFAUSSE. IL T’INTÉRESSE !', { focus: ['.mm-felt', '.seats'], mark: '.mm-disc' });
  d.shot('CLIQUE SUR LA DÉFAUSSE POUR LE PRENDRE…', { same: true, focus: '.mm-felt', click: '[data-discard]', ms: 3000 });
  d.shot('…PUIS SUR LA CARTE À REMPLACER. TON 4 : L’APERÇU ANNONCE -4.', { same: true, focus: '.mm-mine', click: '.mm-mine [data-cell="5"]' });
  d.act(0, { type: 'swap', cell: 5, from: 'discard' });
  d.shot('RETIENS : UNE CARTE PRISE À LA DÉFAUSSE DOIT ÊTRE POSÉE DANS TA GRILLE.', { focus: ['.mm-felt', '.mm-mine'], mark: '.mm-mine [data-cell="5"]' });

  // -------------------------------------------------------------------------
  d.chapter('LA COLONNE DE TROIS', [
    'TROIS CARTES VISIBLES IDENTIQUES DANS UNE MÊME COLONNE : LA COLONNE DISPARAÎT.',
    'ELLE NE COMPTE PLUS : ELLE VAUT 0.',
    'MÊME DE GROSSES CARTES PEUVENT AINSI DEVENIR UNE AUBAINE.',
  ]);
  setup(d, [
    [2, 8, [5], 1, [3], 8, 0, [7], -1, 6, [4], 3],
    [3, [2], 5, 1, [4], 2, [6], 0, 1, [3], 2, [5]],
    [[6], 4, 9, [2], 5, [7], 3, 1, [8], 6, [2], 4],
    [1, 0, [3], 4, [2], 5, 1, [6], 3, [1], 2, 0],
  ], { turn: 0, round: 2, discard: [7], deck: [8], totals: [9, 14, 20, 11] });
  d.shot('TU AS DEUX 8 DANS LA MÊME COLONNE. 16 POINTS… POUR L’INSTANT.', { focus: '.mm-mine', mark: ['.mm-mine [data-cell="1"]', '.mm-mine [data-cell="5"]'] });
  d.shot('TU PIOCHES…', { same: true, focus: ['.mm-felt', '.mm-mine'], click: '[data-draw]', ms: 2400 });
  d.act(0, { type: 'draw' });
  d.shot('…UN TROISIÈME 8 ! SOUS LE 6, L’APERÇU CLIGNOTE : « COLONNE ! ».', { focus: ['.mm-felt', '.mm-mine'], mark: '.mm-mine [data-cell="9"] .mm-hint' });
  d.shot('TU LE POSES À LA PLACE DU 6.', { same: true, focus: '.mm-mine', click: '.mm-mine [data-cell="9"]', ms: 2800 });
  d.act(0, { type: 'swap', cell: 9 });
  d.shot('TROIS 8 ALIGNÉS : LA COLONNE VOLE EN ÉCLATS. 22 POINTS DE MOINS D’UN SEUL COUP !', {
    focus: '.mm-mine', toast: 'TU ÉLIMINES UNE COLONNE DE 8 !', fx: { burst: '.mm-mine [data-cell="5"]', colors: ICE, count: 46, speed: 2.6 }, ms: 5200,
  });

  // -------------------------------------------------------------------------
  d.chapter('FERMER LA MANCHE', [
    'DÈS QU’UN JOUEUR A TOUTES SES CARTES VISIBLES, IL FERME LA MANCHE.',
    'CHACUN DES AUTRES JOUE ENCORE UN TOUR, PUIS ON RETOURNE TOUT ET ON COMPTE.',
    'SI LE FERMEUR N’A PAS LE PLUS PETIT SCORE DE LA MANCHE, SES POINTS SONT DOUBLÉS.',
    'À ÉGALITÉ AUSSI, IL EST DOUBLÉ. UN SCORE NUL OU NÉGATIF N’EST JAMAIS DOUBLÉ.',
  ]);
  setup(d, [
    [0, 1, -1, 2, 1, [3], 0, 2, 3, 1, [2], -2],
    [1, 2, 0, 3, 2, 1, 4, 0, -1, 3, 2, [1]],
    [5, [6], 4, 7, [8], 3, 6, [2], 5, [9], 1, 4],
    [2, 3, [4], 1, 0, [5], 2, 3, [1], 2, 6, 0],
  ], { turn: 1, round: 3, discard: [7], deck: [5, 9, 4, 0], totals: [12, 20, 25, 18] });
  d.shot('LÉA N’A PLUS QU’UNE CARTE CACHÉE. SI ELLE LA RETOURNE, ELLE FERME LA MANCHE.', { focus: '.seats', mark: '.mm-seat[data-pid="p1"]' });
  d.act(1, { type: 'draw' });
  d.act(1, { type: 'flip', cell: 11 });
  d.shot('C’EST FAIT : TOUT EST VISIBLE CHEZ ELLE. DERNIER TOUR POUR LES AUTRES !', {
    focus: ['.seats', '.mm-felt'], mark: '.mm-last', toast: 'LÉA A TOUT RETOURNÉ : DERNIER TOUR !', fx: { rain: 'snow', ms: 2200, shake: true }, ms: 4600,
  });
  d.act(2, { type: 'draw' });
  d.act(2, { type: 'flip', cell: 1 });
  d.act(3, { type: 'draw' });
  d.act(3, { type: 'swap', cell: 10 });
  d.shot('MAX ET ZOÉ ONT JOUÉ. À TOI : TA DERNIÈRE CHANCE DE BAISSER TON SCORE.', { focus: ['.mm-felt', '.mm-mine'], click: '[data-draw]' });
  d.act(0, { type: 'draw' });
  d.shot('UN 0 : TU LE METS À LA PLACE DE TON 3.', { focus: ['.mm-felt', '.mm-mine'], click: '.mm-mine [data-cell="8"]', ms: 3200 });
  d.act(0, { type: 'swap', cell: 8 });
  d.shot('LA MANCHE EST FINIE : TOUTES LES CARTES ENCORE CACHÉES SE RETOURNENT, ET ON COMPTE.', { focus: '.mm-mine' });
  d.shot('TU MARQUES 9 POINTS : LE PLUS PETIT SCORE DE LA MANCHE.', { focus: '.mm-results', mark: '.mm-results tr[data-pid="p0"]' });
  d.shot('LÉA A FERMÉ AVEC 18 : CE N’EST PAS LE PLUS BAS. SES POINTS SONT DOUBLÉS : 36 !', {
    focus: '.mm-results', mark: '.mm-results tr[data-pid="p1"]', toast: 'LÉA : POINTS DOUBLÉS !', fx: { rain: 'snow', ms: 1400, shake: true }, ms: 5200,
  });
  d.shot('LES POINTS S’AJOUTENT AU TOTAL DE CHACUN. EN ROUTE POUR LA MANCHE SUIVANTE.', { same: true, focus: ['.mm-results', '[data-next]'], click: '[data-next]' });

  // -------------------------------------------------------------------------
  d.chapter('LA FIN DE LA PARTIE', [
    'ON ENCHAÎNE LES MANCHES : LES POINTS S’ADDITIONNENT.',
    'DÈS QU’UN JOUEUR ATTEINT LA LIMITE (100 POINTS, RÉGLABLE), LA PARTIE S’ARRÊTE.',
    'LE PLUS PETIT TOTAL GAGNE.',
  ]);
  d.act(0, { type: 'next' });
  d.shot('NOUVELLE MANCHE, NOUVELLES CARTES. LES TOTAUX RESTENT : LE THERMOMÈTRE DE CHACUN GRIMPE.', {
    focus: '.seats', mark: '.mm-seat[data-pid="p2"] .mm-gauge', toast: 'MANCHE 4 : RETOURNEZ 2 CARTES !',
  });
  setup(d, [
    [0, -1, 1, 0, -2, 2, 0, 1, 1, 0, -1, [0]],
    [3, [5], 2, 4, 1, 6, [2], 3, 5, 2, 4, 1],
    [6, 5, [7], 3, [4], 8, 2, 6, 3, [9], 5, 1],
    [1, 2, [3], 0, 4, [1], 3, 2, [5], 1, 2, 3],
  ], { turn: 0, round: 5, discard: [8], deck: [6, 7, 10, 3] });
  d.shot('PLUS TARD… MAX EST À 85 POINTS, TOUT PRÈS DE LA LIMITE DE 100. IL TE RESTE UNE CARTE CACHÉE.', {
    focus: ['.seats', '.mm-mine'], mark: ['.mm-seat[data-pid="p2"] .mm-stats', '.mm-mine [data-cell="11"]'], ms: 5400,
  });
  d.act(0, { type: 'draw' });
  d.shot('TU PIOCHES UN 6 : TU LE DÉFAUSSES…', { focus: ['.mm-felt', '.actions-row'], click: '[data-mode="flip"]', ms: 3200 });
  d.shot('…ET TU RETOURNES TA DERNIÈRE CARTE.', { same: true, focus: '.mm-mine', click: '.mm-mine [data-cell="11"]', ms: 3000 });
  d.act(0, { type: 'flip', cell: 11 });
  d.shot('TOUT EST VISIBLE : TU FERMES AVEC 1 SEUL POINT. LES AUTRES JOUENT LEUR DERNIER TOUR.', {
    focus: ['.mm-felt', '.mm-mine'], mark: '.mm-last', fx: { rain: 'snow', ms: 2000 },
  });
  d.act(1, { type: 'draw' });
  d.act(1, { type: 'flip', cell: 1 });
  d.act(2, { type: 'draw' });
  d.act(2, { type: 'flip', cell: 2 });
  d.act(3, { type: 'draw' });
  d.act(3, { type: 'swap', cell: 4 });
  d.shot('MAX DÉPASSE 100 POINTS : LA PARTIE S’ARRÊTE. TOI, TU AS LE PLUS PETIT SCORE : PAS DE DOUBLE.', {
    focus: '.mm-results', mark: '.mm-results tr[data-pid="p2"]', ms: 5400,
  });
  d.shot('LE PLUS PETIT TOTAL L’EMPORTE : 22 POINTS, C’EST TOI. VICTOIRE !', { focus: ['.over', '.mm-results'], fx: 'confetti', ms: 5600 });
};
