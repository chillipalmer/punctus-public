# Counterpoint rulebook: tonal modulation, 1:1 (Kennan ch.5)

Status: draft 1 (2026-12-12), research. Executable twin: `tools/tnm_reference.py`. Shared contract: `fixtures/tonal-modulation.json`. Profile: `kennan-tonal-1to1`, unchanged apart from the new rules, which fire only in modulating exercises. Builds on `rulebook-tonal.md` (1:1) and `rulebook-tonal-chromatic.md` (altered chords); everything there applies here unless this chapter says otherwise. This chapter carries out Q147: the project owner decided (2026-12-11) that modulation is a committed build, by pivot chord to a closely related key, confirmed by a cadence, with longer exercises.

Citation tags as in `source-review.md` §1. "Kennan" is *Counterpoint*, 4th ed. (1998); "Gauldin 18c" is *A Practical Approach to Eighteenth-Century Counterpoint* (1988). Both are under copyright: their examples are never shipped, and every fixture here is original.

Sources read for this chapter:

| Source | Pages | What it gives |
|---|---|---|
| Kennan | pp.53–54 | "In the examples of chromaticism shown so far, the altered chords operated within a given key. But they may also occur in the process of modulation, the new key being established by a cadence." Ex.6 (Bach, French Suite No.6, Polonaise): "a common-chord modulation, by far the most frequent type in this style", labelled E: I IV {I = B: IV} V7 I V7 I: the pivot is the last chord the two keys share, right before the first chord with the new key's A# |
| Kennan | p.54 | Common-tone and enharmonic modulation "virtually nonexistent in Baroque music"; chromatic modulation ("no diatonic harmony in common between the two keys") "relatively rare"; "it is unlikely that [students] will have occasion to use chromatic modulation. The same is true of modulation ... to a foreign key", a key "whose signature differs by two or more sharps or flats". Change of mode "occasionally seen". Modulation and form: dance movements end their first part "in the dominant or the relative major"; in inventions and fugues modulation belongs to episodes |
| Kennan | p.81 | Suite movements "in major modulate to the dominant by the end of the first part, while those in minor normally modulate to the relative major" |
| Kennan | pp.138–139 | The closely related keys: "the five most closely related keys", those "whose signatures contain one sharp or one flat more or less than that of the original key"; in major: dominant, subdominant, supertonic, mediant, submediant; in minor: dominant, subdominant, relative major, submediant, subtonic. Ex.12: from C major d, e, F, G, a; from C minor Eb, f, g, Ab, Bb. Diminished triads "do not represent tonics of closely related keys". The parallel key "sometimes" counted too |
| Kennan | p.140 | The invention's plan: an episode "modulating to V (or vi) if basic key is major, III if minor"; middle entries in closely related keys; "the *last* middle entry ... is often in the subdominant key. The tonic chord in that key then becomes IV (or iv) in the original key, and the return to the latter is easily effected" |
| Gauldin 18c | pp.12–13 | Fig.1-2: the closely related keys of C major and A minor, and the five accidentals that reach them (C#, D#, F#, G#, Bb). "Most modulations are by direct key change (at the conclusions and beginnings of sections), pivot or common chord, and chromatic inflection" |
| Gauldin 18c | pp.54–55 | Two-voice note-against-note settings: "Many chorale phrases will modulate, thereby cadencing in a related tonality ... first plot out the appropriate key for the melodic cadence so that the contrapuntal and tonal motion can be directed toward it" |

## 1. The exercise

A **modulating exercise** is a 1:1 exercise (Kennan's stage I) whose cantus carries a **key plan**: the home key, then one or two closely related keys in order, for example `C major > G major` (the first half of a binary movement, p.81) or `C major > G major > C major` (there and back). It is longer than the chromatic exercises (13 to 17 beats against 8 to 16), so the new key has room to be set up and confirmed. It is always a chromatic exercise too: applied chords are read in whichever key the beat is in.

The plan is part of the exercise, as Gauldin asks the student to "plot out the appropriate key" first (p.55). The student chooses where the music turns and through which chord; Punctus reads that choice.

Every key in a plan is closely related to the key before it: its signature has at most one sharp or flat more or fewer (Kennan p.54, pp.138–139). The library test enforces it.

## 2. Reading in keys (M.READING)

Every beat is read in one key of the plan, in order: the reading starts in the home key, may move on to the next key of the plan, and must end in the last. It moves on in one of two ways:

* **Through a pivot**: a beat whose chord is diatonic in both keys, read in both (Kennan's bracketed "I / IV" in Ex.6, shown in Punctus as `I=IV`). Applied chords are not pivots; nor is a chord whose spelling changes between the keys (D minor in C is not D major in G).
* **Directly**, from a chord of the old key to a chord of the new one: TN.MOD.PIVOT (§3).

The best reading is found as before (`rulebook-tonal.md` §2.3): fewest errors, then warnings, then suggestions, then the smallest preference cost. Three preference costs, all below a suggestion, place the change of key where an analyst would:

* each note of the next key that the old key lacks, read before the change (F# read in C major as part of V/V), or each note of the old key that the new key lacks, read after it, costs 20; so does an altered chord that a neighbouring key of the plan has as a diatonic chord (V/III in A minor is V in C major);
* each beat read in a later key costs 2, so the pivot comes as late as possible: the last chord the keys share before the new key's notes begin, as in Ex.6 [I].

The result reads Ex.6 as Kennan labels it: the pivot right before the first chord with A# (p.54 [S]).

**Tonicization or modulation.** Within each key, applied chords are read as in `rulebook-tonal-chromatic.md` §2. So a V/V before the pivot stays a tonicization of the home key's V, and only the plan's keys can be modulated to. Where a counterpoint establishes the new key only at the end, the reading keeps the tonicizations in the home key and moves late; that is not a fault (fixture M1-KM1-LATE).

Each beat's other rules (the key frame of `rulebook-tonal.md`, the vertical and line rules, cross relations) are judged in the key the beat is read in; a pivot beat in both, and a finding counts only if both keys have it. The pivot's own harmony rules look ahead, in the new key. The opening is judged in the home key and the final cadence (TN.CAD.*) in the last key.

## 3. Rules

**TN.MOD.PIVOT: a change of key needs a chord the keys share.** A beat read in the old key followed directly by a beat read in the new key, with no common chord between them. Kennan: common-chord modulation is "by far the most frequent type"; chromatic modulation, "with no diatonic harmony in common", is "relatively rare", and students are "unlikely" to need it (p.54 [S]). Error [I] (Q174). Fixture M1-DIRECT: C: ... V I ii, then G: V I, with nothing between ii (D F A) and V of G (D F# A).

Because the new tonic of a closely related key is a diatonic chord of the old key (G major is V in C), a V7 of the new key that goes to its tonic in the middle of the exercise can always be read as V7/V in the old key, with the tonic as the pivot (V=I). TN.MOD.PIVOT therefore fires where the new key's chords follow a chord the new key lacks with no shared chord until the end, as in M1-DIRECT.

**TN.MOD.CADENCE: a key that is left must first be confirmed by a cadence.** "The new key being established by a cadence" (p.54 [S]). In a there-and-back plan, the middle key needs a V (root position, with or without its seventh) followed by its tonic in root position on a strong beat, before the reading moves on. The last key's cadence is the exercise's own final cadence (TN.CAD.FINAL, TN.CAD.DOMINANT, TN.CAD.APPROACH, in that key). Error. Fixture M1-NO-CADENCE.

**TN.MOD.CONFIRM: the new key sounds a note the old key lacks.** Between the change of key and its cadence (for the last key: by the end), one of the notes the new key has and the old key does not (F# for G after C; F natural for C after G; G# for A minor after C) must sound in either voice. Without it, a "cadence" such as D–A to G is heard as ii–V of the home key; Kennan's Ex.6 has the new key's A# before its V7–I. Error [I] (Q175). Where the new key has no such note (C major after A minor: the minor's natural sixth and seventh are C major's notes), the rule does not apply. Fixture M1-NO-CONFIRM.

**Cross relations at the turn.** The old key's note in one voice and the new key's alteration of it in the other, on the same or the next beat, is TN.CROSS_RELATION, as in any chromatic exercise (`rulebook-tonal-chromatic.md` §4). It is the commonest fault of a hasty modulation: F in the bass, then F# in the cantus. Fixture M1-CROSS.

**Pins.** The student may pin a numeral on any beat as before. A pin `X=Y` asks for a pivot on that beat, read X in the old key and Y in the new; a plain pin matches either reading. A pin that fits no reading is TN.HARM.PIN. Fixtures M1-PIN, M1-PIN-BAD.

## 4. The key plans

From Kennan's own key plans (pp.81, 140): major goes to V (most often) or vi; minor goes to III (most often) or v. Punctus offers, as the default (Q173):

| Plan | Source |
|---|---|
| major > V | p.81, p.140 |
| major > vi | p.140 |
| minor > III | p.81, p.140 |
| minor > v | pp.138–139 (closely related), Gauldin Fig.1-2 |
| major > V > major, minor > III > minor | p.81 (the second part "returning to the tonic"), p.140 |

The subdominant (p.140: the last middle entry, which "becomes IV ... in the original key") and ii and iii are closely related too, and the checker reads them; they are not offered: the project owner kept Kennan's usual plans (Q173, 2026-12-12). Bach practice alone adds two, major > ii and minor > iv (KM9 and KM10; rulebook-bach-practice.md §3b).

## 5. Rules considered and not adopted

* **Chromatic, common-tone and enharmonic modulation; foreign keys.** "Virtually nonexistent" or "unlikely" in the student's work (p.54). A key plan never names one; a change without a common chord is TN.MOD.PIVOT.
* **Direct key change between sections** (Gauldin p.13): the exercises have no sections.
* **Change of mode** (p.54, "occasionally seen"): not a plan Punctus offers (Q148 still holds).
* **How long the new key must last** before its cadence: neither source gives a length; the cadence and the new note are the test (Q178).
* **Which chords make good pivots.** Kennan's only example uses I = IV; neither source ranks pivots. Any diatonic chord the keys share may pivot, including V = I (Q176).

## 6. Calibration

* With a one-key plan the checker is `tools/tn_reference.py` with `chromatic=True`: identical findings and numerals on the 42 complete fixtures of `tonal-first.json` and `tonal-chromatic.json` (`--parity`, run with the oracle) and on 400 near-misses made from them (one note moved by up to three semitones).
* Kennan's Ex.6 is florid Bach (the owner's rule keeps Bach's music in the number of voices he wrote it in, and our 1:1 checker cannot read it); its reading served as the model for where the pivot falls (§2).
* No published 1:1 modulating exercise is free of copyright; the four models KM1–KM4 are original, written for this chapter (KM1 and KM2 by hand, KM3 and KM4 found with the checker's search and then reviewed).

## 7. Fixtures

`fixtures/tonal-modulation.json`, format as `tonal-chromatic.json` plus `keys` (the plan, `"C major>G major"`) and `keyAnalysis` (the key of each beat, a pivot as `C/G`):

| Id | Plan | What it shows |
|---|---|---|
| M1-KM1-MODEL | C > G | Hand-written model: I V vi {I=IV} V I6 ii6 I IV6 I ii6 V I, the pivot as in Ex.6 |
| M1-KM1-LATE | C > G | Another counterpoint to KM1: F# read as V/V in C until a late pivot (vi6=ii6); no fault |
| M1-KM2-MODEL | a > C | Minor to the relative major: pivot iv6=ii6, then V I in C; no confirming note needed |
| M1-KM3-MODEL | C > G > C | There and back: a cadence in G on a strong beat, a pivot back, F natural, the final cadence in C |
| M1-KM4-MODEL | D > A | Major to the dominant, cantus below |
| M1-KM5-MODEL | G > e | Major to the relative minor: a late pivot IV6=VI6, D# in both voices before i |
| M1-KM6-MODEL | d > a | Minor to the minor dominant: pivot i=iv, G# as vii°6 of A minor |
| M1-KM7-MODEL | F > C | Major to the dominant in 3/4: pivot I=IV, the cantus's B natural as vii°6 of C |
| M1-KM8-MODEL | e > G > e | Minor to the relative major and back: III6=I6, V I in G, then vii°=ii° home |
| M1-DIRECT | C > G | TN.MOD.PIVOT: ii (D F A) straight to V of G |
| M1-NO-CADENCE | C > G > C | TN.MOD.CADENCE: G reached and left with no V–I on a strong beat |
| M1-NO-CONFIRM | C > G | TN.MOD.CONFIRM: G "cadence" D–A to G with no F# anywhere in G |
| M1-CROSS | C > G | TN.CROSS_RELATION at the turn: F in the bass, F# in the cantus |
| M1-PIN | C > G | The KM1 model with the pivot pinned a beat earlier (vi=ii): no fault, a different reading |
| M1-PIN-BAD | C > G | A pivot pin that fits no reading: TN.HARM.PIN |

## 8. In the app

Built 2026-12-12 as planned below (items 1–4); item 5 is still to come.

1. **Engine.** `src/counterpoint/tonal/`: the key plan on `ExerciseContext` (`keys`), the region reading (a Viterbi over pairs of beat readings with the two key flags, as `tools/tnm_reference.py`), the three rules, pins with `=`. Parity with the Python on the fixtures and near-misses, as for every tonal part so far.
2. **Score view.** The numerals row gains a key label where a key begins ("G:") and a stacked numeral at the pivot (I over G: IV), as Kennan prints them. The keys are read only once every beat is filled, so the row stays empty until then. The pin menu lists each reading with the keys it belongs to, then the pivots (old=new).
3. **Exercises.** Original modulating cantus KM1–KM8 in `src/library/kennan.ts`, with the plans of §4, 13–17 beats, each with a kept clean answer (the fixture models M1-KM1…KM8-MODEL; KM5–KM8 found by `--search`). In the picker, a "Modulation (Kennan ch. 5)" group; Stage I only to begin with (Q179). The solver does not search modulating exercises (with no reading until the end it cannot prune), so the kept answer is the solution shown and "leads nowhere" stays silent.
4. **Lessons.** Course B lesson 10.5: key plans, the pivot chord, the confirming cadence, cross relations at the turn; every example a fixture.
5. **Later.** 2:1, 3:1 and 4:1 (the same reading on each beat's principal vertical, `rulebook-tonal-florid.md`); modulation in three voices (Kennan p.149); the Bach florid reading (the owner's note of 2026-12-11).

## 9. Open questions

Q173–Q181 in `open-questions.md`.
