// Particles and shock rings: engine exhaust, discovery bursts, impact sparks and the wreck of a
// lost skiff. They are stepped with the simulation (seeded), so a screenshot scene is exact.

const BURSTS = {
  data: { count: 36, speed: 160, life: 1.2, colors: ['#8fb8ff', '#cfe8ff', '#ffffff'], ring: '#8fb8ff' },
  shard: { count: 70, speed: 240, life: 1.8, colors: ['#f08cff', '#ffd1ff', '#ffffff', '#9a7bff'], ring: '#f08cff' },
  spark: { count: 18, speed: 220, life: 0.5, colors: ['#ffcf7a', '#ff8a3d'], ring: null },
  wreck: { count: 90, speed: 300, life: 2.4, colors: ['#ff8a3d', '#ffcf7a', '#777777'], ring: '#ff5f6d' },
};

export function spawnExhaust(state) {
  const { ship, fx } = state;
  const back = ship.angle + Math.PI;
  for (let i = 0; i < 2; i += 1) {
    const spread = fx.rng.range(-0.28, 0.28);
    const speed = fx.rng.range(140, 260);
    fx.particles.push({
      x: ship.x + Math.cos(back) * 16,
      y: ship.y + Math.sin(back) * 16,
      vx: ship.vx * 0.6 + Math.cos(back + spread) * speed,
      vy: ship.vy * 0.6 + Math.sin(back + spread) * speed,
      life: fx.rng.range(0.25, 0.5),
      max: 0.5,
      size: fx.rng.range(2, 4.5),
      color: fx.rng.chance(0.5) ? '#ffd27a' : '#ff8a3d',
    });
  }
}

export function spawnBurst(state, x, y, kind) {
  const spec = BURSTS[kind];
  const { fx } = state;
  for (let i = 0; i < spec.count; i += 1) {
    const a = fx.rng.range(0, Math.PI * 2);
    const s = fx.rng.range(0.2, 1) * spec.speed;
    const life = fx.rng.range(0.5, 1) * spec.life;
    fx.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, max: life, size: fx.rng.range(1.5, 3.5), color: fx.rng.pick(spec.colors) });
  }
  if (spec.ring) fx.rings.push({ x, y, r: 10, life: 1, color: spec.ring });
}

export function stepEffects(state, dt) {
  const { fx } = state;
  for (const p of fx.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.985;
    p.vy *= 0.985;
    p.life -= dt;
  }
  fx.particles = fx.particles.filter((p) => p.life > 0);
  if (fx.particles.length > 900) fx.particles.splice(0, fx.particles.length - 900);
  for (const r of fx.rings) {
    r.r += 420 * dt;
    r.life -= dt * 0.9;
  }
  fx.rings = fx.rings.filter((r) => r.life > 0);
}
