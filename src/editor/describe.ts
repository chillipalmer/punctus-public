/**
 * The text alternative (Brief §27): what a screen reader announces comes from the model, not
 * from the drawing.
 */
import { interval, type Interval } from "../music/intervals";
import type { Pitch } from "../music/pitch";
import type { MusicEvent, NoteRef, Score, Voice } from "../model/types";
import { placeOf, where5 } from "../model/place";
import { locate } from "./editor";
import { barCount, barOf, eventAt } from "../engraving/layout";
import { pulseGrid } from "../model/dividedLoader";
import { add, mul, rat } from "../music/rational";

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
      : score.frame.kind === "key"
        ? `${floridPlace(score, event)}, ${voice.name.toLowerCase()}: ${contentOf(voice, index)}.`
        : `Bar ${bar + 1} of ${barCount(score)}${half}, ${voice.name.toLowerCase()}: ${contentOf(voice, index)}.`,
  ];
  const before = voice.events[index - 1];
  if (event.kind === "note" && before?.kind === "note" && before.tieToNext)
    parts.push("Tied over from the note before.");
  if (event.kind === "note" && event.tieToNext)
    parts.push(
      score.context?.species === 5
        ? "Tied over into the next note."
        : score.context?.species === "mixed"
          ? "Held over into the next beat."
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

/** Tonal florid: "Beat 3 of 9, note 2 of 4 (bar 1, third beat)", by the cantus's beats. */
function floridPlace(score: Score, event: MusicEvent): string {
  if (score.context?.species === "mixed") return dividedPlace(score, event);
  const cf = score.voices.find((v) => v.role === "cantus");
  const cpt = score.voices.find((v) => v.role === "counterpoint");
  const t = event.onset.n / event.onset.d + 1e-9;
  const num = (r: { n: number; d: number }) => r.n / r.d;
  const b = cf
    ? cf.events.findIndex((c) => num(c.onset) <= t && t < num(c.onset) + num(c.duration))
    : -1;
  const c = cf?.events[b];
  if (!cf || !cpt || !c) return `Bar ${Math.floor(t) + 1}`;
  const group = cpt.events.filter(
    (x) =>
      num(x.onset) >= num(c.onset) - 1e-9 && num(x.onset) < num(c.onset) + num(c.duration) - 1e-9,
  );
  const k = group.findIndex((x) => x === event || x.id === event.id);
  const note = group.length > 1 && k >= 0 ? `, note ${k + 1} of ${group.length}` : "";
  return `Beat ${b + 1} of ${cf.events.length}${note} (${beatPlace(score, c)})`;
}

/** Divided activity: "Beat 3 of 9, pulse 2 of 4 (bar 1, beat 3)", from the pulse grid. */
function dividedPlace(score: Score, event: MusicEvent): string {
  const { pulse, unit, start } = pulseGrid(score);
  const n = score.context?.basis?.upper.length ?? 0;
  const k = Math.round((event.onset.n / event.onset.d - start.n / start.d) / (unit.n / unit.d));
  const beat = Math.min(Math.floor(k / pulse), Math.max(n - 1, 0));
  const head = add(start, mul(unit, rat(beat * pulse)));
  const within = k - beat * pulse;
  const of = within > 0 || event.duration.n * unit.d < event.duration.d * unit.n * pulse;
  return `Beat ${beat + 1} of ${n}${of && beat < n - 1 ? `, pulse ${within + 1} of ${pulse}` : ""} (${beatPlace(score, { onset: head })})`;
}
