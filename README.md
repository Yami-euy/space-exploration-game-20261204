[![make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Yami-euy/space-exploration-game-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Yami-euy/space-exploration-game-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# ARUNIKA — Survey of the Seven Worlds

A 2D space exploration game set in the Arunika star cluster, year 2187. You fly the survey ship
KRI Arunika-1 from Pelabuhan Arunika to survey seven worlds — Krakatau Prime, Banda Reef,
Raja Ampat Deep, Komodo Rock, Toba Caldera, Flores Ember, Sumbawa Dust — and to find the lost
ark Bahtera Arunika hidden in the asteroid belt.

Fly with WASD or arrow keys (thrust + inertia), click a planet to set an autopilot waypoint,
press E to scan a world in range or dock at the station. Scanning reveals resources and writes
a discovery-log entry; docking refuels the ship, repairs the hull, and sells cargo for credits.
Mind the asteroid belt and the solar flares: radiation drains your hull in open space unless
you hide in a planet's shadow or dock.

Survey all seven worlds and find the ark to complete the mission. Built with vanilla
JavaScript and canvas — no libraries, no network, all art drawn procedurally and all sound
synthesized in WebAudio. The game runs entirely from static files, offline, in a desktop
browser.

## How to play

| Input | Action |
| --- | --- |
| WASD / arrow keys | Thrust and steer (inertia flight) |
| Click a planet or the station | Autopilot waypoint — the ship flies there itself |
| E | Scan a world in range, or dock / undock at the station |
| M | Mute / unmute sound |

Fuel drains while you thrust, so every route is a decision: detour to the station to
refuel, repair, and sell cargo, or push on to the next world on a half-empty tank.
Solar flares arrive on a timer — hide in a planet's shadow or dock while one burns,
or watch your hull melt in open space. The asteroid belt guards the lost ark:
crossing it costs hull, but the ark's log is worth the trip.

Win by surveying all seven worlds and finding the Bahtera Arunika. Lose if your hull
reaches zero or you run out of fuel stranded far from the station.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. Or open `game/index.html` directly —
the game plays offline from static files.

Entered on [make.fun](https://make.fun/bounty/best-space-exploration-game-20261204-1200) — see the [bounty page](https://make.fun/bounty/best-space-exploration-game-20261204-1200) for the competition.
