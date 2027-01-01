# AI development trace

This is a factual summary of the production process for ClawHunt order
**#15457** (OVERLOAD CORRIDOR). It is written after the work, from the actual
tool runs and records; it is not a claimed human-authored log.

## Environment and preparation — 2026-12-29

1. Read the order and identified the buyer's four bid inputs (related works,
   one-sentence pitch, estimated delivery, sources/licenses) and five
   acceptance criteria. Confirmed the task is an original fictional game
   development benchmark, not a real-client commission.
2. Inspected the local toolchain (Node 24.14.0, npm 11.9.0, Git, Python 3.14,
   Pillow 12.1.1, Chrome 159.0.8154.113) and downloaded the official
   **Cocos Creator 3.8.8** Windows zip:
   `CocosCreator-v3.8.8-win-121518.zip`, 1,027,270,586 bytes, SHA-256
   `E365030AA4F24B515F499CF093CD86FDF38A0F763B5FBCACB20E96253E0FCC0B`.
3. Verified the official CLI build path with the bundled `empty-2d` template
   and with a minimal self-authored 2D scene + TypeScript component:
   `CocosCreator.exe --project <path> --build "platform=web-mobile;..."`
   returned **exit code 36** (success).
4. Verified the built game in Chrome via Playwright: 1280×720 canvas, Cocos
   Engine loaded, custom `Graphics`/`Label` rendering, WASD and mouse events
   after canvas focus. This was a pipeline/feasibility check, not the game.
5. Referenced the team's public game-task repositories (NULL//HORIZON,
   NEON DOJO, PRISM BARRAGE) for package structure and acceptance-method
   patterns only; no game code, images, audio, tests or data were copied.

## Award and implementation — 2027-01-01

1. Created the clean repo tree and implemented the simulation contract:
   - `config.ts`: arena, player, 3 weapons, 4 enemies, Boss phases, 5 wave
     event tables, colours.
   - `types.ts`: input, replay, snapshot, result.
   - `rng.ts`: mulberry32; `hash.ts`: FNV-1a over a rounded snapshot.
   - `world.ts`: fixed 60 Hz `tickOnce`, player movement/dash/i-frames,
     weapons/reload, enemy state machines, Boss phases and attacks, waves,
     score, pause/restart, victory/defeat, debug API, snapshot/hash/result.
2. Wrote Node tests against a bundled copy of the same simulation
   (`tools/build-sim.mjs` + esbuild). First run exposed two test-side errors:
   the dash invulnerability count (expected 3 vs actual 4 remaining after the
   9-tick dash) and the rail-pierce test starting while the previous scatter
   fire cooldown was still active. Fixed the test expectations and split the
   rail scenario; the suite then passed 23/23 (later 25/25 with starter tests).
3. Wrote `GameRoot.ts` for Cocos: fixed-step accumulator, keyboard/mouse input,
   title/HUD/pause/result overlays, procedural `Graphics` arena/entities/
   bullets/effects, Boss bar, and the `?test=1` interface. Built the reference
   for web-mobile (exit 36) and ran a browser smoke test.
4. Built the Chrome E2E suite (`tests/e2e/run.mjs`): title, real click/keyboard/
   mouse input, fire, R reload, Escape pause freeze, weapon switch, dash,
   winning and defeat replays, Enter restart, Boss phase-2 screenshot, console
   error collection. The first visual capture showed the 1px stroked grid was
   not visible; replaced it with filled 1px rectangles and rebuilt. The E2E
   then passed 19/19.
5. Wrote a deterministic policy bot (`tools/bot.mjs`, `tools/seed-scan.mjs`);
   recorded the winning replay fixture for seed 20261229 (4066 frames):
   victory, 67.8 s, HP 84, score 6850, hash `677d1c5e`. A second seed
   (20261230) also won (4047 frames, 67.5 s, HP 76, score 7000, hash
   `55825396`). These are engineering self-tests, not independent UI playtests.
   Later added a state-assisted UI agent (`tools/ui-bot.mjs`) that reads the
   read-only `getState()` and sends real keyboard/mouse events: a full
   title→victory run (4175 ticks, 69.6 s, HP 61, score 6850, hash
   `f6221d98`, no console errors) on the rebuilt build. It is explicitly not the
   official normal-URL/vision-only Agent protocol.
6. Created the original CC0 sprite pack with `tools/gen-assets.py`
   (11 subjects × SVG/PNG + manifest) for starter/reference.
7. Wrote the starter from the same Cocos scaffold, replacing the game code
   with a placeholder title and TODO `World` skeleton while keeping the tuning
   table, types, provided helpers and assets. Built the starter (exit 36) and
   ran its standalone structural smoke test.
8. Wrote `TASK.md` (original requirement + numeric/time contract + public API +
   acceptance), `ENVIRONMENT.md`, `SOURCES.md`, license and third-party notice
   files, the 100-point Agent playtest plan/rubric, acceptance matrix,
   verification notes, design changelog and this trace.
9. Ran the final reference and starter builds, `npm test`, `npm run test:e2e`,
   captured the raw logs, screenshots and JSON evidence. Generated the public
   repository commit and pushed it; verified the remote and the pushed commit.

## Review round 1 fixes (2027-01-01, after independent review)

