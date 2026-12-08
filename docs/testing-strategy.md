# Testing strategy

Status: Phase 0 draft 1 (2026-12-03). Implements Brief §26 and §35 item 11. Milestones refer to `mvp-plan.md` §3.

Punctus is a teaching tool, so a wrong answer is worse than a missing feature. A student who is told that a correct counterpoint is wrong, or that a wrong one is right, learns the wrong thing. The strategy therefore puts most of its weight on **musical correctness**, and checks it in three independent ways:

1. **Hand-written fixtures** whose expected results come from the rulebook and the sources, not from the code.
2. **An independent second implementation** (the Python reference checker) compared with the TypeScript engine on large generated inputs.
3. **Properties** that must hold for every input (for example, every solver answer analyses clean).

None of these replaces a musician's review. Solver-generated examples prove consistency, not musical truth (Brief §26), so the fixtures and lesson texts also get human review (§8).

## 1. Test layers

| Layer | Tool | What it covers | Runs |
|---|---|---|---|
| Unit | Vitest | `music/*`, `model/*`, each rule, profiles, solver pieces | Every commit |
| Fixture contract | Vitest + JSON in `fixtures/` | The rulebook's expected findings, exactly | Every commit |
| Differential | Vitest + Python oracle | TypeScript engine against `tools/fs_reference.py` on generated corpora | Every commit (small corpus), nightly (large) |
| Property | fast-check | Invariants over random scores, operations and searches | Every commit (100 runs each), nightly (10,000) |
| Component | Vitest + Testing Library | Feedback panel, toolbar, settings | Every commit |
| Engraving adapter | Playwright | Note positions, hit-testing, fonts | Every commit |
| End to end | Playwright | The Brief §31 acceptance criteria and main flows, desktop and mobile viewports | Every commit (Chromium), nightly (Firefox, WebKit) |
| Audio | Vitest with a fake audio clock | Scheduled event times, loops, mute/solo, cancellation | Every commit |
| Accessibility | Playwright + axe-core, plus a manual screen-reader pass per milestone | Focus, labels, contrast, text alternatives | Every commit (axe), per milestone (manual) |
| Performance | Vitest benchmarks | Analysis time, first-answer solver time, render time | Nightly, with budgets (§6) |

## 2. The fixture contract

Fixtures are JSON files in `fixtures/`, shared by the Python oracle and the TypeScript engine. A fixture states its input, its provenance, its sources, and the **exact** findings expected: rule id, severity and bar, plus the rules that must be deferred for an incomplete score. "Exact" means an unexpected extra finding fails the test as surely as a missing one.

Rules for fixtures:
* Each expected finding is justified by a rulebook rule and its source citation, never by "the code said so".
* Every rule has at least: one violating case, one clean near-miss, one boundary case, one fragment case and, where it has options, one case per option value.
* Provenance is recorded. Fixtures transcribed from modern books are internal regression tests and are never shown in the app. Public-domain and original fixtures may become lesson material; Fux's own figures are shown in the app as model solutions (`src/library/models.ts`).
* A fixture is changed only with a rulebook change and a changelog line in the fixture file.

### 2.1 Files

