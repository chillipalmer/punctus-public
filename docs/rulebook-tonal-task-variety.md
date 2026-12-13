# Rulebook: task variety in the tonal stages (Kennan)

Status: draft 1 (2026-12-13), research. Executable twin: `tools/ttv_reference.py`. Shared contract: `fixtures/tonal-task-variety.json` (all original material, apart from the chorale tunes of section 5, which are public domain). Profile: `kennan-tonal-1to1`, unchanged. This is package P6 of the coverage plan (`coverage/plan.md`, milestone M2a): items KEN.04.07, KEN.05.05, KWB.017, KWB.019, KWB.023, KWB.027, KWB.029, KWB.051 and KWB.052A.

Markers, as in the other rulebooks: **[S]** Kennan says it; **[I]** our reading or our test where he gives none.

P6 adds no counterpoint rules. Each format reuses a stage checker and asks one more thing of the student: keep a 1:1 frame, convert one's own 1:1, imply an altered chord where a beat is marked, or treat a fermata as a phrase end that may pause.

## 0. What Kennan teaches and sets

| Source | Pages | What it says |
|---|---|---|
| Kennan | p.46, Ex.14 | "One way, though not necessarily the best way, of writing 2:1 counterpoint is to start with a 1:1 version and convert it by the addition of notes between the beats, in one voice." Devices: a passing tone between notes a third apart; a fourth "filled in with two adjacent passing tones, one of them accented"; where the 1:1 moves by step, "a leap to a chord tone can be made instead". "Care must be taken not to overuse this latter device." |
| Kennan | p.46 | "A second, and frequently preferable, approach to the writing of 2:1 counterpoint is to invent the 2:1 version directly." |
| Kennan | p.48, Ex.18 | "If there are parallel octaves or 5ths in a 1:1 version, the addition of intervening notes in a 2:1 version will not destroy the feeling of parallelism. Also, it is particularly necessary, in converting 1:1 to 2:1, to be on guard against parallel octaves that may be formed by the addition of notes." |
| Kennan | p.64, Ex.10 | "An example of satisfactory 4:1 counterpoint derived from a 1:1 version", an elaboration of Ex.2 (p.36). |
| Kennan | pp.56-59 | Chromatic notes in a given melody "are intended to be parts of the harmonic structure"; a raised note works best as the third of a secondary dominant, a lowered one as the seventh (rulebook-tonal-chromatic.md). |
| Workbook | p.15 | "Two voices; 1:1 and 2:1 with chromatic alterations. Where chromatic inflections occur and at points marked *, imply an altered harmony, in most cases a secondary dominant (dominant embellishing chord)." Some marks are in brackets, (*); in Ex.1 some beats carry a given numeral (ii6, IV, I6, vi6, V6, I). |
| Workbook | p.15 Ex.9a-b | 2:1 on a cantus with eighths, in 6/4. |
| Workbook | pp.17-18 | "Two voices; 2:1 (including chromatic alterations as desired). Where eighth notes appear in the C.F., use either a quarter note or two eighths in the added voice. At fermatas within a chorale melody, the motion may either continue or pause, most often the former." Chorale melodies: *Ein' feste Burg* (portion), *Ich steh' an deiner Krippen hier*. |
| Workbook | p.19, p.20 n. | 3:1: "At places where the C.F. has the triplet rhythm, the added voice may either take over the '1' role ... or it may continue to move in triplets." A cantus "essentially the same as that used in Exercises 7a and 7b on page 11, and the counterpoint to it here may be an elaboration of the solution there." |
| Workbook | p.22 | "Consider the possibility of imitation between the voices." |
| Workbook | pp.23-26 | 4:1 in sixteenths or eighths; chorale melodies *Freu' dich sehr, O meine Seele* and *Alle Menschen müssen sterben* (first two phrases); "Continue the lower voice, using any values desired, provided an overall rhythm of sixteenth notes is maintained" over a given opening. |
| Workbook | p.27 | The comprehensive exercise: 1:1, 2:1, 3:1 and 4:1 on cantus in mixed values (rulebook-tonal-rhythm.md). |
| Workbook | p.30 | "Two voices; conversion of 1:1 to other rhythms. In (1), write a 1:1 counterpoint to the given melody. In (2), convert (1) to a version that maintains a quarter-note rhythm, with the motion distributed between the voices as desired ... In (3), convert (1) to a version using a quarter-note triplet rhythm, in (4), to one using an eighth rhythm." |
| Workbook | p.51 | Middle voice in eighths for a chorale melody and bass (*Die goldne Sonne*); the bass may be animated. |
| Workbook | p.52 | Middle voice for trio-sonata outer voices (Bach, Organ Sonata 3): sixteenths where the others rest; imitate where possible. |

