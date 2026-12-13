/**
 * Explanations of the suspension exercises' own checks (docs/rulebook-tonal-suspensions.md):
 * labelling the ties, creating suspensions with ties, chains and passages.
 */
import type { Explanation, Source, View } from "./explanations";

const K = "Kennan, Counterpoint (4th ed.)";
const WB = "Kennan, Counterpoint Workbook";
const S = (cite: string): Source => ({ cite, claim: "S" });
const I = (cite: string): Source => ({ cite, claim: "I" });

const at = (v: View) => `Beat ${v.bars[1]}`;
const LABEL_NAME: Record<string, string> = {
  S: "a suspension",
  H: "a harmony tone kept",
  A: "an anticipation arriving",
  U: "unusable",
  none: "no label",
};
const name = (x: string) => LABEL_NAME[x] ?? x;

export const EXPLANATIONS_SU: Record<string, Explanation> = {
  "SU.LABEL": {
    title: "Tie labelled wrongly",
    message: (v) => {
      const [got = "", want = ""] = v.detail.split(" for ");
      return got === "none"
        ? `${at(v)}: label this tied note: S for a suspension (with its figures), H for a harmony tone kept, A for an anticipation arriving, U if it is unusable.`
        : `${at(v)}: you labelled the tied note ${got} (${name(got)}), but it is ${want} (${name(want)}). Ask whether the held note belongs to the new beat's chord, and if not, whether it then steps down to a chord tone.`;
    },
    why: "A note tied over the beat is a chord tone of the new beat, a suspension that resolves by step, or the arrival of an anticipation; anything else is unusable.",
    sources: [S(`${WB} p.31`), S(`${K} pp.65-68`)],
  },
  "SU.FIGURE": {
    title: "Suspension figures wrong",
    message: (v) => {
      const [got = "", want = ""] = v.detail.split(" for ");
      return got === "none"
        ? `${at(v)}: add the suspension's figures, the interval at the suspension and then at the resolution: here ${want}.`
        : `${at(v)}: the figures are ${want}, not ${got}. Count the interval between the two voices when the tied note sounds against the new beat, then when it resolves.`;
    },
    why: "Kennan names each suspension by its two intervals with the other voice: 7-6, 4-3, 9-8 above the bass; 2-3 with the suspension in the bass.",
    sources: [S(`${K} p.67`), S(`${WB} p.31`)],
  },
  "SU.NOT_A_TIE": {
    title: "Note changed",
    message: (v) => {
      const [got = "", want = ""] = v.detail.split(" for ");
      return `${at(v)}: ${got} stands where the setting has ${want}. In this exercise, change the setting only by tying notes over: keep each beat's notes.`;
    },
    why: "The exercise shows what a tie does to a given setting: delaying a note by half a beat turns the note before it into a suspension.",
    sources: [S(`${WB} pp.31-32`), S(`${WB} p.49`)],
  },
  "SU.SPOT": {
    title: "No suspension where asked",
    message: (v) =>
      `${at(v)}: the exercise asks for a suspension here. Hold the note of the beat before over into this beat, so that it clashes with the new chord and then steps down to this beat's note.`,
    why: "Tying a note over at the marked place, and resolving it down by step, is the first way Kennan's Workbook has the student make a suspension.",
    sources: [S(`${WB} p.31`), S(`${K} p.67`)],
  },
  "SU.COUNT": {
    title: "Too few suspensions",
    message: (v) => {
      const [got = "0", want = ""] = v.detail.split(" of ");
      return `There ${got === "1" ? "is 1 suspension" : `are ${got} suspensions`}; the exercise asks for at least ${want}. Look for a beat whose note steps down from the note before it, and tie that note over.`;
    },
    why: "Suspensions give a line its forward pull; the exercise is practice in placing several of them.",
    sources: [S(`${WB} p.32`), S(`${WB} p.49`)],
  },
  "SU.BOTH_VOICES": {
    title: "Suspensions in one voice only",
    message: () =>
      "All the suspensions are in one voice; the exercise asks for some in each. A suspension in the lower voice resolves down as well, to a 3rd or 6th above it (2-3, 4-5 is weak).",
    why: "Kennan's Workbook has the student place suspensions in both voices, so that each learns its own figures.",
    sources: [S(`${WB} p.32`), S(`${K} p.67`)],
  },
  "SU.CHAIN": {
    title: "No chain of suspensions",
    message: () =>
      "The exercise asks for a chain: suspensions on successive beats in one voice, each resolution tied over as the next suspension (7-6 7-6, or 4-3 9-8). Look for a voice that falls by step for three beats or more.",
    why: "A chain is a run of suspensions in one voice, each resolution becoming the next suspension: a common way to drive a passage on.",
    sources: [S(`${K} p.70 Ex.21`), S(`${WB} p.49`)],
  },
  "SU.CONSONANT": {
    title: "Consonant suspension",
    message: (v) =>
      `${at(v)}: this suspension (${v.detail}) is consonant with the voice it is measured against, so the tie adds little tension. A dissonant suspension (7-6, 4-3, 9-8, 2-3) pulls harder towards its resolution.`,
    why: "Kennan allows a consonant note held over, but the suspension's force comes from the dissonance it makes on the beat.",
    sources: [S(`${K} p.68`), I("Punctus reading")],
  },
  "SU.MOVES": {
    title: "Other voice moves before the resolution",
    message: (v) =>
      `${at(v)}: the other voice strikes a new note while the suspension (${v.detail.split(" ").slice(1).join(" ")}) waits to resolve. In two voices, let the other voice hold until the resolution.`,
    why: "In two voices the suspension is heard against the note it clashes with; if that note moves before the resolution, the dissonance and its resolution blur.",
    sources: [S(`${K} p.71`)],
  },
};
