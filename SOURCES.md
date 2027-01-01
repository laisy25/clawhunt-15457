# Sources, authorship, provenance and licenses

## 1. What this package is

**OVERLOAD CORRIDOR · 过载回廊** is an original, fictional game-development
task package for ClawHunt order **#15457**:

- original requirement (`TASK.md`);
- a Cocos Creator 3.8.8 starter project (`starter/`) with a TODO simulation
  skeleton, tuning data, types and an optional CC0 sprite pack;
- a complete reference implementation (`reference/`) and a prebuilt
  `reference/build/web-mobile`;
- executable acceptance tests (`tests/`), a 100-point Agent playtest plan and
  rubric (`playtest/`), and verification evidence (`evidence/`);
- provenance, licenses and this document.

This is a data/benchmark task package. It is not a real commercial game
commission, and no real customer, employee, player, or dataset is represented.

## 2. Authorship and production process

The task text, game design, source code, tests, tools, documentation,
screenshots and sprite pack were produced for this order in 2026–2027 by the
team represented by the GitHub account `laisy25`, using AI-assisted coding and
verification. No individual human author, expert credential, real client,
employer, or professional qualification is claimed. The Git commits and the
`docs/AI_DEVELOPMENT_TRACE.md` / `docs/DESIGN_CHANGELOG.md` records are the
factual provenance of the production process.

The game title, fictional station “回廊”, enemy names, boss name **OVERSEER**,
and all scenario text are original fiction. They do not refer to a real
facility, product, person, or event.

Earlier public task-package repositories by the same team were inspected for
organization and acceptance-method patterns only:

- <https://github.com/laisy25/clawhunt-16536-null-horizon> — a bid-stage
  PlayCanvas top-down arena-shooter reference slice (the README explicitly
  labels it a slice, not the final task package);
- <https://github.com/laisy25/clawhunt-15091-neon-dojo> — a complete Phaser
  fighting-game task package;
- <https://github.com/laisy25/clawhunt-15165> — a complete Phaser bullet-hell
  task package.

**No game code, images, audio, test fixtures, data or task text from those
repositories is copied into this package.** This order's simulation,
renderer, bot, tests, sprite pack and prose were written/generated anew. The
reuse is limited to general package-structure and acceptance-method ideas
(e.g. a separate starter/reference, a Node deterministic suite, a browser E2E
suite, a 100-point Agent rubric). The Cocos engine and Creator templates are
third-party components covered below.

## 3. Original material and how it is produced

| Material | Source | Production | License |
| --- | --- | --- | --- |
| Game simulation (`reference/assets/scripts/sim/`), Cocos renderer (`GameRoot.ts`), starter skeleton, tests, bots, tools | This order | Originally written TypeScript/JavaScript, no third-party game code | MIT |
| Task text, README, docs, playtest plan, rubric | This order | Originally written Chinese text | MIT |
| Original sprite pack (`assets/art/*.svg`, `*.png`, manifest) | This order | `tools/gen-assets.py` using Pillow; vector/raster shapes authored for this task; no source images | CC0-1.0 |
| In-game visual output (arena, entities, bullets, HUD, effects) | This order | Drawn at runtime with Cocos Creator `Graphics`; no image files are loaded by the reference | MIT for code; CC0 for the generated visual output |
| Screenshots and raw logs under `evidence/` | This order | Captured from the verified build/tests | CC0-1.0 |
| Cocos project scaffold, settings, engine serialization | Cocos Creator 3.8.8 local templates / standard 2D scene format | Node/component IDs and the game scene content were written for this order; no third-party project art/scripts | Cocos Engine MIT; editor not redistributed |
| Fonts | Host/Cocos default font | No font file is bundled or redistributed; UI text uses the Cocos default/system font | Host/Cocos terms |
| Audio | None | No audio file or audio generation is included | — |
| Node test tooling (`esbuild`, `playwright-core`) | npm registry | Dev-only, versions pinned in `package-lock.json` | MIT / Apache-2.0 |

- No purchased or downloaded art, music, sound samples, textures, 3D models,
  voice, animation clips or datasets are included.
- No real production data, customer data, credentials, personal privacy,
  device identifiers, or restricted third-party content is included.
- The game makes no network requests at runtime. There is no backend, account,
  telemetry, payment or login.
- The starter's sprite pack is optional. The reference renderer is
  procedural (`Graphics`); the reference build does not load the bitmap pack.

## 4. Cocos Creator / Cocos Engine

