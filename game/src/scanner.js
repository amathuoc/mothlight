// The survey scanner: hold scan near a site, slow and steady, and the ring fills until the
// site resolves into a discovery. Too fast, too far or out of fuel-free drift and the lock slips.
import { SCAN } from './config.js';
import { bodyPosition } from './sector.js';
import { scanRange, scanTime } from './ship.js';
import { applyDiscovery } from './discoveries.js';

/** The unscanned site nearest the ship within scan range, or null. */
export function scanTarget(state) {
  const ship = state.ship;
  const range = scanRange(ship);
  let best = null;
  let bestD = Infinity;
  for (const site of state.sector.sites) {
    if (site.scanned) continue;
    const p = bodyPosition(site, state.time);
    const d = Math.hypot(p.x - ship.x, p.y - ship.y) - site.radius;
    if (d < range && d < bestD) {
      best = site;
      bestD = d;
    }
  }
  return best;
}

/** One step of scanning. Returns the log entry when a site resolves this step. */
export function stepScanner(state, holding, dt) {
  const scan = state.scan;
  const target = scanTarget(state);
  scan.target = target ? target.id : null;
  scan.active = false;
  scan.blocked = null;
  if (!holding || !target) {
    scan.pulse = Math.max(0, scan.pulse - dt * 2);
    return null;
  }
  const ship = state.ship;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SCAN.maxScanSpeed && !ship.docked) {
    scan.blocked = 'too fast to lock';
    return null;
  }
  target.pinged = true;
  scan.active = true;
  scan.pulse = Math.min(1, scan.pulse + dt * 3);
  target.progress = Math.min(1, target.progress + dt / scanTime(ship));
  if (target.progress < 1) return null;
  target.scanned = true;
  return applyDiscovery(state, target);
}
