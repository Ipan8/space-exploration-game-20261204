// The four screenshot scenes. Each one plays the real rules forward from a
// fresh world for a fixed script — an autopilot steers the rover, scans and
// harvests with the same step the player uses — so the frame is what a real
// mission looks like, and the same seed always gives the same frame.
import { POWER, STEP } from './config.js';
import { ACTION_BEACON } from './input.js';
import { resetWorld, stepWorld } from './world.js';

const SAMPLE = STEP;

/** Steer toward a point for up to `maxSeconds`; true when it gets there.
 * Approaches gently (input scales down near the target) and brakes to a
 * stop on arrival, so the rover ends where the shot needs it, not 100 m
 * past it on leftover momentum. */
function driveTo(world, x, y, maxSeconds) {
  const limit = Math.floor(maxSeconds / SAMPLE);
  for (let i = 0; i < limit; i += 1) {
    const dx = x - world.rover.x;
    const dy = y - world.rover.y;
    const d = Math.hypot(dx, dy);
    if (d < 14) {
      settle(world);
      return true;
    }
    const mag = Math.min(1, d / 60);
    const input = { x: (dx / d) * mag, y: (dy / d) * mag, scanHeld: false };
    stepWorld(world, SAMPLE, input, 0);
    if (world.outcome) return false;
  }
  settle(world);
  return Math.hypot(x - world.rover.x, y - world.rover.y) < 30;
}

/** Brake to a near-stop with counter-steering (at most 2 s). */
function settle(world) {
  const limit = Math.floor(2 / SAMPLE);
  for (let i = 0; i < limit; i += 1) {
    const speed = Math.hypot(world.rover.vx, world.rover.vy);
    if (speed < 8) return;
    const mag = Math.min(1, speed / 60);
    stepWorld(world, SAMPLE, {
      x: (-world.rover.vx / speed) * mag,
      y: (-world.rover.vy / speed) * mag,
      scanHeld: false,
    }, 0);
    if (world.outcome) return;
  }
}

/** Hold E until the site under the rover is scanned (or the time runs out). */
function scanHere(world, maxSeconds) {
  const limit = Math.floor(maxSeconds / SAMPLE);
  for (let i = 0; i < limit; i += 1) {
    stepWorld(world, SAMPLE, { x: 0, y: 0, scanHeld: true }, 0);
    if (world.workSite && world.workSite.scanned) return true;
    if (world.outcome) return false;
  }
  return false;
}

/** Hold E and harvest until the hold carries at least `target` ore. */
function harvestUntil(world, target, maxSeconds) {
  const limit = Math.floor(maxSeconds / SAMPLE);
  for (let i = 0; i < limit; i += 1) {
    stepWorld(world, SAMPLE, { x: 0, y: 0, scanHeld: true }, 0);
    if (world.ore >= target) return true;
    if (world.outcome) return false;
  }
  return world.ore >= target;
}

/** Step the world with no input for `seconds` (time passes, storm closes). */
function idle(world, seconds) {
  const limit = Math.floor(seconds / SAMPLE);
  for (let i = 0; i < limit; i += 1) {
    stepWorld(world, SAMPLE, { x: 0, y: 0, scanHeld: false }, 0);
    if (world.outcome) return;
  }
}

/** Drop a beacon where the rover stands, right now. */
function dropBeaconHere(world) {
  stepWorld(world, SAMPLE, { x: 0, y: 0, scanHeld: false }, ACTION_BEACON);
}

/** Burn power without going anywhere: full-thrust ping-pong legs that flip
 * direction every half second. (Chasing a slow waypoint would let the
 * rover catch it, park, and recharge — the opposite of burning power.) */
