# Pedagogical traditions and rule profiles

Status: Phase 0 draft 2 (2026-12-03): Salzer & Schachter, Jeppesen and both Gauldin books added in §2A. Second species added in §5 (2026-12-07). The `salzer-schachter` profile added in §9 (2026-12-08). Citation and claim-type conventions are in `source-review.md` §1.

## 1. The three traditions

| | **Fux (trans. Mann)** | **Kennan** | **Belkin** |
|---|---|---|---|
| Target style | Palestrina-inspired vocal polyphony (stile antico), modal | 18th-century instrumental tonal counterpoint (Bach) | Western concert music generally. Counterpoint as composition training. |
| Kind of book | Graded method in dialogue form. The rules are revealed by correcting the student. | Textbook with workbook. Principles drawn from repertoire. | Essay on principles. Explicitly "not a textbook" (p.3). |
| Tonal basis | Six modes: D E F G A C. Musica ficta only at cadences and to avoid mi–fa. | Major and minor keys. Implied functional harmony on every beat. | Tonal by default, but the principles are framed so that they carry beyond tonality. |
| Metre | None in first species: whole notes, no metric hierarchy. Thesis/arsis enters in second species (p.41). | Metric from the start, with harmonic rhythm (pp.4, 27). | Metre, accent and phrasing are central (pp.9–10). |
| Species ladder | 1:1 → 2:1 (with 3:1 treated as "ternary time", pp.48–49) → 4:1 → syncopation → florid. Then the same in 3 and 4 voices. | 1:1, 2:1 → chromaticism → 3:1, 4:1, syncopation, florid elements, motion shared between voices → pieces, canon, invention, fugue. | Values the species as stages (pp.4–5) but wants them opened up early: richer harmony, no cantus, varied metre (p.5, p.18). |
| How rules are justified | Singability and "variety of sounds". Some rules rest on authority ("I have long searched for the reason", p.37). | Stylistic fidelity to Baroque practice and the effect of implied harmony. | Perception: what the ear notices, and why. |
| View of exceptions | A few, stated case by case (cantus skips tolerated, battuta left to discretion). | Many, stated as tendencies ("as a rule", "generally"). | Prefers explaining over prohibiting (pp.16, 22). |

**Consequence for Punctus.** These are not three opinions about one style. Fux and Kennan describe **two different styles**, and Belkin describes a **way of teaching** that applies to both. Punctus should therefore not blend them into one "average" rule set. Kennan himself warns against that (p.2). Punctus keeps them as separate *profiles* that share one engine and one set of definitions, as Brief §13 asks.

## 2. Where the sources disagree on two-voice note-against-note

| Topic | Fux | Kennan | Belkin | Punctus handling |
|---|---|---|---|---|
| Voice crossing | Allowed and praised (p.36 Fig.14; Mann n.11) | Not "for the time being" (p.38) | Rare in vocal writing, common with instruments (pp.26–27) | Strict: allowed, with a suggestion only after more than 4 bars crossed. Tonal 1:1: error. |
| Repeated note | Occasional, at most once in a row (Mann n.3 p.29). Fig.5 repeats twice. | Never (p.38: it changes the rhythmic ratio) | – | Strict: three in a row is an error; more than two repetitions in total is a warning. Tonal: any repetition is an error. |
| Unison inside the line | Forbidden (p.38) | Only parallel unisons are discussed (p.20). Not banned outright. | – | Strict: error. Tonal: warning (to be confirmed, Q7). |
| Fifth as a vertical | Consonant. Prefer imperfect consonances overall (p.28). | Consonant but "infrequent", best surrounded by 3rds and 6ths (pp.31, 37) | – | Strict: proportion rule. Tonal: an extra suggestion when a fifth is not surrounded by 3rds or 6ths. |
| Direct octave at a cadence (upper voice by step, bass leaps) | Imperfect → perfect only in contrary motion, no exception (pp.30, 32) | "Good", frequent at cadences (p.21 Ex.4d) | Direct 8ves in outer voices need softening (p.17) | Strict: error. Tonal: allowed only in that exact shape. |
| P5 → d5 | d5 is dissonant, so it is excluded anyway (pp.20, 34) | "Possible" if properly resolved (p.21 Ex.3d) | – | Strict: dissonance error. Tonal: allowed when it resolves (TN.SEVENTH.RESOLUTION, TN.LT.RESOLUTION); d5 → P5 is an error (TN.PERFECT.DIM_TO_PERFECT). See `rulebook-tonal.md`. |
| Penultimate interval | M6 if the cantus is below, m3 if it is above (p.28) | Implied V–I or a cadential pattern (p.28) | – | Strict: Fux's rule. Tonal: Kennan's cadence formulas, V in root position (TN.CAD.*, `rulebook-tonal.md` §3.4). |
| Leaps | Up to P5, plus P8 and m6 ascending. No M6 or 7th (Mann n.1; pp.37, 79). | Large leaps are allowed when compensated. Consecutive leaps must outline a harmony (pp.14–15). | Leaps are accents (p.8) | Strict: Fux's list. Tonal: Kennan's list. |
| Parallel 5ths and 8ves | Forbidden (p.32) | Forbidden (pp.20–21) | Some are innocuous. Explain rather than ban once past the early stages (p.16). | Error in both strict and tonal profiles. The free-composition profile downgrades them to a warning, with Belkin's explanation. |
| Same interval repeated | (Mann n.2 p.21) at most "three or four" parallel imperfects | At most "three or four" times in succession (p.37) | – | Agreement: a warning for 4 or more in a row. Configurable. |
| Battuta octave | Left to discretion (pp.37–38). Mann n.14: Roth forbids it. | Allows the octave between a 10th and a 6th in contrary stepwise motion (p.37) | – | Strict: info only. |
| Bottom voice heard as a bass | No; intervals are reckoned against the cantus (p.31) | Yes (p.38) | – | Tonal profile only: the harmony layer, 6/4 and implied-harmony rules (`rulebook-tonal.md` §2, §3.3). |
| Range | Stay within the five lines of the clef (p.79) | Lines within a 12th, usually less (p.11). Voices at most two octaves apart (p.38). | Practical, not pedagogical (p.3) | A voice-range table plus an ambitus warning above M10 and an error above P12. |

