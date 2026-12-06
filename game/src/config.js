// Tunable numbers for Mothlight. Everything the simulation needs to agree on lives here, so the
// game, the screenshot scenes and the autopilot all play by exactly the same rules.

/** Fixed simulation step, in seconds. The sim never sees wall-clock time. */
export const STEP = 1 / 60;

/** The Corvid Expanse: a square sector, in world units. */
export const SECTOR = {
  size: 9000,
  systems: 7,
  minSystemGap: 1900,
  chartCell: 150,
};

export const SHIP = {
  turnRate: 3.4, // radians per second
  thrust: 210, // units per second squared
  retro: 120, // braking thrust, scaled against velocity
  maxSpeed: 620,
  fuelPerSecond: 3.2, // main engine burn
  retroFuelPerSecond: 1.6,
  baseFuel: 100,
  baseHull: 100,
  radius: 14,
  sensorRadius: 900, // fog lifts and sites are pinged within this range
};

export const SCAN = {
  baseRange: 260,
  baseTime: 2.2, // seconds of steady scanning to resolve a site
  maxScanSpeed: 140, // scanning needs a slow, steady ship
};

export const GRAVITY = {
  star: 5.2e6,
  planet: 7.5e5,
  softening: 140,
};

export const HAZARD = {
  coronaMargin: 230, // heat damage within star radius + margin
  coronaDamage: 14, // hull per second at the edge, more inside
  rockDamagePerSpeed: 0.09, // hull lost per unit of impact speed
  safeImpactSpeed: 70,
};

export const STATION = {
  dockRange: 170,
  dockSpeed: 90,
};

export const UPGRADES = [
  { id: 'tank', key: '1', name: 'Bladder tanks', detail: '+35 max fuel', cost: 40 },
  { id: 'scanner', key: '2', name: 'Long-ear array', detail: '+60% scan range, faster scans', cost: 35 },
  { id: 'plating', key: '3', name: 'Ceramic plating', detail: '+40 max hull, heat resistant', cost: 45 },
];

/** Song shards needed to sing the Choir awake: the win condition. */
export const SHARDS_NEEDED = 3;

/** Seconds a ship may drift with an empty tank before it is declared lost. */
export const STRANDED_SECONDS = 6;

export const PALETTE = {
  space: '#04060d',
  hudInk: '#cfe8ff',
  hudDim: '#6f8aa6',
  accent: '#ffb35c',
  fuel: '#ffcc66',
  hull: '#7fe0b2',
  data: '#8fb8ff',
  shard: '#f08cff',
  danger: '#ff5f6d',
  station: '#7ff7ff',
};
