# Counterpoint rulebook: two-voice fourth species (syncopation)

Status: draft 1 (2026-12-08), first part of stage 5 of the roadmap (research). Executable twin: `tools/s4_reference.py`. Shared contract: `fixtures/fourth-species.json`. The first-, second- and third-species chapters still apply wherever this chapter does not say otherwise. Their fixtures pass unchanged, because none of their reference checkers was touched.
Citation and claim-type tags (S, S-ed, S-ex, E, I, P, U): see `source-review.md` §1. "Fux/Mann" pages are Mann's 1965 translation; figure numbers are Mann's. "S&S" is Salzer and Schachter, *Counterpoint in Composition*.

As before, the Python checker is a research instrument that proves the fixtures. It is not the product engine. The TypeScript engine (`src/counterpoint/fourth/`) reproduces every fixture result exactly, and a random differential test compares the two on 1,000 more inputs.

Sources read for this chapter:

| Source | Pages | What it gives |
|---|---|---|
| Fux/Mann | pp.55–62, Figs.61–78 | The ligature: a half note on the upbeat tied to the downbeat; consonant and dissonant ligatures; the dissonance as a retardation of the next consonance; resolution down by step; which dissonances, with the cantus below and above; no 8–9 or 1–2 into a resolution (Fig.65); the 7-6 (cantus below) and 2-3 (cantus above) at the cadence; a ligature "wherever possible", plain half notes otherwise; Mann's notes on fifths (n.1 p.57) and on Figs.74, 75, 77 (pp.62) |
| Jeppesen | pp.130–134 | Dissonance only on the accented half, tied from a consonance, resolved down by step; resolution only to imperfect consonances, so only 7-6 and 4-3 above, 2-3 and 9-10 below; no augmented or diminished suspensions (p.132 n.12); consonant syncopations free; a passing dissonance after a consonant syncopation by second-species rules; breaking the chain; unisons free; beginning on the upbeat with a perfect consonance; the cadence; a whole note in the penultimate bar where the cantus demands it |
| S&S | pp.78–87 | Rest in the first half of bar 1; the penultimate bar; the suspension as displacement; the three principles; all eight forms graded (pp.81–82), including the augmented fourth and diminished fifth (Ex.4-8); consonant syncopations and the 5-6 and 6-5 series (pp.83–84); no more than three statements of one form in a row; fifths and octaves in consecutive bars (p.84); unisons (p.85); breaking the species (pp.85–86); beginning and ending (p.87) |
| Cherubini | pp.17–18 (English translation) | Syncopation defined; the unaccented half always a concord; discords prepared and resolved down by degree; chains; no succession of seconds to unisons or ninths to octaves; the test of leaving out the syncopation; abstain from the fourth and ninth in two parts; syncopation deferred "for one, or two bars, at most"; the seventh (above) or second (below) at the cadence; a half rest at the start allowed |
| Not yet read | | Gauldin 16c Appendix 1 (species, p.287); Kennan and Gauldin 18c (tonal suspensions, Phase 7) |

---

## 1. Definitions

All earlier definitions carry over. Fourth species adds these.

### T4.BAR: bar contents
Each bar of the cantus holds one whole note. Each bar of the counterpoint holds two half notes. The second half is tied to the first half of the next bar, forming a **ligature** (Fux/Mann p.55 [S]; S&S p.78 [S]; Cherubini p.17 [S]). Also:
* the first half of the first bar is a half rest (Fux Figs.74–78 [S-ex]; S&S p.87 [S] "must always"). Jeppesen (p.133, rule 6 [S]) and Cherubini (p.18 [S]) present the rest as a permission;
* the last bar holds one whole note, struck: the second half of the penultimate bar is never tied over (S&S p.78 [S]);
* where the ligature is impossible or would spoil the line, the second half moves on to a new note: this **breaks** the syncopation, and second-species rules govern the struck notes (Fux/Mann p.60 [S]; Jeppesen p.133 [S]; S&S pp.85–86 [S]; Cherubini p.18 [S]).
* Jeppesen alone allows a whole note in the penultimate bar "where it is demanded by the cantus firmus" (p.134 [S]).

