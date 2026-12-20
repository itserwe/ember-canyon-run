// HUD: compass ribbon, speed and altitude tapes, a lit instrument panel
// (attitude, fuel, hull, throttle), objective card, minimap and warnings.
// Altitude, speed and heading stay readable at thumbnail size.

import { GATES, RUNWAY, canyonCenter } from './world.js';
import { grade, objective, targetOf } from './flight.js';
import { project } from './render.js';
import { roundRect } from './aircraft.js';

const FONT = 'system-ui, sans-serif';

export function drawHud(ctx, f, W, H, cam, cockpit) {
  drawCompass(ctx, f, W);
  drawTape(ctx, 26, H * 0.3, 'SPD', Math.round(f.speed * 1.94), 'kt', f.speed * 1.94, 25);
  drawTape(ctx, W - 92, H * 0.3, 'ALT', Math.round(f.y * 3.28), 'ft', f.y * 3.28, 250);
  drawObjective(ctx, f, W);
  drawMinimap(ctx, f, W);
  drawPanel(ctx, f, W, H);
  drawTargetMarker(ctx, f, W, H, cam);
  if (f.stall && f.state === 'flying') banner(ctx, W, H * 0.24, 'STALL — nose down, add power', '#ff5a4d');
  else if (f.fuel < 18 && f.state === 'flying') banner(ctx, W, H * 0.24, 'LOW FUEL', '#ffc44d');
  if (f.messageT > 0 && f.state === 'flying') banner(ctx, W, H * 0.82, f.message, '#ffe2a8');
  void cockpit;
}

function panel(ctx, x, y, w, h, alpha = 0.62) {
  ctx.fillStyle = `rgba(18,30,36,${alpha})`;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,140,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();
}

