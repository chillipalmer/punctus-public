/**
 * Pure geometry for the engraving adapter (notation-evaluation.md §5): fixed bar widths, one
 * stave per voice, and the staff-step ↔ y mapping per clef. No DOM and no VexFlow here, so the
 * pointer mapping (hit test) can be tested on its own; the renderer draws to this geometry and
 * an end-to-end test checks that VexFlow's noteheads land where the layout says.
 */
import { dia, parsePitch, pitch, STEPS, type Pitch, type Step } from "../music/pitch";
import type { Clef, MusicEvent, Score, VoiceId } from "../model/types";
import type { Rational } from "../music/rational";
import { isTernary } from "../model/ternary";
import { signatureFifths } from "../music/scales";

/** The written pitch on each clef's top line. treble-8vb is written as treble, sounding an octave lower. */
const TOP_LINE: Readonly<Record<Clef, Pitch>> = {
  treble: parsePitch("F5"),
  "treble-8vb": parsePitch("F5"),
  soprano: parsePitch("D5"),
  alto: parsePitch("G4"),
  tenor: parsePitch("E4"),
  bass: parsePitch("A3"),
};

/** Octaves between written and sounding pitch. */
export const writtenOctaveShift = (clef: Clef): number => (clef === "treble-8vb" ? 1 : 0);

export interface StaffGeometry {
  voiceId: VoiceId;
  clef: Clef;
  /** y of the stave box VexFlow is given (its top line is 4 spaces lower). */
  staveY: number;
  topLineY: number;
}

export interface Layout {
  /** Distance between two staff lines, in CSS pixels. */
  space: number;
  left: number;
  /** Extra width of the first bar for the clef and key signature. */
  header: number;
  barWidth: number;
  bars: number;
  staves: StaffGeometry[];
  /** y boundaries between adjacent staves for the hit test: everything above splits[i] belongs to stave i or higher. */
  splits: number[];
  /** y where the marker lane under the last stave starts (it runs to `height`). */
  footerY: number;
  /** A tonal exercise: y of the row of Roman numerals under the staves, above the markers. */
  harmonyY?: number;
  width: number;
  height: number;
}

export interface LayoutOptions {
  space?: number;
  barWidth?: number;
  /** Height of a lane under the staves for feedback markers. */
  footer?: number;
  /** Leave a row under the staves for the implied harmony (rulebook-tonal.md §2). */
  harmony?: boolean;
}

/** Stave boxes start four spaces above their top line (VexFlow's default `space_above_staff_ln`). */
const LINES_ABOVE = 4;

/** How far a voice reaches above its top line and below its bottom line, in staff steps (its notes and its range). */
function reach(v: Score["voices"][number]): { up: number; down: number } {
  const pitches = [
    v.range.low,
    v.range.high,
    ...v.events.flatMap((e) => (e.kind === "note" ? [e.pitch] : [])),
  ];
  const g = { voiceId: v.id, clef: v.clef, staveY: 0, topLineY: 0 };
  const ys = pitches.map((p) => yForPitch(g, 2, p)); // 1 unit per staff step
  return { up: Math.max(0, -Math.min(...ys)), down: Math.max(0, Math.max(...ys) - 8) };
}

const num = (r: Rational) => r.n / r.d;

/** Bars last 1 (a whole note in 2/2, a dotted whole in 3:1): as many as the longest voice fills. */
export function barCount(score: Score): number {
  let end = 0;
  for (const v of score.voices)
    for (const e of v.events) end = Math.max(end, num(e.onset) + num(e.duration));
  return Math.ceil(end - 1e-9);
}

export function layoutScore(score: Score, opts: LayoutOptions = {}): Layout {
  const space = opts.space ?? 10;
  const barWidth = opts.barWidth ?? space * 8;
  const left = space;
  // a 3:1 score also shows its 3/2 time signature (model/ternary.ts)
  // a written time signature (3:1, the tonal stage) and a long key signature need more room
  const fifths = Math.abs(signatureFifths(score.frame));
  const header =
    (isTernary(score) || score.metre.written ? space * 9 : space * 7) +
    Math.max(0, fifths - 1) * space;
  const bars = barCount(score);
  const staffHeight = space * 4;
  const margin = space * 2;
  const staves: StaffGeometry[] = [];
  const splits: number[] = [];
  let cursor = 0; // the lowest y used so far
  score.voices.forEach((v, i) => {
    const r = reach(v);
    const above = Math.max(space * 3, (r.up * space) / 2 + space);
    const topLineY = cursor + (i === 0 ? above : above + margin);
    // halfway between the lowest reach of the voice above and the highest reach of this one
    if (i > 0) splits.push(cursor + margin / 2);
    staves.push({ voiceId: v.id, clef: v.clef, staveY: topLineY - LINES_ABOVE * space, topLineY });
    cursor = topLineY + staffHeight + Math.max(space * 3, (r.down * space) / 2 + space);
  });
  let harmonyY: number | undefined;
  if (opts.harmony) {
    harmonyY = cursor + space * 1.2;
    cursor += space * 2.8;
  }
  return {
    space,
    left,
    header,
    barWidth,
    bars,
    staves,
    splits,
    ...(harmonyY === undefined ? {} : { harmonyY }),
    footerY: cursor,
    width: left + header + bars * barWidth + space,
    height: cursor + (opts.footer ?? 0),
  };
}

