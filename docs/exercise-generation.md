# Constraint solving and exercise generation

Status: Phase 0 draft 1 (2026-12-03). Implements Brief §16–17 for first species, and sets the approach later species will extend. The architecture this fits into is in `architecture.md` §5. Experiments use the reference checker as the only judge; their scripts are in `prototypes/solver/`.

**Summary.** One backtracking search drives everything: checking that an exercise can be solved, finding solutions, generating cantus firmi, proposing corrections, and grading difficulty. The search calls the same rule code as the validator, so the solver and the checker cannot disagree. Two layers of sound pruning make it fast enough: domain filtering from the fixed cantus, and pruning on any error the validator finds in the notes placed so far. Generation is stricter than validation: a generated cantus must raise no warnings, and every generated exercise must be proven solvable before a student sees it.

---

## 1. Measurements (reference checker, Python, 2026-12-03)

Times are for the unoptimised Python checker on one core. A TypeScript engine in a Web Worker is expected to be at least as fast, so these are upper bounds.

### 1.1 Finding one valid answer (solvability)

| Cantus | Counterpoint | No lookahead | With domain filtering |
|---|---|---|---|
| CF1 (10 notes, D) | above | 79 ms, 420 nodes | **29 ms, 115 nodes** |
| CF1 | below | 39 ms, 208 nodes | **13 ms, 76 nodes** |
| Fux's D cantus, Fig.5 (11 notes) | above | 90 ms, 435 nodes | **25 ms, 121 nodes** |
| Fux's D cantus | below | 50 ms, 224 nodes | **17 ms, 84 nodes** |

Domain filtering removes candidates that fail a single-bar rule against the fixed cantus: dissonance, interior unison, opening and closing intervals, and chromatic notes. It cuts each slot from about 15 candidates to between 2 and 9 (first and last slots: 2 or 3).

### 1.2 How many answers there are

| Cantus | Counterpoint | Valid (no errors) | Clean (no errors, warnings or suggestions) |
|---|---|---|---|
| CF1 | above | more than 2,000 (stopped) | 313 |
| CF1 | below | more than 2,000 (stopped) | 152 |

Recounted in M6 (2026-12-06) under the current rules, with the TypeScript solver and the corrected reference search: CF1 above has 6,841 valid and 248 clean answers, below 10,203 valid and 117 clean (testing-strategy §3.4). After MEL.FLAT.MIXED (2026-12-07): 232 and 113 clean; valid unchanged.
| Fux's D cantus | above | more than 2,000 (stopped) | 1,014 |
| Fux's D cantus | below | more than 2,000 (stopped) | 774 |

Two consequences. First, **"accept multiple solutions" (Brief §33) is not optional**: a 10-note cantus has hundreds of clean answers and thousands of valid ones, so a stored model answer can never be the standard. The validator is. Second, **counting every clean answer is too slow to do live** (1 to 4 minutes per cantus in Python). Difficulty must use cheaper estimates (§5), and exact counts are computed offline for the curated library.

### 1.3 Cantus generation

The prototype (`prototypes/solver/cf_gen.py`) generated cantus firmi of 8 to 12 notes in all six modes, then tried to solve each one above and below.

* **First attempt:** using only the draft CF *errors*, it produced dull lines that rocked between two notes (for example C4 B3 C4 B3 C4 B3 …). They were all solvable, and all poor. Hard rules alone do not make a good cantus.
* **Second attempt:** it rejected any CF *warning* too, and added three draft rules: no x-y-x-y oscillation, the climax away from the edges, and at least five different pitches. The cantus became reasonable, for example C5 D5 C5 B4 A4 E5 B4 D5 C5 and E5 D5 C5 B4 C5 G5 D5 F5 E5. Each took 76 to 6,000 search nodes, and 9 of 10 were solved both ways in 8 to 33 ms.
* **The tenth was a trap:** G5 A5 B5 A5 G5 D5 F5 E5 F5 A5 G5. Every CF rule passes, but no counterpoint exists above or below. In bar 9 the cantus has F♮, and the counterpoint must play F♯ in bar 10 (the raised leading tone the cadence requires). That is a chromatic cross relation, which is an error. Plain backtracking needed 200,000 nodes and over a minute to give up.

