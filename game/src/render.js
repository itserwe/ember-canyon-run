// Renderer: a perspective projection of the canyon — strata walls, the
// river, mesas, survey gates, the mesa strip, props and dawn clouds.
// Camera sits behind and above the aircraft (or in the cockpit with C).

import { CLOUDS, GATES, PROPS, RUNWAY, canyonCenter, isRiver, terrainHeight } from './world.js';
import { drawAircraft } from './aircraft.js';

export function makeCamera(f, cockpit) {
  const back = cockpit ? 2 : 36, up = cockpit ? 4 : 12;
  const fx = Math.sin(f.heading), fz = Math.cos(f.heading);
  const cam = { x: f.x - fx * back, y: f.y + up, z: f.z - fz * back };
  const tilt = f.pitch * 0.55 - 0.06;
  const fwd = norm(fx * Math.cos(tilt), Math.sin(tilt), fz * Math.cos(tilt));
  const r = { x: Math.cos(f.heading), y: 0, z: -Math.sin(f.heading) }; // pilot's right hand
  const u = cross(fwd, r);
  return { cam, fwd, right: r, up: u, focal: 880 };
}

const norm = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return { x: x / l, y: y / l, z: z / l }; };
const cross = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });

export function project(cam, W, H, x, y, z) {
  const dx = x - cam.cam.x, dy = y - cam.cam.y, dz = z - cam.cam.z;
  const depth = dx * cam.fwd.x + dy * cam.fwd.y + dz * cam.fwd.z;
  if (depth < 4) return null;
  const rx = dx * cam.right.x + dy * cam.right.y + dz * cam.right.z;
  const uy = dx * cam.up.x + dy * cam.up.y + dz * cam.up.z;
  return { x: W / 2 + rx / depth * cam.focal, y: H / 2 - uy / depth * cam.focal, depth, s: cam.focal / depth };
}

function strataColor(h, x, z) {
  const band = Math.floor((h + Math.sin(x * 0.02 + z * 0.013) * 9) / 46) % 5;
  const palette = ['#d99a5b', '#c97a44', '#b45f36', '#a34d2e', '#8f4128'];
  if (h < 22) return '#e3b878';
  if (h < 70) return '#d99a5b';
  return palette[(band + 5) % 5];
}

export function drawScene(ctx, f, W, H, cockpit) {
  const cam = makeCamera(f, cockpit);
  drawSky(ctx, f, W, H);
  drawTerrain(ctx, f, cam, W, H);
  drawRunway(ctx, f, cam, W, H);
  drawProps(ctx, f, cam, W, H);
  drawGates(ctx, f, cam, W, H);
  drawClouds(ctx, f, cam, W, H);
  drawShadow(ctx, f, cam, W, H);
  if (!cockpit) drawAircraft(ctx, f, W / 2, H * 0.62, 1.12);
  else drawCockpitFrame(ctx, W, H);
  return cam;
}

function drawSky(ctx, f, W, H) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2c4a7c'); g.addColorStop(0.34, '#7d7fb0');
  g.addColorStop(0.52, '#e8906d'); g.addColorStop(0.62, '#f7c489'); g.addColorStop(1, '#e8a869');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // low sun, fixed in the east: it slides across the sky as you turn
  const sunBearing = Math.PI / 2; // east
  let rel = ((sunBearing - f.heading) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
  const sx = W / 2 + Math.tan(rel) * 880, sy = H * 0.46 - f.pitch * 300;
  if (Math.abs(rel) < 1.2) {
    const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 300);
    glow.addColorStop(0, 'rgba(255,236,190,0.95)');
    glow.addColorStop(0.18, 'rgba(255,196,120,0.55)');
    glow.addColorStop(1, 'rgba(255,170,100,0)');
    ctx.fillStyle = glow; ctx.fillRect(sx - 300, sy - 300, 600, 600);
    ctx.fillStyle = '#fff3d0';
    ctx.beginPath(); ctx.arc(sx, sy, 34, 0, 7); ctx.fill();
  }
  // distant mesa silhouettes with heading parallax
  ctx.fillStyle = 'rgba(122,64,54,0.55)';
  for (let i = 0; i < 7; i++) {
    const bearing = i * 0.92 + 0.4;
    let r = ((bearing - f.heading) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
    if (Math.abs(r) > 1.1) continue;
    const x = W / 2 + Math.tan(r) * 880, w = 260 + (i % 3) * 120, top = H * 0.52 - 46 - (i % 4) * 22 + f.pitch * 240;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, H * 0.66); ctx.lineTo(x - w * 0.34, top); ctx.lineTo(x + w * 0.34, top);
    ctx.lineTo(x + w / 2, H * 0.66); ctx.closePath(); ctx.fill();
  }
}

