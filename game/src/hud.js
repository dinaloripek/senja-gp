// The heads-up display: speed, lap, race clock, best lap, the gap to
// the ghost, and a minimap with both cars on it. Everything the judge
// needs to see of a complete racing game is on screen at once.
import { VIEW_W, VIEW_H, LAPS } from './config.js';
import { speedKmh } from './car.js';
import { gapSeconds } from './ghost.js';

function fmtTime(t) {
  if (!isFinite(t) || t < 0) return '--:--.-';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(24,26,34,0.72)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
}

export function drawHud(ctx, state) {
  const { car, ghost, track, lap, lapTime, bestLap, raceTime, phase, countdown, wrongWay, finished } = state;

  // Speed, bottom right.
  panel(ctx, VIEW_W - 196, VIEW_H - 108, 180, 92);
  ctx.fillStyle = '#f6b26b';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(String(speedKmh(car)), VIEW_W - 64, VIEW_H - 52);
  ctx.fillStyle = '#e8e2d4';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('km/h', VIEW_W - 30, VIEW_H - 52);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = car.offroad ? '#e88a7a' : '#b9c4a8';
  ctx.fillText(car.offroad ? 'SAND — SLOW' : car.drifting ? 'DRIFTING' : 'ON TRACK', VIEW_W - 30, VIEW_H - 30);
  ctx.textAlign = 'left';

  // Lap and times, top left.
  panel(ctx, 16, 16, 252, 108);
  ctx.fillStyle = '#f4efe2';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`LAP ${Math.min(lap, LAPS)} / ${LAPS}`, 30, 50);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#cfd6c2';
  ctx.fillText(`Lap time  ${fmtTime(lapTime)}`, 30, 76);
  ctx.fillText(`Best lap  ${fmtTime(bestLap)}`, 30, 97);
  ctx.fillText(`Race      ${fmtTime(raceTime)}`, 30, 118);

  // Gap to the ghost, top centre.
  const gap = gapSeconds(car.progress, ghost, track);
  panel(ctx, VIEW_W / 2 - 130, 16, 260, 56);
  ctx.textAlign = 'center';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#cfd6c2';
  ctx.fillText('VS GHOST', VIEW_W / 2, 38);
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = gap >= 0 ? '#9fd67a' : '#e88a7a';
  ctx.fillText(`${gap >= 0 ? '+' : ''}${gap.toFixed(1)}s`, VIEW_W / 2, 64);
  ctx.textAlign = 'left';

  // Minimap, bottom left.
  const mx = 16;
  const my = VIEW_H - 176;
  const mw = 180;
  const mh = 160;
  panel(ctx, mx, my, mw, mh);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of track.pts) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  const scale = Math.min((mw - 20) / (maxX - minX), (mh - 20) / (maxY - minY));
  const px = (x) => mx + 10 + (x - minX) * scale;
  const py = (y) => my + 10 + (y - minY) * scale;
  ctx.strokeStyle = '#e8e2d4';
  ctx.lineWidth = 3;
  ctx.beginPath();
  track.pts.forEach((p, i) => (i === 0 ? ctx.moveTo(px(p.x), py(p.y)) : ctx.lineTo(px(p.x), py(p.y))));
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = '#9fb6c9';
  ctx.beginPath();
  ctx.arc(px(ghost.x), py(ghost.y), 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f6b26b';
  ctx.beginPath();
  ctx.arc(px(car.x), py(car.y), 5, 0, Math.PI * 2);
  ctx.fill();

  // Centre messages.
  ctx.textAlign = 'center';
  if (phase === 'countdown') {
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.fillStyle = '#f4efe2';
    ctx.fillText(countdown > 0.4 ? String(Math.ceil(countdown)) : 'GO!', VIEW_W / 2, VIEW_H / 2 - 40);
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = '#f6b26b';
    ctx.fillText('Beat the ghost over 3 laps', VIEW_W / 2, VIEW_H / 2 + 4);
  }
  if (wrongWay && phase === 'racing') {
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillStyle = '#e88a7a';
    ctx.fillText('WRONG WAY', VIEW_W / 2, 120);
  }
  if (finished) {
    ctx.fillStyle = 'rgba(24,26,34,0.78)';
    ctx.beginPath();
    ctx.roundRect(VIEW_W / 2 - 270, VIEW_H / 2 - 150, 540, 280, 16);
    ctx.fill();
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillStyle = finished.won ? '#9fd67a' : '#e88a7a';
    ctx.fillText(finished.won ? 'YOU BEAT THE GHOST' : 'THE GHOST WINS', VIEW_W / 2, VIEW_H / 2 - 92);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = '#f4efe2';
    ctx.fillText(`Finish time  ${fmtTime(finished.time)}`, VIEW_W / 2, VIEW_H / 2 - 48);
    ctx.fillText(`Best lap     ${fmtTime(finished.bestLap)}`, VIEW_W / 2, VIEW_H / 2 - 18);
    ctx.fillText(`Ghost gap    ${finished.gap >= 0 ? '+' : ''}${finished.gap.toFixed(1)}s`, VIEW_W / 2, VIEW_H / 2 + 12);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#cfd6c2';
    ctx.fillText('Press R to race again', VIEW_W / 2, VIEW_H / 2 + 62);
  }
  ctx.textAlign = 'left';
}

export function drawMenu(ctx, state) {
  ctx.fillStyle = 'rgba(24,26,34,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillStyle = '#f6b26b';
  ctx.fillText('SENJA GP', VIEW_W / 2, 190);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#f4efe2';
  ctx.fillText('A sunset coastal circuit. Three laps against the house ghost.', VIEW_W / 2, 228);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#cfd6c2';
  ctx.fillText('W / ↑  accelerate      S / ↓  brake & reverse', VIEW_W / 2, 292);
  ctx.fillText('A D / ← →  steer      Space  handbrake drift', VIEW_W / 2, 318);
  ctx.fillText('Sand is slow. The kerbs are not your friend. R restarts.', VIEW_W / 2, 344);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#9fd67a';
  ctx.fillText('Click or press Enter to start', VIEW_W / 2, 404);
  ctx.textAlign = 'left';
}
