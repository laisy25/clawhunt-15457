# OVERLOAD CORRIDOR · 过载回廊
## 俯视角双摇杆射击 · Cocos Creator 3.8.8 · 困难

> **性质说明**：这是一道原创、虚构的游戏开发题；不指向任何真实客户、真实委托、真实人员、真实数据或真实生产系统。场景、敌人、Boss 与名称均为虚构创作。
>
> **任务**：在 `starter/` 的 Cocos Creator 3.8.8 起始工程上，从下列原始需求出发，做出一个**可玩、可构建、可验收**的 1280×720 桌面浏览器俯视角双摇杆射击游戏。验收方使用 `tests/` 的行为测试/参考回归和 `playtest/AGENT_PLAYTEST.md` 的试玩 rubric；`reference/` 是参考成品（答案样例），做题时请不要直接复制它。

- 起始工程：`starter/`（可构建；只提供占位场景、素材包、调参表和接口骨架）
- 参考成品：`reference/`（完整 Cocos 工程 + `reference/build/web-mobile` 预构建）
- 环境：Cocos Creator **3.8.8**、Node.js **20.19+**、桌面 Chrome/Chromium；1280×720；固定 **60 Hz** 逻辑
- 工程不含音频要求；运行时禁止网络请求；不依赖后端、账号、真实数据或第三方付费素材

## 1. 一句话目标

在失压的深海研究站「回廊」里，操控维护单元，躲开/迎击 4 波机械单位，最后击毁拥有三个攻击阶段的监督者 **OVERSEER**；整个过程必须可重放：相同 seed + 相同输入序列产生相同结果。

## 2. 工作区、文件与不可修改项

做题者工作区是 `starter/`（把它改造成你的成品）。以下内容已给出，**不要改数值或公开签名**：

- `starter/assets/scripts/sim/config.ts`：玩家、武器、敌人、Boss、波次与颜色的唯一调参表。
- `starter/assets/scripts/sim/types.ts`：`InputFrame`、`Replay`、`WorldSnapshot`、`PlayerSnapshot`、`EnemySnapshot`、`BulletSnapshot`、`ResultSummary` 等公开类型。
- `starter/assets/scripts/sim/rng.ts`、`hash.ts`：确定性 RNG（mulberry32）与哈希辅助。
- `starter/assets/scripts/sim/world.ts`：公开 `World` API 骨架（TODO）。
- `starter/assets/art/`：原创 CC0 精灵包（SVG + PNG，11 个主题共 22 个文件 + manifest），可用可不用；参考成品用 Cocos `Graphics` 程序化绘制。
- `starter/assets/scenes/Main.scene`：1280×720 Canvas + Camera + `GameRoot` 组件（占位标题界面）。

需要实现：

1. `assets/scripts/sim/world.ts`（以及你添加的私有模块）：固定 60 Hz 的纯模拟、快照、哈希、重放/调试接口。
2. `assets/scripts/GameRoot.ts` 与场景：输入、Cocos 渲染、HUD、标题/暂停/结算、`?test=1` 接口。
3. 任何你需要的内部辅助代码。你可以改变内部结构，但不要破坏 `config.ts` 的数值，不要删除 `types.ts` 的公开字段，不要改测试/ rubric 的入口。

验收方另行持有未修改的测试副本；`tests/` 中标记为 reference-only 的固定哈希/预构建检查不要求你的实现复现。**参考成品与 reference-only 测试是答案/验收样例，不是做题者可以拿来交差的代码。**

## 3. 操作、流程与界面

| 动作 | 输入 |
| --- | --- |
| 移动（八方向） | W A S D 或方向键；斜向归一化 |
| 瞄准 | 鼠标；输入为 Canvas 局部坐标 |
| 射击 | 按住鼠标左键（左键按下/抬起） |
| 冲刺 | Space（一次按键触发一次冲刺；有冷却） |
| 切武器 | 1 / 2 / 3（PULSE / SCATTER / RAIL） |
| 换弹 | R |
| 暂停 / 继续 | Esc 或 P |
| 开始 / 结算后重开 | 鼠标左键点击标题或 Enter；结算后 Enter |
| 退出（可选） | 不要求 |

