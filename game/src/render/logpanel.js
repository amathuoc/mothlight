// The survey log: the right-hand column listing what was found, newest first, each entry with
// its time, title, a line of field notes and the gains it brought.
import { PALETTE } from '../config.js';
import { FONT, label, panel, wrap } from './ui.js';
import { drawGains } from './hud.js';

const KIND_MARK = { world: '\u25cf', derelict: '\u25a0', comet: '\u2737', anomaly: '\u25c6', station: '\u2302' };
const KIND_COLOR = { world: '#9fe3ff', derelict: '#c7ccd6', comet: '#bfe9ff', anomaly: PALETTE.shard, station: PALETTE.station };

export function drawLog(ctx, state, camera, opts = {}) {
  const w = opts.width ?? 330;
  const x = camera.w - w - 18;
  const y = 18;
  const maxH = opts.height ?? camera.h - 324;
  panel(ctx, x, y, w, maxH);
  label(ctx, 'SURVEY LOG', x + 16, y + 24, { size: 13, weight: 700, fill: PALETTE.hudInk });
  label(ctx, `${state.discoveries} discoveries`, x + w - 16, y + 24, { size: 11, fill: PALETTE.hudDim, align: 'right' });
  ctx.fillStyle = 'rgba(143,184,255,0.25)';
  ctx.fillRect(x + 16, y + 33, w - 32, 1);
  let cy = y + 54;
  for (const entry of state.log) {
    ctx.font = `400 12px ${FONT}`;
    const lines = wrap(ctx, entry.detail, w - 58);
    const need = 22 + lines.length * 15 + (entry.gains.length ? 22 : 4);
    if (cy + need > y + maxH - 6) break;
    const kc = KIND_COLOR[entry.kind] ?? PALETTE.hudInk;
    label(ctx, KIND_MARK[entry.kind] ?? '\u2022', x + 18, cy, { size: 13, fill: kc });
    ctx.font = `700 13px ${FONT}`;
    const title = wrap(ctx, entry.title, w - 110)[0];
    label(ctx, title, x + 36, cy, { size: 13, weight: 700, fill: PALETTE.hudInk });
    label(ctx, stamp(entry.t), x + w - 16, cy, { size: 10, fill: PALETTE.hudDim, align: 'right' });
    cy += 17;
    for (const line of lines) {
      label(ctx, line, x + 36, cy, { size: 12, weight: 400, fill: '#9fb2c8' });
      cy += 15;
    }
    if (entry.gains.length) {
      drawGains(ctx, x + 36, cy + 4, entry.gains);
      cy += 22;
    }
    cy += 10;
  }
}

function stamp(t) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
