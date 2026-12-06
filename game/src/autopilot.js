// A simple pilot that flies the Moth by the same controls a player has. It drives the title
// screen's attract mode and plays the real rules forward for the screenshot scenes: pick a site,
// burn toward it, flip and brake, scan, and turn for home when the tanks say so.
import { SCAN, SHIP } from './config.js';
import { bodyPosition } from './sector.js';
import { scanRange } from './ship.js';

const CRUISE = 330;

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/** Rough fuel to fly home from here, with a margin. */
export function fuelToReturn(state) {
  const { ship, sector } = state;
  const d = Math.hypot(ship.x - sector.station.x, ship.y - sector.station.y);
  return 10 + d / 170;
}

/** The next site the pilot heads for: anomalies favoured when it needs shards, nearest otherwise. */
function chooseGoal(state, opts) {
  const { ship, sector } = state;
  if (ship.shards >= opts.shardsToCarry || ship.fuel < fuelToReturn(state) || ship.hull < 30) return sector.station;
  let best = null;
  let bestScore = Infinity;
  for (const site of sector.sites) {
    if (site.scanned || (!site.pinged && !opts.omniscient)) continue;
    const p = bodyPosition(site, state.time);
    let score = Math.hypot(p.x - ship.x, p.y - ship.y);
    if (site.kind === 'anomaly') score *= opts.anomalyBias;
    if (site.kind === 'comet' && ship.fuel < ship.maxFuel * 0.5) score *= 0.5;
    if (score < bestScore) {
      bestScore = score;
      best = site;
    }
  }
  return best ?? sector.station;
}

/** The velocity the pilot wants: toward the goal, slowing on arrival, pushed clear of hot stars. */
function desiredVelocity(state, gx, gy, arriveDist) {
  const { ship, sector } = state;
  const dx = gx - ship.x;
  const dy = gy - ship.y;
  const dist = Math.hypot(dx, dy);
  const room = Math.max(0, dist - arriveDist);
  const speed = Math.min(CRUISE, Math.sqrt(2 * SHIP.retro * 0.8 * room));
  let vx = dist > 0 ? (dx / dist) * speed : 0;
  let vy = dist > 0 ? (dy / dist) * speed : 0;
  for (const star of sector.stars) {
    const sx = ship.x - star.x;
    const sy = ship.y - star.y;
    const d = Math.hypot(sx, sy);
    const keep = star.radius + 330;
    if (d < keep + 260) {
      const push = ((keep + 260 - d) / 260) * 260;
      vx += (sx / d) * push;
      vy += (sy / d) * push;
    }
  }
  return { vx, vy, dist };
}

/** Returns { goal, controls(state) }: one step of piloting each call. */
export function createAutopilot(options = {}) {
  const opts = { omniscient: false, anomalyBias: 0.6, shardsToCarry: 3, ...options };
  let goal = null;
  return {
    get goal() {
      return goal;
    },
    controls(state) {
      const { ship } = state;
      if (!goal || goal.scanned || (goal.kind === 'station' && ship.docked) || state.time % 2 < 1 / 60) goal = chooseGoal(state, opts);
      const controls = { turn: 0, thrust: false, brake: false, scan: false, buy: null };
      if (ship.docked) {
        for (const id of opts.buyOrder ?? []) if (!ship.upgrades.has(id)) controls.buy = id;
        if (goal.kind === 'station') return controls;
      }
      const p = goal.kind === 'station' ? goal : bodyPosition(goal, state.time);
      const arrive = goal.kind === 'station' ? 40 : goal.radius + scanRange(ship) * 0.45;
      const want = desiredVelocity(state, p.x, p.y, arrive);
      const s = steer(ship, want.vx, want.vy);
      controls.turn = s.turn;
      controls.thrust = s.thrust && ship.fuel > 0;
      const speed = Math.hypot(ship.vx, ship.vy);
      const along = (ship.vx * want.vx + ship.vy * want.vy) / Math.max(1, Math.hypot(want.vx, want.vy));
      if (speed > Math.hypot(want.vx, want.vy) + 40 || along < -20) controls.brake = true;
      if (goal.kind !== 'station' && want.dist < goal.radius + scanRange(ship) * 0.9) {
        controls.scan = true;
        if (speed > SCAN.maxScanSpeed * 0.6) controls.brake = true;
      }
      if (controls.brake) controls.thrust = false;
      return controls;
    },
  };
}

/** Steer toward a desired velocity: returns turn and thrust. */
function steer(ship, wantVx, wantVy) {
  const ex = wantVx - ship.vx;
  const ey = wantVy - ship.vy;
  if (Math.hypot(ex, ey) < 22) return { turn: 0, thrust: false };
  const heading = Math.atan2(ey, ex);
  const diff = wrapAngle(heading - ship.angle);
  return { turn: Math.max(-1, Math.min(1, diff * 3)), thrust: Math.abs(diff) < 0.4 };
}
