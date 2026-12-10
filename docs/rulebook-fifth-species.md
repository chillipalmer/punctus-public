# Counterpoint rulebook: two-voice fifth species (florid counterpoint)

Status: draft 1 (2026-12-08), first part of stage 6 of the roadmap (research). Executable twin: `tools/s5_reference.py`. Shared contract: `fixtures/fifth-species.json`. The first- to fourth-species chapters still apply wherever this chapter does not say otherwise. Their fixtures pass unchanged, because none of their reference checkers was touched (the fifth-species checker imports them). In the app (stage 6, second part): the engine `src/counterpoint/fifth/` is a port of the checker, tested against every fixture and 1,500 random lines; the editor writes every value of §1, and Unit 8 teaches the chapter.
Citation and claim-type tags (S, S-ed, S-ex, E, I, P, U): see `source-review.md` §1. "Fux/Mann" pages are Mann's 1965 translation; figure numbers are Mann's. "S&S" is Salzer and Schachter, *Counterpoint in Composition*.

As before, the Python checker is a research instrument that proves the fixtures. It is not the product engine. The TypeScript engine (`src/counterpoint/fifth/`, next) must reproduce every fixture result exactly, and a random differential test will compare the two on many more inputs.

Sources read for this chapter:

| Source | Pages | What it gives |
|---|---|---|
| Fux/Mann | pp.64–67, Figs.82–89 | Florid counterpoint: "as a garden is full of flowers", "a recapitulation and combination of all the preceding" species, with nothing new except the care for a singable line (p.64); oblique motion or syncopations into the downbeats recommended (p.66); the advice on two quarters at the start of a bar (p.67, Fig.89). The figures show the mixed values, eighths, dotted halves and decorated suspensions |
| Jeppesen | pp.135–151; pp.92–95 (eighths, the anticipation) | Rhythm rules 1–5 (pp.136–141): variety, quarter movement, at most about six quarters in a row, two isolated quarters, eighths, syncopation and ties (2:1 or equal values only, the smallest tied value a half); dissonance (pp.142–149): a weak half after a tie or whole note by second-species rules, but not after a quarter; the third quarter; the upper auxiliary before a half or whole note; the cambiata whose third note is a half; ornamental resolutions; the resolution on the second quarter "wrong" (p.143) and "positively not in the style of Palestrina" (p.148); the anticipation (pp.148–149) |
| S&S | pp.101–113 | Each value follows the rules of its own species (p.101); no whole note before the last bar; a mixture of values; the half on the second quarter "must not occur" and two quarters before an untied half "must not be employed" (pp.102–103, Exx.5-3, 5-4, 5-5); eighths: one pair per bar, second or fourth quarter, by step (p.103); no rhythmic motives (Ex.5-7); about two bars of one value at most (pp.102–104); decorated resolutions (p.104, Ex.5-9), resolution on the second quarter not recommended, shortened resolutions and consonant syncopations (Exx.5-10, 5-11); accented and afterbeat fifths and octaves, unisons (p.106, Exx.5-13–5-15); guides to rhythm and contour (pp.106–107); beginning and ending (p.107, Ex.5-20) |
| Cherubini | p.19 (English translation), Rules XXX–XXXIII, Exx.76–80 | Quavers conjunct, at most two per bar, on the weak part of a beat (four when split between the two halves); elegance, contrary and oblique motion and syncopation; the dotted minim and diminished syncopations; the first and penultimate bars as in fourth species |
| Not yet read | | Gauldin 16c Appendix 1 (species, p.287); Kennan and Gauldin 18c (Phase 7) |

---

## 1. Definitions

All earlier definitions carry over. Fifth species adds these.

### T5.VALUES: note values and positions
Each bar of the cantus holds one whole note. The counterpoint mixes the values of the earlier species: halves (second species), quarters (third), tied halves (fourth), plus eighths and the dotted half (Fux/Mann p.64 [S], Figs.82–89 [S-ex]; S&S p.101 [S]; Jeppesen p.136 [S]; Cherubini p.19 Rule XXXII [S]). Each value follows the rules of the species it comes from (S&S p.101, p.105 [S]; Jeppesen p.142 [S]). Positions are counted in eighths, 0 to 7:
* a whole note only in the last bar (S&S p.101 [S]);
* a dotted half at the start of a bar; a half on the first or third quarter (0 or 4); a quarter on any quarter;
* eighths in a pair on the second or fourth quarter (2–3 or 6–7) (S&S p.103 [S]; Cherubini p.19 Rule XXX [S]; Jeppesen p.141 rule 4 and pp.93–94 [S]).

