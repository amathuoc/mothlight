// The survey chart: a fog-of-war grid the Moth's sensors lift as it flies, and the pinging of
// sites that come within sensor range. Stars burn bright enough to be charted from anywhere.
import { SECTOR, SHIP } from './config.js';
import { bodyPosition } from './sector.js';

export function createChart() {
  const cells = Math.ceil(SECTOR.size / SECTOR.chartCell);
  return { cells, seen: new Uint8Array(cells * cells), seenCount: 0 };
}

/** Lift the fog around the ship and ping every site within sensor range. Returns newly pinged sites. */
export function sweepSensors(state) {
  const { chart, ship, sector } = state;
  const r = SHIP.sensorRadius;
  const c = SECTOR.chartCell;
  const x0 = Math.max(0, Math.floor((ship.x - r) / c));
  const x1 = Math.min(chart.cells - 1, Math.floor((ship.x + r) / c));
  const y0 = Math.max(0, Math.floor((ship.y - r) / c));
  const y1 = Math.min(chart.cells - 1, Math.floor((ship.y + r) / c));
  for (let gy = y0; gy <= y1; gy += 1) {
    for (let gx = x0; gx <= x1; gx += 1) {
      const i = gy * chart.cells + gx;
      if (chart.seen[i]) continue;
      const cx = (gx + 0.5) * c;
      const cy = (gy + 0.5) * c;
      if (Math.hypot(cx - ship.x, cy - ship.y) <= r) {
        chart.seen[i] = 1;
        chart.seenCount += 1;
      }
    }
  }
  const pinged = [];
  for (const site of sector.sites) {
    if (site.pinged) continue;
    const p = bodyPosition(site, state.time);
    if (Math.hypot(p.x - ship.x, p.y - ship.y) <= r) {
      site.pinged = true;
      pinged.push(site);
    }
  }
  return pinged;
}

/** Share of the sector charted, 0..1. */
export function chartedShare(chart) {
  return chart.seenCount / (chart.cells * chart.cells);
}

export function isSeen(chart, x, y) {
  const gx = Math.floor(x / SECTOR.chartCell);
  const gy = Math.floor(y / SECTOR.chartCell);
  if (gx < 0 || gy < 0 || gx >= chart.cells || gy >= chart.cells) return false;
  return chart.seen[gy * chart.cells + gx] === 1;
}
