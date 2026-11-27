// The world: one long strip of Java. Terrain height is a sum of seeded sines
// plus the Merapi cone, flattened where the two runways sit. Rings hang in the
// sky for the sorties, clouds drift, villages and a river dot the ground.
// Everything here is a pure function of the seed, so replays are identical.

import { FIELD, MISSIONS, RUNWAYS, VOLCANO, WORLD } from './config.js';

export const EVENT_RING = 1;
export const EVENT_LANDED = 2;
export const EVENT_CRASHED = 4;
export const EVENT_PICKUP = 8;
export const EVENT_DELIVERED = 16;
export const EVENT_FUEL_EMPTY = 32;

/** A ring the plane has not flown through yet. */
export function makeRings(mission) {
  return mission.rings.map((ring, index) => ({ ...ring, index, done: false }));
}

function makeHills(random) {
  // Four seeded sine waves: rolling hills, a long swell, and fine bumps.
  const waves = [];
  for (let i = 0; i < 4; i += 1) {
    waves.push({
      amp: random.range(28, 74),
      period: random.range(1400, 3400),
      phase: random.range(0, Math.PI * 2),
    });
  }
  return waves;
}

function makeVillages(random) {
  const villages = [];
  let x = 1900;
  while (x < WORLD.width - 1200) {
    const count = random.int(3, 6);
    const houses = [];
    for (let i = 0; i < count; i += 1) {
      houses.push({ dx: random.range(-90, 90), w: random.range(26, 44), h: random.range(20, 32) });
    }
    villages.push({ x, houses });
    x += random.range(1500, 2400);
  }
  return villages;
}

function makeClouds(random) {
  const clouds = [];
  for (let i = 0; i < 26; i += 1) {
    clouds.push({
      x: random.range(0, WORLD.width),
      y: random.range(60, 300),
      scale: random.range(0.6, 1.7),
      speed: random.range(4, 11),
    });
  }
  return clouds;
}

function makePalms(random) {
  const palms = [];
  for (let x = 300; x < WORLD.width; x += random.range(180, 420)) {
    palms.push({ x, lean: random.range(-0.25, 0.25), height: random.range(26, 42) });
  }
  return palms;
}

export function createWorld(random, missionId) {
  const mission = MISSIONS.find((m) => m.id === missionId) ?? MISSIONS[0];
  const hills = makeHills(random);
  const villages = makeVillages(random);
  const clouds = makeClouds(random);
  const palms = makePalms(random);
  const rings = makeRings(mission);

  /** Ground height (screen y, down is positive) at world x. */
  function groundHeight(x) {
    let y = WORLD.groundBase;
    for (const wave of hills) {
      y -= wave.amp * Math.sin((x / wave.period) * Math.PI * 2 + wave.phase);
    }
    // The Merapi cone rises above the hills.
    const d = Math.abs(x - VOLCANO.x) / VOLCANO.baseHalfWidth;
    if (d < 1) {
      const cone = (1 - d) * (WORLD.groundBase - VOLCANO.peakY);
      y -= cone * (1 - d * 0.25);
    }
    // Flatten the ground where a runway sits.
    for (const runway of Object.values(RUNWAYS)) {
      const start = runway.x;
      const end = runway.x + runway.length;
      if (x >= start - 60 && x <= end + 60) {
        const edge = Math.min((x - (start - 60)) / 60, ((end + 60) - x) / 60, 1);
        const flat = WORLD.groundBase + 8;
        y = flat + (y - flat) * (1 - Math.max(0, edge));
      }
    }
    return Math.min(y, WORLD.groundBase + 40);
  }

  /** The runway the plane is over right now, or null. */
  function runwayAt(x) {
    for (const [id, runway] of Object.entries(RUNWAYS)) {
      if (x >= runway.x && x <= runway.x + runway.length) return { id, ...runway };
    }
    return null;
  }

  /** The next ring the sortie still needs, or null. */
  function nextRing() {
    return rings.find((ring) => !ring.done) ?? null;
  }

  return {
    mission,
    missionList: MISSIONS,
    hills,
    villages,
    clouds,
    palms,
    rings,
    groundHeight,
    runwayAt,
    nextRing,
    /** The world is static; reset only clears the rings. */
    reset() {
      for (const ring of rings) ring.done = false;
    },
  };
}

/** Wind in px/s at world time t (seconds): steady breeze plus slow gusts. */
export function windAt(t) {
  return 14 + 22 * Math.sin(t / 47 * Math.PI * 2) + 8 * Math.sin(t / 13 * Math.PI * 2);
}
