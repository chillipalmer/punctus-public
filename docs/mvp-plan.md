# MVP implementation plan

Status: Phase 0 draft 1 (2026-12-03). Implements Brief §35 item 10. The MVP is the Brief §30 scope: **a polished two-voice first-species tutor**. It covers roadmap Phases 1–3 (§29). Everything here builds on the Phase 0 documents and does not change their decisions:

| Decided in | What the plan takes from it |
|---|---|
| `counterpoint-rulebook.md`, `fixtures/first-species.json` (v0.6.0, 71 fixtures), `fixtures/cantus.json` (27) | The rules, their parameters and the contract the TypeScript engine must meet |
| `rule-profile-comparison.md`, `open-questions.md` | The `strict-fux-2v` default profile and the maintainer's decisions on options |
| `musical-data-model.md` | Types, operations, invariants, persistence records |
| `architecture.md` | Layers, rule contract, worker, oracle, versioning, stack |
| `notation-evaluation.md` | VexFlow 5 behind the engraving adapter |
| `exercise-generation.md`, `cantus-sources.md` | Solver, generator, CF rules, cantus library policy |

## 1. Scope

**In the MVP** (Brief §30): an interactive engraved score with two staves; cantus firmi above or below; the documented strict profile; deterministic interval, voice-leading, melodic and cadential checks; highlighting and explanations; five-level hints; validated corrections; acceptance of any valid solution; verified generation; playback with independent voices and tempo; guided and traditional modes; autosave; basic progress; light and dark modes.

**Also in, because the core needs them:** keyboard-only editing and screen-reader text for notes and findings (Brief §27, designed in from the start, not added later); the `kennan-tonal-1to1` and `renaissance-vocal` profiles as data only, selectable in settings, with fixtures, but no lessons written for them yet.

**Out** (Brief §30): AI tutor, accounts, cloud sync, subscriptions, social features, later species, three or more voices, MusicXML import, microphone input, native apps, a general notation editor. MIDI keyboard input is a stretch goal for M3 if Web MIDI is cheap to add; otherwise later.

## 2. Content policy for the MVP

### 2.1 Cantus firmus library (decided 2026-12-03)

In order of priority (`exercise-generation.md` §4.1, `cantus-sources.md`):

1. **Historical public-domain cantus firmi first.** Fux's five, transcribed from the 1725 Latin print (D, E, F, G, A; his C cantus was found in second species on 2026-12-08 and added), and those from other public-domain treatises as they are transcribed. Cherubini's nine-note C cantus is already transcribed and checked. Each entry stores its source, page and edition in its provenance.
2. **Original cantus firmi** written for Punctus, checked by the CF rules and the solver.
3. **The generator** as a supplement for unlimited practice.

The modern textbooks' examples (Mann's edition, Kennan, Salzer & Schachter, Jeppesen, both Gauldins) are **private test fixtures only**. They are never shipped, shown or played in the app. Belkin's text may be quoted with attribution.

Every historical cantus is run through the CF rules. A historical cantus that breaks a draft CF rule makes us review the rule, not the melody. Cantus firmi suited only to the tonal profile, such as Cherubini's p.11 subject, are tagged for that profile.

### 2.2 Lesson text

All explanations, rule texts and hint wording are original. Each rule shows its source citations (rulebook §1 conventions). Quotations are limited to public-domain texts: Fux 1725 in Latin with our translation, and Cherubini's English translation.

Target for the MVP: short lessons for Course A units 1–4 (intervals, melodic construction, cantus firmus, first species). Each has a few original examples, a correct/incorrect pair with playback, and a drill. Units 1–3 are kept short and serve as preparation for unit 4.

## 3. Milestones

Each milestone ends with a demo build, its tests green, and a check-in with the maintainer before the next starts (working preference: incremental, with check-ins). Sizes are relative (S, M, L), not calendar estimates.

### M0. Repository and scaffolding (S)
* The repository (created 2026-12-03). The Phase 0 `docs/`, `fixtures/`, `tools/` and `prototypes/` go in first, as they are.
* Vite + React + TypeScript (strict), Vitest, Playwright, ESLint/Prettier, CI running the unit tests and the oracle differential tests (§4).
* Directory layout from `architecture.md` §2.
* **Exit:** CI green on an empty app; the Python oracle runs in CI.

### M1. Music core and model (M)
* `music/*`: spelled pitches, intervals (size, quality, compound), rationals, modes and scales, the sounding timeline, slices.
* `model/*`: types, operations with inverses, invariant checks, JSON serialisation with a schema version.
* **Exit:** theory unit tests (spelling, enharmonics, compounds, MIDI, diatonic distance); property tests (an operation followed by its inverse is the identity; invariants hold after random operation sequences).