The trap shows why Brief §17 insists on verifying solvability, and it gives a CF rule worth adding: in the D, G and A modes, the cantus must not have the unraised 7th in the bar before its penultimate note. It also shows why **pruning must be able to prove unsolvability early** (§2.3): here the penultimate slot's domain is empty as soon as the cross relation is checked against the fixed cantus, before any search.

## 2. The solver

### 2.1 Problem
* **Variables:** the counterpoint's slots (one per bar in first species; one per rhythmic position later).
* **Domains:** spelled pitches in the voice's range that the mode allows (rulebook T.MODE): diatonic notes, B♭, and the cadential sharp.
* **Hard constraints:** every rule the profile sets to *error*, plus the exercise's lesson constraints (data model §2.7).
* **Soft costs:** warnings and suggestions, weighted by the profile (§4).

### 2.2 Search
Depth-first, left to right, with backtracking. After placing a note, the solver runs the validator on the partial score. Rules whose window is not yet filled are deferred, which they already are for incomplete student input (rulebook T.WINDOW). Any error whose span ends before the newest placed note prunes the branch. (A finding that ends on the newest note can still disappear: an outline grows when the next note continues in the same direction. Pruning on it lost valid answers; found in M6.)

Left-to-right order is not essential, but it fits the music: most rules look backwards over one or two bars, so errors surface as soon as they happen. A later version can choose the slot with the smallest domain first ("most constrained variable") if measurements show it helps.

### 2.3 Sound pruning (making it fast without changing the answers)
Every pruning step is an optimisation. It must never remove a valid solution or admit an invalid one.

1. **Node consistency against the cantus.** For each slot, drop every pitch that fails a rule involving only that slot and fixed notes: verticals, opening, closing, penultimate interval, chromatic cross relation against the cantus's neighbouring notes, and lesson constraints. An empty domain proves the exercise unsolvable at once. This catches the trap in §1.3 before any search.
2. **Arc consistency between adjacent slots.** For each pair of neighbouring slots, drop a pitch if no pitch in the neighbour's domain forms a legal pair with it (motion into perfects, leap into an octave, forbidden melodic intervals). Repeat until nothing changes.
3. **Validator pruning during search**, as in §2.2.

**Fourth species.** A downbeat judged without the note before it reads as struck, so a suspension would look unprepared, and the filters above would not be sound there. The solver therefore searches twice. First every free downbeat after a second half is tied over (the species proper): only the struck notes are searched, and their domains are pruned with each trial note held over into the next downbeat, which judges every suspension with its preparation. If that search has no answer, a second search lets the syncopation break, without the filters. Answers are ranked on their reduction: the second halves against the cantus, and the struck notes as the line (rulebook-fourth-species.md T4.REDUCTION).

**Fifth species.** The solver fills pitches into a fixed rhythm. The student's own rhythm is used for hints, corrections and the dead-end check; for other solutions each seed first builds a rhythm (`src/counterpoint/fifth/rhythms.ts`) from patterns in the sources: the opening half rest and a half tied over, bars that begin tied (a syncopation or suspension, its resolution possibly decorated with a quarter or a pair of eighths) or struck (halves, quarters, the dotted half, a pair of eighths on a weak quarter), the cadential suspension in the second-last bar, and the final whole note. No two bars in a row are alike and no value runs longer than the CP5.RHYTHM.UNIFORM limit. As in fourth species, a half on the third quarter is first held over into the next downbeat wherever the rhythm allows, then the ties may break. Inside a bar the search prunes on findings that later notes cannot change, as in third species, except a dissonance in a bar that begins with a tie (it may turn out to decorate a resolution) and the cadential sharp (judged with the whole bar); fifth.test.ts checks this on the fixtures and 600 random lines. Answers are ranked on the note sounding at each downbeat against the cantus and on the struck notes as the line; two answers count as different in a bar when the downbeat note or the bar's rhythm differs.

**When the short searches find nothing (reliability pass, 2026-12-08).** Checked on every library cantus, in every species, side and profile a student can choose (420 exercises): each has a valid answer, but for three of them (fourth species below `punctus-f1` in the strict and Fux-literal profiles, below `fux-f` and `fux-g` in the Renaissance profile) the short seeded searches found none, so "Show other solutions" offered nothing. Other solutions now runs one longer search (`FALLBACK_NODES`, 200,000 nodes, answers with no error) when the short ones come back empty; each of the three then gets an answer in about 10 s. `solutions.test.ts` checks the first case on every run and the whole matrix with `SLOW=1`.

