# Verification summary

Date: 2027-01-01 (Asia/Shanghai)
Environment: Windows 11 10.0.26300, Node.js 24.14.0, npm 11.9.0, Chrome
159.0.8154.113 (headless), Cocos Creator 3.8.8.

All commands were run from the repository root unless noted. Raw logs and
screenshots are under `evidence/`; the delivery note records the final git
commit and the post-push clone verification.

## 1. Build

| Target | Command | Result |
| --- | --- | --- |
| Reference | `CocosCreator.exe --project <repo>/reference --build "platform=web-mobile;buildPath=<repo>/reference/build"` | exit 36; 13 s; 19 files, 2,558,893 bytes |
| Starter | `CocosCreator.exe --project <repo>/starter --build "platform=web-mobile;buildPath=<repo>/starter/build"` | exit 36; 12 s; 19 files, 2,531,619 bytes (local check output, not committed) |

Cocos Creator 3.8.8 installer: 1,027,270,586 bytes, SHA-256
`E365030AA4F24B515F499CF093CD86FDF38A0F763B5FBCACB20E96253E0FCC0B`.
The reference build is checked in; the starter build is intentionally not.
Build logs are in `evidence/cocos-*-build.log`; local paths in those logs were
redacted. `evidence/build.txt` lists selected output hashes. The reference and
starter `engine.json` files disable the unused Spine and DragonBones modules;
the rebuilt outputs contain no `spine*` or `dragon-bone*` runtime files. The
Cocos Engine's upstream third-party license texts (34 files, including Spine
and DragonBones) are in `licenses/cocos-engine-third-party/`.

## 2. Unit / simulation tests

```
npm ci
npm test
```

Result: **25 tests, 25 pass, 0 fail** (`evidence/unit-tests.txt`).

- 23 tests in `tests/unit/core.test.mjs`: 20 behavior tests that run for any
  sim target plus `REPLAY-01`, `REPLAY-02`, `BUILD-01` (reference-only).
- 2 tests in `tests/unit/starter.test.mjs`: starter smoke and the required
  public `World` API / Cocos component binding check.
- The suite uses the pure simulation bundled by `tools/build-sim.mjs`; no
  Cocos editor or browser is needed for it.
- Behavior tests read state **only through `snapshot()`/`result()`** and inject
  the stationary enemy bullet used by `DASH-02` through the public
  `world.injectEnemyBullet(x, y, damage)` fixture helper. They do not touch
  `world.player`, `world.enemies`, `world.bullets` or private object fields, so
  a candidate may encapsulate its internal storage while keeping the TASK §7
  API and snapshot contract.
- The full 25 on reference includes the fixed winning/idle replay hashes and
  the prebuilt artifact check. `npm run test:starter` skips the three
  reference-only tests; the delivered starter's TODO stubs intentionally fail
  the remaining behavior tests until implemented.

Known-answer results from the reference run:

| Check | Result |
| --- | --- |
| `MOVE-01` | x=240 after 60 ticks |
| `DASH-01` | 180 px; `dashTicksRemaining=0`, `invuln=4` after 9 ticks |
| `DASH-03` | second dash only on tick 49 |
| `RELOAD-01` | full magazine after the 66-tick reload |
| `BOSS-01` | 600→phase 1; 594→phase 2; 297→phase 3 on the next tick |
| `WEAPON-01` | scatter 6 pellets; rail kills exactly 3 of 4 lined-up grunts |
| `REPLAY-01` | 4066 frames, victory, score 6850, HP 84, hash `677d1c5e` |
| `REPLAY-02` | 537 no-input frames, defeat, hash `8d0430d7` |
| `DETERMINISM-01` | same seed+inputs → same hash; different seed → different hash |

## 3. Browser end-to-end

```
npm ci
npm run test:e2e
```

Result: **19/19 checks pass, 0 browser console/page errors**
(`evidence/e2e.json`, `evidence/e2e.txt`, `evidence/screenshots/`).

Checks cover:

