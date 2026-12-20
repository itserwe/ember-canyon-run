// Ember Canyon — the world: a winding river canyon at dawn, four survey
// gates threaded along it, and a mesa-top landing strip to finish on.
// Everything is a pure function of position, so the terrain the pilot sees
// is the terrain the flight model collides with.

export const RUNWAY = { x: 780, z: 3150, length: 760, width: 64, height: 150, heading: 0 };

export function canyonCenter(z) {
  return 250 * Math.sin(z * 0.00105) + 130 * Math.sin(z * 0.00037 + 2.1);
}

function ridgeNoise(x, z) {
  return Math.sin(x * 0.011 + z * 0.004) * 14
       + Math.sin(x * 0.0031 - z * 0.0077) * 26
       + Math.sin((x + z) * 0.021) * 5;
}

// Height of the ground at (x, z). The canyon floor is gentle, the walls
// climb in strata, and the mesa around the runway is flattened to strip
// height so a landing there is a landing, not a cliff.
export function terrainHeight(x, z) {
  const d = Math.abs(x - canyonCenter(z));
  const wall = Math.max(0, d - 250) / 620;
  let h = 6 + Math.sin(z * 0.004) * 4 + Math.min(1.6, wall * wall) * 430;
  h += ridgeNoise(x, z) * Math.min(1, Math.max(0, (d - 180) / 300));
  const rx = Math.abs(x - RUNWAY.x), rz = Math.abs(z - RUNWAY.z);
  const flat = Math.max(rx / 560, rz / 900);
  if (flat < 1) {
    const t = Math.min(1, Math.max(0, (flat - 0.5) / 0.5));
    h = RUNWAY.height * (1 - t * t) + h * t * t;
  }
  return h;
}

export function isRiver(x, z) {
  return Math.abs(x - canyonCenter(z)) < 52 && terrainHeight(x, z) < 26;
}

// Survey gates down the canyon, then home to the strip.
export const GATES = [
  { z: 650,  alt: 175, r: 62, name: 'Gate 1 · River Bend' },
  { z: 1450, alt: 255, r: 58, name: 'Gate 2 · Ember Wall' },
  { z: 2250, alt: 190, r: 54, name: 'Gate 3 · Low Crossing' },
  { z: 2950, alt: 330, r: 58, name: 'Gate 4 · Mesa Climb' },
].map(g => ({ ...g, x: canyonCenter(g.z) }));

// Deterministic scatter: saguaro, rocks and scrub on the floor and benches.
function seeded(n) {
  let s = n * 2654435761 % 4294967296;
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}

export const PROPS = (() => {
  const rand = seeded(20261220), props = [];
  for (let i = 0; i < 520; i++) {
    const z = -700 + rand() * 4600;
    const side = rand() < 0.5 ? -1 : 1;
    const x = canyonCenter(z) + side * (85 + rand() * 520);
    const y = terrainHeight(x, z);
    if (y > 330) continue;
    props.push({ x, y, z, kind: rand() < 0.55 ? 'cactus' : rand() < 0.6 ? 'rock' : 'scrub', s: 0.7 + rand() * 0.9, lean: (rand() - 0.5) * 0.14 });
  }
  return props;
})();

export const CLOUDS = (() => {
  const rand = seeded(777), clouds = [];
  for (let i = 0; i < 46; i++) {
    clouds.push({ x: (rand() - 0.5) * 5200, y: 620 + rand() * 420, z: -900 + rand() * 5600, s: 130 + rand() * 260 });
  }
  return clouds;
})();

export const START = { x: canyonCenter(-450), y: 215, z: -450, heading: 0, speed: 64 };
