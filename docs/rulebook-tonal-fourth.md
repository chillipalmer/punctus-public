# Counterpoint rulebook: tonal fourth species (Kennan)

Status: draft 1 (2026-12-10), part 4 of the tonal stage (research). Executable twin: `tools/tn4_reference.py`. Shared contract: `fixtures/tonal-fourth.json` (22 fixtures). Profile (in the app): `kennan-tonal-1to1`, as for 1:1 and 2:1–4:1. Builds on `rulebook-tonal.md` (1:1) and `rulebook-tonal-florid.md` (2:1–4:1), whose key frames, chord vocabulary, best reading, pins and harmony rules apply here unless this chapter says otherwise.

Citation tags as in `source-review.md` §1. "Kennan" is *Counterpoint*, 4th ed. (1998); "Workbook" his *Counterpoint Workbook*. Both are under copyright: their examples are never shipped.

Sources read for this chapter:

| Source | Pages | What it gives |
|---|---|---|
| Kennan | pp.65–67 | Syncopation as 1:1 "with one of the voices shifted by half a beat" (Ex.11–12); the three devices that make it work: suspension, anticipation, chord tone (p.67) |
| Kennan | pp.67–71 | The suspension: preparation, suspension, resolution (Ex.13); the usual ones, 7-6, 4-3, 9-8, 2-3 (Ex.14); upward resolution, the retardation (Ex.15); an essential but dissonant preparation (the tritone of V4/2, Ex.15); suspensions to avoid: 2-1, 3-4, 5-4 (Ex.16); 6-5 usable, 4-5 poor (Ex.17); 7-8 acceptable (Ex.18); delayed and ornamented resolutions (Ex.19–20); chains (Ex.21); placement and length (Ex.22); changing harmony at the resolution, "not ... in our present work" (p.71) |
| Kennan | pp.71–73 | The anticipation (Ex.23), "seldom used in chain fashion", "considerably less frequently" than suspensions; the tied note as chord tone, the same or a new harmony (Ex.24); unusable patterns (Ex.25); syncopated parallels, and the 5-6 that "implies parallel 6ths ... and is therefore perfectly acceptable" (Ex.26) |
| Kennan | pp.73–75 | Ties in 3:1 and 4:1 (Ex.27–29): "uncommon in this style" between groups of four |
| Kennan | pp.77–78 | Rhythmic activity divided between the voices (Ex.32): part 4's second half, not in this chapter (Q93) |

---

## 1. The exercise

**F4.SHAPE.** The cantus has one note per beat, as in 1:1. The counterpoint is "simply a 1:1 counterpoint with one of the voices shifted by half a beat" (p.66 [S]): it rests for the first half beat, then each note enters half-way through a beat and is tied over into the next. The note entering on the second-last beat lasts half a beat, and the last note falls on the last beat. So a counterpoint of *n* notes sets a cantus of *n* notes, and beat *i* (between the first and the last) holds two of them: the **tied note** on the beat, held over from the previous beat, and the **offbeat note** entering half-way. Kennan's examples use ties or repeated notes "roughly the same" (p.66); Punctus writes ties. Breaking the syncopation, and repetition in place of ties, are not offered (Q90).

**F4.HARMONY.** Each beat implies one chord, as in 2:1 (`rulebook-tonal-florid.md` F.HARMONY). A change of harmony at the moment of resolution is "not ... employed in our present work" (p.71 [S]).

## 2. The harmony layer

**F4.READING.** As 2:1's F.READING: a chord of the vocabulary that holds the cantus note and a counterpoint note of the beat forming a consonance with it (or the tritone of a seventh chord, which Kennan's Ex.15 calls essential though "not consonant").

**F4.BASIS.** The **principal vertical** of a beat, which the 1:1 harmony rules read, is the beat's vertical in the 1:1 basis: the offbeat note when it is a consonant chord tone (the voice shifted later: a suspension's resolution, or a second chord tone after a retained one), else the tied note (the voice shifted earlier: the offbeat note anticipates the next beat). This is where fourth species differs from 2:1, which reads the *first* consonant chord tone: Kennan's 5-6 over a rising bass "implies parallel 6ths, rather than 5ths" (p.73 Ex.26c [S]), so the sixth off the beat, not the fifth on it, is the basis. It also decides the bass position when the counterpoint is the bass (Q87).

**F4.BEST.** The reading of the whole exercise is the most charitable, as in 1:1 and 2:1 (Q72): Viterbi over pairs of beat readings. Pins work as in 1:1.

## 3. The tied note and the offbeat note

"When the tied or repeated note is a suspension, an anticipation, or a chord tone, the result is usually successful" (p.67 [S]).

| The tied note on beat *i* is | Test | Source |
|---|---|---|
| A chord tone | a chord tone of beat *i*'s reading, "the same harmony ... on both beats, or the harmony may change" | p.72 Ex.24 |
| A suspension | not a chord tone; the offbeat note is a chord tone a step below. Its preparation is the same note on the previous beat, which §3's offbeat rule makes a chord tone of that beat (essential, "usually consonant") | pp.67–68 Ex.13–14 |
| A retardation | not a chord tone; the offbeat note is a chord tone a step above | p.68 Ex.15 |
| The arrival of an anticipation | a chord tone (above), whose offbeat note on the previous beat was not | p.71 |

