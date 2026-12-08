# Exercises that link the species

Status: draft 2 (2026-12-08). Implemented in `src/counterpoint/link.ts` (the frame reading and the checks), `src/counterpoint/linkSolve.ts` (the solver for elaborate exercises), `src/library/linking.ts` (the exercises), `src/app/elaborate.ts` and `src/app/LinkPanel.tsx`; the Learn unit is `src/learn/unit9.ts` with its drill in `src/learn/frameDrill.ts`. Shared contract: `fixtures/linking.json` (the frame of all 35 of Fux's florid two-voice figures, 9 reduce cases, 5 elaborate cases, and which of his 10 first-species figures can be elaborated into each species), run by `src/counterpoint/link.test.ts`. Check version: `LINK_VERSION` 1.0.0.
Citation and claim-type tags (S, S-ed, S-ex, E, I, P, U): see `source-review.md` §1.

Two kinds of exercise join the species to each other, as the project owner's standing direction asks (roadmap item 3):

* **Elaborate a frame.** A first-species counterpoint (the *frame*) is given. The student writes second, third, fourth or fifth species over the same cantus, keeping the frame's notes as the structural notes of the new line.
* **Reduce to the frame.** One of Fux's florid figures (second to fifth species) is given. The student writes its note-against-note frame: one whole note per bar, chosen from the notes the counterpoint sounds in that bar.

Both are exercise formats in the sources: the Kennan Workbook has "converting a given 1:1 setting to other rhythms", "fourth species made from 1:1 by delaying notes" and "reducing a fourth-species piece to its 1:1 basis" (`source-review.md` §4 [S]). The idea under them is stated by Fux for fourth species, the tied dissonances "are nothing but retardations of the notes following" (Fux/Mann p.56 [S]); by Cherubini, leaving out the syncopation "affords complete proof" of the counterpoint (p.18 [S]); and shown by S&S, a fourth-species line is a first-species line displaced by half a bar (pp.78–79, Ex.4-3 [S-ex]). See `rulebook-fourth-species.md` T4.REDUCTION.

---

## 1. Definitions

**LINK.FRAME: the frame of a bar.** The one note of the counterpoint that stands for the bar in a note-against-note reading. It is always a note *struck* in the bar (not a note tied over into it) and *consonant* with the cantus.

**Accepted and shown.** For each bar the reading gives a set of *accepted* frame notes (usually one) and the one Punctus *shows* as the answer. A student's frame note is right if it is accepted.

## 2. Where the frame is, species by species

| Species | The frame of an ordinary bar | Basis |
|---|---|---|
| Second | The downbeat | The downbeat must be consonant, the weak half may pass (Fux/Mann p.41 [S]); fifths on successive downbeats are faulty because the half note between does not hide them (p.43 [S]): the downbeats are heard as the frame [I] |
| Third | The first quarter | The first quarter must be consonant (Fux/Mann p.50 [S]; Jeppesen p.123 [S]; S&S p.56 [S]) [I] |
| Fourth | The second half, the consonance the syncopation delays. Where the syncopation is broken and the downbeat is struck as a consonance, the downbeat is also accepted | Fux/Mann p.56 [S]; Cherubini p.18 [S]; S&S pp.78–79, Ex.4-3 [S-ex]; breaking the species, Fux/Mann p.60 [S] |
| Fifth | A consonance struck on the downbeat or the half-bar; where the downbeat holds a suspension, the note it resolves to (a step below) | The fourth-species reading extended to the mixed values [I] |

Three bars are read differently in every species:

* **Bar 1 after the opening rest:** the first note, which the rules judge as the opening interval (all rulebooks, "The opening").
* **The penultimate bar:** the note each species judges its cadence on, the last note of the bar, or in fifth species the note before a last note that anticipates the final (`rulebook-second-species.md`, `-third-`, `-fourth-`, `-fifth-` "The cadence" [S]; Fux/Mann p.42 [S]; S&S p.68 [S]). This is shown; the main-beat reading above is also accepted. In Fux's second-species cadence the fifth on the downbeat is decoration, and the sixth (or third) on the second half is the first-species cadence.
* **The last bar:** the final whole note.

**Fallback [I].** A bar with no consonance struck on a main beat (a decorated bar such as Fig.82 bar 2 or Fig.86 upper bar 6) accepts a consonance held over into its downbeat, else any struck consonance, and shows the first. Two of the 35 figures need it.

**Why a set and not one note.** Where a bar has two consonances on its main beats, both are defensible frames and the sources do not choose between them (a fifth-species bar of two consonant halves, a fourth-species bar whose syncopation is broken). Punctus accepts both and shows one, rather than marking a musically sound reading wrong [P]. The frame shown for every one of Fux's figures, with its alternatives, is in `fixtures/linking.json`.

## 3. Elaborate a frame

**The exercise.** The species' usual exercise on the cantus, with the frame shown above it, bar for bar. The frame comes from one of three places, which the student chooses:

1. Fux's own first-species counterpoint on that cantus and side (Figs.5, 6, 11–15, 21–23), where he wrote one;
2. the student's own finished first-species counterpoint on that cantus and side;
3. the best first-species answer Punctus's solver finds (the first of "Other solutions").

In second and third species the frame notes are entered and locked on the downbeats from bar 2 to the antepenultimate bar and in the last bar. Bar 1 is left to the student, because the line may begin after a rest, and so is the penultimate bar, because there the cadence puts the frame note last (§2). In fourth and fifth species nothing is entered: the student delays the frame (fourth) or decorates it freely (fifth).

**LINK.ELABORATE.FRAME_KEPT** (error). In each filled bar the frame note must be one the student's bar accepts (§2). Cases: `missing` (the bar does not sound it), `displaced` (it is there, but held over, dissonant, or not on the beat that carries the frame). Fixtures LE-01 to LE-05. The species' own rules apply as usual.

**Checked before it is shown.** Not every first-species line can be elaborated in every species without breaking a rule. Before an elaborate exercise is shown, the solver enters the frame notes at their places and searches the notes between them (`verifyElaboration`), first with the opening rest and then without it; in fifth species it tries up to 12 of the rhythms "Other solutions" uses. If no answer is found the exercise is not offered and the student is told why. For Fux's ten frames (strict profile, `fixtures/linking.json` "elaborations"):

* 39 of the 40 combinations can be elaborated.
* Figs.5, 6 and 23 into second species need the line to begin on the downbeat: their first two frame notes are the same, and second species does not repeat a note (CP2.MEL.REPEAT: Jeppesen p.114 [S]; S&S p.42 [S]; an error in the strict profile, not in `fux-literal`), so the frame note cannot follow the opening rest. The exercise then begins on the downbeat and says why.
* **Fig.22 into second species cannot be elaborated**: in bars 7–8 (A4 over F4, then B4 over E4) every second half either makes fifths with the next downbeat or reaches the fifth by similar motion. Fux keeps this line for first species only.

**Other solutions** keep the frame: the solver works with the frame entered (`withFrame`), and every answer is checked by the same analysis, which includes LINK.ELABORATE.FRAME_KEPT.

## 4. Reduce to the frame

**The exercise.** A first-species exercise on the passage's cantus (one whole note per bar), with the passage shown above it at the same bar width. The passage comes from one of three places, which the student chooses:

1. one of Fux's florid two-voice figures in the library: Figs.33–45 (second species), 55–60 (third), 73–78 (fourth) and 82–88 (fifth);
2. a florid line Punctus's solver writes on any library cantus, side and species (the best-ranked of its "Other solutions", from a short search);
3. the student's own finished counterpoint in that species on that cantus and side.

The passage is stored in the fixture notation of its species (`passageText` in link.ts writes a score back in that notation; a test checks it reproduces all 45 of Fux's figures exactly), so all three are checked the same way.

**Historical passages other than Fux's [I].** Cherubini's two-part examples of the later orders are written on his tonal subject Ex.29 (`cantus-sources.md` §3A), which the strict library keeps out, so they are not offered yet; they belong with the tonal profile. Mozart's Attwood studies wait for three and four voices (§3D).

**LINK.REDUCE.FRAME_NOTE** (error). Each note of the student's frame must be accepted for its bar (§2). The message says which kind of mistake it is, and for the first three what the frame is:

| Case | The note is … | Fixture |
|---|---|---|
| `dissonant` | in the bar, but dissonant with the cantus (a passing note, neighbour or suspension) | LR-04, LR-09 |
| `held-over` | only held over from the bar before (it belongs to that bar's frame) | LR-07 |
| `weak` | consonant, but not on the beat that carries the frame | LR-03 |
| `octave` | not in the bar, though the same note is there in another octave | LR-05 |
| `absent` | not in the bar at all | LR-06 |

**What the frame shows (notes).** Once written, the frame is judged by the first-species rules on perfect consonances only (CP1.PERFECT.\* and CP1.VERT.UNISON_INTERIOR), and what they find is shown as notes, never as errors: these are what the decoration was hiding. This is Cherubini's test (p.18 [S]), and the same question as Q40 and Q57: Fux's Fig.76, reduced, has fifths in five bars running, which his 4-5 suspensions below separate (Mann n.4 p.62 [S-ed]). The frame's own melody is not judged, because it is not sung. In a reduce exercise the other first-species rules and the pending checks are not shown.

**The answer.** "The frame Punctus reads" shows the frame of §2 at any time, with the reason for each bar.

## 5. In the app

* Practice → **Elaborate a frame**: cantus, target species (second to fifth), side, and where the frame comes from. **Reduce to the frame**: where the passage comes from (Fux's figures, a line Punctus writes, or the student's own finished work), then one of Fux's figures grouped by species, or the cantus, species and side.
* **Step by step through the species.** One frame taken through second, third, fourth and fifth species in turn. It starts either from a finished first-species exercise on a library cantus (whose line becomes the frame) or from any elaborate exercise. A bar of steps shows which are finished on this same frame (a step counts only if its frame is identical), opens any step, and offers "Next step" once the current one is finished without errors. From the third step on, the student's own finished previous step is shown under the frame. Each step is an ordinary elaborate exercise (`chainStepId` in library/linking.ts names it), checked by the solver before it opens, so the chain needs no new record type.
* The frame or passage is drawn above the exercise, read-only; a button puts it in the main score so it can be played.
* Feedback, hints (with their own wording for both checks), repairs, the dead-end check and progress work as in the other exercises, since the checks are part of the analysis. A reduce exercise shows "The frame Punctus reads" instead of "Other solutions".
* The exercise is stored as an ordinary score: the frame or passage is a lesson constraint on its context (`link.frame` with the frame's notes, or `link.passage` with the figure in its species' fixture notation), so saved work, backups and history need no new record type.

## 6. Learn: Unit 9

* **9.1 The frame under the line** and **9.2 Elaborating and reducing** (`src/learn/unit9.ts`), drafts for the maintainer's review like the other lessons. One original frame above CF1 is shown elaborated into every species; every example is judged by its species' checker and, where it says so, by the linking checks, so a test proves each raises exactly the findings listed.
* **Find the frame** drills: a bar of one of Fux's florid figures with the bar before it; the learner picks the note that carries the frame. The answer is the same reading as §2 (every accepted note counts), and each wrong option is explained as a dissonance, a note held over, or a consonance on a weaker beat. 9.1 asks about second and third species, 9.2 about fourth and fifth (305 bars in all).
* Lesson suggestions: LINK.REDUCE.FRAME_NOTE points to 9.1, LINK.ELABORATE.FRAME_KEPT to 9.2.

## 7. Not done yet

* Historical passages other than Fux's for reduce (§4).
* Open questions Q61–Q65 were answered on 2026-12-08: the maintainer kept every default.
