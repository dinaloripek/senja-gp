// The player's car: a simple arcade bicycle model. Velocity splits into
// forward and lateral parts; grip kills the lateral part, the handbrake
// loosens it for drifting. Sand (off the tarmac) adds heavy drag and a
// low speed cap, so cutting corners never pays.
import { CAR } from './config.js';
import { nearestOnTrack } from './track.js';

export function makeCar(track) {
  const start = track.pts[0];
  return {
    x: start.x,
    y: start.y,
    angle: start.angle,
    vx: 0,
    vy: 0,
    speed: 0,          // forward speed, px/s
    drifting: false,
    offroad: false,
    trackIndex: 0,
    progress: 0,       // unwrapped arc length travelled, px
    lastS: 0,
  };
}

export function stepCar(car, track, input, dt) {
  const fx = Math.cos(car.angle);
  const fy = Math.sin(car.angle);
  const rx = -fy;
  const ry = fx;

  let forward = car.vx * fx + car.vy * fy;
  let lateral = car.vx * rx + car.vy * ry;

  const near = nearestOnTrack(track, car.x, car.y, car.trackIndex);
  car.trackIndex = near.index;
  car.offroad = near.distance > track.halfWidth;

  // Throttle, brake, reverse.
  if (input.throttle) forward += CAR.accel * dt;
  if (input.brake) {
    forward -= (forward > 4 ? CAR.brake : CAR.accel * 0.55) * dt;
  }
  const cap = car.offroad ? CAR.offroadMax : CAR.maxSpeed;
  forward = Math.max(-CAR.maxReverse, Math.min(cap, forward));

  // Drag: tarmac rolls, sand grabs.
  const drag = car.offroad ? CAR.offroadDrag : CAR.drag;
  forward -= forward * drag * dt;
  if (!input.throttle && !input.brake) forward -= forward * 0.35 * dt;

  // Steering scales with speed so the car is calm at a crawl and alive
  // at pace; the handbrake loosens grip and sharpens the turn.
  car.drifting = input.handbrake && Math.abs(forward) > 60;
  const steerAuthority = Math.min(1, Math.abs(forward) / 140);
  const steer = input.steer * CAR.steerRate * steerAuthority * (car.drifting ? CAR.driftBoost : 1);
  car.angle += steer * dt * (forward < 0 ? -1 : 1);

  const grip = car.drifting ? CAR.driftGrip : CAR.grip;
  lateral -= lateral * Math.min(1, grip * dt);

  const nfx = Math.cos(car.angle);
  const nfy = Math.sin(car.angle);
  car.vx = nfx * forward + -nfy * lateral;
  car.vy = nfy * forward + nfx * lateral;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.speed = forward;

  // Unwrapped progress for lap timing: fold the wrap at the start line.
  const after = nearestOnTrack(track, car.x, car.y, car.trackIndex);
  car.trackIndex = after.index;
  let ds = after.s - car.lastS;
  if (ds < -track.length / 2) ds += track.length;
  if (ds > track.length / 2) ds -= track.length;
  car.progress += ds;
  car.lastS = after.s;
  car.lateral = after.lateral;
  car.near = after;
  return car;
}

export function speedKmh(car) {
  return Math.round(Math.abs(car.speed) * 0.62);
}
