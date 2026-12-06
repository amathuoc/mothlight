// The survey skiff Moth: its tanks, hull, hold and fitted upgrades. Flight itself (thrust, drift
// and gravity) is in physics.js; this file only knows what the ship is and what it carries.
import { SCAN, SHIP, UPGRADES } from './config.js';

export function createShip(station) {
  return {
    x: station.x + 90,
    y: station.y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: SHIP.baseFuel,
    maxFuel: SHIP.baseFuel,
    hull: SHIP.baseHull,
    maxHull: SHIP.baseHull,
    data: 0,
    shards: 0,
    upgrades: new Set(),
    thrusting: false,
    braking: false,
    heat: 0,
    stranded: 0,
    docked: true,
    distance: 0,
  };
}

export function scanRange(ship) {
  return ship.upgrades.has('scanner') ? SCAN.baseRange * 1.6 : SCAN.baseRange;
}

export function scanTime(ship) {
  return ship.upgrades.has('scanner') ? SCAN.baseTime * 0.65 : SCAN.baseTime;
}

/** Heat taken per second in a corona is cut by ceramic plating. */
export function heatResistance(ship) {
  return ship.upgrades.has('plating') ? 0.45 : 1;
}

export function speedOf(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

/** Buy an upgrade with survey data while docked. Returns the upgrade bought, or null. */
export function buyUpgrade(ship, id) {
  const upgrade = UPGRADES.find((u) => u.id === id);
  if (!upgrade || ship.upgrades.has(id) || ship.data < upgrade.cost || !ship.docked) return null;
  ship.data -= upgrade.cost;
  ship.upgrades.add(id);
  if (id === 'tank') {
    ship.maxFuel += 35;
    ship.fuel = ship.maxFuel;
  }
  if (id === 'plating') {
    ship.maxHull += 40;
    ship.hull = ship.maxHull;
  }
  return upgrade;
}

/** Docking at Tern Station tops up fuel and patches the hull. */
export function resupply(ship) {
  ship.fuel = ship.maxFuel;
  ship.hull = ship.maxHull;
  ship.stranded = 0;
}
