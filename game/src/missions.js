// The three sorties: what the pilot has to do, in what order, and what it
// pays. A mission is a small state machine over the world's rings and
// runways; it only reads the plane and the world and reports events.

import { LANDING, RING, RUNWAYS } from './config.js';
import { EVENT_DELIVERED, EVENT_LANDED, EVENT_PICKUP, EVENT_RING } from './world.js';

export function createMission(world) {
  const mission = world.mission;
  return {
    id: mission.id,
    name: mission.name,
    tagline: mission.tagline,
    ringsTotal: world.rings.length,
    ringsDone: 0,
    /** Cargo sortie: 'loaded' from take-off when the cargo starts aboard. */
    cargoPhase: mission.startsLoaded ? 'loaded' : (mission.pickupRunway ? 'fly-to-pickup' : null),
    landedAt: null,
    finished: false,
    finishReason: '',
    score: 0,
    landings: 0,
    bestLanding: 0,
    timeSeconds: 0,
  };
}

/** One line the HUD shows as the current objective. */
export function missionObjective(state, world) {
  if (state.finished) return state.finishReason;
  if (state.cargoPhase === 'fly-to-pickup') {
    return `Land at ${RUNWAYS.kaliurang.name} to load the cargo`;
  }
  if (state.cargoPhase === 'loaded') {
    return `Cargo aboard — deliver it to ${RUNWAYS.parangtritis.name}`;
  }
  const next = world.nextRing();
  if (next) {
    const remaining = world.rings.length - state.ringsDone;
    return `Fly through ring ${next.index + 1} of ${world.rings.length} (${remaining} left)`;
  }
  const landAfter = world.mission.landAfter;
  if (landAfter) return `Now land at ${RUNWAYS[landAfter].name}`;
  return 'Sortie complete — land anywhere safe';
}

/**
 * Check ring passes and landing completions. `events` is the bitmask the
 * caller built this step (ring pass, landing, pickup, delivery). Returns the
 * events that matter to the mission, with score already added.
 */
export function missionStep(state, world, events, landingQuality) {
  let out = 0;
  if (events & EVENT_RING) {
    state.ringsDone += 1;
    state.score += RING.points;
    out |= EVENT_RING;
  }
  if (events & EVENT_PICKUP) {
    state.cargoPhase = 'loaded';
    state.score += LANDING.pickupPoints;
    out |= EVENT_PICKUP;
  }
  if (events & EVENT_LANDED) {
    state.landings += 1;
    const quality = Math.max(0, Math.min(1, landingQuality));
    const bonus = Math.round(LANDING.points * (0.4 + 0.6 * quality));
    state.score += bonus;
    state.bestLanding = Math.max(state.bestLanding, bonus);
    state.landedAt = world.mission.landAfter ?? 'field';
    out |= EVENT_LANDED;
    if (events & EVENT_DELIVERED) {
      state.cargoPhase = 'delivered';
      state.score += LANDING.deliveryPoints;
      out |= EVENT_DELIVERED;
    }
    // A sortie ends when its last demand is met on the ground.
    const ringsDone = state.ringsDone >= world.rings.length;
    const cargoDone = state.cargoPhase === 'delivered';
    const needsLanding = world.mission.landAfter !== null && world.mission.landAfter !== undefined;
    if (state.id === 'rings' && ringsDone) {
      state.finished = true;
      state.finishReason = 'Ring Run complete!';
    } else if (state.id === 'cargo' && cargoDone) {
      state.finished = true;
      state.finishReason = 'Cargo delivered!';
    } else if (state.id === 'volcano' && ringsDone && needsLanding) {
      state.finished = true;
      state.finishReason = 'Volcano Pass complete!';
    }
  }
  return out;
}

/** Time bonus when a sortie ends: faster is worth more, capped. */
export function timeBonus(seconds) {
  if (seconds <= 90) return 150;
  if (seconds <= 150) return 100;
  if (seconds <= 210) return 50;
  return 0;
}
