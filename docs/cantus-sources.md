# Public-domain cantus firmus sources

Status: Phase 0 draft 1 (2026-12-03). Answers the maintainer's point that "people have been doing these exercises for hundreds of years": the cantus library should draw on the historical treatises first (policy in `exercise-generation.md` §4.1). This is a catalogue only. Full transcription is Phase 2.

Labels follow `source-review.md`: [S] read in a scan, [I] interpretation, [W] web catalogue metadata (IMSLP or archive.org listing, not the scan itself). Nothing below marked [W] has been checked against the music yet.

## 1. Public-domain rule of thumb

Punctus ships worldwide, so a source counts as safe only if **both** the music and the edition are old enough everywhere: the author died more than 100 years ago and the edition (including any translation or editorial realisation) was published before 1926 with a translator or editor also long dead. A historical cantus copied from a modern edition is still fine as melody, but we transcribe from the old print, not from the modern book's layout or editorial additions. [I]

## 2. Catalogue

| # | Source | Edition to use | PD status | Cantus firmi | Status in Punctus |
|---|---|---|---|---|---|
| 1 | **Fux, *Gradus ad Parnassum*** (1725) | Latin first edition, Vienna 1725 (facsimile, IMSLP 91138) | PD [S] | One per mode for D, E, F, G, A in first species [S]; C not found (see §3) | **Transcribed, 5 cantus, checked (§3)** |
| 2 | **Albrechtsberger, *Gründliche Anweisung zur Composition*** (1790) | Breitkopf, Leipzig 1790; English tr. Novello 1855 [W] | PD [W] | Works through the species on cantus firmi in the Fux tradition [I, general knowledge] | Scan needed |
| 3 | **Cherubini, *Cours de contrepoint et de fugue*** (1835) | English tr. *A Treatise on Counterpoint and Fugue*, printed pp.7–95 read (PDF N = p.N+6; a Digital Library of India scan, no title page). The title and two-column layout match the Clarke/Novello 1854 translation [I]; the Hamilton 1841 translation is titled *A Course of…* [W]. Avoid the Papillon 2017 arrangement (CC BY-NC-SA) [W] | PD: Cherubini d.1842, Clarke d.1898, Hamilton d.1856, so either translation is PD [I] | 4 subjects found in pp.7–95 (§3A), 2 of them Fux's. The book's own list of subjects "at the end of this treatise" (p.12) [S] is after p.95 and not uploaded | **4 transcribed and checked (§3A)**; rest of book needed |
| 4 | **Bellermann, *Der Contrapunkt*** (1862) | 4th ed., Springer, Berlin 1901 [W] | PD [W] | Modal cantus firmi in the Fux manner [I, general knowledge] | Scan needed |
| 5 | **Martini, *Esemplare o sia saggio fondamentale pratico di contrappunto*** (1774–75) | Bologna 1774–75; archive.org `esemplareosiasag01mart`, `…02mart` [W] | PD [W] | Annotated examples on plainchant cantus firmi [I, general knowledge] | Scan needed |
| 6 | **Prout, *Counterpoint: Strict and Free*** (1890) | Augener, London 1890; IMSLP, archive.org `cu31924021789650` [W] | PD [W] (Prout d.1909) | Tonal (major/minor) cantus firmi [I]. Fits the tonal profile, not the modal one | Scan needed |
| 7 | **Dubois, *Traité de contrepoint et de fugue*** (1901) | Heugel, Paris 1901; Italian tr. Ricordi 1905 [W] | PD [W] (Dubois d.1924) | Tonal cantus firmi for the Conservatoire style [I] | Scan needed |
| 8 | **Rheinberger, counterpoint course** (c.1867) | Manuscript on IMSLP [W] | PD [W] | Unknown until read | Low priority (manuscript hand) |
| 9 | **Student studies on Fux**: Haydn, Beethoven (with Haydn and Albrechtsberger), Mozart's Attwood studies | Old Beethoven/Mozart collected editions [I]; Mozarteum KV pages exist for the Attwood studies [W] | Melodies PD; check each print | Mostly Fux's own cantus re-used [I]. Useful as worked examples rather than new cantus | Low priority |
| 10 | **Gregorian chant** (Liber Usualis 1896 and later Solesmes books) | Pre-1926 printings only | Chant PD; check the printing | Real modal melodies, but free rhythm, long and often outside cantus rules. Fragments (incipits, short antiphons) adapted to whole notes [I] | Later; adaptation must be marked as ours |

