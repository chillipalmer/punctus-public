# Architecture

Status: Phase 0 draft 1 (2026-12-03). Implements Brief §24. The data model is in `musical-data-model.md`, and the rules are in `counterpoint-rulebook.md`. The notation library choice is a separate deliverable (notation evaluation, next), so the renderer appears here only as an interface.

---

## 1. Principles that shape the structure

1. **One musical truth.** The canonical `Score` (data model §2) is the only authoritative state. Every other part reads it, or proposes operations on it.
2. **One rule implementation.** The validator, the solver, the generator, the correction engine and the hint system all call the same rule code with the same profile data (Brief §17). No rule is written twice.
3. **The music core knows nothing about the browser.** Theory, rules, solver and generator are pure TypeScript with no DOM, no audio, no storage. They run in a test runner, in a Web Worker, or in Node unchanged.
4. **Deterministic results.** The same score, profile version and engine version always give the same findings in the same order. Random generation is seeded.
5. **Expensive work is cancellable and bounded.** The solver, the generator and the correction search run in a worker, with a time or node budget and a cancellation token.
6. **Usable without AI and without a server** (Brief §23, §33). The optional tutor is a separate module behind an interface, and nothing else depends on it.

## 2. Layers and modules

Dependencies point downwards only. The directory names follow Brief §24.

```
┌──────────────────────────────────────────────────────────────────────┐
│ app / components            UI: workspace, feedback panel, Learn, …   │
├───────────────┬───────────────┬───────────────┬──────────────────────┤
│ editor        │ engraving     │ audio         │ progress, persistence│
│ (input → ops) │ (adapter)     │ (scheduler)   │ import-export, tutor │
├───────────────┴───────────────┴───────────────┴──────────────────────┤
│ app state store: current score, undo stack, analysis, UI selection    │
├──────────────────────────────────────────────────────────────────────┤
│ exercises/{library, generator, curriculum}                            │
├──────────────────────────────────────────────────────────────────────┤
│ counterpoint/{rules, profiles, analysis, solver, corrections, hints}  │
├──────────────────────────────────────────────────────────────────────┤
│ music/{pitch, intervals, rational, rhythm, scales, voices, timeline}  │
│ model/{types, operations, invariants, serialise, migrations}          │
└──────────────────────────────────────────────────────────────────────┘
          ▲ pure TypeScript, no DOM: runs in main thread, worker, tests
```

| Module | Responsibility | Must not |
|---|---|---|
| `music/*` | Spelled pitch and interval arithmetic, rationals, scales and modes, sounding timeline, slices, metric map (data model §5). | Know about rules or profiles. |
| `model/*` | Types, operations with inverses, invariant checks, JSON (de)serialisation, schema migrations. | Contain musical judgement. |
| `counterpoint/rules` | One file per rule family. Each rule is a pure function over the analysis context. | Read the DOM, keep state between calls, or know which profile is active except through its parameters. |
| `counterpoint/profiles` | Profile data (JSON) and the resolver `base ⊕ overrides`. | Contain code paths per profile. |
| `counterpoint/analysis` | Builds the context once, runs the enabled rules, collects findings and deferred windows, sorts deterministically. | |
| `counterpoint/solver` | Constraint search over slots (§5). | Have its own copy of any rule. |
| `counterpoint/corrections` | Local repair search (Brief §16), validated by `analysis`. | Return an unvalidated correction. |
| `counterpoint/link`, `linkSolve` | The frame of a florid counterpoint and the checks of the exercises that link the species (`linking-species.md`), added to the analysis when an exercise carries a `link.*` lesson constraint; the solver with a frame entered. | Have its own copy of any species rule. |
| `counterpoint/hints` | Builds the five-level ladder (Brief §15) from a finding plus, for level 5, a validated correction. | |
| `exercises/*` | Curated library, the cantus and exercise generator, the curriculum graph. | |
| `editor` | Turns clicks, drags, keys and MIDI input into model operations. Handles selection and focus. | Change the score directly. |
| `engraving` | Adapter around the chosen notation library: score → drawing, drawing coordinates → (voice, onset, pitch). | Own any musical state (Brief §24). |
| `audio` | Builds playback events from the sounding timeline and schedules them with a look-ahead scheduler on the audio clock. | Use UI timers for timing (Brief §18). |
| `persistence` | IndexedDB repositories (data model §8), autosave, migrations at open. | |
| `import-export` | MusicXML in and out, MIDI out (MIDI in later, with confirmation, Brief §25). | |
| `tutor` | Optional. Explains verified findings through a provider-independent interface. | Create findings or override the engine (Brief §23). |

## 3. The rule contract

```ts
interface Rule {
  id: RuleId; version: string;
  window: 'local-vertical' | 'local-pair' | 'local-melodic' | 'anchored' | 'global';
  needs: (ctx: AnalysisContext) => WindowStatus[];    // which windows are filled, which are deferred
  evaluate: (ctx: AnalysisContext, params: ResolvedParams) => RawFinding[];
  // Static metadata, from the rulebook record (rulebook §2): name, principle, sources, claim type,
  // default severity, parameters, feedback templates, hint templates, fixture IDs.
  meta: RuleMeta;
}
```