- Engine version embedded in the prebuilt: **Cocos Creator 3.8.8** (the
  browser console reports `Cocos Creator v3.8.8`; the engine package.json is
  version `3.8.8`, license MIT).
- Official download page: <https://www.cocos.com/en/creator-download>
- Installer used to build: `CocosCreator-v3.8.8-win-121518.zip`
  (<https://download.cocos.com/CocosCreator/v3.8.8/CocosCreator-v3.8.8-win-121518.zip>),
  1,027,270,586 bytes, SHA-256
  `E365030AA4F24B515F499CF093CD86FDF38A0F763B5FBCACB20E96253E0FCC0B`.
- The Cocos Creator editor is **not** redistributed. Only the built game
  (which embeds the MIT-licensed Cocos Engine) and the Cocos project files are
  in this repository. The editor's own terms apply to any editor install.
- Cocos Engine license text: `licenses/cocos-engine-3.8.8-LICENSE.md`.
  The default Cocos startup/splash screen is retained in the reference build.
- The Cocos Engine distribution also contains third-party components under
  their own licenses. All 34 upstream license texts distributed with the
  engine are included under `licenses/cocos-engine-third-party/` (including
  `LICENSE_spine.txt`, `SPINE_license.txt` and `LICENSE_DragonBones.txt`).
  The project's `settings/v2/packages/engine.json` disables the unused **Spine**
  and **DragonBones** modules, and the delivered prebuilt was rebuilt after
  that change; the build contains no `spine*` or `dragon-bones*` runtime files.
  If a rebuild re-enables them, retain the corresponding notices with the
  rebuild. The engine's own MIT text remains separate from those third-party
  terms.
- The Cocos project uses the official empty-2D project template/settings; the
  scene is a standard 2D Canvas/Camera scene serialized in Cocos's format, with
  our component, node/component IDs, values and game content.

## 5. License grant to the buyer

- **Code, tests, tools, task text, documentation:** MIT (`LICENSE`).
- **Original sprite pack, screenshots and generated visual output:** CC0 1.0
  (`LICENSE-ASSETS.md`, full legal code in `licenses/CC0-1.0-legalcode.txt`).
- These grants are perpetual, worldwide, royalty-free, and cover copying,
  modification, adaptation, redistribution, sublicensing and use for **AI model
  training, evaluation and rework**, subject to the MIT notice and the scope
  of the original assets. No additional permission from the delivering team is
  required for those uses.
- Third-party components (Cocos Engine and its bundled third-party notices,
  Spine/DragonBones texts, esbuild, playwright-core, Node, Chrome) remain under
  their own licenses; see `THIRD_PARTY_NOTICES.md`,
  `licenses/cocos-engine-third-party/` and `licenses/`.

## 6. What was not done and limits of the claims

- The package does not claim formal acceptance by the buyer, a human playtest,
  real-customer endorsement, or independent expert review.
- The automated reference results are reproducible on the stated Windows +
  Node 24.14.0 + Chrome 159 environment. Linux/macOS, other browsers, mobile
  layouts and native builds were not verified.
- `tests/unit` uses real Cocos-free simulation logic, and `tests/e2e` exercises
  the prebuilt reference through Chrome. The E2E checks the reference build,
  not an arbitrary candidate implementation.
- `REPLAY-01/02` and `BUILD-01` are reference-only (fixed hashes and the
  checked-in build). A candidate's implementation is not required to reproduce
  the reference's internal state hash; it must satisfy its own determinism and
  the TASK behavior contract.
- The `playtest/PLAYTEST_RECORD.md` is an engineering self-test of the
  delivering team (two deterministic simulation bot runs and one
  state-assisted UI run), not an independent Agent review. The provided
  `playtest/AGENT_PLAYTEST.md` is the protocol for an independent evaluator.

## 7. Verification artifacts

- `evidence/unit-tests.txt`, `evidence/e2e.txt`, `evidence/e2e.json`,
  `evidence/build.txt`, `evidence/environment.txt`,
  `evidence/screenshots/` — raw results from this delivery, with the versions
  and commands used.
- `docs/VERIFICATION.md` — summary and limitations.
- `docs/ACCEPTANCE_MATRIX.md` — buyer criteria / requirement-to-test map.
- `docs/DESIGN_CHANGELOG.md` — design revisions made during this order.
- `docs/AI_DEVELOPMENT_TRACE.md` — factual production chronology.
- `playtest/` — Agent playtest plan, 100-point rubric, record template and
  self-test record.
