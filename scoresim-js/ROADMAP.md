# ScoreSim — Roadmap

Status key: 🔲 not started · 🟡 in design · ✅ done

This document tracks planned changes to the vanilla JS port (`scoresim-js/`).
Findings from the engine audit are recorded under each item so decisions can be made with the data in front of us.

---

## Baseline (current state, measured)

Measured with `createMatchEngine` over 3,000 matches per row, crowd = 0, morale = 2/2, tactics = 1/1:

| Strength (H/A) | Home win | Draw | Away win | Avg total goals | Avg shots (both) |
|---|---|---|---|---|---|
| 30/70 | 8.4% | 20.5% | 71.1% | 2.49 | 26.8 |
| 40/60 | 18.2% | 27.4% | 54.4% | 2.18 | 26.8 |
| 45/55 | 26.0% | 26.9% | 47.1% | 2.23 | 26.6 |
| 50/50 | 34.1% | 29.2% | 36.6% | 2.07 | 25.4 |
| 55/45 | 47.5% | 27.6% | 24.9% | 2.18 | 26.6 |
| 60/40 | 55.2% | 26.3% | 18.5% | 2.25 | 26.5 |
| 70/30 | 72.2% | 19.6% | 8.2% | 2.47 | 26.6 |

### Observations

1. **Strength is not symmetric at 50/50.** With no crowd bonus, the away side wins 36.6% and the home side 34.1%. The gap is about 2.5 points on 3,000 matches, roughly 2 standard errors, so it needs confirming with a larger run. Probable causes to check: home-only crowd and morale terms, and the order of the shot and foul rolls. The earlier docs note about a "mild home edge" was based on the default crowd setting and should be treated as unverified.
2. **Goal totals sit below real-world averages.** The average is about 2.1–2.5 goals per match. Top-flight football is around 2.6–2.8. Item 3 covers making this tunable.
3. **Strength is not clamped.** `createMatchEngine({homeStrength: 90, awayStrength: 90})` is accepted without complaint and produces inflated goal chances. Nothing validates that the pair sums to 100 or that each value is within 30–70.
4. **Custom strength is only reachable through code.** The UI offers the seven fixed buckets. Arbitrary values would need the editor (item 6) or the options page (item 3).
5. **Extremes are very lopsided.** At 30/70 the stronger side wins 71% of matches, which is a large swing for a linear strength input. Strength needs a nonlinear mapping to win probability (item 5).
6. **Morale is unbounded.** It rises on every shot on target and every goal, and the red-card and possession paths move it proportionally. Over a long match it can grow well beyond the 0–4 setup range, which quietly inflates the goal formula `(strength + morale + crowd) / 100`.

---


## Current status (latest)

### Completed
- ✅ **Morale clamp and decay** (item 4): morale bounded 0–10, decays 2%/minute toward setup value.
- ✅ **Strength normalisation** (part of item 5): custom strengths are converted to shares; 10.93/7.31 now behaves like its 60/40 equivalent.
- ✅ **Continuous tactics formula**: removes the discontinuity at equal tactics; symmetric.
- ✅ **Shot-volume mapping** (sqrt share, option B): softens the underdog's shot share.
- ✅ **50/50 asymmetry** investigated: noise, confirmed by mirror tests on fresh seeds.
- ✅ **Possession one-way ratchet fixed**: away gains were silently discarded, pushing home possession to ~71% at 50/50. Possession is now a single shared value moving both directions.
- ✅ **Possession → shots coupling**: natural-log modifier on shot probability (50% = 1.0x, range ~0.69–1.14x). Shots now correlate with possession.
- ✅ **Calibration to locked targets** (item 5, 70/30 matchup).
- ✅ **Goal-rate presets** (new, replaces the single goal-rate setting): low / medium / high, all inside locked bands.

### Locked calibration targets (agreed)
| Target | Band | Status |
|---|---|---|
| 70/30 favourite win | 63–68% | met (low preset 63.6–64.0%) |
| 70/30 underdog win | 13–17% | met (low preset 13.4–13.7%) |
| 50/50 home/away symmetry | within noise | met (gap under 1 point, mirror tests) |

### Goal-rate presets (measured)
Each preset was checked on fresh seeds (30,000 matches) against the locked bands. The divisor and floor trade off: a lower divisor raises goal totals and the favourite's share, and a higher floor lifts the underdog and goals together.

| Preset | Divisor | Floor | 50/50 goals/match | 70/30 favourite | 70/30 underdog | Status |
|---|---|---|---|---|---|---|
| low | 1.25 | 0.25 | 2.39 | 66.4% | 13.7% | in band |
| medium | 1.15 | 0.27 | 2.56 | 67.1% | 13.7% | in band |
| high | 1.08 | 0.31 | 2.73 | 66.1% | 15.3% | in band |

