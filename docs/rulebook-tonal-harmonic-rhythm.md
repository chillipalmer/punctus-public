# Rulebook: harmonic rhythm and cadences (Kennan)

Status: draft 2 (2026-12-13), in the app. Package P4 of the coverage plan (`coverage/plan.md`, milestone M2a). Executable twins: `tools/tn_reference.py` (1:1) and `tools/tn2_reference.py` (2:1, 3:1, 4:1), with the option `p4`. The app reads this chapter in the 1:1 and florid stages under the Kennan profile (and Bach practice, which is based on it), and the fixture runners turn `p4` on unless a fixture sets `"p4": false`; the older fixture files gained the findings listed in §4. The other tonal checkers (divided activity, freer rhythm, mixed florid, three voices, modulation) do not read it yet. Shared contracts: `fixtures/tonal-harmonic-rhythm.json` (1:1) and `fixtures/tonal-harmonic-rhythm-florid.json` (florid). Profile: `kennan-tonal-1to1`.

Citation tags as in `source-review.md` §1. "Kennan" is *Counterpoint*, 4th ed. (1998), and "Workbook" is his *Counterpoint Workbook*. Both are under copyright, so their examples are never shipped. Every exercise and fixture here is original.

## 0. What Kennan teaches

| Source | Pages | What it gives |
|---|---|---|
| Kennan | p.10 | Harmonic rhythm is "the pattern of harmonic change", apparent even in a single line. Tonic harmony at the end of a phrase "normally falls on a strong beat" (already TML.END.STRONG, `rulebook-tonal-melody.md`) |
| Kennan | p.23 | Ex.6: chromatic passing sounds; "the basic harmonic rhythm moves in half-note values" |
| Kennan | p.27 | Metric rhythm (the beat) and harmonic rhythm are distinct. Ex.14, "the most frequent patterns" in basic exercises: in four, four quarters, two halves, half and two quarters, two quarters and half; in three, three quarters, half and quarter, dotted half |
| Kennan | pp.27–28 | Ex.15: a harmony "retained from a weak beat to a strong beat" is static, poor with the bass held, "slightly static, though much less objectionable" with the bass changed (TN.HARM.HELD, in the app since the tonal stage) |
| Kennan | p.28 | "In triple meter the harmonic rhythm [quarter, half] is generally avoided because of the unnatural agogic accent it tends to give the second beat. However, this is by no means an invariable rule ... this one can be made to sound quite acceptable by being corroborated through repetition" |
| Kennan | p.28 | The authentic cadence formulas, V always in root position (TN.CAD.*, in the app). "The cadential 6/4 ... when present, it occurs on a strong beat (in the case of triple meter, on either the first or second beat)" |
| Kennan | pp.28–29 | Ex.16 (final cadences from the Two-Part Inventions): No.4 has "a deceptive resolution of V (to VI)" before the perfect authentic cadence. Ex.17: "When cadences occur in the course of a contrapuntal work, the rhythmic motion does not stop on the tonic chord ... at least one of the voices keeps the rhythm going" |
| Kennan | p.32 | Ex.20: the horn fifth, "a particular note-pattern which arose as a result of instrumental practice and became hallowed by traditional usage" |
| Kennan | pp.32–33 | Ex.21–22: the perfect fourth is a dissonance in this style, but "in other species ... it occasionally occurs essentially on a weak beat in a fast tempo or with a short time value ... because the implied harmony ... is felt to be in root position from the time the root is first heard in the bass" |
| Kennan | p.42 | The pedal point: "a sustained or repeated note, usually on the tonic or dominant pitch, which lasts through two or more harmonies"; it begins and ends as a chord tone |
| Kennan | p.45 | Ex.12: "when the harmonic rhythm encompasses two beats (whatever the meter signature), the style we are using accommodates an unessential interval on one of these beats with the essential interval on the other. In such cases the quarter note obviously assumes the role that the eighth note has in a quarter-note harmonic rhythm" ("a further possibility, though one seen less frequently") |
| Kennan | p.64 | 4:1: "all four notes of a group generally center around a single harmony; that is, the harmonic rhythm in 4:1 normally involves no more than one chord to a beat. Occasionally the harmony may change once within the beat if necessary, but attempts to imply more than two harmonies to a beat are generally unmusical and awkward" |
| Workbook | pp.38–75 | The analysis assignments ask the student to mark "cadences, including the key of each" (chapters 10 and 15–17). Labelling exercises belong to P11 (analysis) |

Until now Punctus read one chord a beat in every tonal stage, judged only the final cadence, and did not know the triple-metre pattern, the horn fifth, or the cadential 6/4 on beat 2 of a triple bar. This chapter adds them.

## 1. Harmonic units (HR.UNITS)

