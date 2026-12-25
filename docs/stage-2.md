# Stage 2: get real people playing

| Card | Owner | Files | State | Evidence |
| --- | --- | --- | --- | --- |
| 1. Rules ready for replays and daily seeds | Integrator | `index.html` (rules), `tests/replay.js` | Merged | 120 of 120 replayed rounds give exactly the same score |
| 2. Public leaderboard server | Leaderboard agent, checked by a security reviewer | `supabase/`, `tests/server.js` | Merged and live | `tests/server.js` passes. On the live server, honest rounds were accepted, and made-up scores, rude names, wrong keys and direct writes were refused. Supabase's security check found nothing |
| 3. Score picture | Picture agent | `index.html`, `tests/picture.js` | Merged | `tests/picture.js` passes |
| 4. Mongolian | Integrator, checked by a language reviewer | `index.html`, `tests/online.js` | Merged | No English left on any screen, fits from 320 px. Still needs a native speaker's eye |
| 5. Daily challenge and leaderboard screen | Integrator | `index.html`, `tests/online.js` | Merged | Same date gives the same events everywhere. Works offline and sends scores later |
| 6. Review and release | Integrator | all | Merged | All tests pass, two full rounds played in real time without errors |
| 7. Public link | Owner of the repository | GitHub settings | Done | Live at https://ariuka126.github.io/game/ from the `gh-pages` branch of the `Ariuka126/game` repository |
| 9. Update the version inside Claude | Integrator | the Claude artifact | Done | The owner said yes to combining. Electric buses, spreading blackouts, rush hours, failing transformers, the Electric upgrade and the Firebreak badge are in this version (rules 3), checked by `tests/spread.js`. The version inside Claude is now the same file, and the leaderboard server runs the same rules |
| 8. Test with three friends | Owner of the repository | `docs/friend-test.md` | Ready | Notes from three people |

## Worth remembering

- A native speaker should look at: "Сонгино дүүрэг" (the real district is Сонгинохайрхан), "Дээд хүч" for Overdrive, "Яаруул ₮80", "Тог өгөх", and the greeting "Хотоо ажиллуулаарай".
- Winter smog is the heaviest scene. A very slow phone may drop below 30 pictures a second there.
- Not tested on a real phone, or in Safari or Firefox.
