/**
 * The curated cantus library (mvp-plan §2.1; exercise-generation.md §4.1; cantus-sources.md).
 * Historical cantus firmi in the public domain come first, transcribed from the old prints, then
 * Punctus's own. Each records where it comes from and how many fully clean counterpoints exist
 * above and below it (exact, or a lower bound when the count stopped at its budget).
 */
import type { Step } from "../music/pitch";
import type { Starter } from "./exercises";

export interface CleanCount {
  count: number;
  /** False: the search stopped at its budget, so the true number is at least `count`. */
  exact: boolean;
}

export interface CantusEntry extends Starter {
  final: Step;
  origin: "historical" | "original";
  /** Originals are checked by the rules and the solver, and still need a teacher's review. */
  teacherReviewed: boolean;
  /** Fully clean counterpoints (no error, warning or suggestion) under strict-fux-2v. */
  clean: { above: CleanCount; below: CleanCount };
}

export const LIBRARY: readonly CantusEntry[] = [
  // Fux, Gradus ad Parnassum (Vienna, 1725), first species, one cantus per mode (cantus-sources §3)
  {
    id: "fux-d",
    name: "Fux, D mode",
    final: "D",
    cf: "D4 F4 E4 D4 G4 F4 A4 G4 F4 E4 D4",
    source: "Fux, Gradus ad Parnassum (1725), p.47",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 1027, exact: true }, below: { count: 227, exact: true } },
  },
  {
    id: "fux-e",
    name: "Fux, E mode",
    final: "E",
    cf: "E4 C4 D4 C4 A3 A4 G4 E4 F4 E4",
    source: "Fux, Gradus ad Parnassum (1725), p.51 (alto clef)",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 614, exact: true }, below: { count: 197, exact: true } },
  },
  {
    id: "fux-f",
    name: "Fux, F mode",
    final: "F",
    cf: "F3 G3 A3 F3 D3 E3 F3 C4 A3 F3 G3 F3",
    source: "Fux, Gradus ad Parnassum (1725), p.52 (tenor clef)",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 2805, exact: true }, below: { count: 467, exact: true } },
  },
  {
    id: "fux-g",
    name: "Fux, G mode",
    final: "G",
    cf: "G3 C4 B3 G3 C4 E4 D4 G4 E4 C4 D4 B3 A3 G3",
    source: "Fux, Gradus ad Parnassum (1725), p.53",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 1150, exact: false }, below: { count: 2503, exact: false } },
  },
  {
    id: "fux-a",
    name: "Fux, A mode",
    final: "A",
    cf: "A3 C4 B3 D4 C4 E4 F4 E4 D4 C4 B3 A3",
    source: "Fux, Gradus ad Parnassum (1725), p.55",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 1475, exact: true }, below: { count: 607, exact: true } },
  },
  // Fux's C cantus: not in the first-species chapter, but given in second species (cantus-sources §3B)
  {
    id: "fux-c",
    name: "Fux, C mode",
    final: "C",
    cf: "C4 E4 F4 G4 E4 A4 G4 E4 F4 E4 D4 C4",
    source: "Fux, Gradus ad Parnassum (1725), second species, Figs.44–45 (Mann 1965 p.48)",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 1498, exact: true }, below: { count: 173, exact: true } },
  },
  // Cherubini, Treatise on Counterpoint and Fugue (Eng. tr.), the nine-note subject (§3A)
  {
    id: "cherubini-c",
    name: "Cherubini, C mode",
    final: "C",
    cf: "C4 D4 F4 E4 G4 F4 E4 D4 C4",
    source: "Cherubini, Treatise (Eng. tr.), Ex.113 p.37 (an octave higher)",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 290, exact: true }, below: { count: 66, exact: true } },
  },
  // Punctus's own: checked by the CF rules and the solver; awaiting a teacher's review
  {
    id: "cf1",
    name: "Punctus 1, D mode",
    final: "D",
    cf: "D4 F4 E4 G4 F4 A4 G4 F4 E4 D4",
    source: "Original",
    origin: "original",
    teacherReviewed: false,
    clean: { above: { count: 374, exact: true }, below: { count: 105, exact: true } },
  },
  {
    id: "punctus-d2",
    name: "Punctus 2, D mode",
    final: "D",
    cf: "D4 F4 E4 G4 A4 F4 D4 E4 F4 E4 D4",
    source: "Original",
    origin: "original",
    teacherReviewed: false,
    clean: { above: { count: 934, exact: true }, below: { count: 160, exact: true } },
  },
  {
    id: "punctus-e1",
    name: "Punctus 3, E mode",
    final: "E",
    cf: "E4 G4 F4 E4 A4 G4 C5 B4 A4 G4 F4 E4",
    source: "Original",
    origin: "original",
    teacherReviewed: false,
    clean: { above: { count: 1164, exact: true }, below: { count: 1252, exact: true } },
  },
  {
    id: "punctus-f1",
    name: "Punctus 4, F mode",
    final: "F",
    cf: "F3 G3 A3 C4 A3 D4 C4 A3 G3 F3",
    source: "Original",
    origin: "original",
    teacherReviewed: false,
    clean: { above: { count: 342, exact: true }, below: { count: 58, exact: true } },
  },
  {
    id: "punctus-g1",
    name: "Punctus 5, G mode",
    final: "G",
    cf: "G3 A3 C4 B3 E4 D4 C4 B3 A3 G3",
    source: "Original",
    origin: "original",
    teacherReviewed: false,
    clean: { above: { count: 235, exact: true }, below: { count: 176, exact: true } },
  },
  {
    id: "punctus-a1",
    name: "Punctus 6, A mode",
    final: "A",
    cf: "A3 C4 B3 E4 D4 C4 F4 E4 D4 C4 B3 A3",
    source: "Original",
    origin: "original",
    teacherReviewed: false,
    clean: { above: { count: 1818, exact: true }, below: { count: 680, exact: true } },
  },
  {
    id: "punctus-c1",
    name: "Punctus 7, C mode",
    final: "C",
    cf: "C4 E4 D4 F4 E4 A4 G4 F4 E4 D4 C4",
    source: "Original",
    origin: "original",
    teacherReviewed: false,
    clean: { above: { count: 1486, exact: true }, below: { count: 223, exact: true } },
  },
];

/** Budget for the library's clean counts: exact below this many answers and nodes. */
export const COUNT_LIMIT = 5_000;
export const COUNT_NODES = 400_000;
