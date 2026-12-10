# Canonical musical data model

Status: Phase 0 draft 1 (2026-12-03). Implements Brief §9. The theory definitions it relies on (T.PITCH, T.INTERVAL, T.MOTION, T.WINDOW, T.FRAGMENT) are in `counterpoint-rulebook.md` §1. Those definitions are not repeated here.

The model is the single source of truth (Brief §24). The editor changes it only through operations (§7). The renderer, the audio engine, the rules and the solver only read it, or read views derived from it (§5). Nothing authoritative lives in the engraving library, in MIDI, or in the UI.

---

## 1. Design decisions

| # | Decision | Why |
|---|---|---|
| D1 | **Pitch is spelled:** step, alter, octave. MIDI and the diatonic index are derived, never stored. | C♯ and D♭ must stay distinct (Brief §9). Every interval rule depends on spelling (rulebook T.INTERVAL). |
| D2 | **Time is an exact rational** (`{n, d}`, reduced, d > 0), measured in whole notes from the start of the score. One exception (added 2026-12-08): a ternary 3:1 exercise counts time in bars, so that every bar still lasts 1. Its metre is three beats of 1/3, a half note lasts 1/3 and the cantus note 1; the engraving draws them as a half note and a dotted whole note under 3/2 (`src/model/ternary.ts`). | Triplets, dotted values and later tuplets stay exact. Integer ticks fail on nested tuplets unless the tick base is chosen in advance. Ticks are *derived* for audio and MIDI (§5.5). |
| D3 | **Events are contiguous within a voice.** A voice is a gap-free sequence of notes, rests and empty slots. | Alignment checks become simple: the end of one event is the onset of the next. Gaps would make incomplete input ambiguous. |
| D4 | **Incomplete input is explicit.** An unfilled position is a `slot` event with a duration and no pitch. It is not a rest. | The engine must defer rules on missing notes rather than treat them as rests (rulebook T.WINDOW; Brief §31.10). This is the `_` in the fixtures. |
| D5 | **A tie is a property of the earlier note** (`tieToNext`). A tied pair is two events in the model and one sounding note in the derived timeline. | Notation needs both notes (bar lines, syncopation); analysis needs to tell ties from repeated attacks (Brief §9). |
| D6 | **IDs are stable and opaque.** Editing a pitch keeps the note's ID. Splitting a note keeps the ID on the first part. | Findings, hints, undo and progress records point at notes by ID. |
| D7 | **Measures are derived** from metre, pickup and onset. They are not containers. | One fact, one place. A whole-note event in 4/2 or a syncopation across a bar line needs no special structure. |
| D8 | **Profiles and rules are referenced by ID and version** in every score, finding and submission. | Results stay reproducible after rules change (Brief §17: store generator and profile versions). |
| D9 | **The model is plain JSON-serialisable data**, with a `schemaVersion` and migrations. | IndexedDB storage, fixtures, export, Web Worker messages and diffs all use the same shape. |

---

## 2. Core types

TypeScript notation. `Rational` is `{ n: number; d: number }`, always reduced. A small exact-arithmetic module owns it; floating point never touches time.

### 2.1 Pitch

```ts
type Step = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';
interface Pitch { step: Step; alter: -2 | -1 | 0 | 1 | 2; octave: number }  // C4 = middle C
// derived, pure functions: midi(p), dia(p), pitchClass(p), name(p) → "C#4"
```

### 2.2 Events

```ts
type EventId = string;  // opaque, stable, unique within the score
type VoiceId = string;

interface BaseEvent {
  id: EventId;
  onset: Rational;        // from score start, in whole notes
  duration: Rational;     // > 0
  locked: boolean;        // true for the cantus and other given material
  annotations?: Annotation[];
}
interface NoteEvent extends BaseEvent { kind: 'note'; pitch: Pitch; tieToNext: boolean }
interface RestEvent extends BaseEvent { kind: 'rest' }
interface SlotEvent extends BaseEvent { kind: 'slot'; allowedDurations?: Rational[] }  // unfilled exercise position
type MusicEvent = NoteEvent | RestEvent | SlotEvent;

interface Annotation {
  kind: 'figure' | 'label' | 'structural' | 'teacher-comment' | 'analysis';
  value: string;          // e.g. "6", "P", "cambiata"; renderer- and rule-independent
  source: 'user' | 'exercise' | 'engine';
}
```