### T5.TIE: what can be tied
A half on the third quarter tied over the bar line into a half or a quarter (S&S p.103 [S]: "a half note can be tied to a quarter as well as to another half"; Jeppesen p.141 rule 5 [S]: the smallest value tied over is a half, values are tied only 2:1 or equal, and a shorter note is never tied to a longer one except to the last note).

### T5.SUSPENSION and its decoration
A tied downbeat that is dissonant is a **suspension**, as in fourth species: prepared by a consonant half, resolved down by step to a consonance on the third quarter. The suspension may be shortened to a quarter, and a consonant quarter or a pair of eighths placed between it and its resolution: the **decorated** or **ornamental** resolution (S&S p.104, Ex.5-9 [S]; Jeppesen p.148 [S]; Fux/Mann Figs.82–89 [S-ex]). S&S lists: eighths passing to the lower neighbour of the resolution, eighths from the upper neighbour of the suspension, the lower neighbour of the resolution, the upper neighbour of the suspension, the anticipation of the resolution, and a downward leap to a consonance. All quarter decorations are consonant; an upward leap is less smooth (p.104 [S]). The resolution itself may be shortened to a quarter, and a consonant syncopation may be shortened freely (Exx.5-10, 5-11 [S]).

### T5.ANTICIPATION
An unaccented quarter, approached by step from above, struck again as the next note (Jeppesen p.94 and pp.148–149 [S]: "it is immaterial whether it dissonates or not"; S&S p.104 [S] as a decoration).

Fixture notation: bars separated by `|`; each token `x/d`, where x is a pitch, `r` (a rest), `~` (the previous note tied over) or `_` (a note not yet entered), and d is `1`, `2`, `2.`, `4` or `8`. Example: `r/2 A4/2 | ~/4 B4/8 C5/8 D5/2 | … | D5/1`.

---

## 2. Rule record schema

Unchanged. Rule IDs new to fifth species start `CP5.`. Earlier rules applied to fifth species keep their IDs (CP1, CP3.CAMBIATA.UP, CP3.PERFECT.NEAR, CP4.SUSP.KIND, CP4.SUSP.ALTERED, CP4.PERFECT.SUSPENDED).

---

## 3. Rules

Severity columns name the three profiles: **S** = `strict-fux-2v` (the default), **L** = `fux-literal`, **R** = `renaissance-vocal` (draft). The values are in §5.

### 3.1 Rhythm and texture

**CP5.RHYTHM.VALUE: whole, half, dotted half, quarter and eighth only.** Error. Fixture F5-VALUE.

**CP5.RHYTHM.BAR: each bar holds a whole note's worth.** Error. Fixture F5-BAR.

**CP5.RHYTHM.PLACE: each value in its place** (T5.VALUES). A half on the second quarter "must not occur" (S&S pp.102–103, Ex.5-3 [S]); eighths only as a pair on the second or fourth quarter. Error. Fixtures F5-PLACE-HALF, F5-PLACE-EIGHTH, F5-VALUE.

**CP5.RHYTHM.LAST_BAR: the last bar is one whole note, struck.** Error. Fixture O5-06.

**CP5.RHYTHM.REST: a half or quarter rest only at the start.** Error. Fixture F5-REST.

**CP5.RHYTHM.OPEN_REST: begin after a rest**
* Principle: Fux's figures begin after a rest [S-ex]; S&S "preferable", a half rest, or a quarter rest before three quarters (p.107 [S]); Cherubini: the first bar as in fourth species (p.19 Rule XXXIII [S]). Jeppesen gives no such rule.
* Severity: `open_rest`: S = suggestion, L = suggestion, R = off. Fixtures O5-03, O5-03-REN.

