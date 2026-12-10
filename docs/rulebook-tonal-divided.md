# Counterpoint rulebook: rhythmic activity divided between the voices (Kennan)

Status: draft 1 (2026-12-10). This is the second half of part 4 of the tonal stage (research). Executable twin: `tools/tnd_reference.py`. Shared contract: `fixtures/tonal-divided.json` (19 fixtures). Profile (in the app): `kennan-tonal-1to1`. This chapter builds on `rulebook-tonal.md` (1:1), `rulebook-tonal-florid.md` (2:1–4:1) and `rulebook-tonal-fourth.md` (syncopation). Their chords, non-harmonic tones and line rules apply here unless this chapter says otherwise.

Citation tags are as in `source-review.md` §1. "Kennan" is *Counterpoint*, 4th ed. (1998), and "Workbook" is his *Counterpoint Workbook*. Both are under copyright, so their examples are never shipped.

Sources read for this chapter:

| Source | Pages | What it gives |
|---|---|---|
| Kennan | p.77 | "It is possible ... to convert a 1:1 version to 2:1, 3:1, or 4:1 with the rhythmic activity distributed between the two voices as desired" (Ex.32: one 1:1 basis, four versions: eighths, triplets, sixteenths). Motion carried to the last strong beat or stopped at the last bar. Alternation "must not occur with mathematical regularity". "Ordinarily a cessation of motion in both voices at the same time gives a static and undesirable effect ... but an occasional brief slackening of the motion is quite acceptable". Short-long rhythms (eighth then dotted quarter, sixteenth then dotted eighth) "are uncharacteristic of the style and should be avoided" |
| Kennan | p.78 | "It is normally weak to tie a note to another note of longer value". "Rests of short duration may sometimes be employed, principally at the beginnings of exercises" |
| Workbook | p.29 | The exercise: a given 1:1 setting in 3/4, converted to "a version that maintains an eighth-note rhythm, with the motion distributed between the voices as desired. Both voices may occasionally move in eighth notes at the same time", then to triplets, then to sixteenths |

The project owner chose this form on 2026-12-10 (Q93): the exercise gives a clean 1:1 setting, and the student edits both voices.

## 1. The exercise

**D.SHAPE.** The exercise gives a 1:1 setting with no error or warning (the **basis**) and a **pulse** of 2, 3 or 4 notes a beat. In a quarter-note beat these are eighths, triplet eighths or sixteenths. The student rewrites both voices on that grid. A note lasts any whole number of pulses and may be held across a beat. The last beat holds the final in both voices. A short rest is allowed at the opening, within the first beat, and nowhere else (p.78).

**D.HARMONY.** Each beat keeps the chord that the basis implies, read as 1:1 reads it (the most charitable reading, `rulebook-tonal.md` §2). The harmony is given, so the 1:1 harmony, opening and cadence rules are not run again: the basis already passes them. Pins are not offered.

## 2. The basis

**TND.BASIS: each beat keeps its basis notes.** The student converts the given 1:1 setting and does not write a new one (Workbook p.29). The lower voice is the bass, and its first chord tone in the beat decides the inversion, so that note must be the basis note. The upper voice must sound its basis note somewhere in the beat. Before it, the upper voice may hold another chord tone or have non-harmonic tones (p.72 Ex.24 for a retained chord tone; p.45 for an accented non-harmonic tone). Error. Fixture D-01.

## 3. Notes that are not chord tones

Each voice is read as a line of the notes it strikes. Every note is either a chord tone of its beat's chord or one of 2:1's non-harmonic tones: passing, neighbour, changing tones, appoggiatura or escape tone (`rulebook-tonal-florid.md` F.NHT). If it is neither, that is **TN2.NHT.UNRESOLVED**, an error (fixture D-03). A note that is struck off the beat and held into the next beat, where it is a chord tone, is an **anticipation** (p.71), and it is treated as a chord tone.

**TND.TIE.UNUSABLE: a held note that makes no sense.** A note held into a beat whose chord does not contain it must be a suspension: its next note comes in the same beat, a step away, and is a chord tone. Otherwise the tie "does not involve a suspension, an anticipation, or a retained chord tone" (p.73 Ex.25a). Error. Fixture D-06; fixture D-04 shows a clean suspension, and D-K1-3 a 9-8.

**TN4.RETARDATION** applies as in fourth species to a suspension that resolves up: a warning in the bass and a suggestion above, except for the leading tone rising to the tonic (fixture D-05).

**TND.NHT.CLASH: two non-harmonic tones against each other.** When both voices sound non-harmonic tones at once and the interval between them is a dissonance, neither note is heard against a chord tone. Kennan does not discuss this; in his Ex.32 the voices move together only in consonances. This is a warning [I]. Fixture D-10.

## 4. Motion

**TND.PARALLEL: fifths and octaves on adjacent notes.** Take any two adjacent verticals, meaning the moments where either voice strikes a note. If both voices have moved between them and both verticals are the same perfect interval, by parallel or contrary motion, that is an error, as in 1:1 (p.48 and p.73: parallels are not hidden by the rhythm). From beat to beat the basis is already clean. Fixture D-02.

**TN2.PERFECT.DIRECT** applies at every beat, as in 2:1: similar motion into a perfect interval on the beat is an error, except an octave reached by a step above and a leap below (p.21 Ex.4d). Fixture D-09.

## 5. Rhythm

