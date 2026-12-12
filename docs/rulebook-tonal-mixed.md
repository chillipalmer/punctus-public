# Counterpoint rulebook: mixed ratios, the florid line (Kennan)

Status: draft 1 (2026-12-12), research. Executable twin: `tools/tnf_reference.py`. Shared contract: `fixtures/tonal-mixed.json` (16 fixtures, all original). Profile: `kennan-tonal-1to1`. This is the step the project owner chose on 2026-12-12 (Q182): one line that changes speed from beat to beat, before any florid reading of Bach. It builds on `rulebook-tonal-florid.md` (2:1, 3:1, 4:1), `rulebook-tonal-fourth.md` (ties and suspensions) and `rulebook-tonal-rhythm.md` (both voices on a pulse grid). Their chords, non-harmonic tones, line, motion and tie rules apply here unless this chapter says otherwise.

Citation tags as in `source-review.md` §1. "Kennan" is *Counterpoint*, 4th ed. (1998); "Workbook" is his *Counterpoint Workbook*. Both are under copyright: their examples are never shipped, and every fixture here is original.

Sources read for this chapter:

| Source | Pages | What it gives |
|---|---|---|
| Kennan | p.75 | Fifth species: "Even though exercises in fifth (florid) species are not assigned in connection with this book, it may not be amiss to include a few comments on that species". He quotes Fux: florid counterpoint is "nothing but a recapitulation and combination of all the preceding" species, with "liveliness of movement, and beauty and variety of form", and "a singable, flowing line" |
| Kennan | p.76 | Ex.30, Fux's own fifth-species example (half notes, quarters, eighth pairs, tied notes); Ex.31, Bach's Goldberg Variations, Var.22, as "actual music that conforms in a general way to the character of fifth species" |
| Kennan | pp.73–75 | Ties within 3:1 and 4:1 lines: a suspension, an anticipation or a retained chord tone "must be involved if the effect is to be successful" (p.74); ties between groups of four "uncommon in this style ... a halting effect" (p.75) |
| Kennan | pp.77–78 | The rhythms of the style, given for divided activity but stated as the style's: "an occasional *brief* slackening of the motion is quite acceptable" (a triplet quarter and eighth rather than a triplet; an eighth and two sixteenths rather than four sixteenths); the dotted quarter and eighth, the dotted eighth and sixteenth "highly usable", their opposites (eighth and dotted quarter, sixteenth and dotted eighth) "uncharacteristic of the style and should be avoided"; the same "generally true" of sixteenth, eighth, sixteenth; two sixteenths and an eighth "a bit stiff and square-cut if preceded by notes of longer value", but "a tie from the last note of this figure into the next beat is usually effective"; "it is normally weak to tie a note to another note of longer value"; short rests "principally at the beginnings of exercises" |
| Kennan | pp.67–69 | The suspensions (`rulebook-tonal-fourth.md`): the usual ones, the ones to avoid (2-1, 3-4, 5-4), 4-5 "a rather bare effect", 9-8 from a minor ninth "less so" |
| Kennan | p.64 Ex.8e | 4:1's third note anticipating the next beat's first |
| Workbook | p.26 ex.8 | "Continue the lower voice, using any values desired, provided an overall rhythm of sixteenth notes is maintained": the nearest the Workbook comes to a line of mixed values |

### What Kennan supports, and what he does not

Kennan does not assign fifth species (p.75), and he gives no rules of his own for it. What he does give is Fux's definition, a combination of the earlier species, and, two pages later, the rhythms he counts as usable or not in this style (pp.77–78). His earlier species are 1:1, 2:1, 3:1, 4:1 and the tied (fourth-species) line. So this chapter's exercise combines exactly those, beat by beat, against his metred cantus, and judges the rhythm by pp.77–78. Every rule here is one of his, or an existing Punctus rule read beat by beat, except three suggestions marked [I] (§4), which put his advice about variety and slackening into a form the checker can apply.