Sources 2–7 are the strong candidates. Each gives roughly a dozen or fewer cantus firmi [I], so together with Fux the historical library is likely in the region of 40–60 melodies before deduplication (many later books reuse Fux's). That estimate is unverified until the scans are read.

## 3. Fux 1725: transcribed and checked

Transcribed from the 1725 Latin scan, first species, cantus as written (octave as printed; clef in brackets). Each was checked with the draft CF rules (`prototypes/solver/cf_gen.py`) and solved above and below with the prototype solver.

| Mode | Page | Cantus firmus | Draft CF rules | Solvable above / below |
|---|---|---|---|---|
| D | p.47 | D4 F4 E4 D4 G4 F4 A4 G4 F4 E4 D4 | Clean | Yes / yes |
| E | p.51 (alto) | E4 C4 D4 C4 A3 A4 G4 E4 F4 E4 | Clean | Yes / yes |
| F | p.52 (tenor) | F3 G3 A3 F3 D3 E3 F3 C4 A3 F3 G3 F3 | No errors. CF.LEAP.COUNT, CF.PITCH.DOMINANT, MEL.OUTLINE.DISSONANT (warnings); MEL.LEAP.RUN (suggestion) | Yes / yes |
| G | p.53 | G3 C4 B3 G3 C4 E4 D4 G4 E4 C4 D4 B3 A3 G3 | No errors. CF.LEAP.COUNT (warning); MEL.LEAP.RUN ×2 (suggestions) | Yes / yes |
| A | p.55 | A3 C4 B3 D4 C4 E4 F4 E4 D4 C4 B3 A3 | Clean | Yes / yes |

**Missing C cantus.** Fux's text sends the student on to the remaining modes ("Perge … ad A. & C. duos superstites Tonos") [S], but pp.45–55 of the scan show no first-species C example. It may sit in a later species chapter or be absent from this edition. To check in Phase 2. [I] **Found 2026-12-08:** second species has one (Figs.44–45); see §3B.

**What the failures meant** (now resolved). Policy is that a historical cantus that breaks a draft CF rule makes us review the rule, not the cantus. Fux's F and G cantus contain two skips in one direction that outline a triad (e.g. G3–C4–E4, C4–A3–F3) and a skip continued in the same direction. These are normal in Fux's melodies, so the drafts are too strict:

* **Consecutive leaps**: decided by the maintainer on 2026-12-03 (`exercise-generation.md` §3.1). A triad or octave outline that turns back is accepted, so Fux's F and G cantus now raise no errors.
* **CF.LEAP.TURN**: now a **warning** (the maintainer, 2026-12-03).
* **CF.LEAP.COUNT** and **CF.PITCH.DOMINANT**: keep as warnings; they describe style, and Fux's F cantus shows they are not absolutes. [P]

With these changes all five of Fux's cantus pass with no errors; F and G keep only warnings and suggestions. The generator can stay stricter than the checker (it already rejects warnings), so generated lines stay conservative while historical lines are accepted.

## 3B. Fux's model counterpoints (all five species): transcribed 2026-12-08

Fux's own two-voice solutions for all five species are fixtures (`X-FUX-FIG*` in `fixtures/first-species.json` to `fifth-species.json`): first species Figs.5, 6, 11–15, 21–23; second species Figs.26, 33, 35–45; third Figs.55–60; fourth Figs.73–78; fifth Figs.82–88. Species 3–5 were added first; the first- and second-species figures not yet in the fixtures (Figs.6, 11–13, 15, 21–23, 38–45) were added the same day, each checked against the Mann page images (pp.31–48) and, where Mann prints them, against his interval figures. Since 2026-12-08 the app also shows them as **model solutions** beside an exercise on the same cantus, species and position (`src/library/models.ts`, 45 figures; Joseph's uncorrected Fig.26 and Fig.42 are not shown). Fux's music is public domain and the encoding CC0; the notes in the app are Punctus's own words. They come from Mark Gotham's encoding of the Gradus figures (fourscoreandmore.org/species, Part I; github.com/MarkGotham/species), which is released as CC0, and were checked against the page images of Mann 1965 (pp.53–66): Figs.55–58 read independently note by note and identical, Figs.55, 56 and 73 also against Mann's printed intervals, and every spot where Fux's music raised an error re-read from the scan. One tie lost at a system break (Fig.86) was restored. The fifth-species chapter has the C cantus missing from first species (Fig.88, Mann p.66): C4 D4 F4 E4 G4 F4 E4 D4 C4, the same subject as Cherubini's Ex.113 below. The encoding also covers the three- and four-voice parts, for later use.