function drawTerrain(ctx, f, cam, W, H) {
  const step = 95, range = 1500;
  const x0 = Math.floor((f.x - range) / step) * step, x1 = f.x + range;
  const z0 = Math.floor((f.z - range) / step) * step, z1 = f.z + range;
  const quads = [];
  for (let x = x0; x < x1; x += step) {
    for (let z = z0; z < z1; z += step) {
      const cx = x + step / 2, cz = z + step / 2;
      const centre = project(cam, W, H, cx, terrainHeight(cx, cz), cz);
      if (!centre || centre.depth > 2400) continue;
      if (centre.x < -420 || centre.x > W + 420 || centre.y < -320 || centre.y > H + 420) continue;
      quads.push({ x, z, depth: centre.depth });
    }
  }
  quads.sort((a, b) => b.depth - a.depth);
  for (const q of quads) {
    const pts = [[q.x, q.z], [q.x + step, q.z], [q.x + step, q.z + step], [q.x, q.z + step]]
      .map(([x, z]) => project(cam, W, H, x, terrainHeight(x, z), z));
    if (pts.some(p => !p)) continue;
    const cx = q.x + step / 2, cz = q.z + step / 2, h = terrainHeight(cx, cz);
    ctx.fillStyle = isRiver(cx, cz) ? riverColor(f, cx, cz) : strataColor(h, cx, cz);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath(); ctx.fill();
    // dawn shade on the east-facing strata edge
    ctx.strokeStyle = 'rgba(90,40,26,0.16)'; ctx.lineWidth = 1; ctx.stroke();
  }
}

function riverColor(f, x, z) {
  const sparkle = Math.sin(z * 0.09 + f.time * 2.2 + x * 0.05) > 0.72;
  return sparkle ? '#7fd8cf' : '#2e8f96';
}

function quad(ctx, cam, W, H, corners, fill) {
  const pts = corners.map(([x, y, z]) => project(cam, W, H, x, y, z));
  if (pts.some(p => !p)) return null;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath(); ctx.fill();
  return pts;
}

