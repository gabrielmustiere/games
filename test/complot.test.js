// Tests des règles de COMPLOT : node --test test/complot.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const complot = require('../games/complot');
const { GameError } = require('../games/common');

function seeded(seed = 42) {
  let h = seed >>> 0;
  return (n) => {
    h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0;
    return h % n;
  };
}
const seats = (...ids) => ids.map((id) => ({ id, name: id }));
const refused = (fn, re) => assert.throws(fn, (e) => e instanceof GameError && (!re || re.test(e.message)));

// Partie truquée : mains, or et premier joueur imposés
function rig(hands, { turn, gold = 2, deck } = {}) {
  const ids = Object.keys(hands);
  const s = complot.create(seats(...ids), {}, seeded());
  s.players.forEach((p) => {
    p.cards = hands[p.id].map((role) => ({ role, revealed: false }));
    p.gold = typeof gold === 'object' ? gold[p.id] ?? 2 : gold;
  });
  if (deck) s.deck = [...deck];
  s.turn = turn || ids[0];
  s.phase = 'action';
  return s;
}
const P = (s, id) => s.players.find((p) => p.id === id);
const act = (s, pid, a, env) => complot.act(s, pid, a, seeded(7), env);
const passAll = (s) => { for (const id of complot.waitingFor(s)) act(s, id, { type: 'pass' }); };

test('complot : mise en place', () => {
  const s = complot.create(seats('a', 'b', 'c'), {}, seeded());
  for (const p of s.players) { assert.equal(p.cards.length, 2); assert.equal(p.gold, 2); }
  assert.equal(s.deck.length, 15 - 6);
  const all = [...s.deck, ...s.players.flatMap((p) => p.cards.map((c) => c.role))];
  for (const r of complot.ROLES) assert.equal(all.filter((x) => x === r).length, 3);
  // à 2 joueurs, le premier joueur n'a qu'une pièce
  const d = complot.create(seats('a', 'b'), {}, seeded(3));
  assert.equal(P(d, d.turn).gold, 1);
  assert.equal(d.players.find((p) => p.id !== d.turn).gold, 2);
});

test('complot : revenu, pas son tour, action inconnue', () => {
  const s = rig({ a: ['garde', 'corsaire'], b: ['tresorier', 'alchimiste'] });
  refused(() => act(s, 'b', { type: 'action', action: 'revenu' }), /TOUR/i);
  refused(() => act(s, 'a', { type: 'action', action: 'voler' }), /INCONNUE/i);
  act(s, 'a', { type: 'action', action: 'revenu' });
  assert.equal(P(s, 'a').gold, 3);
  assert.equal(s.turn, 'b');
  assert.equal(s.phase, 'action');
});

test('complot : impôt non contesté, puis contesté à tort', () => {
  const s = rig({ a: ['tresorier', 'garde'], b: ['corsaire', 'alchimiste'], c: ['garde', 'corsaire'] }, { deck: ['empoisonneuse', 'alchimiste', 'tresorier'] });
  act(s, 'a', { type: 'action', action: 'impot' });
  assert.equal(s.phase, 'challenge');
  assert.deepEqual(complot.waitingFor(s), ['b', 'c']);
  refused(() => act(s, 'a', { type: 'pass' }), /RÉPONSE/i);
  act(s, 'b', { type: 'pass' });
  act(s, 'c', { type: 'pass' });
  assert.equal(P(s, 'a').gold, 5);
  assert.equal(s.turn, 'b');

  // b revenu, c revenu, a impôt contesté par b : a dit vrai -> b perd une influence (choix), a repioche
  act(s, 'b', { type: 'action', action: 'revenu' });
  act(s, 'c', { type: 'action', action: 'revenu' });
  act(s, 'a', { type: 'action', action: 'impot' });
  const ev = act(s, 'b', { type: 'challenge' });
  assert.ok(ev.some((e) => e.type === 'challenge' && e.truth === true));
  assert.equal(s.phase, 'lose');
  assert.equal(complot.view(s, 'c').loser, 'b');
  refused(() => act(s, 'c', { type: 'lose', index: 0 }), /RÉVÉLER/i);
  act(s, 'b', { type: 'lose', index: 1 });
  assert.equal(P(s, 'b').cards[1].revealed, true);
  // le trésorier a été remis dans la pioche et remplacé ; l'impôt s'applique
  assert.equal(P(s, 'a').gold, 8);
  assert.equal(s.deck.length, 3);
  assert.equal(s.turn, 'b');
});

