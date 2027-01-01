# Design and revision record

This record covers the design decisions and actual revisions made while
producing the delivery on 2026-12-29 → 2027-01-01. It is written from the
implementation history and the recorded screenshots/tests; it does not invent
human playtest feedback.

## 1. Concept freeze

- Title: **OVERLOAD CORRIDOR / 过载回廊**.
- Genre: top-down twin-stick arena shooter, mouse aim, keyboard movement.
- Engine: Cocos Creator **3.8.8**, web-mobile, 1280×720, fixed **60 Hz**.
- Delivery slopes: 4 normal waves + 1 three-phase Boss; 3 weapons; 4 enemy
  types; deterministic replay; executable tests + Agent playtest rubric.
- Fiction: original deep-sea maintenance corridor; no real client or data.

The four enemy types were chosen for distinct readable pressures rather than
unbounded add spawning: chaser (GRUNT), ranged (SPITTER), commitment/charge
(CHARGER), and timed area denial (BOMBER). A splitter/add-spawn enemy was
considered and rejected to avoid an unpredictable snowball in a 60Hz
deterministic task.

## 2. Actual revisions (before → after)

Rows marked **prototype** compare against the 2026-12-29 prototype build. Rows
marked **design draft** compare the first written design concept against the
implemented final; they were not separate shipped builds.

| Area | Before | After | Reason | Verification |
| --- | --- | --- | --- | --- |
| Arena height (prototype) | Half-height **300** (1200×600), HUD overlaid the play field | Half-height **270** (1200×540), 90px top/bottom bands for HUD/controls | The 720p layout has only 60px above the old arena; two-line HUD and boss bar overlapped the play field in the visual capture | `config.ts` `ARENA`; E2E 1280×720 screenshots; `MOVE`/`DASH` tests re-run |
| Grid rendering (prototype) | 1px mixed stroke paths (`moveTo/lineTo` ×33 + one `stroke()`) looked effectively invisible in Cocos `Graphics` captures | Filled 1px rectangles, one per grid line | The stroke approach rendered too faintly for the neon-corridor look; visually verified | `01-title.png`, `03-gameplay.png`, `06-boss.png` |
| Player damage model (design draft) | Design draft: only dash i-frames | Final: dash i-frames plus **36-tick (0.60 s) post-hit invulnerability** | Prevents contact + bullet multi-hit melting within one frame and makes hits readable | `DASH-02`, `ENEMY-01`; config `PLAYER.hurtInvulnTicks` |
| Wave-clear economy (design draft) | Design draft: no heal/refill between waves | Final: **+15 HP** (cap 100), all magazines refilled, reload cleared, **150-tick** intermission | Four waves + Boss with no pickups would make attrition unwinnable; the heal is deliberately small | `WAVE-01`; bot run finishes at HP 84 / 76 |
| Dash specification (design draft) | Draft considered longer cooldown/fewer i-frames | Final: **180 px**, **9 ticks**, **12-tick i-frames**, **48-tick cooldown** | Gives a clear dodge window without trivializing Boss/charger timing | `DASH-01/02/03` |
| Weapon roster (design draft) | Two-weapon draft (pulse + scatter) | Three: PULSE, SCATTER, **RAIL** (40 dmg, pierce 3) | Makes weapon switching a real choice against groups/Boss and matches the bid's three-weapon claim | `WEAPON-01`, `RELOAD-*` |
| Enemy telegraphs (design draft) | Draft concept only used body colour | Final: visible SPITTER expanding ring (21 ticks), CHARGER aim line (30 ticks), BOMBER blast-radius ring + fuse pulse (33 ticks) | Chasing a tiny sprite without a warning was unreadable; telegraphs make damage fair while keeping difficulty | `ENEMY-02/03/04`; `GameRoot.ts` draw code |
| HUD (prototype) | Prototype showed debug text (position/shots) | HP + dash state/cooldown, wave + name, weapon + ammo + reload, score, time, Boss name/phase/HP bar, seed on result | The prompt requires a clear HUD and the game needs cooldown/ammo feedback; the two-line HUD is part of the player's information budget | `03-gameplay.png`, `04-victory.png`, `06-boss.png` |
| Boss readability (design draft) | Draft concept: phase counter only | Boss bar with 66%/33% marks, phase-coloured rings, rotating triangles, 30-tick phase flash and expanding flash ring | Three phases should be visible, not just a numeric state | `06-boss.png`, `BOSS-01` |
| Title/controls (prototype) | Prototype only showed "WASD/mouse" debug line | Title + subtitle + controls + start prompt; pause overlay; result screens with seed/time/score; Enter restart | Required by the task and needed for an Agent playtest to be self-explanatory | `01-title.png`, `02-paused.png`, `04-victory.png`, `05-defeat.png` |

## 3. What changed after the two scripted self-test runs

| Item | Before | After | Decision |
| --- | --- | --- | --- |
| Bot completion | No full-run evidence | Seed 20261229: victory, 4066 ticks (67.8 s), HP 84, score 6850, hash `677d1c5e`; seed 20261230: victory, 4047 ticks (67.5 s), HP 76, score 7000, hash `55825396` | No balance rollback. Both seeds completed, including Boss phase 2/3; keep the values. |
| Manual reload / pause | Not used by the bot | Still not used; covered by the Chrome E2E real inputs (`R`, Escape) | Kept as independent evidence; not claimed as an Agent playtest. |
| Visual verification | Build/E2E initially only checked logic | 6 screenshots (title, pause, gameplay, victory, defeat, Boss phase 2) reviewed; grid fix and HUD/arena changes above | The visual review drove the grid/HUD/arena revisions. |

The two runs are deterministic scripted-bot self-tests, not a human or
independent Agent playtest; see `playtest/PLAYTEST_RECORD.md` and
`docs/ACCEPTANCE_MATRIX.md` §6.

## 4. Tuning values kept at delivery

- Player: 100 HP; speed 240 px/s; dash 180 px / 9 ticks; i-frames 12 ticks;
  dash cooldown 48 ticks; post-hit invulnerability 36 ticks.
- Weapons: PULSE 10/7 ticks/12/66; SCATTER 5×6/33/6/81; RAIL 40/51/4/96, pierce 3.
- Enemies/Boss: see `TASK.md` §5 and `reference/assets/scripts/sim/config.ts`.
- Waves: 4 normal + Boss; intermission 150 ticks; clear heals 15 and refills.
- Seed default 20261229; test fixtures use 20261229 and 20261230.

All values are single-sourced in `config.ts`; the TASK, tests, bot and the
reference read the same table. No hidden tuning file is used.