- 标题界面显示游戏名、模式/难度、操作说明与“点击或 Enter 开始”；点击标题应开始且**不要**同时开火。
- 游玩时 HUD 至少显示：HP、冲刺状态/冷却、武器与弹药、波次、分数、时间；Boss 波显示 Boss 名称、阶段与 HP。暂停时模拟必须完全冻结（tick 不变）。
- 失败/胜利后显示结算（结果、到达波次/分数、seed、用时）并可按 Enter 重开；重开回到 tick 0、满血、满弹、第 1 波。
- 1280×720 自适应缩放；浏览器内使用系统默认字体即可（建议英文短词，避免引入第三方字体文件）。

## 4. 固定步长、确定性与输入帧

- 所有玩法逻辑在 **1/60 s** 的固定 tick 上运行；`World.tick` 在每个逻辑 tick 加 1。渲染帧率可以不同；渲染层用累加器把真实时间拆成固定 tick（不要用 `dt` 直接驱动玩家/敌人位移）。
- 同 seed、同 `InputFrame` 序列的两次运行必须产生相同的 `snapshot()`/`stateHash()`/结果。不要使用 `Date.now()`、`performance.now()`、`Math.random()`、外部 I/O 或浏览器状态。
- 随机性只能来自 `new Rng(seed)`；seed 由 `new World({ seed })`、`start(seed?)` 或 URL `?seed=N` 提供，默认 **20261229**。
- 每个 tick 传入一个 `InputFrame`：

```ts
interface InputFrame {
  moveX?: number; moveY?: number;      // -1..1；斜向归一化
  aimX?: number; aimY?: number;        // Canvas 局部坐标
  fire?: boolean;                       // 按住左键
  dash?: boolean;                       // 本 tick 的一次冲刺指令
  reload?: boolean;                     // 本 tick 的一次换弹指令
  weapon?: number;                      // 0/1/2；无命令则不提供
}
```

- `dash`/`reload`/`weapon` 是命令：正常渲染层只在按键按下沿提供一次；测试/重放按帧给。按住 `fire` 可以连续射击。
- Canvas 局部坐标：玩家出生点 `(0, -180)`；场地 `x ∈ [-600, 600]`、`y ∈ [-270, 270]`，屏幕中心为 `(0,0)`。鼠标坐标从 UI 坐标通过 `UITransform.convertToNodeSpaceAR` 转换。

## 5. 数值合同（与 `config.ts` 一致；禁止改动）

### 5.1 场地与玩家

| 项 | 数值 |
| --- | --- |
| 场地 | 宽 1200、高 540；x 限 ±600，y 限 ±270 |
| 玩家出生 | (0, -180)；半径 18；最大 HP 100 |
| 移动速度 | 240 px/s（4 px/tick）；斜向归一化 |
| 冲刺 | 180 px / 9 tick（0.15 s）；起步即获得至少 12 tick（0.20 s）无敌；冷却 48 tick（0.80 s） |
| 受击无敌 | 36 tick（0.60 s） |
| 受击与死亡 | 无敌时间外受到伤害；HP≤0 判负；判定优先于同 tick 的 Boss 击杀 |
| 颜色/绘制 | 参考成品用 `Graphics`；`starter/assets/art` 可选 |

- 冲刺方向：有移动输入时沿归一化移动方向，否则沿“瞄准点 − 玩家位置”；二者都没有时向上。冲刺期间不叠加普通移动。冲刺冷却期间不可再次冲刺。
- 玩家/敌人都被限制在场地边界内，保留各自半径；子弹飞出场地约 80 px 后被清除。
- 玩家无敌期间与敌方子弹重叠时**子弹被消耗**但不造成伤害（冲刺可以“吃掉”子弹）。

### 5.2 武器

