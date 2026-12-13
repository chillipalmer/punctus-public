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
  /** Bach practice: T3.CROSSING on one beat only (by the same pair); unset, as `crossing`. */
  crossing_brief?: Sev;
  /** T3.OVERLAP: a voice moves past where its neighbour just was. */
  overlap: Sev;
  /** T3.SPACING.UPPER: upper voices more than an octave apart for long (Kennan p.159). */
  upper_spacing: Sev;
  upper_spacing_beats: number;
  /** TN3.RANGE (Kennan p.159 Ex.22). */
  ranges: readonly { voice: Voice3; low: string; high: string }[];
  range_sev: Sev;
  /** Harmonic bass (Kennan's own models, Ex.2 p.36 and Ex.25 p.160): the bottom voice may leap
   * more than the upper voices. On: MEL.LEAP.RUN, MEL.STEPWISE.SHARE and MEL.RANGE.AMBITUS are
   * not judged in the lower voice, and its TN3.RANGE top is D4 instead of C4. Leap sizes stay. */
  harmonic_bass: boolean;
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

  // ---- one voice moving in species 2-5 (rulebook-three-voice-species.md §5) ----
  /** The tritone between two voices above the bass counts as consonant (Fux Fig.110). */
  floor_tritone: boolean;
  /** T3S.LIGATURE.PLACE: second species: a ligature only into these bars, counted from the end
   * (2 = the next-to-last bar; Fux pp.87-88, Figs.121-123, 126-128). */
  ligature_bars: readonly number[];
  /** T3S.SYNC.REST: fourth species: a rest that breaks the chain of ligatures (Fux p.103). */
  sync_rest: Sev;
  /** T3S.SYNC.OPEN_BAR_REST: fourth species: a whole bar of rest at the beginning (Fig.144). */
  open_bar_rest: Sev;
  /** Fourth species: a dissonant ligature over a held bass (Fux pp.98-99, Figs.141-142). */
  pedal_ligature: boolean;
  /** T3S.WHOLE.PEDAL_PASSING: over a bass held three bars, the other whole-note voice passes by
   * step through a dissonance with it (Fux p.98, Fig.142; fux-leftovers.md §2.3, Q260). */
  pedal_passing: Sev;
  /** T3S.CAD.DIM_FIFTH: the moving bass resolves onto the leading tone under a diminished fifth
   * (Figs.123, 144, 151, 156). */
  cadence_dim_fifth: Sev;
  /** CP1.MODE.FICTA_NONCADENTIAL lowered to this where the raised note rises a semitone
   * (Figs.130, 133, 154, 155, 158). "" = unchanged. */
  ficta_step_up: Sev | "";
  /** T3S.WHOLE.FOURTH: the whole-note voices a fourth apart (Mann n.4 p.92). */
  whole_fourth: Sev;
  /** T3.TRIAD.SHARE for each moving species (rulebook-three-voice-species.md §4.4). */
  species_triad_share: Readonly<Record<number, number>>;
  /** T3.CAD.CLAUSULA where no pair has the clausula but the bass steps down to the final (Fig.125). */
  clausula_bass_step: Sev;
  /** Changes to the two-voice species settings in three voices: species → settings. */
  species_extra: Readonly<Record<number, Readonly<Record<string, unknown>>>>;

  /** Mixed values (rulebook-three-voice-mixed.md §5, Fux Fig.134): bars of the half-note voice
   * that may hold one whole note (Mann n.4 p.93). */
  mixed_halves_whole_bars: readonly ("penultimate" | "antepenultimate")[];
  /** T3M.VERT.STRUCK: the quarters and the half notes struck together on a dissonance. */
  mixed_struck_dissonance: Sev;
  /** T3M.VERT.HELD: a quarter dissonant against a held half note, not a licensed figure. */
  mixed_held_dissonance: Sev;
  /** T3M.PERFECT.STRUCK: one perfect consonance on successive shared attacks by similar motion,
   * saved by a skip of `mixed_struck_save_leap` or more in the quarters (Fig.120). */
  mixed_struck_perfects: Sev;
  mixed_struck_save_leap: number;
  /** T3.TRIAD.SHARE for mixed values. */
  mixed_triad_share: number;
  /** MEL.FLAT.MIXED in the moving voices lowered to this; "" = unchanged (Fig.134 bars 3-5). */
  mixed_flat_mixed: Sev | "";

  // ---- Kennan's later exercises (rulebook-three-voice-kennan.md §9) ----
  /** T3K.SUSP.DOUBLED_RESOLUTION: a half-step resolution to the third, the third doubled (p.154 Ex.12a). */
  kennan_doubled_resolution: Sev;
  /** ... by whole step (Ex.12b "possible"). */
  kennan_doubled_resolution_whole: Sev;
  /** T3K.SUSP.TO_FIFTH: a resolution to the fifth of the chord (p.153). */
  kennan_to_fifth: Sev;
  /** T3K.SUSP.NONE: the suspension exercise creates no suspension (p.160). */
  kennan_none: Sev;
  /** T3K.ALL_MOVE: all three voices in short values for this many beats or more (p.145). */
  kennan_all_move: Sev;
  kennan_all_move_beats: number;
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

