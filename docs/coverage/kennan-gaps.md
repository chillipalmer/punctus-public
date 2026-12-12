# Kennan gap register and dependency map

Status: draft 1 (2026-12-12), from `kennan.md` (184 items: 28 full, 37 partial, 113 missing, 6 unsuitable). Proposed order for the owner to confirm; the Fux audit may move items.

Every partial or missing item belongs to one work package below; the builder fails if one does not, and `kennan.md` shows each item's package. A package lists the items it closes, what it needs first, and the owner decisions it raises. Packages are ordered by prerequisites, not by chapter.

## 1. What the audit changes

1. **Chapters 2 to 6 and 11 are not finished**, though every main topic exists. Of their 92 items (text and Workbook), 28 are full, 36 partial, 27 missing and 1 unsuitable. The gaps are mostly exercise formats rather than rules: single-line work, sequences, error detection, labelling suspensions, chorale-melody cantus, and "write your own 1:1, then convert it". These are cheaper than the M2-M4 topics and should come first.
2. **Kennan sets the ground and passacaglia right after chapter 6** in two voices (Workbook p.36, assignment p.78 item 8), and again after chapter 14 in three or four. So a two-voice ground belongs early, not with four-voice forms in M3.
3. **Analysis is a whole exercise family the app lacks.** 18 items ask the student to label something in real music: chord symbols, non-harmonic tones, interval numbers, suspensions with figures, figured bass, then motive, episode and cadence structure in inventions and fugues. The labelling half is deterministic. It needs PD encodings, which MusicXML import (M6) and the Bach corpus already licensed to Punctus can supply.
4. **Sequence is a prerequisite for half of chapters 7-16** (episodes, inventions, fugue) and is missing entirely. It should be the first new technique.
5. **Kennan's tonal four-voice writing** (p.209) is needed by fugue (ch.15), chorale forms (ch.18) and the three-voice-from-four-part exercise (p.162, Q129). Fux's modal four voices (Unit 15) do not cover it.
6. **Self-tests** (8 items) need only a small quiz type.

## 2. Work packages

