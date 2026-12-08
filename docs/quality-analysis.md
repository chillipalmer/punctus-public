# Musical-quality analysis

Status: version 1 (2026-12-08). The design was reviewed by the project owner, who decided Q66 and adopted the defaults of Q67–Q70. The measures are in `src/counterpoint/quality.ts` (`QUALITY_VERSION` 1.2.0), the words in `src/feedback/quality.ts`, and the panel in `src/app/QualityPanel.tsx`. Which measures run in which species is set by each profile's `quality` section (quality settings version 1.2.0: 1.1.0 added the later-species measures of §3.6, 1.2.0 the gap-fill measure). The calibration test is `src/counterpoint/quality.test.ts`, and the survey behind §5 is `src/counterpoint/quality.survey.test.ts` (run with `QUALITY_SURVEY=1`).
Citation and claim-type tags (S, S-ed, S-ex, E, I, P, U): see `source-review.md` §1.

The brief asks Punctus to "distinguish technical compliance from musical quality", because "a technically legal passage may be uninteresting" (Brief §3). The rules already say what is correct. This document designs the other half: a plain account of how a correct line *sounds*, in five aspects (melodic contour, the climax, independence of the voices, intervallic variety and the cadence), each grounded in what the sources say about good counterpoint.

---

## 1. Principles

1. **Separate from the rules.** The analysis never produces a finding, a severity or an error. It never changes what is correct, never blocks progress and never counts against the student. It has its own panel, its own wording and its own version number (`QUALITY_VERSION`), so a change of taste never changes a `ruleVersion` and a change of rule never changes a quality reading.
2. **Description, not a grade.** Each aspect gets a word, not a score: *reads well*, *mixed*, or *worth another look*. There is no overall mark. The sources themselves weigh these things against each other case by case. S&S accept more perfect consonances to get rid of a repeated pattern, because "all things considered" that is the better solution (S&S p.22 [S]), and Jeppesen warns that "a guaranteed procedure for the production of beautiful melodies does not exist" (Jeppesen p.110 [S]).
3. **Transparent.** Every reading is a count with a stated threshold, and the panel can show its working: what was counted, where in the score, and the threshold it was compared with. Every measure cites the page it comes from, and the thresholds are marked [P] where Punctus chose them.
4. **Fux reads well.** Fux's own figures are the floor, as they are for the rules (`rule-profile-comparison.md`): a measure is kept for a species only if Fux's figures read at least as well on it as plain rule-valid answers do (§5). A measure that fails this test is not an aesthetic truth Fux missed. It is a later author's taste, and it waits for a profile that follows that author.
5. **No double counting.** Some tendencies are already rules at suggestion level, with fixtures (for example `MEL.CLIMAX.REPEATED`, `CP1.CLIMAX.COINCIDENT`, `MEL.STEPWISE.SHARE`, `CP1.MOTION.SIMILAR_SHARE`, `CP1.IMPERFECT.RUN`). The analysis does not measure them again. When one of them fires, the quality panel points to it ("the rules already noted …").
6. **Deterministic and local.** Pure TypeScript in the music core, no AI, no server. The same score and versions always give the same reading.

## 2. What is read

The analysis reads two layers of the counterpoint, the same two that the linking exercises use (`linking-species.md` §2):

* **The line:** every note the counterpoint strikes (tied continuations left out). Contour and climax are read here, because that is what a singer sings.
* **The frame:** one structural note per bar, the note-against-note skeleton (the downbeat in second and third species, the delayed consonance in fourth, the struck consonance or resolution in fifth). Independence, variety and the cadence are read on the frame against the cantus, because that is where the two voices meet.

The analysis runs only on a finished line (every bar filled). Until then the shape cannot be judged.

## 3. The five aspects

Each measure below has an id, a plain explanation of the kind the app would show, the sources, and the exact reading. Thresholds are listed in `QUALITY_PARAMS`.

### 3.1 Contour: the shape of the line

