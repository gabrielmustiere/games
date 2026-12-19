// Règles en vidéo des Dés menteurs : une vraie partie, dés truqués pour montrer chaque règle.

// Pose des dés choisis sous les gobelets (hands[i] = dés du joueur i ; [] = éliminé)
function rig(d, hands, turn = null) {
  d.s.players.forEach((p, i) => {
    p.dice = [...hands[i]].sort((a, b) => a - b);
    p.count = p.dice.length;
  });
  if (turn != null) d.s.turn = `p${turn}`;
}

const seat = (i) => `.etiquette-joueur[data-pid="p${i}"]`;
const cup = (i) => `[data-a="des-p${i}"]`;
const face = (f) => `[data-face="${f}"]`;
const SLATE = '[data-a="ardoise"]';
const many = (n) => ['[data-curseur]', String(n)]; // règle le curseur de quantité

module.exports = (d) => {
  // -------------------------------------------------------------------------
  d.start({ players: 4, options: { dice: 5, exact: 1, palifico: 1 } });
  rig(d, [[1, 4, 4, 5, 6], [2, 3, 3, 6, 6], [1, 3, 4, 5, 5], [2, 2, 4, 6, 6]], 0);

  d.chapter('Le but du jeu', [
    'Chacun secoue ses dés sous son gobelet : tu ne vois que les tiens.',
    'On parie sur les dés de toute la table. Qui se trompe perd un dé.',
    'Sans dé, tu es éliminé. Le dernier à avoir des dés gagne.',
  ]);
  d.shot('Dés menteurs : un jeu de bluff venu des Andes, de 2 à 8 joueurs.', { ms: 3600 });
  d.shot('Voici tes 5 dés. Toi seul les vois.', { mark: '.mes-des' });
  d.shot('Les autres cachent les leurs sous leur gobelet : 20 dés en jeu en tout.', { mark: [cup(1), cup(2), cup(3)] });

  // -------------------------------------------------------------------------
  d.chapter('1 · Ouvrir la manche', [
    'Une enchère « 3 × 4 » veut dire : il y a au moins trois 4 sur toute la table.',
    'On parie sur tous les dés en jeu, pas seulement sur les siens.',
    'On n’ouvre pas sur les pacos (les 1).',
  ]);
  d.shot('C’est à toi d’ouvrir : choisis une valeur et une quantité.', { mark: '.abaque' });
  d.shot('Tu as deux 4 et un paco : tu choisis la valeur 4…', { same: true, click: face(4) });
  d.shot('… et tu règles la quantité sur 3 : « au moins trois 4 sur toute la table ».', { same: true, type: many(3) });
  d.shot('L’aide estime tes chances, d’après tes dés et le nombre de dés cachés.', { same: true, mark: '.avis' });
  d.shot('Tu annonces 3 × 4.', { same: true, click: '[data-bid]', ms: 2400 });
  d.act(0, { type: 'bid', qty: 3, face: 4 });
  d.shot('Ton enchère s’inscrit sur l’ardoise. À Léa de parler.', { mark: SLATE });

  // -------------------------------------------------------------------------
  d.chapter('2 · Surenchérir', [
    'À ton tour, tu dois monter : plus de dés, ou autant de dés d’une valeur plus haute.',
    'Après 3 × 4 : 3 × 6 ou 4 × 2 sont permis. 3 × 3 ne l’est pas.',
    'Si tu n’y crois plus, crie Dudo (voir plus loin).',
  ]);
  d.act(1, { type: 'bid', qty: 3, face: 6 });
  d.shot('Léa garde 3 dés mais monte la valeur : 3 × 6.', { mark: [SLATE, seat(1)] });
  d.act(2, { type: 'bid', qty: 4, face: 4 });
  d.act(3, { type: 'bid', qty: 4, face: 5 });
  d.shot('Max ajoute un dé : 4 × 4. Zoé monte la valeur : 4 × 5.', { mark: [seat(2), seat(3)] });
  d.shot('À toi. Et si tu parlais des 3 ?', { same: true, click: face(3) });
  d.shot('4 × 3 ? Refusé : il faut plus de dés, ou une valeur plus haute.', { same: true, type: many(4), mark: '.avis', ms: 4200 });

  // -------------------------------------------------------------------------
  d.chapter('Les pacos, jokers', [
    'Les 1, ou pacos, sont des jokers : ils comptent pour toutes les valeurs.',
    'Passer aux pacos : il suffit de la moitié de la quantité, arrondie au-dessus.',
    'En sortir : il faut le double + 1.',
  ]);
  d.shot('Ton paco, aux points rouges, est un joker : il compte comme un 3, un 5, un 6…', { mark: '.mes-des [data-v="1"]', ms: 4400 });
  d.shot('Tu passes aux pacos…', { same: true, click: face(1), ms: 2400 });
  d.shot('… et la moitié de 4 suffit : 2 pacos au moins.', { same: true, type: many(2), mark: '.avis' });
  d.shot('Tu annonces 2 × paco.', { same: true, click: '[data-bid]', ms: 2400 });
  d.act(0, { type: 'bid', qty: 2, face: 1 });
  d.act(1, { type: 'bid', qty: 5, face: 3 });
  d.shot('Pour en sortir, Léa doit doubler et ajouter 1 : 2 × 2 + 1 = 5. Elle dit 5 × 3.', { mark: SLATE, ms: 4800 });

  // -------------------------------------------------------------------------
  d.chapter('3 · Dudo ! Menteur !', [
    'À ton tour, au lieu de monter, tu peux crier Dudo : « tu mens ! ».',
    'Tous les gobelets se lèvent et on compte les dés, pacos compris.',
    'S’il y en a assez, le crieur perd un dé. Sinon, c’est l’enchérisseur.',
    'Le perdant ouvre la manche suivante.',
  ]);
  d.act(2, { type: 'bid', qty: 6, face: 3 });
  d.act(3, { type: 'bid', qty: 7, face: 3 });
  d.shot('Max dit 6 × 3, puis Zoé 7 × 3. Sept 3 sur 20 dés ? Tu n’y crois pas.', { mark: '.contre', ms: 4400 });
  d.shot('Dudo ! Tu accuses Zoé de mentir.', { same: true, click: '[data-dudo]', ms: 2400 });
  d.act(0, { type: 'dudo' });
  d.shot('Tous les gobelets se lèvent : chacun montre ses dés.', { mark: '.main-levee', ms: 3200 });
  d.shot('On compte les 3, plus les pacos : il y en a 5, pas 7.', { same: true, mark: '.compte' });
  d.shot('Zoé a menti : elle perd un dé. Si elle avait dit vrai, c’est toi qui l’aurais perdu.', { same: true, mark: '.issue', ms: 4800 });
  d.shot('On passe à la manche suivante, que Zoé ouvrira.', { same: true, click: '[data-next]', ms: 2600 });
  d.act(0, { type: 'next' });

  // -------------------------------------------------------------------------
  d.chapter('Pile ! C’est exact', [
    'Pile : tu paries que l’enchère est exacte, ni plus ni moins.',
    'Tu peux le crier même hors de ton tour, mais pas sur ta propre enchère.',
    'Juste : tu regagnes un dé (jamais plus qu’au départ). Faux : tu en perds un.',
    'Pas de Pile quand il ne reste que deux joueurs.',
  ]);
  rig(d, [[1, 3, 5, 5], [2, 4, 5, 6, 6], [1, 2, 3, 3, 6], [2, 4, 4, 6]]);
  d.shot('Nouvelle manche : on secoue les gobelets. Tu as perdu un dé plus tôt : il t’en reste 4.', { mark: '.mes-des', ms: 4400 });
  d.act(3, { type: 'bid', qty: 3, face: 5 });
  d.act(0, { type: 'bid', qty: 4, face: 5 });
  d.act(1, { type: 'bid', qty: 5, face: 5 });
  d.shot('Zoé dit 3 × 5, toi 4 × 5, Léa 5 × 5. Au tour de Max…', { mark: SLATE });
  d.shot('… mais tu as deux 5 et un paco : tu sens le compte juste.', { mark: '.mes-des .touche' });
  d.shot('Le bouton « Pile » est là, même si ce n’est pas ton tour.', { mark: '[data-pile]' });
  d.shot('Pile ! Tu paries qu’il y a exactement 5 cinq.', { same: true, click: '[data-pile]', ms: 2600 });
  d.act(0, { type: 'pile' });
  d.shot('Il y en a pile 5 : tu regagnes ton dé ! Tu repasses à 5.', { mark: '.issue' });

  // -------------------------------------------------------------------------
  d.chapter('Palifico', [
    'Quand un joueur tombe à 1 dé pour la première fois, il ouvre une manche palifico.',
    'Pendant cette manche, les pacos ne sont plus des jokers.',
    'La valeur annoncée ne change plus : seule la quantité monte. On peut ouvrir sur les 1.',
  ]);
  d.start({ players: 4, options: { dice: 5, exact: 1, palifico: 1 }, seed: 3 });
  rig(d, [[3, 6], [2, 2, 5], [1, 4, 4, 6], [3, 5, 6]], 0);
  d.act(0, { type: 'bid', qty: 5, face: 6 });
  d.act(1, { type: 'dudo' });
  d.shot('Plus tard… Tu annonces 5 × 6 et Léa crie Dudo : il n’y en a que 4. Tu tombes à 1 dé.', { mark: '.issue', ms: 4800 });
  d.shot('C’est ta première fois à 1 dé : la prochaine manche sera palifico.', { same: true, mark: '.verdict .palifico' });
  d.shot('On passe à la manche suivante.', { same: true, click: '[data-next]', ms: 2200 });
  d.act(0, { type: 'next' });
  rig(d, [[4], [1, 4, 6], [2, 4, 4, 5], [3, 3, 6]]);
  d.shot('Le bandeau l’annonce : manche palifico. C’est toi qui ouvres.', { mark: '.manche' });
  d.shot('Cette fois, pas de joker. Tu peux même ouvrir sur les 1.', { same: true, mark: face(1) });
  d.shot('Tu choisis la valeur de ton dé, le 4…', { same: true, click: face(4) });
  d.shot('… à 2 × 4. Cette valeur ne changera plus de toute la manche.', { same: true, type: many(2) });
  d.shot('Tu annonces 2 × 4.', { same: true, click: '[data-bid]', ms: 2200 });
  d.act(0, { type: 'bid', qty: 2, face: 4 });
  d.act(1, { type: 'bid', qty: 3, face: 4 });
  d.shot('Léa ne peut que monter la quantité : 3 × 4. Les 4 restent figés.', { mark: SLATE });

  // -------------------------------------------------------------------------
  d.chapter('La fin de la partie', [
    'À 0 dé, tu es éliminé : tu regardes la suite.',
    'Si le perdant est éliminé, c’est le joueur suivant qui ouvre.',
    'Le dernier joueur à avoir encore des dés gagne.',
  ]);
  d.start({ players: 4, options: { dice: 5, exact: 1, palifico: 1 }, seed: 7 });
  rig(d, [[5, 5], [3], [2], []], 2);
  for (const p of d.s.players) p.palificoDone = true;
  d.act(2, { type: 'bid', qty: 3, face: 5 });
  d.shot('Zoé est déjà éliminée. Max, avec son dernier dé, annonce 3 × 5.', { mark: SLATE, ms: 3800 });
  d.shot('Tu as deux 5. Il lui faudrait un 5 ou un paco… Dudo !', { same: true, click: '[data-dudo]', ms: 3600 });
  d.act(0, { type: 'dudo' });
  d.shot('Il n’y en a que 2 : Max perd son dernier dé. Il est éliminé !', { mark: '.issue' });
  d.act(0, { type: 'next' });
  rig(d, [[1, 6], [4], [], []]);
  d.act(0, { type: 'bid', qty: 2, face: 6 });
  d.shot('Duel final, sans Pile. Tu ouvres à 2 × 6, avec ton 6 et ton paco.', { mark: SLATE });
  d.act(1, { type: 'dudo' });
  d.shot('Léa crie Dudo… mais il y a bien 2 six. Elle perd son dernier dé : tu as gagné !', { fx: 'confetti', ms: 5600 });
};
