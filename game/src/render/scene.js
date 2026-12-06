// Composes one frame: backdrop, the bodies and sites in view, effects, the Moth, then the HUD,
// log and chart, and finally any full-screen card. Reads state only; never changes the sim.
import { SCREEN_FLIGHT, SCREEN_LOST, SCREEN_TITLE, SCREEN_WON } from '../session.js';
import { drawBackdrop } from './backdrop.js';
import { drawOrbit, drawRock, drawStar, drawWorld } from './bodies.js';
import { drawSite, drawSiteTag, drawStation } from './sites.js';
import { drawMoth } from './moth.js';
import { toScreen } from './camera.js';
import { drawConsole, drawCourse, drawDockMenu, drawHints, drawPointers, drawScanner, drawToasts } from './hud.js';
import { drawLog } from './logpanel.js';
import { drawChart } from './chartview.js';
import { drawLost, drawTitle, drawWon } from './screens.js';

function drawEffects(ctx, state, camera) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of state.fx.particles) {
    const s = toScreen(camera, p.x, p.y);
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, p.size * Math.max(0.6, camera.zoom), 0, Math.PI * 2);
    ctx.fill();
  }
  for (const r of state.fx.rings) {
    const s = toScreen(camera, r.x, r.y);
    ctx.globalAlpha = r.life;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(s.x, s.y, r.r * camera.zoom, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawScene(ctx, state, camera, view) {
  const t = state.time;
  const { sector, ship } = state;
  drawBackdrop(ctx, view.backdrop, camera, view.clock);
  for (const w of sector.worlds) drawOrbit(ctx, camera, w);
  for (const star of sector.stars) drawStar(ctx, camera, star, view.clock);
  for (const rock of sector.rocks) drawRock(ctx, camera, rock, t);
  for (const w of sector.worlds) drawWorld(ctx, camera, w, sector.stars.find((s) => s.id === w.star), t);
  drawStation(ctx, camera, sector.station, view.clock, ship.docked);
  for (const site of sector.sites) drawSite(ctx, camera, site, t);
  const flying = state.screen === SCREEN_FLIGHT;
  if (flying) drawCourse(ctx, state, camera);
  for (const site of sector.sites) drawSiteTag(ctx, camera, site, t, site.id === state.scan.target || site.id === state.nav);
  if (flying) drawScanner(ctx, state, camera);
  drawEffects(ctx, state, camera);
  if (state.screen !== SCREEN_LOST && state.screen !== SCREEN_TITLE) {
    const p = toScreen(camera, ship.x, ship.y);
    drawMoth(ctx, p.x, p.y, ship.angle, Math.max(0.9, camera.zoom * 1.5), { thrusting: ship.thrusting, heat: ship.heat, flicker: view.flicker });
  }
  if (state.screen === SCREEN_TITLE) {
    drawTitle(ctx, state, camera, view.clock);
    return;
  }
  if (view.fullChart) {
    ctx.fillStyle = 'rgba(4,6,13,0.7)';
    ctx.fillRect(0, 0, camera.w, camera.h);
    drawConsole(ctx, state);
    drawLog(ctx, state, camera);
    const size = Math.min(camera.h - 120, 620);
    drawChart(ctx, state, camera.w / 2 - size / 2, (camera.h - size) / 2 + 10, size, { full: true });
  } else {
    drawConsole(ctx, state);
    drawLog(ctx, state, camera);
    drawChart(ctx, state, camera.w - 258, camera.h - 258, 230);
  }
  if (flying) {
    drawPointers(ctx, state, camera);
    drawDockMenu(ctx, state, camera);
    drawToasts(ctx, state, camera);
    drawHints(ctx, camera);
  }
  if (state.screen === SCREEN_WON) drawWon(ctx, state, camera);
  if (state.screen === SCREEN_LOST) drawLost(ctx, state, camera);
}