## 2A. What the four later books add

Salzer & Schachter (S&S), Jeppesen, and Gauldin's two books were added on 2026-12-03 (`source-review.md` §6–9). They fall into the same two styles as before, plus one new way of teaching:

* **16th-century vocal style:** Jeppesen (species, checked against Palestrina) and Gauldin 16c (direct writing in the style, no species). Together they define `renaissance-vocal`.
* **18th-century tonal style:** Gauldin 18c, alongside Kennan. Together they define `kennan-tonal-1to1`.
* **Species as the basis of voice-leading analysis:** S&S. It is tonal (major and minor), but its two-part species rules are as strict as Fux's or stricter.

| Topic | S&S | Jeppesen | Gauldin 16c | Gauldin 18c | Effect on Punctus |
|---|---|---|---|---|---|
| Voice crossing | Legitimate, but excluded "at this stage" (p.19) | "Cannot be recommended sufficiently" (p.113 n.3) | Short stretches permitted (pp.27, 29) | Continual crossing confuses; outer voices usually apart (p.35) | **Confirms the current default.** Allowed in the style; early lessons ask students not to cross. S&S states exactly this split. |
| 5ths or 8ves by contrary motion | Avoid "antiparallel" 5ths and 8ves, and unison↔octave (p.18) | Not addressed in the pages read | Not addressed | "Strictly forbidden, even by contrary motion" (pp.46–47) | Strict default stays off (Fux). The tonal profile sets the option to **error**, and so does `salzer-schachter` (§9). |
| Final interval | 8ve or unison (p.20) | Perfect; only 8ve or unison when the counterpoint is below (p.112) | Unison or octave only (p.28) | – | Default {1,8} stays. Jeppesen's literal rule matches `fux-literal`. |
| Similar motion into a perfect | Avoid in two parts (p.17) | Forbidden (p.112) | Not in first species (p.30); in free writing only if one voice steps (p.28) | Discouraged, relaxed at cadences (pp.46–47) | No change. Gauldin 18c agrees with Kennan's cadence exception. |
| Parallel 3rds and 6ths | At most 3 (4 in a long cantus) (p.17) | More than 4 "not good" (p.112) | More than 3 avoided (p.29) | – | Warning from 4 in a row stays: it is the middle of the range. |
| Both voices leap the same way | Avoid, especially beyond a 4th (p.19) | Neither beyond a 4th, octave excepted (p.112) | – | Discouraged (p.45) | **New warning** `CP1.LEAP.SIMULTANEOUS`. |
| Dissonant outline between turning points | Avoid (pp.7–8) | – | A4 outline avoided, d5 less so (p.19) | – | **New warning** `MEL.OUTLINE.DISSONANT`, with the d5 exempt. Resolves Q8. |
| Repeated notes | At most 2 in a row, at most twice (p.19) | Occasionally, first species only (p.111) | No more than two (p.18) | Avoid excess (p.42) | Confirms the current default exactly. |
| Spacing | Not beyond a 10th except briefly (p.19) | Beyond a 10th only for a beautiful line (p.112) | About an octave; never beyond a 12th (p.29) | – | Suggestion when more than a tenth apart for more than two notes in a row (Q17; the count is from open online textbooks). Gauldin's 12th limit is an option, off by default. Warning at two octaves stays. |
| Overlap | Avoid (p.19) | – | – | – | Suggestion `CP1.OVERLAP` (Q16, adopted). |
| Voice ranges | Prefers adjacent voices (p.19) | S C4–A5, A D3–B4, T C3–A4, B F2–D4 (p.110) | Same or adjacent voices (p.29) | – | Jeppesen's table is the proposed default for Q10. |
| Leading tone approach | – | Not by an ascending skip (p.111) | Final approached by step (p.19) | Do not leap away from it (p.42) | Warnings for an ascending skip into the leading tone and for a leading-tone climax (Q18, adopted). |

## 3. Proposed profiles

| Profile ID | Purpose | Status |
|---|---|---|
| `strict-fux-2v` | **The MVP profile.** Fux-inspired strict modal species in two voices. | Specified in `counterpoint-rulebook.md` and executable in the reference checker. |
| `fux-literal` | Fux exactly as he states it, for comparison and research. It differs from the strict profile only where Punctus adds a convention, such as allowing any perfect final (`closing_classes` = {1,5,8}), and wherever Fux's own figures break a rule that later sources state (for example a note held for three bars, Fig.15, Q60). | A delta on `strict-fux-2v` |
| `kennan-tonal-1to1` | Course B, two-voice 1:1 in major and minor. Sources: Kennan and Gauldin 18c. | The differences are listed in §2 and §2A. `consecutive_perfect_contrary` = error (Gauldin 18c pp.46–47). Rules, the harmony layer and fixtures: `rulebook-tonal.md` (2026-12-10); in the app from part 2 of the tonal stage. |
| `renaissance-vocal` | Repertoire style, not species pedagogy. Sources: Jeppesen (species checked against Palestrina) and Gauldin 16c (direct writing with text). | Built for all five species (draft). Differs from `strict-fux-2v` mainly in the later species (§§5–7, §10); text setting and free dissonance are not judged. |
| `gran-lectures` | Strict species as taught in Jacob Gran's "Species Counterpoint" video lectures (YouTube, 2019, Parts 1–7), which follow Fux. Added at the project owner's request after the comparison with the lectures. | A draft delta on `strict-fux-2v`, all five species; see §8 |
| `salzer-schachter` | Two-part species as taught in Salzer and Schachter, *Counterpoint in Composition*. Their book is tonal, but they allow modal exercises (p.10), and much of `strict-fux-2v` already follows their species chapters. Added at the project owner's request. | A draft delta on `strict-fux-2v`, all five species; see §9 |
| `free-composition` | Course C, built on Belkin's principles: errors become warnings and suggestions with an explanation of why | Later |
| `custom` | A student's changes to a modal profile, where the profiles disagree | Built as the rule selector (2026-12-10); not a profile of its own but overrides on one, see §11 |

