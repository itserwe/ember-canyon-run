// Flight model: throttle, pitch, bank and rudder with stall, fuel, hull
// and a landing judge. Arcade-honest: slow flight sinks, hard arrivals
// bend the airframe, and the strip only forgives a gentle, aligned touch.

import { GATES, RUNWAY, START, terrainHeight } from './world.js';
import { held, mouse } from './input.js';

export function newFlight() {
  return {
    x: START.x, y: START.y, z: START.z,
    heading: START.heading, pitch: 0, bank: 0, speed: START.speed,
    throttle: 0.62, fuel: 100, hull: 100, vy: 0,
    gate: 0, score: 0, time: 0, state: 'title', // title|flying|paused|done|crashed
    message: '', messageT: 0, stall: false, landed: null, propAngle: 0,
  };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function stepFlight(f, dt, events) {
  if (f.state !== 'flying') return;
  f.time += dt;
  f.propAngle += dt * (6 + f.throttle * 46);
  if (f.messageT > 0) f.messageT -= dt;

  // --- controls ---
  if (held('ShiftLeft', 'ShiftRight', 'KeyR')) f.throttle = clamp(f.throttle + dt * 0.55, 0, 1);
  if (held('ControlLeft', 'ControlRight', 'KeyF')) f.throttle = clamp(f.throttle - dt * 0.55, 0, 1);
  let pitchIn = (held('ArrowUp', 'KeyW') ? 1 : 0) - (held('ArrowDown', 'KeyS') ? 1 : 0);
  let bankIn = (held('ArrowRight', 'KeyD') ? 1 : 0) - (held('ArrowLeft', 'KeyA') ? 1 : 0);
  if (mouse.down) {
    bankIn += clamp((mouse.x - 0.5) * 3.2, -1, 1);
    pitchIn += clamp((0.5 - mouse.y) * 2.6, -1, 1);
  }
  f.bank += (clamp(bankIn, -1, 1) * 0.95 - f.bank) * Math.min(1, dt * 3.4);
  f.pitch += (clamp(pitchIn, -1, 1) * 0.42 - f.pitch) * Math.min(1, dt * 2.6);
  const rudder = (held('KeyE') ? 1 : 0) - (held('KeyQ') ? 1 : 0);

  // --- energy ---
  const engine = f.fuel > 0 ? f.throttle : 0;
  f.fuel = Math.max(0, f.fuel - dt * (0.32 + f.throttle * 1.15));
  if (f.fuel === 0 && !f._dry) { f._dry = true; say(f, 'Fuel dry — glide her home'); }
  const drag = 0.0016 * f.speed * f.speed + Math.abs(f.bank) * 2.2 + (held('KeyB') ? 9 : 0);
  f.speed = clamp(f.speed + (engine * 26 - drag - Math.sin(f.pitch) * 30) * dt, 12, 118);
  f.stall = f.speed < 36;
  const lift = clamp((f.speed - 30) / 26, 0, 1);
  f.vy = Math.sin(f.pitch) * f.speed * lift - (f.stall ? (36 - f.speed) * 0.55 : 0);
  f.heading += (Math.tan(f.bank) * 9.8 / Math.max(28, f.speed) + rudder * 0.16) * dt;

  f.x += Math.sin(f.heading) * f.speed * dt;
  f.z += Math.cos(f.heading) * f.speed * dt;
  f.y += f.vy * dt;
  f.y = Math.min(f.y, 980);

  // --- gates ---
  const g = GATES[f.gate];
  if (g) {
    const d = Math.hypot(f.x - g.x, f.y - g.alt, f.z - g.z);
    if (d < g.r) {
      const centred = Math.round((1 - d / g.r) * 400);
      f.score += 600 + centred;
      say(f, `${g.name} clear  +${600 + centred}`);
      f.gate++;
      events.gate();
      if (f.gate === GATES.length) say(f, 'All gates clear — land on Mesa Strip');
    }
  }

  // --- ground ---
  const ground = terrainHeight(f.x, f.z);
  if (f.y <= ground + 3.2) {
    f.y = ground + 3.2;
    const onStrip = Math.abs(f.x - RUNWAY.x) < RUNWAY.width / 2 + 6
      && Math.abs(f.z - RUNWAY.z) < RUNWAY.length / 2;
    const aligned = Math.abs(((f.heading % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI) < 0.35
      || Math.abs(Math.sin(f.heading)) < 0.34;
    const gentle = f.vy > -7 && f.speed < 58 && Math.abs(f.bank) < 0.3;
    if (onStrip && aligned && gentle && f.gate === GATES.length) {
      f.state = 'done';
      f.landed = { vy: f.vy, speed: f.speed };
      f.score += Math.round(500 + f.fuel * 6 + f.hull * 4 + Math.max(0, 420 - f.time) * 2);
      events.fanfare();
    } else if (onStrip && gentle && f.gate < GATES.length) {
      // Touch-and-go on the strip before the gates are done: roll and climb out.
      f.speed = Math.max(f.speed, 44);
      f.pitch = Math.max(f.pitch, 0.12);
      say(f, 'Touch-and-go — gates first, then land');
    } else {
      const hard = clamp((-f.vy - 4) * 7 + Math.max(0, f.speed - 55) * 0.9, 8, 100);
      f.hull -= hard;
      events.thud();
      if (f.hull <= 0 || f.vy < -16 || !onStrip) {
        f.hull = Math.max(0, f.hull);
        f.state = 'crashed';
        f.landed = { vy: f.vy, speed: f.speed };
      } else {
        f.speed = Math.max(30, f.speed * 0.72);
        f.y = ground + 14;
        say(f, `Hard bounce — hull ${Math.round(f.hull)}%`);
      }
    }
  }
}

function say(f, text) { f.message = text; f.messageT = 3.4; }

export function grade(f) {
  if (f.state === 'crashed') return 'Sortie lost';
  if (f.score >= 5200) return 'S · Canyon ace';
  if (f.score >= 4400) return 'A · Survey pilot';
  if (f.score >= 3600) return 'B · Steady hand';
  return 'C · Home safe';
}

export function objective(f) {
  if (f.state === 'done') return 'Sortie complete';
  if (f.state === 'crashed') return 'Aircraft down';
  const g = GATES[f.gate];
  return g ? `Fly to ${g.name}` : 'Land on Mesa Strip (east mesa)';
}

export function targetOf(f) {
  const g = GATES[f.gate];
  return g ? { x: g.x, y: g.alt, z: g.z } : { x: RUNWAY.x, y: RUNWAY.height + 26, z: RUNWAY.z - 240 };
}
