// Règles en vidéo de Complot : une vraie partie à trois, personnages choisis pour montrer chaque règle.

const ROLES = ['tresorier', 'empoisonneuse', 'corsaire', 'alchimiste', 'garde'];

// Pose une situation : hands[i] = personnages du joueur i ('garde!' = déjà révélé), gold[i] = son or.
// next = les prochaines cartes de la pioche (la transmutation pioche par le début).
function setup(s, hands, gold, { turn = 0, next = [] } = {}) {
  const pool = ROLES.flatMap((r) => [r, r, r]);
  const take = (r) => { const k = pool.indexOf(r); if (k < 0) throw new Error(`trop de ${r}`); pool.splice(k, 1); };
  s.players.forEach((p, i) => {
    p.cards = hands[i].map((c) => ({ role: c.replace('!', ''), revealed: c.endsWith('!') }));
    p.cards.forEach((c) => take(c.role));
    p.alive = p.cards.some((c) => !c.revealed);
    p.gold = p.alive ? gold[i] : 0;
  });
  next.forEach(take);
  s.deck = [...next, ...pool];
  s.turn = `p${turn}`;
  s.phase = 'action';
  s.pending = null;
  s.losses = [];
  s.winners = null;
}

const act = (action, target) => (target ? { type: 'action', action, target } : { type: 'action', action });
const PASS = { type: 'pass' };
const seat = (i) => `.etiquette-joueur[data-pid="p${i}"]`;
const gold = (i) => (i ? `${seat(i)} .or` : '.moi .or');
const cards = (i) => `[data-a="cartes-p${i}"]`;
const button = (id) => `[data-act="${id}"]`;
const [MINE, DECREE, CLAIM, PASS_BTN, CONTEST] = ['.persos', '.decret', '.pretend.annonce', '[data-pass]', '[data-challenge]'];