| Package | Closes | Needs first | Decisions for the owner |
|---|---|---|---|
| **P1 Tonal drills** (M1, in progress) | KWB.002, KWB.009, KWB.035, KEN.03.A1, KEN.06.06 (reduction half) | PR 82 research (merged) | Q213 decided; drill format points at one fault, Kennan's at several (accept?) |
| **P2 Tonal melody** | KEN.02.01-02.15, KEN.02.A2, KWB.001 | none | Single-line checker from the existing TN.MEL and TN2.MEL rules; whether to adopt the 4-to-3 and 6-to-5 tendencies for single lines |
| **P3 Sequence** | KEN.02.14, KWB.011 (sequence part), KWB.043, KWB.055 | P2 | Sequence detection rule (Kennan: about three statements at most) |
| **P4 Harmonic rhythm and cadences** | KEN.03.10, KEN.03.11, KEN.04.05, KEN.06.02 | none | Q80 (one chord over two beats), Q81 (two chords in a 4:1 beat); interior and deceptive cadences |
| **P5 Suspensions in full** | KEN.06.03, KEN.06.04, KEN.06.06 (ties in 3:1, 4:1), KWB.031, KWB.049, KEN.11.03 | P1 | Q91 (delayed and ornamented resolutions); S/R/H/U labelling as an exercise |
| **P6 Cantus and task variety** | KWB.017, KWB.019, KWB.023, KWB.027, KWB.029, KWB.051, KWB.052A, KEN.04.07, KEN.05.05 | P4 for fermata cadences | Chorale melodies as cantus (the tune only, not Bach's harmony: does the Bach voice-count rule apply?); chained "write 1:1, then elaborate or convert your own" |
| **P7 Three-voice drills** | KWB.045, KWB.046 | P1 | none |
| **P8 Chromaticism and modulation everywhere** | KEN.05.02, KEN.05.05, KEN.11.02 | P4 | Modulation in florid and three voices (Q147 follow-up) |
| **P9 Self-tests and reading pages** | all `.ST` items, KEN.01.01, KEN.02.03, KEN.02.A3, KEN.08.09-10, KEN.17.04-05 | none | Quiz type: multiple choice or self-marked |
| **P10 Two-voice ground and passacaglia** | KEN.06.A8, KWB.036 (two-voice part), KEN.19.01 (two-voice) | P3, P4 | Repeating-bass exercise type |
| **P11 Analysis (labelling)** | KEN.03.15, KEN.05.A3, KWB.034, KWB.037, KWB.050, KWB.053 | M6 import or Bach corpus; P5 | Which PD encodings (French Suite 4 Menuet, Goldberg canons, Corelli op.3) |
| **P12 Invertible counterpoint** | KEN.09.01-09.04, KEN.09.A2 | P6 (own 1:1 chained) | none expected |
| **P13 Canon** | KEN.08.01-08.08, KEN.08.A1 | P12 for canons at other intervals; P16 for three or more voices | none expected |
| **P14 Short pieces** | KEN.07.01-07.03, KEN.07.A1, KEN.07.A3, KEN.12.01 | P3, P4, P8, P11 | Piece-length exercise: per-bar checks plus form self-assessment |
| **P15 Two-part invention** | KEN.10.01-10.08, KEN.10.A, KWB.039, KWB.041 | P3, P12, P14, structural analysis (P11) | none expected |
| **P16 Tonal four voices** | KEN.15.04, KEN.11.07, KWB.052B | P8 | Q129: may a Bach four-part chorale be the given model for a three-voice version? |
| **P17 Imitation and answers** | KEN.13.01-13.04, KWB.057 | P2, P8 | none expected |
| **P18 Three-part invention and trio sonata** | KEN.14.01-14.05, KEN.14.A, KWB.059, KWB.063 | P15, P17 | none expected |
| **P19 Fugue** | KEN.15.01-15.08 (but .04), KEN.15.A, KEN.16.01-16.05, KEN.16.A, KEN.17.01-17.03, KEN.17.A, KWB.065, KWB.069, KWB.072, KWB.075, KWB.081 | P13 (stretto), P16, P17, P18 | Fugue is approved within textbook scope (brief §3) |
| **P20 Chorale forms** | KEN.18.01-18.04, KEN.18.A, KWB.082-087 | P16, P19 for the chorale fugue | The missing Workbook pages 82-89 |
| **P21 Passacaglia in three or four voices; variations** | KWB.036 (three- and four-voice part), KEN.19.02, KEN.19.A | P10, P16 | Bach's C minor Passacaglia only in its original voice count |

## 3. Dependency map

```
P2 melody ──► P3 sequence ──► P10 2v ground ──► P21 3-4v passacaglia
   │              │                                   ▲
   │              ├──► P14 short pieces ──► P15 2-part invention ──► P18 3-part invention ──► P19 fugue ──► P20 chorale forms
   │              │          ▲                 ▲                        ▲                    ▲  ▲  ▲
P4 harmonic rhythm ─► P8 chromatic+modulation  │                        │                    │  │  │
   │                         │                 │                        │                    │  │  │
   └──► P6 task variety ──► P12 invertible ────┘──► P13 canon ──────────┼────────────────────┘  │  │
P1 drills ──► P5 suspensions, P7 3v drills                              │                       │  │
                                                     P17 imitation ─────┘───────────────────────┘  │
                         P8 ──► P16 tonal four voices ─────────────────────────────────────────────┘
M6 MusicXML / Bach corpus ──► P11 analysis ──► P14, P15 structural analysis
P9 self-tests: no prerequisites; each lands with its chapter
```

## 4. Proposed milestone order (to reconcile with the 12 December roadmap after the Fux audit)

| Milestone | Today's roadmap | Proposed |
|---|---|---|
| M1 | Tonal florid line, drills, rhythm leftovers | Unchanged (P1 plus Bach florid steps 3-4) |
| M2 | Kennan techniques: melody (ch.2), sequences, invertible (ch.9), canon (ch.8) | **M2a: finish chapters 2-6 and 11**: P2, P3, P4, P5, P6, P7, P9 (their self-tests). **M2b: techniques**: P8, P10, P12, P13 (two-voice canons first) |
| M3 | Four voices, ground bass, chorale prelude, chorales | P16 tonal four voices, P11 analysis (after M6 import), P14 short pieces, P21; chorale prelude moves to M4 because it needs fugue for the chorale fugue |
| M4 | Imitation and fugue | P15, P17, P18, P19, then P20 chorale forms |
| M5, M6 | Exam and exploration; MusicXML | M6 import moves before P11 (it supplies the PD encodings analysis needs); M5 unchanged |

Owner decisions this raises, in one place:

1. Adopt M2a (finish chapters 2-6 and 11 first) before the new techniques?
2. Chorale melodies as cantus (tune only): allowed under the Bach rule?
3. Q129: a Bach four-part chorale as the given model for a three-voice version?
4. Analysis exercises on PD Bach encodings (always shown in Bach's own voice count): go ahead?
5. The Workbook's pages 82-89 are not in the upload. Can they be scanned, or should chapter 18's Workbook tasks be planned from the contents page alone?
