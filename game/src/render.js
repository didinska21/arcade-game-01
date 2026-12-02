import { WIDTH, HEIGHT, FIELD, POWERS, TRIALS, ENEMIES, PALETTE, waveRecipe } from './config.js';
import { clamp } from './random.js';

const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';
const MONO = '"Courier New", monospace';

function text(ctx, value, x, y, size = 14, color = PALETTE.cream, align = 'left', weight = 600, mono = false) {
  ctx.font = `${weight} ${size}px ${mono ? MONO : FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(String(value), x, y);
}

function fieldText(ctx, value, x, y, size, color, align = 'center', weight = 600, mono = false) {
  const label = String(value);
  ctx.font = `${weight} ${size}px ${mono ? MONO : FONT}`;
  const width = ctx.measureText(label).width;
  const left = FIELD.left + 4;
  const right = FIELD.right - 4;
  const minX = align === 'center' ? left + width / 2 : align === 'right' ? left + width : left;
  const maxX = align === 'center' ? right - width / 2 : align === 'right' ? right : right - width;
  const drawX = clamp(x, minX, maxX);
  const drawY = clamp(y, FIELD.top + 10, FIELD.ground - 6);
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(label, drawX, drawY);
}

function line(ctx, x1, y1, x2, y2, color, width = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

function circle(ctx, x, y, radius, fill, stroke = null, width = 1) {
  ctx.beginPath(); ctx.arc(x, y, Math.max(0, radius), 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}

function polygon(ctx, points, fill, stroke = null, width = 2) {
  ctx.beginPath();
  points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}

function panel(ctx, x, y, width, height, fill = '#19112d', stroke = '#3b2b56', radius = 8) {
  ctx.beginPath(); ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
}

function emberMark(ctx, x, y, size = 17, color = '#ffad53') {
  polygon(ctx, [[x, y - size], [x + size * 0.7, y], [x + size * 0.3, y + size], [x - size * 0.6, y + size * 0.55], [x - size * 0.7, y - size * 0.1]], color);
  polygon(ctx, [[x + 1, y - size * 0.3], [x + size * 0.25, y + size * 0.5], [x - size * 0.3, y + size * 0.3]], '#fff0d6');
}

function heart(ctx, x, y, filled) {
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath(); ctx.moveTo(0, 10); ctx.bezierCurveTo(-20, -1, -15, -16, -5, -13);
  ctx.bezierCurveTo(-1, -12, 0, -8, 0, -8); ctx.bezierCurveTo(8, -20, 23, -9, 11, 3); ctx.closePath();
  ctx.fillStyle = filled ? '#ff8b78' : '#34223e'; ctx.fill();
  ctx.strokeStyle = filled ? '#ffb793' : '#5f3b53'; ctx.lineWidth = 1.4; ctx.stroke();
  if (filled) line(ctx, -8, -8, -3, -9, '#ffe6c8', 2);
  ctx.restore();
}

export function drawBackground(ctx, world) {
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, '#15102b'); gradient.addColorStop(0.6, '#211035'); gradient.addColorStop(1, '#3b1831');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const glow = ctx.createRadialGradient(690, 340, 30, 690, 340, 500);
  glow.addColorStop(0, '#4d265d60'); glow.addColorStop(0.65, '#3a20552a'); glow.addColorStop(1, '#25122a00');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, 1030, HEIGHT);
  ctx.save();
  ctx.beginPath(); ctx.rect(FIELD.left, FIELD.top, FIELD.right - FIELD.left, FIELD.ground - FIELD.top); ctx.clip();
  circle(ctx, 733, 268, 174, '#37204730', '#76539b28', 1);
  circle(ctx, 733, 268, 185, null, '#71508f1c', 1);
  ctx.save(); ctx.translate(733, 268); ctx.rotate(-0.4);
  ctx.strokeStyle = '#9674bf15'; ctx.lineWidth = 18;
  ctx.beginPath(); ctx.ellipse(0, 0, 245, 58, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  for (let index = 0; index < 90; index++) {
    const x = FIELD.left + (index * 179.7 + Math.sin(index * 23) * 70) % 978;
    const y = FIELD.top + (index * 73.13 + world.time * (1 + index % 3)) % 492;
    ctx.globalAlpha = 0.14 + (index % 5) * 0.07;
    ctx.fillStyle = index % 7 === 0 ? '#ffc18a' : '#c3b0ec';
    ctx.fillRect(x, y, index % 8 === 0 ? 2 : 1, index % 8 === 0 ? 2 : 1);
  }
  ctx.globalAlpha = 1;
  for (let index = 0; index < 7; index++) {
    const x = 100 + index * 145;
    line(ctx, x, 125, x, 625, '#8c69b008');
  }
  for (let layer = 0; layer < 2; layer++) {
    const base = FIELD.ground - (layer ? 0 : 12);
    for (let index = 0; index < 34; index++) {
      const x = FIELD.left + index * 31 - layer * 13;
      const height = 12 + ((index * 37 + 19 * layer) % 45);
      ctx.fillStyle = layer ? '#29132b' : '#2b193b'; ctx.fillRect(x, base - height, 22, height);
      if (index % 3 === 0) { line(ctx, x + 11, base - height, x + 11, base - height - 10, '#5a3556'); }
      if (layer && index % 2 === 0) { ctx.fillStyle = '#c2774738'; ctx.fillRect(x + 6, base - height + 8, 3, 4); }
    }
  }
  const groundGlow = ctx.createLinearGradient(0, 557, 0, 628);
  groundGlow.addColorStop(0, '#ff723000'); groundGlow.addColorStop(1, '#ff79301c');
  ctx.fillStyle = groundGlow; ctx.fillRect(FIELD.left, 557, 980, 71);
  ctx.restore();
  line(ctx, FIELD.left, FIELD.ground, FIELD.right, FIELD.ground, '#ff9e4d', 2);
  line(ctx, FIELD.left, FIELD.ground + 4, FIELD.right, FIELD.ground + 4, '#ff9e4d30', 3);
  for (let x = FIELD.left; x < FIELD.right; x += 36) line(ctx, x, 634, x + 9, 634, '#75442e', 1);
  line(ctx, FIELD.left, FIELD.top, FIELD.left, FIELD.ground, '#70507a50');
  line(ctx, FIELD.right, FIELD.top, FIELD.right, FIELD.ground, '#70507a50');
  text(ctx, 'LAST HORIZON', FIELD.left + 12, FIELD.ground - 13, 9, '#a66f66', 'left', 700, true);
  text(ctx, 'DO NOT LET THEM THROUGH', FIELD.right - 12, FIELD.ground - 13, 9, '#a66f66', 'right', 700, true);
}

function drawEnemy(ctx, enemy, world) {
  const definition = ENEMIES[enemy.type];
  const near = enemy.y > 430;
  const color = enemy.flash > 0 ? '#fff7e5' : near ? '#ffb058' : definition.color;
  const r = enemy.radius;
  ctx.save(); ctx.translate(enemy.x, enemy.y);
  if (enemy.type === 'cinder' || enemy.type === 'dart' || enemy.type === 'wisp') {
    const length = enemy.type === 'dart' ? 47 : 32;
    const trail = ctx.createLinearGradient(0, -length - r, 0, 0);
    trail.addColorStop(0, '#ff973d00'); trail.addColorStop(1, color + '70');
    polygon(ctx, [[-r * 0.65, 0], [-6, -length - r], [r * 0.65, 0]], trail);
  }
  ctx.shadowColor = color; ctx.shadowBlur = near ? 17 : 9;
  if (enemy.type === 'cinder') {
    ctx.rotate(enemy.angle + enemy.age * 0.7);
    polygon(ctx, [[-r, -r * 0.2], [-r * 0.45, -r * 0.9], [r * 0.45, -r], [r, -r * 0.15], [r * 0.65, r * 0.75], [-r * 0.3, r]], '#5a2d35', color, 2.4);
    line(ctx, -r * 0.45, -r * 0.55, r * 0.05, 0, color, 2);
    line(ctx, r * 0.05, 0, r * 0.6, r * 0.35, color, 2);
    circle(ctx, r * 0.25, -r * 0.3, r * 0.17, color);
  } else if (enemy.type === 'dart') {
    ctx.rotate(-enemy.vx / 280);
    polygon(ctx, [[0, r * 1.25], [-r, -r * 0.85], [0, -r * 0.3], [r, -r * 0.85]], '#672b44', color, 2.2);
    line(ctx, 0, -r * 0.15, 0, r * 0.8, '#fff1c7', 2);
  } else if (enemy.type === 'splitter') {
    ctx.rotate(enemy.age * 0.35);
    for (let index = 0; index < 3; index++) {
      ctx.save(); ctx.rotate(index * Math.PI * 2 / 3);
      polygon(ctx, [[-3, -3], [r * 0.9, -r * 0.4], [r * 0.9, r * 0.4], [0, r * 0.26]], '#623344', color, 2); ctx.restore();
    }
    circle(ctx, 0, 0, 5, '#fff0d6');
  } else if (enemy.type === 'weaver') {
    ctx.rotate(Math.sin(enemy.age * 2.5) * 0.35);
    polygon(ctx, [[-r * 1.2, 0], [-r * 0.5, -r * 0.5], [0, -r], [r * 0.5, -r * 0.5], [r * 1.2, 0], [r * 0.45, r * 0.5], [0, r], [-r * 0.45, r * 0.5]], '#462a60', color, 2);
    polygon(ctx, [[0, -7], [6, 0], [0, 7], [-6, 0]], color);
    line(ctx, -r * 1.7, -8, -r * 1.4, 0, color, 2); line(ctx, r * 1.7, -8, r * 1.4, 0, color, 2);
  } else if (enemy.type === 'bulwark') {
    const points = Array.from({ length: 6 }, (_, index) => [Math.cos(index * Math.PI / 3) * r, Math.sin(index * Math.PI / 3) * r]);
    polygon(ctx, points, '#332d53', color, 3);
    polygon(ctx, points.map(([x, y]) => [x * 0.72, y * 0.72]), '#514263', '#7e689b', 1);
    line(ctx, -r * 0.5, -6, 0, 8, '#ffb56b', 3); line(ctx, 0, 8, r * 0.5, -6, '#ffb56b', 3);
    for (let index = 0; index < 3; index++) panel(ctx, -15 + index * 11, -r - 10, 7, 3, index < enemy.hp ? color : '#4d3e58', null, 1);
  } else if (enemy.type === 'stinger') {
    polygon(ctx, [[-r * 1.25, -8], [-r * 0.7, -r * 0.8], [-7, -3], [7, -3], [r * 0.7, -r * 0.8], [r * 1.25, -8], [r * 0.7, 10], [-r * 0.7, 10]], '#582440', color, 2);
    circle(ctx, 0, 0, 9, '#2b193b', color, 2);
    circle(ctx, 0, 1, 4, '#ffe6cd');
    polygon(ctx, [[-6, 9], [6, 9], [0, 27]], color);
  } else if (enemy.type === 'orbiter') {
    ctx.rotate(enemy.age * 1.8);
    ctx.strokeStyle = color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.4, r * 0.54, 0.4, 0, Math.PI * 2); ctx.stroke();
    circle(ctx, 0, 0, r * 0.65, '#24434d', color, 2);
    circle(ctx, r * 1.3, 5, 5, '#c9fff0');
    circle(ctx, -r * 1.3, -5, 4, color);
    polygon(ctx, [[0, -8], [7, 0], [0, 8], [-7, 0]], color);
  } else if (enemy.type === 'mine') {
    ctx.rotate(enemy.age * 0.5);
    for (let index = 0; index < 8; index++) {
      ctx.save(); ctx.rotate(index * Math.PI / 4);
      polygon(ctx, [[-3, -r * 0.5], [-3, -r * 1.2], [3, -r * 1.2], [3, -r * 0.5]], color); ctx.restore();
    }
    circle(ctx, 0, 0, r * 0.8, '#532637', color, 2);
    circle(ctx, 0, 0, 7 + Math.sin(enemy.age * 10) * 2, enemy.age > 5 ? '#fff0d6' : '#ff6a67');
  } else if (enemy.type === 'wisp') {
    ctx.rotate(enemy.vx / 330);
    polygon(ctx, [[0, r * 1.25], [-r * 0.9, 0], [-r * 0.7, -r], [0, -r * 0.5], [r * 0.8, -r * 1.4], [r * 0.7, r * 0.2]], '#794775', color, 2);
    line(ctx, 1, -6, -1, 8, '#fff7ee', 3);
  }
  ctx.shadowBlur = 0; ctx.restore();
  if (world.training) {
    circle(ctx, enemy.x, enemy.y, r, null, '#7bf5dc95', 1);
    fieldText(ctx, `${enemy.hp} HP`, enemy.x, enemy.y - r - 15, 10, '#c9d7df', 'center', 600, true);
  }
}

function drawBoss(ctx, boss) {
  const r = boss.radius;
  const color = boss.flash > 0 ? '#fff8e6' : boss.color;
  ctx.save(); ctx.translate(boss.x, boss.y);
  const aura = ctx.createRadialGradient(0, 0, 10, 0, 0, r * 1.9);
  aura.addColorStop(0, color + '27'); aura.addColorStop(1, color + '00');
  circle(ctx, 0, 0, r * 1.9, aura);
  ctx.shadowColor = color; ctx.shadowBlur = 16;
  if (boss.index === 0) {
    ctx.save(); ctx.rotate(Math.sin(boss.age) * 0.08);
    polygon(ctx, [[-58, 35], [-45, -24], [-22, -49], [-16, -66], [16, -66], [22, -49], [45, -24], [58, 35]], '#3f263b', color, 3);
    polygon(ctx, [[-44, 30], [-25, -25], [25, -25], [44, 30]], '#833d35', '#ffc179', 2);
    for (let index = -1; index <= 1; index++) line(ctx, index * 17, -15, index * 22, 20, '#ffc179', 4);
    panel(ctx, -67, 32, 134, 14, '#a55a41', color, 3);
    circle(ctx, 0, 53, 10, '#ffe1a3', color, 2);
    ctx.restore();
  } else if (boss.index === 1) {
    ctx.save(); ctx.rotate(boss.age * 0.45);
    for (let index = 0; index < 8; index++) {
      ctx.save(); ctx.rotate(index * Math.PI / 4);
      polygon(ctx, [[-12, -r * 0.66], [-18, -r * 1.14], [0, -r * 1.3], [18, -r * 1.14], [12, -r * 0.66]], '#43265b', color, 2);
      line(ctx, 0, -r * 0.82, 0, -r * 1.1, '#e8d2ff', 3); ctx.restore();
    }
    circle(ctx, 0, 0, r * 0.78, '#281c45', color, 4);
    circle(ctx, 0, 0, r * 0.58, null, '#7855af', 10);
    ctx.restore();
    circle(ctx, 0, 0, 26 + Math.sin(boss.age * 3) * 3, '#a676e9', '#f0d7ff', 3);
    polygon(ctx, [[0, -20], [13, 0], [0, 20], [-13, 0]], '#fff1eb');
    circle(ctx, 0, 0, 7, '#ffad69');
  } else {
    ctx.save(); ctx.rotate(Math.sin(boss.age * 0.7) * 0.08);
    polygon(ctx, [[-83, -42], [-43, -12], [-34, -73], [0, -38], [34, -73], [43, -12], [83, -42], [58, 35], [25, 56], [-25, 56], [-58, 35]], '#56263e', color, 3);
    polygon(ctx, [[-53, 3], [0, -22], [53, 3], [31, 35], [0, 47], [-31, 35]], '#9b3e46', '#ffb575', 2);
    line(ctx, -29, 10, -9, 14, '#fff2d9', 5); line(ctx, 9, 14, 29, 10, '#fff2d9', 5);
    polygon(ctx, [[0, 19], [9, 31], [0, 40], [-9, 31]], '#ffd28c');
    for (const x of [-72, -34, 34, 72]) circle(ctx, x, x === -34 || x === 34 ? -71 : -42, 5, '#ffe8b4');
    ctx.restore();
  }
  ctx.shadowBlur = 0; ctx.restore();
}

function drawBossHealth(ctx, boss) {
  const x = 288, y = 133, width = 470;
  panel(ctx, x - 10, y - 10, width + 20, 46, '#170e29ef', '#76518a', 5);
  text(ctx, boss.name, x, y + 1, 12, boss.color, 'left', 800);
  text(ctx, `PHASE ${boss.phase}  /  ${Math.ceil(boss.hp)} HP`, x + width, y + 1, 10, '#d0bddf', 'right', 700, true);
  panel(ctx, x, y + 14, width, 7, '#3b2749', null, 2);
  panel(ctx, x, y + 14, Math.max(1, width * boss.hp / boss.maxHp), 7, boss.color, null, 2);
}

function drawPlayer(ctx, world) {
  const p = world.player;
  if (world.mode === 'gameover') return;
  ctx.save(); ctx.translate(p.x, p.y);
  if (p.invulnerable > 0 && Math.floor(world.time * 16) % 2 === 0) ctx.globalAlpha = 0.48;
  if (p.shield) {
    circle(ctx, 0, 0, 35 + Math.sin(world.time * 4) * 2, '#7bf5dc0b', '#7bf5dc9c', 2);
    circle(ctx, 0, 0, 40, null, '#7bf5dc25', 1);
  }
  const thruster = 19 + Math.sin(world.time * 45) * 7;
  const exhaust = ctx.createLinearGradient(0, 7, 0, 55);
  exhaust.addColorStop(0, '#ffd38b'); exhaust.addColorStop(0.4, '#ff8c43'); exhaust.addColorStop(1, '#ff762000');
  polygon(ctx, [[-9, 13], [0, 24 + thruster], [9, 13]], exhaust);
  ctx.rotate(clamp((p.x - p.previousX) * 0.025, -0.17, 0.17));
  ctx.shadowColor = '#ffad53'; ctx.shadowBlur = 16;
  polygon(ctx, [[0, -27], [-12, -6], [-29, 15], [-24, 22], [-9, 15], [0, 21], [9, 15], [24, 22], [29, 15], [12, -6]], '#38243b', '#ffc27a', 2.5);
  polygon(ctx, [[0, -18], [-7, 5], [0, 11], [7, 5]], '#ffb864');
  polygon(ctx, [[0, -13], [-3, 1], [3, 1]], '#fff3d8');
  line(ctx, -20, 12, -12, 7, '#c69eff', 3); line(ctx, 20, 12, 12, 7, '#c69eff', 3);
  ctx.shadowBlur = 0;
  circle(ctx, 0, 3, 3, '#fff9e9'); ctx.restore();
  if (world.training) {
    circle(ctx, p.x, p.y, p.radius, null, '#7bf5dc', 1);
    line(ctx, p.x - 18, p.y, p.x + 18, p.y, '#7bf5dc90');
    line(ctx, p.x, p.y - 18, p.x, p.y + 18, '#7bf5dc90');
    fieldText(ctx, 'YOUR HITBOX', p.x + 28, p.y + 30, 10, '#7bf5dc', 'left', 600, true);
  }
}

function drawPickup(ctx, pickup) {
  const power = POWERS.find(item => item.id === pickup.type);
  const bob = Math.sin(pickup.age * 4) * 3;
  ctx.save(); ctx.translate(pickup.x, pickup.y + bob);
  ctx.shadowColor = power.color; ctx.shadowBlur = 15;
  ctx.save(); ctx.rotate(Math.PI / 4);
  panel(ctx, -13, -13, 26, 26, '#201531', power.color, 3); ctx.restore();
  text(ctx, power.glyph, 0, 0, 16, power.color, 'center', 900, true);
  ctx.shadowBlur = 0;
  text(ctx, power.name, 0, 29, 9, power.color, 'center', 800, true);
  ctx.restore();
}

function drawProjectiles(ctx, world) {
  for (const bullet of world.bullets) {
    line(ctx, bullet.x - bullet.vx * 0.025, bullet.y - bullet.vy * 0.025, bullet.x, bullet.y, '#ffb75542', 7);
    line(ctx, bullet.x - bullet.vx * 0.014, bullet.y - bullet.vy * 0.014, bullet.x, bullet.y, '#ffd185', 3);
    circle(ctx, bullet.x, bullet.y, 2.7, '#fff5db');
  }
  for (const bullet of world.hostile) {
    line(ctx, bullet.x - bullet.vx * 0.065, bullet.y - bullet.vy * 0.065, bullet.x, bullet.y, bullet.color + '50', bullet.radius * 1.5);
    circle(ctx, bullet.x, bullet.y, bullet.radius + 3, '#ff77ac12');
    circle(ctx, bullet.x, bullet.y, bullet.radius, '#3a193e', bullet.color, 1.7);
    circle(ctx, bullet.x, bullet.y, 1.7, '#fff0db');
  }
}

function drawEffects(ctx, world) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const ring of world.rings) {
    const remaining = clamp(ring.life / ring.maxLife, 0, 1);
    ctx.globalAlpha = remaining * 0.85;
    if (ring.strength >= 0.6 && ring.strength < 10 && remaining > 0.28) {
      const flare = ctx.createRadialGradient(ring.x, ring.y, 1, ring.x, ring.y, ring.radius * 1.5);
      flare.addColorStop(0, '#ffe7ab80'); flare.addColorStop(0.25, ring.color + '60'); flare.addColorStop(1, ring.color + '00');
      circle(ctx, ring.x, ring.y, ring.radius * 1.5, flare);
      const spikes = Array.from({ length: 16 }, (_, index) => {
        const length = ring.radius * (index % 2 ? 0.2 : 0.8) * remaining;
        return [ring.x + Math.cos(index * Math.PI / 8) * length, ring.y + Math.sin(index * Math.PI / 8) * length];
      });
      polygon(ctx, spikes, '#ffdf9b');
    }
    circle(ctx, ring.x, ring.y, ring.radius, null, ring.color, ring.strength > 4 ? 5 : 2);
    if (ring.life > ring.maxLife * 0.6) circle(ctx, ring.x, ring.y, ring.radius * 0.52, ring.color + '40');
  }
  for (const particle of world.particles) {
    ctx.globalAlpha = clamp(particle.life / particle.maxLife, 0, 1);
    line(ctx, particle.x - particle.vx * 0.018, particle.y - particle.vy * 0.018, particle.x, particle.y, particle.color, particle.size * particle.life / particle.maxLife);
  }
  ctx.restore();
  for (const number of world.numbers) {
    ctx.globalAlpha = Math.min(1, number.life * 2.5);
    fieldText(ctx, number.text, number.x, number.y, number.large ? 15 : 12, number.color, 'center', 800, true);
  }
  ctx.globalAlpha = 1;
  if (world.damageCue) {
    const cue = world.damageCue;
    ctx.globalAlpha = Math.min(1, cue.life * 2);
    if (cue.enemyType) {
      drawEnemy(ctx, { type: cue.enemyType, x: cue.x, y: Math.min(cue.y, FIELD.ground - cue.radius), radius: cue.radius, flash: 1, age: 0, angle: 0, vx: 0, hp: 0 }, { ...world, training: false });
    } else circle(ctx, cue.x, cue.y, Math.max(6, cue.radius), '#fff5df', '#ff756c', 3);
    circle(ctx, cue.x, cue.y, cue.radius + 12, '#ff6a6a30', '#fff0d6', 3);
    circle(ctx, cue.x, cue.y, cue.radius + 20, null, '#ff756c', 1);
    line(ctx, cue.x - 8, cue.y - 8, cue.x + 8, cue.y + 8, '#fff1d6', 3);
    line(ctx, cue.x + 8, cue.y - 8, cue.x - 8, cue.y + 8, '#fff1d6', 3);
    ctx.globalAlpha = 1;
  }
}

function drawHud(ctx, world, muted) {
  ctx.fillStyle = '#110c20f2'; ctx.fillRect(0, 0, WIDTH, 112);
  line(ctx, 32, 111, 1248, 111, '#5b3d66');
  emberMark(ctx, 52, 40, 17);
  text(ctx, 'EMBER', 78, 35, 27, '#fff0d6', 'left', 900);
  text(ctx, 'A R C A D E', 79, 59, 12, '#ffad63', 'left', 800);
  text(ctx, 'HOLD THE LAST HORIZON', 38, 91, 10, '#a493b5', 'left', 600, true);

  text(ctx, 'S C O R E', 563, 24, 11, '#bd9ccf', 'center', 700);
  text(ctx, String(world.score).padStart(7, '0'), 563, 56, 42, '#fff1d6', 'center', 800, true);
  text(ctx, `SESSION BEST  ${String(world.best).padStart(7, '0')}`, 563, 92, 10, '#9b87b0', 'center', 600, true);

  text(ctx, world.wave > 12 ? 'ENDLESS' : 'WAVE', 863, 26, 10, '#b29ac5', 'left', 800);
  text(ctx, String(world.wave).padStart(2, '0'), 861, 56, 35, '#ffb46c', 'left', 800, true);
  text(ctx, world.wave > 12 ? 'AFTERGLOW' : '/ 12', 916, 64, 14, '#9f88b0', 'left', 600, true);
  text(ctx, waveRecipe(world.wave).name, 988, 92, 10, '#d5b9db', 'right', 700, true);

  panel(ctx, 285, 23, 123, 66, '#261735', '#70415b', 7);
  text(ctx, `×${world.multiplier}`, 302, 48, 31, '#ffc075', 'left', 900, true);
  text(ctx, `${world.stats.hits} HIT${world.stats.hits === 1 ? '' : 'S'}`, 302, 72, 10, '#c6a0bb', 'left', 700, true);
  panel(ctx, 369, 34, 5, 40, '#41253f', null, 2);
  panel(ctx, 369, 74 - (world.streak % 5) * 8, 5, Math.max(2, (world.streak % 5) * 8), '#ffac57', null, 2);

  text(ctx, world.training ? 'HULL  /  UNLIMITED' : 'HULL INTEGRITY', 1048, 24, 10, '#b59bbe', 'left', 800);
  for (let index = 0; index < 3; index++) heart(ctx, 1064 + index * 42, 57, index < world.player.lives);
  text(ctx, world.training ? 'TRAINING  ∞' : '3 HEARTS. ONE HORIZON.', 1048, 91, 10, world.training ? '#7bf5dc' : '#9f86ae', 'left', 600, true);
  text(ctx, muted ? 'M  SOUND OFF' : 'M  SOUND ON', 1245, 692, 10, '#b299c4', 'right', 600, true);
}

function drawTrials(ctx, world) {
  const completed = Object.values(world.trials).filter(Boolean).length;
  panel(ctx, 1032, 127, 216, 499, '#171024e8', '#4c345c', 8);
  text(ctx, 'COMBO TRIALS', 1048, 151, 13, '#f5dbd3', 'left', 800);
  text(ctx, `${completed}/10`, 1233, 151, 12, '#ffb069', 'right', 800, true);
  text(ctx, 'CHASE THE PERFECT RUN', 1048, 173, 9, '#9d84ad', 'left', 700, true);
  line(ctx, 1048, 190, 1232, 190, '#432d54');
  TRIALS.forEach((trial, index) => {
    const y = 213 + index * 40;
    const done = world.trials[trial.id];
    circle(ctx, 1056, y + 2, 7, done ? '#7bf5dc1e' : '#2d203b', done ? '#7bf5dc' : '#644c73', 1);
    if (done) { line(ctx, 1052, y + 2, 1055, y + 5, '#7bf5dc', 1.7); line(ctx, 1055, y + 5, 1061, y - 2, '#7bf5dc', 1.7); }
    text(ctx, trial.label, 1071, y - 3, 12, done ? '#c3f8e6' : '#d1bedc', 'left', 700);
    text(ctx, trial.hint, 1071, y + 12, 9, done ? '#73aa9c' : '#8f779f', 'left', 500);
  });
  line(ctx, 1048, 606, 1232, 606, '#432d54');
  panel(ctx, 1032, 641, 216, 31, '#261634', '#574064', 5);
  text(ctx, world.training ? 'HITBOXES ON · SLOW SPAWNS' : 'CLOSE KILLS  +75% POINTS', 1140, 657, 10, world.training ? '#7bf5dc' : '#ffc17d', 'center', 800, true);
}

function drawEquipment(ctx, world) {
  const p = world.player;
  POWERS.forEach((power, index) => {
    const x = 32 + index * 165;
    const active = power.duration ? p[power.id] > 0 : power.id === 'shield' ? p.shield : power.id === 'nova' ? p.bombs > 0 : false;
    panel(ctx, x, 651, 154, 31, active ? '#372138' : '#1b1228', active ? power.color + '99' : '#49314c', 5);
    text(ctx, power.glyph, x + 15, 667, 15, active ? power.color : '#8c7499', 'center', 900, true);
    text(ctx, power.name, x + 30, 667, 10, active ? '#f1d6d6' : '#9984a9', 'left', 700, true);
    const amount = power.duration && p[power.id] > 0 ? `${Math.ceil(p[power.id])}s` : power.id === 'nova' ? `×${p.bombs}` : power.id === 'shield' && p.shield ? 'ON' : '—';
    text(ctx, amount, x + 140, 667, 11, active ? power.color : '#786188', 'right', 700, true);
  });
  text(ctx, 'MOVE  WASD / MOUSE', 32, 703, 10, '#b09abc', 'left', 600, true);
  text(ctx, 'FIRE  SPACE / CLICK', 260, 703, 10, '#b09abc', 'left', 600, true);
  text(ctx, 'NOVA  X / RIGHT CLICK', 505, 703, 10, '#d3b4cf', 'left', 600, true);
  text(ctx, 'P  PAUSE', 784, 703, 10, '#b09abc', 'left', 600, true);
}

function drawToasts(ctx, world) {
  const toast = world.toasts[world.toasts.length - 1];
  if (!toast || world.boss || world.mode !== 'play') return;
  ctx.globalAlpha = Math.min(1, toast.life * 2, (toast.maxLife - toast.life) * 4);
  panel(ctx, 372, 129, 302, 49, '#21132eea', '#744c68', 5);
  text(ctx, toast.title, 523, 146, 11, '#ffc486', 'center', 800, true);
  text(ctx, toast.detail, 523, 165, 12, '#e6cfe5', 'center', 800);
  ctx.globalAlpha = 1;
}

function drawTrainingBanner(ctx, world) {
  if (!world.training) return;
  panel(ctx, 46, 133, 220, 42, '#142c2be8', '#427c72', 4);
  text(ctx, 'TRAINING LAB', 58, 147, 12, '#9bffe2', 'left', 800, true);
  text(ctx, '∞ LIVES · HITBOXES · DAMAGE', 58, 164, 9, '#78b8a9', 'left', 700, true);
}

function drawWaveProgress(ctx, world) {
  const recipe = waveRecipe(world.wave);
  const ratio = world.breakClock > 0 ? 1 : clamp((world.waveSpawned - world.enemies.length) / recipe.count, 0, 1);
  line(ctx, FIELD.left, 118, FIELD.right, 118, '#523044', 2);
  line(ctx, FIELD.left, 118, FIELD.left + (FIELD.right - FIELD.left) * ratio, 118, '#e6925d', 2);
}

export function drawPlayFrame(ctx, world, options = {}) {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  drawBackground(ctx, world);
  ctx.save();
  ctx.beginPath(); ctx.rect(FIELD.left + 1, FIELD.top, FIELD.right - FIELD.left - 2, FIELD.ground - FIELD.top); ctx.clip();
  const shake = options.staged ? 0 : world.shake;
  if (shake) ctx.translate(Math.sin(world.tick * 1.7) * shake * 0.3, Math.cos(world.tick * 2.3) * shake * 0.2);
  for (const pickup of world.pickups) drawPickup(ctx, pickup);
  for (const enemy of world.enemies) drawEnemy(ctx, enemy, world);
  if (world.boss) drawBoss(ctx, world.boss);
  drawProjectiles(ctx, world);
  drawPlayer(ctx, world);
  drawEffects(ctx, world);
  if (world.flash > 0) { ctx.fillStyle = `rgba(255,170,130,${world.flash * 0.45})`; ctx.fillRect(FIELD.left, FIELD.top, 980, 510); }
  ctx.restore();
  drawHud(ctx, world, options.muted);
  drawWaveProgress(ctx, world);
  drawTrials(ctx, world);
  drawEquipment(ctx, world);
  drawToasts(ctx, world);
  drawTrainingBanner(ctx, world);
  if (world.boss) drawBossHealth(ctx, world.boss);
  if (world.mode === 'gameover') drawGameOver(ctx, world);
  if (world.mode === 'victory') drawVictory(ctx, world);
  if (world.paused) drawPause(ctx);
}

function button(ctx, label, detail, x, y, width, accent = '#ffb26c') {
  panel(ctx, x, y, width, 60, '#3c233b', accent, 7);
  text(ctx, label, x + width / 2, y + 22, 17, accent, 'center', 900);
  text(ctx, detail, x + width / 2, y + 43, 10, '#c5a5c8', 'center', 600, true);
}

export const TITLE_BUTTONS = Object.freeze({ play: { x: 252, y: 454, width: 260, height: 60 }, training: { x: 532, y: 454, width: 260, height: 60 } });

export function drawTitle(ctx, world, muted) {
  drawBackground(ctx, world);
  ctx.fillStyle = '#100b2180'; ctx.fillRect(0, 0, WIDTH, HEIGHT);
  drawTrials(ctx, world);
  emberMark(ctx, 522, 170, 45);
  text(ctx, 'E M B E R', 522, 260, 79, '#ffca85', 'center', 900);
  text(ctx, 'A R C A D E', 522, 324, 42, '#f3dfe9', 'center', 800);
  line(ctx, 320, 368, 724, 368, '#83515d');
  text(ctx, 'ONE SHIP. ONE LAST HORIZON.', 522, 394, 17, '#e0b6ce', 'center', 700);
  text(ctx, 'Move. Shoot. Keep the falling fire off the ground.', 522, 425, 15, '#b49ac2', 'center', 500);
  button(ctx, 'IGNITE A RUN', 'ENTER / CLICK TO BEGIN', 252, 454, 260);
  button(ctx, 'TRAINING LAB', 'T / UNLIMITED LIVES', 532, 454, 260, '#8deed5');
  text(ctx, '12 WAVES   /   9 ENEMIES   /   3 GUARDIANS', 522, 551, 12, '#d5b6cb', 'center', 800, true);
  text(ctx, 'WASD / MOUSE  MOVE     SPACE / CLICK  FIRE     X  NOVA', 522, 581, 11, '#a38cb5', 'center', 600, true);
  text(ctx, muted ? 'M  SOUND OFF' : 'M  SOUND ON', 522, 606, 10, '#a38cb5', 'center', 600, true);
  text(ctx, 'ORIGINAL CANVAS ART  ·  SYNTHESIZED SOUND  ·  NO SAVED DATA', 522, 684, 9, '#7b658d', 'center', 600, true);
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = '#0b0719af'; ctx.fillRect(FIELD.left, FIELD.top, 980, 508);
  panel(ctx, 264, 204, 518, 366, '#1c112bed', '#ab595f', 12);
  emberMark(ctx, 522, 237, 17, '#ff7c66');
  text(ctx, 'HORIZON LOST', 522, 288, 43, '#ffae85', 'center', 900);
  text(ctx, 'GAME OVER', 522, 326, 13, '#bc91b4', 'center', 700, true);
  text(ctx, 'FINAL SCORE', 522, 365, 11, '#b89bc5', 'center', 800, true);
  text(ctx, String(world.score).padStart(7, '0'), 522, 405, 48, '#fff1d9', 'center', 900, true);
  text(ctx, `SESSION BEST   ${String(world.best).padStart(7, '0')}`, 522, 449, 13, '#d4b1d8', 'center', 700, true);
  text(ctx, `WAVE ${world.wave}  ·  ${world.kills} KILLS  ·  ${world.stats.hits} HITS  ·  BEST STREAK ${world.maxStreak}`, 522, 479, 11, '#ab8cb9', 'center', 600, true);
  button(ctx, 'REIGNITE', 'R / CLICK — INSTANT RESTART', 362, 502, 320);
  const reason = world.damageCue?.label ?? 'THE HORIZON WAS BREACHED';
  text(ctx, `LAST HIT: ${reason}`, 522, 599, 11, '#ffb9a1', 'center', 700, true);
}

function drawVictory(ctx, world) {
  ctx.fillStyle = '#0c081bae'; ctx.fillRect(FIELD.left, FIELD.top, 980, 508);
  panel(ctx, 235, 204, 575, 373, '#21142feF', '#b38360', 12);
  emberMark(ctx, 522, 243, 23);
  text(ctx, 'THE HORIZON HOLDS', 522, 299, 38, '#ffce8e', 'center', 900);
  text(ctx, 'VICTORY  /  ALL 12 WAVES CLEARED', 522, 337, 13, '#d2b5da', 'center', 700, true);
  text(ctx, 'FINAL SCORE', 522, 375, 11, '#b59ac8', 'center', 700, true);
  text(ctx, String(world.score).padStart(7, '0'), 522, 415, 48, '#fff1d9', 'center', 900, true);
  text(ctx, `SESSION BEST  ${String(world.best).padStart(7, '0')}`, 522, 456, 12, '#c7a9d5', 'center', 700, true);
  button(ctx, 'INTO THE AFTERGLOW', 'E / CLICK — CONTINUE ENDLESS', 340, 488, 365);
  text(ctx, 'R  START A FRESH RUN', 522, 560, 10, '#a58ab6', 'center', 700, true);
}

function drawPause(ctx) {
  ctx.fillStyle = '#100a22c9'; ctx.fillRect(FIELD.left, FIELD.top, 980, 508);
  text(ctx, 'FIRE ON HOLD', 522, 337, 42, '#ffd099', 'center', 900);
  text(ctx, 'P / ESC TO RESUME', 522, 389, 13, '#c4a6ce', 'center', 700, true);
}