Fixture notation: bars separated by `|`. `r` is the opening half rest. `~` on the first half of a bar is the previous note tied over; a pitch written there is struck again. `_` is a note not yet entered.

### T4.STRUCK: the line
The counterpoint's melody is its sequence of **struck** notes: the tied first halves are continuations, not new notes. In a fully syncopated line every struck note falls on a second half, and the line "moves in whole notes in the same way as in the first species" (Jeppesen p.130 [S]); S&S shows the same thing as a first-species line displaced by half a bar (pp.78–79 [S]).

### T4.SUSPENSION
A **dissonant syncopation** or **suspension**: a tied first half that is dissonant with the new cantus note. Its **preparation** is the second half of the previous bar, which must be consonant. Its **resolution** is the second half of the same bar. A **consonant syncopation** is a tied first half that is consonant (Fux/Mann p.55 [S]; S&S p.81 [S]).

### T4.FORM: naming the suspension
A suspension is named by its dissonance and its resolution, counted from the cantus: with the counterpoint above, 7-6, 4-3, 9-8 and 2-1; with the counterpoint below, 2-3, 9-10, 4-5 and 7-8 (S&S pp.81–82 [S]). Compound intervals count as simple ones (11-10 is a 4-3), except that a 9 is kept apart from a 2 because it resolves to an octave or a tenth rather than a unison or third. A suspended diminished fifth with the counterpoint below resolves to a sixth (5-6, S&S Ex.4-8b [S-ex]). The form follows the actual registral order, so it stays right if the voices cross.

### T4.REDUCTION: leaving out the syncopation
Removing the ties gives a note-against-note framework: the second halves against the cantus (Fux/Mann p.56 [S]: the tied notes "are nothing but retardations of the notes following"; Cherubini p.18 [S]: leaving out the syncopation "affords complete proof"; S&S Ex.4-3 [S-ex]). Several rules below are stated in these terms. The same idea drives the planned exercises that link the species (roadmap item 4).

---

## 2. Rule record schema

Unchanged. Rule IDs new to fourth species start `CP4.`. Earlier rules applied to fourth species keep their IDs.

---

## 3. Rules

Severity columns name the three profiles: **S** = `strict-fux-2v` (the default), **L** = `fux-literal`, **R** = `renaissance-vocal` (draft). The values are in §5.

### 3.1 Rhythm and texture

**CP4.RHYTHM.LAST_BAR: the last bar is one whole note, struck.** Error. Fixture O4-07.

**CP4.RHYTHM.REST: a rest only in the first half of the first bar.** Error. Fixture O4-12.

**CP4.RHYTHM.OPEN_REST: begin after a half rest**
* Principle: T4.BAR. S&S: the rest stresses the importance of the second half note from the very beginning (p.87 [S]).
* Severity: `open_rest`: S = suggestion, L = suggestion, R = off. `salzer-schachter` = warning: "A rest always occupies the first half of the opening measure" (S&S p.78 [S]; p.87 "must always"). Fixture SS4-NO-REST.
* Fixtures: O4-03, O4-03-REN.

**CP4.RHYTHM.BAR: two half notes per bar.** Error, except a whole note in the penultimate bar where `penult_whole` allows it (R only). A tie into the first bar, or a tied whole note, is also an error. Fixtures O4-06, O4-06-REN.

**CP4.SYNC.BROKEN_RUN: too many bars without a ligature**
* Principle: "wherever possible" (Fux/Mann p.60 [S]); "to a minimum" (S&S p.86 [S]); "for one, or two bars, at most", and only after every way of syncopating has been tried (Cherubini p.18 [S]).
* Detection: more than `max_untied_run` (2) bars in a row whose first half is struck, between the second bar and the penultimate.
* Severity: warning in every profile.
* Fixtures: O4-04 (two bars: nothing), O4-05, O4-05-LIT.

**CP4.SYNC.SHARE: too few ligatures** [P]
* Detection: fewer than three quarters of the possible ligatures are written. Complete exercises only.
* Severity: S = suggestion, L = off, R = suggestion. Fixture O4-05.