### M2. Analysis engine and profiles (L)
* Port every rule in the rulebook to `counterpoint/rules`, one file per family, behind the rule contract (`architecture.md` §3). Severities and parameters come only from profile data.
* Profiles `strict-fux-2v` (default), `fux-literal`, `kennan-tonal-1to1`, `renaissance-vocal` as JSON. Lesson constraints (`origin: 'lesson'`), such as "no crossing in early lessons".
* Fragment analysis: deferred versus provisional findings (Brief AC10).
* The CF rules, including the maintainer's consecutive-leap decision (`exercise-generation.md` §3.1), with fixtures that include Fux's five cantus and Cherubini's.
* **Exit:** all fixtures pass (64 at the start of M2; 71 plus 27 cantus fixtures at its end); zero differences from the Python oracle on the fixtures plus 10,000 random and solver-generated exercises (§4); every rule has valid, invalid, boundary and fragment tests.

### M3. Editor and engraving (L)
* VexFlow 5 adapter (`render`, `hitTest`), with fixed bar widths and overlays drawn in Punctus's own SVG layer.
* Two staves, any of the C, G and F clefs, whole-note slots, a locked cantus that looks different, accidentals, undo and redo.
* Input: click or tap a slot, drag vertically, letter-name keys, arrow keys (diatonic, with a modifier for chromatic), delete. Large touch targets; one-bar focus view on narrow screens.
* Text alternative: a live description of the selected note and the score (Brief §27).
* **Exit:** adapter tests (note positions and hit-test round trip on fixture scores); Playwright tests for mouse, touch and keyboard entry, and for undo/redo; the **touch spike on a real phone** (notation-evaluation §7) passes.

### M4. Feedback (M)
* Analysis on each edit (full re-analysis; measured about 0.5 ms in Python, so incremental analysis is postponed unless a profile shows it is needed).
* Highlights on the score, linked both ways to the feedback panel. Markers that do not rely on colour alone. Interval and motion overlays as toggles.
* Explanations per rule, with source citations.
* Guided mode (live feedback; deferred findings shown as pending) and traditional mode (feedback on submit only).
* **Exit:** AC1, AC2, AC9, AC10 automated in Playwright (§6).

