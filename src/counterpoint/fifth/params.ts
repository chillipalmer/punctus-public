/**
 * Fifth-species (florid counterpoint) parameters (rulebook-fifth-species.md §5). The names match
 * tools/s5_reference.py's `Params5`, so a fixture's `params` mean the same thing in both.
 */
import type { Params } from "../params";
import type { Sev } from "../second/params";

export type { Sev };

export interface Params5 extends Params {
  /** CP5.SUSP.RESOLUTION: a suspended leading tone may rise a step to the tonic (Prout §298). */
  lt_suspension_up: boolean;
  /** CP5.RHYTHM.PLACE: four eighths on the second half of a bar, counted as one group (Prout
   * §§304-305). Off: eighths come in pairs. */
  four_eighths: boolean;
  spacing_max_twelfth: Sev;
  overlap: Sev;
  consecutive_perfect_contrary: Sev;
  outline_dissonant: Sev;
  double_leap_strict: Sev;
  flat_mixed: Sev;
  /** MEL.REPEAT.TRIPLE's first-species setting (Q60); fifth species uses `repeat` instead. */
  repeat_triple: Sev;
  /** CP5.RHYTHM.OPEN_REST (S&S p.107). */
  open_rest: Sev;
  /** CP5.RHYTHM.WHOLE (S&S p.101). */
  whole: Sev;
  /** CP5.RHYTHM.SHORT_LONG (S&S p.103; Jeppesen p.140; Fux p.67). */
  short_long: Sev;
  /** CP5.RHYTHM.UNIFORM: one value for more than this many eighths (S&S pp.102–104); 0 = off. */
  uniform_max: number;
  uniform: Sev;
  /** CP5.RHYTHM.REPEAT (S&S p.103). */
  rhythm_repeat: Sev;
  /** CP5.EIGHTH.COUNT (S&S p.103; Cherubini p.19). */
  eighth_count: Sev;
  /** CP5.EIGHTH.MOTION: a leap into the first eighth (S&S p.103). */
  eighth_leap_in: Sev;
  /** CP5.EIGHTH.MOTION: the upper eighth turning back (Jeppesen p.94). */
  eighth_upper_neighbour: Sev;
  /** CP5.SUSP.DECORATION: an upward leap from the suspension (S&S p.104). */
  decoration_leap_up: Sev;
  /** CP5.SUSP.EARLY_RESOLUTION (S&S p.104; Jeppesen pp.143, 148). */
  early_resolution: Sev;
  susp_9_8: Sev;
  susp_2_1: Sev;
  susp_4_5: Sev;
  susp_7_8: Sev;
  susp_altered: Sev;
  /** CP5.VERT.WEAK_DISSONANCE: a dissonant half after a quarter (Jeppesen p.142). */
  half_after_quarter: Sev;
  /** Dissonant neighbour quarters allowed (Jeppesen p.144). */
  dissonant_neighbour: "none" | "lower" | "lower_or_upper_before_long" | "both";
  /** CP5.VERT.THIRD_QUARTER (Fux pp.50–51; Jeppesen pp.143–144). */
  third_quarter: "passing" | "after_half_descending" | "passing_or_neighbour";
  /** CP5.VERT.THIRD_QUARTER: also a dissonant neighbour on the third quarter after an accented
   * half, between consonances (Zarlino in Gauldin 16c p.284). One of the masters' allowances
   * (rule-profile-comparison.md §10). */
  third_quarter_neighbour: boolean;
  cambiata_up: Sev;
  /** CP5.VERT.UNISON: a weak unison left by skip (S&S p.106). */
  unison_exit: Sev;
  /** CP5.PERFECT.ACCENTED (S&S p.106). */
  accented_octaves: Sev;
  accented_fifths: Sev;
  /** CP5.PERFECT.AFTERBEAT (S&S p.106). */
  afterbeat_perfects: Sev;
  near_perfects: Sev;
  /** CP5.MEL.LEAP_FROM_QUARTER (S&S p.107). */
  leap_from_quarter: Sev;
  cad_suspension: Sev;
  open_imperfect_after_rest: boolean;
  repeat: "error" | "warning" | "inherit";
  mel_leap_severity: Sev;
  lt_skip_up: Sev;
  /** MEL.INTERVAL.FORBIDDEN for a descending minor sixth (Q56): Fux writes it (Figs.57, 75). */
  minor_sixth_down: Sev;
  /** CP1.CAD.LEADING_TONE: error, or suggestion where it is customary but optional. */
  leading_tone: Sev;
  /** CP1.IMPERFECT.RUN severity, inherited from the first-species params (unused in fifth species). */
  imperfect_run: Sev;
  /** CP4.PERFECT.SUSPENDED around a 4-5 suspension below, as fifths (Q57): Fux writes it (Fig.76). */
  suspended_fifths_4_5: Sev;
}

