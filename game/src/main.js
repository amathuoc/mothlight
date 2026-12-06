// Browser entry point. Sets up the canvas, then either runs the game (fixed-step loop driven by
// keyboard and mouse) or, with ?shot=<scene>, plays a scripted scene forward and holds the frame
// for the screenshot tool. ?seed= picks the sector.
import { STEP } from './config.js';
import { seedFrom } from './rng.js';
import { createSession, startFlight, stepSession, SCREEN_FLIGHT, SCREEN_TITLE } from './session.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createAutopilot } from './autopilot.js';
import { bodyPosition } from './sector.js';
import { createCamera, followShip, toWorld, zoomBy } from './render/camera.js';
import { createBackdrop } from './render/backdrop.js';
import { drawScene } from './render/scene.js';
import { chartHits } from './render/chartview.js';
import { runShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = params.has('seed') ? seedFrom(params.get('seed')) : seedFrom('corvid');

const camera = createCamera();
function fit() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  camera.w = window.innerWidth;
  camera.h = window.innerHeight;
  canvas.width = Math.round(camera.w * dpr);
  canvas.height = Math.round(camera.h * dpr);
  canvas.style.width = `${camera.w}px`;
  canvas.style.height = `${camera.h}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fit();
window.addEventListener('resize', fit);

const backdrop = createBackdrop(seed);

if (params.has('shot')) {
  runShot(params.get('shot'), seed, { ctx, camera, backdrop });
} else {
  runGame();
}

function runGame() {
  const input = createInput(canvas);
  const audio = createAudio();
  const view = { backdrop, clock: 0, flicker: 0, fullChart: false };
  let state = createSession(seed);
  let attract = createAutopilot({ omniscient: true });
  let paused = false;
  let acc = 0;
  let last = performance.now();
  const onTitle = () => state.demo || state.screen === SCREEN_TITLE;
  followShip(camera, state.ship, 0, true);

  const begin = () => {
    // The title screen flies a demo; launching starts a fresh survey of the same sector.
    state = createSession(seed);
    followShip(camera, state.ship, 0, true);
    startFlight(state);
  };
  canvas.addEventListener('mousedown', () => audio.unlock());

  function handlePresses() {
    for (const key of input.takePressed()) {
      audio.unlock();
      if (onTitle() && (key === 'Enter' || key === ' ')) begin();
      else if (key === 'r' && !onTitle() && (state.screen !== SCREEN_FLIGHT || paused)) begin();
      else if (key === 'm') view.fullChart = !view.fullChart;
      else if (key === 'n') audio.toggleMute();
      else if (key === 'p' || key === 'Escape') paused = !paused;
      else if (['1', '2', '3'].includes(key)) state.pendingBuy = ['tank', 'scanner', 'plating'][Number(key) - 1];
    }
    for (const click of input.takeClicks()) {
      if (onTitle()) {
        begin();
        continue;
      }
      if (state.screen !== SCREEN_FLIGHT) continue;
      // Click a chart marker (full chart) or a site in space to plot a course to it.
      let hit = null;
      if (view.fullChart) hit = chartHits.find((h) => Math.hypot(h.x - click.x, h.y - click.y) < 14);
      else {
        const w = toWorld(camera, click.x, click.y);
        hit = state.sector.sites.find((s) => {
          const p = bodyPosition(s, state.time);
          return s.pinged && !s.scanned && Math.hypot(p.x - w.x, p.y - w.y) < s.radius + 60;
        });
      }
      if (hit) {
        state.nav = hit.id;
        view.fullChart = false;
      }
    }
    zoomBy(camera, input.takeWheel());
  }

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    view.clock += dt;
    view.flicker = Math.abs(Math.sin(view.clock * 31));
    handlePresses();
    if (!paused) {
      acc += dt;
      const events = [];
      while (acc >= STEP) {
        acc -= STEP;
        let controls;
        if (onTitle()) {
          // Attract mode: the autopilot flies the demo behind the title card.
          if (!state.demo) {
            startFlight(state);
            state.demo = true;
          }
          controls = attract.controls(state);
        } else {
          controls = input.controls();
          if (state.pendingBuy) {
            controls.buy = state.pendingBuy;
            state.pendingBuy = null;
          }
        }
        stepSession(state, controls);
        events.push(...state.events);
      }
      if (state.demo && state.screen !== SCREEN_FLIGHT) {
        state = createSession(seed);
        attract = createAutopilot({ omniscient: true });
      }
      audio.update(state, state.demo ? [] : events);
    }
    followShip(camera, state.ship, dt, false, state.screen === SCREEN_FLIGHT || state.demo ? 0 : 140);
    const shown = state.demo ? { ...state, screen: SCREEN_TITLE } : state;
    drawScene(ctx, shown, camera, view);
    if (paused) drawPaused();
    requestAnimationFrame(frame);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(4,6,13,0.55)';
    ctx.fillRect(0, 0, camera.w, camera.h);
    ctx.font = '800 40px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cfe8ff';
    ctx.fillText('PAUSED', camera.w / 2, camera.h / 2);
    ctx.font = '600 14px "Trebuchet MS", sans-serif';
    ctx.fillText('P to resume  \u00b7  R to restart', camera.w / 2, camera.h / 2 + 30);
  }

  requestAnimationFrame(frame);
}