function drawCompass(ctx, f, W) {
  const w = 430, x = W / 2 - w / 2, y = 16;
  panel(ctx, x, y, w, 46);
  const deg = ((f.heading * 180 / Math.PI) % 360 + 360) % 360;
  ctx.save();
  ctx.beginPath(); roundRect(ctx, x + 4, y + 4, w - 8, 38, 10); ctx.clip();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  for (let d = -75; d <= 75; d += 5) {
    const hd = ((Math.round(deg / 5) * 5 + d) % 360 + 360) % 360;
    const px = W / 2 + (hd - deg + (hd - deg > 180 ? -360 : hd - deg < -180 ? 360 : 0)) * 2.7;
    if (px < x + 12 || px > x + w - 12) continue;
    if (names[hd]) {
      ctx.fillStyle = hd === 0 ? '#ffc44d' : '#f2e7d0';
      ctx.font = `800 19px ${FONT}`;
      ctx.fillText(names[hd], px, y + 23);
    } else if (hd % 30 === 0) {
      ctx.fillStyle = 'rgba(242,231,208,0.75)';
      ctx.font = `600 12px ${FONT}`;
      ctx.fillText(String(hd / 10).padStart(2, '0'), px, y + 23);
    } else {
      ctx.fillStyle = 'rgba(242,231,208,0.5)';
      ctx.fillRect(px - 1, y + 17, 2, 12);
    }
  }
  ctx.restore();
  ctx.fillStyle = '#ffc44d';
  ctx.beginPath();
  ctx.moveTo(W / 2 - 8, y + 46); ctx.lineTo(W / 2 + 8, y + 46); ctx.lineTo(W / 2, y + 58);
  ctx.closePath(); ctx.fill();
  ctx.font = `800 15px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText(`${String(Math.round(deg)).padStart(3, '0')}°`, W / 2, y + 74);
}

function drawTape(ctx, x, y, label, value, unit, raw, step) {
  const w = 66, h = 218;
  panel(ctx, x, y, w, h);
  ctx.save();
  ctx.beginPath(); roundRect(ctx, x + 3, y + 3, w - 6, h - 6, 10); ctx.clip();
  ctx.textAlign = 'center';
  const base = Math.round(raw / step) * step;
  for (let d = -4; d <= 4; d++) {
    const v = base + d * step;
    if (v < 0) continue;
    const py = y + h / 2 - (v - raw) / step * 42;
    ctx.fillStyle = 'rgba(242,231,208,0.85)';
    ctx.font = `700 15px ${FONT}`;
    ctx.fillText(String(v), x + w / 2, py + 5);
    ctx.fillRect(x + 6, py - 1, 10, 2); ctx.fillRect(x + w - 16, py - 1, 10, 2);
  }
  ctx.restore();
  ctx.fillStyle = '#e86a2a';
  roundRect(ctx, x - 4, y + h / 2 - 19, w + 8, 38, 9); ctx.fill();
  ctx.fillStyle = '#fff6e6'; ctx.textAlign = 'center';
  ctx.font = `800 21px ${FONT}`;
  ctx.fillText(String(value), x + w / 2, y + h / 2 + 7);
  ctx.font = `700 12px ${FONT}`; ctx.fillStyle = '#ffd98a';
  ctx.fillText(`${label} ${unit}`, x + w / 2, y - 10);
}

function drawObjective(ctx, f, W) {
  panel(ctx, 26, 16, 300, 92);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffc44d'; ctx.font = `800 13px ${FONT}`;
  ctx.fillText('EMBER CANYON SURVEY', 44, 40);
  ctx.fillStyle = '#fff6e6'; ctx.font = `700 18px ${FONT}`;
  ctx.fillText(objective(f), 44, 66);
  ctx.fillStyle = 'rgba(242,231,208,0.85)'; ctx.font = `600 14px ${FONT}`;
  const t = targetOf(f);
  const dist = Math.round(Math.hypot(f.x - t.x, f.z - t.z) / 10) * 10;
  ctx.fillText(`Score ${f.score}   ·   ${dist} m   ·   ${fmtTime(f.time)}`, 44, 90);
  // gate pips
  GATES.forEach((g, i) => {
    ctx.fillStyle = i < f.gate ? '#51d88a' : i === f.gate ? '#ffc44d' : 'rgba(242,231,208,0.3)';
    ctx.beginPath(); ctx.arc(236 + i * 19, 36, 6, 0, 7); ctx.fill();
    void g; void W;
  });
}

function drawMinimap(ctx, f, W) {
  const w = 150, h = 196, x = W - w - 26, y = 16;
  panel(ctx, x, y, w, h, 0.55);
  const mx = wx => x + w / 2 + wx * 0.055;
  const mz = wz => y + h - 14 - (wz + 700) * 0.038;
  // river
  ctx.strokeStyle = '#3fb7bd'; ctx.lineWidth = 5; ctx.beginPath();
  for (let z = -700; z <= 3600; z += 120) {
    const px = mx(canyonCenter(z)), py = mz(z);
    z === -700 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.stroke();
  // runway
  ctx.fillStyle = '#f2e7d0';
  ctx.fillRect(mx(RUNWAY.x) - 3, mz(RUNWAY.z + 380), 6, 29);
  ctx.fillStyle = '#ffc44d'; ctx.font = `700 10px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText('STRIP', mx(RUNWAY.x), mz(RUNWAY.z + 380) - 5);
  GATES.forEach((g, i) => {
    ctx.strokeStyle = i < f.gate ? '#51d88a' : i === f.gate ? '#ffc44d' : 'rgba(242,231,208,0.5)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(mx(g.x), mz(g.z), 6, 0, 7); ctx.stroke();
  });
  // aircraft arrow
  ctx.save();
  ctx.translate(mx(f.x), mz(f.z));
  ctx.rotate(f.heading);
  ctx.fillStyle = '#ff7a3c';
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(6, 8); ctx.lineTo(0, 4); ctx.lineTo(-6, 8);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function gauge(ctx, x, y, r, label, frac, text, color) {
  ctx.fillStyle = '#10262e';
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,140,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5;
    ctx.strokeStyle = 'rgba(242,231,208,0.7)'; ctx.lineWidth = i % 5 === 0 ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 7), y + Math.sin(a) * (r - 7));
    ctx.lineTo(x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2));
    ctx.stroke();
  }
  const a = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = color; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * (r - 9), y + Math.sin(a) * (r - 9)); ctx.stroke();
  ctx.fillStyle = '#f2e7d0';
  ctx.beginPath(); ctx.arc(x, y, 3.6, 0, 7); ctx.fill();
  ctx.font = `800 11px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText(label, x, y + r * 0.52);
  ctx.font = `700 12px ${FONT}`; ctx.fillStyle = '#ffd98a';
  ctx.fillText(text, x, y + r * 0.78);
}

function drawPanel(ctx, f, W, H) {
  const w = 560, h = 118, x = W / 2 - w / 2, y = H - h - 14;
  panel(ctx, x, y, w, h, 0.72);
  // attitude ball
  const ax = x + 78, ay = y + h / 2, ar = 44;
  ctx.save();
  ctx.beginPath(); ctx.arc(ax, ay, ar, 0, 7); ctx.clip();
  ctx.translate(ax, ay); ctx.rotate(-f.bank);
  ctx.fillStyle = '#4d84b8'; ctx.fillRect(-ar, -ar + f.pitch * 90, ar * 2, ar * 2);
  ctx.fillStyle = '#a86a3c'; ctx.fillRect(-ar, f.pitch * 90, ar * 2, ar * 2);
  ctx.strokeStyle = '#fff6e6'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-ar, f.pitch * 90); ctx.lineTo(ar, f.pitch * 90); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,205,140,0.7)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(ax, ay, ar, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#ffc44d'; ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(ax - 30, ay); ctx.lineTo(ax - 9, ay); ctx.lineTo(ax, ay + 7); ctx.lineTo(ax + 9, ay); ctx.lineTo(ax + 30, ay);
  ctx.stroke();
  ctx.fillStyle = '#f2e7d0'; ctx.font = `800 11px ${FONT}`; ctx.textAlign = 'center';

  gauge(ctx, x + 196, y + h / 2 - 6, 42, 'FUEL', f.fuel / 100, `${Math.round(f.fuel)}%`, f.fuel < 18 ? '#ff5a4d' : '#ffc44d');
  gauge(ctx, x + 306, y + h / 2 - 6, 42, 'HULL', f.hull / 100, `${Math.round(f.hull)}%`, f.hull < 40 ? '#ff5a4d' : '#51d88a');
  gauge(ctx, x + 416, y + h / 2 - 6, 42, 'THR', f.throttle, `${Math.round(f.throttle * 100)}%`, '#ff7a3c');
  // vertical speed readout
  const vx = x + 500, vy = y + h / 2 - 6;
  ctx.fillStyle = '#10262e';
  roundRect(ctx, vx - 34, vy - 42, 68, 84, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,140,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#f2e7d0'; ctx.font = `800 11px ${FONT}`;
  ctx.fillText('V/S', vx, vy - 24);
  ctx.font = `800 19px ${FONT}`; ctx.fillStyle = f.vy < -8 ? '#ff8a7a' : '#a8e6b0';
  ctx.fillText(`${f.vy >= 0 ? '+' : ''}${Math.round(f.vy * 3.28)}`, vx, vy + 4);
  ctx.font = `600 11px ${FONT}`; ctx.fillStyle = 'rgba(242,231,208,0.8)';
  ctx.fillText('ft/s', vx, vy + 24);
}

function drawTargetMarker(ctx, f, W, H, cam) {
  if (f.state !== 'flying') return;
  const t = targetOf(f);
  const p = project(cam, W, H, t.x, t.y, t.z);
  ctx.fillStyle = '#ffc44d';
  if (p && p.x > 60 && p.x < W - 60 && p.y > 60 && p.y < H - 160) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = '#ffc44d'; ctx.lineWidth = 2.6;
    ctx.strokeRect(-11, -11, 22, 22);
    ctx.restore();
  } else {
    // edge arrow toward the target
    const bearing = Math.atan2(t.x - f.x, t.z - f.z);
    let rel = ((bearing - f.heading) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
    const ex = W / 2 + Math.sin(rel) * (W / 2 - 120);
    const ey = H * 0.42 - Math.cos(rel) * 90;
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(rel);
    ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(13, 12); ctx.lineTo(0, 5); ctx.lineTo(-13, 12);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function banner(ctx, W, y, text, color) {
  ctx.font = `800 24px ${FONT}`;
  const w = ctx.measureText(text).width + 44;
  ctx.fillStyle = 'rgba(18,30,36,0.78)';
  roundRect(ctx, W / 2 - w / 2, y - 24, w, 48, 24); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, W / 2, y + 1);
  ctx.textBaseline = 'alphabetic';
}

const fmtTime = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function drawTitle(ctx, f, W, H) {
  ctx.fillStyle = 'rgba(16,24,34,0.42)'; ctx.fillRect(0, 0, W, H);
  const w = 680, h = 430, x = W / 2 - w / 2, y = H / 2 - h / 2 - 30;
  panel(ctx, x, y, w, h, 0.86);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffc44d'; ctx.font = `800 17px ${FONT}`;
  ctx.fillText('DAWN SURVEY · EMBER CANYON', W / 2, y + 52);
  ctx.fillStyle = '#fff6e6'; ctx.font = `900 58px ${FONT}`;
  ctx.fillText('Ember Canyon Run', W / 2, y + 118);
  ctx.font = `600 19px ${FONT}`; ctx.fillStyle = 'rgba(242,231,208,0.92)';
  ctx.fillText('Thread four survey gates down the river canyon,', W / 2, y + 162);
  ctx.fillText('mind fuel and hull, then land on Mesa Strip.', W / 2, y + 190);
  ctx.font = `600 16.5px ${FONT}`; ctx.fillStyle = '#ffd98a';
  const lines = [
    '↑ ↓ / W S pitch      ← → / A D bank      Q / E rudder',
    'Shift / Ctrl or R / F throttle      B brake      hold mouse to steer',
    'C camera      P pause      M mute',
  ];
  lines.forEach((l, i) => ctx.fillText(l, W / 2, y + 244 + i * 32));
  ctx.fillStyle = '#e86a2a';
  roundRect(ctx, W / 2 - 150, y + h - 76, 300, 50, 25); ctx.fill();
  ctx.fillStyle = '#fff6e6'; ctx.font = `800 21px ${FONT}`;
  ctx.fillText('ENTER — TAKE OFF', W / 2, y + h - 43);
  void f;
}

export function drawEnd(ctx, f, W, H) {
  ctx.fillStyle = 'rgba(16,24,34,0.38)'; ctx.fillRect(0, 0, W, H);
  const w = 600, h = 400, x = W / 2 - w / 2, y = H / 2 - h / 2 - 36;
  panel(ctx, x, y, w, h, 0.9);
  ctx.textAlign = 'center';
  const done = f.state === 'done';
  ctx.fillStyle = done ? '#51d88a' : '#ff8a7a'; ctx.font = `800 16px ${FONT}`;
  ctx.fillText(done ? 'MESA STRIP · TOUCHDOWN' : 'SORTIE ENDED EARLY', W / 2, y + 50);
  ctx.fillStyle = '#fff6e6'; ctx.font = `900 46px ${FONT}`;
  ctx.fillText(done ? 'Sortie Complete' : 'Aircraft Down', W / 2, y + 104);
  ctx.fillStyle = '#ffc44d'; ctx.font = `800 24px ${FONT}`;
  ctx.fillText(grade(f), W / 2, y + 146);
  ctx.font = `600 18px ${FONT}`; ctx.fillStyle = 'rgba(242,231,208,0.94)';
  const rows = [
    `Gates cleared   ${f.gate} / ${GATES.length}`,
    `Score   ${f.score}`,
    `Time   ${fmtTime(f.time)}      Fuel left   ${Math.round(f.fuel)}%`,
    `Hull   ${Math.round(f.hull)}%      Touchdown   ${f.landed ? Math.round(Math.abs(f.landed.vy * 3.28)) + ' ft/s sink' : '—'}`,
  ];
  rows.forEach((r, i) => ctx.fillText(r, W / 2, y + 196 + i * 36));
  ctx.fillStyle = '#e86a2a';
  roundRect(ctx, W / 2 - 150, y + h - 70, 300, 48, 24); ctx.fill();
  ctx.fillStyle = '#fff6e6'; ctx.font = `800 20px ${FONT}`;
  ctx.fillText('ENTER — FLY AGAIN', W / 2, y + h - 39);
}

export function drawPaused(ctx, W, H) {
  banner(ctx, W, H * 0.42, 'PAUSED — P to resume', '#ffe2a8');
}
