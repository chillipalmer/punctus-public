# Counterpoint rulebook: three voices, note against note (Fux and Kennan)

Status: draft 1 (2026-12-10), research only. Executable twin: `tools/t3_reference.py`. Shared contract: `fixtures/three-voice-first.json` (58 fixtures). Profiles: `fux-literal`, `strict` (modal, after Fux) and `kennan-tonal-1to1` (tonal, after Kennan). Each profile follows its own source (the project owner's rule, 2026-12-09).

Citation and claim-type tags (S, S-ed, S-ex, E, I, P, U): see `source-review.md` §1. "Fux" is the *Gradus ad Parnassum* (1725) in Alfred Mann's translation, *The Study of Counterpoint* (1965), Part II; "Kennan" is Kent Kennan, *Counterpoint*, 4th ed. (1998), chapter 11. Kennan is under copyright: nothing of his music is encoded, shown or played; his Workbook's three-voice pages (pp.45–56) stay private.

Scope agreed with the project owner (2026-12-10): **three-voice note against note first, for both Kennan and Fux**. Later species in three voices, Kennan's suspension and conversion exercises, and supplying a middle voice are separate milestones (§9).

## 1. Sources read

| Source | Pages | What it gives |
|---|---|---|
| Fux/Mann | pp.71–85 (Part II ch.1) | Three-part writing is "the most perfect" because it holds the full triad (p.71); the harmonic triad "should be employed in every measure if there is no special reason against it" (p.71, p.78); the sixth may replace the fifth, and the octave either, for a better line or to avoid perfects in a row (p.72, Fig.91; Mann n.3: 5/3 and 6/3 count as equal); mi in the bass takes the sixth (pp.73–74); variety (p.75); Joseph's Fig.98 criticised: all voices rising into a hidden diminished fifth between the upper voices (pp.76–77, Fig.99); rules reckoned "not from the bass alone but, if possible, also from any one part to any other, although this is not very strictly applied" (p.76); direct motion into the final octave "because there is no other possibility" (pp.76–77, Fig.100); the final chord: no tenth instead of the octave (p.77), the third omitted where possible, a major third only where the fifth would make fifths in a row, never a minor third (pp.80–82); unison "less harmonious than the octave" (p.79); the five lines of each clef (p.79, Mann n.7); skips of a major sixth or a seventh not singable (p.79, Fig.103); the cantus set in each voice in turn (p.77); 16 model settings, Figs.101, 104–106, 108–119 |
| Fux/Mann | pp.86–106 (Part II chs.2–5) | Read for later milestones: second species (Figs.120–129; fifths on successive downbeats "for the sake of the triad" by a skip of a third, Fig.120), third (Figs.130–134; Fig.134 mixes whole, half and quarter notes), fourth (Figs.135–153; dissonant ties over a pedal, Fig.142; the tenor taking the bass's place, Fig.145; hidden fifths between two voices to be avoided, Fig.152 and Mann n.7 p.103: "in general ... already permitted in three part writing"), fifth (Figs.157–159) |
| Kennan | pp.145–163 (ch.11) | Rhythmic relationships and the relative importance of voices (pp.145–149); harmony is fuller and clearer (p.149); suspensions in three voices (pp.152–155); **1:1 exercises (pp.156–159)**: the third must be present, the root normally, doubled fifth or third on occasion with stepwise contrary outer voices, tripled third or fifth avoided, tripled root at the beginning or end (Ex.18); the fourth is stable between the upper voices, not against the bass (p.157); seventh chords: fifth omitted usually, third rarely, both never, the seventh not doubled, root omitted = vii° (Ex.19); non-dominant sevenths usable (Ex.20); d5→P5 acceptable between the upper voices only, the outer voices in tenths (Ex.21); repeated notes relaxed in the middle voice only (p.159); ranges (Ex.22); spacing between the upper voices over an octave "should not continue for long" (p.159); three independent lines (p.159); the given voice may be any of the three (Ex.23 gives the bass); later exercises: suspensions (p.160), conversion to 2:1, 3:1 and 4:1 (pp.160–161), a middle voice between given outer voices and two voices below a given top voice (pp.161–162) |

The OCR of both chapters is kept in the project folder, not in the repository. The Mann scan's pages are PDF 38–57 of the upload; Kennan's chapter is PDF 080–089 of his.

## 2. Fux's figures and the encoding

Fux's three-voice settings are taken from Mark Gotham's encoding of the *Gradus* (fourscoreandmore.org/species, `II/II-Solutions.mxl`, CC0), as for the two-voice figures. On 2026-12-10 all 16 first-species figures were checked note by note against Mann's printed pages, including Mann's interval figures for Figs.101, 104 and 105: **every note matches** [S-ex].

One reading is editorial (**Q101**): Fig.110, middle voice, bar 6 is printed B with no accidental after B-flat in bar 5. B-flat to B-natural is an augmented unison, impossible in Fux's vocal lines, and in 1725 an accidental is commonly understood to carry over a repeated note. The fixture reads B-flat [I]. With B-natural the figure would break `MEL.INTERVAL.FORBIDDEN` in fux-literal.

Fux's figures are the floor for the modal profiles: under `fux-literal` none raises an error or a warning (the principle from the two-voice figures: any Fux figure raising an error in fux-literal is a bug in the profile).

## 3. The voices

* Three written parts: `upper`, `middle`, `lower`. One holds the cantus.
* The **bass** of a vertical is its lowest sounding note. Fux lets voices cross (Fig.113 opens with the cantus below the middle voice), so in modal settings intervals are reckoned from the sounding bass. In Kennan crossing is an error (§4.3), so the written lower voice is the bass.
* The **outer pair** is the lowest and highest sounding voices of the arriving vertical; the **upper pair** the two highest; the remaining pair (bass and middle) is the **inner pair**.

## 4. Rules

Every rule has an id and a severity that comes from a named profile setting (§5), so the rule selector can offer it.

### 4.1 Shared by both families

| Rule | Severity | What it checks | Basis |
|---|---|---|---|
| `T3.PERFECT.PARALLEL` | error | Parallel unisons, fifths or octaves (compounds included) between **any** two voices | Fux p.76; Kennan p.158 [S] |
| `T3.PERFECT.DIRECT` | by pair (§5) | Similar motion into a perfect interval. Modal: outer pair `direct_outer`, upper pair `direct_upper` (a diminished fifth counts here), inner pair `direct_inner`; into the final chord free (`direct_final_free`). Tonal: outer pair only, with Kennan's two-voice exception (octave, upper voice by step, lower by leap; p.21 Ex.4d) | Fux pp.76–77, Figs.99–101, Mann n.7 p.103; Kennan p.21 [S] [I] (Q105) |
| `T3.PERFECT.CONTRARY` | `perfect_contrary` | Consecutive perfects of one kind by contrary motion | as two voices (Q2) |
| `T3.VERT.UNISON` | `unison` | An interior unison between two voices | Fux p.79 [S]; Kennan two voices (Q7) |
| `T3.CROSSING` | `crossing` | Adjacent written voices crossed | Fux Fig.113 (allowed); Kennan p.38 [S] |
| `T3.OVERLAP` | `overlap` | A voice moves past where its neighbour just was | S&S p.19 (two voices) [I] |
| `T3.CROSS_RELATION` | error | A chromatic cross relation between two voices | Fux p.39 [S] |
| `T3.SPACING.UPPER` | `upper_spacing` | Upper voices more than an octave apart for more than `upper_spacing_beats` (2) in a row | Kennan p.159 [S] [P] |

Each added voice is also checked as a line by the family's two-voice line rules (`MEL.*`, and in modal settings `CP1.MODE.*`).

### 4.2 Modal (Fux)

| Rule | Severity | What it checks | Basis |
|---|---|---|---|
| `T3.VERT.DISSONANT` | error | A dissonance against the bass (the fourth included), or a second, seventh or ninth between the upper voices. The fourth between the upper voices is consonant | Fux p.71, p.76 [S] |
| `T3.VERT.UPPER_TRITONE` | `upper_tritone` | A tritone between the upper voices over a consonant bass (6/3 on mi, Fig.110 bar 6 in the fixture's reading) | [I] (Q103) |
| `T3.TRIAD.SHARE` | `triad_share_sev` | Fewer than `triad_share` (half) of the interior bars hold the full triad (a third and a fifth or sixth, three pitch classes) | Fux p.71, p.78 [S] [P]: Fux's own share ranges from 0.50 (Figs.111, 115, 118) to 0.80 (Fig.112) (Q106) |
| `T3.OPEN.BASS`, `T3.OPEN.INTERVAL` | error | The lowest voice opens on the final; the others on a unison, third, fifth or octave above it (no sixth) | Figs.101–119 (all open so; Fig.101 with a third) [S-ex] |
| `T3.CLOSE.BASS`, `T3.CLOSE.INTERVAL` | error | The lowest voice ends on the final; the others on unisons, octaves or fifths | Fux p.77, pp.80–82 [S] |
| `T3.CLOSE.MINOR_THIRD` | error | A minor third in the final chord: "not capable of giving a sense of conclusion" | Fux p.80 [S] |
| `T3.CLOSE.MAJOR_THIRD` | `close_major_third` (info) | A major third in the final chord, which Fux allows where the fifth would make fifths in a row (Figs.106, 108) | Fux pp.81–82 [S] (Q107) |
| `T3.CAD.CLAUSULA` | error | Some pair of voices closes by contrary steps onto the final, from a sixth to an octave or a third to a unison (compounds included); the third voice is free (in Fux usually the bass, 5→1) | Figs.101–119 [S-ex] |
| `T3.CAD.LEADING_TONE` | as two voices | The voice rising to the final in D, G and A modes is raised | Mann n.2 p.28 [S-ed] |

Two-voice line rules in three voices:

* `MEL.REPEAT.*`: Fux repeats notes freely in three voices (Fig.109 has E three times in the top voice, Fig.110 C three times in the middle), so fux-literal turns them off and strict makes them suggestions (`repeat`).
* Leap recovery, consecutive leaps, dissonant and tritone outlines, and ambitus: Fux's three-voice lines, the lowest above all, leap like a harmonic bass. fux-literal lowers these to suggestions (`line_relax`); strict keeps the two-voice warnings (**Q104**).
* Falling sixths: Fux writes a falling minor sixth in Figs.110 (bass) and 114 (top). fux-literal allows it; strict warns, as in species 2–5 (Q56).
* `CP1.MODE.FICTA_NONCADENTIAL` does not apply to a raised note that avoids a tritone against another voice (F-sharp over B in Figs.113–114, bar 11) [I], nor to the raised third of the final chord, which `T3.CLOSE.MAJOR_THIRD` judges.

Considered and not adopted: "all voices moving in the same direction". Fux's complaint about Fig.98 (p.76) reads like it, but his own figures do it ten times (always with at most one voice skipping); the fault he names is the hidden diminished fifth between the upper voices, which `T3.PERFECT.DIRECT` (upper pair) catches.

### 4.3 Tonal (Kennan)

The harmony layer of `rulebook-tonal.md` §2 is kept: every beat is read as a chord, the most charitable reading of the whole exercise is found by dynamic programming, and the student may pin a numeral. What changes is that the chord is read from three notes (`T.READING3`):

* every note must be a member of the chord; a seventh-chord reading needs its seventh;
* a dissonant pair is allowed only where the chord explains it: the seventh against another member, or the tritone of a diminished triad or of V7 (Kennan p.31; Ex.19d);
* a perfect fourth above the bass is never essential (p.157).

Kennan's progression, 6/4, leading-tone, seventh and cadence rules (`TN.HARM.*`, `TN.LT.RESOLUTION`, `TN.SEVENTH.RESOLUTION`, `TN.CAD.*`, `TN.OPEN.TONIC`) apply unchanged to the outer voices; the leading tone and the seventh are also followed in the middle voice.

| Rule | Severity | What it checks | Basis |
|---|---|---|---|
| `TN.VERT.DISSONANT` | error | A dissonance no chord of the key explains (each dissonant pair is reported) | p.157 [S] |
| `TN.HARM.NO_CHORD` | warning | Consonant and diatonic, yet no chord (Q79, kept) | project owner, 2026-12-10 |
| `TN3.CHORD.NO_THIRD` | `no_third` (error) | A triad without its third; a tripled root is allowed on the first and last beat. A tripled third or fifth is a single pitch class, read as a root, and lands here too | Ex.18a, 18h [S] |
| `TN3.CHORD.DOUBLED_FIFTH` | `doubled_fifth` (warning); `doubled_fifth_contrary` (suggestion) with stepwise contrary outer voices | Root omitted, fifth doubled | Ex.18c [S] [P] |
| `TN3.CHORD.DOUBLED_THIRD` | `doubled_third` (suggestion) | Third doubled in a primary triad, unless the outer voices move by contrary steps | Ex.18b [S]; two-voice p.24 |
| `TN.VERT.DOUBLED_LT` | error | The leading tone in two voices | p.24 [S] |
| `TN3.SEVENTH.NO_THIRD` | `seventh_no_third` (suggestion) | A seventh chord without its third ("rarely") | Ex.19b [S] |
| `TN3.SEVENTH.BARE` | `seventh_bare` (error) | A seventh chord without third and fifth | Ex.19c [S] |
| `TN3.SEVENTH.DOUBLED` | `seventh_doubled` (error) | The seventh doubled | Ex.19c [S] |
| `TN.PERFECT.DIM_TO_PERFECT` | error | d5→P5 involving the bass; between the upper voices it is acceptable | Ex.21 [S] |
| `TN.MEL.REPEAT` / `TN3.MEL.REPEAT_MIDDLE` | error / `repeat_middle` (suggestion) | A repeated note: outer voices as in two voices; the middle voice "only where a change of note is awkward or impossible" | p.38, p.159 [S] |
| `TN3.RANGE` | `range_sev` (warning) | Top C4–A5, middle F3–E5, bottom E2–C4 (E2–D4 with the harmonic bass) | Ex.22 [S-ex]; Ex.25 |
| `TN3.LT.INNER` | `lt_inner_falls` (suggestion) | At the final cadence the middle voice's leading tone falls to the fifth of the tonic | [I] (Q108) |
| `T3.CROSSING` | error | p.38 "should not cross", carried over [I] (Q110) | |
| `T3.VERT.UNISON` | warning | As two voices (Q7) | |

The doubling rules depend on the reading: B-D-D in C major reads charitably as vii° with a doubled third (no finding) rather than V6 without its root (a warning). The student who means V6 pins it and sees `TN3.CHORD.DOUBLED_FIFTH` (fixture `T3-K1-DOUBLED_FIFTH`, **Q109**).

**Harmonic bass** (`harmonic_bass`, on for `kennan-tonal-1to1`). Kennan's text gives the bass no more freedom than the other voices, but his own models do. In Ex.2 (p.36, two voices) the bass leaps on 4 of 8 moves and the cantus on 2. In Ex.25 (p.160, the basis of his 2:1, 3:1 and 4:1 conversions) the bass leaps on 5 of 8 moves (two sixths, a fifth, a rising arpeggio) and reaches D4, while the top voice leaps twice (thirds) and the middle three times. Ex.24 (p.160) notes that its bass "does not move stepwise". With the setting on, the lower voice is not judged by `MEL.LEAP.RUN`, `MEL.STEPWISE.SHARE` or `MEL.RANGE.AMBITUS`, and its `TN3.RANGE` top is D4. Leap sizes, leap recovery, consecutive leaps one way and outlines are judged as before: none of his models breaks them. Under the old settings Ex.25's bass drew two suggestions and two warnings; with the harmonic bass it is clean (checked against a private encoding; the example itself is copyrighted and not in the repo). The upper voices keep every rule (fixtures `T3-K1-HARMONIC_BASS`, `-OFF`, `T3-F-BASS_D4`, `T3-F-BASS_E4`; **Q130**).

The two-voice interval rules that existed only to make two notes imply a chord (`TN.VERT.OCTAVE`, `TN.VERT.FIFTH`, `CP1.PROPORTION.PERFECT`, `CP1.MOTION.SIMILAR_SHARE`) are not used in three voices: the third note supplies the harmony.

## 5. Profile settings

`Params3` in `t3_reference.py`. Every row is a named toggle for the rule selector; values per profile:

| Setting | fux-literal | strict | kennan-tonal-1to1 |
|---|---|---|---|
| `direct_outer` | suggestion | warning | error (with Ex.4d) |
| `direct_upper` | warning | warning | off |
| `direct_inner` | off | off | off |
| `direct_final_free` | yes | yes | (n/a: Ex.4d) |
| `perfect_contrary` | off | off | error |
| `unison` | suggestion | suggestion | warning |
| `triad_share` / severity | 0.5 / suggestion | 0.5 / suggestion | off |
| `upper_tritone` | off | suggestion | (chord reading) |
| `close_major_third` | info | info | off |
| `repeat` (MEL.REPEAT.*) | off | suggestion | (TN rules) |
| `line_relax` | leap and outline rules → suggestion | none | none |
| falling minor sixth | off | warning | (TN.MEL.INTERVAL) |
| `crossing` | off | suggestion | error |
| `overlap` | off | suggestion | off |
| `upper_spacing` | off | off | suggestion |
| `range_sev` | off | off | warning |
| `harmonic_bass` | – | – | yes |
| `repeat_middle` | – | – | suggestion |
| `no_third`, `doubled_fifth`, `doubled_fifth_contrary`, `doubled_third` | – | – | error, warning, suggestion, suggestion |
| `seventh_no_third`, `seventh_bare`, `seventh_doubled` | – | – | suggestion, error, error |
| `lt_inner_falls` | – | – | suggestion |

The other modal profiles (`renaissance-vocal`, `salzer-schachter`, `prout`, the lecture profile) do not offer three voices until their own sources' three-part chapters are read (**Q102**).

## 6. Fixtures

`fixtures/three-voice-first.json` (58), built by a script kept in the project folder (`tools/t3_fixtures.py` there); expected findings were reviewed by hand.

* `X-FUX3-FIG101` … `X-FUX3-FIG119`: Fux's 16 settings under fux-literal (no error or warning) and again under strict (`-STRICT`, which keeps line warnings and the outer hidden-fifth warning).
* `X-FUX3-FIG98A`: Joseph's criticised example: the hidden diminished fifth (warning).
* `T3-M-*`: one fault each on Figs.101 and 105 (parallel octaves, dissonance, the fourth above the bass, a second between the upper voices, no clausula, an unraised leading tone, a third in the bass at the opening, a minor third at the close, an interior unison, the triad share).
* `T3-K1-MODEL`, `T3-K2-MODEL`, `T3-K4-MODEL`: original three-voice settings of the metred cantus K1, K2 and K4 (`src/library/kennan.ts`), each with its reading. K2 and K4 were found by the search in `t3_reference.py` and chosen by hand.
* `T3-K*-*` and `T3-F-*` (fragments): tripled root at the end, missing third, doubled fifth (pinned), V7 with the fifth omitted, the fourth above the bass, spacing and range, the middle voice's leading tone, sevenths without third or with the seventh doubled, d5→P5 in the upper and in the outer voices, a hidden octave.

`npm run oracle` and CI run `python3 -I tools/t3_reference.py fixtures/three-voice-first.json`.

## 7. Open questions

Q101–Q111 in `open-questions.md`, each with a default the checker already uses.

## 8. In the app

Built after the research PR, as planned here:

1. **Model and exercises** (`src/library/three.ts`): every modal cantus with the cantus on top, in the middle or at the bottom (Fux p.77), and the metred Kennan cantus K1–K10, each in its natural place: on top if it ends 2–1 or 7–1, at the bottom if it ends 5–1 (Q111; K5 has no clean setting and is not offered), offered under `fux-literal`, `strict-fux-2v` and `kennan-tonal-1to1`. The picker has a "Voices" choice (2 or 3) and a "Cantus voice" choice. Exercise ids are `<cantus>-3v-<part>`.
2. **Engraving**: three staves (treble, treble-8, bass; the cantus in the clef its notes fit). Kennan's middle voice on a shared staff is left for later.
3. **Editor**: the two written voices are edited in turn; V (or "Other voice") switches. Playback plays all three.
4. **Engine** (`src/counterpoint/three/`): a port of `t3_reference.py`, matched with it on the 58 fixtures and on 800 generated near-misses. Findings name their voices: "Bars 5–6, middle and lower voices: parallel octaves" (`src/feedback/three.ts`).
5. **Solver** (`three/solve.ts`): writes both voices at once, each beat's pairs filtered to good chords first, with edge, cadence and progression checks before the depth-first search. Each offered exercise also keeps one clean answer (`THREE_ANSWERS`), shown first among the solutions.
6. **Models**: Fux's 16 figures (Figs.101–119) are shown as "Fux's own solution" beside the exercise on the same cantus and in the same voice.
7. **Rule selector**: a "Three voices" page (rule-profile-comparison.md §11).
8. **Lessons**: Unit 13, "Three voices" (Course A, after Fux), and Unit 14, "Three voices in a key" (Course B, after Kennan). Unit 13 is listed after Unit 9, with Course A.

## 9. Later milestones (not in this scope)

* Fux's species 2–5 in three voices (Figs.120–159): researched in `rulebook-three-voice-species.md` (2026-12-10); Fig.134's mixed values in `rulebook-three-voice-mixed.md` (2026-12-11).
* Kennan's suspension exercise (p.160), conversion of 1:1 to 2:1, 3:1 and 4:1 with the motion shared (pp.160–161, like stage V), a middle voice between given outer voices, and two voices under a given melody (pp.161–162): researched in `rulebook-three-voice-kennan.md` (2026-12-11).
* Other books' three-part chapters (Salzer and Schachter, Prout, Cherubini, Jeppesen) for their profiles, and Mozart's three-voice first species in the Ployer studies (`cantus-sources.md` §3D).
