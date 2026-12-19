// Ternwing Post — boot, game state and the frame loop. The modules around
// this file each do one job (terrain, flight, rendering, instruments,
// screens, sound, input); this one conducts: title board → sortie →
// delivery or delay, checking objectives as the plane meets them.

import { heightAt, scatterPineTrees, buildHarbourTown, scatterClouds, RUNWAYS } from './world-terrain.js';
import { MISSIONS, objectiveLabel, scoreForObjective, starsForSortie } from './missions.js';
import { createPlaneState, stepFlightPhysics, forwardVector } from './flight-model.js';
import { createPilotInput } from './input-controls.js';
import { createAudioEngine } from './audio-engine.js';
import { SKIES, buildChaseCamera, drawWorldScene } from './render-scene.js';
import { drawCourierPlane, drawPlaneGroundShadow } from './draw-aircraft.js';
import {
  drawInstrumentPanel, drawCompassTape, drawMissionCard,
  drawTargetMarker, drawFlightWarnings, drawControlsHint,
} from './hud-instruments.js';
import { drawTitleScreen, drawPauseOverlay, drawCrashScreen, drawResultsScreen, drawCentreBanner } from './screens.js';
import { applyShotScene } from './shot-scenes.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const input = createPilotInput(canvas);
const audio = createAudioEngine();

const world = {
  trees: scatterPineTrees(900),
  houses: buildHarbourTown(),
  clouds: scatterClouds(46),
};

const game = {
  state: 'title',
  selected: 0,
  mission: MISSIONS[0],
  plane: null,
  objectives: [],
  currentIndex: 0,
  score: 0,
  seconds: 0,
  parcels: [],
  particles: [],
  banner: null,
  cameraClose: false,
  result: null,
  time: 0,
  frozen: false,
  startMission,
};

function faceRingsAlongRoute(mission, objectives) {
  let from = mission.start.mode === 'air'
    ? { x: mission.start.x, z: mission.start.z }
    : { x: RUNWAYS[0].x, z: RUNWAYS[0].z };
  for (const objective of objectives) {
    if (objective.kind === 'ring') {
      objective.facing = Math.atan2(objective.x - from.x, -(objective.z - from.z));
      from = objective;
    } else if (objective.kind === 'drop') {
      from = objective;
    }
  }
}

function startMission(index, options = {}) {
  const mission = MISSIONS[index];
  game.mission = mission;
  game.selected = index;
  game.objectives = mission.objectives.map((objective) => ({ ...objective }));
  faceRingsAlongRoute(mission, game.objectives);
  game.plane = createPlaneState(mission.start, mission.fuel);
  game.currentIndex = 0;
  game.score = 0;
  game.seconds = 0;
  game.parcels = [];
  game.particles = [];
  game.result = null;
  game.banner = options.forTitle ? null : {
    text: mission.name,
    sub: mission.start.mode === 'runway'
      ? 'Throttle up (Shift), lift off at 58 kt'
      : 'You are already aloft — follow the gold marker',
    life: 3.4, total: 3.8, colour: '#fff8e8',
  };
  game.state = 'flying';
  statusLine.textContent = `${mission.name}. ${mission.brief}`;
}

// Behind the title board the plane cruises the coast on its own, so the
// first thing a pilot sees is the island, not a parked tailwheel.
function poseTitleBackdrop() {
  Object.assign(game.plane, {
    x: 640, y: 265, z: 1180, heading: -0.55, pitch: 0.02, bank: -0.2,
    speed: 54, throttle: 0.68, airborne: true,
  });
}

function showBanner(text, sub, colour = '#fff8e8') {
  game.banner = { text, sub, life: 2.6, total: 3.0, colour };
}

function currentObjective() {
  return game.objectives[game.currentIndex] || null;
}

function completeObjective(centredness, headline) {
  const objective = currentObjective();
  const gained = scoreForObjective(objective, centredness);
  game.score += gained;
  game.currentIndex++;
  audio.ringChime();
  const next = currentObjective();
  if (!next) {
    finishSortie();
  } else {
    showBanner(headline, `+${gained} · Next: ${objectiveLabel(next, game.currentIndex, game.objectives.length)}`, '#b8f0c0');
  }
}

