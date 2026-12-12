# Coverage plan: Kennan and Fux together

Status: draft 1 (2026-12-12), for the owner to confirm. It reconciles the 12 December roadmap (M1-M6) with the gap registers `kennan-gaps.md` (P1-P21) and `fux-gaps.md` (F1-F8). It replaces nothing yet: once confirmed, the roadmap document is updated to match.

## Where things stand

| Source | Items | Full | Partial | Missing | Unsuitable |
|---|---|---|---|---|---|
| Kennan text | 144 | 25 | 27 | 86 | 6 |
| Kennan Workbook | 40 | 3 | 10 | 27 | 0 |
| Fux, *Gradus* (1725) | 37 | 18 | 4 | 11 | 4 |

Fux's species (Exercises I-III) are essentially complete. Fux's open work is imitation, double counterpoint and fugue (Exercises IV-V), which overlaps Kennan's chapters 9, 13 and 15-17. So the two sources meet in the same engines, and should be built together, one profile each.

## Dependency map (packages)

```
Foundations (no prerequisites)
  P2 tonal melody · P4 harmonic rhythm, cadences · P1 drills · P9/F8 self-tests, reading pages · F6 modes lesson · F1, F2 Fux leftovers

Finish chapters 2-6 and 11
  P2 ──► P3 sequence
  P1 ──► P5 suspensions in full, P7 three-voice drills
  P4 ──► P6 task variety (chorale cantus, chained own-1:1 tasks)
  P4 ──► P8 chromaticism and modulation in every stage and in three voices

Techniques
  P6 ──► P12 invertible (Kennan) + F4 double counterpoint (Fux): one engine
  P12 ──► P13 canon (two voices; three or more after P16)
  P3, P4 ──► P10 two-voice ground
  F6 ──► F3 free dissonance and imitation (Fux)

Longer forms and four voices
  P8 ──► P16 tonal four voices
  M6 MusicXML import ──► P11 analysis (labelling) ──► structural analysis
  P3, P4, P8, P11 ──► P14 short pieces ──► P15 two-part invention

Imitation and fugue
  P2, P8 ──► P17 real and tonal answers (Kennan)
  P15, P17 ──► P18 three-part invention, trio sonata
  F3, F4, P13, P16, P17, P18 ──► P19 fugue (Kennan) + F5 fugue (Fux): one engine
  P16, P19 ──► P20 chorale forms ; P10, P16 ──► P21 passacaglia in three or four voices
  F5 ──► F7 church style
```

## Proposed milestones

| Milestone | 12 December roadmap | Proposed |
|---|---|---|
| **M1** | Tonal florid, drills, rhythm leftovers | Unchanged: P1, Bach florid steps 3-4, 4:1 rhythm answers, 12/8 3:1 answer |
| **M2a** (new) | (part of M2) | **Finish what is built**: P2 melody, P3 sequence, P4 harmonic rhythm and cadences (Q80, Q81), P5 suspensions (Q91), P6 task variety, P7 three-voice drills, P9 self-tests, F1, F2, F6 |
| **M2b** | M2: melody, sequences, invertible, canon | **Techniques**: P8 chromaticism and modulation everywhere, P12 + F4 invertible / double counterpoint, P13 two-voice canon, P10 two-voice ground, F3 imitation (Fux) |
| **M6** (moved earlier) | Side work | MusicXML export, then import, before P11: it supplies the public-domain encodings that analysis needs |
| **M3** | Four voices, ground bass, chorale prelude, chorales | P16 tonal four voices, P11 analysis, P14 short pieces, P21 passacaglia, canons in three or more voices. The chorale prelude moves to M4, since the chorale fugue needs fugue |
| **M4** | Imitation and fugue | P15, P17, P18, then P19 + F5 fugue, then P20 chorale forms, then F7 |
| **M5** | Exam and exploration, between M2 and M3 | Unchanged |

What moved, and why:

1. **M2 splits.** The gaps in chapters 2-6 and 11 are formats and variants (single line, sequence, error detection, labelling, chorale cantus), which are cheaper than new techniques and are prerequisites for them.
2. **The two-voice ground moves from M3 to M2b**, because Kennan sets it straight after chapter 6.
3. **MusicXML import comes before analysis.** Eighteen Kennan items ask the student to label real music.
4. **Kennan and Fux share engines.** Invertible and double counterpoint are one engine with two profiles; so are fugue answers and expositions.
5. **The chorale prelude moves to M4**, after fugue.

## Owner decisions

1. Adopt M2a (finish chapters 2-6 and 11) before the new techniques? (asked 2026-12-12)
2. Chorale melodies as cantus (the tune only): allowed under the Bach rule?
3. Q129: a Bach four-part chorale as the given model for a three-voice version?
4. Analysis exercises on public-domain Bach encodings, always in Bach's own voice count?
5. Workbook pp.82-89 are not in the upload: scan them, or plan chapter 18 from the contents page?
6. Fux source: use the 1725 Latin as the reference (with our own working translation), and Mizler 1742 to check readings?
