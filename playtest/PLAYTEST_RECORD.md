# Self-test record (delivering team)

> **Not an independent Agent review.** These runs are engineering self-tests
> of the reference implementation: two deterministic policy-bot runs in the
> Node simulation (`tools/bot.mjs`) and one state-assisted UI run in Chrome
> (`tools/ui-bot.mjs`) using real keyboard/mouse input. They are **not** an
> independent normal-URL/vision-only Agent review and are **not** eligible for
> a scored pass under the official `AGENT_PLAYTEST.md` protocol. The
> independent protocol remains the evidence required for a real Agent
> evaluation.

## Environment

- Date: 2027-01-01 (Asia/Shanghai)
- Package: OVERLOAD CORRIDOR, reference simulation `reference/assets/scripts/sim`
- Node.js: v24.14.0
- Runner: `node tools/seed-scan.mjs --seed <seed> --write <fixture>`; policy:
  `tools/bot.mjs` (perfect-aim deterministic scripted agent)
- Planner: the bot reads only the public snapshot; it does not mutate state.
- Browser UI evidence for the same build is in `evidence/` (Chrome 159, 19
  end-to-end checks), but the two runs below are simulation trials.

## Runs

| Attribute | Run 1 | Run 2 |
| --- | --- | --- |
| Seed | 20261229 | 20261230 |
| Result | `victory` | `victory` |
| Tick / in-game time | 4066 / 67.8 s | 4047 / 67.5 s |
| Wave | 5 | 5 |
| HP remaining | 84 | 76 |
| Score | 6850 | 7000 |
| Final hash | `677d1c5e` | `55825396` |
| Input log | `tests/fixtures/replay-win.json` (4066 frames) | `tests/fixtures/replay-win-seed2.json` (4047 frames) |
| Dashes used | 9 | 13 |
| Weapons fired | PULSE, SCATTER, RAIL | PULSE, SCATTER, RAIL |
| Weapon switches | 64 | 62 |
| Manual reload (R) | not observed (auto reload only) | not observed |
| Pause | not used | not used |

The bot's decisions and the recorded input frames are deterministic. Replaying
the 20261229 fixture in a fresh World reproduces `victory`, tick 4066, score
6850, HP 84 and hash `677d1c5e` (unit test `REPLAY-01`); the 20261230 fixture is
kept as an additional input log.

## State-assisted UI run (engineering UI self-test)

| Attribute | Value |
| --- | --- |
| Date | 2027-01-01 |
| Command | `node tools/ui-bot.mjs --seed=20261229` |
| Build | `reference/build/web-mobile` |
| Browser | Chrome 159, headless, 1280×720 |
| Observation | read-only `window.__OC_TEST__.getState()` from `?test=1` |
| Input | real Playwright keyboard/mouse events (not `runReplay`) |
| Result | `victory` |
| Tick / in-game time | 4175 / 69.6 s |
| Wave / score / HP | 5 / 6850 / 61 |
| Final hash | `f6221d98` |
| Console/page errors | none |
| Evidence | `evidence/ui-bot.json`, `evidence/screenshots/ui-bot-gameplay.png`, `ui-bot-result.png` |

This run starts from the title, clears all waves and the Boss, and ends on the
victory screen, using real input events. It is stronger evidence of UI
playability than the simulation-only runs, but it used the read-only test-mode
state API and is therefore **not** the official normal-URL, vision-only Agent
protocol. It also did not use manual reload or pause. Do not count it as a
scored Agent playtest pass.

## What the self-test found

- The rules are completable on the default seed and on a second seed without
  crashes. The Boss phase 2 and phase 3 thresholds were reached; the run ends
  with victory. The 67.5–67.8 s scripted clear is a perfect-aim lower bound, not
  a human/Agent expectation.
- The bot used dash and all three weapons; it did not press R or pause. Those
  two rubric items were therefore **not** validated by these runs. The
  browser E2E separately triggered R, Esc pause/resume, weapon switching, dash
  and real mouse fire (19/19 checks), and the state-assisted UI run used real
  keyboard/mouse to complete the game, but that is engineering evidence, not
  an independent scored playtest.
- No difficulty rollback was needed after these runs. The earlier visual/design
  review changes are recorded in `docs/DESIGN_CHANGELOG.md`.
- The test environment cannot speak to human readability, game feel or
  accessibility beyond the screenshots and the UI checks.

## Items for an independent Agent evaluator

1. Play on the **normal URL** (no `?test=1`); use the title/controls and the
   HUD; do not use the reference replay fixtures or the state-assisted test
   API.
2. Score `B_manual_reload` and `B_pause_resume` only if the HUD/overlay
   actually changes; the self-tests do not satisfy these.
3. Capture the title, gameplay, Boss (if reached), result, result JSON and
   operation log as specified.
4. If the 10–15 minute budget ends without victory, record the best partial
   progress and the failure reason; do not convert a defeat into a pass.