module.exports = (d) => {
  d.start({ players: 3 });
  setup(d.s, [['garde', 'alchimiste'], ['corsaire', 'empoisonneuse'], ['tresorier', 'corsaire']], [2, 2, 2], { next: ['empoisonneuse', 'tresorier'] });

  // -------------------------------------------------------------------------
  d.chapter('Le but du jeu', [
    'Chacun a 2 personnages cachés (ses 2 influences) et 2 pièces d’or.',
    'Perdre une influence, c’est révéler une de ses cartes. Sans carte cachée, on quitte la cour.',
    'Le dernier joueur en jeu gagne.',
  ]);
  d.shot('Complot : intrigues à la cour, de 2 à 6 joueurs. On bluffe sur ses personnages.', { ms: 3600 });
  d.shot('Tes deux personnages : le Garde royal et l’Alchimiste. Toi seul les vois.', { mark: MINE });
  d.shot('Les autres cachent les leurs. Tu vois leur or et leurs influences : les cachets de cire.', { mark: [`${seat(1)} .bourse`, `${seat(2)} .bourse`] });
  d.shot('Cinq personnages en trois exemplaires. Ce qui n’est pas en main reste dans la pioche.', { mark: '[data-a="pioche"]' });
  d.shot('L’aide-mémoire rappelle le pouvoir et le contre de chaque personnage.', { mark: '[data-k="aide"]' });

  // -------------------------------------------------------------------------
  d.chapter('1 · Revenu et collecte', [
    'À ton tour, tu fais une seule action.',
    'Revenu : +1 or. Personne ne peut l’empêcher.',
    'Collecte : +2 or. N’importe qui peut la contrer en se disant Trésorier.',
  ]);
  d.shot('À toi. Les actions les plus simples ne demandent aucun personnage.', { mark: [button('revenu'), button('collecte')] });
  d.shot('Revenu : +1 pièce d’or, sans risque.', { same: true, click: button('revenu') });
  d.act(0, act('revenu'));
  d.shot('Ta bourse passe à 3 pièces. C’est au tour de Léa.', { mark: gold(0) });
  d.act(1, act('collecte'));
  d.shot('Léa demande la collecte : +2. Quiconque se dit Trésorier peut la contrer.', { mark: `${DECREE} .acte` });
  d.shot('Tu n’as pas de Trésorier et tu ne veux pas bluffer : tu laisses passer.', { same: true, click: PASS_BTN });
  d.act(0, PASS);
  d.act(2, PASS);
  d.shot('Max laisse passer aussi : Léa empoche ses 2 pièces.', { mark: gold(1) });

  // -------------------------------------------------------------------------
  d.chapter('2 · Annoncer un personnage', [
    'Les autres actions se réclament d’un personnage : impôt (Trésorier), pillage (Corsaire), transmutation (Alchimiste), poison (Empoisonneuse).',
    'Tu peux annoncer un personnage que tu n’as pas : c’est du bluff.',
    'Si personne ne conteste, le pouvoir s’applique.',
  ]);
  d.act(2, act('impot'));
  d.shot('Max annonce le Trésorier pour l’impôt (+3). Le sceau « ? » : dit-il vrai ?', { mark: CLAIM });
  d.shot('Tu peux contester ou laisser passer. Cette fois, tu laisses passer.', { same: true, click: PASS_BTN });
  d.act(0, PASS);
  d.act(1, PASS);
  d.shot('Personne n’a contesté : Max prend 3 pièces.', { mark: gold(2) });
  d.shot('À toi. Chaque bouton dit « Tu l’as » ou « Bluff » selon tes cartes.', { mark: [button('transmutation'), button('impot')] });
  d.shot('Tu as l’Alchimiste : transmutation, en toute honnêteté.', { same: true, click: button('transmutation') });
  d.act(0, act('transmutation'));
  d.act(1, PASS);
  d.act(2, PASS);
  d.shot('Personne ne conteste. Tu pioches 2 cartes : gardes-en 2 parmi les 4.', { mark: '.choix-cartes' });
  d.shot('Tu gardes le Garde royal…', { same: true, click: '[data-keep="0"]' });
  d.shot('… et l’Empoisonneuse. Les deux autres retournent dans la pioche.', { same: true, click: '[data-keep="2"]' });
  d.shot('Tu valides. Personne ne sait ce que tu as gardé.', { same: true, click: '[data-exchange]' });
  d.act(0, { type: 'exchange', keep: [0, 2] });
  d.shot('Tes nouveaux personnages : Garde royal et Empoisonneuse.', { mark: MINE });

  // -------------------------------------------------------------------------
  d.chapter('3 · Contester', [
    'Quand un joueur annonce un personnage, chacun peut le contester.',
    'Il bluffait ? Il perd une influence et son action est annulée.',
    'Il l’avait ? Il le montre, en repioche un autre, et c’est toi qui perds une influence.',
    'Perdre une influence : on choisit la carte à révéler.',
  ]);
  d.act(1, act('impot'));
  d.shot('Léa annonce à son tour le Trésorier pour l’impôt. Tu n’y crois pas.', { mark: CLAIM });
  d.shot('Tu contestes !', { same: true, click: CONTEST });
  d.act(0, { type: 'challenge' });
  d.shot('Bluff démasqué ! Son impôt est annulé, et Léa choisit la carte qu’elle perd.', { mark: seat(1) });
  d.act(1, { type: 'lose', index: 1 });
  d.shot('Elle révèle son Empoisonneuse : la carte est fendue, à la vue de tous. Il lui reste une influence.', { mark: cards(1) });
  d.act(2, act('pillage', 'p0'));
  d.shot('Max se dit Corsaire et veut te piller 2 pièces. Tu contestes encore…', { click: CONTEST });
  d.act(0, { type: 'challenge' });
  d.shot('Mais Max avait bien un Corsaire : il le montre et en repioche un. C’est toi qui perds une influence.', { mark: MINE });
  d.shot('Clique sur la carte à sacrifier : tu révèles ton Empoisonneuse.', { same: true, click: '[data-lose="1"]' });
  d.act(0, { type: 'lose', index: 1 });
  d.shot('Le pillage continue. Tu pourrais le contrer, mais sans Corsaire ni Alchimiste : tu laisses passer.', { click: PASS_BTN });
  d.act(0, PASS);
  d.shot('Max te prend 2 pièces. Ton Empoisonneuse reste fendue devant toi.', { mark: [gold(0), gold(2)] });

  // -------------------------------------------------------------------------
  d.chapter('4 · Contrer', [
    'Trésorier contre la collecte. Garde royal contre le poison. Corsaire ou Alchimiste contrent le pillage.',
    'Un contre est lui aussi une annonce : on peut le contester.',
    'L’or du poison est perdu même si le coup échoue.',
  ]);
  d.act(0, act('revenu'));
  d.act(1, act('poison', 'p0'));
  d.shot('Léa paie 3 pièces et te menace de poison, au nom de l’Empoisonneuse.', { mark: DECREE });
  d.shot('Plutôt que contester, tu laisses passer : tu as mieux à faire.', { same: true, click: PASS_BTN });
  d.act(0, PASS);
  d.act(2, PASS);
  d.shot('Tu es la cible : le Garde royal contre le poison. Et tu l’as !', { mark: '[data-block="garde"]' });
  d.shot('Tu contres avec ton Garde royal.', { same: true, click: '[data-block="garde"]' });
  d.act(0, { type: 'block', role: 'garde' });
  d.shot('Ton contre est une annonce : Léa et Max peuvent le contester. Ils n’osent pas.', { mark: '.pretend.contre' });
  d.act(1, PASS);
  d.act(2, PASS);
  d.shot('Le poison est contré. Léa a dépensé ses 3 pièces pour rien.', { mark: gold(1) });

  // -------------------------------------------------------------------------
  d.chapter('La révolte', [
    'Révolte : paie 7 pièces, la cible perd une influence.',
    'Elle ne se réclame d’aucun personnage : personne ne peut la contester ni la contrer.',
    'À 10 pièces ou plus en début de tour, la révolte est obligatoire.',
  ]);
  setup(d.s, [['garde', 'empoisonneuse!'], ['corsaire', 'empoisonneuse!'], ['tresorier', 'alchimiste']], [10, 1, 5]);
  d.shot('Quelques tours plus tard, tu as 10 pièces : toutes les autres actions sont bloquées.', { mark: [button('revolte'), gold(0)] });
  d.shot('Révolte obligatoire !', { same: true, click: button('revolte') });
  d.shot('Tu vises Max, le plus riche.', { same: true, click: '[data-target="p2"]' });
  d.act(0, act('revolte', 'p2'));
  d.shot('Pas de réplique possible : Max doit révéler une carte.', { mark: seat(2) });
  d.act(2, { type: 'lose', index: 0 });
  d.shot('Il sacrifie son Trésorier. Ta bourse, elle, est redescendue à 3 pièces.', { mark: [cards(2), gold(0)] });

  // -------------------------------------------------------------------------
  d.chapter('La fin de la partie', [
    'Sans carte cachée, un joueur est éliminé et quitte la cour.',
    'Le dernier joueur en jeu gagne la partie.',
  ]);
  setup(d.s, [['garde', 'empoisonneuse!'], ['corsaire', 'empoisonneuse!'], ['tresorier!', 'alchimiste!']], [3, 2, 0]);
  d.shot('Max a déjà quitté la cour. Face à Léa, il te reste 3 pièces et une idée.', { mark: seat(2) });
  d.shot('Le poison… au bluff : ton Empoisonneuse est déjà révélée !', { same: true, click: button('poison') });
  d.act(0, act('poison', 'p1'));
  d.act(1, PASS);
  d.shot('Léa n’a pas osé contester. Elle pourrait contrer avec un Garde royal… elle laisse passer.', { mark: `${DECREE} .acte` });
  d.act(1, PASS);
  d.shot('Léa perd sa dernière influence et quitte la cour. Tu es le dernier : victoire !', { fx: 'confetti', ms: 5200 });
};