function finishSortie() {
  const plane = game.plane;
  const landingBonus = Math.round(plane.hull * 4 + plane.fuel * 6);
  game.score += landingBonus;
  game.result = {
    missionName: game.mission.name,
    score: game.score,
    seconds: game.seconds,
    hull: plane.hull,
    fuelLeft: plane.fuel,
    stars: starsForSortie({ hull: plane.hull, fuelLeft: plane.fuel, seconds: game.seconds, parSeconds: 420 }),
    landingQuality: plane.touchdown ? plane.touchdown.quality : 'arrived',
  };
  game.state = 'results';
  audio.fanfare();
  statusLine.textContent = `Delivered. Score ${game.score}.`;
}

function dropParcel() {
  const objective = currentObjective();
  if (!objective || objective.kind !== 'drop' || !game.plane.airborne) return;
  const plane = game.plane;
  const fwd = forwardVector(plane);
  game.parcels.push({
    x: plane.x, y: plane.y - 3, z: plane.z,
    vx: fwd.x * plane.speed, vy: plane.verticalSpeed - 2, vz: fwd.z * plane.speed,
    spin: 0, chute: false, age: 0,
  });
  showBanner('Parcel away!', 'Watch where she drifts…', '#ffd166');
}

function stepParcels(dt) {
  const objective = currentObjective();
  for (const parcel of game.parcels) {
    parcel.age += dt;
    if (parcel.age > 0.85) parcel.chute = true;
    parcel.vy -= (parcel.chute ? 3.2 : 9.8) * dt;
    if (parcel.chute) parcel.vy = Math.max(parcel.vy, -7.5);
    const drag = parcel.chute ? 0.55 : 0.06;
    parcel.vx -= parcel.vx * drag * dt;
    parcel.vz -= parcel.vz * drag * dt;
    parcel.x += parcel.vx * dt;
    parcel.y += parcel.vy * dt;
    parcel.z += parcel.vz * dt;
    parcel.spin += dt * (parcel.chute ? 0.6 : 3.2);
    const ground = Math.max(heightAt(parcel.x, parcel.z), 0);
    if (parcel.y <= ground + 1.2 && !parcel.landed) {
      parcel.landed = true;
      parcel.y = ground + 1.2;
      audio.parcelThud();
      spawnDust(parcel.x, ground + 2, parcel.z, 10, 'rgba(214,196,160,ALPHA)');
      if (objective && objective.kind === 'drop') {
        const distance = Math.hypot(parcel.x - objective.x, parcel.z - objective.z);
        if (distance <= objective.radius) {
          completeObjective(1 - distance / objective.radius, 'Parcel delivered!');
        } else {
          showBanner('Missed the yard', `${Math.round(distance)} m off — circle round and drop again`, '#ff9d8a');
        }
      }
    }
  }
  game.parcels = game.parcels.filter((parcel) => !parcel.landed || parcel.age < 14);
}

function spawnDust(x, y, z, count, colour) {
  for (let i = 0; i < count; i++) {
    game.particles.push({
      x: x + (Math.random() - 0.5) * 8, y: y + Math.random() * 3, z: z + (Math.random() - 0.5) * 8,
      vx: (Math.random() - 0.5) * 7, vy: 2 + Math.random() * 4, vz: (Math.random() - 0.5) * 7,
      size: 2.5 + Math.random() * 3.5, life: 1, alpha: 0.5, colour,
    });
  }
}

function stepParticles(dt) {
  if (dt <= 0) return;
  const plane = game.plane;
  if (plane && plane.engineOn && plane.throttle > 0.25 && Math.random() < 0.75) {
    const fwd = forwardVector(plane);
    game.particles.push({
      x: plane.x - fwd.x * 9, y: plane.y - 1, z: plane.z - fwd.z * 9,
      vx: -fwd.x * 6, vy: 1.2, vz: -fwd.z * 6,
      size: 1.1 + plane.throttle * 1.3, life: 0.8, alpha: 0.34,
      colour: 'rgba(240,244,248,ALPHA)',
    });
  }
  if (plane && plane.airborne && Math.abs(plane.bank) > 0.62) {
    const side = { x: Math.cos(plane.heading), z: Math.sin(plane.heading) };
    for (const sign of [-1, 1]) {
      game.particles.push({
        x: plane.x + side.x * sign * 11, y: plane.y + 1.5, z: plane.z + side.z * sign * 11,
        vx: 0, vy: -0.6, vz: 0, size: 1.5, life: 0.65, alpha: 0.5,
        colour: 'rgba(255,255,255,ALPHA)',
      });
    }
  }
  for (const particle of game.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.z += particle.vz * dt;
    particle.life -= dt * 0.9;
    particle.size += dt * 2.2;
  }
  game.particles = game.particles.filter((particle) => particle.life > 0).slice(-260);
}