**Why it matters.** A good line has direction: "a clearly defined beginning and goal" (S&S p.4 [S]). S&S name the qualities a well-made line has in embryo: "direction, continuity, variety, balance, and completeness" (p.3 [S]). Rising lines build intensity and falling lines relax it, and "a feeling for the balanced rise and fall of tension" is a first step towards a sense of form (Belkin p.8 [S]). Kennan asks for a pleasing balance "between conjunct and disjunct motion and between ascending and descending motion" (Kennan p.5 [S]).

| Id | What the student sees | Reading | Sources |
|---|---|---|---|
| Q.CONTOUR.RUN | "The line runs a long way in one direction without turning." | The longest run of notes in one direction (repeats skipped). *Mixed* beyond 6 notes in first and fourth species, 8 in second, 9 in third and fifth; *worth a look* two notes beyond that [P]. | S&S p.7: excessive motion in one direction unbalances a line; "in most cases, five tones seems to be the limit" in a cantus, more in a longer line [S]. Raised to 6 because Fux's Figs.12 and 23 run six notes [I]. |
| Q.CONTOUR.EVEN | "Long stretches of steps only: a leap now and then gives the line relief." | *Worth a look* if the line never leaps; *mixed* if the longest stepwise stretch covers 6 bars or more and half the exercise [P]. | S&S p.47: bars 3–8 of an exercise "only stepwise motion; the line lacks variety" [S]; S&S p.43: "too much unrelieved stepwise motion" [S]; Jeppesen p.110: "scales alone are not sufficient" [S]. |
| Q.CONTOUR.CENTRE | "One note keeps coming back, so the line circles instead of going somewhere." | The share of the line taken by its most-used pitch: *mixed* above 34 %, *worth a look* above 44 % [P]. | S&S p.8: "no single tone should sound so often that it dominates" [S]; Gauldin 16c p.19: periodic return to one pitch gives "static motion with little sense of directed motion" [S]; Kennan p.38: a voice that "keeps returning" to one note has an uninteresting curve [S]. |
| Q.CONTOUR.REPEAT | "A group of notes comes back unchanged, which breaks the line into pieces." | The same three pitches, in order, twice without overlap. First species only (§5). *Mixed* [P]. | S&S p.8: in so short a line "the repetition of even three tones is disturbing", and sequences break the line into "quasi-independent units" [S]; S&S p.22 and p.47 correct exactly this [S-ex]. |

### 3.2 The climax

**Why it matters.** The high point is "at once the goal of the first motion and the initial point of the second" (S&S pp.4–5 [S]). Kennan: placing it "somewhere in the second half is the most usual arrangement, since that allows for a sense of buildup" (p.5 [S]). Jeppesen: a particularly beautiful form reaches its climax "toward the end of the melody", but "it is inadvisable to put the point of culmination at the very end", where it sounds "sudden and dramatic" (p.122 [S]); it may come at the beginning, though rarely (p.95 n. [S]). A lower counterpoint may shape itself round a low point instead (S&S p.20 [S]; Kennan p.7 [S]). That the climax is not repeated, not the leading tone and not at the same moment as the cantus's are already rules (`MEL.CLIMAX.*`, `CP1.CLIMAX.COINCIDENT`).

| Id | What the student sees | Reading | Sources |
|---|---|---|---|
| Q.CLIMAX.PLACE | "The high point comes in bar 7, about two thirds of the way through." | The time of the first highest note, as a share of the exercise. *Reads well* between 30 % and 85 %; *mixed* earlier, or in bar 1; *worth a look* in the last two bars [P]. A counterpoint below the cantus is read by its low point when that point is single and better placed. | Kennan p.5; Jeppesen p.122, p.95 n.; S&S pp.4–5, p.20 [S]. The percentages are [P]. |
| Q.CLIMAX.BEAT | "The climax falls on a weak beat, where it carries less weight." | Third and fifth species: the climax note is not on the downbeat or the half-bar. *Mixed* [P]. | S&S p.66: the high point "will produce maximum effect if it falls on a strong part of the measure" [S]. |

### 3.3 Independence of the voices

