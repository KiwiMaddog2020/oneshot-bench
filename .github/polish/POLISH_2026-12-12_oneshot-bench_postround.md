# Polish: oneshot-bench, round 1 (re-rate)

*Generated 2026-12-12 by Claude via the Polish protocol (Endenza `plugins/endenza/skills/polish/`).*

Round 0 audit and plan: `.github/polish/POLISH_2026-12-12_oneshot-bench.md`. Every category below was re-scored from the tree at 63ee3d9 (after the Round 1 commits), not carried over. Same bar: showcase-ready, OVERALL at least 85, no craft or fit below 7, every weight-5 category at 8 or more.

## Summary

**Polish round 1: OVERALL 70.6/100 → 75.6/100 (Δ +5.0)**
  craft 69.3 → 73.9/100 · fit 71.8 → 77.2/100

Top 3 closed gaps:
1. honesty.claims-match: 6.3 → 7.8 (README round count, seed status and saturation wording now match the data)
2. docs.readme-first: 6.8 → 8.3 (status line, sourced curve, limitations list)
3. honesty.results-ledger: 5.0 → 6.5 (the empty RESULTS.md is explained)

Top 3 still open:
1. ops.ci: at 3.0; no workflow runs the suite, and running it headless needs Playwright in CI, an owner call.
2. honesty.rater-independence: at 6.0; every score comes from same-harness raters plus two human sessions. Disclosure is done; fixing it needs an independent rating.
3. honesty.noise: at 6.3; the noise estimate is stated, but the curve has no per-round spread yet.

What changed in Round 1 (docs and hygiene only, no data):
- `README.md`: status line, results table with its panel-file source, a limitations section, suite prerequisites, a key from build files to panel files, a reading order, a fuller layout. Three claims reworded: "over eleven rounds" became "after ten rated rounds of revision", the seed is named as an unofficial Track 1 datapoint, and non-saturation is stated as a design aim.
- `.gitignore`: local Jekyll output of `docs/` and OS files.
- `runs/.gitkeep`: removed (the folder already holds the run).
- Not touched: any file under `runs/`, TRAJECTORY.md, RESULTS.md, the frozen spec (PROMPT, RUBRIC, SCORECARD, PROTOCOL), the loop and learnings files, `game/`, `bin/`, `docs/`.

Reports:
- `.github/polish/POLISH_2026-12-12_oneshot-bench.md` (audit + plan)
- `.github/polish/POLISH_2026-12-12_oneshot-bench_postround.md` (re-rate)

## 2. Per-theme tables

### Documentation and first read

| # | Category | Craft | Fit | Weight | Score | Gap | Notes (with evidence) |
|---|---|---|---|---|---|---|---|
| DOCS1 | README first screen | 8.5 | 8.0 | 5 | 8.3 | 2.0 | Status line (README.md:12-14), the full curve with its panel-file source (README.md:31-44) and a seven-point limitations list (README.md:46-72) now sit above the run instructions. The curve is a table, not a plot, and comes after the two-track section. Fit: A cold reader now gets what, status, result and caveats in one page; it is long for a first screen. Weight: The portfolio links here; the README is what a hiring reviewer reads first. Evidence: `README.md:12`, `README.md:31`, `README.md:46` |
| DOCS2 | Repo map and reading order | 8.5 | 8.5 | 3 | 8.5 | 1.5 | Layout now lists RESULTS.md, bin/, docs/ and the review folder (README.md:118-135), and a reading order follows the record key (README.md:115-116). Fit: A stranger can find every top-level path and where to start. Weight: Many top-level files; a map decides whether a stranger finds the data. Evidence: `README.md:115`, `README.md:118`, `README.md:133` |
| DOCS3 | How to run the suite | 8.0 | 8.0 | 4 | 8.0 | 2.0 | README states the browser, the one-time CDN fetch with its source line, where to read the result, and the fresh-page rule (README.md:87-91), next to the commands (README.md:80-85). Still not run in this pass: no browser on the rating machine. Fit: A stranger knows what to expect before serving the build. Weight: The suite is the one reproducible part; if it cannot be run the claim of reproducibility is untested. Evidence: `README.md:80`, `README.md:87`, `game/index.html:273`, `game/tests/README.md:8` |
| DOCS4 | Published write-up | 7.5 | 8.0 | 4 | 7.8 | 2.5 | Plain, careful prose that names n=1 (docs/index.md:36-41) and refuses to call 45.4 a result (docs/index.md:114-120). Title says ten rounds (docs/index.md:2) while the body says eleven rounds of revision reached 45.4 (docs/index.md:38,43); the data has a seed plus ten rated revision rounds (TRAJECTORY.md:9-19). The 5-9% vs 50-70% verification-cost figures (docs/index.md:73-76) have no link to their source file. Unchanged in this pass; the README now explains the round count (README.md:109-111) but the note's own wording is unchanged. Fit: Serves the goal well for a general reader; the round-count wording is the one place a careful reviewer would stop. Weight: The write-up is the public face of the repo on the research-notes site. Evidence: `docs/index.md:2`, `docs/index.md:43`, `docs/index.md:73`, `README.md:109` |
| DOCS5 | Round and file numbering | 7.0 | 7.5 | 2 | 7.3 | 3.0 | The README key maps build files to panel files with two worked examples, explains the partial file and the campaign's count (README.md:98-113). The files keep their offset names, as recorded. Fit: A reviewer cross-checking a score now has the key on the main page. Weight: Matters only when a reader cross-checks files; then it decides whether they can. Evidence: `README.md:98`, `README.md:104`, `runs/fable-5-ultra-2026-06-10/round-1-panel.json` |

