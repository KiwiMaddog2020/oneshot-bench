# Polish: oneshot-bench, round 0 (audit and plan)

*Generated 2026-12-12 by Claude via the Polish protocol (Endenza `plugins/endenza/skills/polish/`).*

## 1. Subject + bar

- **Subject:** the whole oneshot-bench repository at `main` a1de7d8: the frozen benchmark spec, the archived Track 2 run, the deterministic suite, the README and the published note.
- **Project:** oneshot-bench
- **Project objectives (from README.md:3-23):** a long-horizon coding benchmark that asks whether a model can one-shot a Minecraft clone and how far it climbs when iterated; publish one Track 2 run as an honest, checkable record (n=1, self-rated), with a frozen spec and a deterministic suite a stranger can rerun.
- **Bar:** showcase-ready. A hiring reviewer at an AI lab opens the repo cold from the portfolio site. Numeric bars: OVERALL at least 85, no craft or fit below 7, every weight-5 category at 8 or more.
- **Methodology:** three-number rating per category (craft 0-10 with evidence, fit 0-10 against the objectives, importance weight 1-5), importance-weighted composite OVERALL /100, top-10 leverage gaps, sequenced plan.
- **Frozen record rule:** this pass never changes run outputs, scores, panel files, the ledger, the frozen spec, or the published note's numbers. Where a claim reads stronger than the data, the fix is a wording change or a limitations note in the README.
- **What was checked directly:** every file named in the tables was opened. Published scores were compared with `round_mps` in each panel file (`runs/fable-5-ultra-2026-06-10/round-1-panel.json` to `round-11-panel.json`: 30, 33, 35, 37.5, 40, 41.9, 42.8, 43.4, 44.4, 45, 45.4, all matching TRAJECTORY.md). Scorecard item counts (37 core, 33 stretch, 15 wow) match RUBRIC.md. `node --check` passes on `game/tests/suite.js` and the inline script of `game/index.html`. All JSON parses. The suite itself was not run: the rating machine has no browser.

## 2. Per-theme tables

### Documentation and first read

| # | Category | Craft | Fit | Weight | Score | Gap | Notes (with evidence) |
|---|---|---|---|---|---|---|---|
| DOCS1 | README first screen | 7.0 | 6.5 | 5 | 6.8 | 3.5 | Clear what and why (README.md:3-6), two tracks (README.md:10-17), n=1 named (README.md:19-23). No result curve on the page, no limitations list, and 'The note explains' (README.md:22) points to the write-up without a link. Fit: Serves the benchmark goal partly: the reader gets 30 to 45.4 but not the curve, the status of the score, or the caveats in one place. Weight: The portfolio links here; the README is what a hiring reviewer reads first. Evidence: `README.md:3`, `README.md:19`, `README.md:22` |
| DOCS2 | Repo map and reading order | 7.0 | 7.0 | 3 | 7.0 | 3.0 | Layout list covers the spec, loop and learning files (README.md:43-54) but omits docs/ (the published note) and gives no reading order. Fit: A reviewer can find most files, but not where to start or where the published write-up lives in the tree. Weight: Many top-level files; a map decides whether a stranger finds the data. Evidence: `README.md:43`, `docs/index.md` |
| DOCS3 | How to run the suite | 7.0 | 7.5 | 4 | 7.3 | 3.0 | Serve and open commands exist (README.md:32-35, game/tests/README.md:8-19). The page needs network once for three.js from a CDN (game/index.html:273, game/tests/README.md:89-90) and the result is read by hand from the console; the README does not say either. Fit: Close to the goal: a stranger can run it in a browser, but may be surprised by the CDN fetch and the manual read-out. Weight: The suite is the one reproducible part; if it cannot be run the claim of reproducibility is untested. Evidence: `README.md:32`, `game/tests/README.md:8`, `game/index.html:273` |
| DOCS4 | Published write-up | 7.5 | 8.0 | 4 | 7.8 | 2.5 | Plain, careful prose that names n=1 (docs/index.md:36-41) and refuses to call 45.4 a result (docs/index.md:114-120). Title says ten rounds (docs/index.md:2) while the body says eleven rounds of revision reached 45.4 (docs/index.md:38,43); the data has a seed plus ten rated revision rounds (TRAJECTORY.md:9-19). The 5-9% vs 50-70% verification-cost figures (docs/index.md:73-76) have no link to their source file. Fit: Serves the goal well for a general reader; the round-count wording is the one place a careful reviewer would stop. Weight: The write-up is the public face of the repo on the research-notes site. Evidence: `docs/index.md:2`, `docs/index.md:43`, `docs/index.md:73`, `TRAJECTORY.md:19` |
| DOCS5 | Round and file numbering | 5.5 | 6.0 | 2 | 5.8 | 4.5 | runs/.../round-N-panel.json holds the rating of the round N-1 build: round-1-panel.json has round_mps 30, the seed's score (runs/fable-5-ultra-2026-06-10/round-1-panel.json, TRAJECTORY.md:9). CAMPAIGN.md:18 calls the same thing 'round-11 rating, build = round-10 output'. Nothing in the README explains the offset. Fit: A reviewer who checks a score against its panel file will find an off-by-one with no key. Weight: Matters only when a reader cross-checks files; then it decides whether they can. Evidence: `runs/fable-5-ultra-2026-06-10/round-1-panel.json`, `CAMPAIGN.md:18`, `TRAJECTORY.md:9` |

