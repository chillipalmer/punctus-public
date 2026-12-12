# Bach's florid two- and three-voice writing against the checkers

Research for a possible stage of exercises taken from Bach. One of Bach's voices is given, the
student writes the other, and Bach's own line is the model answer. The study asks whether the
checkers we have now (Kennan's florid, chromatic, freer-rhythm and mixed-ratio stages, and the
"Bach practice" profile) accept Bach's own florid passages. If they do, those passages can
become exercises.

The project owner set three constraints:

* Bach's music is used only in the number of voices he wrote it in;
* an exercise is at least **8 bars** long, since students reach this stage late;
* **Bach is the rule for the Bach practice profile.** If Bach fails it, the profile or the
  checker is wrong, not Bach.

This follows the beat-level study behind Bach practice (`rulebook-bach-practice.md` section 1)
and the 2-4 bar three-voice measurement of 2026-12-11, which found no clean passage.

## 1. Material and method

* **Two voices:** the 20 movements of the earlier study: Inventions 1-15, WTC I Fugue 10, and
  the four Art of Fugue canons. They come from the Bach-corpus event tables, quality A (Craig
  Sapp's encodings; his permission covers Punctus).
* **Windows:** every run of 2-8 whole bars with at least 8 beats, both ways round. The lower
  voice is given and the upper written, then the reverse.
* **Checker:** `tnf_reference.py`, the mixed-ratio florid checker. Its 12-pulse grid takes
  halves, thirds and quarters of a beat in both voices, so it accepts Bach's given voice in any
  values. It runs with `chromatic=True` (applied chords allowed) in the best of the local keys
  of the window's bars, as a fragment and as a whole exercise. Bach practice's severities are
  applied on top: a repeated note, a brief crossing and a free mid-phrase leading tone become
  suggestions.
* **Reading choices** (the checker cannot take these as written):
  * a rest of up to a beat is read as the note before it, held;
  * 2/2 is read in quarter beats;
  * compound metre is read as triplet beats;
  * beats with 32nds are left out, which costs most of Inventions 12 and 14.
* **Clean** means no error and no warning. Suggestions are allowed, as for kept answers.
* **Three voices:** the 28 movements, through `t3k_reference.py` (kind "middle"), re-run on
  current main.

The scripts and raw results are in the project files under `punctus/research/bach-florid/`
(`florid2.py`, `out2v_8.json`, `out2v_2to8.json.gz`). The scripts are not shipped.

## 2. Results

| Windows | Judged | Clean as fragment | Clean as whole exercise |
|---|---|---|---|
| Two voices, 2-8 bars | 1,796 | 8 under Bach practice, 24 with spacing also relaxed: all 2-5 short bars (I3, I8, I10, AF canons) | 0 |
| Two voices, **8 bars** (164 passages × 2 directions) | 324 | **0**. Median 23 errors and warnings, fewest 2 | **0** |
| Three voices, 2-4 bars (t3k) | 1,074 | 0 | – |

How often each rule fires: the share of the 324 eight-bar two-voice windows with at least one
error or warning from it, under Bach practice.

| Rule | Windows | Rule | Windows |
|---|---|---|---|
| TN.SPACING.WIDE | 84% | TN.HARM.MEDIANT_SIX | 40% |
| TN.MEL.INTERVAL | 82% | TN.CROSS_RELATION | 36% |
| TN2.NHT.UNRESOLVED | 69% | TN2.MEL.ANTICIPATED | 35% |
| TN2.BEAT.ESSENTIAL | 69% | TN.HARM.HELD | 33% |
| TN.CHROM.TARGET | 68% | TND.NHT.CLASH | 31% |
| TN.SEVENTH.RESOLUTION | 45% | TN.CHROM.SPELLING | 21% |
| TN.MINOR.SIX_SEVEN | 44% | 14 other rules | 6-20% each |

No small set of settings fixes this. Relaxing rules one at a time, always picking the rule that
frees the most windows, gives no clean window until 9 rules are off. It takes 13 rules to free
17 windows, 19 to free 122, and 25 to free 297 of the 324.

Three voices fail for the same reasons, and one more: the three-voice checker has no chromatic
mode, so TN.KEY.CHROMATIC fires in 53% of the windows.

### Quick fixes tried, none enough

| Change | Mean errors and warnings per 8-bar window |
|---|---|
| As above (one key per window, one chord per beat) | 23.3 |
| A key plan: each bar in its own local key | 23.4 |
| Slower harmonic rhythm: one chord per bar (half bar in 4/4) where some reading fits every beat | 26.6 |
| Bach's beat notes alone, judged as Kennan 1:1 under Bach practice | 0 of 324 clean. Bach's dissonant beat notes (appoggiaturas, suspensions) fire TN.VERT.DISSONANT in 95% |

## 3. Why: Kennan's florid grammar against Bach's figuration

Kennan's florid stages judge the line beat by beat. Every beat has one chord. Each note is a
chord tone or one of a small set of non-harmonic tones, and each of those resolves by step to
the very next note. That is a teaching model for one line against a cantus. Bach's figuration
works differently in ways the checker cannot see. Below, each group is matched to the rules it
fires, with passages checked by hand. Bar numbers are the window's first bar.

1. **Compound melody.** One line carries two strands, and a dissonance resolves in its own
   strand a few notes later. Invention 13 b.23: B5-D5-C5-A5 over G♯2, where C5 resolves to the
   B4 of the next beat. Invention 15 b.8 keeps touching a held D5. These fire
   TN2.NHT.UNRESOLVED, TN.MEL.INTERVAL and TN2.MEL.LEAPS.
2. **Chained non-harmonic tones.** Invention 5 b.7: B♭5-A5-G5-A5, a passing note into a
   neighbour, fires TN2.NHT.UNRESOLVED.
3. **The anticipating sixteenth.** Bach's stock figure puts the third sixteenth on the next
   beat's note. Invention 5 b.3: E♭3-E♭4-D4-C4 then D4. Kennan's p.64 Ex.8e rule makes this a
   warning (TN2.MEL.ANTICIPATED, 35%).
4. **Arpeggiated sevenths and diminished chords.** Bach leaps a seventh or a diminished fifth
   within one chord. He also leaves a chord seventh by leap within the chord (Invention 11 b.8:
   G3, the seventh of A7, leaps up to C♯4). These
   fire TN.MEL.INTERVAL (82%) and TN.SEVENTH.RESOLUTION.
5. **The minor-mode line follows the harmony.** Bach lets a natural seventh rise over iv or VI,
   as in Invention 2 b.9, where C5-D5-E♭5-F5 rises over iv. This fires TN.MINOR.SIX_SEVEN (44%).
6. **Chromatic sequences.** Bach writes chains of applied dominants and sevenths whose targets
   are themselves applied chords (Invention 15 bb.15-17, Invention 2 b.9). Our chromatic stage
   expects each applied chord to go to its own tonic. This fires TN.CHROM.TARGET (68%),
   TN.CHROM.SPELLING and TN.CROSS_RELATION.
7. **Keyboard spacing.** Bach's two voices are often more than two octaves apart
   (TN.SPACING.WIDE, 84%).
8. **Where the checker misreads the music** (not style):
   * one chord per beat turns passing sixths in figuration into mediant sixths
     (TN.HARM.MEDIANT_SIX 40%, the six-four rules);
   * vii°7 over a dominant pedal is read as V7 with a stray note (Invention 13 b.19);
   * inner rests, 32nd figures and compound metre cannot be written at all.

Groups 1-7 are Bach's style, and Bach practice should accept them. Group 8 is the checker's
reading. Neither can be fixed by a severity table: groups 1-4 need a different model of how a
dissonance is explained and resolved.

## 4. What it would take

A **Bach florid mode** for the Bach practice profile, calibrated on the corpus the way Bach
practice's beat-level settings were:

1. **Harmony at Bach's own harmonic rhythm.** A chord may last a bar or half a bar. The
   vocabulary adds vii°7 and V7 over a tonic or dominant pedal, and chains of applied chords
   (sequences).
2. **A non-harmonic tone model for figuration.**
   * A dissonance may resolve in its own strand of a compound line within a few notes.
   * Non-harmonic tones may be chained.
   * The anticipating sixteenth is allowed.
   * A leap within one chord is allowed whatever its size, and a seventh may leave by leap
     within its chord.
3. **Settings.**
   * Spacing up to Bach's range (the two-voice corpus is the source).
   * The minor sixth and seventh follow the harmony.
   * Applied chords may go to applied chords in a sequence.
4. **Notation.**
   * Rests inside a line.
   * 32nds, at 8 to a beat. The grid would need 24 pulses a beat, where it now has 12.
   * Compound metre.
5. **Three voices:** a florid, chromatic version of the three-voice checker. This is the larger
   job, since t3k is built on 2:1 tones and has no chromatic mode.

**Checks**, so the mode does not just wave everything through:

* At least 90% of Bach's 8-bar passages pass. Measured on half the movements and confirmed on
  the other half.
* Every rule the beat-level study found Bach keeps still fires on student-style mistakes (the
  table in `rulebook-bach-practice.md` section 2): parallels between adjacent notes, d5→P5
  with the bass, the doubled leading tone, and the leading tone at the final cadence.
  Kennan's own fixtures prove this.

**Exercises:** 8 bars or more, ending at Bach's own cadences, so they also pass as whole
exercises. Bach's voice is given and Bach's line is the answer. Two voices come first, three
voices after the three-voice work.

Step 1 of this plan is `rulebook-bach-florid.md` (2026-12-12).

## 5. Open questions

| # | Question | Facts | Proposal | Status |
|---|---|---|---|---|
| Q199 | ★ Build a Bach florid mode for Bach practice? | Under today's checkers, none of Bach's 8-bar two-voice passages passes (section 2), and no severity table fixes it (section 3). | Build it in steps: harmony and non-harmonic tone model first (research PR with corpus pass rates), then settings and notation, then the exercises; three voices after. | Decided by the project owner (2026-12-12): build it in steps |
| Q200 | How are rests inside a line read? | 9% of two-voice beats have a rest; Kennan's checkers allow only an opening rest. | Model rests (the line breaks; no melodic or parallel rule across the rest) rather than reading them as held notes. | Proposal |
| Q201 | What pass rate counts as "Bach passes"? | Encodings have some errors, and Bach has rare true exceptions (the WTC I/10 octaves). | 90% of 8-bar passages clean, with the rest listed and explained one by one, as the masters' exceptions were. | Proposal |
