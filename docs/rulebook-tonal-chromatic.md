# Counterpoint rulebook: tonal chromaticism, 1:1 and 2:1 (Kennan ch.5)

Status: draft 1 (2026-12-11), research. Executable twins: `tools/tn_reference.py` (1:1) and `tools/tn2_reference.py` (2:1), both with `chromatic=True`. Shared contract: `fixtures/tonal-chromatic.json` (16 fixtures, 1:1) and `fixtures/tonal-chromatic-florid.json` (6 fixtures, 2:1, plus the kept florid answers). Profile: `kennan-tonal-1to1`, unchanged apart from the new rules. Builds on `rulebook-tonal.md` (1:1) and `rulebook-tonal-florid.md` (2:1); everything there applies here unless this chapter says otherwise.

Citation tags as in `source-review.md` §1. "Kennan" is *Counterpoint*, 4th ed. (1998); "Workbook" his *Counterpoint Workbook*. Both are under copyright: their examples are never shipped. Kennan's own 1:1 chromatic model (Ex.15a) is a private fixture.

Sources read for this chapter:

| Source | Pages | What it gives |
|---|---|---|
| Kennan | p.50 | Chromaticism as a melodic element (chromatic non-harmonic tones) or a harmonic one (Ex.1–3) |
| Kennan | pp.52–53 | Secondary ("applied") dominants: V and V7 of a chord other than I; the seventh is needed when the triad would sound like a diatonic chord (V7/IV, Ex.4); vii°7 of a minor chord, viiø7 (sometimes vii°7) of a major one (Ex.5); the Neapolitan sixth, "quite common"; augmented sixths "only rarely ... almost invariably in textures of three or four voices" |
| Kennan | pp.53–54 | Modulation: common-chord modulation "by far the most frequent type" (Ex.6); chromatic and foreign-key modulation unlikely in the student's work; change of mode "occasionally seen"; modulation and form |
| Kennan | p.55 | Chromatic spelling: raised going up, lowered going down, the destination decides (Ex.7–8). Cross relations: "chromatic alteration of a tone is best introduced in the voice that has just had that tone ... Otherwise a cross relation results. Even when other notes intervene ... the effect is poor, and such cross relations should be avoided" (Ex.9) |
| Kennan | p.56 | Cross relations between the ascending and descending melodic minor are "common in this style and ... generally acceptable" (Ex.10). The Workbook's chromatic notes in given melodies "are intended to be parts of the harmonic structure"; "a *raised* pitch will often be found to work best as the third of a secondary dominant, a lowered note as the seventh" |
| Kennan | pp.56–57 | Ex.11: C, C#, D over I6 V/ii ii6, V42/ii (the tritone between third and seventh "suggests the characteristic dominant quality more definitely"), and in 2:1 with a passing seventh. Ex.12: Bb in the lower voice as the seventh of V42/IV, against E, "the note clearly needed in the other voice" |
| Kennan | pp.57–58 | Ex.13 (Anna Magdalena Notebook): 1:1 chromaticism, the seventh in the lower voice each time; an augmented sixth heard as an Italian sixth. Ex.14: vii°7-type applied chords are "generally ruled out in two-voice 1:1" (d7 to a fifth "doubtful", A2 to a fourth "unusable"), "possible" in other ratios |
| Kennan | p.59 | Ex.15a (1:1, Db major, cantus above) and 15b (2:1, E minor, cantus below), with numerals: V65/IV, V6/V, V6/vi, V42/ii, V6/iii, V7/iii, V6/N, N, a diatonic cantus note set against a chromatic one. Assignments: 1:1 chromatic (Workbook pp.15, 17), 2:1 chromatic (pp.17–18), analysis |

## 1. The exercise