**Why it matters.** "No part should function as a mere duplication or accompaniment of the other", but independence "must not be interpreted in an absolute sense" (S&S p.15 [S]). Contrary motion "best promotes the independence of parts" (S&S p.16 [S]); Fux asks for contrary and oblique motion "as often as possible" (Fux/Mann p.27 [S]); Jeppesen prefers contrary motion "wherever the melody allows" (p.112 rule 8 [S]). Yet "constant and unrelieved" contrary motion "would result in monotony" (S&S pp.17–18 [S]), and "it is just as incorrect to rely exclusively on contrary motion" (Gauldin 16c p.27 [S]). Too much of one parallel interval makes the lines "lack independence of curve" (Kennan p.37 [S]). Kennan names both sides as principles: enough independence "in terms of direction and rhythmic motion", and enough in common to "fuse into a convincing whole" (p.19 [S]).

| Id | What the student sees | Reading | Sources |
|---|---|---|---|
| Q.INDEP.CONTRARY | "The voices move against each other in 6 of 10 moves." | The share of contrary motion between successive frame notes. *Reads well* at 40 % or more; *worth a look* below 25 % [P]. Not in fourth species, whose frame moves in parallel by nature (a chain of suspensions), and in fifth species a move into a bar that begins with a note held over is left out. | Fux/Mann p.27; S&S pp.16–18; Jeppesen p.112 rule 8 [S]. |
| Q.INDEP.PARALLEL | "The voices move in parallel in 5 of 10 moves, so the counterpoint starts to shadow the cantus." | First species: the share of parallel motion. *Mixed* above 35 %, *worth a look* above 50 % [P]. | Kennan p.20: parallel motion "if it were continued for very long" sounds like "a single voice with a parallel harmony part" [S]; Kennan p.37 [S]. |

There is deliberately no upper limit on contrary motion in the default profile: Fux asks for it as often as possible, and his figures use it freely. S&S's and Gauldin's warning about unrelieved contrary motion is a candidate for a profile that follows them (Q68).

### 3.4 Intervallic variety

**Why it matters.** "The principle of variety, so important in the horizontal dimension, obtains with equal force in the realm of the vertical" and asks for "a reasonably equal distribution of the various consonant intervals" (S&S p.17 [S]). Fux: "more imperfect than perfect consonances should be employed", because the imperfect ones "are more harmonious" and a two-part piece with very many perfect consonances "would necessarily be lacking in harmony" (Fux/Mann p.28 [S]). Thirds, sixths and tenths "should predominate" in the middle (S&S p.19 [S]).

| Id | What the student sees | Reading | Sources |
|---|---|---|---|
| Q.VARIETY.IMPERFECT | "Thirds and sixths in 6 of 9 inner bars." | First species: the share of imperfect consonances in the inner bars. *Reads well* at 55 % or more; *worth a look* below 40 % [P]. | Fux/Mann p.28; S&S p.19; Kennan p.37 [S]. (Also the second priority of the "other solutions" ranking, `counterpoint-rulebook.md` §4.1.) |
| Q.VARIETY.SPREAD | "Most of the inner bars are sixths: some thirds or tenths would vary the sound." | First species: the share of the most-used interval class (unison/octave, fifth, third/tenth, sixth). *Mixed* above 70 %, *worth a look* above 85 % [P]. | S&S p.17 [S]. |
| Q.VARIETY.SAME | "Five bars in a row on the same interval." | First species: the longest run of one interval size on successive bars. *Mixed* at 4, *worth a look* at 6 [P]. Parallel runs of thirds and sixths are already rule `CP1.IMPERFECT.RUN`; this one also counts runs reached by contrary or oblique motion. | S&S p.17 [S]; S&S p.84, the same limit for downbeats in later species [S]. |

### 3.5 The cadence

**Why it matters.** "The beginning should express perfection and the end relaxation" (Fux/Mann p.28 [S]). The ending is where the line's direction pays off: the climax is the start of "a second melodic curve down to the final tone" (S&S p.5 [S]), and the final is best reached by step, since after a leap "the ear expects a compensating motion" (S&S pp.8–9 [S]). Two things weaken an ending without breaking a rule: arriving at it too early, and arriving from nowhere. S&S correct an exercise because "the foreshadowing of the cadence in bars 7 and 8 makes the ending redundant" (p.47 [S]). The cadence intervals themselves (the penultimate sixth or third, the leading tone) are rules.

