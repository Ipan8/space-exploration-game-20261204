// Relay beacons: the rover drops them to stretch the power network across
// VESKA-9. A beacon only joins the network when it lands inside the reach of
// a node that is already live; each live beacon adds its own ring of range.
import { LANDER, TETHER } from './config.js';

/** Fresh beacon state: none placed yet, three in the rack. */
export function createBeacons() {
  return { placed: [], left: TETHER.maxBeacons };
}

/** The lander, as the root node of the power network. */
export function landerNode() {
  return { x: LANDER.x, y: LANDER.y, range: TETHER.landerRange, label: 'ANCHOR', live: true };
}

/**
 * Grow the live network from the lander outward: a beacon is live when it
 * sits within range of the lander or of another live beacon. Returns the
 * ordered list of live nodes (lander first).
 */
export function liveNodes(beacons) {
  const nodes = [landerNode()];
  let grew = true;
  const rest = beacons.placed.map((b, i) => ({
    x: b.x,
    y: b.y,
    range: TETHER.beaconRange,
    label: `BEACON-${i + 1}`,
    live: false,
  }));
  while (grew) {
    grew = false;
    for (const node of rest) {
      if (node.live) continue;
      for (const live of nodes) {
        if (Math.hypot(node.x - live.x, node.y - live.y) <= live.range) {
          node.live = true;
          nodes.push(node);
          grew = true;
          break;
        }
      }
    }
  }
  // Mark liveness back on the placed beacons so the renderer can dim dead ones.
  beacons.placed.forEach((b, i) => {
    b.live = rest[i] ? rest[i].live : false;
  });
  return nodes;
}

/**
 * Try to drop a beacon where the rover stands. Fails (with a reason) when
 * the rack is empty or the spot has no link to the live network.
 */
export function dropBeacon(beacons, x, y) {
  if (beacons.left <= 0) return { ok: false, reason: 'BEACON RACK EMPTY — no relays left' };
  for (const other of beacons.placed) {
    if (Math.hypot(x - other.x, y - other.y) < 40) {
      return { ok: false, reason: 'TOO CLOSE — move away from the last beacon' };
    }
  }
  const nodes = liveNodes(beacons);
  let linked = false;
  for (const node of nodes) {
    if (Math.hypot(x - node.x, y - node.y) <= node.range) {
      linked = true;
      break;
    }
  }
  if (!linked) return { ok: false, reason: 'NO LINK — beacon must land inside a live range ring' };
  const placed = { x, y, live: true, born: 0 };
  beacons.placed.push(placed);
  beacons.left -= 1;
  // Recompute liveness now that the new beacon is in the list.
  liveNodes(beacons);
  return { ok: true, beacon: placed, index: beacons.placed.length };
}
