# Counterpoint rulebook: freer rhythm in 2:1, 3:1 and 4:1 (Kennan)

Status: draft 1 (2026-12-12), research. Executable twin: `tools/tnr_reference.py`. Shared contract: `fixtures/tonal-rhythm.json`. Profile: `kennan-tonal-1to1`, unchanged: no new rule fires in the exercises that already exist. Builds on `rulebook-tonal-florid.md` (2:1, 3:1, 4:1), whose chords, non-harmonic tones, line and motion rules apply here unless this chapter says otherwise, and borrows the rhythm rules of `rulebook-tonal-divided.md`. This is gap 2 of the gap check of 2026-12-11 (freer rhythm and metre), groundwork for the later Bach florid reading.

Citation tags as in `source-review.md` §1. "Kennan" is *Counterpoint*, 4th ed. (1998); "Workbook" is his *Counterpoint Workbook*. Both are under copyright: their examples are never shipped, and every fixture here is original.

Sources read for this chapter:

| Source | Pages | What it gives |
|---|---|---|
| Kennan | pp.60–65 | 3:1 and 4:1 (already in `rulebook-tonal-florid.md`): the ratio is notes per beat; "the harmonic rhythm in 4:1 normally involves no more than one chord to a beat. Occasionally the harmony may change once within the beat" (p.64) |
| Kennan | pp.73–75 | Ties in 3:1 and 4:1: a voice "delayed by a third of a beat, so that suspensions ... are formed" (Ex.27); ties between groups of four "uncommon in this style ... a halting effect" (p.75) |
| Kennan | pp.77–78 | Divided activity, and the rhythm rules this chapter borrows: short-long rhythms "uncharacteristic of the style", "it is normally weak to tie a note to another note of longer value", "rests of short duration ... principally at the beginnings of exercises". The suggested assignments: 3:1 (Workbook pp.19–22), 4:1 (pp.23, 25, 26), "Comprehensive exercise (1:1, 2:1, 3:1, 4:1)" (p.27) |
| Workbook | pp.11–15 | 2:1 cantus in mixed values: halves and quarters, dotted quarter and eighth, in C, 3/4, 6/4 (Ex.9a–b) |
| Workbook | pp.19–22 | 3:1: triplets against a cantus in halves (ex.4, 2/2, C minor); **compound metre**: 12/8 with the cantus in dotted quarters and the counterpoint in eighths (ex.5a–b, "the counterpoint ... may be an elaboration of the solution" on p.11); given openings of the counterpoint with a rest, a tie across the beat and a half note in a triplet line (ex.6, 7) |
| Workbook | pp.23–26 | 4:1: sixteenths against quarters (ex.5, 2/4), against a cantus that is held across the bar (ex.5, the final tied over), a chorale melody with a dotted quarter and fermatas (ex.7); ex.8: "continue the lower voice, using any values desired, provided an overall rhythm of sixteenth notes is maintained" |
| Workbook | p.27 | **The comprehensive exercise: four separate exercises, one ratio each** (1:1 in 2/2, 2:1 in C, 3:1 in C, 4:1 in ¢), each on a cantus in mixed values: whole notes, halves, quarters, a dotted quarter and eighth. In ex.4 (4:1 in ¢) the cantus moves in quarters in bar 3, and the hint over that bar is four eighths: four notes to the (half-note) beat, not four to each cantus note |

### What "freer rhythm" turns out to mean

The gap check (2026-12-11) read the Workbook's p.27 as a "comprehensive mixed exercise". The page itself is not that: it is four exercises, one ratio each. What is new on it, and on the 3:1 and 4:1 pages before it, is threefold:

