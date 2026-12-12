/**
 * The hint ladder (Brief §15; rulebook §2 "Graduated hints"; architecture.md, counterpoint/hints).
 * Each level says a little more: where to look, what to compare, what is wrong, what to try, and
 * finally a concrete repair. Level 5 is only ever a correction the engine has validated in
 * context; without one, it says so rather than guess. Hints are recorded, never penalised.
 */
import type { Change } from "../counterpoint/corrections";
import type { Finding } from "../counterpoint/types";
import type { Score } from "../model/types";
import { explain, shownPitch } from "./explanations";

export const HINT_LEVELS = 5;

type Group =
  | "vertical"
  | "perfect"
  | "motion"
  | "melodic"
  | "opening"
  | "ending"
  | "mode"
  | "line"
  | "reduce"
  | "elaborate";

function groupOf(ruleId: string): Group {
  if (ruleId === "LINK.REDUCE.FRAME_NOTE" || ruleId.startsWith("DR.REDUCE.")) return "reduce";
  if (ruleId === "LINK.ELABORATE.FRAME_KEPT") return "elaborate";
  if (ruleId.startsWith("CP1.PERFECT.") || ruleId === "CP1.BATTUTA") return "perfect";
  if (ruleId === "CP1.OPEN.INTERVAL") return "opening";
  if (ruleId === "CP1.CLOSE.INTERVAL" || ruleId.startsWith("CP1.CAD.")) return "ending";
  if (ruleId.startsWith("CP1.MODE.")) return "mode";
  if (
    ruleId.startsWith("CP1.VERT.") ||
    ruleId.startsWith("CP1.SPACING.") ||
    ruleId === "LESSON.NO_CROSSING"
  )
    return "vertical";
  if (
    ruleId === "CP1.MOTION.SIMILAR_SHARE" ||
    ruleId === "CP1.PROPORTION.PERFECT" ||
    ruleId === "CP1.CROSSING.EXTENDED" ||
    ruleId === "CP1.CLIMAX.COINCIDENT" ||
    ruleId === "MEL.STEPWISE.SHARE" ||
    ruleId === "MEL.RANGE.AMBITUS" ||
    ruleId === "MEL.CLIMAX.REPEATED" ||
    ruleId === "MEL.REPEAT.COUNT"
  )
    return "line";
  if (ruleId.startsWith("MEL.")) return "melodic";
  return "motion";
}

const barsText = ([a, b]: readonly [number, number]) => (a === b ? `bar ${a}` : `bars ${a}–${b}`);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function compare(g: Group, bars: readonly [number, number]): string {
  const where = barsText(bars);
  switch (g) {
    case "vertical":
      return `Check the interval between the two voices in ${where}.`;
    case "perfect":
    case "motion":
      return `Compare the intervals between the voices in ${where}, and the direction each voice moves.`;
    case "melodic":
      return `Sing or play the counterpoint on its own through ${where}, and listen to its melodic intervals.`;
    case "opening":
      return "Look at the interval between the voices in the first bar.";
    case "ending":
      return "Look at the last two bars: the intervals between the voices and how each voice moves into the final.";
    case "mode":
      return `Check the accidental in ${where}.`;
    case "line":
      return "Look at the counterpoint as a whole line, from the first bar to the last.";
    case "reduce":
      return `Look at ${where} of the passage above the exercise, and at the cantus note under it: which of the counterpoint's notes there are consonant with it?`;
    case "elaborate":
      return `Compare ${where} of your line with the frame above the exercise.`;
  }
}

function tryThis(g: Group): string {
  switch (g) {
    case "vertical":
      return "Move the counterpoint note in that bar, by step if you can, and recheck the bars on either side.";
    case "perfect":
      return "Approach a perfect interval by contrary or oblique motion, or choose an imperfect consonance (a third or sixth) instead.";
    case "motion":
      return "Change one of the two counterpoint notes so that the voices move differently, then recheck the neighbouring bars.";
    case "melodic":
      return "Rewrite this part of the line, preferring steps, and recheck the intervals with the cantus after each change.";
    case "opening":
      return "Begin on a perfect consonance with the cantus.";
    case "ending":
      return "Work backwards from the final: choose the closing interval first, then the penultimate bar that leads into it.";
    case "mode":
      return "Use the notes of the mode; outside the cadence, leave the note natural (B♭ is allowed).";
    case "line":
      return "Vary the line: change a few notes where it repeats a pattern or stays in one place.";
    case "reduce":
      return "Take the consonance on the beat the species builds on: the downbeat in second and third species, the second half (where the tied note resolves) in fourth species; in fifth species, the struck consonance on the downbeat or the half-bar, or the resolution of a suspension.";
    case "elaborate":
      return "Strike the frame note as a consonance on the beat that carries the frame (the second half in fourth species; the downbeat or the half-bar, or as a resolution, in fifth species), and let the other notes lead to it and away from it.";
  }
}

