import assert from 'node:assert/strict';
import { readFileSync, readdirSync, lstatSync, mkdtempSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { buildDossier, readGameTree } from '../vendor/makefun-game.ts';
import { ENEMIES, POWERS, WAVES, BOSSES, TRIALS } from '../game/src/config.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const gameRoot = resolve(root, 'game');
const kitRoot = '/home/hatch/workspace/makefun/best-arcade-game-20261201-2000-kit/best-arcade-game-20261201-2000-kit/starter';
const caps = { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, game_max_files: 993, game_max_bytes: 50331648, game_path_max_bytes: 1000 };
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

function filesBelow(folder, prefix = '') {
  const files = [];
  for (const entry of readdirSync(folder).sort()) {
    const full = resolve(folder, entry);
    const local = prefix ? `${prefix}/${entry}` : entry;
    const info = lstatSync(full);
    assert(!info.isSymbolicLink(), `No symbolic link allowed: ${full}`);
    if (info.isDirectory()) files.push(...filesBelow(full, local));
    else { assert(info.isFile(), `No special file allowed: ${full}`); files.push(local); }
  }
  return files;
}

function checkReference(reference, sourceFile) {
  if (reference.startsWith('data:')) return;
  assert(!/^[a-z]+:|^\/\//i.test(reference), `External reference in ${sourceFile}: ${reference}`);
  const clean = reference.split(/[?#]/)[0];
  const destination = reference.startsWith('/') ? resolve(gameRoot, '.' + clean) : resolve(dirname(resolve(gameRoot, sourceFile)), clean);
  assert(destination.startsWith(gameRoot + sep), `Reference escapes game/: ${sourceFile} -> ${reference}`);
  assert(lstatSync(destination).isFile(), `Missing file reference: ${sourceFile} -> ${reference}`);
}

function jpegDimensions(bytes) {
  assert.equal(bytes.readUInt16BE(0), 0xffd8, 'JPEG must start with SOI');
  assert.equal(bytes.readUInt16BE(bytes.length - 2), 0xffd9, 'JPEG must end with EOI');
  let offset = 2;
  while (offset < bytes.length - 2) {
    assert.equal(bytes[offset], 0xff, 'JPEG marker prefix');
    while (bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    const length = bytes.readUInt16BE(offset);
    assert(length >= 2 && offset + length <= bytes.length, 'JPEG segment must fit');
    if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) {
      return { width: bytes.readUInt16BE(offset + 5), height: bytes.readUInt16BE(offset + 3) };
    }
    assert.notEqual(marker, 0xda, 'JPEG must declare its dimensions before scan data');
    offset += length;
  }
  throw new Error('No JPEG size marker');
}

const tree = readGameTree(gameRoot, caps);
const sourceFiles = filesBelow(gameRoot);
assert(lstatSync(resolve(gameRoot, 'index.html')).size <= 1048576);
let checkedReferences = 0;
for (const file of sourceFiles) {
  if (!/\.(html|css|js|mjs|json)$/.test(file)) continue;
  const source = readFileSync(resolve(gameRoot, file), 'utf8');
  assert(!/https?:/i.test(source), `No web URL in game source: ${file}`);
  assert(!/\beval\s*\(|\bFunction\s*\(|document\s*\.\s*cookie|serviceWorker|\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource/.test(source), `Forbidden runtime capability: ${file}`);
  const references = [];
  if (/\.html$/.test(file)) for (const match of source.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/g)) references.push(match[1]);
  if (/\.m?js$/.test(file)) for (const match of source.matchAll(/\b(?:import|export)\s+(?:[^"';]*?\s+from\s*)?["']([^"']+)["']/g)) references.push(match[1]);
  if (/\.css$/.test(file)) for (const match of source.matchAll(/url\(\s*["']?([^"')\s]+)["']?\s*\)/g)) references.push(match[1]);
  for (const reference of references) { checkReference(reference, file); checkedReferences++; }
  if (/\.m?js$/.test(file)) {
    const syntax = spawnSync(process.execPath, ['--check', resolve(gameRoot, file)], { encoding: 'utf8' });
    assert.equal(syntax.status, 0, syntax.stderr);
  }
}
assert(readFileSync(resolve(root, 'vendor/makefun-game.ts')).equals(readFileSync(resolve(kitRoot, 'vendor/makefun-game.ts'))), 'The required vendor library must be unchanged');
assert(readFileSync(resolve(root, 'LICENSE')).equals(readFileSync(resolve(kitRoot, 'LICENSE'))), 'The copied MIT license must be unchanged');
assert(readFileSync(resolve(root, 'LICENSE'), 'utf8').includes('SPDX-License-Identifier: MIT'));
assert.deepEqual(JSON.parse(readFileSync(resolve(root, '.makefun/owner.json'), 'utf8')), { wallet: '99sfX2QAAvtQmpTebsuRLNkX9PmMqWL3X7FSf6xtPQ2V' });
const readme = readFileSync(resolve(root, 'README.md'), 'utf8');
const badgeBase = 'https://make.fun/badge/best-arcade-game-20261201-2000';
const bounty = 'https://make.fun/bounty/best-arcade-game-20261201-2000';
for (const badge of [`${badgeBase}.svg`, `${badgeBase}/didinska21/arcade-game-01/rank.svg`, `${badgeBase}/didinska21/arcade-game-01/reward.svg`]) {
  assert(readme.includes(`](${badge})](${bounty})`), 'Every live make.fun badge must link to the bounty page');
}

const expectedImages = ['01-cover.jpg', '02-boss.jpg', '03-gameover.jpg', '04-training.jpg'];
assert.deepEqual(readdirSync(resolve(root, 'screenshots')).sort(), expectedImages);
const screenshots = expectedImages.map(name => {
  const bytes = readFileSync(resolve(root, 'screenshots', name));
  const dimensions = jpegDimensions(bytes);
  assert.deepEqual(dimensions, { width: 1280, height: 720 });
  assert(bytes.length <= 262144);
  return { file: `screenshots/${name}`, ...dimensions, bytes: bytes.length, sha256: sha256(bytes) };
});

const outputFolders = ['a', 'b'].map(label => mkdtempSync(`/tmp/opencode/ember-output-${label}-`));
const runtimes = [];
for (const folder of outputFolders) {
  const start = performance.now();
  const result = spawnSync(process.execPath, ['main.ts'], { cwd: root, env: { ...process.env, MAKEFUN_OUTPUT_DIR: folder }, encoding: 'utf8', timeout: 10000 });
  assert.equal(result.status, 0, `main.ts failed: ${result.stderr}`);
  const dossier = readFileSync(resolve(folder, 'dossier.json'));
  assert(dossier.length <= 1572864);
  assert(dossier.equals(Buffer.from(buildDossier(folder, caps))), 'Dossier must exactly match the unchanged library');
  runtimes.push(Math.round(performance.now() - start));
}
const [first, second] = outputFolders;
const firstNames = filesBelow(first);
const secondNames = filesBelow(second);
assert.deepEqual(firstNames, secondNames, 'Both output trees must name exactly the same files');
for (const file of firstNames) {
  assert(readFileSync(resolve(first, file)).equals(readFileSync(resolve(second, file))), `Output bytes differ: ${file}`);
}
for (const file of sourceFiles) assert(readFileSync(resolve(gameRoot, file)).equals(readFileSync(resolve(first, 'game', file))));
for (const file of expectedImages) assert(readFileSync(resolve(root, 'screenshots', file)).equals(readFileSync(resolve(first, 'screenshots', file))));

const summary = {
  counts: { waves: WAVES.length, enemyTypes: Object.keys(ENEMIES).length, powerUps: POWERS.length, bosses: BOSSES.length, comboTrials: TRIALS.length, training: true },
  game: { files: tree.files.length, entriesIncludingDirectories: tree.count, bytes: tree.totalBytes, indexBytes: lstatSync(resolve(gameRoot, 'index.html')).size, checkedReferences, plainFilesOnly: true, externalReferences: 0, forbiddenRuntimeCalls: 0 },
  screenshots,
  output: { byteIdentical: true, comparedFiles: firstNames.length, dossierBytes: lstatSync(resolve(first, 'dossier.json')).size, dossierSha256: sha256(readFileSync(resolve(first, 'dossier.json'))), runMilliseconds: runtimes, directories: outputFolders },
  vendorUnchanged: true, licenseUnchanged: true,
};
console.log(JSON.stringify(summary, null, 2));