### 3.2 Verticals

**CP4.VERT.WEAK_DISSONANCE: the second half is consonant**
* Principle: the second half of each bar must be consonant (Fux/Mann p.55 [S]; Jeppesen p.131 rule 1 [S]; S&S pp.80–81 [S]; Cherubini p.17 [S]). It is the preparation of the next suspension, or the resolution of this one.
* Exception: after a consonant syncopation, the second half may be a passing dissonance under second-species rules (Jeppesen p.133 rule 4 [S]; S&S p.86 [S] for broken species). It then cannot be tied over, so the next first half is struck.
* Detection: a dissonant second half that is not a resolution and is tied over (detail "tied over"), approached or left by skip, or a neighbour note. If the next note is not entered, the rule waits.
* Severity: error. Fixtures F4-05, F4-06 (passing: nothing), F4-07, F4-08, F4-25 (deferred).

**CP4.SUSP.UNPREPARED: a dissonant first half must be tied over.** A dissonance struck on the downbeat is the second-species error. Error. Fixture F4-02. While the second half before it is not entered the rule waits, since that note may still be tied over into it (F4-26).

**CP4.SUSP.RESOLUTION: the suspension resolves down by step to a consonance**
* Principle: Fux/Mann p.56 [S] ("always resolve descending, stepwise"); Jeppesen p.131 rule 1 [S]; S&S pp.80–81 [S]; Cherubini p.17 [S]. Fux postpones the question of upward resolution (pp.59–60 [S]) and advises resolving all dissonances down.
* Detection: the second half after a suspension moves up, skips, or is itself dissonant (S&S Ex.4-14: a fourth whose resolution is a diminished fifth must break the species instead).
* Severity: error. Fixtures F4-03, F4-04, F4-24 (deferred).

**CP4.SUSP.KIND: the less good suspension forms**
* Principle: all four sources accept 7-6 and 4-3 above, 2-3 and 9-10 below. They divide on the rest:

| Form | Fux/Mann | Jeppesen | S&S | Cherubini |
|---|---|---|---|---|
| 9-8 (above) | listed (pp.56–57) | disregard (p.132) | only when the line needs it (p.81) | avoid the ninth (p.18) |
| 2-1 (above) | listed; the masters use it (pp.56–57, 59) | disregard (p.132) | excluded, or for emergencies (p.81) | – |
| 4-5 (below) | listed (p.58) | disregard (p.132) | less than satisfactory; never in series (pp.81–82) | avoid the fourth (p.18) |
| 7-8 (below) | omitted: the masters never use it (pp.58–59) | disregard (p.132) | altogether excluded (p.82) | – |

* Severity: `susp_9_8`: S = suggestion, L = off, R = error. `susp_2_1`: warning, off, error. `susp_4_5`: suggestion, off, error. `susp_7_8`: error, error, error.
* Fixtures: F4-09, F4-09-LIT, F4-09-REN, F4-10, F4-11, F4-12, F4-12-LIT, F4-23 (9-10: nothing).

**CP4.SUSP.ALTERED: an augmented or diminished suspension**
* Principle: Jeppesen: avoid all augmented and diminished intervals in suspensions (p.132 n.12 [S]). S&S: no reason to exclude the augmented 4-3 or the diminished 5-6 "when it occurs in connection with a convincing melodic progression" (pp.81–82, Ex.4-8 [S]).
* Severity: `susp_altered`: S = off, L = off, R = warning.
* Fixtures: F4-13, F4-13-REN, O4-02, O4-02-REN.

**CP4.SUSP.CHAIN: more than three of one form in a row**
* Principle: S&S p.84 [S], for variety; it matches the first-species limit on parallel imperfect intervals.
* Severity: S = suggestion, L = off, R = off. Fixture F4-17.

