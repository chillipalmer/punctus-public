/**
 * The solver for exercises that elaborate a frame (docs/linking-species.md §3). The frame notes
 * are put where the species carries its frame and kept, so the search only fills the notes
 * between them: this checks that an elaborate exercise can be done before it is shown, and gives
 * the other solutions, which keep the frame.
 */
import type { Pitch } from "../music/pitch";
import type { MusicEvent, Score, Voice } from "../model/types";
import { fifthRhythm, withRhythm } from "./fifth/rhythms";
import { linkOf, parseFrame } from "./link";
import { counterpointIndex, lineEvents, seeded, solve, tiePositions, withLine } from "./solver";

const posOf = (e: MusicEvent) => ((e.onset.n % e.onset.d) / e.onset.d) * 8;
const barOf = (e: MusicEvent) => Math.floor(e.onset.n / e.onset.d);

/**
 * The line positions where the frame's notes go in this exercise's rhythm: the first note of bar
 * 1 (after a rest), then per bar the note on the beat that carries the frame (the downbeat; in
 * fourth species, and in a fifth-species bar that begins tied over, the half-bar), the last note
 * of the penultimate bar (the cadence), and the final.
 */
export function frameSlots(score: Score, frame: readonly Pitch[]): Map<number, Pitch> {
  const evs = lineEvents(score);
  const species = score.context?.species;
  const tied = tiePositions(score);
  const n = frame.length;
  const out = new Map<number, Pitch>();
  for (let bar = 0; bar < n; bar++) {
    const idx = evs.flatMap((e, i) => (barOf(e) === bar ? [i] : []));
    const p = frame[bar];
    if (!p || idx.length === 0) continue;
    let at: number | undefined;
    if (bar === n - 1 || idx.length === 1) at = idx[0];
    else if (bar === n - 2) at = idx[idx.length - 1];
    else if (bar === 0 && posOf(evs[idx[0] as number] as MusicEvent) > 0) at = idx[0];
    else if (species === 4) at = idx.find((i) => posOf(evs[i] as MusicEvent) === 4);
    else if (species === 5)
      at = tied.has(idx[0] as number) ? idx.find((i) => posOf(evs[i] as MusicEvent) === 4) : idx[0];
    else at = idx[0];
    if (at !== undefined) out.set(at, p);
  }
  return out;
}

/** The score with the frame entered at its places, and which line positions to keep. */
export function withFrame(
  score: Score,
  frame: readonly Pitch[],
): { score: Score; keep: boolean[] } {
  const slots = frameSlots(score, frame);
  const evs = lineEvents(score);
  const line = evs.map((e, i) => slots.get(i) ?? (e.locked && e.kind === "note" ? e.pitch : null));
  return { score: withLine(score, line), keep: line.map((p) => p !== null) };
}

/** The opening without its rest: a slot of the same value, for a frame that cannot follow one. */
export function withoutOpeningRest(score: Score): Score {
  const ci = counterpointIndex(score);
  const v = score.voices[ci] as Voice;
  const events = v.events.map((e): MusicEvent =>
    e.kind === "rest" && e.onset.n === 0
      ? { id: e.id, onset: e.onset, duration: e.duration, locked: false, kind: "slot" }
      : e,
  );
  const voices = score.voices.slice();
  voices[ci] = { ...v, events };
  return { ...score, voices };
}

export interface Elaboration {
  outcome: "solved" | "unsolvable" | "unknown";
  /** A solution that keeps the frame, as a score. */
  solution?: Score;
  /** It needs the line to begin on the downbeat, without the opening rest. */
  noRest?: boolean;
}

/**
 * Can this elaborate exercise be done without an error? Second to fourth species: search the
 * notes between the frame notes, with the opening rest and, if that fails, without it. Fifth
 * species: the same in a few rhythms built the way the other solutions build them.
 */
export function verifyElaboration(score: Score, maxNodes = 20_000): Elaboration {
  const c = linkOf(score);
  if (c?.id !== "link.frame") return { outcome: "unsolvable" };
  const frame = parseFrame(c.params.frame);
  const attempt = (s: Score): Elaboration["outcome"] | Score => {
    const w = withFrame(s, frame);
    const r = solve({ score: w.score, keep: w.keep, maxNodes, flats: "corrective" });
    if (r.outcome === "solved" && r.solutions[0]) return withLine(w.score, r.solutions[0]);
    return r.outcome === "solved" ? "unknown" : r.outcome;
  };
  if (score.context?.species === 5) {
    const ci = counterpointIndex(score);
    const bars = score.voices[1 - ci]?.events.length ?? 0;
    let unknown = false;
    for (let seed = 1; seed <= 12; seed++) {
      const got = attempt(withRhythm(score, ci, fifthRhythm(bars, seeded(seed * 7919))));
      if (typeof got !== "string") return { outcome: "solved", solution: got };
      if (got === "unknown") unknown = true;
    }
    return { outcome: unknown ? "unknown" : "unsolvable" };
  }
  const first = attempt(score);
  if (typeof first !== "string") return { outcome: "solved", solution: first };
  const hasRest =
    lineEvents(score).length < (score.voices[counterpointIndex(score)]?.events.length ?? 0);
  if (!hasRest) return { outcome: first };
  const second = attempt(withoutOpeningRest(score));
  if (typeof second !== "string") return { outcome: "solved", solution: second, noRest: true };
  return { outcome: first === "unknown" || second === "unknown" ? "unknown" : "unsolvable" };
}
