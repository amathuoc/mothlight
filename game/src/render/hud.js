// The flight HUD: ship console (fuel with the fuel-home notch, hull, data, shards), the scanner
// ring and lock arc, the coasting course line, edge pointers home and to the plotted course,
// rising discovery banners, the docking bay menu and the key hints.
import { PALETTE, SCAN, SHARDS_NEEDED, UPGRADES } from '../config.js';
import { bodyPosition } from '../sector.js';
import { scanRange, speedOf } from '../ship.js';
import { fuelToReturn } from '../autopilot.js';
import { predictDrift } from '../physics.js';
import { toScreen } from './camera.js';
import { FONT, MONO, chip, color, gauge, label, panel } from './ui.js';

export function drawConsole(ctx, state) {
  const { ship } = state;
  const x = 18;
  const y = 18;
  panel(ctx, x, y, 300, 156);
  label(ctx, 'MOTH  \u00b7  SURVEY SKIFF', x + 16, y + 24, { size: 13, weight: 700, fill: PALETTE.hudInk });
  label(ctx, formatTime(state.time), x + 284, y + 24, { size: 12, fill: PALETTE.hudDim, align: 'right', font: MONO });

  const home = fuelToReturn(state);
  label(ctx, 'FUEL', x + 16, y + 50);
  label(ctx, `${Math.ceil(ship.fuel)} / ${ship.maxFuel}`, x + 284, y + 50, { size: 13, weight: 700, fill: ship.fuel < home ? PALETTE.danger : PALETTE.fuel, align: 'right', font: MONO });
  gauge(ctx, x + 16, y + 57, 268, 9, ship.fuel / ship.maxFuel, ship.fuel < home ? PALETTE.danger : PALETTE.fuel, ship.docked ? null : home / ship.maxFuel);
  label(ctx, 'HULL', x + 16, y + 86);
  label(ctx, `${Math.ceil(ship.hull)} / ${ship.maxHull}`, x + 284, y + 86, { size: 13, weight: 700, fill: ship.hull < 35 ? PALETTE.danger : PALETTE.hull, align: 'right', font: MONO });
  gauge(ctx, x + 16, y + 93, 268, 9, ship.hull / ship.maxHull, ship.hull < 35 ? PALETTE.danger : PALETTE.hull);

  label(ctx, 'DATA', x + 16, y + 128);
  label(ctx, `${ship.data}`, x + 58, y + 128, { size: 16, weight: 700, fill: PALETTE.data, font: MONO });
  label(ctx, 'SHARDS', x + 128, y + 128);
  for (let i = 0; i < SHARDS_NEEDED; i += 1) drawShardGem(ctx, x + 196 + i * 26, y + 123, i < ship.shards);
  label(ctx, `${Math.round(speedOf(ship))} u/s`, x + 16, y + 147, { size: 11, fill: PALETTE.hudDim, font: MONO });
  if (!ship.docked) label(ctx, `home costs ~${Math.ceil(home)} fuel`, x + 284, y + 147, { size: 11, fill: ship.fuel < home * 1.25 ? PALETTE.accent : PALETTE.hudDim, align: 'right' });
}

export function drawShardGem(ctx, x, y, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(7, 0);
  ctx.lineTo(0, 10);
  ctx.lineTo(-7, 0);
  ctx.closePath();
  if (filled) {
    ctx.shadowColor = PALETTE.shard;
    ctx.shadowBlur = 12;
    ctx.fillStyle = PALETTE.shard;
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.strokeStyle = filled ? '#ffe6ff' : 'rgba(240,140,255,0.45)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
}

function formatTime(t) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `T+${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** The coasting course: where the Moth goes if the engine stays cold. Red where it ends in a sun. */
export function drawCourse(ctx, state, camera) {
  if (state.ship.docked) return;
  const pts = predictDrift(state, 8, 0.12);
  const doomed = pts.length && pts[pts.length - 1].end === 'sun';
  ctx.save();
  pts.forEach((pt, i) => {
    const p = toScreen(camera, pt.x, pt.y);
    const fade = 1 - i / pts.length;
    ctx.fillStyle = doomed ? `rgba(255,95,109,${0.25 + fade * 0.6})` : `rgba(143,184,255,${0.15 + fade * 0.55})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
  if (doomed) {
    const end = toScreen(camera, pts[pts.length - 1].x, pts[pts.length - 1].y);
    label(ctx, 'COURSE ENDS IN STAR', end.x + 10, end.y, { size: 11, weight: 700, fill: PALETTE.danger });
  }
}

