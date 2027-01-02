/**
 * The curated cantus library (mvp-plan §2.1; exercise-generation.md §4.1; cantus-sources.md).
 * Historical cantus firmi in the public domain come first, transcribed from the old prints, then
 * Punctus's own. Each records where it comes from and how many fully clean counterpoints exist
 * above and below it (exact, or a lower bound when the count stopped at its budget).
 */
import { PROFILES } from "../counterpoint/profiles";
import type { Step } from "../music/pitch";
import type { Starter } from "./exercises";
import { isTonalProfile, KENNAN_LIBRARY, KENNAN_SIDES } from "./kennan";
import { KENNAN_RHYTHM_LIBRARY } from "./kennanRhythm";

export interface CleanCount {
  count: number;
  /** False: the search stopped at its budget, so the true number is at least `count`. */
  exact: boolean;
}

export interface CantusEntry extends Starter {
  final: Step;
  /**
   * Modal (a church mode) or tonal (a major or minor key). Each profile offers only the cantus
   * that fit its style (docs/historical-examples.md §2): a tonal cantus is never judged by the
   * modal profiles, and is analysed on its tonic as the final until tonal frames exist.
   */
  style: CantusStyle;
  /** For a tonal cantus, its key ("C major"). */
  key?: string;
  /**
   * A metred cantus of the tonal stage (library/kennan.ts): its time signature, with the bars of
   * `cf` separated by "|". Absent: one whole note per bar.
   */
  metre?: string;
  /** The sides on which a Kennan 1:1 solution exists: the tonal stage offers only those. */
  kennan?: readonly ("above" | "below")[];
  /**
   * A chromatic cantus of the tonal stage (rulebook-tonal-chromatic.md): its exercises read
   * applied chords and the Neapolitan, and allow chromatic notes.
   */
  chromatic?: boolean;
  /** A modulating cantus (rulebook-tonal-modulation.md): its key plan, the first = `key`. */
  keys?: readonly string[];
  /**
   * Offered only under these profiles: a key plan that Bach uses and Kennan does not teach
   * (rulebook-bach-practice.md §3b). Absent: every profile of its style.
   */
  profiles?: readonly string[];
  /**
   * A cantus in two phrases (rulebook-tonal-harmonic-rhythm.md): the 1-based notes that end a
   * phrase inside it, where the counterpoint makes an interior cadence (Kennan pp.28-29).
   */
  phrases?: readonly number[];
  /**
   * Imply an altered harmony at these 1-based notes, marked * (Workbook p.15;
   * rulebook-tonal-task-variety.md §4). With `chromatic`.
   */
  marks?: readonly number[];
  /** A chorale tune (library/kennanRhythm.ts): the 1-based beats its fermata notes are struck on. */
  fermatas?: readonly number[];
  /** The tonal stage: the highest note of the counterpoint, where the usual one is too low. */
  cptHigh?: string;
  /**
   * A cantus in mixed values for freer rhythm (rulebook-tonal-rhythm.md, library/kennanRhythm.ts):
   * `cf` gives each pitch its value in beats after ":" ("E4:2 D4"). Offered in the florid stages
   * only, never note against note.
   */
  rhythm?: boolean;
  origin: "historical" | "original";
  /** Originals are checked by the rules and the solver, and still need a teacher's review. */
  teacherReviewed: boolean;
  /**
   * Fully clean counterpoints (no error, warning or suggestion) under strict-fux-2v, or under
   * salzer-schachter for a tonal cantus.
   */
  clean: { above: CleanCount; below: CleanCount };
}

export type CantusStyle = "modal" | "tonal";

export const LIBRARY: readonly CantusEntry[] = [
  // Fux, Gradus ad Parnassum (Vienna, 1725), first species, one cantus per mode (cantus-sources §3)
  {
    id: "fux-d",
    name: "Fux, D mode",
    final: "D",
    style: "modal",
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
    style: "modal",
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
    style: "modal",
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
    style: "modal",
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
    style: "modal",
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
    style: "modal",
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
    style: "modal",
    cf: "C4 D4 F4 E4 G4 F4 E4 D4 C4",
    source: "Cherubini, Treatise (Eng. tr.), Ex.113 p.37 (an octave higher)",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 290, exact: true }, below: { count: 66, exact: true } },
  },
  // Albrechtsberger, Gründliche Anweisung zur Composition (1790), his C cantus (pp.30, 42, 52, 62, 70)
  {
    id: "albrechtsberger-c",
    name: "Albrechtsberger, C mode",
    final: "C",
    style: "modal",
    cf: "C4 A3 D4 B3 C4 E3 F3 G3 A3 B3 C4 E4 D4 C4",
    source:
      "Albrechtsberger, Gründliche Anweisung zur Composition (1790), p.30 (soprano, an octave higher); tenor on pp.52 and 70",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 2158, exact: false }, below: { count: 3232, exact: false } },
  },
  // Punctus's own: checked by the CF rules and the solver; awaiting a teacher's review
  {
    id: "cf1",
    name: "Punctus 1, D mode",
    final: "D",
    style: "modal",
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
    style: "modal",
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
    style: "modal",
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
    style: "modal",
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
    style: "modal",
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
    style: "modal",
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
    style: "modal",
    cf: "C4 E4 D4 F4 E4 A4 G4 F4 E4 D4 C4",
    source: "Original",
    origin: "original",
    teacherReviewed: false,
    clean: { above: { count: 1486, exact: true }, below: { count: 223, exact: true } },
  },
];