The independent delivery review found two fatal issues; both were addressed
in a follow-up commit without rewriting history:

1. **Candidate acceptance path.** `starter/tests/smoke.test.mjs` and
   `tests/unit/starter.test.mjs` previously required the starter to remain an
   unimplemented stub (`TODO`/`STARTER`/no `runReplay`). That made a correct
   implemented candidate fail `npm run test:starter`. The stub assertions were
   removed; `STARTER-02` now checks the invariant public sim API and Cocos
   component binding, which holds both before and after implementation. A
   temporary copy with the reference `world.ts` + `GameRoot.ts` copied into the
   starter was tested: `npm ci` OK, `npm run test:starter` 22 pass / 0 fail /
   3 reference-only skipped, starter smoke OK (`evidence/candidate-path.txt`).
2. **Cocos third-party notices.** The engine's bundled Spine runtime was in
   the prebuilt without its notices. All 34 upstream engine third-party
   license texts were added under `licenses/cocos-engine-third-party/`
   (including `LICENSE_spine.txt`, `SPINE_license.txt`,
   `LICENSE_DragonBones.txt`); `THIRD_PARTY_NOTICES.md`, `SOURCES.md`,
   `TASK.md` and `README.md` were updated. In addition, the unused **Spine**
   and **DragonBones** modules were disabled in both projects' `engine.json`,
   and the reference/starter builds were re-run. After the engine-module
   rebuild the reference was 19 files / 2,558,709 bytes with no `spine*` or
   `dragon-bone*` runtime files (starter 19 / 2,531,523, local only); after
   the round-2 `injectEnemyBullet` helper addition the final sizes are
   2,558,893 / 2,531,619 bytes. `npm test`
   (25/25), E2E (19/19), and the state-assisted UI run were re-executed on the
   rebuilt reference (the final round-2 UI run was 4175 ticks, hash
   `f6221d98`). Build logs, output hashes and sizes in `evidence/` were
   updated; paths were redacted.

## Review round 2 follow-up (2027-01-01)

The second review found no fatal issues and suggested reducing candidate-test
coupling and making the simulation-only scope of `test:starter` explicit.

- Added `World.injectEnemyBullet(x,y,damage?)` (reference, starter skeleton,
  TASK §7, starter checks) and refactored `tests/unit/core.test.mjs` so all
  state reads go through `snapshot()`/`result()`; the old direct
  `world.bullets.push` / `world.nextId` / internal object-field reads are gone.
  `DASH-02` now uses the public injection helper.
- Added prominent TASK §7/§12 and README/ENVIRONMENT notes that
  `npm run test:starter` validates the simulation contract only, not the
  renderer, `?test=1`, or `__OC_RESULT__`.
- Final round-2 evidence on the rebuilt reference: 19 files / 2,558,893 bytes
  (starter 19 / 2,531,619, local only), `npm test` 25/25, E2E 19/19, and
  state-assisted UI run victory at 4175 ticks / 69.6 s / HP 61 / score 6850 /
  hash `f6221d98`.
- The commercial wording gap about the bid's "two internal Agent playtests"
  remains disclosed (two scripted simulation bots + one state-assisted UI
  self-test; no independent normal-URL Agent playtest). No private credentials
  or new claims were added.

## Review round 3 follow-up (2027-01-01)

The third review found no fatal issues. Its only technical suggestion was to
avoid brittle candidate checks: the `22 sprites` exact count and quote-specific
`@ccclass('GameRoot')` match. Changes:

- `STARTER-01` parses the count from the smoke output and accepts **>= 22**.
- The starter smoke and `STARTER-02` use quote/whitespace-tolerant regexes for
  the component decorator and public `World` API; config checks accept either
  quote style.
- Verified with a candidate copy using double-quoted `@ccclass("GameRoot")` and
  23 manifest entries: `test:starter` 22 pass / 0 fail / 3 skipped; smoke
  reports 23 sprites.
- No game code or prebuilt output changed; the existing 25/25 unit tests and
  19/19 E2E/build evidence remain applicable.

## Facts deliberately not claimed

- No human playtest, no independent Agent review, no buyer acceptance was
  performed. The two internal bot runs and the state-assisted UI run are
  engineering self-tests; the UI run used the read-only test-mode state API
  and real input, not the official normal-URL/vision-only Agent protocol.
- No real customer, real data, personal data, credentials, or external
  purchased assets were used.
- No cross-platform/native/mobile/official Cocos editor GUI verification was
  performed; see `ENVIRONMENT.md` and `docs/ACCEPTANCE_MATRIX.md` §6.
- No prior team repository was copied into this package; only the
  package/acceptance structure was used as a reference.

## Tooling used for this delivery

- DeepSeek Harness coding agent (shell, file editing, Node/npm, Python/Pillow,
  Git/GitHub CLI, Cocos Creator CLI, Playwright Core/Chrome).
- Node.js 24.14.0; npm 11.9.0; esbuild 0.28.2; playwright-core 1.66.1;
  Chrome 159.0.8154.113; Cocos Creator 3.8.8; Python 3.14 + Pillow 12.1.1.
- All source and evidence files are in this repository; no local-only files
  are required to run the prebuilt game or the Node/E2E tests.
