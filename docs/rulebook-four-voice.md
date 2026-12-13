# Counterpoint rulebook: four voices, species 1 to 5 (Fux)

Status: draft 2 (2026-12-12), in the app (§8). Executable twin: `tools/t4_reference.py`. Shared contract: `fixtures/four-voice.json` (85 fixtures). Profiles: `fux-literal` and `strict` (modal, after Fux). Each profile follows its own source (the project owner's rule, 2026-12-09). Builds on `rulebook-three-voice.md` (note against note in three voices), `rulebook-three-voice-species.md` (species 2–5 in three voices) and the two-voice rulebooks for each species.

Citation and claim-type tags (S, S-ed, S-ex, E, I, P, U): see `source-review.md` §1. "Fux" is the *Gradus ad Parnassum* (1725) in Alfred Mann's translation, *The Study of Counterpoint* (1965), Part III chs.1–5.

Scope agreed with the project owner (2026-12-11): **Fux's five species in four voices**, research first, then the app. Fux's combined species (Fig.204) and Kennan's four-voice writing (p.209) are later milestones (§9).

## 1. Sources read

Mann's Part III is PDF pages 58–73 of the Mann upload; in this range PDF page N holds Mann pp.2N−8 and 2N−7 (PDF 59 = pp.110–111).

| Source | Pages | What it gives |
|---|---|---|
| Fux/Mann ch.1 | pp.109–116 | Note against note. The complete triad is already in three voices, so "the fourth voice ... cannot be employed otherwise than by doubling some consonance"; "as a rule, a four part chord will consist of a third, fifth, and octave"; where the octave would make incorrect progressions, double the third or, more rarely, the sixth (p.109). The rules of motion hold "so far as possible", from the bass to the other voices and between any two voices; "one is sometimes forced to accept a hidden succession of fifths or octaves on account of the requirements of the melody ... or of the limiting effect of the cantus firmus" (p.110). The "natural order" of the consonances: the fifth low, the third high (Figs.161–162); a third "in the low register and so close to the bass results in a dull and indistinct sound" (pp.111–112). A fourth between inner voices is allowed: consonance "is to be determined by reckoning from the bass" (p.112); "the closer the parts are led together the more perfect the sound" (p.112). Joseph's Fig.163 leads the tenor close to the bass, and the master accepts it as an exercise (p.114). Figs.160, 163–172. |
| Fux/Mann ch.2 | pp.116–119 | Half notes against whole notes: they must now agree with three whole notes (p.116). Joseph: "At times it was impossible to write the next to the last measure according to the principle of the species"; the master: these are exercises, not for actual use (p.118). Figs.173–176. |
| Fux/Mann ch.3 | pp.120–126 | Quarters against whole notes, concordant with three whole notes. Fig.177: a doubled third rather than a downbeat unison, which "detracts considerably from the complete harmony" (Fig.178, p.121); B, a direct progression between alto and tenor, "may be tolerated" because the whole notes cannot move, and could be improved by dividing the tenor's whole note (Fig.179, pp.121–122). Fig.181: octave to fifth by similar motion in the outer voices; such progressions are to be admitted "because of the necessity of writing whole notes ... though they are to be tolerated in the inner voices rather than in the outer voices" (p.123). Fig.182 A: a third to a fifth by direct motion in the inner voices (p.124). Fig.186: a third to a fifth between soprano and alto, and B, an octave to a fifth by direct motion with the bass (p.125). Figs.177, 180–186. |
| Fux/Mann ch.4 | pp.126–134 | The ligature. "The same concords are used for the tied notes as for the free notes" (p.128), except where the ligature must sound with three whole notes for a full bar: a seventh with the fifth (Fig.190); then "one must divide the whole note" (Fig.191), and "the rule that one must write three whole notes cannot be so strictly observed in this species" (pp.129–130, Figs.192–193). A fourth between inner voices "assumes the character of an imperfect consonance" (p.131, Fig.194). Ligatures "cannot always be coupled with three undivided whole notes ... or else ... cannot always result in a harmony perfect according to all rules" (p.132): Fig.196 bar 6 lacks the fifth; the last example doubles the second (bar 5) and the fourth (bar 6), "although as a rule one doubles the second rather than the fourth" because of the complete chord at the resolution (pp.132–133, Fig.198). Figs.193, 195–197 solutions; 187–192, 194, 198–199 demonstrations. |
| Fux/Mann ch.5 | pp.134–137 | Florid counterpoint: "nothing new need be added here, except that the fourth voice must also be in whole notes" (p.134). "When I say that the whole notes must remain undivided, I mean wherever this is possible" (p.136). Then the five species "in combination" (p.137, Fig.204). Figs.200–203. |

The OCR of Part III and the page images are kept in the project folder, not in the repository.

## 2. Fux's figures and the encoding

Taken from Mark Gotham's CC0 encoding (`III/III-Solutions.mxl`, 32 figures; Gotham's numbering is Mann's): Figs.160, 163–172 (note against note), 173–176 (half notes), 177, 180–186 (quarters), 193, 195–197 (ligatures), 200–203 (florid) and 204 (combined species). On 2026-12-11 every one was checked against Mann's printed pages, with a tool that draws the encoded pitches over the deskewed scan, and by eye where the tool was unsure [S-ex]. Three encoding slips were found and are corrected in the fixtures:

* Fig.165, tenor, last note: A3 (Gotham G3, which makes a fourth with the bass in the final chord).
* Fig.176, tenor: an octave too high in Gotham; the scan reads A3 A3 G3 A3 B♭3 C4 C4 D4 A3 E4 A3.
* Fig.184, tenor: Gotham repeats Fig.183's tenor; the scan reads B3 A3 A3 G3 A3 C4 E4 C4 D4 B3.

One reading: Figs.169 (soprano) and 170 (tenor) write a B♭ in bar 5 and the same B again in bar 6 without a sign; read as B♭, the flat carrying over as in three voices (Q101). Fig.169 bar 6 then has a B♮ after the B♭, printed, over a bass G2. (Q154)

Fig.204 (species 2, 3 and 4 at once) is encoded and checked, but not judged here: see `rulebook-four-voice-combined.md` (Q164). Not encoded by Gotham, and not used: Fux's demonstrations Figs.161–162, 178–179, 187–192, 194, 198–199.

Fux's figures are the floor for both profiles: under `fux-literal` none raises an error or a warning; under `strict` none raises an error.

## 3. The model

* Four written parts, `soprano`, `alto`, `tenor`, `bass`, named by their staff, top to bottom (Fux writes them in soprano, alto, tenor and bass clefs, and the cantus moves between them). One holds the cantus. In species 2–5 one added voice is the **moving voice** and carries the species; the other two added voices are in whole notes, like the cantus.
* A **vertical** is taken at every attack of any voice. The bass of a vertical is its lowest sounding note (voices may cross, as in three voices).
* **Reckoned from the bass** (Fux p.112, p.131): any fourth between two voices with a third voice sounding below both is consonant, the diminished and augmented fourth included (Fig.183 bar 1: G♯3 under C5 over E3). `fs_reference.classify_over` takes the value `any-fourth` for this; three voices keep the narrower `floor_tritone`.
* **Divided whole notes**: in the ligature and florid species Fux divides a whole note into two halves where a full bar would not sound well (Figs.191, 193, 195, 197, 202, 203). A whole-note voice may be written as two halves in a bar; the bar's two halves are then both judged as verticals with every voice (§4.6).

The checker has three layers, as in three voices:

1. **The moving voice against each whole-note voice**, by the two-voice checker of its species, with the floor at each bar being the lowest of the other whole-note voices. Line findings are taken once, from the pair with the cantus. In a bar where a whole-note voice is divided, only the line findings of that pair are kept, and the verticals of layer 3 judge the rest.
2. **Each whole-note added voice as a line**, by the first-species line rules, as in `t3_reference`.
3. **Four-voice rules on every vertical** (§4.1), with Fux's licences for these species.

## 4. Rules

### 4.1 Every species, on every vertical

| Rule | Severity | What it checks | Basis |
|---|---|---|---|
| `T4.VERT.DISSONANT` | error | Two voices dissonant at a vertical, reckoned from its lowest other note. In species 2–5, pairs with the moving voice are left to layer 1, except in a bar where a whole note is divided | Fux pp.109, 112 [S] |
| `T4.PERFECT.PARALLEL` | error | Fifths or octaves (unisons) in a row between any two voices | Fux p.110, p.112 [S] |
| `T4.PERFECT.DIRECT` | by pair: `direct_outer`, `direct_upper`, `direct_inner`; free into the final chord | A perfect interval reached by similar motion | Fux p.110 ("so far as possible"), pp.121–125 [S] (Q155) |
| `T4.PERFECT.CONTRARY` | as three voices | Perfects by contrary motion | `rulebook-three-voice.md` |
| `T4.CROSS_RELATION` | error; `cross_relation_lt` into the cadence's raised leading tone | A note and its chromatic alteration in two voices, one vertical apart | Fig.203 bars 8–9 [S-ex] (Q160) |
| `T4.OVERLAP`, `T4.CROSSING` | as three voices (adjacent voices) | – | Figs.164–171 cross freely [S-ex] |
| `T4.VERT.UPPER_TRITONE` | `upper_tritone` | A tritone between two voices above the bass | Fux p.112 [S] |
| `T4.VERT.UNISON` | suggestion (interior downbeats) | Two voices on one pitch | Fux p.121 (Fig.178) [S] |
| `T4.TRIAD.SHARE` | `triad_share_sev` | Fewer than `triad_share` of the interior bars hold a third and a fifth (or sixth) above the bass on the bar's essential vertical | Fux p.109, p.132 [S]; minima from Fux's figures [P] (Q162) |
| `T4.CHORD.LOW_THIRD` | `low_third` | A plain third (not a tenth) above a bass below `low_third_below` (D3) | Fux pp.111–112; Fig.163 p.114 [S] (Q161) |
| `T4.OPEN.BASS`, `T4.OPEN.INTERVAL` | error | The lowest note of the first vertical is the final; the others a unison, third, fifth or octave (compound) above it | Figs.160–203 [S-ex] |
| `T4.CLOSE.BASS`, `T4.CLOSE.INTERVAL`, `T4.CLOSE.MINOR_THIRD` | error | The last vertical: the final in the bass, only perfects and the major third | Figs.160–203 [S-ex] |
| `T4.CLOSE.MAJOR_THIRD` | info | The major third in the final chord | Figs.165–172 and others [S-ex] |
| `T4.CAD.CLAUSULA`, `T4.CAD.LEADING_TONE` | as three voices | A pair closing by contrary steps onto the final; the raised leading tone | `rulebook-three-voice.md` §4 |

### 4.2 Note against note

Layer 1 does not apply. The four lines by the first-species line rules (the added voices) and the verticals above. `triad_share` 0.8 (Fux's lowest: 9/10, Fig.171).

### 4.3 Half notes

Layer 1 with `ss_reference` (the profile of `rulebook-three-voice-species.md` §5). `triad_share` 0.8 (Fux's lowest: 8/9, Figs.174, 175).

| Rule | Severity | What it checks | Basis |
|---|---|---|---|
| `T4S.PENULT.WHOLE` | `penult_whole` | A whole note in the next-to-last bar of the moving voice; replaces the two-voice rhythm finding | Joseph p.118; Figs.173, 174 [S] (Q158) |

### 4.4 Quarters

Layer 1 with `ts_reference`. `triad_share` 0.8 (Fux: 9/9 in every figure). `T4S.PENULT.WHOLE` also here (Fig.181).

| Rule | Severity | What it checks | Basis |
|---|---|---|---|
| `T4S.QUARTER.RUN` | `quarter_run` | Four quarters by step in one direction, the second and third both dissonant against a whole note; replaces `CP3.VERT.THIRD_BEAT` | Fig.186 bar 1 (E–D–C–B over G♯) [S-ex] (Q159) |
| `CP3.PERFECT.NEAR` | off (fux-literal), warning (strict) | Near perfects on the quarters | Figs.182 bar 8, 184 bar 7 [S-ex] |

### 4.5 Ligatures

Layer 1 with `s4_reference`. `triad_share` 0.7 (Fux's lowest: 7/9, Figs.193, 196; "cannot always result in a harmony perfect", p.132). Fux's three-voice licences (pedal ligature, rests in the chain) apply unchanged.

| Rule | Severity | What it checks | Basis |
|---|---|---|---|
| `T3S.LIGATURE.RESOLUTION` | error | In species 2 and 3, a tie in the moving voice (Fux's ligature near the close, Fig.175 bars 9–10) must resolve a dissonant downbeat down by step, as in the fourth species | Fux pp.87–88, 118 [S] (fixture `T4-2-LIGATURE_RESOLUTION`, added with the app) |

### 4.6 Florid counterpoint, and divided whole notes

Layer 1 with `s5_reference`. `triad_share` 0.8 (Fux's lowest: 8/9).

| Rule | Severity | What it checks | Basis |
|---|---|---|---|
| `T4.WHOLE.DIVIDED` | `divided` | A whole-note voice divided into two halves, in the ligature and florid species. Both halves are judged with every voice (`T4.VERT.DISSONANT`) | Fux pp.129–130, 132, 136; Figs.191, 193, 195, 197, 202, 203 [S] (Q157) |

## 5. Profile settings

`Params4` in `t4_reference.py`, holding the three-voice note-against-note settings (`t3`), the three-voice species settings (`t3s`, which hold the two-voice species profile that judges layer 1), and these named toggles:

| Setting | fux-literal | strict |
|---|---|---|
| three-voice profile | fux-literal, with `MEL.FLAT.MIXED` a suggestion (Q163) | strict |
| three-voice species profile | fux-literal | strict, with near perfects in quarters a warning |
| `direct_outer` | suggestion | warning |
| `direct_upper` | off | suggestion |
| `direct_inner` | off | off |
| `direct_final_free` | yes | yes |
| `upper_tritone` | off | suggestion |
| `floor_any_fourth` | yes | yes |
| `low_third` (below D3) | off | suggestion |
| `divided` | info | suggestion |
| `penult_whole` | info | suggestion |
| `quarter_run` | suggestion | warning |
| `cross_relation_lt` | suggestion | warning |
| `triad_share` (species 1–5) | 0.8, 0.8, 0.8, 0.7, 0.8 | same |
| `triad_share_sev` | suggestion | suggestion |

Strict keeps the line warnings of the three-voice strict profile, so Fux's figures carry warnings there but no errors, as in three voices.

## 6. Fixtures

`fixtures/four-voice.json` (85), built by scripts kept in the project folder (`tools/four-voice/` there: `figs.py` applies the corrections of §2, `fixtures.py` writes the set); expected findings were reviewed by hand.

* `X-FUX4-FIG160` … `X-FUX4-FIG203`: Fux's 31 settings under fux-literal (no error or warning) and again under strict (`-STRICT`, no error).
* `T4-M-*`: one fault each on Fux's note-against-note figures: parallel fifths, a fourth and a second above the bass, a downbeat unison, a minor third and no clausula at the close, the leading tone, the opening bass, a sixth in the first chord, a hidden octave in the outer voices, too few full triads, crossing and a low third (strict), and a cross relation.
* `T4-2-*`, `T4-3-*`, `T4-4-*`, `T4-5-*`: one fault each in the moving species: a dissonant downbeat, a weak dissonance by skip, a dissonant third quarter, Fig.186's run under strict, Fig.183 with the any-fourth reading off, a ligature resolving up, a divided whole note dissonant with the moving voice, a florid dissonant downbeat.

`npm run oracle` and CI run `python3 -I tools/t4_reference.py fixtures/four-voice.json`. The change to `fs_reference.classify_over` (the `any-fourth` floor) leaves every other fixture set unchanged.

## 7. Open questions

Q154–Q166 in `open-questions.md`, each with a default the checker already uses.

## 8. In the app

Built 2026-12-12 as planned, with these details:

1. **Exercises** (`src/library/four.ts`): Fux's six cantus (D, E, F, G, A, C) with the cantus in each of the four voices; in species 2–5 a choice of the moving voice among the three added voices (Q165). Ids `<cantus>-4v-<cantus part>[-s<species>-<moving part>]`. The cantus sits in Fux's octave where he set it in the same place (Figs.166, 175), else in the middle of its part. An exercise is offered where Punctus keeps an answer (`fourAnswers.ts`, clean under fux-literal and strict) or Fux wrote a setting, which then serves as the answer. Of the 312 arrangements, 207 are offered: all 24 in the first species, 63 of 72 in the second, 28 in the third, 58 in the fourth and 34 in the fifth (the solver finds no clean answer for the rest within its budget; a longer offline run could add more). Ranges: soprano C4–A5, alto F3–D5, tenor C3–G4, bass E2–D4.
2. **Score and editing**: four staves (treble, treble, treble-8, bass). V moves between the voices being written; the moving voice is edited with the two-voice species commands. In the ligature and florid species a whole note of a whole-note voice can be divided into two halves and joined again (**Divide** and **Join**, added 2026-12-12 with Fig.204; `src/editor/four.test.ts`).
3. **Engine** (`src/counterpoint/four/`): a port of `t4_reference.py` over the three-voice engines, with `classifyOver` taking the `any-fourth` floor. Parity on the 85 fixtures and on 600 generated near-misses (`four.test.ts`).
4. **Solver** (`four/solve.ts`): the three whole-note voices chord by chord (doublings of §4.1, no parallel perfects, restarts on a dead end), then the moving voice as in `three/solveSpecies.ts`. Kept answers are generated offline by a script kept in the project folder (`tools/four-voice/gen_four_answers.test.ts`); "Show other solutions" also runs the solver live.
5. **Models**: Fux's 31 figures beside the matching exercise, read-only (`library/fourModels.ts`).
6. **Rule selector**: a "Four voices" page with the settings where the two profiles differ (`direct_outer`, `direct_upper`, `upper_tritone`, `low_third`, `divided`, `penult_whole`, `quarter_run`, `cross_relation_lt`), stored at `species["4v"]`.
7. **Lessons**: Unit 15, one lesson per species on Figs.160, 173, 177, 195 and 200, with one faulty variant (parallel fifths between tenor and bass).

## 9. Later milestones (not in this scope)

* Fux's combined species, Fig.204 (Q164): researched in `rulebook-four-voice-combined.md` (2026-12-12).
* Fux's demonstrations not encoded by Gotham (§2), if a lesson needs them.
* Kennan's four-voice writing (p.209) and the four-to-three-part chorale reduction (Q129).
* Mozart's four-voice exercises for Ployer (note against note in halves; the owner agreed 2026-12-08 that they wait for four voices).
