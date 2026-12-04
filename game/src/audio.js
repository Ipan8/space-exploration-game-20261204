// Sound, synthesised live with WebAudio — no audio files, no network.
// A low drive hum follows the rover's speed; short blips mark scans,
// harvests, beacons and warnings. Everything starts on the first key press.
export function createAudio() {
  return {
    ctx: null,
    master: null,
    humOsc: null,
    humGain: null,
    muted: false,
    started: false,
  };
}

/** Create the context on the first user gesture (browsers require one). */
export function ensureAudio(audio) {
  if (audio.started) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audio.ctx = new Ctx();
    audio.master = audio.ctx.createGain();
    audio.master.gain.value = 0.4;
    audio.master.connect(audio.ctx.destination);
    audio.humOsc = audio.ctx.createOscillator();
    audio.humOsc.type = 'sawtooth';
    audio.humOsc.frequency.value = 52;
    audio.humGain = audio.ctx.createGain();
    audio.humGain.gain.value = 0;
    const filter = audio.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    audio.humOsc.connect(filter);
    filter.connect(audio.humGain);
    audio.humGain.connect(audio.master);
    audio.humOsc.start();
    audio.started = true;
  } catch {
    // Audio is decoration: a missing context never stops the game.
    audio.started = false;
  }
}

/** The drive hum follows speed: silent parked, loud at full throttle. */
export function setHum(audio, speedNorm, connected) {
  if (!audio.started || !audio.humGain) return;
  const target = audio.muted ? 0 : (connected ? 0.05 + 0.06 * speedNorm : 0.02);
  audio.humGain.gain.setTargetAtTime(target, audio.ctx.currentTime, 0.08);
  audio.humOsc.frequency.setTargetAtTime(52 + 46 * speedNorm, audio.ctx.currentTime, 0.1);
}

function blip(audio, freq, dur, type, vol, slideTo) {
  if (!audio.started || audio.muted) return;
  try {
    const t = audio.ctx.currentTime;
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    // A failed blip is never a failed game.
  }
}

/** The scan ping: a rising two-note chirp. */
export function sfxScan(audio) {
  blip(audio, 660, 0.12, 'sine', 0.16, 990);
}

/** A discovery lands: bright major chime. */
export function sfxDiscover(audio) {
  blip(audio, 523, 0.16, 'triangle', 0.2);
  setTimeout(() => blip(audio, 784, 0.22, 'triangle', 0.2), 90);
}

/** Ore chunk collected: a short metallic tick. */
export function sfxHarvest(audio) {
  blip(audio, 1180, 0.07, 'square', 0.07, 900);
}

/** A beacon thunks into the dust. */
export function sfxBeacon(audio) {
  blip(audio, 180, 0.18, 'sine', 0.25, 90);
}

/** A warning: two low buzzes. */
export function sfxWarn(audio) {
  blip(audio, 220, 0.14, 'sawtooth', 0.12);
  setTimeout(() => blip(audio, 220, 0.14, 'sawtooth', 0.12), 170);
}

/** The storm arrives: a long low swell. */
export function sfxStorm(audio) {
  blip(audio, 110, 0.9, 'sawtooth', 0.18, 55);
}

/** Mission complete: a rising four-note fanfare. */
export function sfxWin(audio) {
  [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(audio, f, 0.3, 'triangle', 0.2), i * 120));
}

/** Toggle mute (M key). */
export function toggleMute(audio) {
  audio.muted = !audio.muted;
  return audio.muted;
}