The voice is not stored on the event. Every event belongs to exactly one voice's `events` array, so the voice is always known from the context. A `NoteRef = { voiceId, eventId }` addresses a note from outside the score, for example in findings.

### 2.3 Voice

```ts
interface Voice {
  id: VoiceId;
  name: string;                           // "Cantus", "Soprano", "Counterpoint"
  role: 'cantus' | 'counterpoint' | 'free';
  register: 'soprano' | 'alto' | 'tenor' | 'bass' | 'custom';
  range: { low: Pitch; high: Pitch };     // default from the register table (open-questions Q10: Jeppesen p.110)
  clef: 'treble' | 'treble-8vb' | 'soprano' | 'alto' | 'tenor' | 'bass';
  editable: boolean;                      // false: the whole voice is locked
  events: MusicEvent[];                   // contiguous, ordered by onset (D3)
  playback?: { timbre: string; volume: number; pan: number; muted: boolean };
}
```

Order in `Score.voices` is the *notated* order, top staff first. It is never used as the registral order. Rules compute registral order per moment, so crossing is handled correctly (rulebook T.MOTION).

### 2.4 Tonal frame

```ts
type TonalFrame =
  | { kind: 'mode'; final: Step; transposition: 0 | -1 }     // -1 = one-flat signature (Jeppesen p.107)
  | { kind: 'key'; tonic: Pitch['step']; tonicAlter: -1 | 0 | 1; quality: 'major' | 'minor' }
  | { kind: 'none' };                                          // free atonal studio work
```

The key signature is derived from the frame. A score may later carry a list of `{ onset, frame }` changes, for modulation in the tonal profiles (Phase 7). The MVP allows one frame per score.

### 2.5 Metre and tempo

```ts
interface Metre { beats: number; beatUnit: Rational; pickup?: Rational }  // 4/2 = {4, 1/2}
interface Tempo { onset: Rational; beatsPerMinute: number; beatUnit: Rational }
```

First-species exercises use one whole note per bar, so the metre is 2/2 (`{2, 1/2}`). An earlier draft said 4/2, which would put two whole notes in a bar (corrected in M1). (Fux and Jeppesen notate the cantus in whole notes; from second species on, Jeppesen drops bar lines in cantus exercises, pp.116–117). `Metre` drives the metric-strength map (§5.2), which second species onward needs.

### 2.6 Score

```ts
interface Score {
  schemaVersion: number;
  id: string;
  title: string;
  voices: Voice[];
  frame: TonalFrame;
  metre: Metre;
  tempi: Tempo[];                    // at least one, at onset 0
  profile: ProfileRef;
  context?: ExerciseContext;         // absent in free studio work
  harmonicContext?: HarmonicContext; // Phase 7: given figures or roman numerals
  createdAt: string; modifiedAt: string;
}
interface ProfileRef { id: string; version: string; overrides?: ProfileOverrides }
```

### 2.7 Exercise context

```ts
interface ExerciseContext {
  exerciseId: string;
  type: 'compose-counterpoint' | 'compose-cantus' | 'error-detection' | 'error-correction'
      | 'elaborate' | 'reduce' | 'missing-voice' | 'listening' | /* Brief §6, added per phase */ string;
  species: 1 | 2 | 3 | 4 | 5 | 'mixed' | 'free';
  ratio?: [number, number];          // 1:1, 2:1, 3:1 …
  cantusVoiceId?: VoiceId;
  fragment: boolean;                 // rulebook T.FRAGMENT
  practiceMode: 'guided' | 'traditional' | 'examination' | 'exploration';
  instructions: { text: string; lessonConstraints?: LessonConstraint[] };  // e.g. "do not cross" (Q6)
  provenance: Provenance;
}
interface Provenance {
  origin: 'curated' | 'generated' | 'user' | 'imported';
  generator?: { id: string; version: string; seed: string; config: object };
  verifiedSolutions?: number;        // count found by the solver within budget, or a lower bound
  sourceCitation?: string;           // only for fixtures that transcribe a textbook figure; never shown for exercises
}
```

