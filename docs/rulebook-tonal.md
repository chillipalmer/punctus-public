# Counterpoint rulebook: tonal note-against-note (Kennan)

Status: draft 1 (2026-12-10). Part 1 (research) and part 2 (the app: §8) are written. Executable twin: `tools/tn_reference.py`. Shared contract: `fixtures/tonal-first.json`. Profile: `kennan-tonal-1to1`. The first-species chapter (`counterpoint-rulebook.md`) still applies wherever this chapter says so in §3.6; its fixtures pass unchanged, because `fs_reference.py` was not touched.

Citation and claim-type tags (S, S-ed, S-ex, E, I, P, U): see `source-review.md` §1. "Kennan" is Kent Kennan, *Counterpoint: Based on Eighteenth-Century Practice*, 4th ed. (Prentice Hall, 1998); "Workbook" is his *Counterpoint Workbook*; "Gauldin 18c" is Robert Gauldin, *A Practical Approach to Eighteenth-Century Counterpoint*. Both books are under copyright: their examples are private test fixtures only (§6), never shipped, shown or played.

The tonal stage is planned as four parts:

1. This chapter: key frames, the harmony layer, Kennan's 1:1 rules, the reference checker and the fixtures.
2. Key frames and the harmony layer in the app; Kennan 1:1 exercises; Course B lessons.
3. Kennan's 2:1, 3:1 and 4:1 (his "second" and "third species", p.35): `rulebook-tonal-florid.md`.
4. Kennan's fourth species (syncopation, pp.65–75) and "rhythmic activity divided between the voices" (p.77). Kennan assigns no fifth-species exercises (p.75 [S]).

Sources read for this chapter:

| Source | Pages | What it gives |
|---|---|---|
| Kennan | pp.1–4, 5–18 | Strict versus free counterpoint (p.3); the single line: contour and climax (pp.5–7), active scale steps and their tendencies (pp.13–14), the harmonic and melodic minor (p.14), the augmented second and the diminished seventh (pp.14–15), consecutive leaps as one harmony (p.15), two large leaps (p.15), step then leap (p.15), range within a 12th (p.11) |
| Kennan | pp.19–34 | The five requisites (p.19); parallels, d5→P5, similar motion to perfects and the cadential octave (pp.20–21); implied harmony: which chord member may be left out (p.23), doubling (p.24), progressions to avoid (p.25), the four uses of the 6/4 (pp.25–27), harmonic rhythm and harmony held from weak to strong beats (pp.27–28), cadence formulas (p.28); the interval chart (p.31); the fourth as a dissonance (p.32) |
| Kennan | pp.35–38 | The 1:1 exercise (Ex.2, with intervals and implied harmonies), only essential intervals, which intervals and where (p.37), faults (Ex.3–5), the three directions: no repeated notes, voices within two octaves and not crossing, the lower voice is a bass (p.38) |
| Kennan | pp.38–49, 60–78 | Read for parts 3 and 4 (non-harmonic tones, 2:1, 3:1, 4:1, syncopation). Not used here. |
| Workbook | pp.1–8 | Contents; error detection; 1:1 in major and minor, diatonic: short metred cantus firmi (2/2, C, 3/4, 4/2), one note per beat, given in either voice, sometimes with an anacrusis. "Raised sixth and seventh scale steps in minor do not count as chromatic alterations" (p.6). |
| Gauldin 18c | pp.40–56 | Six faults of the added line (p.42); consonant intervals only for now (p.43); openings (p.43); cadence formulas (p.44); octave and fifth in the phrase (p.44); up to four thirds or sixths in a row (p.45); parallel perfects "strictly forbidden, even by contrary motion", similar motion relaxed at cadences (pp.46–47); harmonic implication and the case for caution with Roman numerals (pp.47–48); chordal dissonance (pp.53–54) |

Full OCR of both books is kept in the project folder (private notes), not in the repository.

---

## 1. Key frames

### T.KEY: the key
A tonal exercise has a key: a tonic (letter and alteration) and a mode, major or minor. Every pitch has a **scale degree** (1–7, counted by letter from the tonic) and a **difference** in semitones from the natural scale of the key (major, or natural minor).

