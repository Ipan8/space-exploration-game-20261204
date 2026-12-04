// The surface of VESKA-9: dunes, craters, rocks, dust and the rough ground
// that costs the rover extra power. Everything is placed once from the seed,
// so the map never changes under the player between visits.
import { FIELD, SITES } from './config.js';
import { coin, range } from './random.js';

/**
 * Build the terrain decoration for a seed: dust speckles, dune bands,
 * craters, rocks and the rough patches that drain power faster.
 */
export function createTerrain(rng) {
  const dust = [];
  for (let i = 0; i < 520; i += 1) {
    dust.push({
      x: rng() * FIELD.width,
      y: rng() * FIELD.height,
      r: range(rng, 0.8, 2.6),
      light: coin(rng),
    });
  }
  const dunes = [];
  for (let i = 0; i < 9; i += 1) {
    dunes.push({
      x: range(rng, 0, FIELD.width),
      y: range(rng, 0, FIELD.height),
      rx: range(rng, 120, 260),
      ry: range(rng, 22, 46),
      tilt: range(rng, -0.5, 0.5),
    });
  }
  const craters = [];
  for (let i = 0; i < 7; i += 1) {
    craters.push({
      x: range(rng, 60, FIELD.width - 60),
      y: range(rng, 60, FIELD.height - 60),
      r: range(rng, 16, 42),
    });
  }
  const rocks = [];
  for (let i = 0; i < 46; i += 1) {
    rocks.push({
      x: range(rng, 20, FIELD.width - 20),
      y: range(rng, 20, FIELD.height - 20),
      r: range(rng, 3, 9),
      shade: rng(),
    });
  }
  // Rough ground: wide dusty bowls where the wheels slip and power drains fast.
  const rough = [
    { x: 520, y: 470, rx: 150, ry: 80 },
    { x: 980, y: 190, rx: 130, ry: 70 },
    { x: 240, y: 250, rx: 110, ry: 64 },
  ];
  return { dust, dunes, craters, rocks, rough };
}

/** Fresh site states for a run: ore left, scanned flag, harvest progress. */
export function createSites() {
  return SITES.map((s) => ({
    id: s.id,
    name: s.name,
    x: s.x,
    y: s.y,
    radius: s.radius,
    oreTotal: s.ore,
    oreLeft: s.ore,
    kind: s.kind,
    scanned: false,
    scanProgress: 0,
  }));
}

/** True when a point sits on rough ground (power drains faster there). */
export function isRough(terrain, x, y) {
  for (const patch of terrain.rough) {
    const dx = (x - patch.x) / patch.rx;
    const dy = (y - patch.y) / patch.ry;
    if (dx * dx + dy * dy <= 1) return true;
  }
  return false;
}

/** Distance from a point to the nearest survey site, and that site. */
export function nearestSite(sites, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const site of sites) {
    const d = Math.hypot(site.x - x, site.y - y) - site.radius;
    if (d < bestD) {
      bestD = d;
      best = site;
    }
  }
  return { site: best, edgeDistance: bestD };
}