### Benchmark design

| # | Category | Craft | Fit | Weight | Score | Gap | Notes (with evidence) |
|---|---|---|---|---|---|---|---|
| METHOD1 | Scale and rubric | 7.5 | 8.5 | 5 | 8.0 | 2.5 | Anchor bands (RUBRIC.md:15-28), an explicit checklist formula MPS = 10 + 30 x P/122 capped at 43 (RUBRIC.md:32-36) that matches SCORECARD.md's 37/33/15 items (counted), and evidence rules (RUBRIC.md:49-55). Above 43 the credit is judged interpolation with weights 'roughly' set (RUBRIC.md:40-47), and the +/-3 open-dimension modifier is subjective. Unchanged in this pass (frozen spec). Fit: Fits the aim of a scale that does not saturate; the judged upper band is where most of this run's scores sit. Weight: Every score in the repo is on this scale; a weak scale makes every number weak. Evidence: `RUBRIC.md:15`, `RUBRIC.md:32`, `RUBRIC.md:40`, `SCORECARD.md:13` |
| METHOD2 | Frozen prompt and provenance | 8.0 | 8.0 | 3 | 8.0 | 2.0 | Frozen with a version rule (PROMPT.md:3-6) and an honest provenance note on how it was forged and what was lost (PROMPT.md:8-13). Output contract is explicit (PROMPT.md:21-28). Unchanged in this pass (frozen spec). Fit: Serves cross-model comparison; the provenance note is the kind of detail a reviewer trusts. Weight: The prompt defines Track 1; it matters, but this repo's run is Track 2. Evidence: `PROMPT.md:3`, `PROMPT.md:8`, `PROMPT.md:21` |
| METHOD3 | Protocol and versioning | 7.5 | 7.5 | 4 | 7.5 | 2.5 | Track 1 steps are concrete (PROTOCOL.md:9-24) and era rules are explicit (PROTOCOL.md:34-38). Track 1 scoring is one human for ten minutes (PROTOCOL.md:18-20) with no second rater, and no Track 1 run is logged yet (RESULTS.md:6-7). Unchanged in this pass (frozen spec). Fit: Fits the comparability goal on paper; untested until a second run exists. Weight: The protocol is what makes a second model's run comparable. Evidence: `PROTOCOL.md:9`, `PROTOCOL.md:34`, `RESULTS.md:6` |
| METHOD4 | Track 2 loop definition | 7.0 | 7.5 | 4 | 7.3 | 3.0 | Loop steps and exit rules are explicit (FABLE5_ULTRA.md:24-47). The live rules are spread over three files: Loop v2 (FABLE5_ULTRA.md:49-77), v3 adoption (CAMPAIGN.md:94-110) and the test ratchet (game/tests/README.md:41-59). The evidence folder runs/ultra/round-N/ (FABLE5_ULTRA.md:26-27) is not in the repo. Unchanged in this pass (frozen spec). Fit: A reviewer can follow v1 but has to assemble v2 and v3 from three places. Weight: The loop is the method the write-up says carries to the next model. Evidence: `FABLE5_ULTRA.md:24`, `FABLE5_ULTRA.md:49`, `CAMPAIGN.md:94`, `game/tests/README.md:41` |

