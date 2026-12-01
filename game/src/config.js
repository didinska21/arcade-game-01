export const WIDTH = 1280;
export const HEIGHT = 720;
export const FIELD = Object.freeze({ left: 32, right: 1012, top: 120, ground: 628 });
export const PLAYER_ZONE = Object.freeze({ left: 60, right: 984, top: 438, bottom: 593 });
export const PALETTE = Object.freeze({
  ink: '#100b21', violet: '#9d75ff', orange: '#ff973d', hot: '#ff5c55',
  cream: '#fff0d6', cyan: '#75f5dc', muted: '#8c81a5', panel: '#19112d',
});

export const ENEMIES = Object.freeze({
  cinder:   { name: 'Cinder',   radius: 19, hp: 1, points: 90,  color: '#ffad53', speed: 1 },
  dart:     { name: 'Dart',     radius: 13, hp: 1, points: 130, color: '#ff655a', speed: 1.8 },
  splitter: { name: 'Splitter', radius: 25, hp: 1, points: 160, color: '#ffc965', speed: 0.77 },
  weaver:   { name: 'Weaver',   radius: 18, hp: 1, points: 160, color: '#c098ff', speed: 0.86 },
  bulwark:  { name: 'Bulwark',  radius: 28, hp: 3, points: 260, color: '#b6a2ef', speed: 0.60 },
  stinger:  { name: 'Stinger',  radius: 22, hp: 1, points: 210, color: '#ff70b3', speed: 0.68 },
  orbiter:  { name: 'Orbiter',  radius: 19, hp: 1, points: 200, color: '#83e8df', speed: 0.66 },
  mine:     { name: 'Mine',     radius: 23, hp: 1, points: 240, color: '#ff846b', speed: 0.58 },
  wisp:     { name: 'Wisp',     radius: 13, hp: 1, points: 190, color: '#e0baff', speed: 1.53 },
});

export const POWERS = Object.freeze([
  { id: 'spread', name: 'SPREAD', glyph: 'W', color: '#ffbe61', duration: 12 },
  { id: 'rapid', name: 'RAPID', glyph: '»', color: '#ff7cae', duration: 10 },
  { id: 'shield', name: 'SHIELD', glyph: 'S', color: '#7bf5dc', duration: 0 },
  { id: 'nova', name: 'NOVA', glyph: 'N', color: '#c49aff', duration: 0 },
  { id: 'magnet', name: 'MAGNET', glyph: 'U', color: '#89bcff', duration: 12 },
  { id: 'life', name: 'LIFE', glyph: '+', color: '#ff8f87', duration: 0 },
]);

export const BOSSES = Object.freeze([
  { name: 'ASHEN BELL', subtitle: 'THE FIRST FURNACE', wave: 4, hp: 60, radius: 66, color: '#ffae55' },
  { name: 'VIOLET ENGINE', subtitle: 'HEART OF THE STORM', wave: 8, hp: 100, radius: 74, color: '#bc91ff' },
  { name: 'CROWN OF CINDERS', subtitle: 'THE LAST STAR', wave: 12, hp: 150, radius: 82, color: '#ff7569' },
]);

export const WAVES = Object.freeze([
  { name: 'FIRST SPARK', types: ['cinder'], count: 16, interval: 0.82 },
  { name: 'NEEDLE RAIN', types: ['cinder', 'dart', 'cinder'], count: 22, interval: 0.72 },
  { name: 'FRACTURE FIELD', types: ['splitter', 'weaver', 'cinder', 'dart'], count: 28, interval: 0.64 },
  { name: 'ASHEN BELL', types: ['cinder', 'dart', 'weaver'], count: 20, interval: 0.88, boss: 0 },
  { name: 'IRON WEATHER', types: ['bulwark', 'stinger', 'cinder', 'splitter'], count: 34, interval: 0.60 },
  { name: 'SATELLITE DRIFT', types: ['orbiter', 'weaver', 'stinger', 'dart'], count: 38, interval: 0.55 },
  { name: 'UNSTABLE SKY', types: ['mine', 'wisp', 'splitter', 'orbiter', 'cinder'], count: 42, interval: 0.49 },
  { name: 'VIOLET ENGINE', types: ['stinger', 'orbiter', 'weaver', 'mine'], count: 28, interval: 0.76, boss: 1 },
  { name: 'CROSSFIRE', types: Object.keys(ENEMIES), count: 50, interval: 0.44 },
  { name: 'EMBERSTORM', types: ['splitter', 'cinder', 'dart', 'weaver', 'bulwark', 'stinger', 'orbiter', 'mine', 'wisp'], count: 66, interval: 0.32 },
  { name: 'LAST LIGHT', types: Object.keys(ENEMIES), count: 72, interval: 0.29 },
  { name: 'CROWN OF CINDERS', types: ['cinder', 'wisp', 'stinger', 'bulwark', 'mine'], count: 36, interval: 0.65, boss: 2 },
]);

export const TRIALS = Object.freeze([
  { id: 'first', label: 'First blood', hint: 'Destroy an enemy' },
  { id: 'five', label: 'Find your rhythm', hint: 'Land 5 hits in a row' },
  { id: 'ten', label: 'Stay on fire', hint: 'Land 10 hits in a row' },
  { id: 'twentyfive', label: 'Untouchable', hint: 'Land 25 hits in a row' },
  { id: 'clean', label: 'Clean horizon', hint: 'Clear a wave unharmed' },
  { id: 'bomb', label: 'Chain reaction', hint: '3 enemies, one nova' },
  { id: 'boss', label: 'Giant slayer', hint: 'Defeat a guardian' },
  { id: 'collector', label: 'Fully charged', hint: '5 pickups in one wave' },
  { id: 'score', label: 'High voltage', hint: '5,000 points in a wave' },
  { id: 'six', label: 'Into the storm', hint: 'Reach wave 6' },
]);

export function waveRecipe(number) {
  if (number <= 12) return WAVES[number - 1];
  return { name: 'AFTERGLOW ' + (number - 12), types: Object.keys(ENEMIES), count: 64 + (number - 12) * 8, interval: Math.max(0.16, 0.32 - (number - 12) * 0.012), boss: number % 4 === 0 ? (number / 4) % 3 : undefined };
}