test('complot : bluff démasqué, l’action est annulée', () => {
  const s = rig({ a: ['garde', 'corsaire'], b: ['corsaire', 'alchimiste'], c: ['garde', 'alchimiste'] });
  act(s, 'a', { type: 'action', action: 'impot' });
  act(s, 'b', { type: 'pass' });
  const ev = act(s, 'c', { type: 'challenge' });
  assert.ok(ev.some((e) => e.type === 'challenge' && e.truth === false));
  assert.equal(s.phase, 'lose');
  act(s, 'a', { type: 'lose', index: 0 });
  assert.equal(P(s, 'a').gold, 2);
  assert.equal(s.turn, 'b');
});

test('complot : collecte contrée par un trésorier, contre contesté avec succès', () => {
  const s = rig({ a: ['garde', 'corsaire'], b: ['corsaire', 'alchimiste'], c: ['garde', 'alchimiste'] });
  act(s, 'a', { type: 'action', action: 'collecte' });
  assert.equal(s.phase, 'block');
  assert.deepEqual(complot.waitingFor(s), ['b', 'c']);
  refused(() => act(s, 'b', { type: 'block', role: 'garde' }), /TRÉSORIER/i);
  act(s, 'b', { type: 'block' }); // bluff : b n'a pas de trésorier
  assert.equal(s.phase, 'challengeBlock');
  assert.deepEqual(complot.waitingFor(s), ['a', 'c']);
  act(s, 'a', { type: 'challenge' });
  assert.equal(s.phase, 'lose');
  act(s, 'b', { type: 'lose', index: 0 });
  // le contre tombe : la collecte passe
  assert.equal(P(s, 'a').gold, 4);
  assert.equal(s.turn, 'b');
});

test('complot : collecte contrée, personne ne conteste', () => {
  const s = rig({ a: ['garde', 'corsaire'], b: ['tresorier', 'alchimiste'] });
  act(s, 'a', { type: 'action', action: 'collecte' });
  const ev = act(s, 'b', { type: 'block', role: 'tresorier' });
  assert.ok(ev.some((e) => e.type === 'block'));
  const ev2 = act(s, 'a', { type: 'pass' });
  assert.ok(ev2.some((e) => e.type === 'blocked'));
  assert.equal(P(s, 'a').gold, 2);
  assert.equal(s.turn, 'b');
});

test('complot : pillage, contres possibles et cible sans or', () => {
  const s = rig({ a: ['corsaire', 'garde'], b: ['alchimiste', 'garde'], c: ['garde', 'garde'] }, { gold: { a: 2, b: 2, c: 0 } });
  refused(() => act(s, 'a', { type: 'action', action: 'pillage', target: 'c' }), /PAS D’OR/i);
  refused(() => act(s, 'a', { type: 'action', action: 'pillage', target: 'a' }), /CIBLE/i);
  act(s, 'a', { type: 'action', action: 'pillage', target: 'b' });
  passAll(s);
  // seule la cible peut contrer
  assert.equal(s.phase, 'block');
  assert.deepEqual(complot.waitingFor(s), ['b']);
  refused(() => act(s, 'b', { type: 'block', role: 'garde' }), /CORSAIRE OU ALCHIMISTE/i);
  act(s, 'b', { type: 'block', role: 'alchimiste' });
  act(s, 'a', { type: 'challenge' }); // b a bien l'alchimiste : a perd une influence
  assert.equal(s.phase, 'lose');
  act(s, 'a', { type: 'lose', index: 1 });
  assert.equal(P(s, 'b').gold, 2);
  assert.equal(P(s, 'a').gold, 2);

  // pillage qui passe : 1 seule pièce chez la cible
  const t = rig({ a: ['corsaire', 'garde'], b: ['garde', 'garde'] }, { gold: { a: 0, b: 1 } });
  act(t, 'a', { type: 'action', action: 'pillage', target: 'b' });
  act(t, 'b', { type: 'pass' });
  act(t, 'b', { type: 'pass' });
  assert.equal(P(t, 'a').gold, 1);
  assert.equal(P(t, 'b').gold, 0);
});

test('complot : poison payé d’avance, contré par la garde', () => {
  const s = rig({ a: ['empoisonneuse', 'garde'], b: ['garde', 'corsaire'] }, { gold: 3 });
  act(s, 'a', { type: 'action', action: 'poison', target: 'b' });
  assert.equal(P(s, 'a').gold, 0);
  act(s, 'b', { type: 'pass' });
  act(s, 'b', { type: 'block' }); // un seul contre possible : la garde
  act(s, 'a', { type: 'pass' });
  assert.ok(P(s, 'b').cards.every((c) => !c.revealed));
  assert.equal(complot.view(s, 'a').players[1].influence, 2);
  assert.equal(P(s, 'a').gold, 0);
  assert.equal(s.turn, 'b');
  act(s, 'b', { type: 'action', action: 'revenu' });
  refused(() => act(s, 'a', { type: 'action', action: 'poison', target: 'b' }), /3 PIÈCES/i);
});