| 武器 | 伤害/弹 | 射击间隔 | 弹匣 | 换弹 | 弹数 | 半角散布 | 速度 px/s | 子弹半径 | 子弹寿命 | 穿透 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PULSE | 10 | 7 tick | 12 | 66 tick | 1 | 0 | 900 | 4 | 72 tick | 0 |
| SCATTER | 5 | 33 tick | 6 | 81 tick | 6 | 0.34 rad | 820 | 3 | 57 tick | 0 |
| RAIL | 40 | 51 tick | 4 | 96 tick | 1 | 0 | 1400 | 4 | 51 tick | 3 |

- 三把武器各有独立弹匣；切换只改变当前武器，不重置其余弹匣。切武器会**取消当前换弹**；普通射击冷却保留。
- 按住开火且冷却为 0 时射击；射击后间隔从 `config.ts` 读取。每发子弹在 `玩家位置 + 方向 × (玩家半径 + 4)` 生成。
- 弹匣打空自动开始换弹；按 R 在未满且不在换弹时开始手动换弹。换弹计时在 tick 开始时递减，到 0 的 tick 补满弹匣；该 tick 如果仍按住开火且冷却为 0 可以立即开火。
- 霰弹每发独立判定；RAIL 每颗子弹最多命中 3 个不同敌人（`pierce` 从 3 递减到 0），不重复命中同一敌人。
- 波次清空时：所有武器补满、取消换弹、回复 15 HP（不超过 100）。

### 5.3 敌人

| 类型 | HP | 速度 px/s | 半径 | 接触伤害 | 分数 | 行为要点 |
| --- | --- | --- | --- | --- | --- | --- |
| GRUNT | 30 | 95 | 16 | 12 | 100 | 追踪玩家 |
| SPITTER | 26 | 75 | 16 | 8 | 150 | 保持 200–290 px；侧向移动；每 96 tick 发射一次 8 伤害子弹 |
| CHARGER | 48 | 80 | 18 | 18 | 200 | 距离 ≤300 时前摇 30 tick，然后 420 px/s 冲锋 27 tick，冷却 120 tick |
| BOMBER | 20 | 115 | 15 | 0 | 150 | 距离 ≤80 时点燃引信 33 tick，爆炸半径 95、伤害 22；被玩家击杀给分，自爆不给分 |
| OVERSEER（Boss） | 900 | 50 | 42 | 20 | 2000 | 见 5.4；默认出生 (0, 180) |

- SPITTER：初始开火计时为 `60 + (id % 3) × 20` tick；开火前 21 tick 停止移动并出现可见前摇。子弹速度 320、伤害 8、半径 6、寿命 240 tick，瞄准玩家当前位置。
- CHARGER：`approach → telegraph(30) → charge(27) → recover(120)`；冲锋方向在进入前摇时锁定；恢复后回到接近状态。测试需要能从快照读到 `chargeState`、`chargeTimer`、`chargeCd`。
- BOMBER：不足 80 px 时 `fusing=true`、`fuseTicks=33`；倒计时到 0 时若玩家在 95 px 内造成 22 伤害并消失；自爆不计分。被击杀时若尚未自爆，玩家得 150 分。
- 所有敌人的接触伤害在移动后、子弹碰撞后统一结算；玩家受击无敌限制连续接触伤害。爆炸/子弹也受玩家无敌约束。
- 敌人之间不互相阻挡；同一 tick 可被同一颗穿透弹命中多次（不同敌人），但每颗子弹对同一敌人只结算一次。
- 参考实现的敌人视觉：GRUNT 菱形、SPITTER 六边形、CHARGER 三角形、BOMBER 圆形、BOSS 多层环。可以自行设计视觉，但必须能区分类型并看到前摇/受击反馈。

### 5.4 OVERSEER 三阶段

- 每 tick 在 Boss 更新开始时根据当前 HP 重新计算阶段：`hp/maxHp <= 0.66 → 2`；`<= 0.33 → 3`；否则 1。因此在本 tick 后段才被子弹打跨阈值的伤害会在**下一 tick** 生效。阶段变化时重置瞄准/环形弹幕计时为 30/45 tick，并显示 30 tick 的阶段闪烁。
- Boss 初始 `aimTimer=60`、`radialTimer=120`；子弹伤害 8、半径 6、寿命 300 tick。
- 各阶段参数（tick/数量/速度/散布）：