**CP4.VERT.UNISON_STRUCK: no unison struck on an interior first half**
* Principle: unisons are free in fourth species, tied or on the second half (Jeppesen p.133 rule 5 [S]; S&S p.85 [S]), because the voices never move together. Where the syncopation is broken, the second-species rule returns (Jeppesen p.133 rule 5 [S]).
* Severity: error. Fixtures F4-18, F4-19 (tied: nothing).

**CP1.SPACING.WIDE, CP1.SPACING.TWELFTH**: unchanged, applied to every half.

### 3.3 Fifths and octaves

**CP4.PERFECT.SUSPENDED: the same perfect interval in consecutive bars, separated only by the dissonance**
* Principle: 8 9-8, 5 4-5, 1 2-1 and 8 7-8 are thinly disguised parallels: the dissonance cannot separate the two perfect intervals (S&S p.84 [S]); the retardation removed, two unisons or octaves would follow directly (Fux/Mann p.57, Fig.65 [S]); Cherubini forbids a succession of seconds to unisons or ninths to octaves (p.18 [S]).
* Detection: the second halves of bars i and i+1 form the same perfect class, and the first half of bar i+1 is a dissonant suspension.
* Severity: error in every profile, except fifths around a 4-5 suspension below the cantus, which Fux writes himself (Fig.76): parameter `suspended_fifths_4_5`, S = warning, L = off, R = error (open question Q57, the maintainer 2026-12-08). Fixtures F4-14, F4-15 (-LIT, -REN), X-FUX-FIG76.

**CP4.PERFECT.WEAK_RUN: the same perfect interval on many second halves in a row**
* Principle: separated by a consonance, perfect intervals in consecutive bars "may occur", but when one is reached by a leap no more than two in a row; only the stepwise 5-6 and 6-5 series may run to three (S&S p.84 [S]). Cherubini's test of leaving out the syncopation would reject even two (p.18 [S], Ex.73). Mann notes that the retardation "can mitigate the effect" of fifths (n.1 p.57 [S-ed]), and that the perfect consonances in Figs.75 and 77 are "to be considered more indulgently" (n.4 p.62 [S-ed]).
* Detection: a run of second halves on the same perfect class with consonant first halves between, longer than `weak_perfect_run` (3), or longer than 2 if any of its notes is reached by a leap.
* Severity: S = warning, L = off, R = warning.
* Fixtures: F4-16, F4-16-OK, F4-16-B, O4-13, O4-13-LIT.

**Moves into a struck first half.** Where the syncopation is broken, both voices move at the same moment, and the first-species motion rules apply to the move (CP1.PERFECT.SIMILAR and the others): hidden fifths and octaves arise "only when the syncopations are temporarily abandoned" (S&S pp.84–85 [S]). Fixture F4-20.

### 3.4 Opening, cadence and close

**CP4.OPEN.INTERVAL: the first note is a perfect consonance**
* Principle: octave or fifth above, unison or octave below (S&S p.87 [S]); Jeppesen p.133 rule 6 [S]: a perfect consonance on the upbeat.
* Severity: error. Fixture O4-11.

**The cadence: CP1.CLOSE.INTERVAL, CP1.CAD.PENULT_INTERVAL, CP1.CAD.APPROACH, CP1.CAD.LEADING_TONE**, judged on the second half of the penultimate bar, as in second species. Fixture O4-09.

**CP4.CAD.SUSPENSION: the penultimate bar holds the cadential suspension**
* Principle: with the cantus below, a 7-6; with the cantus above, a 2-3 (Fux/Mann p.60 [S] "should"; Jeppesen p.133 rule 7 [S] "best", "the rule"; Cherubini p.18 [S] "invariably"). S&S also accepts the 9-10 below and calls the suspension into the leading tone "the most effective ending" (p.87 [S]).
* Severity: `cad_suspension`: S = warning, L = warning, R = suggestion. Not judged when the penultimate bar holds a whole note (R).
* Fixtures: O4-14, and every full exercise.
* Note: S&S observes that a cantus ending 4-2-1 cannot take a suspension into the leading tone below (p.87 [S]). With CF1 the cadential suspension is the only way to keep the syncopation in the last bars.

### 3.5 The counterpoint as a melody