Kennan's own examples and the Workbook's given melodies are under copyright and not reproduced: Punctus uses original cantus and settings in his formats, and the chorale tunes themselves (section 5).

## 1. Chained exercises: a 1:1 frame first (TV.CHAIN)

Two of Kennan's formats start from a 1:1 counterpoint and grow a second exercise out of it: elaborating it into one florid voice (p.46, p.64, Workbook p.20 n.) and converting it into divided activity (Workbook p.30). In the Workbook the 1:1 is the student's own. In Punctus the frame is either the student's own finished Stage I work on the same cantus and side, or a given 1:1 (the kept 1:1 settings used for divided activity, `KENNAN_BASES`).

**TV.CHAIN.FRAME** (gate, not a finding of the second exercise). The frame must have no error or warning under Stage I's rules before the chain goes on. Kennan p.48 [S]: parallels in the 1:1 version are not cured by the notes added between. [I] A suggestion does not stop the chain; the frame is the student's to improve.

## 2. Elaborate a 1:1 into 2:1, 3:1 or 4:1 (TV.ELABORATE)

The florid line is judged exactly as a Stage II or III exercise (`rulebook-tonal-florid.md`, with the harmonic-rhythm rules of `rulebook-tonal-harmonic-rhythm.md`). One check is added.

**TV.ELABORATE.FRAME** (error, a task check like SU.SPOT). On every beat the florid line must still carry the frame's note, in one of two ways:

1. on the beat itself, as the beat's first note, whatever chord the beat is then read as [I] (the 1:1 note was consonant and stays so; the reading of a florid beat may prefer another chord, and the student should not lose the frame to that choice);
2. or as the beat's basis after an accented non-harmonic tone (Kennan's "two adjacent passing tones, one of them accented", p.46 [S]): a chord tone of the beat's reading, consonant with the cantus (a tritone only in a seventh chord). This is the basis of the reduce drill read the other way round (`rulebook-tonal-drills.md` §2, DR.REDUCE.BASIS_NOTE).

Its cases are those of DR.REDUCE.BASIS_NOTE:

| Case | When |
|---|---|
| not-essential | the frame note is in the beat, but as a non-harmonic tone or a dissonance |
| octave | the beat has the frame note's pitch class in another octave |
| absent | the beat does not sound the frame note |

[I] The final must be the frame's final, in the same octave: elaborating keeps the frame's register.

What Kennan warns about is left to the stage checker, which already reports it: parallels formed by the added notes (TN2.PARALLEL, TN2.PARALLEL.OFFBEAT, p.48), too much chord outlining (TN2.LINE.ARPEGGIO, p.46).

## 3. Convert one's own 1:1 into divided activity

Workbook p.30 is Stage V (`rulebook-tonal-divided.md`) with the student's own 1:1 as the basis, at each pulse in turn: quarters (2), triplets (3), eighths (4) in its 4/2. Nothing is added to the checker: `tnd_reference.py` with the frame as the basis. The chain gate of §1 applies (and `tnd_reference.py` refuses an unclean basis).

## 4. Imply an altered harmony at a marked beat (TV.MARKED)

A diatonic cantus (Stage I or II) with some beats marked *. The exercise is chromatic (`rulebook-tonal-chromatic.md`): the student may use chromatic notes, judged by Kennan's ch.5 rules.

**TV.MARKED.ALTERED** (error). The best reading of a marked beat must be an altered chord: an applied chord (V/x, V7/x, vii°/x, vii°7/x, viiø7/x) or the Neapolitan. Kennan's "in most cases a secondary dominant" [S] names the usual answer, not the only one [I]. A bracketed mark, (*), is optional in the Workbook; the app's exercises use only plain marks, so every mark is required.

[I] Marks are placed only where a clean answer exists with a secondary dominant on the marked beat (found by search; the kept answer shows one). A mark is never on the first beat, the last beat or the cadence's dominant.

