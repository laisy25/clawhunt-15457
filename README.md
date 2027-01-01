# OVERLOAD CORRIDOR · 过载回廊

Cocos Creator **3.8.8** 俯视角双摇杆射击游戏开发题（难度：困难），含：

- **原始需求**：`TASK.md`
- **起始工程**：`starter/`（Cocos 3.8.8，可构建；仅占位界面 + 调参表/类型/素材/接口骨架）
- **参考成品**：`reference/`（完整工程 + `reference/build/web-mobile` 预构建）
- **验收材料**：`tests/`（Node 确定性模拟 + Chrome 端到端）与 `playtest/`（Agent 试玩方案 + 100 分 rubric）
- **来源/授权**：`SOURCES.md`、`LICENSE`、`LICENSE-ASSETS.md`、`THIRD_PARTY_NOTICES.md`
- **过程/证据**：`docs/`、`evidence/`

> 题目是原创虚构场景，不指向真实客户、真实人员或真实数据。`reference/` 是答案样例；如果是在做题，请从 `starter/` 开始，不要直接复制 `reference/`。

## 快速开始

环境：Node.js ≥ 20.19（实测 24.14.0）、Chrome/Chromium（实测 159.0.8154.113）。Cocos Creator 3.8.8 只在重建时需要，不随包分发。

```bash
npm ci
npm run serve              # 静态服务器：http://127.0.0.1:8080/ （服务 reference/build/web-mobile）
npm test                   # Node 行为测试（25 项；reference 全过）
npm run test:e2e           # Chrome 端到端（19 项；使用本机 Chrome，自动起本地静态服务器）
npm run ui-bot             # 可选：状态辅助 UI 自测（读只读 getState + 真实键鼠；约 70s） 
npm run verify             # npm test + npm run test:e2e
npm run test:starter       # 把行为测试指向 starter/（reference-only 项自动跳过；未实现时预期失败）
npm --prefix starter run smoke
```

> **分层说明**：`npm run test:starter` 只验证纯模拟行为合同（Node，不含 Cocos 渲染）与 starter 结构；**不验证** `GameRoot` 的渲染、`?test=1` 接口或 `__OC_RESULT__`。UI/可用性由 `npm run test:e2e`（只针对 reference 构建）和 `playtest/AGENT_PLAYTEST.md` 的试玩协议覆盖。

- 预构建必须通过 HTTP 打开，不要直接双击 `index.html`（`file://` 下 Cocos 模块无法加载）。`npm run serve` 已经处理了 MIME、端口 8080 和 favicon。
- 浏览器端到端默认用系统 Chrome（`channel: 'chrome'`）；可用 `CHROME_PATH=<chrome/edge 路径>` 或 `PW_CHANNEL=msedge` 覆盖。Linux/macOS 未实测。
- 重建参考工程：用 Cocos Creator 3.8.8 打开 `reference/`，或命令行
  `CocosCreator.exe --project <repo>/reference --build "platform=web-mobile"`（Windows 下建议在交互式桌面会话中运行）。环境细节见 `ENVIRONMENT.md`。

## 操作

| 动作 | 按键 |
| --- | --- |
| 移动 | W A S D / 方向键 |
| 瞄准 / 射击 | 鼠标 / 按住左键 |
| 冲刺（180 px、12 tick 无敌、48 tick 冷却） | Space |
| 武器 | 1 PULSE · 2 SCATTER · 3 RAIL |
| 换弹 | R |
| 暂停 / 继续 | Esc 或 P |
| 开始 / 结算后重开 | 鼠标左键点击标题或 Enter；结算后 Enter |

点击一次画布即可让键盘事件落到游戏（浏览器必须先把焦点给 Canvas）。1280×720；固定 60 Hz 逻辑；默认 seed `20261229`，可用 `?seed=N` 覆盖；`?test=1` 打开验收接口。

## 已实测结果（2027-01-01，本机）

