# mothlight

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/amathuoc/mothlight/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/amathuoc/mothlight/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Mothlight** is a top-down space survey game for the desktop browser. You fly the Moth, a small survey skiff with moth-wing radiators, out of Tern Station into the Corvid Expanse: seven star systems, orbiting worlds, rock belts, drifting comets, old courier wrecks and five humming anomalies. Somewhere in those anomalies are the shards of the Choir, the song the old couriers steered by. Find three and bring them home.

![Mid-survey: the Moth over a ringed dust world, with the survey log and chart](screenshots/1-survey.jpg)

**How it plays**

- **Newtonian flight.** Thrust, turn, coast. Every star and world pulls on you; a dotted course line shows where a cold-engine drift will carry you, and turns red when it ends in a sun.
- **Fuel is the whole game.** Every burn and every brake costs fuel, and only comets, wrecks and Tern Station give it back. The fuel gauge carries a white notch for what it costs to get home from where you are.
- **Scan to discover.** Slow down near a contact and hold Space: a beam locks on and the ring fills. Worlds give data and sometimes an echo that charts a hidden site; wrecks give fuel but may be leaking; comets refill the tanks; anomalies hold a shard, or are hollow and point at one that does.
- **The chart rewards going further.** Sensors lift the fog as you fly. Stars are always visible, but the anomalies furthest out are only found by going there, or by an echo.
- **Refit at the station.** Spend survey data on bladder tanks, a long-ear scanner array or ceramic plating that shrugs off corona heat.
- **Win** by docking with three shards. **Lose** by burning up in a corona, smashing your hull on rocks, or drifting with dry tanks.

**Controls:** W / Up thrust, A D / Left Right turn, S / Down brake, Space or right mouse scan, click a contact (or a marker on the M chart) to plot a course, mouse wheel zoom, 1 to 3 buy refits when docked, P pause, R new survey, N mute. Add `?seed=anything` to the URL for a different sector.

Everything is plain JavaScript and canvas, no libraries and no network requests; sound is synthesized with Web Audio. Source is in `game/src`: simulation (`session.js`, `physics.js`, `scanner.js`, `chart.js`, `discoveries.js`, `sector.js`) is separate from drawing (`game/src/render/`), and the screenshots are rendered by the game itself from scripted autopilot runs (`shots.js`, `?shot=survey|scan|chart|won`).

## Run it

```sh
node serve.ts   # then open http://localhost:8080 in a desktop browser
# or hand it in the way the grader does:
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