/** Scanner range ring around the ship, and the lock arc around the target being scanned. */
export function drawScanner(ctx, state, camera) {
  const { ship, scan } = state;
  const sp = toScreen(camera, ship.x, ship.y);
  const range = scanRange(ship) * camera.zoom;
  ctx.save();
  ctx.strokeStyle = scan.active ? 'rgba(255,179,92,0.55)' : 'rgba(255,179,92,0.16)';
  ctx.setLineDash([3, 7]);
  ctx.lineDashOffset = state.time * -30;
  ctx.beginPath();
  ctx.arc(sp.x, sp.y, range, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  const target = scan.target ? state.sector.sites.find((s) => s.id === scan.target) : null;
  if (target) {
    const tp = bodyPosition(target, state.time);
    const p = toScreen(camera, tp.x, tp.y);
    const r = Math.max(16, target.radius * camera.zoom * 1.9);
    if (scan.active) {
      // The scan beam: a sweeping fan from ship to target.
      const beam = ctx.createLinearGradient(sp.x, sp.y, p.x, p.y);
      beam.addColorStop(0, 'rgba(255,179,92,0.0)');
      beam.addColorStop(1, `rgba(255,179,92,${0.25 + 0.2 * Math.sin(state.time * 20)})`);
      ctx.fillStyle = beam;
      const a = Math.atan2(p.y - sp.y, p.x - sp.x);
      ctx.beginPath();
      ctx.moveTo(sp.x, sp.y);
      ctx.lineTo(p.x + Math.cos(a + Math.PI / 2) * r, p.y + Math.sin(a + Math.PI / 2) * r);
      ctx.lineTo(p.x + Math.cos(a - Math.PI / 2) * r, p.y + Math.sin(a - Math.PI / 2) * r);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.accent;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, -Math.PI / 2, -Math.PI / 2 + target.progress * Math.PI * 2);
    ctx.stroke();
    const hint = scan.blocked ? 'TOO FAST TO LOCK: BRAKE (S)' : scan.active ? `SCANNING ${Math.round(target.progress * 100)}%` : 'HOLD SPACE TO SCAN';
    label(ctx, hint, p.x, p.y + r + 18, { size: 12, weight: 700, fill: scan.blocked ? PALETTE.danger : PALETTE.accent, align: 'center' });
  }
  ctx.restore();
  void SCAN;
}

/** A pointer on the screen edge toward an off-screen point, with its name and distance. */
function edgePointer(ctx, camera, wx, wy, text, fill, ship) {
  const p = toScreen(camera, wx, wy);
  const margin = 46;
  if (p.x > margin && p.y > margin && p.x < camera.w - margin && p.y < camera.h - margin) return;
  const cx = camera.w / 2;
  const cy = camera.h / 2;
  const a = Math.atan2(p.y - cy, p.x - cx);
  const k = Math.min((cx - margin) / Math.abs(Math.cos(a) || 1e-6), (cy - margin) / Math.abs(Math.sin(a) || 1e-6));
  const x = cx + Math.cos(a) * k;
  const y = cy + Math.sin(a) * k;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(-6, -8);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-6, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  const d = Math.hypot(wx - ship.x, wy - ship.y);
  const tx = x - Math.cos(a) * 26;
  const ty = y - Math.sin(a) * 26 + 4;
  label(ctx, `${text} ${(d / 1000).toFixed(1)}k`, tx, ty, { size: 11, weight: 700, fill, align: Math.cos(a) > 0.3 ? 'right' : Math.cos(a) < -0.3 ? 'left' : 'center' });
}

export function drawPointers(ctx, state, camera) {
  const { ship, sector } = state;
  edgePointer(ctx, camera, sector.station.x, sector.station.y, 'TERN', PALETTE.station, ship);
  if (state.nav) {
    const site = sector.sites.find((s) => s.id === state.nav);
    if (site && !site.scanned) {
      const p = bodyPosition(site, state.time);
      edgePointer(ctx, camera, p.x, p.y, site.kind === 'anomaly' ? 'ANOMALY' : site.name.toUpperCase(), PALETTE.accent, ship);
    }
  }
}

export function drawToasts(ctx, state, camera) {
  state.toasts.forEach((t, i) => {
    const age = t.max - t.life;
    const alpha = Math.min(1, age * 4, t.life * 1.5);
    const y = 46 + i * 34 - Math.min(1, age * 3) * 8;
    ctx.globalAlpha = alpha;
    ctx.font = `700 ${i === 0 ? 18 : 14}px ${FONT}`;
    const w = ctx.measureText(t.text).width + 36;
    panel(ctx, camera.w / 2 - w / 2, y - 22, w, 32, `${color(t.color)}aa`);
    label(ctx, t.text, camera.w / 2, y, { size: i === 0 ? 18 : 14, weight: 700, fill: color(t.color), align: 'center' });
  });
  ctx.globalAlpha = 1;
}

export function drawDockMenu(ctx, state, camera) {
  const { ship } = state;
  if (!ship.docked || state.screen !== 'flight') return;
  const w = 470;
  const h = 150;
  const x = camera.w / 2 - w / 2;
  const y = camera.h - h - 54;
  panel(ctx, x, y, w, h, 'rgba(127,247,255,0.6)');
  label(ctx, 'TERN STATION  \u00b7  OUTFITTING BAY', x + 18, y + 26, { size: 13, weight: 700, fill: PALETTE.station });
  label(ctx, `trade survey data for refits  \u00b7  ${ship.data} data`, x + w - 18, y + 26, { size: 11, fill: PALETTE.hudDim, align: 'right' });
  UPGRADES.forEach((u, i) => {
    const ry = y + 54 + i * 28;
    const owned = ship.upgrades.has(u.id);
    const afford = ship.data >= u.cost;
    label(ctx, `[${u.key}]`, x + 18, ry, { size: 13, weight: 700, fill: owned ? PALETTE.hull : afford ? PALETTE.accent : PALETTE.hudDim, font: MONO });
    label(ctx, u.name, x + 56, ry, { size: 14, weight: 700, fill: owned ? PALETTE.hull : PALETTE.hudInk });
    label(ctx, u.detail, x + 200, ry, { size: 12, fill: PALETTE.hudDim });
    label(ctx, owned ? 'FITTED' : `${u.cost} data`, x + w - 18, ry, { size: 12, weight: 700, fill: owned ? PALETTE.hull : afford ? PALETTE.data : PALETTE.danger, align: 'right', font: MONO });
  });
  label(ctx, 'W to launch', x + w / 2, y + h - 10, { size: 11, fill: PALETTE.hudDim, align: 'center' });
}

export function drawHints(ctx, camera) {
  const hints = 'W thrust  \u00b7  A/D turn  \u00b7  S brake  \u00b7  SPACE / right-click scan  \u00b7  click marker: plot  \u00b7  M chart  \u00b7  wheel zoom';
  label(ctx, hints, 18, camera.h - 14, { size: 11, fill: 'rgba(111,138,166,0.85)' });
}

export function drawGains(ctx, x, y, gains) {
  let cx = x;
  for (const g of gains) cx += chip(ctx, g.label, cx, y, color(g.color)) + 6;
}
