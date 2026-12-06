// Screenshot scenes. Each plays the real game forward from launch with the autopilot flying,
// stops when the moment the shot is about arrives, draws that single frame and raises a flag
// for the capture tool. Nothing here is painted by hand: it is the game's own render.
import { createSession, startFlight, stepSession, SCREEN_FLIGHT, SCREEN_WON } from './session.js';
import { createAutopilot } from './autopilot.js';
import { followShip } from './render/camera.js';
import { drawScene } from './render/scene.js';

const LIMIT = 60 * 60 * 15; // never simulate more than fifteen survey minutes

function siteOf(state, id) {
  return state.sector.sites.find((s) => s.id === id);
}

/** Each scene: when to stop, and how the view should look. */
const SCENES = {
  // Cover: mid-survey, engine lit, a full log, contacts all around.
  survey: {
    zoom: 0.55,
    stop: (s) => s.discoveries >= 6 && s.ship.thrusting && s.toasts.length > 0,
  },
  // A scan locking onto an anomaly: beam, lock arc and percentage.
  scan: {
    zoom: 0.8,
    stop: (s) => {
      const t = s.scan.active && siteOf(s, s.scan.target);
      return Boolean(t && t.kind === 'anomaly' && t.progress > 0.62 && s.discoveries >= 3);
    },
  },
  // The full sector chart after a long run: what was found and what is still dark.
  chart: {
    zoom: 0.5,
    fullChart: true,
    stop: (s) => s.discoveries >= 10 && !s.ship.docked,
  },
  // Homecoming with the shards.
  won: {
    zoom: 0.7,
    stop: (s) => s.screen !== SCREEN_FLIGHT,
  },
};

export function runShot(name, seed, { ctx, camera, backdrop }) {
  const scene = SCENES[name] ?? SCENES.survey;
  const state = createSession(seed);
  const pilot = createAutopilot({ omniscient: true, anomalyBias: 0.7, buyOrder: ['scanner', 'tank', 'plating'] });
  startFlight(state);
  camera.zoom = scene.zoom;
  camera.targetZoom = scene.zoom;
  let steps = 0;
  while (steps < LIMIT) {
    stepSession(state, pilot.controls(state));
    steps += 1;
    if (scene.stop(state)) break;
  }
  // Let the end card's effects settle a little before the frame is taken.
  if (state.screen === SCREEN_WON) for (let i = 0; i < 40; i += 1) stepSession(state, pilot.controls(state));
  followShip(camera, state.ship, 0, true, state.screen === SCREEN_FLIGHT ? 0 : 140);
  const view = { backdrop, clock: state.time, flicker: 0.7, fullChart: Boolean(scene.fullChart) };
  drawScene(ctx, state, camera, view);
  window.__shot = { name, steps, screen: state.screen, discoveries: state.discoveries, shards: state.ship.shards };
  document.title = `shot ready: ${name}`;
}
