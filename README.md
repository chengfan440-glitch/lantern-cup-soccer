# Lantern Cup Soccer

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/chengfan440-glitch/lantern-cup-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/chengfan440-glitch/lantern-cup-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

An original 2D top-down soccer game under the floodlights — **Coral Kings vs
Storm Gulls**, 5-a-side, in the Lantern Cup. Dribble, pass, shoot and sprint
with a stamina bar; the AI runs your teammates, the opposition and both
keepers. A live scoreboard and clock, a reacting crowd, goal celebrations
with confetti, and a full-time whistle after 2:00. Playable offline in a
desktop browser from static files.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 and play: WASD or arrows to move, X or click
to pass, Space or right-click to shoot, Shift to sprint, R to restart. Or
watch the AI play both sides with `http://localhost:8080/?demo=1`.

## How it is built

- `game/src/config.js` — every tuning number in one place
- `game/src/world.js` — what a match is: teams, players, ball, clock, phases
- `game/src/physics.js` — the simulation step: movement, tackles, passes, shots, goals
- `game/src/ai.js` — keeper, carrier, support and pressing decisions
- `game/src/render.js` — the night match: stands, crowd, boards, pitch, nets, HUD
- `game/src/scenes.js` — frozen moments for the screenshots
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized kicks, whistles and crowd (WebAudio, no files)
- `game/src/main.js` — the frame loop and phase machine

The entry program `main.ts` hands the game in: it copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with the
vendored make.fun library. Screenshots are real renders of the game's own
code, taken in a desktop browser.

---

<sub>Entered on [make.fun](https://make.fun/?ref=992jjej4&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
