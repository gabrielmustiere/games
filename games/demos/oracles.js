// Règles en vidéo d'Oracles : une vraie partie à 4 (2 par guilde), grimoire truqué pour montrer chaque règle.
// Toi et Max : guilde du Soleil (Max est l'oracle). Léa et Zoé : guilde de la Lune (Léa est l'oracle).

// Le grimoire : 9 runes du Soleil (qui commence), 8 de la Lune, 7 neutres, 1 mot maudit
const GRID = [
  ['VAGUE', 'sun'], ['CHÂTEAU', 'neutral'], ['HIBOU', 'moon'], ['PIRATE', 'moon'], ['COURONNE', 'sun'],
  ['BALEINE', 'neutral'], ['ÉTOILE', 'moon'], ['FORÊT', 'neutral'], ['PHARE', 'sun'], ['LANTERNE', 'sun'],
  ['DRAGON', 'curse'], ['MIROIR', 'neutral'], ['SABLE', 'sun'], ['TRÉSOR', 'sun'], ['NUAGE', 'moon'],
  ['GUITARE', 'neutral'], ['CHOCOLAT', 'neutral'], ['VOLCAN', 'sun'], ['FANTÔME', 'moon'], ['COMÈTE', 'moon'],
  ['ROBOT', 'neutral'], ['GALAXIE', 'moon'], ['ÉPÉE', 'sun'], ['LICORNE', 'moon'], ['BOUGIE', 'sun'],
];
const at = (w) => GRID.findIndex(([x]) => x === w);

// Partie truquée : guildes formées, Max oracle du Soleil, le Soleil commence
function setup(d) {
  d.start({ players: 4, seed: 3 });
  d.s.words = GRID.map(([w]) => w);
  d.s.key = GRID.map(([, k]) => k);
  d.s.start = 'sun';
  d.act(2, { type: 'oracle' });
  d.act(0, { type: 'go' });
}

// Le début de la partie, jusqu'à l'indice « Feu » et la rune Volcan
function untilFire(d) {
  d.act(2, { type: 'clue', word: 'OCÉAN', count: 2 });
  for (const w of ['VAGUE', 'PHARE', 'PIRATE']) { d.act(0, { type: 'point', i: at(w) }); d.act(0, { type: 'point', i: at(w) }); }
  d.act(1, { type: 'clue', word: 'CIEL', count: 3 });
  for (const w of ['ÉTOILE', 'CHÂTEAU']) { d.act(3, { type: 'point', i: at(w) }); d.act(3, { type: 'point', i: at(w) }); }
  d.act(2, { type: 'clue', word: 'FEU', count: 2 });
  d.act(0, { type: 'point', i: at('VOLCAN') });
  d.act(0, { type: 'point', i: at('VOLCAN') });
}

const W = (w) => `.mot[data-i="${at(w)}"]`;
const guild = (g, more = '') => `.guilde.${g}${more}`;
const left = (g) => `[data-reste="${g}"]`;
const [GRID_BOX, CLUE, FIELD, SEND, PASS, POINTED] = ['.grille-mots', '.indice', '#indice', '[data-send]', '[data-pass]', '.mot.pointe'];

