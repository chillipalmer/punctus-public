/**
 * Third-species (4:1) parameters (rulebook-third-species.md §5). The names match
 * tools/ts_reference.py's `Params3`, so a fixture's `params` mean the same thing in both.
 * Third species inherits every first-species parameter; as in second species, the severity
 * options that first species keeps as rule settings are plain parameters here.
 */
import type { Params } from "../params";
import type { Sev } from "../second/params";

export type { Sev };
export type PenultShape = "quarters" | "halves" | "whole";

export interface Params3 extends Params {
  spacing_max_twelfth: Sev;
  overlap: Sev;
  consecutive_perfect_contrary: Sev;
  outline_dissonant: Sev;
  flat_mixed: Sev;
  /** CP3.RHYTHM.REST: the longest opening rest, in quarters. */
  rest_quarters: number;
  /** CP3.RHYTHM.BAR: the shapes allowed in the penultimate bar. */
  penult_shapes: readonly PenultShape[];
  /** CP3.VERT.THIRD_BEAT: "passing" is Fux's licence (pp.50–51); "never" is Jeppesen's;
   * "passing_or_neighbour" adds S&S's occasional neighbour there (p.59). */
  third_beat: "passing" | "never" | "passing_or_neighbour";
  /** CP3.VERT.WEAK_DISSONANCE: which dissonant neighbour notes a weak quarter may hold. */
  dissonant_neighbour: "none" | "lower" | "both";
  cambiata_up: Sev;
  /** The double neighbour (S&S pp.59–62): allowed, or judged as a skip into or out of a dissonance. */
  double_neighbour: boolean;
  /** CP3.VERT.THIRD_BEAT: two passing dissonances in a row filling a fourth, on the second and
   * third or third and fourth quarters (S&S's own Ex. 3-41a). One of the masters' allowances
   * (rule-profile-comparison.md §10). */
  double_passing: boolean;
  /** The leading tone on the next-to-last quarter of the penultimate bar, then a third down and a
   * fourth up to the final (Mozart in S&S p.70; Jeppesen p.126). Off: judged as a leap into the
   * final (CP1.CAD.APPROACH, CP1.CAD.PENULT_INTERVAL, CP1.PERFECT.LEAP_INTO_OCTAVE). */
  cadence_lt_leap: boolean;
  near_perfects: Sev;
  downbeat_perfect_run: Sev;
  open_imperfect_after_rest: boolean;
  double_leap_strict: Sev;
  skip_up_accented: Sev;
  weak_third_down: Sev;
  leap_after_run: Sev;
  repeat: "error" | "warning" | "inherit";
  mel_leap_severity: Sev;
  lt_skip_up: Sev;
  /** MEL.INTERVAL.FORBIDDEN for a descending minor sixth (Q56): Fux writes it (Figs.57, 75). */
  minor_sixth_down: Sev;
  /** CP1.CAD.LEADING_TONE: error, or suggestion where it is customary but optional. */
  leading_tone: Sev;
}

/** The reference checker's defaults: the strict profile. */
export const DEFAULT_PARAMS3: Params3 = {
  max_parallel_imperfect_run: 3,
  leap_recovery_min_semis: 6,
  ambitus_warn_semis: 17,
  ambitus_error_semis: 19,
  spacing_warn_semis: 24,
  spacing_suggest_semis: 16,
  spacing_suggest_notes: 2,
  similar_share_suggest: 0.5,
  max_repetitions_total: 2,
  crossing_suggest_bars: 4,
  closing_classes: ["1", "8"],
  leap_share_suggest: 0.5,
  simultaneous_leap_max_semis: 5,
  flat_mixed_window: 4,
  opening_unison_leap: false,
  spacing_max_twelfth: "off",
  overlap: "suggestion",
  consecutive_perfect_contrary: "off",
  outline_dissonant: "warning",
  flat_mixed: "warning",
  rest_quarters: 1,
  penult_shapes: ["quarters"],
  third_beat: "passing",
  dissonant_neighbour: "lower",
  cambiata_up: "error",
  double_neighbour: false,
  double_passing: false,
  cadence_lt_leap: false,
  near_perfects: "error",
  downbeat_perfect_run: "warning",
  open_imperfect_after_rest: false,
  double_leap_strict: "warning",
  skip_up_accented: "suggestion",
  weak_third_down: "suggestion",
  leap_after_run: "suggestion",
  repeat: "error",
  mel_leap_severity: "warning",
  lt_skip_up: "warning",
  minor_sixth_down: "warning",
  major_sixth_up: "error",
  phrygian_fifth_close: false,
  major_sixth_down: "error",
  dim_leap_return: false,
  open_tonic_chord: false,
  key_raised_degrees: false,
  cantus_lt_close: false,
  cadence_bass_dominant: false,
  leading_tone: "error",
};

