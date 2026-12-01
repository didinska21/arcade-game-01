import { mkdirSync, readdirSync, lstatSync, copyFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, readGameTree } from './vendor/makefun-game.ts';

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

function inspectScreenshotInventory(): void {
  const folder = join(repository, 'screenshots');
  const names = readdirSync(folder).filter(name => !name.startsWith('.')).sort();
  if (names.length < 3 || names.length > 4) throw new Error('screenshots/ must contain three or four browser renders.');
  for (const name of names) {
    const info = lstatSync(join(folder, name));
    if (!info.isFile() || info.isSymbolicLink()) throw new Error(`screenshots/${name} must be a plain file.`);
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(name)) throw new Error(`Screenshot name is not portable: ${name}`);
    if (info.size > dossierCaps.screenshots.max_bytes) throw new Error(`screenshots/${name} is larger than 256 KiB.`);
  }
}

try {
  if (repository === destination || repository.startsWith(destination + sep)) {
    throw new Error('The output directory must not contain the repository.');
  }
  readGameTree(join(repository, 'game'), dossierCaps);
  inspectScreenshotInventory();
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
