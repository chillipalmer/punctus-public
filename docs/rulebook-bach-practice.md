# Counterpoint rulebook: Bach practice

Status: draft 1 (2026-12-11), research only. An experiment (Q131): a profile sourced from a measurement of Bach rather than a book. Executable twin: `tools/bach_reference.py`. Shared contract: `fixtures/bach-practice.json` (22 fixtures). Profile id: `bach-practice`, shown to the student as "Bach practice" (Q137), a delta on `kennan-tonal-1to1`. Nothing in the app changes until the project owner has reviewed this.

Kennan's tonal method is built on the counterpoint of the late Baroque, above all Bach's. Some of its rules are exercise devices that keep a beginner's lines simple; others describe the style. This profile keeps every rule Bach's own two- and three-voice writing bears out and relaxes the ones he breaks as a matter of course, so a student can choose "write like Bach" in the rule selector and see the difference from Kennan's classroom rules setting by setting.

Scope agreed with the project owner (2026-12-11): a rule-selector preset sourced from a corpus study, research first (this document, the checker, fixtures from real Bach passages), the app after review.

## 1. Source: a measurement of 48 movements

The source is not a book but a measurement of Bach's music: every two- and three-voice movement in the project owner's Bach corpus (repository `chillipalmer/Bach-corpus`, branch `phase1/bulk`) whose encoding is graded A for accuracy and voice separation.

| Set | Movements | Bars |
|---|---|---|
| Three voices (28) | Sinfonias 1–7, 9–11, 15; WTC I Fugues 2, 3, 6, 11, 13, 15, 21; WTC II Fugues 1, 4, 11–15, 18; Musical Offering, Ricercar a 3; Art of Fugue, Contrapunctus 8 | 1,856 |
| Two voices (20) | Inventions 1–15 (BWV 772–786); WTC I Fugue 10; Art of Fugue, Canons alla Ottava, alla Decima, alla Duodecima, and in augmentation in contrary motion | about 900 |

Each movement was read note by note from the corpus's canonical event tables and compared against the rules of Kennan's profile, at two levels: every attack point (the surface) and the notes sounding at each beat (the beat level, a quarter in 4/4, a half in 2/2, a dotted value in compound metre). Dissonances were sorted into Kennan's non-harmonic types. The full reports, with bar numbers for every case, are kept in the project folder (`research/bach-kennan/`); the analysis script is not part of this repository.

Two cautions. Voice identity comes from the encodings' spines, so a few crossings and unisons may be editorial. Leading-tone and six-four counts depend on a local key finder and are heuristic (I).

## 2. What Bach confirms (kept exactly as Kennan)

| Rule | Bach | |
|---|---|---|
| Parallel 5ths/8ves, adjacent notes and beat to beat | 4 parallel and 11 contrary cases between adjacent notes in 1,856 three-voice bars, mostly broken-chord figuration; in two voices only WTC I/10 bb.19–20 and 38–39 (a deliberate octave doubling). 46 beat-to-beat cases, clustered in descending sequences (WTC II/15 bb.17–20, 35–37; AF8 bb.89–90) | Kept (Q136 asks about sequences) |
| d5→P5 involving the bass | 0 in three voices; all 6 two-voice cases are against a broken pedal | Kept |
| Doubled leading tone | 0 | Kept |
| Non-harmonic tones of Kennan's kinds | About 98.5% (three voices) and 97.9% (two voices) of all dissonances | Kept |
| Third present within the phrase | 45 of 1,284 consonant three-voice beat chords lack one (3.5%), nearly all at cadence arrivals | Kept |
| All voices seldom move in short values together (p.145) | 0.8% of pulse slots | Kept |
| Similar motion into a perfect interval on the beat, outer voices | 18 cases in 1,856 bars, several a bass octave leap within one chord | Kept (Q136) |
| The leading tone at the final cadence | Rises, or the piece closes over a tonic pedal | Kept |

## 3. Settings that change

| Setting | Kennan (`kennan-tonal-1to1`) | Bach practice | Evidence |
|---|---|---|---|
| Both voices leap at once (`CP1.LEAP.SIMULTANEOUS`) | Warning | Off | 302 cases, 33 per 100 bars, in 18 of 20 two-voice movements (BP-I13-20, BP-AF-OCT-48) |
| Repeated note (`TN.MEL.REPEAT`) | Error ("would alter the intended rhythmic ratio", p.38) | Suggestion | Every voice repeats: top 4.6, middle 4.7, bass 2.1 per 100 moves in three voices (BP-W2-4-30, BP-W2-11-42, BP-I5-26) |
| Unison between voices (`CP1.VERT.UNISON_INTERIOR`, `T3.VERT.UNISON`) | Warning (provisional, Q7) | Suggestion | 221 unisons in 27 of 28 three-voice movements, 12 per 100 bars (BP-W2-4-33) |
| Crossing (`TN.CROSSING`, `T3.CROSSING`) | Error "for the time being" (p.38) | A crossing of one beat: suggestion. Two beats or more: error | 80 crossings in 22 of 28 movements, 1.1% of the time, every one brief (BP-3V-BRIEF-CROSS, BP-3V-LONG-CROSS) |
| Leading tone of a mid-phrase dominant (`TN.LT.RESOLUTION`) | Error unless it rises | Suggestion in an upper voice away from the final cadence | Upper voices rise in 66 of 104 V→I in three voices (else leap up 19, fall 17, held 8) and 7 of 16 in two voices (BP-LT-INNER; T1-14-LT stays an error) |
| Parallel thirds/sixths in a row (`CP1.IMPERFECT.RUN`) | Warning after 4 (p.37) | Warning after 6 | Longest beat-level runs in 48 movements: 5 ten times, 6 four times, 7 once, 12 once (Invention 14 b.16) (BP-RUN-6, BP-RUN-7) |
| Ambitus (`MEL.RANGE.AMBITUS`) | Warning | Suggestion | Median ambitus 31 semitones in the bass, 25.5 middle, 23.5 top |
| Lines of the added voices in three voices (`MEL.LEAP.RUN`, `MEL.LEAP.RECOVERY`, `MEL.STEPWISE.SHARE`) | As two voices; the `harmonic_bass` toggle already frees the bass (Q130) | Suggestion in every added voice | Three-voice surface leap shares: bass 35.3%, middle 27.0%, top 30.8%; the top leaps almost as much as the bass |