Findings from the first- and second-species check:

* **One octave slip in the encoding.** Fig.22 (A mode, counterpoint above), bars 6–10, is an octave too low in Gotham's file (C4 A3 B3 B3 A3, which crosses below the cantus and leaps a ninth into G♯4). Mann prints the figures 8 3 6 3 3 6 3 5 6 6 6 8, which give C5 A4 B4 B4 A4; the fixture uses Mann's reading.
* **Corrected versions.** Figs.6, 12 and 15 print Joseph's attempt with Aloysius's corrections; the encoding and the fixtures hold the corrected version (Fig.6 bars 1–2, Fig.12 bar 7, Fig.15 bars 10–11), which is what Fux approves.
* **Fux's C cantus.** It is not in the first-species chapter (§3), but second species has one (Figs.44–45, Mann p.48): C4 E4 F4 G4 E4 A4 G4 E4 F4 E4 D4 C4. It raises only CF.PITCH.DOMINANT (a warning) and has 1,498 clean first-species counterpoints above and 173 below. It is now in the library as "Fux, C mode".
* **A variant A cantus.** Fig.42 prints the A cantus with eleven notes (A C B C E F E D C B A) instead of twelve (A C B D C E F E D C B A, Fig.43 and §3). Kept as printed; whether the 1725 print has the same is not checked [I].
* **Profile changes.** By the maintainer's principle that Fux's own figures raise no error in `fux-literal`, the descending minor sixth (Figs.41, 42) became a warning in second species too (Q56), and a note held for three bars (Fig.15) is a warning in `fux-literal` (Q60).



## 3A. Cherubini (English translation): transcribed and checked

Cherubini teaches "modern strict counterpoint … according to the present tonal system", not the modes (p.7) [S], so his subjects belong to the tonal profiles. He calls the cantus the "given subject, or plain-song" (p.12) [S] and says it must end by step from the second degree to the tonic (p.12) [S], which matches our CF.END.STEP_DOWN. Transcribed from the examples (bass octave as printed); each was read in both of its settings where it appears twice, and every printed interval figure was checked against the transcription.

| Where | Subject | Draft CF rules | Solvable above / below |
|---|---|---|---|
| Ex.29, p.11 (two-part, first order; reused in the later two-part orders, e.g. Ex.48 p.15 [I]) | C3 F3 E3 A2 D3 E3 F3 E3 C3 G3 F♯3 A3 G3 G3 E3 F3 D3 C3 | CF.REPEAT and CF.INTERVAL (the repeated G) (errors); CF.LEAP.TURN (A2–D3–E3) (warning); LEAP.COUNT, PITCH.DOMINANT (warnings) | Yes / yes |
| Ex.113, p.37 (five parts) and p.39 (eight parts) | C3 D3 F3 E3 G3 F3 E3 D3 C3 | Clean | Yes / yes |
| Ex.114, p.37 (six parts, one flat) | D3 F3 E3 D3 G3 F3 A3 G3 F3 E3 D3 = **Fux's D cantus** | Clean | Yes / yes |
| p.38 (seven parts) | A2 C3 B2 D3 C3 E3 F3 E3 D3 C3 B2 A2 = **Fux's A cantus** | Clean | Yes / yes |

Notes:
* **Ex.29 is a tonal, modulating subject**: 18 bars, a tonicised G with F♯ then F♮, and a repeated note. It is a good *tonal-profile* exercise but fails the strict CF rules on purpose rather than by accident. In the library it should be tagged for the tonal profile and kept out of strict lessons. [I]
* **The nine-note C subject** is a model short cantus and passes everything; it is the first new melody for the library.
* Cherubini reusing Fux's D and A cantus confirms that later books will often repeat Fux's melodies, so the library records provenance per source rather than duplicating. [I]
* Still needed: the pages after p.95, which hold Cherubini's list of subjects for each order (p.12) [S].

