// The shared simulation step: one fixed step of flight, terrain, rings and
// landings. Both the live game (main.js) and the screenshot autopilot
// (shots.js) run the world through this function, so a screenshot frame is a
// frame the real rules really produced.

import { PLANE, RUNWAYS, WORLD } from './config.js';
import { planeSpeed, stepPlane } from './plane.js';
import { EVENT_CRASHED, EVENT_DELIVERED, EVENT_FUEL_EMPTY, EVENT_LANDED, EVENT_PICKUP, EVENT_RING, windAt } from './world.js';

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

/**
 * Advance one fixed step. `state` carries { plane, world, mission, time }.
 * `control` carries { pitch, throttleUp, throttleDown, flaps, brake }.
 * Returns a bitmask of events (see world.js) and, on a landing, the landing
 * quality (0-1) on `state.lastLandingQuality`.
 */
export function stepFlight(state, control, dt) {
  const { plane, world } = state;
  let events = 0;

  const wind = windAt(state.time);
  state.wind = wind;

  if (plane.onGround) {
    // Rolling on the runway: throttle drives the wheels, the stick is the
    // elevator — pull back past lift-off speed and she flies.
    if (control.throttleUp) plane.throttle = clamp(plane.throttle + 0.9 * dt, 0, 1);
    if (control.throttleDown) plane.throttle = clamp(plane.throttle - 1.4 * dt, 0, 1);
    plane.flaps = control.flaps;
    plane.vx += (plane.throttle * PLANE.thrust * 0.55 - plane.vx * 0.35) * dt;
    plane.vx = Math.max(0, plane.vx);
    plane.vy = 0;
    const groundY = world.groundHeight(plane.x);
    plane.y = groundY - 10;
    plane.x += plane.vx * dt;
    plane.angle += control.pitch * PLANE.pitchRate * 0.5 * dt;
    plane.angle = clamp(plane.angle, -0.6, 0.35);
    if (plane.fuel > 0) {
      plane.fuel = Math.max(0, plane.fuel - (PLANE.fuelBase + plane.throttle * PLANE.fuelPerThrottle) * dt * 0.5);
    }
    if (plane.vx > PLANE.liftOffSpeed && plane.angle < -0.1) {
      plane.onGround = false;
      plane.y -= 4;
    }
  } else {
    // Airborne: the full flight model lives in plane.js.
    stepPlane(plane, control, wind, dt);

    // Ceiling and world edges.
    if (plane.y < 30) {
      plane.y = 30;
      if (plane.vy < 0) plane.vy = 0;
    }
    if (plane.x < 40) {
      plane.x = 40;
      if (plane.vx < 0) plane.vx = Math.abs(plane.vx) * 0.5;
    }
    if (plane.x > WORLD.width - 40) {
      plane.x = WORLD.width - 40;
      if (plane.vx > 0) plane.vx = -Math.abs(plane.vx) * 0.5;
    }

    // Ground contact: the belly is 10 px below the plane's centre.
    const groundY = world.groundHeight(plane.x);
    if (plane.y + 10 >= groundY) {
      const runway = world.runwayAt(plane.x);
      const sink = plane.vy;
      const speed = planeSpeed(plane);
      const gentle = sink < PLANE.landMaxSink && Math.abs(plane.angle) < PLANE.landMaxPitch && speed < 400;
      if (runway && gentle) {
        // Touchdown: wheels on the strip, rolling.
        plane.onGround = true;
        plane.y = groundY - 10;
        plane.vy = 0;
        plane.vx *= 0.92;
        plane.angle = 0;
        state.lastLandingQuality = sink <= PLANE.greaseSink ? 1 : clamp(1 - sink / PLANE.landMaxSink, 0, 1);
        events |= EVENT_LANDED;
        // Cargo business happens on the ground, at the right field.
        if (state.mission.cargoPhase === 'fly-to-pickup' && runway.id === 'kaliurang') {
          events |= EVENT_PICKUP;
        }
        if (state.mission.cargoPhase === 'loaded' && runway.id === 'parangtritis') {
          events |= EVENT_DELIVERED;
        }
      } else {
        // A hit: the mountain, a terrace, or a landing far too hard.
        const impact = Math.max(sink, speed * 0.5);
        plane.damage += PLANE.crashDamageBase * (0.5 + impact / 320);
        plane.scrapeTime = 0;
        if (plane.damage >= PLANE.maxDamage) {
          plane.damage = PLANE.maxDamage;
          events |= EVENT_CRASHED;
        } else {
          // A scrape: bounce off, slower and lower, with a shake.
          plane.vy = -Math.abs(plane.vy) * 0.35;
          plane.vx *= 0.65;
          plane.y = groundY - 12;
        }
      }
    }

    // Rings: only while airborne, and only the next one counts.
    const next = world.nextRing();
    if (next) {
      const dx = plane.x - next.x;
      const dy = plane.y - next.y;
      if (dx * dx + dy * dy < 58 * 58) {
        next.done = true;
        plane.fuel = Math.min(100, plane.fuel + PLANE.ringFuel);
        events |= EVENT_RING;
      }
    }
  }

  // Fuel empty is an event once, when the gauge first hits zero.
  if (plane.fuel <= 0 && !state.fuelEmptyAnnounced) {
    state.fuelEmptyAnnounced = true;
    events |= EVENT_FUEL_EMPTY;
  }

  state.time += dt;
  return events;
}

/** The runway a plane sitting on the ground is rolling on, or null. */
export function groundRunway(state) {
  if (!state.plane.onGround) return null;
  return state.world.runwayAt(state.plane.x);
}

/** Where the plane should be heading next: the next ring, or the landing field. */
export function currentTarget(state) {
  const next = state.world.nextRing();
  if (next) return { x: next.x, y: next.y, kind: 'ring' };
  const mission = state.world.mission;
  if (mission.landAfter) {
    // Aim at the touchdown zone: just inside the near end of the runway, at
    // ground level. Aiming at the runway's centre lets the plane fly past it
    // while still airborne, and then the target sits behind the plane — the
    // autopilot tries to turn back, stalls, and dives into the ground.
    const runway = RUNWAYS[mission.landAfter];
    const touchX = runway.x + 200;
    return { x: touchX, y: state.world.groundHeight(touchX) - 5, kind: 'runway' };
  }
  if (state.mission.cargoPhase === 'fly-to-pickup') {
    const runway = RUNWAYS.kaliurang;
    const touchX = runway.x + 200;
    return { x: touchX, y: state.world.groundHeight(touchX) - 5, kind: 'runway' };
  }
  // No more demands: land at the nearest safe field, the coast strip, rather
  // than flying on into the edge of the world.
  const runway = RUNWAYS.parangtritis;
  const touchX = runway.x + 200;
  return { x: touchX, y: state.world.groundHeight(touchX) - 5, kind: 'runway' };
}
