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
  leading_tone: "error",
  ternary_dissonant_beats: [2],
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
  "renaissance-vocal": {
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
