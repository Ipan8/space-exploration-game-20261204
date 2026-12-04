// KITE-1, the rover: thrust, drift, dust, and the power cable that ties it
// to the lander. The cable is a physical limit, not a decoration: past its
// length the rover loses mains power and crawls on emergency reserve.
import { FIELD, LANDER, POWER, ROVER, TETHER } from './config.js';
import { isRough } from './terrain.js';

/** Fresh rover state, parked beside the lander with a full battery. */
export function createRover() {
  return {
    x: LANDER.x + 46,
    y: LANDER.y + 30,
    vx: 0,
    vy: 0,
    angle: -0.6,
    power: POWER.max,
    driving: false,
    onRough: false,
    connected: true,
    cableTo: 'ANCHOR',
    cableDist: 0,
    cableMax: TETHER.landerRange,
    stranded: false,
  };
}

/**
 * Advance the rover one fixed step. `input` is {x, y} in [-1, 1]; `linked`
 * says whether the rover is on the live power network right now. Returns
 * nothing; the rover's fields are updated in place.
 */
export function stepRover(rover, input, linked, terrain, dt) {
  const mag = Math.hypot(input.x, input.y);
  const want = mag > 0.01;
  rover.driving = want && linked;
  const top = linked ? ROVER.maxSpeed : ROVER.crawlSpeed;
  if (want) {
    const nx = input.x / (mag || 1);
    const ny = input.y / (mag || 1);
    // Off the network the emergency motor can only crawl, and only while
    // the battery still holds a charge.
    const thrust = linked ? ROVER.accel : ROVER.accel * 0.22;
    rover.vx += nx * thrust * dt;
    rover.vy += ny * thrust * dt;
    const speed = Math.hypot(rover.vx, rover.vy);
    if (speed > top) {
      rover.vx = (rover.vx / speed) * top;
      rover.vy = (rover.vy / speed) * top;
    }
  }
  const drag = Math.exp(-ROVER.drag * dt);
  rover.vx *= drag;
  rover.vy *= drag;
  rover.x += rover.vx * dt;
  rover.y += rover.vy * dt;
  rover.x = Math.max(ROVER.radius, Math.min(FIELD.width - ROVER.radius, rover.x));
  rover.y = Math.max(ROVER.radius, Math.min(FIELD.height - ROVER.radius, rover.y));
  const speed = Math.hypot(rover.vx, rover.vy);
  if (speed > 12) rover.angle = Math.atan2(rover.vy, rover.vx);
  rover.onRough = isRough(terrain, rover.x, rover.y);
  rover.stranded = !linked;

  // Power: driving drains, rough ground drains faster, crawling off-network
  // drains fastest of all. Parked on the network, the battery recharges.
  if (rover.power > 0) {
    if (!linked) {
      rover.power -= (want ? POWER.crawlDrain : POWER.offlineDrain) * dt;
    } else if (want) {
      rover.power -= (rover.onRough ? POWER.roughDrain : POWER.driveDrain) * dt;
    } else if (speed < 14) {
      rover.power += POWER.recharge * dt;
    } else {
      rover.power -= POWER.idleDrain * dt;
    }
    rover.power = Math.max(0, Math.min(POWER.max, rover.power));
    // A dead battery stops the rover where it stands.
    if (rover.power <= 0) {
      rover.vx = 0;
      rover.vy = 0;
    }
  }
}

/**
 * Measure the cable: the nearest live node and how far the rover is from it.
 * `nodes` is the ordered list of live nodes (lander first, then beacons in
 * the order they were linked). Returns the node the cable plugs into.
 */
export function measureCable(rover, nodes) {
  let best = null;
  let bestD = Infinity;
  for (const node of nodes) {
    const d = Math.hypot(rover.x - node.x, rover.y - node.y);
    if (d < bestD) {
      bestD = d;
      best = node;
    }
  }
  rover.cableTo = best ? best.label : '—';
  rover.cableDist = bestD;
  rover.cableMax = best ? best.range : TETHER.landerRange;
  rover.connected = bestD <= rover.cableMax;
  return best;
}
