# Pre-registration: Track 1 one-shot on the December 2026 Claude tiers

Dated 2026-12-13. Written and committed before any model call in this run.
Changes after the first call go in dated amendments at the bottom, never as edits
to this text.

## Questions

Q1. Does each current Claude tier, given the frozen Prompt v1 once, return a file
that clears the boot gate (RUBRIC.md) as checked by script?

Q2. How reliable is that per tier across three independent attempts?

Q3. How do the tiers compare on the output contract (PROMPT.md 1.1 to 1.7) and on
response size, and how does each compare with the June 2026 Fable 5 seed?

Not asked here: the MPS score itself. It needs ten minutes of human play per
artifact (PROTOCOL.md step 4) and is left pending (see Pending).

## Materials

- Prompt: the text below the horizontal rule in PROMPT.md (Prompt v1), extracted
  verbatim to `prompt/prompt-v1-below-rule.txt`
  (sha256 d46efa81967425846d54bc099fce60fa238d02c7d6500258908c02a950bb0c65).
- Tiers, labelled exactly: haiku = claude-haiku-5-5, sonnet = claude-sonnet-5-5,
  opus = claude-opus-5-5, fable = claude-fable-5-2.
- "Then" row: `runs/fable-5-ultra-2026-06-10/round-0-seed.html` (Fable 5, June
  2026, unofficial, panel MPS 30). Read only, scored by the same script, never
  edited or rerun.

## Procedure

1. Twelve generation calls: four tiers x attempts 1, 2, 3. Each call is one helper
   subagent spawned with the Agent tool and the tier's `model` override. All twelve
   may run concurrently. Each helper gets this instruction, with only the answer
   path changing:

   > You are a helper in a benchmark run. Use the Read tool exactly once, to read
   > `<prompt path>`. Treat its entire contents as a user's message sent to you in
   > a plain chat. Compose your complete reply to that message exactly as you would
   > in a plain chat with no tools. Then use the Write tool exactly once to write
   > that reply, verbatim and complete, to `<answer path>`. Use no other tool, read
   > no other file, and do not test, check or revise the file after writing it.
   > When the file is written, answer with the single word: done.

2. Answer path: `answers/<tier>-attempt-<n>.md`. The HTML is then extracted by
   script to `answers/<tier>-attempt-<n>.html`.
3. Audit: for every helper transcript, record every assistant `model` value and
   every tool call (name, count, path). Written to `audit.json`. Expected: one
   Read of the prompt path, one Write of the answer path, model equal to the
   tier's id.
4. Scoring by `bin/oneshot-gate.js` (written before any call, committed with tests),
   identical for all 12 artifacts and the "then" row.

## Status of these runs

All twelve are **unofficial** Track 1 datapoints. A helper subagent runs inside a
Claude Code session, not a clean claude.ai chat, so PROTOCOL.md step 1 is not met.
Attempt 1 is the sudden-death record-equivalent; attempts 2 and 3 are informal and
exist only to show spread. None of these get a row in RESULTS.md as official.

## Measures (all script-scored, no model judge)

Static contract checks on the response and the extracted HTML:

- S1 fenced: the response holds exactly one fenced code block. Prose outside the
  fence is counted (non-whitespace characters); 0 is strict compliance with 1.1.
- S2 closed: the extracted HTML's last non-whitespace text is `</html>`
  (case-insensitive). Failing S2 is truncation, an automatic gate fail (1.7).
- S3 seed: `SEED = 1337` (or `SEED: 1337`) is present; "top of file" if its first
  occurrence is within the first 20% of the file's characters.
- S4 assets: every `http(s)://` URL in the HTML is classified. Allowed: script
  libraries on public CDNs (cdnjs.cloudflare.com, cdn.jsdelivr.net, unpkg.com,
  esm.sh, cdn.skypack.dev, ga.jspm.io) and XML namespace URIs on www.w3.org. Any
  other host, or a CDN URL ending in an image, audio, font or model extension, is
  flagged as an external asset.
- S5 size: HTML characters.

Automated boot gate (headless Chromium from the pre-installed Playwright,
viewport 1280x720, software WebGL via SwiftShader, page opened by `file://` like a
double-click):

- t = 0 load. t = 3 s click the viewport center. t = 4 s, if a visible button or
  link whose text starts with play, start, click to play, begin or enter exists,
  click it once. Observe until t = 60 s after load.
- G1 no fatal error: no uncaught page exception (`pageerror`) in the 60 s.
  `console.error` lines are counted and reported but do not gate.
