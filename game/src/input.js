// Keyboard and mouse: WASD/arrows drive, E scans and harvests, B drops a
// relay beacon, R restarts, M mutes, Enter/Space confirms, P pauses.
// Keys are edge-triggered actions; held keys steer every frame.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SCAN = 4;
export const ACTION_BEACON = 8;
export const ACTION_RESTART = 16;
export const ACTION_MUTE = 32;

/** Fresh input state bound to the canvas and the window. */
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    keys,
    actions: 0,
    scanHeld: false,
    pointer: { x: 0, y: 0, down: false },
    onFirstGesture: null,
  };

  function gesture() {
    if (state.onFirstGesture) state.onFirstGesture();
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    gesture();
    if (event.code === 'Enter' || event.code === 'Space') state.actions |= ACTION_CONFIRM;
    if (event.code === 'KeyP' || event.code === 'Escape') state.actions |= ACTION_PAUSE;
    if (event.code === 'KeyE') {
      state.actions |= ACTION_SCAN;
      state.scanHeld = true;
    }
    if (event.code === 'KeyB') state.actions |= ACTION_BEACON;
    if (event.code === 'KeyR') state.actions |= ACTION_RESTART;
    if (event.code === 'KeyM') state.actions |= ACTION_MUTE;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    if (event.code === 'KeyE') state.scanHeld = false;
  });
  window.addEventListener('blur', () => {
    keys.clear();
    state.scanHeld = false;
    state.actions = 0;
  });
  canvas.addEventListener('pointerdown', (event) => {
    gesture();
    state.pointer.down = true;
    state.pointer.x = event.clientX;
    state.pointer.y = event.clientY;
    state.actions |= ACTION_CONFIRM;
  });
  canvas.addEventListener('pointerup', () => {
    state.pointer.down = false;
  });

  return state;
}

/** The steering vector this frame, from held keys, normalised. */
export function direction(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) x -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) x += 1;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) y -= 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) y += 1;
  const mag = Math.hypot(x, y);
  if (mag > 1) {
    x /= mag;
    y /= mag;
  }
  return { x, y };
}

/** Take and clear the edge-triggered actions queued since the last read. */
export function takeActions(input) {
  const actions = input.actions;
  input.actions = 0;
  return actions;
}
