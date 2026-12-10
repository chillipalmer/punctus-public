# Counterpoint rulebook: two-voice third species (4:1)

Status: draft 1 (2026-12-07), stage 4 of the post-MVP roadmap (research). Executable twin: `tools/ts_reference.py`. Shared contract: `fixtures/third-species.json`. The first- and second-species chapters (`counterpoint-rulebook.md`, `rulebook-second-species.md`) still apply wherever this chapter does not say otherwise. Their fixtures pass unchanged, because neither reference checker was touched.
Citation and claim-type tags (S, S-ed, S-ex, E, I, P, U): see `source-review.md` §1. "Fux/Mann" pages are Mann's 1965 translation; figure numbers are Mann's. "S&S" is Salzer and Schachter, *Counterpoint in Composition*.

As before, the Python checker is a research instrument that proves the fixtures. It is not the product engine. The TypeScript engine (`src/counterpoint/third/analyse3.ts`) reproduces every fixture result exactly, and agrees with the checker on random inputs (`third.test.ts`).

Sources read for this chapter:

| Source | Pages | What it gives |
|---|---|---|
| Fux/Mann | pp.50–54, Figs.47–60 | Four quarters against a whole note; which quarters may be dissonant; the third quarter dissonant only when it fills a third; the *cambiata*; the penultimate bar (Figs.53–54); the opening rest (Mann n.5 p.53) |
| Jeppesen | pp.119–126 | Rest of one, sometimes two or three quarters; two halves or a whole note allowed in the penultimate bar; stricter melodic rules for quarters; no upward skip from an accented quarter; consonance on the first **and third** quarters; the lower auxiliary (neighbour) dissonance allowed, the upper not; the cambiata; unisons; accented perfects |
| S&S | pp.56–68 | Beat hierarchy (third quarter "relatively strong"); passing tones on the second, third and fourth quarters; neighbour notes, including on the third quarter "sparingly"; consonant neighbours and embellishing tones; the double neighbour; the cambiata (also upward); unisons; fifths and octaves by number of intervening notes; melodic advice; the leading tone on the fourth quarter |
| Cherubini | pp.15–17 (English translation) | Conjunct motion preferred; first crotchet consonant, the others consonant or passing; disjunct notes consonant; the skipped dissonance rejected in strict counterpoint; one, two or "sometimes even three" crotchets do not save fifths or octaves; no sixths, tritones or diminished fifths as leaps; a crotchet rest only; the penultimate bar |
| Not yet read | | Gauldin 16c Appendix 1 (species, p.287); Kennan and Gauldin 18c (tonal 4:1, Phase 7) |

---

## 1. Definitions

All first- and second-species definitions carry over. Third species adds these.

### T3.BAR: bar contents
Each bar of the cantus holds one whole note. Each bar of the counterpoint holds one of these:
* four quarter notes (the normal case);
* in the first bar only, a quarter rest and three quarters (Fux/Mann n.5 p.53 [S-ed]; S&S p.56 [S]; Cherubini p.16 [S]: "no longer duration than a crotchet"). Jeppesen also allows, occasionally, a rest of two or three quarters (p.119 [S]);
* one whole note in the last bar, always (Fux/Mann Figs.55–60 [S-ex]; Jeppesen p.119 [S]; S&S p.56 [S]);
* in the penultimate bar, where the profile allows it, two half notes or one whole note (Jeppesen p.119 [S]). Fux (Figs.53–54 [S-ex]) and S&S (p.56 [S]) write four quarters there.

Fixture notation: bars separated by `|`, as in second species. `r` is a quarter rest in the first bar; `_` is a note not yet entered.

### T3.BEAT: the four quarters
The first quarter is the **downbeat**. The third quarter is **relatively strong**: less strong than the first, stronger than the second and fourth (S&S p.56 [S]). The second and fourth quarters are **weak**. In a bar of two half notes, the halves count as quarters one and three; a whole note counts as a downbeat.

### T3.EVENT, T3.VERTICAL
As T2.EVENT and T2.VERTICAL: the counterpoint is one sequence of sounding notes, skipping the opening rest, and each note sounds against the cantus note of its bar. Inside the bar the cantus holds, so every move within a bar is oblique.

### T3.PASSING: passing note
A note approached by step and left by step in the same direction.