**CP5.RHYTHM.WHOLE: no whole note before the last bar**
* Principle: "Only the whole note of the first species is excluded": it would arrest the motion (S&S p.101 [S]). Jeppesen gives no such rule and uses whole notes in his rhythm examples (p.137 [S-ex]).
* Severity: `whole`: S = warning, L = warning, R = off. Fixtures F5-WHOLE, F5-WHOLE-REN.

**CP5.RHYTHM.SHORT_LONG: two quarters, then a half that is not tied over**
* Principle: the half after two quarters "blocks the flow"; the rhythm "must not be employed" unless the half is tied over (S&S p.103, Exx.5-4, 5-5 [S]). Jeppesen: two quarters should preferably not stand isolated in place of an accented half, unless the next half is tied over or the first quarter is tied from before (p.140 rule 3d [S]). Fux: "not as a rule but by way of advice" (p.67, Fig.89 [S]).
* Detection: a struck quarter on the downbeat, a quarter or eighths on the second quarter, then a half on the third quarter whose next note is not tied. The penultimate bar is exempt: the leading tone's pull into the final prevents any feeling of arrest (S&S p.110, about Ex.5-20 [S]).
* Severity: `short_long`: S = error, L = suggestion, R = warning. Fixtures F5-SHORT-LONG (and -LIT, -REN), F5-SHORT-LONG-TIED.

**CP5.RHYTHM.UNIFORM: one value for too long**
* Principle: a mixture of values should predominate; a single undifferentiated value for two bars is the limit; eighths do not count as a change of value (S&S pp.102–104 [S]). Jeppesen asks for variety and a limit to successive quarters (p.136 rule 1, p.140 rule 3c [S]).
* Detection: more than `uniform_max` (20 eighths, two and a half bars [P]) of one value in a row, eighths counted as quarters, ties included, the final bar excluded.
* Severity: `uniform`: S = warning, L = off, R = suggestion. Fixtures O5-04, O5-04-REN, O5-04-LIT.

**CP5.RHYTHM.REPEAT: the same mixed rhythm in two bars in a row**
* Principle: rhythmic patterns "must not become motivic"; immediate repetition is to be avoided (S&S p.103, Ex.5-7 [S]).
* Detection: two adjacent bars with the same rhythm (including ties), made of more than one value.
* Severity: `rhythm_repeat`: S = suggestion, L = off, R = suggestion. Fixture F5-RHYTHM-REPEAT.

**CP5.TIE.VALUE: only a half on the third quarter is tied, into a half or a quarter** (T5.TIE). Error. Fixtures F5-TIE-QUARTER, F5-TIE-WHOLE, F5-TIE-INSIDE.

### 3.2 Eighths

**CP5.EIGHTH.COUNT: one pair per bar**
* Principle: S&S p.103 [S]. Cherubini allows two pairs when they are split between the two weak halves (p.19 Rule XXX [S]).
* Severity: `eighth_count`: S = error, L = warning, R = warning. Fixtures F5-EIGHTH-COUNT, F5-EIGHTH-COUNT-LIT.

**CP5.EIGHTH.MOTION: eighths move by step**
* Principle: "a leap from an eighth should never occur"; "very occasionally" a small leap into the first eighth (S&S p.103 [S]); stepwise (Cherubini p.19 Rule XXX [S]; Jeppesen pp.93–94 [S]). Jeppesen adds that the second eighth lies above the first only when the line goes on upward (p.94 [S]).
* Severity: a leap from an eighth: error. A leap into the first eighth: `eighth_leap_in`: S = suggestion, L = suggestion, R = warning. The second eighth above the first, then turning down: `eighth_upper_neighbour`: S = off, L = off, R = warning.
* Fixtures F5-EIGHTH-LEAP-FROM, F5-EIGHTH-LEAP-IN (-REN), F5-EIGHTH-UPPER (-REN).

### 3.3 Dissonance

The general rule: each value follows the dissonance treatment of its own species (S&S p.105 [S]; Jeppesen p.142 [S]).

**CP5.VERT.DOWNBEAT_DISSONANCE: no dissonance struck on the downbeat.** A dissonant downbeat must be a suspension. Error. Fixture F5-UNPREPARED. While the note before it is not entered the rule waits, since that note may still be tied over into it (F5-PENDING-PREPARATION).

