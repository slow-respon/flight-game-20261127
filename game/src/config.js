// Every tuning number, colour and mission in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size. The world is a long strip of Java: volcano,
// terraces, villages, river and two airfields, 14,000 px wide.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** World length in px; the ground height function lives in world.js. */
export const WORLD = { width: 14000, groundBase: 640 };

/** One px of altitude reads as this many metres on the HUD. */
export const METRES_PER_PX = 0.55;
/** One px/s of speed reads as this many km/h on the HUD. */
export const KMH_PER_PX_S = 0.85;

export const PLANE = {
  /** Length of the fuselage in px (the plane is drawn to this size). */
  length: 64,
  /** Half the wingspan, for the silhouette. */
  halfSpan: 26,
  /** Thrust acceleration at full throttle, px/s^2. */
  thrust: 330,
  /** Gravity, px/s^2. */
  gravity: 235,
  /** Drag per second (fraction of velocity lost). */
  drag: 0.14,
  /** Pitch rate at full deflection, rad/s. Grows a little with speed. */
  pitchRate: 1.55,
  /** Speed below which the wing stops flying and the nose drops, px/s. */
  stallSpeed: 150,
  /** How fast the velocity vector swings toward the nose, per second. */
  alignRate: 2.4,
  /** Fuel burnt per second: base + throttle * perThrottle. */
  fuelBase: 0.16,
  fuelPerThrottle: 0.55,
  /** Fuel (0-100) handed back by each ring. */
  ringFuel: 8,
  /** Take-off roll: speed the plane needs before it will lift, px/s. */
  liftOffSpeed: 190,
  /** Landing window: touch down inside this vertical speed and this pitch to count. */
  landMaxSink: 250,
  landMaxPitch: 0.35,
  /** A greased landing (this sink or less) pays the full landing bonus. */
  greaseSink: 95,
  /** Damage taken from a terrain hit, scaled by impact speed. */
  crashDamageBase: 26,
  /** Damage from a hard landing. */
  hardLandingDamage: 16,
  /** Hull at 100: the plane is lost. */
  maxDamage: 100,
};

export const RING = {
  radius: 46,
  /** Ring counts when the plane passes within this distance of its centre. */
  hitRadius: 58,
  points: 100,
};

export const LANDING = {
  /** Points for a completed landing, before the quality multiplier. */
  points: 150,
  /** Points for delivering the cargo. */
  deliveryPoints: 400,
  /** Points for loading the cargo. */
  pickupPoints: 150,
};

/** The three sorties. Each names its rings, its start fuel and its briefing. */
export const MISSIONS = [
  {
    id: 'rings',
    name: 'RING RUN',
    tagline: 'Thread 8 sky rings over the terraces before the sun sets.',
    startFuel: 100,
    startRunway: 'kaliurang',
    rings: [
      { x: 1500, y: 330 }, { x: 2600, y: 250 }, { x: 3700, y: 360 },
      { x: 4900, y: 220 }, { x: 6100, y: 330 }, { x: 7300, y: 240 },
      { x: 8400, y: 300 }, { x: 9300, y: 180 },
    ],
    landAfter: null,
  },
  {
    id: 'cargo',
    name: 'CARGO COURIER',
    tagline: 'The medicine is aboard — thread the rings and deliver it to the coast.',
    startFuel: 100,
    startRunway: 'kaliurang',
    /** The cargo is loaded before take-off, so the sortie is rings then delivery. */
    startsLoaded: true,
    rings: [
      { x: 2400, y: 300 }, { x: 5200, y: 260 }, { x: 8100, y: 180 },
      { x: 10800, y: 160 },
    ],
    landAfter: 'parangtritis',
  },
  {
    id: 'volcano',
    name: 'VOLCANO PASS',
    tagline: 'Cross the Merapi gap through the high rings. Fuel is tight.',
    startFuel: 72,
    startRunway: 'kaliurang',
    rings: [
      { x: 8800, y: 210 }, { x: 9300, y: 170 }, { x: 9800, y: 190 },
      { x: 10300, y: 170 }, { x: 10900, y: 230 },
    ],
    landAfter: 'parangtritis',
  },
];

/** Airfields: a flat strip of ground, a windsock and a hangar. */
export const RUNWAYS = {
  kaliurang: { x: 420, length: 620, name: 'KALIURANG', label: 'Kaliurang Field' },
  parangtritis: { x: 12900, length: 680, name: 'PARANGTRITIS', label: 'Parangtritis Coast' },
};

/** The volcano's place in the world. The peak leaves room above it to fly the gap: the highest ring sits ~90 px over the crater. */
export const VOLCANO = { x: 9850, peakY: 280, baseHalfWidth: 1150 };

/** Wind: a steady breeze plus slow gusts, in px/s. Positive blows east. */
export const WIND = { base: 14, gustAmp: 22, gustPeriod: 47 };

export const PALETTE = {
  skyTop: '#2b3a6e',
  skyMid: '#e8825e',
  skyLow: '#f7c873',
  sun: '#ffd98a',
  sunGlow: 'rgba(255, 190, 110, 0.55)',
  farRidge: '#7d6a8f',
  farRidgeHaze: 'rgba(125, 106, 143, 0.55)',
  midHill: '#5d7d5a',
  ground: '#4a7a44',
  groundDark: '#38603a',
  terrace: '#6fa05e',
  terraceLine: '#3e6b3c',
  river: '#7fb8d8',
  villageRoof: '#b65a3c',
  villageWall: '#e8dcc0',
  runway: '#3a3f4a',
  runwayLine: '#f2ede0',
  ring: '#ffb347',
  ringGlow: 'rgba(255, 179, 71, 0.6)',
  ringDone: '#7ddc8a',
  planeBody: '#e8b64c',
  planeDark: '#8a5a1d',
  planeGlass: '#bfe8ff',
  planeTrim: '#c0392b',
  prop: 'rgba(220, 225, 235, 0.55)',
  hudPanel: 'rgba(16, 20, 32, 0.72)',
  hudText: '#ffe9b0',
  hudAmber: '#ffb347',
  hudGreen: '#7ddc8a',
  hudRed: '#ff6b5e',
  hudMuted: '#aab4c8',
  text: '#fff3d6',
  muted: '#c9b896',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'merapi-sky-courier.best';

/** Seconds of engine sound fade when the throttle changes (audio.js). */
export const AUDIO = { engineBase: 52, enginePerThrottle: 46 };