### T3.NEIGHBOUR: neighbour note
A note approached by step and left by step back to the note it came from. A **lower** neighbour lies a step below that note, an **upper** neighbour a step above.

### T3.CAMBIATA: the changing note
Five quarters, starting on the first or third quarter: a consonance; a step down to a **dissonance** on a weak quarter; a skip of a third down to a consonance; a step up; and the goal, a step up again (Fux/Mann p.51, Fig.50 [S]; Jeppesen p.125 [S]; S&S pp.62–63 [S]). The dissonance is left by skip, but its stepwise resolution is postponed to the fourth note (S&S p.62 [S]). Detection requires notes 1–4 as described and note 3 consonant; note 5 is not required, because Fux's figures end the figure at a bar line. Mirrored upward, it is an **ascending cambiata**, which S&S accepts (p.63 [S]) and Jeppesen's and Fux's descriptions do not include.

---

## 2. Rule record schema

Unchanged. Rule IDs new to third species start `CP3.`. First- and second-species rules applied to the quarter-note line keep their IDs, so feedback, hints and statistics stay comparable between species.

---

## 3. Rules

Severity columns name the three profiles with third-species settings: **S** = `strict-fux-2v` (the default), **L** = `fux-literal`, **R** = `renaissance-vocal` (draft). The values are in §5.

### 3.1 Rhythm and texture

**CP3.RHYTHM.LAST_BAR: the last bar is one whole note.** Error in all profiles. Fixture O3-08.

**CP3.RHYTHM.REST: a rest only at the start, and not too long**
* Principle: T3.BAR.
* Detection: a rest anywhere but the opening quarters of bar 1, or an opening rest longer than `rest_quarters` quarters.
* Severity: error. `rest_quarters`: S = 1, L = 1, R = 3 (Jeppesen p.119).
* Fixtures: F3-02, F3-02-REN, F3-02-B, O3-06, O3-06-REN.

**CP3.RHYTHM.BAR: four quarters per bar, with named exceptions**
* Detection: a bar (other than the last) that is not four quarters, unless it is the penultimate bar and its shape is in `penult_shapes`.
* Severity: error. `penult_shapes`: S = {four quarters}, L = {four quarters}, R = {four quarters, two halves, one whole note} (Jeppesen p.119).
* Notes: when the penultimate bar holds two halves, its second half is judged as a second-species weak beat (passing notes only); a whole note as a first-species bar.
* Fixtures: O3-04, O3-04-REN, O3-04-REN-HALVES, F3-24.

### 3.2 Verticals

**CP3.VERT.DOWNBEAT_DISSONANCE: the first quarter is consonant**
* Principle: Fux/Mann p.50 [S]; Jeppesen p.123, rule 1 [S]; S&S p.56 [S]; Cherubini p.15 [S].
* Severity: error. Fixture F3-25.

**CP3.VERT.THIRD_BEAT: a dissonance on the third quarter**
* Principle: the sources disagree.
  * Fux: in a stepwise run of five quarters, the third must be consonant; but when the second and fourth quarters are consonant, the third may be dissonant: it fills in the skip of a third between them (pp.50–51, Figs.48–49 [S]).
  * S&S: the passing tone may stand on the third quarter, the nearest species counterpoint comes to an accented passing tone (p.57 [S]); a neighbour there should be used sparingly (p.59 [S]).
  * Cherubini: the second, third and fourth crotchets may be dissonant if each dissonance stands between two concords and moves by step (p.15 [S]).
  * Jeppesen: only consonances on the first and third quarters. He notes Fux's licence and says the style of Palestrina does not bear it out (pp.123–124 [S]).