**CP5.SUSP.RESOLUTION: the suspension resolves down by step to a consonance on the third quarter.** As in fourth species. Error. Fixture F5-RESOLUTION-UP.

**CP5.SUSP.DECORATION: the decoration of a resolution**
* Principle: T5.SUSPENSION. A dissonant quarter between suspension and resolution "beclouds the resolution" (S&S p.104 [S]); eighths may be dissonant (Jeppesen p.148 [S]).
* Severity: a dissonant decorating quarter: error. An upward leap from the suspension: `decoration_leap_up`: S = suggestion, L = off, R = suggestion.
* Fixtures F5-DECORATION-LEAP (nothing), F5-DECORATION-UP, F5-DECORATION-DISSONANT, O5-01, O5-02.

**CP5.SUSP.EARLY_RESOLUTION: the suspension resolved on the second quarter**
* Principle: Fux uses it, as Jeppesen notes (p.148 [S]); S&S: "valid in itself" but it shifts the pulse to the quarter, "we do not recommend its use" (p.104 [S]); Jeppesen: "wrong" (p.143 [S]) and "positively not in the style of Palestrina", taken by Fux from the music of his own day (p.148 [S]).
* Detection: the suspension shortened to a quarter, the second quarter a step lower and consonant, and the third quarter not the resolution. The note on the third quarter is then judged as any other.
* An early resolution may also be the first of two eighths on the second quarter, as in Fux's Fig.85 (lower voice, bar 2; Q58).
* Severity: `early_resolution`: S = suggestion, L = off, R = error. Fixtures F5-EARLY (-LIT, -REN), F5-EARLY-THEN-DISSONANCE.

**CP4.SUSP.KIND, CP4.SUSP.ALTERED**: as in fourth species, with the same profile values. Fixtures F5-KIND-9-8, F5-KIND-9-8-REN.

**CP5.VERT.WEAK_DISSONANCE: dissonances off the downbeat**
* A weak half: a passing note by second-species rules, after a tie or a half (Jeppesen p.142 [S]). Not after a quarter (Jeppesen p.142 [S]): `half_after_quarter`: S = error, L = off, R = error.
* A weak quarter (second or fourth): third-species rules (passing note, lower neighbour, cambiata), plus the upper neighbour before a half or whole note (Jeppesen p.144 [S]) and the anticipation (T5.ANTICIPATION). `dissonant_neighbour`: S and R = lower, or upper before a half or whole note; L = lower (Fux writes one in Fig.86, lower voice, bar 7; Q59, the maintainer 2026-12-08; his third species shows none, so third species keeps none there). `both` (added 2026-12-08, ruleVersion 5.3.0, used by `salzer-schachter`): either neighbour, since S&S govern quarters by third-species rules (p.105 [S]) and allow both there (pp.58–59 [S]). Fixture SS5-UPPER-NEIGHBOUR.
* An eighth: free, because it moves on by step (CP5.EIGHTH.MOTION); a dissonant first eighth reached by a leap is an error [I].
* A dissonant note tied over (it would be an unprepared suspension): error.
* If the next note is not entered, the rule waits.
* Fixtures F5-HALF-AFTER-QUARTER (-LIT), F5-HALF-NEIGHBOUR, F5-LOWER-NEIGHBOUR (-LIT), F5-UPPER-NEIGHBOUR-LONG, F5-UPPER-NEIGHBOUR-SHORT, F5-ANTICIPATION, F5-ANTICIPATION-BAD, F5-SKIP, F5-PREPARATION-DISSONANT, F5-PENDING-WEAK.

**CP5.VERT.THIRD_QUARTER: a dissonant quarter on the third quarter**
* Principle: Fux's licence of third species (pp.50–51 [S]): a passing note between consonances. Jeppesen: never, except after an accented half in stepwise descent (the first or second of the two quarters may then dissonate); rising, only the second may (pp.143–144 [S]).
* Severity: error; `third_quarter`: S and L = "passing", R = "after_half_descending". "passing_or_neighbour" (used by `salzer-schachter`) also accepts a neighbour note allowed by `dissonant_neighbour`, between consonances (S&S pp.59, 105 [S]). Fixture SS5-THIRD-QUARTER-NEIGHBOUR.
* Fixtures F5-THIRD-UP (-REN), F5-THIRD-DOWN-REN, F5-THIRD-AFTER-QUARTERS (-REN).