module.exports = (d) => {
  // -------------------------------------------------------------------------
  setup(d);
  d.chapter('Le but du jeu', [
    'Deux guildes de mages s’affrontent : le Soleil et la Lune.',
    'Le grimoire compte 25 mots. Chaque guilde doit y retrouver ses runes cachées.',
    'La première guilde qui a révélé toutes ses runes gagne… si elle évite le mot maudit.',
  ]);
  d.shot('Oracles : deux guildes de mages, un grimoire de 25 mots. De 4 à 10 joueurs.', { ms: 3600 });
  d.shot('Toi, tu es mage du Soleil avec Max. Léa et Zoé forment la guilde de la Lune.', { mark: ['.moi .rang-guilde', '.etiquette-joueur .rang-guilde'] });
  d.shot('Ces 25 tablettes cachent 9 runes du Soleil, 8 de la Lune, 7 mots neutres et 1 mot maudit.', { mark: GRID_BOX, ms: 4600 });
  d.shot('Le Soleil commence : il a une rune de plus à trouver. Le compte des runes est ici.', { mark: '.runes' });

  // -------------------------------------------------------------------------
  d.chapter('La mise en place', [
    'On se répartit en deux guildes d’au moins 2 joueurs.',
    'Chaque guilde a un oracle : lui seul verra la clé du grimoire.',
    'Les autres sont ses mages : ils devinent à partir de ses indices.',
  ]);
  d.start({ players: 4, seed: 3 });
  d.shot('Avant de jouer, on forme les guildes : chacun peut rejoindre le Soleil ou la Lune.', { mark: '[data-team="moon"]' });
  d.shot('Au départ, le premier joueur de chaque guilde est son oracle. Ici, c’est toi.', { mark: guild('sun', ' .oracle') });
  d.shot('Max veut être l’oracle du Soleil : il clique sur « Devenir oracle ».', { as: 2, click: '[data-oracle]' });
  d.act(2, { type: 'oracle' });
  d.shot('Max est l’oracle du Soleil, Léa celui de la Lune. Toi et Zoé êtes les mages.', { mark: [guild('sun', ' .oracle'), guild('moon', ' .oracle')] });
  d.shot('Les deux guildes sont prêtes : c’est parti !', { click: '[data-go]' });

  // -------------------------------------------------------------------------
  setup(d);
  d.chapter('1 · L’oracle donne un indice', [
    'Seul l’oracle voit la clé : à qui appartient chaque mot.',
    'Il donne un indice : un seul mot, plus le nombre de mots visés (0 à 9 ou ∞).',
    'Interdit : un mot de la grille, un mot qui en contient un, ou qui y est contenu.',
    'L’oracle ne dit rien d’autre : ni geste, ni mimique !',
  ]);
  d.shot('Voici l’écran de Max, l’oracle du Soleil : il voit la couleur et le signe de chaque tablette.', { as: 2, mark: GRID_BOX, ms: 4600 });
  d.shot('Soleil, croissant de lune, pierre neutre : ses runes à lui portent le soleil.', { as: 2, mark: [W('VAGUE'), W('PHARE'), W('PIRATE'), W('CHÂTEAU')] });
  d.shot('Et le crâne : le mot maudit. La guilde qui le révèle perd aussitôt.', { as: 2, mark: '.mot.cle.curse' });
  d.shot('Max veut faire deviner Vague et Phare. Il essaie « Phares »… Refusé, trop proche de Phare !', { as: 2, type: [FIELD, 'Phares'], ms: 5200 });
  d.shot('Il écrit plutôt « Océan » : ce mot n’est pas dans la grille.', { as: 2, same: true, type: [FIELD, 'Océan'] });
  d.shot('Il vise 2 mots : il choisit le nombre 2.', { as: 2, same: true, click: '[data-count="2"]' });
  d.shot('Et il envoie son indice.', { as: 2, same: true, click: SEND, ms: 2600 });
  d.act(2, { type: 'clue', word: 'OCÉAN', count: 2 });
  d.shot('Tout le monde lit l’indice : « Océan », 2 mots.', { mark: CLUE, toast: 'Soleil : « Océan », 2' });

  // -------------------------------------------------------------------------
  d.chapter('2 · Pointer, puis révéler', [
    'Les mages de la guilde en train de jouer cherchent les mots de l’indice.',
    'Un clic pointe un mot : toute la guilde le voit. Un second clic le révèle.',
    'Une rune de ta guilde : bravo, tu peux continuer à deviner.',
  ]);
  d.shot('À toi ! « Océan »… La vague, évidemment. Tu cliques dessus pour la pointer.', { click: W('VAGUE') });
  d.act(0, { type: 'point', i: at('VAGUE') });
  d.shot('Ton portrait marque le mot pointé : ta guilde voit ton choix avant que tu ne le révèles.', { mark: POINTED });
  d.shot('Tu recliques sur Vague pour la révéler.', { same: true, click: W('VAGUE'), ms: 2600 });
  d.act(0, { type: 'point', i: at('VAGUE') });
  d.shot('La tablette se retourne : une rune du Soleil ! Ta guilde peut continuer.', { mark: W('VAGUE'), toast: 'Vague : rune du Soleil' });
  d.shot('Le Soleil n’a plus que 8 runes à trouver.', { mark: left('sun') });
  d.shot('Un phare, au bord de l’océan : tu le pointes…', { click: W('PHARE') });
  d.act(0, { type: 'point', i: at('PHARE') });
  d.shot('… et tu le révèles.', { same: true, click: W('PHARE'), ms: 2400 });
  d.act(0, { type: 'point', i: at('PHARE') });
  d.shot('Deuxième rune du Soleil : les deux mots de l’indice sont trouvés.', { mark: W('PHARE') });

  // -------------------------------------------------------------------------
  d.chapter('3 · Essais, erreurs et passe', [
    'La guilde a droit à nombre + 1 essais : pour un indice 2, 3 essais au plus. Avec 0 ou ∞ : illimité.',
    'Mot neutre : le tour s’arrête.',
    'Rune adverse : le tour s’arrête, et la rune compte pour l’autre guilde.',
    'On peut passer la main dès qu’un mot a été révélé.',
  ]);
  d.shot('Indice 2, donc 3 essais : il t’en reste un. Tu peux tenter ta chance… ou passer la main.', { mark: ['.essais', PASS], ms: 5000 });
  d.shot('Tu tentes ta chance avec Pirate, toujours pour l’océan…', { click: W('PIRATE') });
  d.act(0, { type: 'point', i: at('PIRATE') });
  d.shot('… et tu le révèles.', { same: true, click: W('PIRATE'), ms: 2400 });
  d.act(0, { type: 'point', i: at('PIRATE') });
  d.shot('Raté : une rune de la Lune ! Elle compte pour l’adversaire, et ton tour s’arrête.', { mark: W('PIRATE'), toast: 'Pirate : rune de la Lune' });
  d.shot('La Lune a une rune de moins à trouver, sans rien avoir fait.', { mark: left('moon') });
  d.act(1, { type: 'clue', word: 'CIEL', count: 3 });
  d.shot('Au tour de la Lune. Léa, son oracle, donne « Ciel », 3.', { mark: CLUE });
  d.act(3, { type: 'point', i: at('ÉTOILE') });
  d.act(3, { type: 'point', i: at('ÉTOILE') });
  d.act(3, { type: 'point', i: at('CHÂTEAU') });
  d.shot('Zoé a trouvé Étoile. Elle pointe maintenant Château : « un château dans le ciel » ?', { mark: [POINTED, W('ÉTOILE')] });
  d.act(3, { type: 'point', i: at('CHÂTEAU') });
  d.shot('Mot neutre : rien de gagné, et le tour de la Lune s’arrête là.', { mark: W('CHÂTEAU') });
  d.act(2, { type: 'clue', word: 'FEU', count: 2 });
  d.act(0, { type: 'point', i: at('VOLCAN') });
  d.act(0, { type: 'point', i: at('VOLCAN') });
  d.shot('Max donne « Feu », 2. Tu révèles Volcan : rune du Soleil.', { mark: W('VOLCAN') });
  d.shot('Un dragon crache du feu… mais tu as un doute. Tu préfères passer la main.', { click: PASS, ms: 4400 });
  d.act(0, { type: 'pass' });
  d.shot('C’est au tour de la Lune. Et tu as bien fait…', { mark: left('moon'), toast: 'Au tour de la Lune' });

  // -------------------------------------------------------------------------
  d.chapter('Le mot maudit', [
    'Une seule tablette cache le mot maudit.',
    'La guilde qui le révèle perd la partie sur-le-champ, quel que soit le score.',
  ]);
  d.shot('Dans la clé de Max, Dragon portait le crâne : c’était le mot maudit !', { as: 2, mark: W('DRAGON') });
  setup(d);
  untilFire(d);
  d.shot('Imagine que tu aies insisté : tu pointes Dragon…', { click: W('DRAGON') });
  d.act(0, { type: 'point', i: at('DRAGON') });
  d.shot('… et tu le révèles.', { same: true, click: W('DRAGON'), ms: 2400 });
  d.act(0, { type: 'point', i: at('DRAGON') });
  d.shot('Le mot maudit ! Le Soleil perd aussitôt la partie : victoire de la Lune.', { mark: W('DRAGON'), toast: 'Dragon : mot maudit', ms: 4600 });

  // -------------------------------------------------------------------------
  d.chapter('La fin de la partie', [
    'La première guilde dont toutes les runes sont révélées gagne.',
    'Attention : révéler la dernière rune adverse fait gagner l’autre guilde.',
    'Tous les membres de la guilde gagnante l’emportent ensemble.',
  ]);
  setup(d);
  untilFire(d);
  d.act(0, { type: 'pass' });
  // plus tard : toutes les runes du Soleil sont trouvées sauf Lanterne
  for (const [w, k] of GRID) {
    if (k === 'sun' && w !== 'LANTERNE') d.s.revealed[at(w)] = { pid: 'p0', team: 'sun' };
    if (['HIBOU', 'NUAGE', 'COMÈTE', 'GALAXIE'].includes(w)) d.s.revealed[at(w)] = { pid: 'p3', team: 'moon' };
    if (['ROBOT', 'MIROIR'].includes(w)) d.s.revealed[at(w)] = { pid: 'p3', team: 'moon' };
  }
  d.s.turn = 'sun';
  d.s.phase = 'clue';
  d.act(2, { type: 'clue', word: 'LUMIÈRE', count: 1 });
  d.shot('Plus tard… il ne reste qu’une rune au Soleil. Max donne « Lumière », 1.', { mark: [left('sun'), CLUE] });
  d.shot('Tu pointes Lanterne…', { click: W('LANTERNE') });
  d.act(0, { type: 'point', i: at('LANTERNE') });
  d.shot('… et tu la révèles.', { same: true, click: W('LANTERNE'), ms: 2400 });
  d.act(0, { type: 'point', i: at('LANTERNE') });
  d.shot('Dernière rune du Soleil révélée : ta guilde remporte la partie !', { fx: 'confetti', ms: 5200 });
  d.shot('À la fin, toute la clé est dévoilée : chacun voit ce que cachaient les tablettes.', { mark: '.finale', ms: 4200 });
};
