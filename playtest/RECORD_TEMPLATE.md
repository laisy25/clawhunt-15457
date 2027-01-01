# Agent playtest record template

Copy this file per run. Fill every field; do not delete a failed attempt.
Scoring rules are in [rubric.md](rubric.md); the protocol is in
[AGENT_PLAYTEST.md](AGENT_PLAYTEST.md).

```text
package: OVERLOAD CORRIDOR
build_id: <git commit / archive sha256>
playtest_kind: independent | self-test
playtest_mode: normal URL (no ?test=1)
agent: <name/tool/human, version>
environment: <OS, Chrome version, viewport 1280x720, Node version>
date: <ISO-8601>
seed: 20261229
attempt_limit: 3
time_budget: 10-15 minutes

attempts:
  - id: 1
    result: victory | defeat | crash | abandoned
    wave: <1-5>
    score: <number>
    in_game_seconds: <number>
    hp: <number>
    mechanics:
      dash: true | false
      pulse: true | false
      scatter: true | false
      rail: true | false
      manual_reload: true | false
      pause_resume: true | false
    evidence:
      title: attempts/attempt-1-title.png
      gameplay: attempts/attempt-1-gameplay.png
      boss: attempts/attempt-1-boss.png
      result: attempts/attempt-1-result.png
      result_json: attempts/attempt-1-result.json
    notes: <what happened; defects; unclear UI>

  - id: 2
    ...

  - id: 3
    ...

scored_attempt: <id of the best attempt, or none>
score_breakdown:
  A_progress: __ / 40
  B_dash: __ / 5
  B_three_weapons: __ / 5
  B_manual_reload: __ / 5
  B_pause_resume: __ / 5
  C_efficiency: __ / 20
  D_title_shot: __ / 5
  D_result_shot: __ / 5
  D_result_json: __ / 5
  D_operation_log: __ / 5
  total: __ / 100
pass_rule: victory and total >= 70
pass: yes | no

limitations:
  - <e.g. no Boss encountered, accessibility, browser focus issue>
  - <e.g. I did not use R, so B_manual_reload = 0>

attachments:
  - attempts/attempt-1-title.png
  - attempts/attempt-1-gameplay.png
  - attempts/attempt-1-result.png
  - attempts/attempt-1-result.json
```

## Quick checks before giving a score

1. The result is `victory` (not a mock/test replay) and the result JSON is from
   the normal build; `runReplay`/`?test=1` must not be used.
2. The title/result screenshots are the full 1280×720 frame.
3. Mechanics items have visual/log evidence, not just self-report.
4. The efficiency time is `result.tick / 60`, not wall-clock including pauses.
5. All attempts, including failures, are listed.