### T.KEY.MINOR: minor
"The harmonic minor scale is normally the basis for implied vertical harmonies", so that the dominant is major; "the melodic minor scale is most often used for melodies" (Kennan p.14 [S]). So in minor the sixth and seventh degrees may each be raised; neither counts as chromatic (Workbook p.6 [S]). The **leading tone** is the seventh degree in major and the raised seventh in minor.

### T.METRE: strong and weak beats
Kennan's cantus firmi are metred, with one note per beat (Workbook pp.3–8 [S-ex]). The first beat of a bar is strong; in quadruple metre the third beat is strong too (Kennan p.27, Ex.3d p.37 [S]). An incomplete first bar is an anacrusis: its beats are counted back from the next bar line. A whole-note cantus is the special case of one beat per bar, every beat strong.

---

## 2. The harmony layer

Kennan judges a two-voice exercise by "the harmonic background implied" (p.22 [S]): "the lines must imply a good harmonic succession" (p.19 [S]). His worked example writes a Roman numeral under every beat (Ex.2 p.36 [S-ex]). Gauldin warns that numerals can mislead, since the implied chords are not of equal weight (pp.47–48 [S]); the profile follows Kennan, and the analysis is shown, never hidden, so the student can see why a finding was raised.

### T.READING: the chords a vertical can imply
* The lower voice is the bass (p.38 [S]): the chord member in the lower voice gives the position (root, 6, 6/4; for V7 7, 6/5, 4/3, 4/2).
* The vocabulary is the diatonic triads of the key and V7 (p.31 [S]: the tritone is "usable principally as essential intervals implying V7"). In minor, from the harmonic scale: i, ii°, III, iv, V, VI, vii°; plus ii and IV with the raised sixth, from the melodic minor (p.14, Ex.17b [S-ex]), as rare readings.
* Both notes must belong to the chord. A dissonant vertical other than the V7 tritone has no reading (§3.1).
* A fourth above the bass is never read as a chord (p.32 [S]); without its seventh, a V7 reading is the triad's.
* Which member may be missing (p.23 [S]): the **fifth** freely; the **third** rarely (the bare fifth or octave); the **root** only when the same chord has just been heard, except that Kennan's own Ex.2 reads B♭ over G as V6 without its root [S-ex], so the reading is allowed but disfavoured. A 6/4 or a V7 form may lack its root.

### T.PIN: the student's own reading (the project owner's decision, 2026-12-10)
Punctus infers the reading. The student may **pin** a numeral on any beat ("V6", or "V" for any position). A pinned beat keeps only the readings that match. If none matches, TN.HARM.PIN reports it and the beat is read freely.

### T.BEST: the best reading [P]
Many verticals have more than one reading (a sixth is a 6/3 or a 6/4; a third is a root position or a 6/3 without its root). Punctus chooses the reading of the whole exercise that has, in order:
1. the fewest errors, then warnings, then suggestions among the harmony rules of §3.3–3.4;
2. then the most likely chords: root position before 6/3 before 6/4; I, IV, V, ii before vi, before iii and vii°; the root present unless the same chord has just sounded; the melodic-minor chords last.

So the reading shown is the most charitable one. A student who meant another reading pins it, and the rules then judge that reading. Kennan's Ex.3 shows the difference: read freely, the E♭–C on beat 5 is a iii6, which is only allowed as a passing chord; pinned as Kennan reads it (I6/4), the findings are his: the leading tone does not rise and the 6/4 bass is reached by leap (fixtures P-KEN-EX3 and P-KEN-EX3-PINNED, private).

The search is a dynamic programme over pairs of adjacent readings, because the 6/4 and mediant rules look one beat either side. It is deterministic: ties go to the earlier chord in the vocabulary.

---

## 3. Rules

Rule IDs new to the tonal profile start `TN.`. Rules shared with the strict profile keep their IDs (§3.6). Severities are those of `kennan-tonal-1to1`.

### 3.1 Verticals

**TN.VERT.DISSONANT: only essential intervals in 1:1.** "Only essential intervals are to be used in 1:1 exercises" (p.37 [S]): thirds, sixths, octaves and unisons, and fifths; and the augmented fourth or diminished fifth between the leading tone and the fourth degree, as part of V7 (p.31 [S]). Seconds, sevenths, the fourth (p.32 [S]; Ex.3d) and every other augmented or diminished interval (the augmented second and diminished seventh in minor, p.30 [S]) are errors. Replaces CP1.VERT.DISSONANCE.