| 阶段 | 瞄准间隔 | 环形间隔 | 瞄准弹数 | 瞄准步进角 | 瞄准速度 | 环形弹数 | 环形速度 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 96 | 228 | 3 | 0.22 rad | 240 | 12 | 210 |
| 2 | 78 | 174 | 5 | 0.28 rad | 260 | 16 | 230 |
| 3 | 60 | 132 | 5 | 0.36 rad | 280 | 20 | 250 |

- 瞄准扇形以当前玩家方向为中心；第 i 发偏移 `(i - (n-1)/2) × 步进角`。环形弹幕角度基准 `tick × 0.13 + phase × 0.31`，均匀分布。
- 移动：与玩家距离 >210 时以 50 px/s 靠近；否则以 40 px/s 侧向绕行（方向由 `id` 奇偶决定）；仍在场地内夹取。
- 击杀 Boss 后在该 tick 的清算阶段判定胜利；若同 tick 玩家 HP≤0，则判负（失败优先）。

### 5.5 波次、节奏与分数

- 共 5 波 = **4 个普通波 + 1 个 Boss 波**；每波按事件 tick（相对本波开始）生成，事件如下（`grunt`、`spitter`、`charger`、`bomber`、`boss`）：

| 波 | 名称 | 生成事件（tick, 类型） |
| --- | --- | --- |
| 1 | PROBE | 0/24/48/72/96 grunt |
| 2 | CROSSFIRE | 0/21/42/63 grunt；84/105/126 spitter |
| 3 | BREAKER | 0/18/36/54 grunt；72/102/132 charger；162/186 spitter |
| 4 | DEMOLITION | 0/18/36/54/72 grunt；90/120/150 charger；168/192/216 spitter；228/252 bomber |
| 5 | OVERSEER | 0 boss；540/561 grunt；1080/1104 spitter；1620/1641 grunt；2160 spitter；2520/2541/2562 grunt |

- 每个波次开始 `waveElapsedTicks=0`；每个 tick 先加 1，再生成 `atTick <= waveElapsedTicks` 的未生成事件。槽位 0 的事件在波次开始的第一个 tick 生成。
- 普通波全部事件生成完毕且场上敌人清空 → 同一 tick 进入 150 tick 的休整：`hp = min(100, hp + 15)`，全部弹匣补满、换弹清零；休整结束才开始下一波（下一波的首个事件在再下一个 tick 生成）。
- 第 5 波在 Boss 死亡时立即胜利（不必清完小怪）。第 4 波结束后进入第 5 波。
- 生成位置：Boss 固定 `(0,180)`；其他敌人在场地边缘四边随机，尽量距玩家 ≥240 px（参考实现用 RNG 采样 12 次并取最远）；不需要展开为做题者硬性位置。
- 分数：GRUNT 100、SPITTER 150、CHARGER 200、BOMBER 150、OVERSEER 2000；自爆的 BOMBER 不计分。无连击/额外奖励要求。
- 统计：`kills`、`shotsFired`、`damageDealt`、`damageTaken`、`dashes`；分数与统计进入快照/哈希。

## 6. 每个 tick 的推荐结算顺序

为了让“已知答案”测试有可复现的帧级行为，参考实现按以下顺序；你的实现应保持等价的时序：

1. 若 `phase !== 'playing'`，直接返回；否则 `tick += 1`。
2. 波次：处理休整倒计时/开始下一波；否则 `waveElapsedTicks += 1`，生成到期事件。
3. 玩家：递减 `fireCd`、`dashCd`、`invuln`、换弹计时（到 0 时补弹）；更新瞄准；切武器；处理换弹指令；冲刺；普通移动/夹取边界；开火。
4. 敌人：逐个更新受击闪烁；Boss 阶段检查/攻击计时/移动；SPITTER 移动/前摇/开火；CHARGER 状态机；BOMBER 引信/爆炸；GRUNT 追踪；夹取边界。
5. 所有子弹移动、寿命递减、离场清除。
6. 玩家子弹 × 敌人（穿透/重复命中保护）。
7. 敌方子弹 × 玩家（无敌也消耗子弹）。
8. 敌人接触伤害（BOMBER 接触为 0；使用 `contactDamage`）。
9. 移除死亡敌人，结算得分/Boss 击杀；BOMBER 自爆不计分。
10. 终局/波次清空：玩家 HP≤0 → `defeat`；否则 Boss 被击杀 → `victory`；否则普通波清空 → 休整；最后过滤已死亡的子弹。

