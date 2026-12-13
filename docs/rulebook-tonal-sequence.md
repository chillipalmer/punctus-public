# Rulebook: sequence (Kennan)

Status: draft 1 (2026-12-12), research. Executable twin: `tools/tsq_reference.py`. Shared contract: `fixtures/tonal-sequence.json` (14 fixtures, all original). Profile: `kennan-tonal-1to1`. This is package P3 of the coverage plan (`coverage/plan.md`, milestone M2a): items KEN.02.14 (sequence as such), KWB.011 (answer a sequence in the given voice), KWB.043 (complete sequential patterns, two voices) and KWB.055 (the same in three voices). Episodes, inventions and fugue (chapters 10, 13-16) depend on it.

Markers, as in the other rulebooks: **[S]** Kennan says it; **[I]** our reading or our test where he gives none.

## 0. What Kennan teaches and sets

| Source | Pages | What it says |
|---|---|---|
| Kennan | p.16, Ex.25 | "Sequence, in which a melodic element recurs on another scale step, is much more frequent than literal repetition in this style, and is an extremely common and important device." It "is always conceived with some harmonic objective in mind", and most sequences "have a linear function" (step-progressions). |
| Kennan | pp.16-17, Ex.26-27 | A sequence "often justifies the use of some unusual feature which, if stated only once, might sound improbable and accidental": a leap of a 7th to an unexpectedly long note, a step-leap succession, repeated notes. |
| Kennan | p.17 | "However, there is a limit to what sequence will justify. A feature that is actually objectionable rather than merely unusual will not become any more acceptable with restatement. Also ... too many consecutive appearances of a pattern in a sequence make for a monotonous and over-obvious effect. As a rule, three may be considered a safe limit." |
| Kennan | p.17, Ex.28 | Sequences of the rhythm alone are possible; rhythmic corroboration is more often a characteristic pattern. |
| Kennan | p.20, p.22 (Ex.1, Ex.5) | A sequence in each voice at once corroborates the patterns and gives added interest. |
| Kennan | p.24 | "Sequences often justify the use of a doubling that might otherwise be questionable." |
| Kennan | ch.5 (V7/IV, V7/V) | The seventh of a secondary dominant "is included as part of a sequence". |
| Kennan | pp.61-65 | In 3:1 and 4:1, repeated notes across groups and the anticipating sixteenth "are ruled out in these exercises", but "in actual music ... would be acceptable if used in sequential fashion—not merely in isolated instances". |
| Kennan | p.75, p.78 | Repeated notes (rather than ties) between groups are "occasionally seen in sequential patterns"; a short-long figure is "sometimes used in a sequential pattern". |
| Kennan | pp.134-136 | Episodes "are nearly always sequential"; a two-note figure is "not enough to qualify as a sequence"; Bach extends a two-statement motive "to include a third appearance". Assignment 4 (p.144): "Extend each of the brief passages given in the Workbook to form a sequential episode" (Workbook p.43). |
| Workbook | p.11 | 2:1: "Where a sequence occurs in the given voice, use one in the added voice as well." |
| Workbook | p.43 | "Two voices; completing of sequential patterns. Extend each of the following brief passages by means of sequential repetition, up to the point indicated." Motives by Bach, Handel, Pachelbel; end points such as "(4th beat)". |
| Workbook | pp.55-56 | The same in three voices; in one exercise two different three-measure patterns, "the basic motion of the first sequence is upward, that of the second, downward". |

Kennan's own examples and the Workbook's motives are not reproduced. Punctus uses original patterns in his formats (project owner's decision, 2026-12-12: original patterns now, Bach's own sequences later, once the Bach florid mode is in the app).

## 1. What a sequence is (SQ.FIND)

A **sequence** in one line is a figure of **three or more notes** that comes back **at once**, **in the same rhythm**, starting a **constant number of scale steps** from the statement before [S p.16, p.134; the numbers are I]. Every statement has the same intervals counted in scale steps (a **tonal** sequence). If the semitones are kept too, it is **real**. A figure moved by no step is repetition, not sequence.

