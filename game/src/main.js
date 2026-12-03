// Senja GP entry point: keyboard and mouse input, the fixed-step loop,
// and the shot mode the entry screenshots are taken with (?shot=<scene>).
import { VIEW_W, VIEW_H } from './config.js';
import { makeGame, startRace, stepGame, drawGame, stageShot } from './game.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const state = makeGame();
const keys = new Set();

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  stageShot(state, shot);
  drawGame(ctx, state);
  document.title = `senja-gp-shot-${shot}`;
} else {
  addEventListener('keydown', (e) => {
    keys.add(e.code);
    if (state.phase === 'menu' && (e.code === 'Enter' || e.code === 'Space')) startRace(state);
    if (e.code === 'KeyR' && state.phase !== 'menu') startRace(state);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('pointerdown', () => {
    if (state.phase === 'menu') startRace(state);
  });

  function readInput() {
    const left = keys.has('ArrowLeft') || keys.has('KeyA');
    const right = keys.has('ArrowRight') || keys.has('KeyD');
    state.input.steer = (left ? -1 : 0) + (right ? 1 : 0);
    state.input.throttle = keys.has('ArrowUp') || keys.has('KeyW');
    state.input.brake = keys.has('ArrowDown') || keys.has('KeyS');
    state.input.handbrake = keys.has('Space');
  }

  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;
  function frame(now) {
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    readInput();
    while (acc >= STEP) {
      stepGame(state, STEP);
      acc -= STEP;
    }
    drawGame(ctx, state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