/** x where bar `i` (0-based) starts; the first bar also holds the clef. */
export const barX = (l: Layout, i: number): number =>
  i === 0 ? l.left : l.left + l.header + i * l.barWidth;
export const barWidthOf = (l: Layout, i: number): number =>
  i === 0 ? l.header + l.barWidth : l.barWidth;
/** The x of the notehead column inside a bar: the middle of its note area. */
export const noteX = (l: Layout, i: number): number =>
  l.left + l.header + i * l.barWidth + l.barWidth / 2;

/**
 * The x of an event's notehead: the middle of the part of its bar it fills. A whole note sits
 * where noteX puts it; two half notes sit at a quarter and three quarters of the bar.
 */
export const eventX = (l: Layout, e: Pick<MusicEvent, "onset" | "duration">): number =>
  l.left + l.header + l.barWidth * (num(e.onset) + num(e.duration) / 2);
/** Where an event's share of the bar starts and how wide it is (selection and slot boxes). */
export const eventBox = (
  l: Layout,
  e: Pick<MusicEvent, "onset" | "duration">,
): { x: number; w: number } => ({
  x: l.left + l.header + l.barWidth * num(e.onset),
  w: l.barWidth * num(e.duration),
});
/** The bar (0-based) an event starts in. */
export const barOf = (e: Pick<MusicEvent, "onset">): number => Math.floor(num(e.onset) + 1e-9);

/** y of a sounding pitch's notehead on a stave. Accidentals do not move it. */
export function yForPitch(s: StaffGeometry, space: number, p: Pitch): number {
  const written = dia(p) + 7 * writtenOctaveShift(s.clef);
  return s.topLineY + ((dia(TOP_LINE[s.clef]) - written) * space) / 2;
}

/** The natural sounding pitch whose staff position is nearest to y. */
export function pitchForY(s: StaffGeometry, space: number, y: number): Pitch {
  const steps = Math.round(((y - s.topLineY) * 2) / space);
  const written = dia(TOP_LINE[s.clef]) - steps - 7 * writtenOctaveShift(s.clef);
  const octave = Math.floor(written / 7);
  return pitch(STEPS[written - octave * 7] as Step, 0, octave);
}

export interface Hit {
  voiceId: VoiceId;
  /** 0-based bar. */
  bar: number;
  /** Time under the pointer, in whole notes from the start (the clef area counts as time 0). */
  time: number;
  /** Natural pitch under the pointer; the editor keeps or applies accidentals. */
  pitch: Pitch;
}

/** Which voice, bar and staff step is under this point (architecture.md §6). */
export function hitTest(l: Layout, x: number, y: number): Hit | null {
  if (
    l.bars === 0 ||
    y >= l.footerY ||
    x < l.left ||
    x >= barX(l, l.bars - 1) + barWidthOf(l, l.bars - 1)
  )
    return null;
  const bar =
    x < l.left + l.header + l.barWidth ? 0 : Math.floor((x - l.left - l.header) / l.barWidth);
  // each stave owns the band down to the split below it, which lies between the lowest note
  // the upper voice can reach and the highest the lower voice can reach
  let k = 0;
  while (k < l.splits.length && y > (l.splits[k] as number)) k++;
  const best = l.staves[k];
  if (!best) return null;
  const time = Math.max(0, Math.min(l.bars - 1e-6, (x - l.left - l.header) / l.barWidth));
  return { voiceId: best.voiceId, bar, time, pitch: pitchForY(best, l.space, y) };
}

/** The event of a voice sounding at a time (in whole notes), from a hit test. */
export function eventAt<E extends Pick<MusicEvent, "onset" | "duration">>(
  events: readonly E[],
  time: number,
): E | undefined {
  return events.find(
    (e) => num(e.onset) <= time + 1e-9 && time < num(e.onset) + num(e.duration) - 1e-9,
  );
}
