/**
 * Explanations of Kennan's divided-activity rules (docs/rulebook-tonal-divided.md). Findings
 * point at beats of the given 1:1 setting. A finding about the move into a beat spans that beat
 * and the one before.
 */
import type { Explanation, Source, View } from "./explanations";

const K = "Kennan, Counterpoint (4th ed.)";
const WB = "Kennan, Counterpoint Workbook";
const S = (cite: string): Source => ({ cite, claim: "S" });
const Sex = (cite: string): Source => ({ cite, claim: "S-ex" });
const I = (cite: string): Source => ({ cite, claim: "I" });

const at = (v: View) => `Beat ${v.bars[1]}`;
const across = (v: View) =>
  v.bars[0] === v.bars[1] ? `Beat ${v.bars[1]}` : `Beats ${v.bars[0]}–${v.bars[1]}`;

export const EXPLANATIONS_TND: Record<string, Explanation> = {
  "TND.BASIS": {
    title: "Basis note missing",
    message: (v) => {
      const [voice, rest] = v.detail.split(": ");
      const [got, want] = (rest ?? "").split(" for ");
      return voice === "lower"
        ? `${at(v)}: the bass's first chord tone is ${got}, not the given ${want}. Keep the bass of the given setting at the start of each beat, so the chord keeps its position.`
        : `${at(v)}: the upper voice does not sound the given ${want} in this beat (${got === "no chord tone" ? "it has no chord tone" : `it has ${got}`}). Decorate the given note; do not replace it.`;
    },
    why: "The exercise converts a given note-against-note setting to quicker rhythms: each beat keeps its notes and its chord, and the new notes decorate them.",
    sources: [S(`${WB} p.29`), S(`${K} p.77`)],
  },
  "TND.TIE.UNUSABLE": {
    title: "Held note with no function",
    message: (v) =>
      `${at(v)}: ${v.detail} is held into a beat whose chord does not contain it, and it does not then step to a chord tone. A note held over the beat must be a chord tone of the new beat or a suspension.`,
    why: "A note held across the beat means something on the new beat only as a retained chord tone, a suspension or the arrival of an anticipation.",
    sources: [Sex(`${K} p.73 Ex.25a`), S(`${K} p.67`)],
  },
  "TND.NHT.CLASH": {
    title: "Two dissonant decorations together",
    message: (v) =>
      `${at(v)}: both voices sound non-harmonic tones at once, ${v.detail.replace("-", " against ")}, and they clash. Let one voice sound a chord tone, or move the two in thirds or sixths.`,
    why: "A non-harmonic tone is heard against the chord; when both voices leave it at once in a dissonance, neither has a chord tone to lean on.",
    sources: [I(`${K} p.45`)],
  },
  "TND.PARALLEL": {
    title: "Parallel fifths or octaves",
    message: (v) =>
      `${across(v)}: ${v.detail} on two notes in a row, both voices moving. Quicker notes do not hide them.`,
    why: "Parallel perfect intervals between adjacent notes are as clear in quick values as in slow ones.",
    sources: [S(`${K} p.48`), S(`${K} p.73`)],
  },
  "TND.PULSE.GAP": {
    title: "The motion stops",
    message: (v) =>
      v.case === "long"
        ? `${at(v)}: neither voice moves for ${v.detail.split(" ")[0]} pulses. Keep the pulse going in one voice or the other.`
        : `${at(v)}: neither voice moves on one pulse. A brief slackening now and then is fine; more often, it sounds static.`,
    why: "The point of the exercise is a steady pulse made by the two voices together: a stop in both at once is static, though an occasional brief one is acceptable.",
    sources: [S(`${K} p.77`)],
  },
  "TND.RHYTHM.SNAP": {
    title: "Short-long rhythm",
    message: (v) =>
      `${at(v)}: a short note on the beat and then a longer one (${v.detail}). Kennan calls this rhythm uncharacteristic of the style; put the longer value first.`,
    why: "A dotted note followed by a short one is at home in this style; its opposite is not.",
    sources: [S(`${K} p.77`)],
  },
  "TND.TIE.LONGER": {
    title: "Tied into a longer value",
    message: (v) =>
      `${at(v)}: ${v.detail} is held across the beat for longer than it sounded before it. Tie a note into a value no longer than itself.`,
    why: "It is normally weak to tie a note to another note of longer value.",
    sources: [S(`${K} p.78`)],
  },
  "TND.ALTERNATION": {
    title: "Mechanical alternation",
    message: (v) =>
      `${at(v)}: from here (${v.detail}) the voices take turns one beat each, like clockwork. Let the motion pass between them less regularly, and now and then in both at once.`,
    why: "The alternation between the voices must not occur with mathematical regularity, or the effect is stilted and monotonous.",
    sources: [S(`${K} p.77`), I(`${K} p.77`)],
  },
  "TND.UNDIVIDED": {
    title: "One voice does all the moving",
    message: () =>
      "One voice keeps the given notes while the other carries all the motion. Share the motion between the voices.",
    why: "The exercise asks for the rhythmic activity distributed between the two voices.",
    sources: [S(`${WB} p.29`), S(`${K} p.77`)],
  },
  // the mixed-figure florid line (docs/rulebook-tonal-mixed.md §4)
  "TNF.RHYTHM.OFFBEAT": {
    title: "Sixteenth, eighth, sixteenth",
    message: (v) =>
      `${at(v)}: ${v.detail} is struck off the beat and held over its middle: a sixteenth, an eighth and a sixteenth. Kennan says this is generally avoided; try an eighth and two sixteenths, or two sixteenths and an eighth.`,
    why: "The figure is sometimes used in a sequence when another voice fills in the third sixteenth; against a cantus that moves only on the beat, nothing fills it in.",
    sources: [S(`${K} p.77`)],
  },
  "TNF.RHYTHM.SQUARE": {
    title: "Square-cut figure",
    message: (v) =>
      `${at(v)}: two sixteenths and an eighth straight after a longer note sound stiff and square-cut. Lead into the figure with quicker notes, or tie its eighth (${v.detail}) into the next beat.`,
    why: "Two sixteenths and an eighth tend to sound stiff after longer values; tied over into the next beat, the figure is usually effective.",
    sources: [S(`${K} p.77`), S(`${K} p.78`)],
  },
  "TNF.STALL": {
    title: "The line stops moving",
    message: (v) =>
      `${at(v)}: this is the second beat in a row with only one note. One slower beat is a welcome breath; two in a row stop the line.`,
    why: "An occasional brief slackening of the motion is quite acceptable; a florid line otherwise keeps moving.",
    sources: [S(`${K} p.77`), I(`${K} p.75`)],
  },
  "TNF.VARIETY": {
    title: "One figure throughout",
    message: (v) =>
      `The line keeps the same figure on every beat (${v.detail}). That is a good line, but this exercise asks for a florid one: change the number of notes from beat to beat, with a held note or a dotted figure here and there.`,
    why: "Florid counterpoint combines the earlier species, with variety of form and liveliness of movement (Fux, as Kennan quotes him).",
    sources: [S(`${K} p.75`), I(`${K} p.75`)],
  },
};