- 1280×720 canvas; title with zero ticks;
- click to start; real WASD movement; real mouse fire and ammo consumption;
- R reload; Escape pause with frozen tick; Escape resume;
- Digit2 weapon switch; Space dash;
- winning fixture: victory, tick/score/HP and hash `677d1c5e` (Node/Chrome
  agreement);
- `window.__OC_RESULT__` publication;
- idle defeat fixture: defeat + hash `8d0430d7`;
- Enter restart after defeat;
- Boss phase 2 at tick 3100 on the winning fixture;
- no console/page errors.

Screenshots: `01-title.png`, `02-paused.png`, `03-gameplay.png`,
`04-victory.png`, `05-defeat.png`, `06-boss.png`, all 1280×720.

The E2E starts its own static server with `tools/static-server.mjs`; no
checked-in port is required. `npm run serve` is the manual equivalent on port
8080.

## 4. Scripted self-tests (not an independent Agent review)

| Run | Seed | Result | In-game time | HP | Score | Hash | Input log |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 20261229 | victory | 67.8 s / 4066 ticks | 84 | 6850 | `677d1c5e` | `tests/fixtures/replay-win.json` |
| 2 | 20261230 | victory | 67.5 s / 4047 ticks | 76 | 7000 | `55825396` | `tests/fixtures/replay-win-seed2.json` |

Both are deterministic policy-bot runs in the Node simulation
(`tools/bot.mjs`), not keyboard/mouse UI trials. They demonstrate that the
rules are completable on two seeds and provide input logs; they do **not**
satisfy the independent Agent playtest protocol, which requires normal-URL
keyboard/mouse play. See `playtest/PLAYTEST_RECORD.md`.

### State-assisted UI run

A further engineering self-test (`tools/ui-bot.mjs`) drove the **actual
prebuilt browser game** through real Playwright keyboard/mouse events, using
the read-only `window.__OC_TEST__.getState()` from a `?test=1` page for
observations. It does not call `runReplay` and does not mutate state.
Result: **victory**, 4175 ticks / 69.6 s, wave 5, score 6850, HP 61, hash
`f6221d98`, no console/page errors (`evidence/ui-bot.json`,
`screenshots/ui-bot-gameplay.png`, `ui-bot-result.png`). This confirms that a
full title→victory run works through the UI, but it is still **not** the
official normal-URL, vision-only Agent protocol; it did not exercise manual
reload or pause. It is not counted as a scored Agent pass.

## 5. Starter and candidate-path checks

```
npm --prefix starter run smoke
```

Output: `starter smoke OK: 22 sprites; GameRoot UUID ...`. It verifies the
Cocos project version, scene binding to `GameRoot`, 3 weapons/5 enemy types in
the tuning data, 22 sprite files, and the required `World` API/component
binding. After the review-round-1 fix, it no longer asserts that the starter
is still an unimplemented stub.

`npm run test:starter` bundles the starter simulation and runs the 22
non-reference-only tests. The delivered starter intentionally fails the
behavior tests (its `World` methods throw TODO); after implementing the TASK
contract, the target is all non-reference-only tests passing.

**Candidate-path check (rounds 1–2):** in a temporary copy, the reference
`world.ts` and `GameRoot.ts` were copied into the starter. `npm ci`,
`npm run test:starter` and the starter smoke produced: **22 pass / 0 fail /
3 skipped** (skipped: `REPLAY-01`, `REPLAY-02`, `BUILD-01`) and smoke OK. This was re-run after the round-2 snapshot/injection test refactor. See
`evidence/candidate-path.txt`. A separate round-3 candidate copy with a
double-quoted `@ccclass("GameRoot")` and 23 manifest entries also produced
22 pass / 3 skipped, with the smoke reporting 23 sprites; the structural
checks accept >=22 sprites and do not require a particular quote spelling.

## 6. Verification boundaries

- Only Windows 11, Node 24.14.0, Chrome 159.0.8154.113 and Cocos Creator 3.8.8
  were executed. Node 20.19–22, Linux/macOS, Edge/Firefox/Safari, mobile/touch,
  native packages and the Cocos Creator GUI on this/other OSes were not
  verified.
