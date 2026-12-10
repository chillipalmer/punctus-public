# Counterpoint rulebook: two-voice second species (2:1)

Status: draft 1 (2026-12-07), stage 1 of the post-MVP roadmap. The TypeScript engine (`src/counterpoint/second/`) reproduces every fixture and agrees with the reference checker on random input (`second.test.ts`); the editor and exercises (PR #22) and the solver, with repairs, the dead-end check and other solutions (`solver2.test.ts`), follow in stage 3.
Executable twin: `tools/ss_reference.py`. Shared contract: `fixtures/second-species.json` (41 fixtures, all passing). The first-species chapter (`counterpoint-rulebook.md`) still applies wherever this chapter does not say otherwise. Its fixtures still pass unchanged (71/71), because `tools/fs_reference.py` was not touched.
Citation and claim-type tags (S, S-ed, S-ex, E, I, P, U): see `source-review.md` §1. "Fux/Mann" pages are Mann's 1965 translation; figure numbers are Mann's.

As in first species, the Python checker is a research instrument that proves the fixtures. It is not the product engine. The TypeScript engine (roadmap stage 3) must reproduce every fixture result exactly.

Sources read for this chapter:

| Source | Pages | What it gives |
|---|---|---|
| Fux/Mann | pp.41–49, Figs.25–37 | The species, the cadence formula, the accented-fifths rule and its saving skip, the opening rest, ternary 3:1 |
| Jeppesen | pp.114–117 | Upbeat start, whole notes before the cadence, no repeated tones, passing dissonance only, weak-beat unisons, accented perfects "used carefully" |
| S&S | pp.39–50 | Rest preferred, passing dissonance and consonant neighbours, unison exits, accented and afterbeat perfects, same-interval runs, leaps across the bar line |
| Cherubini | pp.12–15 (the English translation's second order; the exact page of each point is still to be confirmed against the scan) | Accented perfects as a rare licence, fifths on unaccented parts, the penultimate "if possible", disjunct notes consonant |
| Gauldin 16c | pp.30–31, p.281 | Consonance and passing minims only |
| Kennan; Gauldin 18c | Kennan pp.38–46; Gauldin 18c pp.57–65 | Tonal 2:1, which allows more dissonance types. Deferred to Phase 7 (§7) |
| Belkin | p.5 | Second species balances passing, neighbour and arpeggiating motion (background only) |

---

## 1. Definitions

All first-species definitions (T.PITCH, T.INTERVAL, T.CONSONANCE, T.MOTION, T.MELODIC, T.MODE, T.WINDOW, T.FRAGMENT) carry over. Second species adds these.

### T2.BAR: bar contents
Each bar of the cantus holds one whole note. Each bar of the counterpoint holds one of these:
* two half notes (the normal case);
* a half rest and a half note, in the first bar only (Fux/Mann p.45 [S]; Jeppesen p.114 [S]; S&S p.39 [S]);
* one whole note, in the last bar always, and in the penultimate (and antepenultimate) bar only where the profile allows it (§3.1).

Fixture notation: bars are separated by `|`. `r` is the rest and `_` is a note not yet entered.

### T2.BEAT: downbeat and weak beat
The first half note of a bar is the **downbeat** (Fux's *thesis*). The second is the **weak beat** (*arsis* in Fux; note that Jeppesen uses "arsis" the other way round, for the accented beat, p.114). A whole note counts as a downbeat.

### T2.EVENT: the sequence of sounding events
The counterpoint is read as one sequence of sounding notes, in time order, skipping the opening rest. "The next note" and "the previous note" always mean the neighbours in this sequence, across the bar line where needed. A not-yet-entered note breaks the sequence and defers any rule that needs it (T.WINDOW).

### T2.VERTICAL: the interval of an event
Each counterpoint note sounds against the cantus note of its bar. Within a bar the cantus holds, so a move from downbeat to weak beat is always oblique and is never judged by the motion rules. Motion rules judge the move from the weak beat (or a whole note) across the bar line into the next downbeat.

### T2.PASSING: passing note
A weak-beat note that is approached by step and left by step in the same direction. In two-voice second species it can only fill a third (Fux/Mann p.41 [S]).

---

## 2. Rule record schema

Unchanged from the first-species chapter (§2 there). Rule IDs new to second species start `CP2.`. First-species rules applied to the half-note line keep their `CP1.` and `MEL.` IDs, so feedback, hints and statistics stay comparable between species.

---

## 3. Rules

Severity columns name the three profiles that have second-species settings: **S** = `strict-fux-2v` (the default), **L** = `fux-literal`, **R** = `renaissance-vocal` (draft). The profile values are in §5.

### 3.1 Rhythm and texture

**CP2.RHYTHM.LAST_BAR: the last bar is one whole note**
* Principle: the exercise ends on a whole note against the final of the cantus (Fux/Mann p.42, Fig.25 and every later figure [S-ex]).
* Severity: error in all profiles. Fixture: covered by every full exercise; the editor's slot model enforces it.

**CP2.RHYTHM.REST: a rest only at the very start**
* Principle: a half rest may replace the first note (Fux/Mann p.45 [S]). S&S prefers it (p.39 [S]); Jeppesen allows starting on the upbeat (p.114 [S]); Cherubini allows it when the following note forms a perfect consonance (pp.12–15 [S]). No source allows a rest anywhere else.
* Detection: a rest that is not the first half of the first bar.
* Severity: error. Fixture: F2-18.

**CP2.RHYTHM.WHOLE_NOTE: two half notes per bar, with named exceptions**
* Principle: Fux writes two halves in every bar but the last (all figures [S-ex]). Jeppesen allows a whole note in the penultimate and antepenultimate bars (p.114 [S]). S&S allows it in the penultimate bar (p.39 [S]).
* Detection: a bar with one note, other than the last, that is not named in `whole_note_bars`. In fragments, every whole note.
* Severity: error. Parameter `whole_note_bars`: S = {penultimate}, L = {} , R = {penultimate, antepenultimate}.
* Notes: when a whole note is used, the bar is judged as in first species: its interval must be the first-species penultimate interval, and CP2.CAD.PENULT_FIFTH does not apply.
* Fixtures: O2-03 (allowed in S), O2-03-LIT (error in L), F2-19.

### 3.2 Verticals

**CP2.VERT.DOWNBEAT_DISSONANCE: the downbeat is consonant**
* Principle: Fux/Mann p.41 [S]; Jeppesen p.115 [S]; S&S p.40 [S]; Gauldin 16c p.30 [S]. Cherubini allows an accented discord only as an occasional licence, "in certain dilemmas" (pp.12–15 [S]); no profile adopts it.
* Detection: `classify(vertical) = dissonant` on a downbeat or a whole note. The fourth is a dissonance (two voices).
* Severity: error. Fixture: F2-05.

**CP2.VERT.WEAK_DISSONANCE: a weak-beat dissonance must pass**
* Principle: a dissonance is allowed on the weak beat only as a passing note between two consonances, moving by step in one direction (Fux/Mann p.41 [S]; Jeppesen p.116 [S]; S&S p.40 [S]; Gauldin 16c p.30 [S]). S&S keeps the dissonant neighbour note for third species (p.40 [S]). Cherubini: an unaccented discord must lie between two concords and be approached and left by conjunct motion (pp.12–15 [S]).
* Detection: a dissonant weak-beat note where the move in or the move out is not a step (detail "approached or left by skip"), or where both are steps in opposite directions (detail "neighbour note"). If the next note is not yet entered, the rule defers, unless the approach was already a skip.
* Exceptions: none. A **consonant** neighbour note is allowed (S&S p.40 [S]); it raises nothing.
* Severity: error. Feedback: "Bar {i}: the {name} on the second half is a dissonance. In second species a dissonance must pass by step from one consonance to the next, moving in one direction."
* Correction strategy: change the weak-beat note so that it is consonant, or so that it lies a step from both neighbours in one direction. Recheck the move across the next bar line.
* Fixtures: F2-01 (passing, rising and falling: nothing), F2-02 (neighbour), F2-03 and F2-04 (skips).

**CP2.VERT.UNISON_DOWNBEAT: no unison on an interior downbeat**
* Principle: Jeppesen allows the unison on the strong beat only at the first and last notes (p.116 [S]); S&S excludes downbeat unisons (p.41 [S]). Fux's figures have none [S-ex].
* Detection: unison on a downbeat in bars 2 … n−1. In fragments, every downbeat unison.
* Severity: error. Fixture: F2-06.

**CP2.UNISON.WEAK_EXIT: how a weak-beat unison is left**
* Principle: a unison on the weak beat is allowed (Fux/Mann p.46, Fig.36 [S-ex]; Jeppesen p.116 [S]; S&S p.41 [S]). Jeppesen and S&S say it should be left by step in the direction opposite to its approach, so the voices separate cleanly.
* Detection: a weak-beat unison, other than the first sounding note after an opening rest, which is:
  * left by a skip: severity `weak_unison_skip`;
  * left by step in the same direction as it was approached: severity `weak_unison_exit`.
* Severity: S and L = warning (skip) and suggestion (same direction); R the same.
* Notes: the opening exemption [I] treats a first note in unison after the rest as a beginning, which all sources allow (Fux/Mann p.45).
* Fixtures: F2-07 (correct exit: nothing), F2-08 (same direction), F2-09 (skip), X-FUX-FIG26 bar 7 (Joseph's first attempt; Fux rewrote that bar in Fig.33).

**CP1.SPACING.WIDE, CP1.SPACING.TWELFTH**: unchanged, applied to every event.

### 3.3 Motion

**First-species motion rules across the bar line.** CP1.PERFECT.SIMILAR, CP1.PERFECT.CONSECUTIVE_CONTRARY (option), CP1.LEAP.SIMULTANEOUS, CP1.PERFECT.LEAP_INTO_OCTAVE, CP1.BATTUTA, CP1.CROSS_RELATION.* and CP1.OVERLAP judge each move from one note to the next where the bar changes, that is, from the weak beat (or a whole note) into the next downbeat. Their detection, severity and exceptions are unchanged. Fixture: F2-10 (parallel fifths from weak beat to downbeat).

**CP2.PERFECT.ACCENTED: the same perfect consonance on successive downbeats**
* Principle: fifths or octaves on successive downbeats are faulty, because the weak-beat note does not hide them; a skip of a third between them does not help (Fux/Mann p.43, Fig.26 [S-ex]). A skip of a fourth or more does save them (pp.43–44, Figs.27–30 [S]). The later books agree that they are a weakness but differ on how much:
  * Jeppesen: accented fifths and octaves should be "used carefully", not excluded (p.117 [S]).
  * S&S: they should be avoided, though occasionally justified (pp.41–42 [S]).
  * Cherubini: a licence that a concord, a leap greater than a third and contrary motion can make acceptable, to be used rarely, mostly in more than two parts (Rule XI, pp.13–14 [S]).
* Detection, for each pair of bars i, i+1 with two downbeat events:
  1. the second downbeat is a perfect consonance of the same class (1, 5, 8, with compounds) as the first;
  2. the motion from downbeat to downbeat is similar or parallel;
  3. the move from the weak beat into the second downbeat is not itself similar or parallel (if it is, CP1.PERFECT.SIMILAR already reports it);
  4. the skip from the first downbeat to its weak beat is smaller than `accented_save_leap` (generic size; 4 = a fourth).
  Whole-note bars are skipped (first species already judged them). If the weak beat is not yet entered, the rule defers.
* Severity: `accented_perfects`. S and L = error; R = warning, never saved by a skip (`accented_save_leap` = 0), following Jeppesen. `salzer-schachter` = warning, never saved by a skip, but saved by S&S's own case (`accented_save_step`, added 2026-12-08, ruleVersion 2.4.0): the second perfect is approached by step in contrary motion and continued by step in the same direction (S&S pp.41–42, Ex.2-7 [S]). If the note after the second downbeat is not yet entered, the rule defers. Fixtures SS2-ACCENTED-STEP (and -STRICT), SS2-ACCENTED-LEAP, SS2-FUX-FIG36, SS2-FUX-FIG40.
* Correction strategy: change the weak-beat note so that it skips a fourth or more, or change the second downbeat to an imperfect consonance.
* Fixtures: X-FUX-FIG26 (Fux's marked errors at bars 9 and 10, reported from bars 8 and 9), F2-11 and F2-11-REN, F2-12 (saved by a fourth) and F2-12-REN (not saved), O2-04 (the octave before the final).

**CP2.PERFECT.ACCENTED_DIRECT: a perfect consonance reached by similar motion between downbeats**
* Principle: Fux extends the same reasoning to a perfect consonance on a downbeat that is approached by similar motion from a different interval on the previous downbeat, and saves it by the same skip of a fourth (Fux/Mann p.44, Figs.31–32 [S]). No later source discusses this case directly [I: Punctus reads Figs.31–32 as a rule].
* Detection: as CP2.PERFECT.ACCENTED, but the first downbeat is a different interval (imperfect, or a different perfect class).
* Severity: `accented_direct`. S and L = error; R = off; `salzer-schachter` = off (similar motion into a perfect between downbeats "presents no new problems", S&S p.42 [S]).
* Fixtures: F2-13 and F2-13-REN; X-FUX-FIG33 bars 3–4 is the saved case Fux shows (no finding).

**CP2.PERFECT.AFTERBEAT: the same perfect consonance on successive weak beats (option)**
* Principle: Cherubini finds fault with fifths on successive unaccented parts (p.14 [S]). S&S treats afterbeat fifths and octaves as free unless they form a sequence (p.42 [S]). Fux is silent, and Fig.33 has none [S-ex].
* Detection: weak beats of bars i and i+1 form the same perfect class, reached by similar or parallel motion.
* Severity: `afterbeat_perfects`, **off** in every profile. A teacher can switch it on.
* Fixtures: F2-14 (default: nothing), F2-14-OPT (option set to warning).

**CP2.DOWNBEAT.SAME_RUN: the same interval on too many downbeats**
* Principle: no more than three bars in a row should begin with the same interval (S&S p.41 [S]). It keeps the line from shadowing the cantus.
* Detection: more than `downbeat_same_run` (3) consecutive downbeats with the same simple interval number.
* Severity: suggestion in S and R; off in L.
* Fixtures: F2-17; it also appears in O2-01 and Figs.35 and 37.

### 3.4 Opening, cadence and close

**CP2.OPEN.INTERVAL: the first sounding note**
* Principle: as in first species. With the cantus below, the first note is a unison, fifth or octave; with the cantus above, a unison or octave (Fux/Mann p.28, p.31 [S], restated for second species in his figures [S-ex]). The rule judges the first **sounding** note, after the rest if there is one.
* Severity: error. Fixture: O2-05.

**CP1.CLOSE.INTERVAL, CP1.CAD.PENULT_INTERVAL, CP1.CAD.APPROACH, CP1.CAD.LEADING_TONE**
* As in first species, judged on the **last note** of the penultimate bar against the final (Fux/Mann p.42 [S]: with the cantus below, the bar ends on a major sixth; with it above, on a minor third).
* The cadential sharp is accepted on that note only.
* Fixture: O2-06 (leading tone not raised: two errors).

**CP2.CAD.PENULT_FIFTH: the fifth on the downbeat of the penultimate bar**
* Principle: Fux's formula puts a fifth on the first half of the penultimate bar, then the sixth (cantus below) or third (cantus above) (Fux/Mann p.42, Fig.25 [S]). Where that fifth would be mi contra fa (a diminished fifth), a sixth replaces it (p.46, Fig.37 [S-ex]). Cherubini gives the same formula "if possible" (p.14 [S]). Jeppesen and Gauldin do not prescribe it.
* Detection: the penultimate bar has two half notes, its downbeat is not a perfect fifth, and the natural note a fifth from the cantus forms a perfect fifth.
* Severity: `penult_fifth`. S = warning; L = error; R = off.
* Fixtures: O2-04, O2-04-LIT, O2-04-REN. Fig.37 (mi contra fa) raises nothing.

**MEL.LEADING_TONE.SKIP_UP in second species**
* The skip inside the penultimate bar (fifth, then sixth or third) is Fux's own formula (Figs.25, 35), so it is not judged. Only a skip up into the penultimate bar from the bar before is judged. Severity `lt_skip_up` (warning).

### 3.5 The counterpoint as a melody

The first-species melodic rules (§3.5 of the first-species chapter) apply to the line of half notes (T2.EVENT): forbidden intervals, leap recovery, two leaps in one direction, outlines that do not turn, three skips in a row, the stepwise share, tritone and dissonant outlines, ambitus and the repeated climax.

Changes for second species:
* **Leap severity.** MEL.LEAP.RECOVERY, MEL.LEAP.CONSECUTIVE_SAME_DIR and MEL.LEAP.OUTLINE_NO_TURN take `mel_leap_severity`: warning in S and R, **suggestion in L**. Fux's own Fig.35 breaks all three, so under the literal profile they cannot be faults.
* **Dissonant outline ending on the final** [I]. MEL.OUTLINE.DISSONANT is not judged for a run that ends on the final note. With the counterpoint below and a cantus ending by step down, Fux's formula (fifth, then minor third, then the final; p.42) makes the line climb from below the fifth into the final, and the run nearly always outlines a seventh. Without the exemption the rule fires on almost every lower line.
* **Ambitus** [P]. The warning moves from beyond a tenth to beyond an eleventh (`ambitus_warn_semis` = 17), because Fux's own Fig.37 spans an eleventh. The error stays beyond a twelfth.

**MEL.INTERVAL.FORBIDDEN: the descending minor sixth (Q56)**
* Fux leaps down a minor sixth in his own Figs.41 (bar 12) and 42 (bar 9). As in species 3–5, parameter `minor_sixth_down` sets its severity: warning in S, off in L, error in R. Every other forbidden interval stays an error, except the rising major sixth, which parameter `major_sixth_up` sets in every species (error by default, off in `salzer-schachter`, which follows the masters; rule-profile-comparison.md §10, ruleVersion 2.5.0). Second-species ruleVersion 2.1.0 (2026-12-08).
* Fixtures: X-FUX-FIG41, X-FUX-FIG41-LIT, X-FUX-FIG42, X-FUX-FIG42-LIT.

**CP2.MEL.REPEAT: no repeated notes**
* Principle: Jeppesen forbids repeated tones in second species (p.114 [S]); S&S forbids repeated or tied notes (p.42 [S]). Fux does not discuss it.
* Detection: two successive sounding notes with the same spelled pitch, within a bar or across the bar line.
* Severity: `repeat`: error in S and R. In L it is `inherit`: the first-species rules (MEL.REPEAT.TRIPLE, MEL.REPEAT.COUNT) apply instead.
* Fixtures: F2-15, F2-15-LIT.

**CP2.MEL.LEAP_ACROSS_BAR: a leap across the bar line should turn**
* Principle: after a skip from the weak beat into the next downbeat, the line should change direction (S&S p.43, p.46 [S]).
* Detection: a skip (third or larger) from a weak beat to the next downbeat, followed by motion in the same direction.
* Severity: suggestion in S; off in L and R.
* Fixture: F2-16; also Figs.33, 35 and 37 (suggestions only).

### 3.6 Whole-line rules

CP1.MOTION.SIMILAR_SHARE, CP1.CLIMAX.COINCIDENT and CP1.CROSSING.EXTENDED apply unchanged, counting events. They defer on incomplete input (fixture O2-07).

### 3.7 Mode

As in first species. The cadential raise is accepted only on the last note of the penultimate bar.

---

## 4. Rules considered and not adopted

* **The proportion of imperfect consonances, and runs of imperfect consonances** (first-species CP1.IMPERFECT.*). Not applied in second species. Fux's Fig.36 would fail the proportion rule, and the weak beats change the picture: CP2.DOWNBEAT.SAME_RUN covers the useful part.
* **The subdivided interval** (S&S p.44 [S]): when a skip on the downbeat is filled in by the weak beat, the filled interval must not be dissonant, and its goal should be followed by contrary motion. The dissonance half is already covered by CP2.VERT.WEAK_DISSONANCE and MEL.OUTLINE.DISSONANT. The "followed by contrary motion" half is not yet judged; it needs a teacher's view on how strict it is (open question Q24).
* **Cherubini's accented discord** (pp.12–15 [S]) and **his saving of accented perfects by contrary motion** (pp.13–14): he calls both licences for rare use. No profile adopts them yet.
* **Ternary 3:1** (Fux/Mann pp.48–49 [S]): adopted as a variant of this species, §8.

## 5. Profile parameters

All first-species parameters still apply (first-species chapter §5), except as listed.

| Parameter | S `strict-fux-2v` | L `fux-literal` | R `renaissance-vocal` | Basis |
|---|---|---|---|---|
| `accented_perfects` | error | error | warning | Fux p.43; Jeppesen p.117 |
| `accented_save_leap` | 4 (a fourth) | 4 | 0 (never saved) | Fux pp.43–44; Jeppesen p.117 |
| `accented_direct` | error | error | off | Fux p.44, Figs.31–32 [I] |
| `afterbeat_perfects` | off | off | off | S&S p.42; Cherubini p.14 |
| `weak_unison_exit` / `weak_unison_skip` | suggestion / warning | same | same | Jeppesen pp.116–117; S&S p.41 |
| `penult_fifth` | warning | error | off | Fux p.42; Cherubini p.14 |
| `whole_note_bars` | {penultimate} | {} | {penultimate, antepenultimate} | S&S p.39; Fux figures; Jeppesen p.114 |
| `repeat` | error | inherit | error | Jeppesen p.114; S&S p.42 |
| `downbeat_same_run` / severity | 3 / suggestion | off | off | S&S p.41 |
| `leap_across_bar` | suggestion | off | off | S&S pp.43, 46 |
| `mel_leap_severity` | warning | suggestion | warning | Fig.35 [S-ex] |
| `flat_mixed` / `flat_mixed_window` | warning / 4 notes | same | same | Q11 (added 2026-12-07); fixture F2-20 |
| `outline_dissonant` | warning | off | warning | S&S pp.7–8; Gauldin 16c p.19 |
| `ambitus_warn_semis` | 17 | 17 | 17 | Fig.37 [P] |
| `lt_skip_up` | warning | warning | warning | Jeppesen p.111; S&S p.8 |
| `closing_classes` | {1,8} | {1,5,8} | {1,8} | as first species |
| `weak_unison_skip` (fux-literal) | warning | **suggestion** | warning | Fux Fig.46 (added with §8) |
| `ternary_dissonant_beats` (3:1 only) | {2} | {2} | {} | Fux p.49; S&S pp.76–77 = {2, 3}; Jeppesen p.119 = {} |
| `accented_save_step` | false | false | false | S&S pp.41–42 (true in `salzer-schachter`) |
| `dissonant_neighbour` | none | none | none | Fux p.41; S&S p.40 (passing notes only); both in `prout` (Prout §171, auxiliary notes; in 3:1 §237) |
| `passing_leap_third` | false | false | false | true in `prout`: a weak-beat dissonance reached by step and left by a third the other way, to a note a step from the downbeat, counterpoint above (Prout §§165–166) |
| `changing_notes` (3:1 only) | false | false | false | true in `prout`: the second and third notes a step either side of the next downbeat, a third apart, either dissonant (Prout §237) |

`gran-lectures` and `salzer-schachter` set only a few of these; their settings are listed in `rule-profile-comparison.md` §8 and §9. `kennan-tonal-1to1` has no second-species settings. Tonal 2:1 belongs to Phase 7 (§7).

## 6. Fixtures

`fixtures/second-species.json` (v0.2.0) holds 58 fixtures. Verify with `python3 -I tools/ss_reference.py fixtures/second-species.json`.

* **23 source exemplars from Fux**: Figs.26, 33, 35, 36, 37 (fux-literal variants of 35 and 37), and Figs.38–45 under both profiles (added 2026-12-08 from Gotham's CC0 encoding, checked against the Mann page images; Figs.38–40 also against Mann's printed intervals). All but Fig.26 (Joseph's first attempt) and Fig.42 (its cantus, as Mann prints it, has eleven notes and is not in the library) are also shown in the app as model solutions. Figs.44–45 give Fux's C cantus, now in the library. The floor:
  * in `fux-literal`, his approved figures raise no errors or warnings (suggestions and info are allowed);
  * in `strict-fux-2v`, they raise no errors; warnings are allowed only where a later source explicitly objects (Figs.35 and 37 get leap-recovery and outline warnings from S&S and Gauldin);
  * Fig.26, Joseph's first attempt, reproduces Fux's two marked errors exactly.
* **11 original full exercises** on CF1 (D4 F4 E4 G4 F4 A4 G4 F4 E4 D4), with profile variants: clean lines above and below, a whole-note penultimate, the missing cadential fifth, a wrong opening, an unraised leading tone and an incomplete input.
* **23 original fragments** (F2-01 to F2-19 and variants), at least one for every CP2 rule, with positive and negative cases and the profile options.

* **15 ternary 3:1 fixtures** (v0.3.0, `"ratio": [3, 1]`, §8): Fux's Fig.46 in its two halves under each profile, three original exercises on CF1 and six original fragments.

Each fixture lists all expected findings by rule, severity and bar; "no other findings" is part of the expectation. Still to add: an independent teacher review.

## 7. Tonal second species (Phase 7 note)

Kennan (pp.38–46) and Gauldin 18c (pp.57–65) allow more on the weak beat than the modal sources: neighbour notes, and in some cases appoggiatura-like accented dissonance, judged against an implied harmony. These need the harmony layer and belong to the `kennan-tonal-1to1` line in Phase 7. Nothing in this chapter should be read as a tonal rule.

## 8. Ternary 3:1 (three notes against one)

Status: added 2026-12-08, second-species ruleVersion 2.2.0. The project owner asked for it after the comparison with Jacob Gran's lecture series (Part 5, 2019), which teaches 3:1 between second and third species. Everything in §1–§7 applies unless this section says otherwise. The reference checker and the engine take it as an argument (`beats = 3`), and fixtures mark it with `"ratio": [3, 1]`.

### 8.1 Sources

| Source | Pages | What it gives |
|---|---|---|
| Fux/Mann | p.49, Fig.46 | "Ternary time": three notes against one. "The middle note may be dissonant because all three of them move stepwise"; if a note moved by skip, all three would have to be consonant. He gives it no chapter, only this fragment (four bars, counterpoint first above, then below). |
| S&S | pp.73, 76–77, Exs.3-46 to 3-49 | Not an essential part of the study, offered for variety. After second species, dissonances are passing tones only; taken with third species, the dissonant neighbour too. No dissonance on the first beat, but one may fall on the second **or** the third beat (both are weak). Fifths and octaves follow second species; accented ones may occasionally occur, "by no means as freely as in third species". The exercise may begin with a one-beat rest; the penultimate bar holds three notes, the third being the leading tone. Metre 3/1 or 3/2. |
| Jeppesen | pp.118–119 | In triple time with the half note as the unit, every half note is consonant in the Palestrina style. He rejects Bellermann's and Haller's licence for dissonant second and third halves, and sees no reason to treat triple time before third species. |
| Kennan | p.35 | Puts 3:1 under his second species, in a tonal setting (Q15). Not used here: tonal rules belong to Phase 7. |
| Gran lectures | Part 5 (2019) | The second beat may be a passing dissonance between consonant first and third beats; otherwise all three are consonant. |

### 8.2 Definitions

**T2.BAR in 3:1.** The cantus holds one dotted whole note per bar (metre 3/2, as in Fig.46). The counterpoint holds three half notes; in the first bar a half rest and two half notes (S&S p.77 [S]); in the last bar one dotted whole note; in the penultimate (or antepenultimate) bar a dotted whole note only where `whole_note_bars` allows it, as in 2:1.

**T2.BEAT in 3:1.** The first half note is the downbeat; the second ("middle") and third are both weak (S&S p.77 [S]).

### 8.3 Rules that change

**CP2.TERNARY.DISSONANT_BEAT: a dissonance on a weak beat that the profile does not open**
* Principle: Fux allows a dissonance on the middle note only (p.49 [S]); so do the lectures. S&S allows it on either weak beat (pp.76–77 [S]); Jeppesen on neither (p.119 [S]).
* Detection: a dissonant half note on beat 2 or 3 whose beat number is not in `ternary_dissonant_beats`.
* Severity: error. `ternary_dissonant_beats`: S = {2}, L = {2}, R = {} (every half note consonant); `salzer-schachter` = {2, 3}. The project owner decided this on 2026-12-09 (Q71): follow Fux in the Fux profiles and S&S in theirs.
* Fixtures: F3T-01 and F3T-01-LIT (last beat, error), F3T-01-SS and SS2T-LAST-BEAT (allowed by {2, 3}), X-FUX-FIG46B-REN and O3T-01-REN (Jeppesen).

**CP2.VERT.WEAK_DISSONANCE in 3:1.** A dissonance on a beat the profile opens must still pass by step in one direction between consonances: Fux's "all three of them move stepwise". The dissonant neighbour stays an error, since 3:1 is taken here after second species (S&S p.73 [S]). Fixture F3T-02.

**CP2.UNISON.WEAK_EXIT in 3:1.** Applies to a unison on either weak beat. Fux's Fig.46 bar 1 ends on a unison and leaves it by a skip of a fifth, so `fux-literal` lowers `weak_unison_skip` to a suggestion (by the standing principle that Fux's figures raise no errors or warnings in that profile). The strict profile keeps the warning, because Jeppesen and S&S object (§3.2). Fixtures X-FUX-FIG46A and X-FUX-FIG46A-LIT.

**CP2.PERFECT.ACCENTED and CP2.PERFECT.ACCENTED_DIRECT in 3:1.** As in 2:1, judged between successive downbeats. The saving skip of a fourth or more may come anywhere inside the first bar, between beats 1 and 2 or between beats 2 and 3 [I: Fux's reason, that the skip lets the ear forget the first downbeat (pp.43–44), does not depend on which half note skips]. The move from the third beat into the next downbeat is judged by CP1.PERFECT.SIMILAR as before. Fixtures F3T-03 (error) and F3T-04 (saved).

**Weak-beat rules read "the last note of the bar".** CP2.PERFECT.AFTERBEAT (an option, off) compares the third beats of successive bars, and CP2.MEL.LEAP_ACROSS_BAR judges the skip from the third beat into the next downbeat.

**CP2.CAD.PENULT_FIFTH is not applied in 3:1** [I]: no source gives a ternary cadence formula. The cadence itself is unchanged: the **last** note of the penultimate bar makes the major sixth (counterpoint above) or minor third (below), with the raised leading tone, and moves by step to the final (S&S p.77 [S]).

**MEL.LEADING_TONE.SKIP_UP in 3:1.** Every skip up into the leading tone is judged, including one inside the penultimate bar, because the exemption in §3.4 exists only for Fux's 2:1 formula [I].

**CP2.RHYTHM.WHOLE_NOTE in 3:1.** A bar that holds anything other than three half notes (or the allowed dotted whole note) is an error, "three half notes expected". Fixture F3T-05.

Every other rule (§3.2–§3.7) is unchanged and reads the line of half notes as in 2:1.

### 8.4 Considered and not adopted

* **The dissonant neighbour note in 3:1** (S&S p.73, when 3:1 is taken with third species). Not adopted: Punctus places 3:1 after second species. A later profile may open it.
* **Fux's literal "if one note or the other moved by skip, all three notes would have to be consonant"** read as a whole-bar rule (any skip in the bar makes a dissonance anywhere in it an error). In practice it is the passing-note condition on the dissonant note itself, which CP2.VERT.WEAK_DISSONANCE already checks; no figure distinguishes the two readings.
* **Teaching order.** Jeppesen would put triple time after third species; S&S allows either. Punctus follows Fux and the lectures and offers it after second species, labelled "3:1" in the lessons.

### 8.5 Fixtures

X-FUX-FIG46A (bars 1–2 of Fig.46, counterpoint above a held G: B3 A3 G3 | D4 C4 B3) and X-FUX-FIG46B (bars 3–4, counterpoint below a held C: E3 D3 C3 | F3 G3 A3), read from the Mann page image (p.49), each under strict, fux-literal and (for B) renaissance-vocal. The figure is a fragment, not an exercise, so it is not shown as a model solution. O3T-01 to O3T-03 are original full exercises on CF1 (above, below, with the opening rest and a dotted whole note before the final); F3T-01 to F3T-05 are original fragments for each rule above.

