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

## 1. Status

| Source | Examples | Style | Where | Status |
|---|---|---|---|---|
| Fux, *Gradus* (1725) | 45 figures, species 1–5 | Modal | `X-FUX-FIG*`, `MODELS` | In the app since 2026-12-08 |
| Cherubini, *Treatise* (Clarke tr. 1854), pp.11–20 | 10 lessons: five orders, subject above and below | Major (C) | `X-CHE-*`, `CHERUBINI_MODELS` | This document, §3 |
| Prout, Lehmann, Dubois, Schenker, Kitson | — | Major and minor | — | Next (`cantus-sources.md` §5.2) |
| Bellermann, Albrechtsberger | — | Modal | — | Next |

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
  * kennan-tonal-1to1: tonal only.
* A tonal example is never judged by a modal profile. Its fixtures name salzer-schachter (first
  species: the profile's settings as params, as for the other S&S fixtures), and the app shows its
  model with that profile.
* `LIBRARY` keeps the modal cantus that the modal lessons, the generator and Fux's models are built
  on; `TONAL_LIBRARY` holds the tonal ones. The exercise picker lists a tonal cantus under
  "Historical, major and minor" when the chosen profile admits it, and hides "Generate a new cantus"
  when the profile admits no modal cantus (the generator writes modal cantus only).
* Until tonal frames exist (Phase 7), a tonal exercise is analysed with its tonic as the final, as
  the salzer-schachter fixtures already are. So the rules that speak of "the mode" still apply: a
  sharp outside the cadence is a warning (CP1.MODE.FICTA_NONCADENTIAL) and a chromatic note an error
  (CP1.MODE.CHROMATIC). Those findings in §3 are limits of the modal frame, not faults of
  Cherubini's.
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
| X-CHE-EX61A | p.17 | subject in bass | **Error**: bar 9 (C5 B♭4 A4 G4 over E3) puts a fourth on the third quarter. Warnings: F♯ outside the cadence, B and B♭ near each other, leaps in a row |
| X-CHE-EX61B | p.17 | subject above (alto clef) | No error. Warnings: a range of 19 semitones, F♯ outside the cadence, leaps not recovered |
| X-CHE-EX75A | p.18 | subject in bass | No error. F♯ outside the cadence, a tritone outline |
| X-CHE-EX75B | p.19 | subject above (treble), counterpoint in tenor clef | No error. F♯ outside the cadence, four weak-beat fifths in a row. Cherubini breaks the syncopation twice (bars 2–3, 9–10) |
| X-CHE-EX80A | p.19 | subject in bass | No error. F♯ outside the cadence, B and B♭ near each other |
| X-CHE-EX80B | p.20 | subject in alto clef, counterpoint in tenor clef | **Error**: bar 8 D♯4, chromatic in the modal frame (§2). In this setting Cherubini sharpens the subject's F in bar 8 (F♯4, printed), so the model's cantus differs from the library's there (`cfAltered`) |

Readings to re-check if a question arises: Ex.61B bar 5 third quarter (A3, possibly B3) and bar 8
first quarter (D4, possibly E4); Ex.80A bar 4 last quarter (F4, close to G4 on the image).

The full working transcription, bar by bar with the clefs, is kept with the project's files
(`punctus/transcriptions/cherubini.md`).
