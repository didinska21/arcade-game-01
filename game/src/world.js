import { FIELD, PLAYER_ZONE, ENEMIES, POWERS, BOSSES, TRIALS, waveRecipe } from './config.js';
import { seededRandom, range, clamp, distanceSquared } from './random.js';

export function createWorld({ seed = 1741, training = false, best = 0 } = {}) {
  const world = {
    seed, random: seededRandom(seed), training, best, mode: 'play', paused: false,
    time: 0, tick: 0, wave: 0, waveTime: 0, score: 0, streak: 0, maxStreak: 0,
    multiplier: 1, kills: 0, collected: 0, damageTaken: 0, nextId: 1,
    enemies: [], bullets: [], hostile: [], pickups: [], particles: [], rings: [], numbers: [],
    boss: null, bossDefeated: false, waveSpawned: 0, spawnClock: 0.5, breakClock: 0,
    waveDamage: 0, waveScoreStart: 0, wavePickups: 0, dropIndex: 0,
    trials: Object.fromEntries(TRIALS.map(trial => [trial.id, false])),
    toasts: [], events: [], shake: 0, hitStop: 0, flash: 0, damageCue: null,
    player: {
      x: 520, y: 570, previousX: 520, radius: 12, lives: 3, invulnerable: 1.6,
      fireClock: 0, bombs: 2, shield: false, spread: 0, rapid: 0, magnet: 0,
    },
    stats: { shots: 0, hits: 0, bombsUsed: 0, bosses: 0, closeKills: 0, powerTypes: [], enemyTypes: [], waveHistory: [] },
  };
  beginWave(world);
  return world;
}

export function beginWave(world) {
  world.wave++;
  world.waveTime = 0;
  world.waveSpawned = 0;
  world.waveDamage = 0;
  world.wavePickups = 0;
  world.waveScoreStart = world.score;
  world.spawnClock = 0.6;
  world.breakClock = 0;
  world.bossDefeated = false;
  const recipe = waveRecipe(world.wave);
  world.stats.waveHistory.push(world.wave);
  if (recipe.boss !== undefined) {
    const definition = BOSSES[recipe.boss];
    const endurance = world.wave > 12 ? 1 + (world.wave - 12) * 0.12 : 1;
    world.boss = {
      ...definition, index: recipe.boss, x: 520, y: 286, age: 0, radius: definition.radius,
      hp: Math.ceil(definition.hp * endurance), maxHp: Math.ceil(definition.hp * endurance),
      flash: 0, fireClock: 1.8, reinforcementClock: 4, phase: 1,
    };
  }
  world.toasts.push({ title: `WAVE ${String(world.wave).padStart(2, '0')}`, detail: recipe.name, life: 2.5, maxLife: 2.5 });
  world.events.push('wave');
  if (world.wave >= 6) completeTrial(world, 'six');
}

export function spawnEnemy(world, type, options = {}) {
  const definition = ENEMIES[type];
  const random = world.random;
  const x = options.x ?? range(random, FIELD.left + 65, FIELD.right - 65);
  const y = options.y ?? FIELD.top - 32;
  const scale = options.scale ?? 1;
  const speed = (48 + world.wave * 3.1) * definition.speed * (world.training ? 0.6 : 1);
  const enemy = {
    id: world.nextId++, type, x, y, originX: x, centerY: y, radius: definition.radius * scale,
    hp: definition.hp, maxHp: definition.hp, scale, speed, vx: options.vx ?? range(random, -18, 18),
    age: 0, angle: range(random, 0, Math.PI * 2), flash: 0,
    fireClock: range(random, 1.6, 2.8), turnClock: range(random, 0.2, 0.6), dead: false,
  };
  if (type === 'dart') enemy.vx = range(random, -48, 48);
  if (scale < 1) enemy.speed *= 1.35;
  world.enemies.push(enemy);
  if (!world.stats.enemyTypes.includes(type)) world.stats.enemyTypes.push(type);
  return enemy;
}

function completeTrial(world, id) {
  if (world.trials[id]) return;
  world.trials[id] = true;
  const trial = TRIALS.find(item => item.id === id);
  world.toasts.push({ title: 'TRIAL COMPLETE', detail: trial.label.toUpperCase(), life: 2.5, maxLife: 2.5 });
  world.events.push('trial');
}

