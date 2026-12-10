/**
 * Explanations of Kennan's fourth-species rules (docs/rulebook-tonal-fourth.md). Findings point
 * at beats: the cantus has one note per beat. A finding about the move into a beat spans that
 * beat and the one before.
 */
import type { Explanation, Source, View } from "./explanations";

const K = "Kennan, Counterpoint (4th ed.)";
const S = (cite: string): Source => ({ cite, claim: "S" });
const Sex = (cite: string): Source => ({ cite, claim: "S-ex" });
const I = (cite: string): Source => ({ cite, claim: "I" });

const at = (v: View) => `Beat ${v.bars[1]}`;
const across = (v: View) =>
  v.bars[0] === v.bars[1] ? `Beat ${v.bars[1]}` : `Beats ${v.bars[0]}–${v.bars[1]}`;
const first = (v: View) => v.detail.split(" ")[0] ?? "";

export const EXPLANATIONS_TN4: Record<string, Explanation> = {
  "TN4.TIE.UNUSABLE": {
    title: "Tied note with no function",
    message: (v) =>
      `${at(v)}: the tied ${first(v)} is not in the beat's chord, and it does not resolve by step to a chord tone. A tied note must be a chord tone, a suspension (resolving down by step) or the arrival of an anticipation.`,
    why: "Shifting a voice by half a beat only works when the held note means something on the new beat: a suspension, an anticipation or a retained chord tone. Otherwise it makes no musical sense.",
    sources: [S(`${K} p.67`), Sex(`${K} p.73 Ex.25a`)],
  },
  "TN4.OFFBEAT.UNUSABLE": {
    title: "Offbeat note with no function",
    message: (v) =>
      `${at(v)}: ${first(v)} enters off the beat outside the beat's chord, and it is not a chord tone of the next beat either. Off the beat, write a chord tone, or a note of the next chord (an anticipation).`,
    why: "The note entering off the beat is the preparation of what follows. A suspension needs an essential, usually consonant, preparation; an anticipation sounds the next chord early.",
    sources: [S(`${K} p.67`), S(`${K} p.71`)],
  },
  "TN4.SUSP.AVOIDED": {
    title: "Suspension to avoid",
    message: (v) =>
      v.detail === "2-1"
        ? `${at(v)}: a 2-1 suspension. The resolution is heard with the suspended note in the same octave; use 9-8 instead, or another suspension.`
        : `${at(v)}: a ${v.detail} suspension resolves to a perfect fourth, which cannot be an essential interval in two voices.`,
    why: "Kennan rules out 2-1, where the resolution sounds with the suspended note, and suspensions that resolve to a perfect fourth.",
    sources: [Sex(`${K} p.68 Ex.16`)],
  },
  "TN4.SUSP.FOUR_FIVE": {
    title: "4-5 suspension",
    message: (v) =>
      `${at(v)}: a 4-5 suspension in the bass. Two perfect intervals in a row sound bare; a 6-5 above, or a 2-3 below, is better.`,
    why: "Of the suspensions that resolve to a fifth, only 6-5 is really usable: the 4-5 sets two perfect intervals side by side.",
    sources: [Sex(`${K} p.68 Ex.17`)],
  },
  "TN4.SUSP.MINOR_NINTH": {
    title: "9-8 from a minor ninth",
    message: (v) =>
      `${at(v)}: a 9-8 suspension from a minor ninth. It is acceptable, though less so than from a major ninth.`,
    why: "In a 9-8 the suspended note and its resolution lie in different octaves, but a minor ninth is the harshest form of it.",
    sources: [S(`${K} p.68`)],
  },
  "TN4.RETARDATION": {
    title: "Upward resolution",
    message: (v) =>
      v.case === "bass"
        ? `${at(v)}: the tied note in the bass rises to its resolution. Retardations are scarcely ever used in the bottom voice; let the upper voice carry the suspension, or resolve down.`
        : `${at(v)}: the tied ${first(v)} rises to resolve. Upward resolution (a retardation) is occasional; a suspension that falls is the norm.`,
    why: "Suspensions normally resolve down by step. Upward resolution is found mainly with the leading tone; in the bass it is uncharacteristic.",
    sources: [S(`${K} p.67`), Sex(`${K} p.68 Ex.15`), Sex(`${K} p.73 Ex.25c`)],
  },
  "TN4.ANTICIPATION.CHAIN": {
    title: "Anticipations in a row",
    message: (v) =>
      `${at(v)}: another anticipation straight after one. Anticipations are seldom chained; mix in suspensions and retained chord tones.`,
    why: "Unlike suspensions, anticipations are seldom used in chain fashion, and they appear far less often than suspensions.",
    sources: [S(`${K} p.71`), I("Punctus: a suggestion")],
  },
  "TN4.PARALLEL": {
    title: "Syncopated fifths or octaves",
    message: (v) =>
      `${across(v)}: ${v.detail.startsWith("fifths") ? "fifths" : "octaves"} in the 1:1 basis under the ties. Shifting a voice by half a beat does not hide parallels.`,
    why: "Fourth species is note against note with one voice shifted, so its basis must be free of parallel fifths and octaves; a 5-6 over a rising bass implies sixths and is fine.",
    sources: [Sex(`${K} p.73 Ex.26`)],
  },
  "TN4.TIE.BROKEN": {
    title: "Note not tied over",
    message: (v) =>
      `${at(v)}: the note on the beat is struck afresh. In this species each note enters off the beat and is tied over into the next; press T to restore the tie.`,
    why: "Kennan's fourth species is 1:1 shifted by half a beat, so every note is held over the beat.",
    sources: [S(`${K} p.66`), I("Punctus: ties only")],
  },
};
