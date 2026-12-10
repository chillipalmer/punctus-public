/**
 * Three-voice note-against-note settings (rulebook-three-voice.md §5). The names match
 * tools/t3_reference.py's `Params3`, so a fixture's `params` mean the same thing in both. Each
 * field is one named setting, so the rule selector can offer it.
 *
 * Two families, each judged by its own source (the project owner's rule, 2026-12-09): modal
 * (Fux, Gradus Part II ch.1) for fux-literal and strict-fux-2v, and tonal (Kennan ch.11) for
 * kennan-tonal-1to1. The other profiles do not judge three voices yet.
 */
import type { Params } from "../params";

export type Sev = "error" | "warning" | "suggestion" | "info" | "off";
export type Voice3 = "upper" | "middle" | "lower";

export interface Params3 {
  family: "modal" | "tonal";
  /** T3.PERFECT.DIRECT between the outer voices (Fux p.76, p.78 Fig.101 bars 7-8). */
  direct_outer: Sev;
  /** ... between the two upper voices, a diminished fifth included (Fux pp.76-77, Fig.99). */
  direct_upper: Sev;
  /** ... free into the final chord (Fux pp.76-77, Fig.100; Figs.101-119). */
  direct_final_free: boolean;
  /** ... between the lowest and the middle voice (Mann n.7 p.103). */
  direct_inner: Sev;
  /** T3.PERFECT.CONTRARY: consecutive perfects of one kind by contrary motion. */
  perfect_contrary: Sev;
  /** T3.VERT.UNISON: an interior unison between two voices (Fux p.79). */
  unison: Sev;
  /** T3.TRIAD.SHARE: fewer than this share of interior bars has the full triad (Fux p.71, p.78). */
  triad_share: number;
  triad_share_sev: Sev;
  /** T3.VERT.UPPER_TRITONE: a tritone between the two upper voices. */
  upper_tritone: Sev;
  /** T3.CLOSE.MAJOR_THIRD: a major third in the final chord (Fux pp.80-82). */
  close_major_third: Sev;
  /** MEL.REPEAT.* in three voices: Fux repeats notes freely (Figs.109, 110). */
  repeat: Sev;
  /** Two-voice line rules that Fux's three-voice lines do not keep: rule → severity. */
  line_relax: Readonly<Record<string, Sev>>;
  /** T3.CROSSING (Fux Fig.113 crosses; Kennan p.38 "should not cross"). */
  crossing: Sev;
  /** T3.OVERLAP: a voice moves past where its neighbour just was. */
  overlap: Sev;
  /** T3.SPACING.UPPER: upper voices more than an octave apart for long (Kennan p.159). */
  upper_spacing: Sev;
  upper_spacing_beats: number;
  /** TN3.RANGE (Kennan p.159 Ex.22). */
  ranges: readonly { voice: Voice3; low: string; high: string }[];
  range_sev: Sev;
  /** TN3.MEL.REPEAT_MIDDLE: a repeated note in the middle voice (Kennan p.159). */
  repeat_middle: Sev;
  /** TN3.CHORD.* and TN3.SEVENTH.* (Kennan Ex.18-19, pp.156-157). */
  no_third: Sev;
  doubled_fifth: Sev;
  doubled_fifth_contrary: Sev;
  doubled_third: Sev;
  seventh_no_third: Sev;
  seventh_bare: Sev;
  seventh_doubled: Sev;
  /** TN3.LT.INNER: the middle voice's leading tone falls to the fifth of the tonic at the close. */
  lt_inner_falls: Sev;
  /** T3.CAD.LEADING_TONE: the unraised seventh degree at the cadence (Mann n.2 p.28). */
  leading_tone: Sev;
  /** The two-voice parameters the line rules read in three voices. */
  line: Partial<Params>;
}

/** The line rules fux-literal relaxes in three voices (rulebook-three-voice.md §4.2). */
export const FUX_RELAX: Readonly<Record<string, Sev>> = {
  "MEL.LEAP.RECOVERY": "suggestion",
  "MEL.LEAP.OUTLINE_NO_TURN": "suggestion",
  "MEL.LEAP.CONSECUTIVE_SAME_DIR": "suggestion",
  "MEL.OUTLINE.DISSONANT": "suggestion",
  "MEL.OUTLINE.TRITONE": "suggestion",
  "MEL.RANGE.AMBITUS": "suggestion",
};

/** The reference checker's defaults. */
export const DEFAULT_PARAMS_3V: Params3 = {
  family: "modal",
  direct_outer: "suggestion",
  direct_upper: "warning",
  direct_final_free: true,
  direct_inner: "off",
  perfect_contrary: "off",
  unison: "suggestion",
  triad_share: 0.5,
  triad_share_sev: "suggestion",
  upper_tritone: "off",
  close_major_third: "info",
  repeat: "off",
  line_relax: {},
  crossing: "off",
  overlap: "off",
  upper_spacing: "off",
  upper_spacing_beats: 2,
  ranges: [],
  range_sev: "off",
  repeat_middle: "suggestion",
  no_third: "error",
  doubled_fifth: "warning",
  doubled_fifth_contrary: "suggestion",
  doubled_third: "suggestion",
  seventh_no_third: "suggestion",
  seventh_bare: "error",
  seventh_doubled: "error",
  lt_inner_falls: "suggestion",
  leading_tone: "error",
  line: {},
};

const FUX_LITERAL: Params3 = {
  ...DEFAULT_PARAMS_3V,
  line_relax: FUX_RELAX,
  line: { minor_sixth_down: "off", major_sixth_down: "error" },
};

/** The profiles that judge three voices, by profile id (rulebook-three-voice.md §5). */
export const PROFILES_3V: Readonly<Record<string, Params3>> = {
  "fux-literal": FUX_LITERAL,
  "strict-fux-2v": {
    ...FUX_LITERAL,
    direct_outer: "warning",
    repeat: "suggestion",
    crossing: "suggestion",
    overlap: "suggestion",
    upper_tritone: "suggestion",
    line_relax: {},
    line: { minor_sixth_down: "warning" },
  },
  "kennan-tonal-1to1": {
    ...DEFAULT_PARAMS_3V,
    family: "tonal",
    direct_outer: "error",
    direct_upper: "off",
    direct_inner: "off",
    perfect_contrary: "error",
    unison: "warning",
    triad_share_sev: "off",
    crossing: "error",
    overlap: "off",
    upper_spacing: "suggestion",
    ranges: [
      { voice: "upper", low: "C4", high: "A5" },
      { voice: "middle", low: "F3", high: "E5" },
      { voice: "lower", low: "E2", high: "C4" },
    ],
    range_sev: "warning",
    close_major_third: "off",
  },
};

/** Does this profile judge three voices? */
export const judgesThree = (profileId: string): boolean => Object.hasOwn(PROFILES_3V, profileId);

/** A profile's three-voice settings with a score's changes on top. */
export function params3v(id: string, extra: Record<string, unknown> = {}): Params3 {
  const base = PROFILES_3V[id];
  if (!base) throw new Error(`Profile ${id} does not judge three voices`);
  const x = extra as Partial<Params3>;
  // a change to one line setting keeps the profile's others
  return { ...base, ...x, line: { ...base.line, ...(x.line ?? {}) } };
}
