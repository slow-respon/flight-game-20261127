// Keyboard and mouse, read once per frame. Keys are held in a set; actions
// are edge-triggered (a press counts once, until it is read). The mouse only
// drives menus and buttons — the plane itself is flown with the keyboard.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_RESTART = 8;
export const ACTION_MISSION_1 = 16;
export const ACTION_MISSION_2 = 32;
export const ACTION_MISSION_3 = 64;

const KEY_ACTIONS = {
  Space: ACTION_CONFIRM,
  Enter: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyM: ACTION_MUTE,
  KeyR: ACTION_RESTART,
  Digit1: ACTION_MISSION_1,
  Digit2: ACTION_MISSION_2,
  Digit3: ACTION_MISSION_3,
  Numpad1: ACTION_MISSION_1,
  Numpad2: ACTION_MISSION_2,
  Numpad3: ACTION_MISSION_3,
};

/** Pitch keys: ArrowLeft/A pulls the nose up (climb), ArrowRight/D pushes it down. */
const PITCH_KEYS = {
  ArrowLeft: -1,
  KeyA: -1,
  ArrowRight: 1,
  KeyD: 1,
};

export function createInput(canvas) {
  const held = new Set();
  let queuedActions = 0;
  let mouseX = 0;
  let mouseY = 0;
  let mouseClicked = false;

  function onKeyDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    if (KEY_ACTIONS[event.code] !== undefined) {
      queuedActions |= KEY_ACTIONS[event.code];
      event.preventDefault();
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  }

  function onMouseDown(event) {
    onMouseMove(event);
    mouseClicked = true;
    queuedActions |= ACTION_CONFIRM;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);

  return {
    /** Pitch this frame: -1 nose-down, 0 level, 1 nose-up. */
    pitch() {
      let pitch = 0;
      for (const [code, value] of Object.entries(PITCH_KEYS)) {
        if (held.has(code)) pitch += value;
      }
      return Math.max(-1, Math.min(1, pitch));
    },
    throttleUp() {
      return held.has('KeyW') || held.has('ArrowUp');
    },
    throttleDown() {
      return held.has('KeyS') || held.has('ArrowDown');
    },
    /** Flaps are on KeyF: Space is Confirm, so it never doubles as flaps. */
    flapsHeld() {
      return held.has('KeyF');
    },
    brake() {
      return held.has('KeyS') || held.has('ArrowDown');
    },
    /** Edge-triggered actions since the last read; reading clears them. */
    takeActions() {
      const actions = queuedActions;
      queuedActions = 0;
      return actions;
    },
    mouse() {
      return { x: mouseX, y: mouseY, clicked: mouseClicked };
    },
    clearClick() {
      mouseClicked = false;
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mousedown', onMouseDown);
    },
  };
}
