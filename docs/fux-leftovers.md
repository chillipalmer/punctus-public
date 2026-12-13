# Fux's leftovers: three-voice illustrations, four-voice remarks, the modes

Status: draft 1 (2026-12-13), research for roadmap M2a work packages **F1**, **F2** and **F6** of the coverage audit (`coverage/fux-gaps.md`). Executable twins: `tools/t3_reference.py` and `tools/t3s_reference.py`. Shared contracts: `fixtures/three-voice-illustrations.json` (9 fixtures) and `fixtures/three-voice-illustrations-species.json` (5 fixtures). The app plan is §6.

Citation and claim-type tags (S, S-ed, S-ex, E, I, P, U): see `source-review.md` §1. **The reference text is the Latin original** (Vienna, 1725), as the project owner decided on 2026-12-12, with Mizler's German translation (Leipzig, 1742) to check readings and Mann's English (1965) for the parts he translates. Translations of the Latin here are our own working paraphrases, not quotations.

## 1. Sources and page map

| Source | Copy | Used for |
|---|---|---|
| Fux, *Gradus ad Parnassum*, Latin, 1725 | archive.org `gradusadparnassu00fuxj_0` (UNC copy): page images and the OCR text (`_djvu.txt`), read in a browser; the Exercise I-III plates also from Mark Gotham's per-page copy of the 1725 edition (`github.com/MarkGotham/species`, `source_pdf/gap_pNNN.pdf`, where file NNN = printed page NNN-8) | Every reading below |
| Mizler's German, 1742 | archive.org `gradusadparnassu00fuxj` (OCR text) | The modes chapter, checked (§4.5) |
| Mann, *The Study of Counterpoint*, 1965 | the project's scan | Mann's figure numbers, and a second reading of the music |

