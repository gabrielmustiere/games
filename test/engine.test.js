// Moteur HD-2D : modules purs (palette, apparence, orientation des dés) et contraste de l'interface
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const load = (f) => import(pathToFileURL(path.join(__dirname, '..', 'public', f)).href);

test('palette : 32 couleurs au plus, rampes complètes, base fidèle', async () => {
  const P = await load('engine/palette.js');
  assert.ok(P.HEX.length <= 32, `${P.HEX.length} couleurs`);
  assert.equal(new Set(P.HEX).size, P.HEX.length, 'couleurs distinctes');
  // les couleurs imposées par la direction artistique
  for (const h of ['#0b0d1c', '#161a33', '#252a4a', '#3a3f6b', '#3b2219', '#5e3624', '#8a5634', '#b9824f', '#123b2e', '#1d5a43', '#2f7d5b', '#e8b04b', '#ffd98a', '#fff4d6', '#c8453a', '#4fa3d9']) assert.ok(P.HEX.includes(h), h);
  for (const [k, set] of P.RAMPS.entries()) {
    assert.equal(set.length, P.HEX.length);
    set.forEach((r, i) => {
      assert.equal(r.length, P.LEVELS, `${P.NAMES[i]} : ${P.LEVELS} marches`);
      assert.ok(r.every((c) => c >= 0 && c < P.HEX.length), `${P.NAMES[i]} : couleurs connues`);
      if (k === 0) assert.equal(r[P.BASE], i, `${P.NAMES[i]} : la marche de base est la couleur elle-même`);
      const lum = r.map((c) => P.oklab(P.RGB[c])[0]);
      for (let j = 1; j < lum.length; j++) assert.ok(lum[j] >= lum[j - 1] - 0.03, `${P.NAMES[i]} : s'éclaircit (${k ? 'froid' : 'chaud'}, marche ${j})`);
    });
  }
});

test('palette : la table de quantification garde chaque couleur et ne sort jamais de la palette', async () => {
  const P = await load('engine/palette.js');
  const lut = P.paletteLut();
  const known = new Set(P.RGB.map((c) => c.join()));
  for (let i = 0; i < lut.length; i += 4) assert.ok(known.has([lut[i], lut[i + 1], lut[i + 2]].join()));
  const n = P.LUT_N;
  for (const c of P.RGB) {
    const [r, g, b] = c.map((v) => Math.min(n - 1, Math.floor((v / 256) * n)));
    const o = (r + g * n + b * n * n) * 4;
    assert.deepEqual([lut[o], lut[o + 1], lut[o + 2]], c);
  }
});

test('dés : la face demandée est toujours au-dessus, quel que soit le lacet, et le lancer finit dessus', async () => {
  const { dieQuat, topFace, Die } = await load('engine/props/dice.js');
  const { Animator } = await load('engine/anim.js');
  const { Vector3 } = await load('vendor/three.js');
  for (let v = 1; v <= 6; v++) {
    for (const yaw of [0, 0.4, 1.1, 2.9, -2]) assert.equal(topFace(dieQuat(v, yaw)), v);
    for (const seed of ['a', 'b', 'c', 'd']) {
      const anim = new Animator();
      const die = new Die({ value: 1 });
      const to = new Vector3(0.5, 2, -1);
      die.roll(anim, { from: new Vector3(3, 3.5, 2), to, value: v, seed, ms: 1000 });
      let low = Infinity;
      for (let t = 0; t <= 1100; t += 16) { anim.update(16); low = Math.min(low, die.object.position.y); }
      assert.equal(topFace(die.object.quaternion), v, `lancer ${seed} → ${v}`);
      assert.ok(Math.abs(die.object.position.y - (to.y + die.size / 2)) < 1e-6, 'posé sur la table');
      assert.ok(low >= to.y + die.size / 2 - 1e-6, 'ne traverse jamais la table');
    }
  }
});

test('mouvement réduit : tout arrive aussitôt à sa place', async () => {
  const { Animator } = await load('engine/anim.js');
  const a = new Animator();
  a.reduced = true;
  let k = 0;
  assert.equal(await a.run(800, (x) => { k = x; }, { delay: 500 }), true);
  assert.equal(k, 1);
  assert.equal(a.busy, false);
});

test('apparence : aller-retour, valeurs invalides ignorées, tirage stable', async () => {
  const L = await load('engine/look.js');
  const l = L.defaultLook('joueur');
  assert.deepEqual(L.decodeLook(L.encodeLook(l)), l);
  assert.deepEqual(L.defaultLook('joueur'), l);
  for (const bad of [null, '', '9-9-9-9-9', '<b>', '1-2', {}, '-1-0-0-0-0']) for (const [k, v] of Object.entries(L.decodeLook(bad))) assert.ok(Number.isInteger(v) && v >= 0 && v < L.LOOK[k].length);
});

test('interface : tous les couples texte / fond passent en AA', async () => {
  const P = await load('engine/palette.js');
  const { TEXT_PAIRS } = await load('ui/skin.js');
  for (const [a, b] of TEXT_PAIRS) { const r = P.contrast(P.RGB[P.C[a]], P.RGB[P.C[b]]); assert.ok(r >= 4.5, `${a} sur ${b} : ${r.toFixed(2)}`); }
});

test('échelle : toujours un nombre entier de pixels physiques', async () => {
  const { pixelScale } = await load('engine/scale.js');
  for (const [width, height, dpr, css] of [[390, 844, 3, 2], [412, 915, 2.625, null], [1440, 900, 2, 3], [1920, 1080, 1, 3], [1536, 864, 1.25, null], [2560, 1440, 1, 4]]) {
    const s = pixelScale({ width, height, dpr });
    assert.ok(Number.isInteger(s.device) && s.device >= 1);
    if (css) assert.equal(s.css, css);
  }
});
