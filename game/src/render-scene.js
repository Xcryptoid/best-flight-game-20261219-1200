// Painting the archipelago: a perspective polygon mesh over the analytic
// heightfield, shaded by biome and sun, with the harbour town, pine woods,
// lighthouse, airstrips and delivery rings sorted into the same depth pass.
// Chase camera sits behind and above the plane, rolling a little with bank
// so the horizon leans without ever fighting the pilot.

import { heightAt, fieldToneAt, RUNWAYS, LIGHTHOUSE } from './world-terrain.js';

export const SKIES = {
  morning: {
    top: [58, 116, 184], mid: [133, 183, 224], horizon: [252, 214, 166],
    sunAzimuth: 1.25, sunElevation: 0.24, sun: [255, 226, 170],
    fog: [226, 205, 180], light: 1.0, sea: [26, 96, 138], seaShallow: [64, 160, 178],
  },
  midday: {
    top: [42, 110, 196], mid: [110, 176, 232], horizon: [205, 232, 244],
    sunAzimuth: 0.5, sunElevation: 0.85, sun: [255, 250, 225],
    fog: [196, 222, 238], light: 1.12, sea: [18, 92, 150], seaShallow: [52, 168, 186],
  },
  afternoon: {
    top: [52, 104, 178], mid: [126, 172, 218], horizon: [248, 220, 178],
    sunAzimuth: -1.15, sunElevation: 0.42, sun: [255, 232, 182],
    fog: [220, 208, 186], light: 1.04, sea: [22, 94, 140], seaShallow: [58, 162, 180],
  },
  dusk: {
    top: [38, 44, 96], mid: [122, 84, 128], horizon: [252, 148, 92],
    sunAzimuth: -1.5, sunElevation: 0.07, sun: [255, 166, 96],
    fog: [188, 128, 118], light: 0.72, sea: [24, 52, 96], seaShallow: [52, 96, 128],
  },
};