### Benchmark design

| # | Category | Craft | Fit | Weight | Score | Gap | Notes (with evidence) |
|---|---|---|---|---|---|---|---|
| METHOD1 | Scale and rubric | 7.5 | 8.5 | 5 | 8.0 | 2.5 | Anchor bands (RUBRIC.md:15-28), an explicit checklist formula MPS = 10 + 30 x P/122 capped at 43 (RUBRIC.md:32-36) that matches SCORECARD.md's 37/33/15 items (counted), and evidence rules (RUBRIC.md:49-55). Above 43 the credit is judged interpolation with weights 'roughly' set (RUBRIC.md:40-47), and the +/-3 open-dimension modifier is subjective. Fit: Fits the aim of a scale that does not saturate; the judged upper band is where most of this run's scores sit. Weight: Every score in the repo is on this scale; a weak scale makes every number weak. Evidence: `RUBRIC.md:15`, `RUBRIC.md:32`, `RUBRIC.md:40`, `SCORECARD.md:13` |
| METHOD2 | Frozen prompt and provenance | 8.0 | 8.0 | 3 | 8.0 | 2.0 | Frozen with a version rule (PROMPT.md:3-6) and an honest provenance note on how it was forged and what was lost (PROMPT.md:8-13). Output contract is explicit (PROMPT.md:21-28). Fit: Serves cross-model comparison; the provenance note is the kind of detail a reviewer trusts. Weight: The prompt defines Track 1; it matters, but this repo's run is Track 2. Evidence: `PROMPT.md:3`, `PROMPT.md:8`, `PROMPT.md:21` |
| METHOD3 | Protocol and versioning | 7.5 | 7.5 | 4 | 7.5 | 2.5 | Track 1 steps are concrete (PROTOCOL.md:9-24) and era rules are explicit (PROTOCOL.md:34-38). Track 1 scoring is one human for ten minutes (PROTOCOL.md:18-20) with no second rater, and no Track 1 run is logged yet (RESULTS.md:6-7). Fit: Fits the comparability goal on paper; untested until a second run exists. Weight: The protocol is what makes a second model's run comparable. Evidence: `PROTOCOL.md:9`, `PROTOCOL.md:34`, `RESULTS.md:6` |
| METHOD4 | Track 2 loop definition | 7.0 | 7.5 | 4 | 7.3 | 3.0 | Loop steps and exit rules are explicit (FABLE5_ULTRA.md:24-47). The live rules are spread over three files: Loop v2 (FABLE5_ULTRA.md:49-77), v3 adoption (CAMPAIGN.md:94-110) and the test ratchet (game/tests/README.md:41-59). The evidence folder runs/ultra/round-N/ (FABLE5_ULTRA.md:26-27) is not in the repo. Fit: A reviewer can follow v1 but has to assemble v2 and v3 from three places. Weight: The loop is the method the write-up says carries to the next model. Evidence: `FABLE5_ULTRA.md:24`, `FABLE5_ULTRA.md:49`, `CAMPAIGN.md:94`, `game/tests/README.md:41` |