**TN.VERT.FIFTH: a fifth "preferably surrounded by 3rds or 6ths"** (p.37 [S]; Ex.3a–b, "a questionable choice"). Suggestion when the vertical before or after is not a third or sixth.

**TN.VERT.OCTAVE: where an octave belongs.** "Chiefly on the tonic note at beginnings and endings; it may also occur on the dominant note or, rarely, on another note … for example, between a 10th and a 6th, with the voices moving stepwise in contrary motion. In such cases it is generally in a weak rhythmic position" (p.37 [S]; also p.31). Detection: an interior octave or unison on a degree other than 1 or 5, unless on a weak beat with both voices moving by step in contrary motion into and out of it. Warning (Q75).

**TN.VERT.DOUBLED_LT: never double the leading tone** (p.24 Ex.9b, p.37, Ex.3e [S]: "if the tendencies of both active tones are fulfilled directly, parallel octaves will result"). Error.

**TN.VERT.DOUBLED_THIRD: the "slight weakness" of a doubled third in a prominent position** (p.24 [S]), acceptable "if both voices move stepwise and in contrary motion … especially if the doubled note is not on a strong beat" (Ex.10). Suggestion; harmony-dependent.

**TN.CROSSING: the voices do not cross** "for the time being" (p.38 [S]). Error; replaces CP1.CROSSING.EXTENDED.

### 3.2 Motion

**TN.PERFECT.DIM_TO_PERFECT: no diminished fifth to perfect fifth** (p.21 Ex.3c [S]): the d5 is not resolved. A perfect fifth to a diminished fifth is "possible if the proper resolution follows" (Ex.3d), which TN.SEVENTH.RESOLUTION and TN.LT.RESOLUTION check. Error.

Shared rules with Kennan's settings (§3.6): parallel unisons, fifths and octaves are errors (pp.20–21 [S]); similar motion into a perfect interval is an error (p.21), **except** an octave reached with the upper voice moving by step and the lower voice leaping, "good … seen frequently in cadences" (Ex.4d [S]; Gauldin 18c p.46: relaxed at cadences). Kennan allows it anywhere; Gauldin at cadences (Q76). Consecutive perfects by contrary motion: error, from Gauldin 18c pp.46–47 ("strictly forbidden, even by contrary motion"); Kennan is silent (Q2, decided 2026-12-03).

### 3.3 Harmony

**TN.HARM.SIX_FOUR: the four uses of the 6/4** (pp.25–27 [S]). A second-inversion triad must be
* **cadential**: I6/4 on a strong beat, followed by V in root position ("a double appoggiatura to the V", p.26);
* **passing**: the bass moves by step into and out of it in one direction;
* **chord repetition**: the same harmony just before or just after it;
* **embellishing**: over a stationary bass (rare in two voices, p.26).

Otherwise error. Fixture: Ex.3c pinned.

**TN.HARM.SIX_FOUR_LEAP: "not to jump to or from the bass of a 6/4 chord except in a cadence (ii I6/4) or in chord repetition"** (p.26 [S]). Error. Kennan names only ii; his cadence formula has IV V I without a 6/4, so IV–I6/4 is not admitted (Q74). A leap of an octave counts as the same bass note (Q78).

**TN.HARM.SIX_FOUR_DEGREE: no ii6/4, iii6/4 or vi6/4** ("of little practical use in this style", p.27 [S]). Error.

**TN.HARM.MEDIANT_SIX: iii6 and vi6 only as passing chords over a stepwise bass** (p.25 Ex.11c [S]). Error. Applies to VI6 and III6 in minor too [I].

**TN.HARM.RETROGRESSION: progressions to avoid** (p.25 Ex.11a–b [S]): V–IV and ii–I, both chords in root position ("Progressions that would be avoided in four-part harmony must be avoided here as well"). V–IV6 is "entirely usable". Error. Kennan gives examples, not a table; no general progression table is adopted (§4).

**TN.HARM.HELD: harmony held from a weak beat into a strong beat** (pp.27–28 Ex.15 [S]; Ex.3d). With the same bass note: "static and poor", warning. With the bass changed: "slightly static, though much less objectionable", suggestion. Across the last bar line it is the cadence, and nothing is reported.