export function burst(world, x, y, color, strength = 1) {
  for (let index = 0; index < Math.ceil(15 * strength); index++) {
    const angle = range(world.random, 0, Math.PI * 2);
    const velocity = range(world.random, 45, 230) * Math.sqrt(strength);
    const life = range(world.random, 0.22, 0.65);
    world.particles.push({ x, y, vx: Math.cos(angle) * velocity, vy: Math.sin(angle) * velocity, life, maxLife: life, color, size: range(world.random, 2, 5) });
  }
  world.rings.push({ x, y, radius: 6, life: 0.52, maxLife: 0.52, color, strength });
}

function floatingNumber(world, x, y, text, color = '#fff0d6', large = false) {
  world.numbers.push({ x, y, text, color, life: 1.05, maxLife: 1.05, large });
}

function registerHit(world, x, y) {
  world.stats.hits++;
  world.streak++;
  world.maxStreak = Math.max(world.maxStreak, world.streak);
  world.multiplier = Math.min(8, 1 + Math.floor(world.streak / 5));
  if (world.streak >= 5) completeTrial(world, 'five');
  if (world.streak >= 10) completeTrial(world, 'ten');
  if (world.streak >= 25) completeTrial(world, 'twentyfive');
  if (world.training) floatingNumber(world, x + 38, y - 33, '-1 HP', '#7bf5dc', true);
}

function addScore(world, points) {
  world.score += points;
  world.best = Math.max(world.best, world.score);
  if (world.score - world.waveScoreStart >= 5000) completeTrial(world, 'score');
}

function dropPower(world, x, y) {
  const order = [0, 2, 1, 5, 4, 3];
  const index = order[world.dropIndex++ % order.length];
  world.pickups.push({ id: world.nextId++, type: POWERS[index].id, x, y, age: 0, radius: 15, life: 15 });
}

function destroyEnemy(world, enemy, bomb = false) {
  if (enemy.dead) return;
  enemy.dead = true;
  world.kills++;
  completeTrial(world, 'first');
  const close = enemy.y > 425;
  if (close) world.stats.closeKills++;
  const points = Math.round(ENEMIES[enemy.type].points * world.multiplier * (close ? 1.75 : 1));
  addScore(world, points);
  floatingNumber(world, enemy.x, enemy.y - 12, close ? `+${points} RISK` : `+${points}`, close ? '#ffe09b' : '#fff0d6', close);
  burst(world, enemy.x, enemy.y, ENEMIES[enemy.type].color, enemy.type === 'bulwark' ? 1.8 : 1);
  world.events.push('kill');
  if (enemy.type === 'bulwark' || enemy.type === 'mine') world.shake = Math.max(world.shake, 4);
  if (enemy.type === 'splitter' && !bomb) {
    for (let child = -1; child <= 1; child++) {
      spawnEnemy(world, 'cinder', { x: enemy.x + child * 18, y: enemy.y, scale: 0.48, vx: child * 64 });
    }
  }
  if (enemy.scale === 1 && world.kills % 3 === 0) dropPower(world, enemy.x, enemy.y);
}

function fireHostile(world, x, y, angle, speed, radius = 5, color = '#ff719c') {
  world.hostile.push({ id: world.nextId++, x, y, previousX: x, previousY: y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, radius, color, age: 0, dead: false });
}

export function damagePlayer(world, cause) {
  const player = world.player;
  if (player.invulnerable > 0 || world.mode !== 'play') return false;
  const x = cause.x ?? player.x;
  const y = cause.y ?? player.y;
  world.damageCue = { x, y, radius: cause.radius ?? 22, enemyType: cause.type ?? null, label: cause.label || 'DIRECT HIT', life: 1.5 };
  world.shake = 10;
  world.flash = 0.17;
  burst(world, x, y, '#ff665c', 1.8);
  player.invulnerable = 1.6;
  if (player.shield) {
    player.shield = false;
    floatingNumber(world, player.x, player.y - 45, 'SHIELD SAVED YOU', '#7bf5dc');
    world.events.push('pickup');
    return true;
  }
  world.streak = 0;
  world.multiplier = 1;
  world.waveDamage++;
  world.damageTaken++;
  if (!world.training) player.lives--;
  floatingNumber(world, player.x, player.y - 45, world.training ? 'TRAINING HIT' : '-1 HEART', '#ff8e83', true);
  world.events.push('hurt');
  if (player.lives <= 0) {
    player.lives = 0;
    world.mode = 'gameover';
    world.best = Math.max(world.best, world.score);
    world.hitStop = 0;
    burst(world, player.x, player.y, '#ffad53', 4);
  }
  return true;
}