`LessonConstraint` is how a lesson tightens a style rule without changing the profile. For example, "keep the voices uncrossed" switches on a lesson-only error for crossing. This is the Q6 decision in data form: crossing stays legal in the style, and the lesson forbids it as an exercise instruction. The exercises that link the species use the same mechanism: `link.frame` (the first-species frame an elaborate exercise keeps) and `link.passage` (the florid figure a reduce exercise works from) are lesson constraints, and their findings (LINK.\*) are lesson findings (`linking-species.md`). Findings from lesson constraints carry `origin: 'lesson'` so the feedback can say "this exercise asks you not to cross" rather than "crossing is wrong".

---

## 3. Profiles

A profile is data (rule-profile-comparison §3). The engine never branches on a profile ID.

```ts
interface Profile {
  id: string;                        // "strict-fux-2v"
  version: string;                   // semver; bumped on any default change
  basedOn?: { id: string; version: string };   // fux-literal is a delta on strict-fux-2v
  label: string; description: string; sources: string[];
  appliesTo: { voices: number[]; species: Array<number | string>; frames: Array<'mode' | 'key'> };
  rules: Record<RuleId, { enabled: boolean; severity?: Severity; params?: Record<string, unknown> }>;
  params: Record<string, unknown>;   // shared: closing_classes, spacing_suggest_notes, …
}
type Severity = 'error' | 'warning' | 'suggestion' | 'info';
type ProfileOverrides = Pick<Profile, 'rules' | 'params'>;   // user or lesson tweaks, stored on the score
```

The parameter names are those of `counterpoint-rulebook.md` §5 and the reference checker's `Params`. The effective profile is `base ⊕ overrides`, resolved once per analysis and stored in each finding as `profileId@version` plus a hash of the overrides. Overrides hold `rules`, `params` and, for species 2–5, `species` (changes to each species' parameter table); the student's rule selector writes them (`rule-profile-comparison.md` §11).

---

## 4. Findings

Brief §10 lists the required fields. This is the shape the engine returns and the UI consumes.

```ts
interface Finding {
  id: string;                        // deterministic: hash(ruleId, span), so the UI can keep focus across re-analysis
  ruleId: RuleId; ruleVersion: string;
  severity: Severity;
  origin: 'style' | 'lesson';        // §2.7
  status: 'confirmed' | 'provisional';   // provisional: may change when more notes arrive (not deferred)
  span: { start: Rational; end: Rational; notes: NoteRef[]; voices: VoiceId[] };   // ranges, not just notes
  evidence: Evidence[];              // intervals, motion, counts: what the explanation shows
  message: { key: string; args: Record<string, string | number> };   // template, localisable
  sources: string[];                 // "Fux/Mann p.30", "Jeppesen p.112": from the rule record
  hints?: HintLadder;                // Brief §15, five levels; level 5 references a verified correction
  uncertainty?: string;              // for [I] or [U] rules: what the reading assumes
}
type Evidence =
  | { kind: 'interval'; at: Rational; lower: NoteRef; upper: NoteRef; name: string }
  | { kind: 'motion'; from: Rational; to: Rational; type: 'parallel' | 'similar' | 'contrary' | 'oblique' | 'static' }
  | { kind: 'melodic'; from: NoteRef; to: NoteRef; name: string; direction: -1 | 0 | 1 }
  | { kind: 'count'; label: string; value: number; limit: number };

interface AnalysisResult {
  scoreHash: string; profile: ProfileRef; engineVersion: string;
  findings: Finding[];
  deferred: Array<{ ruleId: RuleId; needs: string }>;   // "the penultimate bar", "the complete line"
}
```

