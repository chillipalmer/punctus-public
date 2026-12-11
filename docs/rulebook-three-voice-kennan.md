# Counterpoint rulebook: Kennan's later three-voice exercises

Status: draft 1 (2026-12-11), research only. Executable twin: `tools/t3k_reference.py`. Shared contract: `fixtures/three-voice-kennan.json` (37 fixtures). Profile: `kennan-tonal-1to1`. Builds on `rulebook-three-voice.md` (three voices, 1:1) and on the tonal two-voice chapters it relies on: `rulebook-tonal.md` (harmony), `rulebook-tonal-florid.md` (non-harmonic tones), `rulebook-tonal-fourth.md` (suspensions) and `rulebook-tonal-divided.md` (motion shared between voices).

Citation and claim-type tags (S, S-ed, S-ex, E, I, P, U): see `source-review.md` §1. "Kennan" is Kent Kennan, *Counterpoint*, 4th ed. (1998), chapter 11; "Workbook" is his *Counterpoint Workbook*. Both are under copyright: none of their music is encoded, shown or played, and every fixture here is original.

Scope agreed with the project owner (2026-12-11): **Kennan's three-voice exercises after 1:1** (pp.160–162), research first, then the app. Four of the five kinds are covered (§1); the fifth, a three-voice version of a four-part chorale, waits until Punctus has four voices (§10).

## 1. Sources read

| Source | Pages | What it gives |
|---|---|---|
| Kennan | pp.145–149 | Rhythmic relationships: "When one voice has a longer value, either or both of the others keep the motion going. All three seldom move in shorter values at the same time, although that may occasionally happen for a few beats as a relief from constantly alternating motion" (p.145). Two voices may be paired; each voice may have its own rhythm (pp.146–148). Once a basic rhythmic pattern is set up "it is generally maintained consistently, in one voice or another" (p.148). The outer voices are heard first, yet the middle voice deserves as much care (p.149) |
| Kennan | pp.151–155 | Ties and suspensions. A voice tied over while the others move "accentuates their independence"; if all three always move together "the effect is somewhat 'wooden'" (p.152). Suspensions are named by the intervals with the bass, or between the outer voices if the bass is suspended (p.153). Ex.11: 4–3, 7–6, 9–8, 9–6, 9–10, a 5–6; "Suspensions into the third of the chord ... and into the root ... are stronger than those that resolve to the fifth" (p.153). Prepared on the second half of the beat before (Ex.11g–h). Other voices may move at the resolution, to other chord tones (Ex.11i–j) or to a new harmony (Ex.11k–l). "When a suspension resolves by half step to the third of a chord, the note of resolution should not be doubled (in any octave). When the resolution is by whole step, the effect is somewhat better, especially if the chord of resolution is a secondary triad" (p.154, Ex.12a "Poor", 12b "Possible"). Suspensions over more than one beat fall on a strong beat; those resolving within a beat may fall on any beat (p.154). Chains (Ex.13–14), double suspensions and retardations (Ex.15), delayed resolution (Ex.16) |
| Kennan | p.160 | "Three voices in 1:1 relationship are given and the student is asked to create a suspension in one of the two lower voices" (Ex.24: a 4–3 in the middle voice; the bass, which leaps, cannot take one) |
| Kennan | pp.160–161 | "Converting 1:1 counterpoint in three voices to versions involving 2:1, 3:1, and 4:1 rhythms, with the motion distributed among the voices ... by adding notes such as chord tones, passing tones, suspensions, and neighbor tones to the basic 1:1 version" (Ex.25–27). Footnote: "An occasional passing seventh may be used even in the 1:1 versions." The result is "more the character of figurated harmony than of real counterpoint ... a stepping stone" |
| Kennan | pp.161–162 | The freer exercises: (1) "Supplying a middle voice for two given outer voices. The objective is to create a line whose notes define the intended harmony clearly, that is pleasing as a line, and that works with the other two voices to maintain a steady rhythmic flow, with the motion distributed among the voices." (2) "Supplying two voices below a given top voice ... the motion will normally be distributed between the two lower voices—or sometimes among all three." (3) A three-voice version of a four-part harmonization, the top voice intact |
| Kennan | p.162 | Suggested assignments (Workbook pp.45–56): error detection; 1:1 and conversions; suspensions; "a middle voice for a chorale melody and bass, composite 2:1 rhythm" (Workbook p.51); the four-part model; a trio-sonata excerpt; sequences. Self-test questions 2–3: suspensions are named from the bass; one over more than a beat falls on a strong beat |
| Kennan | pp.38–48, 60–78 | The two-voice material these exercises reuse: non-harmonic tones (pp.39–43), parallels across the beat (p.48), 3:1 and 4:1 (pp.60–65), suspensions (pp.65–75), divided activity (pp.77–78) |

