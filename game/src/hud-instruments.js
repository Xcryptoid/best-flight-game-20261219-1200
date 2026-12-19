// The panel the pilot actually flies by: lit round gauges (airspeed,
// altimeter, artificial horizon, climb rate), a compass tape across the top,
// throttle / fuel / hull bars, the mission card, and a marker that always
// points at the next job with its range. Everything is drawn big enough to
// read at a glance, because a mail pilot has no time to squint.

import { altitudeFeet, speedKnots, headingDegrees, STALL_SPEED } from './flight-model.js';

const PANEL = 'rgba(18,24,32,0.88)';
const PANEL_EDGE = 'rgba(255,209,102,0.5)';
const CREAM = '#f7ecd4';
const GOLD = '#ffd166';

function roundPanel(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

function drawDial(ctx, cx, cy, radius, label, valueText, fraction, ticks, dangerFrom = 2) {
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#10161f';
  ctx.fill();
  ctx.strokeStyle = 'rgba(247,236,212,0.75)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.86, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,209,102,0.28)';
  ctx.lineWidth = 1;
  ctx.stroke();
  const startAngle = Math.PI * 0.75;
  const sweep = Math.PI * 1.5;
  for (let i = 0; i <= ticks; i++) {
    const t = i / ticks;
    const angle = startAngle + sweep * t;
    const inner = radius * (i % 2 === 0 ? 0.72 : 0.79);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
    ctx.lineTo(cx + Math.cos(angle) * radius * 0.86, cy + Math.sin(angle) * radius * 0.86);
    ctx.strokeStyle = t >= dangerFrom ? '#ff6b5e' : 'rgba(247,236,212,0.9)';
    ctx.lineWidth = i % 2 === 0 ? 2.2 : 1.2;
    ctx.stroke();
  }
  const needleAngle = startAngle + sweep * Math.max(0, Math.min(1, fraction));
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(needleAngle) * radius * 0.16, cy - Math.sin(needleAngle) * radius * 0.16);
  ctx.lineTo(cx + Math.cos(needleAngle) * radius * 0.78, cy + Math.sin(needleAngle) * radius * 0.78);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.1, 0, Math.PI * 2);
  ctx.fillStyle = CREAM;
  ctx.fill();
  ctx.fillStyle = 'rgba(247,236,212,0.85)';
  ctx.font = `600 ${Math.max(9, radius * 0.21)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(label, cx, cy + radius * 0.52);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${Math.max(13, radius * 0.34)}px system-ui, sans-serif`;
  ctx.fillText(valueText, cx, cy + radius * 0.88);
}