function mix(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
function css(c, alpha = 1) {
  return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${alpha})`;
}
function shade(c, f) { return [c[0] * f, c[1] * f, c[2] * f]; }

export function buildChaseCamera(plane, width, height, closeView) {
  const back = closeView ? 17 : 40;
  const lift = closeView ? 5.5 : 13.5;
  const fwdX = Math.sin(plane.heading), fwdZ = -Math.cos(plane.heading);
  const camPitch = plane.pitch * 0.5 - 0.045;
  const pos = {
    x: plane.x - fwdX * back,
    y: Math.max(plane.y + lift, heightAt(plane.x - fwdX * back, plane.z - fwdZ * back) + 4),
    z: plane.z - fwdZ * back,
  };
  const fwd = {
    x: fwdX * Math.cos(camPitch), y: Math.sin(camPitch), z: fwdZ * Math.cos(camPitch),
  };
  let right = { x: Math.cos(plane.heading), y: 0, z: Math.sin(plane.heading) };
  let up = {
    x: right.y * fwd.z - right.z * fwd.y,
    y: right.z * fwd.x - right.x * fwd.z,
    z: right.x * fwd.y - right.y * fwd.x,
  };
  const roll = plane.bank * 0.34;
  const cosR = Math.cos(roll), sinR = Math.sin(roll);
  const rolledRight = {
    x: right.x * cosR + up.x * sinR,
    y: right.y * cosR + up.y * sinR,
    z: right.z * cosR + up.z * sinR,
  };
  const rolledUp = {
    x: up.x * cosR - right.x * sinR,
    y: up.y * cosR - right.y * sinR,
    z: up.z * cosR - right.z * sinR,
  };
  right = rolledRight; up = rolledUp;
  const focal = height * 1.12;
  return {
    pos, focal, width, height,
    project(x, y, z) {
      const rx = x - pos.x, ry = y - pos.y, rz = z - pos.z;
      const depth = rx * fwd.x + ry * fwd.y + rz * fwd.z;
      const side = rx * right.x + ry * right.y + rz * right.z;
      const rise = rx * up.x + ry * up.y + rz * up.z;
      const clamped = Math.max(depth, 5);
      return {
        x: width / 2 + (side / clamped) * focal,
        y: height * 0.46 - (rise / clamped) * focal,
        depth,
        scale: focal / clamped,
      };
    },
  };
}

function drawSkyAndSun(ctx, camera, sky, time) {
  const { width, height } = camera;
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, css(sky.top));
  gradient.addColorStop(0.52, css(sky.mid));
  gradient.addColorStop(0.78, css(sky.horizon));
  gradient.addColorStop(1, css(sky.horizon));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  const sunDir = {
    x: Math.sin(sky.sunAzimuth) * Math.cos(sky.sunElevation),
    y: Math.sin(sky.sunElevation),
    z: -Math.cos(sky.sunAzimuth) * Math.cos(sky.sunElevation),
  };
  const sunPoint = camera.project(
    camera.pos.x + sunDir.x * 6000,
    camera.pos.y + sunDir.y * 6000,
    camera.pos.z + sunDir.z * 6000,
  );
  if (sunPoint.depth > 0) {
    const glow = ctx.createRadialGradient(sunPoint.x, sunPoint.y, 4, sunPoint.x, sunPoint.y, height * 0.42);
    glow.addColorStop(0, css(sky.sun, 0.95));
    glow.addColorStop(0.12, css(sky.sun, 0.55));
    glow.addColorStop(1, css(sky.sun, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
    ctx.beginPath();
    ctx.arc(sunPoint.x, sunPoint.y, height * 0.035, 0, Math.PI * 2);
    ctx.fillStyle = css([255, 252, 240]);
    ctx.fill();
  }
  return sunDir;
}

const FIELD_GREENS = [
  [104, 168, 74], [132, 186, 82], [86, 148, 66], [196, 178, 92],
  [150, 196, 96], [112, 160, 88], [214, 192, 110], [96, 156, 70],
];

function biomeColour(x, z, h, slope, sky) {
  let colour;
  if (h < 0.6) {
    // One flat sea tone; the fog gradient supplies all the depth cue.
    colour = mix(sky.sea, sky.seaShallow, 0.32);
  } else if (h < 4) {
    colour = [232, 208, 156];
  } else if (h < 118) {
    const tone = fieldToneAt(x, z);
    colour = FIELD_GREENS[Math.floor(tone * FIELD_GREENS.length) % FIELD_GREENS.length];
    if (h < 14) colour = mix(colour, [140, 196, 110], 0.45);
  } else if (h < 235) {
    colour = mix([82, 146, 76], [52, 112, 66], Math.min(1, (h - 118) / 117));
  } else if (h < 330) {
    colour = mix([92, 122, 88], [138, 130, 122], Math.min(1, (h - 235) / 95));
  } else {
    colour = mix([158, 156, 158], [248, 250, 253], Math.min(1, (h - 330) / 80));
  }
  if (slope > 0.85 && h > 6) {
    colour = mix(colour, [122, 110, 100], Math.min(0.85, (slope - 0.85) * 1.1));
  }
  return colour;
}

function drawTerrainMesh(ctx, camera, plane, sky, sunDir) {
  const cell = 88;
  const half = 33;
  const originX = Math.round(plane.x / cell) * cell;
  const originZ = Math.round(plane.z / cell) * cell;
  const heights = [];
  for (let j = 0; j <= half * 2; j++) {
    heights.push([]);
    for (let i = 0; i <= half * 2; i++) {
      heights[j].push(heightAt(originX + (i - half) * cell, originZ + (j - half) * cell));
    }
  }
  const quads = [];
  for (let j = 0; j < half * 2; j++) {
    for (let i = 0; i < half * 2; i++) {
      const x0 = originX + (i - half) * cell;
      const z0 = originZ + (j - half) * cell;
      const corners = [
        [x0, heights[j][i], z0],
        [x0 + cell, heights[j][i + 1], z0],
        [x0 + cell, heights[j + 1][i + 1], z0 + cell],
        [x0, heights[j + 1][i], z0 + cell],
      ];
      const centreH = (corners[0][1] + corners[1][1] + corners[2][1] + corners[3][1]) / 4;
      const projected = corners.map(([x, y, z]) => camera.project(x, Math.max(y, 0), z));
      const depth = (projected[0].depth + projected[1].depth + projected[2].depth + projected[3].depth) / 4;
      if (depth < -cell) continue;
      if (projected.every((p) => p.x < -160 || p.x > camera.width + 160 || p.y < -160 || p.y > camera.height + 160)) continue;
      quads.push({ corners, projected, depth, centreH, x: x0 + cell / 2, z: z0 + cell / 2 });
    }
  }
  quads.sort((a, b) => b.depth - a.depth);
  for (const quad of quads) {
    const [a, b, , d] = quad.corners;
    const slopeX = (b[1] - a[1]) / cell;
    const slopeZ = (d[1] - a[1]) / cell;
    const slope = Math.hypot(slopeX, slopeZ);
    const invLen = 1 / Math.hypot(slopeX, 1, slopeZ);
    const lit = Math.max(0, (-slopeX * sunDir.x + sunDir.y - slopeZ * sunDir.z) * invLen);
    let colour = biomeColour(quad.x, quad.z, quad.centreH, slope, sky);
    // Open water shades flat — slope shading on the seabed would draw a grid.
    const lightFactor = quad.centreH < 0.6 ? 0.94 : 0.52 + 0.62 * lit;
    colour = shade(colour, lightFactor * sky.light);
    const fogT = 1 - Math.exp(-Math.max(0, quad.depth) / 4300);
    colour = mix(colour, sky.fog, Math.min(0.8, fogT));
    ctx.beginPath();
    ctx.moveTo(quad.projected[0].x, quad.projected[0].y);
    for (let k = 1; k < 4; k++) ctx.lineTo(quad.projected[k].x, quad.projected[k].y);
    ctx.closePath();
    ctx.fillStyle = css(colour);
    ctx.fill();
    // Stroke in the same colour to seal antialiasing seams between quads.
    ctx.strokeStyle = css(colour);
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
}

function groundPolygon(ctx, camera, points, fill) {
  ctx.beginPath();
  let started = false;
  for (const [x, y, z] of points) {
    const p = camera.project(x, y, z);
    if (p.depth < 2) return;
    if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawRunwayStrip(ctx, camera, strip, time) {
  const fwd = { x: Math.sin(strip.heading), z: -Math.cos(strip.heading) };
  const side = { x: Math.cos(strip.heading), z: Math.sin(strip.heading) };
  const at = (along, across, lift = 0.35) => [
    strip.x + fwd.x * along + side.x * across,
    strip.elevation + lift,
    strip.z + fwd.z * along + side.z * across,
  ];
  const halfL = strip.length / 2, halfW = strip.width / 2;
  groundPolygon(ctx, camera, [at(-halfL - 14, -halfW - 10), at(halfL + 14, -halfW - 10), at(halfL + 14, halfW + 10), at(-halfL - 14, halfW + 10)], 'rgba(96,116,78,0.9)');
  groundPolygon(ctx, camera, [at(-halfL, -halfW), at(halfL, -halfW), at(halfL, halfW), at(-halfL, halfW)], '#3c4148');
  // Threshold piano keys at both ends.
  for (const endSign of [-1, 1]) {
    for (let k = -2; k <= 2; k++) {
      const across = k * halfW * 0.34;
      groundPolygon(ctx, camera, [
        at(endSign * (halfL - 26), across - 3), at(endSign * (halfL - 4), across - 3),
        at(endSign * (halfL - 4), across + 3), at(endSign * (halfL - 26), across + 3),
      ], '#f2f4f6');
    }
  }
  // Centreline dashes.
  for (let along = -halfL + 44; along < halfL - 40; along += 52) {
    groundPolygon(ctx, camera, [at(along, -1.6), at(along + 26, -1.6), at(along + 26, 1.6), at(along, 1.6)], 'rgba(245,246,248,0.92)');
  }
  // Edge lights, gently pulsing so the strip reads at dusk.
  const pulse = 0.65 + 0.35 * Math.sin(time * 2.4);
  for (let along = -halfL; along <= halfL; along += 56) {
    for (const across of [-halfW - 3, halfW + 3]) {
      const [x, y, z] = at(along, across, 1.1);
      const p = camera.project(x, y, z);
      if (p.depth < 4) continue;
      const r = Math.max(1.4, 26 * p.scale * 0.06);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 2.4, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,196,92,${0.22 * pulse})`;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd98a';
      ctx.fill();
    }
  }
}