* `AnalysisContext` holds the derived views of data model §5: slices, progressions, sounding notes per voice, metric map, completeness map, tonal frame, and the fragment flag. It is built once per analysis.
* Rules return raw findings with a span and evidence. The analysis layer adds severity from the profile, message templates, sources, and the deterministic ID.
* Severity is never decided inside a rule. Where a rule's own logic separates cases (for example, "only the cantus skips" is info rather than error, rulebook CP1.PERFECT.LEAP_INTO_OCTAVE), it returns a `case` tag, and the profile maps each case to a severity.
* Rules are registered in one table. A test fails if a rule has no rulebook entry, no fixture, or a rulebook entry has no rule.

**Lesson constraints** (data model §2.7) are ordinary rules with `origin: 'lesson'`, switched on by the exercise and not by the profile.

## 4. Analysis flow and incremental validation

```
operation committed → new Score → (debounce 0–50 ms) → build context → run rules → AnalysisResult → store → UI
```

* **First species is cheap.** About 20 notes and about 35 rules: even the unoptimised Python checker analyses a full ten-bar exercise in about 0.5 ms (measured 2026-12-03). The MVP re-analyses the whole score after every operation, on the main thread. That is simpler and impossible to get wrong.
* **Incremental mode is designed in, not built yet.** Each rule declares its window, so a later version can re-run only the windows that touch the edited onsets and keep the other findings. It becomes worth building when scores reach many voices or hundreds of notes (Phases 6–9), and it must produce exactly the full-run result. That equality is a test.
* **Guided mode** (Brief §19) shows confirmed findings live and lists deferred windows. **Traditional mode** runs the same analysis but shows the result only on submission. **Examination mode** also stores the submitted score immutably. The engine is identical in all modes; only the presentation differs.

## 5. Solver, generator and corrections: one engine, shared rules

### 5.1 The search problem
Variables are the slots of the counterpoint (one per bar in first species). The domain of each slot is the set of spelled pitches in the voice's range that the tonal frame permits (T.MODE). Hard constraints are the rules the profile sets to **error**, plus lesson constraints. Soft costs come from warnings and suggestions.

### 5.2 Why the same rules can drive a search
Every rule already handles incomplete input: a rule whose window is not filled is deferred, never failed (T.WINDOW). So a partial assignment can be checked by **the validator itself**. The solver assigns slots left to right and, after each assignment, runs the rules whose windows have just been filled. Any error-severity finding prunes the branch. This is forward checking with the real rule code, and it removes any chance that the solver and the validator disagree.

The reference checker's `search()` already works this way, and it is how the clean solutions in rulebook §4 were counted.

### 5.3 Pruning and lookahead
For speed the solver adds **derived lookahead constraints** that never accept or reject anything the validator would not. Examples: the penultimate slot's domain is fixed by CP1.CAD.PENULT_INTERVAL as soon as the cantus is known; and the last slot is fixed by CP1.CLOSE.INTERVAL. Each lookahead rule is an optimisation with a test proving it is *sound*: on every fixture cantus, the solution set with and without it is identical.

### 5.4 Ranking
Warnings and suggestions are costs. Search for "good" solutions is branch-and-bound or beam search over the cost (Brief §17). The weights are preferences [P], stored in the profile, and open (Q14). The ranking is never allowed to hide a valid solution from the validator: a student's valid answer is accepted whatever its rank (Brief §14).

### 5.5 The generator
A cantus generator uses the same mechanism over the cantus voice, with CF.* rules (pending; rulebook §4). An exercise is kept only if the solver finds at least one solution within budget, and the count (or a lower bound) is stored in `Provenance`. Error-detection drills mutate a verified solution, then re-analyse to confirm that exactly the intended findings appear and that a repair exists (Brief §17).

### 5.6 Corrections
For a finding, search the nearest edits: change one note, then two adjacent notes, then a small window, never touching locked notes. Accept a candidate only if the target finding disappears and no new error appears in the whole score. For an incomplete exercise, also check that the remaining slots are still solvable (Brief §16: "locally legal" versus "globally viable"). Rank by number of changed notes, then contour preservation, then soft cost. This search is small in first species: at most about 15 candidate pitches per slot.

### 5.7 Where it runs
Solver, generator and correction search run in a **Web Worker**. Messages carry a serialised score, the profile reference and a budget. Results stream back and can be cancelled. The worker loads the same `music/` and `counterpoint/` modules as the main thread. Other solutions is split into independent searches that run in up to four workers at once, with the same answers as one (exercise-generation.md, "Speed, with the same answers").

## 6. Editor, engraving and audio

