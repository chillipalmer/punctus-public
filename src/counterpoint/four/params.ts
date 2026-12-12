/**
 * Four voices after Fux (rulebook-four-voice.md §5): the settings of tools/t4_reference.py
 * (`Params4`), each a named toggle. `base` holds the three-voice settings (note against note and
 * species 2-5) that the four-voice rules build on.
 */
import { FUX_RELAX, PROFILES_3V, type Params3, type Sev } from "../three/params";

export type Voice4 = "soprano" | "alto" | "tenor" | "bass";

export interface Params4 {
  /** The three-voice settings: line relaxations, unison, crossing, overlap, the major third at the
   * close, the two-voice species profile and Fux's licences for the moving voice. */
  base: Params3;
  /** T4.PERFECT.DIRECT by pair (Fux p.110, p.123: "in the inner voices rather than in the outer"). */
  direct_outer: Sev;
  direct_upper: Sev;
  direct_inner: Sev;
  direct_final_free: boolean;
  /** T4.TRIAD.SHARE: the least share of interior bars with the full triad, per species (Q162). */
  triad_share: Readonly<Record<number, number>>;
  triad_share_sev: Sev;
  /** T4.CHORD.LOW_THIRD: a plain third above a bass below `low_third_below` (Fux pp.111-112, Q161). */
  low_third: Sev;
  low_third_below: string;
  /** T4.WHOLE.DIVIDED: a whole-note voice divided into two halves (Fux pp.129-130, Q157). */
  divided: Sev;
  /** T4.VERT.UPPER_TRITONE: a tritone between two voices above the bass. */
  upper_tritone: Sev;
  /** Every fourth above a lower voice is consonant, the diminished one included (Fux p.112, Q156). */
  floor_any_fourth: boolean;
  /** T4S.PENULT.WHOLE: a whole note in the moving voice's next-to-last bar (Joseph p.118, Q158). */
  penult_whole: Sev;
  /** T4S.QUARTER.RUN: two dissonant quarters inside a stepwise run (Fig.186 bar 1, Q159). */
  quarter_run: Sev;
  /** T4.CROSS_RELATION into the cadence's raised leading tone (Fig.203 bars 8-9, Q160). */
  cross_relation_lt: Sev;
  /** The species combined (rulebook-four-voice-combined.md §5, Fig.204): two moving voices
   * struck together on a dissonance (T4C.VERT.STRUCK). */
  combined_struck_dissonance: Sev;
  /** T4C.VERT.HELD: a note dissonant against another moving voice's held note. */
  combined_held_dissonance: Sev;
  /** T4C.SUSP.RESOLUTION: a tie dissonant against a voice struck under it, not resolving down. */
  combined_susp_resolution: Sev;
  /** T4C.PERFECT.STRUCK, saved by a skip of `combined_struck_save_leap` in the faster voice. */
  combined_struck_perfects: Sev;
  combined_struck_save_leap: number;
  /** The least share of interior bars with the full triad on one of the first three quarters. */
  combined_triad_share: number;
  /** MEL.FLAT.MIXED in a moving voice lowered to this severity ("" = unchanged, Q163). */
  combined_flat_mixed: Sev | "";
}

const FUX_3V = PROFILES_3V["fux-literal"] as Params3;
const STRICT_3V = PROFILES_3V["strict-fux-2v"] as Params3;

const FUX_LITERAL_4V: Params4 = {
  base: { ...FUX_3V, line_relax: { ...FUX_RELAX, "MEL.FLAT.MIXED": "suggestion" } },
  direct_outer: "suggestion",
  direct_upper: "off",
  direct_inner: "off",
  direct_final_free: true,
  triad_share: { 1: 0.8, 2: 0.8, 3: 0.8, 4: 0.7, 5: 0.8 },
  triad_share_sev: "suggestion",
  low_third: "off",
  low_third_below: "D3",
  divided: "info",
  upper_tritone: "off",
  floor_any_fourth: true,
  penult_whole: "info",
  quarter_run: "suggestion",
  cross_relation_lt: "suggestion",
  combined_struck_dissonance: "error",
  combined_held_dissonance: "error",
  combined_susp_resolution: "error",
  combined_struck_perfects: "error",
  combined_struck_save_leap: 3,
  combined_triad_share: 0.8,
  combined_flat_mixed: "suggestion",
};

/** strict: Fux's near perfects in four-voice quarters (Figs.182 bar 8, 184 bar 7) are warnings. */
const STRICT_4V: Params4 = {
  ...FUX_LITERAL_4V,
  base: {
    ...STRICT_3V,
    species_extra: {
      ...STRICT_3V.species_extra,
      3: { ...(STRICT_3V.species_extra[3] ?? {}), near_perfects: "warning" },
    },
  },
  direct_outer: "warning",
  direct_upper: "suggestion",
  low_third: "suggestion",
  divided: "suggestion",
  upper_tritone: "suggestion",
  penult_whole: "suggestion",
  quarter_run: "warning",
  cross_relation_lt: "warning",
  // as the two-voice rule gives it (t4c_reference: "" = unchanged); named so the selector can
  // offer it
  combined_flat_mixed: "warning",
};

/** The profiles that judge four voices, by profile id (rulebook-four-voice.md §5, Q166). */
export const PROFILES_4V: Readonly<Record<string, Params4>> = {
  "fux-literal": FUX_LITERAL_4V,
  "strict-fux-2v": STRICT_4V,
};

export const judgesFour = (profileId: string): boolean => Object.hasOwn(PROFILES_4V, profileId);

/** A profile's four-voice settings with a score's changes on top. Keys of the three-voice
 * settings may be given too; they change `base`. */
export function params4v(id: string, extra: Record<string, unknown> = {}): Params4 {
  const p = PROFILES_4V[id];
  if (!p) throw new Error(`Profile ${id} does not judge four voices`);
  const own: Record<string, unknown> = {};
  const base: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(extra)) {
    if (k === "base" && v && typeof v === "object") Object.assign(base, v);
    else if (k in p) own[k] = v;
    else base[k] = v;
  }
  const b = base as Partial<Params3>;
  return {
    ...p,
    ...(own as Partial<Params4>),
    base: { ...p.base, ...b, line: { ...p.base.line, ...(b.line ?? {}) } },
  };
}
