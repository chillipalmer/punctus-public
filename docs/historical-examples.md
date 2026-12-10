# Historical worked examples

Completed two-voice exercises from the old treatises: a cantus with a counterpoint written by the
author as a model. They are fixtures (so the rules are tested against real music) and model
solutions in the app (shown beside an exercise on the same cantus, species and position). The
survey that chose them is `cantus-sources.md` §5. Fux's own figures came first (`cantus-sources.md`
§3B); this document covers the rest, starting with Cherubini.

Every example is read from the page images, never from memory, and checked against the author's
printed interval figures where he gives them. Examples from books still in copyright (Salzer and
Schachter, Jeppesen, Gauldin) are kept as private fixtures in the project folder and never enter
this repository.

Since 2026-12-09 the profiles accept the masters' recurring exceptions as named settings
(`rule-profile-comparison.md` §10): under `salzer-schachter`, a rising major sixth, an opening
unison left by a skip, two passing dissonances in a row in third species and the leading-tone
cadence that leaps up a fourth to the final. The notes below still describe each author's practice;
where they mention one of these, the fixture no longer reports it (see the fixture files'
changelogs). Examples judged by strict (Albrechtsberger, Bellermann) keep their findings, since the
Fux profiles are unchanged.

## 1. Status

| Source | Examples | Style | Where | Status |
|---|---|---|---|---|
| Fux, *Gradus* (1725) | 45 figures, species 1–5 | Modal | `X-FUX-FIG*`, `MODELS` | In the app since 2026-12-08 |
| Cherubini, *Treatise* (Clarke tr. 1854), pp.11–20 | 10 lessons: five orders, subject above and below | Major (C) | `X-CHE-*`, `CHERUBINI_MODELS` | This document, §3 |
| Prout, *Counterpoint: Strict and Free* (1890), §§134–316 | 50 worked examples, judged by `prout`: first species complete (24), second species complete (8), three against one complete (4), fourth species in two parts complete (8), fifth species in common time complete (4), two of the third | Major and minor | `X-PROUT-*`, `PROUT_MODELS` (38) | This document, §4 |
| Dubois, *Traité de contrepoint et de fugue* (1901), pp.10–21 | 18 worked examples: first species (6, on Cherubini's second subject), second (1), third (4), fourth (4), fifth (3) | Major and minor | `X-DUBOIS-*`, `DUBOIS_MODELS` (15) | This document, §5 |
| Lehmann, *A Treatise on Simple Counterpoint in Forty Lessons* (Schirmer), Lessons I–IX | 5 worked examples, one per species (Figs.6, 17, 41, 62, 78), and 7 exercise subjects | Major and minor | `X-LEHMANN-*`; library `lehmann-*` | This document, §6 |
| Schenker, *Kontrapunkt* I (1910), his own settings in the task lists | 11: first species (4), second (4), 3:1 (1), fourth (2) | Major and minor on his own cantus; modal on Fux's D cantus | `X-SCHENKER-*`, `SCHENKER_MODELS` (10); library `schenker-major-1` | This document, §7 |
| Kitson, *The Art of Counterpoint* (1907), pp.28–100 | 19: first species (5), second (6), fourth (5), fifth (3) | Major and minor | `X-KITSON-*`, `KITSON_MODELS` (11); library `kitson-*` (9) | This document, §8 |
| Albrechtsberger, *Gründliche Anweisung zur Composition* (1790), from Schenker's reprints | 14: first species (3), second (5, one of them 3:1), third (2), fourth (4) | Modal (C; E minor transposed to A) | `X-ALBRECHTSBERGER-*`, `ALBRECHTSBERGER_MODELS` (8); library `albrechtsberger-c` | This document, §9 |
| Bellermann, *Der Contrapunct*, from Schenker's reprints | 4: second species (2), fourth (2), on Fux's D cantus | Modal | `X-BELLERMANN-*`, `BELLERMANN_MODELS` (4) | This document, §9 |

## 2. Modal and major/minor examples (the project owner's rule, 2026-12-09)

Species counterpoint can be taught in the modes (Fux, Jeppesen) or in major and minor keys
(Cherubini, Salzer and Schachter, Kennan). Mixing them in one exercise would mix two styles, so:

* Every library cantus and every historical example is tagged **modal** or **tonal** (major or
  minor). `CantusEntry.style` in `src/library/cantus.ts`; the fixtures of a tonal example carry
  `"style": "tonal"` and its key.
* Each profile offers only the cantus of its style. A profile's `appliesTo.frames` says which:
  `"mode"` admits the modal cantus, `"key"` the tonal ones (`profileStyles`, `libraryFor`).
  * strict-fux-2v, fux-literal, renaissance-vocal and gran-lectures: modal only.
  * salzer-schachter: both (they teach in major and minor and allow the modes, S&S p.10).
  * kennan-tonal-1to1 and prout: tonal only.
* A tonal example is never judged by a modal profile. Its fixtures name salzer-schachter (first
  species: the profile's settings as params, as for the other S&S fixtures), and the app shows its
  model with that profile. Prout's own examples name `prout` instead (since 2026-12-10).
* `LIBRARY` keeps the modal cantus that the modal lessons, the generator and Fux's models are built
  on; `TONAL_LIBRARY` holds the tonal ones. The exercise picker lists a tonal cantus under
  "Historical, major and minor" when the chosen profile admits it, and hides "Generate a new cantus"
  when the profile admits no modal cantus (the generator writes modal cantus only).
* Until tonal frames exist (Phase 7), a tonal exercise is analysed with its tonic as the final, as
  the salzer-schachter fixtures already are. So the rules that speak of "the mode" still apply: a
  sharp outside the cadence is a warning (CP1.MODE.FICTA_NONCADENTIAL) and a chromatic note an error
  (CP1.MODE.CHROMATIC). Those findings in §3 are limits of the modal frame, not faults of
  Cherubini's. The `prout` profile's `key_raised_degrees` treats the raised sixth and seventh above
  the tonic as scale notes instead.
* A tonal cantus is not held to the modal cantus rules (Cherubini's subjects repeat a note and touch
  their climax twice); it must still be solvable above and below under its profile
  (`src/library/historical.test.ts`).

## 3. Cherubini's model lessons

Cherubini, *Cours de contrepoint et de fugue* (1835), in Clarke's English translation (Novello,
1854): public domain (`cantus-sources.md` §1). The project's scan is upload 38ec5c03 (PDF page N =
printed page N+6). After each order's rules Cherubini prints "an example of a lesson in the present
order", once with the subject in the bass and once with it above. Four subjects, all in C major
(library ids `cherubini-s1` to `cherubini-s4`):

