# Counterpoint rulebook: Bach florid, two voices (Bach practice)

Status: draft 2 (2026-12-12), research, steps 1 and 2 of Q199. Executable twin: `tools/bf_reference.py`. Shared contract: `fixtures/bach-florid.json` (16 fixtures: 6 Bach passages, 3 with a student's mistake put in, and 7 whole exercises whose chord symbols were checked by hand). Profile: `bach-practice`. Background: `bach-florid.md`. That study found that none of Bach's 8-bar two-voice passages passes Kennan's florid checkers, and that no severity table fixes it. The project owner decided to build a Bach florid mode in steps (Q199): "Bach is the rule for his profile".

Source: Bach's own music, measured on the 20 two-voice movements of the Bach practice study (`rulebook-bach-practice.md` §1). These are Inventions 1–15, WTC I Fugue 10 and the four Art of Fugue canons, from Craig Sapp's encodings via the Bach-corpus. His permission covers Punctus. Rules that Bach keeps are kept as `rulebook-bach-practice.md` §2 states them.

---

## 1. The exercise (BF.SHAPE)

* **Bach's own passage.** It is 8 bars or more (the owner's minimum), in two voices, and Bach's music is never used in any other number of voices.
* **What the student gets.** One of Bach's voices is given, and so is **Bach's harmony, as chord symbols, one per beat**. The project owner decided this on 2026-12-12. The student writes the other voice, and Bach's own line is the model answer.
* **Why the harmony is given.** With the harmony fixed, the checker judges the line against Bach's chords. If the checker read the chords itself, it would re-read them to excuse a mistake. Kennan's own middle-voice exercise (p.161) gives the harmony as numerals in the same way.
* **A whole exercise** (step 2) opens in its key and ends at Bach's own cadence in that key (§4b). The fixtures mark it `"whole": true`. A passage that stops elsewhere is a fragment, and is judged without the cadence rules.
* **Notation.** Both voices use the beat notation of `rulebook-tonal-mixed.md` §2 on a finer grid: 24 pulses a beat, so a beat may hold halves, thirds, quarters, sixths (sextuplets) or eighths (32nds). A rest may stand anywhere (`r`, `r:2`).
* **Reading choices.**
  * 2/2 is read in quarter beats.
  * Compound metre is read in dotted beats, as written: 6/8 has two beats, 9/8 three, 12/8 four.
  * **Rests (Q200).** A rest longer than half a beat breaks the line. A non-chord tone before it has no resolution, and no melodic or parallel rule reaches across it. A shorter rest is articulation and does not break the line.

## 2. Bach's harmony (BF.HARMONY)

The harmony shipped with an exercise is read once from Bach's two voices by `bf_reference.read`:

* **Spans.** A chord lasts a beat, half a bar (in 4/4) or a bar. A new chord costs a little, so the reading prefers Bach's slower harmonic rhythm over a chord on every beat.
* **Keys.** The key may change along the passage. A change costs more the further it goes round the circle of fifths. The reading searches the 15 keys nearest the passage's home key.
* **Vocabulary.** Each key's diatonic triads and seventh chords count, and in minor those built on either form of the sixth and seventh degrees. So do the applied dominant (V, V7) and leading-tone chords (vii°, vii°7, viiø7) of each diatonic major or minor triad, and the Neapolitan. An applied dominant of a minor triad may also take the minor ninth (`7b9`, for example E7b9 in A minor): Bach's sequences of diminished sevenths are these chords with the root left out. Triads come first: a seventh chord, and still more a major seventh, must earn its place (`SIMPLE`). A seventh in the bass needs strong evidence.
* **The charitable reading.** A dynamic programme gives a first reading from how much of each span's sound (weighted by metric accent, and by the bass) the chord explains. A chord whose root sounds counts for a little more. A chord whose third or seventh is missing counts for less, and for much less when a note a semitone away sounds instead (C against A7's C♯). A local search then changes one span's chord, or one beat's, at a time to the chord that leaves the fewest unexplained notes in **both** voices. Where one change alone is no better, it tries two beats at once: a beat with an unexplained note and one of the three before it. A note is often explained by a strand that reaches a chord tone a beat later, so its beat and the next have to change together. This is the reading an analyst would give: the one that explains the most of what Bach wrote.