- The Cocos Creator CLI build requires a desktop session on Windows (the
  editor is GUI-based). The checked-in prebuilt lets a buyer play without
  installing Creator.
- Cocos Creator is not distributed; the build includes Cocos Engine (MIT),
  with its license in `licenses/`. The default Cocos splash is retained.
- The reference renderer uses Cocos `Graphics`. The CC0 sprite pack is an
  optional starter asset and is not loaded by the reference build (the build
  excludes unused assets).
- No human playtest, independent Agent playtest, customer acceptance,
  accessibility review, or real-client endorsement is claimed. A
  state-assisted UI self-test (real input + read-only test-mode state) did
  complete the reference from title to victory; it is not the official
  normal-URL, vision-only protocol and is not a scored pass.
- The E2E tests the reference build, not a candidate. Candidate evaluation
  uses TASK's behavior contract plus `playtest/AGENT_PLAYTEST.md`.
- The runner environment had no network use in the game; `npm ci` and the
  Cocos download need network access once.

## 7. Round-1 review fixes

- Candidate acceptance path: stub/placeholder assertions were removed from the
  starter smoke and `STARTER-02`; a candidate copy with the reference
  `world.ts` + `GameRoot.ts` was verified (`evidence/candidate-path.txt`).
- License: all 34 upstream Cocos Engine third-party license texts were added
  to `licenses/cocos-engine-third-party/` (including Spine and DragonBones).
  The unused Spine/DragonBones modules were disabled in both projects'
  `engine.json`; after rebuilding, the reference prebuilt is 19 files /
  2,558,893 bytes (after the round-2 helper addition; the engine-module
  rebuild itself was 2,558,709 bytes) and contains no
  `spine*`/`dragon-bone*` files. The reference/starter build logs and hashes
  were regenerated.
- Re-executed after the rebuild: `npm test` 25/25, E2E 19/19, state-assisted
  UI run victory (final round-2 build: 4175 ticks, 69.6 s, HP 61, score 6850,
  hash `f6221d98`).
- No independent normal-URL Agent playtest was added; the self-test status is
  unchanged and explicitly stated.

## 7.1 Round-2 review follow-up

- To remove acceptance-test coupling to internal storage, `tests/unit/core.test.mjs`
  now reads state through `snapshot()`/`result()` only and uses the public
  `world.injectEnemyBullet()` fixture helper for the `DASH-02` bullet. The
  helper is specified in TASK §7; the starter skeleton, `STARTER-02` and the
  starter smoke check include it.
- TASK §7 and the README/ENVIRONMENT now state prominently that
  `npm run test:starter` covers the **simulation contract only**; it does not
  prove rendering, `?test=1` or `__OC_RESULT__`. Those remain covered by the
  reference E2E and the Agent playtest protocol.
- The unaddressed commercial point (the bid's phrase “two internal Agent
  playtests” versus the delivered two scripted-bot runs plus one state-assisted
  UI self-test) is disclosed in the delivery note and
  `playtest/PLAYTEST_RECORD.md`; no independent Agent playtest is claimed.

## 7.2 Round-3 review follow-up

- `STARTER-01` now parses the sprite count from the starter smoke and accepts
  any count **>= 22** (the delivered starter is 22); it no longer requires the
  literal `22 sprites`.
- The starter smoke and `STARTER-02` now use regex checks for the `GameRoot`
  class/decorator and public `World` API; they accept single or double quotes
  and optional whitespace, and config checks accept either quote style.
- A candidate copy with a double-quoted `@ccclass("GameRoot")` and 23 manifest
  entries passed `test:starter` (22 pass / 3 reference-only skipped) and
  reported `starter smoke OK: 23 sprites`.
- No game code or prebuilt output changed in this round; `npm test` remains
  25/25 and E2E remains 19/19 on the unchanged build.

## 8. Reproducing from the final commit

The delivery note gives the 40-character commit on `main`. A fresh clone of
that commit was installed with `npm ci` and rechecked with the test commands
in this document; the result is recorded in the delivery note. The tree's
file hashes are in `MANIFEST.sha256` (generated from the files in the final
commit, excluding the manifest itself).