### Rigor and honesty of claims

| # | Category | Craft | Fit | Weight | Score | Gap | Notes (with evidence) |
|---|---|---|---|---|---|---|---|
| HONESTY1 | Sample size and self-rating disclosure | 8.5 | 8.5 | 5 | 8.5 | 1.5 | n=1 and self-rating on the first screen (README.md:25-29) and a limitations list that says what the run cannot show: one task, one model, curve may not transfer (README.md:50-51). Fit: The two bounding facts and their consequences are now stated where a reviewer reads first. Weight: n=1 and self-rating are the two facts that bound every conclusion. Evidence: `README.md:25`, `README.md:50`, `docs/index.md:36` |
| HONESTY2 | Rater independence | 5.5 | 6.5 | 4 | 6.0 | 4.5 | The rating design is unchanged: same-harness panels and probes (FABLE5_ULTRA.md:28-31), two human sessions (HANDS_ON_FINDINGS.md:3,20). The README now says so and why agreement is not accuracy (README.md:52-56). Fit: Disclosed, so a reader can discount correctly; the scores still rest on one family of raters. Weight: Scores from raters of the same family as the builder can share its blind spots. Evidence: `README.md:52`, `FABLE5_ULTRA.md:28`, `HANDS_ON_FINDINGS.md:3` |
| HONESTY3 | Score noise and uncertainty | 6.0 | 6.5 | 4 | 6.3 | 4.0 | The README states the run's own ~0.3 MPS noise estimate with its source and reads the late deltas against it (README.md:57-60). The curve still has no per-round spread, though seat spreads exist in TRAJECTORY.md:15-17. Fit: The plateau claim is now framed at the right strength; single steps still have no error bars. Weight: Late deltas are small; without noise bounds a reader cannot tell signal from wobble. Evidence: `README.md:57`, `PROMPT_LEARNINGS.md:51`, `TRAJECTORY.md:15` |
| HONESTY4 | Human checkpoint record | 7.5 | 8.5 | 3 | 8.0 | 2.5 | Both sessions are filed with severity and acceptance tests (HANDS_ON_FINDINGS.md:3-18, 27-48) and the override shows in the ledger (TRAJECTORY.md:18). The file is newest-first with two top-level headings (HANDS_ON_FINDINGS.md:1,20), which reads as two documents. Unchanged in this pass; the README now points to it (README.md:40-41). Fit: Directly serves the note's Lesson 3. Weight: The human override is the run's most important finding; its record must be clear. Evidence: `HANDS_ON_FINDINGS.md:1`, `HANDS_ON_FINDINGS.md:20`, `TRAJECTORY.md:18`, `README.md:40` |
| HONESTY5 | Claims match the data | 8.0 | 7.5 | 5 | 7.8 | 2.5 | README now says ten rated rounds of revision and that round 11 was not rated (README.md:25-26, 42-43), calls the seed unofficial (README.md:61-63), and states non-saturation as a design aim (README.md:6-7). Scores still match the panel files. The published note still says 'Eleven rounds of revision reached 45.4' (docs/index.md:43); the README explains the count (README.md:109-111) but the note itself is unchanged. Fit: The README is exact; one sentence on the published page still rounds up. Weight: A reviewer who finds one overstated claim discounts the rest. Evidence: `README.md:6`, `README.md:25`, `README.md:61`, `README.md:109`, `docs/index.md:43` |
| HONESTY6 | Results ledger | 6.0 | 7.0 | 3 | 6.5 | 4.0 | RESULTS.md is still empty (RESULTS.md:6-7); the README now says why on the first screen and in the limitations (README.md:12-14, 64-65) and describes the file in Layout (README.md:122). Fit: The empty table no longer reads as missing work; there is still no score of record. Weight: The protocol says the score of record lands here; an empty table needs a reason. Evidence: `RESULTS.md:6`, `README.md:12`, `README.md:64` |

### Run record and data

