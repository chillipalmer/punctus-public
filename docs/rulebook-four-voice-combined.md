# Counterpoint rulebook: four voices, the species combined (Fux, Fig.204)

Status: draft 1 (2026-12-12), research only. Executable twin: `tools/t4c_reference.py`. Shared contract: `fixtures/four-voice-combined.json` (8 fixtures). Profiles: `fux-literal` and `strict` (modal, after Fux). Each profile follows its own source (the project owner's rule, 2026-12-09). Builds on `rulebook-four-voice.md` (species 1–5 in four voices) and `rulebook-three-voice-mixed.md` (Fig.134, two moving voices in three parts).

Citation and claim-type tags (S, S-ed, S-ex, E, I, P, U): see `source-review.md` §1. "Fux" is the *Gradus ad Parnassum* (1725) in Alfred Mann's translation, *The Study of Counterpoint* (1965), Part III ch.5.

Scope agreed with the project owner (2026-12-12): **Fux's combined species in four voices**, research first, then the app. It closes Q164.

## 1. Source

Mann p.137 (Mann scan PDF 72, which holds pp.136–137), at the end of the florid species in four voices:

> As we have now completed the five species singly, I want to urge you to write them also in combination. Keeping the same cantus firmus you may combine, for example, half notes, quarters, and ligatures. Thus each part will have its own characteristic motion, and the whole composition will possess a wonderful variety. As an example: [Fig.204] In the same way I want you to work out this and the five remaining modes and to use the fourfold interchange of the position of the cantus firmus so that it will appear in each of the four voices. In doing this you should make an effort to take into account at once what has been said about each species separately and to observe strictly what applies to the voices in their relation to each other—all of which I believe is now familiar to you. [S]

Fux gives no further rule. Two things follow from the text: each added voice keeps the rules of its own species against the cantus, and the voices keep the four-voice rules between them. What the moving voices may do **against each other** is read from Fig.204 [S-ex], and, where it shows nothing, carried over from Fig.134 in three voices [I].

## 2. Fux's figure and the encoding

Fig.204 is in Gotham's CC0 encoding (`III-Solutions.mxl`, "Fig. 204; Species: 2,3,4"), checked against Mann's page on 2026-12-11 with the other four-voice figures (`rulebook-four-voice.md` §2): no correction needed.

| Voice | Fig.204 |
|---|---|
| soprano, half notes | A4 D5 · C5 A4 · B4 C5 · D5 D4 · B♭4 G4 · A4 F4 · C5 A4 · B♭4 G4 · A4 F4 · G4 E4 · F♯4 |
| alto, quarters | D E F G · A G F A · G F E G · F D F E · D C B♭ D · F G A F · E D C A · D C B♭ G · C B♭ A D · E E3 F3 G3 · A3 |
| tenor, ligatures | rest, A3 · ~ D4 · ~ C4 · ~ B♭3 · ~ D4 · ~ C4 · ~ F4 · ~ E4 · ~ D4 · ~ C♯4 · D4 |
| bass, cantus | D3 F3 E3 D3 G3 F3 A3 G3 F3 E3 D3 |

Points of practice it shows:

* **Every voice keeps its own species against the cantus.** The half notes pass by step on the weak half, the quarters pass and make the third-species figures, the ligature makes 7–6 suspensions over the cantus (bars 3, 4, 10) [S-ex].
* **A suspension carries the dissonance against every voice.** Bar 4: the quarters skip F4–D4–F4, and their D4 is a second against the tenor's tied C4 (a seventh over the bass D3, resolving to B♭3) (Q169) [S-ex].
* **A passing note is free against every voice.** Bar 10: the quarters run E4, E3, F3, G3; the passing F3 (E–F–G over the cantus E3) is struck together with the soprano's E4 and the tenor's C♯4, a seventh and an augmented fifth (Q168) [S-ex].
* **Where the moving voices strike together otherwise, they agree.** Every other shared attack is consonant, reckoned from the bass [S-ex].
* **The full triad** sounds on one of the first three quarters in all 9 interior bars (Q171).
* **B♭ and B♮ close together** in the half notes (B4 in bar 3, B♭4 in bar 5), as in Fig.134 and the four-voice figures (Q163).
* **The close** is D, F♯, A, D: the major third on top, the quarters ending on the fifth, the ligature resolving C♯–D.

## 3. The model

* Four written parts, `soprano`, `alto`, `tenor`, `bass`. One holds the cantus in whole notes. Each of the other three takes one of the species 2 (half notes), 3 (quarters), 4 (ligatures), one each, written with values as in `fixtures/four-voice.json`.
* "The fourfold interchange" (p.137): the cantus may be in any voice, and the three species in any order among the others: 24 arrangements per cantus (Q167).
* **Reckoned from the bass, at the moment of the attack**, as for Fig.134 (Q141): the floor that makes a fourth between two voices consonant is the lowest of the other added voices as they sound when the judged note is struck. The fourth-species checker (`s4_reference.analyse4`) now takes the floor as a function of the note too, as the second- and third-species checkers already did; nothing changes for its other callers.

## 4. Rules

### 4.1 Each moving voice against the cantus

Each added voice against the cantus by the two-voice checker of its species (`ss_reference`, `ts_reference`, `s4_reference`), with the floor of §3 and with the four-voice changes of `rulebook-four-voice.md` §4: Fux's licences for the moving voice (the lower neighbour in the quarters, the cadence ligature in the half notes, rests in the ligature chain), `T4S.PENULT.WHOLE`, `T4S.QUARTER.RUN`, and the opening, closing, spacing and motion rules left to §4.3. Each line's own melodic rules come from its pair with the cantus. `MEL.FLAT.MIXED` is lowered to a suggestion in fux-literal (`flat_mixed`, Q163); strict keeps the warning.

### 4.2 The moving voices against each other (new)

For each pair of added voices:

| Rule | Severity | What | Source |
|---|---|---|---|
| `T4C.VERT.STRUCK` | `struck_dissonance` (error) | Two moving voices struck together on a dissonance (reckoned from the lowest of the other two voices) | Fig.204 (every shared attack but bar 10) [S-ex]; `T3M.VERT.STRUCK` |
| `T4C.VERT.HELD` | `held_dissonance` (error) | A note dissonant against another moving voice's held note | Fig.204 [S-ex]; `T3M.VERT.HELD` |
| `T4C.SUSP.RESOLUTION` | `susp_resolution` (error) | A note tied over the bar line, dissonant against a voice struck under it on the downbeat, that does not resolve down by step | p.137 ("each species separately"); the fourth species against every voice [I] |
| `T4C.PERFECT.STRUCK` | `struck_perfects` (error), saved by `struck_save_leap` (3) | The same perfect consonance between two moving voices on shared attacks half a bar apart, by similar motion, unless the faster voice skips a third or more between them | `T3M.PERFECT.STRUCK` (Q143) [I] (Q170) |

Not faulted, in both `STRUCK` and `HELD`:

* a weak-beat dissonance its own species allows: in the quarters, off the downbeat, a passing note, lower neighbour or cambiata (as `T3M.VERT.HELD`); in the half notes, the second half reached and left by step in one direction. The ligatures' struck note is never licensed this way (Q168, Fig.204 bar 10);
* any note against a tied note that resolves down by step: the suspension is the dissonance (Q169, Fig.204 bar 4).

### 4.3 On every vertical

As `rulebook-four-voice.md` §4.1, on every attack of any voice: `T4.PERFECT.PARALLEL` and `T4.PERFECT.DIRECT` by pair between adjacent attacks, `T4.CROSS_RELATION`, `T4.OVERLAP`, `T4.CROSSING`, `T4.VERT.UPPER_TRITONE`, `T4.VERT.UNISON` on downbeats, `T4.CHORD.LOW_THIRD`, the opening (each moving voice may enter after its rest), the close, `T4.CAD.CLAUSULA` and `T4.CAD.LEADING_TONE`.

`T4.TRIAD.SHARE`: the full triad on one of the first three quarters, in at least `triad_share` 0.8 of the interior bars (Fig.204: 9 of 9) (Q171).

## 5. Profile settings

`ParamsC` in `t4c_reference.py`, holding the four-voice settings (`four`, `rulebook-four-voice.md` §5) and these named toggles:

| Setting | fux-literal | strict |
|---|---|---|
| four-voice settings | fux-literal | strict |
| `struck_dissonance` | error | error |
| `held_dissonance` | error | error |
| `susp_resolution` | error | error |
| `struck_perfects` | error | error |
| `struck_save_leap` | 3 | 3 |
| `triad_share` | 0.8 | 0.8 |
| `flat_mixed` | suggestion | (warning, unchanged) |

Under fux-literal Fig.204 raises suggestions and one info only. Under strict it raises no error; its warnings are strict's own line settings (B♭ and B♮ in the half notes, the quarters' outline in bar 5, three downbeat fifths in the quarters), as with Fux's other figures.

