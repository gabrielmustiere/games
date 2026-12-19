// Règles en vidéo de Mutinerie : une vraie partie à 5 marins, rôles choisis pour montrer chaque règle.
// Toi = loyal, Léa = vigie, Max et Noa = mutins, Zoé = loyale. Le lecteur filme parfois l'écran d'un autre
// joueur (option as) pour montrer ce que voient les rôles cachés.

const ROLES = ['loyal', 'vigie', 'mutin', 'loyal', 'mutin'];
const seat = (pid) => `.etiquette-joueur[data-pid="${pid}"]`;
const sailor = (pid) => `[data-marin="${pid}"]`;
const isle = (q) => `.ile[data-quest="${q}"]`;
const [REVEAL, ACK, MINE, CHART, POWDER, CREW, LAST] = ['.revelation', '[data-ack]', '.role', '[data-a="carte"]', '.poudre', '.equipage ul', '.derniere'];

function rig(s, roles, captain) {
  s.players.forEach((p, i) => { p.role = roles[i]; });
  s.captain = captain;
}

// fait voter tout le monde : yes = liste des indices qui votent pour
function voteAll(d, n, yes) {
  for (let i = 0; i < n; i++) d.act(i, { type: 'vote', yes: yes.includes(i) });
}

module.exports = (d) => {
  d.start({ players: 5, options: { vigie: 1 } });
  rig(d.s, ROLES, 4); // Noa tient le tricorne pendant la présentation des rôles

  // -------------------------------------------------------------------------
  d.chapter('Le but du jeu', [
    'Les loyaux, majoritaires, veulent mener 3 expéditions à bien.',
    'Les mutins, cachés parmi eux, veulent en faire rater 3.',
    'La traversée compte au plus 5 expéditions : le premier camp à 3 l’emporte.',
  ]);
  d.shot('Mutinerie : de 5 à 10 marins à bord d’un trois-mâts… et des mutins se cachent parmi eux.', { ms: 3600 });
  d.shot('En début de partie, ton rôle secret s’affiche. Ici, tu es loyal.', { mark: REVEAL });
  d.shot('Lis-le, puis cache-le : personne ne doit voir ton écran.', { same: true, click: ACK });
  d.shot('Cinq îles, cinq expéditions. Sous chaque île, le nombre de marins à envoyer.', { same: true, mark: ['.iles', CHART] });
  d.shot('3 îles conquises et les loyaux gagnent. 3 sabotages et les mutins prennent le navire.', { same: true, mark: '.manche', ms: 5200 });

  // -------------------------------------------------------------------------
  d.chapter('Les rôles cachés', [
    'Loyaux contre mutins : 2 mutins à 5 ou 6 joueurs, 3 de 7 à 9, 4 à 10.',
    'Les mutins se connaissent. Les loyaux ne savent rien.',
    'Option Vigie : un loyal connaît les mutins, mais eux ne savent pas qui il est.',
  ]);
  d.shot('Toi, tu es loyal : tu ne sais rien des autres. À toi de démasquer les mutins par leurs choix.', { mark: REVEAL, ms: 5000 });
  d.shot('Voici l’écran de Max : il est mutin, et il sait que Noa est son complice.', { as: 2, mark: REVEAL });
  d.shot('Max cache son rôle dès qu’il l’a lu…', { same: true, click: ACK });
  d.shot('« Voir mon rôle » le réaffiche quand tu en as besoin…', { same: true, click: '[data-role]' });
  d.shot('… et les complices de Max sont marqués sur leurs étiquettes. Seul lui le voit.', { same: true, mark: [MINE, `${seat('p4')} .camp`], ms: 4800 });
  d.shot('L’écran de Léa : elle est la vigie. Loyale, elle connaît les mutins et doit guider sans se trahir.', { as: 1, mark: REVEAL, ms: 5200 });

  // -------------------------------------------------------------------------
  d.s.captain = 0;
  d.chapter('1 · Le capitaine choisit', [
    'Le capitaine change à chaque proposition, à tour de rôle.',
    'Il choisit le nombre de marins indiqué sous l’île, lui compris s’il le veut.',
    'Puis il propose cet équipage au vote de tout le navire.',
  ]);
  d.shot('Le tricorne désigne le capitaine. Ce tour-ci, c’est toi : il faut 2 marins pour l’expédition 1.', { mark: ['.moi .tricorne', isle(0)], ms: 5000 });
  d.shot('Tu peux t’inclure : clique sur ton portrait…', { same: true, click: sailor('p0') });
  d.shot('… puis sur celui de Zoé. L’équipage est complet.', { same: true, click: sailor('p3') });
  d.shot('Propose cet équipage : tout le navire va voter.', { same: true, click: '[data-propose]' });
  d.act(0, { type: 'propose', crew: ['p0', 'p3'] });

  // -------------------------------------------------------------------------
  d.chapter('2 · Tout le monde vote', [
    'Tout le monde vote pour ou contre l’équipage proposé, même ceux qui restent à bord.',
    'Les votes sont révélés quand tous ont voté. D’ici là, on peut changer d’avis.',
    'Plus de la moitié de pour : l’équipage part. Sinon, le capitaine suivant propose.',
  ]);
  d.shot('L’équipage proposé s’affiche : toi et Zoé.', { mark: CREW });
  d.shot('Tu votes pour.', { same: true, click: '[data-vote="1"]' });
  d.act(0, { type: 'vote', yes: true });
  d.act(1, { type: 'vote', yes: true });
  d.act(4, { type: 'vote', yes: false });
  d.shot('Les votes restent secrets : on voit seulement qui a déjà voté.', { mark: [`${seat('p1')} .etat-marin`, `${seat('p4')} .etat-marin`] });
  d.act(2, { type: 'vote', yes: false });
  d.act(3, { type: 'vote', yes: true });
  d.shot('Tous ont voté : les jetons se retournent. 3 pour sur 5, c’est la majorité : l’équipage part !', { mark: [seat('p1'), seat('p2'), seat('p3'), seat('p4')], toast: 'Équipage accepté : 3 pour sur 5', ms: 5400 });

  // -------------------------------------------------------------------------
  d.chapter('3 · L’expédition', [
    'Chaque membre de l’équipage joue en secret une carte : réussite ou sabotage.',
    'Les loyaux ne peuvent jouer que réussite. Les mutins choisissent.',
    'Un seul sabotage fait rater l’expédition. Les cartes sont mélangées : on ne sait pas qui a saboté.',
  ]);
  d.shot('En expédition, deux cartes t’attendent : réussite ou sabotage. Personne ne voit ton choix.', { mark: '.cartes-mission' });
  d.shot('Tu es loyal : tu joues réussite. Le jeu refuse qu’un loyal sabote.', { same: true, click: '[data-card="ok"]' });
  d.act(0, { type: 'play', card: 'ok' });
  d.act(3, { type: 'play', card: 'ok' });
  d.shot('Cartes mélangées puis révélées : aucun sabotage. La première île est conquise !', { mark: [isle(0), LAST], ms: 5200 });
  d.act(1, { type: 'propose', crew: ['p1', 'p2', 'p3'] });
  voteAll(d, 5, [0, 1, 2, 3]);
  d.act(1, { type: 'play', card: 'ok' });
  d.act(3, { type: 'play', card: 'ok' });
  d.shot('Expédition 2 : Léa emmène Max et Zoé. Sur l’écran de Max, le mutin, la carte sabotage est permise…', { as: 2, mark: '.cartes-mission', ms: 5000 });
  d.shot('… et il la joue, en secret.', { same: true, click: '[data-card="sabo"]' });
  d.act(2, { type: 'play', card: 'sabo' });
  d.shot('Un seul sabotage suffit : l’expédition 2 est ratée. Mais qui, de Léa, Max ou Zoé, a saboté ?', { mark: [isle(1), LAST], ms: 5600 });

  // -------------------------------------------------------------------------
  d.chapter('Les refus et la poudre', [
    'Chaque équipage refusé fait brûler la mèche d’un cran, et le capitaine suivant propose.',
    '5 refus d’affilée : la poudre explose, les mutins gagnent.',
    'Dès qu’un équipage part, la mèche revient à zéro.',
  ]);
  d.shot('Max est capitaine. Il propose de partir… avec Noa. Voyons le vote.', { mark: seat('p2') });
  d.act(2, { type: 'propose', crew: ['p2', 'p4'] });
  voteAll(d, 5, [2, 4]);
  d.shot('3 contre : refusé ! La mèche brûle d’un cran et le tricorne passe à Zoé.', { mark: [POWDER, seat('p3')], ms: 4800 });
  d.shot('Le journal de bord garde tous les votes. Les deux seuls pour venaient de Max et Noa…', { same: true, click: '[data-k="journal"]', ms: 5600 });
  d.s.refusals = 4;
  d.shot('Attention : à 4 refus d’affilée, la flamme touche le baril. Un refus de plus et la poudre explose !', { mark: [POWDER, '[data-a="poudre"]'], ms: 5000 });

  // -------------------------------------------------------------------------
  const saved = structuredClone(d.s);
  d.chapter('Cas particuliers', [
    'Dès 7 joueurs, la 4e expédition ne rate qu’avec 2 sabotages.',
    'Capitaine absent : on passe au suivant. Vote ou carte d’un absent : pour, ou réussite.',
  ]);
  d.start({ players: 7, options: { vigie: 1 } });
  rig(d.s, ['loyal', 'vigie', 'mutin', 'loyal', 'mutin', 'loyal', 'mutin'], 3);
  d.shot('À 7 marins ou plus, l’île 4 porte un avertissement : il faut 2 sabotages pour la faire rater.', { mark: isle(3), ms: 5000 });
  d.offline(3);
  d.shot('Zoé est capitaine mais absente ? Ce bouton passe le tricorne au suivant pour ne pas bloquer.', { click: '[data-afk]', ms: 5000 });
  d.offline(3, false);
  d.s = saved;

  // -------------------------------------------------------------------------
  d.chapter('La fin de la partie', [
    '3 expéditions réussies : les loyaux gagnent…',
    '… sauf avec la vigie : les mutins désignent alors un marin. Si c’est la vigie, ils volent la victoire.',
    '3 expéditions sabotées ou 5 refus d’affilée : les mutins gagnent.',
  ]);
  d.act(3, { type: 'propose', crew: ['p0', 'p3'] });
  voteAll(d, 5, [0, 1, 3]);
  d.shot('Zoé t’emmène : 3 pour, l’équipage part et la mèche revient à zéro.', { mark: POWDER });
  d.act(0, { type: 'play', card: 'ok' });
  d.act(3, { type: 'play', card: 'ok' });
  d.shot('Deuxième réussite ! Les loyaux mènent 2 à 1.', { mark: isle(2) });
  d.act(4, { type: 'propose', crew: ['p0', 'p3', 'p4'] });
  voteAll(d, 5, [2, 4]);
  d.act(0, { type: 'propose', crew: ['p0', 'p1', 'p3'] });
  voteAll(d, 5, [0, 1, 3]);
  d.act(0, { type: 'play', card: 'ok' });
  d.act(1, { type: 'play', card: 'ok' });
  d.act(3, { type: 'play', card: 'ok' });
  d.shot('Noa s’est fait refuser son équipage, le tien est parti : 3 réussites ! Mais la vigie est en jeu…', { mark: '.iles', ms: 5200 });
  d.shot('Dernière chance des mutins : sur l’écran de Max, ils désignent celui qu’ils croient être la vigie.', { as: 2, mark: '.marins', ms: 5000 });
  d.shot('Max soupçonne Zoé et la désigne. Un seul essai !', { same: true, click: sailor('p3') });
  d.shot('Il accuse…', { same: true, click: '[data-accuse]' });
  d.act(2, { type: 'accuse', target: 'p3' });
  d.shot('Raté : Zoé n’était pas la vigie. Les loyaux gardent le navire : victoire !', { fx: 'confetti', ms: 4800 });
  d.shot('À la fin, tous les rôles sont révélés : Léa était la vigie, Max et Noa les mutins.', { mark: '.fin .results', ms: 5000 });
};
