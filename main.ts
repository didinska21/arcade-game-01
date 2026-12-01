import { mkdirSync, readdirSync, lstatSync, copyFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repository = dirname(fileURLToPath(import.meta.url));
const destination = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function transferPlainTree(source: string, target: string): void {
  const info = lstatSync(source);
  if (info.isSymbolicLink()) throw new Error(`Refusing symbolic link: ${source}`);
  if (info.isFile()) {
    copyFileSync(source, target);
    return;
  }
  if (!info.isDirectory()) throw new Error(`Refusing non-regular entry: ${source}`);
  mkdirSync(target, { recursive: true });
  for (const child of readdirSync(source).sort()) {
    transferPlainTree(join(source, child), join(target, child));
  }
}

try {
  if (repository === destination || repository.startsWith(destination + sep)) {
    throw new Error('The output directory must not contain the repository.');
  }
  mkdirSync(destination, { recursive: true });
  if (readdirSync(destination).length) throw new Error('Choose an empty output directory.');
  for (const tree of ['game', 'screenshots']) {
    transferPlainTree(join(repository, tree), join(destination, tree));
  }
  const dossier = buildDossier(destination, dossierCaps);
  if (dossier.byteLength > 1572864) throw new Error('The dossier exceeds the competition limit of 1.5 MiB.');
  writeFileSync(join(destination, 'dossier.json'), dossier);
  console.log(`EMBER ARCADE packaged successfully: ${dossier.byteLength} dossier bytes.`);
} catch (problem) {
  const detail = problem instanceof Error ? problem.message : String(problem);
  const boundary = problem instanceof DossierError && problem.limit ? ` [${problem.limit}]` : '';
  console.error(`EMBER ARCADE handoff refused${boundary}: ${detail}`);
  console.error('Correct the named input or cap, then use a fresh empty MAKEFUN_OUTPUT_DIR. No valid handoff is claimed.');
  process.exitCode = 1;
}