| # | Category | Craft | Fit | Weight | Score | Gap | Notes (with evidence) |
|---|---|---|---|---|---|---|---|
| RECORD1 | Archived builds and panels | 9.0 | 8.5 | 5 | 8.8 | 1.5 | Every round's build and panel kept (runs/fable-5-ultra-2026-06-10/), all builds end in </html>, all JSON parses (rechecked at HEAD), and the README key now explains the partial file (README.md:106-108). Fit: Matches the 'failures are the data' aim, now with a key. Weight: The run's failures and builds are the data the note rests on. Evidence: `runs/fable-5-ultra-2026-06-10/round-0-seed.html`, `runs/fable-5-ultra-2026-06-10/round-10-panel-partial.json`, `README.md:106` |
| RECORD2 | Trajectory ledger | 7.5 | 8.0 | 4 | 7.8 | 2.5 | One row per round with lanes, commit and panel notes (TRAJECTORY.md:7-21). The projection-vs-realized column promised in FABLE5_ULTRA.md:62-64 and CAMPAIGN.md:82-83 is not there. Unchanged in this pass (run record). Fit: Serves the curve claim directly. Weight: The curve is the headline result. Evidence: `TRAJECTORY.md:7`, `FABLE5_ULTRA.md:62`, `CAMPAIGN.md:82` |
| RECORD3 | Traceability of references | 6.0 | 7.0 | 3 | 6.5 | 4.0 | The references still do not resolve (commit hashes at TRAJECTORY.md:9-21; runs/ultra/ at FABLE5_ULTRA.md:26-27; rubrics/ at CAMPAIGN.md:101-102), but the README now says they belong to the private working repo and names what is published instead (README.md:69-72). Fit: A reviewer who follows a hash now knows why it dangles. Weight: A reviewer who follows a reference and hits nothing loses trust. Evidence: `README.md:69`, `TRAJECTORY.md:9`, `FABLE5_ULTRA.md:26` |
| RECORD4 | Learnings documents | 7.5 | 8.0 | 3 | 7.8 | 2.5 | Learnings still cite their sources (PROMPT_LEARNINGS.md:18-39); the README now flags dated snapshots such as the round-9 list (README.md:112-113, PROMPT_LEARNINGS.md:104-107). CAMPAIGN.md stays dense shorthand. Fit: The stale snapshot no longer misleads. Weight: The learnings are what the write-up claims carries forward. Evidence: `PROMPT_LEARNINGS.md:18`, `PROMPT_LEARNINGS.md:104`, `README.md:112` |

### Game and test code

| # | Category | Craft | Fit | Weight | Score | Gap | Notes (with evidence) |
|---|---|---|---|---|---|---|---|
| CODE1 | Deterministic suite | 8.0 | 8.0 | 5 | 8.0 | 2.0 | 71 ordered assertions (counted in game/tests/suite.js), FNV-1a world fingerprint (game/tests/suite.js:100), honest known boundaries (game/tests/README.md:79-94). node --check passes. Not run in this pass: no browser on the rating machine. Unchanged in this pass; node --check and JSON checks rerun at HEAD with the same result. Fit: Serves the reproducibility claim; nothing runs it automatically. Weight: It is the only part a stranger can rerun; the README leans on it. Evidence: `game/tests/suite.js:100`, `game/tests/README.md:79` |
| CODE2 | Feature ledger and probe map | 8.0 | 7.5 | 3 | 7.8 | 2.5 | FEATURES.json has 142 entries, 92 suite-covered, with conventions in _meta (game/tests/FEATURES.json); PROBE_MAP.json has 15 areas and a quirks list (game/tests/PROBE_MAP.json). All 142 are marked passes, some on best-effort backfill (FEATURES.json _meta.conventions). Unchanged in this pass; node --check and JSON checks rerun at HEAD with the same result. Fit: Fits; a reader may not know that passes on non-suite items rests on panel or human evidence. Weight: Supports the test ratchet claim. Evidence: `game/tests/FEATURES.json`, `game/tests/PROBE_MAP.json` |
| CODE3 | Game build code | 6.0 | 8.0 | 3 | 7.0 | 4.0 | Single 2152-line file with one 153 KB inline script that passes node --check; terse names and packed lines (game/index.html:900-910; 17 lines over 300 chars). Single-file is required by the contract (FABLE5_ULTRA.md:10-12). three.js loads from a CDN without an integrity hash (game/index.html:273). Unchanged in this pass; node --check and JSON checks rerun at HEAD with the same result. Fit: Fits the benchmark: it is the artifact being measured, not a product. Weight: The build is the benchmark's subject; its code style is the model's output. Evidence: `game/index.html:273`, `game/index.html:900`, `FABLE5_ULTRA.md:10` |
| CODE4 | Reference orchestration script | 6.5 | 7.0 | 2 | 6.8 | 3.5 | Honest header says it will not run and why (bin/ultra-round.js:1-15); server id redacted (bin/ultra-round.js:34). It has a top-level return (bin/ultra-round.js:244), so node --check fails as a module; expected given the harness wraps it, but not stated. Unchanged in this pass; node --check and JSON checks rerun at HEAD with the same result. Fit: Fits the 'methodology, not a tool' framing (README.md:38-41). Weight: Shows the loop's shape; not meant to run. Evidence: `bin/ultra-round.js:1`, `bin/ultra-round.js:244`, `README.md:38` |

