import { FIELD, PLAYER_ZONE } from './config.js';
import { clamp } from './random.js';

// A legal-input pilot: it steers, holds fire, and spends earned novas.
// It never changes health, scores, spawns, wave numbers, or collision rules.
export function createAutopilot() {
  let trackedId = null;
  return (world, { dramatic = false, idle = false } = {}) => {
    const p = world.player;
    if (idle) return { targetX: PLAYER_ZONE.left, targetY: PLAYER_ZONE.bottom, fire: false, bomb: false };
    let target = world.enemies.find(enemy => enemy.id === trackedId && !enemy.dead);
    const urgent = world.enemies.filter(enemy => !enemy.dead).sort((a, b) => {
      const aDeadline = (FIELD.ground - a.y) / a.speed;
      const bDeadline = (FIELD.ground - b.y) / b.speed;
      return aDeadline - bDeadline;
    })[0];
    if (!target || (urgent && urgent.y > 410 && urgent.id !== target.id)) target = urgent;
    trackedId = target?.id ?? null;
    let x = p.x;
    let y = 574;
    if (target) {
      const flight = Math.max(0.05, (p.y - target.y) / 760);
      x = target.x + target.vx * flight;
      if (target.type === 'weaver') x = target.originX + Math.sin((target.age + flight) * 2.5 + target.angle) * 70;
      if (target.type === 'orbiter') x = target.originX + Math.cos((target.age + flight) * 2.4 + target.angle) * 61;
    }
    if (world.boss && (!target || target.y < 320)) {
      const boss = world.boss;
      const flight = Math.max(0.12, (p.y - boss.y - boss.radius * 0.6) / 760);
      x = 520 + Math.sin((boss.age + flight) * (0.65 + boss.index * 0.17)) * (210 + boss.index * 25);
    }
    const pickup = world.pickups.filter(item => item.y > 403 && item.y < 607).sort((a, b) => {
      const priority = item => item.type === 'life' && p.lives < 3 ? -600 : item.type === 'shield' && !p.shield ? -400 : item.type === 'spread' && p.spread < 2 ? -250 : 0;
      return Math.abs(a.x - p.x) + priority(a) - Math.abs(b.x - p.x) - priority(b);
    })[0];
    if (pickup && (!target || target.y < 440) && (!world.boss || p.lives < 2 || !p.shield)) {
      x = pickup.x; y = clamp(pickup.y + 5, PLAYER_ZONE.top, PLAYER_ZONE.bottom);
    }
    for (const bullet of world.hostile) {
      const futureY = bullet.y + bullet.vy * 0.28;
      const futureX = bullet.x + bullet.vx * 0.28;
      if (Math.abs(futureY - y) < 39 && Math.abs(futureX - x) < 37) x = futureX + (futureX > p.x ? -65 : 65);
    }
    if (target && Math.abs(target.x - x) < 40 && Math.abs(target.y - y) < target.radius + 47) x = target.x + (target.x > p.x ? -75 : 75);
    const pressure = world.enemies.filter(enemy => enemy.y > 405).length;
    const bulletsNear = world.hostile.filter(bullet => Math.abs(bullet.x - p.x) < 75 && Math.abs(bullet.y - p.y) < 100).length;
    const bomb = p.bombs > 0 && (pressure >= 5 || (pressure >= 2 && p.lives < 2) || bulletsNear >= 5 || (world.boss && world.boss.hp <= 12));
    const holdForAction = dramatic && world.wave === 10 && world.waveTime < 5.8;
    return { targetX: clamp(x, PLAYER_ZONE.left, PLAYER_ZONE.right), targetY: y, fire: !holdForAction, bomb: holdForAction ? false : bomb };
  };
}