export function collectPower(world, pickup) {
  const player = world.player;
  const definition = POWERS.find(power => power.id === pickup.type);
  if (!definition) return;
  pickup.dead = true;
  if (definition.duration) player[pickup.type] = definition.duration;
  else if (pickup.type === 'shield') player.shield = true;
  else if (pickup.type === 'nova') player.bombs = Math.min(3, player.bombs + 1);
  else if (pickup.type === 'life') player.lives = Math.min(3, player.lives + 1);
  world.collected++;
  world.wavePickups++;
  if (!world.stats.powerTypes.includes(pickup.type)) world.stats.powerTypes.push(pickup.type);
  if (world.wavePickups >= 5) completeTrial(world, 'collector');
  addScore(world, 100 * world.multiplier);
  floatingNumber(world, pickup.x, pickup.y - 20, definition.name, definition.color, true);
  burst(world, pickup.x, pickup.y, definition.color, 0.6);
  world.events.push('pickup');
}

export function detonateNova(world) {
  if (world.player.bombs < 1 || world.mode !== 'play') return false;
  world.player.bombs--;
  world.stats.bombsUsed++;
  const victims = world.enemies.filter(enemy => !enemy.dead);
  for (const enemy of victims) destroyEnemy(world, enemy, true);
  for (const bullet of world.hostile) bullet.dead = true;
  if (victims.length >= 3) completeTrial(world, 'bomb');
  if (world.boss) damageBoss(world, 12);
  world.rings.push({ x: world.player.x, y: world.player.y, radius: 10, life: 0.8, maxLife: 0.8, color: '#c9a0ff', strength: 14 });
  world.flash = 0.22;
  world.shake = 12;
  world.events.push('nova');
  return true;
}

function damageBoss(world, damage) {
  const boss = world.boss;
  if (!boss) return;
  boss.hp = Math.max(0, boss.hp - damage);
  boss.flash = 0.09;
  world.hitStop = 0.025;
  world.events.push('bossHit');
  if (boss.hp > 0) return;
  for (let index = 0; index < 7; index++) {
    burst(world, boss.x + range(world.random, -65, 65), boss.y + range(world.random, -45, 45), boss.color, 2.2);
  }
  world.stats.bosses++;
  world.bossDefeated = true;
  addScore(world, 3000 * (boss.index + 1) * world.multiplier);
  floatingNumber(world, boss.x, boss.y, 'GUARDIAN SHATTERED', '#ffe1a2', true);
  completeTrial(world, 'boss');
  dropPower(world, boss.x - 60, boss.y);
  dropPower(world, boss.x + 60, boss.y);
  world.boss = null;
  world.shake = 16;
  world.events.push('bossDeath');
  if (world.wave === 12) {
    if (world.waveDamage === 0) completeTrial(world, 'clean');
    world.mode = 'victory';
    world.best = Math.max(world.best, world.score);
    for (const enemy of world.enemies) { if (!enemy.dead) burst(world, enemy.x, enemy.y, '#ffad53'); enemy.dead = true; }
    world.hostile.length = 0;
  }
}

function movePlayer(world, dt, input) {
  const player = world.player;
  player.previousX = player.x;
  const speed = input.focus ? 235 : 640;
  if (input.targetX !== null && input.targetX !== undefined) {
    player.x += clamp(input.targetX - player.x, -speed * dt, speed * dt);
    player.y += clamp((input.targetY ?? player.y) - player.y, -speed * dt, speed * dt);
  } else {
    const diagonal = input.dx && input.dy ? Math.SQRT1_2 : 1;
    player.x += (input.dx || 0) * speed * dt * diagonal;
    player.y += (input.dy || 0) * speed * dt * diagonal;
  }
  player.x = clamp(player.x, PLAYER_ZONE.left, PLAYER_ZONE.right);
  player.y = clamp(player.y, PLAYER_ZONE.top, PLAYER_ZONE.bottom);
  player.invulnerable = Math.max(0, player.invulnerable - dt);
  for (const effect of ['spread', 'rapid', 'magnet']) player[effect] = Math.max(0, player[effect] - dt);
  player.fireClock = Math.max(0, player.fireClock - dt);
  if (input.fire && player.fireClock === 0) {
    const offsets = player.spread > 0 ? [-0.19, 0, 0.19] : [0];
    for (const offset of offsets) {
      world.bullets.push({ id: world.nextId++, x: player.x, y: player.y - 26, previousY: player.y - 26, vx: Math.sin(offset) * 760, vy: -Math.cos(offset) * 760, radius: 4, dead: false });
      world.stats.shots++;
    }
    player.fireClock = player.rapid > 0 ? 0.075 : 0.145;
    world.events.push('shot');
  }
  if (input.bomb) detonateNova(world);
}