A **chromatic exercise** is a 1:1 or 2:1 exercise (Kennan's stage I or II) whose cantus has chromatic notes, as in the Workbook's (pp.15–18), or in which the student may use them. In Punctus it is a flag on the exercise, `chromatic`. In a diatonic exercise nothing changes: a chromatic counterpoint note is still TN.KEY.CHROMATIC, an error (fixture C1-11).

In a chromatic exercise every chromatic note must be explained, either as a member of an altered chord (§2) or, in 2:1, as a chromatic non-harmonic tone (§4). Kennan's given chromatic notes are harmonic (p.56); the student's may be either.

## 2. The harmony layer (C.READING)

The vocabulary of `rulebook-tonal.md` §2 gains, in chromatic exercises only:

| Chord | Members | Source |
|---|---|---|
| V/x, V7/x | the major triad (with minor seventh) a fifth above x, for x = ii, iii, IV, V, vi in major; III, iv, V, VI, VII in minor | p.52, Ex.4, 11–13, 15 |
| vii°/x, vii°7/x | the diminished triad (diminished seventh) a semitone below x | p.52, Ex.5, 14 |
| viiø7/x | the half-diminished seventh below a major x | p.52 Ex.5 |
| N | the major triad on the lowered second degree, first inversion or root position | p.53, Ex.5, 15b |
| VII (minor) | the subtonic triad of the natural minor, the dominant of III | Ex.13 (V42/VII, VII6) |

Each applied chord's label puts the figure before the slash, as Kennan does: V65/IV, V42/ii, V6/V.

**Altered chords only where a note asks for them.** An altered chord is tried on a beat only when a note of the beat is outside the key, or no diatonic chord reads the beat. A V/IV triad made of diatonic notes "would merely have sounded like the tonic chord" (p.52 [S]), so C–E in C major stays I. The minor key's raised sixth and seventh are in the key (Workbook p.6), as before.

**The best reading** is found as before (`rulebook-tonal.md` §2.3): the reading with the fewest errors, then warnings, then suggestions, then the smallest preference cost. Altered chords cost a little more than diatonic ones (V/x 0.6, V7/x 0.8, vii°7/x 1.5, N 1.0, VII 1.5). In 2:1 a chromatic note is read as a non-harmonic tone only where that avoids a warning or an error: "chromatic alterations ... are intended to be parts of the harmonic structure" (p.56 [S]) [I]. The tritone between the third and seventh of an applied V7 is an essential interval in 1:1, as V7's is (p.57 [S]: Ex.13 implies every applied seventh through it).

Kennan's own Ex.15a reads exactly as he labels it, taking his alternative V64 for vii°6 on beat 2 (private fixture P-KEN-CH-EX15A).

## 3. Rules for altered chords

**TN.CHROM.RESOLUTION: the applied chord's leading tone rises a semitone.** The third of V/x (the root of vii°/x) is the leading tone of its target, and when the harmony changes it rises by a minor second, as the leading tone of V does (p.37; p.56: the raised note "as the third of a secondary dominant"; Ex.11, 15: every one rises). Error. Fixtures C1-07 (and C1-08, its model), C2-03 (C2-04). Its seventh falls by step, under the existing **TN.SEVENTH.RESOLUTION** (fixtures C1-KC2-SEVENTH, C1-05B). When the next beat keeps the harmony (V6/iii V7/iii, Ex.15b), both wait for the change.

**TN.CHROM.TARGET: an applied chord goes to its target.** Every applied chord in Kennan's examples goes to the chord it is applied to (Ex.4, 11–15). Allowed as well: a second applied chord of the same target (V/V to vii°7/V), and V/V to the cadential I64. Otherwise a warning [I] (Q151). Fixture C1-09.

**TN.VERT.DOUBLED_LT** now also covers the leading tone of an applied chord: doubled, it cannot rise in both voices without octaves (p.24 by analogy [I]). Error. Fixture C1-10.

**TN.CHROM.UNEXPLAINED: a chromatic note that no chord holds.** A consonant beat in a chromatic exercise with a chromatic note that fits no chord of §2. Error. Fixture C1-06 (Ab under F in C major implies F minor, a change of mode Punctus does not read yet, Q148).

**The cadence** (`rulebook-tonal.md` TN.CAD.APPROACH) also accepts, before the final V: V/V, vii°7/V, N6, and V itself when V is held over two beats (Kennan's Ex.15a ends V V I with an octave leap in the bass). Before the cadential I64, N6 and V/V are accepted too.

## 4. Chromatic lines

**The chromatic semitone** (C to C#, an augmented unison) is a step in a chromatic exercise, not an augmented interval: it is allowed by TN.MEL.INTERVAL and is not a leap for the 2:1 line rules (p.55 Ex.7, Ex.9a). Fixture C1-01.

**Chromatic non-harmonic tones (2:1).** Passing and neighbour tones may move by chromatic semitones (G G# A over V; F F# G over ii6; Ex.15b). The 2:1 kinds of `rulebook-tonal-florid.md` §3 apply, with the chromatic semitone counted as a step. Fixture C2-KC1-MODEL.

**TN.CHROM.SPELLING: spelled by where it goes.** "In an ascending chromatic passage the chromatic note is normally spelled as the raised form of the preceding diatonic note ... in a descending passage as the lowered form"; "the ultimate destination of the chromatically altered note determines how it shall be spelled" (p.55 [S], Ex.7–8). So a chromatic non-harmonic tone must move on by a minor second, to a different letter (G G# A, not G Ab A). A chromatic chord tone is spelled as its chord needs: A#4 over E in C major is misspelled for Bb4, the seventh of V7/IV. Error. Fixtures C1-05, C2-01. The exceptions Kennan names (raised sixth as lowered seventh, raised fourth for lowered fifth, "when that spelling conforms with the harmonic background") are exactly the cases where the note is a chord tone, so the chord's spelling decides.

A lowered note that rises is read as a seventh that fails to fall (fixture C1-05B: Db rising to D is the seventh of vii°7/IV; spelled C# it would be the third of V7/ii).

**TN.CROSS_RELATION: a chromatic alteration in the other voice.** A note, then its chromatic alteration (the same letter, another accidental) in the other voice on the same or the next beat, is a cross relation, "even when other notes intervene" (p.55 [S], Ex.9b–d). Not a cross relation: when the voice that sounds the altered note has just had the unaltered one itself (Ex.9a, and 9e, where the tone is doubled at the octave); and the sixth and seventh degrees of the melodic minor, raised in one voice and natural in the other (p.56 Ex.10). Error (Q150). Fixtures C1-02, C1-03, C1-04, C2-02, and C1-06 and C1-09 in passing.

**TN.MINOR.SIX_SEVEN** does not apply to a note that belongs to an altered chord on its beat: there it follows that chord (F# in A minor as the fifth of V/V falls to E).

## 5. Modulation

Kennan's chromatic exercises (Workbook pp.15–18) ask for applied chords within one key; modulation he relates to form, "in the dance suite ... in fugues and inventions ... in episodes" (pp.53–54), which is the work of his ch.7 onward. Punctus's exercises here are eight to sixteen beats, too short for a new key "established by a cadence" (p.54). So this part reads tonicization only: V/V and the like, in the home key. Real modulation (a pivot chord diatonic in both keys, then a cadence in the new key, to a closely related key only) comes with longer exercises (Q147): `rulebook-tonal-modulation.md`.

## 6. Rules considered and not adopted

* **Augmented sixth chords**: "difficult to imply with only two voices" (p.53); Kennan's own Ex.13 marks its one augmented sixth "It(?)+6". An augmented sixth stays a dissonant vertical (Q148).
* **Mode mixture** (iv, bVI in major): "occasionally seen" (p.54), not shown in an example. Not read (Q148).
* **vii°7/x implied by a diminished seventh or augmented second in 1:1**: "doubtful" and "unusable" (p.58 Ex.14a–b). Both intervals stay TN.VERT.DISSONANT errors (Q149). In 2:1 the dissonant interval is off the principal vertical and the chord is reachable.
* **"Isolated bits of chromaticism are avoided"** in subjects and motives (p.52): a matter of composition, not of these exercises [P].

## 7. Calibration

* Kennan's Ex.15a (private fixture P-KEN-CH-EX15A): his numerals, beat for beat. His bass trips MEL.RANGE.AMBITUS (Ab2–F4, 21 semitones, an error over a twelfth) and CP1.SPACING.WIDE (a seventeenth on beat 14, a warning, as Kennan's "in most cases" within two octaves, p.38). Under the project owner's rule that a master's own practice is allowed in his profile, a lower voice may now span 21 semitones before the range is an error (Q153, decided 2026-12-11), so Ex.15a's ambitus is a warning.
* All earlier fixtures pass unchanged: tonal-first 29, tonal-florid 22, tonal-fourth 22, tonal-divided 19, three-voice-kennan 37, three-voice-first 62, three-voice-species 80, bach-practice 22. Chromatic reading is off unless an exercise is flagged.
* Ex.15b (2:1) is not encoded yet: some of its numerals (V⁻⁷/iii over B) need a closer reading of the scan.

## 8. In the app

Items 1–3 are built (app PR after this research): `chromatic` on `ExerciseContext` and the tonal fixture format; `src/counterpoint/tonal/chromatic.test.ts` checks both fixture files and 800 near-misses against the reference checkers; the kept answers are the fixture models (`KENNAN_CHROMATIC_ANSWERS` for 1:1, `KENNAN_FLORID_ANSWERS` for 2:1). The search still writes diatonic lines only, so "Show solutions" lists the kept answer and any diatonic line it finds. The profile keeps version 0.6.0: the five new rules fire only in chromatic exercises, so no earlier judgment changes.


1. **Engine.** Port the altered-chord vocabulary, the rules of §§3–4 and the `chromatic` flag to `src/counterpoint/tonal/` (`harmony.ts`, `rules.ts`, `florid.ts`), with parity on both fixture files and near-misses, as for 1:1 and 2:1. Labels with a slash in the numerals row; pins accept them (V65/V).
2. **Exercises.** A chromatic flag on cantus entries in `src/library/kennan.ts`; the original chromatic cantus KC1–KC10 (KC1–KC4 from the fixtures, KC5–KC10 added after the owner asked for more), each with a kept clean answer for what it offers: Stage I on all but KC4, Stage II 2:1, 3:1 and 4:1 on all ten. The first 3:1 and 4:1 answers (KC1, KC2, KC4, KC5) came from the solution search seeded from the 2:1 answer; the rest from a beam search that keeps each beat's first note to one of the kept 1:1 or 2:1 answers' notes (or any note, where that failed), avoids notes in cross relation with the neighbouring cantus notes, and judges each prefix with `tools/tn2_reference.py`. Each was then checked with the app's engine. Every kept answer is also a model fixture (`C1-KC*-ANSWER`, `C2-KC*-ANSWER`, `C3-KC*-3TO1-ANSWER`, `C4-KC*-4TO1-ANSWER`) that the Python checker passes. In the picker, a "Chromatic" group under the Kennan stages.
3. **Lessons.** Course B lesson 10.4 (applied dominants, spelling, cross relations) and 11.4 (chromatic passing tones), every example a fixture.
4. **Later.** Fourth species and divided activity in chromatic exercises (the same reading applies; their non-harmonic tones need the chromatic step); three voices (Kennan pp.149–151, where vii°7 and augmented sixths become possible); modulation (Q147: decided by the project owner as a committed build; researched in `rulebook-tonal-modulation.md`).

## 9. Open questions

Q147–Q153 in `open-questions.md`.