/** A tonal exercise: findings counted in beats (one cantus note each). */
const isBeatScore = (score: Score) => score.frame.kind === "key";

/** "beat 3", or "beat 3, note 2" when a beat holds several counterpoint notes (florid). */
function beatPlace(score: Score, eventId: string): string | null {
  const cpt = score.voices.find((v) => v.role === "counterpoint");
  const cf = score.voices.find((v) => v.role === "cantus");
  const e = cpt?.events.find((x) => x.id === eventId);
  if (!cpt || !cf || !e) return null;
  if ((score.context?.species ?? 1) === 1) return `beat ${cpt.events.indexOf(e) + 1}`;
  const t = e.onset.n / e.onset.d + 1e-9;
  const b = cf.events.findIndex(
    (c) => c.onset.n / c.onset.d <= t && t < c.onset.n / c.onset.d + c.duration.n / c.duration.d,
  );
  if (b < 0) return null;
  const c = cf.events[b] as (typeof cf.events)[number];
  const start = c.onset.n / c.onset.d;
  const end = start + c.duration.n / c.duration.d;
  const inBeat = cpt.events.filter((x) => {
    const o = x.onset.n / x.onset.d;
    return o >= start - 1e-9 && o < end - 1e-9;
  });
  return inBeat.length > 1 ? `beat ${b + 1}, note ${inBeat.indexOf(e) + 1}` : `beat ${b + 1}`;
}

/** "Change bar 2 from A4 to F4." */
/** "bar 4", "bar 4, second half" in a bar of two half notes, "bar 4, third quarter" in quarters. */
export const placeText = (p: {
  bar: number;
  half?: "first" | "second" | undefined;
  quarter?: string | undefined;
  eighth?: "first" | "second" | undefined;
  beat?: string | undefined;
}): string =>
  `bar ${p.bar + 1}${p.eighth ? `, ${p.eighth} eighth of the ${p.quarter ?? "first"} quarter` : p.quarter ? `, ${p.quarter} quarter` : p.half ? `, ${p.half} half` : p.beat ? `, ${p.beat} beat` : ""}`;

export function changeText(changes: readonly Change[], score?: Score): string {
  // the tonal stage counts beats: name the note by its place in the counterpoint
  const cpt =
    score && isBeatScore(score) ? score.voices.find((v) => v.role === "counterpoint") : null;
  const where = (c: Change) => (cpt && score && beatPlace(score, c.eventId)) || placeText(c);
  const parts = changes.map((c) => `${where(c)} from ${shownPitch(c.from)} to ${shownPitch(c.to)}`);
  return `Change ${parts.join(" and ")}.`;
}

export interface HintState {
  /** Corrections from the engine: undefined while they are being worked out. */
  changes?: readonly Change[] | null | undefined;
}

/** The text of hint levels 1 to `upto` for a finding. */
export function hintLevels(
  score: Score,
  f: Finding,
  upto: number,
  state: HintState = {},
): string[] {
  const g = groupOf(f.ruleId);
  const { title, text, ex } = explain(score, f);
  const beats = isBeatScore(score);
  const inBeats = (t: string) =>
    beats ? t.replace(/\bbars\b/g, "beats").replace(/\bbar\b/g, "beat") : t;
  const levels = [
    inBeats(`Look at ${barsText(f.bars)}.`),
    inBeats(compare(g, f.bars)),
    `${cap(title)}. ${text}`,
    `${ex.why} ${tryThis(g)}`.trim(),
    state.changes === undefined
      ? "Working out a repair…"
      : state.changes === null
        ? "No change of up to three notes fixes this without breaking another rule. Try rewriting this passage."
        : `${changeText(state.changes, score)} This repair has been checked against every rule.`,
  ];
  return levels.slice(0, Math.max(0, Math.min(upto, HINT_LEVELS)));
}
