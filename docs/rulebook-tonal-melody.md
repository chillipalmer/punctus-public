# Rulebook: the single melodic line (Kennan ch.2)

Status: draft 1 (2026-12-12), research. Executable twin: `tools/tml_reference.py`. Shared contract: `fixtures/tonal-melody.json` (36 fixtures, all original: 8 model melodies and 28 variants). Profile: `kennan-tonal-1to1`. This is package P2 of the coverage plan (`coverage/plan.md`, milestone M2a): Kennan's chapter 2, which Punctus so far applies only to the counterpoint line in two-voice exercises. It sets out a checker for one melody on its own and the exercises that use it.

Citation tags as in `source-review.md` §1. "Kennan" is *Counterpoint*, 4th ed. (1998), and "Workbook" is his *Counterpoint Workbook*. Both are under copyright, so their examples are never shipped. Every melody here is original.

## 0. What Kennan teaches and sets

| Source | Pages | What it gives |
|---|---|---|
| Kennan | pp.5–7 | Melodic contour: "a sense of direction and a climax point". The common types are rise then fall, with the high point early (Ex.1a), in the middle (1b) or late (1c, "the most usual arrangement"); fall then return (Ex.2, "seen only rarely"); fall then a climb above the start (Ex.3); lowest first and highest last, or the reverse (Ex.4a–b, "relatively infrequently"); and the pivotal line around one note (Ex.5). "In case a pitch climax is desired, it is generally best to avoid having the line move to the same high point or the same low point ... more than once" (p.7) |
| Kennan | pp.8–9 | The relative importance of notes (eight factors) and step-progressions. These are not checked here (§9) |
| Kennan | pp.9–10 | Harmonic implications: some lines outline chords, while others are ambiguous "until they are clearly defined by the presence of another voice" (Ex.9 gives three readings of one subject). Harmonic rhythm is "apparent even in a single melodic line" |
| Kennan | p.10 | "The tonality is invariably established at or near the beginning of a melody. Fugue subjects and invention motives nearly always begin on either the tonic or the dominant note, occasionally on the leading tone or the supertonic as an anacrusis. Tonic harmony occurring at the end of a subject or phrase normally falls on a strong beat (the first or third in a measure of four beats, the first in a measure of two or three beats)" |
| Kennan | p.10 | The compound line (Ex.10–11). Not modelled (§9) |
| Kennan | p.11 | Range: "melodies of the seventeenth and eighteenth centuries tend to stay within the range of a 12th"; fugue subjects mostly within an octave |
| Kennan | pp.11–12 | The active steps: 4 to 3, 6 to 5, 7 to 8 (Ex.13); the 2nd degree has a weaker pull, "down to the tonic note, though it often moves up to the third". "If approached as in Example 14a, these same tones may convincingly move in the direction opposite"; "sometimes they leap to another active tone, in which case the tendency of the first note is waived ... the manner of resolution derives from the tendency of the *last* note in a series of active tones" (Ex.14b) |
| Kennan | pp.12–14 | Minor: harmonic minor for harmony, melodic minor for lines, "ascending lines employ the ascending form ... descending lines the descending form", with harmonic exceptions (Ex.17a–b); raised 6 and 7 tend up, lowered ones down; the augmented 2nd "generally avoided ... The exceptions are chiefly in passages that outline a diminished seventh chord" (Ex.18); the diminished 7th down from the lowered 6th to the raised 7th "entirely usable" |
| Kennan | p.14 | Item 2: "Even in a single melodic line certain tones may be heard as nonharmonic to implied harmonies and should be resolved" (detail deferred to ch.4) |
| Kennan | pp.14–15 | Item 3: consecutive leaps in one direction "should involve only notes that form a harmony acceptable in the style" (Ex.20: 4th+4th, 3rd+7th, 4th+7th, 5th+5th ruled out); "if, however, the last note in each case is heard as being nonharmonic and is then resolved, most such successions become usable". Item 4: two large leaps ("say of a 6th or more each") in one direction avoided; "after a large leap it is usually best to have the melody turn". Item 5: "a leap followed by stepwise motion is preferable to stepwise motion followed by a leap" (Ex.22: good, doubtful, good, poor); worse when faster and wider, worst "between the last fraction of one beat and the first note of the next"; in slower values "slightly better, though still weak, especially if the leap is over the bar line" (Ex.23a); "when the leap is from a strong beat to a weak beat ... more likely to be acceptable" (Ex.23b–c) |
| Kennan | pp.16–17 | Item 6: "There should be some corroboration of musical elements, melodic or rhythmic or both": repetition, sequence ("three may be considered a safe limit"), a characteristic rhythmic pattern; "There must not be too many different rhythmic patterns nor too widely divergent values in the melody itself" |
| Kennan | pp.17–18 | Item 7: "Abrupt halts in the rhythmic motion are to be avoided. Where there is a choice between motion on a strong beat and motion on a weak beat, the latter arrangement is generally preferable ... so that the length of the note and the strength of the beat will be mutually supportive": quarter, two eighths, quarter, two eighths "is normally more satisfactory than" two eighths, quarter, two eighths, quarter. "This principle must not be taken too literally" |
| Kennan | p.18 | Suggested assignments: (1) "Exercises in error detection" (Workbook p.1); (2) "Write five melodies ... about four to eight measures in length. These should demonstrate various types of melodic contour. Have some melodies in major, some in minor, and use different meter signatures and tempos"; (3) find step-progressions in Baroque or Classical music |
| Workbook | p.1 | "The single line; exercises in error detection": ten short melodies, "Tell, or write below each example, the error or weakness involved" (`rulebook-tonal-drills.md` §0) |

