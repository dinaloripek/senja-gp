// Drawing Senja GP: a sunset coast around the circuit — sea to the west,
// sand and palms at the edges, grass inside — with the tarmac, kerbs and
// start gantry laid over it. The camera follows the car with a lookahead
// so the next bend is always in frame.
import { VIEW_W, VIEW_H, COLOURS, KERB_WIDTH } from './config.js';
import { pointAt } from './track.js';
import { makeRng, range } from './rng.js';

export function makeScenery(track) {
  const rng = makeRng(20261203);
  const palms = [];
  const rocks = [];
  for (let i = 0; i < track.pts.length; i += 7) {
    const side = rng() < 0.5 ? -1 : 1;
    const off = track.halfWidth + range(rng, 30, 150);
    const p = pointAt(track, track.pts[i].s, side * off);
    if (rng() < 0.72) palms.push({ x: p.x, y: p.y, size: range(rng, 14, 24), lean: range(rng, -0.4, 0.4) });
    else rocks.push({ x: p.x, y: p.y, size: range(rng, 6, 14) });
  }
  return { palms, rocks };
}

function drawPalm(ctx, x, y, size, lean) {
  ctx.strokeStyle = '#7a5a38';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + lean * size, y - size * 0.6, x + lean * size * 1.6, y - size);
  ctx.stroke();
  const tx = x + lean * size * 1.6;
  const ty = y - size;
  ctx.strokeStyle = '#3f7d3a';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + lean;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx + Math.cos(a) * size * 0.6, ty + Math.sin(a) * size * 0.3 - 4, tx + Math.cos(a) * size * 0.95, ty + Math.sin(a) * size * 0.55 + 5);
    ctx.stroke();
  }
}

function drawCar(ctx, x, y, angle, body, stripe, ghost) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (ghost) ctx.globalAlpha = 0.55;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(2, 3, 17, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1e24';
  for (const [wx, wy] of [[-10, -9], [10, -9], [-10, 9], [10, 9]]) {
    ctx.fillRect(wx - 4, wy - 3, 8, 6);
  }
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.roundRect(-16, -8, 32, 16, 5);
  ctx.fill();
  ctx.fillStyle = stripe;
  ctx.fillRect(-16, -2.5, 32, 5);
  ctx.fillStyle = '#20242e';
  ctx.beginPath();
  ctx.roundRect(-4, -6, 11, 12, 3);
  ctx.fill();
  ctx.fillStyle = body;
  ctx.fillRect(-17, -8, 4, 16);
  ctx.restore();
}

export function render(ctx, state) {
  const { track, car, ghost, scenery, time } = state;
  const lookX = car.x + Math.cos(car.angle) * 70;
  const lookY = car.y + Math.sin(car.angle) * 70;
  const camX = lookX - VIEW_W / 2;
  const camY = lookY - VIEW_H / 2;

  ctx.save();
  ctx.translate(-camX, -camY);

  // Ground: grass everywhere, sea along the west edge, sand fringe.
  ctx.fillStyle = COLOURS.grass;
  ctx.fillRect(camX - 40, camY - 40, VIEW_W + 80, VIEW_H + 80);
  ctx.fillStyle = COLOURS.sea;
  ctx.fillRect(camX - 40, camY - 40, 190, VIEW_H + 80);
  ctx.fillStyle = COLOURS.seaDeep;
  ctx.fillRect(camX - 40, camY - 40, 120, VIEW_H + 80);
  ctx.fillStyle = COLOURS.sand;
  ctx.fillRect(camX + 150, camY - 40, 26, VIEW_H + 80);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const wy = camY + ((i * 97 + time * 14) % (VIEW_H + 80)) - 40;
    ctx.beginPath();
    ctx.moveTo(camX + 138, wy);
    ctx.quadraticCurveTo(camX + 152, wy + 8, camX + 166, wy);
    ctx.stroke();
  }

  // Track: kerbs first, then tarmac, then the centre dashes.
  const pts = track.pts;
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
  };
  ctx.lineJoin = 'round';
  ctx.strokeStyle = COLOURS.kerbWhite;
  ctx.lineWidth = (track.halfWidth + KERB_WIDTH) * 2;
  path();
  ctx.stroke();
  ctx.strokeStyle = COLOURS.kerbRed;
  ctx.lineWidth = (track.halfWidth + KERB_WIDTH) * 2;
  ctx.setLineDash([26, 26]);
  path();
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = COLOURS.tarmac;
  ctx.lineWidth = track.halfWidth * 2;
  path();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(242,234,216,0.55)';
  ctx.lineWidth = 3;
  ctx.setLineDash([18, 22]);
  path();
  ctx.stroke();
  ctx.setLineDash([]);

  // Start/finish line and gantry.
  const s0 = pointAt(track, 0);
  ctx.save();
  ctx.translate(s0.x, s0.y);
  ctx.rotate(s0.angle + Math.PI / 2);
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 12; c++) {
      ctx.fillStyle = (r + c) % 2 ? '#f4efe2' : '#20242e';
      ctx.fillRect(-track.halfWidth + c * (track.halfWidth * 2 / 12), -6 + r * 6, track.halfWidth * 2 / 12, 6);
    }
  }
  ctx.restore();
  const g1 = pointAt(track, 0, track.halfWidth + 16);
  const g2 = pointAt(track, 0, -track.halfWidth - 16);
  ctx.strokeStyle = '#20242e';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(g1.x, g1.y);
  ctx.lineTo(g2.x, g2.y);
  ctx.stroke();
  ctx.fillStyle = COLOURS.sunset;
  ctx.fillRect(g1.x - 5, g1.y - 5, 10, 10);
  ctx.fillRect(g2.x - 5, g2.y - 5, 10, 10);

  // Scenery.
  for (const r of scenery.rocks) {
    ctx.fillStyle = '#8b8578';
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.size, r.size * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const p of scenery.palms) drawPalm(ctx, p.x, p.y, p.size, p.lean);

  // Drift smoke.
  if (car.drifting) {
    ctx.fillStyle = 'rgba(240,236,226,0.5)';
    for (let i = 0; i < 4; i++) {
      const bx = car.x - Math.cos(car.angle) * (12 + i * 6) + (i % 2 ? 5 : -5);
      const by = car.y - Math.sin(car.angle) * (12 + i * 6) + (i % 2 ? -4 : 4);
      ctx.beginPath();
      ctx.ellipse(bx, by, 6 + i * 2, 4 + i, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawCar(ctx, ghost.x, ghost.y, ghost.angle, '#9fb6c9', '#e8f1f8', true);
  drawCar(ctx, car.x, car.y, car.angle, '#c8433c', '#f6b26b', false);

  ctx.restore();

  // Sunset wash.
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, 'rgba(246,178,107,0.10)');
  grad.addColorStop(1, 'rgba(120,60,90,0.10)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}