## 6. Fixtures

`fixtures/four-voice-combined.json` (8), built by a script kept in the project folder (`tools/four-voice/t4c_build.py` there), which runs the checker and stores what it finds; every expectation was reviewed by hand.

* `X-FUX4-FIG204`, `X-FUX4-FIG204-STRICT`: Fux's setting under both profiles.
* `T4C-STRUCK`: half notes and ligature struck together a seventh apart (bar 4).
* `T4C-HELD`: a quarter reached by a skip against the ligature's held note (bar 6).
* `T4C-SUSP-RESOLUTION`: a tie dissonant against the soprano that strikes the same note again (bars 2–3).
* `T4C-SUSP-FREE`: Fux's bar 4 with the suspension rising instead: the seventh against the cantus, the ninth against the soprano and the quarter's second against it are all faulted.
* `T4C-PERFECT-STRUCK`, `T4C-PERFECT-STRUCK-SAVED`: octaves between half notes and quarters half a bar apart, by step and by a skip of a fifth.

`npm run oracle` and CI run `python3 -I tools/t4c_reference.py fixtures/four-voice-combined.json`. The fourth-species, three-voice and four-voice fixtures still pass with the floor change to `s4_reference`.

## 7. Open questions

Q167–Q172 in `open-questions.md`, each with a default the checker already uses.