Where the cantus itself has a chromatic note ("where chromatic inflections occur"), the existing chromatic exercises already ask for it: the note must be explained (TN.CHROM.*). Marked exercises add the other half of the Workbook's format.

## 5. A chorale tune as the cantus (TV.FERMATA)

**Owner's decision (2026-12-13):** traditional chorale tunes may be the cantus in Kennan's chorale exercises. The tunes only, never Bach's harmony; tunes Bach wrote himself are left out (so *Ich steh' an deiner Krippen hier*, whose best-known melody is Bach's own, BWV 469, is not used).

**Source.** The tune as it stands in the soprano of a Bach four-part setting, from Craig Stuart Sapp's Humdrum edition of the 371 chorales (`craigsapp/bach-370-chorales`; reuse permission as recorded in `bach-chorales.md` §1). The soprano of a chorale setting is the congregation's tune; each tune used here predates Bach (composer and date in the library). Only the soprano is taken. Two consecutive phrases are used, ending on the tonic, as the Workbook uses "first two phrases" or a "portion".

**The exercise** is a freer-rhythm exercise (`rulebook-tonal-rhythm.md`): the cantus in quarters, half notes and some eighths on a pulse grid, the counterpoint at 2 (2:1, eighths) or 4 (4:1, sixteenths) notes a beat. "Where eighth notes appear in the C.F., use either a quarter note or two eighths" (Workbook p.17 [S]) is what the freer-rhythm checker already allows: the counterpoint may hold a note across pulses, and the pulse is kept between the voices.

**TV.FERMATA.PAUSE** (no finding; an exemption). "At fermatas within a chorale melody, the motion may either continue or pause, most often the former" (Workbook p.17 [S]). On a beat that a fermata note sounds on, a pulse without a new note in either voice is a pause, not a TND.PULSE.GAP.

**TN.CAD.INTERIOR at the fermata** (warning, as in `rulebook-tonal-harmonic-rhythm.md`). A fermata ends a phrase (Kennan ch.18, pp.250-251 [S]: "the fermata ... was used to mark the last note of each phrase in the original form of the chorale"), so each fermata but the last is an interior phrase end and needs a cadence: V to I, V to vi, or a half cadence on V in root position. [I] Read from the numerals the freer-rhythm checker gives the beats.

## 6. Parameters

| Name | Default | Source |
|---|---|---|
| frame gate | no error or warning | p.48 [S]; suggestions allowed [I] |
| frame final | same octave | [I] |
| altered chords | applied chords and N | Workbook p.15 [S], ch.5 vocabulary |
| fermata pause | allowed on the fermata's beats | Workbook p.17 [S] |
| interior cadence severity | warning | as TN.CAD.INTERIOR |

## 7. Not modelled (left for later)

* **Triplets in the cantus** (Workbook p.19, KWB.019): the freer-rhythm grid holds one pulse a beat, so a cantus that changes between duple and triple division needs a grid of 6 or 12 pulses, as the mixed-figure stage uses. Not built here.
* **A given opening in any values** (Workbook p.26, KWB.023): the mixed-figure stage (VI) with the opening beats locked. Not built here; the melody package lists the same leftover.
* **4:1 answers on mixed-value cantus** (Workbook p.27, KWB.027): still unfound by search (M1 leftover).
* **Imitation** (Workbook p.22): suggested in the lesson text only.
* **Middle voice on a chorale melody and bass** (Workbook p.51) and **trio-sonata middle voice** (p.52): the bass of *Die goldne Sonne* and the outer voices of Organ Sonata 3 are Bach's, used in a different number of voices or under rules Bach fails (no Bach three-voice passage passes Kennan cleanly, `bach-three-voice-vs-kennan.md`). The format already exists on original material (Kennan three voices, middle kind). Bach's own material waits for the Bach florid mode.
* **More chorale tunes and 4:1**: the search found no clean 2:1 with an interior cadence for *Ein feste Burg*, *Freu dich sehr*, *Alle Menschen müssen sterben*, *Was Gott tut*, *Wer nur den lieben Gott* (first two phrases), and no 4:1 for any tune. A tune is offered only with a kept answer, so these wait for a better search or another pair of phrases.
* **Given numerals at some beats** (Workbook p.15 Ex.1): the chord pins already do this in Stage I.

