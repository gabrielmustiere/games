// Règles en vidéo du TAROT AFRICAIN : une vraie partie, mains choisies pour montrer chaque règle.

// Distribue des mains choisies (hands[i] = cartes du joueur i), comme le ferait startRound()
function deal(s, hands, dealer) {
  const n = s.players.length;
  s.dealer = dealer;
  s.order = [];
  for (let i = 1; i <= n; i++) {
    const p = s.players[(dealer + i) % n];
    if (p.alive) s.order.push(p.id);
  }
  s.players.forEach((p, i) => {
    p.hand = p.alive ? [...hands[i]].sort((a, b) => a - b) : [];
    p.bid = null;
    p.won = 0;
  });
  s.cards = hands[s.players.findIndex((p) => p.alive)].length;
  s.phase = 'bid';
  s.turn = s.order[0];
  s.trick = [];
  s.trickDone = false;
  s.trickWinner = null;
  s.excuseAs = null;
  s.results = null;
}

module.exports = (d) => {
  // -------------------------------------------------------------------------
  d.start({ players: 4, options: { lives: 5, start: 5 } });
  // TOI donnes : LÉA parle la première, TOI en dernier
  deal(d.s, [[2, 8, 12, 16, 20], [1, 5, 11, 15, 19], [4, 7, 9, 13, 21], [3, 6, 10, 14, 17]], 0);

  d.chapter('Le but du jeu', [
    'À chaque manche, tu paries sur le nombre de plis que tu vas gagner.',
    'Chaque pli d’écart avec ton annonce te coûte une vie.',
    'À 0 vie, tu es éliminé. Le dernier en vie gagne.',
  ]);
  d.shot('Tarot africain : un jeu de plis et de paris, de 2 à 5 joueurs.', { ms: 3400 });
  d.shot('Voici ta main. Le jeu compte 22 cartes : les atouts de 1 à 21, et l’Excuse.');
  d.shot('Plus le nombre est grand, plus la carte est forte. Ton 20 est presque imbattable.', { mark: '.hand [data-card="20"]' });
  d.shot('Tu as 5 vies. Chaque annonce ratée en fait fondre.', { mark: '.moi .vies' });
  d.shot('Autour de la table : les vies des autres, leurs annonces, leurs plis… et leurs cartes cachées.', { mark: '.etiquette-joueur' });

  // -------------------------------------------------------------------------
  d.chapter('1 · Annoncer', [
    'Chacun son tour, on annonce combien de plis on pense gagner (0 est permis).',
    'Le dernier à parler ne peut pas faire tomber le total des annonces sur le nombre de plis.',
    'Résultat : il y a toujours au moins un joueur qui se trompe.',
  ]);
  d.shot('On annonce à tour de rôle. Léa parle la première.', { mark: '.etiquette-joueur[data-pid="p1"]' });
  d.act(1, { type: 'bid', bid: 1 });
  d.shot('Léa annonce 1 pli.', { mark: '.etiquette-joueur[data-pid="p1"] .plis', toast: 'Léa annonce 1', ms: 2600 });
  d.act(2, { type: 'bid', bid: 2 });
  d.act(3, { type: 'bid', bid: 1 });
  d.shot('Max en annonce 2, Zoé 1. Le total est déjà de 4 plis.', { mark: '.manche .annonces' });
  d.shot('À toi, en dernier. Le total ne doit pas faire pile 5 : annoncer 1 t’est interdit.', { mark: '[data-bid="1"]', ms: 5200 });
  d.shot('Avec ton 16 et ton 20, tu vises 2 plis.', { same: true, click: '[data-bid="2"]' });
  d.act(0, { type: 'bid', bid: 2 });
  d.shot('6 plis annoncés pour 5 à prendre : quelqu’un perdra forcément une vie.', { mark: '.manche .annonces' });

  // -------------------------------------------------------------------------
  d.chapter('2 · Jouer les plis', [
    'Chacun pose une carte, dans l’ordre de la table.',
    'La carte la plus forte remporte le pli.',
    'Aucune obligation : tu joues la carte que tu veux.',
    'Le gagnant du pli entame le suivant.',
  ]);
  d.act(1, { type: 'play', card: 15 });
  d.shot('Léa entame le premier pli avec son 15.', { ms: 2800 });
  d.act(2, { type: 'play', card: 7 });
  d.act(3, { type: 'play', card: 17 });
  d.shot('Max se débarrasse d’un petit 7. Zoé monte au 17.');
  d.shot('À toi. Rien ne t’oblige à monter… mais tu veux ce pli.', { point: '.hand [data-card="20"]' });
  d.shot('Tu poses ton 20.', { same: true, click: '.hand [data-card="20"]', ms: 2400 });
  d.act(0, { type: 'play', card: 20 });
  d.shot('Le 20 est la plus forte : le pli est pour toi !', {
    mark: '[data-a="gagnant"]', fx: { burst: '[data-a="gagnant"]', colors: ['#ffcd75', '#a7f070', '#f4f4f4'] },
  });
  d.shot('Ton compteur passe à 1 pli, sur 2 annoncés. C’est toi qui entames le suivant.', { mark: '.moi .plis' });
  d.shot('Pour ne pas dépasser ton annonce, tu entames petit : ton 2.', { same: true, click: '.hand [data-card="2"]' });
  d.act(0, { type: 'play', card: 2 });
  d.act(1, { type: 'play', card: 1 });
  d.act(2, { type: 'play', card: 4 });
  d.act(3, { type: 'play', card: 3 });
  d.shot('Ce pli-là part chez Max, avec son 4. Exactement ce que tu voulais.', { mark: '[data-a="gagnant"]' });

  // la manche se termine : TOI 2/2, LÉA 1/1, MAX 2/2, ZOÉ 0/1
  d.act(2, { type: 'play', card: 21 });
  d.act(3, { type: 'play', card: 6 });
  d.act(0, { type: 'play', card: 8 });
  d.act(1, { type: 'play', card: 5 });
  d.act(2, { type: 'play', card: 9 });
  d.act(3, { type: 'play', card: 14 });
  d.shot('Plus tard… Zoé a posé un 14. Il te manque un pli : c’est le moment.', { point: '.hand [data-card="16"]' });
  d.shot('Ton 16 passe devant.', { same: true, click: '.hand [data-card="16"]', ms: 2400 });
  d.act(0, { type: 'play', card: 16 });
  d.act(1, { type: 'play', card: 11 });
  d.shot('Deuxième pli : ton annonce est remplie.', { mark: '.moi .plis', fx: { burst: '[data-a="gagnant"]', colors: ['#ffcd75', '#f4f4f4'] } });

  // -------------------------------------------------------------------------
  d.chapter('3 · Compter les vies', [
    'À la fin de la manche, on compare l’annonce et les plis de chacun.',
    'Un pli de trop ou de moins : une vie perdue. Deux d’écart : deux vies.',
    'Les manches raccourcissent : 5 cartes, puis 4, 3, 2, 1… et on repart à 5.',
  ]);
  d.act(0, { type: 'play', card: 12 });
  d.act(1, { type: 'play', card: 19 });
  d.act(2, { type: 'play', card: 13 });
  d.act(3, { type: 'play', card: 10 });
  d.shot('Fin de la manche : on compare les annonces et les plis.');
  d.shot('Toi : 2 annoncés, 2 gagnés. Parfait, aucune vie perdue.', { mark: '.results tbody tr:nth-child(1)' });
  d.shot('Zoé avait annoncé 1 pli et n’en fait aucun : une vie en moins.', {
    mark: '.results tbody tr:nth-child(4)', fx: 'shake',
  });
  d.shot('On passe à la manche suivante…', { same: true, click: '[data-next]', ms: 2600 });
  d.act(0, { type: 'next' });
  d.shot('…avec une carte de moins : 4 cartes. Puis 3, 2, 1, et on repart à 5.', { mark: '.manche .titre', toast: 'Manche 2 · 4 cartes' });

  // -------------------------------------------------------------------------
  d.chapter('L’Excuse', [
    'L’Excuse est la 22ᵉ carte. Elle vaut 0 ou 22 : tu choisis au moment de la jouer.',
    '22 : elle bat toutes les autres. 0 : elle perd à coup sûr.',
    'Elle te permet de gagner ou de refuser un pli, selon ce qui t’arrange.',
  ]);
  d.start({ players: 4, options: { lives: 5, start: 5 }, seed: 5 });
  d.s.round = 3;
  deal(d.s, [[0, 6, 13], [2, 10, 18], [5, 9, 16], [3, 11, 20]], 3); // TOI parles et joues en premier
  d.act(0, { type: 'bid', bid: 1 });
  d.act(1, { type: 'bid', bid: 1 });
  d.act(2, { type: 'bid', bid: 0 });
  d.act(3, { type: 'bid', bid: 2 });
  d.shot('L’Excuse est une carte à part : elle vaut 0 ou 22, au choix.', { mark: '.hand [data-card="0"]' });
  d.shot('Tu as annoncé 1 pli. Pour l’assurer tout de suite, tu joues l’Excuse…', { same: true, click: '.hand [data-card="0"]' });
  d.shot('…et tu choisis sa valeur : 22, la plus forte du jeu.', { same: true, click: '[data-play-exc="22"]', ms: 4200 });
  d.act(0, { type: 'play', card: 0, as: 22 });
  d.act(1, { type: 'play', card: 18 });
  d.act(2, { type: 'play', card: 5 });
  d.act(3, { type: 'play', card: 20 });
  d.shot('Même le 20 de Zoé s’incline : l’Excuse à 22 remporte le pli.', {
    mark: '[data-a="gagnant"]', fx: { burst: '[data-a="gagnant"]', colors: ['#73eff7', '#ffcd75', '#f4f4f4'] },
  });
  d.shot('À l’inverse, jouée à 0, elle perd toujours : idéal pour éviter un pli de trop.');

  // -------------------------------------------------------------------------
  d.chapter('La manche à 1 carte', [
    'À la manche d’une seule carte, chacun pose sa carte sur son front.',
    'Tu vois les cartes des autres, jamais la tienne.',
    'On annonce 0 ou 1 pli, puis tout le monde révèle en même temps.',
  ]);
  d.start({ players: 4, options: { lives: 5, start: 5 }, seed: 9 });
  d.s.round = 5;
  d.s.players[1].lives = 3;
  d.s.players[2].lives = 4;
  d.s.players[3].lives = 2;
  deal(d.s, [[9], [18], [3], [12]], 0);
  d.shot('À 1 carte, tout change : ta carte est collée sur ton front. Tu ne la vois pas !', { mark: '.hand .carte' });
  d.shot('En revanche, tu vois celles de tous les autres.', { mark: ['[data-a="front-p1"]', '[data-a="front-p2"]', '[data-a="front-p3"]'] });
  d.act(1, { type: 'bid', bid: 0 });
  d.act(2, { type: 'bid', bid: 0 });
  d.act(3, { type: 'bid', bid: 0 });
  d.shot('Léa ne sait pas qu’elle porte un 18 : elle annonce 0. Max et Zoé aussi.', { mark: '.etiquette-joueur[data-pid="p1"]' });
  d.shot('Toi, tu vois ce 18 : tu ne feras pas le pli. Tu annonces 0.', { click: '[data-bid="0"]', ms: 4600 });
  d.act(0, { type: 'bid', bid: 0 });
  d.shot('On révèle : le 18 de Léa gagne le pli… elle qui avait annoncé 0 perd une vie.', {
    mark: '[data-a="gagnant"]', fx: 'shake', ms: 5200,
  });

  // -------------------------------------------------------------------------
  d.chapter('La fin de la partie', [
    'Un joueur à 0 vie est éliminé : il regarde la suite.',
    'Le dernier joueur en vie remporte la partie.',
    'Si tous tombent en même temps, celui qui est le moins bas l’emporte.',
  ]);
  d.start({ players: 4, options: { lives: 5, start: 5 }, seed: 11 });
  d.s.round = 10;
  for (const i of [2, 3]) { d.s.players[i].lives = 0; d.s.players[i].alive = false; }
  d.s.players[0].lives = 2;
  d.s.players[1].lives = 1;
  deal(d.s, [[5], [3], [], []], 0);
  d.shot('Max et Zoé sont éliminés. Il ne reste que Léa et toi : elle n’a plus qu’une vie.', { mark: '.etiquette-joueur[data-pid="p1"] .vies' });
  d.act(1, { type: 'bid', bid: 1 });
  d.shot('Léa voit ton petit 5 et tente le pli. Toi, tu vois son 3 : tu annonces 1.', { click: '[data-bid="1"]', ms: 5000 });
  d.act(0, { type: 'bid', bid: 1 });
  d.shot('Ton 5 bat son 3. Léa perd sa dernière vie : tu es le dernier en vie, c’est gagné !', { fx: 'confetti', ms: 5600 });
};
