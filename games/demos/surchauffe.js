// Règles en vidéo de SURCHAUFFE : une vraie partie, pioche truquée pour montrer chaque règle.

// Pose des cartes choisies sur le dessus de la pioche : elles sortiront dans cet ordre.
// La composition du paquet ne change pas (on déplace des cartes qui y sont déjà) : le risque affiché reste juste.
function stack(s, ...cards) {
  let top = s.deck.length; // au-delà : les cartes déjà posées sur le dessus
  for (const c of [...cards].reverse()) {
    const i = s.deck.lastIndexOf(c, top - 1);
    if (i < 0) throw new Error(`carte ${c} absente de la pioche`);
    s.deck.splice(i, 1);
    s.deck.push(c);
    top--;
  }
}

// Sort des cartes de la pioche pour les mettre dans le réacteur d'un joueur (une manche déjà entamée)
function give(s, i, ...cards) {
  for (const c of cards) {
    const k = s.deck.lastIndexOf(c);
    if (k < 0) throw new Error(`carte ${c} absente de la pioche`);
    s.deck.splice(k, 1);
    s.players[i].cards.push(c);
  }
}

// Nouvelle table de 4 joueurs : TOI commences
function table(d, { seed = 1, round = 1, totals = [0, 0, 0, 0] } = {}) {
  const s = d.start({ players: 4, options: { goal: 200 }, seed });
  s.first = 0;
  s.turn = 'p0';
  s.round = round;
  totals.forEach((t, i) => { s.players[i].total = t; });
  return s;
}

const FIRE = ['#ffe9a8', '#ffb53c', '#ff6b2c', '#e0304a'];
const GREEN = ['#5cf08a', '#a8ffc0', '#f4fff8'];
const ICE = ['#f4fbff', '#bfefff', '#73d8ff'];
const seat = (i) => `.seats .sc-seat[data-pid="p${i}"]`;