function drawRunway(ctx, f, cam, W, H) {
  const { x, z, length, width, height } = RUNWAY;
  const y = height + 1.2, hw = width / 2, hl = length / 2;
  // apron + strip
  quad(ctx, cam, W, H, [[x - hw - 26, y - 0.4, z - hl - 30], [x + hw + 26, y - 0.4, z - hl - 30], [x + hw + 26, y - 0.4, z + hl + 30], [x - hw - 26, y - 0.4, z + hl + 30]], '#9c6a44');
  quad(ctx, cam, W, H, [[x - hw, y, z - hl], [x + hw, y, z - hl], [x + hw, y, z + hl], [x - hw, y, z + hl]], '#3d3a3c');
  // threshold bars + centreline dashes
  for (let i = -2; i <= 2; i++) {
    quad(ctx, cam, W, H, [[x + i * 11 - 3, y + 0.3, z - hl + 8], [x + i * 11 + 3, y + 0.3, z - hl + 8], [x + i * 11 + 3, y + 0.3, z - hl + 46], [x + i * 11 - 3, y + 0.3, z - hl + 46]], '#f5efe0');
  }
  for (let d = -hl + 80; d < hl - 40; d += 64) {
    quad(ctx, cam, W, H, [[x - 2.2, y + 0.3, z + d], [x + 2.2, y + 0.3, z + d], [x + 2.2, y + 0.3, z + d + 34], [x - 2.2, y + 0.3, z + d + 34]], '#f7d774');
  }
  // edge lights, lit amber
  for (let d = -hl; d <= hl; d += 76) {
    for (const s of [-1, 1]) {
      const p = project(cam, W, H, x + s * (hw + 7), y + 2, z + d);
      if (!p) continue;
      const r = Math.max(1.6, p.s * 1.5);
      ctx.fillStyle = 'rgba(255,190,80,0.35)';
      ctx.beginPath(); ctx.arc(p.x, p.y, r * 2.6, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffcf7a';
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
    }
  }
  // windsock + hangar + fuel drums beside the strip
  const sock = project(cam, W, H, x + hw + 44, y + 26, z - hl + 90);
  const sockBase = project(cam, W, H, x + hw + 44, y, z - hl + 90);
  if (sock && sockBase) {
    ctx.strokeStyle = '#e8e2d4'; ctx.lineWidth = Math.max(1, sock.s * 0.8);
    ctx.beginPath(); ctx.moveTo(sockBase.x, sockBase.y); ctx.lineTo(sock.x, sock.y); ctx.stroke();
    ctx.fillStyle = '#e86a2a';
    const w = sock.s * 16;
    ctx.beginPath();
    ctx.moveTo(sock.x, sock.y - w * 0.16); ctx.lineTo(sock.x + w, sock.y + Math.sin(f.time * 3) * w * 0.1);
    ctx.lineTo(sock.x, sock.y + w * 0.16); ctx.closePath(); ctx.fill();
  }
  quad(ctx, cam, W, H, [[x + hw + 60, y, z + 60], [x + hw + 150, y, z + 60], [x + hw + 150, y + 34, z + 60], [x + hw + 60, y + 34, z + 60]], '#7a4a34');
  quad(ctx, cam, W, H, [[x + hw + 54, y + 34, z + 52], [x + hw + 156, y + 34, z + 52], [x + hw + 140, y + 48, z + 105], [x + hw + 70, y + 48, z + 105]], '#a85f38');
}

function drawProps(ctx, f, cam, W, H) {
  const near = [];
  for (const p of PROPS) {
    const dx = p.x - f.x, dz = p.z - f.z;
    if (dx * dx + dz * dz > 900 * 900) continue;
    const base = project(cam, W, H, p.x, p.y, p.z);
    if (base && base.x > -60 && base.x < W + 60) near.push({ p, base });
  }
  near.sort((a, b) => b.base.depth - a.base.depth);
  for (const { p, base } of near) {
    const s = base.s * p.s;
    if (s < 0.25) continue;
    ctx.save(); ctx.translate(base.x, base.y); ctx.rotate(p.lean);
    if (p.kind === 'cactus') {
      ctx.fillStyle = '#2f6b46';
      const h = 15 * s, w = Math.max(2, 2.6 * s);
      roundBar(ctx, -w / 2, -h, w, h);
      roundBar(ctx, -w * 2.1, -h * 0.72, w * 0.8, h * 0.34);
      roundBar(ctx, w * 1.3, -h * 0.58, w * 0.8, h * 0.28);
      ctx.fillStyle = '#e86a8a';
      ctx.beginPath(); ctx.arc(0, -h - 1, Math.max(1.2, s), 0, 7); ctx.fill();
    } else if (p.kind === 'rock') {
      ctx.fillStyle = '#8a5638';
      ctx.beginPath();
      ctx.moveTo(-7 * s, 0); ctx.lineTo(-3 * s, -6 * s); ctx.lineTo(3 * s, -7.5 * s); ctx.lineTo(7 * s, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,205,150,0.5)';
      ctx.beginPath();
      ctx.moveTo(-3 * s, -6 * s); ctx.lineTo(3 * s, -7.5 * s); ctx.lineTo(1 * s, -3 * s);
      ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = '#5d7038';
      for (const o of [-4, 0, 4]) {
        ctx.beginPath(); ctx.arc(o * s, -2.4 * s, 3.4 * s, 0, 7); ctx.fill();
      }
    }
    ctx.restore();
  }
}

function roundBar(ctx, x, y, w, h) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, w / 2);
  ctx.fill();
}

