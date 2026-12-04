// Juice: dust kicked up by the wheels, sparkles on a harvest, the scan
// ring, floating ore numbers, and trauma-based screen shake. None of this
// touches the simulation — it only paints on top of it.
import { FIELD } from './config.js';

/** Fresh effects state: no particles, no shake, no flashes. */
export function createEffects() {
  return {
    particles: [],
    rings: [],
    floats: [],
    trauma: 0,
    flash: 0,
    flashColor: '#ffffff',
    time: 0,
  };
}

/** Add trauma (0..1); shake strength grows with the square of it. */
export function addTrauma(fx, amount) {
  fx.trauma = Math.min(1, fx.trauma + amount);
}

/** A brief full-screen colour flash (scan ping, discovery, warning). */
export function addFlash(fx, color, amount) {
  fx.flash = Math.min(1, fx.flash + amount);
  fx.flashColor = color;
}

/** Spawn a puff of dust behind the rover. */
export function dustPuff(fx, rng, x, y, vx, vy) {
  if (fx.particles.length > 220) return;
  fx.particles.push({
    kind: 'dust',
    x,
    y,
    vx: vx + (rng() - 0.5) * 26,
    vy: vy + (rng() - 0.5) * 26 - 8,
    life: 0.7 + rng() * 0.5,
    age: 0,
    r: 2 + rng() * 3.5,
  });
}

/** Spawn sparkles where ore is being pulled out of the ground. */
export function oreSpark(fx, rng, x, y) {
  if (fx.particles.length > 220) return;
  fx.particles.push({
    kind: 'spark',
    x: x + (rng() - 0.5) * 30,
    y: y + (rng() - 0.5) * 30,
    vx: (rng() - 0.5) * 40,
    vy: -30 - rng() * 40,
    life: 0.5 + rng() * 0.4,
    age: 0,
    r: 1.5 + rng() * 2,
  });
}

/** An expanding ring (scan ping, beacon drop, discovery). */
export function ring(fx, x, y, color, maxR) {
  fx.rings.push({ x, y, color, maxR, age: 0, life: 0.8 });
}

/** A number that floats up and fades ("+6 ORE"). */
export function floatText(fx, x, y, text, color) {
  if (fx.floats.length > 12) return;
  fx.floats.push({ x, y, text, color, age: 0, life: 1.1 });
}

/** Advance every effect one step; shake decays in real time. */
export function stepEffects(fx, dt) {
  fx.time += dt;
  fx.trauma = Math.max(0, fx.trauma - 1.4 * dt);
  fx.flash = Math.max(0, fx.flash - 2.2 * dt);
  for (const p of fx.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
  }
  fx.particles = fx.particles.filter((p) => p.age < p.life);
  for (const r of fx.rings) r.age += dt;
  fx.rings = fx.rings.filter((r) => r.age < r.life);
  for (const f of fx.floats) {
    f.age += dt;
    f.y -= 34 * dt;
  }
  fx.floats = fx.floats.filter((f) => f.age < f.life);
}

/** The camera shake offset for this frame (visual only, never the sim). */
export function shakeOffset(fx) {
  const s = fx.trauma * fx.trauma;
  if (s <= 0.0001) return { x: 0, y: 0 };
  const t = fx.time * 31;
  return {
    x: 11 * s * Math.sin(t * 1.7),
    y: 8 * s * Math.sin(t * 2.3),
  };
}