**Always an answer, and a clean one (2026-12-11).** The project owner asked that every exercise show a solution that breaks no rule, and that a generated cantus never be unsolvable. An audit found four gaps:

* 3:1 (and second species generally) pruned only at bar lines, so a search filled whole bars before it noticed a bad note. Nine library 3:1 exercises under the Gran, Salzer and Schachter and Prout profiles came back empty after 40 s, and a 5-million-node search on one could not decide it. The solver now prunes inside a 2:1 or 3:1 bar once the note after a finding's last note is written (`settled` in `solver.ts`). Checked on every library cantus, both sides, every non-tonal profile: on 160,000 prefixes of answers and random lines, no finding so pruned was missing from the finished line (without the one-note lookahead, a 3:1 weak-beat dissonance under Prout was). Those nine now solve in under a second.
* Whole-line counts that later notes can only add to (`MEL.REPEAT.COUNT`) now prune as soon as a prefix exceeds them, instead of at the last note (checked on 1,691 prefixes in fourth and fifth species, no exception). Fux-literal answers with no repetition warning were otherwise out of reach in 3:1 and third species.
* "Show other solutions" leaves out answers within three bars of the student's own line. When every answer found was that close (a cantus with few answers, and the student had written one), the list was empty. It now shows them anyway.
* The generator checked a cantus only under the default profile, accepted answers with warnings, and threw the answer away.

So: **generator 1.2.0** takes the student's profile and rule changes (`config.profile`), keeps a cantus only when a short search finds an answer with no error and no warning under them (`cleanAnswer`), and keeps that answer with the exercise (`ExerciseContext.answer`). **Library exercises** have one kept answer per profile in `fixtures/library-answers.json`, built offline by `src/library/libraryAnswers.build.test.ts` (48 short searches, then 4 of 200,000 nodes; `BUILD_ANSWERS=1`, merged by `tools/answers/merge.mjs`) and checked by `libraryAnswers.test.ts`. Where no warning-free answer was found the file keeps the error-free one with the fewest warnings and records the count, for the project owner to judge. "Show other solutions" lists the kept answer first, re-checked under the rules in force (`counterpoint/storedAnswer.ts`): a later change of rules can hide it, never show one with an error. Measured 2026-12-11 on 432 configs (two profiles, every final, side, species and level, 11 notes): the standard level always generated; the introductory and challenging levels about 60% of the time, as before, since those levels are rare for some modes.

**Speed, with the same answers (2026-12-08).** Measured on the slowest exercises (fifth species, about 30 s), 70 to 95% of the time goes to the first pass, which asks for fully clean answers and usually finds none; the rest is the cost of analysing the line at each step. Cutting that pass short after a few empty seeds was tried and rejected: on 40 library exercises it lost the best answers in 2. Three changes keep the answers exactly as they were, which `answers.test.ts` checks against `fixtures/solver-answers.json` (12 exercises across the species, 3:1, both sides and the three profiles; the slower ones with `SLOW=1`):
* each seed's blank exercise (in fifth species, its rhythm) is built once and kept for both passes, so the solver's pruning tables, cached by score object, are built once (`blankFor`);
* the fifth-species analysis finds a bar's notes from a table built once per analysis, not by scanning the line on every lookup;
* the searches are independent pieces (`solutionSearch` yields them, `runSeed` runs one), and the app runs up to four side by side in workers, one per spare core (`runSolutions` in `solver/client.ts`). The pieces run in seed order, and answers from seeds the one-at-a-time order would not have reached are dropped, so the result is the same for any number of workers.

Together, in Node, the slowest case went from 32 s to about 21 s on one thread. In headless Chromium on a 4-core cloud machine, with three workers, it went from 17 s to about 12.5 s. Each search ran about twice as slowly beside the others there as alone, so the gain on a desktop or phone should be larger but has not been measured.

Each derived filter has a soundness test: on every fixture cantus and a seeded sample of generated ones, the full solution set must be identical with and without the filter (architecture §5.3).