/** The reference checker's defaults: the strict profile. */
export const DEFAULT_PARAMS5: Params5 = {
  lt_suspension_up: false,
  four_eighths: false,
  max_parallel_imperfect_run: 3,
  leap_recovery_min_semis: 6,
  ambitus_warn_semis: 17,
  ambitus_error_semis: 19,
  lower_ambitus_error_semis: 0,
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
  repeat_triple: "error",
  open_rest: "suggestion",
  whole: "warning",
  short_long: "error",
  uniform_max: 20,
  uniform: "warning",
  rhythm_repeat: "suggestion",
  eighth_count: "error",
  eighth_leap_in: "suggestion",
  eighth_upper_neighbour: "off",
  decoration_leap_up: "suggestion",
  early_resolution: "suggestion",
  susp_9_8: "suggestion",
  susp_2_1: "warning",
  susp_4_5: "suggestion",
  susp_7_8: "error",
  susp_altered: "off",
  half_after_quarter: "error",
  dissonant_neighbour: "lower_or_upper_before_long",
  third_quarter: "passing",
  third_quarter_neighbour: false,
  cambiata_up: "error",
  unison_exit: "warning",
  accented_octaves: "warning",
  accented_fifths: "warning",
  afterbeat_perfects: "warning",
  near_perfects: "error",
  leap_from_quarter: "suggestion",
  cad_suspension: "warning",
  open_imperfect_after_rest: false,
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
  imperfect_run: "warning",
  suspended_fifths_4_5: "warning",
};

/** Fifth-species settings of each profile, as overrides on the defaults (rulebook §5). */
export const PROFILES5: Readonly<Record<string, Partial<Params5>>> = {
  "strict-fux-2v": {},
  "fux-literal": {
    minor_sixth_down: "off",
    suspended_fifths_4_5: "off",
    closing_classes: ["1", "5", "8"],
    short_long: "suggestion",
    uniform: "off",
    rhythm_repeat: "off",
    eighth_count: "warning",
    decoration_leap_up: "off",
    early_resolution: "off",
    susp_9_8: "off",
    susp_2_1: "off",
    susp_4_5: "off",
    half_after_quarter: "off",
    // Q59: Fux writes a dissonant lower neighbour in fifth species (Fig.86, lower voice, bar 7)
    dissonant_neighbour: "lower",
    unison_exit: "off",
    afterbeat_perfects: "off",
    accented_octaves: "off",
    accented_fifths: "off",
    near_perfects: "off",
    leap_from_quarter: "off",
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
    consecutive_perfect_contrary: "error",
    overlap: "warning",
    crossing_suggest_bars: 0,
    // quarters follow third species (p.105): both dissonant neighbours (pp.58-59), a third-quarter
    // neighbour used sparingly (p.59), the upward cambiata (p.63)
    dissonant_neighbour: "both",
    third_quarter: "passing_or_neighbour",
    cambiata_up: "off",
    // "Only the whole note of the first species is excluded, or, more correctly, confined to
    // the last measure" (p.101; profile audit 2026-12-10)
    whole: "error",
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
    // quarters as in third species (§295); the suspended leading tone may rise (§298); four
    // eighths on the second half (§§304-305); a second pair of eighths is not advisable (§301); the bass
    // may leap from the dominant to the tonic at the close (§309)
    dissonant_neighbour: "both",
    third_quarter: "passing_or_neighbour",
    cambiata_up: "off",
    lt_suspension_up: true,
    four_eighths: true,
    eighth_count: "warning",
    cadence_bass_dominant: true,
    // "The first species can only be employed against the last note of the subject" (§292)
    whole: "error",
  },
  "renaissance-vocal": {
    // Gauldin 16c p.29: the voices are "never" more than a twelfth apart (profile audit 2026-12-10)
    spacing_max_twelfth: "warning",
    // The masters' own exceptions, accepted by the project owner (rule-profile-comparison.md §10)
    phrygian_fifth_close: true,
    third_quarter_neighbour: true,
    minor_sixth_down: "error",
    suspended_fifths_4_5: "error",
    open_rest: "off",
    whole: "off",
    short_long: "warning",
    uniform: "suggestion",
    eighth_count: "warning",
    eighth_leap_in: "warning",
    eighth_upper_neighbour: "warning",
    early_resolution: "error",
    susp_9_8: "error",
    susp_2_1: "error",
    susp_4_5: "error",
    susp_altered: "warning",
    third_quarter: "after_half_descending",
    accented_fifths: "suggestion",
    near_perfects: "warning",
    cad_suspension: "suggestion",
    open_imperfect_after_rest: true,
    mel_leap_severity: "suggestion",
  },
};

export function params5(profile: string, extra: Partial<Params5> = {}): Params5 {
  const p = PROFILES5[profile];
  if (!p) throw new Error(`Profile ${profile} has no fifth-species settings`);
  return { ...DEFAULT_PARAMS5, ...p, ...extra };
}