A **deferred** rule produces no finding at all. It appears only in `deferred`, so the UI can say "cadence not checked yet". A **provisional** finding is a real violation in the notes so far whose severity could change. For example, a repeated-note count may later cross a threshold. In first species no rule needs this status; it is kept for the later species.

---

## 5. Derived views (computed, never stored)

The analysis context is built once per analysis from the score and shared by every rule.

### 5.1 Sounding timeline
For each voice, merge tied notes into **sounding notes**: `{ pitch, start, end, attacks: EventId[] }`. A tie continues a sounding note. A repeated pitch without a tie starts a new one (D5).

### 5.2 Metric map
For any onset: bar number, position in bar, and metric weight (strong, weak, and the finer levels from the metre). Second species needs thesis and arsis (Fux p.41); first species needs only the bar.

### 5.3 Slices (verticals)
A slice is a maximal time span in which no voice starts or stops a sounding note. Each slice records, per voice, the sounding pitch (or rest or slot) and whether that voice **attacks** at the slice start. In first species one slice is one bar. For each pair of voices the slice gives a T.INTERVAL computed from the **sounding** registral order, and the voice roles say which is cantus.

### 5.4 Progressions
Between consecutive slices in which at least one voice attacks: the motion type per voice pair (T.MOTION, by voice identity), and the melodic interval per voice. Rules such as CP1.PERFECT.SIMILAR read this list.

### 5.5 Playback events
`{ voiceId, midi, startSeconds, durationSeconds, velocity }`, from the sounding timeline and the tempo map. Ticks or seconds exist only here (D2).

### 5.6 Completeness map
For each rule window (T.WINDOW): is the window filled? This is computed from slots, and it decides what is deferred.

---

## 6. Invariants (checked on load and after every operation)

1. Within a voice, events are sorted, contiguous, and start at 0 (or at the pickup). Every voice ends at the same total length.
2. Durations are positive and reduced. `tieToNext` is true only on a note followed by a note of the same `midi`, and the same spelling unless the profile allows an enharmonic tie.
3. Locked events cannot be changed by user operations. Only exercise setup and import write them.
4. IDs are unique within the score.
5. A `cantus` voice contains no slots and no rests (in species exercises).
6. Pitches whose spelling puts the higher `dia` at the lower `midi` are rejected (rulebook T.INTERVAL).

A violation is a bug or a corrupt file. It is never a musical finding. The loader reports it and refuses the score, or repairs it only with the user's confirmation.

---

## 7. Operations (the only way the editor changes the score)

Each operation is a pure function `(Score, args) → Score | Rejection`, plus its inverse for undo. Rejections are explicit: the operation targets a locked note, breaks alignment, and so on. They are never silent no-ops.

| Operation | Notes |
|---|---|
| `setPitch(ref, pitch)` | Fills a slot or changes a note. Keeps the ID (D6). |
| `setAlter(ref, alter)` / `respell(ref)` | Respell keeps `midi` and changes `dia` (C♯ ↔ D♭). |
| `transpose(refs, {diatonic} or {chromatic})` | Diatonic keeps the mode's pitch classes; chromatic chooses spelling from the frame. |
| `clear(ref)` | A note becomes a slot again (exercise) or a rest (studio). |
| `setDuration(ref, dur)` / `split(ref, at)` / `merge(refA, refB)` | Keeps voice contiguity: the neighbouring slot or rest absorbs or supplies time. |
| `splice(voice, start, count, events)` | Built (fifth species): replaces a run of events, so one undoable step can give a note a new value. The editor's `set-duration` command uses it: the events the note now covers are dropped and a gap it leaves becomes empty slots on the beat. The inverse is the splice that puts the old events back. |
| `toggleTie(ref)` | Validates invariant 2. |
| `insertEvent` / `deleteEvent` | Studio only. Exercises have a fixed rhythmic grid until second species. |
| `setLocked`, `addVoice`, `setFrame`, `setMetre`, `setProfileOverrides` | Setup and studio. |

Undo and redo are stacks of `{ op, inverse }`. Autosave writes the score after each committed operation (debounced). The undo history is kept in the session only.