function updateEnemyMotion(world, enemy, dt) {
  enemy.age += dt;
  enemy.flash = Math.max(0, enemy.flash - dt);
  if (enemy.type === 'weaver') {
    enemy.x = clamp(enemy.originX + Math.sin(enemy.age * 2.5 + enemy.angle) * 70, FIELD.left + 25, FIELD.right - 25);
    enemy.y += enemy.speed * dt;
  } else if (enemy.type === 'orbiter') {
    enemy.centerY += enemy.speed * dt;
    enemy.x = clamp(enemy.originX + Math.cos(enemy.age * 2.4 + enemy.angle) * 61, FIELD.left + 25, FIELD.right - 25);
    enemy.y = enemy.centerY + Math.sin(enemy.age * 2.4 + enemy.angle) * 39;
  } else if (enemy.type === 'wisp') {
    enemy.turnClock -= dt;
    if (enemy.turnClock <= 0) { enemy.turnClock = range(world.random, 0.23, 0.6); enemy.vx = range(world.random, -150, 150); }
    enemy.x += enemy.vx * dt;
    enemy.y += enemy.speed * dt;
  } else {
    enemy.x += enemy.vx * dt;
    enemy.y += enemy.speed * dt;
    if (enemy.type === 'mine') enemy.x += Math.sin(enemy.age * 1.4 + enemy.angle) * 23 * dt;
  }
  if (enemy.x < FIELD.left + enemy.radius || enemy.x > FIELD.right - enemy.radius) {
    enemy.vx *= -1;
    enemy.x = clamp(enemy.x, FIELD.left + enemy.radius, FIELD.right - enemy.radius);
  }
  if (enemy.type === 'stinger' && enemy.y > FIELD.top + 30) {
    enemy.fireClock -= dt;
    if (enemy.fireClock <= 0) {
      const angle = Math.atan2(world.player.y - enemy.y, world.player.x - enemy.x);
      fireHostile(world, enemy.x, enemy.y + 14, angle, world.training ? 95 : 148 + world.wave * 2);
      enemy.fireClock = 2.6;
      enemy.flash = 0.09;
    }
  }
  if (enemy.type === 'mine' && enemy.age > 7.2) {
    enemy.dead = true;
    for (let index = 0; index < 8; index++) fireHostile(world, enemy.x, enemy.y, index * Math.PI / 4, 125, 5, '#ffad65');
    burst(world, enemy.x, enemy.y, '#ff846b', 1.5);
  }
}

function updateBoss(world, dt) {
  const boss = world.boss;
  if (!boss) return;
  boss.age += dt;
  boss.flash = Math.max(0, boss.flash - dt);
  boss.phase = boss.hp < boss.maxHp / 2 ? 2 : 1;
  boss.x = 520 + Math.sin(boss.age * (0.65 + boss.index * 0.17)) * (210 + boss.index * 25);
  boss.y = 286 + Math.sin(boss.age * 1.3) * 15;
  boss.fireClock -= dt;
  if (boss.fireClock <= 0) {
    const slow = world.training ? 0.65 : 1;
    if (boss.index === 0) {
      for (let index = -3; index <= 3; index++) fireHostile(world, boss.x, boss.y + 45, Math.PI / 2 + index * 0.18, 155 * slow, 6, '#ffb763');
    } else if (boss.index === 1) {
      for (let index = 0; index < 12; index++) fireHostile(world, boss.x, boss.y, boss.age * 1.15 + index * Math.PI / 6, (130 + boss.phase * 16) * slow, 6, '#cfa4ff');
    } else {
      const aim = Math.atan2(world.player.y - boss.y, world.player.x - boss.x);
      for (let index = -2; index <= 2; index++) fireHostile(world, boss.x + index * 26, boss.y + 48, aim + index * 0.13, 190 * slow, 6, '#ff826e');
      for (let index = -3; index <= 3; index++) fireHostile(world, boss.x, boss.y, Math.PI / 2 + index * 0.36 + Math.sin(boss.age) * 0.2, 125 * slow, 5, '#ffc169');
    }
    boss.fireClock = (boss.index === 2 ? 1.45 : 1.75) / (boss.phase === 2 ? 1.4 : 1);
  }
  if (boss.index === 2) {
    boss.reinforcementClock -= dt;
    if (boss.reinforcementClock <= 0) {
      spawnEnemy(world, 'wisp', { x: boss.x - 90, y: boss.y });
      spawnEnemy(world, 'cinder', { x: boss.x + 90, y: boss.y });
      boss.reinforcementClock = 4.8;
    }
  }
}