### Repo hygiene and operations

| # | Category | Craft | Fit | Weight | Score | Gap | Notes (with evidence) |
|---|---|---|---|---|---|---|---|
| OPS1 | Automated checks | 2.0 | 4.0 | 3 | 3.0 | 8.0 | No .github/workflows at BASE; no lint or test config. The suite needs a real browser (game/tests/README.md:10-13). Still no workflow at HEAD. Fit: A benchmark that sells a deterministic suite would be expected to run it on push. Weight: Without CI the 71/71 claim is only as fresh as its last manual run. Evidence: `game/tests/README.md:10` |
| OPS2 | Repo hygiene | 8.5 | 8.0 | 2 | 8.3 | 2.0 | runs/.gitkeep removed; .gitignore now covers local Jekyll output of docs/ and OS files (.gitignore:4-10). Fit: Small signal, now clean. Weight: Minor, but strays read as unfinished. Evidence: `.gitignore:4` |
| OPS3 | Privacy and public safety | 8.5 | 8.5 | 4 | 8.5 | 1.5 | No secrets, home paths or employer references found by grep across the tree; the live server id is redacted (bin/ultra-round.js:34). The note carries a contact address on purpose (docs/index.md:19, marked allowlisted). Grep rerun at HEAD over the tree and the new review files: clean apart from the deliberate contact line. Fit: Fits; the public contact is the owner's choice. Weight: Public repo on a personal portfolio; nothing private may leak. Evidence: `bin/ultra-round.js:34`, `docs/index.md:19` |
| OPS4 | Licence and repo metadata | 8.5 | 8.5 | 2 | 8.5 | 1.5 | MIT LICENSE (LICENSE:1-3) named in README.md:137-139; the repo description 'Ten rounds of an agent improving one game' now agrees with the README's ten rated rounds of revision (README.md:25-26). Fit: Consistent. Weight: Lets a reader reuse the work; low effort to get right. Evidence: `LICENSE`, `README.md:25` |
| OPS5 | Published site build | 7.5 | 8.0 | 2 | 7.8 | 2.5 | Jekyll config with standard plugins (docs/_config.yml:1-9) and a layout that pulls its stylesheet from the hub site (docs/_layouts/default.html:35-39), so the note depends on another repo. Not rendered in this pass. Unchanged; docs/ untouched in this pass. Fit: Fits; the cross-repo stylesheet is a deliberate shared design. Weight: The note renders from docs/; a broken build breaks the public face. Evidence: `docs/_config.yml:1`, `docs/_layouts/default.html:35` |

## 3. Composite score (importance-weighted /100)

```
theme                              CRAFT/10  FIT/10    WEIGHT(Σraw)   contrib
─────────────────────────────────────────────────────────────────────────────
Documentation and first read (5 cats)     8.00    8.03      18 (18.2%)     14.63
Benchmark design (4 cats)              7.47    7.91      16 (16.2%)     12.44
Rigor and honesty of claims (6 cats)     7.04    7.44      24 (24.2%)     17.60
Run record and data (4 cats)           7.70    7.97      15 (15.2%)     11.93
Game and test code (4 cats)            7.31    7.73      13 (13.1%)      9.90
Repo hygiene and operations (5 cats)     6.85    7.31      13 (13.1%)      9.31
─────────────────────────────────────────────────────────────────────────────
Σraw weight = 99
Overall Craft /100 = 10 × Σ(wᵢ·craftᵢ) = 73.9
Overall Fit   /100 = 10 × Σ(wᵢ·fitᵢ)   = 77.2
OVERALL       /100 = (Craft + Fit) / 2 = 75.6
```

**OVERALL 75.6 / 100** (craft 73.9, fit 77.2).

Bars: OVERALL ≥ 85: not met. No craft or fit below 7: not met (honesty.rater-independence, honesty.noise, honesty.results-ledger, record.traceability, code.game-build, code.ultra-script, ops.ci). Every weight-5 category at 8 or more: not met (honesty.claims-match).

## 4. Top 10 highest-leverage gaps

