// Keyboard only, read once per frame. One key map so the live game, the
// restart path and the screen transitions all press the same buttons.
// Held keys drive the boat; menu keys are edge-triggered and cleared each frame.

export const KEYS = {
  throttle: ['ArrowUp', 'KeyW'],
  brake: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  nitro: ['ShiftLeft', 'ShiftRight'],
  restart: ['KeyR'],
  confirm: ['Enter'],
  garage: ['KeyG'],
  cover: ['KeyC'],
  mute: ['KeyM'],
};

export function createInput() {
  return {
    down: new Set(),
    pressed: new Set(),
  };
}

export function attachInput(input, target = window) {
  const handler = (e) => {
    if (e.type === 'keydown') {
      const menu = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter'].includes(e.code);
      if (menu && target.document?.activeElement?.tagName !== 'INPUT') e.preventDefault();
      if (!e.repeat) {
        input.down.add(e.code);
        input.pressed.add(e.code);
      }
    } else {
      input.down.delete(e.code);
    }
  };
  target.addEventListener('keydown', handler);
  target.addEventListener('keyup', handler);
  return () => {
    target.removeEventListener('keydown', handler);
    target.removeEventListener('keyup', handler);
  };
}

const held = (input, codes) => codes.some((c) => input.down.has(c));
const tapped = (input, codes) => codes.some((c) => input.pressed.has(c));

export function readInput(input) {
  const out = {
    throttle: held(input, KEYS.throttle),
    brake: held(input, KEYS.brake),
    steer: (held(input, KEYS.right) ? 1 : 0) - (held(input, KEYS.left) ? 1 : 0),
    nitro: held(input, KEYS.nitro),
    restart: tapped(input, KEYS.restart),
    confirm: tapped(input, KEYS.confirm),
    garage: tapped(input, KEYS.garage),
    cover: tapped(input, KEYS.cover),
    mute: tapped(input, KEYS.mute),
  };
  input.pressed.clear();
  return out;
}
