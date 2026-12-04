// The solar storm: a four-minute countdown that ends the mission. The storm
// is the clock every route is planned against — go far for rich ore, but be
// home before it arrives.
import { LANDER, ORE_TARGET, STORM_SECONDS } from './config.js';
import { logLine } from './scan.js';

/** Fresh storm state: the full window ahead, no warnings sounded yet. */
export function createStorm() {
  return { left: STORM_SECONDS, warned60: false, warned30: false, warned10: false };
}

/**
 * Tick the storm one step. Returns 'storm' when it arrives. Warnings are
 * logged once each as the countdown crosses 60, 30 and 10 seconds.
 */
export function stepStorm(storm, dt, log, clock) {
  if (storm.left <= 0) return 'storm';
  storm.left = Math.max(0, storm.left - dt);
  if (!storm.warned60 && storm.left <= 60) {
    storm.warned60 = true;
    logLine(log, clock, 'WARNING — solar storm 60 s out, wrap up the route');
  }
  if (!storm.warned30 && storm.left <= 30) {
    storm.warned30 = true;
    logLine(log, clock, 'WARNING — storm 30 s out, get back to the lander');
  }
  if (!storm.warned10 && storm.left <= 10) {
    storm.warned10 = true;
    logLine(log, clock, 'STORM IMMINENT — 10 s, hold on tight');
  }
  return storm.left <= 0 ? 'storm' : null;
}

/** Format seconds left as T-MM:SS for the HUD. */
export function stormText(left) {
  const s = Math.max(0, Math.ceil(left));
  return `T-${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * Decide the mission outcome: 'win' when the ore target is met and the rover
 * is parked at the lander, 'storm' when the clock runs out, 'power' when the
 * battery dies, else null while the mission is still live.
 */
export function missionOutcome(state) {
  if (state.ore >= ORE_TARGET) {
    const d = Math.hypot(state.rover.x - LANDER.x, state.rover.y - LANDER.y);
    if (d <= 70) return 'win';
  }
  if (state.storm.left <= 0) return 'storm';
  if (state.rover.power <= 0) return 'power';
  return null;
}