**TND.PULSE.GAP: neither voice moves.** "A cessation of motion in both voices at the same time gives a static and undesirable effect ... but an occasional brief slackening of the motion is quite acceptable" (p.77). A pulse on which neither voice strikes a note is a suggestion when it is one pulse long, and a warning when it lasts longer. The final beat is exempt, since the motion may stop "at the beginning of the last measure". Fixtures D-11 (suggestion) and D-12 (warning).

**TND.RHYTHM.SNAP: short-long.** A note of one pulse on the beat followed by a note of three pulses or more is the eighth then dotted quarter, or sixteenth then dotted eighth, that Kennan calls "uncharacteristic of the style" (p.77). Warning. Fixture D-08.

**TND.TIE.LONGER: tied into a longer value.** A note struck off the beat and held across it for longer than it sounded before the beat: "it is normally weak to tie a note to another note of longer value" (p.78). Warning. Fixture D-07.

**TND.ALTERNATION: mechanical alternation.** "The alternation must not occur with mathematical regularity or the effect will be stilted and monotonous" (p.77). The rule fires when, for four beats or more, exactly one voice moves in each beat and the moving voice changes every beat. Suggestion [I]. Fixture D-13.

**TND.UNDIVIDED: one voice does all the moving.** The exercise asks for "the motion distributed between the voices" (Workbook p.29). If one voice never has more than one note in a beat, the result is 2:1, 3:1 or 4:1 against the basis. Suggestion. Fixture D-14.

## 6. Each voice as a line

Both voices follow 2:1's line rules on the notes they strike: **TN.MEL.REPEAT** (a note struck again is held instead, p.38; fixture D-15), **TN.MEL.INTERVAL**, **TN.MINOR.SIX_SEVEN**, **TN.KEY.CHROMATIC**, **TN2.MEL.LEAPS** and **TN2.MEL.LEAP_TURN**. **TN2.MEL.STEP_LEAP** applies only when the middle note is shorter than a beat, because it is "a rule of fast values" (p.61). **TN.CROSSING** is checked on every vertical.

## 7. Calibration

Kennan's Ex.32 is under copyright and has not been encoded as a fixture. Its four versions are (a) eighths, (b) eighths carried to the last strong beat, (c) triplets with a tie across the bar, and (d) sixteenths. They show the features the rules allow: shared motion, a held note across a beat, and both voices moving at once. Version (b) carries the motion into the last bar. Punctus's exercises end on the final beat, so this is not offered (Q98). All the fixtures are original and use K1's 1:1 model (T1-K1-MODEL) as their basis.

## 8. Rules considered and not adopted

* **Leading tone and seventh resolution inside the beat**: the basis already resolves them from beat to beat, and the decorated line between keeps the basis notes on each beat [I].
* **Avoided suspensions (2-1, 3-4, 5-4) and 4-5** from fourth species: in a divided exercise the other voice may move at the resolution, so the interval of resolution is not fixed. Not judged (Q97).
* **Eighth, quarter, eighth** ("generally" uncharacteristic, "though it is sometimes used in a sequential pattern", p.77) and the square-cut eighth pairs after longer values: matters of quality, not rules [P].
* **Spacing and doubling**: given by the basis.

## 9. Open questions

Q95–Q100 in `open-questions.md`.

## 10. In the app

**Engine.** `src/counterpoint/tonal/divided.ts` is the TypeScript twin of `tools/tnd_reference.py`; `divided.test.ts` runs the 19 fixtures through both the engine and the score model, and compares the engine with the reference on 400 near-misses. Both read the basis with a `cantus` option (which basis voice is the cantus), so that the basis harmony is the one 1:1 shows for the same setting. `dividedScore.ts` reads a score: a key frame with `context.species` "mixed", `context.ratio` [pulse, 1] and the basis in `context.basis`. Each event lies within one beat, and a note held across a beat is two events tied. TND.PULSE.GAP is not reported on a beat that is not filled yet. The Kennan profile (`kennan-tonal-1to1`, 0.6.0) now covers species 1–4 and "mixed", with the TND severities as named settings.

**Editing.** Both voices are editable. The score starts as the basis, one note a beat in each voice. The value buttons (and the digit keys) set a note's length in pulses, up to the end of its beat: a shorter note leaves empty pulses after it to fill, a longer one takes the pulses that follow. Tie holds a note that reaches the end of its beat into the next beat; inside a beat the editor asks for a longer note instead. Rest is the opening rest of beat 1. "Other voice" (key V) moves the selection to the other staff at the same moment. The harmony row shows the basis chords and offers no pins (D.HARMONY).

**Exercises.** Stage V in the picker's Stage row, with a "Notes per beat" choice (2, 3 or 4), on the metred cantus K1–K10, on the side each cantus has in 1:1. The basis is the 1:1 model of the fixtures for K1, K3, K4 and K5, and an answer the solver found with no error or warning for the others (`KENNAN_BASES` in `src/library/kennan.ts`). Each of the 30 exercises keeps a worked answer with no error or warning (`KENNAN_DIVIDED_ANSWERS`, found by a search that prefers steps; `kennan.test.ts` checks each), which is the one entry under Other solutions: the one-line solver does not write two voices, so it gives no repairs and no "leads nowhere" check here.

**Lessons.** Course B lesson 12.4 "Dividing the motion", every example a divided fixture on the K1 basis.
