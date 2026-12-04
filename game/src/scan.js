// Scan and harvest: how the rover learns what a site holds and hauls ore
// home. Every discovery is written to the mission log the moment it lands.
import { ROVER } from './config.js';

/** A fresh, empty mission log. */
export function createLog() {
  return [];
}

/** Append a timestamped line to the log (newest last, capped at 40). */
export function logLine(log, clock, text) {
  const mm = String(Math.floor(clock / 60)).padStart(2, '0');
  const ss = String(Math.floor(clock % 60)).padStart(2, '0');
  log.push({ t: `${mm}:${ss}`, text });
  if (log.length > 40) log.splice(0, log.length - 40);
}

/**
 * Hold-to-scan: while the player holds E near an unscanned site, the scan
 * channel fills; at full, the site reveals its ore and the log records it.
 * Returns 'scanned' on the step the scan completes, else null.
 */
export function stepScan(site, rover, holdingScan, dt, log, clock) {
  if (!site || site.scanned || site.oreLeft <= 0) return null;
  const d = Math.hypot(site.x - rover.x, site.y - rover.y) - site.radius;
  if (!holdingScan || d > ROVER.scanRange) {
    site.scanProgress = Math.max(0, site.scanProgress - dt * 1.4);
    return null;
  }
  site.scanProgress += dt / ROVER.scanChannel;
  if (site.scanProgress >= 1) {
    site.scanned = true;
    site.scanProgress = 1;
    logLine(log, clock, `${site.name} scanned — ${site.oreLeft} ORE in the ground`);
    return 'scanned';
  }
  return null;
}

/**
 * Hold-to-harvest: while the player holds E beside a scanned site with ore
 * left, ore flows into the hold. Returns the ore taken this step (0 if none).
 */
export function stepHarvest(site, rover, holdingHarvest, dt, log, clock, state) {
  if (!site || !site.scanned || site.oreLeft <= 0) return 0;
  const d = Math.hypot(site.x - rover.x, site.y - rover.y) - site.radius;
  if (!holdingHarvest || d > ROVER.harvestRange) return 0;
  const take = Math.min(site.oreLeft, ROVER.harvestRate * dt);
  site.oreLeft -= take;
  state.ore += take;
  state.harvestedThisRun += take;
  if (site.oreLeft <= 0.01) {
    site.oreLeft = 0;
    logLine(log, clock, `${site.name} stripped clean — ${site.oreTotal} ORE hauled`);
  }
  return take;
}

/** The site the rover is close enough to work on, if any — a site with ore
 * left beats a stripped one, so E never targets a dead site while a live
 * one is in reach. */
export function workSite(sites, rover) {
  let best = null;
  let bestD = Infinity;
  for (const site of sites) {
    if (site.oreLeft <= 0) continue;
    const d = Math.hypot(site.x - rover.x, site.y - rover.y) - site.radius;
    if (d <= ROVER.scanRange && d < bestD) {
      bestD = d;
      best = site;
    }
  }
  return best;
}