The 1:1 harmony rules (`rulebook-tonal.md` §3.3–3.4) judged one reading a beat. They now judge **harmonic units**: the stretch of one chord. Usually a unit is a beat. Two beats can share a unit (§2), and a 4:1 beat can hold two units (§3). Each unit has the principal vertical of the beat that carries its essential interval, the metric strength of the beat where it starts (the second half of a split beat is weak), and its position in the bar.

Unchanged: the readings are found as before (best reading, pins, `rulebook-tonal.md` T.READING and T.PIN) and shown one numeral a beat.

## 2. One chord over two beats (HR.TWO_BEATS; Q80, decided)

**Reading.** Kennan's Ex.12 holds V across two beats of a 4/4 bar: on the first, the slower voice has a non-harmonic C against two notes of the faster one, so neither vertical of that beat is essential; the essential interval comes on the second beat. Punctus reads a beat this way (a **held beat**) when:

1. no chord gives the beat an essential interval of its own, so one chord a beat cannot read it (otherwise the beat has a normal reading, and a held reading is never tried);
2. the two beats begin on a strong beat (S or s), so the harmony is not carried from weak to strong (TN.HARM.HELD);
3. the other beat of the pair has a normal reading of the same diatonic chord;
4. at least one counterpoint note of the held beat belongs to the chord (Ex.12: G under the C), and every non-harmonic tone of it is one of Kennan's kinds, as in any beat;
5. as the first beat, the cantus note belongs to the chord or is an appoggiatura that resolves by step to the next cantus note, a member of it (Ex.12); as the second beat, the cantus note belongs to the chord;
6. as the second beat, with the counterpoint below on the chord's fifth, the first beat is in root position: Kennan's essential fourth (Ex.22), "felt to be in root position from the time the root is first heard in the bass".

A held beat shows its chord in brackets, `(V)`. No finding is given: Kennan allows it. A held beat whose partner fails these tests is TN2.BEAT.ESSENTIAL, as before. The held reading costs more than any normal reading (HELD_PREF), so it is chosen only when it removes a finding.

The project owner decided on 2026-12-12 that the checker finds these readings itself, without a pin (Q240). Fixtures HR2-HELD-01 (Ex.12's shape on an original cantus), HR2-HELD-01-OFF (the same without p4: TN2.BEAT.ESSENTIAL), HR2-HELD-02 (a beat with no note of any chord holding the cantus note stays TN2.BEAT.ESSENTIAL).

Not yet: a held beat in the chromatic chords (P8), and in the stages built on other checkers (fourth species, divided activity, freer rhythm, three voices), which keep one chord a beat.

## 3. Two chords in a 4:1 beat (HR.SPLIT; Q81, decided)

**Reading.** In 4:1 only, a beat may be read as two chords, notes 1–2 under the first and notes 3–4 under the second, when:

1. the cantus note belongs to both chords, and each half has its own principal note (a consonant chord tone);
2. the split explains more of the beat's notes as chord tones than any one chord does, and leaves at most one non-harmonic tone ("if necessary");
3. never more than two chords ("more than two harmonies to a beat are generally unmusical").

The numeral shows both, `I64+V`. Each half is a unit for the harmony rules, so a split can hold the cadential 6/4 and V on one strong beat, and a second half carried into the next strong beat is TN.HARM.HELD.

**TN2.HARM.SPLIT: two chords in one beat.** Suggestion, each time ("occasionally", p.64). Fixtures HR2-SPLIT-01 (I64+V at the cadence), HR2-SPLIT-01-OFF (without p4: the C and E are unresolved non-harmonic tones of V).

A pin names both chords with `+` ("I64+V"); a pin without `+` keeps the one-chord readings.

## 4. The triple-metre pattern (TN.HARM.SHORT_LONG)

**TN.HARM.SHORT_LONG: in triple metre, a harmony that enters on beat 2 and holds through beat 3** (p.28 [S]). Suggestion, on beat 2. Not reported when the same pattern comes in the bar before or after ("corroborated through repetition"); the corroboration looks at the neighbouring bars only [I]. Fixtures HR1-SL-01, HR1-SL-02 (repeated, so silent).

Three existing originals end with it (vi, then V6–V before the final I in 3/4): C1-KC5-ANSWER, M1-KM4-MODEL, C3-KC5-3TO1-ANSWER and C4-KC5-4TO1-ANSWER. They gained the suggestion when the app turned the rule on (M1-KM4-MODEL only in the reference with `p4`: the modulation checker does not read this chapter); none gains a warning or an error.

## 5. The cadential 6/4 in triple metre

"When present, it occurs on a strong beat (in the case of triple meter, on either the first or second beat)" (p.28 [S]). TN.HARM.SIX_FOUR now accepts a cadential I6/4 on beat 2 of a triple bar. Fixture HR1-CAD64-01.

## 6. Cadences inside the exercise (TN.CAD.INTERIOR)

**The exercise.** A cantus may mark the end of an interior phrase (`phrases`, the beat numbers of the last note of each phrase but the last). The three new cantus have one each (§9). Kennan's Workbook marks phrase ends with fermatas in its chorale-melody cantus (P6, not yet in the app: the owner's decision on chorale tunes as cantus is open).

