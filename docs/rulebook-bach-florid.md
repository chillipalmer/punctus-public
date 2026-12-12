# Counterpoint rulebook: Bach florid, two voices (Bach practice)

Status: draft 1 (2026-12-12), research, step 1 of Q199. Executable twin: `tools/bf_reference.py`. Shared contract: `fixtures/bach-florid.json` (9 fixtures: 6 Bach passages, 3 with a student's mistake put in). Profile: `bach-practice`. Background: `bach-florid.md`. That study found that none of Bach's 8-bar two-voice passages passes Kennan's florid checkers, and that no severity table fixes it. The project owner decided to build a Bach florid mode in steps (Q199): "Bach is the rule for his profile".

Source: Bach's own music, measured on the 20 two-voice movements of the Bach practice study (`rulebook-bach-practice.md` §1). These are Inventions 1–15, WTC I Fugue 10 and the four Art of Fugue canons, from Craig Sapp's encodings via the Bach-corpus. His permission covers Punctus. Rules that Bach keeps are kept as `rulebook-bach-practice.md` §2 states them.

---

## 1. The exercise (BF.SHAPE)

* **Bach's own passage.** It is 8 bars or more (the owner's minimum), in two voices, and Bach's music is never used in any other number of voices.
* **What the student gets.** One of Bach's voices is given, and so is **Bach's harmony, as chord symbols, one per beat**. The project owner decided this on 2026-12-12. The student writes the other voice, and Bach's own line is the model answer.
* **Why the harmony is given.** With the harmony fixed, the checker judges the line against Bach's chords. If the checker read the chords itself, it would re-read them to excuse a mistake. Kennan's own middle-voice exercise (p.161) gives the harmony as numerals in the same way.
* **Notation.** Both voices use the beat notation of `rulebook-tonal-mixed.md` §2: halves, thirds or quarters of a beat, ties, and an opening rest.
* **Reading choices.** As in `bach-florid.md` §1:
  * 2/2 is read in quarter beats;
  * compound metre is read as triplet beats;
  * a rest of up to a beat is read as the note before, held (Q200);
  * 32nd figures are not written yet (§6).

## 2. Bach's harmony (BF.HARMONY)

The harmony shipped with an exercise is read once from Bach's two voices by `bf_reference.read`:

* **Spans.** A chord lasts a beat, half a bar (in 4/4) or a bar. A new chord costs a little, so the reading prefers Bach's slower harmonic rhythm over a chord on every beat.
* **Keys.** The key may change along the passage. A change costs more the further it goes round the circle of fifths. The reading searches the 15 keys nearest the passage's home key.
* **Vocabulary.** Each key's diatonic triads and seventh chords count, and in minor those built on either form of the sixth and seventh degrees. So do the applied dominant (V, V7) and leading-tone chords (vii°, vii°7, viiø7) of each diatonic major or minor triad, and the Neapolitan. Triads come first: a seventh chord, and still more a major seventh, must earn its place (`SIMPLE`). A seventh in the bass needs strong evidence.
* **The charitable reading.** A dynamic programme gives a first reading from how much of each span's sound (weighted by metric accent, and by the bass) the chord explains. A local search then changes one span's chord, or one beat's, at a time to the chord that leaves the fewest unexplained notes in **both** voices. This is the reading an analyst would give: the one that explains the most of what Bach wrote.

The reading is a research aid. Before an exercise ships, its chord symbols are checked by hand (Q203).

## 3. How each note of the written line is explained (BF.NHT)

A note in its beat's chord is a chord tone. Any other note must be one of these figures (`explain`), or it is **BF.NHT.UNEXPLAINED** (error):

