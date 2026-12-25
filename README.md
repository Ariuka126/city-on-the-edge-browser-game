# city-on-the-edge-browser-game

City on the Edge is a five-minute browser game about running Ulaanbaatar's buses and electricity through one day. Keep public trust above zero until midnight.

## Play

Open `index.html` in a browser. The whole game is in that one file, with nothing to install. It works on phones and computers.

- Tap a district, then **Send bus** when its stop gets crowded.
- Keep power above what the city needs. Use **Battery**, **Overdrive** or **Cut power** when it runs short.
- Send the crew to repair blackouts, broken buses and the coal plant.
- Spend money on the three upgrades.
- Pick a day on the start screen: Winter day, Tsagaan Sar or Naadam.

Keys on a computer: `1` to `5` district, `B` bus, `R` crew, `C` cut, `O` overdrive, `V` battery, `L` new line, `Space` pause.

## Change the difficulty

The numbers are in `TUNE`, near the top of the script in `index.html`. Each has a note beside it. `TUNE.days` sets each day's electricity need (`power`), crowd size (`people`) and coal plant strength (`coal`).

## Leaderboard

The shared leaderboard only works when the game is opened as a Claude artifact. Anywhere else, scores stay on the device, and friends can swap score codes.

## Tests

The scripts in `tests` need [Node.js](https://nodejs.org) and Playwright (`npm install playwright`, then `npx playwright install chromium`).

```
node tests/features.js
node tests/extras.js
node tests/balance.js
node tests/speed.js
node tests/loading.js
node tests/round.js phone naadam
```
