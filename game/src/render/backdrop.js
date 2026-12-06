// The deep backdrop: three parallax layers of seeded stars and a nebula painted once from noise
// into a small canvas that is stretched across the whole sector (soft by design).
import { createNoise, createRng } from '../rng.js';
import { SECTOR } from '../config.js';

const NEBULA_PX = 384;
const NEBULA_TINTS = [
  [70, 40, 140],
  [20, 90, 130],
  [140, 50, 90],
];

export function createBackdrop(seed) {
  const rng = createRng(seed ^ 0x5bd1e995);
  const layers = [0.08, 0.18, 0.35].map((depth, i) => ({
    depth,
    stars: Array.from({ length: 260 - i * 60 }, () => ({
      x: rng.range(0, 2048),
      y: rng.range(0, 2048),
      size: rng.range(0.5, 1.2 + i * 0.6),
      tint: rng.pick(['#ffffff', '#cfe0ff', '#ffe9c9', '#d9d0ff']),
      twinkle: rng.range(0, Math.PI * 2),
    })),
  }));
  return { layers, nebula: paintNebula(rng) };
}

function paintNebula(rng) {
  const canvas = document.createElement('canvas');
  canvas.width = NEBULA_PX;
  canvas.height = NEBULA_PX;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(NEBULA_PX, NEBULA_PX);
  const noise = createNoise(rng);
  const warp = createNoise(rng);
  const [a, b, c] = rng.shuffle([...NEBULA_TINTS]);
  for (let y = 0; y < NEBULA_PX; y += 1) {
    for (let x = 0; x < NEBULA_PX; x += 1) {
      const u = x / 48;
      const v = y / 48;
      const w = warp.fbm(u * 0.7, v * 0.7, 3) * 3;
      const n = noise.fbm(u + w, v - w, 5);
      const m = Math.max(0, n - 0.42) * 2.2;
      const mix = warp.sample(u * 0.4 + 9, v * 0.4);
      const i = (y * NEBULA_PX + x) * 4;
      img.data[i] = (a[0] * (1 - mix) + b[0] * mix) * m + c[0] * m * m * 0.4;
      img.data[i + 1] = (a[1] * (1 - mix) + b[1] * mix) * m + c[1] * m * m * 0.4;
      img.data[i + 2] = (a[2] * (1 - mix) + b[2] * mix) * m + c[2] * m * m * 0.4;
      img.data[i + 3] = Math.min(255, m * 200);
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

export function drawBackdrop(ctx, backdrop, camera, time) {
  ctx.fillStyle = '#04060d';
  ctx.fillRect(0, 0, camera.w, camera.h);
  // Nebula: world-locked, so it reads as a place you fly through.
  const scale = (SECTOR.size / NEBULA_PX) * camera.zoom;
  const ox = camera.w / 2 - camera.x * camera.zoom;
  const oy = camera.h / 2 - camera.y * camera.zoom;
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(backdrop.nebula, ox, oy, NEBULA_PX * scale, NEBULA_PX * scale);
  ctx.restore();
  for (const layer of backdrop.layers) {
    const px = camera.x * layer.depth;
    const py = camera.y * layer.depth;
    for (const s of layer.stars) {
      const x = (((s.x - px) % 2048) + 2048) % 2048;
      const y = (((s.y - py) % 2048) + 2048) % 2048;
      if (x > camera.w || y > camera.h) continue;
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(time * 1.3 + s.twinkle);
      ctx.fillStyle = s.tint;
      ctx.fillRect(x, y, s.size, s.size);
    }
  }
  ctx.globalAlpha = 1;
}
