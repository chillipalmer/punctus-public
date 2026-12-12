# Public-domain cantus firmus sources

Status: Phase 0 draft 1 (2026-12-03). Answers the maintainer's point that "people have been doing these exercises for hundreds of years": the cantus library should draw on the historical treatises first (policy in `exercise-generation.md` §4.1). This is a catalogue only. Full transcription is Phase 2.

Labels follow `source-review.md`: [S] read in a scan, [I] interpretation, [W] web catalogue metadata (IMSLP or archive.org listing, not the scan itself). Nothing below marked [W] has been checked against the music yet.

## 1. Public-domain rule of thumb

A source counts as safe for Punctus if it is **public domain in the US, the UK and the EU** (the project owner's rule, 2026-12-09; it replaced a stricter rule that also required the author to have died more than 100 years ago). In practice: the edition used was published before 1931 (US), and its author died more than 70 years ago (UK and EU); any translator or editor whose work we copy must meet the same test. A historical cantus copied from a modern edition is still fine as melody, but we transcribe from the old print, not from the modern book's layout or editorial additions. [I]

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
| Ex.29, p.11 (two-part, first order; the later orders use three other subjects, see historical-examples.md §3) | C3 F3 E3 A2 D3 E3 F3 E3 C3 G3 F♯3 A3 G3 G3 E3 F3 D3 C3 | CF.REPEAT and CF.INTERVAL (the repeated G) (errors); CF.LEAP.TURN (A2–D3–E3) (warning); LEAP.COUNT, PITCH.DOMINANT (warnings) | Yes / yes |
| Ex.113, p.37 (five parts) and p.39 (eight parts) | C3 D3 F3 E3 G3 F3 E3 D3 C3 | Clean | Yes / yes |
| Ex.114, p.37 (six parts, one flat) | D3 F3 E3 D3 G3 F3 A3 G3 F3 E3 D3 = **Fux's D cantus** | Clean | Yes / yes |
| p.38 (seven parts) | A2 C3 B2 D3 C3 E3 F3 E3 D3 C3 B2 A2 = **Fux's A cantus** | Clean | Yes / yes |

Notes:
* **Ex.29 is a tonal, modulating subject**: 18 bars, a tonicised G with F♯ then F♮, and a repeated note. It is a good *tonal-profile* exercise but fails the strict CF rules on purpose rather than by accident. Since 2026-12-09 it is in the tonal library (`cherubini-s1`), offered by the major/minor profiles only (historical-examples.md §2).
* **The nine-note C subject** is a model short cantus and passes everything; it is the first new melody for the library.
* Cherubini reusing Fux's D and A cantus confirms that later books will often repeat Fux's melodies, so the library records provenance per source rather than duplicating. [I]
* Still needed: the pages after p.95, which hold Cherubini's list of subjects for each order (p.12) [S].

## 3C. In the app (M7, 2026-12-06; updated 2026-12-08)

The library in `src/library/cantus.ts` holds the five Fux cantus firmi of §3 (D E F G A), Fux's C cantus from second species (§3B, added 2026-12-08) and Cherubini's nine-note C subject (§3A), listed as "Historical", followed by seven Punctus originals listed as "Punctus originals", with a note that a teacher has not yet reviewed them. Cherubini's C subject is the one Fux uses in his fifth-species Fig.88, so that exercise also has Fux's model solutions. Ex.29 (tonal) stays out of the strict library, as above. Since 2026-12-09 a separate tonal list (`TONAL_LIBRARY`) holds Cherubini's four lesson subjects in C major, offered only by the profiles that admit major and minor (historical-examples.md §2), with his ten two-part lessons as model solutions (§3 there).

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

The network proxy here blocks IMSLP and archive.org's download servers (its search and metadata answer since 2026-12-08, its files still do not), so sources 2–7 were first catalogued from metadata only. **Update 2026-12-09:** archive.org's full-text pages (`archive.org/stream/<id>/<id>_djvu.txt`) and page images open in the built-in browser on the project owner's computer, and Project Gutenberg now answers from the cloud, so the books in §5 were checked from their own text. Page images for transcription can be read the same way. Either of these unblocks Phase 2 transcription:

1. Scans of the public-domain sources are supplied (best next: the rest of Cherubini after p.95, then Albrechtsberger 1790 and Bellermann 1901); or
2. archive.org and imslp.org are added to the environment's allowed network hosts.

For each new source the Phase 2 step is the same as for Fux: transcribe from the old print, record page and clef, run the CF checks and the solver, and record findings here. Duplicates of Fux's cantus are recorded as provenance, not added twice.

## 5. Survey of worked examples (2026-12-09)

Asked before the tonal stage: which highly regarded books give a cantus firmus **with a completed counterpoint**, and which of them Punctus may use. Labels as in §1–2: [S] read in the scan or the book's own full text, [W] catalogue metadata only, [I] interpretation. "PD by §1" means the author died more than 100 years ago and the edition is pre-1926; "PD US/UK/EU" means public domain there (life + 70, or US publication before 1931). Since 2026-12-09 §1 asks only for the second, so both kinds may ship.

### 5.1 Books already in hand: what is used and what is left

| Book (scan) | Completed two-voice examples on a cantus | Modal or tonal | Used in Punctus | Left untapped |
|---|---|---|---|---|
| Fux/Mann 1965 | Every two-voice figure, species 1–5 [S] | Modal | All of them (fixtures and the 45 model solutions, §3B) | Three- and four-voice figures (Gotham's CC0 encoding has 45 three-voice and 32 four-voice exercises [W]). The 16 three-voice first-species figures (Figs.101–119) were checked against Mann's scan on 2026-12-10 and are fixtures (`fixtures/three-voice-first.json`); the 28 for species 2–5 (Figs.121–159, not Fig.134) were checked the same day and are fixtures too (`fixtures/three-voice-species.json`; two encoding slips corrected, Figs.125 and 126); Fig.134 was checked on 2026-12-11 (exact match, `fixtures/three-voice-mixed.json`); the 32 four-voice figures (Figs.160–204) were checked on 2026-12-11 and 31 are fixtures (`fixtures/four-voice.json`; three encoding slips corrected, Figs.165, 176 and 184; Fig.204 kept for later) |
| Salzer & Schachter 1989 | Each species chapter ends with a set of complete exercises: Ex.1-49 a–g (p.23–24), 2-26 a–g (pp.49–50), 3-41 a–h (pp.69–70), 4-16 a–h (pp.88–89), 5-21 a–h (pp.108–109), about **38** in all, plus single settings (Ex.1-48, 2-25) and the 3:1 set (Ex.3-45). Ex.1-21 (p.11) gives twelve cantus firmi "in different major and minor keys" [S] | **Mostly major and minor keys** (key signatures up to three sharps or flats), a few modal; several credited to Fux, Schenker, Mozart and Roth [S] | None as music: the `SS*` fixtures are Punctus originals that test S&S's rules | All of it. Copyrighted, so private test fixtures only (mvp-plan §2.1). The settings credited to Fux, Schenker and Mozart should be traced to their public-domain originals (Fux 1725, Schenker 1910, Mozart's Attwood studies) before anything is shipped [I] |
| Cherubini, English tr. (pp.7–95) | A complete two-part "lesson" for each of the five orders on the Ex.29 subject, with the subject above and below and Cherubini's interval figures (pp.11–20) [S]; then three- to eight-part lessons | Tonal (C major) [S] | Only the four subjects (§3A) | The two-part lessons: **10 settings, encoded 2026-12-09** (`X-CHE-*`, historical-examples.md §3) |
| Jeppesen (Dover) | Two-part species pp.107–~140 with complete examples in several modes per species [S]; not counted one by one | Modal | Rules only (renaissance profile) | The examples; copyrighted (1939 translation), private fixtures only |
| Gauldin 18c | Ch.4 (pp.42–56) and Ch.5 (pp.57–68): note-against-note and 2:1 settings of chorale phrases [S]; not counted one by one | Tonal | Rules only | The settings; copyrighted, private fixtures for the Kennan profile |
| Kennan + Workbook | A few short demonstrations over a CF in Ch.4 (e.g. Ex.5–6, pp.38–39) [S]; the Workbook has exercises without solutions | Tonal | Rules and exercise formats | Little: Kennan teaches from short excerpts, not CF exercise sets |
| Gauldin 16c, Belkin, Ployer (Mozart) | Gauldin 16c's species appendix (p.287) not read; Belkin has none; Ployer is three- and four-voice only (§3D) | | | |

### 5.2 Public-domain treatises with worked examples (full text checked on archive.org or Gutenberg)

Ranked for the tonal stage. All are tonal unless marked modal.

| Rank | Source | Why it is regarded | What it holds [S unless marked] | Status | Where |
|---|---|---|---|---|---|
| 1 | **Prout, *Counterpoint: Strict and Free*** (Augener, London 1890; 3rd ed.) | By the Royal Academy of Music's professor of harmony (title page); argues that strict counterpoint should follow modern major and minor tonality (Preface) | Two-part species 1–5 then three and four parts. First species is worked in a major key with the subject in treble, alto, tenor and bass (§§133–145), then in a minor key the same way (§§147–159). Most examples are written on "three or four short subjects" (Preface) | PD by §1 (Prout d.1909) | archive.org `cu31924021789650`. **Encoded in part** (50 examples, `historical-examples.md` §4) |
| 2 | **Cherubini, *A Treatise on Counterpoint and Fugue*** (Clarke tr., Novello 1854) | Cherubini's own course; Fétis criticises one of its models and Schenker discusses it, so it is a reference point for both | See §5.1; the full book also has the appendix "Given subjects or basses to serve for lessons in strict counterpoint" | PD by §1 | archive.org `treatiseoncounte00cheruoft` (the rest after p.95) |
| 3 | **Lehmann, *A Treatise on Simple Counterpoint in Forty Lessons*** (Schirmer, 7th ed.; Oberlin) | A proofread Gutenberg edition with 168 music figures as separate images, so it is the easiest to transcribe | Examples and exercises for every species, two to four parts; asks for exercises "in major and some in minor" | PD US/UK/EU (Lehmann d.1950); meets §1 since 2026-12-09 | gutenberg.org ebook 16342. **Encoded** (5 examples, 7 subjects, `historical-examples.md` §6) |
| 4 | **Schenker, *Kontrapunkt* I: Cantus firmus und zweistimmiger Satz** (Universal Edition 1910) | The theory behind Salzer & Schachter (several S&S settings are credited to Schenker); discusses Fux, Albrechtsberger and Cherubini | Cantus firmus and two-voice species, major and minor | PD US/UK/EU (Schenker d.1935); meets §1 since 2026-12-09 | archive.org `kontrapunkt21sche`. **Encoded in part** (11 of his own settings, `historical-examples.md` §7); English tr. Rothgeb/Thym 1987 is copyrighted |
| 5 | **Dubois, *Traité de contrepoint et de fugue*** (Heugel 1901) | The French successor to Cherubini's method | Each species worked as a set of "combinaisons" on given chants, "majeurs et mineurs" | PD by §1 (Dubois d.1924) | archive.org `traitdecontrep00dub`. **Encoded in part** (18 examples, `historical-examples.md` §5) |
| 6 | **Kitson, *The Art of Counterpoint*** (Oxford 1907) | An English university text that applies the species to the cantus firmus throughout | Strict two- to four-part species with C.F. throughout | PD US/UK/EU (Kitson d.1944); meets §1 since 2026-12-09 | archive.org `artofcounterpoin00kitsuoft`. **Encoded in part** (19 examples, 9 subjects, `historical-examples.md` §8) |
| 7 (modal) | **Bellermann, *Der Contrapunkt*** (4th ed., Springer 1901) | The 19th-century German Fux revival; Jeppesen engages with it | The species on a cantus firmus in the church modes, two to four voices | PD by §1 (d.1903) | archive.org `dercontrapunkt00bell`. **Encoded in part**: four settings on Fux's D cantus from Schenker's reprints (`historical-examples.md` §9) |
| 8 (modal/mixed) | **Albrechtsberger, *Gründliche Anweisung zur Composition*** (Breitkopf 1790) | Beethoven's teacher; Fux's tradition in Vienna | Five species ("Gattungen") in two, three and four parts; Fraktur. Examples "in C dur" and "in E moll" on modal-style cantus | PD by §1 | archive.org `10990078bsb`. **Encoded in part**: 14 settings from Schenker's reprints, checked against the 1790 print; library `albrechtsberger-c` (`historical-examples.md` §9) |
| — | Others checked, lower value | | Richter (Taylor tr. 1874; "orders", tonal), Bridge (Novello primer 1878; tonal), Macfarren 1879 (tonal), Fétis 1824/1846 (tonal), Seyfried's *Beethoven's Studies* (1853; Albrechtsberger's course, the book says the examples are Albrechtsberger's), Kirnberger (little species work), the complete 1725 *Gradus* (archive.org `gradusadparnassu00fuxj_0`, for three and four voices) | PD by §1 except where noted | archive.org |

**Recommendation.** For the tonal stage, transcribe Prout's two-part examples first (major and minor, every voice position, shippable), then Cherubini's two-part lessons (already in hand, with his own interval figures to check against). Use Salzer & Schachter's 38 settings as private fixtures to test the tonal profiles, since they cover all five species in major and minor. Lehmann is the quickest source to transcribe because each figure is a separate image. Every example is to be read from the page image, as for Fux, before it becomes a fixture.

### 5.3 Open textbooks (web)

| Site | Licence | Worked examples | Use |
|---|---|---|---|
| Hutchinson, *Music Theory for the 21st-Century Classroom* (Puget Sound), §30.1–30.6 | GNU FDL 1.2 (Colophon) | One cantus figure and rule illustrations; no completed exercises; fifth species shown with a Lassus excerpt | Wording ideas only (copyleft text). Its rules are "slightly modified and simplified" from Fux: first species must begin and end on an octave or unison, at most three consecutive 3rds or 6ths, no repeated notes; Fux allows a fifth at the start above and an occasional repeated note (source-review F6, F9). Its presentation is worth borrowing: numbered rules with sub-rules, a diagram beside each, cadences as scale-degree formulas (e.g. 6̂–7̂ against 2̂), circled dissonance numbers, suspensions and syncopations labelled |
| *Open Music Theory* (Gotham, Shaffer et al.), species chapters | CC BY-SA 4.0 | Fux's figures (from Gotham's CC0 encoding), with interval annotations | Nothing new to encode; already covered by Fux |
| *Species Counterpoint Exercises from Fux's Gradus ad Parnassum*, workbook v0.1 (PDF, 108 pp., typeset 2012; supplied by the project owner) | None stated; no author named | None: blank staves only, for two, three and four voices, on Fux's six cantus (D, E, F, G, A, and the C cantus of Figs.44–45 labelled Ionian), with the cantus in each voice | Nothing to encode. Its rule lists quote Mann's translation, so its text is not reusable. Useful as a model: each species opens with only the newly introduced rules, and every cadence is given as an interval formula (e.g. second species above 5–6–8, below 5–3m–1; third species below 3m–5–4–3m–1). It is stricter than Fux's own figures in two places: descending sixths are forbidden (Fux writes the descending minor sixth in Figs.41, 42, 57 and 75, Q56) and the third-species close below is the only one allowed. It agrees with us on the second-species downbeat fifths saved by a skip larger than a third, and it notes itself that Fux breaks its rule against skips in the same direction |
| Iowa State, *Comprehensive Musicianship* 9.1 | CC BY-NC-SA 4.0 | A few short good/poor examples | Not usable (non-commercial share-alike) |