| Id | What the student sees | Reading | Sources |
|---|---|---|---|
| Q.CADENCE.EARLY | "The voices already make a cadence on the final in bar 6, which takes weight from the real ending." | An inner bar (not the last two) where both voices move by step in contrary motion into an octave or unison on the final, as the real cadence does. One is *mixed*, two *worth a look* [P]. | S&S p.47 [S]; Kennan p.37: the octave falls mainly on the tonic "at beginnings and endings" [S]. |
| Q.CADENCE.APPROACH | "The note before the final is reached by a large leap, so the ending sounds detached from the line." | The cadence note (the frame note of the penultimate bar) is reached by a leap larger than a third. *Mixed* [P]. | S&S p.9: the next-to-last tone "must never follow a leap larger than a third; otherwise, the ending will be disconnected from the rest", said of the cantus [S], applied to the counterpoint [I]. |

### 3.6 The later species

Each later species has qualities of its own that the measures above do not see. These were added in version 1.1 (Q70), and gap-fill in 1.2, each calibrated as in §5. They sit in the same five aspects.

| Id | Aspect | What the student sees | Reading | Species | Sources |
|---|---|---|---|---|---|
| Q.CONTOUR.STATIC | Contour | "The main note stays the same from one bar to the next 4 times, so the line decorates more than it moves." | The frame note repeated from one bar to the next, as a share of the bars. *Mixed* above 25 %, *worth a look* above 40 % [P]. | 2, 3, 5 | S&S p.66: too much embellishment "produces a static, sluggish line" (Ex.3-35) [S]; S&S p.106, guide 2: decorating a stationary tone in half notes gives "a static effect" [S]. |
| Q.CLIMAX.SUBSIDIARY | Climax | "There is no smaller high point to prepare or answer the main one." | A turn of the same kind as the climax (a peak, or a trough for a low point), on another pitch, at least two bars from it. *Mixed* if there is none [P]. | 3, 5 | S&S p.66: in third species "it is essential to organize the total line by planning one or two subsidiary climaxes", which must not repeat the climax tone [S]; for second species, S&S p.43 [S]. |
| Q.RHYTHM.CLIMAX | Climax | "The climax goes by as a quick note, so it is passed over rather than reached." | The climax note (ties included) is shorter than a half. *Mixed* [P]. | 5 | Jeppesen p.137: the "natural" tendency "to dwell on the higher notes" [S]; S&S p.107: quarters lead up to the climax [S]. |
| Q.VARIETY.SYNCOPATION | Variety | "All 8 syncopations are dissonant suspensions; a consonant one now and then would vary the line." | Of the bars that begin with a note held over, how many hold a consonance. *Mixed* if none of four or more do, or if more than 60 % do [P]. | 4, 5 | S&S p.83: consonant syncopations "provide variety of melodic movement" and relief from the falling suspensions, but "should by no means form the predominating element" [S]. |
| Q.RHYTHM.LEAP | Contour | "2 large leaps are taken from a quick note; a singer needs a longer note to prepare a leap." | Leaps larger than a fourth taken from a note shorter than a half. *Mixed* at two [P]. | 5 | S&S p.106, guide 4: "the tone preceding a large melodic leap should be a half rather than a quarter … To sing a leap requires time for preparation" [S]. |
| Q.CONTOUR.GAPFILL | Contour | "1 of 3 large leaps is not followed by a move back into the space it skipped." | Each leap larger than a P4 (successive leaps in one direction count as one) whose next few struck notes (3 in first and fourth species, 4 in second, 6 in third and fifth) never sound a pitch inside the skipped space. Leaps into the last two notes are left out. *Mixed* at one [P]. | 2, 4, 5 | S&S pp.8–9: after a leap "the ear expects a compensating motion" [S]; Kennan p.15: turn in the opposite direction [S]. Filling the gap is the stronger form, the "gap-and-fill" of J. Gran's *Species Counterpoint* lectures (Part 2, YouTube, 2019). Added in version 1.2. |

Tested and not used: S&S's fifth guide, to begin in half notes and steps and let the motion grow (p.107), flagged three quarters of Fux's fifth-species figures, which open with quarters, as often as the solver's lines (75 % and 79 %), so it fails principle 4 and is left off (`Q.RHYTHM.OPENING`). The subsidiary climax in second species failed it too (one Fux figure, no solver line).

