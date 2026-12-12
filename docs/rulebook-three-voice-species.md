# Counterpoint rulebook: three voices, species 2 to 5 (Fux)

Status: draft 1 (2026-12-10), research only. Executable twin: `tools/t3s_reference.py`. Shared contract: `fixtures/three-voice-species.json` (80 fixtures). Profiles: `fux-literal` and `strict` (modal, after Fux). Each profile follows its own source (the project owner's rule, 2026-12-09). Builds on `rulebook-three-voice.md` (note against note) and on the two-voice rulebooks for each species.

Citation and claim-type tags (S, S-ed, S-ex, E, I, P, U): see `source-review.md` §1. "Fux" is the *Gradus ad Parnassum* (1725) in Alfred Mann's translation, *The Study of Counterpoint* (1965), Part II chs.2–5.

Scope agreed with the project owner (2026-12-10): **Fux's species 2–5 in three voices**, research first, then the app. Kennan's later three-voice exercises follow as their own milestone (§9).

## 1. Sources read

| Source | Pages | What it gives |
|---|---|---|
| Fux/Mann ch.2 | pp.86–89 | Half notes against whole notes. Recall the two-voice rules of the species and the triad of ch.1 (p.86). One licence: "a half note may, for the sake of the harmonic triad, occasionally make a succession of two parallel fifths acceptable—which can be effected by the skip of the third" (p.86, Fig.120). Ligatures appear in the final cadences of all three D-mode examples, "where ... either a bad unison or an empty sounding octave would have resulted from using plain half notes" (pp.87–88); the major third in the final chord where the fifth would make fifths (p.88). The half notes "always concordant with the two whole notes" (p.88). Figs.121–129. Bach-era marginal note: "the downbeat should always have full chords, the upbeat may have scanty ones" (p.87). |
| Fux/Mann ch.3 | pp.89–93 | Quarters against whole notes. The quarters concur with two whole notes; "the greatest attention" to the downbeat (p.90); "whenever you cannot use the harmonic triad on the first quarter ... use it on the second or third quarters" (p.90). Figs.130–133. Mann's notes: Fig.132 bar 10 has a lower neighbour (returning note), "ordinarily, according to the rules of Fux" avoided (n.2 p.92); the whole-note part "should, if possible, contain only notes consonant with the cantus" (n.4 p.92). Fig.134 mixes quarters, halves and whole notes, with a whole note in the next-to-last bar of the half notes (n.4 p.93). |
| Fux/Mann ch.4 | pp.94–103 | The ligature. The two-voice treatment "is not changed ... and should be strictly followed"; the third voice takes the consonance it would have without the ligature (p.94, Figs.135–137); Fig.138, the ligatures removed, is faulty (fifths in a row), and "in measures containing dissonant syncopations the essential part is the upbeat" (Mann n.1 p.95). A dissonance resolving to a fifth is more acceptable than one resolving to an octave (p.97). Fig.141 bar 3: a dissonant first note of the ligature is correct over a held bass, a pedal point (pp.98–99, Fig.142). Fig.141 bar 6: a seventh with the octave accepted in exercises (p.99). Fig.144: a whole bar of rest in the bass; better, another voice takes the bass for that bar and "from it one has to reckon" (p.100, Fig.145). Fig.151: the opening's hidden fifths between alto and soprano "should be avoided" (p.102, Fig.152; Mann n.7 p.103), remedied by a rest (Fig.153); the bass's rest in bar 6 "where I couldn't find any other possibility of continuing the series of ligatures" ("Well done", p.103). Figs.141, 143–151. |
| Fux/Mann ch.5 | pp.104–106 | Florid counterpoint. "How the concord with the two other voices ... is to be treated you will know ... from the three part exercises which we have done so far" (p.104). Figs.154–159. |

The OCR of Part II is kept in the project folder, not in the repository. Mann's chapters 2–5 are PDF pages 47–57 of the upload (PDF page N holds Mann pp.2N−6 and 2N−5).

## 2. Fux's figures and the encoding

Taken from Mark Gotham's CC0 encoding (`II/II-Solutions.mxl`), as for the first species: Figs.121–129 (second species), 130–133 (third), 134 (mixed values), 141, 143, 144, 146–151 (fourth) and 154–159 (fifth); Gotham's numbering is Mann's. On 2026-12-10 every one was checked against Mann's printed pages [S-ex]. Two encoding slips were found and are corrected in the fixtures:

* Fig.125, middle voice, bar 4: the scan reads G3 E3 (Gotham E3 G3).
* Fig.126, lower voice, last bar: a whole note E3 (Gotham a half note and a half rest).

One staff in the scan carries a modern treble clef pasted over Mann's soprano clef (Fig.151, middle voice): read in the soprano clef, bars 1 and 6 are F3 and G3, as Gotham has them and as Fux's text requires ("the second and third parts start on the same tone", Mann n.7 p.103).

Not encoded by Gotham, and not used here: Fux's demonstrations Figs.120 (encoded by hand from the scan as a fragment), 135–140, 142, 145, 152–153.

Fux's figures are the floor for both profiles: under `fux-literal` none raises an error or a warning, except the hidden fifth Fux finds himself in Fig.151 (§6); under `strict` none raises an error.

## 3. The model

* Three written parts, `upper`, `middle`, `lower`. One holds the cantus; one **moving voice** carries the species (half notes, quarters, ligatures, or florid values); the other added voice is in whole notes, like the cantus.
* A **vertical** is taken at every attack of any voice, on a grid of eighths. The bass of a vertical is its lowest sounding note (voices may cross, as in the first species).
* **Reckoned from the bass** (Fux p.71, p.100): the fourth is consonant between two voices when a third voice sounds below both. The tritone between two voices above the bass is treated the same way, as in the first species (`T3.VERT.UPPER_TRITONE` reports it where the profile asks). `fs_reference.classify_over` implements this; the two-voice species checkers take the third voice as a `floor` argument and use it only for this.

The checker has three layers:

1. **The moving voice against each whole-note voice**, by the two-voice checker of its species (`ss`, `ts`, `s4`, `s5_reference`) with the floor above. Dissonance treatment, suspensions, the cambiata, accented and near perfects, and the species' rhythm rules come from here, unchanged. Findings about the line itself (`MEL.*`, `CP1.MODE.*`, `CPn.MEL.*`, `CPn.RHYTHM.*`, `CP5.EIGHTH.*`, `CP5.TIE.*`, `CP4.SYNC.SHARE`, `CP4.SYNC.BROKEN_RUN`) are taken once, from the pair with the cantus. The two-voice opening, closing, cadence, spacing, crossing, overlap, climax, cross-relation and perfect-motion rules (`CP1.CLOSE.*`, `CP1.CAD.*`, `CPn.CAD.*`, `CPn.OPEN.*`, `CP1.SPACING.*`, `CP1.CROSSING.*`, `CP1.OVERLAP`, `CP1.MOTION.*`, `CP1.CLIMAX.*`, `CP1.CROSS_RELATION.*`, `CP1.PERFECT.*`, `CP1.LEAP.SIMULTANEOUS`, `CP1.BATTUTA`) and the two-voice unison rules are left to layer 3.
2. **The whole-note added voice as a line**, by the first-species line rules, as in `t3_reference`.
3. **Three-voice rules on every vertical**, as in `t3_reference`, with Fux's licences for these species (§4).

## 4. Rules

### 4.1 From the note-against-note rulebook, on every vertical

`T3.PERFECT.PARALLEL` (any two voices, between successive verticals), `T3.PERFECT.DIRECT` (by pair: outer, upper, inner; free into the final chord), `T3.CROSS_RELATION`, `T3.OVERLAP`, `T3.CROSSING`, `T3.VERT.UPPER_TRITONE`, `T3.OPEN.*`, `T3.CLOSE.*`, `T3.CAD.CLAUSULA`, `T3.CAD.LEADING_TONE`, with the severities of `rulebook-three-voice.md` §5. Two changes of reading:

* `T3.VERT.UNISON` is judged on downbeats; weak-beat unisons keep the two-voice species rules (for example `CP2.UNISON.WEAK_EXIT`).
* `T3.VERT.DISSONANT` is judged here only between the two whole-note voices, at every vertical, reckoned from the bass of that vertical. The moving voice's dissonances are judged by layer 1.

The opening: the lowest note of the first vertical is the final and the others stand a unison, third, fifth or octave above it; a moving voice that enters after a rest in bar 1 is judged against the lowest note of that bar (or, below it, must sound the final) [S-ex: Figs.121–159].

### 4.2 Second species

| Rule | Severity | What it checks | Basis |
|---|---|---|---|
| `CP2.*` (layer 1) | as two voices | Dissonant downbeats, weak dissonances by skip, accented perfects, the weak-beat unison | Fux p.86 [S] |
| `CP2.PERFECT.ACCENTED` | `accented_perfects` | Fifths or octaves on successive downbeats, **saved by a skip of a third or more inside the bar** (`accented_save_leap` 3; two voices: 4). Also judged where the second downbeat is reached by similar motion from the weak beat, which the two-voice checker leaves to the hidden-perfect rule | Fux p.86, Fig.120 [S] (Q112) |
| `T3S.LIGATURE.PLACE` | error | A ligature (tie) in the half notes, allowed only into the next-to-last bar (`ligature_bars`) | Fux pp.87–88, Figs.121–123, 126–128 [S] (Q115) |
| `T3S.LIGATURE.RESOLUTION` | error | A dissonant ligature resolves down by step | Fux p.94 (the two-voice ligature) [S] |
| `T3.TRIAD.SHARE` | suggestion | Fewer than 40% of interior downbeats hold the full triad | p.87 marginal note; Fux's lowest 4/9 (Fig.121) [P] (Q120) |

### 4.3 Third species

| Rule | Severity | What it checks | Basis |
|---|---|---|---|
| `CP3.*` (layer 1) | as two voices | First quarter consonant; passing notes; the third-quarter dissonance as a passing note only; the cambiata | Fux p.90 [S] |
| `CP3.VERT.WEAK_DISSONANCE` | error | A dissonant neighbour on a weak quarter, except a **lower** one (`dissonant_neighbour` "lower"; two-voice fux-literal: none) | Fig.132 bar 10, Mann n.2 p.92 [S-ex] (Q119) |
| `T3.TRIAD.SHARE` | suggestion | Fewer than half the interior bars hold the full triad on one of the first three quarters | Fux p.90 [S] [P] |

### 4.4 Fourth species

| Rule | Severity | What it checks | Basis |
|---|---|---|---|
| `CP4.*` (layer 1) | as two voices | Preparation, resolution down by step, suspension kinds, fifths round a suspension, the chain of ligatures | Fux p.94 ("not changed ... strictly followed") [S] |
| (licence) | – | A dissonant first note of the ligature is accepted over a **held bass** (the whole-note voice keeps its pitch across the bar line): `pedal_ligature` | Fux pp.98–99, Figs.141–142 [S] |
| `T3S.SYNC.REST` | `sync_rest` | A rest that breaks the chain of ligatures | Fux p.103, Fig.151 bar 6, Fig.153 [S] (Q116) |
| `T3S.SYNC.OPEN_BAR_REST` | `open_bar_rest` (suggestion) | A whole bar of rest at the beginning; better, another voice takes the bass for that bar | Fux p.100, Figs.144–145 [S] (Q116) |
| `T3.TRIAD.SHARE` | suggestion | Fewer than 30% of interior bars hold the full triad on the second half (the essential part) | Mann n.1 p.95; p.102 "impossible to have a harmony perfect in all parts"; Fig.141 3/9 [P] |

### 4.5 Fifth species

Layer 1 with `s5_reference` (Fux p.104: nothing new). `T3.TRIAD.SHARE` (half the bars, on the downbeat, or on the second half after a ligature).

### 4.6 Licences in every species

| Rule | Severity | What it checks | Basis |
|---|---|---|---|
| `T3S.CAD.DIM_FIFTH` | `cadence_dim_fifth` | The moving bass resolves its last dissonance onto the leading tone a semitone below the final, a diminished fifth below a whole note (the two-voice resolution or weak-dissonance finding is replaced by this one) | Figs.123, 144, 151, 156 [S-ex] (Q117) |
| `T3.CAD.CLAUSULA` | `clausula_bass_step` when the bass steps down to the final; error otherwise | No pair of voices closes by contrary steps onto the final | Fig.125 (mode on E, cantus in the bass, closing on the fifth and the major third) [S-ex] (Q114) |
| `CP1.MODE.FICTA_NONCADENTIAL` | `ficta_step_up` when the raised note rises a semitone | A raised note inside the line, as Fux writes it (C♯ to D, G♯ to A) | Figs.130, 131, 133, 154, 155, 158, 159 [S-ex] (Q118) |
| `T3S.WHOLE.PEDAL_PASSING` | `pedal_passing` | Over a bass held for three bars, the other whole-note voice passes by step through a dissonance with it, as in the third species; otherwise `T3.VERT.DISSONANT` | Fux p.98, Fig.142 bar 4; Mann n.3 p.98 [S] (Q260, `fux-leftovers.md` §2.3) |
| `T3S.WHOLE.FOURTH` | `whole_fourth` | The two whole-note voices a fourth apart on a downbeat, consonant only while the moving voice lies below | Mann n.4 p.92 [S-ed] (Q121) |
| `T3.VERT.DISSONANT` | error | The two whole-note voices dissonant at a vertical, reckoned from its bass | Fux p.88 [S] |

## 5. Profile settings

`ParamsS` in `t3s_reference.py`, holding the note-against-note settings (`t3`, `rulebook-three-voice.md` §5), the two-voice species profile that judges layer 1, and these named toggles:

| Setting | fux-literal | strict |
|---|---|---|
| two-voice species profile | fux-literal | strict-fux-2v |
| `accented_save_leap` (second species) | 3 | 3 |
| `dissonant_neighbour` (third species) | lower | lower |
| `floor_tritone` | yes | yes |
| `ligature_bars` | next-to-last | next-to-last |
| `sync_rest` | off | suggestion |
| `open_bar_rest` | suggestion | suggestion |
| `pedal_ligature` | yes | yes |
| `pedal_passing` | off | warning |
| `cadence_dim_fifth` | off | warning |
| `clausula_bass_step` | suggestion | warning |
| `ficta_step_up` | suggestion | (warning, unchanged) |
| `whole_fourth` | off | suggestion |
| `triad_share` (species 2, 3, 4, 5) | 0.4, 0.5, 0.3, 0.5 | same |

Strict keeps the two-voice line warnings of its species (Fux's three-voice lines leap like a harmonic bass), so Fux's figures carry warnings there but no errors, as in the first species.

## 6. Fixtures

`fixtures/three-voice-species.json` (80), built by a script kept in the project folder (`tools/three-voice/t3s_fixtures.py` there); expected findings were reviewed by hand.

* `X-FUX3-FIG121` … `X-FUX3-FIG159`: Fux's 28 settings under fux-literal and again under strict (`-STRICT`). Under fux-literal the only warning is Fig.151's opening hidden fifth between the upper voices, which Fux corrects himself (Figs.152–153).
* `T3S2-FIG120` (Fux's demonstration, no finding) and `T3S2-FIG120-TWO-VOICE-RULE` (the same with the two-voice saving leap: an error).
* `T3S2-*`, `T3S3-*`, `T3S4-*`, `T3S5-*`: one fault each on Fux's figures (parallel and accented fifths, dissonances on the beat and off it, a ligature out of place or resolving up, a dissonant third quarter, an upper neighbour, parallel octaves between the whole notes, an unprepared ligature or one resolving up, Fig.141 without the pedal licence, a florid suspension resolving up), and two fragments contrasting the fourth between upper voices with the fourth above the bass.
* `T3S-M-*`: the three-voice frame (opening bass, minor third at the close, no clausula, a downbeat unison).

`npm run oracle` and CI run `python3 -I tools/t3s_reference.py fixtures/three-voice-species.json`.

Fig.134 (quarters, halves and whole notes together) is not in this set: see `rulebook-three-voice-mixed.md` and `fixtures/three-voice-mixed.json` (Q113).

## 7. Open questions

Q112–Q121 in `open-questions.md`, each with a default the checker already uses.

## 8. In the app

1. **Exercises** (`src/library/threeSpecies.ts`): every modal cantus with the cantus in each voice, as for the first species, and for each a choice of species (II–V) and of the added voice that moves; the other added voice is written in whole notes. Ids `<cantus>-3v-<cantus part>-s<species>-<moving part>`. The moving voice starts as the two-voice exercises of its species do (a half rest, a quarter rest in the third species, and one whole note at the end). An exercise is offered where Punctus keeps an answer or Fux wrote a setting.
2. **Editing**: the moving voice is edited with the two-voice species commands (values in the fifth species, ties, the opening rest); in the second and third species a tie may be written into a downbeat, for the cadence ligature, and `T3S.LIGATURE.PLACE` judges where it goes. The whole-note voice takes pitches only. The score marks the moving voice (`context.movingVoiceId`).
3. **Engine** (`src/counterpoint/three/species.ts`): a port of `t3s_reference.py` calling the two-voice species engines with the floor voice (`classifyOver` in `music/intervals.ts`, an optional last argument of `analyse2`–`analyse5`). It agrees with the reference on the 80 fixtures and on 600 generated near-misses (`species.test.ts`). The two-voice checkers are given the exercise's own fragment flag; an exercise not yet finished is judged as unfinished by each of them, as in two voices (both the reference and the port, 2026-12-10). A motion's finding spans the two bars it moves between; the engine names the bar it arrives in.
4. **Solver** (`src/counterpoint/three/solveSpecies.ts`): the whole-note voice first (the student's if written, else note-against-note answers of `solve.ts` or kept ones), then the moving voice in a fixed rhythm per species (the fifth species from `fifth/rhythms.ts`), depth first, a branch dropped as soon as the bars before the current one raise an error or a warning; with no answer after an opening rest it tries again without one. Each offered exercise keeps one answer, clean under fux-literal and strict (`src/library/threeSpeciesAnswers.ts`, generated by this solver under strict, then checked under fux-literal). 359 of the 360 exercises have one; the search found none for `punctus-g1-3v-middle-s5-lower`, which is not offered.
5. **Models**: Fux's 28 figures (`src/library/threeSpeciesModels.ts`) beside the matching exercise, read-only.
6. **Rule selector**: `sync_rest`, `cadence_dim_fifth`, `ficta_step_up`, `clausula_bass_step` and `whole_fourth` on the "Three voices" page (the settings where fux-literal and strict differ). A student's changes to a species' two-voice settings apply to the moving voice too.
7. **Lessons**: Unit 13 lessons 13.2–13.5, one per species, on Fux's figures and one changed bar each.

## 9. Later milestones (not in this scope)

* Fig.134's mixed values (Q113): researched in `rulebook-three-voice-mixed.md` (2026-12-11).
* Kennan's three-voice exercises (pp.160–162): suspensions, conversion of 1:1 to 2:1, 3:1 and 4:1, a middle voice between given outer voices, two voices under a given melody: researched in `rulebook-three-voice-kennan.md` (2026-12-11).
