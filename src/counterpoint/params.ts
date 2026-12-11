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
  /**
   * MEL.RANGE.AMBITUS for a counterpoint below the cantus: the span above which it is an error,
   * when wider than `ambitus_error_semis` (0: the same). Kennan's own bass lines span more
   * (Ex.15a p.59: 21 semitones; Q153, decided by the project owner 2026-12-11).
   */
  lower_ambitus_error_semis?: number;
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
  /**
   * MEL.INTERVAL.FORBIDDEN for a descending minor sixth. First species keeps the error (Fux/Mann
   * p.37); species 2-5 lower it per profile (Q56). Prout §17 allows every sixth.
   */
  minor_sixth_down: "error" | "warning" | "suggestion" | "info" | "off";
  /** MEL.INTERVAL.FORBIDDEN for a descending major sixth (Fux/Mann p.37; Prout §17 allows it). */
  major_sixth_down: "error" | "warning" | "suggestion" | "info" | "off";
  /**
   * MEL.INTERVAL.FORBIDDEN: a diminished fourth, fifth or seventh is allowed when the next note
   * lies within it (Prout §19). Off: every diminished leap is an error (Fux/Mann p.37).
   */
  dim_leap_return: boolean;
  /**
   * The opening (CP1/CP2/CP4/CP5.OPEN.INTERVAL) may also be a third or a fifth above the tonic in
   * the lower voice: the root-position tonic chord (Prout §§123, 182, 229, 266).
   */
  open_tonic_chord: boolean;
  /**
   * In a key, the raised sixth and seventh above the tonic are scale notes, not ficta
   * (CP1.MODE.FICTA_NONCADENTIAL): the leading tone of the harmonic minor, and the major sixth as a passing note (Prout §§186, 219-220).
   */
  key_raised_degrees: boolean;
  /**
   * CP1.CAD.PENULT_INTERVAL when the cantus ends 7-1: the counterpoint takes the second degree, a
   * minor third above or a major sixth below the leading tone (Prout §§120-122). First species.
   */
  cantus_lt_close: boolean;
  /**
   * The counterpoint below may take the dominant in the penultimate bar and leap to the tonic,
   * up a fourth or down a fifth (Prout §§119-120, 184, 309): CP1.CAD.PENULT_INTERVAL,
   * CP1.CAD.APPROACH and CP1.PERFECT.LEAP_INTO_OCTAVE then let it pass. First and fifth species.
   */
  cadence_bass_dominant: boolean;
}

export const PARAM_NAMES: readonly (keyof Params)[] = [
  "max_parallel_imperfect_run",
  "leap_recovery_min_semis",
  "ambitus_warn_semis",
  "ambitus_error_semis",
  "lower_ambitus_error_semis",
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
  "minor_sixth_down",
  "major_sixth_down",
  "dim_leap_return",
  "open_tonic_chord",
  "key_raised_degrees",
  "cantus_lt_close",
  "cadence_bass_dominant",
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
