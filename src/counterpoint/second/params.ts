/**
 * Second-species (2:1) parameters (rulebook-second-species.md §5). The names match
 * tools/ss_reference.py's `Params2`, so a fixture's `params` mean the same thing in both.
 * Second species inherits every first-species parameter; the severity options that first
 * species keeps as rule settings are plain parameters here, as in the reference checker.
 */
import type { Params } from "../params";

export type Sev = "error" | "warning" | "suggestion" | "info" | "off";
export type WholeNoteBar = "penultimate" | "antepenultimate";

export interface Params2 extends Params {
  spacing_max_twelfth: Sev;
  overlap: Sev;
  consecutive_perfect_contrary: Sev;
  outline_dissonant: Sev;
  double_leap_strict: Sev;
  flat_mixed: Sev;
  accented_perfects: Sev;
  accented_save_leap: number;
  /** S&S pp.41-42: accented perfects saved by a stepwise contrary approach and a stepwise
   * continuation in the same direction. */
  accented_save_step: boolean;
  accented_direct: Sev;
  afterbeat_perfects: Sev;
  weak_unison_exit: Sev;
  weak_unison_skip: Sev;
  penult_fifth: Sev;
  whole_note_bars: readonly WholeNoteBar[];
  repeat: "error" | "warning" | "inherit";
  downbeat_same_run: number;
  downbeat_same_run_severity: Sev;
  leap_across_bar: Sev;
  mel_leap_severity: Sev;
  lt_skip_up: Sev;
  /** MEL.INTERVAL.FORBIDDEN for a descending minor sixth (Q56): Fux writes it in Figs.41 and 42. */
  minor_sixth_down: Sev;
  /** CP1.CAD.LEADING_TONE: error, or suggestion where it is customary but optional. */
  leading_tone: Sev;
  /**
   * Ternary 3:1 (rulebook §8): which weak beats (2 = the middle note, 3 = the last) may hold a
   * passing dissonance. Fux p.49: the middle only; S&S pp.76-77: either; Jeppesen p.119: none.
   */
  ternary_dissonant_beats: readonly number[];
  /**
   * CP2.VERT.WEAK_DISSONANCE: a dissonant neighbour (auxiliary) note on a weak beat, in 2:1 and
   * 3:1 (Prout §§171, 237). Fux, S&S and Jeppesen allow only passing notes in second species.
   */
  dissonant_neighbour: "none" | "lower" | "both";
  /** A weak-beat dissonance reached by step from the downbeat and left by a third the other way,
   * to a note a step from that downbeat (Prout §§165-166; counterpoint above). */
  passing_leap_third: boolean;
  /** 3:1 changing notes: the second and third notes lie a step either side of the next downbeat,
   * a third apart, and resolve to it by step; either may be dissonant (Prout §237). */
  changing_notes: boolean;
}

/** The reference checker's defaults: the strict profile. */
export const DEFAULT_PARAMS2: Params2 = {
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
  double_leap_strict: "off",
  flat_mixed: "warning",
  accented_perfects: "error",
  accented_save_leap: 4,
  accented_save_step: false,
  accented_direct: "error",
  afterbeat_perfects: "off",
  weak_unison_exit: "suggestion",
  weak_unison_skip: "warning",
  penult_fifth: "warning",
  whole_note_bars: ["penultimate"],
  repeat: "error",
  downbeat_same_run: 3,
  downbeat_same_run_severity: "suggestion",
  leap_across_bar: "suggestion",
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
  ternary_dissonant_beats: [2],
  dissonant_neighbour: "none",
  passing_leap_third: false,
  changing_notes: false,
};

/** Second-species settings of each profile, as overrides on the defaults (rulebook §5). */
export const PROFILES2: Readonly<Record<string, Partial<Params2>>> = {
  "strict-fux-2v": {},
  "fux-literal": {
    closing_classes: ["1", "5", "8"],
    penult_fifth: "error",
    whole_note_bars: [],
    repeat: "inherit",
    downbeat_same_run_severity: "off",
    leap_across_bar: "off",
    mel_leap_severity: "suggestion",
    outline_dissonant: "off",
    minor_sixth_down: "off",
    // Fux's Fig.46 leaves a weak-beat unison by a skip of a fifth (bar 1 to 2)
    weak_unison_skip: "suggestion",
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
    consecutive_perfect_contrary: "error",
    overlap: "warning",
    crossing_suggest_bars: 0,
    // accented perfects: "as a rule ... avoided", occasionally justified (pp.41-42); no saving skip
    accented_perfects: "warning",
    accented_save_leap: 0,
    accented_save_step: true,
    // a perfect between downbeats reached by similar motion: "no new problems" (p.42)
    accented_direct: "off",
    // the leading tone on the second half of the penultimate bar; no fifth asked for before it (p.42)
    penult_fifth: "off",
    // 3:1: a passing dissonance on either weak beat (pp.76-77)
    ternary_dissonant_beats: [2, 3],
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
    // accented fifths and octaves are forbidden with no saving leap (§174); the penultimate fifth
    // is not asked for (§184); 3:1 allows a passing note on either weak beat (§237)
    accented_perfects: "error",
    accented_save_leap: 0,
    accented_direct: "off",
    penult_fifth: "off",
    ternary_dissonant_beats: [2, 3],
    // auxiliary notes (§171), the passing note left by a third (§§165-166), changing notes (§237)
    dissonant_neighbour: "both",
    passing_leap_third: true,
    changing_notes: true,
  },
  "renaissance-vocal": {
    // Gauldin 16c p.29: the voices are "never" more than a twelfth apart (profile audit 2026-12-10)
    spacing_max_twelfth: "warning",
    // The masters' own exceptions, accepted by the project owner (rule-profile-comparison.md §10)
    phrygian_fifth_close: true,
    minor_sixth_down: "error",
    accented_perfects: "warning",
    accented_save_leap: 0,
    accented_direct: "off",
    penult_fifth: "off",
    whole_note_bars: ["penultimate", "antepenultimate"],
    downbeat_same_run_severity: "off",
    leap_across_bar: "off",
    ternary_dissonant_beats: [],
  },
};

export function params2(profile: string, extra: Partial<Params2> = {}): Params2 {
  const p = PROFILES2[profile];
  if (!p) throw new Error(`Profile ${profile} has no second-species settings`);
  return { ...DEFAULT_PARAMS2, ...p, ...extra };
}
