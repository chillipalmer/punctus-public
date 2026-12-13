# Suspensions (Kennan): labelling, creating, delayed resolutions, chains

Status: draft 1 (2026-12-13), research for work package P5 of the coverage plan (`coverage/plan.md`, M2a). Executable twin: `tools/tsu_reference.py`. Shared contract: `fixtures/tonal-suspensions.json` (24 fixtures, all on Punctus's own settings). Profile: `kennan-tonal-1to1`. This chapter adds **exercise formats** and two readings of the suspension. Its harmony and its rules are those of the stages it builds on: `rulebook-tonal-fourth.md` (syncopation, the suspensions to avoid), `rulebook-tonal-divided.md` (divided activity), `rulebook-tonal-mixed.md` (the mixed-figure line) and `rulebook-three-voice-kennan.md` (three voices).

Citation tags as in `source-review.md` §1. "Kennan" is *Counterpoint*, 4th ed. (1998); "Workbook" his *Counterpoint Workbook*. Both are under copyright: their examples are never shipped, and every passage here is Punctus's own.

## 0. What Kennan asks for, and what Punctus has

| Source | What it gives | In Punctus before this chapter |
|---|---|---|
| Kennan pp.65–67 | Fourth species as "a 1:1 counterpoint with one of the voices shifted by half a beat"; some shifts work, some do not | Stage IV writes a syncopated line against a cantus |
| Kennan pp.67–71 | Preparation, suspension, resolution; the usual and the avoided suspensions; retardations; 7-8; **delayed** (Ex.19) and **ornamented** (Ex.20) resolutions; **chains** (Ex.21); **placement and length** (Ex.22); "changing the harmony and letting voices move ... as the resolution takes place ... should not be employed in our present work" (p.71) | TN4.* rules in Stage IV; ties in Stages V–VI and freer rhythm. Delayed resolutions are errors (TND.TIE.UNUSABLE) |
| Kennan pp.73–75 | Ties in 3:1 and 4:1 (Ex.27–29): "a suspension, anticipation, or chord tone must be involved" | Stage VI accepts any tie within a 3:1 or 4:1 figure, judged by TND.TIE.UNUSABLE and TN4.SUSP.* (`rulebook-tonal-mixed.md` §3) |
| Kennan pp.151–155 | Three voices: suspensions named from the bass; strength by the note of resolution; the doubled resolution; chains, "the bass ... alternately down a 4th and up a 2nd" (Ex.13–14); **double suspensions** (Ex.15); delayed resolution (Ex.16); harmonic change at the resolution (Ex.16–17) | The three-voice `suspension` kind: one suspension in the middle voice (p.160) |
| Kennan p.160 | "Three voices in 1:1 relationship are given and the student is asked to create a suspension in one of the two lower voices" (Ex.24) | Built (14.2) |
| Workbook p.31 A | "Convert the 1:1 counterpoint ... to fourth species by delaying the upper voice by half a beat. In (c), delay the lower voice instead. Where suspensions result, indicate the suspended note with an S, the note of resolution with an R; also add figures ... If a harmony tone results, indicate that with an H. If the result of shifting a voice is unsatisfactory, mark the beat in question with a U" | **Missing** |
| Workbook p.31 B | "By means of a tie or a repeated note, create a suspension in each of the following, in the voice marked X ... Below each suspension add numbers describing it (4-3, etc.)" | **Missing** |
| Workbook p.32 C–D | "Create suspensions in the following passage. Have some in the upper voice, some in the lower. Indicate each suspended note with an S and add numbers"; "By means of ties, convert the following passage to fourth-species counterpoint" | **Missing** (D is Stage IV on a given 1:1) |
| Workbook p.33 E | "Suspensions; exercise in error detection ... identify the error involved" | Stage IV spot-the-error drills, not focused on suspensions |
| Workbook p.34 | Label S, R and figures in Bach, Telemann and Couperin passages ("be prepared to comment on any delayed or ornamented resolutions"); D: "write a short two-voice passage that contains several suspensions" | Labelling real music is analysis (P11, needs encodings). The passage is **missing** |
| Workbook p.49 | Three voices: A, one suspension in a lower voice; B, "create suspensions (especially the 'chain' variety) wherever appropriate"; C, "write a passage in three voices containing several examples of suspension" | A built; **B and C missing** |

## 1. Finding a suspension (SU.FIND)

A note held into a beat whose chord does not contain it is a suspension when a later note of the same voice, struck within that beat, is a chord tone a step away: below for a suspension, above for a retardation (TN4.RETARDATION). This is the rule the free checkers already apply (TND.TIE.UNUSABLE), now with two readings added:

**SU.DELAYED: a delayed resolution.** "Suspensions do not always resolve directly; the resolution may be delayed by the insertion of one or more notes between the suspended note and the note of resolution" (p.69 Ex.19 [S]; three voices p.155 Ex.16). With delayed resolutions on, the resolution is the first note struck later in the beat that is a chord tone a step **below**; only if there is none is a chord tone a step above taken as a retardation. So the suspended note may "move upward before resolving downward", which "must not be mistaken for retardations" (p.69 [S]). The inserted notes are judged as notes of the line (a leap down a third to a non-chord tone that then steps to the resolution is an appoggiatura, `rulebook-tonal-florid.md`). The beat bounds the delay: the resolution comes before the next beat, because a change of harmony at the resolution is not used in this work (p.71). Option `delayed` in `tnd_reference.py`, `t3k_reference.py` (`ParamsK.delayed`) and `tnr_reference.DELAYED` (also used by `tnf_reference.py`); off by default, so the app and the references agree until the app takes it up (Q251). Fixtures SU-D-K1-THIRD, SU-D-K1-UPWARD-FIRST, SU-P-K1-MODEL (beat 3).

**Ornamented resolutions** (p.70 Ex.20: "the note of resolution is heard briefly, ornamented by one or more neighbor tones, in advance of the point where the real resolution occurs"). The first note after the suspension is then already the resolution, so the existing reading accepts it, and the neighbour tone is judged as a neighbour. No rule of its own (Q259). Fixture SU-P-K1-ORNAMENTED.

**Figures (SU.FIGURE).** Kennan names a suspension by the interval at the suspension and at the resolution (7-6, 4-3, 9-8, 2-3; p.67), in three voices from the bass, or between the outer voices when the bass is suspended (p.153). Punctus reduces compound intervals by octaves, keeps a ninth a ninth (9-8 is not 2-1, p.68), and keeps the distance between the two numbers (9-10 in the bass, p.153 Ex.11). In two voices the other voice is measured where the suspension begins, since it holds through the resolution (p.71). Three voices use the existing `t3k_reference.suspension_name`.

**SU.CONSONANT (suggestion).** A suspension whose suspended note forms a 3rd, 5th, 6th or octave with the voice it is measured against (6-5, 5-6 in the bass). Kennan lists the 6-5 as "possible" (Ex.17a) and these are suspensions in his sense (nonharmonic to the implied harmony), but "those containing a 2nd or a 7th are somewhat more effective" (p.68 [P]). Counted by SU.COUNT. Fixture SU-C-K4-CONSONANT (Q254).

**SU.MOVES (warning).** In two voices, the other voice strikes a note between the suspension and its resolution. "Two further possibilities, those of changing the harmony and of letting voices move to other chord members as the resolution of a suspension takes place ... should not be employed in our present work" (p.71 [S]). In the create exercise it can only happen when both voices are tied at once. Not added to Stage V, where Q97 leaves the interval of resolution unjudged (Q253). Fixture SU-C-K9-BOTH-AT-ONCE.

**SU.CHAIN.** Suspensions on successive beats in one voice, each resolution held over as the next suspension (p.70 Ex.21, p.154 Ex.13). Named, and required where the exercise asks for a chain. Fixture SU-T-K1-CHAIN.

## 2. Label the suspensions (Workbook p.31 A, p.33)

**The exercise.** A two-voice fourth-species passage on one of the library's metred cantus. It comes from one of three places:

1. the cantus's kept 1:1 setting (`KENNAN_BASES`) with the **upper voice delayed** by half a beat;
2. the same with the **lower voice delayed** (Workbook p.31 (c));
3. Punctus's kept Stage IV answer (`KENNAN_SYNC_ANSWERS`), or the student's own.

Delaying a voice keeps its notes and makes each enter half-way through its beat (F4.SHAPE), so the passage is a Stage IV passage with the delayed voice as the syncopated line and the other as the cantus, and the Stage IV checker reads it. The student labels each tied note:

| Label | The tied note on the beat is | Test (Stage IV reading) |
|---|---|---|
| **S** + figures | a suspension (or retardation), resolving to the offbeat note | not a chord tone; the offbeat note a step away and a chord tone |
| **H** | a harmony tone, kept "as the same harmony ... or the harmony may change" (p.72) | a chord tone |
| **A** | the arrival of an anticipation (p.71): the note was sounded early on the beat before | a chord tone, struck off the previous beat as a non-chord tone |
| **U** | unsatisfactory: "if the result of shifting a voice is unsatisfactory, mark the beat ... with a U" | the beat has an error or warning, or no reading |

Kennan's R marks the note of resolution, which here is always the offbeat note after an S, so Punctus does not ask for it separately. A is Punctus's addition: Kennan's delayed voices cannot produce one, but kept answers do (Q250).

**SU.LABEL (error)** when the label is not accepted. A beat with only a warning (a retardation in the bass, a 4-5) accepts either its label or U; a beat with an error accepts only U. **SU.FIGURE (error)** when an accepted S has the wrong figures, or none. Fixtures SU-L-K1-UP, -K1-LO, -K1-KEPT, -K2-UP, -K7-UP.

Shifting a clean 1:1 setting does not always work, which is Kennan's point: K1's setting with the lower voice delayed gives three U beats of seven.

## 3. Create suspensions with ties (Workbook p.31 B–C, p.32)

**The exercise.** A clean 1:1 setting (the library's kept basis). The student ties notes over, and nothing else: at a tie, the note of the beat before is held over the first half of the beat and the beat's own note sounds on the second half. The checker is divided activity at two pulses a beat (`tnd_reference.py`), which keeps each beat's basis and chord (TND.BASIS) and judges every tie, with **delayed resolutions on** and its **rhythm rules off** (TND.PULSE.GAP, TND.ALTERNATION, TND.RHYTHM.SNAP, TND.UNDIVIDED): the beats without a tie keep the 1:1 rhythm on purpose, as in the three-voice suspension kind (p.160). On top:

| Rule | Severity | When |
|---|---|---|
| SU.NOT_A_TIE | error | A note other than the beat's basis note: "by means of a tie or a repeated note" (Workbook p.31 B). Repeated notes are not offered, as in Stage IV (Q90) |
| SU.SPOT | error | No suspension (falling) in the voice and beat marked (Workbook p.31 B, "in the voice marked X") |
| SU.COUNT | error | Fewer suspensions than asked for (p.32 C "create suspensions"; Workbook p.49 C "several") |
| SU.BOTH_VOICES | error | All in one voice where some in each were asked for (p.32 C) |

The figures are part of the answer (SU.FIGURE, as in §2), asked once the ties are in.

**Which tasks the library can set** (`python3 -I tools/tsu_reference.py --spots`). A single tie that gives a suspension with no error or warning, on each kept basis:

| Basis | Clean single ties | All together clean |
|---|---|---|
| K1 | upper 2 (7-6) | 1 |
| K2 | upper 4, 5, 7 (7-6); lower 4, 5 (5-6), 6 (7-8) | 6 |
| K3 | upper 5 (4-3) | 1 |
| K4 | upper 3, 4, 5 (7-6); lower 4, 5, 6 (5-6) | 6 |
| K5, K10 | none | – |
| K6 | upper 3 (7-6), 5 (9-8), 6 (7-6), 7 (4-3); lower 2 (5-6) | 5 |
| K7 | upper 2 (7-6), 3 (4-3), 5 (4-3); lower 6 (9-10) | 4 |
| K8 | upper 3, 9 (9-8), 4, 10 (7-6), 6, 8 (4-3); lower 5, 6, 8 (9-10) | 9 |
| K9 | upper 3, 8, 9 (4-3), 4, 10 (9-8), 5 (7-6); lower 3, 8, 9 (9-10) | 9 |

So: the marked-spot task (B) on all eight bases that have a spot; the "some in each voice" task (C) on K2, K4, K6, K7, K8 and K9, asking for three (Q256). K2 and K4's lower-voice spots are the consonant 5-6, so the task there needs one dissonant suspension per voice where it can (K2 lower 6, the 7-8). Fixtures SU-C-*.

**Convert the whole passage (Workbook p.32 D)** is Stage IV on the given 1:1, with every note of one voice delayed; §2's "delay a voice" source gives the same passage for labelling. Nothing new is needed for it.

## 4. Error detection (Workbook p.33 E)

The Stage IV spot-the-error drill (`rulebook-tonal-drills.md` §1) with its rule-first choice limited to the suspension rules: TN4.TIE.UNUSABLE, TN4.OFFBEAT.UNUSABLE, TN4.PARALLEL, TN4.RETARDATION, TN4.SUSP.* and TN.SEVENTH.RESOLUTION. The survey (`tdr_reference.py --survey`) has 68 such one-note drills on the nine kept syncopated answers (unusable tie 29, parallels across the tie 16, unusable offbeat 15, retardation in the bass 5, seventh not resolved 3). One-note changes almost never make an avoided suspension (2-1, 3-4, 5-4), so those stay with the lessons (Q258).

## 5. A passage with several suspensions (Workbook p.34 D, p.49 C)

**Two voices.** "Write a short two-voice passage that contains several suspensions." Punctus sets this as Stage VI (the mixed-figure line, `rulebook-tonal-mixed.md`) on a library cantus, with delayed resolutions on and SU.COUNT (three). A free two-voice passage with no cantus has no harmony for the checker to read; the cantus gives it one, as in every Punctus exercise (Q255). Fixtures SU-P-K1-MODEL (four suspensions, one delayed), SU-P-K1-FEW.

**Three voices.** Workbook p.49 B ("create suspensions, especially the chain variety, wherever appropriate") is the three-voice `suspension` kind with every voice editable, T3K.SUSP.NONE replaced by SU.COUNT, and SU.CHAIN where a chain is asked for; p.49 C ("a passage in three voices containing several examples") is the same with SU.COUNT three. Double suspensions (Ex.15) and retardations count, each voice for itself. Fixtures SU-T-K1-CHAIN, -NO-CHAIN, -COUNT, -DOUBLE. Chains are offered only on settings where one exists (Q257).

## 6. Length and placement (p.70 Ex.22; p.154)

"Eighth-note suspensions ... may occur on any beat. Quarter-note suspensions should occur only on strong beats ... The preparatory note should be at least as long as the suspended note itself"; in three voices, "in suspensions involving more than one beat the suspended note must fall on a strong beat" (p.154).

* The preparation is already judged: TND.TIE.LONGER ("it is normally weak to tie a note to another note of longer value", p.78) is the same rule as Ex.22c–d, and now cites both.
* A suspension that lasts a whole beat and resolves on the next one cannot be read today. Every Punctus checker reads one chord a beat from a consonant chord tone in that beat, and such a beat has none in the suspended voice; the resolution falls in the next beat, which Kennan's own rule says keeps the harmony (p.71). Reading it needs a harmony layer that can take a beat's chord from its resolution, which is what the Bach florid mode (half-bar harmony, `rulebook-bach-florid.md`) builds. Deferred (Q252).

## 7. Ties in 3:1 and 4:1 (pp.73–75)

Stage VI already writes them: a note tied into a beat must be a suspension, an anticipation or a chord tone (TND.TIE.UNUSABLE), and the avoided suspensions apply to the ties (TN4.SUSP.*). Kennan's Ex.27a (a line delayed by a third of a beat) is a Stage VI line whose every beat is `-+x+y`. Ties between groups of four are "uncommon ... a halting effect" (p.75), left to TND.PULSE.GAP and TND.TIE.LONGER (Q186). With delayed resolutions, coverage item KEN.06.06 is complete in its tie half; its reduction half is the reduce drill (PR 84).

## 8. Fixtures

`fixtures/tonal-suspensions.json`, checked by `python3 -I tools/tsu_reference.py fixtures/tonal-suspensions.json` (in CI). Built by the project files' `punctus/tools/suspensions/build_fixtures.py` from the library's settings; every expectation was read by hand.

| Group | Fixtures | What they show |
|---|---|---|
| label | SU-L-K1-UP, -K1-LO, -K1-KEPT, -K2-UP, -K7-UP | S, H, A and U from both delays and a kept answer; wrong label, wrong or missing figures |
| create | SU-C-K7-SPOT, -K7-WRONG-SPOT, -K8-BOTH, -K8-ONE-VOICE, -K8-SHORT, -K8-BAD-TIE, -K8-NOT-A-TIE, -K2-SEVEN-EIGHT, -K4-CONSONANT, -K9-BOTH-AT-ONCE | the marked spot, the count, both voices, a tie that is no suspension, a passing note, 7-8 (p.69), a consonant 5-6, both voices tied at once |
| delayed | SU-D-K1-THIRD, -K1-UPWARD-FIRST | Ex.19a and 19b at four notes a beat, with the option off and on |
| three voices | SU-T-K1-CHAIN, -NO-CHAIN, -COUNT, -DOUBLE | a chain, no chain, too few, a double suspension |
| passage | SU-P-K1-MODEL, -K1-FEW, -K1-ORNAMENTED | several suspensions, one delayed; too few; an ornamented resolution |

## 9. Open questions

Q250–Q259 in `open-questions.md`. The project owner decided Q251 and Q252 on 2026-12-12: delayed resolutions now, beat-long suspensions later (with the Bach florid harmony reading).

## 10. In the app

- **Delayed resolutions** (SU.DELAYED, Q251): `src/counterpoint/tonal/suspension.ts` `resolutionOf`, used by divided activity (`divided.ts`), freer rhythm and Stage VI (`rhythm.ts`) and three voices (`three/kennan.ts`). On by default, as in the reference checkers (`tnd`, `t3k`, `tnr`).
- **Exercises.**
  - *Label the ties* (Stage IV, Suspensions, "Label ↑" / "Label ↓"; `library/kennanSuspensions.ts`): the 1:1 basis of K1-K4, K6-K9 with the upper or lower voice delayed. The labels go in the row under the staves (S with figures, H, A, U). `suspensionLabels.ts` is the twin of `tsu.labels` and `check_labels`.
  - *Ties* (Stage V, Suspensions; `library/kennan.ts` `tiesExercise`): the divided-activity score at two notes a beat, with the task of §3. K1 and K3 have a marked spot; the other six ask for three suspensions, some in each voice.
  - *Stage VI with suspensions*: at least three. Only K1 has a kept answer so far (SU-P-K1-MODEL).
  - *A chain of suspensions* (three voices, `library/threeKennan.ts`): ties only, in any voice, on the eight kept settings with an answer (K10 has none).
  - *Not built:* a suspension focus for the Stage IV spot drills; a free three-voice passage.
- **Feedback.** Explanations are in `feedback/suspensions.ts`, and lesson 12.5 "Working with suspensions" teaches the labels, delayed resolutions and chains.
- **Parity.** `src/counterpoint/tonal/suspension.test.ts` runs all 24 fixtures through the app's engines. The `expectOff` runs stay in Python only.
