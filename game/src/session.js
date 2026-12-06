// One survey from launch to homecoming: the screens (title, flight, won, lost), the fixed-step
// update that runs ship, sensors, scanner and station in order, and the events the renderer and
// the audio react to. Pure simulation: no DOM, no clock, no Math.random.
import { SHARDS_NEEDED, STATION, STEP, STRANDED_SECONDS } from './config.js';
import { createRng } from './rng.js';
import { generateSector } from './sector.js';
import { createShip, buyUpgrade, resupply, speedOf } from './ship.js';
import { createChart, sweepSensors } from './chart.js';
import { stepShip } from './physics.js';
import { stepScanner } from './scanner.js';
import { openingEntry } from './discoveries.js';
import { spawnExhaust, spawnBurst, stepEffects } from './effects.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_FLIGHT = 'flight';
export const SCREEN_WON = 'won';
export const SCREEN_LOST = 'lost';

export function createSession(seed) {
  const rng = createRng(seed);
  const sector = generateSector(rng);
  const state = {
    seed,
    screen: SCREEN_TITLE,
    time: 0,
    sector,
    ship: createShip(sector.station),
    chart: createChart(),
    scan: { target: null, active: false, blocked: null, pulse: 0 },
    log: [],
    toasts: [],
    fx: { particles: [], rings: [], rng: createRng(seed ^ 0x9e3779b9) },
    discoveries: 0,
    nav: null,
    events: [],
    ending: null,
  };
  openingEntry(state);
  sweepSensors(state);
  return state;
}

export function startFlight(state) {
  if (state.screen === SCREEN_TITLE) state.screen = SCREEN_FLIGHT;
}

function toast(state, text, color, life = 3.2) {
  state.toasts.unshift({ text, color, life, max: life });
  if (state.toasts.length > 3) state.toasts.length = 3;
}

function endSurvey(state, screen, reason) {
  state.screen = screen;
  state.ending = { reason, time: state.time };
}

/** Advance one fixed step. `controls` is { turn, thrust, brake, scan, buy } from input or the autopilot. */
export function stepSession(state, controls) {
  state.events = [];
  const dt = STEP;
  stepEffects(state, dt);
  for (const t of state.toasts) t.life -= dt;
  state.toasts = state.toasts.filter((t) => t.life > 0);
  if (state.screen !== SCREEN_FLIGHT) return;
  state.time += dt;
  const ship = state.ship;

  for (const e of stepShip(state, controls, dt)) state.events.push(e);
  if (ship.thrusting) spawnExhaust(state);
  for (const site of sweepSensors(state)) {
    state.events.push({ type: 'ping', site });
    toast(state, `Contact: ${site.kind === 'anomaly' ? 'anomaly' : site.name}`, 'hudInk', 2.2);
  }

  const entry = stepScanner(state, controls.scan, dt);
  if (state.scan.active) state.events.push({ type: 'scanning' });
  if (entry) {
    state.events.push({ type: 'discovery', entry });
    spawnBurst(state, ship.x, ship.y, entry.kind === 'anomaly' && state.sector.sites.find((s) => s.id === entry.site).outcome.shard ? 'shard' : 'data');
    toast(state, entry.title, entry.gains.some((g) => g.color === 'shard') ? 'shard' : 'accent', 4);
  }

  dockingStep(state, controls);

  for (const e of state.events) {
    if (e.type === 'impact') spawnBurst(state, e.x, e.y, 'spark');
  }
  if (ship.hull <= 0) {
    const sun = state.events.find((e) => e.type === 'sun');
    endSurvey(state, SCREEN_LOST, sun ? `Fell into ${sun.star.name}` : 'Hull breached');
    state.events.push({ type: 'lost' });
    spawnBurst(state, ship.x, ship.y, 'wreck');
    return;
  }
  if (ship.fuel <= 0 && !ship.docked) {
    ship.stranded += dt;
    if (ship.stranded > STRANDED_SECONDS) {
      endSurvey(state, SCREEN_LOST, 'Tanks dry, adrift in the Expanse');
      state.events.push({ type: 'lost' });
    }
  }
}

function dockingStep(state, controls) {
  const ship = state.ship;
  const st = state.sector.station;
  const d = Math.hypot(ship.x - st.x, ship.y - st.y);
  if (d > STATION.dockRange * 1.4) ship.clearOfDock = true;
  if (!ship.docked && ship.clearOfDock && d < STATION.dockRange && speedOf(ship) < STATION.dockSpeed && !controls.thrust) {
    ship.docked = true;
    ship.clearOfDock = false;
    ship.vx = 0;
    ship.vy = 0;
    resupply(ship);
    state.events.push({ type: 'dock' });
    toast(state, 'Docked at Tern Station: tanks full, hull patched', 'station');
    if (ship.shards >= SHARDS_NEEDED) {
      endSurvey(state, SCREEN_WON, 'The Choir sings again');
      state.events.push({ type: 'won' });
      spawnBurst(state, st.x, st.y, 'shard');
      spawnBurst(state, st.x, st.y, 'shard');
    }
  }
  if (ship.docked && controls.buy) {
    const bought = buyUpgrade(ship, controls.buy);
    if (bought) {
      state.events.push({ type: 'upgrade', upgrade: bought });
      toast(state, `Fitted: ${bought.name}`, 'accent');
    }
  }
  if (ship.docked) {
    // Hold the skiff on the station's mooring arm.
    ship.x = st.x + 90;
    ship.y = st.y;
  }
}