### Rigor and honesty of claims

| # | Category | Craft | Fit | Weight | Score | Gap | Notes (with evidence) |
|---|---|---|---|---|---|---|---|
| HONESTY1 | Sample size and self-rating disclosure | 8.0 | 7.5 | 5 | 7.8 | 2.5 | README states n=1 and self-rating by sibling agents (README.md:20-23); the note repeats it (docs/index.md:36-41). Fit: Disclosed, but the README defers 'what that buys' to the note instead of saying it. Weight: n=1 and self-rating are the two facts that bound every conclusion. Evidence: `README.md:20`, `docs/index.md:36` |
| HONESTY2 | Rater independence | 5.5 | 5.5 | 4 | 5.5 | 4.5 | Panels and probes are agents from the same harness as the builders (FABLE5_ULTRA.md:28-31). Merge rules are careful (median, harsh, ties down: runs/fable-5-ultra-2026-06-10/round-11-panel.json derivation) and an adversarial hunter exists (FABLE5_ULTRA.md:57-59). Only two human checkpoints (HANDS_ON_FINDINGS.md:3,20); one of them moved a score (TRAJECTORY.md:18). Fit: Seat agreement within 0.5 (PROMPT_LEARNINGS.md:47-48) shows consistency, not accuracy; the README does not say that. Weight: Scores from raters of the same family as the builder can share its blind spots. Evidence: `FABLE5_ULTRA.md:28`, `FABLE5_ULTRA.md:57`, `HANDS_ON_FINDINGS.md:3`, `TRAJECTORY.md:18` |
| HONESTY3 | Score noise and uncertainty | 5.0 | 5.0 | 4 | 5.0 | 5.0 | The repo itself estimates ~0.3 MPS of panel noise per delta (PROMPT_LEARNINGS.md:51-53) and records seat spreads (TRAJECTORY.md:15-17), but the README and the curve carry no uncertainty. Deltas of +0.4 and +0.6 (TRAJECTORY.md:16,18,19) sit within about two times that noise. Fit: The plateau claim is still supported by the shape; the size of individual late steps is not. Weight: Late deltas are small; without noise bounds a reader cannot tell signal from wobble. Evidence: `PROMPT_LEARNINGS.md:51`, `TRAJECTORY.md:15`, `TRAJECTORY.md:19` |
| HONESTY4 | Human checkpoint record | 7.5 | 8.5 | 3 | 8.0 | 2.5 | Both sessions are filed with severity and acceptance tests (HANDS_ON_FINDINGS.md:3-18, 27-48) and the override shows in the ledger (TRAJECTORY.md:18). The file is newest-first with two top-level headings (HANDS_ON_FINDINGS.md:1,20), which reads as two documents. Fit: Directly serves the note's Lesson 3. Weight: The human override is the run's most important finding; its record must be clear. Evidence: `HANDS_ON_FINDINGS.md:1`, `HANDS_ON_FINDINGS.md:20`, `TRAJECTORY.md:18` |
| HONESTY5 | Claims match the data | 6.5 | 6.0 | 5 | 6.3 | 4.0 | Every published score matches its panel file (round_mps 30 to 45.4 in runs/fable-5-ultra-2026-06-10/round-1..11-panel.json). But README.md:19-20 says 45.4 came 'over eleven rounds' when the data has a seed plus ten rated revision rounds and an unscored round 11 (TRAJECTORY.md:19-20); the seed is called a one-shot without saying it is the unofficial Track 1 datapoint (FABLE5_ULTRA.md:19-22); 'never saturates' (README.md:6) states a design aim as fact. Fit: The numbers are right; three phrasings round up. Weight: A reviewer who finds one overstated claim discounts the rest. Evidence: `README.md:6`, `README.md:19`, `TRAJECTORY.md:20`, `FABLE5_ULTRA.md:19` |
| HONESTY6 | Results ledger | 5.0 | 5.0 | 3 | 5.0 | 5.0 | RESULTS.md has a header row and no data rows (RESULTS.md:6-7). This is consistent with the run being paused with no score of record (docs/index.md:114-120), but nothing in the README says so. Fit: A stranger reads the empty table as missing work. Weight: The protocol says the score of record lands here; an empty table needs a reason. Evidence: `RESULTS.md:6`, `PROTOCOL.md:29` |

