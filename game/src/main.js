// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens: title,
// play, paused, and the mission's end (win or over).
//
// ?seed=N fixes the survey. ?shot=cover|harvest|farsite|return (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createWorld, attachAudio, resetWorld, stepWorld, updateHum } from './world.js';
import { ACTION_BEACON, ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput, direction, takeActions } from './input.js';
import { createRenderer, draw, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';
import { createAudio, toggleMute } from './audio.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);
const audio = createAudio();

// A handle the play-test reads (and nothing in the game needs): live state.
window.__tether = {
  get state() {
    return {
      ore: world.ore,
      power: world.rover.power,
      stormLeft: world.storm.left,
      sitesScanned: world.sites.filter((s) => s.scanned).length,
      beaconsPlaced: world.beacons.placed.length,
      beaconsLeft: world.beacons.left,
      connected: world.rover.connected,
      cableDist: world.rover.cableDist,
      cableTo: world.rover.cableTo,
      logCount: world.log.length,
      log: world.log.map((e) => `${e.t} ${e.text}`),
      outcome: world.outcome,
      rover: { x: world.rover.x, y: world.rover.y },
      clock: world.clock,
    };
  },
  world,
};

function runShot(name) {
  const screen = stageShot(name, world);
  let painted = 0;
  function paint() {
    draw(renderer, world, screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  input.onFirstGesture = () => attachAudio(world, audio);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  // Edge actions are queued here and folded into the next fixed step, so a
  // beacon drop never advances the world twice in one frame.
  let pendingActions = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    resetWorld(world);
    world.audio = audio;
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Haul 100 ore home before the storm.');
  }

  function endGame(outcome) {
    screen = outcome === 'win' ? SCREEN_WIN : SCREEN_OVER;
    announce(outcome === 'win'
      ? `Mission complete. ${Math.floor(world.ore)} ore banked.`
      : `Mission over. ${Math.floor(world.ore)} ore hauled.`);
  }

  function handleActions() {
    const actions = takeActions(input);
    if (actions & ACTION_MUTE) {
      const muted = toggleMute(audio);
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART && screen !== SCREEN_TITLE) {
      startGame();
      return;
    }
    if (actions & ACTION_CONFIRM && screen === SCREEN_TITLE) startGame();
    else if (actions & ACTION_CONFIRM && (screen === SCREEN_OVER || screen === SCREEN_WIN)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (screen === SCREEN_PLAY && (actions & ACTION_BEACON)) {
      pendingActions |= ACTION_BEACON;
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      // The title screen idles the world so the map breathes behind the panel.
      world.fx.time += STEP;
      return;
    }
    const dir = direction(input);
    const actions = pendingActions;
    pendingActions = 0;
    const outcome = stepWorld(world, STEP, { x: dir.x, y: dir.y, scanHeld: input.scanHeld }, actions);
    if (outcome) endGame(outcome);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    updateHum(world);
    draw(renderer, world, screen);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Tetherlight. Press Enter or click to launch the rover.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