function resolveCollisions(world) {
  const player = world.player;
  for (const bullet of world.bullets) {
    if (bullet.dead) continue;
    let target = null;
    let bestY = -Infinity;
    for (const enemy of world.enemies) {
      if (enemy.dead || Math.abs(enemy.x - bullet.x) > enemy.radius + bullet.radius) continue;
      if (enemy.y + enemy.radius >= bullet.y && enemy.y - enemy.radius <= bullet.previousY && enemy.y > bestY) { target = enemy; bestY = enemy.y; }
    }
    if (target) {
      bullet.dead = true;
      target.hp--;
      target.flash = 0.1;
      registerHit(world, target.x, target.y);
      if (target.hp <= 0) destroyEnemy(world, target);
      else burst(world, bullet.x, bullet.y, '#fff0d6', 0.22);
      continue;
    }
    const boss = world.boss;
    if (boss && Math.abs(bullet.x - boss.x) < boss.radius && bullet.y < boss.y + boss.radius * 0.65 && bullet.previousY > boss.y - boss.radius * 0.65) {
      bullet.dead = true;
      registerHit(world, bullet.x, boss.y);
      burst(world, bullet.x, boss.y + boss.radius * 0.6, boss.color, 0.18);
      damageBoss(world, 1);
    }
  }
  for (const enemy of world.enemies) {
    if (enemy.dead) continue;
    if (distanceSquared(enemy, player) < (enemy.radius + player.radius) ** 2) {
      enemy.dead = true;
      damagePlayer(world, { ...enemy, label: `${ENEMIES[enemy.type].name.toUpperCase()} COLLISION` });
    } else if (enemy.y + enemy.radius >= FIELD.ground) {
      enemy.dead = true;
      burst(world, enemy.x, FIELD.ground, '#ff6b59', 1.5);
      damagePlayer(world, { x: enemy.x, y: FIELD.ground, radius: enemy.radius, label: `${ENEMIES[enemy.type].name.toUpperCase()} BREACHED THE HORIZON` });
    }
  }
  for (const bullet of world.hostile) {
    if (bullet.dead || bullet.age < 0.1) continue;
    if (distanceSquared(bullet, player) < (bullet.radius + player.radius) ** 2) {
      bullet.dead = true;
      damagePlayer(world, { ...bullet, label: 'HOSTILE PROJECTILE' });
    }
  }
  for (const pickup of world.pickups) {
    if (!pickup.dead && distanceSquared(pickup, player) < (pickup.radius + player.radius + 9) ** 2) collectPower(world, pickup);
  }
}

function updateEffects(world, dt) {
  world.shake = Math.max(0, world.shake - dt * 28);
  world.flash = Math.max(0, world.flash - dt);
  for (const particle of world.particles) { particle.life -= dt; particle.x += particle.vx * dt; particle.y += particle.vy * dt; particle.vx *= 0.96; particle.vy *= 0.96; }
  for (const ring of world.rings) { ring.life -= dt; ring.radius += dt * 135 * Math.sqrt(ring.strength); }
  for (const number of world.numbers) { number.life -= dt; number.y -= dt * 29; }
  for (const toast of world.toasts) toast.life -= dt;
  if (world.damageCue) { world.damageCue.life -= dt; if (world.damageCue.life <= 0) world.damageCue = null; }
  world.particles = world.particles.filter(item => item.life > 0).slice(-650);
  world.rings = world.rings.filter(item => item.life > 0).slice(-48);
  world.numbers = world.numbers.filter(item => item.life > 0).slice(-32);
  world.toasts = world.toasts.filter(item => item.life > 0).slice(-4);
}