The OCR of chapter 11 is kept in the project folder; the chapter is PDF 080–089 of the upload. The Workbook's three-voice pages stay private.

## 2. The exercises

One checker serves four exercise kinds. Each voice is written on a grid of 2, 3 or 4 notes a beat (eighths, triplets or sixteenths in a quarter-note beat), as in `rulebook-tonal-divided.md` §1; the last beat holds the final in every voice. A short rest is allowed at the opening only.

| Kind | Given | The student writes | Harmony | Basis |
|---|---|---|---|---|
| `suspension` (p.160) | A clean three-voice 1:1 setting, held through each beat at pulse 2 | One of the two lower voices, adding a suspension | The setting's | Kept by every voice |
| `convert` (pp.160–161) | A clean three-voice 1:1 setting and a pulse (2, 3 or 4) | All three voices | The setting's | Kept by every voice |
| `middle` (p.161) | The outer voices and the numerals (from a clean 1:1 setting) | The middle voice, in the pulse | Given | None: any middle voice that makes the chord |
| `below` (p.162) | The top voice | The two lower voices | Read from the voices, as in 1:1 | None |

**K3.BASIS.** In `suspension` and `convert` each beat keeps its basis note in every voice: the bass's first chord tone in the beat is its basis note (it decides the inversion), and each upper voice sounds its basis note somewhere in the beat, as `TND.BASIS` in two voices (Workbook p.29; Kennan p.160: "adding notes ... to the basic 1:1 version"). Error. Fixture K3-C-04.

**K3.PRINCIPAL.** Each beat has a **principal vertical**: one note of each voice, its first chord tone in the beat. With a basis it is the basis. In `middle` the chord is given and each voice's principal is its first chord tone of that chord. In `below` every chord of the key is tried: each voice's first chord tone of it; the chord kept is the one that leaves fewest non-chord tones in the beat, then the fullest chord (third present, nothing doubled that Kennan avoids), then the chord preference of `rulebook-tonal.md` §2 (Q125). This is the two-voice 2:1 model (`rulebook-tonal-florid.md` §2: the principal vertical is the first consonant chord tone) carried to three voices [I]. So a seventh is a chord member only where it is a voice's first chord tone; elsewhere it is a passing seventh (Kennan's footnote, p.160).