1. **The ratio is per beat, not per cantus note.** The cantus moves in mixed values (whole notes to eighths); the counterpoint keeps its two, three or four notes to the beat throughout (p.27 ex.4's hint).
2. **Compound metre.** 3:1 in 12/8: three eighths to a dotted-quarter beat, not triplets (Workbook p.20).
3. **A little rhythmic freedom in the counterpoint.** Ties across the beat, an opening rest, a longer note, as long as "an overall rhythm" of the pulse is kept between the two voices (pp.21, 26).

A line that mixes ratios from beat to beat (2:1 here, 4:1 there) is fifth species, which Kennan does "not assign" (p.75); it waits for the florid stage (Q182).

---

## 1. The exercise (R.SHAPE)

The exercise gives a cantus in mixed values in a metre, and a **ratio** of 2, 3 or 4. The ratio sets a **pulse grid**: two, three or four pulses to the beat. Both voices are written on it, one token a pulse, as in divided activity: a pitch where a note starts, "-" where it is held, "r" for a rest. The last beat has one token, the final.

* **The cantus** may hold a note for several beats or move within a beat, as long as each of its notes starts on a pulse. A cantus eighth needs 2:1 or 4:1 in a quarter-note beat; 3:1 against it would need a grid of six (Q184). Its last note is the final.
* **The counterpoint** strikes a note on each pulse by default (`rulebook-tonal-florid.md`). It may hold a note across pulses or across the beat (§5) and may open with a rest within the first beat (p.78). Its last note is the final, struck with the cantus's.

The voices stay within two octaves, do not cross, and the lower voice is the bass, as in 2:1 (p.38).

## 2. Metre (R.METRE)

The beat is the metre's beat: the denominator in simple metre (2/4, 3/4, 4/4, C; 2/2 and ¢ in halves; 3/2, 4/2), the dotted value in compound metre (6/8, 9/8, 12/8: two, three or four dotted quarters). The first beat of the bar is strong; in a bar of four beats (4/4, 12/8, 4/2) the third is strong too ('s'); the others are weak. An incomplete first bar is an anacrusis. This is `rulebook-tonal.md`'s T.METRE counted in beats rather than cantus notes, so with one cantus note a beat nothing changes.

Compound metre is offered with 3:1 only: three eighths a beat is its natural division and the only one Kennan assigns (Workbook p.20). Two or four to a dotted beat would be duplets or quadruplets (Q185).

## 3. The harmony (R.READING)

Each beat implies one chord, read as 2:1 reads it (`rulebook-tonal-florid.md` §2) with two generalisations:

**R.HEAD.** The reading must hold **the cantus note sounding at the beat**, struck or held. A cantus note struck later in the beat may be a chord tone or a non-harmonic tone of Kennan's kinds (passing, neighbour, changing tones, appoggiatura, escape tone; an anticipation when it is held into the next beat, p.71). A cantus note that no reading explains steers the reading away (it costs more than a warning) but is never reported: the cantus is given, not the student's. Kennan's "occasionally the harmony may change once within the beat" (p.64) is not read (Q183).

**R.PRINCIPAL.** The principal vertical is the first moment of the beat (the beat itself, or any attack in either voice) at which both voices sound chord tones forming an essential interval (a consonance, or the tritone of a seventh chord). With one cantus note a beat this is F.PRINCIPAL exactly. Its notes give the chord's position and the bass and upper lines that the 1:1 harmony rules read.

The harmony may change under a held cantus note, beat by beat, and the 1:1 rules judge the succession as before: a chord carried from a weak beat into a strong one is still TN.HARM.HELD (p.27), whether or not the cantus is held (Q187). A bass held across beats is a repeated bass to those rules, which is what Kennan's embellishing 6/4 needs.

## 4. Motion (R.MOTION)

Every rule of `rulebook-tonal-florid.md` §4 is applied to **moments** instead of counterpoint notes: the beat and each attack in either voice, with the note each voice is sounding there.

* **TN2.PARALLEL** from any moment of a beat to the first moment of the next, unless the cantus is the same note on both (oblique motion); a warning in 4:1 from the second pulse (p.65 Ex.9). **New in this chapter: within a beat**, two adjacent moments where both voices move into the same perfect interval are parallels too, an error (p.48: rhythm does not hide them; `rulebook-tonal-divided.md` TND.PARALLEL). This can only happen where the cantus moves within the beat. Fixture R2-KR3-WITHIN.
* **TN2.PERFECT.DIRECT**, **TN.PERFECT.DIM_TO_PERFECT**: from the last moment of a beat into the next beat.
* **TN2.PARALLEL.OFFBEAT**: the same perfect interval on the same pulse of two adjacent beats, where both have an attack on that pulse.
* **TND.NHT.CLASH** (warning): a moment at which both voices sound non-harmonic tones a dissonance apart. It needs a cantus note off the beat, so it is new to these exercises. No fixture yet: in every setting tried the most charitable reading finds a chord that avoids it; the app PR's near-miss parity tests will cover the code.
* **TN.CROSSING** at every moment; **TN.SPACING.WIDE** on the beat.

## 5. The counterpoint's rhythm (R.LINE)

The line rules of 2:1 apply to the notes the counterpoint strikes (`rulebook-tonal-florid.md` §5): TN.MEL.REPEAT (a note struck again; a note held is not repeated), TN.MEL.INTERVAL, TN.MINOR.SIX_SEVEN, TN2.MEL.LEAPS, TN2.MEL.LEAP_TURN, and TN2.MEL.STEP_LEAP where the middle note is shorter than a beat (the "rule of fast values", p.61), a warning when the leap lands on the beat. TN2.MEL.ANTICIPATED in 4:1 compares the note struck on the third pulse with the note struck on the next beat. TN2.LINE.ARPEGGIO counts beats with more than one counterpoint note, all chord tones.

Where the counterpoint holds a note, divided activity's rhythm rules apply (`rulebook-tonal-divided.md` §3, §5), with the same severities:

* **TND.TIE.UNUSABLE** (error): a note held into a beat whose chord does not hold it must be a suspension, resolved by step to a chord tone within the beat (p.73 Ex.25a). Fixture R2-KR1-TIE-BAD; R2-KR5-SUSPENSION is a good one.
* **TN4.RETARDATION**: a suspension resolved upward; a warning in the bass, a suggestion above, nothing for the leading tone rising to the tonic (p.67, p.73).
* **TND.TIE.LONGER** (warning): struck off the beat and held across it for longer than it sounded before (p.78). Fixture R2-KR1-LONGER.
* **TND.RHYTHM.SNAP** (warning): one pulse on the beat, then three pulses or more (p.77).
* **TND.PULSE.GAP**: a pulse on which neither voice strikes a note, after the opening rest and before the final: a suggestion for one pulse, a warning for more. This is the Workbook's condition "provided an overall rhythm of sixteenth notes is maintained" (p.26 ex.8) and Kennan's "cessation of motion in both voices at the same time" (p.77). A counterpoint that holds where the cantus moves keeps the pulse. Fixtures R2-KR1-GAP and R2-KR1-HOLD (held where the cantus moves: no fault).

Kennan's ties between groups of four, "uncommon in this style" (p.75), are not singled out: they fall under TND.PULSE.GAP or TND.TIE.LONGER when they stop the motion (Q186).

## 6. Calibration

* With one cantus note a beat and one counterpoint note a pulse the checker is `tools/tn2_reference.py`: the same findings and numerals on all 53 complete fixtures of `tonal-florid.json` and `tonal-chromatic-florid.json`, and on 1,060 near-misses made from them (one note moved by up to two diatonic steps), `--parity 20`. The oracle runs `--parity 0` (the fixtures only) to stay quick.
* No published exercise in this form is free of copyright, and Kennan prints no worked answer to the Workbook pages. The six cantus KR1–KR6 are original, written for this chapter after the Workbook's shapes (§7), and their model answers were found with the checker's beam search and then reviewed.

## 7. The cantus and fixtures

Six original cantus, each with the ratios its values allow:

| Cantus | Key, metre | Cantus | Shapes it practises | Ratios |
|---|---|---|---|---|
| KR1 | C major, 4/4 | above | half notes, a dotted quarter and eighth, a whole-note final (Workbook p.27 ex.2) | 2:1, 4:1 |
| KR2 | G major, 6/8 | below | compound metre, a dotted half held over two beats | 3:1 |
| KR3 | D minor, 2/2 | below | half-note beat, the cantus in quarters within the beat (p.27 ex.4), a cadential 6/4 | 2:1, 4:1 |
| KR4 | A minor, 12/8 | above | compound metre, a quarter and eighth within the beat (p.20 ex.5a) | 3:1 |
| KR5 | F major, 3/4 | below | dotted halves and a half held across the bar: harmony changing under a held bass | 2:1, 3:1, 4:1 |
| KR6 | B-flat major, 2/4 | above | a dotted quarter and eighth across the beat, eighths within the beat | 2:1, 4:1 |

`fixtures/tonal-rhythm.json`, format as `tonal-florid.json` with `cf` and `cpt` on the pulse grid (14 fixtures, all original):

| Fixture | Ratio | What it shows | Expected |
|---|---|---|---|
| R2-KR1-MODEL | 2:1 | model; chord changes under held halves, the cantus's eighth is a passing tone | clean |
| R2-KR1-HOLD | 2:1 | the counterpoint holds over the cantus's eighth | TN.HARM.HELD suggestion, beat 11 |
| R2-KR1-GAP | 2:1 | one held pulse breaks the eighth-note motion | TND.PULSE.GAP suggestion, beat 1 |
| R2-KR1-REST | 2:1 | opening rest | TN.VERT.DOUBLED_THIRD suggestion, beat 1 |
| R2-KR1-LONGER | 2:1 | a long held note stops the motion | TND.RHYTHM.SNAP, TND.PULSE.GAP, TND.TIE.LONGER warnings |
| R2-KR1-TIE-BAD | 2:1 | a tie into a beat that is not a suspension | TND.TIE.UNUSABLE error, beat 3 |
| R2-KR3-MODEL | 2:1 | model in 2/2 with quarters in the cantus | TN.HARM.HELD suggestion, beat 9 |
| R2-KR3-WITHIN | 2:1 | parallel fifths between two moments of one beat | TN2.PARALLEL error, beat 3 |
| R2-KR5-MODEL | 2:1 | model in 3/4 under a held bass | clean |
| R2-KR5-SUSPENSION | 2:1 | a tied note resolved by step within the beat | clean |
| R2-KR5-RETARDATION | 2:1 | an upward resolution | TN4.RETARDATION suggestion, beat 12 |
| R3-KR2-MODEL | 3:1 | model in 6/8, three eighths a dotted-quarter beat | clean |
| R2-KR6-MODEL | 2:1 | model in 2/4 with eighths in the cantus | clean |
| R3-KR5-ANSWER | 3:1 | the kept answer of KR5 at 3:1 (triplets in 3/4) | clean |

Each kept answer in the app is one of these fixtures (14 in all). Not offered yet: 4:1 on any cantus, because `tnr_reference.py --search` has not found a clean 4:1 line on these cantus in reasonable time; and KR4 at 3:1, whose answers found so far lean on a tonic 6/4 on weak beats.

## 8. In the app

1. **Engine.** `src/counterpoint/tonal/rhythm.ts`, a port of `tnr_reference.py`, with parity tests against the Python on the fixtures and near-misses, and against `florid.ts` on the existing 2:1–4:1 fixtures (with one cantus note a beat the two must agree).
2. **Score.** A rhythm exercise (`src/model/rhythmLoader.ts`, `rhythmScore.ts`) is a key frame, species "mixed" with `context.rhythm`, the ratio in `context.ratio` and the cantus in its own note values (the divided-activity pulse grid, `dividedLoader.ts`), the cantus locked. Compound metre counts its dotted beats (`parseMetre`: 6/8 has two). The harmony is read once every pulse is written. The editor is the divided-activity editor on one voice: notes on the pulse, a hold, an opening rest.
3. **Exercises.** KR1–KR6 in `src/library/kennanRhythm.ts`, each ratio offered only where a kept answer with no error or warning exists (as Q86): 2:1 on KR1, KR3, KR5, KR6; 3:1 on KR2 (6/8) and KR5. In the picker, a "Freer rhythm (Kennan)" group under stages II–III. There is no solver for these exercises yet: the kept answer is the solution shown.
4. **Lessons.** Course B lesson 11.5: the ratio per beat, compound metre, the pulse kept between the voices; every example a fixture.
5. **Later.** Mixing ratios within the line (the florid stage, Q182); a harmony change within the beat (Q183); chromatic and modulating rhythm exercises; three voices.

## 9. Open questions

Q182–Q190 in `open-questions.md`.
