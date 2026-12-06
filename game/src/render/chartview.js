// The sector chart: fog the sensors have lifted, star systems, the station, every pinged site
// and the Moth's track. Drawn small as the minimap and full-screen on M; markers are clickable
// to plot a course (chartHits keeps where each was drawn).
import { PALETTE, SECTOR, SHARDS_NEEDED } from '../config.js';
import { bodyPosition } from '../sector.js';
import { chartedShare } from '../chart.js';
import { label, panel } from './ui.js';

let fogCanvas = null;
export const chartHits = [];

function fogImage(chart) {
  if (!fogCanvas) {
    fogCanvas = document.createElement('canvas');
    fogCanvas.width = chart.cells;
    fogCanvas.height = chart.cells;
  }
  const ctx = fogCanvas.getContext('2d');
  const img = ctx.createImageData(chart.cells, chart.cells);
  for (let i = 0; i < chart.seen.length; i += 1) {
    img.data[i * 4] = 30;
    img.data[i * 4 + 1] = 52;
    img.data[i * 4 + 2] = 86;
    img.data[i * 4 + 3] = chart.seen[i] ? 150 : 0;
  }
  ctx.putImageData(img, 0, 0);
  return fogCanvas;
}

const SITE_COLOR = { world: '#9fe3ff', derelict: '#c7ccd6', comet: '#bfe9ff', anomaly: PALETTE.shard };

export function drawChart(ctx, state, x, y, size, opts = {}) {
  const { sector, ship } = state;
  const k = size / SECTOR.size;
  const full = opts.full ?? false;
  if (full) chartHits.length = 0;
  panel(ctx, x - 10, y - 30, size + 20, size + (full ? 58 : 40));
  label(ctx, full ? 'SECTOR CHART  \u00b7  THE CORVID EXPANSE' : 'CHART', x, y - 12, { size: full ? 14 : 12, weight: 700, fill: PALETTE.hudInk });
  label(ctx, `${Math.round(chartedShare(state.chart) * 100)}% charted`, x + size, y - 12, { size: 11, fill: PALETTE.hudDim, align: 'right' });
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, size, size);
  ctx.clip();
  ctx.fillStyle = 'rgba(2,4,10,0.9)';
  ctx.fillRect(x, y, size, size);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(fogImage(state.chart), x, y, size, size);
  for (const star of sector.stars) {
    const g = ctx.createRadialGradient(x + star.x * k, y + star.y * k, 0, x + star.x * k, y + star.y * k, full ? 14 : 7);
    g.addColorStop(0, star.core);
    g.addColorStop(0.4, star.glow);
    g.addColorStop(1, `${star.glow}00`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x + star.x * k, y + star.y * k, full ? 14 : 7, 0, Math.PI * 2);
    ctx.fill();
    if (full) label(ctx, star.name, x + star.x * k + 12, y + star.y * k - 10, { size: 11, fill: '#ffe2b0' });
  }
  for (const site of sector.sites) {
    if (!site.pinged) continue;
    const p = bodyPosition(site, state.time);
    const sx = x + p.x * k;
    const sy = y + p.y * k;
    const r = full ? 5 : 2.6;
    ctx.fillStyle = site.scanned ? 'rgba(127,224,178,0.9)' : SITE_COLOR[site.kind];
    ctx.beginPath();
    if (site.kind === 'anomaly') {
      ctx.moveTo(sx, sy - r * 1.5);
      ctx.lineTo(sx + r * 1.2, sy);
      ctx.lineTo(sx, sy + r * 1.5);
      ctx.lineTo(sx - r * 1.2, sy);
    } else {
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
    }
    ctx.fill();
    if (state.nav === site.id) {
      ctx.strokeStyle = PALETTE.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, r + 5, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (full) {
      chartHits.push({ id: site.id, x: sx, y: sy });
      if (!site.scanned) label(ctx, site.kind === 'anomaly' ? 'anomaly' : site.kind === 'derelict' ? 'contact' : site.name, sx + 9, sy + 4, { size: 10, fill: SITE_COLOR[site.kind] });
    }
  }
  const st = sector.station;
  ctx.strokeStyle = PALETTE.station;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + st.x * k - 4, y + st.y * k - 4, 8, 8);
  if (full) label(ctx, 'Tern Station', x + st.x * k + 9, y + st.y * k + 14, { size: 11, fill: PALETTE.station });
  // The Moth.
  ctx.save();
  ctx.translate(x + ship.x * k, y + ship.y * k);
  ctx.rotate(ship.angle);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(full ? 9 : 6, 0);
  ctx.lineTo(full ? -6 : -4, full ? 5 : 3.5);
  ctx.lineTo(full ? -6 : -4, full ? -5 : -3.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();
  if (full) {
    label(ctx, `Click a marker to plot a course.  Shards ${ship.shards}/${SHARDS_NEEDED}.  M to close.`, x, y + size + 20, { size: 12, fill: PALETTE.hudDim });
  }
}
