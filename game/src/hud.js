// The instruments: everything the pilot needs is drawn on the canvas itself,
// in warm amber on dark glass, so the screenshots show a flown cockpit, not a
// web page. Altitude and speed are tapes on the left and right, the heading
// is a compass strip along the top, and fuel and damage are bars at the
// bottom, with the mission objective and the score up top.

import { FIELD, FONT, KMH_PER_PX_S, METRES_PER_PX, PALETTE, RUNWAYS } from './config.js';
import { planeHeading, planeSpeed } from './plane.js';
import { missionObjective } from './missions.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 233, 176, 0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

/** Altitude in metres above the ground below the plane. */
export function altitudeMetres(plane, groundY) {
  return Math.max(0, Math.round((groundY - plane.y) * METRES_PER_PX));
}

function drawTape(ctx, x, y, w, h, value, unit, label, format) {
  panel(ctx, x, y, w, h);
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = `600 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + 16);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `700 26px ${FONT}`;
  ctx.fillText(format(value), x + w / 2, y + 48);
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = `600 11px ${FONT}`;
  ctx.fillText(unit, x + w / 2, y + 66);
}

function drawCompass(ctx, heading, width) {
  const x0 = (FIELD.width - width) / 2;
  panel(ctx, x0, 10, width, 34);
  ctx.save();
  ctx.beginPath();
  roundRect(ctx, x0, 10, width, 34, 8);
  ctx.clip();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `700 13px ${FONT}`;
  ctx.textAlign = 'center';
  // Ticks every 30 degrees; the cardinals are named.
  for (let deg = 0; deg < 360; deg += 15) {
    let rel = deg - heading;
    while (rel > 180) rel -= 360;
    while (rel < -180) rel += 360;
    const px = x0 + width / 2 + (rel / 90) * (width / 2);
    if (px < x0 + 8 || px > x0 + width - 8) continue;
    const major = deg % 90 === 0;
    ctx.fillStyle = major ? PALETTE.hudAmber : PALETTE.hudMuted;
    ctx.fillRect(px - 0.5, 14, 1, major ? 12 : 7);
    if (major) {
      const name = deg === 0 ? 'N' : deg === 90 ? 'E' : deg === 180 ? 'S' : 'W';
      ctx.fillStyle = PALETTE.hudText;
      ctx.fillText(name, px, 40);
    }
  }
  // The lubber line: where the nose points.
  ctx.fillStyle = PALETTE.hudAmber;
  ctx.beginPath();
  ctx.moveTo(x0 + width / 2 - 6, 10);
  ctx.lineTo(x0 + width / 2 + 6, 10);
  ctx.lineTo(x0 + width / 2, 20);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `700 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`${String(Math.round(heading)).padStart(3, '0')}°`, x0 + width / 2, 58);
}