/**
 * Tonal cantus (major and minor keys), kept apart from LIBRARY, which holds the modal cantus
 * that the modal profiles, the generator's tests and the Fux models are built on.
 */
export const TONAL_LIBRARY: readonly CantusEntry[] = [
  // Cherubini's model lessons in C major (Treatise, Clarke tr. 1854, pp.11-20; §5 of
  // cantus-sources.md): tonal, so offered by the major/minor profiles only. His subjects are not
  // built to Fux's cantus rules (a repeated note, a climax touched twice), so only the modal
  // entries are held to them. Clean counts under salzer-schachter.
  {
    id: "cherubini-s1",
    name: "Cherubini, subject 1 (C major)",
    final: "C",
    style: "tonal",
    key: "C major",
    cf: "C4 F4 E4 A3 D4 E4 F4 E4 C4 G4 F#4 A4 G4 G4 E4 F4 D4 C4",
    source: "Cherubini, Treatise (Clarke tr., 1854), Ex.29 p.11, first-order lesson",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 0, exact: false }, below: { count: 930, exact: false } },
  },
  {
    id: "cherubini-s2",
    name: "Cherubini, subject 2 (C major)",
    final: "C",
    style: "tonal",
    key: "C major",
    cf: "C4 E4 D4 G4 E4 A4 G4 F4 E4 A4 F4 D4 C4",
    source: "Cherubini, Treatise (Clarke tr., 1854), Ex.48 p.15 and Ex.61 p.17",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 2410, exact: false }, below: { count: 720, exact: true } },
  },
  {
    id: "cherubini-s3",
    name: "Cherubini, subject 3 (C major)",
    final: "C",
    style: "tonal",
    key: "C major",
    cf: "C4 D4 E4 F4 D4 E4 C4 B3 D4 B3 C4 D4 E4 F4 D4 E4 D4 C4",
    source: "Cherubini, Treatise (Clarke tr., 1854), Ex.75 pp.18-19",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 4338, exact: false }, below: { count: 603, exact: false } },
  },
  {
    id: "cherubini-s4",
    name: "Cherubini, subject 4 (C major)",
    final: "C",
    style: "tonal",
    key: "C major",
    cf: "C4 F4 D4 G4 E4 A4 G4 F4 G4 E4 F4 D4 E4 F4 E4 D4 C4",
    source: "Cherubini, Treatise (Clarke tr., 1854), Ex.80 pp.19-20",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 638, exact: false }, below: { count: 1245, exact: false } },
  },
  // Prout's worked examples (Counterpoint: Strict and Free, 1890; §5 of cantus-sources.md), his
  // subjects transposed to C major or A minor (he writes them in several keys for the voices'
  // ranges). Short teaching subjects, tonal, offered by the major/minor profiles only. His first
  // minor subject (§147) ends leading note to tonic in the subject itself, a cadence the
  // salzer-schachter rules cannot set without an error, so it stays out of the library and its
  // twelve settings are fixtures only (docs/historical-examples.md §4).
  {
    id: "prout-major-1",
    name: "Prout, major subject 1",
    final: "C",
    style: "tonal",
    key: "C major",
    cf: "C4 E4 A4 G4 F4 E4 D4 C4",
    source: "Prout, Counterpoint: Strict and Free (1890), §133 p.64 (§§134-145, 231-233)",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 17, exact: true }, below: { count: 8, exact: true } },
  },
  {
    id: "prout-major-2",
    name: "Prout, major subject 2",
    final: "C",
    style: "tonal",
    key: "C major",
    cf: "C4 G4 E4 A4 F4 E4 D4 C4",
    source: "Prout, Counterpoint: Strict and Free (1890), §189 p.82 (§§190-193)",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 23, exact: true }, below: { count: 5, exact: true } },
  },
  {
    id: "prout-minor-2",
    name: "Prout, minor subject 2",
    final: "A",
    style: "tonal",
    key: "A minor",
    cf: "A3 E4 C4 F4 D4 C4 B3 A3",
    source: "Prout, Counterpoint: Strict and Free (1890), §194 p.84 (§§195-198), from G minor",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 17, exact: true }, below: { count: 15, exact: true } },
  },
  {
    id: "prout-minor-3",
    name: "Prout, minor subject 3",
    final: "A",
    style: "tonal",
    key: "A minor",
    cf: "A3 B3 C4 D4 E4 C4 B3 A3",
    source:
      "Prout, Counterpoint: Strict and Free (1890), §273 p.109 (§§274-277), from C, G and E minor",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 35, exact: true }, below: { count: 30, exact: true } },
  },
  // Dubois's subjects (Traité de contrepoint et de fugue, 1901), transposed to C major or A minor.
  // His first-species subject is Cherubini's second (cherubini-s2); his modulating subjects for
  // second and third species (pp.12, 15) are fixtures only.
  {
    id: "dubois-major-1",
    name: "Dubois, major subject 1",
    final: "C",
    style: "tonal",
    key: "C major",
    cf: "C4 D4 E4 F4 G4 A4 D4 G4 E4 A4 G4 F4 E4 D4 C4",
    source: "Dubois, Traité de contrepoint et de fugue (1901), p.18 (fourth species), in C",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 3011, exact: false }, below: { count: 2290, exact: false } },
  },
  {
    id: "dubois-major-2",
    name: "Dubois, major subject 2",
    final: "C",
    style: "tonal",
    key: "C major",
    cf: "C4 A3 B3 C4 D4 G3 A3 B3 E4 D4 C4",
    source: "Dubois, Traité de contrepoint et de fugue (1901), p.21 (fifth species), from F and C",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 770, exact: true }, below: { count: 896, exact: true } },
  },
  {
    id: "dubois-major-3",
    name: "Dubois, major subject 3",
    final: "C",
    style: "tonal",
    key: "C major",
    cf: "C4 D4 E4 F4 D4 E4 C4 B3 D4 E4 F4 D4 E4 D4 C4",
    source: "Dubois, Traité de contrepoint et de fugue (1901), p.21 (fifth species), in C",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 3323, exact: false }, below: { count: 1674, exact: false } },
  },
  {
    id: "dubois-minor-1",
    name: "Dubois, minor subject 1",
    final: "A",
    style: "tonal",
    key: "A minor",
    cf: "A3 G#3 A3 C4 D4 E4 C4 B3 C4 F4 D4 E4 D4 C4 B3 A3",
    source:
      "Dubois, Traité de contrepoint et de fugue (1901), p.15 (third species), from D and G minor",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 769, exact: false }, below: { count: 2303, exact: false } },
  },
  {
    id: "dubois-minor-2",
    name: "Dubois, minor subject 2",
    final: "A",
    style: "tonal",
    key: "A minor",
    cf: "A3 D4 B3 C4 B3 E4 D4 B3 G3 A3 B3 C4 B3 A3",
    source:
      "Dubois, Traité de contrepoint et de fugue (1901), p.18 (fourth species), from D and C minor",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 1200, exact: false }, below: { count: 1871, exact: false } },
  },
  // Lehmann's exercise subjects (A Treatise on Simple Counterpoint in Forty Lessons, Schirmer;
  // Gutenberg ebook 16342), transposed to C major or A minor. Page numbers are the book's. His
  // subjects of Fig.61a and Fig.83a end leading note to tonic, which the S&S cadence rule cannot
  // set, so they are left out (historical-examples.md §6).
  {
    id: "lehmann-major-1",
    name: "Lehmann, major subject 1",
    final: "C",
    style: "tonal",
    key: "C major",
    cf: "C4 D4 F4 E4 G4 F4 E4 D4 C4",
    source:
      "Lehmann, Simple Counterpoint in Forty Lessons, Fig.16a p.5 (also Fig.61b in 3/2), in C",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 179, exact: true }, below: { count: 38, exact: true } },
  },
  {
    id: "lehmann-major-2",
    name: "Lehmann, major subject 2",
    final: "C",
    style: "tonal",
    key: "C major",
    cf: "C4 E4 D4 G4 E4 A4 G4 F4 E4 C4 F4 D4 C4",
    source: "Lehmann, Simple Counterpoint in Forty Lessons, Fig.33b p.9, from F",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 4997, exact: true }, below: { count: 208, exact: true } },
  },
  {
    id: "lehmann-major-3",
    name: "Lehmann, major subject 3",
    final: "C",
    style: "tonal",
    key: "C major",
    cf: "C4 D4 E4 A4 G4 C4 F4 D4 C4",
    source: "Lehmann, Simple Counterpoint in Forty Lessons, Fig.54 p.15, from B-flat",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 145, exact: true }, below: { count: 15, exact: true } },
  },
  {
    id: "lehmann-major-4",
    name: "Lehmann, major subject 4",
    final: "C",
    style: "tonal",
    key: "C major",
    cf: "C4 D4 E4 F4 G4 A4 D4 F4 E4 D4 C4",
    source: "Lehmann, Simple Counterpoint in Forty Lessons, Fig.70 p.19, from E-flat",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 884, exact: true }, below: { count: 159, exact: true } },
  },
  {
    id: "lehmann-major-5",
    name: "Lehmann, major subject 5",
    final: "C",
    style: "tonal",
    key: "C major",
    cf: "C4 E4 D4 G4 E4 F4 E4 D4 C4",
    source: "Lehmann, Simple Counterpoint in Forty Lessons, Fig.72a p.20, from F",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 207, exact: true }, below: { count: 8, exact: true } },
  },
  {
    id: "lehmann-minor-1",
    name: "Lehmann, minor subject 1",
    final: "A",
    style: "tonal",
    key: "A minor",
    cf: "A3 C4 B3 A3 D4 C4 E4 D4 C4 B3 A3",
    source:
      "Lehmann, Simple Counterpoint in Forty Lessons, Fig.16b p.5 (also Fig.83b), from D minor",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 1157, exact: true }, below: { count: 294, exact: true } },
  },
  {
    id: "lehmann-minor-2",
    name: "Lehmann, minor subject 2",
    final: "A",
    style: "tonal",
    key: "A minor",
    cf: "A3 F3 G3 F3 D3 D4 C4 A3 B3 A3",
    source:
      "Lehmann, Simple Counterpoint in Forty Lessons, Fig.33a p.9 (also Fig.72b in 3/2), from E minor",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 235, exact: true }, below: { count: 36, exact: true } },
  },
  // Schenker's own cantus in C (Kontrapunkt I, 1910, pp.235, 295, 398: tasks 9-10, 16-17, 12-13).
  {
    id: "schenker-major-1",
    name: "Schenker, major subject",
    final: "C",
    style: "tonal",
    key: "C major",
    cf: "C4 D4 F4 E4 F4 G4 A4 G4 E4 D4 C4",
    source: "Schenker, Kontrapunkt I (1910), p.235 and later task lists",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 541, exact: true }, below: { count: 191, exact: true } },
  }, // Kitson's subjects (The Art of Counterpoint, 1907; archive.org artofcounterpoin00kitsuoft), transposed
  // to C major or A minor. Subjects whose settings modulate, that repeat a note, or that end on the
  // third are left out, as are those the cantus rules reject (historical-examples.md §8).
  {
    id: "kitson-major-1",
    name: "Kitson, major subject 1",
    final: "C",
    style: "tonal",
    key: "C major",
    cf: "C4 B3 C4 A3 B3 C4 F4 G4 A4 F4 E4 D4 C4",
    source: "Kitson, The Art of Counterpoint (1907), p.28, first-species example 2, in C",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 3203, exact: false }, below: { count: 1855, exact: false } },
  },
  {
    id: "kitson-major-2",
    name: "Kitson, major subject 2",
    final: "C",
    style: "tonal",
    key: "C major",
    cf: "C4 F4 G4 A4 F4 E4 F4 D4 C4",
    source: "Kitson, The Art of Counterpoint (1907), p.47, second-species example 1, in C",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 253, exact: true }, below: { count: 43, exact: true } },
  },
  {
    id: "kitson-major-3",
    name: "Kitson, major subject 3",
    final: "C",
    style: "tonal",
    key: "C major",
    cf: "C4 D4 E4 C4 F4 D4 G4 E4 F4 D4 B3 D4 C4",
    source: "Kitson, The Art of Counterpoint (1907), p.47, second-species example 2, in C",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 1211, exact: false }, below: { count: 779, exact: false } },
  },
  {
    id: "kitson-major-4",
    name: "Kitson, major subject 4",
    final: "C",
    style: "tonal",
    key: "C major",
    cf: "C4 D4 G4 A4 B4 D5 C5 A4 G4 E4 F4 D4 C4",
    source: "Kitson, The Art of Counterpoint (1907), p.48, second-species example 4, from D",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 320, exact: true }, below: { count: 881, exact: true } },
  },
  {
    id: "kitson-major-5",
    name: "Cambridge Mus.B. subject, May 1904",
    final: "C",
    style: "tonal",
    key: "C major",
    cf: "C4 G4 A4 G4 F4 E4 F4 D4 E4 G4 F4 E4 D4 C4",
    source:
      "Kitson, The Art of Counterpoint (1907), pp.48 and 84: the cantus set at the Cambridge Mus.B. examination of May 1904, in C",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 2952, exact: false }, below: { count: 2198, exact: false } },
  },
  {
    id: "kitson-major-6",
    name: "Kitson, major subject 5",
    final: "C",
    style: "tonal",
    key: "C major",
    cf: "C4 D4 E4 F4 G4 E4 F4 E4 D4 C4",
    source: "Kitson, The Art of Counterpoint (1907), p.99, fifth-species example 1, from E-flat",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 412, exact: true }, below: { count: 90, exact: true } },
  },
  {
    id: "kitson-minor-1",
    name: "Kitson, minor subject 1",
    final: "A",
    style: "tonal",
    key: "A minor",
    cf: "A3 B3 E3 C4 D4 C4 B3 A3",
    source: "Kitson, The Art of Counterpoint (1907), p.85, fourth-species example 3, in A minor",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 9, exact: true }, below: { count: 4, exact: true } },
  },
  {
    id: "kitson-minor-2",
    name: "Kitson, minor subject 2",
    final: "A",
    style: "tonal",
    key: "A minor",
    cf: "A3 B3 D4 F4 E4 A3 G#3 B3 A3",
    source: "Kitson, The Art of Counterpoint (1907), p.86, fourth-species example 5, from G minor",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 14, exact: true }, below: { count: 1, exact: true } },
  },
  {
    id: "kitson-minor-3",
    name: "Kitson, minor subject 3",
    final: "A",
    style: "tonal",
    key: "A minor",
    cf: "A3 B3 C4 D4 E4 C4 D4 C4 B3 A3",
    source:
      "Kitson, The Art of Counterpoint (1907), p.100, fifth-species examples 2-3, from E-flat minor",
    origin: "historical",
    teacherReviewed: true,
    clean: { above: { count: 130, exact: true }, below: { count: 123, exact: true } },
  },
];

