// The plane: a twin-prop bush plane with arcade flight physics that still
// rewards discipline. Thrust pushes along the nose, lift swings the velocity
// toward the nose once the wing is flying, gravity always pulls, and drag
// grows with speed. Below the stall speed the wing quits and the nose drops.
// Flaps buy lift and drag for landing; the airbrake buys drag alone.

import { PLANE, STEP } from './config.js';

export function createPlane(startX, startY, startFuel) {
  return {
    x: startX,
    y: startY,
    vx: 0,
    vy: 0,
    /** Nose angle, radians; 0 is east, positive is nose-down (screen y grows down). */
    angle: 0,
    throttle: 0,
    fuel: startFuel,
    damage: 0,
    /** True when the wheels are on a runway and the plane is rolling. */
    onGround: true,
    /** True while the flaps are out (Space held). */
    flaps: false,
    /** Seconds since the last terrain scrape (drives the shake). */
    scrapeTime: 99,
    /** Distance flown in px, for the odometer. */
    distance: 0,
  };
}

/** Clamp a value into [min, max]. */
function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

/**
 * Advance the plane one fixed step. `control` carries pitch (-1..1, positive is
 * nose-up), throttleUp/throttleDown booleans, flaps and brake booleans, and the
 * wind in px/s. Returns nothing; the caller reads the plane's fields.
 */
export function stepPlane(plane, control, wind, dt = STEP) {
  // Throttle: W/Up spools up, S/Down spools down (and doubles as airbrake).
  if (control.throttleUp) plane.throttle = clamp(plane.throttle + 0.9 * dt, 0, 1);
  if (control.throttleDown) plane.throttle = clamp(plane.throttle - 1.4 * dt, 0, 1);
  plane.flaps = control.flaps;

  const speed = Math.hypot(plane.vx, plane.vy);
  const flying = speed > PLANE.stallSpeed;
  const flapLift = plane.flaps ? 0.55 : 0;
  const effectiveStall = PLANE.stallSpeed * (plane.flaps ? 0.72 : 1);

  // Pitch: authority grows with speed, but the stick always answers a little.
  const authority = 0.35 + 0.65 * clamp(speed / 320, 0, 1);
  plane.angle += control.pitch * PLANE.pitchRate * authority * dt;

  // Below the stall the nose drops on its own; flaps soften the drop.
  if (!flying || speed < effectiveStall) {
    plane.angle += (0.9 - flapLift * 0.7) * dt * clamp(1 - speed / effectiveStall, 0, 1);
  }
  plane.angle = clamp(plane.angle, -1.15, 1.15);

  // Thrust along the nose.
  const thrust = plane.throttle * PLANE.thrust;
  plane.vx += Math.cos(plane.angle) * thrust * dt;
  plane.vy += Math.sin(plane.angle) * thrust * dt;

  // Gravity, lightened while the wing flies.
  const liftFactor = flying ? 0.42 : 1;
  plane.vy += PLANE.gravity * liftFactor * dt;

  // Wind pushes the whole plane sideways.
  plane.vx += wind * 0.12 * dt;

  // Drag: more with flaps and brake, less when clean and fast.
  let drag = PLANE.drag;
  if (plane.flaps) drag += 0.55;
  if (control.brake) drag += 0.9;
  const dragKeep = Math.max(0, 1 - drag * dt);
  plane.vx *= dragKeep;
  plane.vy *= dragKeep;

  // Lift swings the velocity toward the nose; the swing is the "flying" feel.
  // On the ground the plane rolls straight instead.
  if (!plane.onGround) {
    const align = (flying ? PLANE.alignRate : 0.7) * dt;
    const velAngle = Math.atan2(plane.vy, plane.vx);
    let diff = plane.angle - velAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const turn = clamp(diff, -align, align);
    const newAngle = velAngle + turn;
    const newSpeed = Math.hypot(plane.vx, plane.vy);
    plane.vx = Math.cos(newAngle) * newSpeed;
    plane.vy = Math.sin(newAngle) * newSpeed;
  }

  // Fuel: the gauge only falls while the engine is turning.
  if (plane.throttle > 0.02) {
    plane.fuel = Math.max(0, plane.fuel - (PLANE.fuelBase + plane.throttle * PLANE.fuelPerThrottle) * dt);
  }
  if (plane.fuel <= 0) plane.throttle = 0;

  plane.x += plane.vx * dt;
  plane.y += plane.vy * dt;
  plane.distance += Math.abs(plane.vx) * dt;
  plane.scrapeTime += dt;
}

/** True speed in px/s. */
export function planeSpeed(plane) {
  return Math.hypot(plane.vx, plane.vy);
}

/** Heading in degrees, clockwise from north: east is 090, south 180. The
 * velocity angle is measured from east, so it is rotated by 90 degrees. */
export function planeHeading(plane) {
  const deg = (Math.atan2(plane.vy, plane.vx) * 180) / Math.PI;
  return (((deg + 90) % 360) + 360) % 360;
}