export function stepWorld(world, dt, input = {}) {
  if (world.mode !== 'play' || world.paused) return;
  dt = Math.min(1 / 30, Math.max(0, dt));
  world.tick++;
  if (world.hitStop > 0) { world.hitStop = Math.max(0, world.hitStop - dt); return; }
  world.time += dt;
  world.waveTime += dt;
  updateEffects(world, dt);
  movePlayer(world, dt, input);
  const recipe = waveRecipe(world.wave);
  world.spawnClock -= dt;
  if (world.waveSpawned < recipe.count && world.spawnClock <= 0) {
    spawnEnemy(world, recipe.types[world.waveSpawned % recipe.types.length]);
    world.waveSpawned++;
    world.spawnClock += recipe.interval * (world.training ? 1.85 : 1);
  }
  for (const enemy of world.enemies) if (!enemy.dead) updateEnemyMotion(world, enemy, dt);
  updateBoss(world, dt);
  for (const bullet of world.bullets) { bullet.previousY = bullet.y; bullet.x += bullet.vx * dt; bullet.y += bullet.vy * dt; }
  for (const bullet of world.hostile) { bullet.previousX = bullet.x; bullet.previousY = bullet.y; bullet.x += bullet.vx * dt; bullet.y += bullet.vy * dt; bullet.age += dt; }
  for (const pickup of world.pickups) {
    pickup.age += dt;
    pickup.life -= dt;
    const distance = Math.sqrt(distanceSquared(pickup, world.player));
    if (distance < (world.player.magnet > 0 ? 430 : 80)) {
      const pull = world.player.magnet > 0 ? 390 : 180;
      pickup.x += (world.player.x - pickup.x) / Math.max(1, distance) * pull * dt;
      pickup.y += (world.player.y - pickup.y) / Math.max(1, distance) * pull * dt;
    } else pickup.y += 42 * dt;
  }
  resolveCollisions(world);
  world.enemies = world.enemies.filter(enemy => !enemy.dead);
  world.bullets = world.bullets.filter(bullet => !bullet.dead && bullet.y > FIELD.top - 45 && bullet.x > FIELD.left && bullet.x < FIELD.right);
  world.hostile = world.hostile.filter(bullet => !bullet.dead && bullet.y > FIELD.top - 60 && bullet.y < FIELD.ground + 20 && bullet.x > FIELD.left - 25 && bullet.x < FIELD.right + 25);
  world.pickups = world.pickups.filter(pickup => !pickup.dead && pickup.life > 0 && pickup.y < FIELD.ground - 8);
  const cleared = world.waveSpawned >= recipe.count && world.enemies.length === 0 && !world.boss;
  if (cleared && world.mode === 'play') {
    if (!world.breakClock) {
      if (world.waveDamage === 0) completeTrial(world, 'clean');
      addScore(world, 300 * world.wave);
      world.toasts.push({ title: 'HORIZON SECURED', detail: world.waveDamage ? 'KEEP THE FIRE ALIVE' : 'PERFECT DEFENSE BONUS', life: 2, maxLife: 2 });
      world.breakClock = 2.1;
      world.hostile.length = 0;
    }
    world.breakClock -= dt;
    if (world.breakClock <= 0) beginWave(world);
  }
  if (world.training) world.player.lives = 3;
}

export function continueEndless(world) {
  if (world.mode !== 'victory') return false;
  world.mode = 'play';
  world.player.lives = 3;
  world.player.invulnerable = 2;
  world.player.bombs = Math.max(1, world.player.bombs);
  beginWave(world);
  return true;
}

export function inspectWorld(world) {
  return {
    mode: world.mode, training: world.training, paused: world.paused, seed: world.seed, tick: world.tick,
    wave: world.wave, waveTime: world.waveTime, score: world.score, best: world.best,
    streak: world.streak, multiplier: world.multiplier, lives: world.player.lives,
    player: { x: world.player.x, y: world.player.y, shield: world.player.shield, bombs: world.player.bombs, invulnerable: world.player.invulnerable },
    enemies: world.enemies.map(enemy => ({ id: enemy.id, type: enemy.type, x: enemy.x, y: enemy.y, radius: enemy.radius, hp: enemy.hp })),
    bullets: world.bullets.length, hostile: world.hostile.length, particles: world.particles.length,
    pickups: world.pickups.map(pickup => ({ type: pickup.type, x: pickup.x, y: pickup.y })),
    boss: world.boss ? { name: world.boss.name, hp: world.boss.hp, maxHp: world.boss.maxHp, phase: world.boss.phase } : null,
    damageTaken: world.damageTaken, cause: world.damageCue?.label ?? null,
    trials: { ...world.trials }, stats: { ...world.stats },
  };
}