The reading is a research aid. Before an exercise ships, its chord symbols are checked by hand (Q203). Step 2 did this for the 7 whole exercises in the fixtures (§5b). The hand reading is often slower and plainer than the machine's: G | D | G7 for Invention 10 rather than a new chord each beat, and A7♭9 for a bar the machine called E diminished.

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

* **BF.SEVENTH.RESOLUTION** (error). A chord seventh on the beat, or held half a beat or more, falls by step where the chord changes, or stays as a common tone. The step down may come at once, while the chord lasts, or an octave away in the same voice. Bach's arpeggios often move a resolution an octave: Invention 14 b.3 resolves the bass's E♭3 to D4. A seventh in the middle of an arpeggio is free. Bach leaps within a seventh chord (Invention 11 b.8), but the seventh's own resolution comes with the next chord.
* **BF.KEY.CHROMATIC** (error). A non-chord tone that belongs to no nearby key with that chord must move on by semitone, next or within the line's strand. This follows Kennan p.55 as `rulebook-tonal-chromatic.md` reads it: a chromatic non-harmonic tone moves on by a minor second.

## 4. The rules Bach keeps, on the surface (BF.MOTION)

| Rule | Severity | Definition | Bach |
|---|---|---|---|
| BF.PARALLEL | error | Perfect fifths or octaves between adjacent notes, both voices moving. A leap of a sixth or more in either voice changes strand, so it does not count. | `rulebook-bach-practice.md` §2. The only cases left in the 8-bar windows are WTC I Fugue 10 bb.17–19 and 36–37, around its deliberate octave doubling (Q201). |
| BF.PARALLEL.BEAT | warning, or suggestion | The same perfect interval on consecutive beats, both voices moving. A suggestion when the written line has notes between the two beats (Bach's practice, Q136); a warning when it has not. | One warning in the 8-bar windows (Invention 4 b.36) |
| BF.DIM_TO_PERFECT | error | A diminished fifth to a perfect fifth where the chord changes (within one chord it is a broken chord) | |
| BF.PERFECT.DIRECT | warning | Similar motion into a perfect interval on a downbeat, the upper voice leaping | Kept (Q136); Invention 4 bb.34–35 and WTC I/10 bb.17–18 have the only cases |

### 4b. The written line, and the cadence

* **BF.MEL.RARE** (suggestion). The intervals Bach's two-voice lines almost never use: the augmented second, the diminished third and fourth, the augmented fifth, and leaps wider than an octave. Kennan's other melodic warnings are not kept, because Bach's lines use every one of them. In the written voices of the 20 movements, sevenths are 1.8% of moves, the diminished fifth 1.0%, the diminished seventh 0.5% and the augmented fourth 0.5%.
* **BF.MEL.LEAP_ON** (suggestion). A leap of a minor sixth or more, followed by another leap of a third or more the same way, unless the three notes belong to one chord.
* **BF.CAD.BASS** (error, whole exercises). The bass holds the dominant at the last beat, on the beat or as its last note, and ends on the tonic. Bach often fills the beat: A–E–C♯ to D in Invention 10 b.9.
* **BF.CAD.FINAL** (error, whole exercises). The upper voice ends on the tonic or the third.
* **BF.CAD.LEADING_TONE** (error, whole exercises). A leading tone as the written line's last note but one rises to the tonic.

Bach practice's settings apply as they stand (`rulebook-bach-practice.md` §3). Spacing (Kennan's TN.SPACING.WIDE) is off: Bach's two voices are often more than two octaves apart.

## 5. Measurement

The method follows `bach-florid.md` §1:

* 8-bar windows of the 20 movements, started every second bar, both ways round, judged as fragments;
* rests kept as written (step 2), so windows with rests inside count too;
* **clean** means no error or warning in either voice.

The scripts are in the project files under `punctus/research/bach-florid/` (`windows3.py`, `pass3.py`, `errtest_ref.py`).

| Set | Windows | Clean, step 1 | Clean, step 2 |
|---|---|---|---|
| Half A: AF-Aug, AF-Duo, I3, I5, I7, I9, I10, I15. The model was tuned on these, and on samples drawn from both halves before the split. | 312 | 92% (of 168, without rests) | **312 (100%)** |
| Half B: AF-Dec, AF-Oct, I1, I2, I4, I6, I8, I11–I14, WTC I/10, without WTC I/10's octave passages | 370 | 81% (of 144) | **335 (91%)** |
| The four Duetti, BWV 802–805, held back until now and run once | 330 | | **301 (91%)** |
| Kennan's florid checker, step 1's 324 windows (`bach-florid.md` §2) | 324 | 0 | |

Step 2 more than doubled the windows: the 32nds bring back Inventions 12 and 14, the rests bring back 9% of beats, and compound metre is read as written. The halves are not fully held out. Step 2's reader changes came from the hand-checked passages, which are drawn from both halves. The Duetti are the honest test: they were never looked at before this run.

The worst movements are WTC I Fugue 10 (12 of 22), the Canon at the tenth (64 of 74), Invention 4 (35 of 44) and the Duetto in F (49 of 66). What is left is mostly BF.PERFECT.DIRECT and BF.PARALLEL.BEAT warnings, and a few chromatic notes the reader does not explain.

**Does it still catch mistakes?** Three kinds of student mistake were put into 50 random Bach passages, each in the written voice. Each was judged against Bach's harmony, and counted as caught when it added a finding:

| Mistake | Step 1 | Step 2 |
|---|---|---|
| A held dissonance on the beat (2nd, 7th or tritone with the given voice), left by leap | 46 / 50 | 45 / 50 (90%) |
| Perfect fifths on two beats in a row | 45 / 50 | 47 / 50 (94%) |
| A note outside the key held for the beat, left by leap | 35 / 49 | 36 / 49 (73%) |

With the harmony read afresh from the student's line instead of given, step 1's tests caught 46%, 86% and 31%. That trade-off is why the harmony is given (§1).

### 5b. The exercises

Whole exercises: windows of 8 to 12 bars that open on the tonic of a key and end at Bach's V–I cadence in it. 76 windows have that shape, and 51 pass both ways round. The 7 below were picked for variety, and their chord symbols were checked by hand against the notes. Each passes against its hand reading with the given voice either way round. They are fixtures `BF-W-*`.

| Exercise | Key at the cadence | Metre | Voice to write in the fixture |
|---|---|---|---|
| Invention 3, bb.1–12 | A major | 3/8 | upper |
| Invention 3, bb.29–38 | A major | 3/8 | upper |
| Invention 6, bb.50–60 | E major | 3/8 | upper |
| Invention 8, bb.20–31 | B♭ major | 3/4 | lower |
| Invention 10, bb.1–10 | D major | 9/8, read in 3 beats | upper |
| Invention 13, bb.9–21 | A minor | 4/4 | upper |
| Invention 14, bb.1–10 | G minor | 4/4 | lower |

The hand check dropped one candidate, the Canon in two parts (AF-Duo) bb.48–56. Its last chords are E–G–B♭ then A minor, which is not a true V–I.

## 6. Not done yet

* **The app.** It needs an engine port, the exercises above with Bach's harmony shown as chord symbols, and Bach's line as the solution.
* **More exercises.** 44 more whole-exercise windows pass. Each needs its chord symbols checked by hand before it ships.
* **Inversions.** The chord symbols name the root only. Bach's D/F♯ shows as D (Q206).
* **Three voices.** These need a florid, chromatic three-voice checker.

## 7. Open questions

Q202–Q207 in `open-questions.md`.
