# Tonal drills: error detection and reduction to the basis (Kennan)

Status: draft 1 (2026-12-12), research. Executable twin: `tools/tdr_reference.py`. Shared contract: `fixtures/tonal-drills.json` (25 fixtures, all original: 7 reductions, 18 drills), and for three voices (§6) `fixtures/three-voice-drills.json` (23 drills). Profile: `kennan-tonal-1to1`. This chapter adds no new counterpoint rules. It reuses the stage checkers of `rulebook-tonal.md` (1:1), `rulebook-tonal-florid.md` (2:1, 3:1, 4:1) and `rulebook-tonal-fourth.md` (syncopation), and it sets out two exercise types for those stages. Today Punctus offers both types for the modal species only (`linking-species.md` §4; `src/library/drills.ts`).

Citation tags are as in `source-review.md` §1. "Kennan" is *Counterpoint*, 4th ed. (1998), and "Workbook" is his *Counterpoint Workbook*. Both are under copyright, so their examples are never shipped. Every passage here is original, or a kept answer from the library.

## 0. Does Kennan set these exercises?

Yes, both kinds. They are part of his course and were not invented for the app.

| Source | Pages | What it gives |
|---|---|---|
| Workbook | p.1 | "The single line; exercises in error detection." Ten short melodies: "Tell, or write below each example, the error or weakness involved. In the case of Example 10, use the numbers below the staff in referring to specific points" |
| Workbook | p.2 | "Two voices; 1:1; exercises in error detection." Ten exercises, nine in C major and one in A-flat major. The longest has its notes numbered 1–15, so that the student can point to each fault |
| Workbook | p.9 | "Two voices; 2:1, 3:1, and 4:1; exercises in error detection." Three exercises (3/4, 12/8, 4/2) with numbered points: "Tell, or write below each example, the errors or weaknesses involved" |
| Workbook | pp.45–46 | Three voices: error detection in 1:1 and in 2:1 |
| Kennan | pp.18, 33, 49, ~144 | The "Suggested assignments" that set these pages, at the end of chapters 2, 3, 4 and 11. Ch.3 (p.33) also has "Examples 3, 4, and 5 show faults frequently encountered in student work" |
| Workbook | p.35 | "Two voices; reduction of a fourth-species composition to its 1:1 basis; harmonic analysis." The passage is Bach's Partita No. 6, Corrente: "reduce the upper voice to its basic form, that is, a line as close as possible to the underlying 1:1 relationship with the bass. This will mainly involve eliminating nonharmonic tones and shifting notes to their 'normal' position ... When this process has been completed, write a harmonic analysis (chord symbols) below the bass." Set in ch.6 (p.78, item 7) |
| Kennan | pp.73–74 | Ex.27–28: a florid passage (WTC I, Prelude 13) with its 2:1 basis, which "may in turn be reduced to a 1:1 form". "The basic versions given here were included for purposes of analytical study" |
| Workbook | pp.29–30, ~47–48 | The opposite direction: "conversion of a given 1:1 version to other rhythms". The app already has this in two voices as Stage V, divided activity (`rulebook-tonal-divided.md`, which cites Workbook p.29) |

Two things follow for the design:

1. Kennan's error detection asks for **errors or weaknesses**. Punctus's errors and warnings map onto those two words.
2. Kennan's reduction has **two steps**: first the 1:1 line, then the chord symbols.

## 1. Spot the error (DR.SPOT)

**The exercise.** A clean counterpoint from one of the tonal stages, with one note changed. The student finds the note that is wrong and says what is wrong with it. Then they fix it, as in the modal drill.

**How a drill is made [I].**

1. Start from a clean answer: a line with no error and no warning under the stage's checker. These are the library's kept answers: `KENNAN_BASES` for 1:1, `KENNAN_FLORID_ANSWERS` and `KENNAN_SYNC_ANSWERS`.
2. Change one note, but never the first or the last. The new note is a note of the key (in minor, either form of 6 and 7) within a fifth of the old one.
3. Keep the drill only if the stage's checker now finds exactly one error or warning. Suggestions may stay, because they are not what the drill asks about.
4. Putting the old note back always repairs it, so the modal drill's search for a one-note repair is not needed.

**Rule first, then note [I].** Most one-note changes produce the same few faults, mostly non-harmonic tones that do not resolve and repeated notes (§4). So the drill picks a rule first, from those the stage can produce on that line, and then a change that produces it. This gives the variety Kennan's pages have: harmony, motion, line and cadence faults side by side.