**TN.LT.RESOLUTION: the leading tone of a dominant harmony rises to the tonic** (p.37 Ex.3c [S]: "It should go up to A-flat, not down to E-flat"; p.13 [S]; Gauldin 18c p.42 item 5). Detection: in V, V7 or vii°, followed by I or VI (deceptive), a leading tone in either voice that does not move up by step to the tonic. Exception: a descending scale 1–7–6 (p.14, Ex.14a [S-ex]: approached so, active tones "may convincingly move in the opposite direction"). Error.

**TN.SEVENTH.RESOLUTION: the seventh of V7 falls by step** (p.21 Ex.3d; p.31 [S]). Error.

**TN.HARM.PIN** (§2, T.PIN). Error.

**TN.HARM.NO_CHORD: a beat that implies no chord of the key** (Q79, decided by the project owner 2026-12-10). A consonant vertical whose two notes are in the key but belong to no chord of the vocabulary, such as G♮ over B in A minor (a minor v: Kennan takes harmony from the harmonic minor, p.14). Warning. A chromatic note is reported by TN.KEY.CHROMATIC instead. The beat reads `?`, and a `?` beat in the opening or cadence positions fails TN.OPEN.TONIC, TN.CAD.FINAL, TN.CAD.DOMINANT or TN.CAD.APPROACH, as any other wrong chord there would.

### 3.4 Opening and cadence

**TN.OPEN.TONIC: the exercise opens on tonic harmony.** "The tonality is invariably established at or near the beginning" (p.13 [S]); "if the cantus melody begins on a strong beat, the harmonic implication is almost always the tonic"; after an upbeat the first chord may be V (Gauldin 18c p.43 [S]). Detection: the first reading is not I or I6 (or V, V6 on an upbeat). Warning.

**TN.CAD.FINAL, TN.CAD.DOMINANT, TN.CAD.APPROACH: the authentic cadence** (p.28 [S]): "authentic cadences must imply one of the following":

    I(6) IV V I        I(6) ii(6) (I6/4) V I        I(6) (I6/4) V I
    (vi)               (vi)

"Observe that in authentic cadences the dominant chord is always employed in root position." So: the last reading is I in root position (TN.CAD.FINAL); the one before is V or V7 in root position (TN.CAD.DOMINANT); the one before that is I, I6, vi, IV, ii or ii6, or a cadential I6/4, itself preceded by I, I6, ii or ii6 (TN.CAD.APPROACH). All errors. The final vertical may be an octave, unison or third (Q77).

This is the sharpest difference from the strict profile: the strict clausula (a sixth, or a third, moving out to the octave) implies vii°6–I or V6–I, which Kennan's formula excludes. A cantus that ends 2–1 in the lower voice therefore has no Kennan cadence at all, and is offered only with the counterpoint below it (§5).

### 3.5 The counterpoint as a line

**TN.MEL.REPEAT: no repeated notes.** "The same pitch should not be used twice in succession. This would, in effect, give the note double value and would alter the intended rhythmic ratio" (p.38 [S]). Error. Replaces MEL.REPEAT.TRIPLE and MEL.REPEAT.COUNT.

**TN.MEL.INTERVAL: Kennan's leaps** (pp.14–15 [S]; Gauldin 18c p.42 item 4 [S]). Replaces the strict leap list (MEL.INTERVAL.FORBIDDEN):

| Interval | Severity | Source |
|---|---|---|
| seconds, thirds, fourths, fifths, sixths (major and minor, up and down), octave | allowed | Kennan p.15 (large leaps allowed, then turn) |
| diminished fifth, diminished seventh, down | allowed | p.15 (d7 "entirely usable"); Gauldin p.42 ("possible, though rare") |
| the same, up | warning | Gauldin p.42 |
| sevenths | warning | Gauldin p.42; Kennan's leap of a seventh is justified by sequence (Ex.26) |
| diminished fourth or third | warning | [I] |
| augmented intervals, anything beyond an octave | error | p.14 (augmented 2nd "awkward and unvocal"); Gauldin p.42 |

**TN.MINOR.SIX_SEVEN: raised sixth and seventh rise, lowered ones fall** ("the normal tendency of the raised sixth and seventh degrees is upward, that of the lowered sixth and seventh downward", p.14 [S]). Warning, since harmony sometimes reverses it (Ex.17).

**TN.KEY.CHROMATIC: diatonic exercises.** A counterpoint note outside the key (minor: raised 6 and 7 allowed) is an error in the diatonic exercises (Workbook pp.3–8 headings). In chromatic exercises (Kennan ch.5) the rule is off and every chromatic note must be explained instead: `rulebook-tonal-chromatic.md`.