## 8. Exercises (for the app)

* **Elaborate a 1:1** (tonal "Elaborate a frame" task, now on): into 2:1. The frame is the given 1:1 (KENNAN_BASES) where a kept elaboration exists (K1, K2, K4, K9), or the student's own finished Stage I on that cantus, which must have no error or warning (TV.CHAIN.FRAME) and must leave a clean 2:1 (checked by the solver before the exercise opens). The frame's notes are entered and locked on the beats, as in the modal elaborate exercise, so the student writes the notes between; TV.ELABORATE.FRAME is in the checks for an unlocked frame. 3:1 and 4:1 elaborations are left for later.
* **Convert your own 1:1** (Stage V, divided activity, "Basis: Mine"): the basis is the student's own clean Stage I work on that cantus, at 2, 3 or 4 notes a beat. There is no kept answer for an own basis.
* **Imply altered harmonies**: Stage I on eight original diatonic cantus (K1, K3-K8, K10) with one marked beat each, the mark shown as * over the cantus, each with a kept answer.
* **Chorale tunes**: 2:1 below two phrases of four tunes (*Nun lob, mein Seel, den Herren*, Kugelmann 1540; *Nun danket alle Gott*, Crüger 1647; *Werde munter, mein Gemüte*, Schop 1642; *Jesus, meine Zuversicht*, Crüger 1653), fermatas shown, in the freer-rhythm group, each with a kept answer.
* A paragraph each in the Stage II, V and chromatic lessons.

## 9. Fixtures

`fixtures/tonal-task-variety.json` is checked by `python3 -I tools/ttv_reference.py fixtures/tonal-task-variety.json`, part of `npm run oracle` and CI. The builder is in the project files (`punctus/tools/task-variety/build_fixtures.py`).

| Id | Kind | Expect |
|---|---|---|
| TV-CHAIN-K1 | chain | clean |
| TV-CHAIN-K1-FAULT | chain | TV.CHAIN.FRAME beat 3 |
| TV-ELAB-K1-2 | elaborate | clean |
| TV-ELAB-K2-2 | elaborate | clean |
| TV-ELAB-K4-2 | elaborate | clean |
| TV-ELAB-K9-2 | elaborate | clean |
| TV-ELAB-K1-OCTAVE | elaborate | TN.MEL.INTERVAL beat 9, TV.ELABORATE.FRAME beat 9 |
| TV-ELAB-K1-OTHER | elaborate | TV.ELABORATE.FRAME beat 1, TV.ELABORATE.FRAME beat 2, TV.ELABORATE.FRAME beat 3, TV.ELABORATE.FRAME beat 4, TV.ELABORATE.FRAME beat 7, TV.ELABORATE.FRAME beat 9 |
| TV-ELAB-K2-NHT | elaborate | TV.ELABORATE.FRAME beat 4 |
| TV-CONV-K1-2 | convert | clean |
| TV-CONV-K1-FAULT | convert | TV.CHAIN.FRAME beat 3 |
| TV-MARK-K1 | marked | clean |
| TV-MARK-K3 | marked | clean |
| TV-MARK-K4 | marked | clean |
| TV-MARK-K5 | marked | clean |
| TV-MARK-K6 | marked | clean |
| TV-MARK-K7 | marked | clean |
| TV-MARK-K8 | marked | clean |
| TV-MARK-K10 | marked | clean |
| TV-MARK-K1-DIATONIC | marked | TV.MARKED.ALTERED beat 5 |
| TV-MARK-K6-DIATONIC | marked | TV.MARKED.ALTERED beat 7 |
| TV-CHOR-NUNLOB | chorale | clean |
| TV-CHOR-NUNDANKET | chorale | clean |
| TV-CHOR-WERDE | chorale | clean |
| TV-CHOR-JESUS | chorale | clean |
| TV-CHOR-NUNLOB-PAUSE | chorale | clean |
| TV-CHOR-NUNLOB-PAUSE-UNMARKED | chorale | TND.PULSE.GAP beat 11 |
| TV-CHOR-NUNLOB-WEAK | chorale | TN.CAD.INTERIOR beat 11 |

Each fixture also pins the analysis (the numerals read), so a change to the harmony reading shows up here.

## 10. Open questions

Q270-Q276 in `open-questions.md`.