function drawDropYard(ctx, camera, objective, time) {
  const groundY = Math.max(heightAt(objective.x, objective.z), 1) + 0.6;
  const pulse = 1 + Math.sin(time * 3) * 0.05;
  for (const [radius, style, width] of [
    [objective.radius * pulse, 'rgba(255,209,102,0.95)', 5],
    [objective.radius * 0.55, 'rgba(255,255,255,0.85)', 3],
  ]) {
    ctx.beginPath();
    for (let k = 0; k <= 36; k++) {
      const angle = (k / 36) * Math.PI * 2;
      const p = camera.project(objective.x + Math.cos(angle) * radius, groundY, objective.z + Math.sin(angle) * radius);
      if (p.depth < 3) continue;
      if (k === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  const top = camera.project(objective.x, groundY + 190, objective.z);
  const base = camera.project(objective.x, groundY, objective.z);
  if (top.depth > 3) {
    const beam = ctx.createLinearGradient(base.x, base.y, top.x, top.y);
    beam.addColorStop(0, 'rgba(255,209,102,0.4)');
    beam.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.strokeStyle = beam;
    ctx.lineWidth = Math.max(3, base.scale * 7);
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(top.x, top.y);
    ctx.stroke();
  }
}

function drawPineTree(ctx, camera, tree, sky) {
  const base = camera.project(tree.x, tree.h, tree.z);
  if (base.depth < 58 || base.depth > 2400) return;
  const top = camera.project(tree.x, tree.h + tree.size, tree.z);
  const width = tree.size * 0.42 * base.scale;
  const fogT = Math.min(0.8, 1 - Math.exp(-base.depth / 2900));
  const green = mix(mix([34, 92, 52], [58, 126, 66], tree.tone), sky.fog, fogT);
  ctx.fillStyle = css(green);
  for (let layer = 0; layer < 3; layer++) {
    const t = layer / 3;
    const yBase = base.y + (top.y - base.y) * t * 0.92;
    const yTip = base.y + (top.y - base.y) * (t + 0.48);
    const w = width * (1 - t * 0.55);
    ctx.beginPath();
    ctx.moveTo(base.x - w, yBase);
    ctx.lineTo(base.x + w, yBase);
    ctx.lineTo(base.x, yTip);
    ctx.closePath();
    ctx.fill();
  }
}

function drawHarbourHouse(ctx, camera, house, sky) {
  const cos = Math.cos(house.turn), sin = Math.sin(house.turn);
  const corner = (lx, lz, y) => camera.project(
    house.x + lx * cos - lz * sin, y, house.z + lx * sin + lz * cos,
  );
  const hw = house.w / 2, hd = house.d / 2;
  const baseY = house.h, topY = house.h + house.tall;
  const base = [corner(-hw, -hd, baseY), corner(hw, -hd, baseY), corner(hw, hd, baseY), corner(-hw, hd, baseY)];
  if (base[0].depth < 8 || base[0].depth > 2600) return;
  const top = [corner(-hw, -hd, topY), corner(hw, -hd, topY), corner(hw, hd, topY), corner(-hw, hd, topY)];
  const wallColours = [[238, 226, 205], [226, 196, 168], [205, 220, 228], [240, 214, 190]];
  const roofColours = [[168, 74, 58], [120, 84, 70], [92, 104, 122], [184, 96, 64]];
  const wall = wallColours[Math.floor(house.wall * wallColours.length) % wallColours.length];
  const roof = roofColours[Math.floor(house.roof * roofColours.length) % roofColours.length];
  const fogT = Math.min(0.8, 1 - Math.exp(-base[0].depth / 2900));
  for (let face = 0; face < 4; face++) {
    const next = (face + 1) % 4;
    ctx.beginPath();
    ctx.moveTo(base[face].x, base[face].y);
    ctx.lineTo(base[next].x, base[next].y);
    ctx.lineTo(top[next].x, top[next].y);
    ctx.lineTo(top[face].x, top[face].y);
    ctx.closePath();
    ctx.fillStyle = css(mix(shade(wall, face % 2 ? 0.78 : 0.98), sky.fog, fogT));
    ctx.fill();
  }
  const ridgeY = topY + house.tall * 0.34;
  const ridgeA = corner(-hw, 0, ridgeY);
  const ridgeB = corner(hw, 0, ridgeY);
  for (const [a, b, ridge] of [[top[0], top[1], ridgeB], [top[2], top[3], ridgeA]]) {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(ridge === ridgeB ? ridgeB.x : ridgeA.x, ridge === ridgeB ? ridgeB.y : ridgeA.y);
    ctx.lineTo(ridge === ridgeB ? ridgeA.x : ridgeB.x, ridge === ridgeB ? ridgeA.y : ridgeB.y);
    ctx.closePath();
    ctx.fillStyle = css(mix(roof, sky.fog, fogT));
    ctx.fill();
  }
  // Lit windows read as a lived-in town, especially at dusk.
  if (base[0].depth < 900) {
    ctx.fillStyle = 'rgba(255,214,130,0.95)';
    const win = Math.max(1.6, base[0].scale * 2.2);
    for (let k = 0; k < 3; k++) {
      const wx = base[1].x + (base[2].x - base[1].x) * (0.25 + k * 0.25);
      const wy = base[1].y + (top[1].y - base[1].y) * 0.55;
      ctx.fillRect(wx - win / 2, wy - win / 2, win, win * 1.3);
    }
  }
}

function drawLighthouse(ctx, camera, sky, time) {
  const baseH = heightAt(LIGHTHOUSE.x, LIGHTHOUSE.z);
  const base = camera.project(LIGHTHOUSE.x, baseH, LIGHTHOUSE.z);
  if (base.depth < 8 || base.depth > 3400) return;
  const top = camera.project(LIGHTHOUSE.x, baseH + 54, LIGHTHOUSE.z);
  const w = Math.max(2, 7 * base.scale);
  for (let band = 0; band < 4; band++) {
    const y0 = base.y + (top.y - base.y) * (band / 4);
    const y1 = base.y + (top.y - base.y) * ((band + 1) / 4);
    const w0 = w * (1 - band * 0.11);
    const w1 = w * (1 - (band + 1) * 0.11);
    ctx.beginPath();
    ctx.moveTo(base.x - w0, y0);
    ctx.lineTo(base.x + w0, y0);
    ctx.lineTo(base.x + w1, y1);
    ctx.lineTo(base.x - w1, y1);
    ctx.closePath();
    ctx.fillStyle = band % 2 ? '#c8433c' : '#f4efe4';
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(top.x, top.y - w * 0.5, Math.max(2.4, w * 0.55), 0, Math.PI * 2);
  ctx.fillStyle = '#2c3440';
  ctx.fill();
  const lampGlow = ctx.createRadialGradient(top.x, top.y - w * 0.5, 1, top.x, top.y - w * 0.5, w * 7);
  lampGlow.addColorStop(0, 'rgba(255,230,160,0.9)');
  lampGlow.addColorStop(1, 'rgba(255,230,160,0)');
  ctx.fillStyle = lampGlow;
  ctx.beginPath();
  ctx.arc(top.x, top.y - w * 0.5, w * 7, 0, Math.PI * 2);
  ctx.fill();
  if (sky === SKIES.dusk) {
    const sweep = time * 0.55;
    const beamEnd = camera.project(
      LIGHTHOUSE.x + Math.sin(sweep) * 900, baseH + 40, LIGHTHOUSE.z - Math.cos(sweep) * 900,
    );
    if (beamEnd.depth > 0) {
      ctx.beginPath();
      ctx.moveTo(top.x, top.y - w * 0.5);
      ctx.lineTo(beamEnd.x, beamEnd.y - 26);
      ctx.lineTo(beamEnd.x, beamEnd.y + 26);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,236,180,0.16)';
      ctx.fill();
    }
  }
}

function drawDeliveryRing(ctx, camera, objective, state, time) {
  const facing = objective.facing ?? 0;
  const side = { x: Math.cos(facing), z: Math.sin(facing) };
  const pulse = state === 'next' ? 1 + Math.sin(time * 3.2) * 0.045 : 1;
  const radius = objective.radius * pulse;
  const points = [];
  for (let k = 0; k <= 40; k++) {
    const angle = (k / 40) * Math.PI * 2;
    const p = camera.project(
      objective.x + side.x * Math.cos(angle) * radius,
      objective.y + Math.sin(angle) * radius,
      objective.z + side.z * Math.cos(angle) * radius,
    );
    points.push(p);
  }
  if (points[0].depth < 4) return;
  const centre = camera.project(objective.x, objective.y, objective.z);
  if (state === 'next') {
    ctx.beginPath();
    points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,209,102,0.13)';
    ctx.fill();
    const ground = camera.project(objective.x, Math.max(heightAt(objective.x, objective.z), 0), objective.z);
    if (ground.depth > 4) {
      ctx.beginPath();
      ctx.moveTo(centre.x, centre.y + radius * centre.scale);
      ctx.lineTo(ground.x, ground.y);
      ctx.strokeStyle = 'rgba(255,209,102,0.35)';
      ctx.lineWidth = Math.max(2, centre.scale * 2.4);
      ctx.stroke();
    }
  }
  const ringColour = state === 'next' ? '#ffd166' : state === 'done' ? 'rgba(120,220,150,0.32)' : 'rgba(94,209,214,0.75)';
  ctx.beginPath();
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.strokeStyle = ringColour;
  ctx.lineWidth = Math.max(2.5, centre.scale * (state === 'next' ? 3.4 : 2.2));
  ctx.shadowColor = ringColour;
  ctx.shadowBlur = state === 'next' ? 18 : 6;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.beginPath();
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = Math.max(1, centre.scale * 0.9);
  ctx.stroke();
}

function drawCloudPuffs(ctx, camera, clouds, sky) {
  const sorted = clouds
    .map((cloud) => ({ cloud, p: camera.project(cloud.x, cloud.y, cloud.z) }))
    .filter(({ p }) => p.depth > 60 && p.depth < 7000)
    .sort((a, b) => b.p.depth - a.p.depth);
  for (const { cloud, p } of sorted) {
    const fogT = Math.min(0.75, 1 - Math.exp(-p.depth / 3800));
    const body = mix([255, 255, 255], sky.fog, fogT * 0.8);
    const shadeTone = mix([206, 218, 234], sky.fog, fogT * 0.8);
    for (let k = 0; k < cloud.puffs; k++) {
      const offset = (k - cloud.puffs / 2) * cloud.size * 0.34 * p.scale;
      const wobble = Math.sin(cloud.seed + k * 2.3) * cloud.size * 0.08 * p.scale;
      const r = cloud.size * (0.3 + 0.14 * Math.sin(cloud.seed * 3 + k * 1.7)) * p.scale;
      ctx.beginPath();
      ctx.ellipse(p.x + offset, p.y + wobble + r * 0.18, r, r * 0.52, 0, 0, Math.PI * 2);
      ctx.fillStyle = css(shadeTone, 0.55);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(p.x + offset, p.y + wobble, r * 0.92, r * 0.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = css(body, 0.82);
      ctx.fill();
    }
  }
}

export function drawWorldScene(ctx, view, camera) {
  const { plane, sky, objectives, currentIndex, parcels, particles, trees, houses, clouds, time } = view;
  const sunDir = drawSkyAndSun(ctx, camera, sky, time);
  drawCloudPuffs(ctx, camera, clouds, sky);
  drawTerrainMesh(ctx, camera, plane, sky, sunDir);
  for (const strip of RUNWAYS) drawRunwayStrip(ctx, camera, strip, time);
  const current = objectives[currentIndex];
  if (current && current.kind === 'drop') drawDropYard(ctx, camera, current, time);

  const props = [];
  for (const tree of trees) props.push({ depth: camera.project(tree.x, tree.h, tree.z).depth, draw: () => drawPineTree(ctx, camera, tree, sky) });
  for (const house of houses) props.push({ depth: camera.project(house.x, house.h, house.z).depth, draw: () => drawHarbourHouse(ctx, camera, house, sky) });
  props.push({ depth: camera.project(LIGHTHOUSE.x, 0, LIGHTHOUSE.z).depth, draw: () => drawLighthouse(ctx, camera, sky, time) });
  props.filter((p) => p.depth > 4).sort((a, b) => b.depth - a.depth).forEach((p) => p.draw());

  objectives.forEach((objective, index) => {
    if (objective.kind !== 'ring') return;
    const state = index < currentIndex ? 'done' : index === currentIndex ? 'next' : 'later';
    drawDeliveryRing(ctx, camera, objective, state, time);
  });

  for (const parcel of parcels) {
    const p = camera.project(parcel.x, parcel.y, parcel.z);
    if (p.depth < 4) continue;
    const s = Math.max(3, 3.4 * p.scale);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(parcel.spin);
    ctx.fillStyle = '#b07a45';
    ctx.fillRect(-s / 2, -s / 2, s, s);
    ctx.strokeStyle = '#7c5228';
    ctx.lineWidth = Math.max(1, s * 0.14);
    ctx.strokeRect(-s / 2, -s / 2, s, s);
    ctx.beginPath();
    ctx.moveTo(-s / 2, 0); ctx.lineTo(s / 2, 0);
    ctx.moveTo(0, -s / 2); ctx.lineTo(0, s / 2);
    ctx.stroke();
    ctx.restore();
    if (parcel.chute) {
      ctx.beginPath();
      ctx.arc(p.x, p.y - s * 1.15, s * 0.95, Math.PI, 0);
      ctx.fillStyle = '#e4572e';
      ctx.fill();
    }
  }

  for (const particle of particles) {
    const p = camera.project(particle.x, particle.y, particle.z);
    if (p.depth < 3) continue;
    const r = Math.min(26, Math.max(1, particle.size * p.scale));
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = particle.colour.replace('ALPHA', String(Math.max(0, particle.life) * particle.alpha));
    ctx.fill();
  }
}
