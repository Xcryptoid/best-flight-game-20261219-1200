// The Ternwing archipelago: one analytic heightfield every system agrees on.
// Physics asks heightAt() for ground contact, the renderer shades the same
// surface, and landing checks read the runway table below. All scatter
// (pines, harbour houses, clouds) is seeded, so every flight sees one world.

export const SEA_LEVEL = 0;

// Airstrips: centre, heading the strip runs toward (radians, 0 = north),
// length/width in metres, and the flattened field elevation.
export const RUNWAYS = [
  { id: 'home', name: 'Ternwing Field', x: 150, z: 1050, heading: 0, length: 560, width: 48, elevation: 14 },
  { id: 'far', name: 'Kestrel Strip', x: 2150, z: -1520, heading: 0, length: 480, width: 44, elevation: 11 },
];

export const LIGHTHOUSE = { x: 1180, z: 1180 };
export const HARBOUR = { x: 980, z: 760 };
export const GULL_ROCK = { x: -1950, z: 520 };

function hashCell(ix, iz) {
  let n = (ix * 374761393 + iz * 668265263) | 0;
  n = (n ^ (n >> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

function smoothNoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = hashCell(ix, iz), b = hashCell(ix + 1, iz);
  const c = hashCell(ix, iz + 1), d = hashCell(ix + 1, iz + 1);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}

function ridgeNoise(x, z) {
  let sum = 0, amp = 1, freq = 1 / 620;
  for (let octave = 0; octave < 4; octave++) {
    sum += amp * (1 - Math.abs(smoothNoise(x * freq, z * freq) * 2 - 1));
    amp *= 0.52;
    freq *= 2.13;
  }
  return sum / 1.95;
}

function gaussianHill(x, z, cx, cz, radius, height) {
  const dx = x - cx, dz = z - cz;
  return height * Math.exp(-(dx * dx + dz * dz) / (radius * radius));
}

function rawIslandHeight(x, z) {
  // Main island: broad dome, a snow peak to the north-west, rolling south.
  let h = gaussianHill(x, z, 0, 0, 1500, 150);
  h += gaussianHill(x, z, -720, -680, 620, 330);
  h += gaussianHill(x, z, 520, -420, 700, 150);
  h += gaussianHill(x, z, -260, 620, 780, 70);
  // Kestrel island to the north-east and Gull Rock to the west.
  h += gaussianHill(x, z, 2150, -1520, 640, 95);
  h += gaussianHill(x, z, 2450, -1750, 420, 150);
  h += gaussianHill(x, z, GULL_ROCK.x, GULL_ROCK.z, 300, 62);
  h += gaussianHill(x, z, -1500, -1250, 520, 80);
  h += gaussianHill(x, z, 1350, 1650, 560, 55);
  const coast = Math.min(1, Math.max(0, h / 90));
  h += (ridgeNoise(x, z) - 0.55) * 150 * coast;
  h += (smoothNoise(x / 140, z / 140) - 0.5) * 14 * coast;
  return h - 26; // sink the dome edges under the sea
}

function flattenNear(x, z, cx, cz, radius, elevation, h) {
  const d = Math.hypot(x - cx, z - cz);
  if (d >= radius) return h;
  const t = Math.min(1, Math.max(0, (radius - d) / (radius * 0.55)));
  const blend = t * t * (3 - 2 * t);
  return h + (elevation - h) * blend;
}

export function heightAt(x, z) {
  let h = rawIslandHeight(x, z);
  for (const strip of RUNWAYS) {
    h = flattenNear(x, z, strip.x, strip.z, strip.length * 0.72, strip.elevation, h);
  }
  h = flattenNear(x, z, HARBOUR.x, HARBOUR.z, 330, 9, h);
  h = flattenNear(x, z, LIGHTHOUSE.x, LIGHTHOUSE.z, 150, 16, h);
  return h;
}

export function runwayUnder(x, z) {
  for (const strip of RUNWAYS) {
    const dx = x - strip.x, dz = z - strip.z;
    const along = -(dz * Math.cos(strip.heading) + dx * Math.sin(strip.heading));
    const across = dx * Math.cos(strip.heading) - dz * Math.sin(strip.heading);
    if (Math.abs(along) <= strip.length / 2 && Math.abs(across) <= strip.width / 2) return strip;
  }
  return null;
}

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function scatterPineTrees(count) {
  const rand = seededRandom(20261219);
  const trees = [];
  let guard = 0;
  while (trees.length < count && guard++ < count * 30) {
    const x = (rand() - 0.5) * 6200;
    const z = (rand() - 0.5) * 6200;
    const h = heightAt(x, z);
    if (h < 22 || h > 240) continue;
    if (runwayUnder(x, z)) continue;
    if (Math.hypot(x - HARBOUR.x, z - HARBOUR.z) < 300) continue;
    trees.push({ x, z, h, size: 13 + rand() * 13, tone: rand() });
  }
  return trees;
}

export function buildHarbourTown() {
  const rand = seededRandom(777001);
  const houses = [];
  for (let i = 0; i < 64; i++) {
    const angle = rand() * Math.PI * 2;
    const radius = 40 + rand() * 240;
    const x = HARBOUR.x + Math.cos(angle) * radius;
    const z = HARBOUR.z + Math.sin(angle) * radius * 0.78;
    const h = heightAt(x, z);
    if (h < 3) continue;
    houses.push({
      x, z, h,
      w: 16 + rand() * 20, d: 15 + rand() * 18, tall: 11 + rand() * 17,
      roof: rand(), wall: rand(), turn: (rand() - 0.5) * 0.9,
    });
  }
  return houses;
}

export function scatterClouds(count) {
  const rand = seededRandom(424242);
  const clouds = [];
  for (let i = 0; i < count; i++) {
    clouds.push({
      x: (rand() - 0.5) * 9000,
      z: (rand() - 0.5) * 9000,
      y: 430 + rand() * 260,
      size: 130 + rand() * 240,
      puffs: 4 + Math.floor(rand() * 4),
      seed: rand() * 100,
    });
  }
  return clouds;
}

export const FIELD_CELL = 190;
export function fieldToneAt(x, z) {
  return hashCell(Math.floor(x / FIELD_CELL), Math.floor(z / FIELD_CELL));
}
