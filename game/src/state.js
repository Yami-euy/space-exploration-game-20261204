// ARUNIKA — shared game state.
// One plain object holds everything the loop reads and writes, so every
// other module can stay small and single-purpose. No code runs here except
// the state factory and the mission clock helpers.

const ARUNIKA = window.ARUNIKA || (window.ARUNIKA = {});

ARUNIKA.TAU = Math.PI * 2;
ARUNIKA.WORLD_RADIUS = 2600;
ARUNIKA.SCAN_RANGE = 230;
ARUNIKA.DOCK_RANGE = 175;
ARUNIKA.MAX_SPEED = 310;
ARUNIKA.THRUST = 170;
ARUNIKA.FUEL_DRAIN = 1.5;
ARUNIKA.FLARE_PERIOD = 110;
ARUNIKA.FLARE_WARN = 8;
ARUNIKA.FLARE_LENGTH = 12;

// Prices the station pays for one unit of cargo, in credits.
ARUNIKA.PRICES = { ore: 6, crystal: 10, data: 8 };

// A tiny seeded generator so the starfield and the belt look the same on
// every load, which keeps screenshots reproducible.
ARUNIKA.mulberry32 = function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

ARUNIKA.clamp = function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
};

ARUNIKA.distance = function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
};

ARUNIKA.formatClock = function formatClock(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return 'T+' + String(minutes).padStart(2, '0') + ':' + String(rest).padStart(2, '0');
};

ARUNIKA.freshState = function freshState() {
  return {
    screen: 'title', // title | playing | won | lost
    startedAt: 0,
    missionTime: 0,
    ship: { x: -560, y: -380, vx: 0, vy: 0, angle: -0.6, fuel: 100, hull: 100 },
    cargo: { ore: 0, crystal: 0, data: 0 },
    credits: 0,
    surveyed: {}, // world id -> true
    discoveredArk: false,
    docked: false,
    waypoint: null, // {x, y, targetId} or null
    selectedId: null,
    scan: null, // {targetId, progress} while a scan runs
    keys: {},
    mouse: { x: 0, y: 0 },
    camera: { x: -560, y: -380 },
    particles: [],
    flare: { phase: 'calm', timer: 90, warnLeft: 0 },
    strandedTimer: 0,
    logEntries: [],
    muted: false,
    thrusting: false,
    autopilot: false,
    banner: '',
    bannerUntil: 0,
    endReason: '',
    finalScore: 0,
  };
};

ARUNIKA.state = ARUNIKA.freshState();