test('complot : poison qui passe, la cible choisit sa carte ; contestation ratée de la cible = élimination', () => {
  const s = rig({ a: ['empoisonneuse', 'garde'], b: ['corsaire', 'alchimiste'], c: ['garde', 'garde'] }, { gold: 3 });
  act(s, 'a', { type: 'action', action: 'poison', target: 'b' });
  passAll(s);
  act(s, 'b', { type: 'pass' }); // ne contre pas
  assert.equal(s.phase, 'lose');
  act(s, 'b', { type: 'lose', index: 0 });
  assert.equal(P(s, 'b').cards[0].revealed, true);
  assert.equal(P(s, 'b').alive, true);

  // la cible conteste à tort : elle perd 1 influence, puis le poison l'élimine
  const t = rig({ a: ['empoisonneuse', 'garde'], b: ['corsaire', 'alchimiste'], c: ['garde', 'garde'] }, { gold: 3 });
  act(t, 'a', { type: 'action', action: 'poison', target: 'b' });
  act(t, 'b', { type: 'challenge' });
  act(t, 'b', { type: 'lose', index: 0 });
  // elle peut encore contrer avec une garde (bluff), mais laisse passer : le poison l'élimine
  assert.equal(t.phase, 'block');
  act(t, 'b', { type: 'pass' });
  assert.equal(P(t, 'b').alive, false);
  assert.ok(P(t, 'b').cards.every((c) => c.revealed));
  assert.equal(t.turn, 'c'); // b éliminé est sauté
});

test('complot : transmutation, choix des cartes et pioche secrète', () => {
  const s = rig({ a: ['alchimiste', 'garde'], b: ['corsaire', 'tresorier'] }, { deck: ['empoisonneuse', 'tresorier', 'garde', 'corsaire'] });
  act(s, 'a', { type: 'action', action: 'transmutation' });
  act(s, 'b', { type: 'pass' });
  assert.equal(s.phase, 'exchange');
  const va = complot.view(s, 'a');
  assert.deepEqual(va.options, ['alchimiste', 'garde', 'empoisonneuse', 'tresorier']);
  assert.equal(complot.view(s, 'b').options, null);
  refused(() => act(s, 'a', { type: 'exchange', keep: [0] }), /EXACTEMENT 2/i);
  refused(() => act(s, 'a', { type: 'exchange', keep: [2, 2] }), /INVALIDE/i);
  act(s, 'a', { type: 'exchange', keep: [2, 3] });
  assert.deepEqual(P(s, 'a').cards.map((c) => c.role), ['empoisonneuse', 'tresorier']);
  assert.equal(s.deck.length, 4);
  assert.equal(s.turn, 'b');
});

test('complot : révolte obligatoire à 10 pièces, révolte à 7', () => {
  const s = rig({ a: ['garde', 'corsaire'], b: ['corsaire', 'alchimiste'] }, { gold: { a: 10, b: 2 } });
  refused(() => act(s, 'a', { type: 'action', action: 'impot' }), /RÉVOLTE OBLIGATOIRE/i);
  refused(() => act(s, 'b', { type: 'action', action: 'revolte', target: 'a' }), /TOUR/i);
  act(s, 'a', { type: 'action', action: 'revolte', target: 'b' });
  assert.equal(P(s, 'a').gold, 3);
  assert.equal(s.phase, 'lose'); // rien n'arrête une révolte
  act(s, 'b', { type: 'lose', index: 0 });
  act(s, 'b', { type: 'action', action: 'revenu' });
  refused(() => act(s, 'a', { type: 'action', action: 'revolte', target: 'b' }), /7 PIÈCES/i);
});

test('complot : dernière influence perdue = victoire de l’autre', () => {
  const s = rig({ a: ['garde', 'corsaire'], b: ['corsaire', 'alchimiste'] }, { gold: { a: 7, b: 0 } });
  P(s, 'b').cards[0].revealed = true;
  const ev = act(s, 'a', { type: 'action', action: 'revolte', target: 'b' });
  assert.ok(ev.some((e) => e.type === 'eliminated' && e.pid === 'b'));
  assert.ok(ev.some((e) => e.type === 'over'));
  assert.equal(s.phase, 'over');
  assert.deepEqual(complot.view(s, 'b').winners, ['a']);
  assert.ok(complot.isOver(s));
  refused(() => act(s, 'a', { type: 'action', action: 'revenu' }), /TERMINÉE/i);
});

