// Règles en vidéo d'ORACLES : une vraie partie à 4 (2 par guilde), grimoire truqué pour montrer chaque règle.
// TOI et MAX : guilde du Soleil (MAX est l'oracle). LÉA et ZOÉ : guilde de la Lune (LÉA est l'oracle).

// Le grimoire : 9 runes du Soleil (qui commence), 8 de la Lune, 7 neutres, 1 mot maudit
const GRID = [
  ['VAGUE', 'sun'], ['CHÂTEAU', 'neutral'], ['HIBOU', 'moon'], ['PIRATE', 'moon'], ['COURONNE', 'sun'],
  ['BALEINE', 'neutral'], ['ÉTOILE', 'moon'], ['FORÊT', 'neutral'], ['PHARE', 'sun'], ['LANTERNE', 'sun'],
  ['DRAGON', 'curse'], ['MIROIR', 'neutral'], ['SABLE', 'sun'], ['TRÉSOR', 'sun'], ['NUAGE', 'moon'],
  ['GUITARE', 'neutral'], ['CHOCOLAT', 'neutral'], ['VOLCAN', 'sun'], ['FANTÔME', 'moon'], ['COMÈTE', 'moon'],
  ['ROBOT', 'neutral'], ['GALAXIE', 'moon'], ['ÉPÉE', 'sun'], ['LICORNE', 'moon'], ['BOUGIE', 'sun'],
];
const at = (w) => GRID.findIndex(([x]) => x === w);

// Partie truquée : guildes formées, MAX oracle du Soleil, le Soleil commence
function setup(d) {
  d.start({ players: 4, seed: 3 });
  d.s.words = GRID.map(([w]) => w);
  d.s.key = GRID.map(([, k]) => k);
  d.s.start = 'sun';
  d.act(2, { type: 'oracle' });
  d.act(0, { type: 'go' });
}

// Le début de la partie, jusqu'à l'indice « FEU » et la rune VOLCAN
function untilFire(d) {
  d.act(2, { type: 'clue', word: 'OCÉAN', count: 2 });
  for (const w of ['VAGUE', 'PHARE', 'PIRATE']) { d.act(0, { type: 'point', i: at(w) }); d.act(0, { type: 'point', i: at(w) }); }
  d.act(1, { type: 'clue', word: 'CIEL', count: 3 });
  for (const w of ['ÉTOILE', 'CHÂTEAU']) { d.act(3, { type: 'point', i: at(w) }); d.act(3, { type: 'point', i: at(w) }); }
  d.act(2, { type: 'clue', word: 'FEU', count: 2 });
  d.act(0, { type: 'point', i: at('VOLCAN') });
  d.act(0, { type: 'point', i: at('VOLCAN') });
}

const W = (w) => `.or-word[data-i="${at(w)}"]`;
const SUN = ['#ffc35a', '#fff0b8', '#f08a4b'];
const MOON = ['#7fdcf0', '#d4ecf8', '#4a86c4'];