**Gap-fill (version 1.2).** Tried first on every leap larger than a M3, mixed at two unfilled: it rarely fired, and no more often on valid answers than on Fux. On leaps larger than a P4, mixed at one, it separates Fux from valid answers in second (0 of 11 Fux figures, 1 of 19 valid answers), fourth (0 of 6, 3 of 8) and fifth species (0 of 12, 3 of 29). It fails principle 4 in first species, where Fux leaves a large leap unfilled in Figs.6, 12 and 23 while no valid answer does (3 of 10 against 0 of 26), and in third (1 of 6 against 1 of 9, Fig.56). So it runs in species 2, 4 and 5 only.

## 4. How it looks

* A **"Musical shape"** panel, below the rule feedback and visually distinct from it: no red, no warning icons, no counts of problems.
* It appears once the line is finished and has no errors (Q66, decided by the project owner 2026-12-08). Until then it says what it is waiting for.
* One card per aspect, each with its word and one sentence, for example: *Climax: reads well. The high point comes in bar 9, 80 % of the way through.* Aspects with nothing measured in this species are left out (variety is measured in first species only, §5).
* Each card opens ("Show the working") to list every measure with its count and threshold, then "Why it matters" and the sources. A measure that points at bars has a "Show on the score" button that shades those bars on the counterpoint staff with a neutral dashed band (not the colour of a finding); editing the score clears it.
* Where a suggestion or warning rule already covers something, the panel names it ("The rules also remark on: …") rather than measuring it again.
* Fux's own solution, and any of the other solutions, show the same panel while they are on screen, so the student can compare how they read. The panel is not shown for writing a cantus or for a reduce exercise.

## 5. Calibration against Fux

Every measure was run on all 45 of Fux's two-voice figures (`MODELS`, species 1–5) and on two comparison sets built by the solver on the same cantus, species and position: **valid** answers (no errors, the kind of correct line a student might hand in; 91 lines) and **clean** answers (no errors, warnings or suggestions; 94 lines). "Burden" counts 1 for each aspect read *mixed* and 2 for *worth a look*.

**First pass: every measure in every species.** Fux scored *worse* than the solver's lines on six measures: repeated groups, interval spread, the same interval in a row, imperfect share, the climax reached and left by leap (S&S p.21), and parallel motion in later species. On second species the clean answers beat Fux outright. Reading the figures shows why: Fux's florid lines often repeat a short figure, his second- to fifth-species frames favour runs of sixths or thirds on the downbeats, and fourth species is a chain of the same suspension by its nature. These are S&S's and Jeppesen's preferences, not Fux's. So, following principle 4, those measures are kept for first species only (where Fux passes them), and the "climax isolated by leaps" and "shared turning points" measures are not used yet (the first did not separate Fux from the solver, and the second hardly ever fired).

**Second pass: the set in §3.1–3.5.** (The table after it adds §3.6.)

| | Species 1 | 2 | 3 | 4 | 5 | All |
|---|---|---|---|---|---|---|
| Fux, burden per figure | 0.9 | 0.4 | 0.7 | 0.8 | 0.5 | **0.6** |
| Clean answers | 2.1 | 0.5 | 1.9 | 1.1 | 1.3 | **1.4** |
| Valid answers | 3.0 | 2.0 | 1.7 | 1.3 | 1.2 | **2.0** |
| Fux figures with a *worth a look* | 1 of 10 | 0 | 0 | 0 | 0 | **1 of 45** |
| Fux aspects that *read well* | 84 % | 93 % | 87 % | 83 % | 90 % | **88 %** |