### 3.6 Shared rules, as the tonal profile sets them

Run from the first-species checker with Kennan's values:

| Rule | Setting | Source |
|---|---|---|
| CP1.PERFECT.SIMILAR (parallel and similar perfects) | error, with the Ex.4d octave exception | pp.20–21 |
| CP1.PERFECT.CONSECUTIVE_CONTRARY | error | Gauldin 18c pp.46–47 (Q2) |
| CP1.IMPERFECT.RUN | warning after 4 in a row (`max_parallel_imperfect_run` 4) | p.37 "three or four times"; Gauldin p.45 "up to four-note successions" |
| CP1.VERT.UNISON_INTERIOR | warning | Q7, provisional |
| CP1.SPACING.WIDE | warning beyond two octaves | p.38 |
| CP1.LEAP.SIMULTANEOUS | warning | Gauldin 18c p.45 |
| CP1.MOTION.SIMILAR_SHARE, CP1.PROPORTION.PERFECT | suggestion, warning | pp.20, 31 |
| MEL.LEAP.RECOVERY | warning after a sixth or more (`leap_recovery_min_semis` 8) | p.15 "after a large leap"; "say of a 6th or more" |
| MEL.LEAP.CONSECUTIVE_SAME_DIR, MEL.OUTLINE.*, MEL.LEAP.OUTLINE_NO_TURN, MEL.LEAP.RUN | unchanged | pp.14–15 |
| MEL.RANGE.AMBITUS, MEL.CLIMAX.REPEATED, MEL.STEPWISE.SHARE | unchanged, except that a counterpoint below the cantus is an error only above 21 semitones (`lower_ambitus_error_semis`, Q153; Kennan Ex.15a p.59) | pp.7, 11, 20 |

Switched off, because they belong to the modal frame or to Fux and Kennan does not state them: the mode and cadence rules (CP1.MODE.*, CP1.OPEN.INTERVAL, CP1.CLOSE.INTERVAL, CP1.CAD.*, MEL.LEADING_TONE.SKIP_UP, MEL.CLIMAX.LEADING_TONE), CP1.VERT.DISSONANCE (replaced), CP1.PERFECT.LEAP_INTO_OCTAVE, CP1.UNISON.LEFT_BY_SKIP, CP1.BATTUTA (Kennan allows it, p.37), the cross-relation rules (chromaticism, part 2 onwards), CP1.SPACING.SUSTAINED and .TWELFTH, CP1.OVERLAP, CP1.CROSSING.EXTENDED (replaced), CP1.CLIMAX.COINCIDENT, MEL.FLAT.MIXED, the strict repetition and leap rules (replaced).

---

## 4. Rules considered and not adopted

* **A general progression table** (I to anything, ii to V, and so on). Kennan does not give one: he names V–IV and ii–I in root position as weak, and leaves the rest to "four-part harmony" (p.25). A table from a harmony textbook would be a second source. Only Kennan's named cases are rules. [P]
* **The tendencies of the fourth and sixth degrees** (4→3, 6→5; p.13). In 1:1 every note is a chord tone, and Kennan's own faults list names only the leading tone. Left for the quality analysis or a later species.
* **A line that "keeps returning" to one note** (Ex.5, "uninteresting and lacks any strong sense of direction"). A question of quality, not a rule; the musical-shape panel covers it.
* **Gauldin's caution about Roman numerals** (pp.47–48). The profile follows Kennan, who writes them; Gauldin's figured-bass view is shown by the figures in each label.

---

## 5. Exercises

Kennan's exercises are short metred cantus firmi in major and minor, in either voice, 2–4 bars plus a final note (Workbook pp.3–8). Punctus will offer:
* original cantus in that form, in several keys and metres (part 2);
* the whole-note tonal cantus already in the library (Cherubini, Prout, Dubois, Lehmann, Schenker, Kitson), one beat per bar, in the positions where a Kennan cadence exists. Their historical settings follow the strict clausula, so they are **not** Kennan models (calibration below).

### 5.1 Calibration on the historical tonal settings

All 40 tonal first-species settings in `fixtures/first-species.json` were run through `tn_reference.py` as whole-note exercises (2026-12-10). Settings with each finding:

