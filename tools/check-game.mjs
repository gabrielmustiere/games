// Un jeu de bout en bout, dans de vrais navigateurs : node tools/check-game.mjs yams [partie|regles]
import { launch } from './lib.mjs';
import { checkGame } from './play.mjs';
const [id, only = null] = process.argv.slice(2); const browser = await launch();
const { done, failed } = await checkGame(id, { browser, only });
console.log(done.map((d) => `✔ ${d}`).join('\n')); for (const f of failed) { process.exitCode = 1; console.error('✖', f); }
await browser.close();