同类操作的顺序（敌人数组顺序、子弹数组顺序）会影响帧级结果；参考实现按生成顺序遍历。做题者可以不同，但必须自洽、确定、可重放。

## 7. 公开 API（必须实现）

`starter/assets/scripts/sim/world.ts` 导出 `World`，`sim/index.ts` 转出。`WorldOptions`、`InputFrame`、`WorldSnapshot` 等以 `types.ts` 为准。

```ts
class World {
  constructor(options?: { seed?: number; startPlaying?: boolean; spawnEnabled?: boolean; wavesEnabled?: boolean });
  public seed: number;
  public phase: 'title' | 'playing' | 'paused' | 'victory' | 'defeat';
  public tick: number;
  public wave: number;
  public waveState: string;          // idle / spawning / clearing / intermission / boss / sandbox
  public waveElapsedTicks: number;
  public spawnIndex: number;
  public intermissionTicks: number;
  public score: number;
  public rng: Rng;
  public player: any;                // 至少含 snapshot.player 的字段
  public enemies: any[];
  public bullets: any[];
  public stats: { kills; shotsFired; damageDealt; damageTaken; dashes };
  start(seed?: number): WorldSnapshot;
  restart(seed?: number): WorldSnapshot;
  menu(): WorldSnapshot;
  pause(): WorldSnapshot;
  resume(): WorldSnapshot;
  togglePause(): WorldSnapshot;
  tickOnce(input?: InputFrame): void;      // 精确推进一个 1/60s tick
  snapshot(): WorldSnapshot;
  stateHash(): string;
  result(): ResultSummary | null;
  boss(): any;                              // 当前 Boss 敌人或 null
  // 验收用调试/夹具入口
  setSpawnEnabled(enabled: boolean): void;
  setWavesEnabled(enabled: boolean): void;
  clearEnemies(): void;
  spawnEnemy(type: string, x?: number, y?: number): any;
  setPlayer(patch: { x?; y?; hp?; aimX?; aimY?; weapon? }): void;
  setBossHp(hp: number): void;
  injectEnemyBullet(x: number, y: number, damage?: number): void;
}
```

- `start()` 重置到第 1 波并进入 `playing`；带 seed 时切换 seed。`restart()` 回到 tick 0、满血/满弹、同一 seed 重新开始。`menu()` 回到标题。`pause()/resume()` 只在 `playing/paused` 之间切换；暂停时 `tickOnce` 不推进任何状态。
- `tickOnce` 在 `playing` 之外是 no-op；`snapshot()` 必须返回 `WorldSnapshot`（含 `time = tick / 60` 的展示值、玩家/敌人/子弹/统计/波次/分数/`rngState` 等；具体字段见 `types.ts`）。
- `stateHash()` 必须是包含所有影响未来状态的字段的确定性哈希；建议使用 `hashState(snapshot())`。Debug 方法不应凭空改动无关状态；`setBossHp` 只改 HP，阶段在下一 tick 按 5.4 生效。
- `spawnEnemy(type,x?,y?)`：type 为 `grunt/spitter/charger/bomber/boss`；缺 x/y 时使用正常生成位置（Boss 为 `(0,180)`）。用于夹具，必须保持确定性。
- `clearEnemies()` 清空敌人并清除死亡待结算标记（参考实现同时清 `bossKilled`）；`setSpawnEnabled`/`setWavesEnabled` 用于沙盒测试。
- `injectEnemyBullet(x,y,damage?)` 放置一枚静止敌方子弹（默认 10 伤害），用于 `DASH-02` 等 i-frame 夹具。
- **测试只读公开契约**：验收行为测试通过 `snapshot()`、`stateHash()`、`result()` 读取状态，只通过上面的公开调试入口注入夹具；它们不直接写 `player/enemies/bullets` 数组，也不依赖这些对象除 `WorldSnapshot` 之外的内字段。`player/enemies/bullets` 仍可作为实现字段公开，但你可以把内部存储封装在 getter/私有数组之后，只要 `snapshot()` 与调试入口成立。
- **注意分层**：`npm run test:starter` 只验证纯模拟行为合同，不验证 `GameRoot` 的渲染、`?test=1` 或 `__OC_RESULT__`；UI 与可用性由参考 E2E（只验证 reference 构建）和 `playtest/AGENT_PLAYTEST.md` 的试玩协议覆盖。