A profile is pure data. It switches rules on or off, sets their severity and parameters, and declares the allowed opening and closing intervals, modes or keys, voice ranges and permitted alterations. A profile never forks the rule *code*. The parameter list for `strict-fux-2v` is in the rulebook, §5.

## 4. The proposed strict first-species profile (`strict-fux-2v`)

**Musical premise.** Two voices, one of which is a fixed cantus firmus in whole notes in one of Fux's six untransposed modes (D E F G A C, p.33). The counterpoint goes above or below, one whole note against each cantus note. The aim is the one Belkin names (p.5): concentrate on contour and on the relationship between the two lines, with no dissonance to manage.

**What counts as an error** (an explicit exercise violation; it blocks "correct"):

1. Any dissonant vertical, including P4, A4, d5 and every augmented or diminished spelling.
2. A unison anywhere except the first and last notes.
3. Opening on anything other than P1, P5 or P8 (cpt above), or P1 or P8 (cpt below), compounds included.
4. Ending on anything other than P1 or P8.
5. Penultimate interval not M6 (cantus below) or m3 (cantus above). This includes the compound forms M13 and m10.
6. A counterpoint that does not move into the final by step.
7. Missing raised 7th in the D, G and A modes.
8. Any arrival on a perfect consonance by similar or parallel motion (this covers parallel and direct fifths, octaves and unisons).
9. *(Optional, off by default:)* consecutive perfect consonances of the same kind by contrary motion. Fux's Rule 1 permits them (Fux 1725 p.42).
10. Octave or unison approached by a counterpoint skip from a wider interval.
11. Leaving a unison by a counterpoint skip.
12. Forbidden melodic intervals.
13. The same note three times in a row.
14. Chromatic notes outside the permitted ficta.
15. A chromatic cross relation.
16. Ambitus wider than a twelfth.

**What counts as a weakness** (a warning: valid, but should be looked at):

* More perfect than imperfect consonances.
* Four or more parallel imperfects of the same size in a row.
* An unrecovered leap larger than a fourth.
* Consecutive same-direction skips that do not outline a triad.
* A stepwise tritone outline that does not continue.
* More than two repeated notes in total.
* Ambitus over a tenth.
* The leading tone reached by an ascending skip at the cadence (Jeppesen p.111).
* The leading tone as the highest note (S&S p.8).
* Both voices skipping in the same direction with either skip larger than a fourth, the octave excepted (Jeppesen p.112; S&S p.19).
* A dissonant interval (2nd, 7th, A4 and so on, but not d5) between the first and last notes of a one-direction run that contains a skip (S&S pp.7–8; Gauldin 16c p.19).
* Voices more than two octaves apart.
* A non-cadential sharp.

**What counts as a suggestion** (artistic, never penalised):

* More than half the moves in similar or parallel motion.
* More than half the melodic moves are skips.
* The highest note repeated.
* Both voices peaking in the same bar.
* Crossing that lasts more than 4 bars.
* Overlap without crossing (S&S p.19).
* More than a tenth between the voices for more than two notes in a row (Jeppesen p.112; S&S p.19).

**Profile options, off by default:** consecutive perfects by contrary motion; a final fifth; voices more than a twelfth apart (Gauldin 16c p.29).

**Info only** (shown in explanatory overlays, not as findings): the battuta octave, a tritone cross relation, and a skip into or out of a unison or octave that only the cantus makes.

**Why these severities.** Fux's own approved examples set the floor. When the reference checker was first run, two draft rules failed that test: the tritone cross relation as a warning, and the repeated climax as a warning. Fux's Fig.5, which Aloysius calls "excellently" done, contains both. Both rules were downgraded. Brief §14 says a valid solution must never be rejected for a preference, and the floor check is how Punctus keeps to that.

## 5. Where the sources disagree on second species (2:1)

Added 2026-12-07 with `rulebook-second-species.md`. The maintainer's rule (2026-12-07): where the sources disagree, each choice becomes a profile setting, and each profile follows its own sources. Pages are given in the rulebook chapter; this table only lines the positions up.

| Question | Fux/Mann | Jeppesen | S&S | Cherubini | Gauldin 16c | Setting and defaults (S / L / R) |
|---|---|---|---|---|---|---|
| Rest before the first note | Allowed | Upbeat start allowed | Preferred | Allowed before a perfect concord | – | Always allowed |
| Whole note in the penultimate bar | Not used | Allowed, also in the antepenultimate | Allowed in the penultimate | – | – | `whole_note_bars`: penult / none / both |
| Weak-beat dissonance | Passing only, filling a third | Passing only, same direction | Passing only; consonant neighbour fine | Passing, conjunct | Passing only | Passing only, everywhere |
| Accented dissonance | No | No | No | Rare licence | No | Error, everywhere |
| Interior downbeat unison | Not used | Forbidden | Forbidden | – | – | Error, everywhere |
| Weak-beat unison | Used (Fig.36) | Left by step the other way | Left by step the other way | – | – | Allowed; poor exits flagged (warning / suggestion) |
| Same perfect on successive downbeats | Fault, saved by a skip of a 4th or more | "Used carefully" | Avoid; occasionally justified | Rare licence, mainly in 3+ parts | – | `accented_perfects`: error / error / warning; saving skip 4th / 4th / never |
| Direct perfect between downbeats | Fault, same saving skip | – | – | – | – | `accented_direct`: error / error / off [I] |
| Same perfect on successive weak beats | Silent | – | Free unless sequential | Faulty | – | `afterbeat_perfects`: off everywhere (option) |
| Penultimate bar | 5 then 6 (below) or 3 (above); 6 when the 5th is mi contra fa | No formula | – | Same as Fux "if possible" | – | `penult_fifth`: warning / error / off |
| Repeated notes | Silent | Forbidden | Forbidden (also ties) | – | – | `repeat`: error / first-species rules / error |
| Same interval on many downbeats | – | – | No more than 3 bars | – | – | Suggestion / off / off |
| Leap across the bar line | – | – | Should change direction | – | – | Suggestion / off / off |

