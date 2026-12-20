// Ember Canyon Run — game loop, states and deterministic screenshot scenes.
// ?shot=1..4 poses the aircraft for the maker's screenshots: gate approach,
// runway final, banked turn over the river, and the completed sortie.

import { GATES, RUNWAY, canyonCenter } from './world.js';
import { newFlight, stepFlight } from './flight.js';
import { drawScene } from './render.js';
import { drawEnd, drawHud, drawPaused, drawTitle } from './hud.js';
import { installInput, onTap } from './input.js';
import { engineSound, fanfare, gateChime, startAudio, thud, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;

let flight = newFlight();
let cockpit = false;
const events = { gate: gateChime, thud, fanfare };

installInput(canvas, startAudio);
onTap('Enter', () => {
  startAudio();
  if (flight.state === 'title') flight.state = 'flying';
  else if (flight.state === 'done' || flight.state === 'crashed') {
    flight = newFlight();
    flight.state = 'flying';
  }
});
onTap('KeyP', () => {
  if (flight.state === 'flying') flight.state = 'paused';
  else if (flight.state === 'paused') flight.state = 'flying';
});
onTap('KeyC', () => { cockpit = !cockpit; });
onTap('KeyM', () => toggleMute());

const shot = new URLSearchParams(location.search).get('shot');
if (shot) poseShot(Number(shot));

function poseShot(n) {
  const f = flight;
  f.state = 'flying';
  if (n === 1) { // cover: first gate ahead over the river bend
    f.x = canyonCenter(60); f.y = 205; f.z = 60;
    f.heading = Math.atan2(GATES[0].x - f.x, GATES[0].z - f.z); f.bank = 0.16; f.pitch = 0.03; f.speed = 68; f.throttle = 0.72;
    f.fuel = 88; f.time = 42; f.score = 0; f.message = ''; f.messageT = 0;
  } else if (n === 2) { // final approach to Mesa Strip, all gates clear
    f.gate = GATES.length; f.score = 3410; f.time = 214; f.fuel = 41;
    f.x = RUNWAY.x - 26; f.y = RUNWAY.height + 92; f.z = RUNWAY.z - 640;
    f.heading = 0.03; f.bank = -0.08; f.pitch = -0.09; f.speed = 47; f.throttle = 0.34; f.vy = -4.2;
  } else if (n === 3) { // banked turn above the ember walls
    f.gate = 1; f.score = 940; f.time = 96; f.fuel = 71;
    f.x = canyonCenter(1080) - 150; f.y = 320; f.z = 1080;
    f.heading = 0.38; f.bank = 0.68; f.pitch = 0.08; f.speed = 76; f.throttle = 0.8;
  } else if (n === 4) { // sortie complete on the strip
    f.gate = GATES.length; f.score = 4860; f.time = 263; f.fuel = 34; f.hull = 92;
    f.x = RUNWAY.x; f.y = RUNWAY.height + 86; f.z = RUNWAY.z - 560;
    f.heading = 0; f.bank = 0; f.pitch = 0; f.speed = 0; f.throttle = 0;
    f.state = 'done'; f.landed = { vy: -2.6, speed: 41 };
  }
  f.propAngle = 0.7;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) stepFlight(flight, dt, events);
  else flight.time += dt * 0.0; // posed scenes stay posed
  const cam = drawScene(ctx, flight, W, H, cockpit);
  drawHud(ctx, flight, W, H, cam, cockpit);
  if (flight.state === 'title') drawTitle(ctx, flight, W, H);
  if (flight.state === 'done' || flight.state === 'crashed') drawEnd(ctx, flight, W, H);
  if (flight.state === 'paused') drawPaused(ctx, W, H);
  engineSound(flight.throttle, flight.speed, flight.state === 'flying' && !shot);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