### Run record and data

| # | Category | Craft | Fit | Weight | Score | Gap | Notes (with evidence) |
|---|---|---|---|---|---|---|---|
| RECORD1 | Archived builds and panels | 8.5 | 8.5 | 5 | 8.5 | 1.5 | Every round's build is kept (runs/fable-5-ultra-2026-06-10/round-0-seed.html to round-11.html, all end in </html>, checked), every rating has a JSON panel with a written derivation (round-2-panel.json and others), and the seed response is kept verbatim (seed-response-verbatim.md). round-10-panel-partial.json has no explanation. Fit: Matches the 'failures are the data' aim (README.md:53-54). Weight: The run's failures and builds are the data the note rests on. Evidence: `runs/fable-5-ultra-2026-06-10/round-0-seed.html`, `runs/fable-5-ultra-2026-06-10/round-2-panel.json`, `runs/fable-5-ultra-2026-06-10/seed-response-verbatim.md`, `README.md:53` |
| RECORD2 | Trajectory ledger | 7.5 | 8.0 | 4 | 7.8 | 2.5 | One row per round with lanes, commit and panel notes (TRAJECTORY.md:7-21). The projection-vs-realized column promised in FABLE5_ULTRA.md:62-64 and CAMPAIGN.md:82-83 is not there. Fit: Serves the curve claim directly. Weight: The curve is the headline result. Evidence: `TRAJECTORY.md:7`, `FABLE5_ULTRA.md:62`, `CAMPAIGN.md:82` |
| RECORD3 | Traceability of references | 5.0 | 5.5 | 3 | 5.3 | 5.0 | TRAJECTORY.md commit hashes (TRAJECTORY.md:9-21) do not exist in this repo: the GitHub commits API returns 'No commit found' for 4cf885f, 407e6bf and e0352e6. The evidence folder runs/ultra/round-N/ (FABLE5_ULTRA.md:26-27) and rubrics/ (CAMPAIGN.md:101-102) are not published. Fit: The record is internally consistent, but outside references dangle without a note. Weight: A reviewer who follows a reference and hits nothing loses trust. Evidence: `TRAJECTORY.md:9`, `FABLE5_ULTRA.md:26`, `CAMPAIGN.md:101` |
| RECORD4 | Learnings documents | 7.5 | 7.5 | 3 | 7.5 | 2.5 | Each learning cites where it was taught (PROMPT_LEARNINGS.md:18-39). Its trajectory snapshot stops at round 9 with 'r9 panel pending' (PROMPT_LEARNINGS.md:104-107). CAMPAIGN.md is dense planner shorthand (CAMPAIGN.md:26-46). Fit: Useful to a careful reader; the stale snapshot can confuse. Weight: The learnings are what the write-up claims carries forward. Evidence: `PROMPT_LEARNINGS.md:18`, `PROMPT_LEARNINGS.md:104`, `CAMPAIGN.md:26` |

### Game and test code

