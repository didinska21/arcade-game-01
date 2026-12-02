import { createWorld, stepWorld, inspectWorld } from './world.js';
import { createAutopilot } from './autopilot.js';

const FIXED_STEP = 1 / 60;

export function stageScreenshot(name, seed = 1741) {
  if (!['cover', 'boss', 'gameover', 'training'].includes(name)) throw new Error(`Unknown screenshot scene: ${name}`);
  const world = createWorld({ seed, training: name === 'training' });
  const pilot = createAutopilot();
  let chosen = null;
  let chosenDensity = -1;
  const maximumTicks = name === 'training' ? 6000 : 100000;
  for (let frame = 0; frame < maximumTicks; frame++) {
    const idle = name === 'gameover' && world.wave >= 10;
    const commands = pilot(world, { dramatic: name === 'cover', idle });
    if (name === 'training' && world.wave === 3 && world.waveTime < 10) commands.fire = false;
    stepWorld(world, FIXED_STEP, commands);
    world.events.length = 0;
    if (name === 'training' && world.wave === 3 && world.waveTime > 10 && world.enemies.length >= 5 && world.bullets.length >= 2 && world.numbers.length) {
      return finishScene(world, name, frame);
    }
    if (name === 'boss' && world.wave === 8 && world.boss && world.boss.hp < world.boss.maxHp * 0.88 && world.boss.hp > world.boss.maxHp * 0.35 && world.hostile.length >= 12 && world.bullets.length >= 2 && world.enemies.length >= 2) {
      const density = world.enemies.length * 2 + world.hostile.length + world.particles.length * 0.05;
      if (density > chosenDensity) { chosenDensity = density; chosen = structuredCloneForScene(world); }
    }
    if (name === 'boss' && world.wave > 8 && chosen) return finishScene(chosen, name, frame);
    if (name === 'cover' && world.wave === 10 && world.waveTime > 5.8 && world.enemies.length >= 12 && world.bullets.length >= 5 && world.pickups.length >= 2 && world.particles.length >= 45) {
      const density = world.enemies.length * 6 + world.hostile.length * 2 + world.pickups.length * 9 + Math.min(150, world.particles.length) * 0.2 + (world.player.spread > 0 ? 15 : 0);
      if (density > chosenDensity) { chosenDensity = density; chosen = structuredCloneForScene(world); }
    }
    if (name === 'cover' && world.wave > 10 && chosen) return finishScene(chosen, name, frame);
    if (world.mode === 'gameover') {
      if (name === 'gameover') return finishScene(world, name, frame);
      if (chosen) return finishScene(chosen, name, frame);
      throw new Error(`The screenshot pilot lost before ${name}: wave ${world.wave}, score ${world.score}, seed ${seed}`);
    }
    if (world.mode === 'victory') {
      if (chosen) return finishScene(chosen, name, frame);
      break;
    }
  }
  throw new Error(`No honest ${name} frame met its scene conditions for seed ${seed}`);
}

function structuredCloneForScene(world) {
  // The random generator is the only non-data member. The saved world is frozen
  // for rendering; no later simulation or fabricated entities are applied to it.
  const { random, ...data } = world;
  return { ...structuredClone(data), random };
}

function finishScene(world, name, simulatedFrames) {
  return { world, report: { name, simulatedFrames, source: 'fresh seeded world + legal autopilot inputs', ...inspectWorld(world) } };
}
