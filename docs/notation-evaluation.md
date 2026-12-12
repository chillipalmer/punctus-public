# Notation technology evaluation

Status: Phase 0 draft 1 (2026-12-03). Implements Brief §8, §24 and §34 ("evaluate engraving/editing options"). The architecture puts the renderer behind an adapter (`architecture.md` §6), so this choice can be revisited without touching the model or the rules.

**Recommendation:** **VexFlow 5** as the engraving library for the editor, with Punctus's own editing layer and overlays on top. **Verovio** is kept in reserve, loaded only when needed, for MusicXML import and read-only repertoire display in later phases. No library is used as the editor itself, because none of them is one.

---

## 1. What Punctus needs from notation

| # | Requirement | Source | MVP? |
|---|---|---|---|
| N1 | Engrave two or more staves with clefs (including C clefs), key signatures, whole notes and accidentals, to a good engraving standard. | Brief §7, §30 | Yes |
| N2 | Map a pointer position to (voice, onset, staff position) so the editor can turn a click or drag into a pitch. | Brief §8 | Yes |
| N3 | Style individual notes and ranges (locked cantus, findings, selection, playhead) and draw overlays (interval numbers, motion arrows, highlight bands). | Brief §7 | Yes |
| N4 | Re-render after every edit fast enough to feel immediate on a phone (well under 50 ms for an exercise). | Brief §8 | Yes |
| N5 | Work offline: fonts and code bundled, no CDN at run time. | Brief §24 (local-first, PWA) | Yes |
| N6 | Later: all note values, dots, ties across bar lines, syncopation, tuplets, rests, several voices on one staff, lyrics. | Brief §8, Phases 4–7 | Later |
| N7 | Later: MusicXML import and export, and display of longer repertoire scores. | Brief §22, §25 | Later |
| N8 | Accessibility: the score must not be the only representation; keyboard and screen-reader paths come from the model, not from the drawing. | Brief §27 | Yes (by design) |
| N9 | Permissive licence, active maintenance, reasonable size. | Brief §34 | Yes |

N2 and N3 matter most. The brief is explicit that engraving is not editing (§24). Every candidate below is an engraver; none provides note entry, so the editor is Punctus's own in every option (architecture §6). The question is which engraver gives the editor the most direct control.

## 2. Candidates (versions checked on npm, 2026-12-03)

| Library | Version | Licence | What it is | Size (gzip, measured) |
|---|---|---|---|---|
| **VexFlow** | 5.11.0 (updated 2026-11-24) | MIT | A low-level engraving API in TypeScript: the program builds staves, notes and modifiers and VexFlow lays them out and draws SVG or canvas. | 183 KB core; 480 KB with the Bravura and Academico fonts bundled |
| **Verovio** | 6.4.1 (2026-11-03) | LGPL-3.0 | A C++ engraver compiled to WebAssembly. Input is MEI, MusicXML, Humdrum or ABC; output is SVG with the input's element IDs. | 2.4 MB (WebAssembly module) |
| **OpenSheetMusicDisplay** | 3.0.0 (2026-11-21) | BSD-3-Clause | Renders MusicXML through VexFlow. A display layer, not an API for building notation. | 388 KB |
| **abcjs** | 6.7.3 (2026-11-18) | MIT | Renders ABC text notation, with playback. | 149 KB |
| **alphaTab** | 1.9.0 (2026-11-09) | MPL-2.0 | Guitar-oriented notation and tablature with its own player. | about 14 MB unpacked |
| **Custom SVG** | – | – | Punctus draws staves and noteheads itself with a SMuFL font such as Bravura (SIL OFL). | – |

## 3. Prototype

Both front-runners rendered the same exercise: the original cantus CF1 in the alto clef with the clean counterpoint O1 above it, including the cadential C♯5. The scripts are in `prototypes/notation/` (`vf.html`, `vrv.mjs`), and the images are in `docs/img/`.

| Check | VexFlow 5.11 (headless Chromium) | Verovio 6.4.1 (Node) |
|---|---|---|
| Alto clef, whole notes, accidental | Correct | Correct |
| Time for the whole 10-bar, two-staff exercise | 37 ms for the first draw, including setup | 167 ms to initialise the WebAssembly module, then about 9 ms per re-render |
| Element identity | Each note object is ours; its bounding box and staff line are available directly (`getBoundingBox()`, `getKeyProps()[0].line`) | Our `xml:id` values appear in the SVG (`id="cpt8"`), and attributes and timing can be queried by ID |
| Pointer to pitch (N2) | Direct: the stave gives the y of each line (`getYForLine`) and the line spacing, so y → half-line → staff step is one formula | Indirect: hit-test the SVG, then convert from SVG coordinates using the staff geometry, which we must read back from the drawing |
| Fonts offline (N5) | The `vexflow-bravura.js` bundle embeds the fonts. The page must declare UTF-8, or the glyphs come out as garbage (found and fixed during the test). | Fonts are embedded in the SVG output |

The VexFlow prototype also showed two things the editor must handle itself: the system's left bar line and brace need explicit connectors, and with one stave per bar the accidental in bar 9 crowded the next bar until the widths were adjusted. Both are layout code that Punctus owns either way.