function drawArtificialHorizon(ctx, cx, cy, radius, pitch, bank) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-bank);
  const pitchShift = pitch * radius * 1.15;
  ctx.fillStyle = '#4a90c4';
  ctx.fillRect(-radius * 1.6, -radius * 1.6 + pitchShift, radius * 3.2, radius * 1.6);
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(-radius * 1.6, pitchShift, radius * 3.2, radius * 1.6);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-radius * 1.6, pitchShift - 1.4, radius * 3.2, 2.8);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1.6;
  for (const step of [-0.5, -0.25, 0.25, 0.5]) {
    const y = pitchShift + step * radius * 1.15;
    ctx.beginPath();
    ctx.moveTo(-radius * 0.34, y);
    ctx.lineTo(radius * 0.34, y);
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(247,236,212,0.75)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Fixed aircraft symbol.
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - radius * 0.62, cy);
  ctx.lineTo(cx - radius * 0.2, cy);
  ctx.lineTo(cx - radius * 0.2, cy + radius * 0.14);
  ctx.moveTo(cx + radius * 0.62, cy);
  ctx.lineTo(cx + radius * 0.2, cy);
  ctx.lineTo(cx + radius * 0.2, cy + radius * 0.14);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = GOLD;
  ctx.fill();
  ctx.fillStyle = 'rgba(247,236,212,0.9)';
  ctx.font = `600 ${Math.max(9, radius * 0.21)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('ATTITUDE', cx, cy + radius * 0.88);
}

function drawVerticalBar(ctx, x, y, w, h, fraction, colour, label, valueText) {
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 5);
  ctx.fill();
  const filled = Math.max(0, Math.min(1, fraction)) * h;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(x, y + h - filled, w, filled, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(247,236,212,0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 5);
  ctx.stroke();
  ctx.fillStyle = CREAM;
  ctx.font = '700 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y - 6);
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(valueText, x + w / 2, y + h + 16);
}

export function drawInstrumentPanel(ctx, width, height, plane) {
  const panelH = Math.min(168, height * 0.235);
  const panelW = Math.min(760, width * 0.86);
  const x = (width - panelW) / 2;
  const y = height - panelH - 10;
  roundPanel(ctx, x, y, panelW, panelH, 20);
  // Panel screws and a warm backlight wash.
  const wash = ctx.createLinearGradient(x, y, x, y + panelH);
  wash.addColorStop(0, 'rgba(255,209,102,0.10)');
  wash.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.beginPath();
  ctx.roundRect(x, y, panelW, panelH, 20);
  ctx.fillStyle = wash;
  ctx.fill();

  const gaugeR = panelH * 0.335;
  const gaugeY = y + panelH * 0.47;
  const slots = [0.115, 0.315, 0.515, 0.7];
  const knots = speedKnots(plane);
  const feet = altitudeFeet(plane);
  drawDial(ctx, x + panelW * slots[0], gaugeY, gaugeR, 'AIRSPEED kt', String(knots), knots / 200, 10, 0.82);
  drawArtificialHorizon(ctx, x + panelW * slots[1], gaugeY, gaugeR, plane.pitch, plane.bank);
  drawDial(ctx, x + panelW * slots[2], gaugeY, gaugeR, 'ALTITUDE ft', feet.toLocaleString('en-US'), feet / 4000, 8);
  const climbFpm = Math.round(plane.verticalSpeed * 196.85);
  drawDial(ctx, x + panelW * slots[3], gaugeY, gaugeR, 'CLIMB fpm', (climbFpm > 0 ? '+' : '') + climbFpm, (climbFpm + 2000) / 4000, 8);

  const barW = 24;
  const barH = panelH * 0.5;
  const barY = y + panelH * 0.23;
  drawVerticalBar(ctx, x + panelW * 0.8, barY, barW, barH, plane.throttle, '#ffd166', 'THR', `${Math.round(plane.throttle * 100)}%`);
  drawVerticalBar(ctx, x + panelW * 0.868, barY, barW, barH, plane.fuel / 100,
    plane.fuel < 16 ? '#ff6b5e' : '#7fd08a', 'FUEL', `${Math.round(plane.fuel)}`);
  drawVerticalBar(ctx, x + panelW * 0.936, barY, barW, barH, plane.hull / 100,
    plane.hull < 40 ? '#ff6b5e' : '#5ed1d6', 'HULL', `${Math.round(plane.hull)}`);
  return { panelTop: y };
}

export function drawCompassTape(ctx, width, plane) {
  const tapeW = Math.min(460, width * 0.5);
  const x = (width - tapeW) / 2;
  const y = 14;
  roundPanel(ctx, x, y, tapeW, 44, 12);
  const heading = headingDegrees(plane);
  const pxPerDegree = tapeW / 90;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 4, y + 3, tapeW - 8, 38, 9);
  ctx.clip();
  ctx.textAlign = 'center';
  const firstTick = Math.floor((heading - 50) / 5) * 5;
  for (let tickDeg = firstTick; tickDeg <= heading + 50; tickDeg += 5) {
    const deg = ((tickDeg % 360) + 360) % 360;
    const px = width / 2 + (tickDeg - heading) * pxPerDegree;
    const cardinal = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' }[deg];
    ctx.fillStyle = cardinal ? GOLD : 'rgba(247,236,212,0.75)';
    ctx.fillRect(px - 1, y + 30, 2, cardinal ? 9 : 5);
    if (cardinal) {
      ctx.font = '800 17px system-ui, sans-serif';
      ctx.fillText(cardinal, px, y + 24);
    } else if (deg % 30 === 0) {
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.fillText(String(deg / 10).padStart(2, '0'), px, y + 22);
    }
  }
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(width / 2 - 8, y + 2);
  ctx.lineTo(width / 2 + 8, y + 2);
  ctx.lineTo(width / 2, y + 13);
  ctx.closePath();
  ctx.fillStyle = '#ff6b5e';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${String(heading).padStart(3, '0')}°`, width / 2, y + 66);
}

export function drawMissionCard(ctx, mission, objectiveText, doneCount, totalCount, score, seconds) {
  const w = 342;
  roundPanel(ctx, 16, 14, w, 96, 14);
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = '800 17px Georgia, serif';
  ctx.fillText(mission.name.toUpperCase(), 32, 42);
  ctx.fillStyle = CREAM;
  ctx.font = '600 14.5px system-ui, sans-serif';
  wrapText(ctx, objectiveText, 32, 66, w - 32, 19);
  // Objective pips.
  for (let i = 0; i < totalCount; i++) {
    ctx.beginPath();
    ctx.arc(38 + i * 20, 98, 6, 0, Math.PI * 2);
    ctx.fillStyle = i < doneCount ? '#7fd08a' : i === doneCount ? GOLD : 'rgba(255,255,255,0.25)';
    ctx.fill();
  }
  const sw = 196;
  roundPanel(ctx, ctx.canvas.width / (window.devicePixelRatio || 1) - sw - 16, 14, sw, 64, 14);
  const sx = ctx.canvas.width / (window.devicePixelRatio || 1) - sw - 16;
  ctx.fillStyle = 'rgba(247,236,212,0.8)';
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.fillText('SCORE', sx + 16, 36);
  ctx.fillText('TIME', sx + 108, 36);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 23px system-ui, sans-serif';
  ctx.fillText(score.toLocaleString('en-US'), sx + 16, 64);
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  ctx.fillText(`${mins}:${String(secs).padStart(2, '0')}`, sx + 108, 64);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let lineY = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, lineY);
      line = word;
      lineY += lineHeight;
    } else {
      line = trial;
    }
  }
  if (line) ctx.fillText(line, x, lineY);
}