### M5. Audio (M)
* A look-ahead scheduler on the Web Audio clock; a clear sampled or synthesised timbre; play, stop, loop, tempo, and a playhead that follows the score.
* Per-voice volume, mute and solo; compare A/B (student's version against a correction or another solution) at the same tempo.
* **Exit:** tests on scheduled event times (not wall clock); cancellation and loop tests; AC6.

### M6. Solver, hints and corrections (L)
* The solver from `exercise-generation.md` §2 in a Web Worker, with budgets, cancellation and the three honest outcomes (solved, proven unsolvable, unknown).
* Hints: the five levels of Brief §15. Level 5 is always a validated correction.
* Corrections: local repair first, then small windows; ranked; every proposal re-validated by the analysis engine; the "locally legal but leads nowhere" warning for incomplete exercises, from the solver.
* "Show other solutions": several distinct valid counterpoints for the same cantus, ranked by the draft quality ranking (Q14). Available at any time, not only once the counterpoint is finished (the project owner, 2026-12-08).
* **Exit:** property tests (every solver output analyses clean; locks are kept; corrections remove the target finding and add no errors); AC3, AC4.

### M7. Library and generator (M)
* The curated library under the §2.1 policy: Fux's cantus, Cherubini's, then original ones, each with provenance and a verified solution count (or a lower bound) per position.
* The generator: mode, length, position and difficulty band, seeded, with every exercise verified solvable before it is shown.
* Exercise types in the MVP: counterpoint above, counterpoint below, compose a cantus, and spot the error (generated by mutating a valid solution, then verifying exactly the intended findings and that a repair exists).
* **Exit:** AC5; generator determinism tests (same seed and versions, same exercise); a solvability test over 1,000 generated exercises.

### M8. Persistence, progress and polish (M)
* IndexedDB repositories, autosave on each operation (debounced), restore on reopen, schema migrations.
* Basic progress: completed exercises, finding types over time, hints used (recorded, never penalised).
* Settings: profile, mode, overlays, theme (light/dark/system), reduced motion, text size.
* **Choosing a profile** (the maintainer, 2026-12-06). The profile picker names each profile by the book or tradition it follows, with one line on when to use it, so a student does not have to know the rule differences:
  * `strict-fux-2v` (default): "Strict species after Fux, in the modes. Use this with Fux's *Gradus*, or if you are not sure."
  * `fux-literal`: "Fux exactly as he wrote it, for example any perfect consonance at the close. For comparison and research."
  * `kennan-tonal-1to1`: "Tonal species in major and minor, after Kennan and Gauldin's eighteenth-century book."
  * `renaissance-vocal`: "Renaissance vocal style, after Jeppesen and Gauldin's sixteenth-century book. In first species it matches the strict profile."
  * Draft profiles (`kennan-tonal-1to1` and `renaissance-vocal` today, see `rule-profile-comparison.md` §3) are marked "draft" with a line on what is not yet checked.
  * Each entry links to the profile's differences from the default (generated from the profile data, so it cannot drift from the rules).
* **A teacher sets the profile for a class.** Accounts are out of the MVP (§1), so this works through a **class link**: the teacher picks the profile, the feedback mode (guided or traditional) and, optionally, a set of exercises, and Punctus makes a link that carries those settings. A student who opens it gets them as the class settings, stored with their local data, and the picker shows "set by your teacher" (the student can still look at other profiles, but exercises for the class are checked with the class profile). Class rosters and teacher dashboards need accounts and stay out of scope.
* Installable PWA with everything offline (fonts and samples bundled).
* An accessibility pass (keyboard-only run-through, screen-reader check, contrast).
* **Exit:** AC7, AC8; the full acceptance run (§6) green on desktop Chromium, Firefox and WebKit, and on a mobile viewport.
* **As built (2026-12-06).** Kennan's tonal profile is listed but cannot be chosen yet, because it is for exercises in a key and the library has none. In a class, the profile and the feedback mode are set by the teacher; the student can read every profile's description and differences, and can leave the class. The automated accessibility check (axe, WCAG 2.1 A and AA, light and dark themes, every panel open) finds nothing. The keyboard-only run-through and a screen-reader check are still to be done by a person. Firefox and WebKit run in their own CI job.

### Order and overlap

M0 → M1 → M2 is the critical path, since everything else depends on the engine. M3 can start alongside M2 once the M1 model types are stable. M5 depends only on M1 and M3. M6 and M7 need M2. M8 runs last, though autosave can arrive with M3.

## 4. The Python oracle during the MVP

`tools/fs_reference.py` stays the reference. CI runs it and the TypeScript engine on the fixtures and on a seeded random corpus and fails on any difference in rule id, location or severity. A difference is resolved by checking against the rulebook. If the oracle is wrong, the rulebook, oracle and fixtures are fixed together with a changelog entry. Details belong in the testing strategy (next deliverable).

## 5. Versioning

Rule, profile, generator and schema versions travel with every finding, exercise and saved score (`architecture.md` §9). A change to a rule's behaviour bumps its version and comes with a fixture that shows the change.

## 6. Acceptance criteria (Brief §31) mapped to milestones

| # | Criterion | Milestone | How it is tested |
|---|---|---|---|
| AC1 | Complete and submit a traditional exercise; real violations detected | M4 | Playwright: enter a known fixture, submit, compare findings with the fixture |
| AC2 | C4–D4 against G4–A4 highlights the parallel fifths and explains them | M4 | Playwright plus a unit fixture |
| AC3 | A correction offers a context-validated alternative | M6 | Property test plus Playwright |
| AC4 | Two different valid solutions to the same cantus are both accepted | M2, M6 | Fixtures O1/O2 style pairs; solver-sampled solutions |
| AC5 | Generate by mode, length, position and difficulty; solvability verified | M7 | Generator tests |
| AC6 | Compare alternatives at the same tempo; isolate voices | M5 | Scheduler tests, Playwright |
| AC7 | Close and reopen an unfinished exercise; notes and settings restored | M8 | Playwright with page reload |
| AC8 | Complete, generate, check and get hints with no AI and no network | M8 | Playwright offline |
| AC9 | Valid but repetitive writing gets a suggestion, not a rejection | M4 | Fixtures with only warnings or suggestions; "correct" still reached |
| AC10 | Partial input shows confirmed local violations and defers phrase and cadence checks | M2, M4 | Fragment fixtures; Playwright on a half-filled exercise |

## 7. Open items that affect the MVP

| Item | Needed by | Default until decided |
|---|---|---|
| Q4, Q5, Q12 (cadence and skip-into-octave details) | M2 | Current rulebook defaults |
| Q9 repeated notes, Q10 voice ranges, Q11 B♭ | M2 | Current defaults in `open-questions.md` |
| Q13 Fux's other figures as must-accept fixtures | M2 | Transcribe them from the 1725 print (public domain) during M2 |
| Q14 quality ranking weights | M6 | Draft ranking; flagged as provisional in the UI |
| Fux's C-mode cantus | M7 | Cherubini's C subject (Ex.113, p.37) stands in until found |
| Teacher review of the seven Punctus original cantus firmi | Before release | Shown with a "not yet reviewed" note |
| Independent musical review of the fixtures and lesson text (Brief §26) | Before release | The maintainer, and ideally a counterpoint teacher |

## 8. Risks

| Risk | Response |
|---|---|
| Touch editing on phones is fiddly | The M3 phone spike comes first in M3; the focused one-bar view is the fallback. |
| VexFlow layout shifts notes between renders | Fixed bar widths; adapter position tests. |
| Engine and oracle disagree on edge cases | Differential tests from M2 onwards; the rulebook decides. |
| Lessons take longer to write than code | Units 1–3 kept short; unit 4 first; text reviewed by the maintainer per milestone. |
| Generated cantus firmi are dull | The historical and original library comes first; the generator rejects all warnings. |