**What the floor check changed.** Fux's Fig.35 (counterpoint below) breaks three first-species leap rules and outlines a seventh into the cadence. In `fux-literal` the leap rules drop to suggestions, and in every profile a run that ends on the final is no longer judged for a dissonant outline [I]. Fig.37 spans an eleventh, so the ambitus warning moved up by a semitone [P].

**Tonal 2:1.** Kennan and Gauldin 18c allow neighbour notes and some accented dissonance against an implied harmony. That is a different style: part 3 of the tonal stage (`rulebook-tonal.md`).

## 6. Where the sources disagree on fourth species (syncopation)

Added 2026-12-08 with `rulebook-fourth-species.md`. Pages are given in the rulebook chapter; this table only lines the positions up.

| Question | Fux/Mann | Jeppesen | S&S | Cherubini | Setting and defaults (S / L / R) |
|---|---|---|---|---|---|
| Half rest at the start | Always (figures) | Upbeat start allowed | Always | Allowed | `open_rest`: suggestion / suggestion / off |
| Whole note in the penultimate bar | Not used | Where the cantus demands | Not used | Not used | `penult_whole`: no / no / yes |
| 9-8 above | Listed | Disregard | Only when the line needs it | Avoid the ninth | `susp_9_8`: suggestion / off / error |
| 2-1 above | Listed; used by the masters | Disregard | Emergencies only | – | `susp_2_1`: warning / off / error |
| 4-5 below | Listed | Disregard | Less than satisfactory | Avoid the fourth | `susp_4_5`: suggestion / off / error |
| 7-8 below | Omitted | Disregard | Excluded | – | `susp_7_8`: error everywhere |
| Augmented or diminished suspension | – | Avoid | Acceptable | – | `susp_altered`: off / off / warning |
| Perfects separated only by a dissonance (8 9-8) | Forbidden | – | Forbidden | Forbidden | Error everywhere |
| Perfects on consecutive second halves, consonance between | Mitigated (Mann's notes) | – | Two, or three by step | Forbidden (leave out the syncopation) | `weak_perfect_run`: warning / off / warning |
| Breaking the syncopation | Where no ligature is possible | Second-species episodes | To a minimum | One or two bars at most | Warning after 2 bars, everywhere |
| Unisons | Used | Free | Free, not as a resolution | – | Free when tied or on the second half; struck interior unison an error |
| Cadential suspension | 7-6 / 2-3 "should" | "The rule" | Most effective; 9-10 too | "Invariably" | `cad_suspension`: warning / warning / suggestion |

**Tonal suspensions.** Kennan and Gauldin 18c judge suspensions against an implied harmony, with upward and ornamental resolutions. That is part 4 of the tonal stage (`rulebook-tonal.md`).

## 7. Where the sources disagree on fifth species (florid counterpoint)

Added 2026-12-08 with `rulebook-fifth-species.md`. Pages are given in the rulebook chapter; this table only lines the positions up.

| Question | Fux/Mann | Jeppesen | S&S | Cherubini | Setting and defaults (S / L / R) |
|---|---|---|---|---|---|
| Rest at the start | Always (figures) | – | Preferable; half rest, or quarter rest and three quarters | As in fourth species | `open_rest`: suggestion / suggestion / off |
| Whole note before the last bar | Not used | Used in his examples | Excluded | – | `whole`: warning / warning / off (error in `salzer-schachter` since 2026-12-10, p.101) |
| Two quarters before an untied half | Advice: tie or add quarters | Preferably not | Must not | – | `short_long`: error / suggestion / warning |
| Pairs of eighths in a bar | Figures | Rules on p.94 | One | Two, split between the halves | `eighth_count`: error / warning / warning |
| Leap into an eighth | – | By step | Very occasionally | Conjunct | `eighth_leap_in`: suggestion / suggestion / warning |
| Resolution on the second quarter | Used | Wrong; not Palestrina | Not recommended | – | `early_resolution`: suggestion / off / error |
| Dissonant decorating quarter | – | Only a consonant third below, rarely | Not allowed | – | Error everywhere |
| Dissonant half after a quarter | – | Not allowed | – | – | `half_after_quarter`: error / off / error |
| Dissonant third quarter | Passing (third species) | Only after an accented half, falling | – | – | `third_quarter`: passing / passing / after_half_descending |
| Upper auxiliary dissonance | – | Before a half or whole note | Both neighbours (third species) | – | Lower, or upper before a long note / none / as S |
| Accented perfects, a half between | – | – | Octaves no; fifths not emphasised | – | `accented_octaves`, `accented_fifths`: warning / off / warning, suggestion |
| Afterbeat perfects, one quarter between | – | – | By step only | – | `afterbeat_perfects`: warning / off / warning |
| Cadential suspension | Figures | – | By far the best ending | As in fourth species | `cad_suspension`: warning / warning / suggestion |

## 8. The lecture-series profile (`gran-lectures`)

Added 2026-12-08, version 0.1.0 (draft). Source: Jacob Gran, "Species Counterpoint", seven lectures on YouTube (2019), read from their transcripts. His worked examples are Fux's figures, so the profile is a delta on `strict-fux-2v` and changes only what the lectures state differently. Anything they do not mention follows the strict profile, including its softened spots for Fux's own figures (Q56–Q59). Fux figures that raise an error under strict (Figs.15, 26, 85 lower, 88 upper) raise it here too.

| Lecture statement | Part | Strict | `gran-lectures` |
|---|---|---|---|
| Raising the leading tone at the cadence is customary, with "nothing technically incorrect" about omitting it (not in Phrygian) | 3 | `leading_tone` = error; `CP1.CAD.PENULT_INTERVAL` wants M6 above, m3 below | `leading_tone` = suggestion; `CP1.CAD.PENULT_INTERVAL` also accepts the unraised m6 above or M3 below |
| Consecutive perfect intervals are avoided, also by contrary motion | 3 | allowed (Fux) | `consecutive_perfect_contrary` = warning (advice, not a law) |
| Three parallel thirds or sixths in a row are "a little too much" | 3 | a warning after more than three | `max_parallel_imperfect_run` = 2, `imperfect_run` = suggestion |
| Voice crossing should be avoided if possible | 3 | a suggestion after four bars | `crossing_suggest_bars` = 0: a suggestion for any crossing |
| 3:1: the second beat may be a passing dissonance, otherwise all three beats consonant | 5 | `ternary_dissonant_beats` = {2} | the same |
| 4:1: an accented passing tone on beat 3 needs consonant beats 2 and 4 | 5 | `CP3.VERT.THIRD_BEAT` | the same |
| Unison only at the start and end; direct motion into a perfect interval is never allowed; avoid cross relations; keep oblique motion to a minimum (first species) | 3 | the same rules already | no change |

In species 2–5 the settings live in `PROFILES2`–`PROFILES5` (`leading_tone`, `consecutive_perfect_contrary`, `crossing_suggest_bars`); in first species in `src/counterpoint/profiles/gran-lectures.json`. Under this profile Fux's figures gain only suggestions: three-thirds runs (Figs.6, 13, 14, 21, 22) and crossings (Figs.14, 39, 60, 78, 84 upper). Fixtures: `G1-*` in first-species.json (with the profile's settings as `params`), `G2-*`–`G5-*` (`"profile": "gran-lectures"`) in the later files.