export function drawTargetMarker(ctx, camera, target, plane, time) {
  if (!target) return;
  const p = camera.project(target.x, target.y, target.z);
  const distance = Math.hypot(target.x - plane.x, target.y - plane.y, target.z - plane.z);
  const margin = 70;
  const onScreen = p.depth > 0 && p.x > margin && p.x < camera.width - margin && p.y > 90 && p.y < camera.height - 190;
  let mx = p.x, my = p.y;
  if (!onScreen) {
    // Clamp to the frame edge in the direction of the target.
    const cx = camera.width / 2, cy = camera.height * 0.44;
    let dx = p.x - cx, dy = p.y - cy;
    if (p.depth <= 0) { dx = -dx; dy = Math.abs(dy) * 0.4 + 60; }
    const len = Math.hypot(dx, dy) || 1;
    mx = cx + (dx / len) * (camera.width / 2 - margin);
    my = Math.max(96, Math.min(camera.height - 210, cy + (dy / len) * (camera.height / 2 - 130)));
  }
  const pulse = 1 + Math.sin(time * 4) * 0.12;
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  const s = 13 * pulse;
  ctx.strokeRect(-s, -s, s * 2, s * 2);
  ctx.restore();
  ctx.fillStyle = 'rgba(18,24,32,0.82)';
  const label = distance >= 1000 ? `${(distance / 1000).toFixed(1)} km` : `${Math.round(distance)} m`;
  ctx.font = '800 14px system-ui, sans-serif';
  const tw = ctx.measureText(label).width + 18;
  ctx.beginPath();
  ctx.roundRect(mx - tw / 2, my + 20, tw, 24, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(label, mx, my + 37);
}

export function drawFlightWarnings(ctx, width, height, plane, time) {
  const warnings = [];
  if (plane.stalled) warnings.push({ text: '⚠ STALL — nose down, gain speed', colour: '#ff6b5e' });
  else if (plane.airborne && plane.speed < STALL_SPEED + 7) warnings.push({ text: 'Slow — watch the stall', colour: GOLD });
  if (!plane.engineOn) warnings.push({ text: 'ENGINE OUT — glide to a strip', colour: '#ff6b5e' });
  else if (plane.fuel < 14) warnings.push({ text: 'Low fuel', colour: GOLD });
  if (!plane.airborne && plane.speed > 3 && plane.speed < 30) {
    warnings.push({ text: 'Rolling… pull up (W) at 58 kt to lift off', colour: CREAM });
  }
  warnings.forEach((warning, i) => {
    if (warning.colour === '#ff6b5e' && Math.sin(time * 7) < -0.55) return;
    ctx.font = '800 19px system-ui, sans-serif';
    const tw = ctx.measureText(warning.text).width + 36;
    const x = (width - tw) / 2;
    const y = height * 0.2 + i * 44;
    ctx.beginPath();
    ctx.roundRect(x, y, tw, 36, 10);
    ctx.fillStyle = 'rgba(24,16,16,0.78)';
    ctx.fill();
    ctx.strokeStyle = warning.colour;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = warning.colour;
    ctx.textAlign = 'center';
    ctx.fillText(warning.text, width / 2, y + 24);
  });
}

export function drawControlsHint(ctx, width, height) {
  ctx.font = '600 13px system-ui, sans-serif';
  const hints = [
    { text: 'W/S pitch · A/D bank · Shift/Ctrl throttle · B drop parcel', align: 'left', x: 14 },
    { text: 'Mouse hold steers · wheel throttle · C camera · P pause · R restart', align: 'right', x: width - 14 },
  ];
  for (const hint of hints) {
    const textWidth = ctx.measureText(hint.text).width;
    const pillX = hint.align === 'left' ? hint.x - 6 : hint.x - textWidth - 6;
    ctx.beginPath();
    ctx.roundRect(pillX, height - 34, textWidth + 12, 24, 8);
    ctx.fillStyle = 'rgba(18,24,32,0.72)';
    ctx.fill();
    ctx.fillStyle = 'rgba(247,236,212,0.95)';
    ctx.textAlign = hint.align;
    ctx.fillText(hint.text, hint.x, height - 18);
  }
}