/** The lower voice's line rules the harmonic bass does not judge (rulebook-three-voice.md §4.3). */
export const HARMONIC_BASS_OFF: readonly string[] = [
  "MEL.LEAP.RUN",
  "MEL.STEPWISE.SHARE",
  "MEL.RANGE.AMBITUS",
];
/** The harmonic bass's highest note (Kennan Ex.25 p.160, beat 3). */
export const HARMONIC_BASS_HIGH = "D4";

/** The TN3.RANGE limits in force: with the harmonic bass the lower voice reaches D4. */
export function rangesOf(p: Params3): Params3["ranges"] {
  return p.ranges.map((r) =>
    r.voice === "lower" && p.harmonic_bass ? { ...r, high: HARMONIC_BASS_HIGH } : r,
  );
}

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
  harmonic_bass: false,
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
  floor_tritone: true,
  ligature_bars: [2],
  sync_rest: "off",
  open_bar_rest: "suggestion",
  pedal_ligature: true,
  pedal_passing: "off",
  cadence_dim_fifth: "off",
  ficta_step_up: "suggestion",
  whole_fourth: "off",
  species_triad_share: { 2: 0.4, 3: 0.5, 4: 0.3, 5: 0.5 },
  clausula_bass_step: "suggestion",
  species_extra: {},
  mixed_halves_whole_bars: ["penultimate"],
  mixed_struck_dissonance: "error",
  mixed_held_dissonance: "error",
  mixed_struck_perfects: "error",
  mixed_struck_save_leap: 3,
  mixed_triad_share: 0.5,
  mixed_flat_mixed: "",
  kennan_doubled_resolution: "warning",
  kennan_doubled_resolution_whole: "off",
  kennan_to_fifth: "suggestion",
  kennan_none: "error",
  kennan_all_move: "suggestion",
  kennan_all_move_beats: 3,
};

/** Fux's licences in three voices: a skipped third saves the fifths (Fig.120); the lower
 * dissonant neighbour (Fig.132 bar 10, Mann n.2 p.92). */
const FUX_SPECIES_EXTRA = {
  2: { accented_save_leap: 3 },
  3: { dissonant_neighbour: "lower" },
};

const FUX_LITERAL: Params3 = {
  ...DEFAULT_PARAMS_3V,
  line_relax: FUX_RELAX,
  line: { minor_sixth_down: "off", major_sixth_down: "error" },
  species_extra: FUX_SPECIES_EXTRA,
  mixed_flat_mixed: "suggestion",
};

/** Kennan (rulebook-three-voice.md §5). */
const KENNAN_3V: Params3 = {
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
  harmonic_bass: true,
  close_major_third: "off",
};

/** The line rules Bach practice relaxes in the added voices (rulebook-bach-practice.md §3). */
export const BACH_RELAX: Readonly<Record<string, Sev>> = {
  "MEL.LEAP.RUN": "suggestion",
  "MEL.LEAP.RECOVERY": "suggestion",
  "MEL.STEPWISE.SHARE": "suggestion",
  "MEL.RANGE.AMBITUS": "suggestion",
};

/** Bach practice (docs/rulebook-bach-practice.md §3): Kennan's settings, relaxed where Bach is. */
const BACH_PRACTICE_3V: Params3 = {
  ...KENNAN_3V,
  unison: "suggestion",
  crossing_brief: "suggestion",
  line_relax: BACH_RELAX,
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
    sync_rest: "suggestion",
    cadence_dim_fifth: "warning",
    pedal_passing: "warning",
    ficta_step_up: "",
    clausula_bass_step: "warning",
    whole_fourth: "suggestion",
    mixed_flat_mixed: "",
  },
  "kennan-tonal-1to1": KENNAN_3V,
  "bach-practice": BACH_PRACTICE_3V,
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
