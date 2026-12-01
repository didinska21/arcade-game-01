import { WIDTH, HEIGHT } from './config.js';

export function createInput(canvas, onGesture) {
  const held = new Set();
  const pressed = new Set();
  const pointer = { x: 520, y: 550, active: false, down: false, clicked: false };
  let mouseBomb = false;
  const controls = new Set(['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Tab']);

  window.addEventListener('keydown', event => {
    if (controls.has(event.code)) event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
    if (/^(Arrow|Key[WASD])/.test(event.code)) pointer.active = false;
    onGesture();
  });
  window.addEventListener('keyup', event => held.delete(event.code));
  canvas.addEventListener('pointermove', event => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = (event.clientX - rect.left) * WIDTH / rect.width;
    pointer.y = (event.clientY - rect.top) * HEIGHT / rect.height;
    pointer.active = true;
  });
  canvas.addEventListener('pointerdown', event => {
    canvas.focus();
    if (event.button === 2) mouseBomb = true;
    else { pointer.down = true; pointer.clicked = true; }
    onGesture();
  });
  window.addEventListener('pointerup', () => { pointer.down = false; });
  canvas.addEventListener('contextmenu', event => event.preventDefault());
  window.addEventListener('blur', () => { held.clear(); pointer.down = false; pressed.add('Blur'); });

  return {
    pointer,
    read() {
      return {
        dx: Number(held.has('KeyD') || held.has('ArrowRight')) - Number(held.has('KeyA') || held.has('ArrowLeft')),
        dy: Number(held.has('KeyS') || held.has('ArrowDown')) - Number(held.has('KeyW') || held.has('ArrowUp')),
        targetX: pointer.active ? pointer.x : null,
        targetY: pointer.active ? pointer.y : null,
        fire: held.has('Space') || pointer.down,
        bomb: pressed.has('KeyX') || mouseBomb,
        focus: held.has('ShiftLeft') || held.has('ShiftRight'),
      };
    },
    has(code) { return pressed.has(code); },
    finishFrame() { pressed.clear(); pointer.clicked = false; mouseBomb = false; },
  };
}