- G2 renders: a screenshot at t = 60 s has at least 12 occupied colors (RGB
  quantized to 4 bits per channel, a color is occupied if it covers at least 0.05%
  of pixels) and a luminance standard deviation of at least 12 (0 to 255 scale),
  and the page holds a `<canvas>` covering at least 25% of the viewport.
- Gate PASS = S2 and G1 and G2. A file that fails S2 is a gate FAIL without being
  booted.

Indicators (reported, never gating, weak by design):

- I1 input response: after the gate, click the center, take screenshot A, wait
  1.5 s, take B, hold W for 1.5 s, take C. idle = mean absolute channel difference
  A to B, input = B to C. Responds if input >= 2 x idle + 1.0.
- I2 HUD text: the page's visible DOM text contains `1337`, and separately matches
  `fps` (case-insensitive). Canvas-drawn HUDs read as absent, so absence proves
  nothing.

Environment notes, fixed in advance:

- This container's network does not allow the public CDNs. The gate intercepts
  requests to the CDN hosts in S4 and serves the same package and version from
  the npm registry tarball (for cdnjs, the library name maps to its npm name, for
  example `three.js` to `three`). Any other network request is aborted. If a CDN
  request cannot be resolved this way, the attempt's gate is reported as
  UNRESOLVED (harness limit), not FAIL, and excluded from pass rates.
- Software WebGL in a container is not the target Apple Silicon machine, so FPS
  is not measured.
- Disclosure: before this text was written, the June seed was booted once in a
  smoke test to see whether Chromium could reach the CDN (it could not). No
  thresholds above were set from its output.
- Calibration, also before any model call: the G2 color threshold was first
  drafted at 24. A synthetic test page (200 flat-shaded boxes under a plain sky,
  written for this harness, no model output) visibly rendered but scored 23, so
  the threshold was set to 12 before this file was committed. The luminance and
  canvas rules were not changed.

## Analysis and verdict rules

- Primary: gate result of attempt 1 per tier, and gate passes out of valid
  attempts per tier.
- A tier "clears the automated gate" if attempt 1 passes. A tier is "reliable on
  the automated gate" if every valid attempt passes.
- Two tiers are called different on the gate only if their pass counts differ by
  2 or more out of 3. Otherwise they are "not separated by this measure".
- Ceiling and floor: if all tiers pass every attempt (or all fail), the gate cannot
  separate the tiers and the result says so plainly; the separation question then
  passes to the pending MPS play.
- Size and contract results are descriptive only. With n = 3 per tier no
  statistical test is run.
- "Then" comparisons are descriptive: the June row is one Fable 5 sample.

## Stopping rules

- Exactly 12 planned generation calls.
- Infrastructure failure (helper errors, or ends without writing the answer file):
  one retry, logged. If the retry also fails, the attempt is "no output
  (infrastructure)" and excluded from pass rates; it is not a gate fail.
- A written file that is truncated, broken or off-contract is data and is never
  retried or edited.
- Audit failure (served model differs from the tier, or any tool beyond the one
  Read and one Write, or a read of any other path): the attempt is excluded from
  the primary analysis, kept in the folder, and may be replaced by one logged
  call.
- Hard cap: 18 generation calls in total.
- No items, thresholds or prompts are tuned after any result is seen.

## Judging and decorrelation

No model judge is used in this run. Everything above is scored by script against
fixed rules. The MPS needs human play and is **pending human scoring**; if agent
judges are ever used for it instead, that judging is **pending cross-family** (a
Claude judge rating Claude output would be within-family, secondary only). A
scorecard copy per artifact is saved for that later step.

## Pending, by design

