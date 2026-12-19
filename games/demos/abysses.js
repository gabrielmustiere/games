// Règles en vidéo d'Abysses : une vraie partie à 3 joueurs, mains et missions choisies pour montrer chaque règle.

const ORDER = { R: 0, G: 1, B: 2, Y: 3, S: 4 };
const sortHand = (h) => [...h].sort((a, b) => ORDER[a[0]] - ORDER[b[0]] || Number(a.slice(1)) - Number(b.slice(1)));

// Prépare une plongée à la main, comme startDive() : mains, carte hors jeu, missions [carte, jeton, propriétaire, faite]
function rig(s, { depth, hands, out, missions, attempt = 1, dives = depth, phase = 'draft', turn = null, captain = null, won = null }) {
  s.depth = depth;
  s.attempt = attempt;
  s.dives = dives;
  s.outCard = out;
  s.players.forEach((p, i) => {
    p.hand = sortHand(hands[i]);
    p.won = won ? won[i] : 0;
    p.comm = null;
    p.commUsed = false;
  });
  s.captain = captain || s.players.find((p) => p.hand.includes('S4')).id;
  let seq = 0;
  s.missions = missions.map(([card, token = null, owner = null, done = false]) => ({ card, owner, token, done, failed: false, seq: done ? ++seq : null }));
  s.doneSeq = seq;
  s.draftOrder = [];
  const n = s.players.length;
  let k = s.players.findIndex((p) => p.id === s.captain);
  for (let i = 0; i < s.missions.length; i++) { s.draftOrder.push(s.players[k].id); k = (k + 1) % n; }
  s.draftIdx = phase === 'draft' ? 0 : s.draftOrder.length;
  s.phase = phase;
  s.turn = turn || s.captain;
  s.trick = [];
  s.trickDone = false;
  s.trickWinner = null;
  s.tricks = won ? won.reduce((a, b) => a + b, 0) : 0;
  s.result = null;
  s.winners = null;
}

const hand = (card) => `.hand [data-card="${card}"]`;
const mission = (card) => `.mission[data-mission="${card}"]`;
const WIN = '[data-a="gagnant"]';

