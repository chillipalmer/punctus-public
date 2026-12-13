# Counterpoint rulebook: tonal 2:1, 3:1 and 4:1 (Kennan)

Status: draft 1 (2026-12-10), part 3 of the tonal stage (research). Executable twin: `tools/tn2_reference.py`. Shared contract: `fixtures/tonal-florid.json` (22 fixtures). Profile (part 3 in the app): `kennan-tonal-florid`. Builds on `rulebook-tonal.md` (1:1), whose key frames, chord vocabulary, best reading, pins and harmony rules apply here unless this chapter says otherwise.

Citation tags as in `source-review.md` §1. "Kennan" is *Counterpoint*, 4th ed. (1998); "Workbook" his *Counterpoint Workbook*; "Gauldin 18c" *A Practical Approach to Eighteenth-Century Counterpoint*. Both are under copyright: their examples are never shipped.

Kennan's numbering: his "second species" is 2:1 and 3:1, his "third species" 4:1 (and 6:1) (p.35 [S]). Punctus shows them as stages II (2:1, 3:1) and III (4:1).

Sources read for this chapter:

| Source | Pages | What it gives |
|---|---|---|
| Kennan | pp.38–49 | The 2:1 exercise; non-harmonic tones and their definitions (pp.39–43); the three arrangements within a beat and the rare two-beat harmony (pp.44–45); 2nds, 7ths and 4ths as unessential intervals, 7th chords as essential (p.45 Ex.13); converting 1:1 to 2:1, the same note on adjacent beats (pp.46–47); parallels: open, symmetrical, asymmetrical (pp.47–48 Ex.17–19) |
| Kennan | pp.60–65 | 3:1: patterns, step then leap, repeated notes, turning back, leaping from non-harmonic tones (p.61 Ex.3), parallels to the next beat (p.62 Ex.4); 4:1: notes 1 and 3 heavier, one harmony per beat, broken chords, patterns to avoid (p.64 Ex.8), parallels and the second note of the group (p.65 Ex.9) |
| Kennan | p.15 | Line rules that bite in faster values: consecutive leaps outline one chord (item 3), two large leaps, turning after a large leap (item 4), step then leap (item 5) |
| Workbook | pp.9–22 | Error detection (p.9), 2:1 major and minor (pp.11–15), chromatic 2:1 (pp.15–18), 3:1 (pp.19–22). Cantus firmi in quarter notes, sometimes with eighths; 3:1 in compound metre |
| Gauldin 18c | pp.57–68 | 2:1 diminution: chordal figuration (5–6 and 6–5), the implied 6/4 of a leap to the chordal fifth in the bass (Ex.5-2A), unaccented and accented non-harmonic tones, suspensions, chordal sevenths. Read as a second opinion; the profile follows Kennan |

---

## 1. The exercise

**F.SHAPE.** The cantus has one note per beat, as in 1:1, in a metre with strong and weak beats (`rulebook-tonal.md` T.METRE). The counterpoint has 2, 3 or 4 notes against each beat (the **ratio**) and one note against the last. "In most cases" the voices stay within two octaves, do not cross, and the lower voice is the bass (p.38 [S]). The Workbook's cantus with eighth notes and its 3:1 exercises in compound metre (the added voice "may take over the '1' role", Workbook p.19) are not offered: Punctus's cantus are one note per beat (Q86). Both are researched in `rulebook-tonal-rhythm.md` (2026-12-12).

**F.HARMONY.** Each beat implies one chord: "the harmonic rhythm in 4:1 normally involves no more than one chord to a beat" (p.64 [S]); in 2:1 and 3:1 the same (pp.44–45 [S-ex]). Kennan allows a second chord within a 4:1 beat "occasionally" (p.64) and one chord across two beats with an unessential first beat (p.45 Ex.12); both are read under `rulebook-tonal-harmonic-rhythm.md` §2–3 (Q80, Q81, decided 2026-12-12).

## 2. The harmony layer

**F.READING.** A beat's reading is a chord of the vocabulary (`rulebook-tonal.md` T.READING) that holds the cantus note and at least one counterpoint note forming a consonance with it (or the tritone of a seventh chord). Each counterpoint note is then a **chord tone** of that chord or a **non-harmonic tone** (§3). The vocabulary gains the supertonic seventh, ii7 (ii°7 in minor): "very rarely, the major 2nd and the minor 7th may occur as essential intervals in 2:1, providing that the other members of the implied seventh chord precede or follow closely" (p.45 Ex.13 [S-ex]: V4/2, ii7–6/5).

**F.PRINCIPAL.** The 1:1 harmony rules judge each beat from its **principal vertical**: the cantus note against the first counterpoint note of the beat that is a consonant chord tone. This decides the chord's position (I, I6, I6/4) and the bass line those rules see. A bass that arpeggiates to the chord's fifth later in the beat is heard as the same harmony (Kennan p.26: chord repetition), so it is not a 6/4 [I]. Gauldin hears a leap to the chordal fifth in the bass as an implied 6/4 (Ex.5-2A); not adopted (Q85).

