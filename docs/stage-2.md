# Stage 2: get real people playing

| Card | Owner | Files | State | Done when |
| --- | --- | --- | --- | --- |
| 1. Rules ready for replays and daily seeds | Integrator | `index.html` (rules), `tests/replay.js` | Merged | A replayed round gives exactly the same score |
| 2. Public leaderboard server | Leaderboard agent | `supabase/`, `tests/server.js` | Running | Fake rounds refused, honest rounds accepted, public can only read |
| 3. Score picture | Picture agent | `docs/handoff/share-card.js` | Running | Looks right in both languages on all three days |
| 4. Mongolian | Integrator, then a language reviewer | `index.html` | Running | No English left on any screen, fits at 320 px |
| 5. Daily challenge and leaderboard screen | Integrator | `index.html` | Ready | Same date, same events for everyone. Works offline |
| 6. Review and release | Integrator, with a security reviewer | all | Backlog | All tests pass, merged to `main`, Claude version updated |
| 7. Public link | Owner of the repository | GitHub settings | Blocked | GitHub Pages switched on |
| 8. Test with three friends | Owner of the repository | `docs/friend-test.md` | Backlog | Notes from three people |

Only the integrator edits `index.html`. Each agent works in its own copy of the repository and hands over its files.