**TN.CAD.INTERIOR: a phrase that ends inside the exercise ends on a cadence.** Warning. The two units that end the phrase must make one of:

* **authentic**: V or V7 in root position, then I in root position (Kennan's formulas, p.28, with the dominant "always ... in root position");
* **deceptive**: V or V7 in root position, then vi (VI in minor) (p.28, Ex.16 No.4);
* **half**: V in root position, without the seventh.

Kennan names the deceptive resolution and shows interior cadences (Ex.17) without a list of their kinds; the half cadence is the usual third kind of the style [I]. The approach to an interior cadence is not checked (Q243). "At least one of the voices keeps the rhythm going" holds by itself in every Punctus format: the counterpoint never stops mid-exercise. Fixtures HR1-CAD-KP1 (authentic), HR1-CAD-KP1-DECEPTIVE and HR1-CAD-KP3 (deceptive), HR1-CAD-KP2 (half, 3/4), HR1-CAD-FAULT (I6, a warning), and in 2:1 HR2-CAD-KP1 (deceptive), HR2-CAD-KP2 (half), HR2-CAD-KP3 (authentic).

The leading tone and the seventh resolve as anywhere else (TN.LT.RESOLUTION covers V–vi). A deceptive *final* cadence stays TN.CAD.FINAL.

## 7. The horn fifth

"A particular note-pattern ... hallowed by traditional usage" (p.32, Ex.20). In Punctus: similar motion into a perfect fifth where the upper voice falls by step from the third scale degree to the second and the lower falls a fourth (or rises a fifth) from the tonic to the dominant, a third (or tenth) moving to the fifth. It is not reported as similar motion into a fifth (CP1.PERFECT.SIMILAR in 1:1, TN2.PERFECT.DIRECT across a florid beat). A named setting of the profile, on (`hornFifths`), as the masters' exceptions are (Q244). Fixtures HR1-HORN-01, HR1-HORN-01-OFF.

## 8. Not modelled

* **Pedal point** (p.42). A held or repeated note through changing harmony: the two-voice exercises rule out repeated notes (p.38) and the cantus has none, so there is nothing to check. Taught in the lesson only (Q245).
* **The approach to an interior cadence**, and its key (an interior cadence in another key is modulation, `rulebook-tonal-modulation.md`, and P8).
* **Harmonic rhythm in a single melody** (p.10): the implied-harmony reading of `rulebook-tonal-melody.md` stays one chord a beat.
* **Labelling cadences in real music** (Workbook analysis assignments): P11.

## 9. Exercises (for the app)

Three original cantus in Kennan's format, two phrases each, with the interior phrase end marked:

| Cantus | Key, metre | Side | Interior cadence | Solutions found (1:1; 2:1) |
|---|---|---|---|---|
| KP1 `E5 F5 D5 B4 \| C5 E5 G5 F5 \| E5 C5 A4 B4 \| C5` | C major, 4/4 | bass below | beat 5 | authentic, deceptive; deceptive |
| KP2 `A2 B2 C3 \| D3 B2 C3 \| E3 D3 C3 \| F3 D3 E3 \| A2` | A minor, 3/4 | upper voice above | beat 7 | half; half |
| KP3 `B4 C5 A4 F#4 \| G4 B4 E5 D5 \| C5 E5 B4 A4 \| G4` | G major, 4/4 | bass below | beat 5 | deceptive; authentic |

**In the app.** KP1–KP3 are in the picker of the tonal stage (library/kennan.ts): 1:1, where the solver finds the answer, and 2:1 with the solutions above kept as the shown answer. The phrase end is a breath mark over the cantus, and the instructions ask for a cadence there. KP3's bass may rise to E4 (the cantus climbs to E5; no clean bass stays at or below D4). Lesson 10.6, "Harmonic rhythm and cadences", teaches §3–§7 with the fixtures as examples, and names pedal point (Kennan p.42) without reading it. The horn fifth is always allowed in the app; it is not yet a separate setting in the rule selector.

## 10. Fixtures

`fixtures/tonal-harmonic-rhythm.json` (11 fixtures, 1:1, `tn_reference.py`) and `fixtures/tonal-harmonic-rhythm-florid.json` (8 fixtures, florid, `tn2_reference.py`). Every fixture sets `"p4": true` except the `-OFF` pairs, which show the reading without this chapter. Builder and search helpers: project files `punctus/tools/harmonic-rhythm/`.

## 11. Open questions

Q240–Q246 in `open-questions.md`.
