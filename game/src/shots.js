// The screenshot scenes behind ?shot=start|play|volcano|land|end. Each one
// plays the real rules forward from a fresh world for a fixed time, steered
// by a simple autopilot (aim the nose at the next ring or the runway, hold a
// cruise speed, flare for landing), so the frame is what a short game really
// looks like and the same seed always gives the same frame.

import { FIELD, PLANE, RUNWAYS, STEP, WORLD } from './config.js';
import { createPlane, planeSpeed } from './plane.js';
import { createMission, missionStep, timeBonus } from './missions.js';
import { currentTarget, stepFlight } from './flight.js';
import { EVENT_CRASHED, EVENT_DELIVERED, EVENT_LANDED, EVENT_PICKUP, EVENT_RING } from './world.js';
import { SCREEN_COMPLETE, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Cruise speed the autopilot holds between rings, px/s. */
const CRUISE_SPEED = 300;
/** Final-approach speed, px/s. */
const APPROACH_SPEED = 205;

/**
 * The autopilot: one control object per step. It aims the nose at the next
 * target, holds a cruise speed, and puts the flaps out on final approach.
 */
function autopilotControl(state) {
  const plane = state.plane;
  const control = { pitch: 0, throttleUp: false, throttleDown: false, flaps: false, brake: false };
  const speed = planeSpeed(plane);

  if (plane.onGround) {
    // Rolling: full throttle, rotate once the wings are flying.
    control.throttleUp = true;
    control.pitch = speed > PLANE.liftOffSpeed * 0.85 ? -1 : 0;
    return control;
  }

  const target = currentTarget(state);
  const targetSpeed = target && target.kind === 'runway' ? APPROACH_SPEED : CRUISE_SPEED;
  if (speed < targetSpeed - 15) control.throttleUp = true;
  else if (speed > targetSpeed + 25) control.throttleDown = true;

  if (target) {
    // Climb out first when far from the target: until the plane has height
    // above the ground, aim at a point just ahead at a safe height — a
    // distant target's angle is nearly level, and a slow plane flown level
    // straight off the runway sinks into the rising hill in front of it.
    // The near aim point makes the climb steep; once the plane is high, it
    // aims at the target itself. Close in (final approach, or the ring
    // itself) the plane aims straight at the target: landing IS the descent,
    // and a ring is threaded, not climbed over.
    const groundY = state.world.groundHeight(plane.x);
    const alt = groundY - plane.y;
    const minAlt = speed < 260 ? 220 : 130;
    const distToTarget = Math.abs(target.x - plane.x);
    let aimX = target.x;
    let aimY = target.y;
    // Look ahead, not just down: the ground 600 px in front of the plane is
    // what it is about to hit, and a volcano slope rises faster than a
    // descending plane can climb out of. Trigger the climb while there is
    // still room.
    const aheadGroundY = state.world.groundHeight(plane.x + 600);
    const altAhead = aheadGroundY - plane.y;
    if ((alt < minAlt || altAhead < minAlt) && distToTarget > 1200) {
      const aheadX = plane.x + 600;
      aimX = aheadX;
      aimY = Math.min(target.y, aheadGroundY - minAlt);
    }
    // Desired flight-path angle to the aim point, in screen coords.
    const dx = aimX - plane.x;
    const dy = aimY - plane.y;
    const desired = Math.atan2(dy, dx);
    let error = desired - plane.angle;
    while (error > Math.PI) error -= Math.PI * 2;
    while (error < -Math.PI) error += Math.PI * 2;
    // Pitch +1 dives (angle grows); -1 climbs. Steer the nose onto the line.
    control.pitch = Math.max(-1, Math.min(1, error * 2.4));
    if (target.kind === 'runway') {
      const dist = Math.abs(dx);
      if (dist < 1000 && plane.y > target.y - 280) {
        control.flaps = true;
        if (speed > 250) control.brake = true;
      }
    }
  }
  return control;
}

/** A careless pilot: full throttle, late turns, no flaps — for the end scene. */
function carelessControl(state) {
  const plane = state.plane;
  const control = { pitch: 0, throttleUp: true, throttleDown: false, flaps: false, brake: false };
  if (plane.onGround) {
    control.pitch = planeSpeed(plane) > PLANE.liftOffSpeed * 0.85 ? -1 : 0;
    return control;
  }
  const target = currentTarget(state);
  if (target) {
    const dx = target.x - plane.x;
    const dy = target.y - plane.y;
    const desired = Math.atan2(dy, dx);
    let error = desired - plane.angle;
    while (error > Math.PI) error -= Math.PI * 2;
    while (error < -Math.PI) error += Math.PI * 2;
    // Reacts late and overcorrects: half the gain, a dead zone, and a lag.
    if (Math.abs(error) > 0.25) control.pitch = Math.max(-1, Math.min(1, error * 1.1));
  }
  return control;
}

/** A fresh flight state for the given mission, sitting on its start runway. */
export function freshState(world) {
  const runway = RUNWAYS[world.mission.startRunway];
  const startX = runway.x + 80;
  const startY = world.groundHeight(startX) - 10;
  const plane = createPlane(startX, startY, world.mission.startFuel);
  const mission = createMission(world);
  return {
    plane,
    world,
    mission,
    time: 0,
    wind: 0,
    fuelEmptyAnnounced: false,
    lastLandingQuality: 0,
    crashReason: null,
    crashDetail: null,
    camera: { x: 0, y: 0 },
    get timeSeconds() {
      return this.time;
    },
  };
}

function updateCamera(state) {
  const plane = state.plane;
  state.camera.x = Math.max(0, Math.min(WORLD.width - FIELD.width, plane.x - 420));
  state.camera.y = 0;
}

/** Run the simulation forward, applying `control` each step, until `until` says stop. */
function simulate(state, controlFn, maxSeconds, until) {
  const maxSteps = Math.floor(maxSeconds / STEP);
  for (let i = 0; i < maxSteps; i += 1) {
    const events = stepFlight(state, controlFn(state), STEP);
    missionStep(state.mission, state.world, events, state.lastLandingQuality);
    if (events & EVENT_CRASHED) {
      state.crashReason = 'CRASHED';
      state.crashDetail = 'The mountain wins this time.';
      return 'crashed';
    }
    if (state.mission.finished) return 'finished';
    if (until && until(state)) return 'reached';
  }
  return 'timeout';
}

/**
 * Set the world to the named scene and return the state to draw and the
 * screen to draw over it. Scenes: start (take-off roll), play (ring run),
 * volcano (the Merapi gap), land (final approach and touchdown), end (a
 * careless pilot, for the crash screen).
 */
export function stageShot(name, world) {
  world.reset();
  const state = freshState(world);
  if (name === 'play') {
    simulate(state, autopilotControl, 26, null);
    updateCamera(state);
    return { state, screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'volcano') {
    simulate(state, autopilotControl, 90, (s) => s.plane.x > 9200);
    updateCamera(state);
    return { state, screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'land') {
    const outcome = simulate(state, autopilotControl, 200, (s) => s.plane.onGround && s.plane.x > 12000);
    updateCamera(state);
    if (outcome === 'finished' || state.mission.finished) {
      if (!state.mission.finished) {
        state.mission.score += timeBonus(state.time);
        state.mission.finished = true;
        state.mission.finishReason = 'Volcano Pass complete!';
      }
      return { state, screen: SCREEN_COMPLETE, best: state.mission.score };
    }
    return { state, screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    simulate(state, carelessControl, 120, null);
    updateCamera(state);
    if (!state.crashReason) {
      state.crashReason = 'OUT OF FUEL';
      state.crashDetail = 'The gauge never lies. It hit zero over the hills.';
    }
    return { state, screen: SCREEN_OVER, best: 0 };
  }
  // Default: the take-off scene.
  simulate(state, autopilotControl, 5, null);
  updateCamera(state);
  return { state, screen: SCREEN_TITLE, best: 0 };
}