**Error or weakness.** An error-severity finding is drilled as an *error*, and a warning as a *weakness* (Kennan's word). The student is told which kind they are looking for.

**Numbered points.** Kennan numbers the notes so the student can name a place. Punctus lets the student pick the note itself in the score, which does the same job.

**Stages.** 1:1 (Stage I), 2:1 and 3:1 (II), 4:1 (III) and syncopation (IV). Workbook p.9 covers 2:1 to 4:1 in one page. Syncopation uses the same machinery. Divided activity (V) and the florid line (VI) wait (Q211).

## 2. Reduce to the basis (DR.REDUCE)

**The exercise.** A florid or syncopated counterpoint against a cantus. The student writes the line's 1:1 basis, one note a beat, on a blank staff. This is Workbook p.35 in the stages Punctus has: 2:1, 3:1, 4:1 and syncopation.

**DR.REDUCE.BASIS: what is accepted.** Each beat's chord is the one the stage's checker reads, using the best reading as in Stage II/IV feedback. Every note the beat sounds that is a chord tone of that chord and consonant with the cantus is accepted. A tritone counts only in a seventh chord, as in F.PRINCIPAL. The note *shown* as the answer is the checker's own principal note:

| Stage | Shown | Basis |
|---|---|---|
| 2:1, 3:1, 4:1 | The first consonant chord tone of the beat (F.PRINCIPAL), usually the downbeat, or the note after an accented non-harmonic tone | `rulebook-tonal-florid.md` §2; Kennan pp.39–45 |
| Syncopation | The offbeat note where it is a consonant chord tone (a suspension's resolution, or a chord tone after a retained one), else the tied note | F4.BASIS, `rulebook-tonal-fourth.md` §2; Kennan p.66. This is the "shifting notes to their normal position" of Workbook p.35 |

Why accept more than one note: where a beat arpeggiates its chord, every chord tone is a defensible basis, and Kennan does not choose between them. The same principle is used for the modal frames (`linking-species.md` §2, Q61). When the counterpoint is the bass, choosing another chord tone changes the inversion (I6 becomes I). It is still accepted, and the chord symbols in step 2 follow the student's own basis. In the library's 38 florid and syncopated kept answers, 64 of 381 beats accept more than one note.

**DR.REDUCE.BASIS_NOTE** (error). A note of the student's basis that is not accepted is wrong. The message says which kind of mistake it is:

| Case | The note is … |
|---|---|
| `not-essential` | in the beat, but a non-harmonic tone, or a chord tone dissonant with the cantus (a fourth over the bass) |
| `octave` | not in the beat, though an accepted note is, in another octave |
| `absent` | not in the beat at all |
| `missing` | not written (only once the student asks for a check) |

**DR.REDUCE.HIDDEN** (information). Once the basis is written, it is judged by 1:1's rules on perfect intervals only: CP1.PERFECT.SIMILAR, CP1.PERFECT.CONSECUTIVE_CONTRARY, CP1.VERT.UNISON_INTERIOR and TN.PERFECT.DIM_TO_PERFECT. Anything they find is shown as a note, never as an error, because it is what the decoration was covering. This is the same check as the modal reduce exercise (Cherubini p.18). The basis's line (repeated notes, leaps) is not judged, because the basis is never sung.

**A finding: parallels the stage checkers miss.** Kennan p.48: "if there are parallel octaves or 5ths in a 1:1 version, the addition of intervening notes in a 2:1 version will not destroy the feeling of parallelism." In 22 of the 38 kept answers the basis shows a perfect interval reached by similar or contrary motion. Most are direct fifths or octaves, which 1:1 forbids but which the florid stages judge only from the last note of a beat (TN2.PERFECT.DIRECT), as Kennan does. But **11 are true parallels between two basis notes**: for example kennan-k1 4:1, beats 2–3, where D4 then C4 under D5 then C5 are the basis, each reached after an accented non-harmonic tone on the beat. The stage checkers judge parallels from each note of a beat into the next beat's *first* note (TN2.PARALLEL, F.PARALLEL), so a basis note that comes after an accented non-harmonic tone escapes them. By Kennan's p.48 these are faults. Q215 asks whether the florid checkers should catch them; until then the reduce exercise shows them as notes.

**Step 2: chord symbols (DR.REDUCE.CHORDS).** Workbook p.35 asks for "a harmonic analysis (chord symbols) below the bass" once the line is reduced. Punctus already lets the student pin a chord on any beat (T.PIN, `rulebook-tonal.md` §2). In a reduce exercise the second step would ask for a numeral on every beat. A numeral is accepted if it is one of the readings the stage's checker allows for that beat, as for a pin. The shown answer is the best reading. Q213 asks whether this step is wanted.

**Where the passage comes from.** As in the modal exercise:

1. Punctus's own kept answer for the cantus, side and stage (38 passages);
2. the student's own finished florid or syncopated exercise;
3. the models in `fixtures/tonal-florid.json` and `tonal-fourth.json` (the 7 fixtures here).

Kennan reduces Bach. Two-voice Bach passages belong with the Bach florid mode now being built (`rulebook-bach-florid.md`), because they need its harmony reading rather than Kennan's one chord per beat (Q214).

## 3. Fixtures

`fixtures/tonal-drills.json`, checked by `python3 -I tools/tdr_reference.py fixtures/tonal-drills.json` (also in CI):

* **reduce** (7): the seven model solutions of `tonal-florid.json` (F2-K1, F2-K2, F3-K3, F3-K2, F4-K5) and `tonal-fourth.json` (F4-K1, F4-K5). For each: the shown basis, the accepted notes per beat, the reading, what the basis hides (four of the seven hide a direct or contrary perfect interval), and six student answers: the shown basis, an accepted alternative, and one of each wrong case.
* **spot** (18): drills from the library's kept answers, three to four per stage, chosen to cover different kinds of fault. Stage I: a dissonance, an octave (a weakness), parallel or direct perfects, the leading tone not resolved. Stage II: an unresolved non-harmonic tone, direct perfects, parallels, step then leap (a weakness). 3:1: the seventh not resolved, offbeat parallels (a weakness), a non-harmonic tone on the beat. 4:1: an unresolved non-harmonic tone, the anticipated beat (a weakness), the cadence without its dominant. Syncopation: a tie that is not a suspension, retardation or retained tone, an unusable offbeat note, parallels across the tie, a retardation (a weakness). Each records the clean line, the changed line and the one finding. The reference checks that the clean line is clean and that exactly one note differs.

## 4. Calibration: how many drills there are

`python3 -I tools/tdr_reference.py --survey` makes every drill from every kept answer (about a minute):

| Stage | Clean lines | One-note drills | Most common faults |
|---|---|---|---|
| 1:1 | 10 | 161 | dissonance 53, octave on a strong beat (weakness) 19, repeated note 14, mediant 6/3 13, parallel or direct perfects 16 |
| 2:1 | 10 | 423 | unresolved non-harmonic tone 111, repeated note 62, non-harmonic tone on the beat 47, step then leap 25, parallels 22 |
| 3:1 | 10 | 678 | unresolved non-harmonic tone 264, repeated note 100, step then leap 46 |
| 4:1 | 9 | 774 | unresolved non-harmonic tone 282, repeated note 141 |
| Syncopation | 9 | 178 | unusable tie 29, repeated note 29, non-harmonic tone on the beat 25, parallels across the tie 16, unusable offbeat 15 |

Every kept answer is clean at error and warning, so every one can carry drills. Each stage has well over a hundred drills, from 19 to 23 different rules. The skew towards unresolved tones and repeated notes in the florid stages is why the drill picks the rule first (§1).

## 5. In the app

* The picker's **Spot the error** and **Reduce to the frame** are now offered in the Kennan tonal profile. Spot the error offers stages I to IV (1:1, 2:1, 3:1, 4:1, syncopation) on every library cantus with a kept answer at that stage. Reduce offers 2:1, 3:1, 4:1 and syncopation, with the passage from Punctus's kept answer or the student's own saved work (the picker's "From" choice).
* Spot the error is asked per cantus beat: "Which beat has the mistake?" (or "weakness" for a warning). The drill is made in the solver worker (`tonal-drill` job, `src/library/tonalDrills.ts`) by the rule-first method of §1, with the stage's TypeScript checker.
* Reduce: the student writes one note per cantus note. The basis is read by `src/counterpoint/tonal/basis.ts` (`readBasis`) from the stage checker (`analyseFlorid` or `analyseSync`): accepted notes, shown note, label. `checkBasis` gives DR.REDUCE.BASIS_NOTE (not-essential, octave, absent) and, for pinned numerals, DR.REDUCE.CHORD. The reduced line's perfect-interval findings under Kennan 1:1 show as info notes (DR.REDUCE.HIDDEN, §2).
* Chord step (Q213, decided): optional. Punctus's numerals are hidden on the student's reduction; the student may pin one on any beat. A pin is accepted if, pinned on the passage at that beat, it adds no error or warning to the stage checker's findings. "Show the basis" gives the shown notes with Punctus's numerals.
* Parity: `basis.test.ts` runs the 7 reduce fixtures (shown, accepted, hidden, answer cases, chord checks) and `tonalDrills.test.ts` the 18 spot fixtures (rule and beat), plus every library drill and reduce exercise. e2e: `tests/e2e/tonalDrills.spec.ts`.
* Not yet: a Learn lesson with a "find the basis" drill on the model solutions (like 9.1's "Find the frame").

## 6. Three voices (DR.SPOT3), added 2026-12-13

**Kennan's pages.** Workbook p.45, "Three voices, 1:1; exercises in error detection": two passages (one in G major in 2/2, one in E-flat major in 4/4), every beat numbered, "Beneath each example list the errors it contains, identifying their position by means of the numbers given above the examples" [S]. Workbook p.46, "Three voices, 2:1; exercise in error detection": one passage in D major, 3/2, the motion shared by the voices as in a 1:1 converted to quarter notes (Kennan pp.160–161), every beat numbered: "In the case of errors that occur on the second half of a beat, use the appropriate number followed by the 'and' sign (e.g., '9&')" [S]. Set in the chapter 11 assignments. The passages are under copyright, so the drills are made from Punctus's own three-voice settings.

**The exercise [I].** As in §1, one fault per drill (Q210 still holds for several faults):

1. **1:1.** Start from a kept three-voice 1:1 setting of a metred Kennan cantus (`THREE_ANSWERS`, the `kennan-k*-3v-*` entries: clean under `t3_reference.py` with the Kennan three-voice parameters). Change one note of a voice that is not the cantus, never its first or last note, to a note of the key within a fifth. Keep the drill if `t3_reference.py` then finds exactly one error or warning.
2. **2:1.** Start from a kept conversion of such a setting to two notes a beat (`KENNAN3_ANSWERS`, the `kennan-k*-k3-conv2` entries, clean under `t3k_reference.py`). Every voice of a conversion is the student's, so the changed note may be in any voice; again never a voice's first or last note, and within a fourth. Keep the drill if `t3k_reference.py` finds exactly one error or warning.
3. The rule is picked first, then a change that produces it (§1, Q209).
4. The student names the beat, by its number, as Kennan's pages ask. Kennan's "9&" (the second half of beat 9) is answered by naming beat 9: each finding belongs to a beat.

**Calibration.** Every one-note change of the 9 kept 1:1 settings and the 9 kept conversions (project tool `punctus/tools/three-drills/survey.py`, about ten seconds):

| Stage | Clean settings | One-note drills | Rules | Most common faults |
|---|---|---|---|---|
| 1:1 | 9 | 272 | 23 | dissonance 120, parallel perfects 27, a dissonant outline 20, unison between upper voices (weakness) 20, melodic interval 14, a chord without its third 12 |
| 2:1 | 9 | 449 | 12 | beat without a basis note 185, unresolved non-harmonic tone 98, repeated note 79, parallels between basis notes 27, melodic interval 20, crossing 13 |

Both stages give enough drills of enough kinds for the rule-first pick. The three-voice rules show up: a chord without its third, a doubled fifth (weakness), unisons between upper voices, crossing, and parallels between basis notes of different voices (TND.PARALLEL).

**Fixtures.** `fixtures/three-voice-drills.json`, checked by `python3 -I tools/t3dr_reference.py` (in the oracle and CI): 14 drills in 1:1 (one per rule: dissonance, parallel and direct perfects, a dissonant outline, unison, melodic interval, no third, the seventh and the leading tone not resolved, mediant 6/3, minor 6 and 7, the cadence without its dominant, a repeated note, a doubled fifth) and 9 in 2:1 (beat without a basis, unresolved non-harmonic tone, repeated note, parallels, melodic interval, crossing, too many leaps, direct perfects, a non-harmonic clash). Each records the clean setting, the drill and its one finding (rule, severity, beat, voices). The reference checks that the clean setting is clean, that exactly one note differs (in 1:1, not the cantus) and that the checker finds exactly the answer.

**In the app [I].** Spot the error in the three-voice tonal picker, stages 1:1 and 2:1 (the convert exercise at two notes a beat), made in the solver worker like the two-voice drill, with the TypeScript three-voice checkers. The beat buttons already number the beats.

## 7. Not done yet

* Single-line error detection (Workbook p.1) needs tonal melody writing first (gap 4 of the 2026-12-11 check).
* Drills with several faults and numbered points, like Kennan's longer examples (Q210). Kennan's three-voice pages are of that kind.
* Three-voice drills at 3:1 and 4:1, and on the middle-voice and two-voices-below exercises: Kennan sets none (Q278).

## 8. Open questions

Q208–Q215 and Q277–Q279 in `open-questions.md`.