Everything else is Kennan's profile unchanged, including `harmonic_bass` (on). Of the 111 Kennan fixtures in the other files, 10 are judged differently (`python3 -I tools/bach_reference.py --sweep`), and each difference is one of the rows above.

## 4. Candidates not changed

Bach breaks these too, but the evidence is mixed or the rule protects something a student needs. Each is an open question.

* **Melodic intervals** (`TN.MEL.INTERVAL`): 177 errors (augmented 4ths, leaps beyond the octave) and 519 warnings (sevenths, diminished leaps) in three voices. Many are across rests or between phrases, where a voice is really two lines; a fair count needs phrase detection (Q135).
* **Sevenths** (`TN.SEVENTH.RESOLUTION`): 81 not resolved by step in the same voice, mostly by transfer to another voice or after a delay (Q135).
* **Ranges** (Ex.22): 10% of bass notes fall outside Kennan's vocal ranges. Bach writes for keyboard; the vocal ranges keep exercises singable (Q135).
* **Beat-to-beat parallels in sequences** and **direct octaves by a bass octave leap** (Q136).
* **Spacing** (`CP1.SPACING.WIDE`) and six-four uses: not measured reliably enough.

## 5. How a finding is judged

`tools/bach_reference.py` runs the Kennan checker for the stage (`tn`, `tn2`, `tn4`, `tnd` or `t3`) and re-judges what it finds:

1. The severity table (§3) applies by rule id, in every stage that reports the rule.
2. A crossing is brief when the same pair of voices is not crossed on the beat before or after.
3. A leading-tone finding is freed when it is in an upper voice (not the lowest sounding voice) and not on the penultimate beat (the final cadence).
4. `CP1.IMPERFECT.RUN` is computed again with a limit of 6 (two voices, note against note, where the Kennan checker runs it).

The implied harmony is read under Kennan's costs, so both profiles see the same chords (Q132).

## 6. Fixtures

`fixtures/bach-practice.json` holds 22 fixtures, each with Kennan's findings (`expectKennan`) and Bach practice's (`expect`):

* 11 taken by id from the Kennan files: the 10 the sweep changes, and T1-14-LT (final-cadence leading tone, unchanged).
* 6 reductions of real Bach passages (WTC II/4 bb.30–31 and 33–34, WTC II/11 bb.42–44, Invention 13 bb.20–21, Invention 5 bb.26–27, Canon alla Ottava bb.48–50). Each is the principal vertical of each beat (every voice's first chord tone; ornaments and passing notes removed) and a fragment, so no opening or cadence rules apply. Each has a Kennan error or warning and none under Bach practice (suggestions only).
* 5 original fixtures for the boundaries: leading tone, the 6 and 7 runs, brief and long crossing.

`npm run oracle` now runs it.

## 7. In the app

Built 2026-12-11 after the project owner's review:

1. `src/counterpoint/profiles/bach-practice.json` (0.1.0): a delta on `kennan-tonal-1to1` with the severities of §3. The two placed cases are cases of their rules: `TN.CROSSING` case `brief` and `TN.LT.RESOLUTION` case `inner`. Every tonal engine reports these at Kennan's severity and `tonal/practice.ts` judges them again after the reading, as §5 does, so a profile without the cases keeps Kennan's severity.
2. Three voices: `PROFILES_3V["bach-practice"]` in `three/params.ts` is Kennan's with `unison` and the added voices' line rules (`line_relax`, now read on the tonal path too) at suggestion, and a new `crossing_brief` setting.
3. `isTonalProfile` follows `basedOn`, so Bach practice offers every tonal exercise, two- and three-voice; Workspace puts the chosen profile on the exercise as for every profile.
4. Settings lists "Bach practice" after Kennan's profile, marked experimental, and shows how it differs from Kennan's profile.
5. Tests: `src/counterpoint/tonal/bach.test.ts` runs the 22 fixtures through the app's engines under both profiles (44 checks); `tests/e2e/bach.spec.ts` checks a repeat under each.

Not done yet: rows in the student's rule selector. The selector compares the modal species profiles only; a tonal family (Kennan and Bach practice) would need its own scope there.

## 8. Open questions

Q131–Q137 in `open-questions.md`.