| Finding | Settings | Why |
|---|---|---|
| TN.CAD.DOMINANT | 39 | The strict clausula: the penultimate vertical is a sixth or third (vii°6, V6) or a 6/4, never a root-position V. The one exception is Prout §152, whose counterpoint is in the bass and ends 5–1. |
| TN.VERT.OCTAVE | 13 | Interior octaves on degrees other than 1 and 5, as the strict style allows |
| TN.OPEN.TONIC | 9 | Prout's minor settings open on V over a cantus that starts on the dominant |
| TN.MEL.REPEAT | 8 | Cherubini, Dubois and Schenker repeat notes |
| TN.CAD.APPROACH, TN.HARM.MEDIANT_SIX | 7, 6 | Mediant sixths before the clausula |

No setting raised a harmony error that is not explained by the strict style, which is what "each profile follows its own source" predicts.

---

## 6. Fixtures

`fixtures/tonal-first.json` (original, public): cantus K1–K5 with clean solutions and their expected readings, and one fault per rule. Format: `key` ("A minor"), `metre` ("3/4"), `cf` and `cpt` with bars separated by `|`, `cfPosition`, optional `harmony` (pins, `_` for none), `expect` with `beat` (1-based note index), optional `analysis` (the expected reading, checked exactly).

Private (project folder only, `private-fixtures/kennan-first-species.json`): Kennan's Ex.2 (no finding at all; the reading is his, I V6/4 I6 V6 I IV6 ii6 V I) and Ex.3 read freely and with his reading pinned (then the findings are his faults a–f).

---

## 7. Open questions

Q72–Q79 in `open-questions.md`. Q72 (which reading is shown), Q73 (which exercises) and Q76 (the cadential octave) were decided by the project owner on 2026-12-10: the defaults stand. Q79 (a beat that implies no chord) was decided the same day: a warning.

---

## 8. In the app (part 2)

* **Engine.** `src/counterpoint/tonal/` (key.ts, harmony.ts, rules.ts, score.ts) is the TypeScript twin of `tn_reference.py`. `tonal.test.ts` runs the 27 fixtures and 1,000 generated exercises (600 random, 400 near misses) against the reference and requires the same findings and the same reading. `analysis.ts` sends a score with a key frame and species 1 to it; a modal exercise under the Kennan profile is reported as unsupported. Harmony findings wait until every beat is filled; until then each filled run is read as a fragment so the numerals still show.
* **Scores.** `Metre.written` is the time signature to engrave; `pickup` the length of an anacrusis. Findings in a tonal exercise count beats, not bars. `model/tonalLoader.ts` turns the fixture format into a score; pins are `label` annotations with source `user` on the cantus, set by the `pin` operation (undoable, allowed on locked notes).
* **Exercises.** `src/library/kennan.ts`: K1–K10, original metred cantus in C, G, D, F, B♭ and E major and A and G minor, in 4/4, 3/4, 2/2 and 4/2, two with an anacrusis, each offered on the side where the solver finds a Kennan solution; and 27 whole-note tonal cantus from the library on the sides where one exists (§5). Under the Kennan profile the picker offers only these; stage I (1:1) is enabled and the later stages are shown greyed.
* **Workspace.** The implied harmony is written under the staves, one numeral per beat (`?` for a beat no chord explains); a Harmony chip hides it. Tapping a numeral lists the chords that hold both notes, likeliest first, with notes such as "six-four" or "root left out"; choosing one pins it, and the rules judge that reading (TN.HARM.PIN when it does not fit). Feedback, hints, the status line and the selection card speak of beats. The solver prunes with the least harmony cost of a prefix (`harmonyPrefixCost`), so solutions and hints come in about a second on most cantus.
* **Lessons.** Course B, Unit X "Note against note in a key" (`src/learn/unit10.ts`): 10.1 Two voices, one harmony; 10.2 Choosing the chords; 10.3 Opening and closing in a key. The 16 examples are original (K1–K5 and the fixtures); `learn.test.ts` checks each one's findings and the numerals shown.
* **Q79** (decided 2026-12-10): a beat that implies no chord of the key gets TN.HARM.NO_CHORD (a warning), and cannot stand in the opening or cadence. Before this, a `?` beat raised no harmony finding at all, which let the solver close a minor cantus ending 2–1 with G♮ over B; the minor whole-note cantus are now offered with the counterpoint below only, and lehmann-minor-2 not at all (27 cantus).