## 8. `?test=1` 与重放接口（必须实现）

- `?test=1` 时暴露 `window.__OC_TEST__`；正常 URL 不暴露。方法：
  - `getState()`：等同 `world.snapshot()`
  - `getHash()`：等同 `world.stateHash()`
  - `getResult()`：`null` 或 `world.result()`
  - `runReplay(replay, stopTick?)`：用 `replay.seed` 重置并开始，逐帧 `tickOnce(replay.inputs[i])`；若 `stopTick` 给定，到 tick 达到 `stopTick` 或提前结束就停；返回 `{ state, hash, result }`，并在结束时渲染当前状态。
- `Replay` 形如 `{ seed: number, inputs: InputFrame[] }`（`inputs` 可以为空数组）。`tests/fixtures/replay-win.json` 与 `replay-idle-lose.json` 是 reference 的固定夹具。
- 当 `phase` 变为 `victory`/`defeat` 时设置 `window.__OC_RESULT__ = { result, seed, tick, wave, score, hp, hash }`；新开局时清除。正常游玩和 `?test=1` 都必须维护它。
- `?seed=N` 可覆盖默认 seed（默认 20261229）。
- 测试用的 `runReplay` 不应依赖渲染时钟；逐帧结果必须与 Node 中同一 `sim` 的逐帧结果一致（同一 seed、同一输入）。

## 9. 验收材料与评分

验收方会运行：

1. `npm ci`
2. `npm test`（Node 行为测试；reference 全过；`test:starter` 会跳过 reference-only 项）
3. `npm run test:e2e`（Chrome，打开 `reference/build/web-mobile`；本包参考结果全过）
4. 按 `playtest/AGENT_PLAYTEST.md` 进行 Agent/人工试玩

关键测试 ID（与 `tests/unit/core.test.mjs` 对应）：

| ID | 验收点 |
| --- | --- |
| MOVE-01/02/03 | 60 tick 位移 240 px；斜向归一化；边界夹取 |
| DASH-01/02/03 | 180 px/9 tick；无敌 12 tick；冷却 48 tick；无敌吃子弹 |
| FIRE-01 | PULSE 每 7 tick 一发，12 发弹匣 |
| WEAPON-01 | 1/2/3 切枪；SCATTER 6 弹丸；RAIL 穿透 3 |
| RELOAD-01/02 | 自动/手动换弹的精确完成 tick |
| ENEMY-01..04 | GRUNT 接触、SPITTER 前摇+子弹、CHARGER 状态机、BOMBER 33 tick 爆炸 |
| WAVE-01 | 第 1 波清空 → 补 15 HP/补弹/150 tick 休整 → 第 2 波 |
| BOSS-01/02 | 66%/33% 阶段切换、击杀胜利 |
| DEFEAT-01 | HP 0 失败、暂停冻结、恢复继续 |
| RESTART-01 | 重开回到第 1 波、满血满弹、tick 0 |
| DETERMINISM-01 | 同 seed+输入同哈希，不同 seed 不同 |
| REPLAY-01/02 | reference-only：完整通关/空输入失败夹具的结果与固定哈希 |
| BUILD-01 | reference-only：预构建 web-mobile 与 Cocos Engine 存在 |
| STARTER-01/02 | 起始工程结构/场景绑定/素材清单；starter 的 `World`/组件公开接口保持不变（实现后仍应通过） |

