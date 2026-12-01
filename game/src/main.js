import { createWorld, stepWorld, continueEndless, inspectWorld } from './world.js';
import { createInput } from './input.js';
import { createSynthesizer } from './audio.js';
import { drawTitle, drawPlayFrame, TITLE_BUTTONS } from './render.js';
import { stageScreenshot } from './shots.js';

const canvas = document.querySelector('#game');
const context = canvas.getContext('2d', { alpha: false });
const status = document.querySelector('#status');
const synth = createSynthesizer();
const input = createInput(canvas, synth.wake);
const parameters = new URLSearchParams(location.search);
const seed = Number(parameters.get('seed') || 1741) >>> 0;
let world = createWorld({ seed });
let title = true;
let sessionBest = 0;
let stagedReport = null;
let previousTime = 0;
let accumulator = 0;
let announcedMode = '';

function restart(training = false) {
  sessionBest = Math.max(sessionBest, world.best);
  world = createWorld({ seed, training, best: sessionBest });
  title = false;
  accumulator = 0;
  status.textContent = training ? 'Training started. Unlimited lives. Hitboxes visible.' : 'Run started. Wave one.';
}

function within(pointer, rectangle) {
  return pointer.x >= rectangle.x && pointer.x <= rectangle.x + rectangle.width && pointer.y >= rectangle.y && pointer.y <= rectangle.y + rectangle.height;
}

function handleMenuInput() {
  if (input.has('KeyM')) synth.toggle();
  if (title) {
    if (input.has('KeyT') || (input.pointer.clicked && within(input.pointer, TITLE_BUTTONS.training))) restart(true);
    else if (input.has('Enter') || (input.pointer.clicked && within(input.pointer, TITLE_BUTTONS.play))) restart(false);
    return;
  }
  if (input.has('KeyR') || (world.mode === 'gameover' && input.pointer.clicked)) restart(world.training);
  else if (world.mode === 'victory' && (input.has('KeyE') || input.pointer.clicked)) continueEndless(world);
  else if ((input.has('KeyP') || input.has('Escape')) && world.mode === 'play') world.paused = !world.paused;
  else if (input.has('Blur') && world.mode === 'play') world.paused = true;
}

function animate(milliseconds) {
  const elapsed = Math.min(0.1, Math.max(0, (milliseconds - previousTime) / 1000));
  previousTime = milliseconds;
  handleMenuInput();
  if (!title) {
    accumulator += elapsed;
    const commands = input.read();
    let firstStep = true;
    while (accumulator >= 1 / 60) {
      stepWorld(world, 1 / 60, { ...commands, bomb: firstStep && commands.bomb });
      accumulator -= 1 / 60;
      firstStep = false;
    }
    for (const event of new Set(world.events)) synth.play(event);
    world.events.length = 0;
    sessionBest = Math.max(sessionBest, world.best);
    if (world.mode !== announcedMode) { announcedMode = world.mode; status.textContent = `${world.mode}. Score ${world.score}. Wave ${world.wave}.`; }
    drawPlayFrame(context, world, { muted: synth.muted });
  } else drawTitle(context, world, synth.muted);
  input.finishFrame();
  requestAnimationFrame(animate);
}

// Read-only browser inspection supports repeatable play tests without a cheat UI.
window.emberArcade = Object.freeze({
  inspect: () => ({ title, muted: synth.muted, ...inspectWorld(world) }),
  get staged() { return stagedReport; },
});

if (parameters.has('shot')) {
  const staged = stageScreenshot(parameters.get('shot'), seed);
  world = staged.world;
  title = false;
  stagedReport = staged.report;
  drawPlayFrame(context, world, { staged: true, muted: true });
  document.documentElement.dataset.sceneReady = 'true';
  status.textContent = `Deterministic ${parameters.get('shot')} scene ready.`;
} else {
  requestAnimationFrame(animate);
  canvas.focus();
}
