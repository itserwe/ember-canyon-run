// The aircraft: a teal-and-ember twin-prop survey plane drawn in chase
// view — high wing, two spinning props, lit cabin, striped tail. Bank and
// pitch move the whole airframe so the pilot reads attitude at a glance.

export function drawAircraft(ctx, f, cx, cy, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy + f.pitch * -46 * scale);
  ctx.rotate(f.bank * 0.82);
  ctx.scale(scale, scale);
  const S = 1;

  // vapour off the wingtips in a hard bank
  if (Math.abs(f.bank) > 0.45 && f.speed > 55) {
    ctx.strokeStyle = 'rgba(255,244,230,0.5)';
    ctx.lineWidth = 3;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 118, 6);
      ctx.quadraticCurveTo(s * 150, 26, s * 138, 74);
      ctx.stroke();
    }
  }

  // main wing (behind fuselage top)
  const wingGrad = ctx.createLinearGradient(-128, 0, 128, 0);
  wingGrad.addColorStop(0, '#0e5a63'); wingGrad.addColorStop(0.5, '#17808c'); wingGrad.addColorStop(1, '#0e5a63');
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-128, 10); ctx.lineTo(-34, -8); ctx.lineTo(34, -8); ctx.lineTo(128, 10);
  ctx.lineTo(122, 22); ctx.lineTo(30, 8); ctx.lineTo(-30, 8); ctx.lineTo(-122, 22);
  ctx.closePath(); ctx.fill();
  // ember wingtips + nav lights
  ctx.fillStyle = '#e86a2a';
  ctx.fillRect(-128, 9, 20, 12); ctx.fillRect(108, 9, 20, 12);
  ctx.fillStyle = '#ff4d4d'; ctx.beginPath(); ctx.arc(-126, 15, 4, 0, 7); ctx.fill();
  ctx.fillStyle = '#51ff8a'; ctx.beginPath(); ctx.arc(126, 15, 4, 0, 7); ctx.fill();

  // engine nacelles + prop discs
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#0b454d';
    roundRect(ctx, s * 62 - 13, -4, 26, 30, 9); ctx.fill();
    ctx.fillStyle = '#e86a2a';
    roundRect(ctx, s * 62 - 13, 16, 26, 8, 4); ctx.fill();
    ctx.save();
    ctx.translate(s * 62, 2);
    ctx.fillStyle = 'rgba(30,26,24,0.28)';
    ctx.beginPath(); ctx.ellipse(0, 0, 30, 30, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,220,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, 30, 30, 0, 0, 7); ctx.stroke();
    ctx.rotate(f.propAngle * (s > 0 ? 1 : -1));
    ctx.fillStyle = 'rgba(24,20,18,0.85)';
    for (let b = 0; b < 3; b++) {
      ctx.rotate(Math.PI * 2 / 3);
      ctx.beginPath(); ctx.ellipse(0, -17, 4.5, 17, 0, 0, 7); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = '#f4e3c2';
    ctx.beginPath(); ctx.arc(s * 62, 2, 6, 0, 7); ctx.fill();
  }

  // fuselage, tapering to the tail
  const body = ctx.createLinearGradient(0, -34, 0, 52);
  body.addColorStop(0, '#f7ead2'); body.addColorStop(0.55, '#ecd9b8'); body.addColorStop(1, '#c9a877');
  ctx.fillStyle = '#ecd9b8';
  ctx.beginPath();
  ctx.moveTo(0, -38);
  ctx.bezierCurveTo(24, -34, 30, -6, 24, 22);
  ctx.bezierCurveTo(19, 44, 10, 56, 0, 58);
  ctx.bezierCurveTo(-10, 56, -19, 44, -24, 22);
  ctx.bezierCurveTo(-30, -6, -24, -34, 0, -38);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = body; ctx.fill();
  // ember cheatline
  ctx.fillStyle = '#e86a2a';
  ctx.beginPath();
  ctx.moveTo(-25, 14); ctx.quadraticCurveTo(0, 24, 25, 14);
  ctx.lineTo(23, 24); ctx.quadraticCurveTo(0, 33, -23, 24);
  ctx.closePath(); ctx.fill();
  // cabin glass, lit from inside
  const glass = ctx.createLinearGradient(0, -34, 0, -4);
  glass.addColorStop(0, '#ffe9b0'); glass.addColorStop(0.4, '#7fd4de'); glass.addColorStop(1, '#1d6d7a');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(0, -36);
  ctx.bezierCurveTo(17, -33, 21, -18, 18, -4);
  ctx.quadraticCurveTo(0, 2, -18, -4);
  ctx.bezierCurveTo(-21, -18, -17, -33, 0, -36);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,50,56,0.8)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -36); ctx.lineTo(0, -2); ctx.stroke();

  // tail fin + stabiliser
  ctx.fillStyle = '#0e5a63';
  ctx.beginPath();
  ctx.moveTo(-4, 34); ctx.lineTo(0, 66); ctx.lineTo(5, 66); ctx.lineTo(6, 38);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e86a2a';
  ctx.beginPath();
  ctx.moveTo(-3, 52); ctx.lineTo(0, 66); ctx.lineTo(5, 66); ctx.lineTo(5, 52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#12616b';
  ctx.beginPath();
  ctx.moveTo(-52, 52); ctx.lineTo(0, 44); ctx.lineTo(52, 52); ctx.lineTo(48, 60); ctx.lineTo(0, 53); ctx.lineTo(-48, 60);
  ctx.closePath(); ctx.fill();
  // beacon
  if (Math.sin(f.time * 6) > 0.2) {
    ctx.fillStyle = '#ff5a4d';
    ctx.beginPath(); ctx.arc(0, 40, 4, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,90,77,0.3)';
    ctx.beginPath(); ctx.arc(0, 40, 10, 0, 7); ctx.fill();
  }
  void S;
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export { roundRect };