* **The link may change** [I]: the last note of a statement often bends towards the next statement or the cadence (Workbook p.43's passages end "up to the point indicated"). A statement whose last note differs still counts, if the figure has at least four notes, so that three notes still match.
* **Not a figure** [I]: a plain scale, or any line moving by one repeated interval, matches itself at every step. A run whose notes all move by the same interval is not reported.
* **Which reading** [I]: where several figure lengths explain the same notes, the reading that covers most notes wins, then a strict one over a changed link, then the shorter figure (more statements). Runs do not overlap.
* **Answering** [I]: in two voices, a sequence in the added voice answers one in the given voice when its statements are as long as the given voice's and it covers at least half of the given sequence's time.

## 2. The limit (TSQ.LIMIT)

**TSQ.LIMIT, suggestion** [S p.17]: a fourth statement in a row. "Three may be considered a safe limit." It is marked at the first note of the fourth statement. It is a suggestion because Kennan says "as a rule", and because Bach often goes further (section 7).

Fixtures SQM-FOUR (marked), SQM-THREE (not).

## 3. What a sequence justifies (TSQ licence)

A feature that is **merely unusual** and comes back **at the same place of two statements or more** is shown as information ("justified by the sequence"), not marked [S pp.16-17, 24, 61-65, 75, 78]. An **objectionable** feature is never justified, however often it comes back [S p.17].

| Justified when it recurs (merely unusual) | Never justified (objectionable) |
|---|---|
| TN.MEL.REPEAT (repeated notes, p.61c, p.75), TN2.MEL.ANTICIPATED (p.65e), TN2.MEL.STEP_LEAP and TN2.MEL.LEAP_TURN (Ex.26), TN2.MEL.LEAPS, TN.MEL.INTERVAL when it is a warning (a 7th, Ex.26; a diminished interval), TN.VERT.OCTAVE and TN.VERT.DOUBLED_THIRD (a doubling, p.24), TND.TIE.UNUSABLE and TND.RHYTHM.SNAP (pp.75, 78), TML.RHYTHM.WEAK_LONG (Ex.26's long top note) | parallels, unresolved non-harmonic tones, dissonance, augmented leaps (TN.MEL.INTERVAL error), spelling and key, harmony, the basis |

"The same place" is the same beat of the statement [I]. The licence applies where Kennan speaks of "actual music": the sequence exercises of this rulebook, and later episodes. In the stage exercises (1:1 to 4:1, the mixed and divided stages) the same features stay as they are, because Kennan rules them out "in these exercises" (p.61) (Q223).

Fixtures SQ-DM-MODEL (a step-leap at each join, justified), SQ-F-BADMODEL (an augmented fourth that recurs is still an error), SQ-G-STEP (a step-leap that occurs once stays a warning).

## 4. Completing a sequential pattern (TSQ.PATTERN, TSQ.ALTERED)

The exercise of Workbook pp.43 and 55-56 [S], in original patterns:

* **Given**: one statement in every voice, on the pulse grid of divided activity (`rulebook-tonal-divided.md`), with its 1:1 basis (one note a beat in each voice); the step (scale steps per statement, shown as the first note of the second statement and in words); and the end point, a beat count, which can fall inside a statement.
* **Asked**: continue every voice by sequential repetition up to the end point. The last beat holds one note, the first note of the next statement.
* **The answer** is the statement moved by the step, note for note. It is unique up to the spelling of the sixth and seventh degrees in minor.

Judging:

* **TSQ.PATTERN, error** [S]: a note, or a hold, that is not the model's moved by the step (the letter and octave must match). One finding per voice and beat.
* **TSQ.ALTERED, warning** [I]: the right letter but a note outside the key, for instance a secondary leading tone. A tonal sequence stays in the key. In minor the natural and raised sixth and seventh are both in the key; the minor-scale rule TN.MINOR.SIX_SEVEN and the harmony judge which one fits (Q226). A real or modulating sequence (Kennan's ch.5 secondary dominants, his ch.10 modulating episodes) needs the chromatic divided checker, which does not exist yet (Q224).
* **The counterpoint** [S]: the whole passage is judged by the stage checker of its texture, `tnd_reference.py` (two voices) or `t3k_reference.py` "convert" (three voices), as a fragment (no opening or cadence rules), against the model's basis moved by the step, with the licence of section 3. The moved basis is the exercise's, not the student's, so it is read but not judged (`basis_check=False`): a descending-fifths sequence has a root-position vii°, runs of parallel tenths and leaps in both voices at once, which 1:1 would mark. Where a basis note is written in the key with another spelling (a raised seventh), the student's spelling is read.

Two findings matter most to a student, and both happen at the **join** between statements: the step into the next statement, and the intervals that the transposition changes. Moving a pattern by a scale step changes the size of some intervals. A perfect fourth becomes an augmented one where it lands on the fourth and seventh degrees (SQ-F-BADMODEL: F3-C3 becomes E3-Bb2 in F major), and a contrary fifth into an octave can become a pair of fifths. Such a pattern cannot be continued cleanly, so **the library offers only patterns whose exact continuation is clean** [I], and every model is checked that way (section 10).

Fixtures SQ-C-MODEL, SQ-G-MODEL, SQ-DM-MODEL, SQ-F-MODEL (two voices), SQ3-C-MODEL (three), and the faults SQ-C-WRONG (one note off), SQ-C-ALTERED (a chromatic note), SQ-G-STEP (a statement moved by a third), SQ3-C-WRONG (a statement not moved), SQ-F-BADMODEL.

## 5. Answering a sequence in the given voice (TSQ.ANSWER)

**TSQ.ANSWER, suggestion** [S Workbook p.11]: the cantus has a sequence and the counterpoint has none over it. It is marked at the beat where the cantus's second statement starts. The exercise is 2:1 (`tn2_reference.py`, unchanged) on an original cantus whose first bars are a sequence; the cantus may change the last note of a statement to reach its cadence (the link, section 1).

Fixtures SQA-C-MODEL (bar 2 of the counterpoint is bar 1 a third higher, like the cantus), SQA-C-NONE (clean, but no sequence: one suggestion).

## 6. Sequence in a single line (TML.CORROBORATION)

`tml_reference.py`'s TML.CORROBORATION (p.16 item 6) counted a returning four-note figure or bar rhythm. With `sequence_corroborates` (on by default; the app's `melody.ts` does the same) it also counts any sequence found by section 1, so a melody corroborated only by a three-note figure in sequence is no longer told that nothing comes back (Q221 revisited, Q228). All 36 melody fixtures keep their findings. A melody also gets TSQ.LIMIT.

## 7. Calibration on Bach

`find_sequences` was run on every voice of the 48 movements already used in the Bach studies (`bach-florid.md`, `rulebook-bach-practice.md`: the 15 Inventions, 11 Sinfonias, 16 WTC fugues, the Musical Offering ricercar, and from the Art of Fugue the four two-voice canons and Contrapunctus 8; Bach-corpus encodings, by Craig Sapp's permission), split at rests. Script and results: project files `punctus/research/sequences/` (`calib.py`, `calib-out.json`).

| | runs | 2 statements | 3 | 4 or more | beyond the limit, of runs of 3+ |
|---|---|---|---|---|---|
| Inventions | 291 | 227 | 53 | 11 | 17% |
| Sinfonias | 248 | 196 | 41 | 11 | 21% |
| WTC fugues and the ricercar | 687 | 554 | 108 | 25 | 19% |
| Art of Fugue | 338 | 252 | 56 | 30 | 35% |
| **All** | **1,564** | **1,229** | **258** | **77** | **23%** |

Most of Bach's sequences have two statements; three is common; more than three happens in about one run of five that reach three, most in the canons. Invention 1, bars 3-4, is one of them (the inverted motive four times, falling a third each time). This supports Kennan's "as a rule" and a suggestion, not a warning. The finder was checked by eye on Invention 1, both voices: it finds the motive answered at the fifth (bars 1-2), the four-fold falling sequence of bars 3-4, and the three-fold rising sixteenth figure of bars 5-6 and 13-14.

## 8. Parameters

| Name | Default | Source |
|---|---|---|
| min_notes | 3 | p.134 (two notes are not enough) |
| min_notes_loose | 4 | [I] a changed link still leaves three notes matched |
| max_notes | 16 | [I] up to two bars of sixteenths in 2/4 |
| limit | 3 | p.17 |
| limit_severity | suggestion | p.17 "as a rule"; section 7 |
| answer_severity | suggestion | Workbook p.11 |

## 9. Not modelled

* **Real and modulating sequences** (Q224): chromatic divided counterpoint does not exist; the completion exercise is tonal.
* **Sequences of the rhythm alone** (p.17) and step-progressions (Ex.25's linear function): described, not checked.
* **Modified sequences** where a statement is ornamented or inverted: not found as sequences (p.136 "slightly changed version" belongs to episodes).
* **Two different patterns in one passage** (Workbook p.56): the format holds one pattern; two patterns in a row can be two exercises.
* **Bach's own sequences as exercises**: later, with the Bach florid mode (owner's decision, 2026-12-12).

## 10. Exercises (for the app)

* **Complete the sequence** (two and three voices): an original pattern, its basis numerals shown under the staff, the first statement given in every voice and the first note of the next in the upper voice, the step said in words ("each statement a step lower") and the end point marked. The student writes the rest of every voice; the answer is the exact continuation. A new kind in the tonal picker, after Stage V (divided activity), since the patterns use its grid.
* **Answer the sequence** (2:1): an original cantus with a sequence in Stage II's 2:1, with TSQ.ANSWER added.
* **Write a melody**: TSQ.LIMIT added, and TML.CORROBORATION counts sequences.
* A short lesson on sequence (Kennan pp.16-17, p.24, p.61, Workbook p.11), before the exercises.

**Built** (app): `src/counterpoint/tonal/sequence.ts` (finder, limit, pattern, licence, answer; parity with this checker on the fixtures and 300 random lines), `sequenceScore.ts` on the divided and three-voice scores, the picker's "Complete the sequence" (SQ-C, SQ-G, SQ-DM, SQ-F, SQ3-C) and "Answer the sequence" (the SQA cantus, 2:1 below) in `src/library/sequences.ts`, lesson 16.3, and TSQ.LIMIT and sequence corroboration in "Write a melody".

## 11. Fixtures

`fixtures/tonal-sequence.json` is checked by `python3 -I tools/tsq_reference.py fixtures/tonal-sequence.json`, which is part of `npm run oracle` and CI. The builder is in the project files (`punctus/tools/sequences/build_fixtures.py`). `at` is the beat (1-based) for "complete" and "answer", and the struck-note number for "melody".

| Pattern | Key, metre, grid | Statement, step | Basis (numerals as read) |
|---|---|---|---|
| SQ-C | C major, 4/4, eighths | 2 beats, a step down, to beat 7 | I vi, V6 V, vi IV, V |
| SQ-G | G major, 4/4, sixteenths | 2 beats, a step up, to beat 7 | I vi, ii V6, iii I, IV |
| SQ-DM | D minor, 4/4, eighths | 2 beats, a step up, to beat 7 | i iv, ii° V, III VI, iv |
| SQ-F | F major, 3/4, eighths | 1 bar, a step down, to the downbeat of bar 4 | I V65 I, V6 vi V6, IV6 V vi, V |
| SQ3-C | C major, 4/4, eighths and quarters, three voices | 2 beats, a step down, to beat 7 | I vi, vii° V, vi IV, V |

Tool changes outside the new checker: `tnd_reference.py` and `t3k_reference.py` take an option to read a basis without judging it (`basis_check=False`, `basisCheck: false`); every existing fixture is unchanged. `tml_reference.py`'s corroboration counts sequences (section 6).