Real-world reference (top-flight football): about 2.6–2.8 goals per match, so **medium** and **high** sit at or near that range, while **low** sits below it. Goal rate is now a user-facing option, not a fixed value.

**Default preset: medium** (set by agreement). Its 50/50 goal average (2.56) is just below the 2.6–2.8 real-world reference but within the acceptable band.

### Deferred
- **Non-neutral settings** (crowd support, morale extremes, tactics extremes): not yet measured against the locked bands. Deferred by agreement.
- **Balanced goal average as a todo** (balance suite): will be promoted to a test once a preset is chosen as the default.
- **Known data gaps**: Omonia 29is Maiou has no logo; FIFA ranks 14 and 82 are each shared by two nations.

## Roadmap items

### 1. ✅ Display RNG seed with result (reproducibility)
**Done.** `ui.js:350` displays `$('#sbSeed').textContent = 'Seed ${seed}';`. Engine accepts injectable `rng` (mulberry32). Pre-match random values (crowd, morale, tactics, venue) are drawn from the same seeded stream via `drawSetupChoices()`.

### 2. 🔲 Test suite
- Node-based tests using the built-in `node:test` module (Node 18+), with no framework dependency, in `scoresim-js/tests/`.
- Coverage targets:
  - Strength derivation buckets (club and nation branches, boundary values).
  - Engine invariants: scores never negative, possession sums to 100, no player gets more than two yellows, sent-off players are removed from the lineup, every match finishes, second-leg aggregate logic, and penalty shootouts always produce a winner.
  - Seeded determinism: the same seed gives an identical result.
  - Regression checks for each bug listed in `docs.html`.
  - Statistical tests with tolerance bands (e.g. a 50/50 home win rate within a range over N seeded runs) to catch balance regressions.
- Write this before items 4–11 so changes can be checked against the baseline table above.

### 3. 🔲 Config options page
- A separate `config.html` with inputs for tunable constants, saved to `localStorage` and loaded by the engine at construction.
- Candidate constants, grouped:
  - **Goal rate:** goal-chance divisor (`1.5 + rand`), shot accuracy range (0.1–0.5).
  - **Discipline:** yellow probability (1/7), straight red probability (1/500), post-red strength penalty (15%).
  - **Shots and fouls:** potential shots scaling (`/90`), potential fouls base (20–27).
  - **Morale:** per-shot and per-goal morale increments, and a cap.
  - **Clock:** injury-time range, half-time length.
- Include a "reset to defaults" button and a live preview (run N simulations, show average goals and win/draw/loss) so users can see the effect of a change.
- Store the config used with each match, so a seed plus config reproduces the result (ties into item 1).

### 4. ✅ Clamp / bound morale — DONE
- `MORALE_LIMITS = { MIN: 0, MAX: 10, DECAY: 0.02 }` in `engine.js`.
- `clampMorale()` enforces bounds on every write via `addMorale()`.
- `decayMorale()` pulls morale a small fraction of the way back to its setup value each minute.
- No further work needed unless observation 6 (morale unbounded) shows issues after more play.


### 5. 🔲 Strength input handling and probability balance
- Replace the linear `strength / 100` usage with a documented mapping from relative strength to match probabilities. Target real-world calibration, so that a 70/30 match does not give the weaker side only 8%.
- Add validation: values must be within a declared range, and the pair must sum to 100 or be normalised by the engine.
- Fix the 50/50 home/away asymmetry from Observation 1 before tuning anything else, then re-measure with 20,000+ matches.
- Deliverable: a calibration table (target vs. measured win/draw/loss for each bucket), kept in `docs.html`.

### 6. 🔲 In-browser team and lineup editor
- An editor page to create and edit custom teams: name, logo URL, venue, strength, morale and squad.
- Squad: 11 starters plus substitutes, each with name, position and goalscoring weight (item 11).
- Storage: `localStorage`, with import and export as JSON files, so custom teams can be shared without a server.
- Validation: exactly 11 starters, at least one goalkeeper, unique names, and a sensible positional split.

### 7. 🔲 Substitution logic
- Trigger points: half time, after a goal, after a red card, and late in the game.
- Decision inputs:
  - **Score state:** a losing side is more likely to bring on attacking players, and a winning side defensive ones.
  - **Game time:** substitutions become more likely after about the 60th minute, within a fixed number of windows (3 in most modern competitions).
  - **Tactical approach:** the team's tactics setting (defensive to attacking) changes which positions are chosen. Example: when losing at half time, an attacking team is more likely to bring on a forward for a midfielder or defender.
- Engine effects: the substitute replaces a player in the lineup, a substitute's goal weight applies once they are on, and the event is logged for the UI.
- Open questions: maximum number of substitutions, whether injuries are modelled, and whether bench quality should depend on squad depth.

