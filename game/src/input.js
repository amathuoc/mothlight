// Keyboard and mouse, read into the plain controls object the simulation takes.
// W / Up thrust, A D / Left Right turn, S / Down retro-brake, Space or right mouse scan,
// left click a chart marker to plot a course, M full chart, 1-3 buy upgrades when docked,
// mouse wheel zoom, Enter start, R restart, P pause.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = [];
  const mouse = { x: 0, y: 0, right: false, clicks: [], wheel: 0 };
  const onKey = (down) => (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) e.preventDefault();
    if (down) {
      if (!keys.has(k)) pressed.push(k);
      keys.add(k);
    } else keys.delete(k);
  };
  window.addEventListener('keydown', onKey(true));
  window.addEventListener('keyup', onKey(false));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('mousemove', (e) => {
    mouse.x = e.offsetX;
    mouse.y = e.offsetY;
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 2) mouse.right = true;
    if (e.button === 0) mouse.clicks.push({ x: e.offsetX, y: e.offsetY });
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 2) mouse.right = false;
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    mouse.wheel += Math.sign(e.deltaY);
  }, { passive: false });

  const any = (...names) => names.some((n) => keys.has(n));
  return {
    mouse,
    /** The held controls for this step. */
    controls() {
      return {
        turn: (any('d', 'ArrowRight') ? 1 : 0) - (any('a', 'ArrowLeft') ? 1 : 0),
        thrust: any('w', 'ArrowUp'),
        brake: any('s', 'ArrowDown'),
        scan: any(' ') || mouse.right,
        buy: null,
      };
    },
    /** Keys pressed since the last call, in order. */
    takePressed() {
      return pressed.splice(0, pressed.length);
    },
    takeClicks() {
      return mouse.clicks.splice(0, mouse.clicks.length);
    },
    takeWheel() {
      const w = mouse.wheel;
      mouse.wheel = 0;
      return w;
    },
  };
}
