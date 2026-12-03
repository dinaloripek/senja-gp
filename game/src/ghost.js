// The house ghost: a translucent rival that laps the circuit at a steady
// pace on a gentle racing line. Beating it is the race — the HUD shows
// the gap, and the finish screen says plainly who won.
import { GHOST } from './config.js';
import { pointAt } from './track.js';

export function makeGhost(track) {
  return {
    s: 0,
    speed: track.length / GHOST.lapSeconds,
    x: track.pts[0].x,
    y: track.pts[0].y,
    angle: track.pts[0].angle,
    progress: 0,
  };
}

export function stepGhost(ghost, track, dt, running) {
  if (running) {
    ghost.s += ghost.speed * dt;
    ghost.progress += ghost.speed * dt;
  }
  // Racing line: drift toward the inside of the next bend.
  const ahead = pointAt(track, ghost.s + 130);
  const here = pointAt(track, ghost.s);
  let bend = ahead.angle - here.angle;
  while (bend > Math.PI) bend -= Math.PI * 2;
  while (bend < -Math.PI) bend += Math.PI * 2;
  const offset = Math.max(-GHOST.lineOffset, Math.min(GHOST.lineOffset, bend * 90));
  const pos = pointAt(track, ghost.s, offset);
  ghost.x = pos.x;
  ghost.y = pos.y;
  ghost.angle = pos.angle;
  return ghost;
}

// Seconds of gap: positive means the player is ahead of the ghost.
export function gapSeconds(playerProgress, ghost, track) {
  return (playerProgress - ghost.progress) / ghost.speed;
}