### 6a. 🔲 Investigate lopsided possession
- Observed in testing: possession splits can be very lopsided (e.g. 85/15 or close to it) even when strengths are close, which looks unrealistic.
- Likely causes to check: the possession step (`Math.round(rand() × 1.4)`) is almost always 0 or 1, so drift is random-walk-like and can reach the 15–85 clamp; the adjuster only applies when strengths differ by a threshold; and the clamp is reached without any reversion.
- Plan: measure the possession distribution (mean, spread, share of matches hitting the clamp) at balanced and mismatched strengths, then decide whether to add mean reversion or change the step size. Possession affects foul counts and so indirectly card-driven strength loss, so re-check the balance bands after any change.

### 7a. 🔲 Sample team rosters (test data)
- Owner to supply rosters for the sample teams in `data/sample-teams.js` (currently strength and group only).
- Each roster: 11 starters and substitutes, with name and position (GK, DF, MF, FW), and optionally a goalscoring weight per player (item 11).
- Once supplied, the sample file gains `players` arrays and the engine uses them instead of the generic squad. Rosters are needed before substitution logic (item 7) and goalscorer weighting (item 11) can be tested with real names.

### 8. ✅ Investigate shot conversion / on-target rates — DONE
- Shot→goal conversion raised toward real-world ~10-12% by adjusting `goalDivisor`/`goalChanceFloor`.
- Changes applied to `GOAL_RATE_PRESETS` in `js/engine.js`:
  - low: 1.4/0.225 → **1.25/0.25**, shot→goal 8.5% → **9.3%**, goals 2.19 → **2.39**
  - medium: 1.2/0.25 → **1.15/0.27**, shot→goal 9.6% → **10.0%**, goals 2.46 → **2.56**
  - high: 1.1/0.3 → **1.08/0.31**, shot→goal 10.4% → **10.6%**, goals 2.68 → **2.73**
- On-target rate unchanged at ~29.7% (matches real-world ~30–40%).
- All locked bands still satisfied (70/30 favourite 63–68%, underdog 13–17%).
- All goal-rate and balance tests pass (goal-rate calibration todo removed).

### 9. ✅ Red card morale and scoring chance impact — DONE
- Strength reduction: 9% → 15% (`engine.js:337`).
- Morale adjustment: random ±15% → weighted random with baseline −5% ± 10% (range −15% to +5%) (`engine.js:340,345`). A team can still be fired up by a red card, but the skew is negative.
- Verified via 30,000-match simulation: pre-red goals/match = 1.796 vs post-red goals/match = 1.049 (~42% drop).
- All 99 existing tests pass.

### 10. 🔲 Extra time and penalty shootout controls
- Add "use extra time" and "use penalties" toggle switches to the main match page.
- When "use extra time" is off, matches tied after 90+ injury time go directly to full time (no extra time).
- When "use penalties" is off, tied matches after extra time are recorded as draws rather than penalty shootouts.
- Engine already supports `MATCH_STATUS.EXTRA_TIME` and `MATCH_STATUS.PENALTIES` (`engine.js` lines 114-122, `runPenaltyShootout()` at line 427). The change is primarily in `ui.js` to expose these as user-configurable options.
- Tie into the existing seed mechanism so toggles are reproducible with a given seed.

### 11. 🔲 Goalscorer weighting as a player property
- Add a `goalWeight` (or `scoringShare`) field to each player. The current behaviour is equivalent to every outfield player having weight 1 (`randomOutfieldScorer()` at `engine.js:322` picks uniformly).
- Scorer selection becomes a weighted random draw over the players on the pitch. Goalkeepers default to weight 0 but can be configured.
- **Open question: substitutes.** If weights are per player, a substitute's weight only counts after they come on, so total weight on the pitch changes during a match. Options:
  - (a) Use only on-pitch weights, renormalised each time. Simple and realistic.
  - (b) Use a team-level scoring rate that is split across on-pitch players by weight. Keeps the goal rate stable when substitutions happen.
  - (c) Give substitutes a reduced weight for their first minutes.
- Recommendation: (b), so a substitution changes who scores but not how often the team scores.
- Default weights come from position (forwards highest, defenders lowest).

---

## Suggested order

1. Test suite (item 2): establishes the baseline measured above as regression protection.
2. Morale clamp (item 4) and the 50/50 asymmetry investigation (part of item 5).
3. Strength calibration (item 5), then the seeded RNG (item 1), since calibration results should be reproducible.
4. Goalscorer weights (item 11) and substitutions (item 7), which share the lineup data model.
5. Editor (item 6) and options page (item 3), which expose the constants and data built above.

## Open questions for discussion

- Should the 50/50 asymmetry be treated as a bug or as an intentional home/away convention? The current code gives the home side extra crowd and shot terms, so an away edge at equal strength is unexpected.
- Target goal average: real-world calibration (~2.7), or a configurable default?
- Should match results be saved and shared (for example, via a seed in the URL), or is displaying the seed enough?