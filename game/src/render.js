// Everything the eye sees: a sunset sky over Java, the Merapi cone, terraced
// hills, villages, a river, two airfields, glowing sky rings, and the
// "Garuda Kencana" herself, drawn as a twin-prop bush plane with lit windows
// and a spinning prop. The title, pause, crash and complete screens live
// here too, so the screenshots show the game, not a web page.

import { FIELD, FONT, PALETTE, RUNWAYS, VOLCANO, WORLD } from './config.js';
import { drawHud, drawTargetArrow } from './hud.js';
import { planeSpeed } from './plane.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_COMPLETE = 'complete';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, camera, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  gradient.addColorStop(0, PALETTE.skyTop);
  gradient.addColorStop(0.45, PALETTE.skyMid);
  gradient.addColorStop(0.75, PALETTE.skyLow);
  gradient.addColorStop(1, '#f2b56b');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // The low sun, setting over the sea to the east.
  const sunX = FIELD.width - 210 - camera.x * 0.02;
  const sunY = 150;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  glow.addColorStop(0, PALETTE.sunGlow);
  glow.addColorStop(1, 'rgba(255, 190, 110, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 190, sunY - 190, 380, 380);
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 42, 0, Math.PI * 2);
  ctx.fill();
}

function drawClouds(ctx, world, camera, time) {
  ctx.fillStyle = 'rgba(255, 238, 214, 0.55)';
  for (const cloud of world.clouds) {
    const x = ((cloud.x + time * cloud.speed - camera.x) % (WORLD.width + 400)) - 200;
    const y = cloud.y;
    ctx.beginPath();
    ctx.ellipse(x, y, 64 * cloud.scale, 16 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 40 * cloud.scale, y + 6, 44 * cloud.scale, 13 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 42 * cloud.scale, y + 7, 38 * cloud.scale, 12 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFarRidge(ctx, camera) {
  // A hazy ridge far behind the hills, drawn from a slow sine so it parallaxes.
  ctx.fillStyle = PALETTE.farRidgeHaze;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.height);
  for (let sx = 0; sx <= FIELD.width; sx += 16) {
    const wx = camera.x * 0.25 + sx;
    const y = 470 - 90 * Math.sin(wx / 900) - 46 * Math.sin(wx / 430 + 2.1);
    ctx.lineTo(sx, y);
  }
  ctx.lineTo(FIELD.width, FIELD.height);
  ctx.closePath();
  ctx.fill();
}

function drawGround(ctx, world, camera) {
  // Near ground: terraced green slopes down to the bottom of the screen.
  ctx.beginPath();
  ctx.moveTo(0, FIELD.height);
  for (let sx = 0; sx <= FIELD.width; sx += 4) {
    ctx.lineTo(sx, world.groundHeight(camera.x + sx));
  }
  ctx.lineTo(FIELD.width, FIELD.height);
  ctx.closePath();
  const groundGrad = ctx.createLinearGradient(0, 380, 0, FIELD.height);
  groundGrad.addColorStop(0, PALETTE.ground);
  groundGrad.addColorStop(1, PALETTE.groundDark);
  ctx.fillStyle = groundGrad;
  ctx.fill();

  // Terrace contour lines follow the ground down the slopes.
  ctx.strokeStyle = PALETTE.terraceLine;
  ctx.lineWidth = 1.5;
  ctx.globalAlpha = 0.55;
  for (let level = 0; level < 4; level += 1) {
    ctx.beginPath();
    let started = false;
    for (let sx = 0; sx <= FIELD.width; sx += 4) {
      const gy = world.groundHeight(camera.x + sx) + 18 + level * 26;
      if (gy > FIELD.height) continue;
      if (!started) {
        ctx.moveTo(sx, gy);
        started = true;
      } else {
        ctx.lineTo(sx, gy);
      }
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // The river: a blue band where the ground dips low, east of the volcano.
  ctx.strokeStyle = PALETTE.river;
  ctx.lineWidth = 9;
  ctx.beginPath();
  let started = false;
  for (let sx = 0; sx <= FIELD.width; sx += 8) {
    const wx = camera.x + sx;
    if (wx < 11300 || wx > 12600) continue;
    const gy = world.groundHeight(wx) + 26;
    if (!started) {
      ctx.moveTo(sx, gy);
      started = true;
    } else {
      ctx.lineTo(sx, gy);
    }
  }
  ctx.stroke();
}

function drawVolcano(ctx, world, camera, time) {
  const peakX = VOLCANO.x - camera.x;
  if (peakX < -1300 || peakX > FIELD.width + 1300) return;
  const baseY = world.groundHeight(VOLCANO.x);
  // The cone.
  ctx.fillStyle = '#5a4a52';
  ctx.beginPath();
  ctx.moveTo(peakX - 1150, baseY + 40);
  ctx.lineTo(peakX - 90, VOLCANO.peakY + 30);
  ctx.lineTo(peakX + 90, VOLCANO.peakY + 30);
  ctx.lineTo(peakX + 1150, baseY + 40);
  ctx.closePath();
  ctx.fill();
  // Snow and ash on the peak.
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath();
  ctx.moveTo(peakX - 90, VOLCANO.peakY + 30);
  ctx.lineTo(peakX, VOLCANO.peakY - 8);
  ctx.lineTo(peakX + 90, VOLCANO.peakY + 30);
  ctx.lineTo(peakX + 46, VOLCANO.peakY + 52);
  ctx.lineTo(peakX, VOLCANO.peakY + 34);
  ctx.lineTo(peakX - 46, VOLCANO.peakY + 52);
  ctx.closePath();
  ctx.fill();
  // Smoke drifting off the crater, animated with time.
  for (let i = 0; i < 7; i += 1) {
    const t = ((time * 0.12 + i / 7) % 1);
    const sx = peakX + 10 + t * 150 - 30;
    const sy = VOLCANO.peakY - 10 - t * 130;
    const r = 12 + t * 34;
    ctx.fillStyle = `rgba(230, 225, 215, ${0.5 * (1 - t)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawVillages(ctx, world, camera) {
  for (const village of world.villages) {
    const vx = village.x - camera.x;
    if (vx < -200 || vx > FIELD.width + 200) continue;
    const gy = world.groundHeight(village.x);
    for (const house of village.houses) {
      const hx = vx + house.dx;
      const hy = gy - house.h;
      ctx.fillStyle = PALETTE.villageWall;
      ctx.fillRect(hx, hy, house.w, house.h);
      ctx.fillStyle = PALETTE.villageRoof;
      ctx.beginPath();
      ctx.moveTo(hx - 3, hy);
      ctx.lineTo(hx + house.w / 2, hy - 12);
      ctx.lineTo(hx + house.w + 3, hy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd98a';
      ctx.fillRect(hx + house.w / 2 - 3, hy + 8, 6, 8);
    }
  }
  // Palm trees along the low ground.
  ctx.strokeStyle = '#2f5d33';
  ctx.lineWidth = 3;
  for (const palm of world.palms) {
    const px = palm.x - camera.x;
    if (px < -40 || px > FIELD.width + 40) continue;
    const gy = world.groundHeight(palm.x);
    ctx.beginPath();
    ctx.moveTo(px, gy);
    ctx.quadraticCurveTo(px + palm.lean * 40, gy - palm.height * 0.6, px + palm.lean * 60, gy - palm.height);
    ctx.stroke();
    ctx.fillStyle = '#3e7a3f';
    for (let i = 0; i < 5; i += 1) {
      const a = -Math.PI / 2 + (i - 2) * 0.5 + palm.lean;
      ctx.beginPath();
      ctx.moveTo(px + palm.lean * 60, gy - palm.height);
      ctx.quadraticCurveTo(
        px + palm.lean * 60 + Math.cos(a) * 18, gy - palm.height + Math.sin(a) * 18 - 6,
        px + palm.lean * 60 + Math.cos(a) * 30, gy - palm.height + Math.sin(a) * 30 + 8,
      );
      ctx.quadraticCurveTo(
        px + palm.lean * 60 + Math.cos(a) * 14, gy - palm.height + Math.sin(a) * 14 + 4,
        px + palm.lean * 60, gy - palm.height,
      );
      ctx.fill();
    }
  }
}

function drawRunways(ctx, world, camera, time) {
  for (const [id, runway] of Object.entries(RUNWAYS)) {
    const rx = runway.x - camera.x;
    const ry = world.groundHeight(runway.x + runway.length / 2);
    if (rx + runway.length < 0 || rx > FIELD.width) continue;
    // The strip.
    ctx.fillStyle = PALETTE.runway;
    ctx.fillRect(rx, ry, runway.length, 12);
    // Centre dashes.
    ctx.fillStyle = PALETTE.runwayLine;
    for (let dx = 14; dx < runway.length - 14; dx += 44) {
      ctx.fillRect(rx + dx, ry + 5, 24, 2.5);
    }
    // Threshold bars.
    ctx.fillRect(rx + 6, ry + 2, 4, 8);
    ctx.fillRect(rx + runway.length - 10, ry + 2, 4, 8);
    // Name board.
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `700 15px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(runway.name, rx + 8, ry - 34);
    // Windsock: pole, cone, and the wind's direction.
    const sockX = rx + runway.length - 46;
    const sockY = ry - 44;
    ctx.strokeStyle = '#d8d2c0';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(sockX, ry);
    ctx.lineTo(sockX, sockY);
    ctx.stroke();
    const windAngle = Math.sin(time / 6) * 0.3 + (time % 2 < 1 ? 0.15 : -0.1);
    ctx.fillStyle = '#ff7a4d';
    ctx.save();
    ctx.translate(sockX, sockY);
    ctx.rotate(windAngle);
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(34, -3);
    ctx.lineTo(34, 3);
    ctx.lineTo(0, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // A small hangar at the west end.
    ctx.fillStyle = '#7a6a58';
    ctx.fillRect(rx + 10, ry - 30, 64, 30);
    ctx.fillStyle = '#5d5142';
    ctx.beginPath();
    ctx.moveTo(rx + 4, ry - 30);
    ctx.quadraticCurveTo(rx + 42, ry - 52, rx + 80, ry - 30);
    ctx.closePath();
    ctx.fill();
    void id;
  }
}

function drawRings(ctx, world, camera, time) {
  for (const ring of world.rings) {
    const rx = ring.x - camera.x;
    const ry = ring.y;
    if (rx < -120 || rx > FIELD.width + 120) continue;
    const pulse = 1 + 0.05 * Math.sin(time * 3 + ring.index);
    ctx.save();
    ctx.translate(rx, ry);
    ctx.scale(pulse, pulse);
    ctx.strokeStyle = ring.done ? PALETTE.ringDone : PALETTE.ring;
    ctx.lineWidth = 7;
    ctx.shadowColor = ring.done ? 'rgba(125, 220, 138, 0.8)' : PALETTE.ringGlow;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.stroke();
    // Chevrons show the way through.
    ctx.fillStyle = ring.done ? PALETTE.ringDone : PALETTE.ring;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 16 + 8, -6);
      ctx.lineTo(i * 16 + 16, 0);
      ctx.lineTo(i * 16 + 8, 6);
      ctx.lineTo(i * 16 + 12, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    if (!ring.done) {
      ctx.fillStyle = PALETTE.hudText;
      ctx.font = `700 13px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`RING ${ring.index + 1}`, rx, ry - 60);
    }
  }
}

function drawPlane(ctx, plane, time) {
  const px = plane.x;
  const py = plane.y;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(plane.angle);
  // Soft shadow on the ground below when low.
  ctx.restore();
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(plane.angle);
  // Tailplane and fin.
  ctx.fillStyle = PALETTE.planeDark;
  ctx.beginPath();
  ctx.moveTo(-30, -2);
  ctx.lineTo(-44, -16);
  ctx.lineTo(-36, -16);
  ctx.lineTo(-24, -4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.planeTrim;
  ctx.beginPath();
  ctx.moveTo(-26, -4);
  ctx.lineTo(-38, -22);
  ctx.lineTo(-30, -22);
  ctx.lineTo(-18, -4);
  ctx.closePath();
  ctx.fill();
  // Far wing (darker, behind the fuselage).
  ctx.fillStyle = '#b98a2e';
  ctx.beginPath();
  ctx.moveTo(-6, 2);
  ctx.lineTo(10, 26);
  ctx.lineTo(20, 26);
  ctx.lineTo(8, 0);
  ctx.closePath();
  ctx.fill();
  // Fuselage: a long rounded body.
  const bodyGrad = ctx.createLinearGradient(0, -12, 0, 10);
  bodyGrad.addColorStop(0, '#f2cd72');
  bodyGrad.addColorStop(0.55, PALETTE.planeBody);
  bodyGrad.addColorStop(1, '#c08a2e');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-34, -4);
  ctx.quadraticCurveTo(-30, -13, -8, -12);
  ctx.quadraticCurveTo(18, -12, 30, -4);
  ctx.quadraticCurveTo(33, 0, 28, 4);
  ctx.quadraticCurveTo(0, 10, -28, 6);
  ctx.quadraticCurveTo(-36, 4, -34, -4);
  ctx.closePath();
  ctx.fill();
  // Red cheatline along the fuselage.
  ctx.fillStyle = PALETTE.planeTrim;
  ctx.fillRect(-30, 0, 58, 2.5);
  // Lit windows.
  ctx.fillStyle = PALETTE.planeGlass;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(-14 + i * 10, -6, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Cockpit glass.
  ctx.fillStyle = '#9fd8f2';
  ctx.beginPath();
  ctx.moveTo(14, -11);
  ctx.quadraticCurveTo(24, -10, 27, -4);
  ctx.lineTo(16, -4);
  ctx.closePath();
  ctx.fill();
  // Registration on the tail.
  ctx.fillStyle = '#5d3a08';
  ctx.font = `700 8px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('PK-RNI', -24, -8);
  // Near wing.
  ctx.fillStyle = '#d9a83e';
  ctx.beginPath();
  ctx.moveTo(-8, 2);
  ctx.lineTo(4, -24);
  ctx.lineTo(14, -22);
  ctx.lineTo(8, 2);
  ctx.closePath();
  ctx.fill();
  // Spinning prop at the nose: a blurred disc and two blades.
  const spin = time * 28;
  ctx.fillStyle = PALETTE.prop;
  ctx.beginPath();
  ctx.ellipse(32, -2, 4, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240, 244, 250, 0.9)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(32 + Math.cos(spin) * 24, -2 + Math.sin(spin) * 24);
  ctx.lineTo(32 - Math.cos(spin) * 24, -2 - Math.sin(spin) * 24);
  ctx.stroke();
  ctx.fillStyle = '#3a3f4a';
  ctx.beginPath();
  ctx.arc(32, -2, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Landing gear when slow or on the ground.
  if (plane.onGround || planeSpeed(plane) < 220) {
    ctx.strokeStyle = '#2c2f36';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-12, 8);
    ctx.lineTo(-12, 16);
    ctx.moveTo(12, 8);
    ctx.lineTo(12, 16);
    ctx.stroke();
    ctx.fillStyle = '#22242a';
    ctx.beginPath();
    ctx.arc(-12, 18, 4.5, 0, Math.PI * 2);
    ctx.arc(12, 18, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTitle(ctx, world, best) {
  ctx.fillStyle = 'rgba(12, 16, 30, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudAmber;
  ctx.font = `700 20px ${FONT}`;
  ctx.fillText('M E R A P I   A I R   P O S T   P R E S E N T S', FIELD.width / 2, 96);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 64px ${FONT}`;
  ctx.fillText('MERAPI SKY COURIER', FIELD.width / 2, 168);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 18px ${FONT}`;
  ctx.fillText('Fly the volcano run. Mind the fuel. Bring her home.', FIELD.width / 2, 200);
  // Mission cards.
  const cards = world.missionList;
  const cardW = 330;
  const gap = 24;
  const total = cards.length * cardW + (cards.length - 1) * gap;
  let cx = (FIELD.width - total) / 2;
  cards.forEach((mission, i) => {
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, cx, 250, cardW, 190, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 233, 176, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.hudAmber;
    ctx.font = `700 15px ${FONT}`;
    ctx.fillText(`${i + 1} — ${mission.name}`, cx + cardW / 2, 284);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `400 14px ${FONT}`;
    const words = mission.tagline.split(' ');
    let line = '';
    let ly = 312;
    for (const word of words) {
      if (ctx.measureText(`${line} ${word}`).width > cardW - 40) {
        ctx.fillText(line.trim(), cx + cardW / 2, ly);
        line = word;
        ly += 20;
      } else {
        line += ` ${word}`;
      }
    }
    ctx.fillText(line.trim(), cx + cardW / 2, ly);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText(`Rings: ${mission.rings.length}   Fuel: ${mission.startFuel}%`, cx + cardW / 2, 408);
    cx += cardW + gap;
  });
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `600 16px ${FONT}`;
  ctx.fillText('Press 1, 2 or 3 to pick a sortie — or click a card. Space starts.', FIELD.width / 2, 480);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `400 14px ${FONT}`;
  ctx.fillText('W/S throttle · A/D pitch · F flaps · P pause · M mute · R restart', FIELD.width / 2, 512);
  if (best > 0) {
    ctx.fillStyle = PALETTE.hudAmber;
    ctx.font = `700 16px ${FONT}`;
    ctx.fillText(`BEST SCORE ${best}`, FIELD.width / 2, 548);
  }
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(12, 16, 30, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 54px ${FONT}`;
  ctx.fillText('PAUSED', FIELD.width / 2, 340);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 17px ${FONT}`;
  ctx.fillText('Press P or Space to keep flying', FIELD.width / 2, 380);
}

function drawOver(ctx, state, best) {
  ctx.fillStyle = 'rgba(20, 8, 8, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudRed;
  ctx.font = `700 54px ${FONT}`;
  ctx.fillText(state.crashReason ?? 'CRASHED', FIELD.width / 2, 300);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `600 18px ${FONT}`;
  ctx.fillText(state.crashDetail ?? 'The mountain wins this time.', FIELD.width / 2, 336);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 26px ${FONT}`;
  ctx.fillText(`SCORE ${state.mission.score}`, FIELD.width / 2, 392);
  ctx.fillStyle = PALETTE.hudAmber;
  ctx.font = `600 16px ${FONT}`;
  ctx.fillText(`BEST ${best}`, FIELD.width / 2, 424);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 16px ${FONT}`;
  ctx.fillText('Press Space or R to fly again', FIELD.width / 2, 470);
}

function drawComplete(ctx, state, best) {
  ctx.fillStyle = 'rgba(10, 22, 14, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudGreen;
  ctx.font = `700 50px ${FONT}`;
  ctx.fillText('SORTIE COMPLETE', FIELD.width / 2, 280);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 20px ${FONT}`;
  ctx.fillText(state.mission.finishReason, FIELD.width / 2, 318);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `400 17px ${FONT}`;
  ctx.fillText(`Rings flown: ${state.mission.ringsDone}   Landings: ${state.mission.landings}   Best landing: +${state.mission.bestLanding}`, FIELD.width / 2, 356);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 30px ${FONT}`;
  ctx.fillText(`SCORE ${state.mission.score}`, FIELD.width / 2, 404);
  ctx.fillStyle = PALETTE.hudAmber;
  ctx.font = `600 16px ${FONT}`;
  ctx.fillText(`BEST ${best}`, FIELD.width / 2, 438);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 16px ${FONT}`;
  ctx.fillText('Press Space to fly another sortie', FIELD.width / 2, 484);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = FIELD.width;
    canvas.height = FIELD.height;
    canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
    canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
  }
  resize();
  window.addEventListener('resize', resize);

  return {
    draw(state, screen, best) {
      const { plane, world, mission, camera, timeSeconds, wind } = state;
      ctx.save();
      // A gentle shake while the plane is damaged or scraping.
      if (screen === SCREEN_PLAY && plane.damage > 55) {
        const shake = (plane.damage - 55) / 45 * 2.5;
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      }
      drawSky(ctx, camera, timeSeconds);
      drawClouds(ctx, world, camera, timeSeconds);
      drawFarRidge(ctx, camera);
      drawVolcano(ctx, world, camera, timeSeconds);
      drawGround(ctx, world, camera);
      drawVillages(ctx, world, camera);
      drawRunways(ctx, world, camera, timeSeconds);
      drawRings(ctx, world, camera, timeSeconds);
      // The plane, in world space.
      ctx.save();
      ctx.translate(-camera.x, -camera.y);
      drawPlane(ctx, plane, timeSeconds);
      ctx.restore();
      if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
        drawTargetArrow(ctx, camera, world.nextRing() ?? null);
        drawHud(ctx, plane, world, mission, timeSeconds, wind);
      }
      if (screen === SCREEN_TITLE) drawTitle(ctx, world, best);
      else if (screen === SCREEN_PAUSED) drawPaused(ctx);
      else if (screen === SCREEN_OVER) drawOver(ctx, state, best);
      else if (screen === SCREEN_COMPLETE) drawComplete(ctx, state, best);
      ctx.restore();
    },
  };
}