## 9. The Salzer and Schachter profile (`salzer-schachter`)

Added 2026-12-08, version 0.1.0 (draft); 0.2.0 since 2026-12-09 adds the masters' allowances of §10. Source: Felix Salzer and Carl Schachter, *Counterpoint in Composition* (1969; Morningside Edition 1989), two-part chapters only: first species pp.12–24, second pp.39–50, third pp.56–68, 3:1 pp.73–77, fourth pp.78–89, fifth pp.101–110 (read from the uploaded scans; their exercises and examples are not reproduced, and every fixture is original or one of Fux's figures). The strict profile already takes many of its species-2–5 settings from S&S (see §5–§7), so this profile is a delta on `strict-fux-2v` and changes only where S&S say something different. Anything they leave open follows strict.

Since 2026-12-09 the profile's `appliesTo.frames` is `["mode", "key"]`: it offers both the modal library and the tonal one (Cherubini's major-key subjects), and it judges the tonal historical examples (historical-examples.md §2). The rules did not change, so the version stays 0.1.0.

S&S teach in major and minor. They allow modal exercises (p.10): Ionian and Aeolian count as major and minor, Lydian takes B♭ and so becomes transposed Ionian, and the three modes left are Dorian, Phrygian and Mixolydian, with the seventh raised as a leading tone in Dorian and Mixolydian and the second degree acting as the leading tone in Phrygian. Punctus applies their rules to its six modes as they stand; the Lydian B♭ is not adopted.

| S&S statement | Page | Strict | `salzer-schachter` |
|---|---|---|---|
| "Antiparallel" fifths and octaves (by contrary motion) are to be avoided | p.18 | allowed (Fux) | `consecutive_perfect_contrary` = error |
| Avoid overlap | p.19 | suggestion | `overlap` = warning |
| Crossing is legitimate, but "it is best at this stage to exclude crossings" | p.19 | a suggestion after four bars | `crossing_suggest_bars` = 0: a suggestion for any crossing. A suggestion rather than an error because S&S call crossing a rule of the stage, not of the style; the lesson constraint `no-crossing` still makes it an error where a lesson asks. |
| 2:1 accented fifths and octaves "should be avoided"; "occasionally" justified when the second is approached by step in contrary motion and continued by step in the same direction (Ex.2-7) | pp.41–42 | error, saved by a skip of a fourth (Fux pp.43–44) | `accented_perfects` = warning, `accented_save_leap` = 0, new `accented_save_step` = true |
| The approach to a fifth or octave in similar motion "presents no new problems in this species" | p.42 | `accented_direct` = error (Fux) | off |
| 2:1 cadence: the leading tone on the second half note of the penultimate bar; no formula for the first half | p.42 | `penult_fifth` = warning (Fux) | off |
| 3:1: a passing dissonance on either weak beat | pp.76–77 | `ternary_dissonant_beats` = {2} | {2, 3} |
| 4:1: both neighbours may be dissonant | pp.58–59 | lower only (Jeppesen) | `dissonant_neighbour` = both |
| 4:1: a neighbour on the third quarter, "sparingly" | p.59 | passing only | `third_beat` = passing_or_neighbour (new value) |
| 4:1: the double neighbour (upper and lower neighbour, either order, between two statements of the main tone in one bar of quarters) | pp.59–62 | judged as a skip into or out of a dissonance | new `double_neighbour` = true |
| 4:1: the cambiata may ascend | p.63 | error | `cambiata_up` = off |
| Fourth species: "A rest always occupies the first half of the opening measure" | pp.78, 87 | suggestion | `open_rest` = warning |
| Fifth species: the whole note is "confined to the last measure" (added 2026-12-10 after the profile audit; version 0.3.0) | p.101 | warning | `whole` = error |
| Fifth species: each value follows its own species, so quarters take both neighbours and the third-quarter neighbour, and the upward cambiata | p.105 | Jeppesen's neighbour rule; passing only on the third quarter | `dissonant_neighbour` = both (new value), `third_quarter` = passing_or_neighbour (new value), `cambiata_up` = off |

