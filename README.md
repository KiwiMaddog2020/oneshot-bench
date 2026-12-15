# oneshot-bench

A long-horizon coding benchmark. The question behind it: can a model one-shot a
Minecraft clone, and how far can it climb when you let it iterate? Scores run on
a single brutal scale (RUBRIC.md) where 100 is the actual game and a strong
one-shot lands near 30. The scale is designed so the benchmark does not
saturate; that is a design aim, not yet tested across models.

The write-up lives at **https://kiwimaddog2020.github.io/oneshot-bench/**
(source: `docs/index.md`).

**Status:** paused. The Track 2 run below stopped mid-way through a v3 harness
rebuild. 45.4 is the last rated score, a waypoint, not a score of record, so
RESULTS.md has no rows yet.

## Two tracks

- **Track 1, classic one-shot.** One frozen prompt (PROMPT.md), one response, no
  tools, no fixes. Sudden death: attempt-1 is the score of record. Measures raw
  single-response capability, cross-model and cross-year.
- **Track 2, ultra.** The same scale, but the model iterates under
  orchestration round after round until it stops improving. The loop changed
  twice during the run; LOOP.md points to the text of each version. The
  round-by-round curve is in TRAJECTORY.md.

This repo is one Track 2 run, on Fable 5 (1M context): a seed one-shot at MPS 30
climbing to 45.4 after ten rated rounds of revision, then paused mid-way through
a v3 harness rebuild. The marathon is `n = 1` (one task, one model), self-rated
by sibling agents with periodic human checkpoints that outrank them. The
limitations below say what that buys and what it does not.

## Results at a glance

MPS per round, as recorded in TRAJECTORY.md:

| Round | 0 (seed) | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| MPS | 30 | 33 | 35 | 37.5 | 40 | 41.9 | 42.8 | 43.4 | 44.4 | 45.0 | 45.4 |

![MPS by build round, rising from 30 at the seed to 45.4 at round 10 and
flattening after round 5; the five judge seats span 7 points on the seed and
under 1.5 points from round 5 on](figures/mps-curve.svg)

Each number is the `round_mps` of a panel file in
`runs/fable-5-ultra-2026-06-10/` (see "Reading the run record" below). Round 9
includes a -0.5 human override after a hands-on session (HANDS_ON_FINDINGS.md).
Round 11 was built (`runs/fable-5-ultra-2026-06-10/round-11.html`) but never
rated. The gain per round falls from +3 to +0.4, which is the plateau the loop
was built to detect.

## Limitations

Read every number above with these in mind.

- **One run.** One task, one model, one trajectory. Nothing here is a
  leaderboard, and the curve's shape may not hold for another task or model.
- **Same-family raters.** The judge panels, probes and builders are agents in
  the same harness (FABLE5_ULTRA.md, steps 2-4). Seats agreeing within half a
  point (PROMPT_LEARNINGS.md) shows they are consistent, not that they are
  right. Only two human play sessions checked their work, and the first found a
  broken camera that nine rounds of agent checks had missed.
- **Noise.** The run's own estimate is about 0.3 MPS of panel noise per delta
  (PROMPT_LEARNINGS.md, planning-layer learnings). The late gains of +0.4 to
  +0.6 are within about twice that noise, so single late steps are weak
  evidence; the overall flattening is stronger. NOISE.md lists how far the five
  judge seats spread in each paneled round (median standard deviation 0.52
  MPS, largest 2.42 on the seed).
- **The seed is unofficial.** Round 0 was produced inside the orchestration by
  a workflow agent, so it is an unofficial Track 1 datapoint
  (FABLE5_ULTRA.md, "Seed"). No official Track 1 run is logged.
- **No score of record.** The protocol reserves the final number for a fresh
  rating-only panel that has not run. RESULTS.md is empty for that reason.
- **Injected input.** Agents verified play through a test hook, not the real
  mouse and keyboard path. The run's own estimate puts that blind spot at about
  12 to 14 checklist points (CAMPAIGN.md, "Standing debts").
- **References outside this repo.** The commit hashes in TRAJECTORY.md, and the
  `runs/ultra/round-N/` evidence folders and `rubrics/` folder named in the loop
  files, belong to the private working repository and are not published here.
  The archived builds and panel files in `runs/` are the published record.

## What you can run, and what you cannot

