// The world: everything the mission is, in one state object, advanced in
// fixed steps. The renderer only paints this state; the input only steers
// it. Shot staging drives the same steps, so a screenshot is a real game.
import { LANDER, ORE_TARGET, ROVER, STEP, TETHER } from './config.js';
import { createRandom } from './random.js';
import { createSites, createTerrain, nearestSite } from './terrain.js';
import { createRover, measureCable, stepRover } from './rover.js';
import { createBeacons, dropBeacon, liveNodes } from './beacons.js';
import { createEffects, addFlash, addTrauma, dustPuff, floatText, oreSpark, ring, stepEffects } from './effects.js';
import { createLog, logLine, stepHarvest, stepScan, workSite } from './scan.js';
import { createStorm, missionOutcome, stepStorm } from './storm.js';
import { ACTION_BEACON } from './input.js';
import { ensureAudio, setHum, sfxBeacon, sfxDiscover, sfxHarvest, sfxStorm, sfxWarn, sfxWin } from './audio.js';

/** Build a fresh mission on VESKA-9 from a seed. */
export function createWorld(seed) {
  const rng = createRandom(seed);
  const world = {
    seed,
    rng,
    terrain: createTerrain(rng),
    sites: createSites(),
    rover: createRover(),
    beacons: createBeacons(),
    nodes: [],
    storm: createStorm(),
    log: createLog(),
    fx: createEffects(),
    clock: 0,
    ore: 0,
    harvestedThisRun: 0,
    workSite: null,
    screen: 'play',
    overReason: null,
    outcome: null,
    lastFloatOre: 0,
    harvestTick: 0,
    audio: null,
  };
  world.nodes = liveNodes(world.beacons);
  measureCable(world.rover, world.nodes);
  logLine(world.log, 0, 'KITE-1 rolling — survey VESKA-9, storm in 04:00');
  logLine(world.log, 0, 'Tether: 420 m from ANCHOR. Beacons stretch the net.');
  return world;
}

/** Reset a world to a fresh mission with the same seed. */
export function resetWorld(world) {
  const fresh = createWorld(world.seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
}

/**
 * Advance the world one fixed step (STEP seconds). `input` is {x, y,
 * scanHeld}; `actions` is a bitmask of edge-triggered actions. Returns the
 * mission outcome this step ('win', 'storm', 'power') or null.
 */
export function stepWorld(world, dt, input, actions) {
  if (world.outcome) return world.outcome;
  world.clock += dt;
  const rover = world.rover;

  // The network first: which nodes are live, and is the rover plugged in?
  world.nodes = liveNodes(world.beacons);
  measureCable(rover, world.nodes);
  const wasConnected = rover.connected;

  stepRover(rover, input, rover.connected, world.terrain, dt);
  measureCable(rover, world.nodes);

  if (wasConnected && !rover.connected) {
    logLine(world.log, world.clock, 'OFF THE CABLE — crawling on reserve power');
    if (world.audio) sfxWarn(world.audio);
    addFlash(world.fx, '#ff5340', 0.5);
    addTrauma(world.fx, 0.3);
  } else if (!wasConnected && rover.connected) {
    logLine(world.log, world.clock, `Back on the network via ${rover.cableTo}`);
  }

  // Dust behind the wheels while driving.
  const speed = Math.hypot(rover.vx, rover.vy);
  if (speed > 40 && world.rng() < 0.5) {
    dustPuff(world.fx, world.rng, rover.x - Math.cos(rover.angle) * 16, rover.y - Math.sin(rover.angle) * 16, -rover.vx * 0.2, -rover.vy * 0.2);
  }

  // Scan and harvest the site under the rover, if any.
  world.workSite = workSite(world.sites, rover);
  const site = world.workSite;
  if (site && input.scanHeld) {
    if (!site.scanned) {
      const done = stepScan(site, rover, true, dt, world.log, world.clock);
      if (done === 'scanned') {
        if (world.audio) sfxDiscover(world.audio);
        addFlash(world.fx, '#37e6ff', 0.35);
        addTrauma(world.fx, 0.25);
        ring(world.fx, site.x, site.y, '#37e6ff', 90);
        floatText(world.fx, site.x, site.y - site.radius - 8, `${site.name.toUpperCase()} FOUND`, '#37e6ff');
      }
    } else if (site.oreLeft > 0) {
      const taken = stepHarvest(site, rover, true, dt, world.log, world.clock, world);
      if (taken > 0) {
        oreSpark(world.fx, world.rng, site.x, site.y);
        world.harvestTick += dt;
        if (world.harvestTick > 0.28) {
          world.harvestTick = 0;
          if (world.audio) sfxHarvest(world.audio);
        }
        const whole = Math.floor(world.ore);
        if (whole >= world.lastFloatOre + 6) {
          world.lastFloatOre = whole;
          floatText(world.fx, rover.x, rover.y - 30, `+${whole - (world.lastFloatOre - 6)} ORE`, '#ffd76a');
          addTrauma(world.fx, 0.12);
        }
      }
    }
  } else if (site && !site.scanned) {
    stepScan(site, rover, false, dt, world.log, world.clock);
  }

  // Drop a relay beacon where the rover stands.
  if (actions & ACTION_BEACON) {
    const result = dropBeacon(world.beacons, rover.x, rover.y);
    if (result.ok) {
      world.nodes = liveNodes(world.beacons);
      measureCable(rover, world.nodes);
      logLine(world.log, world.clock, `BEACON-${result.index} live — network now reaches ${TETHER.beaconRange} m further`);
      if (world.audio) sfxBeacon(world.audio);
      addFlash(world.fx, '#37e6ff', 0.3);
      addTrauma(world.fx, 0.2);
      ring(world.fx, rover.x, rover.y, '#37e6ff', 120);
    } else {
      logLine(world.log, world.clock, result.reason);
      if (world.audio) sfxWarn(world.audio);
    }
  }

  // The storm, then the outcome.
  const stormEvent = stepStorm(world.storm, dt, world.log, world.clock);
  if (stormEvent === 'storm' && world.audio) sfxStorm(world.audio);
  const outcome = missionOutcome(world);
  if (outcome) {
    world.outcome = outcome;
    world.overReason = outcome;
    if (outcome === 'win' && world.audio) sfxWin(world.audio);
    if (outcome === 'win') {
      logLine(world.log, world.clock, `MISSION COMPLETE — ${ORE_TARGET} ORE banked at ANCHOR`);
    } else if (outcome === 'storm') {
      logLine(world.log, world.clock, 'The storm is here. Mission over.');
    } else {
      logLine(world.log, world.clock, 'KITE-1 is dark. Mission over.');
    }
  }

  stepEffects(world.fx, dt);
  return world.outcome;
}

/** The drive hum follows speed; called every rendered frame. */
export function updateHum(world) {
  if (!world.audio) return;
  const speed = Math.hypot(world.rover.vx, world.rover.vy);
  setHum(world.audio, Math.min(1, speed / ROVER.maxSpeed), world.rover.connected);
}

/** Wire the world's audio (created on the first user gesture). */
export function attachAudio(world, audio) {
  world.audio = audio;
  ensureAudio(audio);
}
