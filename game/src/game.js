// Senja GP race logic: menu, countdown, three laps against the ghost,
// lap timing with checkpoints, wrong-way detection, and the finish.
// Shot mode (used for the entry screenshots) stages fixed scenes through
// the same step functions the live game uses.
import { LAPS, COUNTDOWN_SECONDS, WRONG_WAY_SECONDS } from './config.js';
import { buildTrack, pointAt } from './track.js';
import { makeCar, stepCar } from './car.js';
import { makeGhost, stepGhost, gapSeconds } from './ghost.js';
import { makeScenery, render } from './render.js';
import { drawHud, drawMenu } from './hud.js';
import { makeAudio } from './audio.js';

export function makeGame() {
  const track = buildTrack();
  const state = {
    track,
    scenery: makeScenery(track),
    car: makeCar(track),
    ghost: makeGhost(track),
    audio: makeAudio(),
    phase: 'menu', // menu | countdown | racing | finished
    countdown: COUNTDOWN_SECONDS,
    countStep: Math.ceil(COUNTDOWN_SECONDS),
    lap: 1,
    lapTime: 0,
    bestLap: Infinity,
    raceTime: 0,
    lapStartProgress: 0,
    checkpointsHit: new Set(),
    wrongWay: false,
    wrongWayTimer: 0,
    finished: null,
    time: 0,
    input: { throttle: false, brake: false, steer: 0, handbrake: false },
  };
  return state;
}

const CHECKPOINTS = 8;

function checkpointOf(progress, track) {
  const frac = ((progress % track.length) + track.length) % track.length / track.length;
  return Math.floor(frac * CHECKPOINTS);
}

export function startRace(state) {
  const fresh = makeGame();
  Object.assign(state, fresh, { audio: state.audio });
  state.phase = 'countdown';
  state.countdown = COUNTDOWN_SECONDS;
  state.countStep = Math.ceil(COUNTDOWN_SECONDS);
  state.audio.start();
}

export function stepGame(state, dt) {
  state.time += dt;
  const { car, ghost, track } = state;

  if (state.phase === 'countdown') {
    state.countdown -= dt;
    const step = Math.ceil(state.countdown);
    if (step !== state.countStep && step >= 0) {
      state.countStep = step;
      state.audio.count(step === 0);
    }
    if (state.countdown <= 0) state.phase = 'racing';
    stepGhost(ghost, track, dt, false);
    return;
  }
  if (state.phase !== 'racing') return;

  state.raceTime += dt;
  state.lapTime += dt;
  stepCar(car, track, state.input, dt);
  stepGhost(ghost, track, dt, true);
  state.audio.engine(Math.min(1, Math.abs(car.speed) / 430), car.drifting, true);

  // Wrong-way: progress shrinking for a while.
  const cp = checkpointOf(car.progress, track);
  state.checkpointsHit.add(cp);
  const headingErr = Math.abs(((car.angle - car.near.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
  if (headingErr > Math.PI * 0.72 && Math.abs(car.speed) > 30) {
    state.wrongWayTimer += dt;
  } else {
    state.wrongWayTimer = Math.max(0, state.wrongWayTimer - dt * 2);
  }
  state.wrongWay = state.wrongWayTimer > WRONG_WAY_SECONDS;

  // Lap complete: crossed the line with every checkpoint visited.
  const lapProgress = car.progress - state.lapStartProgress;
  if (lapProgress >= track.length) {
    if (state.checkpointsHit.size >= CHECKPOINTS - 1) {
      state.bestLap = Math.min(state.bestLap, state.lapTime);
      state.lap += 1;
      state.lapTime = 0;
      state.lapStartProgress = car.progress;
      state.checkpointsHit = new Set([0]);
      if (state.lap > LAPS) {
        const gap = gapSeconds(car.progress, ghost, track);
        state.finished = { won: gap >= 0, time: state.raceTime, bestLap: state.bestLap, gap };
        state.phase = 'finished';
        state.audio.finish(gap >= 0);
        state.audio.engine(0, false, false);
      } else {
        state.audio.lap();
      }
    } else {
      // Crossed without the checkpoints: no lap credit, keep going.
      state.lapStartProgress = car.progress - track.length * 0.5;
    }
  }
}

export function drawGame(ctx, state) {
  render(ctx, state);
  drawHud(ctx, state);
  if (state.phase === 'menu') drawMenu(ctx, state);
}

// --- Shot mode: deterministic staged scenes for the entry screenshots ---
export function stageShot(state, scene) {
  startRace(state);
  state.phase = 'racing';
  const { car, ghost, track } = state;
  const place = (s, lateral, speed) => {
    const p = pointAt(track, s, lateral);
    car.x = p.x;
    car.y = p.y;
    car.angle = p.angle;
    car.vx = Math.cos(p.angle) * speed;
    car.vy = Math.sin(p.angle) * speed;
    car.speed = speed;
    car.progress = s;
    car.lastS = ((s % track.length) + track.length) % track.length;
    car.trackIndex = 0;
  };
  if (scene === 'cover') {
    // On the start straight, ghost alongside, gantry ahead.
    place(track.length * 0.965, -18, 210);
    ghost.s = track.length * 0.972;
    ghost.progress = track.length * 0.972;
    state.lap = 1;
    state.raceTime = 4.2;
    state.lapTime = 4.2;
  } else if (scene === 'drift') {
    // Mid-drift through the hairpin, smoke on.
    place(track.length * 0.34, 22, 300);
    car.angle += 0.5;
    car.drifting = true;
    ghost.s = track.length * 0.352;
    ghost.progress = track.length * 0.352;
    state.lap = 2;
    state.raceTime = 52.6;
    state.lapTime = 11.4;
    state.bestLap = 40.9;
  } else if (scene === 'finish') {
    place(track.length * 2.995, 0, 260);
    ghost.s = track.length * 2.94;
    ghost.progress = track.length * 2.94;
    state.lap = 3;
    state.raceTime = 121.8;
    state.lapTime = 39.7;
    state.bestLap = 39.7;
    state.finished = { won: true, time: 121.8, bestLap: 39.7, gap: 2.3 };
    state.phase = 'finished';
  } else {
    // 'chase': closing on the ghost along the coast.
    place(track.length * 0.62, -30, 360);
    ghost.s = track.length * 0.632;
    ghost.progress = track.length * 0.632;
    state.lap = 2;
    state.raceTime = 74.1;
    state.lapTime = 32.8;
    state.bestLap = 40.9;
  }
  stepGhost(ghost, track, 0, false);
  // Settle a few fixed steps so staged states read naturally.
  for (let i = 0; i < 6; i++) {
    if (state.phase === 'racing') stepCar(car, track, { throttle: true, brake: false, steer: 0, handbrake: scene === 'drift' }, 1 / 60);
  }
  if (scene === 'drift') car.drifting = true;
}
