# Agent playtest plan — OVERLOAD CORRIDOR

Version 1.0 · applies to `reference/build/web-mobile` or a candidate web build
produced from the starter. This protocol measures **usability and playability**;
the Node tests measure deterministic mechanics. Both are complementary.

This is a plan for an independent evaluator (AI Agent or human acting as one).
The delivering team's own run is in `PLAYTEST_RECORD.md`; it is a self-test and
is not an independent Agent review.

## 1. Environment and build

- Desktop Chrome/Chromium, viewport **1280×720**, 1× zoom, fresh browser
  profile; use the normal URL of the build under test (do **not** add
  `?test=1`).
- Serve the build over HTTP. In this repository:

  ```bash
  npm ci
  npm run serve          # http://127.0.0.1:8080/
  ```

- The game has no network, account, login or install step. Record the build
  identifier (Git commit or archive SHA-256), Node version and browser version.
- Use the default seed unless a reason is recorded. The default is
  **20261229**. A different seed can be selected with `?seed=N` on the normal
  URL; record it and use the same seed for all attempts where possible.
- `reference/build/web-mobile` is the reference build; a candidate may replace
  it. Do not modify files or state during the scored run.

## 2. Controls and goal

| Action | Input |
| --- | --- |
| Move | W A S D or arrow keys |
| Aim | Mouse |
| Fire | Hold left mouse button |
| Dash | Space (one press = one dash; 48 tick cooldown) |
| Weapons | 1 PULSE · 2 SCATTER · 3 RAIL |
| Reload | R |
| Pause / resume | Esc or P |
| Start / restart | Click the title or Enter; Enter restarts after a result |

- Click once inside the Canvas to give the browser keyboard focus; then use the
  controls. The title also starts on a left click or Enter.
- **Goal:** from the title screen, clear four waves and destroy the
  three-phase **OVERSEER** boss. A run ends in `victory` or `defeat`.
- The game is deliberately difficult in content (four enemy behaviours,
  resource pressure, three boss phases), but it is designed to be winnable;
  the reference winning replay is ~68 s with a scripted perfect-aim bot.

## 3. Attempts, time and isolation

- **Time budget:** 10–15 minutes for reading these instructions, up to three
  attempts, and recording evidence. Stop after 15 minutes; use the best
  completed attempt.
- **Attempts:** at most **3** (initial attempt + two restarts). Each attempt
  must start from a fresh title/restart state. Reloading the page or pressing
  Enter after a result is allowed. Do not start a new attempt from a paused or
  mid-run state.
- **No state manipulation:** only real keyboard and mouse events may drive the
  game. Do not use DevTools to edit memory/state, inject inputs, call
  `runReplay`, call a test hook, or play a recording. Do not modify code,
  assets, seeds or the build during the scored run.
- **Observation:** the normal build exposes `window.__OC_RESULT__` at victory/
  defeat. You may read it for evidence. Do not open `?test=1` during the scored
  run.
- Record every attempt, including failures and crashes. A defect should be
  noted with the build/attempt where it occurred.

## 4. What to capture per attempt

1. **Title screenshot** (full 1280×720): title, difficulty/mode, controls.
2. **Gameplay screenshot** with the HUD: HP, dash state, weapon/ammo, wave,
   score, time. A Boss-wave screenshot is strongly recommended.
3. **Result screenshot**: `CORRIDOR CLEARED` or `SIGNAL LOST`, with score/time/
   wave.
4. **`window.__OC_RESULT__` JSON** after the result (copy from DevTools
   console; it contains `result`, `seed`, `tick`, `wave`, `score`, `hp`, `hash`).
5. **Operation log**: attempt number, seed, result, wave reached, score,
   in-game time, HP, which mechanics were used (dash / each weapon / manual
   reload / pause), and notes (stuck, crash, unclear UI, input focus, etc.).
6. Optional: a short screen recording or additional Boss-phase screenshots.

Use filenames such as `attempt-1-title.png`, `attempt-1-gameplay.png`,
`attempt-1-result.png`, `attempt-1-result.json`. Store the log with the run.

## 5. Scoring (100 points)

The exact table is in [rubric.md](rubric.md). Summary:

| Block | Points | What is measured |
| --- | --- | --- |
| A — Progress / victory | 40 | Victory 40; Boss wave reached but not won 30; wave 4 20; wave 3 10; wave 2 5; otherwise 0 |
| B — Mechanics | 20 | Dash used 5; all three weapons used 5; manual reload (R) used 5; pause + resume used 5 |
| C — Efficiency | 20 | Victory in ≤120 s 20; ≤180 s 15; ≤240 s 10; slower 5; no victory 0 (in-game time from result.tick/60) |
| D — Evidence | 20 | Title screenshot 5; result screenshot 5; result JSON 5; operation log 5 |

- **Pass line:** a run is a pass only if it ends in **victory** **and** scores
  **≥70 / 100**. Partial progress is still scored (for feedback), but it cannot
  pass without victory.
- Use the best attempt's score; record all attempts, not just the best.
- A crash or unrecoverable input loss is recorded as a defect and does not
  score for the affected attempt; retry within the attempt limit if time
  remains.
- "Mechanics used" must be visible in the HUD/screenshots or the operation log.
  A self-report without any visual/log evidence does not score that item.
- The time score uses in-game time from the result JSON (`tick / 60`), so pause
  does not artificially improve efficiency.

## 6. Evidence template

Copy [RECORD_TEMPLATE.md](RECORD_TEMPLATE.md) and fill it in. A completed
record should include the build/commit, environment, attempts, result JSON,
screenshots and the score breakdown.

## 7. Interpretation

- `victory` + ≥70 is the delivered pass condition. If the buyer wants a
  different gate (for example, victory only), apply and record that alternate
  rule; the same rubric and build can be used.
- The `difficulty: 困难` label in the task describes the development/content
  difficulty; the playtest is intended to be challenging, but a run that
  reaches later waves and records the reasons for failure is useful feedback.
- An independent re-evaluation should use a clean profile and a fresh copy of
  the build; do not reuse the delivering team's session or its recorded
  screenshots as evidence for a new run.
