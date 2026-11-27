// Synthesised sound, no audio files: a low engine drone whose pitch follows
// the throttle, wind noise that grows with speed, and short chimes for rings,
// landings and warnings. Everything is WebAudio oscillators and filtered
// noise, started on the first user gesture (browsers demand one).

import { AUDIO } from './config.js';

export function createAudio() {
  let context = null;
  let engineOsc = null;
  let engineGain = null;
  let windSource = null;
  let windGain = null;
  let windFilter = null;
  let muted = false;
  let started = false;

  function ensure() {
    if (started) return;
    started = true;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      context = new AudioContext();
      // Engine: two detuned saws through a low-pass, quiet underneath the game.
      engineOsc = context.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = AUDIO.engineBase;
      const engineOsc2 = context.createOscillator();
      engineOsc2.type = 'sawtooth';
      engineOsc2.frequency.value = AUDIO.engineBase * 1.5;
      engineGain = context.createGain();
      engineGain.gain.value = 0;
      const engineFilter = context.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 420;
      engineOsc.connect(engineFilter);
      engineOsc2.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(context.destination);
      engineOsc.start();
      engineOsc2.start();
      // Wind: looped noise through a band-pass, louder the faster you fly.
      const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      windSource = context.createBufferSource();
      windSource.buffer = buffer;
      windSource.loop = true;
      windFilter = context.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 600;
      windFilter.Q.value = 0.6;
      windGain = context.createGain();
      windGain.gain.value = 0;
      windSource.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(context.destination);
      windSource.start();
    } catch {
      context = null;
    }
  }

  /** A short chime: a sine that rises and falls. `notes` are frequencies. */
  function chime(notes, seconds = 0.09, type = 'sine', volume = 0.16) {
    if (!context || muted) return;
    ensure();
    if (!context) return;
    let when = context.currentTime;
    for (const freq of notes) {
      const osc = context.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0, when);
      gain.gain.linearRampToValueAtTime(volume, when + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, when + seconds);
      osc.connect(gain);
      gain.connect(context.destination);
      osc.start(when);
      osc.stop(when + seconds + 0.05);
      when += seconds * 0.9;
    }
  }

  return {
    /** Call from any user gesture; browsers need one before sound may play. */
    unlock() {
      ensure();
      if (context && context.state === 'suspended') context.resume().catch(() => {});
    },
    /** Every frame: engine follows the throttle, wind follows the speed. */
    update(throttle, speed, onGround) {
      if (!context || muted) return;
      const target = onGround ? 0.015 : 0.02 + throttle * 0.075;
      engineGain.gain.setTargetAtTime(target, context.currentTime, 0.12);
      if (engineOsc) {
        engineOsc.frequency.setTargetAtTime(
          AUDIO.engineBase + throttle * AUDIO.enginePerThrottle,
          context.currentTime, 0.1,
        );
      }
      windGain.gain.setTargetAtTime(Math.min(0.09, speed / 9000), context.currentTime, 0.2);
      windFilter.frequency.setTargetAtTime(400 + speed * 1.4, context.currentTime, 0.2);
    },
    ring() {
      chime([880, 1318]);
    },
    pickup() {
      chime([659, 988, 1318], 0.08);
    },
    delivered() {
      chime([523, 659, 784, 1046], 0.11);
    },
    landed() {
      chime([392, 523], 0.12);
    },
    warning() {
      chime([220, 185], 0.14, 'triangle', 0.2);
    },
    crash() {
      chime([160, 110, 70], 0.22, 'sawtooth', 0.2);
    },
    click() {
      chime([700], 0.05, 'sine', 0.08);
    },
    toggleMute() {
      muted = !muted;
      if (engineGain) engineGain.gain.value = 0;
      if (windGain) windGain.gain.value = 0;
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
