// The survey skiff Moth: a slim hull between two broad, swept wings marked with eye-spots, a
// lantern nose and a hot engine bell. Drawn in vector, so it stays crisp at every zoom.

export function drawMoth(ctx, x, y, angle, scale, state = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.PI / 2);
  ctx.scale(scale, scale);
  if (state.heat > 0) {
    const hg = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
    hg.addColorStop(0, `rgba(255,110,60,${0.5 * state.heat})`);
    hg.addColorStop(1, 'rgba(255,110,60,0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.thrusting) {
    const flame = 14 + (state.flicker ?? 0) * 8;
    const fg = ctx.createLinearGradient(0, 10, 0, 10 + flame);
    fg.addColorStop(0, '#fff3c4');
    fg.addColorStop(0.4, '#ffb35c');
    fg.addColorStop(1, 'rgba(255,90,40,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-4, 10);
    ctx.lineTo(0, 10 + flame);
    ctx.lineTo(4, 10);
    ctx.fill();
  }
  // Wings: forewing and hindwing on each side.
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#3c4c66';
    ctx.strokeStyle = '#a9c4e6';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(side * 3, -6);
    ctx.quadraticCurveTo(side * 22, -16, side * 25, -2);
    ctx.quadraticCurveTo(side * 20, 4, side * 4, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2c3850';
    ctx.beginPath();
    ctx.moveTo(side * 4, 2);
    ctx.quadraticCurveTo(side * 19, 6, side * 15, 15);
    ctx.quadraticCurveTo(side * 8, 14, side * 3, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Eye-spot on the forewing.
    ctx.fillStyle = '#ffb35c';
    ctx.beginPath();
    ctx.arc(side * 16, -5, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1206';
    ctx.beginPath();
    ctx.arc(side * 16, -5, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hull.
  const hull = ctx.createLinearGradient(-4, 0, 4, 0);
  hull.addColorStop(0, '#8aa0bf');
  hull.addColorStop(0.5, '#e8f1ff');
  hull.addColorStop(1, '#7088a8');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(0, -17);
  ctx.quadraticCurveTo(5, -8, 4, 10);
  ctx.lineTo(-4, 10);
  ctx.quadraticCurveTo(-5, -8, 0, -17);
  ctx.fill();
  // Lantern nose and antennae.
  ctx.fillStyle = '#7ff7ff';
  ctx.beginPath();
  ctx.arc(0, -12, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a9c4e6';
  ctx.lineWidth = 0.9;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 1.5, -15);
    ctx.quadraticCurveTo(side * 6, -24, side * 9, -25);
    ctx.stroke();
  }
  ctx.restore();
}
