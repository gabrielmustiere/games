// Régénère public/vendor/three.js (three minifié, réduit à tools/three-entry.js) : npm run vendor
// Le site reste sans étape de build : ce fichier est versionné et servi tel quel.
import { build } from 'esbuild';
import { createRequire } from 'node:module';

const { version } = createRequire(import.meta.url)('../node_modules/three/package.json');
await build({
  entryPoints: [new URL('./three-entry.js', import.meta.url).pathname],
  outfile: new URL('../public/vendor/three.js', import.meta.url).pathname,
  bundle: true, minify: true, format: 'esm', target: 'es2022', legalComments: 'none',
  banner: { js: `/* three.js ${version} — MIT, © 2010-2026 three.js authors — voir /vendor/three.LICENSE */` },
});
console.log('three', version, 'embarqué');