| # | Category | Craft | Fit | Weight | Score | Gap | Notes (with evidence) |
|---|---|---|---|---|---|---|---|
| CODE1 | Deterministic suite | 8.0 | 8.0 | 5 | 8.0 | 2.0 | 71 ordered assertions (counted in game/tests/suite.js), FNV-1a world fingerprint (game/tests/suite.js:100), honest known boundaries (game/tests/README.md:79-94). node --check passes. Not run in this pass: no browser on the rating machine. Fit: Serves the reproducibility claim; nothing runs it automatically. Weight: It is the only part a stranger can rerun; the README leans on it. Evidence: `game/tests/suite.js:100`, `game/tests/README.md:79` |
| CODE2 | Feature ledger and probe map | 8.0 | 7.5 | 3 | 7.8 | 2.5 | FEATURES.json has 142 entries, 92 suite-covered, with conventions in _meta (game/tests/FEATURES.json); PROBE_MAP.json has 15 areas and a quirks list (game/tests/PROBE_MAP.json). All 142 are marked passes, some on best-effort backfill (FEATURES.json _meta.conventions). Fit: Fits; a reader may not know that passes on non-suite items rests on panel or human evidence. Weight: Supports the test ratchet claim. Evidence: `game/tests/FEATURES.json`, `game/tests/PROBE_MAP.json` |
| CODE3 | Game build code | 6.0 | 8.0 | 3 | 7.0 | 4.0 | Single 2152-line file with one 153 KB inline script that passes node --check; terse names and packed lines (game/index.html:900-910; 17 lines over 300 chars). Single-file is required by the contract (FABLE5_ULTRA.md:10-12). three.js loads from a CDN without an integrity hash (game/index.html:273). Fit: Fits the benchmark: it is the artifact being measured, not a product. Weight: The build is the benchmark's subject; its code style is the model's output. Evidence: `game/index.html:273`, `game/index.html:900`, `FABLE5_ULTRA.md:10` |
| CODE4 | Reference orchestration script | 6.5 | 7.0 | 2 | 6.8 | 3.5 | Honest header says it will not run and why (bin/ultra-round.js:1-15); server id redacted (bin/ultra-round.js:34). It has a top-level return (bin/ultra-round.js:244), so node --check fails as a module; expected given the harness wraps it, but not stated. Fit: Fits the 'methodology, not a tool' framing (README.md:38-41). Weight: Shows the loop's shape; not meant to run. Evidence: `bin/ultra-round.js:1`, `bin/ultra-round.js:244`, `README.md:38` |

### Repo hygiene and operations

| # | Category | Craft | Fit | Weight | Score | Gap | Notes (with evidence) |
|---|---|---|---|---|---|---|---|
| OPS1 | Automated checks | 2.0 | 4.0 | 3 | 3.0 | 8.0 | No .github/workflows at BASE; no lint or test config. The suite needs a real browser (game/tests/README.md:10-13). Fit: A benchmark that sells a deterministic suite would be expected to run it on push. Weight: Without CI the 71/71 claim is only as fresh as its last manual run. Evidence: `game/tests/README.md:10` |
| OPS2 | Repo hygiene | 7.0 | 7.5 | 2 | 7.3 | 3.0 | .gitignore has two entries (.gitignore:1-2) and does not cover the Jekyll build output of docs/ or OS files; runs/.gitkeep sits in a folder that already has files. Fit: Little effect on the goal. Weight: Minor, but strays read as unfinished. Evidence: `.gitignore:1`, `runs/.gitkeep` |
| OPS3 | Privacy and public safety | 8.5 | 8.5 | 4 | 8.5 | 1.5 | No secrets, home paths or employer references found by grep across the tree; the live server id is redacted (bin/ultra-round.js:34). The note carries a contact address on purpose (docs/index.md:19, marked allowlisted). Fit: Fits; the public contact is the owner's choice. Weight: Public repo on a personal portfolio; nothing private may leak. Evidence: `bin/ultra-round.js:34`, `docs/index.md:19` |
| OPS4 | Licence and repo metadata | 8.0 | 8.0 | 2 | 8.0 | 2.0 | MIT LICENSE present (LICENSE:1-3) and named in the README (README.md:56-58); description, homepage and topics are set on GitHub. Fit: Fits. Weight: Lets a reader reuse the work; low effort to get right. Evidence: `LICENSE`, `README.md:56` |
| OPS5 | Published site build | 7.5 | 8.0 | 2 | 7.8 | 2.5 | Jekyll config with standard plugins (docs/_config.yml:1-9) and a layout that pulls its stylesheet from the hub site (docs/_layouts/default.html:35-39), so the note depends on another repo. Not rendered in this pass. Fit: Fits; the cross-repo stylesheet is a deliberate shared design. Weight: The note renders from docs/; a broken build breaks the public face. Evidence: `docs/_config.yml:1`, `docs/_layouts/default.html:35` |