**CP3.CAMBIATA.UP**: as in third species. In fifth species the dissonant (second) note of the cambiata is always a quarter; its third note may be a quarter or a half, and after a half the line moves on freely (Jeppesen pp.144–145 [S]). The checker still asks for the step up from the third note to the fourth, as in third species [I]. Fixtures F5-CAMBIATA, F5-CAMBIATA-UP.

**CP5.VERT.UNISON: unisons**
* Principle: on the downbeat only through a suspension; elsewhere when tied over or followed by stepwise motion (S&S p.106 [S]).
* Severity: struck on an interior downbeat: error. Left by skip: `unison_exit`: S = warning, L = off, R = warning.
* Fixtures F5-UNISON-STRUCK, F5-UNISON-SKIP.

### 3.4 Fifths and octaves

**Moves into a struck downbeat**: the first-species motion rules (CP1.PERFECT.SIMILAR and the others) from the last note of the bar. Fixture F5-PARALLEL.

**CP4.PERFECT.SUSPENDED**: the same perfect interval on the preparation and on the resolution of a suspension, as in fourth species. Fixture F5-SUSPENDED-OCTAVES.

**CP5.PERFECT.ACCENTED: perfects on two downbeats with only a half between**
* Principle: separated by three quarters they are valid, as in third species; with only a half between, "octaves should not occur, fifths must not be emphasized"; half, quarter, quarter is a borderline case, normally allowed (S&S p.106, Ex.5-13 [S]).
* Detection [I]: the same perfect class on the downbeats of bars i and i+1, bar i holding two halves, reached by similar or parallel motion between the downbeats (the second-species condition). Octaves and unisons always; fifths only when the second is reached by a leap (our reading of "emphasized").
* Severity: `accented_octaves`: S = warning, L = off, R = warning. `accented_fifths`: S = warning, L = off, R = suggestion.
* Fixtures F5-ACCENTED-OCTAVES (-LIT), F5-ACCENTED-FIFTHS (-REN).

**CP5.PERFECT.AFTERBEAT: afterbeat perfects around a shortened consonant syncopation**
* Principle: with a consonant syncopation shortened to a quarter, the third quarter of one bar and the second quarter of the next are separated by a single quarter. Good when the second is reached by step (5 6-5); after a leap "these progressions should be avoided" (S&S p.106, Exx.5-14, 5-15 [S]).
* Severity: `afterbeat_perfects`: S = warning, L = off, R = warning. Fixtures F5-AFTERBEAT, F5-AFTERBEAT-STEP, F5-AFTERBEAT-LIT.

**CP3.PERFECT.NEAR**: as in third species, for quarters on the second and third quarter before a perfect downbeat. Fixtures F5-NEAR, F5-NEAR-REN.

### 3.5 Opening, cadence and close

**CP5.OPEN.INTERVAL: the first note is a perfect consonance** (as in fourth species; Cherubini p.19 Rule XXXIII [S]). An imperfect consonance after a rest is allowed in R, as in third species (Jeppesen p.125 [S]).

**The cadence: CP1.CLOSE.INTERVAL, CP1.CAD.PENULT_INTERVAL, CP1.CAD.APPROACH, CP1.CAD.LEADING_TONE**, judged on the last note of the penultimate bar, or on the note before it when that last note anticipates the final (T5.ANTICIPATION).

**CP5.CAD.SUSPENSION: the penultimate bar holds the cadential suspension**
* Principle: "by far the best ending" is a suspension into the leading tone, now with a decorated resolution (S&S p.107, Ex.5-20 [S]); Fux's figures [S-ex]; Cherubini: the penultimate bar as in fourth species (p.19 Rule XXXIII [S]).
* Severity: `cad_suspension`: S = warning, L = warning, R = suggestion. Fixtures O5-05, O5-05-REN.

### 3.6 The counterpoint as a melody

The first-species melodic rules apply to the struck notes, with the cadential-descent exemption of fourth species. `mel_leap_severity`: S = warning, L = suggestion, R = suggestion. `ambitus_warn_semis`: an eleventh, as in second species.

