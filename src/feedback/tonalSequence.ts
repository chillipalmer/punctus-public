/**
 * Explanations of the sequence rules (docs/rulebook-tonal-sequence.md; Kennan pp.16-17, Workbook
 * pp.11, 43, 55-56). In a melody `bars` holds a struck note's number; elsewhere, a beat.
 */
import type { Explanation, Source, View } from "./explanations";

const K = "Kennan, Counterpoint (4th ed.)";
const W = "Kennan, Workbook";
const S = (cite: string): Source => ({ cite, claim: "S" });
const I = (cite: string): Source => ({ cite, claim: "I" });

const beat = (v: View) => `Beat ${v.bars[1]}`;
const pitch = (s: string) => s.replace(/#/g, "♯").replace(/(?<=[A-G])b/g, "♭");

export const EXPLANATIONS_TSQ: Readonly<Record<string, Explanation>> = {
  "TSQ.LIMIT": {
    title: "Too many statements in a row",
    message: (v) =>
      `${v.detail ? `${v.detail[0]?.toUpperCase()}${v.detail.slice(1)}` : "A sequence"}: from here the pattern is heard a fourth time. Break it off after three, or change it.`,
    why: "Too many consecutive appearances of a pattern in a sequence make for a monotonous and over-obvious effect. As a rule, three may be considered a safe limit.",
    sources: [S(`${K} p.17`)],
  },
  "TSQ.ANSWER": {
    title: "Answer the sequence",
    message: (v) =>
      `${beat(v)}: the cantus repeats its figure here a step or more away, in sequence. Let your line follow it with a sequence of its own.`,
    why: "Where a sequence occurs in the given voice, use one in the added voice as well.",
    sources: [
      S(`${W} p.11`),
      I(
        "what counts as answering: a sequence with statements as long as the cantus's, over at least half of it",
      ),
    ],
  },
  "TSQ.PATTERN": {
    title: "Off the pattern",
    message: (v) =>
      `${beat(v)}, ${v.detail.replace(" leaves the pattern", " voice")}: this is not the given statement moved by the sequence's step. Copy the pattern note for note, each statement the same distance from the last.`,
    why: "Extend each passage by means of sequential repetition: the pattern recurs on another scale step.",
    sources: [S(`${W} pp.43, 55-56`), S(`${K} p.16`)],
  },
  "TSQ.ALTERED": {
    title: "A chromatic note in a tonal sequence",
    message: (v) => {
      const [who = "", p = ""] = v.detail.split(" ");
      return `${beat(v)}, ${who} voice: ${pitch(p)} is the right letter but not a note of the key. This sequence stays in the key; write the key's own note.`;
    },
    why: "The sequence here moves by scale steps within the key (a tonal sequence). A real or modulating sequence, with secondary dominants, comes later.",
    sources: [S(`${K} p.16`), I("tonal sequences only in these exercises (Q224)")],
  },
};

/** Added to a finding that the sequence justifies (rulebook-tonal-sequence.md §3). */
export const LICENSED_NOTE =
  " Here it comes back at the same place in another statement of the sequence, which justifies it: a feature that would sound accidental once is heard as intended (Kennan pp.16-17).";