test('complot : les absents ne bloquent pas la partie', () => {
  const env = (off) => ({ online: (id) => !off.includes(id) });
  const s = rig({ a: ['tresorier', 'garde'], b: ['corsaire', 'alchimiste'], c: ['garde', 'corsaire'] });
  act(s, 'a', { type: 'action', action: 'impot' });
  refused(() => act(s, 'a', { type: 'afk' }, env([])), /ABSENT/i);
  act(s, 'b', { type: 'pass' });
  act(s, 'a', { type: 'afk' }, env(['c']));
  assert.equal(P(s, 'a').gold, 5);
  // tour d'un absent : revenu
  act(s, 'c', { type: 'afk' }, env(['b']));
  assert.equal(P(s, 'b').gold, 3);
  assert.equal(s.turn, 'c');
  // carte à perdre d'un absent : la première cachée
  s.players.find((p) => p.id === 'c').gold = 7;
  act(s, 'c', { type: 'action', action: 'revolte', target: 'b' });
  assert.equal(s.phase, 'lose');
  act(s, 'a', { type: 'afk' }, env(['b']));
  assert.equal(P(s, 'b').cards[0].revealed, true);
  // transmutation d'un absent : il garde ses cartes
  const t = rig({ a: ['alchimiste', 'garde'], b: ['corsaire', 'tresorier'] });
  act(t, 'a', { type: 'action', action: 'transmutation' });
  act(t, 'b', { type: 'pass' });
  const deck = t.deck.length;
  act(t, 'b', { type: 'afk' }, env(['a']));
  assert.deepEqual(P(t, 'a').cards.map((c) => c.role), ['alchimiste', 'garde']);
  assert.equal(t.deck.length, deck + 2);
});

test('complot : la vue ne révèle jamais les cartes cachées des autres ni la pioche', () => {
  const rng = seeded(11);
  const s = complot.create(seats('a', 'b', 'c', 'd'), {}, rng);
  // une partie au hasard : on vérifie la vue à chaque étape
  for (let k = 0; k < 400 && !complot.isOver(s); k++) {
    for (const viewer of ['a', 'b', 'c', 'd', 'spectateur']) {
      const v = complot.view(s, viewer);
      assert.equal(v.deck, undefined);
      for (const p of v.players) {
        p.cards.forEach((c, i) => {
          const real = P(s, p.id).cards[i];
          if (p.id !== viewer && !real.revealed) assert.equal(c.role, null);
        });
      }
      if (s.phase === 'exchange' && viewer !== s.pending.actor) assert.equal(v.options, null);
    }
    // joue une action valide au hasard
    const v = complot.view(s, 'a');
    try {
      if (s.phase === 'action') {
        const me = P(s, s.turn);
        const targets = s.players.filter((p) => p.alive && p.id !== me.id);
        const t = targets[rng(targets.length)];
        const choices = me.gold >= 10 ? ['revolte'] : ['revenu', 'collecte', 'impot', 'transmutation', ...(t.gold ? ['pillage'] : []), ...(me.gold >= 3 ? ['poison'] : []), ...(me.gold >= 7 ? ['revolte'] : [])];
        complot.act(s, me.id, { type: 'action', action: choices[rng(choices.length)], target: t.id }, rng);
      } else if (s.phase === 'lose') {
        const p = P(s, s.losses[0].pid);
        complot.act(s, p.id, { type: 'lose', index: p.cards.findIndex((c) => !c.revealed) }, rng);
      } else if (s.phase === 'exchange') {
        complot.act(s, s.pending.actor, { type: 'exchange', keep: [...Array(s.pending.keep).keys()].map((i) => i + 1) }, rng);
      } else {
        const who = v.pending.waiting[0];
        const r = rng(6);
        const type = r === 0 && s.phase !== 'block' ? 'challenge' : r === 1 && s.phase === 'block' ? 'block' : 'pass';
        complot.act(s, who, { type, role: complot.ACTIONS[s.pending.action].blockRoles?.[0] }, rng);
      }
    } catch (e) {
      if (!(e instanceof GameError)) throw e;
    }
  }
  assert.ok(complot.isOver(s), 'la partie aléatoire doit se terminer');
  // pas de carte qui disparaît : toujours 15 personnages au total
  const total = s.deck.length + s.players.reduce((t, p) => t + p.cards.length, 0);
  assert.equal(total, 15);
});