**CP5.MEL.REPEAT: a note struck again**
* Principle: each value follows the rules of its species, and every earlier species except first forbids the struck repetition (S&S p.101 [S]; Jeppesen p.94 [S]). The anticipation is the one exception (T5.ANTICIPATION).
* Detection: a quarter on a weak beat struck again by the next note waits while the note before it is not entered, since it may still be an anticipation (F5-PENDING-ANTICIPATION).
* Severity: S = error, R = error; in L the first-species repetition rules apply instead. Fixtures F5-REPEAT, F5-REPEAT-LIT, F5-ANTICIPATION, F5-ANTICIPATION-BAD.

**CP5.MEL.LEAP_FROM_QUARTER: a large leap out of a short note**
* Principle: "as a rule, the tone preceding a large melodic leap should be a half rather than a quarter", "a guide rather than an ironclad rule" (S&S p.107 [S]).
* Detection: a leap of a fifth or more from a quarter or an eighth.
* Severity: `leap_from_quarter`: S = suggestion, L = off, R = suggestion. Fixtures F5-LEAP-FROM-QUARTER (-LIT).

### 3.7 Whole-line rules and mode
CP1.CLIMAX.COINCIDENT, CP1.CROSSING.EXTENDED and the mode rules apply as in third species, with the cadential sharp accepted anywhere in the penultimate bar when its cadential note is the raised leading tone.

---

## 4. Rules considered and not adopted

* **Jeppesen's quarter-movement rules 3a and 3b** (p.139 [S]): where a run of quarters should begin and end. They are style advice with many exceptions; not adopted. Could become suggestions after the musical-quality analysis is designed.
* **Jeppesen's limit on successive quarters** (p.140 rule 3c [S], about six in his Palestrina example): covered by CP5.RHYTHM.UNIFORM.
* **The guides to contour** (S&S pp.106–107 [S]: small values for scalewise motion, quarters and eighths to decorate a stationary tone, varied decorations in a series of suspensions): matters of quality, for the separate musical-quality analysis, not rules.
* **Two pairs of eighths split between the halves** (Cherubini p.19 Rule XXX [S]): a warning, not an error, in L and R (CP5.EIGHTH.COUNT).
* **A quarter tied from a weak half as a dissonance** (Jeppesen p.143 [S], "should rarely be used"): only the decorated resolution uses it, and that is CP5.SUSP.DECORATION and CP5.SUSP.EARLY_RESOLUTION.
* **The third-species melodic rules for quarters** (CP3.MEL.*): not applied to fifth species [I]. Fux's figures are now fixtures, so the effect of applying them can be measured on his own music (Q53).

## 5. Profile parameters

All earlier parameters still apply. CP2 rules and the CP3 rules not named above do not apply to fifth species.