This gives three exercise types: write a melody (assignment 2), find the error in a melody (assignment 1), and, from pp.9–10, name the harmonies a melody implies (§6). All three need one checker for a single line, which this chapter defines.

---

## 1. The melody (ML.SHAPE)

A melody is one voice, in a key (major or minor) and a metre, written on a **pulse grid**, as in `rulebook-tonal-rhythm.md`. A pitch token strikes a note and `-` holds the note before it. The default grid has two pulses a beat in simple metre (eighths in 2/4, 3/4 and 4/4, quarters in 2/2) and three in compound metre (eighths in 6/8). An exercise may set a finer grid, for example four pulses a beat for sixteenths.

* A first bar shorter than the metre is an **anacrusis**. The last bar then completes it, or is full.
* There are no rests. Kennan's assignment asks for melodies, not phrases with pauses.
* The last struck note is the **final**, held to the end of the last bar.
* Positions in findings are **struck-note numbers** from 1, so a drill can point at a note.

The beat and its strength follow `rulebook-tonal-rhythm.md` R.METRE: 'S' is the downbeat, 's' is beat 3 of a four-beat bar, 'w' is any other beat, and 'o' is a pulse off the beat.

## 2. The frame (ML.FRAME)

**TML.OPEN.TONIC: the key is established at the start** (p.10 [S]). This is a warning when neither the first note nor the note sounding on the first downbeat belongs to the tonic triad. The first note counts because many tunes set the tonic in an anacrusis and move to 7 or 2 on the downbeat. That happens in 23 of the 165 chorale tunes in §7, and Kennan's "at or near the beginning" allows it. Fixture ML-TM1-OPEN.

**TML.OPEN.DEGREE: subjects begin on 1 or 5** (p.10 [S]). This is a suggestion, and it applies only when the exercise is a subject or motive (parameter `subject`). The leading tone or the supertonic is also accepted as an anacrusis. Kennan says this of "fugue subjects and invention motives", not of melodies in general, so a plain melody may begin on the third. Fixtures ML-TM2-SUBJECT (silent) and ML-TM1-SUBJECT-THIRD.

**TML.END.TONIC: the melody ends with tonic harmony** (p.10 [S]). This is a warning when the final is not 1, 3 or 5 of the key. Kennan speaks of "tonic harmony at the end", not of the tonic note, so a final 3 or 5 is not faulted (Q217). Fixture ML-TM1-END-TONIC.

**TML.END.STRONG: on a strong beat** (p.10 [S]). This is a warning when the final is struck anywhere other than an 'S' or 's' beat. Fixture ML-TM6-END-WEAK.

**TML.RANGE: within a 12th** (p.11 [S]). This is a warning beyond 19 semitones (`range_warn_semis`). The octave norm for fugue subjects waits for the subject exercises (P17). Fixture ML-RANGE.

**TML.CLIMAX.REPEATED: one high point** (p.7 [S]). This is a suggestion when the highest pitch is reached more than once. A note struck again at once counts as one arrival. Kennan makes it conditional ("in case a pitch climax is desired"), so the rule is a suggestion, as MEL.CLIMAX.REPEATED is in the two-voice profile. It is silent for a pivotal line (below), which does not aim at a climax. Kennan's "or the same low point" applies to his rarer downward types and is not checked (Q218). Fixture ML-TM4-CLIMAX.