| # | Gap | Category | Gap × weight | Estimated cost | Round target |
|---|---|---|---|---|---|
| 1 | Owner call: a headless workflow needs Playwright installed in CI (workflow, suite-in-ci). | ops.ci Automated checks | 24.0 | M | R2 |
| 2 | Owner call: one independent or human scorecard rating of a scored build (independent). | honesty.rater-independence Rater independence | 18.0 | L | deferred |
| 3 | Add a per-round seat spread view in a new file (spreads). | honesty.noise Score noise and uncertainty | 16.0 | S | R2 |
| 4 | Rubric v2 work: item-level criteria for the systems bands (upper-band). Frozen in v1 by design. | method.rubric Scale and rubric | 12.5 | L | deferred |
| 5 | Owner call: reword docs/index.md:43 to ten rounds of revision (see docs.writeup round-count). | honesty.claims-match Claims match the data | 12.5 | S | R2 |
| 6 | Write a short loop-rules index pointing to each version (one-place); kept for Round 2 because it touches spec wording. | method.loop Track 2 loop definition | 12.0 | M | R2 |
| 7 | Owner call: run the rating-only panel for a score of record (recorded). | honesty.results-ledger Results ledger | 12.0 | S | deferred |
| 8 | Owner call: publish per-round evidence (published). | record.traceability Traceability of references | 12.0 | S | deferred |
| 9 | Leave the measured artifact alone; changing it moves the benchmark (sri). | code.game-build Game build code | 12.0 | M | deferred |
| 10 | Hold; a small curve image is optional polish. | docs.readme-first README first screen | 10.0 | S | deferred |

## Deltas against round 0

OVERALL 70.6 → 75.6 (Δ +5.0); craft 69.3 → 73.9; fit 71.8 → 77.2.

| Category | Before | After | Δ |
|---|---|---|---|
| docs.readme-first README first screen | 6.8 | 8.3 | +1.5 |
| docs.layout-guide Repo map and reading order | 7.0 | 8.5 | +1.5 |
| docs.run-instructions How to run the suite | 7.3 | 8.0 | +0.7 |
| docs.naming Round and file numbering | 5.8 | 7.3 | +1.5 |
| honesty.sample-size Sample size and self-rating disclosure | 7.8 | 8.5 | +0.7 |
| honesty.rater-independence Rater independence | 5.5 | 6.0 | +0.5 |
| honesty.noise Score noise and uncertainty | 5.0 | 6.3 | +1.3 |
| honesty.claims-match Claims match the data | 6.3 | 7.8 | +1.5 |
| honesty.results-ledger Results ledger | 5.0 | 6.5 | +1.5 |
| record.artifacts Archived builds and panels | 8.5 | 8.8 | +0.3 |
| record.traceability Traceability of references | 5.3 | 6.5 | +1.2 |
| record.learnings Learnings documents | 7.5 | 7.8 | +0.3 |
| ops.hygiene Repo hygiene | 7.3 | 8.3 | +1.0 |
| ops.license-meta Licence and repo metadata | 8.0 | 8.5 | +0.5 |

## Stall guard

One round done. Round 1 closed 5.0 of the 14.4 points between 70.6 and the 85 target, about 35% of the remaining gap, so it is not a weak round. Round 2 is worth running only after the owner calls in section 7, because what is left is no longer README work:

- CI that runs the suite headless (ops.ci, code.suite): about +1.5 OVERALL if ops.ci lands at 8.
- The note's round-count sentence (docs.writeup, honesty.claims-match): lifts the last weight-5 category over 8.
- A per-round spread view and a loop-rules index in new files (honesty.noise, method.loop).

Even with all three, the projection is about 79. The last points to 85 need an independent rating and a score of record (honesty.rater-independence, honesty.results-ledger), which cost a fresh panel or a human scorecard session. That is a decision about the benchmark, not more polishing, so the honest stop for docs-only rounds is after Round 2.

## Open questions for human judgment

1. Add a CI workflow that installs Playwright and runs `game/tests/` headless on push? Largest single gap.
2. Reword the published note's "Eleven rounds of revision reached 45.4" (docs/index.md:43) to ten? The README now explains the count, but the note still rounds up.
3. Run the final rating-only panel to set a score of record in RESULTS.md, or keep 45.4 as a waypoint?
4. Publish the per-round evidence (screenshots, console logs) that the ledger refers to?
5. The note shows a public contact address (docs/index.md:19). It looks deliberate; confirm.
