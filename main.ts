// Ember Deck entry program for make.fun's roguelike deckbuilder round.
// Copies the static game and its screenshots to the output directory and
// writes the judge dossier with the vendored make.fun library.
// Screenshots show combat (cover), the branching map, a card reward and
// the Ashen King boss fight.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const dossier = buildDossier(here, {
  text_max_bytes: 262144,
  screenshots: { max: 4, max_bytes: 262144 },
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`Ember Deck: game, screenshots and dossier (${dossier.length} bytes) written to ${out}`);