**TML.CONTOUR: the contour type** (pp.5–7 [S]; the classification is [I]). This is an *info* finding that names the melody's broad type in Kennan's terms, so that the student can vary types across the five melodies the assignment asks for. The types are:

| Type | Test, on the struck notes | Kennan |
|---|---|---|
| pivotal, around X | X is struck at least 4 times and on at least a third of the notes, strictly between the lowest and the highest note | Ex.5 |
| rising | the lowest note is first and the highest note is last | Ex.4a |
| falling | the highest note is first and the last note is the lowest | Ex.4b |
| arch, high point in the first, middle or last third | the high point is inside the line, and the low point is at an end or comes after it | Ex.1a–c |
| dip, then a climb above the start | the low point is inside, the high point comes later, and the end is more than a whole step above the start | Ex.3 |
| dip and return | otherwise, with the low point inside | Ex.2 |

The type is reported, never judged. Kennan's assignment asks for variety across melodies, not for a particular type (Q219).

## 3. Intervals and the minor scale (ML.LINE)

These are the two-voice line rules, applied to the melody's struck notes:

* **A repeated note is allowed.** TN.MEL.REPEAT belongs to the species ratios (p.38) and does not apply to a free melody, where repeated notes are common (p.16, Ex.27).
* **TN.MEL.INTERVAL** uses Kennan's leap table (`rulebook-tonal.md` §3.5): augmented intervals and leaps beyond an octave are errors; sevenths, rising diminished fifths and sevenths, and diminished fourths and thirds are warnings. **Exception:** an augmented 2nd inside a diminished-seventh outline (p.13, Ex.18) is allowed. Both notes must belong to vii°7 in minor, and the note before or after must also belong to it and be reached by a leap. Fixtures ML-TM2-AUG2 (error) and ML-DIM7 (allowed).
* **An augmented 2nd counts as a leap of the line**, not a step [I]. It spans three semitones, and in the diminished-seventh outline it is one of the leaps. This matters to the step-then-leap rule (ML-TM2-AUG2 has both findings).
* **TN.KEY.CHROMATIC** (error): a note outside the key. In minor, the raised 6th and 7th are allowed. Melodies are diatonic for now, as the Workbook's early pages are. Fixture ML-TM1-CHROMATIC.
* **TN.MINOR.SIX_SEVEN** (warning): a raised 6th or 7th falling, or a lowered one rising (p.13 [S]). Two changes from the two-voice line, both from Kennan's own text. (1) Only **stepwise** motion is judged. His rule is about which form of the scale a scale passage takes, and a leap from the lowered 7th outlines a chord (III, VII) rather than a scale. (2) His Ex.17 exceptions are allowed: the raised 6th falling straight after the raised 7th (7♯–6♯–5, implying V), and the lowered 7th rising straight after the lowered 6th and on by step (6–7–8, implying iv). Fixture ML-TM2-SIX-SEVEN.

## 4. Active tones (ML.ACTIVE)

**TML.ACTIVE.LT: the leading tone rises to the tonic** (pp.11–12 [S]). This is a warning. It is satisfied, looking past repeated notes, in any of these cases:

1. the next note is the tonic, a step up;
2. a descending scale, approached by step from above and continuing by step down (8–7–6, Ex.14a);
3. a series: the line leaps on through other notes of the dominant seventh (5, 2, 4; in minor also the lowered 6th of vii°7), and the series' last note resolves by its own tendency (Ex.14b). That means 7 up to 8, 4 down a step, 2 a step to 1 or 3, the lowered 6th down a step, or 5 on to any tonic-chord note. So B3 D4 C4 passes (ML-TM1-LT-SERIES), and B3 D4 F4 G4 does not (ML-TM1-LT-SERIES-BAD);
4. the line ends on it or inside the series. TML.END.TONIC judges that instead.

Fixture ML-TM1-LT.

**TML.ACTIVE.TENDENCY: the 4th and 6th degrees fall** (pp.11–12 [S]). This is a suggestion when the natural 4th degree steps up to 5, or the natural 6th steps up to 7, and none of these applies:

* it was approached by step from below, an ascending scale such as 3–4–5 or 5–6–7 (Ex.14a);
* it is a lower neighbour, as in 5–4–5 or 7–6–7 [I];
* for the 6th only, the line goes on 6–7–8, so the series resolves from its last active tone (Ex.14b).

Leaps from 4 or 6 are never reported, because Kennan waives the tendency when they "leap to another active tone", and a leap elsewhere is a chord outline. In minor, a raised 6th rising is its normal tendency and is not reported. A raised 6th falling, or a lowered 7th rising, is TN.MINOR.SIX_SEVEN's. **The project owner decided the severity on 2026-12-12 (Q216):** a suggestion, because Kennan's "most often" is weaker than his leading-tone language, and a single line has no harmony to confirm it. Fixtures ML-TM1-TENDENCY and ML-TM1-LT-SERIES-BAD.

## 5. Leaps and rhythm (ML.LEAP, ML.RHYTHM)

**TN2.MEL.STEP_LEAP: a step, then a leap the same way** (p.15 item 5 [S]). The severity follows Kennan's Ex.22–23, using the length of the middle note (the one the leap starts from) and where the leap lands:

| Middle note | Leap lands | Severity | Kennan |
|---|---|---|---|
| shorter than a beat | on a beat | warning | "poor", Ex.22d; "between the last fraction of one beat and the first note of the next" |
| shorter than a beat | off the beat | suggestion | "doubtful", Ex.22b |
| a beat or longer | on the downbeat (over the bar line) | suggestion | "weak", Ex.23a |
| a beat or longer | on another beat, or off the beat | none | "better; usable", Ex.23b–c |

Fixtures ML-STEP-LEAP-FAST, -SLOW and -STRONG.