* **Editor.** Input devices map to a small command set: select, move pitch up or down by step, set pitch by name, set accidental, play, and so on. Each command becomes one model operation (data model §7). The editor keeps selection and focus state; the store keeps the score. Keyboard entry, pointer entry and (later) MIDI entry share the same commands, which is also the route to keyboard-only accessibility (Brief §27).
* **Engraving adapter.** `render(score, overlays, findings) → Drawing` and `hitTest(point) → { voiceId, onset, pitch? }`. Overlays (intervals, motion, findings) are drawn by Punctus over the engraving, so they do not depend on the library. The notation evaluation will decide what sits behind this interface.
* **Audio.** Playback events come from the sounding timeline (data model §5.5), so ties sound as one note. A look-ahead scheduler (about 250 ms ahead, 25 ms tick) queues notes on the Web Audio clock. The playhead follows the audio clock, not a UI timer. When the score is wider than its box, the view follows the playhead like a page turn: it holds still while the playhead crosses it and moves on once the playhead nears the right edge (app/follow.ts). Scrolling the score by hand during playback stops the following until the next play. Per-voice mute, solo, volume and timbre live in the voice's `playback` field. One sound for the whole app (a sampled piano by default, sampled section strings, or a synthesised tone) is kept with the settings; the samples are in `public/sounds`, load the first time their sound is chosen, and are cached by the service worker from then on (audio/samples.ts; credits in sound-credits.md). The strings also play legato, with a generated room reverb and the voices panned apart. Comparison playback (original against correction, Brief §18) renders two scores on one timeline and switches between them.

## 7. State, persistence and offline use

* A small store (for example Zustand) holds the current score, the undo stack, the latest analysis and UI state. Selectors derive what each component needs.
* Autosave writes to IndexedDB after each committed operation (debounced). Restoring an exercise restores notes, settings and profile overrides (MVP criterion 7).
* The app is a static site, installable as a PWA, with no account and no backend (Brief §24, §34).
* **As built (M8).** State stays in React (`useReducer` for the editor) rather than a store library; Zustand was not needed. Autosave writes the exercise 300 ms after the last change and at once when the page is hidden. The service worker (`public/sw.js`) stores every built file on the first visit, from a list the build writes (`precache.json`). It serves those files from the cache, and fetches the page from the network when it can, so a new version arrives on the next visit. A teacher's class link carries its settings in the address (`#class=`, base64url JSON), and nothing is sent to a server.

## 8. The Python reference checker

`tools/fs_reference.py` stays in the repository as a **test oracle**, not as a runtime dependency.

* Both implementations read the same `fixtures/*.json`. CI runs both and requires identical results.
* **Differential testing:** a seeded random generator produces thousands of complete and partial scores; CI compares the TypeScript and Python findings on all of them. Any difference is a bug in one of them, and it becomes a new fixture (rulebook preamble).
* The checker can be retired only when the TypeScript engine has an independent review by a teacher (Brief §26). Until then, two independent implementations of the rulebook are the best internal check.

## 9. Versioning

| Thing | Version | Stored in |
|---|---|---|
| Each rule | `ruleVersion`, bumped on any change in detection | Findings |
| Each profile | semver, bumped on any default change | Scores, findings, submissions, exercises |
| The engine | build version | `AnalysisResult` |
| The generator | version and seed | `Provenance` |
| The data schema | `schemaVersion` | Every stored record |

Old submissions are shown with the results they had. Re-analysing them with the current engine is a separate, explicit action.

## 10. Proposed technology (recommendations, Brief §24)

| Need | Proposal | Status |
|---|---|---|
| Language and build | TypeScript (strict), Vite | Proposed |
| UI | React | Proposed |
| Engraving | VexFlow 5 behind the adapter; Verovio later for MusicXML import and repertoire display | Recommended in `notation-evaluation.md` |
| Audio | Web Audio with own scheduler, and an own small sampler for the piano and strings (no Tone.js) | Built |
| Storage | IndexedDB through a thin wrapper (idb) | Proposed |
| Tests | Vitest (unit, fixtures, property tests with fast-check), Playwright (end to end) | Proposed |
| Oracle | Python 3 standard library only (`tools/fs_reference.py`) | In place |

No paid APIs, no backend, and no dependency added until a phase needs it (Brief §34).

## 11. Risks and how the design meets them

| Risk | Mitigation |
|---|---|
| Solver and validator drift apart | One rule implementation; property test "every solver output analyses clean"; lookahead constraints proven sound (§5.3). |
| Engraving library owns state or limits editing | Adapter boundary; overlays drawn by Punctus; library replaceable. |
| Rules silently change results | Rule and profile versions in every finding; fixtures as a contract; differential tests. |
| Search too slow on mobile | Worker, budgets, cancellation; first-species search space is small (about 15 options per slot). |
| Floating-point time errors | Rationals in the model; seconds only in audio (data model D2). |
| A preference rejects a valid answer | Severity comes only from the profile; only errors block "correct"; Fux's approved figures as the floor (rule-profile-comparison §4). |

## 12. Open decisions

* The engraving library (next deliverable).
* Ranking weights for musical quality (Q14), which need a teacher's review.
* Whether the MVP needs incremental validation at all. Measure before building it.
