// Senja GP entry program (Node 22, standard library only). It copies the
// game/ and screenshots/ folders that sit beside this file into the
// output directory and writes dossier.json there with the vendored
// make.fun library — the summary the judge reads. Paths resolve from
// this file's own location, never the working directory, and the output
// directory is only ever emptied of its children, never removed (the
// grader mounts it).
//
// Run locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
for (const name of readdirSync(out)) {
  rmSync(join(out, name), { recursive: true, force: true });
}
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps for this bounty: dossier text, screenshot count and
// size, and the game/ tree limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  // Fail loudly here, with the count named, rather than inside the
  // dossier builder: the gate wants 3 or 4 screenshots.
  const shotNames = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.'));
  if (shotNames.length < 3 || shotNames.length > 4) {
    throw new Error(`screenshots/ holds ${shotNames.length} images; the gate wants 3 or 4`);
  }
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const shots = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.')).length;
  console.log(`senja-gp: dossier.json ${dossier.length} bytes, ${shots} screenshots, game copied`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`senja-gp: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