**K3.ONE_TO_ONE.** The principal verticals are judged by the three-voice 1:1 rules of `rulebook-three-voice.md` §4.3: the chord read from three notes, completeness and doubling (Ex.18–19), the leading tone and the seventh, progression, opening and cadence, consecutive perfects, spacing. In `middle` the given numerals are pins, so a middle voice that makes another chord is `TN.HARM.PIN` (Q124), an error (fixture K3-M-03); a middle voice that leaves the third out is `TN3.CHORD.NO_THIRD` (K3-M-02: Kennan's "define the intended harmony clearly"). In `below` the reading is the most charitable one, as in 1:1, and the student may pin numerals in the app. The line rules (repeats, intervals, ranges), crossing and hidden perfects are judged on the notes as written instead (§3–4), since the principal notes of a decorated line are not adjacent.

## 3. Notes that are not chord tones

Every note a student writes is a chord tone of its beat's chord or one of 2:1's non-harmonic tones: passing, neighbour, changing tones, appoggiatura, escape tone (`rulebook-tonal-florid.md` §3). Otherwise **TN2.NHT.UNRESOLVED**, an error (K3-C-06). A note held into the next beat where it is a chord tone is an anticipation or a retained chord tone.

**TND.TIE.UNUSABLE.** A note held into a beat whose chord lacks it must be a suspension: its next note comes in the same beat, a step away, and is a chord tone (p.73). Error. K3-C-11.

**TND.NHT.CLASH.** Two non-harmonic tones struck against each other as a dissonance: neither is heard against a chord tone. Warning [I], as in two voices; in three voices any pair counts, and the fourth between two upper voices is consonant (p.157). K3-C-07.

**TN.VERT.DOUBLED_LT.** The leading tone struck in two voices at once. Error (p.24). A leading tone held in one voice while another passes through it is not a doubling of the chord, since only one has to resolve [I] (Q127). K3-M-05.

## 4. Suspensions in three voices

A suspension is a note held into a beat whose chord lacks it and resolved within the beat by step to a chord tone. Downward it is a suspension; upward a retardation (Ex.15).

| Rule | Severity | What it checks | Basis |
|---|---|---|---|
| `T3K.SUSP.NONE` | `none` (error) | The `suspension` exercise has no suspension (or retardation) in the voice the student writes | p.160 [S] (Q122). K3-S-03 |
| `T3K.SUSP.DOUBLED_RESOLUTION` | `doubled_resolution` (warning); by whole step `doubled_resolution_whole` (off) | The suspension resolves to the third of the chord and another voice has that note when it does | p.154 Ex.12 [S]. K3-S-05 (half step, warning), K3-S-06 (whole step to vi's third, nothing) |
| `T3K.SUSP.TO_FIFTH` | `to_fifth` (suggestion) | The suspension resolves to the fifth of the chord | p.153 [S] [P]. K3-S-07 |
| `TN4.RETARDATION` | warning in the bass, suggestion above (none for the leading tone rising to the tonic) | As in fourth species | p.67, p.73 [S]. K3-S-08, K3-S-09 |

Kennan names a suspension by its intervals with the bass, or between the outer voices when the bass is suspended (p.153); the findings carry that name ("4–3", "7–6", "9–8"). A suspension prepared on the second half of the beat before (Ex.11g–h) is allowed (K3-S-04), and so is a suspension in the bass (K3-S-02).

Not judged: the interval of the suspension itself (2–1, 4–5 and the like in fourth species). Here the other voices may move at the resolution (Ex.11i–l), so the interval is not fixed, as in two-voice divided activity (Q97) [I].

## 5. Motion

**TND.PARALLEL.** For each pair of voices, at each pair of adjacent moments where either of the two strikes a note: the same perfect interval twice, both voices having moved, by parallel or contrary motion. Error (p.48, p.73). K3-C-05, K3-M-06. Where the two moments are also the principal verticals of consecutive beats, the finding is `T3.PERFECT.PARALLEL` from the 1:1 rules and not repeated.

**TN2.PERFECT.DIRECT.** Similar motion into a fifth or octave on the beat between the outer voices, both moving; Kennan's Ex.4d exception kept (an octave, upper voice by step, lower by leap). Error (p.21). K3-C-12. Between other pairs it is allowed, as in three-voice 1:1.

**T3.CROSSING.** Adjacent voices crossed at any moment. Error (p.38). K3-C-13.

## 6. The shared rhythm

| Rule | Severity | Applies to | What it checks | Basis |
|---|---|---|---|---|
| `TND.PULSE.GAP` | `pulse_gap_one` (suggestion), `pulse_gap_long` (warning) | convert, middle, below | A pulse on which no voice strikes a note; longer than one pulse, a warning | p.77, p.161 ("a steady rhythmic flow") [S]. K3-C-08, K3-C-14, K3-M-04 |
| `TND.RHYTHM.SNAP` | `snap` (warning) | all | One pulse on the beat, then three or more | p.77 [S]. K3-C-15 |
| `TND.TIE.LONGER` | `tie_longer` (warning) | all | A note struck off the beat and held across it for longer than it sounded before | p.78 [S]. K3-C-16 |
| `TND.UNDIVIDED` | `undivided` (suggestion) | convert, below | Only one of the voices the student writes ever moves | p.160, p.162 [S]. K3-C-09, K3-B-03 |
| `TND.ALTERNATION` | `alternation` (suggestion) | convert, below | Two voices take turns, one beat each, for four beats or more | p.77 [S] [I]. K3-C-10. Three voices in rotation are not "mathematical regularity" [I] |
| `T3K.ALL_MOVE` | `all_move` (suggestion), `all_move_beats` (3) | convert, below | All three voices move in short values for three beats or more running | p.145 [S] [P] (Q126). K3-C-17 |

The suspension exercise is exempt from the rhythm rules: its given voices move once a beat by design.

## 7. Each voice as a line

The voices the student writes follow the two-voice divided rules on the notes they strike (`rulebook-tonal-divided.md` §6): `TN.MEL.REPEAT` (in the middle voice `TN3.MEL.REPEAT_MIDDLE`, a suggestion, p.159), `TN.MEL.INTERVAL`, `TN.MINOR.SIX_SEVEN`, `TN.KEY.CHROMATIC`, `TN2.MEL.LEAPS`, `TN2.MEL.LEAP_TURN`, and `TN2.MEL.STEP_LEAP` in fast values. The resolution of a suspension is exempt from `TN2.MEL.STEP_LEAP`: the leap after it is the basis's own [I]. `TN3.RANGE` (Ex.22) applies to every note. Given voices are not judged.

## 8. Fixtures

`fixtures/three-voice-kennan.json` (37), built by a script kept in the project folder; expected findings were reviewed by hand. Every fixture is original.

* Bases: the 1:1 models of `three-voice-first.json` (T3-K1-MODEL in C major, T3-K2-MODEL in A minor 3/4, T3-K4-MODEL in F major 4/2) and three short fragments for Ex.12 and Ex.11f.
* `K3-S-*` (9): suspensions created in the middle voice and the bass, none created, prepared on the weak half, doubled resolution by half step and by whole step, resolution to the fifth, retardations above and in the bass.
* `K3-C-*` (17): clean conversions to 2:1 (K1), 3:1 (K2) and 4:1 (K4), then one fault each.
* `K3-M-*` (6): a clean middle voice for K1's outer voices in a composite 2:1 rhythm, then a missing third, a changed chord, a stopped rhythm, a doubled leading tone, parallel fifths.
* `K3-B-*` (5): K1's cantus as the top voice with two voices below, then a suspension read through its resolution, one voice doing all the moving, a missing third, a close without a dominant.

`npm run oracle` and CI run `python3 -I tools/t3k_reference.py fixtures/three-voice-kennan.json`.

## 9. Profile settings

`ParamsK` in `t3k_reference.py`, all for `kennan-tonal-1to1` (the only profile with these exercises). Each is a named toggle for the rule selector: `doubled_resolution` (warning), `doubled_resolution_whole` (off), `to_fifth` (suggestion), `none` (error), `all_move` (suggestion) with `all_move_beats` (3), `pulse_gap_one` (suggestion), `pulse_gap_long` (warning), `snap` (warning), `tie_longer` (warning), `alternation` (suggestion), `undivided` (suggestion), `nht_clash` (warning). The 1:1 settings of `rulebook-three-voice.md` §5 apply to the principal verticals. No other source in Punctus has these exercises, so the selector has nothing to compare for them yet.

## 10. Rules considered and not adopted

* **A change of harmony at the resolution** (Ex.11k–l, Ex.16): in `suspension` and `convert` the basis fixes one chord a beat. In `below` the chord is read at the principal vertical, which is the resolution, so a suspension into a new harmony is read as that harmony (K3-B-02) [I] (Q123).
* **Suspensions over more than one beat** fall on a strong beat (p.154): every suspension here resolves within its beat, which Kennan allows on any beat.
* **Chains, double suspensions and delayed resolutions** (Ex.13–16): judged note by note like any other suspension; no rule of their own.
* **The three-voice version of a four-part chorale** (p.162 item 3; Workbook p.52): needs four-voice input. Later, with four voices (Q129).
* **Error detection, trio-sonata analysis and sequences** (Workbook pp.45–46, 53–56): analysis tasks, not writing exercises.

## 11. Open questions

Q122–Q129 in `open-questions.md`, each with a default the checker already uses.

## 12. In the app

Built as planned, with these details:

1. **Exercises** (`src/library/threeKennan.ts`). Each is built on a three-voice 1:1 answer Punctus keeps for a metred cantus (`THREE_ANSWERS`, nine settings): `suspension` (the middle voice, at 2 notes a beat), `convert` at 2, 3 and 4 notes a beat (all three voices), `middle` (the outer voices held a beat each, the setting's own numerals given) and `below` (the cantus on top only, the two lower voices at 2 notes a beat). Offered under the Kennan profile, three voices, from the picker's "Exercise" list beside "Note against note". An exercise is offered only where Punctus keeps an answer: 48 of 51 (no answer found for K7 `middle`, K9 `middle`, K9 `convert` at 4).
2. **Editing.** The stage V editor on three staves: values in pulses, ties across the beat, the opening rest; "Other voice" (V) goes round the voices being written; the given voices are locked. The chords are shown under the staves and cannot be pinned, in `below` too for now (Q125).
3. **Engine** (`src/counterpoint/three/kennan.ts`, `kennanScore.ts`). Matches the reference on the 37 fixtures and on 600 generated near-misses. While the student is still writing, the app runs it on the beats written so far (a fragment): in `middle` and `below` the principal verticals stop at the first beat that is not yet written. The reference is only run on complete exercises, so it has no such case.
4. **Solutions.** Each offered exercise keeps one answer, free of errors and warnings, in `src/library/threeKennanAnswers.ts`. The answers were found offline by decorating the kept 1:1 setting beat by beat under the app's own analysis; the generator is kept in the project files, not the repository. The solver is not run live for these kinds.
5. **Lessons.** Unit 14 lessons 14.2 (suspensions), 14.3 (quicker notes), 14.4 (a middle voice) and 14.5 (two voices below a melody), all drafts, on K1's setting from the fixtures.
6. **Explanations** (`src/feedback/threeKennan.ts`) for the `T3K.*` rules, with three-voice wording for `TND.BASIS`, `TND.PULSE.GAP`, `TND.UNDIVIDED`, `TND.ALTERNATION` and the given chord (`TN.HARM.PIN`).
