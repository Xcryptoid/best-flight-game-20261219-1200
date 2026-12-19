// Stick, throttle and buttons. Keyboard flies the plane directly; holding
// the mouse off-centre leans the stick the same way, and the wheel works
// the throttle quadrant. One-shot keys (drop, pause, restart) queue up as
// named actions the main loop drains each frame.

export function createPilotInput(canvas) {
  const keys = new Set();
  const actions = [];
  const mouse = { x: 0, y: 0, down: false, seen: false };
  let wheelThrottle = 0;

  const ACTION_KEYS = {
    Space: 'drop', KeyB: 'drop',
    KeyP: 'pause', Escape: 'pause',
    KeyR: 'restart', KeyM: 'mute', KeyC: 'camera',
    Enter: 'confirm', Digit1: 'mission-0', Digit2: 'mission-1',
    Digit3: 'mission-2', Digit4: 'mission-3',
  };

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    if (ACTION_KEYS[event.code]) actions.push(ACTION_KEYS[event.code]);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointermove', (event) => {
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = (event.clientY / window.innerHeight) * 2 - 1;
    mouse.seen = true;
  });
  canvas.addEventListener('pointerdown', () => { mouse.down = true; actions.push('confirm'); });
  window.addEventListener('pointerup', () => { mouse.down = false; });
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    wheelThrottle += event.deltaY < 0 ? 0.07 : -0.07;
  }, { passive: false });

  function axis(negative, positive) {
    return (keys.has(positive) ? 1 : 0) - (keys.has(negative) ? 1 : 0);
  }

  return {
    // pitch: +1 nose up (W / ArrowUp), bank: +1 roll right (D / ArrowRight)
    readStick(dt) {
      let pitch = axis('KeyS', 'KeyW') + axis('ArrowDown', 'ArrowUp');
      let bank = axis('KeyA', 'KeyD') + axis('ArrowLeft', 'ArrowRight');
      if (pitch === 0 && bank === 0 && mouse.down && mouse.seen) {
        bank = Math.max(-1, Math.min(1, mouse.x * 1.6));
        pitch = Math.max(-1, Math.min(1, -mouse.y * 1.4));
      }
      let throttleDelta = wheelThrottle;
      wheelThrottle = 0;
      if (keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('Equal')) throttleDelta += dt * 0.55;
      if (keys.has('ControlLeft') || keys.has('ControlRight') || keys.has('Minus')) throttleDelta -= dt * 0.55;
      if (keys.has('Digit0')) throttleDelta -= 1;
      return {
        pitch: Math.max(-1, Math.min(1, pitch)),
        bank: Math.max(-1, Math.min(1, bank)),
        throttleDelta,
      };
    },
    drainActions() {
      return actions.splice(0, actions.length);
    },
  };
}