| Subject | Notes (as in the library) | Used in |
|---|---|---|
| 1 | C4 F4 E4 A3 D4 E4 F4 E4 C4 G4 F♯4 A4 G4 G4 E4 F4 D4 C4 | Ex.29 (first order) |
| 2 | C4 E4 D4 G4 E4 A4 G4 F4 E4 A4 F4 D4 C4 | Ex.48 (second), Ex.61 (third) |
| 3 | C4 D4 E4 F4 D4 E4 C4 B3 D4 B3 C4 D4 E4 F4 D4 E4 D4 C4 | Ex.75 (fourth) |
| 4 | C4 F4 D4 G4 E4 A4 G4 F4 G4 E4 F4 D4 E4 F4 E4 D4 C4 | Ex.80 (fifth) |

Each subject is printed in the bass (C3) for setting A and an octave or two higher for setting B,
in the clef of the moment (soprano, alto, tenor or treble); the fixtures keep the printed octaves.

**How they were read.** The 400-dpi page images were annotated with the name of every staff
position, found from the staff lines of each system separately (the scan is slightly skewed), and
each note was read against them. Ex.29 prints Cherubini's interval figures under both settings;
the transcription gives the same figures in all 36 bars. The later lessons print no figures; there
every vertical interval was checked for sense (a dissonance must be a passing note, a suspension or
a licence Cherubini names), and every spot the rules mark was read again from the image.