The modal fifth-species rules (`rulebook-fifth-species.md`: eighths in pairs on weak beats, the half-note tie, Fux's cadence figures) are not carried over: they describe the sixteenth-century style with a whole-note cantus, and Kennan replaces them with pp.77–78 (Q198).

---

## 1. The exercise (M.SHAPE)

The exercise gives one of Kennan-style metred cantus K1–K10 (one note a beat, simple metre, `rulebook-tonal.md` §5) on the side it has in 1:1. The student writes a line that may take, on each beat, any of the figures in §2: a beat of one note, two, three or four, or an uneven one, with ties across the beat. The last beat holds the final, as in every tonal exercise.

Both voices are written on a grid of twelve pulses a beat, the least that holds halves, thirds and quarters at once, and the checker is `tnr_reference.py`'s grid machinery with that grid. With one ratio throughout it gives the same findings as `tnr_reference.py` on every fixture of `tonal-florid.json`, `tonal-chromatic-florid.json` and the simple-metre fixtures of `tonal-rhythm.json`, and on 20 near-misses of each (1,365 cases, `--parity 20`), apart from the rules of §4, which are new, and TND.PULSE.GAP, which §4 replaces.

Compound metre and a cantus in mixed values are not offered with mixed ratios (Q195).

## 2. The figures (M.FIGURE)

A beat divides in halves, thirds or quarters, never two of these at once. In a quarter-note beat:

| Figure | Notation in the fixtures | Kennan |
|---|---|---|
| quarter | `C4` | the "brief slackening" (p.77) |
| two eighths | `C4+D4` | 2:1 |
| triplet | `C4+D4+E4` | 3:1 |
| four sixteenths | `C4+D4+E4+F4` | 4:1 |
| triplet quarter and eighth | `C4:2+D4` | "quite acceptable" for a triplet (p.77) |
| eighth and two sixteenths | `C4:2+D4+E4` | "quite acceptable" for four sixteenths (p.77) |
| dotted eighth and sixteenth | `C4:3+D4` | "highly usable" (p.77) |
| two sixteenths and an eighth | `C4+D4+E4:2` | usable; TNF.RHYTHM.SQUARE after longer notes (§4) |
| sixteenth and dotted eighth | `C4+D4:3` | TND.RHYTHM.SNAP (§4) |
| sixteenth, eighth, sixteenth | `C4+D4:2+E4` | TNF.RHYTHM.OFFBEAT (§4) |
| triplet eighth and quarter | `C4+D4:2` | not mentioned; allowed (Q194) |

A beat that begins with `-` holds the note before it across the beat for that share of the beat: `-+D4` is an eighth tied over, then D4; `-` alone holds it through the beat. A dotted quarter and eighth across two beats is `C4` then `-+D4`. A rest is allowed only at the opening, within the first beat (`r+C4`, p.78). Ratios beyond 4:1 (sextuplets, thirty-seconds) are not offered: Kennan's 6:1 is mentioned, not taught (Q191).

## 3. Harmony, lines and motion

Everything is read as `rulebook-tonal-rhythm.md` reads it, on the twelve-pulse grid:

* **The harmony.** One chord a beat, read from the beat's principal vertical: the first moment of the beat at which both voices sound chord tones forming an essential interval (R.PRINCIPAL). Every note struck in the beat is a chord tone or one of Kennan's non-harmonic tones (TN2.NHT.UNRESOLVED). Pins work as in 2:1.
* **The line** (`rulebook-tonal-florid.md` §5): TN.MEL.REPEAT, TN.MEL.INTERVAL, TN.MINOR.SIX_SEVEN, TN2.MEL.LEAPS, TN2.MEL.LEAP_TURN, TN2.MEL.STEP_LEAP on notes shorter than a beat (p.61), TN2.LINE.ARPEGGIO.
* **TN2.MEL.ANTICIPATED** (warning), read for any beat in quarters: the note on the middle of the beat, followed by another note in the beat, is the next beat's first note (p.64 Ex.8e). In 4:1 this is exactly the third sixteenth; it also covers the eighth and two sixteenths. Fixture M-K1-ANTICIPATED.
* **Motion** (`rulebook-tonal-rhythm.md` §4): TN2.PARALLEL from every moment of a beat into the next beat, a warning only from the second sixteenth of a beat (p.65 Ex.9, 4:1's second note, offset 3/12), an error from anywhere else; TN2.PERFECT.DIRECT and TN.PERFECT.DIM_TO_PERFECT into the beat; TN2.PARALLEL.OFFBEAT on the same offset of adjacent beats where both have a note there; TN.CROSSING; TN.SPACING.WIDE.
* **Ties** (`rulebook-tonal-rhythm.md` §5, `rulebook-tonal-fourth.md`): a note held into a beat whose chord does not hold it must be a suspension, resolved by step to a chord tone, as its next note, within the beat (TND.TIE.UNUSABLE, error; fixtures M-K1-TIE-BAD and M-K1-SUSPENSION). Resolved upward it is a retardation (TN4.RETARDATION; warning in the bass, M-K1-RETARDATION). A held chord tone needs no resolution (p.72, the retained chord tone; the model's beat 4).
* **The suspensions to avoid**, from fourth species, now apply to these ties: TN4.SUSP.AVOIDED (2-1, error), TN4.SUSP.FOUR_FIVE (4-5, warning; fixture M-K1-FOUR-FIVE) and TN4.SUSP.MINOR_NINTH (minor 9-8, suggestion). The intervals are taken against the cantus note sounding when the tie begins and when the resolution is struck. 2-1 and the minor ninth have no fixture: against a cantus a note a beat, the settings that show them need the counterpoint inside the cantus's octave or wider than two octaves, and the app PR's unit tests cover them instead.

## 4. The rhythm of the line

The rhythm rules of pp.77–78, which divided activity already applies, are generalised from one pulse to any figure:

**TND.RHYTHM.SNAP: short-long** (warning). A note struck on the beat, shorter than the beat, followed at once by a note at least three times as long: the sixteenth and dotted eighth, the eighth and dotted quarter, both "uncharacteristic of the style and should be avoided" (p.77). Fixtures M-K1-SNAP (within the beat) and M-K1-SNAP-ACROSS (across it). A triplet eighth and quarter (twice as long) is not caught (Q194).

**TND.TIE.LONGER: tied into a longer value** (warning). A note struck off the beat and held across it for longer than it sounded before: "it is normally weak to tie a note to another note of longer value" (p.78). Fixture M-K1-LONGER.

**TNF.RHYTHM.OFFBEAT: sixteenth, eighth, sixteenth** (suggestion). An eighth struck on the second or fourth sixteenth of a beat and ended within it. Kennan says the same "is generally true" as for short-long, "though it is sometimes used in a sequential pattern ... with another voice filling in the rhythmic pulse on the third sixteenth" (p.77); against a cantus a note a beat no voice fills it in, so the softer severity marks his "generally". Fixture M-K1-OFFBEAT.

**TNF.RHYTHM.SQUARE: two sixteenths and an eighth after longer notes** (suggestion). The figure "has a tendency to sound a bit stiff and square-cut if preceded by notes of longer value" (p.77): it is reported when the note before the beat lasted an eighth or longer, and not when its eighth is tied into the next beat, which "is usually effective" (p.78). Fixtures M-K1-SQUARE, M-K1-SQUARE-TIED.

**TNF.STALL: the line stops moving** (suggestion) [I]. "An occasional *brief* slackening of the motion is quite acceptable" (p.77), and a beat of one note is that slackening. Two beats in a row with no second note struck (quarters, or a note held) stop the line; with a cantus that moves only on the beat, nothing moves between beats for two beats. It replaces TND.PULSE.GAP, which asks for a fixed pulse that a mixed line does not have (Q192). Fixture M-K1-STALL.

**TNF.VARIETY: one figure throughout** (suggestion) [I]. Fux, as Kennan quotes him, asks florid counterpoint for "variety of form", as "a combination of all the preceding" species (p.75). A line that takes the same figure on every beat is 2:1, 3:1 or 4:1, already offered as such; it is a good line, so the finding is a suggestion, reported on beat 1 (Q193). Fixture M-K1-ONE-RATIO.

Opening rests (p.78) are allowed in the first beat (fixture M-K1-REST, clean). Rests elsewhere are not written.

## 5. Calibration

* **Parity.** With one figure throughout, `tnf_reference.py` reports what `tnr_reference.py` reports on 1,365 cases (§1). The oracle runs `--parity 0`, the fixtures only, to stay quick.
* **Models.** No published tonal florid exercise is free of copyright, and Kennan prints no answer to a mixed one: his only examples are Fux's modal Ex.30 and Bach's Ex.31 (four voices). The two model fixtures were found by `search()` in `tnf_reference.py`, which splices beats from the kept 2:1, 3:1 and 4:1 answers of a cantus (`KENNAN_FLORID_ANSWERS`), with the uneven figures of §2 made from them, as a beam over beats, preferring lines that use more figures and turn back less (`tnr_reference.style_of`). The search found lines with no error or warning for all ten cantus K1–K10 (for K7 with one inherited suggestion, a doubled third on beat 1). The fault fixtures change one or two beats of the K1 model.
* **What the rules do not see.** A line whose figures change on every beat can be restless; Kennan's "variety" pulls the other way. Neither is measured: the quality analysis (`quality-analysis.md`) may later count figure changes, as it counts leaps.

## 6. Rule IDs

New: TNF.RHYTHM.OFFBEAT, TNF.RHYTHM.SQUARE, TNF.STALL, TNF.VARIETY (all suggestions). Generalised: TND.RHYTHM.SNAP (any figure, not one pulse), TN2.MEL.ANTICIPATED (any beat in quarters), TN2.PARALLEL's warning (the second sixteenth of a beat in quarters). Newly applied to ties in florid lines: TN4.SUSP.AVOIDED, TN4.SUSP.FOUR_FIVE, TN4.SUSP.MINOR_NINTH. Not used: TND.PULSE.GAP (replaced by TNF.STALL).

## 7. Fixtures

`fixtures/tonal-mixed.json`, both voices in beat notation (§2). All on K1 (C major, 4/4, the counterpoint below) except M-K2-MODEL (A minor, 3/4, above).

| Fixture | What it shows | Expected |
|---|---|---|
| M-K1-MODEL | the model: eight different figures, a tie over the beat as a retained chord tone | clean |
| M-K2-MODEL | the model above K2, in minor | clean |
| M-K1-SNAP | sixteenth and dotted eighth | TND.RHYTHM.SNAP warning, beat 1 |
| M-K1-SNAP-ACROSS | eighth and dotted quarter across the beat | TND.RHYTHM.SNAP warning beat 3, TND.TIE.LONGER warning beat 4 |
| M-K1-LONGER | a sixteenth tied through the next beat | TND.TIE.LONGER warning, beat 4 |
| M-K1-OFFBEAT | sixteenth, eighth, sixteenth | TNF.RHYTHM.OFFBEAT suggestion, beat 2 |
| M-K1-SQUARE | two sixteenths and an eighth after a quarter | TNF.RHYTHM.SQUARE suggestion, beat 7 |
| M-K1-SQUARE-TIED | the same with its eighth tied over | clean |
| M-K1-STALL | two quarters in a row | TNF.STALL suggestion, beat 7 |
| M-K1-ONE-RATIO | clean 2:1 throughout | TNF.VARIETY suggestion, beat 1 |
| M-K1-SUSPENSION | a 9-10 suspension in the bass | TN2.MEL.LEAP_TURN suggestion, beat 6 (the leap before it) |
| M-K1-RETARDATION | the same tie resolved upward | TN4.RETARDATION warning beat 6, TN2.MEL.STEP_LEAP suggestion beat 7 |
| M-K1-TIE-BAD | a tie into the dominant left by leap | TND.TIE.UNUSABLE error, beat 8 |
| M-K1-FOUR-FIVE | a 4-5 suspension | TN4.SUSP.FOUR_FIVE warning, beat 7 |
| M-K1-ANTICIPATED | eighth and two sixteenths, the middle note the next beat's first | TN2.MEL.ANTICIPATED warning, beat 6 |
| M-K1-REST | an eighth rest at the opening | clean |

## 8. In the app

1. **Engine.** The twelve-pulse reading is part of the freer-rhythm engine, `src/counterpoint/tonal/rhythm.ts`, switched on by `mixed` (the TNF rules, the generalised TND.RHYTHM.SNAP and TN2.MEL.ANTICIPATED, TN4.SUSP.* on ties, no TND.PULSE.GAP). `mixed.test.ts` checks it against `tools/tnf_reference.py` on the fixtures and 300 near-misses. TNF.STALL skips beats still to write, and TNF.VARIETY waits for a finished line.
2. **Score.** A mixed exercise is a freer-rhythm score (`context.species` "mixed", `rhythm`) on twelve pulses a beat, with `context.figures` set (`src/model/rhythmLoader.ts` `mixedFixtureToScore`). The cantus is one note a beat, locked; the counterpoint opens as one empty slot a beat. A note held over a beat is two events tied.
3. **Editing.** The figure buttons (1, 2, 3, 4, 2·1·1, 1·1·2, 3·1, 2·1, 1·2, 1·3, 1·2·1) rewrite the selected beat (`set-figure`), keeping its pitches; Tie holds the last note into the next beat; Rest opens the first beat with a rest.
4. **Exercises.** Stage VI (florid) in the picker: K1–K10 on their 1:1 side, each with a kept answer from the search (§5) in `src/library/kennanMixed.ts`, shown as the solution. There is no solver for mixed figures (Q197).
5. **Lessons.** Course B lesson 11.6, every example a fixture line on K1.
6. **Later.** Mixed figures against a cantus in mixed values and in compound metre (Q195); ornamented resolutions (Q196); three voices; the Bach florid reading.

## 9. Open questions

Q191–Q198 in `open-questions.md`.
