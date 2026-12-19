// Police de symboles : tout caractère affiché que « Press Start 2P » n'a pas doit être dessiné dans public/js/symbols.js,
// sinon le navigateur le remplace par un caractère minuscule d'une autre police.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const FONT = path.join(ROOT, 'public', 'js', 'symbols.js');
// module de navigateur : chargé par URL de données, le projet étant en CommonJS
const load = () => import(`data:text/javascript,${encodeURIComponent(fs.readFileSync(FONT, 'utf8'))}`);

// caractères fournis par Press Start 2P : latin, grec, tirets, guillemets, points de suspension ;
// les accents combinants ne servent qu'à normaliser du texte
const inMainFont = (p) => p <= 0x17f || (p >= 0x300 && p <= 0x3ff) || (p >= 0x2010 && p <= 0x2026);

function sources(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) return sources(f);
    return /\.(js|css|html)$/.test(e.name) && f !== FONT ? [f] : [];
  });
}
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/(^|\s)\/\/.*$/gm, '');

test('symboles : tous ceux de l’interface sont dans la police', async () => {
  const { GLYPHS, ALIAS } = await load();
  const missing = new Set();
  // la nouvelle interface (public/app, ui, engine, games) n'utilise pas cette police
  const old = ['js', 'css', 'style.css', 'ancien.html'].flatMap((p) => { const f = path.join(ROOT, 'public', p); return fs.statSync(f).isDirectory() ? sources(f) : [f]; });
  for (const f of [...old, ...sources(path.join(ROOT, 'games'))]) {
    for (const c of stripComments(fs.readFileSync(f, 'utf8'))) {
      if (!inMainFont(c.codePointAt(0)) && !GLYPHS[c] && !ALIAS[c]) missing.add(`${c} (${path.relative(ROOT, f)})`);
    }
  }
  assert.deepEqual([...missing], [], 'à dessiner dans public/js/symbols.js');
});

test('symboles : dessins de 7 × 7 pixels et police bien formée', async () => {
  const { GLYPHS, ALIAS, buildFont } = await load();
  for (const [c, art] of Object.entries(GLYPHS)) assert.match(art, /^([.#]{7} ){6}[.#]{7}$/, `dessin de ${c}`);
  for (const to of Object.values(ALIAS)) assert.ok(GLYPHS[to], `alias vers ${to}`);
  const font = buildFont();
  const dv = new DataView(font.buffer);
  assert.equal(dv.getUint32(0), 0x10000);
  for (let i = 0; i < dv.getUint16(4); i++) {
    const at = 12 + 16 * i;
    assert.ok(dv.getUint32(at + 8) + dv.getUint32(at + 12) <= font.length, 'table hors du fichier');
  }
});
