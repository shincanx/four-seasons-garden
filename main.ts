// Kebun Empat Musim — the hand-in program (Node 22, standard library
// only). It copies this repository's game/ and screenshots/ into the
// output directory and writes dossier.json there with the vendored
// make.fun library, exactly as the bounty asks.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Count every file under a directory, recursively, for the run summary.
function countFiles(dir: string): number {
  let n = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    n += entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1;
  }
  return n;
}

// Pre-flight: refuse early with a plain error when a required input is
// missing, instead of handing the grader a half-empty output directory.
if (!existsSync(join(here, 'game', 'index.html'))) {
  console.error('main.ts: game/index.html is missing — nothing to hand in.');
  process.exitCode = 1;
  process.exit(process.exitCode);
}
const shotNames = existsSync(join(here, 'screenshots'))
  ? readdirSync(join(here, 'screenshots')).filter((name) => !name.startsWith('.'))
  : [];
if (shotNames.length === 0) {
  console.error('main.ts: screenshots/ holds no image — the judge needs 3 or 4.');
  process.exitCode = 1;
  process.exit(process.exitCode);
}

// The scorer's own caps for this bounty: the dossier text is capped at
// 160 KiB, at most 4 screenshots of 256 KiB each, and game/ holds at most
// 993 files and directories and 48 MiB in all.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(
    `Kebun Empat Musim: ${countFiles(join(out, 'game'))} game files, ` +
    `${shotNames.length} screenshots, dossier ${Buffer.byteLength(dossier)} bytes -> ${join(out, 'dossier.json')}`,
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