/** Third-species settings of each profile, as overrides on the defaults (rulebook §5). */
export const PROFILES3: Readonly<Record<string, Partial<Params3>>> = {
  "strict-fux-2v": {},
  "fux-literal": {
    minor_sixth_down: "off",
    closing_classes: ["1", "5", "8"],
    dissonant_neighbour: "none",
    near_perfects: "off",
    downbeat_perfect_run: "off",
    double_leap_strict: "off",
    skip_up_accented: "off",
    weak_third_down: "off",
    leap_after_run: "off",
    repeat: "inherit",
    mel_leap_severity: "suggestion",
    outline_dissonant: "off",
  },
  // The Gran lecture series (YouTube, 2019; rule-profile-comparison.md §8): the leading tone is
  // customary but optional (Part 3), consecutive perfect intervals are avoided even by contrary
  // motion (Part 3), and voice crossing is avoided where possible (Part 3).
  "gran-lectures": {
    leading_tone: "suggestion",
    consecutive_perfect_contrary: "warning",
    crossing_suggest_bars: 0,
  },
  // Salzer and Schachter, Counterpoint in Composition (rule-profile-comparison.md §9): antiparallel
  // fifths and octaves are to be avoided (p.18), overlap is avoided (p.19), and crossings are best
  // excluded at this stage (p.19).
  "salzer-schachter": {
    // The masters' own exceptions, accepted by the project owner (rule-profile-comparison.md §10)
    major_sixth_up: "off",
    double_passing: true,
    cadence_lt_leap: true,
    consecutive_perfect_contrary: "error",
    overlap: "warning",
    crossing_suggest_bars: 0,
    // both dissonant neighbours (pp.58-59), a third-quarter neighbour used sparingly (p.59), the
    // double neighbour (pp.59-62) and the upward cambiata (p.63)
    dissonant_neighbour: "both",
    third_beat: "passing_or_neighbour",
    double_neighbour: true,
    cambiata_up: "off",
  },
  prout: {
    // Prout, Counterpoint: Strict and Free (1890). Shared with salzer-schachter: the rising major
    // sixth, contrary fifths and octaves (§25), overlap and crossing (§31)
    major_sixth_up: "off",
    consecutive_perfect_contrary: "error",
    overlap: "warning",
    crossing_suggest_bars: 0,
    // every sixth (§17), diminished leaps that return within (§19), the tonic-chord opening
    // (§§123, 182, 229, 266), the raised sixth and seventh as scale notes (§§186, 219-220)
    minor_sixth_down: "off",
    major_sixth_down: "off",
    dim_leap_return: true,
    open_tonic_chord: true,
    key_raised_degrees: true,
    // quarters: passing notes on any quarter, auxiliary notes above and below, changing notes
    // (§§205-216), as salzer-schachter
    double_passing: true,
    cadence_lt_leap: true,
    dissonant_neighbour: "both",
    third_beat: "passing_or_neighbour",
    double_neighbour: true,
    cambiata_up: "off",
  },
  "renaissance-vocal": {
    // Gauldin 16c p.29: the voices are "never" more than a twelfth apart (profile audit 2026-12-10)
    spacing_max_twelfth: "warning",
    // The masters' own exceptions, accepted by the project owner (rule-profile-comparison.md §10)
    phrygian_fifth_close: true,
    cadence_lt_leap: true,
    minor_sixth_down: "error",
    rest_quarters: 3,
    penult_shapes: ["quarters", "halves", "whole"],
    third_beat: "never",
    near_perfects: "warning",
    downbeat_perfect_run: "off",
    open_imperfect_after_rest: true,
    skip_up_accented: "warning",
    weak_third_down: "warning",
    leap_after_run: "off",
  },
};

export function params3(profile: string, extra: Partial<Params3> = {}): Params3 {
  const p = PROFILES3[profile];
  if (!p) throw new Error(`Profile ${profile} has no third-species settings`);
  return { ...DEFAULT_PARAMS3, ...p, ...extra };
}
