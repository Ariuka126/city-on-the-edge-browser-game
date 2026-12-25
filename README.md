# city-on-the-edge-browser-game

City on the Edge is a five-minute browser game about running Ulaanbaatar's buses and electricity through one day. Keep public trust above zero until midnight.

## Play

Play it at https://ariuka126.github.io/game/ or open `index.html` in a browser. The whole game is in that one file, with nothing to install. It works on phones and computers, in Mongolian and English. The button at the top of the start screen switches language.

- Tap a district, then **Send bus** when its stop gets crowded.
- Keep power above what the city needs. Use **Battery**, **Overdrive** or **Cut power** when it runs short.
- Send the crew to repair blackouts, broken buses and the coal plant.
- A blackout nobody repairs spreads to a neighbour. Send the crew in time, or cut the neighbour's power to block it.
- A failing transformer does no harm if you cut that district's power before it blows.
- Electric buses are faster and earn more, but charging uses city power. Tap the bus bar to put charging on hold.
- Rush hours come twice a day, morning and evening. Every stop fills up and fares pay more.
- Spend money on the four upgrades.
- Pick a day on the start screen: Winter day, Tsagaan Sar or Naadam. The Daily challenge gives everyone the same day and the same events, and changes at midnight in Ulaanbaatar.
- After a round, make a picture of your score to post.

Keys on a computer: `1` to `5` district, `B` bus, `R` crew, `C` cut, `O` overdrive, `V` battery, `L` new line, `E` charging, `Space` pause.

## Update the public page

The public page is a copy of `index.html` in https://github.com/Ariuka126/game . After a change here, copy the file there and push it to both `main` and `gh-pages`. The page is served from `gh-pages`.

## Change the difficulty

The numbers are in `TUNE`, near the top of the script in `index.html`. Each has a note beside it. `TUNE.days` sets each day's electricity need (`power`), crowd size (`people`) and coal plant strength (`coal`).

The biggest levers: `coalPower` and `startTrust` (higher is easier), `spreadAfter` (seconds before a blackout spreads, higher is easier), and `powerNeed` and `passengers` (higher is harder).

After changing any of these numbers, the leaderboard server needs the new rules too. See below.

## Change the words

Every Mongolian line is in `MN`, near the top of the script in `index.html`, next to its English line. Change the Mongolian side and keep `{0}` and `{1}` where they are. The game fills those in.

## Leaderboard

On its web page the game uses a public leaderboard, kept in Supabase. The game sends the moves of a round, not just the score. The server in `supabase/functions/score` plays the round again and works out the score itself, so nobody can type in a made-up number. A program that plays the game well could still get on the board.

The leaderboard stores a nickname, scores, and a code made from a random number on the player's device. Internet addresses are only kept scrambled, to stop flooding, and are cleared after about a day. A player can change their name at any time, and it changes on every row. All-time scores are kept until someone deletes them, daily ones for 40 days.

To take a rude name off the board, open the `scores` table in Supabase and set `hidden` to true on that player's rows.

After changing the rules in `index.html`:

1. Add 1 to `RULES`, so old rounds aren't judged by new rules.
2. Run `node supabase/build.js`.
3. Deploy `supabase/functions/score` again, with JWT checking off. The function checks the key itself.

Opened as a Claude artifact, the game uses Claude's own shared storage and score codes instead. Opened as a file, scores stay on the device.

## Tests

The scripts in `tests` need [Node.js](https://nodejs.org) 22.7 or newer and Playwright (`npm install playwright`, then `npx playwright install chromium`).

```
node tests/features.js
node tests/extras.js
node tests/spread.js
node tests/online.js
node tests/picture.js
node tests/replay.js
node tests/server.js
node tests/balance.js
node tests/speed.js
node tests/loading.js
node tests/round.js phone naadam
```

`tests/server.js` also checks the database if `@electric-sql/pglite` is installed.
