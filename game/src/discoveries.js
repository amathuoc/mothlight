// What each site turns out to be. Outcomes are rolled once when the sector is made; a finished
// scan applies one to the ship and writes it into the survey log. Worlds can hear echoes that
// put an unseen site on the chart, wrecks trade fuel for risk, comets refill the tanks, and the
// anomalies hold the song shards (or point at the one that does).
import { SHARDS_NEEDED } from './config.js';

const WORLD_NOTES = {
  ember: ['Lava seas breathe in slow tides.', 'Basalt spires hum under the heat.', 'A crust of glassed ash, still warm.'],
  tide: ['One ocean, no shore, a moon-pulled swell.', 'Phosphor plankton map the currents.', 'Storm bands circle a drowned plateau.'],
  moss: ['Living carpet over old craters.', 'Spore clouds drift in visible rivers.', 'Lichen forests, blue at the poles.'],
  glass: ['Crystal haze rings a violet giant.', 'Lightning sings in the upper clouds.', 'Its rings ring: a struck-bell tone.'],
  dust: ['Wind-carved dunes the size of nations.', 'Buried grid lines: someone built here.', 'Dust devils taller than the sky.'],
  rime: ['Frozen methane plains, mirror-flat.', 'Geysers of nitrogen snow.', 'Ice canyons with a buried warmth.'],
};

function nearestUnknown(sites, from, kinds, taken) {
  let best = null;
  let bestD = Infinity;
  for (const s of sites) {
    if (!kinds.includes(s.kind) || taken.has(s.id)) continue;
    const d = Math.hypot((s.x ?? s.orbit.cx) - from.x, (s.y ?? s.orbit.cy) - from.y);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

/** Decide every site's outcome. At least SHARDS_NEEDED anomalies carry a shard; one is a decoy. */
export function rollOutcomes(rng, sites, stars, station) {
  const anomalies = sites.filter((s) => s.kind === 'anomaly');
  const shardCount = Math.min(anomalies.length, SHARDS_NEEDED + 1);
  rng.shuffle([...anomalies]).forEach((a, i) => {
    a.outcome = i < shardCount ? { shard: 1, data: 30 } : { shard: 0, data: 15 };
  });
  const echoed = new Set();
  for (const site of sites) {
    if (site.kind === 'world') {
      const star = stars.find((s) => s.id === site.star);
      const target = rng.chance(0.6) ? nearestUnknown(sites, star, ['anomaly', 'derelict', 'comet'], echoed) : null;
      if (target) echoed.add(target.id);
      site.outcome = { data: rng.int(10, 22), reveals: target ? [target.id] : [], note: rng.pick(WORLD_NOTES[site.biome.id]) };
    } else if (site.kind === 'derelict') {
      const leak = rng.chance(0.35);
      site.outcome = { fuel: leak ? 15 : rng.int(28, 42), data: rng.int(12, 24), hull: leak ? -18 : 0, leak };
    } else if (site.kind === 'comet') {
      site.outcome = { fuel: rng.int(40, 55), data: 6 };
    }
  }
  // A decoy anomaly points at a real shard the player has not found; every decoy echoes.
  for (const a of anomalies) {
    if (a.outcome.shard) continue;
    const real = anomalies.find((b) => b.outcome.shard && !echoed.has(b.id)) ?? anomalies.find((b) => b.outcome.shard);
    a.outcome.reveals = real ? [real.id] : [];
    if (real) echoed.add(real.id);
  }
  void station;
}

/** Apply a resolved site to the ship and return the log entry it writes. */
export function applyDiscovery(state, site) {
  const o = site.outcome;
  const ship = state.ship;
  const entry = { t: state.time, site: site.id, kind: site.kind, title: '', detail: '', gains: [] };
  if (o.data) {
    ship.data += o.data;
    entry.gains.push({ label: `+${o.data} data`, color: 'data' });
  }
  if (o.fuel) {
    const before = ship.fuel;
    ship.fuel = Math.min(ship.maxFuel, ship.fuel + o.fuel);
    entry.gains.push({ label: `+${Math.round(ship.fuel - before)} fuel`, color: 'fuel' });
  }
  if (o.hull) {
    ship.hull = Math.max(0, ship.hull + o.hull);
    entry.gains.push({ label: `${o.hull} hull`, color: 'danger' });
  }
  if (o.shard) {
    ship.shards += o.shard;
    entry.gains.push({ label: `song shard ${ship.shards}/${SHARDS_NEEDED}`, color: 'shard' });
  }
  const revealed = [];
  for (const id of o.reveals ?? []) {
    const target = state.sector.sites.find((s) => s.id === id);
    if (target && !target.pinged) {
      target.pinged = true;
      target.echoed = true;
      revealed.push(target);
    }
  }
  if (revealed.length) entry.gains.push({ label: 'new echo charted', color: 'accent' });

  if (site.kind === 'world') {
    entry.title = `${site.name}: ${site.biome.label}`;
    entry.detail = o.note + (revealed.length ? ` An echo answers from ${revealed[0].kind === 'anomaly' ? 'an anomaly' : 'the dark'}.` : '');
  } else if (site.kind === 'derelict') {
    entry.title = `The ${site.name}`;
    entry.detail = o.leak ? 'Its reactor was leaking. Fuel siphoned, plating scorched.' : 'Courier tanks still sealed. Fuel siphoned, logs copied.';
  } else if (site.kind === 'comet') {
    entry.title = `Ice from ${site.name}`;
    entry.detail = 'Cracked the coma and melted clean water-ice into the tanks.';
  } else if (site.kind === 'anomaly') {
    entry.title = o.shard ? `Song shard in ${site.name}` : `${site.name} is hollow`;
    entry.detail = o.shard ? 'A fragment of the Choir rings in the hold.' : 'Only an echo inside, pointing deeper out.';
  }
  state.log.unshift(entry);
  state.discoveries += 1;
  return entry;
}

/** First log line of a survey. */
export function openingEntry(state) {
  const entry = {
    t: 0,
    site: 'station',
    kind: 'station',
    title: 'Charter: the Corvid Expanse',
    detail: `Find ${SHARDS_NEEDED} song shards in the anomalies and bring them home to Tern Station.`,
    gains: [],
  };
  state.log.unshift(entry);
  return entry;
}
