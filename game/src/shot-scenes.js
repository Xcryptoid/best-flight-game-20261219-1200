// Deterministic scenes for the entry screenshots (?shot=cover|title|dusk|
// landing). Each one poses the real game — same renderer, same HUD — at a
// moment that shows what flying the post looks like, then freezes time.

export function applyShotScene(name, game) {
  if (name === 'title') {
    game.startMission(0, { forTitle: true });
    Object.assign(game.plane, {
      x: 640, y: 265, z: 1180, heading: -0.55, pitch: 0.02, bank: -0.2,
      speed: 54, throttle: 0.68, airborne: true,
    });
    game.state = 'title';
    game.selected = 0;
    return true;
  }
  if (name === 'cover') {
    game.startMission(0);
    const plane = game.plane;
    Object.assign(plane, {
      x: 238, y: 178, z: 618, heading: -0.17, pitch: 0.03, bank: -0.3,
      speed: 57, throttle: 0.72, fuel: 86, hull: 100, airborne: true,
    });
    game.score = 1250;
    game.seconds = 96;
    game.banner = null;
    return true;
  }
  if (name === 'dusk') {
    game.startMission(3);
    const plane = game.plane;
    Object.assign(plane, {
      x: -1548, y: 230, z: 738, heading: -1.19, pitch: -0.02, bank: 0.24,
      speed: 54, throttle: 0.66, fuel: 31, hull: 92, airborne: true,
    });
    game.currentIndex = 1;
    game.score = 840;
    game.seconds = 141;
    game.banner = { text: 'Gull Rock ahead', sub: 'Thread the dusk ring', life: 2.2, total: 2.6, colour: '#ffd166' };
    return true;
  }
  if (name === 'landing') {
    game.startMission(0);
    const plane = game.plane;
    Object.assign(plane, {
      x: 150, y: 98, z: 1635, heading: 0.01, pitch: -0.055, bank: 0.04,
      speed: 39, throttle: 0.34, fuel: 64, hull: 100, airborne: true,
    });
    game.currentIndex = game.mission.objectives.length - 1;
    game.score = 3950;
    game.seconds = 312;
    game.banner = { text: 'Final approach', sub: 'Ternwing Field — land gently', life: 2.2, total: 2.6, colour: '#fff8e8' };
    return true;
  }
  return false;
}