| Parameter | S `strict-fux-2v` | L `fux-literal` | R `renaissance-vocal` | Basis |
|---|---|---|---|---|
| `open_rest` | suggestion | suggestion | off | S&S p.107; Fux figures |
| `whole` | warning | warning | off | S&S p.101 (error in `salzer-schachter`, and in `prout` after Prout §292) |
| `short_long` | error | suggestion | warning | S&S p.103; Fux p.67; Jeppesen p.140 |
| `uniform_max` / `uniform` | 20 eighths / warning | off | 20 / suggestion | S&S pp.102–104 [P] |
| `rhythm_repeat` | suggestion | off | suggestion | S&S p.103 |
| `eighth_count` | error | warning | warning | S&S p.103; Cherubini p.19 |
| `four_eighths` | false | false | false | S&S pp.102–103 (pairs only); true in `prout`: four eighths on the second half of a bar, counted as one group (Prout §§304–305) |
| `cadence_bass_dominant` | false | false | false | true in `prout`: the counterpoint below leaps from the dominant to the final (Prout §309); CP1.CAD.APPROACH, CP1.CAD.PENULT_INTERVAL and CP1.PERFECT.LEAP_INTO_OCTAVE let it pass |
| `eighth_leap_in` | suggestion | suggestion | warning | S&S p.103; Jeppesen pp.93–94 |
| `eighth_upper_neighbour` | off | off | warning | Jeppesen p.94 |
| `decoration_leap_up` | suggestion | off | suggestion | S&S p.104 |
| `early_resolution` | suggestion | off | error | S&S p.104; Jeppesen pp.143, 148 |
| `suspended_fifths_4_5`, `minor_sixth_down` | as fourth species | as fourth species | as fourth species | Fux Figs.57, 75, 76 (Q56, Q57) |
| `susp_9_8`, `susp_2_1`, `susp_4_5`, `susp_7_8`, `susp_altered` | as fourth species | as fourth species | as fourth species | rulebook-fourth-species.md §5 |
| `half_after_quarter` | error | off | error | Jeppesen p.142 |
| `dissonant_neighbour` | lower, or upper before a long note | lower (Q59) | lower, or upper before a long note | Jeppesen p.144; Fux |
| `third_quarter` | passing | passing | after_half_descending | Fux pp.50–51; Jeppesen pp.143–144 |
| `third_quarter_neighbour` | no | no | **yes** | Zarlino (Gauldin 16c p.284): also a dissonant neighbour after an accented half (rule-profile-comparison.md §10) |
| `cambiata_up` | error | error | error | Jeppesen p.146 |
| `unison_exit` | warning | off | warning | S&S p.106 |
| `accented_octaves` | warning | off | warning | S&S p.106 |
| `accented_fifths` | warning | off | suggestion | S&S p.106 |
| `afterbeat_perfects` | warning | off | warning | S&S p.106 |
| `near_perfects` | error | off | warning | as third species |
| `leap_from_quarter` | suggestion | off | suggestion | S&S p.107 |
| `cad_suspension` | warning | warning | suggestion | S&S p.107; Cherubini p.19 |
| `open_imperfect_after_rest` | no | no | yes | Jeppesen p.125 |
| `repeat` | error | inherit | error | S&S p.101; Jeppesen p.94 |
| `mel_leap_severity` | warning | suggestion | suggestion | as fourth species |

`salzer-schachter` sets `dissonant_neighbour` = both, `third_quarter` = passing_or_neighbour and `cambiata_up` = off, plus the first-species settings of `rule-profile-comparison.md` §9.

The defaults the maintainer's view would most change are open questions Q47 (two quarters before an untied half), Q49 (the resolution on the second quarter) and Q51 (accented perfects with a half between).

## 6. Fixtures

`fixtures/fifth-species.json` (v0.3.0), 109 fixtures. Verify with `python3 -I tools/s5_reference.py fixtures/fifth-species.json` (also part of `npm run oracle`).

* **Original full exercises** on CF1 (D4 F4 E4 G4 F4 A4 G4 F4 E4 D4): above (O5-01) and below (O5-02), each clean in all three profiles. Variants: no opening rest (O5-03), too many halves in a row (O5-04), a cadence without a suspension (O5-05), a final of two halves (O5-06), incomplete input (O5-07).
* **Original fragments**, at least one for every CP5 rule, with positive and negative cases and the profile options.
* **Fux's Figs.82–88** (X-FUX-FIG82, -FIG83, and -FIG84A/B to -FIG88A/B for the counterpoints above and below in Figs.84–88, each under strict-fux-2v and fux-literal), source exemplars, also shown in the app as model solutions (`src/library/models.ts`). Transcribed 2026-12-08 from Gotham's CC0 encoding of the Gradus figures (fourscoreandmore.org/species, Part I) and checked against the Mann page images. The encoding drops one tie at a system break (Fig.86 upper voice, bars 11–12), restored from the page image. Findings worth knowing: Fig.88's N.B. bar (two quarters, then an untied half) is the CP5.RHYTHM.SHORT_LONG error of the strict profile and a suggestion in fux-literal, as Fux himself calls it advice (Q47); Fig.85's lower voice resolves a suspension on an eighth of the second quarter, which now counts as an early resolution, as a quarter there does (Q58, Q49), and strikes D3 again across bars 9–10 (an error in the strict profile only); Fig.86's lower voice has a dissonant lower neighbour (bar 7), which fux-literal now allows in fifth species (Q59). No figure raises an error in fux-literal. Fig.89 is a fragment and is not a fixture.

Each fixture lists all expected findings by rule, severity and bar; "no other findings" is part of the expectation.