| File | Status | Contents |
|---|---|---|
| `fixtures/first-species.json` | v0.6.0, 71 fixtures, all pass the oracle | 2 Fux exemplars, 16 full exercises, 53 fragments; 5 fixtures test profile options |
| `fixtures/cantus.json` | v0.1.0, 27 fixtures, all pass the oracle | Fux's five cantus and two Cherubini subjects, 20 original cases, one or more per CF rule |
| `fixtures/solver-solutions.json` | 384 cases, generated | Clean counterpoints from the oracle's `search()`; the differential test checks the engine agrees and finds them clean |
| `fixtures/solver-answers.json` | 12 cases, generated 2026-12-08 | The answers "Show other solutions" gives, in order, so that speed-ups cannot change them (`answers.test.ts`; rewrite with `UPDATE_ANSWERS=1` only for a rule or ranking change, and say so in the PR) |
| `fixtures/theory.json` | v0.1.0, 30 cases, all pass the oracle | Hand-written spelled-pitch, interval and direction cases (§3.1) |
| `fixtures/linking.json` | v0.1.0, run by `src/counterpoint/link.test.ts` (no Python twin: the checks read the TypeScript engine's own results) | The frame of all 35 of Fux's florid figures with their accepted alternatives, 9 reduce and 5 elaborate cases, and which of his 10 first-species figures can be elaborated into each species (`linking-species.md`). The same file checks that `passageText` writes all 45 figures back exactly and that a line not by Fux makes a reduce exercise; `src/learn/frameDrill.test.ts` checks the "Find the frame" drill against the same reading |
| `fixtures/cantus.json` | To write in M2 | Fux's five cantus, Cherubini's, original cantus, and CF rule cases (§3.3) |
| `fixtures/solver.json` | To write in M6 | Solvable, unsolvable and budget cases (§3.4) |
| `fixtures/corrections.json` | To write in M6 | Repair cases with the accepted answers (§3.5) |

## 3. Concrete musical fixtures

### 3.1 Theory (`fixtures/theory.json`, written)

These catch the classic bugs of music software, where MIDI numbers stand in for spelled notes:

| Case | Expected | Why it matters |
|---|---|---|
| C4 and B♯3 | Same MIDI (60), different staff step (28 vs 27) | Enharmonics must not merge |
| C4–F♭4 | d4, dissonant | Sounds like M3 but is not a consonance |
| C4–G♯4 vs C4–A♭4 | A5 (dissonant) vs m6 (imperfect) | Same sound, different class |
| E♯4–F4 | d2, 0 semitones | A "unison" by sound that is a second by spelling |
| F3–B♭3 | P4, dissonant | The fourth is dissonant in two voices |
| C3–G4, C3–C5, B2–D4 | P12, P15, m10, with simple forms 5, 8, 3 | Compound intervals reduce correctly |
| B♯3 → C4 | Direction +1 | Written step up with no change in sound |

### 3.2 First species (`fixtures/first-species.json`, written)

The current contract. Examples of what it pins down:

| Fixture | Input (counterpoint over cantus) | Expected |
|---|---|---|
| F01-PAR5-BRIEF | C4–D4 below, G4–A4 above | One CP1.PERFECT.SIMILAR error at bar 1 (Brief AC2) |
| X-FUX-FIG5, X-FUX-FIG14 | Fux's own approved examples | No errors or warnings: the "must accept" floor |
| O1 / O2 | Two clean original counterpoints to the same cantus | Both accepted (Brief AC4) |
| O3 | Valid but leaning on similar motion | Suggestion only, still "correct" (Brief AC9) |
| O7 / O8 | Half-entered exercises | O7: cadence and global rules deferred; O8: the local parallel fifth reported now (Brief AC10) |
| F05A / F05B | Fifths by contrary motion | Allowed by default; error with the tonal option (the maintainer's decision) |
| F40 / F41 | Wider than a tenth for 3 notes vs 2 | Suggestion vs nothing (the maintainer's Q17 rule) |
| F32 / F38 / F39 | Triad outline / outline of a 7th / outline of a d5 | Clean / warning / clean |

### 3.3 Cantus firmi (`fixtures/cantus.json`, M2)

| Case | Expected |
|---|---|
| Fux D, E, A (1725 pp.47, 51, 55) | No findings |
| Fux F, G (pp.52–53) | No errors; only CF.LEAP.COUNT and similar warnings, and MEL.LEAP.RUN suggestions |
| Cherubini C, nine notes (p.37) | No findings |
| Cherubini p.11 subject | Errors in the strict profile (repeated note); tagged tonal; checked separately in the tonal profile |
| An original cantus with an x-y-x-y oscillation | CF.SEQUENCE error |
| An original cantus ending 7→1 | CF.END.STEP_DOWN error |
| G-mode trap cantus from `exercise-generation.md` §1.3 | CF.CADENCE.CROSS error; the solver proves it unsolvable |

### 3.4 Solver (`fixtures/solver.json`, M6)

| Case | Expected |
|---|---|
| Original cantus CF1, counterpoint above, range C4–G5 | Solved; every answer analyses clean; exactly 248 answers with no error, warning or suggestion (6,841 with no error) |
| CF1 below, range G2–D4 | Solved; 117 fully clean answers (10,203 with no error) |
| The G-mode trap cantus | Proven unsolvable (not "unknown") |
| CF1 with bar 5 locked to a dissonance | Proven unsolvable |
| Any cantus with budget 1 node | Outcome "unknown", never a false "unsolvable" |
| Same seed, same versions | Same first answer and same ordering |

The counts are regression values. They change only when a rule changes, and the change is explained in the changelog. The cases live in `fixtures/solver.json` (M6); the counts of answers with no error take about 15 s, so they run only with `SLOW=1`.

*Recount, 2026-12-06 (M6).* The Phase 0 figures (313 and 152) predate rule changes made during M2. The reference checker's `search()` also pruned on any finding that ended on the newest note, but some findings can still disappear when the next note arrives: a dissonant outline such as B♭2–E3 becomes a fifth when the line continues to F3. That lost 6 clean answers below the cantus. Both searches now prune only on findings that end before the newest note, and both count 248 above and 117 below.

### 3.5 Corrections and hints (`fixtures/corrections.json`, M6)

| Case | Expected |
|---|---|
| F01 (parallel fifths, bars 1–2) | At least one single-note repair; none touches the cantus; none adds an error |
| A wrong penultimate interval | The repair changes the penultimate bar, not the final |
| An error whose only repair needs two notes | The repair is offered and labelled as a two-note change |
| A locally legal note that blocks every ending | The "this leads nowhere" warning appears, from the solver |
| Hint ladder on F01 | Level 1 names bars 1–2, level 3 names the fifths, level 5 equals a validated repair |

## 4. Differential testing against the Python oracle

`tools/fs_reference.py` was written straight from the rulebook during Phase 0 and is dependency-free. From M2 onwards:

* **Corpus (built in M2, `src/counterpoint/differential.test.ts`):** all fixtures; 10,000 seeded random exercises (both positions, random modes and lengths, accidentals, empty slots, fragments and profile options); the 384 clean solutions in `fixtures/solver-solutions.json`; 1,600 near misses made from them by changing one or two notes, half of them cut off part-way as unfinished exercises; 3,000 random cantus lines. The test also checks that the random inputs make every counterpoint rule fire at least once.
* **Comparison:** the full finding list (rule, severity, first and last bar) and the deferred list must be identical. The whole corpus runs on every commit (about ten seconds). Solver output from the TypeScript solver was added in M6 (seeded answers for every starter cantus, both positions). Still to add: every cantus in the library (M7).
* **Near Fux's own figures (reliability pass, 2026-12-08):** for species 2 to 5, each species test file also runs both checkers on 30 variants of every Fux figure in its fixture file (`tests/support/nearFux.ts`): one or two notes moved, a few notes emptied (a held note whose note before is emptied is struck, as the editor leaves it), and the line cut off part-way. Variants that move no note must raise no error that the whole figure does not raise. This found three rules that judged a note before its neighbour was entered (F4-26, F5-PENDING-PREPARATION, F5-PENDING-ANTICIPATION).
* **Resolving a difference:** the rulebook decides. Fix whichever side is wrong; if the rulebook was unclear, clarify it and add a fixture that pins the case down.

## 5. Property tests

| Area | Property |
|---|---|
| Model | Every operation followed by its inverse returns the original score. Invariants hold after any sequence of operations. Save then load gives an identical score. |
| Analysis | Findings are deterministic and sorted the same way each time. Transposing an exercise by an octave leaves the findings unchanged, apart from the register and range rules. Swapping which voice is "upper" mirrors the position-dependent rules only. A fragment never reports an error that adding notes later could remove. |
| Solver | Every answer analyses with no errors. Locked notes are never changed. "Unsolvable" is only reported when the search is complete. |
| Corrections | The target finding is gone. No new error appears. Locked material is unchanged. In every species, the changes a repair names (place, old pitch, new pitch) are exactly the repair (`corrections.test.ts`). |
| Fux's figures | Each of the 45 figures, entered note by note from the start, raises no error in `fux-literal` and never triggers the "leads nowhere" warning (`models.test.ts`). |
| Generator | Every generated exercise is solvable at the stated position. Same seed and versions give the same exercise. Error drills contain exactly the intended findings and have a repair. |
| Editor | Pointer → staff step → pointer round-trips at each zoom level. Undo after any input sequence restores the previous state. |

## 6. Performance budgets

Measured on a mid-range phone profile (Playwright CPU throttling ×4) and enforced nightly:

| Operation | Budget |
|---|---|
| Analysis after one edit (16-bar exercise) | 5 ms |
| Re-render after one edit | 30 ms |
| Solver, first valid answer | 200 ms, in the worker |
| Generate one verified exercise | 2 s, with a progress indicator after 300 ms |
| Audio scheduling jitter | Under 5 ms against the audio clock |

## 7. End-to-end and acceptance

Each Brief §31 criterion has a Playwright test (`mvp-plan.md` §6). Additional flows:
* Enter a full exercise by keyboard only, then by touch on a mobile viewport.
* Toggle guided and traditional modes in the middle of an exercise; findings appear or hide, the score is unchanged.
* Go offline after the first load; generate, check and get hints.
* Reload during an exercise; notes, mode, profile and undo history are restored.

## 8. Human review

* **The maintainer** reviews the fixtures and every rule explanation at each milestone check-in.
* **An independent counterpoint teacher or composer** should review, before release: the profile defaults, the error/warning/suggestion split, the lesson texts, and a sample of 20 generated exercises with solutions. Their comments become fixtures.
* **Fux's other approved figures** (Q13) are transcribed from the public-domain 1725 print during M2 and added as must-accept fixtures.

## 9. Not covered yet

* Later species, three or more voices, and tonal-course content.
* MIDI input and microphone input.
* Cross-browser audio differences beyond the scheduler (real-device listening checks per milestone instead).
