// Shared drawing helpers for the interface: framed panels, gauge bars, wrapped text and chips.
import { PALETTE } from '../config.js';

export const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';
export const MONO = '"Consolas", "DejaVu Sans Mono", monospace';

export function color(name) {
  return PALETTE[name] ?? name;
}

/** A dark glass panel with a cut corner and a thin bright edge, the survey console look. */
export function panel(ctx, x, y, w, h, accent = 'rgba(143,184,255,0.55)') {
  const cut = 12;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + cut);
  ctx.closePath();
  ctx.fillStyle = 'rgba(6,12,26,0.78)';
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

export function label(ctx, text, x, y, opts = {}) {
  const { size = 12, weight = 600, fill = PALETTE.hudDim, align = 'left', font = FONT } = opts;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

/** A gauge bar; `mark` (0..1) draws a notch, used for the fuel needed to get home. */
export function gauge(ctx, x, y, w, h, value, fill, mark = null) {
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, value)), h);
  ctx.fillStyle = 'rgba(4,6,13,0.6)';
  for (let i = 1; i < 10; i += 1) ctx.fillRect(x + (w * i) / 10, y, 1, h);
  if (mark !== null) {
    const mx = x + w * Math.min(1, mark);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(mx - 1, y - 4, 2, h + 8);
  }
}

/** Wrap text into lines no wider than `width` in the current font. */
export function wrap(ctx, text, width) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > width && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** A small rounded tag such as "+20 fuel"; returns its width. */
export function chip(ctx, text, x, y, fill) {
  ctx.font = `700 11px ${FONT}`;
  const w = ctx.measureText(text).width + 12;
  ctx.fillStyle = `${fill}26`;
  ctx.strokeStyle = `${fill}aa`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y - 12, w, 17, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = fill;
  ctx.textAlign = 'left';
  ctx.fillText(text, x + 6, y);
  return w;
}
