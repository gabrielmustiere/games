// Règles en vidéo : chaque scénario doit se jouer jusqu'au bout avec le vrai moteur du jeu
// (une action refusée par les règles ferait échouer la construction) et produire des plans exploitables.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const GAMES = require('../games');
const DEMOS = require('../games/demos');

for (const id of Object.keys(GAMES)) {
  const file = path.join(__dirname, '..', 'games', 'demos', `${id}.js`);
  test(`démo ${id} : scénario jouable, chapitres et plans complets`, { skip: !fs.existsSync(file) && 'pas encore de scénario' }, () => {
    const demo = DEMOS.build(id);
    assert.equal(demo.id, id);
    assert.equal(demo.me, 'p0');
    assert.ok(demo.players.length >= GAMES[id].meta.min, 'assez de joueurs');
    assert.ok(demo.chapters.length >= 4, 'au moins 4 chapitres');
    const ids = new Set(demo.players.map((p) => p.id));
    for (const ch of demo.chapters) {
      assert.ok(ch.title && ch.title === ch.title.toLocaleUpperCase('fr-FR'), `titre en capitales : ${ch.title}`);
      assert.ok(ch.lines.length >= 1 && ch.lines.length <= 5, `${ch.title} : 1 à 5 lignes de règles`);
      assert.ok(ch.shots.length >= 2, `${ch.title} : au moins 2 plans`);
      assert.ok(ch.shots[0].view, `${ch.title} : le premier plan montre une vue complète`);
      for (const sh of ch.shots) {
        assert.equal(typeof sh.caption, 'string');
        assert.ok(sh.caption.length >= 8 && sh.caption.length <= 130, `légende de 8 à 130 caractères : « ${sh.caption} »`);
        assert.equal(sh.caption, sh.caption.toLocaleUpperCase('fr-FR'), `légende en capitales : « ${sh.caption} »`);
        assert.ok(sh.same || (sh.view && typeof sh.view === 'object'), 'un plan a une vue, ou reprend la précédente');
        assert.ok(ids.has(sh.me), 'le plan est vu par un joueur de la démo');
        for (const k of ['focus', 'mark']) {
          for (const sel of [].concat(sh[k] ?? [])) assert.equal(typeof sel, 'string', `${k} : sélecteur CSS`);
        }
        for (const k of ['click', 'point']) if (sh[k] != null) assert.equal(typeof sh[k], 'string', `${k} : sélecteur CSS`);
      }
    }
    // le tout passe en JSON (c'est ce que sert /api/demos/<jeu>)
    const json = DEMOS.get(id);
    assert.ok(json && json.length < 400_000, 'démo servie, de taille raisonnable');
    assert.deepEqual(JSON.parse(json).chapters.length, demo.chapters.length);
  });
}

test('démos : un jeu inconnu ne renvoie rien', () => {
  assert.equal(DEMOS.get('nimportequoi'), null);
  assert.equal(DEMOS.get('__proto__'), null);
  assert.equal(DEMOS.get(42), null);
});
