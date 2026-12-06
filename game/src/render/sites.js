// Tern Station and the sites that are not worlds: courier wrecks, drifting comets and the
// anomalies, each drawn so it reads at a glance (and, once scanned, dimmed with a check mark).
import { bodyPosition } from '../sector.js';
import { STATION } from '../config.js';
import { onScreen, toScreen } from './camera.js';

export function drawStation(ctx, camera, station, time, docked) {
  if (!onScreen(camera, station.x, station.y, 260)) return;
  const p = toScreen(camera, station.x, station.y);
  const z = camera.zoom;
  ctx.save();
  ctx.translate(p.x, p.y);
  // Docking circle.
  ctx.strokeStyle = docked ? 'rgba(127,247,255,0.55)' : 'rgba(127,247,255,0.22)';
  ctx.setLineDash([4, 10]);
  ctx.beginPath();
  ctx.arc(0, 0, STATION.dockRange * z, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.rotate(time * 0.15);
  // Habitat wheel with four spokes.
  ctx.strokeStyle = '#9fb7c9';
  ctx.lineWidth = 7 * z;
  ctx.beginPath();
  ctx.arc(0, 0, 58 * z, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 3 * z;
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 16 * z, Math.sin(a) * 16 * z);
    ctx.lineTo(Math.cos(a) * 58 * z, Math.sin(a) * 58 * z);
    ctx.stroke();
  }
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    ctx.fillStyle = i % 3 === 0 ? '#ffd27a' : '#7ff7ff';
    ctx.fillRect(Math.cos(a) * 58 * z - 1.5, Math.sin(a) * 58 * z - 1.5, 3, 3);
  }
  ctx.rotate(-time * 0.3);
  ctx.fillStyle = '#dbe7f0';
  ctx.beginPath();
  ctx.arc(0, 0, 16 * z, 0, Math.PI * 2);
  ctx.fill();
  // Mooring arm out to the berth.
  ctx.rotate(time * 0.15);
  ctx.restore();
  ctx.strokeStyle = '#6f8aa6';
  ctx.lineWidth = 3 * z;
  ctx.beginPath();
  ctx.moveTo(p.x + 16 * z, p.y);
  ctx.lineTo(p.x + 76 * z, p.y);
  ctx.stroke();
  const beacon = 0.5 + 0.5 * Math.sin(time * 4);
  ctx.fillStyle = `rgba(127,247,255,${0.4 + beacon * 0.6})`;
  ctx.beginPath();
  ctx.arc(p.x, p.y - 22 * z, 3 + beacon * 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawDerelict(ctx, r, site, time) {
  ctx.rotate(site.spin * time + 0.6);
  ctx.fillStyle = '#5a5f6b';
  ctx.strokeStyle = '#a7aebb';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-r * 1.4, -r * 0.35);
  ctx.lineTo(r * 0.9, -r * 0.45);
  ctx.lineTo(r * 1.3, 0);
  ctx.lineTo(r * 0.2, r * 0.5);
  ctx.lineTo(-r * 0.4, r * 0.25);
  ctx.lineTo(-r * 1.2, r * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // The broken spine and a flickering running light.
  ctx.strokeStyle = '#2a2d33';
  ctx.beginPath();
  ctx.moveTo(-r * 0.2, -r * 0.4);
  ctx.lineTo(r * 0.1, r * 0.4);
  ctx.stroke();
  ctx.fillStyle = Math.sin(time * 9 + r) > 0.6 ? '#ff6a4d' : '#552016';
  ctx.fillRect(r * 0.9, -r * 0.15, 3, 3);
}

function drawComet(ctx, r, site, time) {
  const a = Math.atan2(site.drift.vy, site.drift.vx) + Math.PI;
  const tail = ctx.createLinearGradient(0, 0, Math.cos(a) * r * 9, Math.sin(a) * r * 9);
  tail.addColorStop(0, 'rgba(180,230,255,0.55)');
  tail.addColorStop(1, 'rgba(180,230,255,0)');
  ctx.fillStyle = tail;
  ctx.beginPath();
  ctx.moveTo(Math.cos(a + Math.PI / 2) * r, Math.sin(a + Math.PI / 2) * r);
  ctx.lineTo(Math.cos(a) * r * 9 + Math.cos(a + 1.4) * r * 3, Math.sin(a) * r * 9 + Math.sin(a + 1.4) * r * 3);
  ctx.lineTo(Math.cos(a) * r * 9 + Math.cos(a - 1.4) * r * 3, Math.sin(a) * r * 9 + Math.sin(a - 1.4) * r * 3);
  ctx.lineTo(Math.cos(a - Math.PI / 2) * r, Math.sin(a - Math.PI / 2) * r);
  ctx.fill();
  const head = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.6);
  head.addColorStop(0, '#ffffff');
  head.addColorStop(0.4, '#bfe9ff');
  head.addColorStop(1, 'rgba(120,200,255,0)');
  ctx.fillStyle = head;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.6 + Math.sin(time * 3) * 0.5, 0, Math.PI * 2);
  ctx.fill();
}