## 3C. In the app (M7, 2026-12-06; updated 2026-12-08)

The library in `src/library/cantus.ts` holds the five Fux cantus firmi of §3 (D E F G A), Fux's C cantus from second species (§3B, added 2026-12-08) and Cherubini's nine-note C subject (§3A), listed as "Historical", followed by seven Punctus originals listed as "Punctus originals", with a note that a teacher has not yet reviewed them. Cherubini's C subject is the one Fux uses in his fifth-species Fig.88, so that exercise also has Fux's model solutions. Ex.29 (tonal) stays out of the strict library, as above.

## 3D. Mozart's teaching manuscripts: checked 2026-12-08, waiting for three and four voices

The project owner pointed to Mozart's own teaching material. What exists [W]:

| Source | What it is | Where | Public domain? | Can Punctus use it now? |
|---|---|---|---|---|
| **Attwood studies** (K.506a; KV online Anh. H 1,02), 1785–87 | Thomas Attwood's exercises in theory and composition with Mozart's corrections in his own hand; known from the literature to open with Fux-style species counterpoint [I] | British Library, Add MS 58437 (148 folios). Edited in the Neue Mozart-Ausgabe X/30/1 (1965) | The music (Mozart d.1791, Attwood d.1838) yes. The NMA edition is a modern scholarly edition; transcribe from the manuscript, not from its layout | Not yet: the BL record says the digitised images are "currently unavailable", and the NMA online pages cannot be reached from here |
| **Ployer studies** (KV 453b), 1784 | Barbara Ployer's exercise book in thoroughbass and counterpoint, partly in Mozart's hand | Austrian National Library, Mus.Hs.17559; a colour scan of the manuscript (38 pages, IMSLP893331) is on IMSLP, tagged public domain | Yes (the manuscript scan) | Not for two voices. The project owner uploaded the scan on 2026-12-08 and every page was surveyed: it is mostly thoroughbass, harmony and free four-part writing. Its species counterpoint is three-voice first species in whole notes with interval figures (scan pp.23 and 26) and four-voice note-against-note in half notes with corrections (pp.24–25), all legible. There are no two-voice species exercises, so nothing for Punctus until it has three and four voices |
| **Fux studies elaborated by Mozart** (KV online Anh. H 7,19–20), Vienna 1782 | Contrapuntal studies on Fux, D Dorian | Autograph; location not given in the catalogue entry | Music yes | Needs the autograph or a facsimile |

**Decision (project owner, 2026-12-08):** Mozart's material (Ployer and Attwood) waits until Punctus supports three and four voices. No clean public-domain edition exists: both books were first printed in the Neue Mozart-Ausgabe (X/30/1 Attwood, 1965; X/30/2 Ployer, 1989), whose online edition is for private, scientific and educational use only, so any use must be transcribed from the manuscripts. Of the two, only the Attwood studies contain two-voice species work.

How they could serve: where Mozart rewrites a student's line, the corrected line is a historical model on the same footing as Fux's corrected Figs.6, 12 and 15, and the pair (student version, corrected version) is a ready "spot the error" exercise with a historical answer. Mozart's exercises are often in major and minor keys rather than the modes [I], so some would belong with the tonal profile, as Cherubini's do (§3A). Each one must be read from the manuscript, with the corrected and uncorrected readings recorded separately, before it becomes a fixture.

## 4. What is needed to go further

The network proxy here blocks Project Gutenberg, IMSLP and archive.org's download servers (its search and metadata answer since 2026-12-08, its files still do not), so sources 2–7 are catalogued from metadata only. Either of these unblocks Phase 2 transcription:

1. Scans of the public-domain sources are supplied (best next: the rest of Cherubini after p.95, then Albrechtsberger 1790 and Bellermann 1901); or
2. archive.org and imslp.org are added to the environment's allowed network hosts.

For each new source the Phase 2 step is the same as for Fux: transcribe from the old print, record page and clef, run the CF checks and the solver, and record findings here. Duplicates of Fux's cantus are recorded as provenance, not added twice.
