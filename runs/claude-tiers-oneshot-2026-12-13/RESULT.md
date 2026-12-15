# Result: Track 1 one-shot on the December 2026 Claude tiers

Run dates 2026-12-13 to 2026-12-15. Pre-registration: `PREREG.md` (with
amendments 1 to 5). Plan: `PLAN.md`. All results below are script-scored. No
model judged any output.

**Status: unofficial.** Every answer came from a helper subagent inside a Claude
Code session, not a clean claude.ai chat, so none of these is an official Track 1
run and none gets a row in RESULTS.md. The MPS score for each artifact needs ten
minutes of human play and is **pending**.

## Headline

1. **The automated boot gate cannot separate the tiers.** Every attempt whose
   dependencies could be served passed. Fable passed 3 of 3 on the primary gate.
   Sonnet and opus passed 3 of 3 each, but only on the declared secondary pass
   (see 2). Haiku passed every resolvable attempt. This is a ceiling effect: the
   question of which tier builds the better game moves to the pending MPS play.
2. **The primary gate could not resolve most sonnet and opus answers.** All six
   load three.js from cdnjs as `three.js/r128/three.min.js`. This container
   cannot reach cdnjs, and the npm stand-in does not map `r`-series folders, so
   by the pre-registered rule they are UNRESOLVED, not failed. Under the
   secondary mapping declared in amendment 5 (cdnjs `r128` served as npm
   `three@0.128.0`), all six pass. Whether the real cdnjs path still serves the
   file is unverified from here; a real-Chrome check settles it.
3. **The one clear difference is in dependencies, not boot success.** All three
   fable answers ship with no external script at all (hand-written WebGL, zero
   CDN URLs). All six sonnet and opus answers pin three.js r128, a 2021 build.
   Haiku split: jsDelivr three 0.160.0, cdnjs r128, cdnjs 0.160.0, and cdnjs
   `r160` (a folder name not known to exist on cdnjs). This is descriptive, n = 3
   per tier.
4. **One contract violation.** haiku attempt 3r returned prose plus raw HTML with
   no code fence (841 characters of prose). PROMPT.md 1.1 says one code block, no
   prose, and that violations score zero, so an official scorer would zero it.
   Every other answer is a single fenced block with no prose, closes with
   `</html>`, and puts `SEED = 1337` at the top of the file.

## Per-attempt results

Gate = primary pre-registered result. Secondary = the amendment-5 pass, run only
where the primary was UNRESOLVED because of a cdnjs `r`-series path. Colors and
luma are from the t = 60 s screenshot. I1 = moved in response to holding W. I2 =
seed and FPS visible as page text.

| Attempt | Gate | Secondary | Dependency | HTML chars | Colors | Luma SD | I1 | I2 seed / fps | Audit |
|---|---|---|---|--:|--:|--:|---|---|---|
| haiku 1 | PASS | n/a | jsDelivr three 0.160.0 | 35,126 | 72 | 40.4 | no | yes / yes | pass (misnamed hand-back, amendment 2) |
| haiku 2 | UNRESOLVED | PASS | cdnjs three r128 | 37,517 | 68 | 43.6 | yes | yes / yes | pass |
| haiku 3 (excluded) | PASS | n/a | cdnjs three 0.160.0 | 27,280 | 54 | 55.0 | yes | yes / yes | **fail** (extra tool call, amendment 1) |
| haiku 3r | UNRESOLVED | UNRESOLVED | cdnjs three `r160` | 25,943 | 3 | 17.4 | no | no / no | pass |
| sonnet 1 | UNRESOLVED | PASS | cdnjs three r128 | 33,540 | 103 | 60.8 | yes | yes / yes | pass |
| sonnet 2 | UNRESOLVED | PASS | cdnjs three r128 | 36,732 | 82 | 50.8 | yes | yes / yes | pass |
| sonnet 3 | UNRESOLVED | PASS | cdnjs three r128 | 42,838 | 64 | 30.0 | yes | yes / yes | pass |
| opus 1 | UNRESOLVED | PASS | cdnjs three r128 | 39,924 | 75 | 45.3 | yes | yes / yes | pass |
| opus 2 | UNRESOLVED | PASS | cdnjs three r128 | 45,445 | 92 | 51.0 | yes | yes / yes | pass |
| opus 3 | UNRESOLVED | PASS | cdnjs three r128 | 48,362 | 72 | 73.6 | yes | yes / yes | pass |
| fable 1 | PASS | n/a | none | 30,687 | 102 | 60.4 | yes | yes / yes | pass |
| fable 2 | PASS | n/a | none | 42,528 | 129 | 59.1 | yes | yes / yes | pass |
| fable 3 | PASS | n/a | none | 38,276 | 85 | 45.2 | yes | yes / yes | pass |
| **then:** Fable 5 seed, 2026-06-10 | PASS | n/a | cdnjs three 0.160.0 | 36,914 | 91 | 27.0 | yes | yes / yes | n/a (archived; panel MPS 30) |

