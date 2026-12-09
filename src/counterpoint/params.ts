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
  /**
   * CP1.UNISON.LEFT_BY_SKIP: the counterpoint may leave the opening unison by a skip. Off follows
   * Fux p.39; on follows the masters' own first-species settings (Jeppesen pp.112-113; Kirnberger
   * in Gauldin 18c p.45). One of the masters' allowances (rule-profile-comparison.md §10).
   */
  opening_unison_leap: boolean;
  /**
   * MEL.INTERVAL.FORBIDDEN for a rising major sixth: an error (Fux/Mann p.37), or a lower
   * severity or "off" where the masters write it (S&S's own settings, Mozart, Kirnberger, Prout,
   * Kitson). Every species reads it (rule-profile-comparison.md §10).
   */
  major_sixth_up: "error" | "warning" | "suggestion" | "off";
  /**
   * CP1.CLOSE.INTERVAL and CP1.CAD.PENULT_INTERVAL: in Phrygian with the counterpoint above, the
   * close may be a fifth reached from a major third (Jeppesen p.112 rule 2 and his own examples
   * pp.113, 150). Every species reads it (rule-profile-comparison.md §10).
   */
  phrygian_fifth_close: boolean;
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
  "opening_unison_leap",
  "major_sixth_up",
  "phrygian_fifth_close",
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