module.exports = (d) => {
  // -------------------------------------------------------------------------
  setup(d);
  d.chapter('LE BUT DU JEU', [
    'DEUX GUILDES DE MAGES S’AFFRONTENT : LE SOLEIL ET LA LUNE.',
    'LE GRIMOIRE COMPTE 25 MOTS. CHAQUE GUILDE DOIT Y RETROUVER SES RUNES CACHÉES.',
    'LA PREMIÈRE GUILDE QUI A RÉVÉLÉ TOUTES SES RUNES GAGNE… SI ELLE ÉVITE LE MOT MAUDIT.',
  ]);
  d.shot('ORACLES : DEUX GUILDES DE MAGES, UN GRIMOIRE DE 25 MOTS. DE 4 À 10 JOUEURS.', { ms: 3600 });
  d.shot('TOI, TU ES MAGE DU SOLEIL AVEC MAX. LÉA ET ZOÉ FORMENT LA GUILDE DE LA LUNE.', { focus: '.or-guilds', mark: ['.or-guild.g-sun li[data-pid="p0"]', '.or-guild.g-sun li[data-pid="p2"]'] });
  d.shot('CES 25 TABLETTES CACHENT 9 RUNES DU SOLEIL, 8 DE LA LUNE, 7 MOTS NEUTRES ET 1 MOT MAUDIT.', { focus: '.or-board', ms: 4600 });
  d.shot('LE SOLEIL COMMENCE : IL A UNE RUNE DE PLUS À TROUVER. LE COMPTE DES RUNES EST ICI.', { focus: '.g-head', mark: '.or-score' });

  // -------------------------------------------------------------------------
  d.chapter('LA MISE EN PLACE', [
    'ON SE RÉPARTIT EN DEUX GUILDES D’AU MOINS 2 JOUEURS.',
    'CHAQUE GUILDE A UN ORACLE : LUI SEUL VERRA LA CLÉ DU GRIMOIRE.',
    'LES AUTRES SONT SES MAGES : ILS DEVINENT À PARTIR DE SES INDICES.',
  ]);
  d.start({ players: 4, seed: 3 });
  d.shot('AVANT DE JOUER, ON FORME LES GUILDES : CHACUN PEUT REJOINDRE LE SOLEIL OU LA LUNE.', { focus: '.or-guilds', mark: '[data-team="moon"]' });
  d.shot('AU DÉPART, LE PREMIER JOUEUR DE CHAQUE GUILDE EST SON ORACLE. ICI, C’EST TOI.', { focus: '.or-guild.g-sun', mark: '.or-guild.g-sun .is-oracle' });
  d.shot('MAX VEUT ÊTRE L’ORACLE DU SOLEIL : IL CLIQUE SUR « DEVENIR ORACLE ».', { as: 2, focus: '.or-guild.g-sun', click: '[data-oracle]' });
  d.act(2, { type: 'oracle' });
  d.shot('MAX EST L’ORACLE DU SOLEIL, LÉA CELUI DE LA LUNE. TOI ET ZOÉ ÊTES LES MAGES.', {
    focus: '.or-guilds', mark: ['.or-guild.g-sun .is-oracle', '.or-guild.g-moon .is-oracle'],
  });
  d.shot('LES DEUX GUILDES SONT PRÊTES : C’EST PARTI !', { focus: ['.or-lobby', '.status'], click: '[data-go]' });

  // -------------------------------------------------------------------------
  setup(d);
  d.chapter('1 · L’ORACLE DONNE UN INDICE', [
    'SEUL L’ORACLE VOIT LA CLÉ : À QUI APPARTIENT CHAQUE MOT.',
    'IL DONNE UN INDICE : UN SEUL MOT, PLUS LE NOMBRE DE MOTS VISÉS (0 À 9 OU ∞).',
    'INTERDIT : UN MOT DE LA GRILLE, UN MOT QUI EN CONTIENT UN, OU QUI Y EST CONTENU.',
    'L’ORACLE NE DIT RIEN D’AUTRE : NI GESTE, NI MIMIQUE !',
  ]);
  d.shot('VOICI L’ÉCRAN DE MAX, L’ORACLE DU SOLEIL : IL VOIT LA COULEUR ET LE SIGNE DE CHAQUE TABLETTE.', { as: 2, focus: '.or-board', ms: 4600 });
  d.shot('SOLEIL, CROISSANT DE LUNE, PIERRE NEUTRE : SES RUNES À LUI PORTENT LE SOLEIL.', {
    as: 2, focus: ['.or-board', '.or-legend'], mark: [W('VAGUE'), W('PHARE'), W('PIRATE'), W('CHÂTEAU')],
  });
  d.shot('ET LE CRÂNE : LE MOT MAUDIT. LA GUILDE QUI LE RÉVÈLE PERD AUSSITÔT.', { as: 2, focus: '.or-board', mark: '.or-word.k-curse' });
  d.shot('MAX VEUT FAIRE DEVINER VAGUE ET PHARE. IL ESSAIE « PHARES »… REFUSÉ, TROP PROCHE DE PHARE !', {
    as: 2, focus: '.or-form', type: ['#or-clue', 'PHARES'], ms: 5200,
  });
  d.shot('IL ÉCRIT PLUTÔT « OCÉAN » : CE MOT N’EST PAS DANS LA GRILLE.', { as: 2, same: true, focus: '.or-form', type: ['#or-clue', 'OCÉAN'] });
  d.shot('IL VISE 2 MOTS : IL CHOISIT LE NOMBRE 2.', { as: 2, same: true, focus: '.or-form', click: '[data-count="2"]' });
  d.shot('ET IL ENVOIE SON INDICE.', { as: 2, same: true, focus: '.or-form', click: '[data-send]', ms: 2600 });
  d.act(2, { type: 'clue', word: 'OCÉAN', count: 2 });
  d.shot('TOUT LE MONDE LIT L’INDICE SUR LE PHYLACTÈRE : « OCÉAN », 2 MOTS.', {
    focus: ['.or-clue', '.status'], toast: 'SOLEIL : « OCÉAN » 2', fx: { burst: '.or-clue', colors: SUN, shape: 'star' },
  });

  // -------------------------------------------------------------------------
  d.chapter('2 · POINTER, PUIS RÉVÉLER', [
    'LES MAGES DE LA GUILDE EN TRAIN DE JOUER CHERCHENT LES MOTS DE L’INDICE.',
    'UN CLIC POINTE UN MOT : TOUTE LA GUILDE LE VOIT. UN SECOND CLIC LE RÉVÈLE.',
    'UNE RUNE DE TA GUILDE : BRAVO, TU PEUX CONTINUER À DEVINER.',
  ]);
  d.shot('À TOI ! « OCÉAN »… LA VAGUE, ÉVIDEMMENT. TU CLIQUES DESSUS POUR LA POINTER.', { focus: ['.or-clue', '.or-board'], click: W('VAGUE') });
  d.act(0, { type: 'point', i: at('VAGUE') });
  d.shot('TON AVATAR MARQUE LE MOT POINTÉ : TA GUILDE VOIT TON CHOIX AVANT QUE TU NE LE RÉVÈLES.', { focus: '.or-board', mark: '.or-word.pointed' });
  d.shot('TU RECLIQUES SUR VAGUE POUR LA RÉVÉLER.', { same: true, focus: '.or-board', click: W('VAGUE'), ms: 2600 });
  d.act(0, { type: 'point', i: at('VAGUE') });
  d.shot('LA TABLETTE SE RETOURNE : UNE RUNE DU SOLEIL ! TA GUILDE PEUT CONTINUER.', {
    focus: '.or-board', mark: W('VAGUE'), fx: { burst: W('VAGUE'), colors: SUN, shape: 'star' }, toast: 'VAGUE : RUNE DU SOLEIL !',
  });
  d.shot('LE SOLEIL N’A PLUS QUE 8 RUNES À TROUVER.', { focus: ['.g-head', '.or-guild.g-sun'], mark: ['.or-sc.g-sun', '.or-guild.g-sun .or-pips'] });
  d.shot('UN PHARE, AU BORD DE L’OCÉAN : TU LE POINTES…', { focus: '.or-board', click: W('PHARE') });
  d.act(0, { type: 'point', i: at('PHARE') });
  d.shot('…ET TU LE RÉVÈLES.', { same: true, focus: '.or-board', click: W('PHARE'), ms: 2400 });
  d.act(0, { type: 'point', i: at('PHARE') });
  d.shot('DEUXIÈME RUNE DU SOLEIL : LES DEUX MOTS DE L’INDICE SONT TROUVÉS.', {
    focus: '.or-board', mark: W('PHARE'), fx: { burst: W('PHARE'), colors: SUN, shape: 'star' },
  });

  // -------------------------------------------------------------------------
  d.chapter('3 · ESSAIS, ERREURS ET PASSE', [
    'LA GUILDE A DROIT À NOMBRE + 1 ESSAIS : POUR UN INDICE 2, 3 ESSAIS AU PLUS. AVEC 0 OU ∞ : ILLIMITÉ.',
    'MOT NEUTRE : LE TOUR S’ARRÊTE.',
    'RUNE ADVERSE : LE TOUR S’ARRÊTE, ET LA RUNE COMPTE POUR L’AUTRE GUILDE.',
    'ON PEUT PASSER LA MAIN DÈS QU’UN MOT A ÉTÉ RÉVÉLÉ.',
  ]);
  d.shot('INDICE 2, DONC 3 ESSAIS : IL T’EN RESTE UN. TU PEUX TENTER TA CHANCE… OU PASSER LA MAIN.', {
    focus: ['.or-clue', '.status', '[data-pass]'], mark: ['.or-clue-meta', '[data-pass]'], ms: 5000,
  });
  d.shot('TU TENTES TA CHANCE AVEC PIRATE, TOUJOURS POUR L’OCÉAN…', { focus: '.or-board', click: W('PIRATE') });
  d.act(0, { type: 'point', i: at('PIRATE') });
  d.shot('…ET TU LE RÉVÈLES.', { same: true, focus: '.or-board', click: W('PIRATE'), ms: 2400 });
  d.act(0, { type: 'point', i: at('PIRATE') });
  d.shot('RATÉ : UNE RUNE DE LA LUNE ! ELLE COMPTE POUR L’ADVERSAIRE, ET TON TOUR S’ARRÊTE.', {
    focus: '.or-board', mark: W('PIRATE'), fx: 'shake', toast: 'PIRATE : RUNE DE LA LUNE !',
  });
  d.shot('LA LUNE A UNE RUNE DE MOINS À TROUVER, SANS RIEN AVOIR FAIT.', { focus: '.g-head', mark: '.or-sc.g-moon' });
  d.act(1, { type: 'clue', word: 'CIEL', count: 3 });
  d.shot('AU TOUR DE LA LUNE. LÉA, SON ORACLE, DONNE « CIEL » 3.', { focus: ['.or-clue', '.or-guild.g-moon'], fx: { burst: '.or-clue', colors: MOON, shape: 'star' } });
  d.act(3, { type: 'point', i: at('ÉTOILE') });
  d.act(3, { type: 'point', i: at('ÉTOILE') });
  d.act(3, { type: 'point', i: at('CHÂTEAU') });
  d.shot('ZOÉ A TROUVÉ ÉTOILE. ELLE POINTE MAINTENANT CHÂTEAU : « UN CHÂTEAU DANS LE CIEL » ?', { focus: '.or-board', mark: ['.or-word.pointed', W('ÉTOILE')] });
  d.act(3, { type: 'point', i: at('CHÂTEAU') });
  d.shot('MOT NEUTRE : UNE PIERRE FISSURÉE. RIEN DE GAGNÉ, ET LE TOUR DE LA LUNE S’ARRÊTE LÀ.', {
    focus: '.or-board', mark: W('CHÂTEAU'), fx: { burst: W('CHÂTEAU'), colors: ['#7a6e9e', '#b4a8d0'], shape: 'smoke' },
  });
  d.act(2, { type: 'clue', word: 'FEU', count: 2 });
  d.act(0, { type: 'point', i: at('VOLCAN') });
  d.act(0, { type: 'point', i: at('VOLCAN') });
  d.shot('MAX DONNE « FEU » 2. TU RÉVÈLES VOLCAN : RUNE DU SOLEIL.', { focus: ['.or-clue', '.or-board'], mark: W('VOLCAN') });
  d.shot('UN DRAGON CRACHE DU FEU… MAIS TU AS UN DOUTE. TU PRÉFÈRES PASSER LA MAIN.', { focus: ['.or-board', '[data-pass]'], click: '[data-pass]', ms: 4400 });
  d.act(0, { type: 'pass' });
  d.shot('C’EST AU TOUR DE LA LUNE. ET TU AS BIEN FAIT…', { focus: ['.or-guilds', '.status'], mark: '.or-guild.g-moon', toast: 'AU TOUR DE LA LUNE' });

  // -------------------------------------------------------------------------
  d.chapter('LE MOT MAUDIT', [
    'UNE SEULE TABLETTE CACHE LE MOT MAUDIT.',
    'LA GUILDE QUI LE RÉVÈLE PERD LA PARTIE SUR-LE-CHAMP, QUEL QUE SOIT LE SCORE.',
  ]);
  d.shot('DANS LA CLÉ DE MAX, DRAGON PORTAIT LE CRÂNE : C’ÉTAIT LE MOT MAUDIT !', { as: 2, focus: '.or-board', mark: W('DRAGON') });
  setup(d);
  untilFire(d);
  d.shot('IMAGINE QUE TU AIES INSISTÉ : TU POINTES DRAGON…', { focus: '.or-board', click: W('DRAGON') });
  d.act(0, { type: 'point', i: at('DRAGON') });
  d.shot('…ET TU LE RÉVÈLES.', { same: true, focus: '.or-board', click: W('DRAGON'), ms: 2400 });
  d.act(0, { type: 'point', i: at('DRAGON') });
  d.shot('LE MOT MAUDIT ! LE SOLEIL PERD AUSSITÔT LA PARTIE : VICTOIRE DE LA LUNE.', {
    focus: '.or-board', mark: W('DRAGON'), fx: 'shake', toast: 'DRAGON : LE MOT MAUDIT !', ms: 4600,
  });

  // -------------------------------------------------------------------------
  d.chapter('LA FIN DE LA PARTIE', [
    'LA PREMIÈRE GUILDE DONT TOUTES LES RUNES SONT RÉVÉLÉES GAGNE.',
    'ATTENTION : RÉVÉLER LA DERNIÈRE RUNE ADVERSE FAIT GAGNER L’AUTRE GUILDE.',
    'TOUS LES MEMBRES DE LA GUILDE GAGNANTE L’EMPORTENT ENSEMBLE.',
  ]);
  setup(d);
  untilFire(d);
  d.act(0, { type: 'pass' });
  // plus tard : toutes les runes du Soleil sont trouvées sauf LANTERNE
  for (const [w, k] of GRID) {
    if (k === 'sun' && w !== 'LANTERNE') d.s.revealed[at(w)] = { pid: 'p0', team: 'sun' };
    if (['HIBOU', 'NUAGE', 'COMÈTE', 'GALAXIE'].includes(w)) d.s.revealed[at(w)] = { pid: 'p3', team: 'moon' };
    if (['ROBOT', 'MIROIR'].includes(w)) d.s.revealed[at(w)] = { pid: 'p3', team: 'moon' };
  }
  d.s.turn = 'sun';
  d.s.phase = 'clue';
  d.act(2, { type: 'clue', word: 'LUMIÈRE', count: 1 });
  d.shot('PLUS TARD… IL NE RESTE QU’UNE RUNE AU SOLEIL. MAX DONNE « LUMIÈRE » 1.', { focus: ['.g-head', '.or-clue'], mark: ['.or-sc.g-sun', '.or-clue'] });
  d.shot('TU POINTES LANTERNE…', { focus: '.or-board', click: W('LANTERNE') });
  d.act(0, { type: 'point', i: at('LANTERNE') });
  d.shot('…ET TU LA RÉVÈLES.', { same: true, focus: '.or-board', click: W('LANTERNE'), ms: 2400 });
  d.act(0, { type: 'point', i: at('LANTERNE') });
  d.shot('DERNIÈRE RUNE DU SOLEIL RÉVÉLÉE : TA GUILDE REMPORTE LA PARTIE !', { fx: 'confetti', ms: 5200 });
  d.shot('À LA FIN, TOUTE LA CLÉ EST DÉVOILÉE : CHACUN VOIT CE QUE CACHAIENT LES TABLETTES.', { focus: '.or-board', ms: 4200 });
};