### 2.4 Budgets and honest answers
Every search has a node or time budget and a cancellation token. A search has three outcomes, and the UI must show them differently:
* **solved**: here is a verified solution;
* **proven unsolvable**: a domain became empty, or the search finished with no solution;
* **unknown**: the budget ran out.

"Unknown" is never shown to a student as "impossible". A generated exercise whose result is unknown is discarded (Brief §17).

## 3. Cantus-firmus rules (draft CF.*)

**Adopted in M2 (2026-12-03):** these rules are now in the rulebook (§3.7), in `tools/fs_reference.py` (`analyse_cantus`) and in the engine, with `fixtures/cantus.json`. CF.CADENCE.CROSS, which the prototype did not yet implement, is included. This table keeps the sources and claim types. Most of these rules are shared with the MEL.* rules for the counterpoint; the ones below are specific to the cantus. They move into the rulebook, with fixtures, when the cantus exercise type is built.

| Rule | Severity (draft) | Basis |
|---|---|---|
| CF.ENDS.TONIC: begin and end on the final, in the same octave | error | S&S p.9 [S]; Fux's cantus firmi [S-ex] |
| CF.END.STEP_DOWN: the last move is 2→1 (re to do) | error | Fux's cantus in Figs. 5 and 14 [S-ex] (his other cantus firmi still to be checked); the strict penultimate rule (M6 above / m3 below) needs the cantus on degree 2 [I] |
| CF.END.LEAP_BEFORE: the move into the penultimate note is no larger than a 3rd | error | S&S p.9 [S] |
| CF.INTERVAL: only m2, M2, m3, M3, P4, P5, m6, M6 and P8 | error | S&S p.4 [S]. The cantus allows both sixths in either direction; the counterpoint allows only the ascending minor sixth (Mann n.1). |
| CF.REPEAT: no repeated notes | error | S&S p.8 [S] |
| CF.RANGE: no wider than a 10th | error | S&S p.4 [S]: "a tenth … is the maximum" |
| CF.CLIMAX.SINGLE: one highest note, not repeated | error | S&S p.5 [S]; Jeppesen p.110 [S] |
| CF.LEAP.TURN: after a leap larger than a 3rd, change direction | **warning** (the maintainer, 2026-12-03) | S&S pp.6–7; Kennan p.15; Gauldin 16c p.18; Gauldin 18c p.42 [S] |
| Consecutive skips: the shared MEL.LEAP.CONSECUTIVE_SAME_DIR, MEL.LEAP.OUTLINE_NO_TURN, MEL.LEAP.RUN (replaces the draft CF.LEAP.SAME_DIR) | warning / warning / suggestion | §3.1, decided by the maintainer 2026-12-03 |
| CF.SEQUENCE: no x-y-x-y oscillation or short sequences | error | S&S p.9 [S]; Jeppesen p.111 [S] |
| CF.LEAP.COUNT: two to four leaps | warning | S&S p.6 [S] |
| CF.PITCH.DOMINANT: no pitch more than three times | warning | S&S p.8 [S] (threshold [P]) |
| CF.CLIMAX.POSITION: the climax not in the first two or last two notes | warning | S&S p.5, beginning, climax and end [I] |
| CF.VARIETY: at least five different pitches | warning | S&S p.8; Gauldin 16c p.19 [I] (threshold [P]) |
| CF.CADENCE.CROSS: in D, G and A modes, no unraised 7th in the bar before the penultimate | error | Derived from CP1.CROSS_RELATION.CHROMATIC (§1.3) [I] |
| MEL.OUTLINE.* (shared): no dissonant outline | warning | S&S pp.7–8; Gauldin 16c p.19 |
| Length 8 to 16 notes | parameter | S&S p.4 [S]; the generator uses 8 to 12 |

**Students' own cantus firmi** (Brief §6, "compose a cantus") are checked with the same rules at their stated severities. The **generator** treats every warning as an error, because a generated exercise should be a good model as well as a valid one.

### 3.1 Consecutive leaps: what the sources say

Prompted by Fux's own F and G cantus firmi failing the draft CF.LEAP.SAME_DIR (`cantus-sources.md` §3).