| The offbeat note on beat *i* is | Test | Source |
|---|---|---|
| A chord tone | a chord tone of beat *i*'s reading | p.67 |
| An anticipation | not a chord tone of beat *i*, and a chord tone of beat *i*+1, where it is held over (or, on the second-last beat, repeated as the last note) | p.71 Ex.23; cadences p.29 |

**TN4.TIE.UNUSABLE: a tied note that is none of these.** "Such patterns are generally unusable ... [the voice] does not involve a suspension, an anticipation, or a retained chord tone and consequently does not make musical sense" (p.73 Ex.25a [S]). Error. Fixture F4-12.

**TN4.OFFBEAT.UNUSABLE: an offbeat note that is neither a chord tone nor an anticipation.** This is also a suspension prepared by a non-harmonic tone, against "the note of preparation, which is part of an essential ... interval" (p.67 [S]). Error. Fixture F4-13.

**TN4.SUSP.AVOIDED: the suspensions to avoid.** "The 2-1 suspension is awkward because the note of resolution is heard along with the suspended note in the same octave"; 3-4 and 5-4 "are ruled out because of the resolution to a perfect 4th, which is normally unusable as an essential interval" (p.68 Ex.16 [S]). Error. 2-1 is reported when the offbeat note is a chord tone a step below; 3-4 and 5-4 when the fourth is not an anticipation (a fourth anticipating the next beat is not a resolution, as in Kennan's cadences, p.29; Q88). Fixtures F4-05, F4-06, F4-07.

**TN4.SUSP.FOUR_FIVE: 4-5 in the bass.** "Of the two possible patterns, 6-5 and 4-5, only the first is really usable ... The juxtaposition of the two perfect intervals in the 4-5 suspension accentuates the thirdless quality of both and produces a rather bare effect" (p.68 Ex.17 [S]). Warning. Fixture F4-08.

**TN4.SUSP.MINOR_NINTH: 9-8 from a minor ninth.** "The effect is acceptable, though less so when a minor 9th is involved" (p.68 [S]). Suggestion. Fixture F4-09.

**TN4.RETARDATION: upward resolution.** "Upward resolution is occasionally found ... especially in the case of the leading tone" (p.67 [S], Ex.15); "retardations are scarcely ever used in the bottom voice" and a seventh resolved by the lower voice moving up "is uncharacteristic" (p.73 Ex.25c [S]). In the bass, a **warning**; above, a **suggestion** when the tied note is a dissonance, none for the leading tone rising to the tonic or for a consonant tied note (the 5-6 of Ex.26c) (Q89). Fixtures F4-14, F4-15, F4-16; F4-03 and F4-04 (no finding).

**7-8** with the bass suspended ("it would therefore appear to be acceptable for use in student work", p.69 Ex.18 [S]) and **6-5** ("possible", Ex.17a) are not reported. Fixture F4-K1-MODEL (7-8 at beat 4).

**TN4.ANTICIPATION.CHAIN: anticipations on successive beats.** "Unlike suspensions, anticipations are seldom used in 'chain' fashion" (p.71 [S]). Suggestion [I]. Fixtures F4-18, F4-20.

**TN.SEVENTH.RESOLUTION** for a tied chordal seventh: prepared and held over like a suspension, it resolves like one, down by step to the offbeat note (p.21; Ex.15 [S-ex]). Error. Fixture F4-17. The leading tone and a seventh on the offbeat resolve to the next note that sounds: the offbeat note of the next beat when the held note is suspended there (p.69, delayed resolution), the tied note when held as a chord tone (so a held leading tone fails), or the next note after an anticipation.

## 4. Motion

**TN4.PARALLEL: syncopated fifths and octaves.** "In fourth-species counterpoint, syncopated parallel octaves and 5ths are avoided just as simultaneous parallel octaves and 5ths are in 1:1 counterpoint" (p.73 Ex.26a–b [S]). The same perfect interval in the bases (F4.BASIS) of two adjacent beats, both voices moving, by parallel or contrary motion (1:1's Q2), is an error. A chain of 9-8 suspensions is parallel octaves in the basis (F4-10); the 5-6 over a rising bass implies sixths and passes (F4-03). Fixtures F4-10, F4-11.

**TN.PERFECT.DIM_TO_PERFECT** in the basis, as in 1:1. Similar motion into a perfect interval (TN2.PERFECT.DIRECT) cannot occur: one voice always holds (Q94).

## 5. The counterpoint as a line

The line of entering notes (one per beat) follows 1:1 and 2:1: **TN.MEL.REPEAT** (a note held for two beats loses the ratio, p.38, p.64 Ex.8c–d; fixture F4-19), except that the last note may repeat an anticipation of the final (p.71, cadences; fixture F4-20); **TN.MEL.INTERVAL**, **TN.MINOR.SIX_SEVEN**, **TN.KEY.CHROMATIC**; **TN2.MEL.LEAPS** and **TN2.MEL.LEAP_TURN** (p.15). Step-then-leap (TN2.MEL.STEP_LEAP) is a rule of fast values and is not applied.

**Verticals.** **TN.CROSSING** on every vertical (p.38), **TN.SPACING.WIDE** on the offbeat vertical, **TN.VERT.DOUBLED_LT** on any chord tone. Not carried over, as in 2:1: TN.VERT.DISSONANT (replaced by §3), TN.VERT.FIFTH, TN.VERT.OCTAVE.

## 6. Harmony, opening and cadence

All of 1:1's harmony rules apply to the beat readings, read from the basis (F4.BASIS): six-fours, mediant sixths, retrogressions, held harmony, the doubled third, the opening on the tonic, the cadence with V in root position. With the counterpoint above, the penultimate beat is typically the 4-3 over the dominant (F4-K5-MODEL); below, the bass must reach the dominant's root on the basis (F4-K1-MODEL: a retained tonic, an anticipated D, then G off the beat).

## 7. Calibration

The nine tonal fourth-species settings in `fixtures/fourth-species.json` that keep the syncopation throughout (Cherubini Ex.75a; Prout §§268, 270, 271, 274–276; Kitson 4B, 4E) were run as Kennan exercises (2026-12-10); the other 13 break the syncopation, which Punctus does not offer (Q90). None passes: all nine end with the strict-style clausula (the dominant in first inversion or as a 6/4 over a cantus ending 2–1), which fails TN.CAD.DOMINANT, as 39 of 40 tonal first-species settings do under 1:1 (`rulebook-tonal.md` §5). Besides the cadence: Cherubini's passing modulation to G (F#, TN.KEY.CHROMATIC: the Workbook's exercises are diatonic); Kennan's minor without the natural seventh as a chord tone (TN2.BEAT.ESSENTIAL in Prout §276 and Kitson 4E, Q79); retardations in the bass (Prout §§270, 271, Kitson 4B); a 4-5 (Prout §276); and a bass that leaps within a chord, which the basis reads in the chord's inversion (Prout §270 beat 6, Q87). So the historical settings stay S&S models, as in 1:1.

## 8. Rules considered and not adopted

* **Placement** (quarter-note suspensions on strong beats only, a preparation at least as long as the suspension, p.70 Ex.22): every suspension here is half a beat with a preparation of half a beat, which is Kennan's "eighth-note suspensions ... may occur on any beat" [I].
* **Delayed and ornamented resolutions** (p.69 Ex.19, p.70 Ex.20) and **ties in 3:1 and 4:1** (pp.73–75): not in the one-note-per-beat model (Q91). They belong to the free stages: `rulebook-tonal-suspensions.md` §1 and §7.
* **Preferring 2nds and 7ths** ("somewhat more effective than the others", p.68): a matter of quality, not a rule [P].

## 9. Open questions

Q87–Q94 in `open-questions.md`.

## 10. In the app

**Engine.** `src/counterpoint/tonal/fourth.ts` is the TypeScript twin of `tools/tn4_reference.py`; `fourth.test.ts` runs the 22 fixtures through both the engine and the score model, and compares the engine with the reference on 400 near-misses of the fixtures. `fourthScore.ts` reads a score (a key frame in fourth species, `context.ratio` [2, 1]) by cantus beat: the counterpoint's entering notes are the last note of each beat, and the numerals appear as beats fill. The Kennan profile (`kennan-tonal-1to1`, 0.5.0) now covers species 1–4 and holds the TN4 severities as named settings.

**TN4.TIE.BROKEN.** In the app a student can strike a note afresh where the species ties it (the editor's Tie button). The syncopation is then broken (F4.SHAPE, Q90): an error, at the beat whose tie is missing. The reference checker cannot see it, since it reads entering notes only.

**Editing.** As in modal fourth species, the student types the notes off the beat and the editor ties each one over into the next beat. "On the beat" is any cantus onset and a tie may land on any cantus onset but the last (`src/model/syncTiming.ts`), so the same editing serves 4/4, 3/4 and 2/2.

**Exercises.** Stage IV in the picker's Stage row, on the metred cantus K1–K10 only, on the side each cantus has in 1:1, where the solver found an answer with no error or warning. That answer is kept with the exercise (`KENNAN_SYNC_ANSWERS` in `src/library/kennan.ts`, as the entering notes, checked by `kennan.test.ts`) and listed among the solutions. Nine cantus are offered; K7 is not (no clean answer found).

**Lessons.** Course B Unit 12 (12.1 syncopation, 12.2 which suspensions, 12.3 anticipations and parallels), every example a fourth-species fixture.

**Notation.** Half-beat notes (eighths in a quarter-note beat, quarters in 2/2), beamed by the beat, with the ties drawn across the beats and a half-beat rest at the start.
