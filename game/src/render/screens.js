// Full-screen moments: the title card, the homecoming when the Choir sings, and the loss card.
// Each sits over the live scene, so the sector is always visible behind it.
import { PALETTE, SHARDS_NEEDED } from '../config.js';
import { chartedShare } from '../chart.js';
import { drawMoth } from './moth.js';
import { drawShardGem } from './hud.js';
import { FONT, label, panel } from './ui.js';

function veil(ctx, camera, alpha) {
  const g = ctx.createRadialGradient(camera.w / 2, camera.h / 2, 100, camera.w / 2, camera.h / 2, camera.w * 0.7);
  g.addColorStop(0, `rgba(4,6,13,${alpha * 0.55})`);
  g.addColorStop(1, `rgba(4,6,13,${alpha})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, camera.w, camera.h);
}

export function drawTitle(ctx, state, camera, time) {
  veil(ctx, camera, 0.6);
  const cx = camera.w / 2;
  const cy = camera.h / 2 - 40;
  drawMoth(ctx, cx, cy - 120, -Math.PI / 2 + Math.sin(time * 0.8) * 0.08, 3.2, { thrusting: true, flicker: Math.abs(Math.sin(time * 23)) });
  ctx.save();
  ctx.shadowColor = PALETTE.accent;
  ctx.shadowBlur = 24;
  label(ctx, 'MOTHLIGHT', cx, cy + 10, { size: 76, weight: 800, fill: '#ffe9c7', align: 'center' });
  ctx.restore();
  label(ctx, 'a survey of the Corvid Expanse', cx, cy + 44, { size: 18, weight: 400, fill: PALETTE.hudInk, align: 'center' });
  const lines = [
    `The Choir, a song the old couriers steered by, broke into shards. Find ${SHARDS_NEEDED} in the anomalies`,
    'and carry them home to Tern Station. Every burn costs fuel; the dark does not refill it.',
  ];
  lines.forEach((l, i) => label(ctx, l, cx, cy + 90 + i * 22, { size: 14, weight: 400, fill: '#9fb2c8', align: 'center' }));
  const pulse = 0.6 + 0.4 * Math.sin(time * 3);
  ctx.globalAlpha = pulse;
  label(ctx, 'PRESS ENTER OR CLICK TO LAUNCH', cx, cy + 160, { size: 16, weight: 700, fill: PALETTE.accent, align: 'center' });
  ctx.globalAlpha = 1;
  label(ctx, `sector seed ${state.seed}  \u00b7  N mutes sound`, cx, cy + 188, { size: 11, fill: PALETTE.hudDim, align: 'center' });
}

function summary(state) {
  const s = state.ship;
  return [
    ['Survey time', `${Math.floor(state.time / 60)}m ${Math.floor(state.time % 60)}s`],
    ['Discoveries', `${state.discoveries}`],
    ['Sector charted', `${Math.round(chartedShare(state.chart) * 100)}%`],
    ['Distance flown', `${(s.distance / 1000).toFixed(1)}k`],
    ['Data banked', `${s.data}`],
  ];
}

function endCard(ctx, state, camera, title, subtitle, accent) {
  veil(ctx, camera, 0.35);
  // A low, wide card so the scene above it (the station, or the wreck) stays in view.
  const w = 640;
  const h = 236;
  const x = camera.w / 2 - w / 2;
  const y = camera.h - h - 44;
  panel(ctx, x, y, w, h, accent);
  ctx.save();
  ctx.shadowColor = accent;
  ctx.shadowBlur = 20;
  label(ctx, title, camera.w / 2, y + 54, { size: 42, weight: 800, fill: accent, align: 'center' });
  ctx.restore();
  label(ctx, subtitle, camera.w / 2, y + 84, { size: 16, weight: 400, fill: PALETTE.hudInk, align: 'center' });
  for (let i = 0; i < SHARDS_NEEDED; i += 1) drawShardGem(ctx, camera.w / 2 - 30 + i * 30, y + 114, i < state.ship.shards);
  summary(state).forEach(([k, v], i) => {
    const col = i < 3 ? 0 : 1;
    const row = i < 3 ? i : i - 3;
    const cx = x + 60 + col * 290;
    label(ctx, k, cx, y + 152 + row * 22, { size: 13, weight: 400, fill: PALETTE.hudDim });
    label(ctx, v, cx + 230, y + 152 + row * 22, { size: 14, weight: 700, fill: PALETTE.hudInk, align: 'right', font: FONT });
  });
  label(ctx, 'R to fly a new survey', camera.w / 2, y + h - 12, { size: 13, weight: 700, fill: PALETTE.accent, align: 'center' });
}

export function drawWon(ctx, state, camera) {
  endCard(ctx, state, camera, 'THE CHOIR SINGS', 'All shards home. Tern Station hears the old song again.', PALETTE.shard);
}

export function drawLost(ctx, state, camera) {
  endCard(ctx, state, camera, 'SIGNAL LOST', state.ending?.reason ?? 'The Moth went dark.', PALETTE.danger);
}