| Source | What it says | Where |
|---|---|---|
| Fux (1725 / Mann) | Fux states no rule on this in first species. Mann's editorial note: avoid "skips following each other in the same direction" and skips not compensated. Fux's own cantus firmi do it four times, always as a triad outline followed by a change of direction: F (A–F–D, C–A–F) and G (G–C–E, G–E–C). | Mann n.1 p.27 [S-ed]; Fux 1725 pp.52–53 [S-ex] |
| Salzer & Schachter | Skips of a third may continue in the same direction. After a leap larger than a third, change direction, preferably by step. One leap may answer another in the opposite direction in a stepwise context (their Ex.1-6 is a Fux cantus). Avoid two leaps in the same direction, and more than two leaps in a row. At most two leaps larger than a fourth in a cantus. | pp.5–6; summary p.7 [S] |
| Jeppesen | "Broken chords and the like are very rare in the Palestrina style." But "two skips of a third in the same direction are permissible and are not regarded as an arpeggio". In quarter notes (third species), no two successive skips in one direction. | p.98 n.7; p.113 n.4; pp.118–119 [S] |
| Gauldin 16c | Successive leaps are permitted when they outline a major or minor triad, usually in root position or second inversion, or split the octave into a fourth and a fifth; occasionally D–A–C ascending in Dorian. After any double leap the line almost always changes direction. Leaps larger than a third rarely continue the direction of a stepwise run. | p.18 [S] |
| Kennan | Leaps in one direction are heard as one harmony, so consecutive leaps must outline a chord acceptable in the style; a 4th + 4th, or anything outlining a 7th, is ruled out unless the last note is then resolved. Two large leaps (a 6th or more) in one direction are avoided even when they fit a chord. After a large leap, turn back. | pp.14–15 [S] |
| Gauldin 18c | For the counterpoint: avoid continuing in the same direction after larger leaps; restore by contrary motion. No separate rule for double leaps. | p.42 [S] |
| Belkin | No rule for this. Treats arpeggiation as a normal way of moving between harmonies. | p.5 [S] |
| Cherubini | Prefers conjunct motion and lists the allowed intervals (Rule VI); nothing on consecutive leaps in pp.7–95. His own subjects contain no same-direction double leaps. | pp.9–10 [S] |

**Consensus.** All the sources that discuss it allow two thirds in one direction. Every source except S&S allows a triad outline (Gauldin 16c names root position and second inversion; Kennan allows any consonant chord), and S&S's own exception for thirds covers the commonest case. The sources agree that a double leap should be followed by a change of direction, and that dissonant outlines and two large leaps in one direction are bad. Jeppesen and Gauldin 16c both say that triad outlines are uncommon in the vocal style. [I]

**Decision (the maintainer, 2026-12-03): adopted as proposed.** It applies to the cantus and the counterpoint alike, through the shared MEL.* rules (rulebook §3, "Consecutive skips"). CF.LEAP.TURN and MEL.LEAP.RECOVERY skip a leap that continues into an accepted outline, since MEL.LEAP.OUTLINE_NO_TURN judges that case. Fixtures F44–F48.

The rule as adopted [P]:
1. Two leaps in one direction that outline a major or minor triad (3+3, 4+3 or 3+4), or a 4th + 5th octave split, and are then followed by a change of direction: **no finding**. This accepts all of Fux's cantus.
2. The same outline without a following change of direction: **warning** (Gauldin 16c p.18).
3. An outline that is not a consonant triad or octave (e.g. 4+4, or one outlining a 7th): keep **MEL.OUTLINE.DISSONANT** (Kennan p.15).
4. Two leaps of a 6th or more in one direction: **warning** (Kennan p.15).
5. Three or more leaps in a row, in any directions: **suggestion** (S&S p.7).
6. Option `double_leap_strict` (S&S): any same-direction double leap other than two thirds is a suggestion. Off by default.

The generator keeps rejecting every warning and, with a preference for steps, will rarely produce triad outlines. That matches Jeppesen's "very rare".

## 4. Generation pipeline

```
config (mode, length, cantus position, difficulty band, seed)
  → generate cantus: seeded randomised DFS over the CF rules, steps preferred, prefix pruning
  → check: no CF errors or warnings
  → solve: at least one counterpoint above and/or below (as configured), within budget
  → estimate difficulty (§5) and keep only cantus in the requested band
  → store: Score with slots, Provenance {generator id, version, seed, config, verified solution count or lower bound}
```

