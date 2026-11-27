// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between five screens: title,
// play, paused, mission complete and game over.
//
// ?seed=N fixes the world. ?shot=start|play|volcano|land|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot. ?mission=rings|cargo|volcano picks
// the sortie the title screen opens on.
import { BEST_KEY, MISSIONS, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_CRASHED, EVENT_DELIVERED, EVENT_FUEL_EMPTY, EVENT_LANDED, EVENT_PICKUP, EVENT_RING } from './world.js';
import { ACTION_CONFIRM, ACTION_MISSION_1, ACTION_MISSION_2, ACTION_MISSION_3, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_COMPLETE, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { freshState, stageShot } from './shots.js';
import { stepFlight } from './flight.js';
import { missionStep, timeBonus } from './missions.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const missionParam = params.get('mission');
const missionId = MISSIONS.some((m) => m.id === missionParam) ? missionParam : 'rings';

const canvas = document.getElementById('game');
const status = document.getElementById('status');

/** The mission a shot scene needs: land and volcano fly the Volcano Pass. */
function shotMission(name) {
  if (name === 'land' || name === 'volcano') return 'volcano';
  return 'rings';
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const world = createWorld(createRandom(seed), shotMission(name));
  const { state, screen, best } = stageShot(name, world);
  const renderer = createRenderer(canvas);
  let painted = 0;
  function paint() {
    renderer.draw(state, screen, best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const audio = createAudio();
  let world = createWorld(createRandom(seed), missionId);
  let state = freshState(world);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let warnedFuel = false;
  let warnedDamage = false;

  const renderer = createRenderer(canvas);

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startMission(missionIdToStart) {
    world = createWorld(createRandom(seed), missionIdToStart);
    state = freshState(world);
    warnedFuel = false;
    warnedDamage = false;
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    announce(`Flying ${world.mission.name}. ${world.mission.tagline}`);
  }

  function endGame(crashed, reason, detail) {
    if (crashed) {
      screen = SCREEN_OVER;
      state.crashReason = reason;
      state.crashDetail = detail;
      audio.crash();
      announce(`${reason}. Score ${state.mission.score}.`);
    } else {
      screen = SCREEN_COMPLETE;
      audio.delivered();
      announce(`Sortie complete. Score ${state.mission.score}.`);
    }
    if (state.mission.score > best) {
      best = state.mission.score;
      saveBest(best);
    }
  }

  function readControl() {
    return {
      pitch: input.pitch(),
      throttleUp: input.throttleUp(),
      throttleDown: input.throttleDown(),
      flaps: input.flapsHeld(),
      brake: input.brake(),
    };
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART && screen !== SCREEN_TITLE) {
      startMission(state.world.mission.id);
      return;
    }
    if (screen === SCREEN_TITLE) {
      if (actions & ACTION_MISSION_1) startMission('rings');
      else if (actions & ACTION_MISSION_2) startMission('cargo');
      else if (actions & ACTION_MISSION_3) startMission('volcano');
      else if (actions & ACTION_CONFIRM) startMission(world.mission.id);
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Flying.');
    } else if (actions & ACTION_CONFIRM && (screen === SCREEN_OVER || screen === SCREEN_COMPLETE)) {
      screen = SCREEN_TITLE;
      announce('Merapi Sky Courier. Pick a sortie.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) return;
    const events = stepFlight(state, readControl(), STEP);
    const missionEvents = missionStep(state.mission, state.world, events, state.lastLandingQuality);
    if (missionEvents & EVENT_RING) audio.ring();
    if (missionEvents & EVENT_PICKUP) audio.pickup();
    if (missionEvents & (EVENT_LANDED | EVENT_DELIVERED)) audio.landed();
    if (events & EVENT_FUEL_EMPTY) {
      audio.warning();
      announce('Fuel empty. Glide to a runway.');
    }
    if (!warnedFuel && state.plane.fuel <= 25 && state.plane.fuel > 0) {
      warnedFuel = true;
      audio.warning();
    }
    if (!warnedDamage && state.plane.damage >= 70) {
      warnedDamage = true;
      audio.warning();
    }
    if (events & EVENT_CRASHED) {
      endGame(true, 'CRASHED', 'The mountain wins this time.');
      return;
    }
    if (state.mission.finished) {
      state.mission.score += timeBonus(state.time);
      endGame(false);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    audio.unlock();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        step();
        accumulator -= STEP;
        if (screen !== SCREEN_PLAY) {
          accumulator = 0;
          break;
        }
      }
      audio.update(state.plane.throttle, Math.hypot(state.plane.vx, state.plane.vy), state.plane.onGround);
    } else {
      accumulator = 0;
      audio.update(0, 0, true);
    }
    // The camera chases the plane; the title screen rests on the home field.
    const plane = state.plane;
    state.camera.x = Math.max(0, Math.min(14000 - 1280, plane.x - 420));
    state.camera.y = 0;
    renderer.draw(state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting it fly unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  // Clicking a mission card on the title screen starts that sortie.
  canvas.addEventListener('click', () => {
    if (screen !== SCREEN_TITLE) return;
    const mouse = input.mouse();
    const cardW = 330;
    const gap = 24;
    const total = 3 * cardW + 2 * gap;
    let cx = (1280 - total) / 2;
    const rect = canvas.getBoundingClientRect();
    const mx = ((mouse.x / canvas.width) * 1280);
    const my = ((mouse.y / canvas.height) * 720);
    void rect;
    for (let i = 0; i < 3; i += 1) {
      if (mx >= cx && mx <= cx + cardW && my >= 250 && my <= 440) {
        startMission(MISSIONS[i].id);
        return;
      }
      cx += cardW + gap;
    }
  });

  announce('Merapi Sky Courier. Press 1, 2 or 3 to pick a sortie.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
