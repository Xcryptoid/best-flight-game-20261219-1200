// The mail board: four sorties over the archipelago, each asking something
// different of the pilot — thread rings, lead a falling parcel, hop between
// strips, or beat the dark on a short tank. Objectives run in order; every
// sortie ends with a landing, because the post always comes home.

function ring(x, y, z) { return { kind: 'ring', x, y, z, radius: 30 }; }
function drop(x, z, label) { return { kind: 'drop', x, z, label, radius: 85 }; }
function land(stripId, label) { return { kind: 'land', stripId, label }; }

export const MISSIONS = [
  {
    id: 'ring-run',
    name: 'Morning Ring Run',
    brief: 'Thread all 8 post rings round the island, then land back at Ternwing Field.',
    timeOfDay: 'morning',
    fuel: 100,
    start: { mode: 'runway', stripId: 'home' },
    objectives: [
      ring(150, 150, 420),
      ring(-420, 190, -60),
      ring(-980, 260, -520),
      ring(-420, 330, -1180),
      ring(480, 300, -1250),
      ring(1150, 210, -620),
      ring(1420, 150, 260),
      ring(900, 130, 900),
      land('home', 'Land at Ternwing Field'),
    ],
  },
  {
    id: 'parcel-drop',
    name: 'Parcels for the Outposts',
    brief: 'Drop 3 parcels into the marked yards (press B). Lead the target — crates drift forward as they fall.',
    timeOfDay: 'midday',
    fuel: 100,
    start: { mode: 'runway', stripId: 'home' },
    objectives: [
      drop(-1950, 520, 'Gull Rock hut'),
      drop(980, 760, 'Harbour yard'),
      drop(2150, -1150, 'Kestrel depot'),
      land('home', 'Land at Ternwing Field'),
    ],
  },
  {
    id: 'island-hop',
    name: 'The Island Hop',
    brief: 'Fly north-east and land at Kestrel Strip, refuel, then bring the return post home.',
    timeOfDay: 'afternoon',
    fuel: 78,
    start: { mode: 'runway', stripId: 'home' },
    objectives: [
      ring(700, 240, -300),
      ring(1500, 260, -950),
      land('far', 'Land at Kestrel Strip'),
      ring(1200, 280, -700),
      ring(420, 220, 180),
      land('home', 'Land at Ternwing Field'),
    ],
  },
  {
    id: 'dusk-rescue',
    name: 'Dusk Rescue',
    brief: 'A fishing crew waits on Gull Rock. Thread the 6 dusk rings and get home before the tank runs dry.',
    timeOfDay: 'dusk',
    fuel: 46,
    start: { mode: 'air', x: -900, y: 300, z: 980, heading: -0.9, speed: 52 },
    objectives: [
      ring(-1500, 240, 760),
      ring(-1950, 170, 520),
      ring(-1450, 220, 60),
      ring(-700, 300, -420),
      ring(150, 260, -180),
      ring(620, 180, 520),
      land('home', 'Land at Ternwing Field'),
    ],
  },
];

export function objectiveLabel(objective, index, total) {
  if (objective.kind === 'ring') return `Ring ${index + 1} of ${total} — fly through the gold ring`;
  if (objective.kind === 'drop') return `Drop a parcel on ${objective.label} (B)`;
  return objective.label;
}

export function scoreForObjective(objective, centredness) {
  if (objective.kind === 'ring') return 300 + Math.round(centredness * 200);
  if (objective.kind === 'drop') return 400 + Math.round(centredness * 300);
  return 500;
}

export function starsForSortie({ hull, fuelLeft, seconds, parSeconds }) {
  let stars = 1;
  if (hull >= 70) stars++;
  if (fuelLeft >= 18 || seconds <= parSeconds) stars++;
  return stars;
}
