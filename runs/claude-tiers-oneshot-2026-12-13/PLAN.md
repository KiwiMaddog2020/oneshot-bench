# Plan: December 2026 model refresh

Written 2026-12-13, before any model call in this round.

## What the repo holds, and what is stale

| Run | Models | When | Status |
|-----|--------|------|--------|
| Track 1, classic one-shot (official) | none | n/a | RESULTS.md has no rows. The official run needs a human pasting PROMPT.md into a clean claude.ai chat, then ten minutes of human play. |
| Track 1 seed (unofficial) | Fable 5 | 2026-06-10 | One workflow-agent response (`runs/fable-5-ultra-2026-06-10/round-0-seed.html`, 36.9k chars), boot gate PASS, panel MPS 30. Six months old, one model, n = 1. |
| Track 2, ultra marathon | Fable 5 | 2026-06-10 to 06-12 | Eleven rounds, MPS 30 to 45.4, paused mid v3 retrofit. |
| Loop-efficiency research | n/a | 2026-06 | Literature notes, no model runs. |

Everything model-dependent ran on one June 2026 model. The current tiers (haiku,
sonnet, opus, fable = claude-haiku-5-5, claude-sonnet-5-5, claude-opus-5-5,
claude-fable-5-2) have never been run on this benchmark.

## Candidates, ranked by research value per call

1. **Track 1 one-shot on all four tiers (chosen).** One call yields one complete
   benchmark artifact. It is the benchmark's own unit of measurement, it gives the
   first cross-tier floor the write-up says to watch ("track the one-shot floor"),
   and the June Fable 5 seed is a ready "then" row. The boot gate and the output
   contract can be checked by script, with no model judge. Cost: one call per
   attempt.
2. **Track 2 ultra loop on a current tier (rejected).** Hundreds of agent calls per
   run, needs a live browser-preview MCP and a private orchestration harness that
   are not here, and its scoring depends on human play checkpoints. Value per call
   is far lower, and it cannot be run faithfully from this session.
3. **Re-judging the June artifacts with current models (rejected).** The judge
   would be Claude rating Claude (Fable 5) output, within-family, and RUBRIC.md
   says code reading can never credit an item. Low value, high contamination.

## Scope of the chosen run

- Four tiers, three attempts each (12 calls). Attempt 1 is the sudden-death
  record-equivalent; attempts 2 and 3 are flagged informal, per PROTOCOL.md, and
  exist to show spread.
- All runs are **unofficial** Track 1 datapoints: a helper subagent is not a clean
  claude.ai chat. Same status as the June seed, which was also a workflow agent.
- Scoring is by script only: output contract checks plus an automated boot gate in
  headless Chromium. The MPS itself needs ten minutes of human play and is left
  pending, with scorecards and screenshots prepared for it.
- Harness upkeep: `bin/ultra-round.js` names no model id (the model is chosen by
  the private harness), so there is no stale id to update. The new gate script
  gets its own tests.