/** Every curated cantus, modal then tonal. */
export const ALL_CANTUS: readonly CantusEntry[] = [...LIBRARY, ...TONAL_LIBRARY];

/**
 * What the tonal stage offers (rulebook-tonal.md §5): the metred cantus, then the whole-note
 * tonal cantus on the sides where a Kennan solution exists (KENNAN_SIDES).
 */
export const KENNAN_OFFER: readonly CantusEntry[] = [
  ...KENNAN_LIBRARY,
  ...TONAL_LIBRARY.flatMap((e) => {
    const sides = KENNAN_SIDES[e.id];
    return sides?.length ? [{ ...e, kennan: sides }] : [];
  }),
  ...KENNAN_RHYTHM_LIBRARY,
];

/** A curated cantus by id, modal or tonal, the tonal stage's metred cantus included. */
export function findCantus(id: string): CantusEntry | undefined {
  return ALL_CANTUS.find((e) => e.id === id) ?? KENNAN_OFFER.find((e) => e.id === id);
}

/** Budget for the library's clean counts: exact below this many answers and nodes. */
export const COUNT_LIMIT = 5_000;
export const COUNT_NODES = 400_000;

/** The styles a profile's frames admit: "mode" gives modal, "key" gives tonal. */
export function profileStyles(profileId: string | undefined): readonly CantusStyle[] {
  const frames = PROFILES[profileId ?? "strict-fux-2v"]?.appliesTo.frames ?? ["mode"];
  const styles: CantusStyle[] = [];
  if (frames.includes("mode")) styles.push("modal");
  if (frames.includes("key")) styles.push("tonal");
  return styles;
}

/** The library cantus a profile offers (docs/historical-examples.md §2). */
export function libraryFor(profileId: string | undefined): readonly CantusEntry[] {
  if (isTonalProfile(profileId))
    return KENNAN_OFFER.filter((e) => !e.profiles || e.profiles.includes(profileId as string));
  const styles = profileStyles(profileId);
  return ALL_CANTUS.filter((e) => styles.includes(e.style));
}

/** The profile a cantus's clean counts and checks use when no other is chosen. */
export function defaultProfileFor(e: Pick<CantusEntry, "style">): string {
  return e.style === "tonal" ? "salzer-schachter" : "strict-fux-2v";
}