function drawGates(ctx, f, cam, W, H) {
  GATES.forEach((g, i) => {
    if (i < f.gate) return;
    const active = i === f.gate;
    const c = project(cam, W, H, g.x, g.alt, g.z);
    if (!c) return;
    const r = g.r * c.s;
    if (r < 4) return;
    const pulse = active ? 1 + Math.sin(f.time * 4) * 0.035 : 1;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.strokeStyle = active ? 'rgba(255,190,70,0.28)' : 'rgba(255,240,210,0.16)';
    ctx.lineWidth = Math.max(3, r * 0.16);
    ctx.beginPath(); ctx.arc(0, 0, r * pulse, 0, 7); ctx.stroke();
    ctx.strokeStyle = active ? '#ffc44d' : 'rgba(240,230,210,0.75)';
    ctx.lineWidth = Math.max(2, r * 0.055);
    ctx.setLineDash([r * 0.34, r * 0.13]);
    ctx.lineDashOffset = -f.time * r * 0.55;
    ctx.beginPath(); ctx.arc(0, 0, r * pulse, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
    // corner beacons
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + Math.PI / 4;
      ctx.fillStyle = active ? '#ffe29a' : '#d8cdb4';
      ctx.beginPath(); ctx.arc(Math.cos(a) * r * pulse, Math.sin(a) * r * pulse, Math.max(2, r * 0.045), 0, 7); ctx.fill();
    }
    if (active && r > 26) {
      ctx.fillStyle = 'rgba(30,22,16,0.72)';
      const label = g.name.toUpperCase();
      ctx.font = `700 ${Math.max(12, Math.min(20, r * 0.16))}px system-ui, sans-serif`;
      const w = ctx.measureText(label).width + 22;
      ctx.beginPath(); ctx.roundRect(-w / 2, -r * pulse - 38, w, 26, 13); ctx.fill();
      ctx.fillStyle = '#ffd98a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, -r * pulse - 24);
    }
    ctx.restore();
  });
}

function drawClouds(ctx, f, cam, W, H) {
  for (const c of CLOUDS) {
    const p = project(cam, W, H, c.x, c.y, c.z);
    if (!p || p.depth > 4200) continue;
    const w = c.s * p.s;
    if (w < 8) continue;
    ctx.fillStyle = 'rgba(255,226,205,0.62)';
    for (const [ox, oy, r] of [[-0.42, 0.08, 0.34], [0, -0.1, 0.46], [0.44, 0.06, 0.36], [0.1, 0.14, 0.4]]) {
      ctx.beginPath(); ctx.ellipse(p.x + ox * w, p.y + oy * w * 0.4, r * w, r * w * 0.36, 0, 0, 7); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,180,140,0.35)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + w * 0.09, w * 0.52, w * 0.1, 0, 0, 7); ctx.fill();
  }
}

function drawShadow(ctx, f, cam, W, H) {
  const gy = terrainHeight(f.x, f.z);
  const p = project(cam, W, H, f.x, gy + 1, f.z);
  if (!p) return;
  const hgt = clamp01(1 - (f.y - gy) / 420);
  if (hgt <= 0) return;
  ctx.fillStyle = `rgba(60,30,18,${0.34 * hgt})`;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, 46 * p.s * 2.2, 10 * p.s * 2.2, 0, 0, 7);
  ctx.fill();
}

const clamp01 = v => Math.max(0, Math.min(1, v));

function drawCockpitFrame(ctx, W, H) {
  ctx.fillStyle = '#17323a';
  ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, H * 0.78); ctx.quadraticCurveTo(W / 2, H * 0.68, W, H * 0.78);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,140,0.5)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, H * 0.78); ctx.quadraticCurveTo(W / 2, H * 0.68, W, H * 0.78); ctx.stroke();
  for (const s of [0.06, 0.94]) {
    ctx.strokeStyle = '#17323a'; ctx.lineWidth = 26;
    ctx.beginPath(); ctx.moveTo(W * s, H * 0.8); ctx.lineTo(W * (s < 0.5 ? 0.16 : 0.84), 0); ctx.stroke();
  }
}

export { canyonCenter };