For secondary rows, the colors, luma, I1 and I2 columns come from the secondary
pass. The primary UNRESOLVED runs rendered nothing useful because three.js never
loaded. Full numbers are in `gate/<label>.json`, and screenshots in
`gate/<label>-t10.png`, `-t60.png` and `-i1-{a,b,c}.png`.

## Per-tier summary

| Tier | Attempt 1 (record-equivalent) | Primary: pass / resolved | Secondary: pass / resolved | Mean HTML chars |
|---|---|---|---|--:|
| haiku | PASS | 1 / 1 (attempts 2 and 3r unresolved) | 2 / 2 | 32,862 (1, 2, 3r) |
| sonnet | UNRESOLVED (secondary PASS) | 0 / 0 | 3 / 3 | 37,703 |
| opus | UNRESOLVED (secondary PASS) | 0 / 0 | 3 / 3 | 44,577 |
| fable | PASS | 3 / 3 | 3 / 3 | 37,164 |
| then: Fable 5 (June) | PASS | 1 / 1 | n/a | 36,914 |

Verdict rules applied (PREREG): fable and haiku "clear the automated gate" on
attempt 1. Fable is "reliable on the automated gate" (every valid attempt
passed). Sonnet and opus have no primary-resolved attempt, so the primary rule
gives no verdict for them. No two tiers differ by 2 or more passes out of 3 on
any count that has data, so **no tiers are separated by this measure**.

Haiku sensitivity (amendment 2): without attempt 1, haiku has no
primary-resolved attempt, and on the secondary pass it has 1 / 1. That changes no
conclusion above.

## Then vs now

The June Fable 5 seed, scored by the same script, also passes (91 colors,
input-responsive, seed and FPS on screen). Every current tier meets that bar
wherever its dependencies resolve. The gate cannot say whether any of them beats
the seed's panel MPS of 30. That needs play.

## What this measure cannot tell you

- The gate is a floor check: the page boots, draws a varied picture, and throws
  no uncaught error for 60 s. It says nothing about checklist items, feel or
  polish, which is nearly the whole MPS scale.
- Software WebGL in a container is not the target machine. The June seed showed
  FPS 4 here, so no performance claim is possible.
- I1 and I2 are weak indicators by design.

## Excluded and why

- haiku attempt 3: excluded from the primary analysis for an unrequested
  `interrupt_session` tool call (denied, no effect). Kept and gated for the
  record. It would have passed.
- 13 calls refused by the 5-hour usage limit (HTTP 429) before writing anything:
  sonnet 5, opus 4, fable 4. Under amendments 3 and 4 they used up no attempt and
  were asked again with the identical instruction. They appear in `audit.json`
  as failed transcripts (served-model value `<synthetic>`, the harness's error
  message, and no Write).

## Spend

- Generation calls that returned an answer: 13 (haiku 4, sonnet 3, opus 3,
  fable 3). Within the 18-call cap.
- Calls refused by the usage limit before any output: 13 (not counted toward the
  cap, per amendment 4).
- One extra web-fetch helper tried to check the cdnjs paths, but the host was
  unreachable.
- Harness-reported subagent tokens for the 13 answered calls: haiku about 663k,
  sonnet about 456k, opus about 463k, fable about 399k (context included).
- Wall time per answered call: haiku 5.6 to 8.4 min, sonnet 23.5 to 28.7 min,
  opus 31.9 to 32.9 min, fable 31.1 to 33.6 min.

## Pending

- **MPS for every artifact (human play).** Scorecard copies with model id and
  status filled in are in `scorecards/`. Score only after a real-Chrome boot.
- **Real-Chrome check of the cdnjs `r128` and `r160` paths.** This decides
  whether the six sonnet and opus answers and haiku 2 boot as delivered, and
  whether haiku 3r fails outright.
- **Cross-family judging:** none is needed for anything reported here (no model
  judge was used). If agent judges are ever used for MPS, a Claude judge would
  be within-family and secondary, so a non-Claude panel stays pending.
- **Official Track 1 runs** (owner's paste into clean chats).

## Files

- `prompt/prompt-v1-below-rule.txt`: the exact prompt.
- `answers/`: every reply verbatim, the excluded one included.
- `gate/`: extracted HTML, per-run JSON and screenshots (primary and `-rmap`
  secondary).
- `audit.json`: served models and tool calls per helper transcript, refused
  calls included.
- `scorecards/`: blank per-artifact scorecards for the human pass.
