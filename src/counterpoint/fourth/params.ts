/**
 * Fourth-species (syncopation) parameters (rulebook-fourth-species.md §5). The names match
 * tools/s4_reference.py's `Params4`, so a fixture's `params` mean the same thing in both.
 * Fourth species inherits every first-species parameter; as in second and third species, the
 * severity options that first species keeps as rule settings are plain parameters here.
 */
import type { Params } from "../params";
import type { Sev } from "../second/params";

export type { Sev };

export interface Params4 extends Params {
  spacing_max_twelfth: Sev;
  overlap: Sev;
  consecutive_perfect_contrary: Sev;
  outline_dissonant: Sev;
  double_leap_strict: Sev;
  flat_mixed: Sev;
  /** CP4.RHYTHM.OPEN_REST: begin after a half rest (Fux Figs.74–78; S&S p.87). */
  open_rest: Sev;
  /** CP4.RHYTHM.BAR: a whole note in the penultimate bar (Jeppesen p.134). */
  penult_whole: boolean;
  /** CP4.SYNC.BROKEN_RUN: the most bars in a row without a ligature (Cherubini p.18). */
  max_untied_run: number;
  broken_run: Sev;
  /** CP4.SYNC.SHARE [P]: the share of possible ligatures that must be written. */
  sync_share_min: number;
  sync_share: Sev;
  /** CP4.SUSP.KIND: the less good forms (S&S pp.81–82). */
  susp_9_8: Sev;
  susp_2_1: Sev;
  susp_4_5: Sev;
  susp_7_8: Sev;
  /** CP4.SUSP.ALTERED: augmented or diminished suspensions (Jeppesen p.132 n.12). */
  susp_altered: Sev;
  /** CP4.SUSP.CHAIN: no more than this many of one form in a row (S&S p.84). */
  susp_chain_max: number;
  susp_chain: Sev;
  /** CP4.SYNC.CONSONANT_SHARE (S&S p.83; Jeppesen p.132). */
  consonant_share: Sev;
  /** CP4.PERFECT.WEAK_RUN (S&S p.84); 0 = off. */
  weak_perfect_run: number;
  weak_perfect_run_severity: Sev;
  /** CP4.CAD.SUSPENSION (Fux p.60; Jeppesen p.133; Cherubini p.18; S&S p.87). */
  cad_suspension: Sev;
  repeat: "error" | "warning" | "inherit";
  mel_leap_severity: Sev;
  lt_skip_up: Sev;
  /** MEL.INTERVAL.FORBIDDEN for a descending minor sixth (Q56): Fux writes it (Figs.57, 75). */
  minor_sixth_down: Sev;
  /** CP1.CAD.LEADING_TONE: error, or suggestion where it is customary but optional. */
  leading_tone: Sev;
  /** CP4.PERFECT.SUSPENDED around a 4-5 suspension below, as fifths (Q57): Fux writes it (Fig.76). */
  suspended_fifths_4_5: Sev;
  /** CP4.SUSP.RESOLUTION: a suspended leading tone may rise a step to the tonic (Prout §§255,
   * 298). Off: every suspension steps down. */
  lt_suspension_up: boolean;
}

/** The reference checker's defaults: the strict profile. */
export const DEFAULT_PARAMS4: Params4 = {
  lt_suspension_up: false,
  max_parallel_imperfect_run: 3,
  leap_recovery_min_semis: 6,
  ambitus_warn_semis: 16,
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
  open_rest: "suggestion",
  penult_whole: false,
  max_untied_run: 2,
  broken_run: "warning",
  sync_share_min: 0.75,
  sync_share: "suggestion",
  susp_9_8: "suggestion",
  susp_2_1: "warning",
  susp_4_5: "suggestion",
  susp_7_8: "error",
  susp_altered: "off",
  susp_chain_max: 3,
  susp_chain: "suggestion",
  consonant_share: "suggestion",
  weak_perfect_run: 3,
  weak_perfect_run_severity: "warning",
  cad_suspension: "warning",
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
  suspended_fifths_4_5: "warning",
};

/** Fourth-species settings of each profile, as overrides on the defaults (rulebook §5). */
export const PROFILES4: Readonly<Record<string, Partial<Params4>>> = {
  "strict-fux-2v": {},
  "fux-literal": {
    minor_sixth_down: "off",
    suspended_fifths_4_5: "off",
    closing_classes: ["1", "5", "8"],
    susp_9_8: "off",
    susp_2_1: "off",
    susp_4_5: "off",
    susp_chain: "off",
    consonant_share: "off",
    weak_perfect_run: 0,
    sync_share: "off",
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
    // "A rest always occupies the first half of the opening measure" (p.78; p.87: "must always")
    open_rest: "warning",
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
    // the opening rest (§266); the suspended leading tone may rise to the tonic (§255); the 7-8
    // suspension (the ninth inverted) is "possible" (§277)
    open_rest: "warning",
    lt_suspension_up: true,
    susp_7_8: "warning",
  },
  "renaissance-vocal": {
    // Gauldin 16c p.29: the voices are "never" more than a twelfth apart (profile audit 2026-12-10)
    spacing_max_twelfth: "warning",
    // The masters' own exceptions, accepted by the project owner (rule-profile-comparison.md §10)
    phrygian_fifth_close: true,
    minor_sixth_down: "error",
    suspended_fifths_4_5: "error",
    open_rest: "off",
    penult_whole: true,
    susp_9_8: "error",
    susp_2_1: "error",
    susp_4_5: "error",
    susp_altered: "warning",
    susp_chain: "off",
    cad_suspension: "suggestion",
    mel_leap_severity: "suggestion",
  },
};

export function params4(profile: string, extra: Partial<Params4> = {}): Params4 {
  const p = PROFILES4[profile];
  if (!p) throw new Error(`Profile ${profile} has no fourth-species settings`);
  return { ...DEFAULT_PARAMS4, ...p, ...extra };
}
