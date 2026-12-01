import test from 'node:test';
import assert from 'node:assert/strict';
import { ENEMIES, POWERS, WAVES, BOSSES, TRIALS } from '../game/src/config.js';
import { createWorld, stepWorld, spawnEnemy, damagePlayer, collectPower, detonateNova, continueEndless, inspectWorld } from '../game/src/world.js';
import { createAutopilot } from '../game/src/autopilot.js';
import { stageScreenshot } from '../game/src/shots.js';

test('the declared content counts are backed by real definitions', () => {
  assert.equal(WAVES.length, 12);
  assert.equal(Object.keys(ENEMIES).length, 9);
  assert.equal(POWERS.length, 6);
  assert.equal(BOSSES.length, 3);
  assert.equal(TRIALS.length, 10);
  assert.deepEqual(WAVES.flatMap((wave, index) => wave.boss === undefined ? [] : [index + 1]), [4, 8, 12]);
  assert.equal(new Set(BOSSES.map(boss => boss.name)).size, 3);
});

test('three hull hits end a run, shields absorb, and damage resets a combo', () => {
  const world = createWorld();
  world.player.invulnerable = 0;
  world.streak = 25; world.multiplier = 6;
  world.player.shield = true;
  damagePlayer(world, { label: 'TEST PROJECTILE', x: 500, y: 550 });
  assert.equal(world.player.lives, 3);
  assert.equal(world.player.shield, false);
  for (let hit = 0; hit < 3; hit++) {
    world.player.invulnerable = 0;
    damagePlayer(world, { label: 'CINDER COLLISION', x: 500, y: 550 });
  }
  assert.equal(world.mode, 'gameover');
  assert.equal(world.player.lives, 0);
  assert.equal(world.multiplier, 1);
  assert.equal(world.streak, 0);
  assert.equal(world.damageCue.label, 'CINDER COLLISION');
});

test('all six pickups apply their documented effects and extra lives cap at three', () => {
  const world = createWorld();
  world.player.lives = 1;
  world.player.bombs = 0;
  for (const power of POWERS) collectPower(world, { type: power.id, x: 520, y: 560 });
  assert.equal(world.player.spread, 12);
  assert.equal(world.player.rapid, 10);
  assert.equal(world.player.magnet, 12);
  assert.equal(world.player.shield, true);
  assert.equal(world.player.bombs, 1);
  assert.equal(world.player.lives, 2);
  collectPower(world, { type: 'life', x: 520, y: 560 });
  collectPower(world, { type: 'life', x: 520, y: 560 });
  assert.equal(world.player.lives, 3);
  assert(world.trials.collector);
});

test('a nova clears enemies and hostile shots, spends stock, and credits its trial', () => {
  const world = createWorld();
  for (const type of ['cinder', 'mine', 'bulwark']) spawnEnemy(world, type, { x: 500, y: 400 });
  world.hostile.push({ dead: false });
  const before = world.player.bombs;
  assert(detonateNova(world));
  assert.equal(world.player.bombs, before - 1);
  assert.equal(world.enemies.filter(enemy => !enemy.dead).length, 0);
  assert(world.hostile.every(bullet => bullet.dead));
  assert(world.trials.bomb);
  assert.equal(world.kills, 3);
});

test('splitter produces three small cinders through actual projectile collisions', () => {
  const world = createWorld();
  world.spawnClock = 100;
  spawnEnemy(world, 'splitter', { x: world.player.x, y: 440 });
  stepWorld(world, 1 / 60, { fire: true });
  for (let frame = 0; frame < 12; frame++) stepWorld(world, 1 / 60, {});
  const fragments = world.enemies.filter(enemy => enemy.type === 'cinder' && enemy.scale < 1);
  assert.equal(fragments.length, 3);
  assert(world.trials.first);
});

test('close-range kills pay more than the same distant kill', () => {
  const shootAt = y => {
    const world = createWorld();
    world.spawnClock = 100;
    spawnEnemy(world, 'cinder', { x: world.player.x, y, vx: 0 });
    stepWorld(world, 1 / 60, { fire: true });
    for (let frame = 0; frame < 40; frame++) stepWorld(world, 1 / 60, {});
    return world.score;
  };
  assert(shootAt(470) > shootAt(250));
});

test('training survives repeated hits and uses a slower spawn rhythm', () => {
  const training = createWorld({ training: true });
  const normal = createWorld();
  for (let index = 0; index < 5; index++) { training.player.invulnerable = 0; damagePlayer(training, { label: 'TRAINING HIT' }); }
  assert.equal(training.mode, 'play');
  assert.equal(training.player.lives, 3);
  for (let frame = 0; frame < 300; frame++) { stepWorld(training, 1 / 60, {}); stepWorld(normal, 1 / 60, {}); }
  assert(training.waveSpawned < normal.waveSpawned);
});

test('legal autopilot can finish all twelve waves, earn all ten trials, then continue endless', () => {
  const world = createWorld();
  const pilot = createAutopilot();
  for (let frame = 0; frame < 50000 && world.mode === 'play'; frame++) { stepWorld(world, 1 / 60, pilot(world)); world.events.length = 0; }
  assert.equal(world.mode, 'victory');
  assert.equal(world.wave, 12);
  assert.equal(world.stats.bosses, 3);
  assert.equal(world.stats.enemyTypes.length, 9);
  assert.equal(world.stats.powerTypes.length, 6);
  assert.equal(Object.values(world.trials).filter(Boolean).length, 10);
  assert.deepEqual(world.stats.waveHistory, Array.from({ length: 12 }, (_, index) => index + 1));
  assert(continueEndless(world));
  assert.equal(world.wave, 13);
  assert.equal(world.mode, 'play');
  for (let frame = 0; frame < 120; frame++) stepWorld(world, 1 / 60, pilot(world));
  assert(world.waveSpawned > 0);
});

test('staged action scenes reproduce the same seeded simulation state', () => {
  for (const name of ['cover', 'boss', 'gameover', 'training']) {
    const first = stageScreenshot(name);
    const second = stageScreenshot(name);
    assert.deepEqual(inspectWorld(first.world), inspectWorld(second.world));
    if (name === 'cover') {
      assert.equal(first.world.wave, 10);
      assert(first.world.enemies.length >= 12 && first.world.bullets.length >= 5 && first.world.particles.length >= 45 && first.world.pickups.length >= 2);
    }
    if (name === 'boss') assert.equal(first.world.boss.name, 'VIOLET ENGINE');
    if (name === 'gameover') assert.equal(first.world.mode, 'gameover');
    if (name === 'training') assert(first.world.training);
  }
});
