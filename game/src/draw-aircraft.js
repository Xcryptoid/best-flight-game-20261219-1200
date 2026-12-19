// The mail plane herself, drawn from the chase camera: cream-and-postbox-red
// high-wing monoplane with struts, glass canopy, spinning prop disc, tail
// feathers, fixed gear and blinking nav lights. Bank rolls the whole drawing,
// pitch lifts or drops her in frame, and the wing flexes a touch under load.

export function drawCourierPlane(ctx, view) {
  const { cx, cy, size, bank, pitch, propAngle, time, engineOn, hull } = view;
  const span = size; // wingspan in pixels
  const u = span / 100; // one unit = 1% of span

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-bank * 0.92);
  ctx.scale(1, 1 - Math.abs(pitch) * 0.16);

  // Soft contact shadow blob is drawn by the scene; here, exhaust shimmer.
  // Propeller disc at the nose (far end, top of frame).
  const noseY = -34 * u;
  ctx.beginPath();
  ctx.ellipse(0, noseY, 21 * u, 6.5 * u, 0, 0, Math.PI * 2);
  ctx.fillStyle = engineOn ? 'rgba(40,44,52,0.20)' : 'rgba(40,44,52,0.08)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,244,248,0.35)';
  ctx.lineWidth = 1.1 * u;
  ctx.stroke();
  for (let blade = 0; blade < 2; blade++) {
    const angle = propAngle + blade * Math.PI;
    const bx = Math.cos(angle) * 20 * u;
    const by = noseY + Math.sin(angle) * 6 * u;
    ctx.beginPath();
    ctx.moveTo(0, noseY);
    ctx.lineTo(bx, by);
    ctx.strokeStyle = 'rgba(52,40,30,0.75)';
    ctx.lineWidth = 2.4 * u;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Main wing: tapered, slight dihedral, red tips and lettering.
  const flex = Math.abs(bank) * 2.2 * u;
  const wingY = -13 * u;
  const wingShape = (side) => {
    ctx.beginPath();
    ctx.moveTo(side * 4 * u, wingY - 6.5 * u);
    ctx.lineTo(side * 50 * u, wingY - 3.4 * u - flex);
    ctx.quadraticCurveTo(side * 52 * u, wingY - 0.5 * u - flex, side * 50 * u, wingY + 2.6 * u - flex);
    ctx.lineTo(side * 4 * u, wingY + 6.5 * u);
    ctx.closePath();
  };
  for (const side of [-1, 1]) {
    wingShape(side);
    const wingGrad = ctx.createLinearGradient(0, wingY - 8 * u, 0, wingY + 8 * u);
    wingGrad.addColorStop(0, '#f7ecd4');
    wingGrad.addColorStop(0.55, '#efdcba');
    wingGrad.addColorStop(1, '#d9c096');
    ctx.fillStyle = wingGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,84,44,0.55)';
    ctx.lineWidth = 0.7 * u;
    ctx.stroke();
    // Red tip band.
    ctx.save();
    wingShape(side);
    ctx.clip();
    ctx.fillStyle = '#c8433c';
    ctx.fillRect(side > 0 ? 41 * u : -52 * u, wingY - 10 * u - flex, 11 * u, 20 * u);
    // Aileron hinge line.
    ctx.beginPath();
    ctx.moveTo(side * 26 * u, wingY + 4.6 * u);
    ctx.lineTo(side * 49 * u, wingY + 1.8 * u - flex);
    ctx.strokeStyle = 'rgba(120,84,44,0.6)';
    ctx.lineWidth = 0.8 * u;
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.fillStyle = 'rgba(160,52,44,0.92)';
  ctx.font = `700 ${6.4 * u}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TERNWING', -24 * u, wingY - 0.4 * u);
  ctx.fillText('POST', 24 * u, wingY - 0.4 * u);
  ctx.restore();

  // Wing struts down to the fuselage.
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 1.5 * u;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 27 * u, wingY + 3.4 * u - flex * 0.6);
    ctx.lineTo(side * 4.6 * u, 9 * u);
    ctx.stroke();
  }

  // Fuselage: nose cowl to tail, cream with a postbox-red cheatline.
  ctx.beginPath();
  ctx.moveTo(0, noseY - 2 * u);
  ctx.bezierCurveTo(6.4 * u, noseY + 3 * u, 7.2 * u, -16 * u, 6.6 * u, -4 * u);
  ctx.bezierCurveTo(6.0 * u, 10 * u, 4.2 * u, 24 * u, 1.8 * u, 33 * u);
  ctx.lineTo(-1.8 * u, 33 * u);
  ctx.bezierCurveTo(-4.2 * u, 24 * u, -6.0 * u, 10 * u, -6.6 * u, -4 * u);
  ctx.bezierCurveTo(-7.2 * u, -16 * u, -6.4 * u, noseY + 3 * u, 0, noseY - 2 * u);
  ctx.closePath();
  const bodyGrad = ctx.createLinearGradient(-7 * u, 0, 7 * u, 0);
  bodyGrad.addColorStop(0, '#e3cfa6');
  bodyGrad.addColorStop(0.38, '#fbf3dd');
  bodyGrad.addColorStop(0.72, '#f0deb8');
  bodyGrad.addColorStop(1, '#cdb088');
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,84,44,0.5)';
  ctx.lineWidth = 0.7 * u;
  ctx.stroke();
  // Red cowl ring and cheatline stripes.
  ctx.beginPath();
  ctx.ellipse(0, noseY + 4.5 * u, 6.1 * u, 2.6 * u, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#c8433c';
  ctx.fill();
  ctx.fillStyle = '#c8433c';
  ctx.fillRect(-6.55 * u, 3.4 * u, 13.1 * u, 2.1 * u);
  ctx.fillRect(-5.6 * u, 8.2 * u, 11.2 * u, 1.2 * u);

  // Canopy glass with a sky reflection.
  ctx.beginPath();
  ctx.ellipse(0, -11.5 * u, 4.7 * u, 8.6 * u, 0, 0, Math.PI * 2);
  const glass = ctx.createLinearGradient(-4 * u, -20 * u, 4 * u, -3 * u);
  glass.addColorStop(0, '#bfe3f2');
  glass.addColorStop(0.45, '#5d94b8');
  glass.addColorStop(1, '#2e5a7c');
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,50,30,0.65)';
  ctx.lineWidth = 0.8 * u;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(-1.7 * u, -15.5 * u, 1.5 * u, 3.6 * u, -0.35, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fill();
  // Pilot's head and scarf, because somebody flies the post.
  ctx.beginPath();
  ctx.arc(0, -9.5 * u, 2.15 * u, 0, Math.PI * 2);
  ctx.fillStyle = '#8a5a3c';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -10.6 * u, 2.2 * u, Math.PI, 0);
  ctx.fillStyle = '#5a3d26';
  ctx.fill();

  // Tail feathers: stabiliser and fin with a red flash.
  const tailY = 31 * u;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 1.6 * u, tailY - 3.4 * u);
    ctx.lineTo(side * 17.5 * u, tailY - 1.2 * u);
    ctx.quadraticCurveTo(side * 18.6 * u, tailY + 1 * u, side * 17.5 * u, tailY + 3.2 * u);
    ctx.lineTo(side * 1.6 * u, tailY + 4.4 * u);
    ctx.closePath();
    ctx.fillStyle = '#efdcba';
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,84,44,0.55)';
    ctx.lineWidth = 0.6 * u;
    ctx.stroke();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#c8433c';
    ctx.fillRect(side > 0 ? 13.4 * u : -18.6 * u, tailY - 4 * u, 5.2 * u, 9 * u);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.moveTo(0, 17 * u);
  ctx.quadraticCurveTo(1.5 * u, 26 * u, 1.3 * u, tailY + 4.6 * u);
  ctx.lineTo(-1.3 * u, tailY + 4.6 * u);
  ctx.quadraticCurveTo(-1.5 * u, 26 * u, 0, 17 * u);
  ctx.closePath();
  ctx.fillStyle = '#c8433c';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 27.5 * u, 1.55 * u, 0, Math.PI * 2);
  ctx.fillStyle = '#fbf3dd';
  ctx.fill();
  ctx.fillStyle = '#c8433c';
  ctx.font = `700 ${2.5 * u}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('T', 0, 27.7 * u);

  // Fixed gear: legs, spats and wheels below the wing.
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 4.4 * u, 6 * u);
    ctx.lineTo(side * 10.5 * u, 15.5 * u);
    ctx.strokeStyle = '#6e5638';
    ctx.lineWidth = 1.7 * u;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(side * 11 * u, 17.5 * u, 2.5 * u, 4.6 * u, side * 0.12, 0, Math.PI * 2);
    ctx.fillStyle = '#c8433c';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(side * 11 * u, 20.6 * u, 2.1 * u, 2.5 * u, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#26292f';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(side * 11 * u, 20.6 * u, 0.95 * u, 0, Math.PI * 2);
    ctx.fillStyle = '#cfd6dd';
    ctx.fill();
  }

  // Nav lights: port red, starboard green, tail white — blinking.
  const blink = Math.sin(time * 4.4) > 0.25 ? 1 : 0.25;
  const lights = [
    { x: -50.5 * u, y: wingY - flex, colour: `rgba(255,64,64,${blink})` },
    { x: 50.5 * u, y: wingY - flex, colour: `rgba(64,255,140,${blink})` },
    { x: 0, y: tailY + 4.8 * u, colour: `rgba(255,255,240,${blink})` },
  ];
  for (const light of lights) {
    const glow = ctx.createRadialGradient(light.x, light.y, 0.4, light.x, light.y, 5.2 * u);
    glow.addColorStop(0, light.colour);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(light.x, light.y, 5.2 * u, 0, Math.PI * 2);
    ctx.fill();
  }

  // Damage smoke when the hull is hurt.
  if (hull < 55) {
    const puffs = hull < 30 ? 5 : 3;
    for (let i = 0; i < puffs; i++) {
      const drift = ((time * 1.6 + i / puffs) % 1);
      ctx.beginPath();
      ctx.arc(Math.sin(time * 3 + i * 2) * 2.4 * u, noseY + drift * 16 * u, (2 + drift * 5) * u, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(52,52,58,${0.34 * (1 - drift)})`;
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawPlaneGroundShadow(ctx, camera, plane, groundHeight) {
  const p = camera.project(plane.x, groundHeight + 0.4, plane.z);
  if (p.depth < 4) return;
  const heightAbove = Math.max(0, plane.y - groundHeight);
  const fade = Math.max(0, 0.34 - heightAbove / 900);
  if (fade <= 0.01) return;
  const w = 15 * p.scale;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(-plane.bank * 0.4);
  ctx.beginPath();
  ctx.ellipse(0, 0, w, w * 0.16, 0, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(16,30,26,${fade})`;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.16, w * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
