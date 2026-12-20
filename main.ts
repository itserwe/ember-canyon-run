// Ember Canyon Run — hand-in program (Node 22, standard library only).
// The game is the static site under game/; this program copies game/ and
// screenshots/ into the output directory (/output in the grader, or
// $MAKEFUN_OUTPUT_DIR locally) and writes dossier.json there with the
// vendored make.fun library. It does no other work, so it finishes fast.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
};

// The grader mounts the repo read-only (dirs 0555, files 0444) and cpSync
// carries those modes into the output; a read-only output tree timed out a
// previous entry's grade. Normalise every copied directory to 0755 and
// every file to 0644 so the output is readable and writable throughout.
function normaliseModes(path: string): void {
  chmodSync(path, 0o755);
  for (const entry of readdirSync(path, { withFileTypes: true })) {
    const child = join(path, entry.name);
    if (entry.isDirectory()) normaliseModes(child);
    else chmodSync(child, 0o644);
  }
}

function copyTree(name: 'game' | 'screenshots'): void {
  const from = join(repoRoot, name);
  if (!existsSync(from)) throw new Error(`ember-canyon-run: ${name}/ is missing beside main.ts`);
  cpSync(from, join(outputDir, name), { recursive: true });
  normaliseModes(join(outputDir, name));
}

mkdirSync(outputDir, { recursive: true });
copyTree('game');
copyTree('screenshots');

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
  chmodSync(join(outputDir, 'dossier.json'), 0o644);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`ember-canyon-run: dossier refused — ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