- **The deterministic suite is reproducible.** `game/tests/` holds 71 ordered
  assertions that drive the build through a test hook on a fixed seed, in about
  six seconds, with no model in the loop. Serve `game/` and open
  `?test=1&suite=1`; see `game/tests/README.md`.

  ```bash
  cd game && python3 -m http.server 8911
  # then open http://localhost:8911/?test=1&suite=1 and read window.__suiteResult
  # -> {pass: 71, fail: 0, total: 71, world_hash: "911b6032", ms: ~6000}
  ```

  Or headless, from the repository root, with Node 18 or newer and the
  `playwright` package with its Chromium (not committed here; install them
  where you run it):

  ```bash
  node game/tests/run-headless.cjs   # exits 0 only when every assertion passes
  ```

  CI runs that command on every push and pull request
  (`.github/workflows/checks.yml`), along with `bin/check-records.py`, which
  checks that the JSON parses, that the frozen spec and run files match
  `SHA256SUMS`, that NOISE.md and the curve are current, that every
  TRAJECTORY.md score matches its panel file, and that links between the
  guide pages resolve.

  For the manual route you need desktop Chrome (or another Chromium browser)
  and a network connection the first time, because the build loads three.js
  from a CDN (`game/index.html`, line 273). Read the result in the developer
  console: type `window.__suiteResult`, or look for the final `SUITE PASS x/y`
  line. Run it on a fresh page only; the suite changes the world as it goes.

  In a container that cannot reach the CDN, `node bin/run-suite.js` runs the
  same suite headless with Playwright, serving three.js from the npm tarball of
  the same version.

- **The one-shot gate is scripted too.** `bin/oneshot-gate.js` checks a Track 1
  response against the output contract and runs an automated boot gate in
  headless Chromium (no model judge). Unit tests: `node --test bin/tests/*.test.js`.
  It is a proxy for the boot gate, not a substitute for ten minutes of play.

- **The orchestration is not.** `bin/ultra-round.js` is the actual workflow
  script for one round, published as a reference so the loop shape is legible. It
  runs against a private multi-agent harness and a browser-preview MCP, so it is
  not a clone-and-run program. It is here as methodology, not as a tool.

## Reading the run record

- Build files: `runs/fable-5-ultra-2026-06-10/round-N.html` is the build at the
  end of round N (`round-0-seed.html` is the seed). `game/index.html` is the
  later v3 retrofit build, which has not been rated.
- Panel files: `round-N-panel.json` holds the rating that produced the score of
  the round N-1 build. So `round-1-panel.json` scores the seed (30) and
  `round-11-panel.json` scores the round 10 build (45.4).
  `round-10-panel-partial.json` is a rating saved when an earlier attempt at
  that step stopped at the planner, before any build lanes ran;
  `round-10-panel.json` is the complete record.
- CAMPAIGN.md counts ratings, not builds, so its "round-11 rating" is the rating
  of the round 10 build. The write-up's "eleven rounds" counts the same way:
  eleven ratings, the seed's included, of which ten scored revised builds.
- The loop files are dated records. A snapshot inside them, such as the
  trajectory list at the end of PROMPT_LEARNINGS.md, is as of its date.

Suggested first read: this README, the write-up, TRAJECTORY.md, then
HANDS_ON_FINDINGS.md and RUBRIC.md.

## Layout

- `PROMPT.md`, `RUBRIC.md`, `SCORECARD.md`, `PROTOCOL.md`: the frozen benchmark
  spec. Editing any of them starts a new results era. `SHA256SUMS` publishes
  their hashes and those of every file in `runs/`.
- `RESULTS.md`: the results ledger, one row per score of record (empty for now).
- `FABLE5_ULTRA.md`: the Track 2 loop (rate, plan, build, verify, checkpoint).
  `LOOP.md`: an index to the v1, v2 and v3 loop rules across the run files.
- `TRAJECTORY.md`: the round-by-round curve, one row per round. `NOISE.md`:
  the judge-seat spread behind each paneled score; `figures/mps-curve.svg`:
  the curve above (both generated).
- `PROMPT_LEARNINGS.md`, `CAMPAIGN.md`, `HANDS_ON_FINDINGS.md`: what the marathon
  taught, the persistent plan, and the human play sessions that outranked the
  agents.
- `game/`: the living single-file build. `game/tests/`: the deterministic suite,
  its feature ledger (`FEATURES.json`) and probe map (`PROBE_MAP.json`).
- `bin/ultra-round.js`: the reference script for one round (not runnable here).
  `bin/seat-spread.py` writes NOISE.md and the curve; `bin/check-records.py`
  runs the record checks. `game/tests/run-headless.cjs` runs the suite in
  headless Chromium.
- `.github/workflows/checks.yml`: CI for the record checks and the suite.
- `runs/`: archived artifacts, one folder per run, kept verbatim including the
  broken rounds. On a benchmark, the failures are the data.
- `docs/`: the source of the published write-up (GitHub Pages).
- `.github/polish/`: a repository review (Polish rating and dossier); not part
  of the benchmark.

## License

MIT (see LICENSE).
