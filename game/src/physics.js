// Newtonian flight for the Moth: thrust, retro-braking, the pull of every star and world, heat in
// the coronas and hard knocks off rocks. predictDrift() runs the same rules ahead with the engine
// cold, which is the dotted course line the player steers by.
import { GRAVITY, HAZARD, SECTOR, SHIP } from './config.js';
import { bodyPosition } from './sector.js';
import { heatResistance } from './ship.js';

/** Gravitational acceleration at (x, y) at time t from stars and worlds. */
export function gravityAt(sector, x, y, t) {
  let ax = 0;
  let ay = 0;
  const soft2 = GRAVITY.softening * GRAVITY.softening;
  const pull = (bx, by, mu) => {
    const dx = bx - x;
    const dy = by - y;
    const d2 = dx * dx + dy * dy + soft2;
    const inv = mu / (d2 * Math.sqrt(d2));
    ax += dx * inv;
    ay += dy * inv;
  };
  for (const star of sector.stars) pull(star.x, star.y, GRAVITY.star * (star.radius / 100));
  for (const world of sector.worlds) {
    const p = bodyPosition(world, t);
    pull(p.x, p.y, GRAVITY.planet * (world.radius / 40));
  }
  return { ax, ay };
}

/** Advance the ship one step under the pilot's controls. Returns the events that happened. */
export function stepShip(state, controls, dt) {
  const ship = state.ship;
  const events = [];
  ship.angle += controls.turn * SHIP.turnRate * dt;
  ship.thrusting = false;
  ship.braking = false;
  if (ship.docked) {
    if (!controls.thrust) return events;
    ship.docked = false;
    events.push({ type: 'undock' });
  }
  const g = gravityAt(state.sector, ship.x, ship.y, state.time);
  let ax = g.ax;
  let ay = g.ay;
  if (controls.thrust && ship.fuel > 0) {
    ax += Math.cos(ship.angle) * SHIP.thrust;
    ay += Math.sin(ship.angle) * SHIP.thrust;
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelPerSecond * dt);
    ship.thrusting = true;
  }
  const speed = Math.hypot(ship.vx, ship.vy);
  if (controls.brake && ship.fuel > 0 && speed > 1) {
    const k = Math.min(SHIP.retro, speed / dt);
    ax -= (ship.vx / speed) * k;
    ay -= (ship.vy / speed) * k;
    ship.fuel = Math.max(0, ship.fuel - SHIP.retroFuelPerSecond * dt);
    ship.braking = true;
  }
  ship.vx += ax * dt;
  ship.vy += ay * dt;
  const v = Math.hypot(ship.vx, ship.vy);
  if (v > SHIP.maxSpeed) {
    ship.vx *= SHIP.maxSpeed / v;
    ship.vy *= SHIP.maxSpeed / v;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.distance += Math.hypot(ship.vx, ship.vy) * dt;
  keepInSector(ship, events);
  applyHazards(state, dt, events);
  return events;
}

/** The sector's edge is a soft wall of static: the ship is turned back and loses a little hull. */
function keepInSector(ship, events) {
  const edge = SECTOR.size;
  let hit = false;
  if (ship.x < 0) { ship.x = 0; ship.vx = Math.abs(ship.vx) * 0.4; hit = true; }
  if (ship.y < 0) { ship.y = 0; ship.vy = Math.abs(ship.vy) * 0.4; hit = true; }
  if (ship.x > edge) { ship.x = edge; ship.vx = -Math.abs(ship.vx) * 0.4; hit = true; }
  if (ship.y > edge) { ship.y = edge; ship.vy = -Math.abs(ship.vy) * 0.4; hit = true; }
  if (hit) {
    ship.hull = Math.max(0, ship.hull - 4);
    events.push({ type: 'edge' });
  }
}

/** Corona heat, collisions with worlds and rocks, and falling into a star. */
function applyHazards(state, dt, events) {
  const ship = state.ship;
  const { sector } = state;
  ship.heat = 0;
  for (const star of sector.stars) {
    const d = Math.hypot(ship.x - star.x, ship.y - star.y);
    if (d < star.radius + SHIP.radius) {
      ship.hull = 0;
      events.push({ type: 'sun', star });
      return;
    }
    const reach = star.radius + HAZARD.coronaMargin;
    if (d < reach) {
      const depth = 1 - (d - star.radius) / HAZARD.coronaMargin;
      ship.heat = Math.max(ship.heat, depth);
      ship.hull = Math.max(0, ship.hull - HAZARD.coronaDamage * (0.4 + depth * 1.6) * heatResistance(ship) * dt);
    }
  }
  for (const world of sector.worlds) {
    const p = bodyPosition(world, state.time);
    bounceOff(ship, p.x, p.y, world.radius, events, 'world');
  }
  for (const rock of sector.rocks) {
    if (Math.abs(ship.x - rock.x) > 60 || Math.abs(ship.y - rock.y) > 60) continue;
    bounceOff(ship, rock.x, rock.y, rock.radius, events, 'rock');
  }
}

function bounceOff(ship, bx, by, radius, events, what) {
  const dx = ship.x - bx;
  const dy = ship.y - by;
  const d = Math.hypot(dx, dy);
  const min = radius + SHIP.radius;
  if (d >= min || d === 0) return;
  const nx = dx / d;
  const ny = dy / d;
  const into = -(ship.vx * nx + ship.vy * ny);
  ship.x = bx + nx * min;
  ship.y = by + ny * min;
  if (into > 0) {
    ship.vx += nx * into * 1.6;
    ship.vy += ny * into * 1.6;
    if (into > HAZARD.safeImpactSpeed) {
      const damage = (into - HAZARD.safeImpactSpeed) * HAZARD.rockDamagePerSpeed;
      ship.hull = Math.max(0, ship.hull - damage);
      events.push({ type: 'impact', what, damage, x: ship.x - nx * SHIP.radius, y: ship.y - ny * SHIP.radius });
    }
  }
}

/**
 * The coasting course from now: the ship's path with the engine cold for `seconds`, sampled
 * every `every` seconds. It stops at a star, so the line shows where a drift would end.
 */
export function predictDrift(state, seconds = 9, every = 0.15) {
  const ship = state.ship;
  const points = [];
  let x = ship.x;
  let y = ship.y;
  let vx = ship.vx;
  let vy = ship.vy;
  const h = 1 / 30;
  let t = state.time;
  let nextSample = 0;
  for (let s = 0; s < seconds; s += h) {
    const g = gravityAt(state.sector, x, y, t);
    vx += g.ax * h;
    vy += g.ay * h;
    x += vx * h;
    y += vy * h;
    t += h;
    if (s >= nextSample) {
      points.push({ x, y });
      nextSample += every;
    }
    if (state.sector.stars.some((st) => Math.hypot(x - st.x, y - st.y) < st.radius)) {
      points.push({ x, y, end: 'sun' });
      break;
    }
  }
  return points;
}