**TN2.MEL.LEAPS: consecutive leaps one way** (p.15 items 3–4 [S]). This is a warning in two cases. (1) Two leaps of a sixth or more go the same way (`large_leap_semis` 8; Ex.21a–c). (2) Three notes joined by leaps in one direction belong to no chord of the florid vocabulary; in minor the vocabulary also includes vii°7 (Ex.18). **Exception (Kennan's):** the last note moves on by step in the other direction, and the first two notes form a chord with that resolution ("heard as being nonharmonic and is then resolved"). Fixtures ML-LEAPS-NO-CHORD, ML-LEAPS-RESOLVED and ML-LEAPS-LARGE.

**TN2.MEL.LEAP_TURN** (suggestion): after a leap of a sixth or more, the line goes on the same way (Ex.21d–e, "usually best"). Fixture ML-LEAP-TURN.

**TML.RHYTHM.HALT: motion stops on the weak beat** (pp.17–18 [S]). This is a suggestion. A strong beat ('S' or 's') has two or more notes, and the next beat is weak ('w') and holds one note through the whole beat. This is Kennan's less satisfactory pattern: two eighths then a quarter, against quarter then two eighths. It is a suggestion because "this principle must not be taken too literally". Fixture ML-HALT (seven times in one melody).

**TML.RHYTHM.WEAK_LONG: a long note off the strong beat** (p.18 [S]: "the length of the note and the strength of the beat ... mutually supportive"). This is a suggestion. A note struck on a weak beat or off the beat sounds through the next strong beat, and is longer than the note before it. A long second beat in 3/4 does not reach a strong beat, so the sarabande rhythm is not reported. Fixture ML-WEAK-LONG.

**TML.RHYTHM.VALUES: too many values** (p.17 [S]; the thresholds are [I]). This is a suggestion, given once. Leaving out the final, it fires when the melody uses more than four different note lengths (`max_values`), or when its longest note is more than eight times its shortest (`max_value_ratio`). Fixture ML-VALUES.

**TML.CORROBORATION: something comes back** (p.16 item 6 [S]; the test is [I]). This is a suggestion, given once, when nothing returns: no figure of four notes recurs with the same intervals in scale steps, and no full bar's rhythm recurs. The figure may come back at another pitch, so a sequence counts. A plain scale run does not count as a figure. Detecting sequence and capping it at three statements is package P3 (`rulebook-tonal-sequence.md`: TSQ.LIMIT, and a sequence of a shorter figure counts as corroboration, §6). Fixture ML-NO-CORROBORATION.

## 6. Implied harmony (ML.HARMONY)

Kennan asks that non-harmonic tones in a single line be resolved (p.14 item 2), and his p.9 shows how ambiguous a line's harmony is. So the checker reads harmony as charitably as it can, like every Punctus tonal checker (`rulebook-tonal.md` T.READING):

* **One chord a beat**, from the florid vocabulary (`rulebook-tonal-florid.md` F.VOCAB). The same chord may continue across beats. A seventh chord needs its seventh.
* A note is **explained** when it is a chord tone of its beat's chord, or a non-harmonic tone of one of Kennan's kinds (pp.39–43): passing, neighbour, changing tones, appoggiatura or escape tone (`tn2_reference.nht_kind`). It is also explained as an anticipation (struck again as a chord tone on the next beat), or as a note held or struck again over the beat that resolves by step within it, down, or up for the leading tone (a suspension).
* The reading is chosen by a second-order Viterbi over beats. In order, it minimises: unexplained notes; the non-harmonic tones it needs (more for one on the beat or a beat long); the chord's own preference; and chord changes.

**TML.NHT.UNRESOLVED** (warning): a note that no reading explains. In practice this is a note leapt to and leapt from inside a beat whose other notes are a chord without it. Fixture ML-TM3-NHT.

**Pins.** As in the two-voice stages (T.PIN), a student may pin a chord name on a beat. The reading then keeps that chord, and the notes it fails to explain are reported. This is the basis of the "harmonic implications" exercise (§8): the student names a chord for each beat, and a pin is accepted if it adds no finding. Fixture ML-TM1-PIN.

The reading names chords without figures, because a single line has no bass. The fixtures record it (`analysis`) so that the app's port must match it, but it is one reading among several. In the app it is shown as "one way to hear it", never as the answer.

## 7. Calibration on chorale melodies

The checker was run on the soprano lines of the 165 chorales in Craig Sapp's 371-chorale encoding (Bach-corpus, grade A) that fit the grid (eighths, 3/4 or 4/4, no rests), on 2026-12-12. That is 7,805 notes, judged in the key of the whole chorale. These are hymn tunes, many older than Bach and modal in origin. They have fermata phrase ends and inner modulations. So they are a test of over-flagging, not a target: Kennan's assignment is a single phrase-length melody. The script is in the project files (`punctus/tools/melody/chorale_calib.py`).

| Finding | Tunes (of 165) | Of the 108 diatonic tunes | Reading |
|---|---|---|---|
| TML.RHYTHM.HALT (suggestion) | 59% | 53% | fermata phrase ends land on weak beats; a suggestion, as Kennan asks |
| TML.CLIMAX.REPEATED (suggestion) | 50% | 47% | eight-phrase tunes revisit their high note; Kennan's advice is for one line aiming at one climax |
| TN.KEY.CHROMATIC | 35% | 0% | modulations, judged against the home key |
| TN.MINOR.SIX_SEVEN (warning) | 25% | 28% | Dorian-flavoured minor tunes (D C♯ B in E minor). It was 41% before the rule was limited to stepwise motion and Kennan's Ex.17 exceptions (§3) |
| TN2.MEL.STEP_LEAP (suggestion; warning) | 18%; 1% | 17%; 1% | slow values over the bar line |
| TML.ACTIVE.LT (warning) | 16% | 14% | mostly ornamental turns around the leading tone (7–5–6–7, 8–7–6–7) |
| TML.ACTIVE.TENDENCY (suggestion) | 15% | 14% | it was 50% before the neighbour and 6–7–8 exceptions (§4) |
| TML.RHYTHM.VALUES | 17% | 19% | fermata half notes against eighths |
| TML.NHT.UNRESOLVED | 8% | 0% | only in modulating tunes, judged in the home key |
| TML.OPEN.TONIC | 4% | 2% | it was 18% before the first note counted (§2) |
| every other rule | 4% or less | | |

Three rules were changed by this run, each to a reading Kennan's text already supports: the opening (his "at or near"), the active-tone exceptions (his Ex.14), and the minor-scale rule (his Ex.17). No rule was loosened beyond what the text allows.

## 8. Exercises (for the app)

1. **Write a melody** (Kennan p.18 assignment 2). The exercise gives a key, a metre and a length of four to eight bars, and optionally an opening bar. The student writes on the grid, and the checker above judges the result. The contour type shows as info. A small tally across the student's melodies ("you have written two arches and a falling line") answers the assignment's call for variety without marking it [I]. The shown solution is one of the model melodies in that key and metre (TM1–TM8), or the student's own clean melody. There is no generator: a free melody has no single answer, and the models are examples (Q220).
2. **Find the error in a melody** (Workbook p.1). A model melody has one note changed, as in `rulebook-tonal-drills.md` DR.SPOT. The drill is kept only if the checker then finds exactly one error or warning. The student picks the note and names what is wrong, "error" or "weakness", then fixes it. Suggestions are not drilled.
3. **Name the harmonies** (pp.9–10). The student pins a chord on each beat of a model melody. A pin is accepted if it adds no finding (§6). Several answers are right, as in Kennan's Ex.9.

The lessons go before Course B's Unit 10 (tonal 1:1), since Kennan puts the line before two voices.

**In the app (2026-12-12).** Under the Tonal (Kennan) rules the picker's third task reads "Write a melody". It offers:

* **Write a melody**: eight exercises, one for each model (TM1–TM8): its key, metre, length and anacrusis, with the model as the answer Punctus keeps (`src/library/melodies.ts`). The melody is one voice on the pulse grid of divided activity (`src/model/melodyLoader.ts`), and the last bar holds the final alone, struck on its downbeat, so TML.END.STRONG can arise only when a note is tied into the final. The checker is `src/counterpoint/tonal/melody.ts`, a port of `tml_reference.py` tested against it on every fixture and on 300 near-misses (`melody.test.ts`). Findings point at struck notes. While the melody is being written, the notes before the first empty pulse are judged as a beginning: the whole-line rules (end, range, climax, contour, corroboration, values) wait, and so do the rules that look past the last two notes written (`melodyScore.ts`). The implied harmony shows under the staff, a numeral a beat.
* **A melody with one mistake**: 39 find-the-error melodies, each a model with one note changed that draws exactly one error or warning, at that note, and nothing else above an info finding (`melodies.test.ts`). The student picks the note, then fixes it.
* **Lessons 16.1 and 16.2** (Course B, Unit XVI, before Unit 10), with 20 examples from the fixtures above.

Not built yet: the tally of contour types across the student's melodies (Q219), a free choice of key, metre and length, the optional given opening bar, and exercise 3 (name the harmonies with pins).

## 9. Not modelled

* **Step-progressions** (pp.7–9) and the **relative importance of notes** (p.8). Kennan himself says these involve "the element of subjective judgment". They belong to a guided listening page (package P9).
* **The compound line** (p.10). The harmony layer assumes one line. A compound line would need the voices it implies.
* **Sequence detection and the three-statement limit** (p.16): package P3, researched in `rulebook-tonal-sequence.md`.
* **Chromatic melodies.** These wait for package P8. Until then a chromatic note is TN.KEY.CHROMATIC.
* **Tempo.** Kennan's assignment asks for different tempos, and the step-leap rule is worse "the faster the movement". The checker reads note lengths against the beat, not speed in seconds.

## 10. Parameters

| Parameter | Default | Source |
|---|---|---|
| `range_warn_semis` | 19 (a 12th) | p.11 |
| `large_leap_semis` | 8 (a minor 6th) | p.15 "say of a 6th or more" |
| `tendency46` | suggestion (off, suggestion, warning) | Q216, decided by the project owner 2026-12-12 |
| `subject` | false | p.10 |
| `max_values` | 4 | [I], p.17 |
| `max_value_ratio` | 8 | [I], p.17 |

## 11. Fixtures

`fixtures/tonal-melody.json` is checked by `python3 -I tools/tml_reference.py fixtures/tonal-melody.json`, which is part of `npm run oracle` and CI. The builder is in the project files (`punctus/tools/melody/build_fixtures.py`). Every expectation was read and agreed before it was written. The eight models:

| Id | Key, metre | Bars | Contour |
|---|---|---|---|
| ML-TM1-MODEL | C major, 4/4 | 6 | arch, high point in the middle third |
| ML-TM2-MODEL | A minor, 3/4 | 7 | dip, then a climb above the start |
| ML-TM3-MODEL | G major, 6/8 | 5 | falling |
| ML-TM4-MODEL | F major, 2/4 | 6 | rising |
| ML-TM5-MODEL | D minor, 4/4 | 5 | dip and return |
| ML-TM6-MODEL | D major, 4/4, anacrusis | 5 | arch, high point in the last third |
| ML-TM7-MODEL | E minor, 2/2 | 6 | arch, high point in the last third |
| ML-TM8-MODEL | B♭ major, 3/4, anacrusis | 8 | arch, high point in the first third |

The open questions are Q216–Q221 in `open-questions.md`.