The first-species melodic rules apply to the struck notes (T4.STRUCK): forbidden intervals, leap recovery, two leaps in one direction, three skips, the stepwise share, outlines, ambitus and the climax. Jeppesen says the rules about larger and smaller intervals "may be interpreted much more freely" here (p.130 [S]); S&S notes that downward resolution makes fourth-species lines mostly descending steps varied by upward leaps (p.85 [S]).

* `mel_leap_severity`: S = warning, L = suggestion, R = suggestion (Jeppesen).
* **The cadential descent.** A stepwise run that ends on the raised leading tone of the penultimate bar is the descent of a 7-6 chain into the cadence (Fux Figs.74–78 [S-ex]). Its outline (for example F5–C♯5) is a diminished fourth only because of the cadential sharp, so MEL.OUTLINE.TRITONE does not judge it [I]. Fixture O4-01.

**CP4.MEL.REPEAT: a note struck again where a tie belongs**
* Principle: a struck repetition makes a suspension by repetition, which S&S excludes from fourth species: there suspensions arise only through syncopation (p.78 [S], Ex.4-2d); Fux's figures always tie [S-ex].
* Detection: a first half struck on the pitch of the second half before it, or a second half on the pitch of its own first half.
* Severity: S = error, R = error; in L the first-species repetition rules apply instead.
* Fixtures: F4-21, F4-21-LIT, F4-22.

**CP4.SYNC.CONSONANT_SHARE: consonant syncopations should not predominate**
* Principle: S&S p.83 [S]; Jeppesen p.132 rule 3 [S] ("as many suspension dissonances as possible"); Fux p.60 [S].
* Detection: more consonant syncopations than dissonant suspensions. Complete exercises only.
* Severity: S = suggestion, L = off, R = suggestion. Fixtures O4-06, O4-12, O4-13, O4-14.

### 3.6 Whole-line rules
CP1.CLIMAX.COINCIDENT and CP1.CROSSING.EXTENDED apply unchanged. CP1.MOTION.SIMILAR_SHARE does not apply: in a syncopated line the voices move obliquely.

### 3.7 Mode
As in second species, with the cadential sharp accepted on the second half of the penultimate bar.

---

## 4. Rules considered and not adopted

* **Cherubini's avoidance of the fourth and ninth** in two parts (p.18 [S]): it would mark the 4-3 (above) and the 9-10 (below) as second-best. Fux, Jeppesen and S&S all accept both. Not adopted; it could be a Cherubini option.
* **The 5-6 and 6-5 series** (S&S pp.83–84 [S]): S&S treats the 6-5 more cautiously because the fifth falls on the stressed second half. Covered by CP4.PERFECT.WEAK_RUN; no separate rule.
* **Accented perfects in broken stretches.** Second-species rules govern a broken stretch, including CP2.PERFECT.ACCENTED. Breaks are short (at most two bars), so this checker leaves the rule out [I]; the TypeScript engine can add it if a fixture shows the need.
* **Upward resolution and the anticipation** (Fux/Mann pp.59–60 [S]; S&S pp.80–81 [S]): later styles; not part of species.
* **The ornamental resolution** (an eighth or quarter before the resolution): fifth species (Fux/Mann p.62, Fig.79ff. [S]; Jeppesen p.142 n.19 [S]).

## 5. Profile parameters

All earlier parameters still apply. CP2 and CP3 rules do not apply to fourth species.