function burnPower(world, seconds, floor) {
  const limit = Math.floor(seconds / SAMPLE);
  const cx = world.rover.x;
  const cy = world.rover.y;
  for (let i = 0; i < limit; i += 1) {
    if (world.rover.power <= floor) return;
    // Flip the leg every 30 steps so the rover stays near where it started.
    const leg = Math.floor(i / 30) % 2 === 0 ? 1 : -1;
    const a = 0.7;
    const tx = cx + Math.cos(a) * 70 * leg;
    const ty = cy + Math.sin(a) * 70 * leg;
    const dx = tx - world.rover.x;
    const dy = ty - world.rover.y;
    const d = Math.hypot(dx, dy) || 1;
    stepWorld(world, SAMPLE, { x: dx / d, y: dy / d, scanHeld: false }, 0);
    if (world.outcome) return;
  }
}

/** The cover: the rover just out of the lander, cable taut, storm running. */
function stageCover(world) {
  driveTo(world, 860, 310, 12);
  idle(world, 5);
}

/** Harvest: at Crystal Field, ore flowing, one beacon live, log filling. */
function stageHarvest(world) {
  driveTo(world, 838, 296, 14);
  scanHere(world, 6);
  harvestUntil(world, 20, 12);
  dropBeaconHere(world);
  // End parked at the crystals, beacon live a short hop behind the rover.
  driveTo(world, 868, 318, 6);
  idle(world, 2);
}

/** Far site: at the Wreck of the Meridian on a two-beacon chain, power low. */
function stageFarSite(world) {
  driveTo(world, 880, 235, 16);
  dropBeaconHere(world);
  // The second beacon sits so the Wreck is near the edge of its ring:
  // the site is reachable only on a two-beacon chain, and the rover works
  // the wreck at the far rim of the beacon's reach.
  driveTo(world, 930, 205, 12);
  dropBeaconHere(world);
  driveTo(world, 1078, 132, 12);
  scanHere(world, 6);
  harvestUntil(world, 10, 8);
  burnPower(world, 40, 22);
  // The circle-burn may still leave the battery above the warning line on a
  // short trip, so burn again until the LOW POWER banner is honestly on.
  if (world.rover.power > POWER.lowWarn) burnPower(world, 60, 20);
  // End parked at the wreck, inside the beacon's ring, power low.
  driveTo(world, 1078, 132, 15);
}

/**
 * The haul home: four sites stripped, the ore target met, the rover
 * turning back toward the lander with the storm minutes away.
 */
function stageReturn(world) {
  driveTo(world, 838, 296, 14);
  scanHere(world, 6);
  harvestUntil(world, 22, 12);
  driveTo(world, 396, 220, 16);
  scanHere(world, 6);
  harvestUntil(world, 40, 12);
  driveTo(world, 908, 512, 16);
  scanHere(world, 6);
  harvestUntil(world, 58, 12);
  driveTo(world, 368, 512, 16);
  scanHere(world, 6);
  harvestUntil(world, 72, 12);
  driveTo(world, 330, 356, 14);
  dropBeaconHere(world);
  driveTo(world, 216, 356, 10);
  scanHere(world, 6);
  harvestUntil(world, 100, 14);
  // Turn for home and stop just outside the bank-in radius (70 m), so the
  // frame shows the haul, not the win screen. Route south of the lander:
  // driving straight at it from the Monolith would cross the 70 m circle
  // and end the mission mid-drive.
  driveTo(world, 764, 480, 12);
  driveTo(world, 764, 360, 12);
  const homeD = Math.hypot(world.rover.x - 640, world.rover.y - 360);
  if (homeD < 90) driveTo(world, 790, 360, 6);
  // Let the storm close in while the rover recharges on the cable.
  const limit = Math.floor(240 / SAMPLE);
  for (let i = 0; i < limit; i += 1) {
    if (world.storm.left <= 48) break;
    stepWorld(world, SAMPLE, { x: 0, y: 0, scanHeld: false }, 0);
    if (world.outcome) break;
  }
}

/**
 * Set `world` to the named scene (cover, harvest, farsite, return; any other
 * name is the cover) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  resetWorld(world);
  if (name === 'harvest') stageHarvest(world);
  else if (name === 'farsite') stageFarSite(world);
  else if (name === 'return') stageReturn(world);
  else stageCover(world);
  world.outcome = null;
  world.overReason = null;
  return 'play';
}