module.exports = (d) => {
  // -------------------------------------------------------------------------
  d.start({ players: 3, options: { goal: 10 }, seed: 3 });
  rig(d.s, {
    depth: 2,
    dives: 2,
    out: 'G5',
    hands: [
      ['S4', 'S2', 'R2', 'R3', 'R8', 'R9', 'B3', 'B8', 'B9', 'Y2', 'Y5', 'Y9', 'G9'],
      ['R1', 'R4', 'R5', 'R6', 'R7', 'B7', 'Y1', 'Y3', 'Y4', 'Y7', 'G1', 'G3', 'G7'],
      ['B1', 'B2', 'B4', 'B5', 'B6', 'Y6', 'Y8', 'S1', 'S3', 'G2', 'G4', 'G6', 'G8'],
    ],
    missions: [['B7'], ['Y4']],
  });

  d.chapter('Le but du jeu', [
    'Jeu coopératif : tout l’équipage gagne ou perd ensemble, de 3 à 5 joueurs.',
    'Chaque plongée a ses missions : des cartes qu’un joueur précis doit remporter dans un pli.',
    'Plongée réussie : on descend de 100 m. Atteindre la profondeur choisie gagne la partie.',
  ]);
  d.shot('Abysses : un jeu de plis en équipe. Tout l’équipage du sous-marin gagne ou perd ensemble.', { ms: 3800 });
  d.shot('Le profondimètre : chaque plongée réussie fait descendre le sous-marin de 100 m.', { mark: '[data-a="sous-marin"]' });
  d.shot('L’objectif est choisi avant le départ : ici 1000 m. Une plongée ratée se retente autant qu’il faut.', { mark: '.fond' });
  d.shot('À chaque plongée, des missions : ces cartes devront être remportées par un joueur précis.', { mark: [mission('B7'), mission('Y4')] });

  // -------------------------------------------------------------------------
  d.chapter('Les cartes', [
    '4 couleurs de 1 à 9 : corail, algue, lagon, sable. Et 4 sonars, de 1 à 4 : c’est l’atout.',
    'Tout le paquet est distribué. À 3 joueurs, une carte de couleur est mise hors jeu, annoncée à tous.',
    'Le capitaine est celui qui a le sonar 4.',
  ]);
  d.shot('Ta main : 13 cartes. Quatre couleurs de 1 à 9, chacune avec son dessin : ici tes coraux.', { mark: '.hand [data-suit="R"]' });
  d.shot('Les sonars (1 à 4) sont l’atout : un sonar bat n’importe quelle couleur.', { mark: '.hand [data-suit="S"]' });
  d.shot('À 3 joueurs, une carte est mise de côté et annoncée : personne n’a l’algue 5.', { mark: '.hors-jeu' });
  d.shot('Tu as le sonar 4 : tu es le capitaine. Tu choisis ta mission et tu entames en premier.', { mark: ['.moi .donneur', hand('S4')] });

  // -------------------------------------------------------------------------
  d.chapter('1 · Répartir les missions', [
    'Chacun à son tour prend une mission, en commençant par le capitaine.',
    'Il devra remporter le pli qui contient cette carte.',
    'Si un autre joueur la remporte, la plongée est ratée.',
  ]);
  d.shot('À 200 m, deux missions : le lagon 7 et le sable 4. Le capitaine choisit en premier.', { mark: ['[data-draft="B7"]', '[data-draft="Y4"]'] });
  d.shot('Tu as le lagon 9, le plus fort : tu prends le lagon 7.', { same: true, click: '[data-draft="B7"]' });
  d.act(0, { type: 'draft', card: 'B7' });
  d.shot('À Léa de choisir. Il ne reste que le sable 4 : ce sera sa mission.', { mark: mission('Y4') });
  d.act(1, { type: 'draft', card: 'Y4' });
  d.shot('Missions réparties : chaque plaquette porte le nom de celui qui doit gagner la carte.', { mark: [mission('B7'), mission('Y4')] });

  // -------------------------------------------------------------------------
  d.chapter('2 · Jouer les plis', [
    'Le capitaine entame. Chacun joue une carte, dans l’ordre de la table.',
    'Fournis la couleur demandée si tu peux. Sinon, joue ce que tu veux, sonar compris.',
    'Le plus fort sonar gagne le pli ; sans sonar, la plus forte carte de la couleur demandée.',
    'Le gagnant du pli entame le suivant.',
  ]);
  d.shot('À toi d’entamer : tu ouvres avec un petit corail, le 2.', { click: hand('R2') });
  d.act(0, { type: 'play', card: 'R2' });
  d.act(1, { type: 'play', card: 'R5' });
  d.shot('Léa a du corail : elle doit fournir. Elle pose son 5.', { mark: '[data-a="pli-p1"]' });
  d.act(2, { type: 'play', card: 'S1' });
  d.shot('Max n’a pas de corail : il joue ce qu’il veut… et coupe avec son sonar 1 !', { mark: WIN });
  d.shot('Un sonar bat toutes les couleurs : le pli est pour Max, qui entamera le suivant.', { mark: '.etiquette-joueur[data-pid="p2"]' });

  // -------------------------------------------------------------------------
  d.chapter('3 · Communiquer', [
    'Une fois par plongée, entre deux plis, tu peux révéler une carte (jamais un sonar).',
    'Elle doit être ta plus haute, ta plus basse ou ta seule de sa couleur : tu le dis avec.',
    'Aucune autre information : pas un mot sur tes cartes !',
  ]);
  d.shot('Le pli est fini : c’est le moment de communiquer. Tu appuies sur « Révéler une carte ».', { click: '[data-comm]' });
  d.shot('Seules s’allument tes cartes « max », « min » ou « seule » de leur couleur.', { same: true, mark: '.hand .carte:not([aria-disabled])' });
  d.shot('Tu révèles ton lagon 9 : c’est ta plus haute carte de lagon.', { same: true, click: hand('B9') });
  d.act(0, { type: 'comm', card: 'B9', kind: 'high' });
  d.shot('Tout l’équipage reçoit le message : tu peux prendre le lagon 7 que tu vises.', { mark: '.moi .revele', toast: 'Toi : Lagon 9, ta plus haute' });

  // -------------------------------------------------------------------------
  d.chapter('4 · Réussir ou rater', [
    'Gagner le pli qui contient sa carte mission : la mission est réussie.',
    'Si un autre que son propriétaire la remporte, la plongée est ratée.',
    'Plongée ratée : on redistribue et on retente la même profondeur, avec de nouvelles missions.',
  ]);
  d.act(2, { type: 'play', card: 'B2' });
  d.shot('Max entame le lagon 2. Tu dois fournir du lagon : tu poses ton 9.', { click: hand('B9') });
  d.act(0, { type: 'play', card: 'B9' });
  d.act(1, { type: 'play', card: 'B7' });
  d.shot('Léa n’a que le lagon 7, elle doit le fournir. Ton 9 remporte le pli…', { mark: WIN });
  d.shot('… et avec lui le lagon 7 : ta mission est réussie !', { same: true, mark: mission('B7') });
  d.shot('À toi d’entamer. Tu joues ton sable 2 pour laisser Léa gagner son sable 4.', { same: true, click: hand('Y2') });
  d.act(0, { type: 'play', card: 'Y2' });
  d.act(1, { type: 'play', card: 'Y4' });
  d.act(2, { type: 'play', card: 'Y8' });
  d.shot('Mais Max doit fournir du sable, et il n’a que plus fort : son 8 prend le pli.', { mark: WIN });
  d.shot('Le sable 4 est tombé chez Max et non chez Léa : plongée ratée !', { same: true, mark: mission('Y4') });
  d.shot('Pas de panique : on redistribue et on retente les 200 m.', { same: true, click: '[data-next]' });
  d.act(0, { type: 'next' });
  d.shot('Nouvelles mains, nouvelles missions : tentative 2, à la même profondeur.', { mark: '.manche' });

  // -------------------------------------------------------------------------
  d.chapter('Les jetons d’ordre', [
    'Dès 400 m, les missions à jeton 1 puis 2 se réussissent dans cet ordre. Le jeton 3 arrive à 1000 m.',
    'Dès 700 m, le jeton Ω : cette mission doit être la toute dernière.',
    'Les missions sans jeton se font quand on veut.',
  ]);
  d.start({ players: 3, options: { goal: 10 }, seed: 7 });
  rig(d.s, {
    depth: 7,
    dives: 9,
    out: 'G5',
    hands: [['R6', 'G2', 'Y5'], ['B4', 'R1', 'Y9'], ['G7', 'R2', 'Y1']],
    missions: [['R6', '1', 'p0'], ['B4', '2', 'p1'], ['G7', 'O', 'p2'], ['Y3', null, 'p0', true]],
    phase: 'play',
    captain: 'p1',
    turn: 'p1',
    won: [4, 3, 3],
  });
  d.shot('À 700 m, 4 missions. Les jetons 1 et 2 fixent l’ordre, Ω passe en tout dernier.', { mark: '.mission .jeton-ordre' });
  d.shot('La mission sans jeton, le sable 3, est déjà faite : elle pouvait l’être à tout moment.', { mark: mission('Y3') });
  d.act(1, { type: 'play', card: 'B4' });
  d.act(2, { type: 'play', card: 'R2' });
  d.shot('Léa entame son lagon 4 (mission 2). Tu n’as pas de lagon : tu te défausses de ton algue 2.', { click: hand('G2') });
  d.act(0, { type: 'play', card: 'G2' });
  d.shot('Léa gagne bien sa mission 2… mais la mission 1 n’est pas faite : plongée ratée !', { mark: [mission('B4'), mission('R6')] });
  d.shot('Il fallait d’abord que tu remportes ton corail 6, la mission 1.', { same: true, mark: '.fin-plongee p' });

  // -------------------------------------------------------------------------
  d.chapter('La fin de la partie', [
    'Plongée réussie : on descend de 100 m, avec plus de missions.',
    'Missions : 1 à 100 m, 2 de 200 à 300 m, 3 de 400 à 600 m, 4 de 700 à 900 m, 5 au-delà.',
    'Atteindre la profondeur choisie au départ (de 500 à 2000 m) : tout l’équipage gagne.',
  ]);
  d.start({ players: 3, options: { goal: 10 }, seed: 11 });
  rig(d.s, {
    depth: 2,
    dives: 3,
    attempt: 2,
    out: 'Y7',
    hands: [['G2'], ['G8'], ['G6']],
    missions: [['R3', null, 'p0', true], ['G8', null, 'p1']],
    phase: 'play',
    captain: 'p2',
    turn: 'p0',
    won: [5, 4, 3],
  });
  d.shot('Dernier pli de la tentative 2 à 200 m. Léa doit encore gagner son algue 8.', { mark: mission('G8') });
  d.shot('Tu joues ton algue 2, trop faible pour lui voler le pli.', { same: true, click: hand('G2') });
  d.act(0, { type: 'play', card: 'G2' });
  d.act(1, { type: 'play', card: 'G8' });
  d.act(2, { type: 'play', card: 'G6' });
  d.shot('L’algue 8 de Léa l’emporte : toutes les missions sont réussies !', { mark: '.fin-plongee' });
  d.shot('Cap sur 300 m : le sous-marin descend d’un cran.', { same: true, click: '[data-next]' });
  d.act(0, { type: 'next' });
  d.shot('Plus on descend, plus il y a de missions. L’eau s’assombrit…', { mark: '[data-a="sous-marin"]' });

  // la dernière plongée : 1000 m, il ne reste que la mission Ω
  rig(d.s, {
    depth: 10,
    dives: 14,
    out: 'B3',
    hands: [['G6'], ['G2'], ['G4']],
    missions: [['R4', '1', 'p1', true], ['B6', '2', 'p0', true], ['Y8', '3', 'p2', true], ['R9', null, 'p1', true], ['G6', 'O', 'p0']],
    phase: 'play',
    captain: 'p1',
    turn: 'p0',
    won: [4, 5, 3],
  });
  d.shot('1000 m, dernier pli de la dernière plongée : il ne reste que ta mission Ω.', { mark: mission('G6') });
  d.shot('Tu entames ton algue 6 : personne ne peut la battre.', { same: true, click: hand('G6') });
  d.act(0, { type: 'play', card: 'G6' });
  d.act(1, { type: 'play', card: 'G2' });
  d.act(2, { type: 'play', card: 'G4' });
  d.shot('Mission Ω réussie : les abysses sont atteintes. Tout l’équipage a gagné !', { mark: '[data-a="sous-marin"]', fx: 'confetti', ms: 5600 });
};