| Parameter | S `strict-fux-2v` | L `fux-literal` | R `renaissance-vocal` | Basis |
|---|---|---|---|---|
| `open_rest` | suggestion | suggestion | off | Fux Figs.74–78; S&S p.87; Jeppesen p.133; Cherubini p.18 |
| `penult_whole` | no | no | yes | Jeppesen p.134 |
| `max_untied_run` / `broken_run` | 2 / warning | 2 / warning | 2 / warning | Cherubini p.18 |
| `suspended_fifths_4_5` | warning | off | error | Fux Fig.76 (Q57) |
| `minor_sixth_down` (also third and fifth species) | warning | off | error | Fux Figs.57, 75 (Q56) |
| `major_sixth_up` (every species) | error | error | error | Fux/Mann p.37; off in `salzer-schachter` (rule-profile-comparison.md §10) |
| `sync_share` | suggestion (below 3/4) | off | suggestion | [P] |
| `susp_9_8` | suggestion | off | error | S&S p.81; Fux pp.56–57; Jeppesen p.132 |
| `susp_2_1` | warning | off | error | S&S p.81; Fux pp.56–57, 59; Jeppesen p.132 |
| `susp_4_5` | suggestion | off | error | S&S pp.81–82; Fux p.58; Jeppesen p.132 |
| `susp_7_8` | error | error | error | all; warning in `prout` (the inverted ninth is "possible", Prout §277) |
| `lt_suspension_up` (also fifth species) | false | false | false | Fux pp.56, 59–60; S&S pp.80–81 (every suspension falls); true in `prout`: the suspended leading tone rises a step to the tonic (Prout §§255, 298) |
| `susp_altered` | off | off | warning | S&S p.81; Jeppesen p.132 n.12 |
| `susp_chain` | suggestion (more than 3) | off | off | S&S p.84 |
| `weak_perfect_run` | 3 (2 after a leap), warning | off | 3 (2 after a leap), warning | S&S p.84 |
| `consonant_share` | suggestion | off | suggestion | S&S p.83; Jeppesen p.132 |
| `cad_suspension` | warning | warning | suggestion | Fux p.60; Jeppesen p.133; Cherubini p.18; S&S p.87 |
| `repeat` | error | inherit | error | S&S p.78 |
| `mel_leap_severity` | warning | suggestion | suggestion | Jeppesen p.130 |

The defaults the maintainer's view would most change are open questions Q38 (the less good suspension forms), Q40 (perfect intervals on the second halves) and Q42 (augmented and diminished suspensions).

## 6. Fixtures

`fixtures/fourth-species.json` (v0.3.0), 67 fixtures. Verify with `python3 -I tools/s4_reference.py fixtures/fourth-species.json` (also part of `npm run oracle`).

* **Original full exercises** on CF1 (D4 F4 E4 G4 F4 A4 G4 F4 E4 D4): above (O4-01) and below (O4-02), each clean in the strict profile and run under the other profiles; no opening rest (O4-03); broken syncopation for two and three bars (O4-04, O4-05); a whole note in the penultimate bar (O4-06); a tied final (O4-07); incomplete input (O4-08); an unraised leading tone (O4-09); the opening interval (O4-11); a misplaced rest (O4-12); fifths on the second halves (O4-13); a cadence without a suspension, on a short original cantus (O4-14).
* **Original fragments**, at least one for every CP4 rule, with positive and negative cases and the profile options.
* **Fux's Figs.73–78** (X-FUX-FIG73 to -FIG78, each under strict-fux-2v and fux-literal), source exemplars, also shown in the app as model solutions (`src/library/models.ts`). Transcribed 2026-12-08 from Gotham's CC0 encoding of the Gradus figures (fourscoreandmore.org/species, Part I) and checked against the Mann page images; Fig.73 also against Mann's printed intervals. Fig.75 breaks a ligature with a descending minor sixth (bar 4, Q56), and Fig.76's 4-5 suspensions below put a fifth on each side of the suspended fourth (bars 3–4 and 6–7), which CP4.PERFECT.SUSPENDED now marks as a warning in the strict profile, accepts in fux-literal and keeps as an error in renaissance-vocal (parameter `suspended_fifths_4_5`, Q57); the descending minor sixth follows Q56. No figure raises an error in fux-literal. Figs.75 and 77 raise no CP4.PERFECT.WEAK_RUN finding, so Mann's note on their perfect consonances (Q40) needs no change.

Each fixture lists all expected findings by rule, severity and bar; "no other findings" is part of the expectation.

## 7. Tonal suspensions (Phase 7 note)

Kennan and Gauldin 18c treat suspensions against an implied harmony, including upward resolutions and ornamental forms. They belong to the tonal line in Phase 7.