**Already the same in strict** (with the S&S page cited in the rulebooks): opening and closing intervals (pp.19–20); no more than three parallel imperfects (p.17); at most two tied notes and two ties per exercise (p.19); spacing beyond a tenth (p.19); simultaneous leaps (p.19); second species: the half rest, the whole-note penultimate, weak-beat unisons, afterbeat perfects, the three-bar run of one downbeat interval, no repeated notes, leaps across the bar line (pp.39–46); third species: the opening rest, the cadence, perfects with one, two and three notes between, skips (pp.56–68); fourth species: suspension kinds, chains, perfects between suspensions, breaking the species, the cadential suspension (pp.78–87); fifth species: rhythm, eighths, decorated resolutions, accented and afterbeat perfects, unisons (pp.101–107).

**Not judged yet.** The unison moving to an octave or back (p.18; `CP1.PERFECT.CONSECUTIVE_CONTRARY` compares the same perfect class only); S&S's ottava battuta in second species, an octave reached from a weak beat by a leap in the upper voice against stepwise contrary motion below (p.42), which differs from Fux's battuta; the caution against 6-5 series where the fifth is otherwise stressed (p.84); the double neighbour in fifth species; the "sparingly" for third-quarter neighbours and the advice to continue a double neighbour by step in the same direction (p.62). These would need new detection, so they wait for the owner's view.

**Fux's figures under this profile.** No figure gains an error. Fig.40 gains a warning for accented fifths (bars 5–6), which Fux saves by a skip and S&S would not; Fig.36's accented octaves (bars 4–5) are S&S's own stepwise case and stay clean. Figs.14, 39, 60, 78 and 84 (upper) gain a crossing suggestion. Fixtures: `SS1-*` in first-species.json (with the profile's settings as `params`), `SS2-*`, `SS2T-*`, `SS3-*`, `SS4-*` and `SS5-*` (`"profile": "salzer-schachter"`) in the later files.

## 10. The masters' own exceptions

Decided by the project owner on 2026-12-09. The private source fixtures (Salzer and Schachter's chapter-end settings, Jeppesen's two-part examples, Gauldin's editions of Mozart, Kirnberger, Zarlino and others) and several public-domain books (Prout, Cherubini, Dubois, Lehmann, Kitson) break some of our rules in their own music. Where a pattern recurs, the profile that follows those sources accepts it. Each acceptance is a named setting of its own rather than a special case inside a rule, so a later rule selector can let a student turn each one on or off. One-off spots stay as documented exceptions (S&S 1-48's falling minor sixth, Jeppesen's whole note tied to a half, Diruta's four eighths on a downbeat, Banchieri's opening fifth below the cantus). The Fux profiles (`strict-fux-2v`, `fux-literal`) are unchanged: every new setting is off there, so Mozart's settings judged by strict keep their errors.

| Setting | Species | What it accepts | Where the masters write it | On in |
|---|---|---|---|---|
| `major_sixth_up` | 1–5 | A rising major sixth (MEL.INTERVAL.FORBIDDEN). Values: error (Fux/Mann p.37), warning, suggestion or off | S&S Ex. 3-41c, 4-16d; Mozart (S&S Ex. 5-21h); Kirnberger (Gauldin 18c p.58); Prout §315; Kitson p.29 | `salzer-schachter` (off) |
| `opening_unison_leap` | 1 | The counterpoint leaves the opening unison by a skip (CP1.UNISON.LEFT_BY_SKIP); a unison inside the exercise is still left by step | Jeppesen pp.112–113 (Dorian, Phrygian and Aeolian below); Kirnberger (Gauldin 18c p.45); Prout §§134, 138, 159; Dubois 1D, 1F; Kitson p.29 | `salzer-schachter`, `renaissance-vocal` |
| `cadence_lt_leap` | 3 | The leading tone on the next-to-last quarter of the penultimate bar, a third down, then a fourth up to the final. The leading tone counts as the cadential note, so CP1.CAD.APPROACH, CP1.CAD.PENULT_INTERVAL and CP1.PERFECT.LEAP_INTO_OCTAVE do not fire there | Mozart (S&S Ex. 3-41g; Gauldin 16c p.281); Jeppesen p.126 (Dorian below); Dubois 3D | `salzer-schachter`, `renaissance-vocal` |
| `double_passing` | 3 | Two passing dissonances in a row filling a fourth, on the second and third or third and fourth quarters, with consonances on either side (CP3.VERT.THIRD_BEAT) | S&S Ex. 3-41a; Cherubini Ex.61; Dubois 3A, 3C; Lehmann Fig.41 | `salzer-schachter` |
| `phrygian_fifth_close` | 1–5 | In Phrygian with the counterpoint above, a close on the fifth reached from a major third (CP1.CLOSE.INTERVAL, CP1.CAD.PENULT_INTERVAL). Jeppesen states it as a rule, so it is accepted although it appears only in his examples | Jeppesen p.112 rule 2, pp.113, 150 | `renaissance-vocal` |
| `third_quarter_neighbour` | 5 | A dissonant neighbour on the third quarter after an accented half, between consonances (CP5.VERT.THIRD_QUARTER) | Zarlino (Gauldin 16c p.284) | `renaissance-vocal` |

`renaissance-vocal` is now 0.2.0 and judges Jeppesen's first-species examples (before, strict did, since the two agreed in first species). `salzer-schachter` is now 0.2.0. Rule versions: second species 2.5.0, third 3.4.0, fourth 4.3.0, fifth 5.4.0; CP1.UNISON.LEFT_BY_SKIP 1.1.0, CP1.CAD.PENULT_INTERVAL 1.2.0. Fixtures: REN1-OPENING-UNISON-LEAP and O1-OPENING-UNISON-LEAP; REN1-PHRYGIAN-FIFTH and O1-PHRYGIAN-FIFTH; SS2-MAJOR-SIXTH-UP (and -STRICT); REN3-LT-LEAP, SS3-LT-LEAP, O3-LT-LEAP, SS3-DOUBLE-PASSING (and -STRICT); REN5-THIRD-QUARTER-NEIGHBOUR (and -OFF), O5-THIRD-QUARTER-NEIGHBOUR. The public historical fixtures that had these errors now pass under `salzer-schachter` (see the fixture files' changelogs).

