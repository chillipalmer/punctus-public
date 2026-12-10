/**
 * Ternary 3:1 (rulebook-second-species.md §8): three half notes against a dotted-whole cantus.
 *
 * The score model counts time in bars: every exercise bar lasts 1, which the analysis, the
 * editor, the layout and the solver all rely on. A 3:1 score keeps that: its metre is three
 * beats of a third, so a half note lasts 1/3 and the cantus note 1, and playback (which times
 * the metre's beat) is unchanged. Only the engraving reads the values differently: there a third
 * is drawn as a half note and a whole bar as a dotted whole note, under a 3/2 time signature.
 */
import { rat, type Rational } from "../music/rational";
import type { Metre, Score } from "./types";

export const THIRD: Rational = rat(1, 3);
export const TERNARY_METRE: Metre = { beats: 3, beatUnit: THIRD };

/** A duration lasting a third of the bar: a half note of a 3:1 bar. */
export const isThird = (d: Rational): boolean => d.n * 3 === d.d;

/** Is this a 3:1 score (an exercise or a lesson example)? Its metre says so. */
export const isTernary = (score: Pick<Score, "metre">): boolean =>
  score.metre.beats === 3 && isThird(score.metre.beatUnit) && !score.metre.written;
