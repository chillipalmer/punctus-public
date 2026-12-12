# Source coverage audit

Status: draft 1 (2026-12-12). Kennan done; Fux next. Owner's brief of 2026-12-13, §2: progress is measured by how much of the adopted textbooks the app covers, not by features or pull requests.

| File | What it is |
|---|---|
| `kennan.md` | The coverage matrix for Kennan, *Counterpoint*, 4th ed. (1999), and his *Counterpoint Workbook*: one row per item, with tallies by chapter |
| `kennan.json` | The same items as data |
| `kennan-gaps.md` | The gap register: the partial and missing items grouped into work packages, with the dependency map and the proposed milestone order |
| `../../tools/coverage/kennan_items.py` | The source of the items. Edit this, then run the builder |
| `../../tools/coverage/build_coverage.py` | Checks every link and writes the `.md` and `.json`. `--check` fails on a broken link or a stale file |

## Method

1. **Inventory from the source, not from the app.** The text was read chapter by chapter from the OCR of the whole book (private project files), section headings, examples, suggested assignments and self-tests included. The Workbook was OCR'd from its upload and listed from its own contents pages (pp.iii-iv), task by task.
2. **One item per distinct teachable thing**: a concept, a rule group, a technique, an exercise format, an analysis task, an assignment or a self-test. Rule groups follow the rulebooks where they exist, so that an item points at rule IDs.
3. **Mapped to main** (commit `eecd640`, PR 82): rule IDs in `src/`, lessons in `src/learn`, rulebooks in `docs/`, fixtures in `fixtures/`, open questions in `docs/open-questions.md`. The builder fails if any of these links does not exist, so a row cannot claim a rule or lesson the app does not have.
4. **No page reference is invented.** Text pages come from the printed page numbers in the OCR (PDF page N holds pp.2N-16 and 2N-15) and the book's own contents page; Workbook pages from its contents page and the page numbers on the scans.

## Status classes

| Status | Meaning |
|---|---|
| **full** | Everything the item needs is in the app: lesson text, a checker where the item is checkable, an exercise in the source's format on original material, worked answers verified by the checker, and fixtures |
| **partial** | Some of that exists: typically the rule is checked inside exercises, but the source's own exercise format, a variant or an exception is missing |
| **missing** | Nothing yet |
| **unsuitable** | Not suited to deterministic marking (reading, listening, puzzles, repertoire search). Proposed format: guided exploration, listening or self-assessment |

**Review is separate.** "Full" means implemented and machine-verified, not musically reviewed. No item has had independent review yet: the 61 lessons are drafts awaiting the owner, and no teacher has reviewed the exercises. The `review` field records this per item.

## Denominators and caveats

* Kennan: **184 items** (144 from the text, 40 from the Workbook). Tallies are in `kennan.md`.
* Items are counted, not weighted. A rule such as "no doubled leading tone" and a whole section such as "the double fugue" each count one, so a percentage of items is a measure of breadth, not of effort. No percentage is claimed yet.
* **Chapters 2-6 and 11** (the material already built) are itemised at rule-group level. **Chapters 7-19** are itemised at section level, from the section headings, assignments and self-tests; they will split into more items when each is researched, so their denominators are lower bounds.
* **The Workbook upload is incomplete.** It holds 64 of the Workbook's roughly 89 pages: the contents pages, pp.1-81 with some interior pages absent, and none of pp.82-89 (chorale preludes). Those items are listed from the contents page only.
* Copyright: both books are under copyright. Nothing of their music is reproduced; titles are paraphrased; the OCR stays in the private project files.

## Fux

Next. The Mann translation covers only the species (Part I-III of Book II of the *Gradus*). The later chapters (imitation, double counterpoint, fugue, and the chapters on style) need a complete public-domain source: the 1725 Latin edition or Mizler's 1742 German translation, with rights checked edition by edition.
