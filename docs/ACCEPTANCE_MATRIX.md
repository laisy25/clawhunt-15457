# Acceptance matrix

This document maps the buyer's five acceptance criteria and the task's
requirements to concrete files, commands, tests and pass conditions. It also
records what was actually executed and what was not.

## 1. Buyer's five acceptance criteria

| # | Criterion | Where it is satisfied | Evidence / pass condition |
| --- | --- | --- | --- |
| 1 | Complete top-down shooter · Cocos task: original requirement, starter project/assets, reproducible environment, reference product | `TASK.md`; `starter/`; `ENVIRONMENT.md`; `reference/` incl. `reference/build/web-mobile`; `SOURCES.md`; this matrix | All files present. `TASK.md` states behavior, controls, tuning and public API. `starter/` is a valid Cocos 3.8.8 project (command-line build exit 36). `reference/` is a complete Cocos project plus a checked-in prebuilt. |
| 2 | Reference project runs in the stated environment; game is playable and verifiable | `reference/build/web-mobile`; `reference/`; `ENVIRONMENT.md`; `tests/`; `evidence/` | Chrome 159 loads the prebuilt at 1280×720. `npm run test:e2e` = 19/19 checks (title, real keyboard/mouse, fire, reload, pause freeze, resume, weapon switch, dash, boss, win, lose, restart, no console errors). `npm test` = 25/25. Reference build exit code 36. |
| 3 | At least one acceptance material (executable test or Agent playtest with rubric); both preferred | `tests/unit/*.test.mjs`; `tests/e2e/run.mjs`; `playtest/AGENT_PLAYTEST.md`; `playtest/rubric.md`; `playtest/rubric.json` | Two kinds delivered: Node deterministic tests + Chrome E2E, and a 10–15 min Agent plan with a 100-point rubric (victory and ≥70 pass). A self-test record is also included, clearly marked non-independent. |
| 4 | Each acceptance corresponds to the original requirement, with clear pass conditions | This matrix (§2–§3); `TASK.md`; `docs/VERIFICATION.md` | Each requirement R1–R10 maps to test IDs/rubric items and a measurable condition. Known-answer examples (60 tick = 240 px, dash = 180 px/12-tick i-frames/48-tick cooldown, reload = 66 ticks, Boss 66%/33%) are in the tests and TASK. |
| 5 | Project and asset sources and licenses | `SOURCES.md`; `LICENSE`; `LICENSE-ASSETS.md`; `THIRD_PARTY_NOTICES.md`; `licenses/`; `starter/assets/art/manifest.json` | Code/docs MIT; original SVG/PNG/screenshots CC0; Cocos Engine MIT plus upstream third-party license texts (Spine/DragonBones texts included; those unused modules disabled in `engine.json` and absent from the rebuilt build); editor not distributed; no external/purchased assets, real data, privacy or credentials. |

## 2. Requirement-to-check map

