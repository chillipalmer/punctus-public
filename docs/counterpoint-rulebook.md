# Counterpoint rulebook: two-voice first species

Status: Phase 0 draft 3 (2026-12-03; rules added from Jeppesen, Salzer & Schachter and Gauldin, and the maintainer's answers on Q16–Q18). Profile: `strict-fux-2v` (see `rule-profile-comparison.md` §4).
Executable twin: `tools/fs_reference.py`. Shared contract: `fixtures/first-species.json` (71 fixtures) and `fixtures/cantus.json` (27), all passing. The TypeScript engine in `src/counterpoint` reproduces both.
Second species (2:1) has its own chapter: `rulebook-second-species.md`.
Citation and claim-type tags (S, S-ed, S-ex, E, I, P, U): see `source-review.md` §1.

The Python checker is a research instrument for proving the fixtures. It is not the product engine. The TypeScript engine in Phase 2 must reproduce every fixture result exactly. Where this document and the checker disagree, that is a bug in one of them, and fixing it means adding a fixture.

---

## 1. Definitions (theory layer)

These definitions are shared by the validator, the solver, the generator and the correction engine (Brief §17: one authoritative definition).

### T.PITCH: spelled pitch
`{ step ∈ C D E F G A B, alter ∈ −2…+2, octave ∈ ℤ }`, in scientific notation (C4 = middle C).
* Diatonic index: `dia = 7·octave + index(step)`, with C=0 … B=6.
* Chromatic index: `midi = 12·(octave+1) + [0,2,4,5,7,9,11][index(step)] + alter`.
* C♯4 and D♭4 share a `midi` value but have different `dia` values. Spelling is never derived from MIDI.

### T.INTERVAL: spelled interval between two sounding pitches
Order the two pitches by (`dia`, then `midi`). Then:
* `size = dia_hi − dia_lo + 1` (1 = unison, 8 = octave, 10 = tenth …)
* `semis = midi_hi − midi_lo`
* `simple = 1` if size = 1, otherwise `((size − 2) mod 7) + 2`. Octaves and compound octaves therefore reduce to **8**, and only a true unison is 1. Rules can tell the two apart.
* `octs = (size − simple) / 7`, `dev = semis − 12·octs − REF[simple]`, with `REF = {1:0, 2:2, 3:4, 4:5, 5:7, 6:9, 7:11, 8:12}`
* Quality. Perfect family {1,4,5,8}: dev 0 → P, +1 → A, −1 → d (±2 → AA/dd). Other sizes: 0 → M, −1 → m, −2 → d, +1 → A.

The interval comes from spelling, so C–E is M3, C–F♭ is d4, F–B is A4, B–F is d5, and C–G♯ is A5 (fixtures F20A, F20B). Spellings where the higher `dia` has the lower `midi` (only reachable with double accidentals) are rejected as unsupported input [I].

### T.CONSONANCE: classification for two voices, strict profile
* **Perfect consonance:** quality P and simple ∈ {1, 5, 8}. Fux/Mann p.20 [S]
* **Imperfect consonance:** quality M or m and simple ∈ {3, 6}. Fux/Mann p.20 [S]
* **Dissonance:** everything else. That includes P4 (Mann n.1 p.20 [S-ed]; Kennan p.32 [S]), A4/d5 (p.20, p.34 [S]), and every augmented or diminished spelling of a consonant size, such as d4 or A5. The last group is [I]: Fux names only d5 and the tritone, and Punctus extends the principle by spelling.
* **Perfect class** of a perfect consonance: `1` (true unison), `8` (octave or compound octave), or `5` (fifth or compound fifth). "Consecutive" and "parallel" perfects compare the class, so a fifth followed by a twelfth counts as consecutive fifths [E].

### T.MOTION: between successive verticals
The calculation uses **voice identity** (cantus, counterpoint), not registral order, so it stays correct when the voices cross. Let `dL` and `dU` be the signs of the `midi` change in each voice.
* both 0 → `static`
* exactly one 0 → `oblique` (in first species this only happens with a repeated note, Mann n.3 p.29)
* opposite signs → `contrary`
* same sign, same `size` → `parallel`
* same sign, different `size` → `similar`

Fux's "direct motion" is `similar ∪ parallel` (p.21 [S]).

### T.MELODIC: melodic interval and direction
A melodic interval is T.INTERVAL between consecutive notes of one voice, plus a direction (+1, −1, or 0). It is a **step** if size = 2 and a **skip** (leap) if size ≥ 3. A chromatic semitone (A1) is neither, and is a forbidden melodic interval.

### T.MODE: mode and permitted alterations (strict profile)
* Finals D, E, F, G, A, C with untransposed natural pitch classes (p.33 [S]). B is excluded because it has no perfect fifth (p.33 [S]).
* **Cadential raise:** in the D, G and A modes the counterpoint's penultimate note is degree 7 raised (C♯, F♯, G♯) (Mann n.2 p.28 [S-ed]). In the E, F and C modes no raise is needed or allowed.
* **B♭** may replace B anywhere to avoid mi-against-fa (Fux Fig.14 p.36 [S-ex]; flats used "nonessentially", p.54 [S]). A per-exercise profile setting can forbid it [P].
* A sharp on C, F or G outside the penultimate bar is a **warning**: "generally not used" but accepted when it supports an ascending mi (p.39 [S]).
* Every other alteration is an **error** (p.34 [S]: an alteration "leaves the diatonic system").

### T.WINDOW: evaluation windows and incomplete input (Brief §31.10)
Every rule declares the data it needs.
* **local-vertical:** one complete vertical.
* **local-pair:** two adjacent complete verticals.
* **local-melodic(k):** k consecutive notes of one voice.
* **anchored:** needs a specific bar (the first, the penultimate, the last).
* **global:** needs the whole counterpoint.

A rule whose window is not yet filled is reported as **deferred**, never as passed and never as failed. Fixtures O7 and O8 cover this.

### T.FRAGMENT: snippets used in lessons and drills
A fragment has no beginning or end. Anchored and global rules are skipped, and every unison counts as interior.

---

## 2. Rule record schema

Each rule has these fields: **ID · Name · Principle · Sources (page, claim type) · Scope · Window · Detection (exact) · Exceptions · Parameters · Severity · Feedback (short) · Graduated hints · Correction strategy · Fixtures.**

Severity levels follow Brief §14. `error` is an exercise violation. `warning` is a stylistic weakness. `suggestion` is an optional musical improvement. `info` is shown only in explanatory overlays.

A finding carries: rule ID, severity, voice IDs, note IDs, bar range, evidence (intervals and motion), profile ID, and a `confidence` field. That field is reserved, and in first species every rule is deterministic.

---

## 3. Rules

### 3.1 Rhythm and texture

**CP1.RHYTHM.ONE_TO_ONE: note against note**
* Principle: each cantus note has exactly one counterpoint note of the same duration. No rests and no ties. Fux p.27 [S].
* Window: global (structure). Severity: error.
* Detection: for every cantus event, the counterpoint has exactly one event with the same onset and duration, and that event is a note.
* Notes: enforced by the Phase 1 editor's slot model, so the checker assumes it. A rest in place of the first note becomes legal only in second species (Fux pp.44–45 [S]).

### 3.2 Verticals

**CP1.VERT.DISSONANCE: consonances only**
* Principle: first species "consists only of consonances" (p.27 [S]). Dissonance is not yet available.
* Window: local-vertical. Severity: error.
* Detection: `classify(interval(cantus[i], cpt[i])) = dissonant`.
* Feedback: "Bar {i}: {name} is a dissonance. In first species every interval must be a third, fifth, sixth, octave or unison (or a compound of them)."
* Hints: (1) Look at bar {i}. (2) Check the vertical interval. (3) {name} is dissonant; the fourth counts as a dissonance in two voices. (4) Move the counterpoint by a step either way and recheck both neighbouring bars. (5) The concrete repair comes from the correction engine.
* Fixtures: F12, F13, F19, F20B.

**CP1.VERT.UNISON_INTERIOR: unison only at the ends**
* Principle: inside the line the two voices "would not be heard clearly enough" (p.38 [S]).
* Window: local-vertical, anchored by position. Severity: error.
* Detection: `size = 1` and `0 < i < n−1`. In fragments, every unison.
* Fixtures: F07, F18.

**CP1.SPACING.WIDE: voices far apart**
* Principle: close position sounds balanced (Mann n.10 p.36 [S-ed]). Voices normally stay within two octaves (Kennan p.38 [S]).
* Window: local-vertical. Severity: warning. Parameter `spacing_warn_semis = 24`.
* Detection: `semis > 24`.
* Fixture: F35.

### 3.3 Motion between verticals

**CP1.PERFECT.SIMILAR: no perfect consonance reached by similar or parallel motion**
* Principle: perfect consonances must be approached by contrary or oblique motion. Fux's Rules 1 and 3 (Fux 1725 p.42 [S]; restated in Mann pp.30, 32): perfect consonances are reached only by contrary or oblique motion. The reasons given: parallels take away the voices' independence (Mann n.2 p.21 [S-ed]), and hidden fifths "stand out by the diminution of the interval" (pp.32–33, Figs.7–8 [S]). Kennan agrees for two voices (pp.20–21 [S]).
* Window: local-pair. Severity: error.
* Detection: `perfect_class(v[i+1]) ≠ none` and `motion(i→i+1) ∈ {similar, parallel}`. Evidence `kind` = `parallel{class}` if `perfect_class(v[i]) = perfect_class(v[i+1])`, otherwise `direct{class}`. The rule covers simple and compound intervals, ascending and descending motion, and a d5 moving to a P5.
* Exceptions: none in `strict-fux-2v`. In `kennan-tonal-1to1`, a P8 reached with the upper voice moving by step and the lower voice leaping is allowed at cadences (Kennan p.21 Ex.4d).
* Feedback, parallel case: "Bars {i}–{i+1}: both voices move {direction} from one {class} to another, so the two lines briefly merge into one. Parallel {class}s are forbidden."
* Hints, following Brief §15's example:
  1. Examine bars {i}–{i+1}.
  2. Compare the vertical intervals and the direction each voice moves.
  3. Both voices ascend and the interval stays a perfect fifth.
  4. Approach a perfect interval by contrary or oblique motion, or choose an imperfect consonance.
  5. Replace {note} with {candidate}. This is shown only after the correction engine has validated the whole passage.
* Correction strategy: change one counterpoint note at i+1 (or at i), keeping the cantus locked. Prefer a step, contrary motion and an imperfect result. Recheck pairs (i−1, i), (i, i+1) and (i+1, i+2), the melodic rules on notes i−1 … i+2, and the anchored rules.
* Fixtures: F01 (the brief's C4–D4 against G4–A4), F02 (the corrected G4–F4 yields P5 → m3, contrary), F03, F04, F06, F07, F08, F09, F12, O6, O8. Negative cases: F10 (oblique), F11 (contrary), F16.

**CP1.PERFECT.CONSECUTIVE_CONTRARY: same perfect class twice by contrary motion**
* Principle: some teachers hold that consecutive fifths or octaves are not saved by contrary motion [E]. **None of the three sources says this**, but two later ones do: Salzer and Schachter's "antiparallel" fifths and octaves "are to be avoided" (S&S p.18 [S]), and Gauldin 18c forbids them (pp.46–47 [S]). Fux's Rule 1 explicitly allows perfect to perfect by contrary motion (Fux 1725 p.42 [S]), and his Fig.11 shows P5 → P8 by contrary motion approved [S-ex]. Kennan bans parallel and similar approaches only (pp.20–21 [S]). Belkin argues against blanket bans (p.16 [S]).
* Window: local-pair. **Profile option** `consecutive_perfect_contrary` ∈ {off, info, warning, error}. Default **off** in `strict-fux-2v`, following Fux. A teacher can raise it. Error in `kennan-tonal-1to1` and `salzer-schachter`, warning in `gran-lectures`. Fixture SS1-ANTIPARALLEL-8.
* Detection: `perfect_class(v[i]) = perfect_class(v[i+1]) ≠ none` and motion = contrary.
* Fixtures: F05A (default: nothing reported), F05B (option set to error).

**CP1.PERFECT.LEAP_INTO_OCTAVE: octave or unison reached by a skip from a wider interval**
* Principle: "the approach from a more remote consonance into an octave by a skip is … not to be tolerated" (p.38 Fig.19 [S]). The same holds for the unison (Fig.20 [S]).
* Window: local-pair. Detection: `perfect_class(v[i+1]) ∈ {1, 8}`, motion contrary, `semis(v[i]) > semis(v[i+1])` (the voices converge), and a skip (size ≥ 3).
  * The counterpoint skips → **error**.
  * Only the cantus skips → **info**. The cantus cannot be changed, so by analogy with p.39 the skip is tolerated [I].
* Open: whether diverging contrary skips into an octave are also meant (Q4).
* Fixtures: F14, F15.

**CP1.UNISON.LEFT_BY_SKIP: leaving a unison by a skip**
* Principle: "the progression from the unison into another consonance by a skip is bad in itself" (p.39 [S]). It is tolerated when the skip is in the cantus (p.39 [S]).
* Window: local-pair. Detection: `size(v[i]) = 1` and the counterpoint skips → **error**; only the cantus skips → **info**.

**CP1.BATTUTA: the beaten octave**
* Principle: a tenth moving into an octave, with the upper voice down by step and the lower voice up by step. Fux "leave[s] to your discretion" (pp.37–38 [S]). Mann n.14 reports Roth forbidding it [S-ed].
* Window: local-pair. Severity: info. Not reported for the final pair (Q5).
* Detection: `simple(v[i+1]) = 8`, `size(v[i]) = size(v[i+1]) + 2`, motion contrary, upper voice steps down, lower voice steps up.
* Fixture: F17.

**CP1.CROSS_RELATION.CHROMATIC: false relation**
* Principle: the "harsh relation" of F against F♯ (p.39 [S]).
* Window: local-pair. Severity: error.
* Detection: the letter of `lower[i]` equals the letter of `upper[i+1]` (or `upper[i]` and `lower[i+1]`) with a different `alter`.
* Fixture: F28.

**CP1.CROSS_RELATION.TRITONE: tritone between voices across a bar**
* Principle: mi against fa between two voices. "The rule is less strict" (Mann n.9 p.35 [S-ed]).
* Severity: **info**. Fux's own Fig.5 and Fig.14 contain this relation (fixtures X-FUX-FIG5, X-FUX-FIG14), so it cannot be a weakness in this profile.

**CP1.IMPERFECT.RUN: too many parallel imperfects**
* Principle: parallel imperfects "not more than three or four" (Mann n.2 p.21 [S-ed]). The same interval "no more than three or four times in succession" (Kennan p.37 [S]). Too much parallelism makes the lines lack "independence of curve" (Kennan p.37).
* Window: local-melodic. Severity: warning. Parameter `max_parallel_imperfect_run = 3` (the stricter reading of "three or four").
* Detection: a maximal run of verticals of the same `simple` imperfect size, each joined to the next by `parallel` motion, longer than the parameter.
* Fixtures: F26 (4 → warning), F27 (3 → none). The `gran-lectures` profile sets the parameter to 2 and the severity (reference option `imperfect_run`) to suggestion (rule-profile-comparison.md §8; G1-THIRDS-RUN-3).

**CP1.MOTION.SIMILAR_SHARE: prefer contrary and oblique motion**
* Principle: "contrary and oblique motion should be employed as often as possible" (p.27 [S]).
* Window: global. Severity: suggestion. Parameter `similar_share_suggest = 0.5`.
* Detection: (similar + parallel moves) / all moves > 0.5.
* Fixture: O3 (valid, receives only this suggestion; Brief §31.9).

**CP1.PROPORTION.PERFECT: more imperfect than perfect consonances**
* Principle: "more imperfect than perfect consonances should be employed" (p.28 [S]).
* Window: global, interior bars only (the ends are required to be perfect). Severity: warning.
* Detection: interior perfect count ≥ interior imperfect count.

**CP1.SPACING.SUSTAINED: wide spacing that lasts** (Q17, 2026-12-03)
* Principle: voices should not be more than a tenth apart, except briefly for a good line (Jeppesen p.112 rule 5 [S]; S&S p.19, "only temporarily … after the high point, normal spacing should reappear" [S]). No textbook in hand gives a bar count.
* The bar count comes from outside the textbooks: Open Music Theory and the Roger Williams University open textbook both say to exceed a tenth "only briefly (one or two notes)" [non-textbook, P].
* Window: run of notes. Detection: more than `spacing_suggest_notes` (2) consecutive counterpoint notes wider than `spacing_suggest_semis` (16, a M10) against the voice below or above. Counted in notes, not bars, so the rule carries into the later species (the maintainer, 2026-12-03). In first species one note is one bar. Severity: suggestion.
* Fixtures: F40, F41 (negative, two notes), F38.

**CP1.SPACING.TWELFTH: never beyond a twelfth** (profile option)
* Principle: "never more than a twelfth" (Gauldin 16c p.29 [S]); the same limit appears in Open Music Theory [non-textbook].
* Detection: any vertical wider than a P12 (19 semitones). Severity: parameter `spacing_max_twelfth`, **off** in `strict-fux-2v` (the maintainer, 2026-12-03). With it on, Punctus's own clean line O2 is flagged three times, which is why it is not the default.
* Fixtures: O2B, F43 (exactly a twelfth is allowed).

**CP1.CROSSING.EXTENDED: long voice crossing**
* Principle: Fux permits crossing (p.36 Fig.14 [S-ex]; Mann n.11 [S-ed]). Jeppesen goes further: crossing "cannot be recommended sufficiently", and without it "no real polyphony is possible" (Jeppesen p.113 n.3 [S]). Gauldin permits "short stretches" and warns that excessive crossing confuses the lines (Gauldin 16c pp.27, 29 [S]). In vocal writing, sustained crossing is rare (Belkin p.26 [S]).
* Salzer & Schachter call crossing "legitimate and valuable" but exclude it from the species exercises for teaching reasons (S&S p.19 [S]). Punctus follows that split: the style allows it, and early lessons ask students not to cross.
* Severity: suggestion. Parameter `crossing_suggest_bars = 4`. Fig.14 crosses for exactly 4 bars and is praised.

**CP1.CLIMAX.COINCIDENT: both voices peak together**
* Principle: coordinated accents signal something special (Belkin p.10 [S]). Independent contours aid independence (Kennan p.20 [S]).
* Severity: suggestion.

**CP1.OVERLAP: voices overlap without crossing** (Q16, adopted by the maintainer 2026-12-03)
* Principle: "If, without crossing parts, the lower voice moves to a tone higher than the preceding tone of the upper voice, or if the upper voice descends to a tone lower than the previous one of the lower voice, the parts are said to overlap … avoid the use of overlap" (S&S p.19 [S]). Fux, Jeppesen and Gauldin do not discuss it on the pages read.
* Window: local-pair. Detection: the voices are uncrossed in both bars, the first bar is not a unison, and `lower[i+1] > upper[i]` or `upper[i+1] < lower[i]` (by pitch) [I].
* Severity: suggestion (parameter `overlap`, or off). Warning in `salzer-schachter` (fixture SS1-OVERLAP). Fux's Figs. 5 and 14 raise no overlap.
* Fixtures: F42, F31, F36.

**CP1.LEAP.SIMULTANEOUS: both voices skip the same way**
* Principle: if both parts skip in the same direction, "none of the parts ought to skip more than a fourth", the octave excepted as "a sort of tone repetition" (Jeppesen p.112 rule 7 [S]). Salzer & Schachter: avoid simultaneous leaps, "especially leaps in the same direction involving melodic intervals larger than a fourth" (S&S p.19 [S]). Gauldin discourages "the simultaneous leaping of both voices in the same direction" (Gauldin 18c p.45 [S]). Fux does not state it.
* Window: local-pair. Detection: both voices skip (size ≥ 3) in the same direction, and at least one skip is larger than `simultaneous_leap_max_semis` (5, a P4) and is not a perfect octave [I].
* Severity: warning. A skip of a fourth or less in both voices is not flagged (Jeppesen's limit). Contrary simultaneous skips are not flagged; S&S calls them less harmful (p.19).
* Fixtures: F36, F37 (octave exemption), F09 (also a direct octave).

### 3.4 Opening, cadence and close (anchored)

**CP1.OPEN.INTERVAL**
* Principle: the beginning must "express perfection" (p.28 [S]) and establish the mode. A fifth *below* the cantus puts the music in another mode (p.31 [S]). Fux opens on a unison in Figs.14 and 21 [S-ex].
* Detection: counterpoint above → perfect class ∈ {1, 5, 8}. Counterpoint below → perfect class ∈ {1, 8}. Error.
* Fixture: O4.

**CP1.CLOSE.INTERVAL**
* Principle: the end must be a perfect consonance (p.28 [S]). Punctus narrows this to the octave or unison [I], because every two-voice first-species figure Fux gives ends on 8 or 1 (Figs.5, 6, 11–15, 21–23 [S-ex]) and the final must confirm the mode (p.31).
* Detection: perfect class ∈ `closing_classes`. **Profile option**, default {1, 8}. Adding 5 allows a final fifth. Error.
* Fixtures: O6 (default), O6B (fifth allowed).

**CP1.CAD.PENULT_INTERVAL**
* Principle: penultimate M6 if the cantus is below, m3 if the cantus is above (p.28 [S]).
* Detection: quality and simple size are (M, 6) or (m, 3) respectively. Compounds (M13, m10) are accepted [I]. Error. Where CP1.CAD.LEADING_TONE is not an error (`gran-lectures`), the unraised m6 or M3 is also accepted, so that the unraised note is reported once, by that rule.
* Fixtures: O5, O6, G1-UNRAISED.

**CP1.CAD.APPROACH**
* Principle: the counterpoint moves by step into the final. This follows from F7–F8 [I]: degree 7 to 1 above, degree 7 to 1 below.
* Detection: the melodic size from the penultimate to the final counterpoint note is 2. Error.
* Fixture: O6.

**CP1.CAD.LEADING_TONE**
* Principle: raise the 7th in the D, G and A modes (Mann n.2 p.28 [S-ed]).
* Detection: final ∈ {D, G, A} and the penultimate counterpoint note is the natural form of degree 7 (C, F or G). Error; a suggestion in `gran-lectures`, where the raise is "customary" but optional (reference option `leading_tone`).
* Fixtures: O5, G1-UNRAISED.

### 3.5 Melodic rules for the counterpoint

These apply to the counterpoint. Some of them also judge a cantus being composed (§3.7).

**MEL.INTERVAL.FORBIDDEN**
* Allowed: m2, M2, m3, M3, P4, P5, P8, the ascending m6, and P1 (repetition, see below).
* Forbidden:
  * every augmented and diminished interval, including the tritone (p.35 [S]; Mann n.1 [S-ed])
  * the chromatic semitone A1 (Mann n.1 [S-ed])
  * the M6 (p.37 [S])
  * 7ths (p.79 [S])
  * anything larger than an octave (Mann n.1 [S-ed])
  * the descending m6 (Mann n.1 [S-ed])
* Severity: error. Fixtures: F21, F22 (negative), F23, F24.

**MEL.REPEAT.TRIPLE / MEL.REPEAT.COUNT**
* Principle: repetition is occasional, and the same tone is not repeated more than once (Mann n.3 p.29 [S-ed]).
* TRIPLE: three equal pitches in a row → error; a warning in `fux-literal`, because Fux's own Fig.15 holds G for three bars (open question Q60; reference option `repeat_triple`). COUNT: more than `max_repetitions_total = 2` repetitions in the line → warning (Fux's Fig.5 has two).
* Fixtures: F25, X-FUX-FIG15, X-FUX-FIG15-LIT.

**MEL.LEAP.RECOVERY**
* Principle: compensate skips (Mann n.1 [S-ed]). "After a large leap … turn in the opposite direction" (Kennan p.15 [S]).
* Detection: a skip with `semis > leap_recovery_min_semis` (6, so P5 and larger) followed by motion in the same direction or by a repetition. Warning. Exception: when the next skip completes an accepted outline (below), MEL.LEAP.OUTLINE_NO_TURN judges it instead.
* Fixtures: F33, F34 (negative).

**Consecutive skips** (decided by the maintainer, 2026-12-03; the survey of all eight sources is in `exercise-generation.md` §3.1)

An **accepted outline** is two skips in one direction that either outline a major or minor triad within an octave (3+3, 4+3, 3+4), or split an octave into a fourth and a fifth (Gauldin 16c p.18 [S]; Kennan p.14 [S]). Fux's own cantus firmi use such outlines four times, always turning back afterwards (Fux 1725 pp.52–53 [S-ex]).

**MEL.LEAP.CONSECUTIVE_SAME_DIR**
* Principle: avoid successive skips in the same direction (Mann n.1 [S-ed]; S&S pp.6–7 [S]) unless they belong to one acceptable harmony (Kennan p.14 [S]).
* Detection: two consecutive skips in the same direction that are not an accepted outline. This includes two skips of a sixth or more (Kennan p.15 [S]), whose span exceeds the octave. Warning.
* Fixtures: F31, F32 (negative), F46 (negative, octave split).

**MEL.LEAP.OUTLINE_NO_TURN**
* Principle: "following any double leap, the line will almost always change direction" (Gauldin 16c p.18 [S]).
* Detection: an accepted outline followed by motion in the same direction. Warning. Not judged until the next note exists.
* Fixtures: F44, O10; F45 (negative).

**MEL.LEAP.RUN**
* Principle: avoid more than two consecutive leaps (S&S p.7 [S]).
* Detection: three skips in a row between adjacent bars, in any directions. Suggestion, once per run.
* Fixtures: F47, O9.

**MEL.LEAP.CONSECUTIVE_STRICT** (option `double_leap_strict`, off by default)
* Principle: S&S allow only skips of a third to continue in one direction (pp.6–7 [S]).
* Detection: an accepted outline other than two thirds. Severity from the option.
* Fixture: F48.

**MEL.OUTLINE.TRITONE**
* Principle: a tritone reached stepwise is avoided unless the line continues stepwise in the same direction (Mann n.9 p.35, after Jeppesen [S-ed]).
* Detection: a maximal stepwise run in one direction whose first and last notes form an A4 or d5. Warning.
* Fixtures: F29, F30 (negative).

**MEL.OUTLINE.DISSONANT: dissonant interval between turning points**
* Principle: "dissonant intervals … formed by the first and last tones of a motion in a single direction" produce a tension that elementary counterpoint cannot resolve (S&S pp.7–8 [S]). Gauldin: avoid short passages whose limits outline an augmented fourth; the diminished fifth is "not as crucial" (Gauldin 16c p.19 [S]). This resolves Q8.
* Detection: take the counterpoint without repeated notes and split it into runs in one direction. A run with at least one skip whose first and last notes form a 2nd, 7th or 9th, or any augmented or diminished interval except the d5, is flagged [I]. All-step runs stay with MEL.OUTLINE.TRITONE.
* Severity: warning (parameter `outline_dissonant`, or off).
* Why the d5 is exempt: Fux's approved Fig.14 rises E3–F3–A3–B♭3, a d5 outline, and Gauldin calls the d5 less crucial. The floor check keeps it unflagged.
* Fixtures: F38, F39 (negative, the Fig.14 shape), F31 (also two fourths).

**MEL.FLAT.MIXED: B♭ and B♮ close together in one line** (Q11, added 2026-12-07)
* Principle: B♭ is an occasional correction, used "nonessentially" (Fux/Mann p.54 [S]); a tritone is always corrected with B♭ (Gauldin 16c p.19 [S]). A line that moves between B♭ and B♮ within a few notes sounds chromatic, which the style avoids [I].
* Detection: a B♭ and a B♮ (any octave) in the counterpoint with at most `flat_mixed_window` notes between their positions, counting notes, so it carries into later species [P]. Each note is compared with the nearest earlier B.
* Severity: warning (parameter `flat_mixed`, or off). `flat_mixed_window` = 4 [P].
* Fixtures: F55 (three notes apart), F56 (five apart: nothing); second species F2-20.

**MEL.LEADING_TONE.SKIP_UP: leading tone reached by an ascending skip** (Q18, adopted 2026-12-03)
* Principle: "it is not so good to approach the seventh degree (leading tone) by an ascending skip … but it is permissible to approach it by a descending skip of a third" (Jeppesen p.111 [S]).
* Window: anchored (cadence). Detection: the counterpoint's penultimate note is a semitone below the final, and the note before it skips up to it. Severity: warning.
* Fixture: O9.

**MEL.CLIMAX.LEADING_TONE: the high point is the leading tone** (Q18, adopted 2026-12-03)
* Principle: "the listener expects a continuation to the tonic and does not accept the seventh step as a satisfactory high point" (S&S p.8 [S], said of the cantus; applied to the counterpoint [I]).
* Window: global. Detection: the counterpoint's highest note has the pitch class a semitone below the final. Severity: warning.
* Fixture: O10.

**MEL.RANGE.AMBITUS**
* Principle: stay within the clef's five lines (p.79 [S]). Lines tend to stay within a 12th (Kennan p.11 [S]).
* Detection: ambitus > `ambitus_warn_semis` (16, beyond a M10) → warning; > `ambitus_error_semis` (19, beyond a P12) → error [P]. A separate voice-range check against the register table (soprano, alto, tenor, bass) comes in Phase 2.

**MEL.CLIMAX.REPEATED**
* Principle: "avoid having the line move to the same high point … more than once" if a climax is wanted (Kennan p.7 [S]).
* Severity: **suggestion** (Fux's approved Fig.5 touches D5 twice).

**MEL.STEPWISE.SHARE**
* Principle: "a good balance between stepwise motion and skips" (Kennan p.20 [S]). Steps are the vocal norm and leaps act as accents (Belkin p.8 [S]).
* Detection: skips / moves > 0.5. Suggestion.

### 3.6 Mode

**CP1.MODE.CHROMATIC** (error) and **CP1.MODE.FICTA_NONCADENTIAL** (warning): see T.MODE. Fixtures: F20B, F28.

### 3.7 Cantus-firmus rules (CF.*)

Adopted in M2 (2026-12-03) from the draft in `exercise-generation.md` §3, which keeps the sources and claim types for each rule. Executable in `tools/fs_reference.py` (`analyse_cantus`) and checked by `fixtures/cantus.json` (Fux's five cantus, two of Cherubini's subjects, and 20 original cases). Used when a student composes a cantus (Brief §6) and by the generator, which treats every warning as an error.

* **Windows.** Every CF rule needs the whole cantus (at least three notes) and is deferred until it is complete. The shared melodic rules below run on whatever is there.
* **Shared melodic rules.** The cantus is also judged by MEL.LEAP.CONSECUTIVE_SAME_DIR, MEL.LEAP.OUTLINE_NO_TURN, MEL.LEAP.CONSECUTIVE_STRICT (option), MEL.LEAP.RUN, MEL.OUTLINE.TRITONE and MEL.OUTLINE.DISSONANT, treating the line as having no anchors (as in a fragment). The cantus does not use MEL.INTERVAL.FORBIDDEN or the repeat rules: CF.INTERVAL and CF.REPEAT replace them.

| Rule | Severity | Detection | Bars reported |
|---|---|---|---|
| **CF.ENDS.TONIC** | error | first or last note not on the final | 1–n |
| **CF.ENDS.SAME_OCTAVE** | error | first and last notes differ in `midi` | 1–n |
| **CF.END.STEP_DOWN** | error | the last move is not a descending step | n−1 – n |
| **CF.END.LEAP_BEFORE** | error | the move into the penultimate note is larger than a third | n−2 – n−1 |
| **CF.RANGE** | error | highest minus lowest > 16 semitones (a M10) | 1–n |
| **CF.CLIMAX.SINGLE** | error | the highest pitch occurs more than once | 1–n |
| **CF.REPEAT** | error | two adjacent notes with the same sound | k – k+1 |
| **CF.INTERVAL** | error | a move other than m2, M2, m3, M3, P4, P5, m6, M6 or P8 (either direction) | k – k+1 |
| **CF.LEAP.TURN** | warning | a leap larger than a third followed by motion in the same direction, unless the two skips form an accepted outline (the maintainer, 2026-12-03) | k – k+2 |
| **CF.LEAP.COUNT** | warning | fewer than 2 or more than 4 skips | 1–n |
| **CF.PITCH.DOMINANT** | warning | one pitch more than three times | 1–n |
| **CF.SEQUENCE** | error | x y x y in `midi` | k – k+3 |
| **CF.CLIMAX.POSITION** | warning | the first highest note is among the first two or last two notes | that note |
| **CF.VARIETY** | warning | fewer than five different pitches | 1–n |
| **CF.CADENCE.CROSS** | error | in the D, G and A modes, the unraised 7th two bars before the end: it would make a false relation with the counterpoint's raised 7th in the penultimate bar (derived from CP1.CROSS_RELATION.CHROMATIC [I]) | n−2 |

### 3.8 Lesson constraints

Lesson constraints tighten the style for one exercise without changing the profile (data model §2.7). They are switched on by the exercise, carry `origin: 'lesson'`, and their feedback says "this exercise asks you to …" rather than "this is wrong".

**LESSON.NO_CROSSING: keep the voices uncrossed** (Q6)
* Principle: crossing is legal in the style (Fux p.36) but early lessons ask students not to cross (S&S p.19; Kennan p.38).
* Window: local-vertical. Severity: error, set by the profile's entry for the rule. Switched on by the lesson constraint `no-crossing`.
* Detection: in any bar, the voice written below sounds higher than the voice written above.

---

## 4. What the rules do not yet judge (honest limits)

* **Musical quality beyond these indicators.** A search with the checker found **232** counterpoints above and **113** below the original cantus CF1 (range C4–G5, and G2–D4) that raise no error, warning or suggestion (recounted 2026-12-07 after MEL.FLAT.MIXED; 248 and 117 on 2026-12-06, 313 and 152 in Phase 0, 571 and 694 in draft 1; see testing-strategy §3.4). Many of them are dull. Ranking good from merely legal needs preference scoring (Brief §16–17). "Show other solutions" ranks by the textbooks' own priorities (§4.1); a teacher should still rank a sample blind (Q14).
* Tonal cantus (Kennan) needs the harmony layer, which is not specified here.
* Cantus length (8 to 16 notes, S&S p.4) is a generator setting, not a rule.

### 4.1 Ranking valid answers ("Show other solutions")

None of the sources ranks its recommendations against each other. Punctus orders them by how many of the sources in hand state each one and how firmly, reading them for the default profile (Fux). The ingredients are stated by the sources; the **order and weights are Punctus's reading [I]**. Each weight is half the one above it, so an earlier quality usually decides (`src/counterpoint/solutions.ts`). The ranking only orders valid answers; it never decides what is correct. The separate musical-quality analysis, which describes a finished line to the student, is designed in `quality-analysis.md`; Since 2026-12-08 the ranking uses its reading second, after the rules (Q69).

The answers shown use B♭ only as a correction: where B♮ would form a tritone with an F, against the cantus or within the line's motion in one direction, or where the cantus itself uses B♭ (Fux/Mann p.54 [S]; Gauldin 16c p.19 [S]; Q11). The student may still write B♭ anywhere; the dead-end check and repairs search with B♭ allowed everywhere, so they never miss a completion.

| # | Quality | Sources | Why it is here |
|---|---|---|---|
| 1 | No warnings or suggestions left | each rule's own sources (§3) | These are already the sources' rules, so a fully clean answer comes first. |
| 1a | The musical-shape reading (added 2026-12-08, Q69) | `quality-analysis.md` §3 | The measures the student is shown, so that what Punctus recommends and what it explains agree. The qualities below remain as finer tie-breaks. |
| 2 | Thirds and sixths inside the exercise, rather than fifths and octaves | Fux p.28 [S]; S&S p.19 [S]; Kennan p.37 [S] | All three state it; Fux states it as a rule of first species. |
| 3 | Contrary motion | Fux p.27 [S] ("as often as possible"); Jeppesen p.112 rule 8 [S] | Two sources, both firm. |
| 4 | Few repeated notes | Mann n.3 p.29 [S-ed]; Jeppesen p.111 [S]; S&S p.19 [S]; Kennan p.38 [S] | Four sources, but three allow an occasional repetition, so it ranks below the two firm rules. |
| 5 | One highest note, reached once | Kennan pp.5–7 [S]; S&S p.8 [S]; Jeppesen p.110 [S] | Three sources, but Fux's own Fig.5 repeats its high note, so under the Fux profile it ranks lower. |
| 6 | Stepwise motion | S&S pp.4–7 [S], for the cantus; Mann n.1 p.27 [S-ed], compensate skips | Stated for the cantus; applying it to the counterpoint is Punctus's reading [I]. |
| 7 | No one pitch dominating | S&S p.8 [S] | One source. |

## 5. Profile parameters (`strict-fux-2v` defaults)

| Parameter | Default | Basis |
|---|---|---|
| `max_parallel_imperfect_run` | 3 | Mann n.2 p.21; Kennan p.37 ("three or four") |
| `leap_recovery_min_semis` | 6 | P |
| `ambitus_warn_semis` / `ambitus_error_semis` | 16 / 19 | Kennan p.11; Fux p.79; P |
| `spacing_warn_semis` | 24 | Kennan p.38 |
| `similar_share_suggest` | 0.5 | Fux p.27; P |
| `leap_share_suggest` | 0.5 | Kennan p.20; P |
| `max_repetitions_total` | 2 | Mann n.3 p.29; Fig.5 |
| `crossing_suggest_bars` | 4 | Fig.14 |
| `simultaneous_leap_max_semis` | 5 | Jeppesen p.112; S&S p.19 |
| `outline_dissonant` | warning | S&S pp.7–8; Gauldin 16c p.19 |
| `double_leap_strict` | off (option) | S&S pp.6–7; the maintainer 2026-12-03 |
| `flat_mixed` / `flat_mixed_window` | warning / 4 notes | Fux/Mann p.54; Gauldin 16c p.19; window P (Q11) |
| `overlap` | suggestion | S&S p.19; the maintainer (Q16) |
| `spacing_max_twelfth` | off (option) | Gauldin 16c p.29; the maintainer (Q17). A warning in `renaissance-vocal` (every species) since 2026-12-10, as Gauldin 16c is its own source |
| `spacing_suggest_semis` / `spacing_suggest_notes` | 16 / 2 | Jeppesen p.112; S&S p.19; bar count non-textbook (Open Music Theory) |
| `opening_above` / `opening_below` | {1,5,8} / {1,8} | p.28, p.31 |
| `closing_classes` | {1,8} (option) | p.28 + I |
| `consecutive_perfect_contrary` | off (option) | Fux 1725 p.42 Rule 1 |
| `major_sixth_up` | error (option: warning, suggestion, off) | Fux/Mann p.37; off in `salzer-schachter`, which follows the masters (rule-profile-comparison.md §10) |
| `phrygian_fifth_close` | no (option) | Fux/Mann p.28; on in `renaissance-vocal` (Jeppesen p.112 rule 2; rule-profile-comparison.md §10) |
| `opening_unison_leap` | no (option) | Fux/Mann p.39; on in `salzer-schachter` and `renaissance-vocal` (Jeppesen pp.112–113; rule-profile-comparison.md §10) |
| `minor_sixth_down` / `major_sixth_down` | error / error (option: warning, suggestion, off) | Fux/Mann p.37; off in `prout` (Prout §17; rule-profile-comparison.md §12). Species 2–5 keep their own `minor_sixth_down` default (Q56) |
| `dim_leap_return` | no (option) | Fux/Mann p.37; on in `prout`: a diminished fourth, fifth or seventh followed by a note within it (Prout §19) |
| `open_tonic_chord` | no (option) | p.28, p.31; on in `prout`: the opening may be a third or fifth over the tonic in the lower voice (Prout §§123, 182, 229, 266). Every species reads it |
| `key_raised_degrees` | no (option) | p.39; on in `prout`: the raised sixth and seventh above the tonic are not ficta (Prout §§186, 219–220). Every species reads it |
| `cantus_lt_close` | no (option) | p.28; on in `prout`: a cantus ending 7-1 takes the second degree in the counterpoint, m3 above or M6 below (Prout §§120–122). First species |
| `cadence_bass_dominant` | no (option) | p.28; on in `prout`: the counterpoint below may leap from the dominant to the tonic, up a fourth or down a fifth (Prout §§119–120, 184, 309). First and fifth species |
| `penultimate_above` / `penultimate_below` | M6 / m3 (+compounds) | p.28 |
| `allow_b_flat` | true | Fig.14 |

## 6. Fixtures

`fixtures/first-species.json` holds 71 fixtures (v0.6.0). Verify them with `python3 -I tools/fs_reference.py fixtures/first-species.json`.

`fixtures/cantus.json` holds 27 cantus fixtures (v0.1.0): Fux's five cantus and Cherubini's Ex.113 and Ex.29 as exemplars, then 20 original cases covering every CF rule. Verify them with `python3 -I tools/fs_reference.py fixtures/cantus.json`.

The TypeScript engine (`src/counterpoint`) reproduces both files, and a differential test compares it with the checker on 10,000 random exercises, the checker's own clean solutions, and 3,000 random cantus lines (testing-strategy.md §4).

* **2 source exemplars** (Fux Figs. 5 and 14) set the "must accept" floor. They are internal only.
* **16 original full exercises**, all but two on the original cantus CF1 = D4 F4 E4 G4 F4 A4 G4 F4 E4 D4 (F53 and F54 use short original cantus). They include clean solutions above and below, a valid-but-parallel line, opening, cadence and closing errors, and two incomplete inputs.
* **53 original fragments**. Together with the full exercises there is at least one fixture for every rule (a unit test enforces this): positive cases, negative cases, boundaries (3 against 4 parallel thirds), spelling cases (M3 against d4), the brief's parallel-fifth example and its correction.

Each fixture lists its expected findings by rule, severity and bar. "No other findings" is part of the expectation. Phase 2 will add: tie and rhythm cases (not applicable in 1:1), multi-voice cases (Phase 6), and an independent review of every fixture by a qualified teacher (Brief §26).
