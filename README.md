# Ternwing Post

[![Competition](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![Rank](https://make.fun/badge/best-flight-game-20261219-1200/Xcryptoid/best-flight-game-20261219-1200/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![Reward](https://make.fun/badge/best-flight-game-20261219-1200/Xcryptoid/best-flight-game-20261219-1200/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

The island mail, flown by hand. You pilot a cream-and-postbox-red mail plane
over a coastal archipelago — sea, sandy shores, patchwork fields, pine hills,
a snow-capped peak, a harbour town with lit windows, a lighthouse and two
island airstrips — threading glowing delivery rings, dropping parcels into
marked yards, hopping between strips and racing the dusk home on a short tank.

## The sorties

1. **Morning Ring Run** — thread 8 post rings round the island, then land home.
2. **Parcels for the Outposts** — drop 3 parcels (press **B**); lead the yard,
   crates drift forward as they fall under their little chutes.
3. **The Island Hop** — land at Kestrel Strip, refuel, bring the return post home.
4. **Dusk Rescue** — 6 rings at sunset on 46 fuel. Throttle discipline matters.

Every sortie ends with a landing. Arrive too fast, too steep or too banked and
the hull pays; fly slow and nose-high and she stalls. Fuel burns with throttle,
and an empty tank means gliding home on nerve.

## How to fly

| Control | Action |
| --- | --- |
| **W / S** or **↑ / ↓** | climb / descend |
| **A / D** or **← / →** | bank and turn |
| **Shift / Ctrl**, mouse wheel | throttle up / down |
| **B** or **Space** | drop parcel |
| Mouse hold off-centre | steer the stick |
| **C** | chase / close camera |
| **P** or **Esc** | pause |
| **R** | restart sortie |
| **M** | mute |
| **1–4**, then **Enter** | pick a sortie and start the engine |

Take off by throttling up and pulling up (W) past 58 kt. Land aligned with the
strip, gentle on the sink rate, and roll to a stop. The lit panel shows
airspeed, attitude, altitude and climb rate, with throttle, fuel and hull
bars; the compass tape and gold marker always point at the next job.

## Running it

Static files, no network, no build. Open `game/index.html` in a desktop
browser, or serve the folder with any static server. `node main.ts` (Node 22)
copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` for the make.fun hand-in.

Sound is synthesised with WebAudio — engine putter, wind, ring chimes — no
audio files. Terrain, town, trees and clouds are generated from a seeded
analytic heightfield shared by physics and renderer, so the ground you see is
exactly the ground you land on.