| ID | Requirement (TASK section) | Executable check(s) | Pass condition | Other evidence |
| --- | --- | --- | --- | --- |
| R1 | Cocos 3.8.8 project; 1280×720 web-mobile; no runtime network | `BUILD-01` (reference-only); E2E load; `ENVIRONMENT.md` | `index.html` + `cocos-js/cc.js` exist; browser canvas 1280×720; no console/page errors; build exit 36 | Build log, prebuilt, `evidence/e2e.json` |
| R2 | WASD/arrows, mouse aim, LMB fire, normalized movement, wall clamp | `MOVE-01/02/03`, `FIRE-01`, E2E move/fire | 60 tick moveX=+1 → x=240; diagonal total 240; boundary clamp to 582/252; pulse fire consumes ammo and spawns a bullet; E2E real input moves x and consumes ammo | `TASK.md` §3/§5.1; screenshots 03 |
| R3 | Space dash 180 px, 12-tick i-frames, 48-tick cooldown, absorbs bullets during i-frames | `DASH-01/02/03`, E2E dash | 9 dash ticks → 180 px; 12-tick invuln window; second dash only at tick 49; direct injected bullet during window does 0 damage, after window hurts | `TASK.md` §5.1; HUD dash state; `injectEnemyBullet` fixture |
| R4 | Three weapons, ammo, fire cadence, auto/manual reload, switch, rail pierce | `FIRE-01`, `WEAPON-01`, `RELOAD-01/02`, E2E R/2 | 7-tick pulse interval; 6 scatter pellets ×5; rail 40 dmg/pierce 3; magazine/reload exact tick; auto reload on empty; manual R; switch cancels reload | `TASK.md` §5.2 |
| R5 | Four enemy behaviours, telegraphs, contact/projectile/blast damage, scores | `ENEMY-01/02/03/04` | Grunt contact damage; spitter visible telegraph + projectile; charger approach→telegraph→charge→recover; bomber fuse 33 ticks → 22 damage | `TASK.md` §5.3 |
| R6 | 4 normal waves + Boss wave; heal/refill intermission; win/lose/restart | `WAVE-01`, `BOSS-02`, `DEFEAT-01`, `RESTART-01`, E2E victory/defeat/restart | Wave 1 clear → +15 HP, full ammo, 150-tick intermission, wave 2; Boss kill → victory; HP 0 → defeat; Enter restart resets tick/wave/HP/ammo | `TASK.md` §5.5; fixtures |
| R7 | Three-phase Overseer boss, 66%/33% thresholds, phase-specific attacks, win | `BOSS-01/02`, E2E boss phase 2 | Boss 600/900 stays phase 1; 594/900 → phase 2; 297/900 → phase 3 on next tick; killing boss → victory/score 2000; E2E stops at tick 3100 with phase 2 | `TASK.md` §5.4; screenshot 06 |
| R8 | Title, HUD, pause freeze, resume, restart, result, controls | E2E 19 checks | Title/controls; click starts; pause freezes tick; resume; result overlay; Enter restart; no errors | screenshots 01–06; `README.md` |
| R9 | Fixed 60 Hz, seed, deterministic replay, test hook, `__OC_RESULT__` | `DETERMINISM-01`, `REPLAY-01/02`, E2E hashes | Same seed+inputs → same hash; different seed differs; 4066-frame win fixture → victory/tick/score/HP/hash `677d1c5e`; 537-frame idle → defeat/hash `8d0430d7`; Node and Chrome hashes agree | `tests/fixtures/`; `TASK.md` §4/§8; E2E JSON |
| R10 | Original/derived sources, licenses, no restricted content | `STARTER-01/02`, source/license inspection | Sprite manifest 22 files; required starter sim API/Cocos component binding remains intact; source/license files present; MIT/CC0/third-party notices including engine third-party texts | `SOURCES.md`, licenses, manifests |

## 3. Known-answer conditions (reference)

| Condition | Expected | Test |
| --- | --- | --- |
| 60 ticks with `moveX=1` | x = 240, y unchanged | `MOVE-01` |
| Diagonal 60 ticks | total 240 px | `MOVE-02` |
| Dash 9 ticks | 180 px; after 9 ticks `dashTicksRemaining=0`, `invuln=4` | `DASH-01` |
| Second dash | first possible on tick 49 after a tick-1 dash | `DASH-03` |
| Bullet during i-frames | HP unchanged; after i-frames HP −10 | `DASH-02` |
| Pulse magazine | 12 shots; reload completes 66 ticks after the empty shot | `FIRE-01`, `RELOAD-01` |
| Manual reload | 66-tick pulse reload; refills on the exact completion tick | `RELOAD-02` |
| Rail | 4 enemies in a line; 3 killed, 1 survives, score 300 | `WEAPON-01` |
| Bomber | 33-tick fuse → 22 damage, removed, no score | `ENEMY-04` |
| Wave 1 | at tick 97 spawnIndex 5; clear → HP 50→65, full ammo, 150-tick intermission → wave 2 | `WAVE-01` |
| Boss 900 HP | 600→phase 1; 594→phase 2; 297→phase 3 (on the following tick) | `BOSS-01` |
| Boss kill | victory, score 2000 | `BOSS-02` |
| Winning fixture | 4066 ticks, score 6850, HP 84, hash `677d1c5e` | `REPLAY-01` |
| Idle fixture | 537 ticks, defeat, hash `8d0430d7` | `REPLAY-02` |