| Figure | Definition | Bach (`bach-florid.md` §3) |
|---|---|---|
| Step run | One or more non-chord tones joined by steps (a chromatic semitone counts), reaching a chord tone by step. It may be entered by step (passing, neighbour, chains of them) or by leap (appoggiatura). | Invention 5 b.7: B♭–A–G–A |
| Double neighbour | A step run with one leap of a third inside it | Invention 5 b.15: D♭–E♭–C–D♭ |
| Anticipation | The next note is the same pitch and a chord tone, or the same pitch returns as a chord tone within the next three notes (an anticipation in the line's strand) | Invention 5 b.3: E♭–E♭–D–C then D (TN2.MEL.ANTICIPATED in Kennan) |
| Escape tone | Entered by step from a chord tone, left by leap to a chord tone, off the beat | |
| Strand resolution | A step to a chord tone within the next three notes, the notes between being chord tones: compound melody | Invention 13 b.23: C5 resolving to the next beat's B4 |
| Suspension | Held into a later beat and leaving by step down | |
| Pedal | Held two beats or more, belonging to the chord where it starts or ends | |
| Beyond the passage | The run reaches the end before a chord tone | (fragments only) |

Two more rules on chord tones and foreign notes:

* **BF.SEVENTH.RESOLUTION** (error). A chord seventh on the beat, or held half a beat or more, falls by step (or stays as a common tone) where the chord changes. A seventh in the middle of an arpeggio is free. Bach leaps within a seventh chord (Invention 11 b.8), but the seventh's own resolution comes with the next chord.
* **BF.KEY.CHROMATIC** (error). A non-chord tone that belongs to no nearby key with that chord must move on by semitone, next or within the line's strand. This follows Kennan p.55 as `rulebook-tonal-chromatic.md` reads it: a chromatic non-harmonic tone moves on by a minor second.

## 4. The rules Bach keeps, on the surface (BF.MOTION)

| Rule | Severity | Definition | Bach |
|---|---|---|---|
| BF.PARALLEL | error | Perfect fifths or octaves between adjacent notes, both voices moving. A leap of a sixth or more in either voice changes strand, so it does not count. | `rulebook-bach-practice.md` §2. The only cases left in the 8-bar windows are WTC I Fugue 10 bb.17–19 and 36–37, around its deliberate octave doubling (Q201). |
| BF.PARALLEL.BEAT | warning, or suggestion | The same perfect interval on consecutive beats, both voices moving. A suggestion when the written line has notes between the two beats (Bach's practice, Q136); a warning when it has not. | One warning in the 8-bar windows (Invention 4 b.36) |
| BF.DIM_TO_PERFECT | error | A diminished fifth to a perfect fifth where the chord changes (within one chord it is a broken chord) | |
| BF.PERFECT.DIRECT | warning | Similar motion into a perfect interval on a downbeat, the upper voice leaping | Kept (Q136); Invention 4 bb.34–35 and WTC I/10 bb.17–18 have the only cases |

Bach practice's settings apply as they stand (`rulebook-bach-practice.md` §3). Spacing (Kennan's TN.SPACING.WIDE) is off: Bach's two voices are often more than two octaves apart.

## 5. Measurement

The method follows `bach-florid.md` §1:

* 8-bar windows of the 20 movements, started every second bar, both ways round, judged as fragments;
* each reading choice as in §1, chromatic notes allowed;
* **clean** means no error or warning in either voice.

The scripts are in the project files under `punctus/research/bach-florid/` (`pass_ref.py`, `errtest_ref.py`).

| Set | Windows | Clean |
|---|---|---|
| Half A: AF-Aug, AF-Duo, I3, I5, I7, I9, I10, I15. The model was tuned on these, and on samples drawn from both halves before the split. | 168 | **156 (92%)** |
| Half B: AF-Dec, AF-Oct, I2, I4, I6, I8, I11, WTC I/10, without the windows holding WTC I/10's octave passages | 144 | 116 (81%) |
| Half B without WTC I/10 | 128 | 114 (89%) |
| Kennan's florid checker, the same 324 windows (`bach-florid.md` §2) | 324 | 0 |

WTC I Fugue 10 is the outlier: 2 of its 16 windows pass. Its chromatic two-voice texture needs more work in step 2, and its octave passages are Bach's own exception (Q201).

**Does it still catch mistakes?** Three kinds of student mistake were put into 50 random Bach passages, each in the written voice. Each was judged against Bach's harmony, and counted as caught when it added a finding:

| Mistake | Caught |
|---|---|
| A held dissonance on the beat (2nd, 7th or tritone with the given voice), left by leap | 46 / 50 (92%) |
| Perfect fifths on two beats in a row | 45 / 50 (90%) |
| A note outside the key held for the beat, left by leap | 35 / 49 (71%) |

With the harmony read afresh from the student's line instead of given, the same tests caught 46%, 86% and 31%. That trade-off is why the harmony is given (§1).

## 6. Not done yet (later steps of Q199)

* **Notation.** Rests inside a line (Q200). 32nd figures, which need 24 pulses a beat; they would bring back Inventions 12 and 14. Compound metre as written.
* **Whole exercises.** Each needs Bach's own cadence at the end, a tonic opening, and the final leading tone (`rulebook-bach-practice.md` §2).
* **Line rules for the written voice.** Kennan's melodic rules (leaps, the minor sixth and seventh) are not judged yet. The study found Bach breaks them routinely (`bach-florid.md` §3, groups 1, 4 and 5). Which ones Bach keeps needs its own count.
* **Three voices.** These need a florid, chromatic three-voice checker.
* **The app.** It needs an engine port, exercises from passages whose harmony has been checked by hand, the chord symbols shown above the staff, and Bach's line as the solution.

## 7. Open questions

Q202–Q205 in `open-questions.md`.