## 8. App plan

1. **Exercises**: Fux's six cantus, the cantus in each voice and the three species in any order among the others (Q167), under the Fux profiles. Picked in the four-voice "Species" list as "Mix", beside I–V, with a choice of order. Ids `<cantus>-4v-<cantus part>-combined-<half-note part>-<quarter part>` (the ligature takes the remaining voice). Offered where Punctus keeps an answer, or Fux wrote the setting (fux-d, cantus in the bass, half notes on top, quarters in the alto).
2. **Score**: `context.species` 3 with a map of each added voice's species (`context.voiceSpecies`); editing is that of each voice's species.
3. **Engine** (`src/counterpoint/four/combined.ts`): a port of `t4c_reference.py`, with parity on the fixtures and on generated near-misses; the TS fourth-species engine takes a floor function as the other species do.
4. **Solver**: the ligature first (fourth-species answers against the cantus), then the half notes, then the quarters bar by bar, each branch dropped as soon as the engine finds an error or a warning; kept answers generated offline, clean under fux-literal and strict.
5. **Model**: Fig.204 beside its exercise.
6. **Rule selector**: `flat_mixed` on the "Four voices" page, the one setting where the profiles differ.
7. **Lesson**: Unit 15, lesson 15.6 on Fig.204 and one changed bar.

**As built** (app PR after this rulebook):

* The score keeps `context.species` 4 with `movingVoiceId` the ligatures, so the editor's tie handling serves them; `halvesVoiceId` and a new `quartersVoiceId` name the other two (`four/score.ts` `combinedParts4`). The half notes and quarters keep their values; they may begin with a rest and tie, and only the ligatures carry a tie on by themselves.
* `strict` names `flat_mixed` as "warning" (the two-voice value it leaves unchanged), so the rule selector can offer it.
* The solver takes the ligatures from the fourth-species answer Punctus keeps for the same cantus and part (or solves one), then writes the half notes and quarters together, note by note in time order, with local checks for consonance, passing dissonance, parallels, hidden perfects after a skip, cross relations and the line's leaps. It does not find a clean answer for every arrangement; only those with a kept answer (or Fig.204 itself) are offered.
