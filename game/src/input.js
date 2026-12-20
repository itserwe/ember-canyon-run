// Keyboard and mouse controls. Keys are tracked as a set the flight model
// polls each frame; one-shot keys (pause, camera, restart) fire callbacks.

export const keys = new Set();
export const mouse = { down: false, x: 0.5, y: 0.5 };
const taps = {};

export function onTap(code, fn) { taps[code] = fn; }

export function installInput(canvas, onFirstGesture) {
  addEventListener('keydown', e => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat && taps[e.code]) taps[e.code]();
    keys.add(e.code);
    onFirstGesture();
  });
  addEventListener('keyup', e => keys.delete(e.code));
  canvas.addEventListener('pointerdown', e => { mouse.down = true; track(e); onFirstGesture(); });
  addEventListener('pointerup', () => { mouse.down = false; });
  canvas.addEventListener('pointermove', track);
  function track(e) {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) / r.width;
    mouse.y = (e.clientY - r.top) / r.height;
  }
}

export const held = (...codes) => codes.some(c => keys.has(c));
