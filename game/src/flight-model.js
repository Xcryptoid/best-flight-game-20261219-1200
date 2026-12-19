// How the little mail plane flies: throttle sets power, bank turns, pitch
// trades speed for height. Fly too slow nose-high and she stalls; arrive at
// the ground too fast or too steep and the hull pays for it. Fuel burns with
// throttle, so a heavy hand on a long leg is a decision, not a default.

import { heightAt, runwayUnder, RUNWAYS } from './world-terrain.js';

export const STALL_SPEED = 24; // m/s, below this the wing gives up
export const ROTATE_SPEED = 30;
export const MAX_SPEED = 92;

export function createPlaneState(start, fuel) {
  const plane = {
    x: 0, y: 0, z: 0, heading: 0, pitch: 0, bank: 0,
    speed: 0, throttle: 0, fuel, hull: 100,
    airborne: false, engineOn: true, stalled: false,
    verticalSpeed: 0, propAngle: 0, gearDown: true,
    touchdown: null, crashed: null,
  };
  if (start.mode === 'runway') {
    const strip = RUNWAYS.find((s) => s.id === start.stripId);
    plane.x = strip.x;
    plane.z = strip.z + strip.length * 0.36;
    plane.y = strip.elevation + 2.2;
    plane.heading = strip.heading;
  } else {
    plane.x = start.x; plane.y = start.y; plane.z = start.z;
    plane.heading = start.heading; plane.speed = start.speed;
    plane.throttle = 0.62; plane.airborne = true;
  }
  return plane;
}

export function forwardVector(plane) {
  return { x: Math.sin(plane.heading), z: -Math.cos(plane.heading) };
}

function clamp(value, lo, hi) { return Math.max(lo, Math.min(hi, value)); }

export function stepFlightPhysics(plane, input, dt) {
  const events = [];
  if (plane.crashed) return events;

  // Throttle: keys nudge it, the wheel sets it, an empty tank kills the engine.
  plane.throttle = clamp(plane.throttle + input.throttleDelta, 0, 1);
  if (plane.fuel <= 0 && plane.engineOn) {
    plane.engineOn = false;
    events.push({ type: 'engine-out' });
  }
  if (plane.engineOn) plane.fuel = Math.max(0, plane.fuel - dt * (0.35 + plane.throttle * 1.55));

  // Stick: bank rolls toward the input, pitch follows with speed authority.
  const authority = clamp(plane.speed / 46, 0.25, 1);
  const targetBank = input.bank * 1.05;
  plane.bank += (targetBank - plane.bank) * Math.min(1, dt * 3.4);
  const targetPitch = input.pitch * 0.52;
  plane.pitch += (targetPitch - plane.pitch) * Math.min(1, dt * 2.6 * authority + dt * 0.4);

  // Energy: thrust pushes, drag and climbing bleed speed, diving gains it.
  const thrust = plane.engineOn ? plane.throttle * 26 : 0;
  const drag = 0.0038 * plane.speed * plane.speed + 1.6;
  const gravityAlongPath = -Math.sin(plane.pitch) * 17;
  plane.speed = clamp(plane.speed + (thrust - drag + gravityAlongPath) * dt, 0, MAX_SPEED + 18);

  // Stall: slow and nose-high, the nose drops and lift fades until speed returns.
  plane.stalled = plane.airborne && plane.speed < STALL_SPEED && plane.pitch > -0.05;
  if (plane.stalled) {
    plane.pitch = Math.max(-0.42, plane.pitch - dt * 0.9);
    if (!plane.stallWarned) { events.push({ type: 'stall' }); plane.stallWarned = true; }
  } else {
    plane.stallWarned = false;
  }

  // Turn rate comes from bank, disciplined by speed: fast and flat goes wide.
  if (plane.airborne) {
    plane.heading += Math.tan(plane.bank) * (9.8 / Math.max(plane.speed, 18)) * dt * 1.35;
  } else if (plane.speed > 4) {
    plane.heading += input.bank * dt * 0.22 * clamp(plane.speed / 22, 0, 1);
  }

  const fwd = forwardVector(plane);
  const climb = plane.airborne ? Math.sin(plane.pitch) * plane.speed : 0;
  const sinkWhenStalled = plane.stalled ? -9 : 0;
  plane.verticalSpeed = climb + sinkWhenStalled;
  plane.x += fwd.x * Math.cos(plane.pitch) * plane.speed * dt;
  plane.z += fwd.z * Math.cos(plane.pitch) * plane.speed * dt;
  plane.y += plane.verticalSpeed * dt;
  plane.propAngle += dt * (plane.engineOn ? 14 + plane.throttle * 46 : Math.max(0, plane.speed * 0.22));

  const ground = heightAt(plane.x, plane.z);
  const bellyHeight = 2.2;
  if (!plane.airborne) {
    plane.y = ground + bellyHeight;
    plane.pitch *= Math.max(0, 1 - dt * 4);
    if (plane.speed >= ROTATE_SPEED && input.pitch > 0.18) {
      plane.airborne = true;
      plane.y += 1.5;
      events.push({ type: 'takeoff' });
    } else if (ground < 1 && plane.speed > 12) {
      plane.crashed = 'You rolled off the strip into the sea.';
      events.push({ type: 'crash' });
    }
  } else if (plane.y <= ground + bellyHeight) {
    judgeTouchdown(plane, ground, events);
  }
  plane.y = Math.min(plane.y, 1150);
  return events;
}