## 4. Reference-only versus candidate

- `REPLAY-01`, `REPLAY-02` compare **reference-specific fixed hashes**. They are
  skipped when `npm run test:starter` builds the starter sim.
- `BUILD-01` checks the checked-in reference prebuilt, also reference-only.
- The remaining 20 behavior tests (plus the 2 starter tests) are intended as the
  behavior contract a candidate can target with `npm run test:starter`.
- A candidate is **not** required to reproduce the reference's state hash.
  Its implementation must satisfy the TASK behavior and its own determinism.
- The reference E2E (`tests/e2e/run.mjs`) always drives
  `reference/build/web-mobile`; it is not a candidate E2E harness. The Agent
  playtest plan is the candidate usability check.

## 5. Executed verification (delivery)

| Check | Result | Raw evidence |
| --- | --- | --- |
| Cocos Creator 3.8.8 reference web-mobile build | exit 36 | `evidence/build.txt`, Cocos log |
| Cocos Creator 3.8.8 starter web-mobile build | exit 36 | `evidence/build.txt` |
| Candidate-path check (reference sim/renderer copied into starter) | `test:starter` 22 pass / 0 fail / 3 skipped; smoke OK (after snapshot/injection refactor) | `evidence/candidate-path.txt` |
| Node behavior tests `npm test` | 25/25 pass | `evidence/unit-tests.txt` |
| Chrome E2E `npm run test:e2e` | 19/19 pass | `evidence/e2e.json`, `evidence/e2e.txt`, screenshots |
| Winning replay (Node) | victory, 4066 ticks, score 6850, HP 84, hash `677d1c5e` | `evidence/unit-tests.txt`, `tests/fixtures/replay-win.json` |
| Winning replay (Chrome) | same hash as Node | `evidence/e2e.json` |
| Idle defeat replay | defeat, 537 ticks, hash `8d0430d7` | `evidence/unit-tests.txt`, `evidence/e2e.json` |
| Starter smoke | OK, 22 sprites, scene bound | `npm --prefix starter run smoke` output |
| Seed-2 scripted self-test | victory, 4047 ticks, score 7000, HP 76, hash `55825396` | `playtest/PLAYTEST_RECORD.md`, `tests/fixtures/replay-win-seed2.json` |
| State-assisted UI self-test (real input) | victory, 4175 ticks, 69.6 s, score 6850, HP 61, hash `f6221d98`; no console errors | `evidence/ui-bot.json`, `screenshots/ui-bot-*.png` |

## 6. What is not verified / known gaps

- No human playtest and no independent Agent review were performed. The two
  internal play records are deterministic scripted-bot runs in the Node
  simulation plus one state-assisted UI run in Chrome; none can count as the
  independent Agent pass in `playtest/AGENT_PLAYTEST.md`.
- The UI was checked by Chrome E2E with real key/mouse events for the listed
  controls, and by a state-assisted UI bot that used real keyboard/mouse input
  to go from title to victory. Neither is a fresh vision-only Agent playing
  the official normal-URL protocol; the state-assisted run read the read-only
  `?test=1` state and did not use manual reload/pause.
- Only Windows 11 + Node 24.14.0 + Chrome 159.0.8154.113 was executed. Node
  20.19+, Linux/macOS, Edge/Firefox/Safari, mobile/touch and native packages
  are not verified.
- The Cocos Creator editor GUI was used via its command line on this machine;
  a GUI opening of the project on another OS/editor build is not verified.
  The checked-in prebuilt lets the game be played without the editor.
- Cocos Creator is not redistributed; the prebuilt includes the MIT Cocos
  Engine. Engine third-party license texts are in
  `licenses/cocos-engine-third-party/`; the unused Spine/DragonBones modules
  are disabled and their runtime is not in the rebuilt prebuilt. The default
  splash/startup screen is retained.
- The sprite pack is optional and not loaded by the reference renderer.
- `playtest` self-test does not exercise manual reload or pause; those were
  covered by automated E2E, not by an independent playtest.
- No verified conclusion is claimed about human difficulty, accessibility,
  localization, gamepad/touch, or save/load because those are out of scope.