---

## 8. Persistence records (IndexedDB, Brief §20 and §24)

| Store | Key | Holds |
|---|---|---|
| `scores` | score id | Drafts and studio work. The current `Score`. |
| `exercises` | exercise id | Curated and generated exercises: the starting `Score` with slots, plus `Provenance`. |
| `submissions` | id | An immutable copy of the score at submission, the `AnalysisResult`, the practice mode, and the hints used. |
| `attempts` | exercise id | Revision history (operation log or snapshots), hint levels opened, time spent. Hints are recorded, never penalised (Brief §15). |
| `skills` | skill id | Per-skill counters derived from findings by rule ID (Brief §20). Recomputable from submissions. |
| `profiles` | id@version | Built-in profiles (read-only) and custom copies. |
| `settings` | key | UI, audio, accessibility. |

Every record carries `schemaVersion`. Migrations run at open time and are covered by tests on stored fixtures.

**As built in M8 (2026-12-06).** The MVP keeps fewer stores than the table, with nothing lost (`src/persistence/`):

* `work` (key: the exercise's score id) folds `scores`, `exercises` and `attempts` together. It holds the score as JSON, which carries its own schema version and goes through the score migrations, plus the picker state, the spot-the-error answer, hint levels opened, the rules met (counted once per distinct finding) and when the exercise was first complete with no error.
* `submissions` holds each traditional-mode submission: the rules found and the hints used so far.
* `settings` holds one record: profile, feedback mode, overlays, theme, motion, text size, and the class settings from a teacher's link.
* `meta` holds the exercise that was open last, so the app reopens it.
* `attempts` (IndexedDB version 2, record schema 2) keeps every earlier attempt at an exercise. An attempt is kept when the student starts again, or opens a finished exercise again, instead of being overwritten. Schema 2 adds `errors` to work records: the errors among the rules met, by rule. A schema 1 record gets an empty `errors` when it is read.
* **Backup file** (the maintainer, 2026-12-06: Punctus is mainly for self-learners, so there are no accounts or server). "Save a backup" writes every store to one JSON file (`format: "punctus-backup"`, `version: 1`). "Restore from a backup" merges a file into another device and never deletes. For an exercise on both devices, the copy worked on more recently stays current and the other joins its history. Attempts and submissions already present are not added twice. Settings come along only to a device still on the defaults.
* `skills` is not stored. Progress is computed from `work` when it is shown, so it can always be recomputed. `profiles` is not stored either, because there are no custom profiles yet.

Records are migrated when they are read. A record from a newer Punctus, or a damaged one, is ignored rather than misread, and settings fall back to their defaults field by field. If the browser refuses IndexedDB (some private windows), Punctus runs with an in-memory store and says in Settings that work will not be kept.

---

## 9. Mapping from the fixture format

`fixtures/first-species.json` uses a compact form: `cf` and `cpt` are space-separated pitch names, `_` is a slot, `cfPosition` says which voice is below. A loader turns each fixture into a `Score`: two voices in 2/2, one whole note per bar, the cantus locked, `_` as `slot`, `frame = { kind: 'mode', final }`, and `fragment` copied into `ExerciseContext`. `expect` entries map to `(ruleId, severity, span.start bar)`. The TypeScript engine must reproduce the reference checker's results through this loader (rulebook preamble).

## 10. Open points

* **Enharmonic ties** (invariant 2): never in the strict profiles; needed only for chromatic tonal work (Phase 7).
* **Multiple tonal frames** for modulation: deferred to Phase 7, but `TonalFrame` changes are kept as a list so the schema need not break.
* **Lyrics and text underlay** (Gauldin 16c teaches text setting from chapter 2): an `Annotation` of kind `lyric` per note is enough for display. Text-setting rules would need syllable stress, which belongs with the `renaissance-vocal` profile, later.
* **MusicXML import** may contain voices that are not contiguous (gaps, overlapping layers). The importer must normalise them by inserting rests and splitting layers into voices, and report what it changed.
