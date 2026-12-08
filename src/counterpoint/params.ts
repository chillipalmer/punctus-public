/**
 * Shared profile parameters (rulebook §5). Names match the reference checker's `Params`, so a
 * fixture's `params` and a profile's `params` mean the same thing. Options that only set a
 * rule's severity or switch it off (overlap, spacing_max_twelfth, outline_dissonant,
 * double_leap_strict, flat_mixed, consecutive_perfect_contrary) are rule settings in a profile instead.
 */
export interface Params {
  max_parallel_imperfect_run: number;
  leap_recovery_min_semis: number;
  ambitus_warn_semis: number;
  ambitus_error_semis: number;
  spacing_warn_semis: number;
  spacing_suggest_semis: number;
  spacing_suggest_notes: number;
  similar_share_suggest: number;
  max_repetitions_total: number;
  crossing_suggest_bars: number;
  closing_classes: readonly ("1" | "5" | "8")[];
  leap_share_suggest: number;
  simultaneous_leap_max_semis: number;
  /** MEL.FLAT.MIXED: B-flat and B-natural at most this many notes apart (Q11) [P]. */
  flat_mixed_window: number;
}

export const PARAM_NAMES: readonly (keyof Params)[] = [
  "max_parallel_imperfect_run",
  "leap_recovery_min_semis",
  "ambitus_warn_semis",
  "ambitus_error_semis",
  "spacing_warn_semis",
  "spacing_suggest_semis",
  "spacing_suggest_notes",
  "similar_share_suggest",
  "max_repetitions_total",
  "crossing_suggest_bars",
  "closing_classes",
  "leap_share_suggest",
  "simultaneous_leap_max_semis",
  "flat_mixed_window",
];

/**
 * Reference-checker options that are severities of one rule. "off" disables the rule.
 * Used to read fixture params and to compare with the oracle.
 */
export const SEVERITY_OPTIONS: Readonly<Record<string, string>> = {
  overlap: "CP1.OVERLAP",
  spacing_max_twelfth: "CP1.SPACING.TWELFTH",
  outline_dissonant: "MEL.OUTLINE.DISSONANT",
  double_leap_strict: "MEL.LEAP.CONSECUTIVE_STRICT",
  flat_mixed: "MEL.FLAT.MIXED",
  consecutive_perfect_contrary: "CP1.PERFECT.CONSECUTIVE_CONTRARY",
  repeat_triple: "MEL.REPEAT.TRIPLE",
  leading_tone: "CP1.CAD.LEADING_TONE",
  imperfect_run: "CP1.IMPERFECT.RUN",
};