| Fixture | Page | Setting | What the salzer-schachter rules make of it |
|---|---|---|---|
| X-CHE-EX29A | p.11 | subject in bass | No error. Two wide spacings (warnings) |
| X-CHE-EX29B | p.11 | subject above (soprano clef) | No error or warning |
| X-CHE-EX48A | p.15 | subject in bass | **Errors**: bar 3 an upper neighbour (C5 over D3); bar 10 an accented fourth, the spot Cherubini marks with an asterisk and defends: "this method may be employed" against his Rule X (p.15) |
| X-CHE-EX48B | p.15 | subject above (alto clef) | No error. A seventh outlined (warning) |
| X-CHE-EX61A | p.17 | subject in bass | Bar 9 (C5 B♭4 A4 G4 over E3) fills a fourth with two passing dissonances, accepted since 2026-12-09 (`double_passing`). Warnings: F♯ outside the cadence, B and B♭ near each other, leaps in a row |
| X-CHE-EX61B | p.17 | subject above (alto clef) | No error. Warnings: a range of 19 semitones, F♯ outside the cadence, leaps not recovered |
| X-CHE-EX75A | p.18 | subject in bass | No error. F♯ outside the cadence, a tritone outline |
| X-CHE-EX75B | p.19 | subject above (treble), counterpoint in tenor clef | No error. F♯ outside the cadence, four weak-beat fifths in a row. Cherubini breaks the syncopation twice (bars 2–3, 9–10) |
| X-CHE-EX80A | p.19 | subject in bass | No error. F♯ outside the cadence, B and B♭ near each other |
| X-CHE-EX80B | p.20 | subject in alto clef, counterpoint in tenor clef | **Error**: bar 8 D♯4, chromatic in the modal frame (§2). In this setting Cherubini sharpens the subject's F in bar 8 (F♯4, printed), so the model's cantus differs from the library's there (`cfAltered`) |

Readings to re-check if a question arises: Ex.61B bar 5 third quarter (A3, possibly B3) and bar 8
first quarter (D4, possibly E4); Ex.80A bar 4 last quarter (F4, close to G4 on the image).

The full working transcription, bar by bar with the clefs, is kept with the project's files
(`punctus/transcriptions/cherubini.md`).

## 4. Prout's worked examples

Ebenezer Prout, *Counterpoint: Strict and Free* (Augener, London 1890), read from the page images
of the Cornell copy on archive.org (`cu31924021789650`; the leaf number is the page number plus
three). Prout prints a chord figure under every bar (Ia, VIb, ...), which gives the bass of each
chord, and each reading was checked against it. In first species every interval must be a
consonance, and in second species every accented one, so a misread note would show up as a
dissonance; none did.

**Keys.** Prout writes each subject in the key that suits the voices (G major for the treble,
D major for the alto, G, D and C minor, and so on). The fixtures and the library hold every
example transposed to C major or A minor, keeping each voice in its register; each fixture's
description names the key Prout wrote it in.

**Subjects.**

| Library id | Notes (as in the library) | Prout | Used in |
|---|---|---|---|
| `prout-major-1` | C4 E4 A4 G4 F4 E4 D4 C4 | §133 p.64 | §§134–145 (first species), §§239–240 (3:1), §§231, 233 (third) |
| (fixtures only) | E4 A3 D4 C4 F4 E4 D4 C4 G♯3 A3 | §147 p.68 | §§148–159 (first species) |
| `prout-major-2` | C4 G4 E4 A4 F4 E4 D4 C4 | §189 p.82 | §§190–193 (second species), §§268–271 (fourth), §§312, 314 (fifth) |
| `prout-minor-2` | A3 E4 C4 F4 D4 C4 B3 A3 | §194 p.84 | §§195–198 (second species, in minims and crotchets), §§241–242 (3:1) |
| `prout-minor-3` | A3 B3 C4 D4 E4 C4 B3 A3 | §273 p.109 | §§274–277 (fourth species; C, G and E minor), §§315–316 (fifth; C and G minor) |

His first minor subject begins on the dominant and ends leading note to tonic in the subject
itself, "the less usual form of cadence" (§147). Until 2026-12-10 the examples were judged by
`salzer-schachter`, whose cadence rule expects the cantus to end on the second degree, so the
subject stayed out of the library and its twelve settings are fixtures only.

**Judged by the `prout` profile** (since 2026-12-10, rule-profile-comparison.md §12). All fifty
settings pass with no error. Under `salzer-schachter` they had about sixty, nearly all where
Prout allows what that profile does not; each became a named setting of the new profile:

- Openings on a third or fifth over the tonic (§§140, 141, 151): X-PROUT-140, 141, 148, 150,
  153, 156, 193, 197, 269, 315 (`open_tonic_chord`).