* **Reproducibility.** The seed, generator version and profile version fully determine the output (Brief §17). A test regenerates stored exercises from their seeds and compares them.
* **Variety.** Random choice is weighted: steps are preferred and leaps are rarer, matching S&S's "predominantly stepwise motion" (p.5). The prototype sorts candidates steps first after shuffling, which is enough for first species.
* **Quality.** Hard rules guarantee validity, not beauty (§1.3). Beyond the warnings-as-errors policy, a preference score (contour shape, climax placement, leap balance) ranks candidates. Its weights are [P] and need a teacher's review (Q14). Until then, a curated library is the primary source of exercises, and the generator supplements it (Brief §17: "curated library plus procedural generator"). See §4.1.
### 4.1 Where the library's cantus firmi come from (decided 2026-12-03)

In order of priority:

1. **Historical cantus firmi in the public domain.** First Fux's own, one per mode, transcribed from the Latin *Gradus ad Parnassum* (Vienna, 1725), not from Mann's translation, whose edition and engraving are under copyright. Other genuinely historical sources can follow, for example later 18th- and 19th-century treatises, provided their own editions are out of copyright. Each entry records its source and page.
2. **Original cantus firmi** written for Punctus, checked by the CF rules and, before release, by a teacher.
3. **Generated cantus firmi** (§4), as a supplement for unlimited practice.

The modern books (Kennan and its workbook, Jeppesen, Salzer & Schachter, both Gauldins, Belkin) are under copyright, and the brief rules out reproducing their exercises (Brief §28; source-review §1). Their examples are used **only privately, as test fixtures** that check the rules. Fixtures transcribed from a book are marked internal in `fixtures/*.json` and never ship as exercises. Jeppesen's own list of cantus firmi includes three by Fux (Jeppesen p.107 n.1); those three enter the library from the 1725 original, not from Jeppesen.

Every historical cantus still goes through the same pipeline: CF checks (where a historical cantus breaks a draft CF rule, the rule is reviewed, not the cantus), then a solvability check above and below.

### 4.2 As built in M7 (2026-12-06)

