// Keyboard + mouse, read every frame. One place owns the key map so the
// sim, the shots and the live game all press the same buttons.

export const KEYS = {
  throttle: ['ArrowUp', 'KeyW'],
  brake: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  nitro: ['KeyN'],
  pit: ['KeyX'],
  bank: ['KeyB'],
  pause: ['Escape', 'KeyP'],
  restart: ['KeyR'],
  select: ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'],
  perk: ['Digit7', 'Digit8', 'Digit9'],
  confirm: ['Enter', 'Space'],
};

export function createInput() {
  return {
    down: new Set(),
    throttle: false,
    brake: false,
    steer: 0,
    nitro: false,
    pit: false,
    bank: false,
    pressed: new Set(), // edge-triggered keys, consumed once per frame
  };
}

export function attachInput(input, target = globalThis) {
  const keyHandler = (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.type === 'keydown' && !e.repeat) {
      input.down.add(e.code);
      input.pressed.add(e.code);
    }
    if (e.type === 'keyup') input.down.delete(e.code);
  };
  target.addEventListener('keydown', keyHandler);
  target.addEventListener('keyup', keyHandler);
  return () => {
    target.removeEventListener('keydown', keyHandler);
    target.removeEventListener('keyup', keyHandler);
  };
}

function anyDown(input, codes) {
  return codes.some((c) => input.down.has(c));
}

function anyPressed(input, codes) {
  return codes.some((c) => input.pressed.has(c));
}

// Read the held state into the frame's input object. Edge keys (nitro,
// pit, restart, pause) are true only on the frame they were pressed.
export function readInput(input) {
  const out = {
    throttle: anyDown(input, KEYS.throttle),
    brake: anyDown(input, KEYS.brake),
    steer: (anyDown(input, KEYS.right) ? 1 : 0) - (anyDown(input, KEYS.left) ? 1 : 0),
    nitro: anyPressed(input, KEYS.nitro),
    pit: anyPressed(input, KEYS.pit),
    bank: anyPressed(input, KEYS.bank),
    pause: anyPressed(input, KEYS.pause),
    restart: anyPressed(input, KEYS.restart),
    confirm: anyPressed(input, KEYS.confirm),
    select: [1, 2, 3, 4, 5, 6].find((n) => anyPressed(input, [`Digit${n}`])) ?? 0,
    perk: [1, 2, 3].find((n) => anyPressed(input, [`Digit${n + 6}`])) ?? 0,
  };
  input.pressed.clear();
  return out;
}

// Mouse: click the cards on the select screen, click to confirm. The
// listener lives on window, not the canvas: the select screens paint above
// the canvas, so a click on a card never reaches the canvas element —
// the v1 canvas-only listener silently ate every card click.
export function attachMouse(input, element) {
  const handler = (e) => {
    const rect = element.getBoundingClientRect();
    input.mouse = { x: e.clientX - rect.left, y: e.clientY - rect.top, clicked: true };
  };
  window.addEventListener('pointerdown', handler);
  return () => window.removeEventListener('pointerdown', handler);
}
