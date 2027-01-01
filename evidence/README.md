# Evidence index

All results were produced from the delivery working tree on 2027-01-01
(Asia/Shanghai) with Node 24.14.0, Chrome 159.0.8154.113, and Cocos Creator
3.8.8. A post-push clone check of the final commit is described in the
ClawHunt delivery note.

| File | What it records |
| --- | --- |
| `unit-tests.txt` | `npm test` (referenced sim; 25 tests: 25 pass) |
| `e2e.json` | Structured Chrome E2E run: 19 checks, all pass, no console/page errors |
| `e2e.txt` | Human-readable E2E run log |
| `e2e-stdout.txt` | Raw `npm run test:e2e` stdout (npm header + result) |
| `ui-bot.json` | State-assisted UI self-test: read-only `getState`, real keyboard/mouse, full run |
| `candidate-path.txt` | Rounds 1–3 candidate-path checks: reference sim/renderer copied into starter; `test:starter` 22 pass / 3 reference-only skipped; smoke OK; snapshot/injection refactor; extra-sprite/double-quote tolerance check |
| `starter-smoke.txt` | `npm --prefix starter run smoke` output (22 sprites; required API/component binding) |
| `npm-ci.txt` | `npm ci` install output |
| `build.txt` | Reference/starter Cocos CLI build summary, output sizes, artifact SHA-256 |
| `cocos-reference-build.log` | Raw reference Creator CLI build stdout, local paths redacted |
| `cocos-reference-build.err` | Raw reference Creator CLI stderr (libpng/build-option warnings only) |
| `cocos-starter-build.log` | Raw starter Creator CLI build stdout, local paths redacted |
| `cocos-starter-build.err` | Raw starter Creator CLI stderr |
| `screenshots/01-title.png` | Title/controls, 1280×720 |
| `screenshots/02-paused.png` | Pause overlay, simulation frozen |
| `screenshots/03-gameplay.png` | Real input gameplay (move/fire/reload/switch/dash) |
| `screenshots/04-victory.png` | Full winning replay result |
| `screenshots/05-defeat.png` | Idle no-input defeat |
| `screenshots/06-boss.png` | Winning replay stopped at tick 3100, Boss phase 2 |
| `screenshots/ui-bot-gameplay.png` | State-assisted UI bot, real input, mid-run (wave 2) |
| `screenshots/ui-bot-result.png` | State-assisted UI bot, real input, victory result |
| `screenshots/..` | All are 1280×720, captured by `tests/e2e/run.mjs` or `tools/ui-bot.mjs` |

## Notes

- Build logs had local filesystem paths replaced with `<local-path>` before
  committing. The build hashes above are from the unmodified output; the log
  redaction does not change the build.
- The reference build is checked in at `reference/build/web-mobile`; the
  starter build is intentionally not checked in.
- The two winning fixtures and the idle-defeat fixture are in
  `tests/fixtures/`. The seed-2 fixture is an additional scripted input log,
  not used by the reference-only unit test.
- The E2E is a reference-build test with `?test=1`. It is not a scored Agent
  playtest (`playtest/AGENT_PLAYTEST.md` requires a normal URL and real
  play).
- `ui-bot.json` is a state-assisted UI engineering run: it reads the read-only
  `__OC_TEST__.getState()` from the `?test=1` page and sends real keyboard/mouse
  events. It does not call `runReplay` or mutate state, but it is not the
  official normal-URL/vision-only Agent protocol. Its screenshot files are in
  `screenshots/ui-bot-*.png`.
- Source licenses and provenance: `SOURCES.md`, `LICENSE`,
  `LICENSE-ASSETS.md`, `THIRD_PARTY_NOTICES.md`, `licenses/`. The Cocos Engine
  upstream third-party texts (Spine/DragonBones and others) are in
  `licenses/cocos-engine-third-party/`; those unused modules are disabled in
  `engine.json` and absent from the rebuilt prebuilt.