- `tests/unit/core.test.mjs` 中 `REPLAY-01`、`REPLAY-02`、`BUILD-01` 在执行 `npm run test:starter` 时会跳过；其他行为测试仍会运行。reference 的 25 项测试全部通过。
- E2E 以 1280×720 Chrome 实测：标题、真实键鼠开始/移动/射击/换弹/暂停/切枪/冲刺、胜利夹具、失败夹具、重开、Boss 阶段和 console 错误检查。
- **Agent 试玩**：`playtest/AGENT_PLAYTEST.md` 给出 10–15 分钟、最多 3 次尝试（首次 + 2 次重开）、100 分 rubric；通关且总分 ≥70 为通过。试玩使用正常 URL（不加 `?test=1`）；`window.__OC_RESULT__` 可用于取证。必须使用真实键盘/鼠标输入，不得修改状态/伪造输入，也不得用 `runReplay` 或自动化重放代替实际试玩。
- 参考实现的实测结果、截图、日志在 `evidence/`；`docs/VERIFICATION.md` 给出真实执行版本与未验证限制。

## 10. 构建与限制

- 预构建：`reference/build/web-mobile`。用 `npm run serve`（根目录脚本，静态服务器）或任意静态服务器打开；不要用 `file://`。
- 重建：用 Cocos Creator 3.8.8 打开 `reference/` 或 `starter/`，或使用命令行：
  `CocosCreator.exe --project <project> --build "platform=web-mobile"`
- Node 需要 ≥20.19；本包在 Node 24.14.0 上实测。Chrome/Chromium 1280×720 桌面；未在移动端、Safari/Firefox、Linux/macOS、原生打包上实测。
- Cocos Creator 编辑器不随包分发；本包只分发 Cocos Engine（MIT）的构建产物。重建需要安装编辑器（官方下载），保留其默认启动画面与第三方许可。
- 不做：多人、联网排行榜、存档、原生/移动打包、音频、字幕/本地化、手柄、触摸、付费素材。

## 11. 权利与来源

- 代码、测试、题面、文档：MIT（见 `LICENSE`）。
- `starter/assets/art` 与 `reference/assets/art` 的原创 SVG/PNG：CC0 1.0（见 `LICENSE-ASSETS.md`，由 `tools/gen-assets.py` 生成）。
- Cocos Creator Engine 3.8.8：MIT；其版权与许可声明见 `THIRD_PARTY_NOTICES.md`。引擎自带的第三方组件（如 Spine、DragonBones 等）按其各自许可；全部上游许可文本在 `licenses/cocos-engine-third-party/`。本项目 `engine.json` 已关闭未使用的 Spine/DragonBones 模块，预构建中不包含其运行时；如重建时重新启用，请保留对应许可文本。Cocos Creator 编辑器不随包分发。
- 运行时不加载外部图片/字体/音频；不使用真实数据、个人隐私、凭证或无权交付的第三方内容。任务场景为原创虚构。
- 授权覆盖 AI 模型训练、评测与改写；详细来源见 `SOURCES.md`。参考成品使用 Cocos `Graphics` 程序化绘制，`starter/assets/art` 的精灵包为可选起始素材。

## 12. 交付清单（做题者的最小完成标准）

1. `starter/` 能在 Cocos Creator 3.8.8 打开、构建为 web-mobile；1280×720 的成品可在 Chrome 中游玩。
2. `World` API 与第 7 节的接口成立；固定 60 Hz、seed、确定性/重放成立；`?test=1` 与 `__OC_RESULT__` 成立。
3. 画面/HUD/标题/暂停/结算/重开/操作与第 3 节一致；4 个普通波 + 三阶段 Boss 可通关。
4. 行为测试（`npm run test:starter` 中非 reference-only 项）通过；starter 冒烟测试通过。注意 `test:starter` 只验证模拟层；UI、`?test=1`、`__OC_RESULT__` 需另行按第 8/9 节验证。
5. 不修改配置数值；新增素材/代码需原创或附许可证与来源；不加入网络依赖。

> 参考成品与本任务包由 AI 辅助制作，制作过程、设计改版、来源与验证结果分别见 `docs/`、`SOURCES.md` 与 `evidence/`。这是本机技术能力与成果记录，不代表任何真实客户的验收或背书。