## 3. Composite score (importance-weighted /100)

```
theme                              CRAFT/10  FIT/10    WEIGHT(Σraw)   contrib
─────────────────────────────────────────────────────────────────────────────
Documentation and first read (5 cats)     6.94    7.08      18 (18.2%)     12.83
Benchmark design (4 cats)              7.47    7.91      16 (16.2%)     12.44
Rigor and honesty of claims (6 cats)     6.33    6.25      24 (24.2%)     15.30
Run record and data (4 cats)           7.33    7.57      15 (15.2%)     11.32
Game and test code (4 cats)            7.31    7.73      13 (13.1%)      9.90
Repo hygiene and operations (5 cats)     6.54    7.15      13 (13.1%)      9.01
─────────────────────────────────────────────────────────────────────────────
Σraw weight = 99
Overall Craft /100 = 10 × Σ(wᵢ·craftᵢ) = 69.3
Overall Fit   /100 = 10 × Σ(wᵢ·fitᵢ)   = 71.8
OVERALL       /100 = (Craft + Fit) / 2 = 70.6
```

**OVERALL 70.6 / 100** (craft 69.3, fit 71.8).

Bars: OVERALL ≥ 85: not met. No craft or fit below 7: not met (docs.readme-first, docs.naming, honesty.rater-independence, honesty.noise, honesty.claims-match, honesty.results-ledger, record.traceability, code.game-build, code.ultra-script, ops.ci). Every weight-5 category at 8 or more: not met (docs.readme-first, honesty.sample-size, honesty.claims-match).

## 4. Top 10 highest-leverage gaps

| # | Gap | Category | Gap × weight | Estimated cost | Round target |
|---|---|---|---|---|---|
| 1 | Owner call: a headless workflow needs Playwright installed in CI (workflow, suite-in-ci). | ops.ci Automated checks | 24.0 | M | R2 |
| 2 | State the noise estimate in the limitations (stated); a spread column is Round 2 (spreads). | honesty.noise Score noise and uncertainty | 20.0 | S | R1 |
| 3 | Reword the three README claims (wording); scores untouched. | honesty.claims-match Claims match the data | 20.0 | S | R1 |
| 4 | Disclose in the limitations (disclosed); an independent rating is an owner call (independent). | honesty.rater-independence Rater independence | 18.0 | L | R1 |
| 5 | Add the curve with sources (curve), a limitations section (limits) and a plain status line (status). | docs.readme-first README first screen | 17.5 | S | R1 |
| 6 | Explain in the README (explained); a score of record needs the final rating panel (recorded), an owner call. | honesty.results-ledger Results ledger | 15.0 | S | R1 |
| 7 | Note the dangling references in the README (noted); publishing evidence is an owner call (published). | record.traceability Traceability of references | 15.0 | S | R1 |
| 8 | Rubric v2 work: item-level criteria for the systems bands (upper-band). Frozen in v1 by design. | method.rubric Scale and rubric | 12.5 | L | deferred |
| 9 | Spell out what the run cannot show in the limitations section (bounds). | honesty.sample-size Sample size and self-rating disclosure | 12.5 | S | R1 |
| 10 | State prerequisites and the read-out in the README (prereqs). | docs.run-instructions How to run the suite | 12.0 | S | R1 |

## 5. Sequenced plan to 10/10

