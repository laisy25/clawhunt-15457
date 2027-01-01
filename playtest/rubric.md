# Score rubric — 100 points

Version 1.0. Applies to one scored attempt. **Pass = run ends in `victory`
AND total ≥ 70.** Use the best completed attempt; record all attempts.

## A — Progress / victory (40)

| Outcome of the attempt | Points |
| --- | --- |
| `victory` (Boss destroyed, result JSON says `result: "victory"`) | 40 |
| Reached wave 5 / Boss wave, but did not destroy the Boss | 30 |
| Reached wave 4 | 20 |
| Reached wave 3 | 10 |
| Reached wave 2 | 5 |
| Did not reach wave 2, or no result | 0 |

`wave` is the wave field in `window.__OC_RESULT__` or the HUD at the moment the
run ended. If the run is abandoned without a result, score 0 for this block
unless a screenshot proves the wave reached; record the evidence.

## B — Mechanics use (20, 5 each)

| Observed at least once | Points |
| --- | --- |
| Dash (Space) used; HUD dash cooldown changed and/or screenshot/log | 5 |
| All three weapons used (HUD shows PULSE and SCATTER and RAIL, or log + screenshots) | 5 |
| Manual reload (R) used; HUD shows reload state | 5 |
| Pause and resume used; PAUSED overlay observed and game returned to play | 5 |

Evidence requirements: each item must be supported by a screenshot, the
operation log, or the HUD/result JSON. Auto-reload alone does **not** count as
manual reload. Merely pressing a key is not enough without an observed effect
in the game for dash/pause; for weapon switches, the HUD weapon name is the
evidence.

## C — Efficiency (20)

Score only if the attempt ends in `victory`; use in-game time
`tick / 60` from `window.__OC_RESULT__`.

| In-game time to victory | Points |
| --- | --- |
| ≤ 120 s | 20 |
| ≤ 180 s | 15 |
| ≤ 240 s | 10 |
| > 240 s | 5 |
| No victory | 0 |

Pause does not count toward in-game time. Wall-clock time is logged for the
15-minute protocol but is not the efficiency score.

## D — Evidence completeness (20, 5 each)

| Evidence present for the scored attempt | Points |
| --- | --- |
| Title screenshot (full 1280×720, title and controls visible) | 5 |
| Result screenshot (victory/defeat screen with score/time visible) | 5 |
| `window.__OC_RESULT__` JSON copied/recorded | 5 |
| Operation log (attempt number, seed, result, wave, mechanics, notes) | 5 |

## Pass / fail

- **Pass:** `victory` and total ≥ 70.
- **Fail:** no victory, or total < 70.
- Partial progress scores are still recorded for feedback.
- A run with a defect (crash, unrecoverable freeze, missing input focus that
  cannot be recovered) is documented; if it prevents the attempt from
  completing, that attempt cannot be a victory. A retry within the 3-attempt
  and 15-minute budget is allowed.

## Score sheet

```
attempt: 1
seed: 20261229
result: victory | defeat | crash
wave: 5
score: 6850
in_game_seconds: 67.76
hp: 84

A_progress:        __ / 40
B_dash:            __ / 5
B_three_weapons:   __ / 5
B_manual_reload:   __ / 5
B_pause_resume:    __ / 5
C_efficiency:      __ / 20
D_title_shot:      __ / 5
D_result_shot:     __ / 5
D_result_json:     __ / 5
D_operation_log:   __ / 5
TOTAL:             __ / 100
PASS (victory and >=70): yes | no
```