- Diminished fifths that turn back inside the interval (§19): X-PROUT-145 bar 4, 151 and 155
  bar 6, 190 bar 7, 197 bar 5, 198 bar 7 (`dim_leap_return`); falling sixths (§17): X-PROUT-135,
  143, 148, 149, 158, 241 bar 6 (`minor_sixth_down`, `major_sixth_down`).
- The cadence of his first minor subject, 7-1 in the subject (§§120–122; X-PROUT-148 to 159,
  `cantus_lt_close`), and the bass leaping from the dominant to the tonic (X-PROUT-152, 314, 316;
  `cadence_bass_dominant`).
- In second species the auxiliary note (§171; X-PROUT-191 and 196 bar 4) and the passing note
  left by a third (§165; X-PROUT-198 bar 5): `dissonant_neighbour`, `passing_leap_third`.
- In three against one (§§239–242, `ratio` [3, 1]) auxiliary and changing notes (§237):
  X-PROUT-239 bar 5, 240 bar 1, 241 bars 2 and 4, 242 bars 2 and 5 (`changing_notes`).
- In fourth and fifth species the leading-note suspension resolving upward (§255; X-PROUT-270,
  271, 274, 275, 277, 314 bar 3; `lt_suspension_up`), the inverted ninth "possible" in §277
  (bar 5, now a warning), and in X-PROUT-316 bar 5 four running quavers on the second half
  (§§304–305, `four_eighths`).
- The raised sixth and seventh of the minor key are no longer ficta warnings (`key_raised_degrees`).

What is left are warnings and suggestions about the line (leaps not recovered, dissonant or
tritone outlines, simultaneous leaps, wide spacing, the leading tone reached by a skip up), which
Prout's harmonic view does not address in the same terms. X-PROUT-231 and 233 use Prout's
changing-note figures (A G B A, F♯ G E F♯), which the third-species rules already accepted. He
twice breaks the syncopation on purpose (§269 bar 6, §277 bar 4), which the fourth-species rules
report as findings.

**Reading notes for 3:1.** Several counterpoints are in C clefs: §239 alto, §240 and §241 tenor,
§242 alto. §241 is in G minor (two flats; the B♭ of the signature sits low and is easy to miss)
and §242 in C minor, where the A♮ in bar 2 is Prout's raised sixth used as an auxiliary note.

**Reading notes for fifth species.** §312's subject is in the tenor clef, §314's in the alto
with the counterpoint in the bass clef, §315's counterpoint in the alto clef. Ties from a half
note at the top of a staff sit just above the system and are easy to cut off a crop: §315 bar 1
is tied into bar 2. In §315 bar 4 a mark between the D and the C looks like a note head, but the
bar is full without it and Prout's text says nothing of it, so it is read as a blot.

**Not yet encoded.** §§234–235 (third species in quavers on a minor subject), §§245–247 (six and eight to one, which the app does not have), fourth species
in three against one (§§284–287, which the app does not have) and fifth species in triple time over
a dotted subject (§§317–318, which the app does not have).

The working transcription, in Prout's own keys, is kept with the project's files
(`punctus/transcriptions/prout_data.py`).

## 5. Dubois's worked examples

Théodore Dubois, *Traité de contrepoint et de fugue* (Heugel, Paris 1901), read from the page
images on archive.org (`traitdecontrep00dub`; the page image number is the printed page plus
13). Dubois works each species in two parts on a few given chants, subject below and above, in
several keys and clefs (soprano, alto and tenor clefs as well as treble and bass). As for Prout,
every example is held transposed to C major or A minor, and each fixture's description names
the key Dubois wrote it in.

**Subjects.**