function drawBar(ctx, x, y, w, h, fraction, color, label, text) {
  panel(ctx, x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  roundRect(ctx, x + 8, y + 18, w - 16, 10, 5);
  ctx.fill();
  ctx.fillStyle = color;
  const fw = Math.max(0, Math.min(1, fraction)) * (w - 16);
  if (fw > 0) {
    roundRect(ctx, x + 8, y + 18, fw, 10, 5);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `700 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 10, y + 13);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w - 10, y + 13);
}

export function drawHud(ctx, plane, world, mission, timeSeconds, wind) {
  const groundY = world.groundHeight(plane.x);
  const altitude = altitudeMetres(plane, groundY);
  const speedKmh = Math.round(planeSpeed(plane) * KMH_PER_PX_S);
  const heading = planeHeading(plane);

  // Tapes: altitude left, speed right.
  drawTape(ctx, 14, 60, 96, 78, altitude, 'm ALT', 'ALTITUDE', (v) => String(v));
  drawTape(ctx, FIELD.width - 110, 60, 96, 78, speedKmh, 'km/h', 'AIRSPEED', (v) => String(v));

  // Compass strip.
  drawCompass(ctx, heading, 420);

  // Objective banner under the compass.
  const objective = missionObjective(mission, world);
  ctx.font = `600 14px ${FONT}`;
  const ow = ctx.measureText(objective).width + 28;
  panel(ctx, (FIELD.width - ow) / 2, 66, ow, 28);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `600 14px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(objective, FIELD.width / 2, 85);

  // Score and time, top right under the speed tape.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `700 20px ${FONT}`;
  ctx.fillText(`SCORE ${mission.score}`, FIELD.width - 14, 168);
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = `600 13px ${FONT}`;
  const minutes = Math.floor(timeSeconds / 60);
  const seconds = Math.floor(timeSeconds % 60);
  ctx.fillText(`TIME ${minutes}:${String(seconds).padStart(2, '0')}`, FIELD.width - 14, 188);

  // Rings progress, top left under the altitude tape.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `700 16px ${FONT}`;
  const rings = `RINGS ${mission.ringsDone}/${mission.ringsTotal}`;
  ctx.fillText(rings, 14, 168);
  if (mission.cargoPhase) {
    ctx.fillStyle = mission.cargoPhase === 'loaded' ? PALETTE.hudGreen : PALETTE.hudAmber;
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText(
      mission.cargoPhase === 'loaded' ? 'CARGO ABOARD' : 'CARGO WAITING AT KALIURANG',
      14, 188,
    );
  }

  // Fuel and damage bars along the bottom.
  const fuelColor = plane.fuel > 25 ? PALETTE.hudGreen : PALETTE.hudRed;
  drawBar(ctx, 14, FIELD.height - 52, 260, 38, plane.fuel / 100, fuelColor, 'FUEL', `${Math.round(plane.fuel)}%`);
  const damageColor = plane.damage < 50 ? PALETTE.hudAmber : PALETTE.hudRed;
  drawBar(ctx, FIELD.width - 274, FIELD.height - 52, 260, 38, plane.damage / 100, damageColor, 'DAMAGE', `${Math.round(plane.damage)}%`);

  // Throttle bar, bottom centre, with a flap light.
  const tw = 220;
  const tx = (FIELD.width - tw) / 2;
  panel(ctx, tx, FIELD.height - 52, tw, 38);
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = `700 11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('THR', tx + 10, FIELD.height - 39);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  roundRect(ctx, tx + 48, FIELD.height - 34, tw - 58, 10, 5);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudAmber;
  const thw = plane.throttle * (tw - 58);
  if (thw > 0) {
    roundRect(ctx, tx + 48, FIELD.height - 34, thw, 10, 5);
    ctx.fill();
  }
  ctx.fillStyle = plane.flaps ? PALETTE.hudGreen : PALETTE.hudMuted;
  ctx.font = `700 11px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(plane.flaps ? 'FLAPS' : '—', tx + tw - 10, FIELD.height - 39);

  // Wind readout, bottom centre above the throttle bar.
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = `600 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`WIND ${wind >= 0 ? 'E' : 'W'} ${Math.abs(Math.round(wind))} px/s`, FIELD.width / 2, FIELD.height - 60);

  // Low-fuel and damage warnings flash at the screen's heart.
  if (plane.fuel <= 25 && Math.floor(timeSeconds * 2) % 2 === 0) {
    ctx.fillStyle = PALETTE.hudRed;
    ctx.font = `700 22px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('LOW FUEL — FIND A RUNWAY', FIELD.width / 2, 130);
  } else if (plane.damage >= 70) {
    ctx.fillStyle = PALETTE.hudRed;
    ctx.font = `700 22px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('AIRFRAME CRITICAL', FIELD.width / 2, 130);
  }
}

/** The next-ring arrow: a small chevron at the screen edge pointing at the target. */
export function drawTargetArrow(ctx, camera, target) {
  if (!target) return;
  const sx = target.x - camera.x;
  const sy = target.y - camera.y;
  if (sx > 60 && sx < FIELD.width - 60 && sy > 60 && sy < FIELD.height - 60) return;
  const cx = Math.max(50, Math.min(FIELD.width - 50, sx));
  const cy = Math.max(90, Math.min(FIELD.height - 90, sy));
  const angle = Math.atan2(sy - cy, sx - cx);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = PALETTE.ring;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, -11);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-10, 11);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `700 12px ${FONT}`;
  ctx.textAlign = 'center';
  const dist = Math.round(Math.hypot(target.x - (camera.x + FIELD.width / 2), target.y - (camera.y + FIELD.height / 2)) * METRES_PER_PX);
  ctx.fillText(`${dist} m`, cx, cy + 26);
}