module.exports = (d) => {
  let s;

  // -------------------------------------------------------------------------
  s = table(d, { round: 3, totals: [62, 85, 40, 71] });
  give(s, 0, 'E7', 'E3');
  give(s, 1, 'E10');
  give(s, 2, 'E4', 'E9');
  give(s, 3, 'E12');

  d.chapter('LE BUT DU JEU', [
    'CHACUN ALIMENTE LE RÉACTEUR DE SA FUSÉE AVEC DES CARTES ÉNERGIE (0 À 12) : ELLES VALENT LEUR VALEUR EN POINTS.',
    'À LA FIN DE CHAQUE MANCHE, LES POINTS DE TON RÉACTEUR S’AJOUTENT À TON TOTAL.',
    'LA PARTIE S’ARRÊTE À LA FIN DE LA MANCHE OÙ QUELQU’UN ATTEINT L’OBJECTIF. LE PLUS GROS TOTAL GAGNE.',
  ]);
  d.shot('SURCHAUFFE : UNE COURSE DE FUSÉES, DE 2 À 8 JOUEURS. PIOCHE TANT QUE TU OSES… SANS FAIRE EXPLOSER TON RÉACTEUR.', { focus: ['.seats', '.sc-felt'], ms: 4200 });
  d.shot('LA PIOCHE : SURTOUT DES CARTES ÉNERGIE, NUMÉROTÉES DE 0 À 12. CHACUNE VAUT SA VALEUR EN POINTS.', { focus: ['.sc-pile', '.sc-info'], mark: '.sc-pile' });
  d.shot('TON RÉACTEUR : LES CARTES QUE TU AS PIOCHÉES PENDANT CETTE MANCHE. ICI, 7 + 3 = 10 POINTS EN JEU.', { focus: '.my-zone', mark: '.sc-bay' });
  d.shot('LA COURSE : CHAQUE FUSÉE AVANCE DE SON TOTAL. EN POINTILLÉS, CE QU’ELLE GAGNERAIT EN S’ARRÊTANT MAINTENANT.', { focus: '.sc-race', mark: '.sc-lane.me' });
  d.shot('LA PARTIE S’ARRÊTE À LA FIN DE LA MANCHE OÙ UN JOUEUR ATTEINT L’OBJECTIF : ICI, 200 POINTS.', { focus: ['.g-head', '.sc-felt'], mark: ['.sc-goal', '.sc-flag'] });

  // -------------------------------------------------------------------------
  d.chapter('1 · PIOCHER', [
    'À TON TOUR : PIOCHER (UNE CARTE DE PLUS DANS TON RÉACTEUR) OU T’ARRÊTER.',
    'IL FAUT AU MOINS UNE CARTE ÉNERGIE POUR POUVOIR S’ARRÊTER.',
    'PLUS UNE VALEUR EST FORTE, PLUS ELLE EST FRÉQUENTE : DOUZE CARTES « 12 », MAIS UN SEUL « 1 » ET UN SEUL « 0 ».',
  ]);
  s = table(d, { seed: 2 });
  // la manche entière est écrite d'avance : chapitres 1, 2 et 3
  stack(s, 'E8', 'E11', 'E5', 'E12', 'E4', 'E11', 'E9', 'E10', 'E12', 'E3', 'E9', 'E10', 'E7', 'E2', 'E11', 'E6', 'E5', 'E12');
  d.shot('NOUVELLE MANCHE : TON RÉACTEUR EST VIDE. À TON TOUR, DEUX BOUTONS : PIOCHER OU STOP.', { focus: ['.status', '.sc-actions'], mark: '.sc-actions' });
  d.shot('SANS CARTE ÉNERGIE, IMPOSSIBLE DE T’ARRÊTER : STOP EST GRISÉ. TU PIOCHES.', { same: true, focus: ['.status', '.sc-actions'], click: '[data-draw]' });
  d.act(0, { type: 'draw' });
  d.shot('UN 8 ! LA CELLULE S’ENCLENCHE DANS TON RÉACTEUR : 8 POINTS EN JEU.', {
    focus: '.my-zone', mark: '.sc-hand .sc', fx: { burst: '.sc-hand .sc', shape: 'spark', colors: ['#fff3d4', '#ffcd45', '#73eff7'] },
  });
  d.act(1, { type: 'draw' });
  d.act(2, { type: 'draw' });
  d.act(3, { type: 'draw' });
  d.shot('ON JOUE CHACUN SON TOUR. LÉA TIRE UN 11, MAX UN 5, ZOÉ UN 12.', { focus: '.seats' });
  d.shot('C’EST DE NOUVEAU À TOI. TU REPIOCHES.', { same: true, focus: ['.status', '.sc-actions'], click: '[data-draw]', ms: 2600 });
  d.act(0, { type: 'draw' });
  d.shot('UN 4. TON RÉACTEUR VAUT MAINTENANT 8 + 4 = 12 POINTS.', { focus: '.my-zone', mark: '.sc-me .seat-stats' });

  // -------------------------------------------------------------------------
  d.chapter('2 · LE DOUBLON : SURCHAUFFE !', [
    'SI TU PIOCHES UNE VALEUR D’ÉNERGIE QUE TU AS DÉJÀ, TON RÉACTEUR SURCHAUFFE.',
    'TU MARQUES 0 POINT POUR LA MANCHE ET TU NE JOUES PLUS JUSQU’À LA SUIVANTE.',
    'LE RISQUE AFFICHÉ EST LA PART DE LA PIOCHE QUI TE FERAIT SURCHAUFFER À LA PROCHAINE CARTE.',
  ]);
  d.shot('TON CADRAN DE RISQUE : LA PART DE LA PIOCHE QUI FERAIT DOUBLON AVEC TES CARTES. POUR L’INSTANT, TOUT VA BIEN.', { focus: '.sc-me', mark: '.sc-gauge' });
  d.act(1, { type: 'draw' }); // LÉA : un deuxième 11
  d.shot('LÉA PIOCHE… UN DEUXIÈME 11 ! UNE VALEUR EN DOUBLE : SON RÉACTEUR SURCHAUFFE.', {
    focus: seat(1), mark: `${seat(1)} .sc-row`, toast: 'LÉA SURCHAUFFE ! (DOUBLE 11)',
    fx: { burst: seat(1), shape: 'spark', colors: FIRE, count: 60, speed: 3.4, shake: true },
  });
  d.shot('ELLE PERD TOUT : 0 POINT POUR CETTE MANCHE, ET ELLE NE JOUE PLUS JUSQU’À LA SUIVANTE.', { focus: '.seats', mark: `${seat(1)} .seat-stats` });
  d.act(2, { type: 'draw' }); // MAX 9
  d.act(3, { type: 'draw' }); // ZOÉ 10
  d.act(0, { type: 'draw' }); // TOI 12
  d.act(2, { type: 'draw' }); // MAX 3
  d.act(3, { type: 'draw' }); // ZOÉ 9
  d.act(0, { type: 'draw' }); // TOI 10
  d.act(2, { type: 'draw' }); // MAX 7
  d.act(3, { type: 'draw' }); // ZOÉ 2
  d.act(0, { type: 'draw' }); // TOI 11
  d.shot('TOI, TU AS CONTINUÉ : 12, 10, 11… CHAQUE CARTE FAIT GRIMPER TON RISQUE. AU-DELÀ DE 40 %, LE VOYANT PASSE AU ROUGE.', { focus: '.my-zone', mark: '.sc-gauge', ms: 5600 });

  // -------------------------------------------------------------------------
  d.chapter('3 · S’ARRÊTER À TEMPS', [
    'STOP : TU ENCAISSES LES POINTS DE TON RÉACTEUR ET TU SORS DE LA MANCHE, À L’ABRI.',
    'LA MANCHE CONTINUE POUR LES AUTRES, JUSQU’À CE QUE CHACUN SOIT ARRÊTÉ OU EN SURCHAUFFE.',
    'ALORS CHACUN AJOUTE LES POINTS DE SON RÉACTEUR À SON TOTAL.',
  ]);
  d.act(2, { type: 'draw' }); // MAX 6
  d.act(3, { type: 'draw' }); // ZOÉ 5
  d.shot('À TOI. 45 POINTS EN JEU… MAIS PRESQUE UNE CHANCE SUR DEUX DE TOUT PERDRE À LA PROCHAINE CARTE.', { focus: '.my-zone', mark: '.sc-gauge' });
  d.shot('TU PRÉFÈRES ASSURER : STOP. LE BOUTON RAPPELLE CE QUE TU ENCAISSES.', { same: true, focus: ['.status', '.sc-actions'], click: '[data-stop]' });
  d.act(0, { type: 'stop' });
  d.shot('TES 45 POINTS SONT À L’ABRI : PLUS RIEN NE PEUT TE LES ENLEVER. TU NE PIOCHES PLUS DE LA MANCHE.', {
    focus: '.my-zone', mark: '.sc-me .sc-state', fx: { ring: '.sc-me', color: '#5cf08a', burst: '.sc-me .sc-state', colors: GREEN, count: 14 },
  });
  d.act(2, { type: 'draw' }); // MAX 12
  d.act(3, { type: 'stop' }); // ZOÉ s'arrête
  d.shot('LA MANCHE CONTINUE POUR LES AUTRES : MAX PIOCHE ENCORE, ZOÉ S’ARRÊTE À SON TOUR.', { focus: '.seats' });
  d.act(2, { type: 'stop' });
  d.shot('TOUT LE MONDE EST ARRÊTÉ OU EN SURCHAUFFE : LA MANCHE EST FINIE. CHACUN AJOUTE SES POINTS À SON TOTAL.', { focus: '.sc-results', ms: 5200 });

  // -------------------------------------------------------------------------
  d.chapter('BOOST ET ×2', [
    'BOOST (+2 À +10) : SES POINTS S’AJOUTENT À CEUX DE TA MANCHE.',
    '×2 : DOUBLE LA SOMME DE TES ÉNERGIES, PAS LES BOOSTS.',
    'CES CARTES NE FONT JAMAIS SURCHAUFFER : SEULE UNE ÉNERGIE EN DOUBLE EST DANGEREUSE.',
  ]);
  s = table(d, { seed: 3, round: 2, totals: [45, 0, 42, 38] });
  give(s, 0, 'E9', 'E6');
  give(s, 1, 'E12', 'E7');
  give(s, 2, 'E10');
  give(s, 3, 'E8', 'E2');
  // la suite de la manche : chapitres BOOST ET ×2, puis GEL, TURBO, BOUCLIER
  stack(s, 'B6', 'E5', 'E3', 'E11', 'X2', 'SHIELD', 'E4', 'E12', 'TURBO', 'E6', 'E9', 'E8', 'E7', 'GEL');
  d.shot('MANCHE SUIVANTE. TU AS UN 9 ET UN 6 : 15 POINTS EN JEU.', { focus: '.my-zone', mark: '.sc-hand' });
  d.shot('TU PIOCHES…', { same: true, focus: ['.status', '.sc-actions'], click: '[data-draw]', ms: 2400 });
  d.act(0, { type: 'draw' });
  d.shot('UN BOOST +6 ! IL S’AJOUTE À TA MANCHE : 15 + 6 = 21 POINTS. ET IL NE PEUT JAMAIS FAIRE DOUBLON.', {
    focus: '.my-zone', mark: '.sc-hand [data-card="B6"]', fx: { burst: '.sc-hand [data-card="B6"]', shape: 'star', colors: GREEN },
  });
  d.act(1, { type: 'draw' });
  d.act(2, { type: 'draw' });
  d.act(3, { type: 'draw' });
  d.act(0, { type: 'draw' });
  d.shot('LE ×2 ! IL DOUBLE LA SOMME DE TES ÉNERGIES : (9 + 6) × 2 = 30. LE BOOST S’AJOUTE ENSUITE : 36 POINTS.', {
    focus: '.my-zone', mark: '.sc-hand [data-card="X2"]', fx: { burst: '.sc-hand [data-card="X2"]', shape: 'star', colors: ['#ffcd75', '#e0b8ff', '#fff3d4'] }, ms: 5600,
  });

  // -------------------------------------------------------------------------
  d.chapter('GEL, TURBO, BOUCLIER', [
    'GEL : LE JOUEUR CIBLÉ ENCAISSE SES POINTS ET SORT DE LA MANCHE.',
    'TURBO : LE JOUEUR CIBLÉ RETOURNE 3 CARTES D’AFFILÉE (IL S’ARRÊTE S’IL SURCHAUFFE).',
    'BOUCLIER : IL ANNULE UNE SURCHAUFFE ET PART AVEC LE DOUBLON. SI TU EN AS DÉJÀ UN, TU DONNES LE NOUVEAU À UN AUTRE JOUEUR.',
    'GEL ET TURBO VISENT UN JOUEUR ENCORE EN VOL, TOI COMPRIS.',
  ]);
  d.act(1, { type: 'draw' }); // LÉA : BOUCLIER
  d.shot('LÉA PIOCHE UN BOUCLIER. ELLE LE GARDE DEVANT ELLE : IL ANNULERA SA PROCHAINE SURCHAUFFE.', {
    focus: seat(1), mark: `${seat(1)} .sc-guard`, fx: { ring: seat(1), color: '#5cf08a' },
  });
  d.act(2, { type: 'draw' }); // MAX 4
  d.act(3, { type: 'draw' }); // ZOÉ 12
  d.act(0, { type: 'draw' }); // TOI : TURBO
  d.shot('TU PIOCHES UN TURBO : LE JOUEUR DE TON CHOIX DEVRA RETOURNER 3 CARTES D’AFFILÉE.', { focus: ['.sc-info', '.status', '.sc-targets'], mark: '.sc-pending' });
  d.shot('ZOÉ A DÉJÀ 4 VALEURS : TROIS CARTES DE PLUS, C’EST DANGEREUX POUR ELLE. TU LA VISES.', { same: true, focus: ['.status', '.sc-targets'], click: '[data-target="p3"]' });
  d.act(0, { type: 'target', target: 'p3' });
  d.shot('ZOÉ RETOURNE UN 6, UN 9… PUIS UN DEUXIÈME 8 : SURCHAUFFE !', {
    focus: seat(3), mark: `${seat(3)} .sc-row`, toast: 'ZOÉ SURCHAUFFE ! (DOUBLE 8)',
    fx: { burst: seat(3), shape: 'spark', colors: FIRE, count: 60, speed: 3.4, shake: true },
  });
  d.act(1, { type: 'draw' }); // LÉA : un deuxième 7, absorbé
  d.shot('LÉA TIRE UN DEUXIÈME 7… MAIS SON BOUCLIER ABSORBE LE DOUBLON. ELLE RESTE EN VOL, LE BOUCLIER EST DÉTRUIT.', {
    focus: seat(1), mark: `${seat(1)} .sc-line`, toast: 'LE BOUCLIER DE LÉA ABSORBE LE 7 !',
    fx: { ring: seat(1), color: '#5cf08a', burst: seat(1), shape: 'star', colors: GREEN, count: 34 },
  });
  d.act(2, { type: 'draw' }); // MAX : GEL
  d.shot('MAX PIOCHE UN GEL : LE JOUEUR QU’IL VISE EST ARRÊTÉ D’OFFICE ET ENCAISSE SES POINTS.', { focus: ['.sc-info', '.status'], mark: '.sc-pending' });
  d.act(2, { type: 'target', target: 'p0' });
  d.shot('IL TE VISE, TOI : TON RÉACTEUR EST GELÉ. TU ENCAISSES TES 36 POINTS, MAIS TU NE PEUX PLUS EN GAGNER.', {
    focus: '.my-zone', mark: '.sc-me .sc-state', toast: 'MAX GÈLE TON RÉACTEUR : 36 PTS',
    fx: { burst: '.sc-me', shape: 'snow', colors: ICE, count: 46, ring: '.sc-me', color: '#bfefff' }, ms: 5600,
  });

  // -------------------------------------------------------------------------
  d.chapter('L’HYPERESPACE', [
    '7 VALEURS D’ÉNERGIE DIFFÉRENTES DANS TON RÉACTEUR : HYPERESPACE !',
    'TU GAGNES 15 POINTS DE BONUS, EN PLUS DE TES CARTES.',
    'LA MANCHE S’ARRÊTE AUSSITÔT POUR TOUT LE MONDE : LES JOUEURS ENCORE EN VOL ENCAISSENT LEURS POINTS.',
  ]);
  s = table(d, { seed: 4, round: 3, totals: [81, 124, 55, 38] });
  give(s, 0, 'E1', 'E3', 'E5', 'E7', 'E9', 'E12');
  give(s, 1, 'E10', 'E8', 'B4');
  give(s, 2, 'E11', 'E6');
  give(s, 3, 'E4', 'E2');
  s.players[3].status = 'stopped'; // ZOÉ s'est déjà arrêtée
  stack(s, 'E8');
  d.shot('SIX VALEURS DIFFÉRENTES DANS TON RÉACTEUR : SIX VOYANTS ALLUMÉS. À LA SEPTIÈME, C’EST L’HYPERESPACE.', { focus: '.my-zone', mark: '.sc-me .sc-vals' });
  d.shot('PLUS D’UNE CHANCE SUR TROIS DE SURCHAUFFER… MAIS LE BONUS VAUT LE COUP. TU PIOCHES.', { same: true, focus: ['.sc-me', '.status', '.sc-actions'], click: '[data-draw]' });
  d.act(0, { type: 'draw' });
  d.shot('UN 8 : SEPTIÈME VALEUR ! TU PASSES EN HYPERESPACE : +15 POINTS DE BONUS.', {
    focus: '.sc-results', mark: '.sc-results tr[data-pid="p0"]', toast: 'HYPERESPACE ! +15',
    fx: { rain: 'stars', burst: '.sc-results tr[data-pid="p0"]', shape: 'star', colors: ['#73eff7', '#f4f4f4', '#ffcd75'], count: 60, speed: 3 },
  });
  d.shot('LA MANCHE S’ARRÊTE AUSSITÔT POUR TOUS : LÉA ET MAX, ENCORE EN VOL, ENCAISSENT CE QU’ILS ONT.', {
    focus: '.sc-results', mark: ['.sc-results tr[data-pid="p1"]', '.sc-results tr[data-pid="p2"]'],
  });
  d.shot('LE DÉCOMPTE : LA SOMME DES ÉNERGIES (×2 SI TU AS LA CARTE), PLUS LES BOOSTS, PLUS 15 EN HYPERESPACE.', { focus: '.sc-results', mark: '.sc-results .sc-calc', ms: 5600 });

  // -------------------------------------------------------------------------
  d.chapter('LA FIN DE LA PARTIE', [
    'TANT QUE PERSONNE N’A ATTEINT L’OBJECTIF, ON ENCHAÎNE LES MANCHES. LE PREMIER JOUEUR CHANGE À CHAQUE FOIS.',
    'QUAND UN JOUEUR ATTEINT L’OBJECTIF, ON TERMINE LA MANCHE EN COURS, PUIS LA PARTIE S’ARRÊTE.',
    'LE PLUS GROS TOTAL GAGNE : ON PEUT ENCORE TE DOUBLER PENDANT CETTE DERNIÈRE MANCHE.',
  ]);
  d.shot('FIN DE MANCHE : TU ES À 141 POINTS, LÉA À 146. PERSONNE N’A ENCORE 200 : ON REPART.', { focus: '.sc-score', mark: '.sc-score .sc-race' });
  d.shot('MANCHE SUIVANTE !', { same: true, focus: ['.sc-results', '[data-next]'], click: '[data-next]', ms: 2400 });
  d.act(0, { type: 'next' });
  // la dernière manche, écrite d'avance : LÉA commence
  stack(s, 'E12', 'E9', 'E10', 'E12', 'E10', 'E5', 'E7', 'X2', 'E9', 'E3', 'E11', 'E7', 'E8', 'E6', 'E10');
  d.shot('NOUVELLE MANCHE : RÉACTEURS VIDES. CETTE FOIS, C’EST LÉA QUI COMMENCE : LE PREMIER JOUEUR TOURNE.', { focus: ['.g-head', '.seats'], mark: '.seats .tag-dealer' });
  d.act(1, { type: 'draw' }); // LÉA 12
  d.act(2, { type: 'draw' }); // MAX 9
  d.act(3, { type: 'draw' }); // ZOÉ 10
  d.act(0, { type: 'draw' }); // TOI 12
  d.act(1, { type: 'draw' }); // LÉA 10
  d.act(2, { type: 'draw' }); // MAX 5
  d.act(3, { type: 'draw' }); // ZOÉ 7
  d.act(0, { type: 'draw' }); // TOI ×2
  d.act(1, { type: 'draw' }); // LÉA 9
  d.act(2, { type: 'stop' }); // MAX s'arrête
  d.act(3, { type: 'draw' }); // ZOÉ 3
  d.act(0, { type: 'draw' }); // TOI 11
  d.act(1, { type: 'draw' }); // LÉA 7
  d.act(3, { type: 'stop' }); // ZOÉ s'arrête
  d.act(0, { type: 'draw' }); // TOI 8
  d.shot('PLUS TARD… AVEC TON ×2, TU AS 62 POINTS EN JEU. 141 + 62 = 203 : TA FUSÉE PASSERAIT LA LIGNE.', { focus: ['.sc-race', '.status'], mark: '.sc-lane.me', ms: 5200 });
  d.act(1, { type: 'draw' }); // LÉA 6
  d.shot('À TOI. TU T’ARRÊTES : 203 POINTS, L’OBJECTIF EST ATTEINT. MAIS ON TERMINE D’ABORD LA MANCHE…', { focus: ['.status', '.sc-actions', '.sc-me'], click: '[data-stop]' });
  d.act(0, { type: 'stop' });
  d.shot('LÉA EST SEULE EN VOL. POUR TE DOUBLER, IL LUI FAUT 58 POINTS : ELLE EN A 44. ELLE DOIT PIOCHER.', { focus: ['.seats', '.sc-race'], mark: seat(1) });
  d.act(1, { type: 'draw' }); // LÉA : un deuxième 10
  d.shot('UN DEUXIÈME 10 : SURCHAUFFE ! LA MANCHE EST FINIE, ET QUELQU’UN A ATTEINT L’OBJECTIF.', {
    focus: '.sc-results', mark: '.sc-results tr[data-pid="p1"]', fx: { burst: '.sc-results tr[data-pid="p1"]', shape: 'spark', colors: FIRE, count: 50, speed: 3, shake: true },
  });
  d.shot('AVEC 203 POINTS, LE PLUS GROS TOTAL, TU REMPORTES LA COURSE !', { focus: ['.over', '.seats'], fx: 'confetti', ms: 5600 });
};