/** An anomaly: a slowly turning lattice of light with a heart that sings if it holds a shard. */
function drawAnomaly(ctx, r, site, time) {
  const holds = site.scanned && site.outcome.shard;
  for (let ring = 0; ring < 3; ring += 1) {
    ctx.save();
    ctx.rotate(time * (0.4 + ring * 0.25) * (ring % 2 ? -1 : 1));
    ctx.strokeStyle = `rgba(240,140,255,${0.65 - ring * 0.15})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const sides = 3 + ring;
    for (let i = 0; i <= sides; i += 1) {
      const a = (i / sides) * Math.PI * 2;
      const rr = r * (0.7 + ring * 0.35);
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.stroke();
    ctx.restore();
  }
  const heart = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.2);
  heart.addColorStop(0, site.scanned && !holds ? 'rgba(140,120,170,0.5)' : '#ffe6ff');
  heart.addColorStop(0.35, 'rgba(240,140,255,0.55)');
  heart.addColorStop(1, 'rgba(240,140,255,0)');
  ctx.fillStyle = heart;
  ctx.beginPath();
  ctx.arc(0, 0, r * (1.1 + 0.1 * Math.sin(time * 2.5)), 0, Math.PI * 2);
  ctx.fill();
}

const DRAWERS = { derelict: drawDerelict, comet: drawComet, anomaly: drawAnomaly };

export function drawSite(ctx, camera, site, time) {
  const draw = DRAWERS[site.kind];
  if (!draw) return;
  const pos = bodyPosition(site, time);
  if (!onScreen(camera, pos.x, pos.y, site.radius * 10)) return;
  const p = toScreen(camera, pos.x, pos.y);
  const r = site.radius * camera.zoom;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.globalAlpha = site.scanned ? 0.55 : 1;
  draw(ctx, r, site, time);
  ctx.restore();
}

/** Site label and survey state: a bracket, its name (or "unknown contact") and a check once scanned. */
export function drawSiteTag(ctx, camera, site, time, isTarget) {
  if (!site.pinged) return;
  const pos = bodyPosition(site, time);
  if (!onScreen(camera, pos.x, pos.y, site.radius + 80)) return;
  const p = toScreen(camera, pos.x, pos.y);
  const r = Math.max(10, site.radius * camera.zoom * 1.5);
  const color = site.scanned ? 'rgba(127,224,178,0.8)' : site.kind === 'anomaly' ? 'rgba(240,140,255,0.95)' : 'rgba(207,232,255,0.85)';
  ctx.strokeStyle = color;
  ctx.lineWidth = isTarget ? 2 : 1.2;
  const k = r * 0.45;
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    ctx.beginPath();
    ctx.moveTo(p.x + sx * r, p.y + sy * (r - k));
    ctx.lineTo(p.x + sx * r, p.y + sy * r);
    ctx.lineTo(p.x + sx * (r - k), p.y + sy * r);
    ctx.stroke();
  }
  ctx.font = '600 12px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = color;
  const label = site.scanned ? `${site.name}  \u2713` : site.kind === 'world' || site.kind === 'comet' ? site.name : site.kind === 'anomaly' ? 'ANOMALY' : 'UNKNOWN CONTACT';
  ctx.fillText(label.toUpperCase(), p.x + r + 6, p.y - r + 10);
  if (!site.scanned && site.progress > 0 && !isTarget) {
    ctx.fillStyle = 'rgba(255,179,92,0.9)';
    ctx.fillText(`${Math.round(site.progress * 100)}%`, p.x + r + 6, p.y - r + 25);
  }
}