## 4. Assessment

| | VexFlow | Verovio | OSMD | abcjs | Custom SVG |
|---|---|---|---|---|---|
| N1 engraving | Good; standard features | Excellent; publication quality, mensural notation too | Good (VexFlow underneath) | Adequate | Only what we build |
| N2 pointer → pitch | **Direct** | Indirect via SVG | Indirect via MusicXML model | Indirect via ABC text | Direct |
| N3 per-note styling and overlays | Direct styling; our own SVG layer for overlays | CSS on IDs; overlays by reading back positions | Limited | Limited | Total |
| N4 re-render speed | Fast | Fast after a slow start | Slower: full MusicXML round trip | Fast | Fast |
| N5 offline | Yes (bundle) | Yes | Yes | Yes | Yes |
| N6 later notation | Ties, tuplets, multiple voices, lyrics supported | Everything, including early-music features | Through MusicXML | Through ABC | Large effort |
| N7 MusicXML | No (not its job) | **Import and export** | Import | No | No |
| N9 licence, size | MIT, small | LGPL, 2.4 MB | BSD, medium | MIT, small | – |
| Model fit | **Our model drives it directly**, so nothing is translated twice | Needs model → MEI on every edit | Needs model → MusicXML on every edit | Needs model → ABC on every edit | Native |

**Why not the others as the editor's renderer.**
* **Verovio** engraves best, but every edit would mean serialising the model to MEI and re-parsing it, and the pointer mapping has to be reverse-engineered from the SVG. Its 2.4 MB module is heavy for a phone's first load. The LGPL is workable for a web app if the module is shipped unmodified as a separate file, but it is one more thing to manage.
* **OpenSheetMusicDisplay** is built for displaying MusicXML. Using it in an editor means a MusicXML round trip on every keystroke, and it adds a layer over VexFlow that Punctus would not use.
* **abcjs** ties the score to ABC text. That is a good format for folk tunes, but it is awkward for locked voices, per-note state and C clefs in a controlled layout.
* **alphaTab** is built around guitar tablature and its own player, and is far larger than needed.
* **Custom SVG** is tempting for whole notes only, but Phases 4–7 need beams, tuplets, ties across bar lines, several voices per staff and lyrics. Rebuilding that is months of work that VexFlow already does.

## 5. Recommendation in detail

1. **VexFlow 5 behind the engraving adapter** (`render(score, overlays, findings)` and `hitTest(point)`, architecture §6). The adapter builds VexFlow objects straight from the canonical model. Punctus keeps a map from model event IDs to VexFlow notes, so findings, selection and playback position can style notes by ID.
2. **Overlays are Punctus's own SVG layer**, positioned from the adapter's geometry: interval numbers, motion lines, range highlights for findings, and the playhead. They are independent of the engraver, so the feedback design does not depend on VexFlow.
3. **The editor is Punctus's own** (Brief §8): pointer, drag and keyboard commands become model operations (data model §7). The adapter only answers "which voice, onset and staff step is under this point?".
4. **Layout is fixed and simple for the MVP**: one system per line, equal-width whole-note bars, wrapping by bar count on narrow screens, and larger hit targets on touch (Brief §8 mobile). Inside a bar, time runs evenly from a lead-in after the bar line, and each note stands where it starts (`timeX` in `src/engraving/layout.ts`), as engraved music has it: notes that sound together line up across the staves (a quarter over the first of its four sixteenths), and a whole note stands at the start of its bar, not in the middle. Only a whole-bar rest is centred. Eighths and shorter are beamed by the beat in every exercise, modal or tonal; a longer note or a rest breaks the beam, and a lone eighth keeps its flag.
5. **Verovio later, loaded only when needed**, for MusicXML import (Phase 9) and for read-only repertoire display where engraving quality matters more than editing (Brief §22). It never becomes the source of truth: imported music is converted into the canonical model first.
6. **Pin exact versions** and keep the adapter's test suite (render a fixture score, compare note positions and hit-test results) so that a VexFlow upgrade cannot change behaviour silently.

## 6. Risks

| Risk | Mitigation |
|---|---|
| VexFlow's automatic formatting moves notes between renders, which would make dragging jumpy. | Fixed bar widths for exercises; formatting per bar; adapter tests on positions. |
| Font handling (the UTF-8 issue above) breaks in some browser or packager setup. | An adapter smoke test in Playwright on each browser target; fonts bundled, never fetched. |
| A future need (for example, mensural notation for Renaissance sources) is beyond VexFlow. | That is display, not editing. Verovio covers it behind the same adapter. |
| VexFlow maintenance slows. | MIT licence, so it can be forked. The adapter boundary limits the blast radius. |

## 7. Not yet tested

* Touch dragging on a real phone, and the hit-test accuracy at small zoom. This belongs to the Phase 1 editor spike.
* Screen-reader output. By design it comes from the model (a textual description of the score and findings), not from the SVG.
* Second-species and later notation (half notes, ties across bar lines, multiple voices per staff) in VexFlow 5. It is documented as supported, but the prototype covered whole notes only.
