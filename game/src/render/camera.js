// The flight camera: follows the Moth with a little lead in the direction of drift, and zooms
// with the mouse wheel between a close look and a wide system view.

export function createCamera() {
  return { x: 0, y: 0, zoom: 0.62, targetZoom: 0.62, w: 1280, h: 800 };
}

export function followShip(camera, ship, dt, snap = false, lift = 0) {
  const leadX = ship.x + ship.vx * 0.45;
  const leadY = ship.y + ship.vy * 0.45 + lift / camera.zoom;
  const k = snap ? 1 : 1 - Math.exp(-dt * 4);
  camera.x += (leadX - camera.x) * k;
  camera.y += (leadY - camera.y) * k;
  camera.zoom += (camera.targetZoom - camera.zoom) * (snap ? 1 : 1 - Math.exp(-dt * 6));
}

export function zoomBy(camera, steps) {
  camera.targetZoom = Math.min(1.3, Math.max(0.28, camera.targetZoom * Math.pow(0.88, steps)));
}

export function toScreen(camera, x, y) {
  return { x: (x - camera.x) * camera.zoom + camera.w / 2, y: (y - camera.y) * camera.zoom + camera.h / 2 };
}

export function toWorld(camera, sx, sy) {
  return { x: (sx - camera.w / 2) / camera.zoom + camera.x, y: (sy - camera.h / 2) / camera.zoom + camera.y };
}

/** Is a world circle on screen (with a margin in pixels)? */
export function onScreen(camera, x, y, r, margin = 40) {
  const p = toScreen(camera, x, y);
  const rr = r * camera.zoom + margin;
  return p.x > -rr && p.y > -rr && p.x < camera.w + rr && p.y < camera.h + rr;
}
