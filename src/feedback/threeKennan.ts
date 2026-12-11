/**
 * Explanations of the rules new in Kennan's three-voice exercises after 1:1
 * (docs/rulebook-three-voice-kennan.md §4, §6), and three-voice wordings of two-voice rules whose
 * messages assume two voices. Findings point at beats; explain() names the voices.
 */
import type { Explanation, Source, View } from "./explanations";

const K = "Kennan, Counterpoint (4th ed.)";
const WB = "Kennan, Counterpoint Workbook";
const S = (cite: string): Source => ({ cite, claim: "S" });
const Sex = (cite: string): Source => ({ cite, claim: "S-ex" });
const I = (cite: string): Source => ({ cite, claim: "I" });
const P = (cite: string): Source => ({ cite, claim: "P" });

const at = (v: View) => `Beat ${v.bars[1]}`;

export const EXPLANATIONS_T3K: Record<string, Explanation> = {
  "T3K.SUSP.NONE": {
    title: "No suspension",
    message: () =>
      "The voice you write has no suspension yet. Tie one of its notes over into the next beat, where the chord lacks it, and resolve it down by step to a chord tone within the beat.",
    why: "The exercise gives a note-against-note setting and asks for a suspension in one of the two lower voices; a voice that only decorates its notes has not done that.",
    sources: [S(`${K} p.160`), I("Punctus: Q122")],
  },
  "T3K.SUSP.DOUBLED_RESOLUTION": {
    title: "Resolution note doubled",
    message: (v) =>
      `${at(v)}: the ${v.detail.replace("-", "–")} suspension resolves by half step to the third of the chord, and another voice already has that note. Give the other voice a different chord tone.`,
    why: "When a suspension resolves by half step to the third of a chord, Kennan advises against doubling the note of resolution in any octave; by whole step the effect is better, above all on a secondary triad.",
    sources: [S(`${K} p.154`), Sex(`${K} p.154 Ex.12`)],
  },
  "T3K.SUSP.TO_FIFTH": {
    title: "Suspension into the fifth",
    message: (v) =>
      `${at(v)}: the ${v.detail.replace("-", "–")} suspension resolves to the fifth of the chord. A suspension into the third or the root is stronger.`,
    why: "Kennan finds suspensions that resolve into the third or the root of the chord stronger than those that resolve into the fifth.",
    sources: [S(`${K} p.153`), P("Punctus: severity (suggestion)")],
  },
  "T3K.ALL_MOVE": {
    title: "All three voices moving together",
    message: (v) =>
      `${at(v)}: all three voices move in quick notes together for ${v.detail}. Let one voice hold or move in longer values for a while, so the others are heard against it.`,
    why: "If all three voices move at once all the time, the effect is wooden: a voice held while the others move makes their independence heard.",
    sources: [S(`${K} p.152`), S(`${K} p.145`), I("Punctus: Q126")],
  },
  // two-voice rules worded for three voices
  "TND.BASIS": {
    title: "Basis note missing",
    message: (v) => {
      const [got, want] = v.detail.split(" for ");
      return `${at(v)}: this voice's first chord tone is ${got}, but the given setting has ${want}. Keep the given note in every voice (in the bass at the start of the beat), and add notes that decorate it.`;
    },
    why: "The exercise turns a given note-against-note setting into quicker notes: each beat keeps its notes and its chord, and the new notes decorate them.",
    sources: [S(`${K} pp.160–161`), S(`${WB} p.29`)],
  },
  "TN.HARM.PIN": {
    title: "The given chord is not sounded",
    message: (v) =>
      `${at(v)}: ${v.detail.replace(" does not fit", "")} is the given chord, and the notes here do not make it. Give the middle voice a chord tone of ${v.detail.split(" ")[0]} on the beat, or soon after.`,
    why: "The middle voice should define the intended harmony clearly: with the outer voices, its notes must spell the given chord.",
    sources: [S(`${K} p.161`)],
  },
  "TND.PULSE.GAP": {
    title: "The motion stops",
    message: (v) =>
      v.case === "long"
        ? `${at(v)}: no voice moves for ${v.detail.split(" ")[0]} pulses. Keep the pulse going in one voice or another.`
        : `${at(v)}: no voice moves on one pulse. A brief slackening now and then is fine; more often, it sounds static.`,
    why: "The voices together should keep a steady rhythmic flow, with the motion distributed among them.",
    sources: [S(`${K} p.161`), S(`${K} p.77`)],
  },
  "TND.UNDIVIDED": {
    title: "One voice does all the moving",
    message: () =>
      "Only one of the voices you write ever moves in quicker notes. Share the motion among the voices.",
    why: "Kennan asks for the motion distributed among the voices, not carried by one of them throughout.",
    sources: [S(`${K} p.160`), S(`${K} p.162`)],
  },
  "TND.ALTERNATION": {
    title: "Mechanical alternation",
    message: (v) =>
      `${at(v)}: from here (${v.detail.replace("-", "–")}) two voices take turns one beat each, like clockwork. Let the motion pass among the voices less regularly, and now and then in two at once.`,
    why: "The alternation between the voices must not occur with mathematical regularity, or the effect is stilted and monotonous.",
    sources: [S(`${K} p.77`), I("Punctus: rulebook-three-voice-kennan.md §6, any two voices")],
  },
};