| Topic | 1725 | Mann |
|---|---|---|
| Three voices, note against note: Figs.90-119 | Ex.II L.1, pp.81-93 | pp.71-85 |
| Three voices, ligatures: Figs.135-153 | Ex.II L.4, pp.103-111 | pp.94-103 |
| Three-part writing opens the way to more parts | p.81 | p.71 |
| More than four voices: rules relax as voices are added | p.279 (the book's last page) | pp.138-139 (moved to the end of Part III) |
| The modes in brief, for fugue | Ex.V L.1, pp.143-145 | not translated (in *The Study of Fugue*) |
| The modes in full ("De Modis") | Ex.V L.7, pp.221-231 | not translated |
| First cadence of a fugue on the fifth, in the E mode on the sixth | Ex.V L.2, p.149 | not translated |

The coverage item FUX.5.09 placed the modes chapter "between pp.232 and 239"; it is **pp.221-231**, inside Exercise V, Lesson 7, just before "De variis Fugarum Subjectis" (p.231). Fux announces it at p.143: the matter of the modes is the most intricate of all, so there he explains only what fugue needs and leaves the full account "to the end of the work".

## 2. F1: Fux's shorter three-voice illustrations

### 2.1 Method

Mann numbers every music example, so the gaps in the numbering of Fux's model solutions (Gotham's encoding) are the illustrations. Each was read from the 1725 plate with a small notehead finder (staff lines found by projection, heads by filled-in connected shapes, pitch from the clef), then checked against **Fux's own interval figures printed over the staves**, then against Mann's modern-clef transcription. The clefs in Exercise II are alto, tenor and bass, except where Fux changes them inside an example (Fig.96's second pair: soprano, alto, tenor) or chooses others (Fig.142: soprano, alto, tenor). All three readings agree for every encoded figure; no slip in Mann was found.

The builder is kept in the project files (`punctus/tools/fux-leftovers/f1_build.py`).

### 2.2 The inventory

| Fig. (Mann) | 1725 | What Fux shows | Here |
|---|---|---|---|
| 90 | p.82 | The harmonic triad, one chord | Not encoded: a single chord (the triad rule is `T3.TRIAD.*`) |
| 91 | p.82 | The triad given up where needed: sixth and octave instead of the fifth over a stepwise bass, to avoid successive perfects | `X-FUX3-ILL-FIG91`: clean |
| 92 | p.83 | Joseph's variant with the triad completed; "not wrong", but Fig.91 is more natural and varied (the tenor moves by step) | `X-FUX3-ILL-FIG92`: the tenor's leap shows only as `MEL.LEAP.RECOVERY` (suggestion), which matches Aloys's verdict |
| 93-95 | pp.83-84 | The sixth chord on *mi*: the sixth is the fifth's note moved up an octave; best when *mi* goes to *fa* | Not encoded: single chords and a two-note bass |
| 96 | p.84 | When *mi* leaps instead, it takes the fifth (two two-chord pairs) | `X-FUX3-ILL-FIG96A`, `-FIG96B` (fragments): clean |
| 97 | p.84 | Variety: the tenor's A appears once in Fig.91, twice in Fig.92 | Not encoded: two lines compared, no rule |
| 98, first example | p.85 | Joseph's opening with all voices rising | Already `X-FUX3-FIG98A` (2026-12-10) |
| 98, second example | p.85 | Joseph's second opening: "nothing except" the rising sixths on the downbeats, which sound harsh | `X-FUX3-ILL-FIG98B`: Mann's print was too faint to encode; the 1725 plate is clear. The checker has no rule for the harsh sixths (Q262) |
| 99, 100 | pp.85-86 | Excerpts of Fig.98: the alto and tenor alone (a diminished fifth), and the fifth to octave at the close | Covered by `X-FUX3-FIG98A` |
| 102 | p.87 | Joseph's amendment of Fig.101 bars 7-11 (the bass to the high C by contrary motion), rejected: two like progressions in a row, a unison of tenor and bass, the bass off its staff | `X-FUX3-ILL-FIG102` (Fig.101 with bars 7-11 replaced): the unison and one hidden perfect are suggestions; the run of two and the staff limit are not checked (Q262) |
| 103 | p.88 | Joseph's second try, "even less acceptable": the bass leaps a seventh | `X-FUX3-ILL-FIG103`: `MEL.INTERVAL.FORBIDDEN` (error) |
| 107 | p.90 | The close of Fig.106 (mode on E) | Covered by `X-FUX3-FIG106` |
| 120 | p.96 | Second species: a skipped third saves the fifths | Already `T3S2-FIG120` |
| 135 | p.103 | "Without ligatures": the consonances that Fig.136 delays | `X-FUX3-ILL-FIG135` (bars 2-5; Fux opens the middle voice with a half rest and an E) |
| 136 | p.103 | "With ligatures": the third voice keeps the consonance it would have had without them | `X-FUX3-ILL-FIG136`: clean |
| 137 | p.104 | Ligatures in the bass under fifths on every resolution, approved by the masters | `X-FUX3-ILL-FIG137` (fragment): clean |
| 138 | p.104 | Fig.137 without the ligatures: successive fifths, given as faulty | `X-FUX3-ILL-FIG138`: four `T3.PERFECT.PARALLEL` errors |
| 139, 140 | p.105 | Two-voice ligatures that cannot save two octaves or two fifths | Two-voice examples, outside Part II; the two-voice rules already reject them (`CP4.PERFECT.*`) |
| 142 | p.107 | Over a held bass a ligature may be all dissonance, "even very beautiful" | `X-FUX3-ILL-FIG142`: raised `T3.VERT.DISSONANT` until Q260 (§2.3); now clean in fux-literal, a warning in strict |
| 145 | p.108 | Fig.144's opening done better: the bass enters on the half and the tenor serves as bass for the first bar | `X-FUX3-ILL-FIG145` (Fig.144 with that opening): clean, and the opening-rest suggestion of Fig.144 is gone |
| 152 | p.111 | The opening of Fig.151: hidden fifths between alto and soprano | Covered by `X-FUX3-FIG151` (warning) |
| 153 | p.111 | The remedy: a rest in the alto's first bar | Not encodable yet: no rest in a whole-note voice (Q261) |

So the three-voice chapters now have every multi-voice example of Fux's that carries a point as a fixture, or a stated reason why not.

### 2.3 What the illustrations taught the checker

* **Fig.142 (Q260).** The middle voice's whole notes descend B-E-D-C-B over the held G, so the C is a fourth over the pedal (bar 4). Fux calls the whole example correct, and Mann's note (n.3 p.98) says the consonances and dissonances fall "as in the third species". By the project owner's standing rule (2026-12-08: a Fux figure that raises an error in fux-literal is a bug in the profile), the three-voice species checker now has **`T3S.WHOLE.PEDAL_PASSING`**: when the lower whole-note voice holds its note through three bars and the other whole-note voice passes by step in one direction, their dissonance is reported under this rule instead of `T3.VERT.DISSONANT`. Setting `pedal_passing`: `off` in fux-literal, `warning` in strict. The 80 existing species fixtures are unchanged.
* **Fig.153 (Q261).** A rest in a whole-note voice is outside the species format (the two-voice checkers take the whole-note voice as a cantus with a note in every bar). Fux uses it once, to mend an opening. Left for later.
* **Figs.98B and 102 (Q262).** Three of Aloys's reasons have no rule: rising sixths on downbeats "sound rather harsh"; two hidden perfects in a row; a voice leaving the five lines of its staff. Each is advice rather than a prohibition, and the third depends on Fux's clefs. Default: the lessons say them; no new rules.

## 3. F2: four-voice leftovers

* **Dividing a whole note (FUX.3.04).** The gap register said the editor could not split a whole note into two halves where Fux does so in the ligature and florid species. That was done on 2026-12-12 with Fig.204 (PR 71): **Divide** and **Join** in the four-voice editor, for the whole-note voices in species 4 and 5, judged by `T4.WHOLE.DIVIDED` (`src/editor/four.test.ts`, `tests/e2e/four.spec.ts`). Fux's divided halves are not tied (Figs.191, 193, 195, 197, 202, 203), so "two tied halves" in the register was a slip. `rulebook-four-voice.md` §8 still said dividing was not offered; corrected. The item is **full**.
* **More than four voices (FUX.3.06).** Fux says it twice. Opening the three-voice chapter (p.81; Mann p.71): whoever can write well in three parts finds the way to more parts wide open, since a fourth voice only repeats a note of the triad. Closing the whole book (p.279; Mann pp.138-139, who moves it to the end of Part III): asked whether he will teach writing for more voices, Aloys says illness stops him; but whoever can write a perfect four-part piece has the road to more parts already paved, because **as the number of voices grows, the strictness of the rules is somewhat relaxed** (our paraphrase of *crescente enim vocum copia, de regularum rigore nonnihil remittitur*). There is nothing more to teach from Fux here and nothing to check; a closing paragraph in the four-voice unit covers it. The item becomes **full** as a reading.

## 4. F6: Fux on the modes

### 4.1 What a mode is (pp.143-145)

* Fux uses *modus* for what is commonly called *tonus*, to avoid confusing the mode with the interval of a tone (9:8 and 10:9) (p.143).
* **A mode is a series of intervals within the bounds of an octave, set apart by the different place of its semitones** (p.143). The semitone falls in six different places, so there are **six modes: on D, E, F, G, A and C** (pp.143-144; his first diagram marks the semitones mi-fa in black notes).
* Each mode is bounded by **its fourth and fifth within the octave**, and fugue subjects are kept within these limits (p.144; his second diagram brackets each octave as fifth plus fourth). So if the leading voice leaps a fifth, the following voice answers with a fourth so as not to leave the mode's octave, and the other way round; imitation is not bound by this (p.144). This belongs to fugue (F5); the lesson only names the division.
* A subject proper to one mode fits no other, because the tones and semitones lie differently (p.145, with D: re fa mi re; in E the answer's penultimate note would need a sharp, which the diatonic genus does not admit).

### 4.2 "De Modis" (pp.221-231)

* Treating the modes is like reducing ancient chaos to order: there are nearly as many opinions as authors (p.221). The Greek names (Dorian, Hypodorian, Phrygian, Lydian) came from the styles of different peoples, as one says today an Italian, French or English air; since hardly a shadow of Greek music survives, Fux will not dress modern modes in those foreign names. He discusses instead the moderns who hold **twelve modes**, six authentic and six plagal; some, perhaps led by plainchant, hold eight (p.221).
* **Six species of octave, six principal modes and no more** (p.222, diagram with solmisation). Every other octave one could devise reduces to one of these **as a transposed mode**: it keeps the same semitone places, so the same solmisation; it differs in position, not in kind (pp.222-223).
* **The transpositions** (pp.222-226), each written with its key signature: six for the D mode, two for E ("and some others of little use"), two for F ("others possible with flat or sharp, but little used"), six for G, and lists for A and C. For example the D mode on G with one flat, on A with one sharp, on E with two sharps; the E mode on A with one flat and on B with one sharp; the F mode on G with two sharps and on C with one sharp.
* **Authentic and plagal** (pp.226-227). The octave divides harmonically (fifth below, fourth above) or arithmetically (fourth below, fifth above) (Book I; Mann's appendix pp.139-141 explains the two divisions). The harmonic division makes the authentic mode, the arithmetic the plagal, hence twelve. But Fux asks whether Zarlino's plagal scales really come from the arithmetic division; if they do, only **five** plagals exist, because the octave on F cannot be divided arithmetically: its fourth at the bottom, F to B, is a tritone (p.227).
* **The authors disagree** (pp.227-230). Zarlino gives authentic and plagal the same beginning, end and cadences, the plagal only lying lower; Bononcini wants plagal subjects to descend to the fourth; Berardi distinguishes them by name only, and even writes his authentic lower than his plagal. Fux reprints a whole piece Berardi gives for the E mode whose entries and final cadence fit the A mode better, and says he could cite many pieces by Palestrina showing that even he cared little for the matter.
* **Fux's advice** (p.230), given "not as a precept but as counsel": **set the plagals aside; use the six modes D, E, F, G, A, C with their transpositions**, moving freely through the intervals proper to the mode and those friendly to it. A composition worked out by the rules of harmony, ranging widely and full of grace, is authentic enough; one without these is all too plagal.
* For writing on plainchant the plagals are not needed either: it is enough to respect the intonations and church modes, which one learns from the choir (p.231).
* **Order and names** (p.231). Zarlino and others of his time counted C ("or Dorian") as the first mode; nearly all later practitioners put first the D mode, "once called Phrygian". Fux has shown that six modes exist; which comes first matters little, and the student may call them by the customary names.

### 4.3 Which cadences belong (p.149, and the species)

In the two-part fugue Fux makes the **first cadence on the fifth** of the mode, except in the **E mode, where it falls on the sixth (C)**: a cadence on B would need a major third (D sharp), too foreign to the mode, and the mi-against-fa that follows with the F would offend the ear (p.149). In the G mode a second cadence needing two or three sharps "departs too far from the nature of the mode" and suits a transposed mode better (p.151). The species already teach the final cadence in each mode, with the E mode's unusual close (Mann p.81, Figs.106-107; `CP1.MODE.*`, `CP1.CAD.*`).

### 4.4 What Punctus already has

The rules that keep a line in its mode are checked in every species (`CP1.MODE.CHROMATIC`, `CP1.MODE.FICTA_NONCADENTIAL`, the cadence rules), the cantus library gives each cantus its final (`frame: { kind: "mode", final, transposition }`), and lesson 3.1 says a cantus begins and ends on the final of its mode. What is missing is the chapter itself: what a mode is, why six, the fifth and fourth, transposition, and why Fux sets the plagals aside.

### 4.5 Mizler's reading

Mizler (1742; the modes at p.159 by his index) follows the Latin closely: the advice to set the plagals aside and use the six modes with their transpositions, the choir for plainchant, and the order of the modes. In a footnote he says Fux "surely erred" in calling C the Dorian and D the Phrygian, since C is Ionian and D Dorian. Fux is reporting Zarlino, who did renumber and rename the modes with C first in his later writings; Mizler corrects to the Glarean names, which are the ones in use. The lesson uses Fux's letter names with the customary Glarean names in passing (Q263).

## 5. Open questions (Q260-Q265)

| ID | Question | Evidence | Current default | Recommendation |
|---|---|---|---|---|
| Q260 | Is a whole-note voice's passing dissonance over a pedal allowed? | Fig.142 (p.107; Mann pp.98-99, n.3) | `T3S.WHOLE.PEDAL_PASSING`: off in fux-literal, warning in strict | Keep (the standing rule for Fux's figures) |
| Q261 | A rest in a whole-note voice (Fig.153)? | Fux uses it once, to mend Fig.151's opening (p.111) | Not supported; Fig.153 not encoded | Later, only if exercises need it |
| Q262 | Check Fux's further reasons in Figs.98B and 102 (harsh rising sixths, two hidden perfects in a row, a voice off its staff)? | pp.85-88; advice, not prohibitions | No rules; the lessons say them | Keep |
| Q263 | What names does the modes lesson use? | Fux p.231: order and names matter little; Mizler's footnote | "The mode on D" etc., with Dorian, Phrygian, Lydian, Mixolydian, Aeolian, Ionian in passing | Keep |
| Q264 | Check authentic and plagal ranges? | Fux p.230 sets the plagals aside | No check; the lesson explains the division and Fux's advice | Keep |
| Q265 | Which transpositions does "Name the mode" ask? | Fux pp.222-226 list transpositions with up to three sharps or flats | Untransposed modes and transpositions with one or two sharps or flats | Keep |

## 6. In the app

1. **Fixtures.** The two new files join the oracle (`npm run oracle`) now; the app PR adds TypeScript parity tests for both, and ports `T3S.WHOLE.PEDAL_PASSING` (with its rule-selector row under three voices, fourth species).
2. **Lesson 3.3 "The modes"** (Unit 3, Course A), after the cantus lessons: a mode as an octave with its semitones in a fixed place; the six modes, each as a one-voice example; the fifth and fourth; transposition by key signature (the D mode on G with one flat); authentic and plagal, and Fux's advice; the E mode's cadence. Sources cite the 1725 pages.
3. **Drill "Name the mode"**: a scale or one of the library's cantus firmi, untransposed or transposed (Q265); the student picks the mode by its final and semitones. Answers are computed from the notes, so the tests can check every question.
4. **Illustrations in the lessons.** Lesson 13.1 shows Figs.91 and 96, lesson 13.4 Figs.135-138 and 142, each judged by the tests like the other lesson examples.
5. **Closing paragraph in lesson 15.6**: more than four voices (§3).
6. **Coverage matrix**: FUX.2.07, FUX.3.04, FUX.3.06 and FUX.5.09 become full, with the pages corrected as in §1.
