// The paper side of the post office: title board with the day's sorties,
// pause card, crash report and the results ledger with its stars. All drawn
// over the live scene so the island is always behind the paperwork.

import { MISSIONS } from './missions.js';

const CREAM = '#f7ecd4';
const GOLD = '#ffd166';
const INK = '#22303e';

function card(ctx, x, y, w, h, r = 18) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = 'rgba(247,240,222,0.96)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(122,84,44,0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function stamp(ctx, cx, cy, text, colour) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.14);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-86, -21, 172, 42, 8);
  ctx.stroke();
  ctx.fillStyle = colour;
  ctx.font = '800 21px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 1);
  ctx.restore();
}

export function drawTitleScreen(ctx, width, height, selected, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, 'rgba(13,27,42,0.30)');
  grad.addColorStop(0.65, 'rgba(13,27,42,0.08)');
  grad.addColorStop(1, 'rgba(13,27,42,0.52)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20,34,48,0.55)';
  ctx.font = '800 92px Georgia, serif';
  ctx.fillText('TERNWING POST', width / 2 + 3, 118);
  ctx.fillStyle = '#fff8e8';
  ctx.fillText('TERNWING POST', width / 2, 114);
  ctx.font = 'italic 600 23px Georgia, serif';
  ctx.fillStyle = GOLD;
  ctx.fillText('— the island mail, flown by hand —', width / 2, 152);

  const cardW = Math.min(880, width * 0.9);
  const cardX = (width - cardW) / 2;
  const cardY = 186;
  const rowH = 74;
  card(ctx, cardX, cardY, cardW, rowH * MISSIONS.length + 92);
  ctx.fillStyle = INK;
  ctx.font = '800 19px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('TODAY’S SORTIES — pick one with 1–4 or click, then Enter to fly', cardX + 30, cardY + 40);

  MISSIONS.forEach((mission, i) => {
    const y = cardY + 58 + i * rowH;
    const isSelected = i === selected;
    if (isSelected) {
      ctx.beginPath();
      ctx.roundRect(cardX + 16, y, cardW - 32, rowH - 10, 12);
      ctx.fillStyle = 'rgba(200,67,60,0.13)';
      ctx.fill();
      ctx.strokeStyle = '#c8433c';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
    ctx.fillStyle = isSelected ? '#c8433c' : 'rgba(34,48,62,0.45)';
    ctx.font = '800 30px Georgia, serif';
    ctx.fillText(String(i + 1), cardX + 36, y + 42);
    ctx.fillStyle = INK;
    ctx.font = '800 23px Georgia, serif';
    ctx.fillText(mission.name, cardX + 82, y + 30);
    ctx.font = '500 15.5px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(34,48,62,0.82)';
    ctx.fillText(mission.brief, cardX + 82, y + 54);
    ctx.textAlign = 'right';
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(122,84,44,0.95)';
    ctx.fillText(`${mission.timeOfDay} · fuel ${mission.fuel}`, cardX + cardW - 34, y + 30);
    ctx.textAlign = 'left';
  });

  const footY = cardY + rowH * MISSIONS.length + 78;
  ctx.fillStyle = 'rgba(34,48,62,0.9)';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('W/S pitch · A/D bank · Shift/Ctrl throttle · B drop parcel · mouse hold steers, wheel throttles', width / 2, footY);
  const pulse = 0.72 + 0.28 * Math.sin(time * 3.4);
  ctx.fillStyle = `rgba(255,209,102,${pulse})`;
  ctx.font = '800 24px Georgia, serif';
  ctx.fillText('Press ENTER to start the engine', width / 2, height - 44);
}

export function drawPauseOverlay(ctx, width, height) {
  ctx.fillStyle = 'rgba(13,27,42,0.55)';
  ctx.fillRect(0, 0, width, height);
  const w = 460, h = 300;
  const x = (width - w) / 2, y = (height - h) / 2;
  card(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = '800 40px Georgia, serif';
  ctx.fillText('Held for weather', width / 2, y + 72);
  ctx.font = '500 17px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(34,48,62,0.88)';
  const lines = [
    'W / S — climb and descend      A / D — bank and turn',
    'Shift / Ctrl or wheel — throttle',
    'B or Space — drop parcel      C — camera      M — mute',
    'Mouse hold off-centre also steers the stick.',
    '',
    'P or Esc to fly on · R to restart the sortie',
  ];
  lines.forEach((line, i) => ctx.fillText(line, width / 2, y + 122 + i * 30));
}

export function drawCrashScreen(ctx, width, height, reason, score) {
  ctx.fillStyle = 'rgba(40,18,16,0.5)';
  ctx.fillRect(0, 0, width, height);
  const w = 560, h = 320;
  const x = (width - w) / 2, y = (height - h) / 2;
  card(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = '800 42px Georgia, serif';
  ctx.fillText('The post is delayed', width / 2, y + 76);
  ctx.font = '500 18px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(34,48,62,0.9)';
  wrapCentred(ctx, reason, width / 2, y + 124, w - 90, 26);
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText(`Score so far: ${score.toLocaleString('en-US')}`, width / 2, y + 206);
  stamp(ctx, width / 2, y + 248, 'RETURN TO SENDER', 'rgba(200,67,60,0.85)');
  ctx.fillStyle = INK;
  ctx.font = '800 19px Georgia, serif';
  ctx.fillText('Press R to fly it again · Enter for the board', width / 2, y + h - 24);
}

export function drawResultsScreen(ctx, width, height, result) {
  ctx.fillStyle = 'rgba(13,27,42,0.42)';
  ctx.fillRect(0, 0, width, height);
  const w = 580, h = 400;
  const x = (width - w) / 2, y = (height - h) / 2;
  card(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = '800 42px Georgia, serif';
  ctx.fillText('Delivered!', width / 2, y + 72);
  ctx.font = 'italic 600 19px Georgia, serif';
  ctx.fillStyle = 'rgba(122,84,44,0.95)';
  ctx.fillText(result.missionName, width / 2, y + 104);

  for (let i = 0; i < 3; i++) {
    drawStar(ctx, width / 2 + (i - 1) * 84, y + 158, 30, i < result.stars);
  }
  const rows = [
    ['Sortie score', result.score.toLocaleString('en-US')],
    ['Time aloft', `${Math.floor(result.seconds / 60)}:${String(Math.floor(result.seconds % 60)).padStart(2, '0')}`],
    ['Hull remaining', `${Math.round(result.hull)}%`],
    ['Fuel remaining', `${Math.round(result.fuelLeft)}`],
    ['Final landing', result.landingQuality],
  ];
  ctx.font = '600 18px system-ui, sans-serif';
  rows.forEach(([label, value], i) => {
    const rowY = y + 222 + i * 30;
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(34,48,62,0.75)';
    ctx.fillText(label, x + 90, rowY);
    ctx.textAlign = 'right';
    ctx.fillStyle = INK;
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.fillText(value, x + w - 90, rowY);
    ctx.font = '600 18px system-ui, sans-serif';
  });
  stamp(ctx, width / 2, y + h - 52, 'DELIVERED ✓', 'rgba(46,125,80,0.9)');
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = '800 18px Georgia, serif';
  ctx.fillText('Enter for the board · R to fly it again', width / 2, y + h - 14);
}

function drawStar(ctx, cx, cy, radius, filled) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.45;
    const angle = -Math.PI / 2 + (i / 10) * Math.PI * 2;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = filled ? GOLD : 'rgba(34,48,62,0.16)';
  ctx.fill();
  ctx.strokeStyle = filled ? '#b8860b' : 'rgba(34,48,62,0.3)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function wrapCentred(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let lineY = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, cx, lineY);
      line = word;
      lineY += lineHeight;
    } else line = trial;
  }
  if (line) ctx.fillText(line, cx, lineY);
}

export function drawCentreBanner(ctx, width, height, banner) {
  if (!banner) return;
  const alpha = Math.min(1, banner.life / 0.5, (banner.total - banner.life) / 0.25 + 0.001);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.textAlign = 'center';
  ctx.font = '800 40px Georgia, serif';
  ctx.fillStyle = 'rgba(20,34,48,0.6)';
  ctx.fillText(banner.text, width / 2 + 2, height * 0.3 + 2);
  ctx.fillStyle = banner.colour || '#fff8e8';
  ctx.fillText(banner.text, width / 2, height * 0.3);
  if (banner.sub) {
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillStyle = GOLD;
    ctx.fillText(banner.sub, width / 2, height * 0.3 + 38);
  }
  ctx.restore();
}