* **Library** (`src/library/cantus.ts`): 14 cantus firmi. Seven historical (Fux 1725, D E F G A, pp.47–55, and his C cantus from second species, Figs.44–45; Cherubini Ex.113 p.37, C), then seven Punctus originals (one per mode, plus a second in D). Every entry has no CF error; the originals have no CF warning either. Each records its exact count of fully clean counterpoints (no error, warning or suggestion, strict-fux-2v) above and below, at the app's registers (soprano above; tenor or bass below). Fux's G cantus stopped at the 5,000-answer cap, so its counts are lower bounds. These counts differ from §1.2, which used the fixtures' narrower ranges (CF1 there: C4–G5 above). A slow test (`SLOW=1`) recounts them all.
* **Generator** (`src/library/generator.ts`, version 1.0.0; 1.1.0 from 2026-12-08, below; 1.2.0 from 2026-12-11, see "Always an answer" above). The CF rules judge the whole line, so a single deep search can sink its whole budget into a bad start. The generator instead runs many short searches (300 nodes each), each aimed at a random arch (one climax between 35 % and 70 % of the way through, 3 to 6 steps above the final), with cheap filters for violations no later note can undo. The engine judges every finished line. In the tests, every mode at 8, 12 and 16 notes gives a cantus with no CF error or warning, and 120 generated cantus (1,000 with `SLOW=1`) are all solvable at their position.
* **Exercise.** `generateExercise` tries up to 40 sub-seeds and keeps the first whose cantus is solvable at the requested position and falls in the requested band. Otherwise it returns nothing, and the app says so rather than showing an unverified exercise.
* **Later species (version 1.1.0, 2026-12-08).** The config takes a species (1 to 5, default 1; species 1 gives the same exercise for a seed as 1.0.0). For species 2–5 the generator picks the cantus exactly as for species 1, at the requested level of its first-species exercise, builds the species exercise on it (the same builders as the library's), and keeps it only if `quickAnswer` finds a valid answer: the short seeded searches that "Show other solutions" runs (12 seeds of 3,000 nodes, 1,500 in third species; in fifth species each seed first builds a rhythm). So the app can always show an answer, a hint or a correction for it. Measured 2026-12-08 on 40 generated cantus: second, third and fifth species always found one (about 0.1 to 2 s each); fourth species missed 8 of 40 (7 of them below the cantus), all solvable with a longer search, so the generator simply tries another cantus. Clean answers in species 2–5 are too rare to count for a level, which is open question Q55; the app says the level is judged on first species. The picker now offers "Generate a new cantus" in every species.
* **Drills** (`src/library/drills.ts`). See below. The drilled rules are parallel and similar perfects, vertical dissonance, an interior unison, a leap into an octave, a forbidden melodic interval, a note struck three times, and a chromatic cross-relation.
* **Compose a cantus**: a blank line analysed with the CF rules, in alto or tenor range.

* **Error-detection drills.** Take a verified clean solution, apply one targeted mutation (for example, move one note to create parallel fifths), re-analyse, and keep the drill only if exactly the intended findings appear and a one-note repair exists (Brief §17).

## 5. Difficulty

Brief §17: difficulty is more than length. The measurements suggest these indicators, all cheap except the first:

| Indicator | How it is computed | Evidence so far |
|---|---|---|
| Solution count | Number of clean solutions (exact offline, or a capped count live) | CF1: 313 above but 152 below; Fux's D cantus: 1,014 and 774. The same cantus is about twice as hard below. |
| Bottleneck width | Smallest slot domain after pruning (§2.3) | Penultimate and final slots have 1 to 3 options; interior slots 5 to 9. |
| Forced positions | Slots with a single option after pruning | Not yet measured |
| Search effort | Nodes to the first solution | 76 to 121 nodes on the test cantus; thousands on hard ones |
| Cantus features | Leaps in the cantus, mode (the E mode has no raised leading tone), range, length | Phrygian cadences and cantus leaps restrict the counterpoint |
| Counterpoint position | Above or below | Below is consistently harder (§1.2) |

**As built (M7).** Counting every clean answer takes seconds on some cantus, too slow to run while a student waits. So the live measure is how many fully clean answers a fixed search of 6,000 nodes finds. 60 or more is introductory, 15 to 59 standard, and fewer than 15 challenging. These thresholds are Punctus's first guess [P], set so that the library and generated exercises spread over the three bands. Position is already captured, because the same cantus finds fewer answers below.

The first version should place exercises in three bands (introductory, standard, challenging) using solution count and counterpoint position. It should then check the banding against real students' completion rates and hint use (Brief §20), not trust the formula.

## 6. Corrections (Brief §16) on the same engine

For a finding, fix every slot outside a small window around it, and solve only the window. Try one note, then two adjacent notes, then three. Accept a candidate only if the target finding disappears, no new error appears anywhere, and (for an incomplete exercise) the remaining empty slots are still solvable (§2.4). Rank candidates by notes changed, then contour preserved, then soft cost. Each candidate is a full validator result, so a correction is never unverified. In first species a one-note window has at most about 15 candidates, so this is instant.

## 7. Work remaining

* ~~Port the solver to TypeScript in a Web Worker, with node consistency and arc consistency (§2.3) and their soundness tests.~~ Done in M6 (`src/counterpoint/solver.ts`, `src/solver/`). The soundness test re-finds every reference solution with three bars freed. The trap cantus is proven unsolvable by arc consistency in under 50 ms.
* Add the CF.* rules to the rulebook and the reference checker, with fixtures, including the §1.3 trap as a negative fixture.
* ~~Build the first-species cantus library (§4.1)~~ Done in M7 (§4.2). Build the first-species cantus library (§4.1): transcribe Fux's cantus firmi from the 1725 Latin edition, then add original ones. The uploaded Latin scan includes the first-species examples with all six cantus firmi (printed pp.45–55, PDF 51–61; checked 2026-12-03). The scan stops at p.62, early in second species.
* Measure difficulty indicators across a few hundred generated exercises, and fix the band thresholds. M7 ships first-guess thresholds [P] (§5); they are to be checked against students' completion rates and hint use.
* A teacher reviews the seven Punctus originals (the app labels them as not yet reviewed).
* Decide the preference-score weights with a teacher (Q14).