| 项目 | 结果 |
| --- | --- |
| Cocos Creator 3.8.8 命令行 web-mobile 构建（reference 与 starter） | 成功，退出码 36 |
| Node 模拟/行为测试 `npm test` | **25 / 25 通过** |
| 候选路径（参考 sim/渲染器放进 starter） | `test:starter` **22 通过 / 0 失败 / 3 跳过**（reference-only）；starter smoke 通过 |
| Chrome 端到端 `npm run test:e2e` | **19 / 19 通过**（1280×720，Chrome 159 headless） |
| 参考 bot 通关（默认 seed） | **victory**，4066 tick ≈ 67.8 s，HP 84，分数 6850，hash `677d1c5e` |
| 状态辅助 UI bot 完整通关（真实键鼠） | **victory**，4175 tick ≈ 69.6 s，HP 61，分数 6850，hash `f6221d98`；读取只读状态，非官方 normal-URL 协议 |
| 完整重放夹具 | `tests/fixtures/replay-win.json` 复现上述结果；Node 与 Chrome 哈希一致 |
| 空输入失败夹具 | 537 tick 失败，hash `8d0430d7`；`tests/fixtures/replay-idle-lose.json` |
| 参考实现素材 | 运行时使用 Cocos `Graphics` 程序化绘制；`assets/art` 提供原创 CC0 SVG/PNG 精灵包（本题参考未加载） |

详细原始输出、截图与环境见 `evidence/` 和 `docs/VERIFICATION.md`。E2E 截图含标题、暂停、游戏、Boss（阶段 2）、胜利、失败。

## 包结构

```
TASK.md                    原始需求（做题者/验收方共用）
ENVIRONMENT.md             已验证环境、命令、重建方式
SOURCES.md                 逐项来源、制作方式、许可证
LICENSE / LICENSE-ASSETS.md / THIRD_PARTY_NOTICES.md
starter/                   Cocos 3.8.8 起始工程（TODO 骨架 + 调参表 + 素材包）
reference/                 Cocos 3.8.8 参考成品 + build/web-mobile 预构建
tests/unit/                Node 行为测试（core.test.mjs + starter.test.mjs）
tests/e2e/                 Chrome 端到端（run.mjs）
tests/fixtures/            胜利/失败重放夹具
playtest/                  Agent 试玩方案、100 分 rubric、记录模板、自测记录
docs/                      ACCEPTANCE_MATRIX / VERIFICATION / DESIGN_CHANGELOG / AI_DEVELOPMENT_TRACE
evidence/                  原始测试/构建日志、E2E 结果与截图
tools/                     构建、静态服务器、资产生成、bot/seed-scan、manifest 脚本
```

## 验收与边界

- 五条客户验收标准的逐项落点见 `docs/ACCEPTANCE_MATRIX.md`；每项都指向文件、命令或 rubric 项与通过条件。
- 固定 60 Hz；要求同 seed + 同输入序列在实现内部可重放。`REPLAY-01/02` 的固定哈希、`BUILD-01` 的预构建检查是 **reference-only**；`npm run test:starter` 会跳过它们，不要求做题者复现参考哈希。
- Agent 试玩：`playtest/AGENT_PLAYTEST.md` + `playtest/rubric.md`。通关且总分 ≥70 为通过；试玩必须用真实键鼠输入，不能用 `runReplay`/修改状态获得成绩（只读 `getState()` 可用于取证）。
- 限制：桌面 Chrome/Chromium 1280×720；不包含移动端、Safari/Firefox、原生打包、音频、多人、联网排行榜、存档、手柄/触摸；Cocos Creator 编辑器不随包分发；未做跨平台实机验证。
- 许可：代码/测试/题面/文档 MIT；原创 SVG/PNG 精灵与生成图像 CC0 1.0；Cocos Engine 3.8.8 MIT，引擎自带第三方组件的上游许可文本在 `licenses/cocos-engine-third-party/`（当前 engine.json 关闭未使用的 Spine/DragonBones 模块；见 `THIRD_PARTY_NOTICES.md`）。授权覆盖 AI 模型训练、评测与改写。

来源链接（团队公开能力证据，不是本单游戏代码）：

- <https://github.com/laisy25/clawhunt-16536-null-horizon>（PlayCanvas 俯视角竞技场射击参考切片，竞标阶段交付）
- <https://github.com/laisy25/clawhunt-15091-neon-dojo>（Phaser 格斗完整题包）
- <https://github.com/laisy25/clawhunt-15165>（Phaser 弹幕射击完整题包）
