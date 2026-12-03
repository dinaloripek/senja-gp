// The Senja GP circuit: a coastal loop built from control points smoothed
// into a closed Catmull-Rom spline. The spline is sampled once into a
// centreline table; everything else (driving, the ghost, the minimap,
// lap timing) reads distances and progress from that table.
import { TRACK_HALF_WIDTH } from './config.js';

const CONTROL = [
  [0, -640], [420, -600], [700, -380], [760, -60], [560, 180], [640, 470],
  [380, 660], [40, 700], [-320, 620], [-560, 380], [-480, 60], [-640, -240],
  [-420, -520], [-160, -620],
];

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export function buildTrack() {
  const samples = [];
  const per = 24;
  const n = CONTROL.length;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL[(i - 1 + n) % n];
    const p1 = CONTROL[i];
    const p2 = CONTROL[(i + 1) % n];
    const p3 = CONTROL[(i + 2) % n];
    for (let j = 0; j < per; j++) {
      samples.push(catmull(p0, p1, p2, p3, j / per));
    }
  }
  // Cumulative length and heading per sample.
  const pts = samples.map((p, i) => {
    const q = samples[(i + 1) % samples.length];
    return { x: p[0], y: p[1], angle: Math.atan2(q[1] - p[1], q[0] - p[0]), s: 0 };
  });
  let total = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    total += Math.hypot(b.x - a.x, b.y - a.y);
    b.s = total;
  }
  pts[0].s = 0;
  return { pts, length: total, halfWidth: TRACK_HALF_WIDTH };
}

// Nearest centreline sample to a world point, searching near a hint index
// so per-frame queries stay cheap. Returns index, distance, and the
// signed lateral offset (positive = left of travel direction).
export function nearestOnTrack(track, x, y, hint) {
  const pts = track.pts;
  const n = pts.length;
  let best = hint % n;
  let bestD2 = Infinity;
  for (let k = -40; k <= 40; k++) {
    const i = ((hint + k) % n + n) % n;
    const dx = x - pts[i].x;
    const dy = y - pts[i].y;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestD2) {
      bestD2 = d2;
      best = i;
    }
  }
  const p = pts[best];
  const nx = -Math.sin(p.angle);
  const ny = Math.cos(p.angle);
  const lateral = (x - p.x) * nx + (y - p.y) * ny;
  return { index: best, distance: Math.sqrt(bestD2), lateral, s: p.s };
}

// World position at arc length s (wrapping), with a lateral offset.
export function pointAt(track, s, lateral = 0) {
  const pts = track.pts;
  const n = pts.length;
  const wrapped = ((s % track.length) + track.length) % track.length;
  let lo = 0;
  let hi = n - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (pts[mid].s <= wrapped) lo = mid + 1;
    else hi = mid;
  }
  const i = lo % n;
  const prev = pts[(i - 1 + n) % n];
  const cur = pts[i];
  const segLen = Math.max(1e-6, (cur.s - prev.s + track.length) % track.length || 1e-6);
  const t = Math.min(1, Math.max(0, ((wrapped - prev.s + track.length) % track.length) / segLen));
  const x = prev.x + (cur.x - prev.x) * t;
  const y = prev.y + (cur.y - prev.y) * t;
  const nx = -Math.sin(cur.angle);
  const ny = Math.cos(cur.angle);
  return { x: x + nx * lateral, y: y + ny * lateral, angle: cur.angle };
}