function checkRingObjective() {
  const objective = currentObjective();
  if (!objective || objective.kind !== 'ring' || !game.plane.airborne) return;
  const plane = game.plane;
  const distance = Math.hypot(plane.x - objective.x, plane.y - objective.y, plane.z - objective.z);
  if (distance < objective.radius * 0.98) {
    const centredness = Math.max(0, 1 - distance / objective.radius);
    spawnDust(objective.x, objective.y, objective.z, 16, 'rgba(255,209,102,ALPHA)');
    completeObjective(centredness, centredness > 0.72 ? 'Dead centre!' : 'Through the ring!');
  }
}

function checkLandingObjective() {
  const objective = currentObjective();
  const plane = game.plane;
  if (!objective || objective.kind !== 'land' || plane.airborne || plane.crashed) return;
  if (!plane.touchdown || !plane.touchdown.strip) return;
  if (plane.touchdown.strip.id !== objective.stripId) return;
  if (plane.speed > 7) return;
  const quality = plane.touchdown.quality;
  plane.touchdown = null;
  if (game.currentIndex === game.objectives.length - 1) {
    game.score += scoreForObjective(objective, quality === 'greased' ? 1 : 0.5);
    game.currentIndex++;
    finishSortie();
  } else {
    plane.fuel = Math.min(100, plane.fuel + 55);
    completeObjective(quality === 'greased' ? 1 : 0.5, `Down at ${objective.label.replace('Land at ', '')} — refuelled`);
  }
}

function handleFlightEvents(events) {
  for (const event of events) {
    if (event.type === 'takeoff') showBanner('Airborne!', 'Follow the gold marker', '#b8f0c0');
    if (event.type === 'stall') audio.stallHorn();
    if (event.type === 'engine-out') showBanner('Engine out!', 'Glide her home — keep the speed up', '#ff9d8a');
    if (event.type === 'landing') {
      audio.landingThump();
      spawnDust(game.plane.x, game.plane.y, game.plane.z, 18, 'rgba(214,196,160,ALPHA)');
      if (currentObjective()?.kind !== 'land') {
        showBanner(`Touchdown — ${event.quality}`, 'Roll out, throttle up and lift off again when ready');
      }
    }
    if (event.type === 'rough-landing') {
      audio.landingThump();
      showBanner('Rough arrival!', `Hull −${event.damage}. Find a strip next time`, '#ff9d8a');
    }
    if (event.type === 'crash') {
      audio.landingThump();
      spawnDust(game.plane.x, game.plane.y + 2, game.plane.z, 34, 'rgba(120,110,100,ALPHA)');
      game.state = 'crashed';
      statusLine.textContent = game.plane.crashed;
    }
  }
}

function handleActions(actions) {
  for (const action of actions) {
    audio.start();
    if (action.startsWith('mission-') && game.state === 'title') {
      game.selected = Number(action.slice(-1));
      startMission(game.selected, { forTitle: true });
      poseTitleBackdrop();
      game.state = 'title';
    } else if (action === 'confirm') {
      if (game.state === 'title') startMission(game.selected);
      else if (game.state === 'results' || game.state === 'crashed') {
        startMission(game.selected, { forTitle: true });
        poseTitleBackdrop();
        game.state = 'title';
      }
    } else if (action === 'pause') {
      if (game.state === 'flying') game.state = 'paused';
      else if (game.state === 'paused') game.state = 'flying';
    } else if (action === 'restart') {
      if (game.state !== 'title') startMission(game.selected);
    } else if (action === 'drop' && game.state === 'flying') {
      dropParcel();
    } else if (action === 'camera') {
      game.cameraClose = !game.cameraClose;
    } else if (action === 'mute') {
      showBanner(audio.toggleMute() ? 'Sound off' : 'Sound on', '', '#f7ecd4');
    }
  }
}

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { width: window.innerWidth, height: window.innerHeight };
}

