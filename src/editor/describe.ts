/**
 * The text alternative (Brief §27): what a screen reader announces comes from the model, not
 * from the drawing.
 */
import { interval, type Interval } from "../music/intervals";
import type { Pitch } from "../music/pitch";
import type { NoteRef, Score, Voice } from "../model/types";
import { placeOf, where5 } from "../model/place";
import { locate } from "./editor";
import { barCount, barOf, eventAt } from "../engraving/layout";

const VALUE5: Record<number, string> = {
  8: "whole note",
  6: "dotted half",
  4: "half note",
  2: "quarter",
  1: "eighth",
};

const ACC: Record<number, string> = {
  [-2]: " double flat",
  [-1]: " flat",
  0: "",
  1: " sharp",
  2: " double sharp",
};

/** "E flat 5", "C sharp 4". */
export const spokenPitch = (p: Pitch): string => `${p.step}${ACC[p.alter]} ${p.octave}`;

const QUALITY: Record<string, string> = {
  P: "perfect",
  M: "major",
  m: "minor",
  A: "augmented",
  d: "diminished",
  AA: "doubly augmented",
  dd: "doubly diminished",
};
const SIZE: Record<number, string> = {
  1: "unison",
  2: "second",
  3: "third",
  4: "fourth",
  5: "fifth",
  6: "sixth",
  7: "seventh",
  8: "octave",
};

/** "major sixth", "perfect twelfth (compound fifth)". */
export function spokenInterval(iv: Interval): string {
  const q = QUALITY[iv.quality] ?? "unusual";
  if (iv.size <= 8) return `${q} ${SIZE[iv.size]}`;
  const ordinal =
    iv.size === 9
      ? "ninth"
      : iv.size === 10
        ? "tenth"
        : iv.size === 11
          ? "eleventh"
          : iv.size === 12
            ? "twelfth"
            : iv.size === 15
              ? "double octave"
              : `${iv.size}th`;
  return `${q} ${ordinal} (compound ${SIZE[iv.simple]})`;
}

const contentOf = (v: Voice, i: number): string => {
  const e = v.events[i];
  if (!e) return "nothing";
  if (e.kind === "note") return spokenPitch(e.pitch);
  return e.kind === "slot" ? "empty" : "rest";
};

/**
 * Where a note of a tonal exercise sits in its metre: "bar 2, beat 3", or "upbeat" for an
 * anacrusis (its bar is numbered 0, as printed music leaves it unnumbered).
 */
export function beatPlace(score: Score, event: { onset: { n: number; d: number } }): string {
  const t = event.onset.n / event.onset.d;
  const bar = Math.floor(t + 1e-9);
  const beat = Math.round((t - bar) * score.metre.beats) + 1;
  const pickup = score.metre.pickup !== undefined;
  if (pickup && bar === 0) return "upbeat";
  return `bar ${pickup ? bar : bar + 1}, beat ${beat}`;
}

/** One line about the selected bar: what is there and the interval against the other voice. */
export function describeSelection(score: Score, ref: NoteRef | null): string {
  if (!ref) return "No bar selected.";
  const at = locate(score, ref);
  if (!at) return "No bar selected.";
  const { voice, index, event } = at;
  const bar = barOf(event);
  const place = placeOf(event);
  const half =
    score.context?.species === 5
      ? `${where5(event)
          .replace(/^bar \d+/, "")
          .replace(", dotted half", "")}, ${
          VALUE5[(event.duration.n * 8) / event.duration.d] ?? "note"
        }`
      : place.quarter
        ? `, ${place.quarter} quarter`
        : place.half
          ? `, ${place.half} half`
          : place.beat
            ? `, ${place.beat} beat`
            : "";
  const parts = [
    score.frame.kind === "key" && (score.context?.species ?? 1) === 1
      ? `Beat ${index + 1} of ${voice.events.length} (${beatPlace(score, event)}), ${voice.name.toLowerCase()}: ${contentOf(voice, index)}.`
      : `Bar ${bar + 1} of ${barCount(score)}${half}, ${voice.name.toLowerCase()}: ${contentOf(voice, index)}.`,
  ];
  const before = voice.events[index - 1];
  if (event.kind === "note" && before?.kind === "note" && before.tieToNext)
    parts.push("Tied over from the note before.");
  if (event.kind === "note" && event.tieToNext)
    parts.push(
      score.context?.species === 5
        ? "Tied over into the next note."
        : "Tied over into the next bar.",
    );
  const time = event.onset.n / event.onset.d + 1e-6;
  for (const other of score.voices) {
    if (other.id === voice.id) continue;
    const b = eventAt(other.events, time);
    parts.push(`${other.name}: ${b ? contentOf(other, other.events.indexOf(b)) : "nothing"}.`);
    if (event.kind === "note" && b?.kind === "note")
      parts.push(`Interval: ${spokenInterval(interval(event.pitch, b.pitch))}.`);
  }
  return parts.join(" ");
}

/** The whole score, voice by voice, top staff first. */
export function describeScore(score: Score): string {
  return score.voices
    .map(
      (v) =>
        `${v.name}${v.editable ? "" : " (given)"}: ${v.events
          .map((_, i) => {
            const prev = v.events[i - 1];
            const tied = prev?.kind === "note" && prev.tieToNext;
            return tied ? `${contentOf(v, i)} tied` : contentOf(v, i);
          })
          .join(", ")}.`,
    )
    .join(" ");
}
