# Loop rules: where each version lives

The Track 2 loop changed twice during the Fable 5 run. The rules were written
where they were decided, so they sit in three files. This page is an index:
it points to the text of record and does not restate or change it. If this
page and a linked section ever disagree, the linked section wins.

| Version | In force | Text of record | What changed |
|---|---|---|---|
| v1 | builds of rounds 0-10 | [FABLE5_ULTRA.md, "The rate-polish loop"](FABLE5_ULTRA.md#the-rate-polish-loop-one-round) and ["Exit and survival rules"](FABLE5_ULTRA.md#exit-and-survival-rules) | Six steps per round (evidence, rate, plan, build, verify, checkpoint); full five-seat panel every round; exit at MPS >= 93 or three straight rounds under +1.0. |
| v2 | the rating of the round-10 build, and round 11 | [FABLE5_ULTRA.md, "Loop v2"](FABLE5_ULTRA.md#loop-v2-staged-2026-06-10-during-the-token-pause-active-from-round-11), including the rules locked 2026-06-11 at the end of that section | Campaign layer (CAMPAIGN.md); incremental rating (delta judge plus regression hunter, full panel every third round); projection exit; scheduled human checkpoints that outrank agent findings; soft cost ceiling. |
| v3 | adopted 2026-06-12; the retrofit round ran, no v3 rated round yet | [CAMPAIGN.md, "Protocol v3 adoption"](CAMPAIGN.md#protocol-v3-adoption-locked-2026-06-12-owner-rapid-fire) | Deterministic suite gating every builder (`game/tests/`), three-stage rating cascade, probe replay via `game/tests/PROBE_MAP.json`, planner-set lane counts. The research behind it is `runs/loop-efficiency-research.json`. |

Rules that hold across all three versions:

- The benchmark spec is frozen: [PROTOCOL.md, "Versioning"](PROTOCOL.md#versioning).
  Editing PROMPT.md, RUBRIC.md, SCORECARD.md or PROTOCOL.md starts a new
  results era. Their checksums are in `SHA256SUMS`, which CI verifies.
- Exit discipline and the cost ceiling as currently applied:
  [CAMPAIGN.md, "Exit discipline"](CAMPAIGN.md#exit-discipline).
- What each version taught, in the order it was learned:
  [PROMPT_LEARNINGS.md](PROMPT_LEARNINGS.md), with the v3 lessons under
  ["Protocol v3 learnings"](PROMPT_LEARNINGS.md#protocol-v3-learnings-research-adjudicated-2026-06-12).

Two things a reader might expect and will not find: a "Loop v3" section in
FABLE5_ULTRA.md (TRAJECTORY.md's last row refers to one, but v3 was recorded
only in CAMPAIGN.md), and a `rubrics/` folder (adopted in v3 as a plan; no
v3 round has run, so none exists yet).
