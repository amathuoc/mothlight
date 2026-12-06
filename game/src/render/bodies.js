// Stars, worlds, rocks and Tern Station. Each world's surface is painted once from noise into a
// sprite (bands for giants, continents for rocky worlds); its lit side is turned toward its star
// every frame, so the system reads as one lit place.
import { createNoise, createRng } from '../rng.js';
import { HAZARD } from '../config.js';
import { bodyPosition } from '../sector.js';
import { onScreen, toScreen } from './camera.js';

const SPRITE = 192;
const sprites = new Map();

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpColor(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** Paint a world's surface: three biome colours mapped over spherical noise. */
function worldSprite(world) {
  if (sprites.has(world.id)) return sprites.get(world.id);
  const canvas = document.createElement('canvas');
  canvas.width = SPRITE;
  canvas.height = SPRITE;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(SPRITE, SPRITE);
  const rng = createRng(parseInt(world.id.split('-')[1], 10) * 7919 + 17);
  const noise = createNoise(rng);
  const [c0, c1, c2] = world.biome.colors.map(hexToRgb);
  const banded = world.biome.id === 'glass' || world.biome.id === 'tide';
  const R = SPRITE / 2;
  for (let y = 0; y < SPRITE; y += 1) {
    for (let x = 0; x < SPRITE; x += 1) {
      const dx = (x - R + 0.5) / R;
      const dy = (y - R + 0.5) / R;
      const d2 = dx * dx + dy * dy;
      if (d2 > 1) continue;
      const z = Math.sqrt(1 - d2);
      const u = Math.atan2(dx, z) * 1.6 + 10;
      const v = dy * 2.2 + 10;
      let n = noise.fbm(u * 1.8, v * 1.8, 5);
      if (banded) n = 0.5 + 0.5 * Math.sin(v * 7 + noise.fbm(u, v * 0.5, 3) * 5);
      const col = n < 0.5 ? lerpColor(c0, c1, n * 2) : lerpColor(c1, c2, (n - 0.5) * 2);
      const i = (y * SPRITE + x) * 4;
      img.data[i] = col[0];
      img.data[i + 1] = col[1];
      img.data[i + 2] = col[2];
      img.data[i + 3] = d2 > 0.97 ? (1 - d2) / 0.03 * 255 : 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  sprites.set(world.id, canvas);
  return canvas;
}

export function drawStar(ctx, camera, star, time) {
  if (!onScreen(camera, star.x, star.y, star.radius * 6)) return;
  const p = toScreen(camera, star.x, star.y);
  const r = star.radius * camera.zoom;
  const glow = ctx.createRadialGradient(p.x, p.y, r * 0.4, p.x, p.y, r * 6);
  glow.addColorStop(0, star.glow);
  glow.addColorStop(0.25, `${star.glow}55`);
  glow.addColorStop(1, `${star.glow}00`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 6, 0, Math.PI * 2);
  ctx.fill();
  // Corona: the hazard edge, a faint dashed ring the player learns to respect.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,120,80,0.35)';
  ctx.setLineDash([6, 8]);
  ctx.lineDashOffset = -time * 20;
  ctx.beginPath();
  ctx.arc(p.x, p.y, (star.radius + HAZARD.coronaMargin) * camera.zoom, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  const core = ctx.createRadialGradient(p.x - r * 0.2, p.y - r * 0.2, 0, p.x, p.y, r);
  core.addColorStop(0, '#ffffff');
  core.addColorStop(0.6, star.core);
  core.addColorStop(1, star.glow);
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function drawOrbit(ctx, camera, world) {
  const o = world.orbit;
  const p = toScreen(camera, o.cx, o.cy);
  ctx.strokeStyle = 'rgba(140,170,220,0.10)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(p.x, p.y, o.radius * camera.zoom, 0, Math.PI * 2);
  ctx.stroke();
}

export function drawWorld(ctx, camera, world, star, time) {
  const pos = bodyPosition(world, time);
  if (!onScreen(camera, pos.x, pos.y, world.radius * 2.4)) return;
  const p = toScreen(camera, pos.x, pos.y);
  const r = world.radius * camera.zoom;
  const toStar = Math.atan2(star.y - pos.y, star.x - pos.x);
  if (world.ring) drawRing(ctx, p, r, world, false);
  // Atmosphere halo, tinted by the biome's brightest colour.
  const halo = ctx.createRadialGradient(p.x, p.y, r * 0.9, p.x, p.y, r * 1.35);
  halo.addColorStop(0, `${world.biome.colors[2]}66`);
  halo.addColorStop(1, `${world.biome.colors[2]}00`);
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 1.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.drawImage(worldSprite(world), p.x - r, p.y - r, r * 2, r * 2);
  // Day and night: a shadow gradient laid across the sphere away from the star.
  const lx = Math.cos(toStar);
  const ly = Math.sin(toStar);
  const shade = ctx.createLinearGradient(p.x + lx * r, p.y + ly * r, p.x - lx * r, p.y - ly * r);
  shade.addColorStop(0, 'rgba(255,240,210,0.18)');
  shade.addColorStop(0.45, 'rgba(0,0,0,0)');
  shade.addColorStop(0.62, 'rgba(2,4,10,0.75)');
  shade.addColorStop(1, 'rgba(2,4,10,0.95)');
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r + 0.5, 0, Math.PI * 2);
  ctx.fill();
  if (world.ring) drawRing(ctx, p, r, world, true);
}

/** A tilted ring in two halves, back then front, so the world sits inside it. */
function drawRing(ctx, p, r, world, front) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(-0.35);
  ctx.scale(1, 0.32);
  ctx.strokeStyle = `${world.biome.colors[2]}88`;
  ctx.lineWidth = r * 0.5;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.75, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = `${world.biome.colors[1]}66`;
  ctx.lineWidth = r * 0.12;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.05, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawRock(ctx, camera, rock, time) {
  if (!onScreen(camera, rock.x, rock.y, rock.radius)) return;
  const p = toScreen(camera, rock.x, rock.y);
  const r = rock.radius * camera.zoom;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(rock.spin * time);
  ctx.beginPath();
  rock.shape.forEach((k, i) => {
    const a = (i / rock.shape.length) * Math.PI * 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * r * k, Math.sin(a) * r * k);
    else ctx.lineTo(Math.cos(a) * r * k, Math.sin(a) * r * k);
  });
  ctx.closePath();
  const g = ctx.createLinearGradient(-r, -r, r, r);
  g.addColorStop(0, '#8a8178');
  g.addColorStop(1, '#2b2622');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,230,200,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}
