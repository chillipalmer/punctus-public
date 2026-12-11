# Counterpoint rulebook: three voices, mixed values (Fux, Fig.134)

Status: draft 1 (2026-12-11); in the app since the same day (§8). Executable twin: `tools/t3m_reference.py`. Shared contract: `fixtures/three-voice-mixed.json` (15 fixtures). Profiles: `fux-literal` and `strict` (modal, after Fux). Each profile follows its own source (the project owner's rule, 2026-12-09). Builds on `rulebook-three-voice-species.md` (one moving voice against two in whole notes) and on the two-voice rulebooks for the second and third species.

Citation and claim-type tags (S, S-ed, S-ex, E, I, P, U): see `source-review.md` §1. "Fux" is the *Gradus ad Parnassum* (1725) in Alfred Mann's translation, *The Study of Counterpoint* (1965), Part II ch.3.

Scope agreed with the project owner (2026-12-11): **the one exercise in Fux's three-voice chapters where two voices move at once**, research first, then the app. It closes Q113.

## 1. Why only this one

The question that started this work: can the student write florid counterpoint in more than one voice? In the sources Punctus follows, the answer is mostly no:

* **Two voices.** Florid counterpoint (the fifth species) is one florid line against a cantus in whole notes, in Fux (Mann pp.64–67) and in every species book Punctus uses. Two lines both in motion with no cantus are Kennan's divided activity (pp.77–78, Stage V in the app), or free and imitative writing, which is past the species.
* **Three voices, Fux.** Each species moves one voice against two in whole notes (p.86, p.89, p.94). The florid species likewise: "How the concord with the two other voices—consisting of whole notes—is to be treated you will know ... from the three part exercises which we have done so far" (p.104) [S].
* **Three voices, Kennan.** The motion is shared among the voices already (pp.145–148, 160–162), and the app has those exercises (`rulebook-three-voice-kennan.md`).

The exception is Fig.134, at the end of the third species (p.93):

> When you have done this you may take the cantus firmi of all six modes again, if you like, and work them out in such a way that in one part quarters are set, in another half notes, and in the third, whole notes, as in the following example: [Fig.134] I can hardly describe how great the beauty and grace are that are given the composition by this threefold variety of note values. Therefore I should very much like you to work seriously on this exercise, following the threefold or fourfold interchange of the cantus firmus that we have used before. [S]

Mann's footnote 4 (p.93): "In the second species a whole note may occasionally be used in the next to the last measure. Cf. Figs. 173 and 174" [S-ed]. Fig.134 does so (bar 10).

## 2. Fux's figure and the encoding

Fig.134 is in Gotham's CC0 encoding (`II-Solutions.mxl`, "Fig. 134; Species: 2,3"), as for the other three-voice figures. Checked note by note against Mann's scan (p.93) on 2026-12-11: exact match.

| Voice | Fig.134 |
|---|---|
| upper (soprano clef), quarters | D E F G · A G F A · G F E G · F A F E · D B♭ D E · F A G F · E C E F · G F D E · F E C D · E D B C♯ · D |
| middle (alto clef), half notes | A3 D4 · C4 A3 · B3 C♯4 · D4 A3 · B♭3 G3 · A3 B3 · C4 A3 · E4 B3 · D4 A3 · G3 (whole) · A3 |
| lower (bass), cantus | D3 F3 E3 D3 G3 F3 A3 G3 F3 E3 D3 |

Points of practice it shows:

* **Every shared attack is consonant.** Where the quarters and the half notes strike together (the first and third quarters), the two agree, as each agrees with the cantus [S-ex].
* **The quarters treat a held half note like a cantus note.** Against a half note already sounding, a quarter may be dissonant only as the third species allows: in bars 8 and 9 the quarters make the cambiata against the held E4 and D4 (G–F–D–E, F–E–C–D, the F and the E a second against the half note) [S-ex].
* **The fourth and the tritone above the bass** are consonant between the upper voices, as in all of Part II (p.71) and in Fig.110: bar 3 has G4 over C♯4 (the quarters against the half notes, E3 in the bass), bar 10 C♯4 over G3 (over E3). Strict reports these as `T3.VERT.UPPER_TRITONE` suggestions [S-ex].
* **The half notes rise B♮–C♯–D in bar 3 and fall D–B♭–G in bar 5.** Under two-voice rules, B♭ and B♮ that close in one line is a warning (`MEL.FLAT.MIXED`, Q11) (Q144).
* **The close** is an open fifth and octave (D3 A3 D4), the half notes ending with a whole note in the next-to-last bar.

## 3. The model

* Three written parts, `upper`, `middle`, `lower`. One holds the cantus in whole notes; one added voice is in **quarters** (the third species: four a bar, a quarter rest allowed at the start, one whole note at the end); the other in **half notes** (the second species: two a bar, a half rest allowed at the start, a whole note allowed in the next-to-last bar, a tie allowed into the next-to-last bar, one whole note at the end).
* "The threefold or fourfold interchange of the cantus": the cantus may be in any of the three parts, and either added voice may take the quarters, so six arrangements per cantus.
* **Reckoned from the bass, at the moment of the attack.** In `rulebook-three-voice-species.md` the third voice was in whole notes, one pitch a bar. Here it moves too, so the "floor" that makes a fourth (or the tritone, where allowed) consonant between two voices is the third voice **as it sounds when the judged note is struck** (Q141). The two-voice checkers (`ss_reference.analyse2`, `ts_reference.analyse3`) accept the floor as a function of the note, not only one note a bar; nothing changes for their existing callers.

## 4. Rules

### 4.1 Each moving voice against the cantus

The quarters against the cantus by the third-species checker, the half notes against the cantus by the second-species checker, each with the other moving voice as floor and with the three-voice changes of `rulebook-three-voice-species.md` §4.2–4.3 (the fifths on successive downbeats saved by a skipped third, Fig.120; the lower dissonant neighbour, Fig.132; two-voice opening, closing, cadence, spacing and motion rules left to §4.3 below). Each line's own melodic rules are taken once, from its pair with the cantus. The half notes take the cadence ligature of `T3S.LIGATURE.*`.

Changed for this exercise:

| Rule | Setting | What | Source |
|---|---|---|---|
| `CP2.RHYTHM.WHOLE_NOTE` | `halves_whole_bars` | A whole note in the half notes is allowed in the next-to-last bar (both profiles; two-voice fux-literal allows none) | Mann n.4 p.93, Fig.134 bar 10 [S-ed] (Q146) |
| `MEL.FLAT.MIXED` | `flat_mixed` | Lowered to a suggestion in fux-literal; strict keeps the warning | Fig.134 bars 3–5 [S-ex] (Q144) |

### 4.2 The quarters against the half notes (new)

No two-voice checker fits this pair: two notes of one voice against each note of the other, and the "cantus" here moves. Three rules:

| Rule | Severity | What | Source |
|---|---|---|---|
| `T3M.VERT.STRUCK` | `struck_dissonance` (error) | The quarters and the half notes strike together on a dissonance (reckoned from the bass: a fourth or, where allowed, a tritone above the cantus is consonant) | Fux p.93: the third species' "first quarter" and the second species' downbeat rules applied to each shared attack; Fig.134 [S-ex] [I] |
| `T3M.VERT.HELD` | `held_dissonance` (error) | A quarter dissonant against a held half note that is not a passing note (a step in and a step on, the same way), a lower neighbour where the third species allows one, or the cambiata (a step down into it, a third down out of it, then a step up) | Fig.134 bars 8–9 (the cambiata); the third species, Fux pp.50–53, Fig.132 bar 10 [S-ex] (Q142) |
| `T3M.PERFECT.STRUCK` | `struck_perfects` (error), saved by `struck_save_leap` (3) | The same perfect consonance on two successive shared attacks (half a bar apart), by similar motion, unless the quarters skip a third or more between them | As `CP2.PERFECT.ACCENTED` with Fux's three-voice saving skip (Fig.120, p.86) [I] (Q143) |

A half note held through a dissonant quarter is never at fault itself; a half note struck on a dissonance against the cantus is judged by the second-species rules in §4.1.

### 4.3 On every vertical

As `rulebook-three-voice-species.md` §4.1, on every attack of any voice: `T3.PERFECT.PARALLEL` between adjacent attacks (so a fifth on the second quarter followed by a fifth on the third, both voices moving, is parallel, fixture `T3M-PARALLEL`), `T3.PERFECT.DIRECT` by pair, `T3.CROSS_RELATION`, `T3.OVERLAP`, `T3.CROSSING`, `T3.VERT.UPPER_TRITONE`, `T3.VERT.UNISON` on downbeats, the opening (the lowest voice holds the final; either moving voice may enter after its rest), the close, `T3.CAD.CLAUSULA` and `T3.CAD.LEADING_TONE`.

`T3.TRIAD.SHARE`: the full triad on one of the first three quarters (as the third species, p.91), at least half of the interior bars (`triad_share` 0.5; Fig.134: 8 of 9).

## 5. Profile settings

`ParamsM` in `t3m_reference.py`, holding the three-voice species settings (`s`, `rulebook-three-voice-species.md` §5) and these named toggles:

| Setting | fux-literal | strict |
|---|---|---|
| three-voice species settings | fux-literal | strict |
| `halves_whole_bars` | next-to-last | next-to-last |
| `struck_dissonance` | error | error |
| `held_dissonance` | error | error |
| `struck_perfects` | error | error |
| `struck_save_leap` | 3 | 3 |
| `triad_share` | 0.5 | 0.5 |
| `flat_mixed` | suggestion | (warning, unchanged) |

Under fux-literal Fig.134 raises suggestions only; under strict it raises no error, and the warnings are strict's own two-voice line settings, as with Fux's other three-voice figures.

## 6. Fixtures

`fixtures/three-voice-mixed.json` (15), built by a script kept in the project folder (`tools/three-voice/t3m_build.py` there), which runs the checker and stores what it finds; every expectation was reviewed by hand.

* `X-FUX3-FIG134` and `X-FUX3-FIG134-STRICT`: Fux's setting under both profiles.
* `T3M-HELD-LEAP`, `T3M-UPPER-NEIGHBOUR`, `T3M-LOWER-NEIGHBOUR`: a quarter against a held half note: reached by a skip, an upper neighbour (both errors) and a lower neighbour (allowed).
* `T3M-STRUCK`, `T3M-PERFECT-STRUCK`, `T3M-PERFECT-STRUCK-SAVED`, `T3M-PARALLEL`: the shared attacks.
* `T3M-FLOOR-BELOW`, `T3M-FLOOR-REST`: the fourth between cantus and half notes, consonant over a quarter in the bass, dissonant when the quarters are resting at that moment.
* `T3M-WHOLE-ELSEWHERE`, `T3M-NO-PENULT-WHOLE`, `T3M-LIGATURE-CADENCE`, `T3M-LIGATURE-PLACE`: the whole note and the tie in the half notes.

`npm run oracle` and CI run `python3 -I tools/t3m_reference.py fixtures/three-voice-mixed.json`. The two-voice and species fixtures still pass with the floor change (`second-species.json` 120, `third-species.json` 92, `three-voice-species.json` 80).

## 7. Open questions

Q141–Q146 in `open-questions.md`, each with a default the checker already uses.

## 8. In the app

1. **Exercises** (`src/library/threeMixed.ts`): every modal cantus with the cantus in each part and either added voice in quarters, under the Fux profiles. Picked in the three-voice "Species" list as "Mix", beside I–V, with "Quarters in" choosing the part; the other added voice takes the half notes. Ids `<cantus>-3v-<cantus part>-mixed-q<quarters part>`. The quarters start after a quarter rest, the half notes after a half rest, each with one whole note at the end, as in the one-moving-voice species. Offered where Punctus keeps an answer, or Fux wrote the setting.
2. **Score**: `context.species` 3 with `movingVoiceId` the quarters and `halvesVoiceId` the half notes; editing is that of the species (`T3S.LIGATURE.*` judges a tie in the half notes).
3. **Engine** (`src/counterpoint/three/mixed.ts`): a port of `t3m_reference.py`. The two-voice engines take the floor as a function of the note (`Floor.at` in `music/intervals.ts`). It agrees with the reference on the 15 fixtures and on 400 generated near-misses (`mixed.test.ts`), and through the score model.
4. **Solver** (`src/counterpoint/three/solveMixed.ts`): the half notes from second-species answers of the same exercise (`solveSpecies.ts`, with the quarters' part in whole notes, which then guides the quarters' downbeats), then the quarters bar by bar: each bar's figures that keep the local rules (consonant where struck with another voice, a dissonance only between steps the same way), cheapest first, a branch dropped as soon as the engine finds an error or a warning in the bars written. Each offered exercise keeps one answer, clean under fux-literal and strict (`src/library/threeMixedAnswers.ts`): 84 of the 90 arrangements have one. The search found none for six with the cantus in the middle or the quarters in the bass (fux-f middle with quarters on top; fux-a, fux-c, cf1 and punctus-a1 middle, and albrechtsberger-c upper, with quarters in the bass); those are not offered. The generator is kept in the project folder (`tools/three-voice/gen_mixed_answers.test.ts`; put it in `src/library` to run; env SHARD/SHARDS/ONLY/BUDGET/SEEDS/TRIES). Answers whose half notes need B♭ and B♮ close together (as Fux's do) are not clean under strict, so Fux's own half notes are never kept.
5. **Model**: Fig.134 (`THREE_MIXED_MODELS`) beside its exercise (fux-d, cantus at the bottom, quarters on top).
6. **Rule selector**: `mixed_flat_mixed` on the "Three voices" page, the one setting where fux-literal and strict differ; the `T3M.*` severities are named settings (`mixed_*` in `three/params.ts`) but the two profiles agree on them.
7. **Explanations** (`src/feedback/three.ts`) for `T3M.*`; a two-voice rule of the half notes is explained as the second species, naming the voices.
8. **Lesson**: Unit 13 lesson 13.6 on Fig.134 and one changed bar.