The measures that separate Fux from merely valid lines best are the climax position (11 % of Fux's figures get a remark, 59 % of valid answers), the approach to the cadence (4 % and 26 %), the dominant pitch (13 % and 24 %) and contrary motion in first species (0 % and 31 %). The one Fux figure with a *worth a look* is Fig.15, whose line holds G for three bars (the same spot as Q60): its most-used note takes half the line.

**Version 1.1: with the later-species measures (§3.6).** Run the same way, with the profile's own settings:

| | Species 1 | 2 | 3 | 4 | 5 | All |
|---|---|---|---|---|---|---|
| Fux, burden per figure | 0.9 | 0.4 | 0.7 | 0.8 | 0.8 | **0.7** |
| Clean answers | 2.1 | 0.5 | 2.2 | 1.1 | 2.2 | **1.8** |
| Valid answers | 3.0 | 2.0 | 1.8 | 1.9 | 1.6 | **2.1** |
| Fux aspects that *read well* | 84 % | 93 % | 87 % | 83 % | 83 % | **86 %** |

The new measures widen the gap in fourth and fifth species. The best of them is the consonant syncopation: no Fux figure in fourth species gets a remark on it, against 62 % of valid answers. The static-frame and subsidiary-climax measures never fire on Fux and seldom on the solver's lines; they are kept because the sources state them and they cost Fux nothing.

**Limits of this test.** The thresholds were tuned on these same figures, so the agreement is partly built in. The independent checks still to come are the blind ranking by a teacher (Q14) and model solutions by other authors once the app has them.

## 6. Relation to the rest of Punctus

* **Rules and profiles (Q67).** Each profile has a `quality` section, next to its rules but with its own `version`: `measures` lists, for each measure, the species it runs in. A profile based on another inherits its list and changes only what it names, and adding or changing it never moves the profile's rule `version`. `strict-fux-2v` holds the set in §3; `fux-literal` and `kennan-tonal-1to1` inherit it; `renaissance-vocal` adds Jeppesen's repeated-group check in second species (p.114; Q68). The thresholds stay in the code (`QUALITY_PARAMS`). The report's version reads engine/settings, for example `1.2.0/1.2.0`.
* **"Other solutions" (Q69).** The ranking (`counterpoint-rulebook.md` §4.1) now puts the musical-shape reading second, right after "no warnings or suggestions left": `shape` is 1 when every measure reads well, less a half share for each *mixed* and a whole share for each *worth another look*. The older qualities (imperfect consonances, contrary motion and the rest) stay below it as finer tie-breaks. So what Punctus recommends and what it explains now agree.
* **Generated exercises.** The cantus generator already aims at an arch with one climax (`exercise-generation.md`). Nothing changes there.
* **Feedback text.** New message keys, explanations and the "why it matters" texts, in the same original wording rules as the rest of the feedback.

## 7. Not measured yet, and why

* **More of the later species.** §3.6 covers what the sources state clearly enough to count. Still not measured: the balance of passing, neighbour and leaping motion in second and third species (Belkin p.4 [S]; S&S pp.44–47, p.66 [S]), which needs each weak note's function read first, and the overall "plastic melodic line … and variety of form" Fux asks of fifth species (Fux/Mann p.64 [S]), which the measures approach only in parts.
* **Rhythmic independence** is fixed by the species until fifth species, where the rhythm rules already cover it.
* **Motivic coherence, harmonic implication and tension and release** (Brief §3) belong to free counterpoint and the tonal profile; the species sources ask the student to avoid motives (S&S p.8 [S]; Belkin p.4 [S]).

## 8. Decisions

Also in `open-questions.md` as Q66–Q70. The project owner decided Q66 and adopted the defaults of Q67–Q70 on 2026-12-08.

| Id | Question | Decision |
|---|---|---|
| Q66 ✓ | When does the student see the panel? | **Decided 2026-12-08:** once the line is finished and free of errors; Fux's solutions always. |
| Q67 ✓ | Do the quality settings live in the profiles, versioned separately from the rules? | Yes. |
| Q68 ✓ | Should a non-Fux profile add the measures Fux fails (vertical variety in later species, unrelieved contrary motion, repeated groups in second species)? | Yes for `renaissance-vocal` (Jeppesen's repeated groups in second species, done) and a later S&S-style profile; not in `strict-fux-2v`. |
| Q69 ✓ | Should "other solutions" be ranked by these measures? | Yes: done in version 1.1 (§6). |
| Q70 ✓ | Later-species measures: design them now, or after the panel ships for the measures in §3? | After: done in version 1.1 (§3.6). |