**F.BEST.** The reading of the whole exercise is the most charitable, as in 1:1 (Q72): Viterbi over pairs of beat readings, minimising the findings of every beat (which depend on the readings either side, because a non-harmonic tone resolves into the next beat), then a preference cost: the chord's own, the bass position, 0.6 for each non-harmonic tone (a reading that explains more notes as chord tones is likelier), 1.0 for a seventh chord. Pins work as in 1:1 (T.PIN); TN.HARM.PIN reports a pin no reading matches.

## 3. Non-harmonic tones (F.NHT)

Kennan's kinds (pp.39–43 [S], Ex.7), as Punctus recognises them in the counterpoint (the line before and after decides; the notes on either side may lie in the neighbouring beats):

| Kind | Test | Source |
|---|---|---|
| Passing (P) | approached and left by step in one direction, from a chord tone to a chord tone; "two in succession" also, each by step the same way | p.40 |
| Neighbour (N) | a step away from a chord tone and back to it | p.41 |
| Changing tones (Ch) | two neighbours of one chord tone, one on each side, then that tone ("they may or may not be approached from the harmonic tone ... but they always proceed to it") | p.41 |
| Appoggiatura (App) | approached by leap, resolved by step to a chord tone; accented or not ("incomplete neighbour") | p.41 |
| Escape tone (E) | a step from a chord tone, then a leap the other way to a chord tone | p.41 |

Accented and unaccented forms are both allowed: on the beat with the chord tone following, a dissonance is "heard as having only secondary importance" (p.45 [S]). Anticipations repeat a note and so are excluded by TN.MEL.REPEAT; suspensions belong to fourth species (part 4).

**TN2.NHT.UNRESOLVED: a non-harmonic tone that is none of these.** "They must be resolved stepwise—with the exception of the escape tone" (p.43 [S]); "a fault frequently encountered ... a note which obviously has the function of a passing tone [leaps]" (p.43); "be sure not to leap from nonharmonic tones" (p.61 Ex.3e, p.64 Ex.8b [S-ex]). Error. Fixture F2-03; F2-04 (an escape tone, allowed).

**TN2.BEAT.ESSENTIAL: every beat has an essential interval.** The three usable arrangements within a beat each hold a chord tone (p.44 [S]); a beat with none fits no reading. Error. Fixture F2-05. The two-beat harmony of Ex.12 would also report it (Q80).

## 4. Motion

**TN2.PARALLEL: fifths or octaves into the next beat.** Kennan's categories (p.48 [S], Ex.17): "open" (with intervening notes in one voice), bad; "symmetrical" on strong beats, bad; on weak beats, possible; "asymmetrical", good. In 3:1 "avoid parallel octaves or 5ths between any part of a beat and the first note of the next beat" (p.62 [S], Ex.4); in 4:1 the same, "although those between the second note of a group of four and the first note of the next group are the least objectionable" (p.65 [S], Ex.9). So: a perfect fifth (octave) at any note of a beat and the same at the first note of the next beat, the voices moving in parallel, is an **error**; in 4:1 from the second note, a **warning**. Consecutive perfects by contrary motion between adjacent notes stay an error (Gauldin 18c pp.46–47, as in 1:1, Q2). Kennan's Ex.19 (a fifth followed by an unessential fifth, "used freely") falls in the asymmetrical case and is never reported. Fixtures F2-01, F2-02, F3-01, F4-02.

**TN2.PARALLEL.OFFBEAT: the same perfect interval on the same weak note of two beats** ("symmetrical ... on weak beats: possible", p.48 [S]). Suggestion; a **warning** when either beat begins with a dissonance ("not desirable if dissonances occur on the strong beats", p.48 n.3 [S]). Fixtures F2-K1-MODEL, F3-02.

**TN2.PERFECT.DIRECT: similar motion into a perfect interval on the beat.** 1:1's rule (p.21 [S]) between the last note of a beat and the first of the next, where both voices move; Kennan's Ex.4d exception (an octave, upper voice by step, lower by leap) kept [I]. Error. Fixture F2-12.

**TN.PERFECT.DIM_TO_PERFECT** (p.20 [S]) across the beat, **TN.CROSSING** (p.38 [S]) at any note: errors, as in 1:1. **TN.SPACING.WIDE**: beyond two octaves on the principal vertical, warning; "gaps of greater distances may occur briefly" (p.38 [S]), so offbeat notes are not counted [I]. Fixtures F2-07, F3-03.

## 5. The counterpoint as a line

