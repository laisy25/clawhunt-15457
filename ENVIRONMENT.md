# Environment and reproduction

## Verified environment (this delivery)

| Item | Value |
| --- | --- |
| OS | Windows 11 家庭版 中文版, version 10.0.26300 |
| Node.js | v24.14.0 (declared engines: `>=20.19.0`; only 24.14.0 was tested) |
| npm | 11.9.0 (lockfile: `package-lock.json`, lockfileVersion 3) |
| Browser | Google Chrome 159.0.8154.113, headless, WebGL via SwiftShader |
| Game engine | Cocos Creator 3.8.8 / Cocos Engine 3.8.8 (MIT; engine third-party notices under `licenses/cocos-engine-third-party/`) |
| Cocos Creator build | Windows zip `CocosCreator-v3.8.8-win-121518.zip`, 1,027,270,586 bytes, SHA-256 `E365030AA4F24B515F499CF093CD86FDF38A0F763B5FBCACB20E96253E0FCC0B` |
| Test tooling | `esbuild` 0.28.2 (dev), `playwright-core` 1.66.1 (dev) |
| Browser viewport | 1280×720, deviceScaleFactor 1 |
| Runtime network | none (all game assets are local; no HTTP calls in the game) |

The package is self-contained for running the prebuilt game and the Node
tests after `npm ci`. Rebuilding the Cocos projects requires **Cocos Creator
3.8.8**, which is not redistributed here.

Official download page: <https://www.cocos.com/en/creator-download>  
Direct zip used for verification: <https://download.cocos.com/CocosCreator/v3.8.8/CocosCreator-v3.8.8-win-121518.zip>

## Install and run

From the repository root:

```bash
npm ci
npm run serve          # http://127.0.0.1:8080/ serves reference/build/web-mobile
npm test               # 25 Node tests (reference target)
npm run test:e2e       # 19 Chrome checks; starts its own static server
npm run ui-bot         # optional state-assisted UI self-test (read-only state + real input)
npm run verify         # npm test + npm run test:e2e
npm run test:starter   # sim target = starter; reference-only tests are skipped
npm --prefix starter run smoke
```

- `npm run serve` uses `tools/serve.mjs` (Node built-in HTTP, no dependencies).
  Do not open the build through `file://`.
- The E2E script uses installed Chrome (`channel: 'chrome'`). If Chrome is not
  on the default path, set `CHROME_PATH=/path/to/chrome` (or Edge) or
  `PW_CHANNEL=msedge`. On Linux/macOS, install a Chromium/Chrome and set
  `CHROME_PATH`; only Windows + Chrome 159 was verified for this delivery.
- `npm ci` needs access to the public npm registry the first time; it installs
  only the dev tooling (esbuild, playwright-core). The game and the Node tests
  need no network after installation.
- `npm test` builds the simulation bundle into `tests/.build/` and runs
  `tests/unit/*.test.mjs`. The reference target is the default. The
  `tests/.build/target.json` file records which project's `sim` was bundled.
- `npm run test:starter` bundles `starter/assets/scripts/sim/index.ts`. In the
  delivered starter the TODO stubs fail the behavior tests; that is expected.
  `REPLAY-01`, `REPLAY-02` and `BUILD-01` are reference-only and are skipped
  for the starter target. This target validates the **simulation contract
  only**; it does not validate `GameRoot` rendering, `?test=1`, or
  `__OC_RESULT__`. Those are covered by the reference E2E and the Agent
  playtest protocol.

## Rebuilding the Cocos projects

Use Cocos Creator 3.8.8 (Dashboard or direct executable). Open `reference/` or
`starter/` and choose **Web Mobile**; the project settings use a 1280×720 design
resolution and the default 2D engine module set.

From the command line on Windows (desktop session required by the GUI-based
Creator build):

```powershell
& '<Cocos Creator 3.8.8>\CocosCreator.exe' `
  --project '<repo>\reference' `
  --build "platform=web-mobile;buildPath=<repo>\reference\build"
```

- The CLI exit code is **36** on success (Cocos Creator uses 32/34/36; see the
  official “Publish from the Command Line” manual).
- The checked-in output is `reference/build/web-mobile`; the build command
  above regenerates it. The starter has no checked-in prebuilt output.
- The Cocos Creator editor is not included in the repository. The built game
  contains the Cocos Engine, whose MIT notice is included in
  `THIRD_PARTY_NOTICES.md`; the editor's own terms apply to the editor install.
- If the command is launched from an automation host that sets
  `ELECTRON_RUN_AS_NODE=1`, clear that variable first; otherwise Creator starts
  as Node and reports `bad option: --project`. This was observed in the
  verification environment.

## Test commands and coverage

- `tests/unit/core.test.mjs`: 23 tests. 20 behavior tests run for either sim
  target; `REPLAY-01`, `REPLAY-02`, `BUILD-01` are reference-only (fixed
  reference hashes / checked-in prebuilt artifacts).
- `tests/unit/starter.test.mjs`: 2 tests. Runs the standalone starter smoke
  and checks the required public `World` API / Cocos component binding. These
  checks remain valid after implementing the starter; they do not require the
  starter to stay a TODO stub.
- Total `npm test` on reference: **25/25**.
- `tests/e2e/run.mjs`: 19 checks on the prebuilt reference in Chrome:
  canvas, title, real click/keyboard/mouse, fire, reload, pause freeze, resume,
  weapon switch, dash, winning replay + hash, defeat replay + hash, Enter
  restart, boss phase 2, console errors.
- The winning replay fixture has 4066 input frames; the failure fixture has
  537 empty frames. Their Node and Chrome hashes are checked to match.
- `tools/ui-bot.mjs` is an optional engineering UI self-test: it reads the
  read-only `getState()` from a `?test=1` page and sends real keyboard/mouse
  input. It completed a title→victory run (4175 ticks, 69.6 s, HP 61, score
  6850, hash `f6221d98`) with no console errors, but it is not the official
  normal-URL/vision-only Agent protocol and is not a scored pass.

## Known limits

- Tested only on Windows 11, Node 24.14.0, Chrome 159.0.8154.113. Node 20.19+
  is declared but not executed; Linux/macOS, Edge, Firefox and Safari were not
  verified. WebGL is required (SwiftShader was used for headless Chrome).
- No mobile/touch layout, no gamepad, no audio, no persistence/save data, no
  multiplayer or online leaderboard, no native (iOS/Android/desktop) package.
- Cocos Creator is GUI-driven; the command-line build needs an interactive
  desktop/window session on Windows. The checked-in prebuilt allows playing
  without installing Creator.
- The Cocos default splash/startup screen is retained. No claim is made about
  removing it.
- The `reference` implementation uses Cocos `Graphics`; the CC0 SVG/PNG sprite
  pack is provided for the starter and is not loaded by the reference build.
- `npm test` / `npm run test:e2e` require the dev dependencies from `npm ci`;
  the shipped prebuilt game itself is dependency-free.
- The game uses the system/Cocos default font; no font files are bundled.
  Metadata is not persisted beyond `window.__OC_RESULT__` and the in-memory
  state.