**Profile audit fixes (2026-12-10).** After the audit of every profile against its books, the project owner approved: `salzer-schachter` 0.3.0 makes a fifth-species whole note before the last bar an error (`whole`, S&S p.101); `renaissance-vocal` 0.3.0 turns CP1.SPACING.TWELFTH on as a warning in every species (`spacing_max_twelfth`, Gauldin 16c p.29, the profile's own source); `appliesTo.species` of `strict-fux-2v`, `fux-literal` and `renaissance-vocal` now lists all five species (metadata only); and the Settings texts of `renaissance-vocal`, `salzer-schachter` and `kennan-tonal-1to1` were brought up to date. Fixtures REN1-TWELFTH and SS5-WHOLE.

## 11. The student's rule selector

Agreed with the project owner on 2026-12-10: a student starts from a modal profile and changes, one by one, the settings where the profiles disagree. Settings where every profile agrees are not offered; a student who wants different rules there needs a new profile, which is a decision about the sources, not about one student's taste.

**The list is computed, not written by hand** (`src/counterpoint/settings/index.ts`). A setting is offered in a species when the species profiles (`strict-fux-2v`, `fux-literal`, `renaissance-vocal`, `gran-lectures`, `salzer-schachter` and, since §12, `prout`) do not all give it the same value there. A parameter a species' engine never reads is left out. A setting that means the same in every species it lives in, and that each profile sets alike in each, is offered once as a shared setting ("Every species", or "Second to fifth species" when first species has no such setting); a change to it changes every species. On 2026-12-10 that gave 85 rows: 9 shared, 4 first species, 12 second (with 3:1), 17 third, 14 fourth and 30 fifth. With `prout` (§12) it gives 104: 12 shared, 7 first species, 16 second, 18 third, 17 fourth and 34 fifth. A new profile or a changed setting adds or removes rows by itself.

**What each row shows.** The setting's name and one line on what it does (`src/counterpoint/settings/meta.ts`), its control (a severity, a choice, a set to tick, or a number), every profile's value with the profiles that agree grouped together, and its sources. The sources are the "Basis" column of the rulebooks' §5 tables and §§8–10 above; `meta.ts` adds nothing new. A test fails if a setting a profile can change has no entry there.

**Three voices.** Since the three-voice app (rulebook-three-voice.md §8) the selector has a "Three voices" page. Only `fux-literal` and `strict-fux-2v` judge three voices so far, so its rows are the settings of rulebook-three-voice.md §5 where those two differ: hidden fifths in the outer voices, the tritone between the upper voices, repeated notes, leaps in three-voice lines (Fux's relaxed line rules or the two-voice ones), the falling minor sixth, crossing and overlap. They compile to `overrides.species["3v"]`. The chips beside them list only the profiles that judge three voices.

**The tonal family.** Since Bach practice (`bach-practice`, based on Kennan's profile; rulebook-bach-practice.md) the tonal profiles have a rival, so the selector offers them too (2026-12-11). They are a family of their own and are compared only with each other; a modal profile and a tonal one never share a page. The rows are computed the same way, from the resolved profiles: every rule, every case of a rule, every parameter, and the three-voice table (`PROFILES_3V`) where `kennan-tonal-1to1` and `bach-practice` differ. Two pages: "Every stage" holds the rules and parameters every tonal engine reads from the profile (stages I-V and the three-voice exercises that read them), and "Three voices" holds the three-voice table. On 2026-12-11 that gave 8 + 3 rows: both voices leaping at once, repeated notes, interior unisons, a crossing of one beat (`TN.CROSSING` case `brief`), the leading tone of a mid-phrase dominant in an upper voice (`TN.LT.RESOLUTION` case `inner`), a line wider than a tenth and a twelfth (`MEL.RANGE.AMBITUS` cases), thirds or sixths in a row; and in three voices unisons, a crossing of one beat (`crossing_brief`) and leaps in the added voices (Bach's relaxed line rules or the two-voice ones). Two more of Kennan's own named options are offered although both profiles set them alike (`TONAL_META` `always`): the harmonic bass (`harmonic_bass`, Q130) and repeated notes in the middle voice (`repeat_middle`, p.159). Names and sources are in `meta.ts` `TONAL_META`, taken from rulebook-bach-practice.md §3 and rulebook-three-voice.md §4-§5; a test fails if a computed row has no entry. A test also checks that Kennan's profile with every row moved to Bach practice's value judges each Bach practice fixture exactly as `bach-practice` does. A case set to "off" drops just that case's findings (a crossing of one beat, a freed leading tone); a longer crossing or a leading tone at the final cadence keeps the rule's severity. `prout` teaches major and minor too, but with the species engines, so it sits in the species family.

**How a change is applied.** The student's changes are kept per starting profile in Settings (`ruleChanges`), only where they differ from that profile, and travel in backups with the other settings. They compile to the score's `ProfileRef.overrides` (`musical-data-model.md` §3): first-species rules and parameters as before, and the species 2–5 parameter tables through `overrides.species`, which each engine applies on top of the profile's own table (`params2(profile, overrides.species["2"])` and so on). So feedback, hints, the solver and the solutions it shows all follow the student's rules. A rule case may also be switched off on its own (`"off"` as a case severity). In a class the teacher's profile applies and the student's changes are set aside.

**Where the student finds it.** Settings, "Customise these rules"; the "Rules" chip beside the feedback mode, which counts the changes; and "Change this rule" in a finding's explanation, which opens the selector at the settings for that rule.

**Not offered yet.** Comparing one exercise under two profiles side by side (proposed in the mockup, left for later); a name for a rule set, and more than one set per starting profile; letting a class link carry a teacher's own changes.

## 12. The Prout profile (`prout`)

Added 2026-12-10, version 0.1.0 (draft), after the profile audit found Prout the one public-domain book whose rules differ enough from every profile (about 58 errors on his own 50 worked examples under `salzer-schachter`). Source: Ebenezer Prout, *Counterpoint: Strict and Free* (Augener, London 1890), chapter II (general rules, §§17–31) and the two-part chapters IV–VIII (§§109–318), read from the Cornell copy on archive.org (cu31924021789650). Prout teaches strict counterpoint in major and minor "from a harmonic point of view" (§174), so `appliesTo.frames` is `["key"]`: it offers the tonal library only, and it judges his worked examples (`X-PROUT-*`, historical-examples.md §4).

It is a delta on `strict-fux-2v`, like `salzer-schachter`, and shares that profile's settings where Prout agrees: consecutive fifths and octaves are forbidden even by contrary motion (§25), overlap is avoided and any crossing is pointed out (§31, which allows crossing only in the cases of §§179, 227), the rising major sixth is allowed (§17), and in third species the quarters take passing, auxiliary and changing notes (§§205–216). Everything else Prout leaves open follows strict. Every new setting below is off in every other profile, so no other profile's findings change.

| Prout's statement | Section | Strict | `prout` |
|---|---|---|---|
| Sixths may be leapt; a small leap is better than a large one | §17 | falling sixths forbidden (first species), a warning (2–5) | new `major_sixth_down` = off; `minor_sixth_down` (now also first species) = off |
| A diminished fourth, fifth or seventh is allowed if the next note lies within it | §19 | error | new `dim_leap_return` = on |
| The first chord is the tonic (or the dominant when the subject begins on it), any of its notes in the counterpoint | §§123, 182, 229, 266 | a perfect consonance | new `open_tonic_chord` = on: a third or fifth over the tonic in the lower voice is accepted too (all species) |
| In minor the leading tone is a scale note; the major sixth passes between dominant and leading tone | §§186, 219–220 | ficta warning | new `key_raised_degrees` = on (all species) |
| A subject ending 7-1 takes the second degree in the counterpoint | §§120–122 | m3 below / M6 above expected | new `cantus_lt_close` = on (first species) |
| The bass may take the dominant and leap to the tonic at the close | §§119–120, 184, 309 | step into the final | new `cadence_bass_dominant` = on (first and fifth species) |
| 2:1: fifths or octaves on successive accents are forbidden, even with a large leap between | §174 | error, saved by a fourth | `accented_perfects` = error, `accented_save_leap` = 0 |
| 2:1: auxiliary notes, above and below | §171 | passing only | new (second species) `dissonant_neighbour` = both |
| 2:1: a passing note may leave by a third to the next harmony note | §§165–166 | error | new `passing_leap_third` = on (counterpoint above) |
| 3:1: passing notes on either weak note; auxiliary and changing notes | §237 | middle note only, passing | `ternary_dissonant_beats` = {2, 3}; `dissonant_neighbour` = both; new `changing_notes` = on |
| 4th species: begin after a rest | §266 | suggestion | `open_rest` = warning |
| The tonic may be suspended below the leading tone, which then rises | §§255, 298 | error | new `lt_suspension_up` = on (fourth and fifth species) |
| The inverted ninth (7-8 below) is "possible" | §277 | error | `susp_7_8` = warning |
| 5th species: not more than one group of quavers in a bar; four quavers are possible on the second half | §§301, 304–305 | pairs only, one pair an error | new `four_eighths` = on; `eighth_count` = warning |
| 5th species: the whole note only against the last note of the subject (added 2026-12-10) | §292 | warning | `whole` = error |

Rule versions: CP1.OPEN.INTERVAL 1.1.0, CP1.CAD.PENULT_INTERVAL 1.3.0, CP1.CAD.APPROACH 1.1.0. Prout's own 50 settings now pass with no error (their remaining warnings and suggestions are listed in historical-examples.md §4).

**Not judged yet.** Prout's harmonic rules, which need the implied-harmony layer of the tonal stage: root progressions and the table of good and bad ones (§§37–46), implied second inversions (§§180–181), the mediant chord and III in minor (§§35–36), the "false relation of the tritone" as a root progression (§§127–130), when fifths and octaves between unaccented notes are allowed (§§175–177), the leap to an accented note after steps (§23), the doubled leading tone (§§117, 225) and one or two chords per bar (§§172, 201–202). The minor seventh as a harmony note in the bass (§§132, 221) and Prout's preference for the major sixth and seventh rising and the minor ones falling (§220) are not checked either.

## 13. Three voices (research, 2026-12-10)

Three-voice note against note is drafted for `fux-literal`, `strict` and `kennan-tonal-1to1` (`rulebook-three-voice.md`). Each follows its own source: Fux reckons from the bass, tolerates hidden fifths in the outer voices and into the final chord, criticises them between the upper voices, and lets voices cross and repeat notes; Kennan reads a chord from the three notes and judges which members are present or doubled (Ex.18–19). The per-profile settings are listed in `rulebook-three-voice.md` §5 and will join the rule selector with the app PR. The other modal profiles do not offer three voices yet (Q102).

Species 2–5 in three voices are drafted for `fux-literal` and `strict` (`rulebook-three-voice-species.md`): the moving voice is judged against each whole-note voice by its species' two-voice settings, reckoned from the bass, and Fux's three-voice licences become named settings (§5 there): the fifths saved by a skipped third (Fig.120), the cadence ligature in the half notes, rests in the chain of ligatures, the ligature over a held bass, the leading tone in the bass under a diminished fifth, the Phrygian close without a clausula (Fig.125), the raised note rising a semitone, and the whole-note fourth. The two profiles differ only where Fux's figures do something the stricter reading softens to a suggestion or a warning. In the app these five differences (`sync_rest`, `cadence_dim_fifth`, `ficta_step_up`, `clausula_bass_step`, `whole_fourth`) are offered in the rule selector's "Three voices" page.

Fig.134's mixed values (quarters, half notes and the cantus together) are drafted for `fux-literal` and `strict` (`rulebook-three-voice-mixed.md`): each moving voice is judged against the cantus by its own species, and the quarters against the half notes by three new rules (`T3M.*`). The profiles differ only in `MEL.FLAT.MIXED`, which fux-literal lowers to a suggestion for Fux's own half notes.