* **TN.MEL.REPEAT** between any two adjacent notes: "repeated notes are still ruled out, even between the last note of one group of three and the first note of the next" (p.61 [S]; p.64 Ex.8c–d). The same note on adjacent beats with a note between is allowed (p.46 Ex.16 [S-ex]). Error. Fixture F2-06.
* **TN.MEL.INTERVAL**, **TN.MINOR.SIX_SEVEN**, **TN.KEY.CHROMATIC**: as in 1:1, between adjacent notes. Fixture F2-10.
* **TN2.MEL.STEP_LEAP: a step then a leap the same way.** "A leap followed by stepwise motion is preferable to stepwise motion followed by a leap. The faster the movement ... the more objectionable ... It tends to crop up most often with the leap between the last fraction of one beat and the first note of the next" (p.15 item 5 [S]); "avoid" in 3:1 (p.61 Ex.3a), "particularly poor in 4:1, especially ... between the last note of one group and the first note of the next" (p.64 Ex.8a). **Warning** when the leap lands on a beat, **suggestion** within the beat. Fixture F3-02.
* **TN2.MEL.LEAPS**: consecutive leaps one way must outline a chord of the style (p.15 item 3 [S]); two large leaps (a sixth or more) one way are avoided (item 4 [S]). Warning.
* **TN2.MEL.LEAP_TURN**: after a leap of a sixth or more, turn ("usually best", p.15 item 4 [S]). Suggestion.
* **TN2.MEL.ANTICIPATED** (4:1): the third note of a group equal to the first of the next, "normally an undesirable arrangement because it detracts from the freshness and force of the note" (p.64 Ex.8e [S]). Warning. Fixture F4-01.
* **TN2.LINE.ARPEGGIO**: three beats running of chord tones alone. "Too much outlining of chords to the exclusion of stepwise motion becomes tiresome" (p.46 [S]); in 4:1 chord tones alone "for a beat or two", but "a continuous use of that device is generally avoided" (p.64 [S]). Suggestion; the threshold of three is [I]. Fixture F4-03.

## 6. Harmony, opening and cadence

All of 1:1's harmony rules (`rulebook-tonal.md` §3.3–3.4) apply to the beat readings: six-fours, mediant sixths, retrogressions, harmony held into a strong beat, the doubled third, the opening on the tonic and Kennan's cadence formulas with V in root position. Fixture F2-09 (vii°6 before the final). Two are applied to the line rather than the principal vertical:

* **TN.LT.RESOLUTION** and **TN.SEVENTH.RESOLUTION**: the last note of the beat resolves, since "the manner of resolution derives from the tendency of the last note in a series of active tones" (p.14 [S]). Fixture F2-12.
* **TN.VERT.DOUBLED_LT**: any chord tone of the counterpoint doubling a leading tone in the cantus. Error.

Not carried over from 1:1: TN.VERT.DISSONANT (replaced by §3), TN.VERT.FIFTH and TN.VERT.OCTAVE (Kennan's placement of fifths and octaves is stated for 1:1; in 2:1 his own Ex.17c puts octaves on offbeats) [I], TN.HARM.NO_CHORD (a beat without a chord is TN2.BEAT.ESSENTIAL).

## 7. Rules considered and not adopted

* **Gauldin's implied 6/4** from a bass leaping to the chordal fifth (Ex.5-2A): Kennan counts arpeggiation within one harmony as chord repetition (Q85).
* **"Turning back over the same notes repeatedly"** (p.61 Ex.3d) and **economy of figures** (p.61): matters of shape, left to the quality analysis [P].
* **Workbook sequences** ("where a sequence occurs in the given voice, use one in the added voice", Workbook p.11): an instruction, not a rule [P].

## 8. In the app

**Engine.** `src/counterpoint/tonal/florid.ts` is the TypeScript twin of `tools/tn2_reference.py`; `florid.test.ts` runs the 22 fixtures through both the engine and the score model, and compares the engine with the reference on 400 near-misses of the fixtures. `floridScore.ts` reads a score (a key frame, second species for 2:1 and 3:1, third for 4:1, `context.ratio` the notes per beat) by cantus beat, and shows the numerals as beats fill, as in 1:1. Only Kennan's rules run; the shared species rules do not. The Kennan profile (`kennan-tonal-1to1`, 0.4.0) holds the florid rules' severities beside the 1:1 ones, so each stays a named setting.

**Exercises.** Stage II (2:1, 3:1) and III (4:1) in the picker's Stage row, on the metred cantus K1–K10 only, on the side each cantus has in 1:1. A ratio is offered for a cantus only where the solver found an answer with no error or warning; that answer is kept with the exercise (`KENNAN_FLORID_ANSWERS` in `src/library/kennan.ts`, checked by `kennan.test.ts`) and listed among the solutions, because the search does not always reach one in the time it has, above all in 4:1. The whole-note tonal cantus are not offered in 2:1–4:1 (Q86). Models in the fixtures: F2-K1, F2-K2 (minor), F3-K3 (upbeat), F3-K2 (minor), F4-K5.

**Lessons.** Course B Unit 11 (11.1 two notes against one, 11.2 three, 11.3 four), every example a florid fixture.

**Notation.** 2:1 in a quarter-note beat is written in eighths, 4:1 in sixteenths, 3:1 in triplet eighths with a 3 over each beat (in half-note metres, quarters, eighths and triplet quarters), beamed by the beat.

**Solver.** The search judges a line as the reference checker's search does: line and vertical rules on every note, the harmony when a beat is complete (as a fragment, the last beat waiting for the next), and before that two cheap tests that are always sound: the penultimate beat must allow a root-position V and the last note a root-position I.

## 9. Open questions

Q80–Q86 in `open-questions.md`.
