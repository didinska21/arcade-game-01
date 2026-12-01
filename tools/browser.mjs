import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { chromium } from '/tmp/shot/node_modules/playwright/index.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const base = 'http://127.0.0.1:8787';
const server = spawn(process.execPath, ['serve.ts'], { cwd: root, env: { ...process.env, PORT: '8787' }, stdio: ['ignore', 'pipe', 'pipe'] });
let serverError = '';
server.stderr.on('data', chunk => { serverError += chunk; });
await Promise.race([
  once(server.stdout, 'data'),
  new Promise((_, reject) => { const timeout = setTimeout(() => reject(new Error('Local server did not start: ' + serverError)), 7000); timeout.unref(); }),
]);
const browser = await chromium.launch({
  headless: true,
  executablePath: '/home/hatch/.cache/ms-playwright/chromium-1194/chrome-linux/chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const errors = [];
const outsideRequests = [];

async function newPage(clock = false) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('request', request => { if (!request.url().startsWith(base + '/') && !request.url().startsWith('data:')) outsideRequests.push(request.url()); });
  if (clock) await page.clock.install();
  return page;
}

async function snapshot(page) { return page.evaluate(() => window.emberArcade.inspect()); }

async function smokeTest() {
  const page = await newPage(true);
  await page.goto(base);
  await page.waitForFunction(() => Boolean(window.emberArcade));
  await page.clock.runFor(32);
  assert.equal((await snapshot(page)).title, true);
  await page.keyboard.press('Enter');
  await page.clock.runFor(200);
  const initial = await snapshot(page);
  assert.equal(initial.title, false);
  assert.equal(initial.lives, 3);
  await page.keyboard.down('ArrowRight');
  await page.clock.runFor(300);
  await page.keyboard.up('ArrowRight');
  const moved = await snapshot(page);
  assert(moved.player.x > initial.player.x + 100, 'keyboard movement must move the actual ship');
  await page.mouse.move(300, 562);
  await page.clock.runFor(700);
  assert(Math.abs((await snapshot(page)).player.x - 300) < 3, 'mouse steering must reach its target');
  await page.mouse.down();
  await page.clock.runFor(600);
  await page.mouse.up();
  assert((await snapshot(page)).stats.shots > 0, 'mouse fire must create projectiles');
  const shotsBefore = (await snapshot(page)).stats.shots;
  await page.keyboard.down('Space');
  await page.clock.runFor(600);
  await page.keyboard.up('Space');
  assert((await snapshot(page)).stats.shots > shotsBefore, 'Space must fire');
  await page.keyboard.press('KeyP');
  await page.clock.runFor(50);
  const pauseTime = (await snapshot(page)).tick;
  await page.clock.runFor(250);
  assert.equal((await snapshot(page)).tick, pauseTime);
  await page.keyboard.press('KeyP');
  await page.clock.runFor(50);
  await page.keyboard.press('KeyM');
  await page.clock.runFor(50);
  assert.equal((await snapshot(page)).muted, true);
  await page.screenshot({ path: '/tmp/opencode/ember-first-play.jpg', type: 'jpeg', quality: 85 });
  const played = await snapshot(page);
  console.log(JSON.stringify({ test: 'browser-controls', movedFrom: initial.player.x, movedTo: moved.player.x, shots: played.stats.shots, pauseAndMute: 'passed' }));
  const bombsBefore = played.player.bombs;
  await page.keyboard.press('KeyX');
  await page.clock.runFor(50);
  const bombed = await snapshot(page);
  assert.equal(bombed.player.bombs, bombsBefore - 1);
  assert(bombed.score > 0 && bombed.stats.bombsUsed === 1, 'a real nova input must earn points from actual enemies');
  const earnedBest = bombed.best;
  await page.keyboard.press('KeyR');
  await page.clock.runFor(50);
  assert.equal((await snapshot(page)).score, 0);
  assert((await snapshot(page)).best >= earnedBest, 'a restart must preserve the session best');
  let collision = null;
  let state = await snapshot(page);
  for (let turn = 0; turn < 90 && state.mode === 'play'; turn++) {
    const nearest = state.enemies.filter(enemy => enemy.y > 310).sort((a, b) => b.y - a.y)[0];
    if (nearest && !collision) await page.mouse.move(nearest.x, Math.max(438, Math.min(593, nearest.y + 24)));
    await page.clock.runFor(500);
    state = await snapshot(page);
    if (state.damageTaken > 0 && !collision && state.cause?.includes('COLLISION')) collision = { cause: state.cause, lives: state.lives };
  }
  assert(collision, 'steering into a meteor must cause a visible collision and lose a heart');
  assert.equal(collision.lives, 2);
  assert.equal(state.mode, 'gameover', 'an undefended horizon must end the round');
  assert.equal(state.lives, 0);
  assert(state.cause, 'the final hit must name its visible source');
  await page.screenshot({ path: '/tmp/opencode/ember-tested-gameover.jpg', type: 'jpeg', quality: 85 });
  await page.keyboard.press('KeyR');
  await page.clock.runFor(50);
  const restarted = await snapshot(page);
  assert.equal(restarted.mode, 'play');
  assert.equal(restarted.lives, 3);
  assert.equal(restarted.wave, 1);
  assert.equal(restarted.score, 0);
  assert.equal(restarted.multiplier, 1);
  assert(restarted.best >= earnedBest);
  console.log(JSON.stringify({ test: 'browser-damage-gameover-restart', collision, finalCause: state.cause, damageTaken: state.damageTaken, instantRestart: 'passed', preservedBest: restarted.best }));
  await page.goto(base);
  await page.waitForFunction(() => Boolean(window.emberArcade));
  await page.keyboard.press('KeyT');
  await page.clock.runFor(100);
  assert.equal((await snapshot(page)).training, true, 'T on the title must open training');
  console.log(JSON.stringify({ test: 'browser-training-from-title', result: 'passed' }));
  await page.close();
}

async function captureScenes() {
  const scenes = JSON.parse(await readFile(resolve(root, 'shots.json'), 'utf8'));
  for (const scene of scenes) {
    const page = await newPage();
    await page.goto(base + '/' + scene.query, { timeout: 30000 });
    await page.waitForFunction(() => document.documentElement.dataset.sceneReady === 'true', { timeout: 30000 });
    const report = await page.evaluate(() => window.emberArcade.staged);
    let image = null;
    let quality = 90;
    while (quality >= 45) {
      image = await page.screenshot({ type: 'jpeg', quality, animations: 'disabled' });
      if (image.length <= 262144) break;
      quality -= 5;
    }
    assert(image.length <= 262144, `${scene.name} must fit the screenshot cap`);
    await writeFile(resolve(root, 'screenshots', scene.name), image);
    console.log(JSON.stringify({ screenshot: scene.name, bytes: image.length, sha256: createHash('sha256').update(image).digest('hex'), quality, wave: report.wave, score: report.score, mode: report.mode, enemies: report.enemies.length, playerBullets: report.bullets, hostileBullets: report.hostile, particles: report.particles, pickups: report.pickups.length, training: report.training, frames: report.simulatedFrames }));
    await page.close();
  }
}

try {
  if (process.argv.includes('--capture')) await captureScenes();
  else await smokeTest();
  assert.deepEqual(errors, [], 'the browser console must be free of errors');
  assert.deepEqual(outsideRequests, [], 'the game must not request external resources');
  console.log(JSON.stringify({ consoleErrors: errors.length, outsideRequests: outsideRequests.length, browser: browser.version() }));
} finally {
  await browser.close();
  server.kill('SIGTERM');
}