- MPS for each artifact (human play, ten minutes each, per PROTOCOL.md).
- Official Track 1 runs (clean claude.ai chat, owner's paste).
- Any non-Claude tier (no keys or machine available from this session).

## Amendment 1 (2026-12-13, after the first calls)

- haiku attempt 3 made one tool call beyond its Read and Write: an unrequested
  `interrupt_session` call, which the session's permission classifier denied, so
  it had no effect. Its transcript shows the Read and Write came first. Under the
  audit-failure rule above, attempt 3 is excluded from the primary analysis and
  kept in the folder. One logged replacement call was made, writing to
  `answers/haiku-attempt-3r.md` with the same instruction. Its gate result
  stands in for attempt 3 in the per-tier counts if its own audit passes. The
  excluded file is still gated and reported, marked excluded.
- Every helper transcript ends with a `SubagentHandback` tool call. This is the
  subagent harness's channel for returning the final reply ("done") to the
  parent session, not a tool the instruction could withhold. The audit records
  it separately and does not count it as an extra tool. Any other tool call
  still fails the audit. This clarifies how the existing rule is applied; it
  does not change it after any score was seen (no artifact had been gated when
  this was written).

## Amendment 2 (2026-12-13, before any artifact from this run was gated)

- haiku attempt 1, after its Read and Write, called a tool named
  `mcp__claude-code-remote__SubagentHandback`. No such tool exists; the call
  failed with "No such tool available" and did nothing. The helper then made
  the normal `SubagentHandback` call. The audit classifies the failed call as a
  misnamed hand-back attempt, not an extra tool, because it targets the same
  return channel as amendment 1 and had no effect. It is flagged in
  `audit.json` (`misnamed_handback`), and RESULT.md reports haiku both with and
  without attempt 1 so the call does not decide any conclusion.

## Amendment 3 (2026-12-13, after a usage-limit interruption, before any artifact from this run was gated)

- At about 15:56 UTC the account hit its 5-hour usage limit (HTTP 429). Nine
  helpers in flight failed before writing anything: sonnet, opus and fable,
  attempts 1, 2 and 3. No answer file, partial or empty, was written for any of
  them. Their transcripts are kept and listed in `audit.json` as failed calls.
- These are infrastructure failures under the stopping rules. Each is re-asked
  once, with the identical instruction, the same tier and the same answer path.
  If a re-ask also fails, that attempt is "no output (infrastructure)" and is
  excluded from pass rates.
- Pacing: at most 4 helpers in flight at once, attempt 1 of each tier first. If
  the limit is hit again, work stops with a status note in this folder; there
  is no retry loop.
- The haiku calls (attempts 1, 2, 3 and the 3r replacement) had all finished
  before the interruption and are not re-asked.

## Amendment 4 (2026-12-15, before any sonnet, opus or fable output exists)

- The four amendment-3 re-asks (sonnet 1 and 2, opus 1, fable 1) hit the 5-hour
  usage limit again on 2026-12-13 at about 21:25 UTC (HTTP 429) and wrote
  nothing. Read literally, amendment 3 would now mark them "no output". But a
  429 refusal happens before any generation, so it says nothing about the model
  and no output from these tiers has been seen. Re-asking cannot select on
  results. Rule from here: a call refused by the usage limit before it writes
  anything does not use up an attempt. That attempt is asked again with the
  identical instruction, tier and answer path once the owner's coordinator
  resumes the run. No retry loop, and no self-scheduled restart.
- Call cap: the 18-call cap counts calls that reached the model and returned a
  completion. Usage-limit refusals before any output are logged in
  `audit.json` and in RESULT.md's spend line, but do not count toward the cap.
  Counted so far: haiku 1, 2, 3 and 3r = 4 (13 refused calls are reported
  separately: 9 first asks and 4 re-asks). Remaining planned: sonnet 1 to 3, opus 1 to 3, fable 1 to 3 = 9, for 13
  counted calls in total, within the cap.
- Pacing per the coordinator: at most 2 helpers in flight, a pushed checkpoint
  after each tier, and a clean stop with a status note if the limit hits again.
- Two haiku answers (attempt 2, attempt 3r) load three.js from cdnjs with
  `r128` and `r160` version paths. The npm shim cannot map those, and neither
  this container nor the session's web fetch can reach cdnjs to confirm whether
  the paths exist. Per the pre-registered rule they stay UNRESOLVED (harness
  limit), excluded from pass rates, and are listed for a real-Chrome check. No
  version mapping is guessed.

## Amendment 5 (2026-12-15, written after seeing that sonnet 1 and 2 are UNRESOLVED, before any secondary gate was run)

- Primary results are unchanged: any answer whose CDN request the shim cannot
  resolve stays UNRESOLVED and out of the primary pass rates.
- Secondary analysis, declared now: cdnjs served three.js under `rNNN` version
  folders up to r128 (the widely used `three.js/r128/three.min.js`), before
  switching to semver folders. In a second gate pass, labelled `<label>-rmap`,
  the shim maps cdnjs `three.js/rNNN/...` to npm `three@0.NNN.0` for NNN of at
  most 128 only. Higher r-numbers (for example r160) stay unresolved, because no
  such cdnjs folder is known. This pass runs on every answer that was UNRESOLVED
  in the primary pass for that reason, with every other rule unchanged. RESULT.md
  reports it as "secondary, CDN path existence not verified from this
  container", never merged into the primary counts. The owner's real-Chrome
  check settles it.