- **Round 1 (this pass, docs only, one slot):**
  - Slot α, README: add a status line, the full curve with its source files, a limitations section (n=1, same-family raters, ~0.3 noise per delta, unofficial seed, no score of record, dangling commit and evidence references, injected-input gap), a key that maps build files to panel files, suite prerequisites (browser, one-time CDN fetch, where the result appears), a reading order, and docs/ in the layout. Reword three claims: the round count, the seed's status, and "never saturates". Closes docs.readme-first (curve, limits, status), docs.layout-guide, docs.run-instructions (prereqs), docs.naming (key), honesty.sample-size (bounds), honesty.rater-independence (disclosed), honesty.noise (stated), honesty.claims-match (wording), honesty.results-ledger (explained), record.artifacts (partial-explained), record.traceability (noted), record.learnings (dated), ops.license-meta (desc-match).
  - Slot β, hygiene: remove `runs/.gitkeep`, extend `.gitignore` for Jekyll output and OS files. Closes ops.hygiene.
- **Round 2 (needs owner calls first):**
  - Slot α, CI: a workflow that serves `game/` and runs the suite headless in Chromium, failing on any red assertion (ops.ci, code.suite automated). Needs Playwright installed in CI.
  - Slot β, uncertainty: a curve view with per-round seat spread drawn from the panel files, in a new file beside TRAJECTORY.md, not in it (honesty.noise spreads).
  - Slot γ, loop rules index: one page that points to loop v1, v2 and v3 rules with dates (method.loop one-place).
  - After α lands: the note's round-count wording and the cost-figure source link (docs.writeup), if the owner wants the published page edited.
- **Deferred / out of scope:**
  - method.rubric upper-band criteria, method.prompt checksum, method.protocol second rater: Rubric and Protocol v1 are frozen; these are v2 era decisions.
  - honesty.rater-independence independent rating and honesty.results-ledger score of record: need a fresh rating panel or a human scorecard session, which costs tokens or owner time.
  - record.traceability published evidence: per-round screenshots and logs live outside this repo; publishing them is the owner's call.
  - record.trajectory projection column, honesty.human-override score effects, code.feature-ledger evidence links: these files are run records or append-only ledgers.
  - code.game-build and code.ultra-script: the build is the measured artifact and the script is published verbatim; editing either would move the benchmark or the record.
  - ops.site-build: nothing here touches docs/.

## 6. Cost estimate

| Round | Slots | Tokens | Wall time | Human time |
|---|---|---|---|---|
| Round 1 (docs and hygiene) | 1 | ~40k | ~30 min | ~10 min PR review |
| Round 2 (CI, spread view, loop index) | 3 | ~80k | ~90 min | ~20 min review plus the Playwright decision |
| To 9.0+ | adds an independent rating and a score-of-record panel | ~2-3M (one full panel, per CAMPAIGN.md:87-92) | a day | ~1 hour of play |

A 10/10 on every category is not cost-effective here: rater independence and sample size are bounded by n=1 by design, and the measured build should not be edited.

## 7. Open questions for human judgment

1. CI: add a workflow that installs Playwright in CI to run the suite headless? It is the largest single gap (ops.ci).
2. The published note says "Eleven rounds of revision reached 45.4" (docs/index.md:43) while the title says ten and the ledger has a seed plus ten rated revision rounds. Reword on the site?
3. Score of record: run the final rating-only panel and fill RESULTS.md, or leave the run paused with 45.4 as a waypoint?
4. Publish the per-round evidence (screenshots, console logs) that TRAJECTORY.md and FABLE5_ULTRA.md refer to?
5. The note carries a public contact address (docs/index.md:19). It looks deliberate; confirm it should stay.

## 8. Honesty checklist

- [x] Every CRAFT grade cites at least one specific piece of evidence
- [x] Every FIT grade cites the project objective it serves (or fails to serve)
- [x] Every WEIGHT has a one-line justification tied to the objectives (not uniform 3s)
- [x] OVERALL /100 is shown WITH its arithmetic and is NOT a round ten
- [x] Zero forbidden filler phrases (grep run before commit)
- [x] At least one weakness per theme that's not at 10/10
- [x] Calibrated against THIS project's stated bar, not generic best practices
- [x] No flattery without evidence
- [x] Plan includes both LOW-COST wins (Round 1) and HARD categories (deferred)