let viewSize = resizeCanvas();
window.addEventListener('resize', () => { viewSize = resizeCanvas(); });

function targetForMarker() {
  const objective = currentObjective();
  if (!objective) return null;
  if (objective.kind === 'land') {
    const strip = RUNWAYS.find((s) => s.id === objective.stripId);
    return { x: strip.x, y: strip.elevation + 26, z: strip.z };
  }
  if (objective.kind === 'drop') {
    return { x: objective.x, y: Math.max(heightAt(objective.x, objective.z), 0) + 30, z: objective.z };
  }
  return objective;
}

function drawFrame() {
  const { width, height } = viewSize;
  const plane = game.plane;
  const sky = SKIES[game.mission.timeOfDay];
  const camera = buildChaseCamera(plane, width, height, game.cameraClose);
  drawWorldScene(ctx, {
    plane, sky,
    objectives: game.objectives,
    currentIndex: game.currentIndex,
    parcels: game.parcels,
    particles: game.particles,
    trees: world.trees,
    houses: world.houses,
    clouds: world.clouds,
    time: game.time,
  }, camera);
  drawPlaneGroundShadow(ctx, camera, plane, Math.max(heightAt(plane.x, plane.z), 0));

  const planeSize = Math.min(width * 0.34, height * 0.52) * (game.cameraClose ? 1.5 : 1);
  drawCourierPlane(ctx, {
    cx: width / 2,
    cy: height * 0.585 - plane.pitch * height * 0.09,
    size: planeSize,
    bank: plane.bank,
    pitch: plane.pitch,
    propAngle: plane.propAngle,
    time: game.time,
    engineOn: plane.engineOn,
    hull: plane.hull,
  });

  if (game.state === 'title') {
    drawTitleScreen(ctx, width, height, game.selected, game.time);
    return;
  }
  drawCompassTape(ctx, width, plane);
  const objective = currentObjective();
  drawMissionCard(
    ctx, game.mission,
    objective ? objectiveLabel(objective, game.currentIndex, game.objectives.length) : 'Sortie complete',
    game.currentIndex, game.objectives.length, game.score, game.seconds,
  );
  if (game.state === 'flying' || game.state === 'paused') {
    drawTargetMarker(ctx, camera, targetForMarker(), plane, game.time);
  }
  drawInstrumentPanel(ctx, width, height, plane);
  drawFlightWarnings(ctx, width, height, plane, game.time);
  drawControlsHint(ctx, width, height);
  drawCentreBanner(ctx, width, height, game.banner);
  if (game.state === 'paused') drawPauseOverlay(ctx, width, height);
  if (game.state === 'crashed') drawCrashScreen(ctx, width, height, plane.crashed, game.score);
  if (game.state === 'results' && game.result) drawResultsScreen(ctx, width, height, game.result);
}

let lastTimestamp = performance.now();
function frameLoop(now) {
  const dt = game.frozen ? 0 : Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  game.time += dt;
  handleActions(input.drainActions());

  if (game.state === 'flying' && dt > 0) {
    game.seconds += dt;
    const stick = input.readStick(dt);
    // Rolling friction and brakes once down, so landings can actually stop.
    if (!game.plane.airborne && game.plane.throttle < 0.08) {
      game.plane.speed = Math.max(0, game.plane.speed - dt * 13);
    }
    const events = stepFlightPhysics(game.plane, stick, dt);
    handleFlightEvents(events);
    checkRingObjective();
    checkLandingObjective();
    stepParcels(dt);
    stepParticles(dt);
    audio.setFlightSound(game.plane.throttle, game.plane.speed, game.plane.engineOn);
  } else if (game.state === 'title') {
    // Gentle prop idle behind the board.
    game.plane.propAngle += dt * 9;
    stepParticles(dt);
  }
  if (game.banner && dt > 0) {
    game.banner.life -= dt;
    if (game.banner.life <= 0) game.banner = null;
  }
  drawFrame();
  requestAnimationFrame(frameLoop);
}

// Boot: title board over Ternwing Field, or a frozen screenshot scene.
const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName && applyShotScene(shotName, game)) {
  game.frozen = true;
  game.time = 12.5;
} else {
  startMission(0, { forTitle: true });
  poseTitleBackdrop();
  game.state = 'title';
}
requestAnimationFrame(frameLoop);