| Library id | Notes (as in the library) | Dubois | Used in |
|---|---|---|---|
| `cherubini-s2` | C4 E4 D4 G4 E4 A4 G4 F4 E4 A4 F4 D4 C4 | p.10 | 1A–1F (first species, in C, G, B♭, E♭ and A major) |
| (fixtures only) | modulating subject in D major (sharpened fourth and fifth) | p.12 | 2A (second species) |
| (fixtures only) | modulating subject in F major | p.15 | 3A, 3B (third species) |
| `dubois-minor-1` | A3 G♯3 A3 C4 D4 E4 C4 B3 C4 F4 D4 E4 D4 C4 B3 A3 | p.15 | 3C (D minor), 3D (G minor) |
| `dubois-major-1` | C4 D4 E4 F4 G4 A4 D4 G4 E4 A4 G4 F4 E4 D4 C4 | p.18 | 4A, 4B |
| `dubois-minor-2` | A3 D4 B3 C4 B3 E4 D4 B3 G3 A3 B3 C4 B3 A3 | p.18 | 4C (D minor), 4D (C minor) |
| `dubois-major-2` | C4 A3 B3 C4 D4 G3 A3 B3 E4 D4 C4 | p.21 | 5A (F major), 5B |
| `dubois-major-3` | C4 D4 E4 F4 D4 E4 C4 B3 D4 E4 F4 D4 E4 D4 C4 | p.21 | 5C |

His first-species subject is Cherubini's second subject (Treatise Ex.48), so his six settings
are shown beside Cherubini's own on the same exercise. The subjects of pp.12 and 15 modulate
(they carry the raised fourth of the key), so they are not offered as exercises and their
settings are fixtures only.

**What the salzer-schachter rules make of them.** Eleven of the eighteen are clean. The rest:

- First species: 1D and 1F leave the opening unison by a skip (accepted since 2026-12-09), and
  1F falls a minor sixth in bar 3.
- Second species: 2A bar 19 has a lower neighbour on the weak half, which S&S do not allow.
- Third species: 3A bars 8 and 12 and 3C bar 8 hold two passing dissonances in a row. Each was
  checked again on the scan (for example G over C♯ in 3A). In 3D the bass takes the leading tone
  on the third quarter and leaps up from the dominant to the tonic at the close. Both are accepted
  since 2026-12-09 (`double_passing`, `cadence_lt_leap`).
- Fourth and fifth species: all clean.

**Reading notes.** In 3D the counterpoint is in the tenor clef; in 5A in the soprano clef; in
5B the subject is in the tenor clef above a bass-clef counterpoint; in 5C the counterpoint is in
the tenor clef. Page 18's fourth-species examples are printed on three staves, with a second
counterpoint offered as an alternative ("ou"); the first is encoded.

**Not yet encoded.** The other second-species settings on p.12 (the second half of system 2 and
systems 3–6), and the last fifth-species setting on p.21 (systems 5–6, C minor), whose
counterpoint clef could not be settled from the scan: no reading made its strong beats
consonant. Pages 22 onward (three and four parts) wait for the app's three- and four-voice
stage.

The working transcription, in Dubois's own keys, is kept with the project's files
(`punctus/transcriptions/dubois_data.py`).

## 6. Lehmann's worked examples and exercise subjects

