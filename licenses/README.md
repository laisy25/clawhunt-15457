# License index

This directory contains the third-party notices and licenses for components
that are used by, bundled with, or distributed alongside this task package.

| Path | Component | Notes |
| --- | --- | --- |
| `../LICENSE` | Original code, tests, task text and documentation | MIT (this order) |
| `../LICENSE-ASSETS.md` | Original SVG/PNG sprite pack, screenshots and generated visual output | CC0 1.0 |
| `cocos-engine-3.8.8-LICENSE.md` | Cocos Engine 3.8.8 | MIT |
| `cocos-engine-third-party/` | Upstream third-party components shipped with the Cocos Engine distribution | Each file is the upstream notice; includes `LICENSE_spine.txt`, `SPINE_license.txt`, `LICENSE_DragonBones.txt`, and other engine third-party texts |
| `esbuild-0.28.2-LICENSE.md` | esbuild 0.28.2 | MIT; dev/test only, not shipped in the game |
| `playwright-core-1.66.1-LICENSE.txt` | playwright-core 1.66.1 | Apache-2.0; dev/test only, not shipped in the game |
| `CC0-1.0-legalcode.txt` | CC0 1.0 Universal legal code | Applies to original assets under `../LICENSE-ASSETS.md` |

## Engine module note

The `reference` and `starter` Cocos projects disable the unused **Spine** and
**DragonBones** engine modules in
`settings/v2/packages/engine.json`; the delivered
`reference/build/web-mobile` was rebuilt after that change and contains no
Spine/DragonBones runtime files. The upstream license texts are still included
under `cocos-engine-third-party/` for completeness and for any rebuild that
re-enables those modules. If you re-enable them, keep the corresponding notices
with the build.

The Cocos Creator editor is **not** included in this package; its own terms
apply to any editor installation. The Node.js and Chrome/Chromium test tools
are not included either; their licenses apply to the host installations.