function judgeTouchdown(plane, ground, events) {
  const strip = runwayUnder(plane.x, plane.z);
  const sink = -plane.verticalSpeed;
  const headingError = strip ? Math.abs(angleGap(plane.heading, strip.heading)) : Math.PI;
  const aligned = strip && (headingError < 0.35 || headingError > Math.PI - 0.35);

  if (ground < 1.5 && !strip) {
    plane.crashed = 'Ditched in the sea. The post is soggy, the pilot is fine.';
    events.push({ type: 'crash' });
    return;
  }
  if (sink > 13 || Math.abs(plane.bank) > 0.75 || plane.speed > 78) {
    plane.hull = Math.max(0, plane.hull - 55);
    plane.crashed = sink > 13
      ? 'Came down far too hard — the undercarriage folded.'
      : 'Hit the ground too fast and cartwheeled.';
    events.push({ type: 'crash' });
    return;
  }
  if (!aligned) {
    // Rough-field arrival: survivable if gentle, but it bends things.
    const damage = sink > 6 ? 34 : 16;
    plane.hull = Math.max(0, plane.hull - damage);
    plane.airborne = false;
    plane.y = ground + 2.2;
    plane.pitch = 0;
    plane.touchdown = { strip: null, quality: 'rough', sink };
    events.push({ type: 'rough-landing', damage });
    if (plane.hull <= 0) {
      plane.crashed = 'The airframe gave up on the rough ground.';
      events.push({ type: 'crash' });
    }
    return;
  }
  const damage = sink > 7 ? 18 : sink > 4.5 ? 7 : 0;
  plane.hull = Math.max(0, plane.hull - damage);
  plane.airborne = false;
  plane.y = strip.elevation + 2.2;
  plane.pitch = 0;
  plane.bank *= 0.3;
  plane.touchdown = {
    strip,
    quality: damage === 0 ? 'greased' : damage <= 7 ? 'firm' : 'heavy',
    sink,
  };
  events.push({ type: 'landing', strip, quality: plane.touchdown.quality, damage });
}

export function angleGap(a, b) {
  let gap = (a - b) % (Math.PI * 2);
  if (gap > Math.PI) gap -= Math.PI * 2;
  if (gap < -Math.PI) gap += Math.PI * 2;
  return gap;
}

export function altitudeFeet(plane) { return Math.max(0, Math.round(plane.y * 3.281)); }
export function speedKnots(plane) { return Math.round(plane.speed * 1.944); }
export function headingDegrees(plane) {
  const deg = Math.round(((plane.heading * 180) / Math.PI) % 360);
  return (deg + 360) % 360;
}
