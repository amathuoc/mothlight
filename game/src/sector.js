// Builds the Corvid Expanse from a seed: Tern Station, a scatter of star systems with orbiting
// worlds and rock belts, and the sites worth flying to (worlds, wrecks, comets and the anomalies
// that hold the song shards). Positions of moving bodies come from bodyPosition(), a pure function
// of time, so physics, rendering and the autopilot always agree where everything is.
import { SECTOR } from './config.js';
import { anomalyName, cometName, derelictName, starName, worldKind, worldName } from './names.js';
import { rollOutcomes } from './discoveries.js';

const STAR_COLORS = [
  { core: '#fff4d6', glow: '#ffb347' },
  { core: '#ffffff', glow: '#7fb8ff' },
  { core: '#ffe0e0', glow: '#ff6a4d' },
  { core: '#f6fff0', glow: '#b6ff8a' },
  { core: '#fff0ff', glow: '#d58cff' },
];

/** Where a body (star, world, comet, rock, site) is at sim time t. */
export function bodyPosition(body, t) {
  if (body.orbit) {
    const o = body.orbit;
    const a = o.phase + o.speed * t;
    return { x: o.cx + Math.cos(a) * o.radius, y: o.cy + Math.sin(a) * o.radius };
  }
  if (body.drift) return { x: body.x + body.drift.vx * t, y: body.y + body.drift.vy * t };
  return { x: body.x, y: body.y };
}

function farFrom(points, x, y, gap) {
  return points.every((p) => Math.hypot(p.x - x, p.y - y) >= gap);
}

function placeStars(rng, station) {
  const stars = [];
  const used = new Set();
  for (let tries = 0; stars.length < SECTOR.systems && tries < 4000; tries += 1) {
    const x = rng.range(900, SECTOR.size - 900);
    const y = rng.range(900, SECTOR.size - 900);
    if (Math.hypot(x - station.x, y - station.y) < 1500) continue;
    if (!farFrom(stars, x, y, SECTOR.minSystemGap)) continue;
    let name = starName(rng);
    while (used.has(name)) name = starName(rng);
    used.add(name);
    stars.push({ id: `star-${stars.length}`, kind: 'star', name, x, y, radius: rng.range(70, 125), ...rng.pick(STAR_COLORS) });
  }
  return stars;
}

function placeWorlds(rng, stars) {
  const worlds = [];
  for (const star of stars) {
    const count = rng.int(1, 3);
    let orbitRadius = star.radius + rng.range(330, 420);
    for (let i = 0; i < count; i += 1) {
      const biome = worldKind(rng);
      worlds.push({
        id: `world-${worlds.length}`,
        kind: 'world',
        name: worldName(star.name, i),
        biome,
        radius: rng.range(26, 58),
        star: star.id,
        ring: biome.id === 'glass' || rng.chance(0.2),
        orbit: { cx: star.x, cy: star.y, radius: orbitRadius, phase: rng.range(0, Math.PI * 2), speed: rng.range(0.006, 0.016) * (rng.chance(0.5) ? 1 : -1) },
      });
      orbitRadius += rng.range(260, 360);
    }
  }
  return worlds;
}

function placeBelts(rng, stars) {
  const rocks = [];
  for (const star of stars) {
    if (!rng.chance(0.55)) continue;
    const radius = star.radius + rng.range(1250, 1450);
    const count = rng.int(46, 64);
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + rng.range(-0.05, 0.05);
      const r = radius + rng.range(-80, 80);
      rocks.push({
        id: `rock-${rocks.length}`,
        kind: 'rock',
        x: star.x + Math.cos(a) * r,
        y: star.y + Math.sin(a) * r,
        radius: rng.range(9, 24),
        spin: rng.range(-1.5, 1.5),
        shape: Array.from({ length: 7 }, () => rng.range(0.72, 1.12)),
      });
    }
  }
  return rocks;
}

/** An open spot away from hot stars, other sites and the station; `near` keeps it close to a point. */
function openSpot(rng, avoid, station, minFromStation, near) {
  for (let tries = 0; tries < 900; tries += 1) {
    const x = near ? near.x + rng.range(-near.spread, near.spread) : rng.range(500, SECTOR.size - 500);
    const y = near ? near.y + rng.range(-near.spread, near.spread) : rng.range(500, SECTOR.size - 500);
    if (x < 350 || y < 350 || x > SECTOR.size - 350 || y > SECTOR.size - 350) continue;
    if (Math.hypot(x - station.x, y - station.y) < minFromStation) continue;
    if (avoid.every((p) => Math.hypot(p.x - x, p.y - y) > (p.keep ?? 420))) return { x, y };
  }
  return { x: rng.range(500, SECTOR.size - 500), y: rng.range(500, SECTOR.size - 500) };
}

function placeSites(rng, stars, station) {
  const avoid = [...stars.map((s) => ({ x: s.x, y: s.y, keep: s.radius + 300 })), { x: station.x, y: station.y, keep: 500 }];
  const used = new Set();
  const sites = [];
  const add = (site) => {
    sites.push(site);
    avoid.push({ x: site.x, y: site.y });
  };
  for (let i = 0; i < 4; i += 1) {
    const p = openSpot(rng, avoid, station, 1100);
    add({ id: `wreck-${i}`, kind: 'derelict', name: derelictName(rng, used), x: p.x, y: p.y, radius: 22, spin: rng.range(-0.3, 0.3) });
  }
  for (let i = 0; i < 3; i += 1) {
    const p = openSpot(rng, avoid, station, 900);
    const heading = rng.range(0, Math.PI * 2);
    add({ id: `comet-${i}`, kind: 'comet', name: cometName(rng, used), x: p.x, y: p.y, radius: 16, drift: { vx: Math.cos(heading) * 2.2, vy: Math.sin(heading) * 2.2 } });
  }
  // Two anomalies sit close in to a star (a hot, fuel-hungry approach), the rest far out in the dark.
  const hotStars = rng.shuffle([...stars]).slice(0, 2);
  for (let i = 0; i < 5; i += 1) {
    const star = hotStars[i];
    let p;
    if (star) {
      const a = rng.range(0, Math.PI * 2);
      const r = star.radius + rng.range(250, 300);
      p = { x: star.x + Math.cos(a) * r, y: star.y + Math.sin(a) * r };
    } else {
      p = openSpot(rng, avoid, station, 3000);
    }
    add({ id: `anomaly-${i}`, kind: 'anomaly', name: anomalyName(rng, used), x: p.x, y: p.y, radius: 26, nearStar: star ? star.id : null });
  }
  return sites;
}

/**
 * The whole sector for a seed. Everything the player can reach is in `sites` (worlds included),
 * each with its outcome decided now, so a seed is one fixed expanse to learn.
 */
export function generateSector(rng) {
  const station = {
    id: 'station',
    kind: 'station',
    name: 'Tern Station',
    x: SECTOR.size * 0.5 + rng.range(-500, 500),
    y: SECTOR.size * 0.5 + rng.range(-500, 500),
    radius: 46,
  };
  const stars = placeStars(rng, station);
  const worlds = placeWorlds(rng, stars);
  const rocks = placeBelts(rng, stars);
  const sites = [...worlds, ...placeSites(rng, stars, station)];
  for (const site of sites) {
    site.pinged = false; // seen on the chart (as a marker)
    site.scanned = false; // resolved by a full scan
    site.progress = 0;
  }
  rollOutcomes(rng, sites, stars, station);
  return { station, stars, worlds, rocks, sites };
}

export function findSite(sector, id) {
  return sector.sites.find((s) => s.id === id) ?? null;
}