* Detection: a dissonant third quarter. It is allowed in S and L if it is a passing note whose neighbours (the second and fourth quarters) are consonant, Fux's condition. Otherwise it is reported.
* Severity: `third_beat`: S = error unless Fux's passing case; L = the same; R = error always (Jeppesen). `passing_or_neighbour` (used by `salzer-schachter`) also accepts a neighbour note allowed by `dissonant_neighbour`, between consonances: S&S allow one there "sparingly" (p.59 [S]). Fixture SS3-THIRD-QUARTER-NEIGHBOUR.
* Fixtures: F3-03 (a neighbour note), F3-04 (Fux's case: nothing), F3-04-REN, F3-04-DEF (deferred), O3-02-REN.
* Note: with the counterpoint below CF1, O3-02's penultimate bar uses Fux's licence (C4 A3 B3 C#4: the fourth B3 passes between two consonances). Under `renaissance-vocal` that bar is an error, and a whole note or two halves there (allowed in that profile) is the way out.

**CP3.VERT.WEAK_DISSONANCE: a dissonance on the second or fourth quarter**
* Principle: a dissonance on a weak quarter must be approached by step and left by step (Fux/Mann p.50 [S]; Jeppesen p.125 [S]; S&S pp.56–58 [S]; Cherubini p.15 [S]). The passing note is allowed by all four. The **neighbour note** divides them:
  * Fux describes only passing dissonance; Jeppesen observes that Fux does not use dissonant neighbours (p.124 [S]).
  * Jeppesen allows the **lower** neighbour, very common in Palestrina, but not the upper one when the line moves only in quarters (pp.124–125 [S]).
  * S&S allows both, and calls the neighbour one of the two fundamental kinds of dissonance (p.58 [S]).
  * Cherubini asks for each discord to stand between two concords, moving by step "ascending as well as descending" (p.15 [S]); he does not separate the two kinds.
* Detection: a dissonant second or fourth quarter that is
  * approached or left by a skip, and is not the dissonance of a cambiata (T3.CAMBIATA) allowed by the profile: detail "approached or left by skip";
  * a neighbour note not allowed by `dissonant_neighbour`: detail "upper (or lower) neighbour note".
  If the next note is not yet entered, the rule defers, unless the approach was already a skip.
* Severity: error. `dissonant_neighbour` (none, lower or both): S = lower (Jeppesen), L = none (Fux), R = lower. `both` follows S&S.
* Also: Cherubini (pp.15–16 [S]) knows that the old masters sometimes left a dissonant second crotchet by a third and rejects it in strict counterpoint. All profiles follow him; the cambiata is the one exception every source names.
* Fixtures: F3-01 (passing, both directions), F3-05 (lower neighbour), F3-05-LIT, F3-06 (upper neighbour), F3-06-OPT, F3-07 (skip into a dissonance), F3-07-DEF (deferred), F3-08 (skip out of a dissonance), O3-01-LIT.

**CP3.CAMBIATA.UP: the ascending cambiata**
* Principle: S&S accepts the cambiata upward (p.63 [S]); Fux's and Jeppesen's descriptions are downward only (Fux/Mann p.51; Jeppesen p.125 [S]).
* Severity: `cambiata_up`: S = error, L = error, R = error. Reported instead of CP3.VERT.WEAK_DISSONANCE for an ascending cambiata, so a profile that follows S&S can turn it off.
* Fixtures: F3-09 (descending: nothing), F3-10 (ascending), F3-10-OPT (`cambiata_up` off), O3-01 and O3-02 (both contain one).

**CP3.VERT.UNISON_DOWNBEAT: no unison on an interior first quarter**
* Principle: Jeppesen p.125–126, rule 4 [S]; S&S p.63 [S]. Both allow the unison on the other quarters; Cherubini tolerates it "on account of the slight value of the notes" (p.15 [S]).
* Severity: error. Fixture: F3-11; F3-12 (unison on the third quarter: nothing).

**CP1.SPACING.WIDE, CP1.SPACING.TWELFTH**: unchanged, applied to every note. The spacing suggestion still counts notes (Q17).

### 3.3 Motion

**First-species motion rules across the bar line.** As in second species: CP1.PERFECT.SIMILAR and the other first-species motion rules judge the move from the fourth quarter (or whole note) into the next downbeat. Fixture F3-13.

**CP3.PERFECT.NEAR: the same perfect consonance with one or two notes between**
* Principle: S&S: fifths and octaves with one intervening note (third quarter to the next first quarter) are incorrect; with two (second quarter to first quarter), they must not be emphasized by a leap (p.64 [S]). Cherubini: "neither a single crotchet, nor two, nor sometimes even three" save two fifths or two octaves (p.16 [S]). Jeppesen: fifths or octaves on successive accented quarters "very rarely" (p.126, rule 5 [S]).
* Detection: the third quarter of bar i and the first quarter of bar i+1 form the same perfect class (1, 5, 8, with compounds), and the motion between those two notes is similar or parallel. The second-quarter case is reported only if the note entering the second perfect is reached by a skip (S&S's "emphasized by a leap").
* Severity: `near_perfects`: S = error, L = off (Fux is silent), R = warning (Jeppesen).
* Fixtures: F3-14 (third to first), F3-14-LIT, F3-14-REN, F3-15 (second to first with a skip), F3-15-OK (second to first by step: nothing).

**CP3.PERFECT.DOWNBEAT_RUN: the same perfect consonance on too many downbeats**
* Principle: with three notes between them, fifths and octaves on successive downbeats are permissible (S&S p.64 [S]; Jeppesen p.126 [S]: "four quarters apart, they are acceptable"). S&S warns against excess: no more than two consecutive downbeats should hold the same perfect interval (pp.64–65 [S]).
* Detection: three or more consecutive downbeats on the same perfect class.
* Severity: `downbeat_perfect_run`: S = warning, L = off, R = off.
* Note: the second-species accented-perfects rule (CP2.PERFECT.ACCENTED) does not apply in third species; no source applies Fux's 2:1 rule here.
* Fixture: F3-16.

### 3.4 Opening, cadence and close

**CP3.OPEN.INTERVAL: the first sounding note**
* Principle: as in first and second species: a unison, fifth or octave above the cantus, a unison or octave below (Fux/Mann p.28, p.31 [S]); Cherubini requires a concord after the rest (p.16 [S]). Jeppesen allows an imperfect consonance occasionally when the counterpoint begins after a rest (p.125, rule 3 [S]).
* Severity: error. `open_imperfect_after_rest`: S = no, L = no, R = yes.
* Fixtures: O3-05, O3-05-REN, O3-06, O3-06-REN.

**The cadence: CP1.CLOSE.INTERVAL, CP1.CAD.PENULT_INTERVAL, CP1.CAD.APPROACH, CP1.CAD.LEADING_TONE**
* As in second species, judged on the **last note** of the penultimate bar against the final: a major sixth (cantus below) or minor third (cantus above), the seventh raised in the D, G and A modes. S&S: the leading tone must occupy the fourth quarter of the penultimate bar (p.68 [S]); Fux's Figs.53–54 [S-ex] end the same way.
* The cadential sharp is accepted on that note, and on an earlier note of the penultimate bar if the fourth quarter repeats it (S&S p.68 [S]).
* Fixture: O3-03 (leading tone not raised).

**Not adopted: Cherubini's penultimate third.** Cherubini asks for a third on the first crotchet of the penultimate bar "if possible", then a stepwise ascent to the octave, or with the counterpoint below a descent by a third and a stepwise ascent (p.17 [S]). He calls the rule "not stringent". Fux's figures (Figs.53–54) show other shapes. No profile adopts it.

### 3.5 The counterpoint as a melody

The first-species melodic rules apply to the line of quarters (T3.EVENT): forbidden intervals, leap recovery, two leaps in one direction, outlines that do not turn, three skips in a row, the stepwise share, tritone and dissonant outlines, ambitus and the repeated climax. The second-species exemption for a dissonant outline ending on the final still holds [I].

Changes for third species. Jeppesen: "with note values as comparatively short as quarter notes, it is necessary … to observe all the melodic rules more rigidly" (p.119 [S]).

**MEL.LEAP.CONSECUTIVE_STRICT: two skips in one direction**
* Principle: Jeppesen allows no two successive skips in the same direction in quarters (p.119 [S]); S&S advises against two small skips in one direction replacing a large one (p.65 [S]). Fux's own Fig.55 has them (Jeppesen p.123 [S] points to bar 2).
* Detection: two skips in one direction. Two skips that do not outline a triad or an octave are already MEL.LEAP.CONSECUTIVE_SAME_DIR; this rule reports the rest, including two thirds.
* Severity: `double_leap_strict`: S = warning, L = off, R = warning. (First and second species keep it off.)
* Fixtures: F3-22, F3-22-LIT.

**CP3.MEL.SKIP_UP_FROM_ACCENTED: an upward skip from an accented quarter**
* Principle: Jeppesen p.120 [S] ("no upward skips from an accented quarter note"); Mann n.4 p.52 [S-ed]. Jeppesen counts several in Fux's Fig.55 (p.123 [S]).
* Detection: an upward skip (a third or more) from the first or third quarter.
* Severity: `skip_up_accented`: S = suggestion, L = off, R = warning.
* Fixtures: F3-18, F3-18-REN.

**CP3.MEL.LOWER_THIRD_RECOVERY: a skip of a third down from a weak quarter**
* Principle: "a skip of the third downward from an unaccented quarter note … must always be followed by a step of the second upward" (Jeppesen p.121 n. [S]). The cambiata is the classic case.
* Severity: `weak_third_down`: S = suggestion, L = off, R = warning.
* Fixtures: F3-19, F3-19-REN.

**CP3.MEL.LEAP_AFTER_RUN: a skip after a long run in the same direction**
* Principle: after more than three stepwise notes in one direction, a skip in the same direction unbalances the line, the more so from the fourth quarter into the first (S&S p.65 [S]).
* Detection: a skip (a third or more) in the same direction as the four or more stepwise notes before it.
* Severity: `leap_after_run`: S = suggestion, L = off, R = off.
* Fixture: F3-20.

**CP3.MEL.REPEAT: no repeated notes**
* Principle: no source in hand shows a quarter repeated directly in two-voice third species, and every figure avoids it [S-ex]. Jeppesen calls repeated tones "permitted occasionally in the first species, and there only" (p.111 [S]).
* Severity: error in S and R; in L the first-species repetition rules apply instead (as in second species).
* Fixtures: F3-21, F3-21-LIT.

**Large leaps.** S&S asks for leaps of a fifth or more to be used "rather more sparingly" in quarters but gives no number (p.65 [S]); Cherubini forbids leaps of a sixth, a tritone and a diminished fifth "still more strictly" (p.16 [S]). The first-species MEL.INTERVAL.FORBIDDEN already covers the tritone and diminished fifth. The ascending minor sixth stays allowed [I]; open question Q31.

**Ambitus** [P]: a line of quarters covers more ground. Warning beyond an eleventh, as in second species; error beyond a twelfth. Fux's figures to be checked when transcribed (Q32).

### 3.6 Whole-line rules
CP1.MOTION.SIMILAR_SHARE (counting moves across the bar line), CP1.CLIMAX.COINCIDENT and CP1.CROSSING.EXTENDED apply unchanged. They defer on incomplete input.

### 3.7 Mode
As in second species.

---

## 4. Rules considered and not adopted

* **The double neighbour** (S&S pp.59–62 [S]): the line moves from one neighbour of a note to the other before returning, so two dissonances are separated by a third. S&S calls it a legitimate idiom used since the Middle Ages, and notes that Fux excluded it (p.60 n.1 [S]). Under strict, fux-literal and renaissance-vocal it is reported as a skip into or out of a dissonance, which matches Fux and Jeppesen (fixture F3-23). `salzer-schachter` allows it (parameter `double_neighbour`, added 2026-12-08, ruleVersion 3.3.0; open question Q30): one bar of quarters holding the main tone (consonant) on the downbeat, its upper and lower neighbours a step away in either order on the second and third quarters, and the main tone again on the fourth (S&S: "This idiom must begin on the first beat of the measure", p.62). Either neighbour may be consonant. Fixtures SS3-DOUBLE-NEIGHBOUR (and -STRICT, -NO-RETURN). S&S's advice to continue it by step in the same direction (p.62) is not judged.
* **Consonant embellishing tones** (S&S p.59 [S]): a consonant note decorated by a skip of up to a fourth. They raise nothing under the rules above, which is what S&S intends.
* **Two dissonances in succession** (S&S p.57 [S]; Cherubini p.16 [S]): a diminished fifth and a perfect fourth filling a fourth by step. Both sources allow it; the passing-note rule above accepts each note as passing as long as the run is stepwise in one direction. Not separately judged.
* **Climax placement** (S&S pp.65–66 [S]; Jeppesen p.122 [S]): the climax should fall on a strong quarter, and toward the end rather than at the very end. These are matters of quality, not correctness: they belong to the solution ranking.
* **Cherubini's tritone outlines at the extremes of a run** (p.16 [S]): MEL.OUTLINE.TRITONE already covers the stepwise case.
* **Triple time, 3:1 and 6:1** (Jeppesen pp.118–119, 128–129; S&S p.73): 3:1 is now a variant of second species (`rulebook-second-species.md` §8); 6:1 is a later stage.

## 5. Profile parameters

All first- and second-species parameters still apply, except as listed. CP2.PERFECT.ACCENTED, CP2.PERFECT.ACCENTED_DIRECT, CP2.CAD.PENULT_FIFTH, CP2.DOWNBEAT.SAME_RUN and CP2.MEL.LEAP_ACROSS_BAR do not apply to third species.

| Parameter | S `strict-fux-2v` | L `fux-literal` | R `renaissance-vocal` | Basis |
|---|---|---|---|---|
| `rest_quarters` | 1 | 1 | 3 | Fux n.5 p.53; S&S p.56; Cherubini p.16; Jeppesen p.119 |
| `penult_shapes` | quarters | quarters | quarters, halves, whole | Fux Figs.53–54; S&S p.56; Jeppesen p.119 |
| `third_beat` | Fux's passing case only | Fux's passing case only | never | Fux pp.50–51; Jeppesen pp.123–124 |
| `dissonant_neighbour` | lower | none | lower | Jeppesen pp.124–125; Fux (none shown) |
| `cambiata_up` | error | error | error | S&S p.63 allows it |
| `double_neighbour` | no | no | no | S&S pp.59–62 allow it |
| `double_passing` | no | no | no | S&S Ex. 3-41a; on in `salzer-schachter` (rule-profile-comparison.md §10) |
| `cadence_lt_leap` | no | no | **yes** | Mozart (S&S p.70), Jeppesen p.126; also on in `salzer-schachter` (§10) |
| `near_perfects` | error | off | warning | S&S p.64; Cherubini p.16; Jeppesen p.126 |
| `downbeat_perfect_run` | warning | off | off | S&S pp.64–65 |
| `open_imperfect_after_rest` | no | no | yes | Jeppesen p.125 |
| `double_leap_strict` | warning | off | warning | Jeppesen p.119; S&S p.65 |
| `skip_up_accented` | suggestion | off | warning | Jeppesen p.120 |
| `weak_third_down` | suggestion | off | warning | Jeppesen p.121 n. |
| `leap_after_run` | suggestion | off | off | S&S p.65 |
| `repeat` | error | inherit | error | [S-ex]; Jeppesen p.111 |
| `mel_leap_severity` | warning | suggestion | warning | as second species |
| `ambitus_warn_semis` | 17 | 17 | 17 | [P] |

`salzer-schachter` sets `dissonant_neighbour` = both, `third_beat` = passing_or_neighbour, `double_neighbour` = yes, `cambiata_up` = off, and the masters' allowances `double_passing`, `cadence_lt_leap` and `major_sixth_up` = off (rule-profile-comparison.md §10), plus the first-species settings of `rule-profile-comparison.md` §9.

The defaults the maintainer's view would change are open questions Q33 (`dissonant_neighbour`), Q34 (`third_beat`) and Q35 (`near_perfects`); Q36 covers the lighter melodic rules.

## 6. Fixtures

`fixtures/third-species.json` (v0.3.0), 68 fixtures. Verify with `python3 -I tools/ts_reference.py fixtures/third-species.json` (also part of `npm run oracle`).

* **Original full exercises** on CF1 (D4 F4 E4 G4 F4 A4 G4 F4 E4 D4): above (O3-01) and below (O3-02), each clean in the strict profile and run under the other two; an unraised leading tone (O3-03); the penultimate bar as a whole note or two halves (O3-04); the opening (O3-05, O3-06); an incomplete input (O3-07); the last bar (O3-08).
* **Original fragments**, at least one for every CP3 rule, with positive and negative cases and the profile options.
* **Fux's Figs.55–60** (X-FUX-FIG55 to -FIG60, each under strict-fux-2v and fux-literal), source exemplars, also shown in the app as model solutions (`src/library/models.ts`). Transcribed 2026-12-08 from Gotham's CC0 encoding of the Gradus figures (fourscoreandmore.org/species, Part I) and checked against the Mann page images: Figs.55–58 were also read note by note from the scan (55 and 56 against Mann's printed intervals) and agree with the encoding exactly. Fig.57 leaps down a minor sixth (bar 4): since the maintainer's decision on Q56 (2026-12-08) that is a warning in the strict profile, off in fux-literal and an error in renaissance-vocal (parameter `minor_sixth_down`, species 3–5 only). No figure raises an error in fux-literal (Q29).

Each fixture lists all expected findings by rule, severity and bar; "no other findings" is part of the expectation.

## 7. Tonal third species (Phase 7 note)

Kennan's third species is 4:1 and 6:1 (p.35), judged against an implied harmony. It belongs to the tonal line in Phase 7.
