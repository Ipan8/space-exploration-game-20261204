// TETHERLIGHT — every tuning number and colour in one place.
// The survey zone is one fixed 1280x720 logical frame: the whole mission map
// is visible at once, so the player plans routes instead of scrolling.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** The solar storm arrives after this many seconds of mission time. */
export const STORM_SECONDS = 240;

/** Ore the crew must haul home before the storm hits. */
export const ORE_TARGET = 100;

export const ROVER = {
  radius: 15,
  accel: 460,
  maxSpeed: 175,
  crawlSpeed: 42,
  drag: 1.6,
  scanRange: 115,
  harvestRange: 78,
  harvestRate: 9,
  scanChannel: 0.9,
};

/** The power cable: how far the rover may stray from one live node. */
export const TETHER = {
  landerRange: 420,
  beaconRange: 180,
  maxBeacons: 3,
  warnAt: 380,
};

export const POWER = {
  max: 100,
  driveDrain: 1.5,
  roughDrain: 2.3,
  crawlDrain: 4.5,
  idleDrain: 0.12,
  offlineDrain: 0.5,
  recharge: 8,
  lowWarn: 25,
  criticalWarn: 12,
};

/** Named survey sites on VESKA-9. Distance is from the lander at map centre. */
export const SITES = [
  { id: 'crystal', name: 'Crystal Field', x: 892, y: 296, radius: 46, ore: 24, kind: 'crystal' },
  { id: 'ice', name: 'Ice Vent', x: 396, y: 176, radius: 40, ore: 18, kind: 'ice' },
  { id: 'fungal', name: 'Fungal Bloom', x: 958, y: 548, radius: 42, ore: 20, kind: 'fungal' },
  { id: 'crater', name: 'Impact Crater', x: 322, y: 548, radius: 48, ore: 16, kind: 'crater' },
  { id: 'monolith', name: 'Monolith', x: 176, y: 356, radius: 38, ore: 30, kind: 'monolith' },
  { id: 'wreck', name: 'Wreck of the Meridian', x: 1124, y: 118, radius: 52, ore: 36, kind: 'wreck' },
];

export const LANDER = { x: 640, y: 360 };

export const PALETTE = {
  groundA: '#e8a34c',
  groundB: '#d98a35',
  groundC: '#c97a2e',
  dune: '#b96f2a',
  rock: '#8a5a30',
  rockDark: '#6e4522',
  cable: '#37e6ff',
  cableDim: '#1b9db8',
  crystal: '#b06cff',
  crystalBright: '#d9a7ff',
  ice: '#aef3ff',
  fungal: '#7dffb0',
  wreck: '#4a4a55',
  monolith: '#1c1c26',
  lander: '#f4f6f8',
  landerAccent: '#ff9d2e',
  rover: '#ffe9b0',
  roverDark: '#c98f2e',
  hud: 'rgba(24, 16, 8, 0.78)',
  hudEdge: 'rgba(255, 190, 90, 0.45)',
  text: '#fff6e6',
  muted: '#e8c795',
  danger: '#ff5340',
  warn: '#ffb02e',
  ok: '#7dffb0',
  sky: '#f7b95c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const FONT_MONO = '"SF Mono", "Cascadia Mono", Consolas, monospace';

/** How many log lines the HUD panel shows (the newest ones). */
export const HUD_LOG_MAX = 7;