Friedrich J. Lehmann, *A Treatise on Simple Counterpoint in Forty Lessons* (Schirmer), read from
the figure images of Project Gutenberg ebook 16342 (public domain in the US, UK and EU; the
project owner's rule, `cantus-sources.md` §1). Page numbers are the book's, from the ebook's page
markers. The figures are small (about 3.5 pixels per staff step), so each note was settled from
the rows of ink between the staff lines, not by eye alone.

**Worked examples.** Lehmann opens each two-part species with one short worked example on a
cantus. All five are fixtures, judged by salzer-schachter and transposed to C major or A minor.
Their subjects are short demonstrations, not exercise subjects, so they are not in the library and
the examples are not shown as model solutions.

| Fixture | Figure | Species | Key | What the rules make of it |
|---|---|---|---|---|
| X-LEHMANN-FIG6 | Fig.6 p.3 | First | C major | A leap of a diminished fifth (bars 2–3), which Lehmann allows ("all major, minor, perfect and diminished intervals") |
| X-LEHMANN-FIG17 | Fig.17 p.6 | Second | C major | Opens on a tenth after a half rest, which Lehmann allows ("any consonance") |
| X-LEHMANN-FIG41 | Fig.41 p.11 | Third (counterpoint below) | E major | Two passing dissonances in bar 4, accepted since 2026-12-09 |
| X-LEHMANN-FIG62 | Fig.62 p.17 | Fourth | A minor | Clean |
| X-LEHMANN-FIG78 | Fig.78 p.22 | Fifth | C major | Opens on a tenth after a half rest |

**Exercise subjects.** The canti firmi he gives for the two-part exercises are in the library,
offered by the major/minor profiles:

| Library id | Notes (as in the library) | Lehmann |
|---|---|---|
| `lehmann-major-1` | C4 D4 F4 E4 G4 F4 E4 D4 C4 | Fig.16a p.5; Fig.61b p.17 (in 3/2) |
| `lehmann-major-2` | C4 E4 D4 G4 E4 A4 G4 F4 E4 C4 F4 D4 C4 | Fig.33b p.9, F major |
| `lehmann-major-3` | C4 D4 E4 A4 G4 C4 F4 D4 C4 | Fig.54 p.15, B♭ major |
| `lehmann-major-4` | C4 D4 E4 F4 G4 A4 D4 F4 E4 D4 C4 | Fig.70 p.19, E♭ major |
| `lehmann-major-5` | C4 E4 D4 G4 E4 F4 E4 D4 C4 | Fig.72a p.20, F major |
| `lehmann-minor-1` | A3 C4 B3 A3 D4 C4 E4 D4 C4 B3 A3 | Fig.16b p.5 and Fig.83b p.24, D minor |
| `lehmann-minor-2` | A3 F3 G3 F3 D3 D4 C4 A3 B3 A3 | Fig.33a p.9 and Fig.72b p.20 (in 3/2), E minor |

Two subjects are left out: Fig.61a (A minor, A4 G♯4 A4 E4 G♮4 E4 A4 G4 C4 D4 E4 G♯4 A4) and
Fig.83a (B♭ major, ending A3 B♭3). Both end leading note to tonic in the subject itself, like
Prout's first minor subject (§4), and the salzer-schachter cadence rule then admits no setting.

**Not encoded.** Fig.31 (three notes against one in 3/2), which is too small at the ebook's
resolution to settle the counterpoint; the six-to-one figure (Fig.52); the cadence and rule
figures, which are fragments; the exercises with both parts free (Lessons III, V, X), which have
no cantus; and Lessons XI onward (three and four parts).

The working transcription is kept with the project's files
(`punctus/transcriptions/lehmann_data.py`).

## 7. Schenker's own settings

Heinrich Schenker, *Kontrapunkt* I: *Cantus firmus und zweistimmiger Satz* (Universal Edition,
1910), read from the page images on archive.org (`kontrapunkt21sche`; the page image number is
the printed page plus 46). Each species chapter ends with a list of tasks ("Aufgaben"): settings
by Fux, Albrechtsberger, Cherubini and Bellermann, then his own, marked "H. Sch.". Only his own
are encoded here. The others are the next sources on the list (Albrechtsberger, Bellermann) or
are already in (Fux, Cherubini). He prints interval figures under first-species and
fourth-species settings, and every note read was checked against them.

| Fixture | Page | Species | Cantus | Notes |
|---|---|---|---|---|
| X-SCHENKER-1-9, 1-10 | p.235 | First, above and below | his own, C major | Clean |
| X-SCHENKER-1-11, 1-12 | p.236 | First, above and below | Fux's D cantus (`fux-d`) | Clean |
| X-SCHENKER-2-16, 2-17 | p.295 | Second, above and below | his own, C major | Clean |
| X-SCHENKER-2-18, 2-19 | p.296 | Second, above and below | Fux's D cantus | Clean; 2-18 mixes B♭ and B♮ (a warning) |
| X-SCHENKER-2-20 | p.296 | 3:1 below (3/4 over dotted halves) | his own, D minor (transposed to A minor) | A falling major sixth in bar 13 |
| X-SCHENKER-4-12, 4-13 | p.398 | Fourth, above and below | his own, C major | Clean; checked against his figures |

His C-major cantus (C4 D4 F4 E4 F4 G4 A4 G4 E4 D4 C4) is in the library as `schenker-major-1`.
The ten settings on it and on Fux's D cantus are shown as model solutions, judged by the
salzer-schachter profile (Salzer and Schachter follow Schenker). His settings on Fux's cantus
are modal fixtures; the rest are tonal.

**Reading notes.** His soprano and alto staves use the treble clef and the tenor the bass clef.
In first species he ties a note held across the bar (1-9 bars 2-3, 1-10 bars 8-9, 1-11 and 1-12
bars 1-2); the fixtures repeat the note. The final D of 2-19 is printed low on its ledger line,
and is read as D because no other note can close the exercise.

**Not yet encoded.** His third-species settings (tasks 8-9, pp.329-330) and his fifth-species
setting (task 10, p.443). They are dense quarter-note writing that needs a slower reading pass.

The working transcription is kept with the project's files
(`punctus/transcriptions/schenker_data.py`).


## 8. Kitson's worked examples

C. H. Kitson, *The Art of Counterpoint and its Application as a Decorative Principle* (Oxford:
Clarendon Press, 1907), read from the page images on archive.org (`artofcounterpoin00kitsuoft`;
the page image number is the printed page plus 10). Each species chapter ends with "Examples"
in major and minor keys, written in his own tonal manner: he prints Roman-numeral chord labels
under the first-species and second-species settings, and every note read there was checked
against them. Two settings use the cantus set at the Cambridge Mus.B. examination of May 1904,
which he prints with permission; it is in the 1907 book, so it is public domain with the rest.

| Fixture | Page | Species | Cantus | Notes |
|---|---|---|---|---|
| X-KITSON-1A | p.28 | First, below | his own, C major | Falling diminished fifth in the bass (his) |
| X-KITSON-1B | p.28 | First, above | his own, C major | A falling minor sixth in bars 11-12 |
| X-KITSON-1C | pp.28-29 | First, below | his own, C minor | No error; repeated D in the cantus |
| X-KITSON-1D | p.29 | First, above | his own, A minor | Opens on a unison, left by a skip |
| X-KITSON-1E | p.29 | First, above | his own, E minor, modulating | Fixture only; a rising major sixth |
| X-KITSON-2A, 2B | p.47 | Second, above and below | his own, C major | A lower neighbour on a weak half in each |
| X-KITSON-2C | pp.47-48 | Second, above | his own, A minor, modulating | Fixture only |
| X-KITSON-2D | p.48 | Second, below | his own, D major | No error |
| X-KITSON-2E | p.48 | Second, below | Cambridge 1904, C major | No error |
| X-KITSON-2F | p.49 | Second, below | his own, F-sharp minor, modulating | Fixture only; the cantus ends on the third |
| X-KITSON-4A | p.84 | Fourth, above | Cambridge 1904 | No error; one broken syncopation, as he marks it |
| X-KITSON-4B | p.85 | Fourth, below | his own, C major | No error |
| X-KITSON-4C, 4D | p.85 | Fourth, above and below | his own, A minor | No error |
| X-KITSON-4E | p.86 | Fourth, below | his own, G minor | No error |
| X-KITSON-5A | pp.99-100 | Fifth, above | his own, E-flat major | No error |
| X-KITSON-5B, 5C | p.100 | Fifth, above (two registers) | the same cantus in E-flat minor | No error |

Nine of his subjects are in the library (`kitson-major-1` to `kitson-major-6`, the last but one
being the Cambridge subject, and `kitson-minor-1` to `kitson-minor-3`), and the eleven settings
on them are shown as model solutions, judged by the salzer-schachter profile. The rest are
fixtures only: their settings modulate (1E, 2C, 2F), the cantus repeats a note (1C), ends on the
third (2F), opens on the dominant (1D), or fails the cantus rules (1A, 4B, 4D).

**Reading notes.** He changes clefs freely: the counterpoint or cantus may be in the alto or the
tenor clef, and the clef was settled each time by the chord labels. He writes E-flat minor with a
five-flat signature and marks the raised sixth and seventh; the fixtures keep his accidentals. In
fifth species he writes 2/2 with eighths in pairs on the second or fourth quarter.

**Not yet encoded.** The remaining fifth-species examples (F major, pp.100-101, and the F minor
pair, pp.101-102), the triple-time examples (pp.104-109), and his third-species illustrations,
which are short fragments rather than full settings.

The working transcription is kept with the project's files
(`punctus/transcriptions/kitson_data.py`).

## 9. Albrechtsberger's and Bellermann's settings

Schenker's task lists in *Kontrapunkt* I (1910) reprint settings by Albrechtsberger
(*Gründliche Anweisung zur Composition*, Leipzig 1790) and by Bellermann (*Der Contrapunct*) in
modern treble and bass clefs, citing each by page ("S."). They were read from those reprints
(archive.org `kontrapunkt21sche`), and the Albrechtsberger settings were checked against the 1790
print itself (archive.org `10990078bsb`; page image = page + 7), which is in C clefs and adds
interval figures under the fourth-species settings. Both authors are modal in the project's sense
(§2), so the fixtures carry no style and are judged by the default strict profile; the models are
shown with the modal exercises.

| Fixture | 1790 page | Schenker | Species | What strict makes of it |
|---|---|---|---|---|
| X-ALBRECHTSBERGER-30 | p.30 | p.235, task 6 | First, below the C cantus | A rising major sixth (bars 6-7) |
| X-ALBRECHTSBERGER-32A, 32B | p.32 | p.235, task 7 | First, above and below, E minor | Fixtures only. 32A: the diminished fourth near the end that Schenker remarks on; 32B: opens on a unison left by a skip |
| X-ALBRECHTSBERGER-42A, 42B | p.42 | p.293, tasks 7-8 | Second, above and below | 42A: F repeated across bars 2-3, a rising major sixth (bars 12-13); 42B: no error (the alto crosses the cantus in bars 6-7) |
| X-ALBRECHTSBERGER-43A, 43B | p.43 | p.293, tasks 9-10 | Second, above and below, E minor | Fixtures only. 43A: a rising major sixth (bar 9); 43B: no error |
| X-ALBRECHTSBERGER-70 | p.70 | p.294, task 11 | 3:1, above the cantus in the tenor | A rising major sixth, a dissonance on the third beat (bar 10) |
| X-ALBRECHTSBERGER-52A, 52B | p.52 | pp.328-329, tasks 5-6 | Third, above and below | 52A: a fourth on the third quarter (bar 4), a rising sixth (bars 6-7), a dissonance leapt to in bar 8, where Schenker marks fifths on the downbeats of bars 8 and 9; 52B: two dissonant neighbours (bars 6, 9) |
| X-ALBRECHTSBERGER-62A, 62B | p.62 | pp.394-395, tasks 5-6 | Fourth, above and below | 62A: the diminished fifth in bar 10 resolves up, his first "NB."; 62B: no error |
| X-ALBRECHTSBERGER-63A, 63B | p.63 (Schenker: "S.68") | pp.395-396, tasks 7-8 | Fourth, above and below, E minor | Fixtures only; no error |
| X-BELLERMANN-154A, 154B | — | p.295, tasks 14-15 | Second, on Fux's D cantus | 154A: no error; 154B: an accented fifth approached directly (bars 4-5) |
| X-BELLERMANN-176A, 176B | — | p.397, tasks 10-11 | Fourth, on Fux's D cantus | No error |

Albrechtsberger's C cantus (C A D B C E F G A B C E D C) is in the library as
`albrechtsberger-c`, written in the tenor octave as on pp.52 and 70; the settings with it in the
soprano are the same cantus an octave higher. His E-minor cantus (p.32, reused on pp.43 and 63)
is transposed to A for the fixtures, since the app's modal frame has no final E with F-sharp; it
is not in the library, because its high E comes twice and the cantus rules reject a double
climax. So the six E-minor settings are fixtures only.

**Reading notes.** Albrechtsberger's interval figures (pp.42, 43, 62, 63) settled every bar
they cover. Two spots in the figures are worth knowing: in his p.62 setting bar 11 strikes E
afresh instead of tying, which his text allows "once or at most twice" when the ties will not
work; and on p.63 the upper counterpoint drops below the cantus in bars 5-6, which he figures
"7 6, or 2 3". Schenker's p.293 bass (task 10) bar 7 is figured 8 3 over A and D, which make 6 3;
the notes were kept. In Schenker's reprint of Bellermann's p.154, as in his own task 19, the final
D of the tenor is engraved low on its ledger line; it is read as D.

**Not encoded.** Albrechtsberger's p.74 setting (Schenker p.396, task 9) and Bellermann's p.187
(Schenker p.442, tasks 8-9) are in 3/2, which the app's fourth and fifth species do not take.
The working transcription is kept with the project's files
(`punctus/transcriptions/albrechtsberger_data.py`).

