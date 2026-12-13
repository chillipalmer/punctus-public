/**
 * Explanations of Kennan's florid rules (docs/rulebook-tonal-florid.md), and the 1:1 messages
 * that read differently when a beat holds several notes. Findings point at beats: the cantus has
 * one note per beat. A finding about motion into a beat spans that beat and the one before.
 */
import type { Explanation, Source, View } from "./explanations";

const K = "Kennan, Counterpoint (4th ed.)";
const G = "Gauldin, 18th-century counterpoint";
const S = (cite: string): Source => ({ cite, claim: "S" });
const Sex = (cite: string): Source => ({ cite, claim: "S-ex" });
const I = (cite: string): Source => ({ cite, claim: "I" });

/** The beat the finding belongs to (the later one of a motion). */
const at = (v: View) => `Beat ${v.bars[1]}`;
const across = (v: View) =>
  v.bars[0] === v.bars[1] ? `Beat ${v.bars[1]}` : `Beats ${v.bars[0]}–${v.bars[1]}`;
const first = (v: View) => v.detail.split(" ")[0] ?? "";
const nth = (s: string) => ["", "first", "second", "third", "fourth"][Number(s)] ?? `${s}th`;
const noteNo = (v: View) => nth(/note (\d)/.exec(v.detail)?.[1] ?? "1");
const kind = (v: View) => (v.detail.startsWith("fifths") ? "fifths" : "octaves");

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
  9: "ninth",
  10: "tenth",
  11: "eleventh",
  12: "twelfth",
  13: "thirteenth",
  14: "fourteenth",
  15: "two octaves",
};
/** "M7 up" → "a major seventh up". */
function spoken(detail: string): string {
  const m = /^(AA|dd|[PMmAd])(\d+)(?: (up|down))?/.exec(detail);
  if (!m) return detail;
  const [, q = "", n = "", d] = m;
  const name = `${QUALITY[q] ?? q} ${SIZE[Number(n)] ?? `${n}th`}`;
  return `${/^[aeiou]/.test(name) ? "an" : "a"} ${name}${d ? ` ${d}` : ""}`;
}

export const EXPLANATIONS_TN2: Record<string, Explanation> = {
  "TN2.NHT.UNRESOLVED": {
    title: "Unresolved non-harmonic tone",
    message: (v) =>
      `${at(v)}: ${first(v)} is not in the beat's chord, and it is not a passing tone, neighbour, changing tone, appoggiatura or escape tone. Leave a non-harmonic tone by step to a chord tone.`,
    why: "Every note that is not in the beat's chord is heard as a decoration of one that is, so it must resolve by step; only the escape tone leaves by leap.",
    sources: [S(`${K} pp.39-43`), Sex(`${K} p.61 Ex.3e`), Sex(`${K} p.64 Ex.8b`)],
  },
  "TN2.BEAT.ESSENTIAL": {
    title: "No chord on the beat",
    message: (v) =>
      `${at(v)}: no chord of the key holds the cantus note and a consonant note of the counterpoint. Each beat needs at least one chord tone against the cantus.`,
    why: "Each beat implies one chord. A beat whose notes are all dissonant against the cantus, or fit no chord with it, implies none.",
    sources: [S(`${K} p.44`), S(`${K} p.64`)],
  },
  "TN2.PARALLEL": {
    title: "Parallel fifths or octaves",
    message: (v) =>
      v.case === "second-of-four"
        ? `${across(v)}: ${kind(v)} from the second note of the group to the next beat. In 4:1 these are the least objectionable, but still best avoided.`
        : `${across(v)}: ${kind(v)} from the ${noteNo(v)} note of the beat to the first note of the next. Notes in between do not hide them.`,
    why: "Kennan treats any part of a beat against the first note of the next as parallel: open fifths and octaves, and those between strong beats, are bad.",
    sources: [Sex(`${K} p.48 Ex.17`), S(`${K} p.62`), S(`${K} p.65`), S(`${G} pp.46-47`)],
  },
  "TN2.PARALLEL.OFFBEAT": {
    title: "Fifths or octaves on weak notes",
    message: (v) =>
      v.case === "dissonant-beat"
        ? `${across(v)}: ${kind(v)} on the ${noteNo(v)} note of both beats, and a beat begins with a dissonance, which makes them stand out. Vary the weak notes.`
        : `${across(v)}: ${kind(v)} on the ${noteNo(v)} note of both beats. Kennan calls these possible; they are worth avoiding when you can.`,
    why: "Perfect intervals in the same place in two beats sound like parallels between the weak parts; with dissonance on the strong beats they become prominent.",
    sources: [Sex(`${K} p.48 Ex.17`), S(`${K} p.48 n.3`)],
  },
  "TN2.PERFECT.DIRECT": {
    title: "Direct fifth or octave",
    message: (v) =>
      `${across(v)}: both voices move the same way into a perfect ${v.detail.endsWith("fifth") ? "fifth" : "octave"} on the beat. Approach it by contrary or oblique motion (an octave is fine when the upper voice steps and the lower leaps).`,
    why: "Similar motion into a perfect interval stresses its hollowness, as in note against note.",
    sources: [S(`${K} p.21`), Sex(`${K} Ex.4d`)],
  },
  "TN2.MEL.STEP_LEAP": {
    title: "Step then leap the same way",
    message: (v) =>
      v.case === "into-beat"
        ? `${at(v)}: ${v.detail} steps and then leaps the same way onto the beat. A leap followed by a step is better than a step followed by a leap.`
        : `${at(v)}: ${v.detail} steps and then leaps the same way. Try leaping first and stepping after.`,
    why: "The faster the notes, the more a step followed by a leap in the same direction sounds awkward, most of all when the leap lands on the next beat.",
    sources: [S(`${K} p.15`), Sex(`${K} p.61 Ex.3a`), Sex(`${K} p.64 Ex.8a`)],
  },
  "TN2.MEL.LEAPS": {
    title: "Leaps in one direction",
    message: (v) =>
      v.detail.startsWith("two large")
        ? `${at(v)}: two large leaps in the same direction. After a sixth or more, turn back.`
        : `${at(v)}: ${v.detail.replace(" outline no chord", "")} leap twice the same way without outlining a chord.`,
    why: "Consecutive leaps one way should spell a chord of the style, and two large ones in a row are avoided.",
    sources: [S(`${K} p.15`)],
  },
  "TN2.MEL.LEAP_TURN": {
    title: "Large leap not followed by a turn",
    message: (v) =>
      `${at(v)}: after the large leap in ${v.detail}, the line goes on the same way. It is usually best to turn back.`,
    why: "A leap of a sixth or more leaves a gap that the line normally fills by turning back.",
    sources: [S(`${K} p.15`)],
  },
  "TN2.MEL.ANTICIPATED": {
    title: "Third note anticipates the beat",
    message: (v) =>
      `${across(v)}: the third note of the group is ${v.detail}, the note that begins the next beat. Choose another note so the beat arrives fresh.`,
    why: "Sounding the next beat's note just before it takes away its freshness and force.",
    sources: [Sex(`${K} p.64 Ex.8e`)],
  },
  "TN2.HARM.SPLIT": {
    title: "Two chords in one beat",
    message: (v) =>
      `${at(v)}: the beat reads as ${v.detail.split(":")[0]?.replace("+", " then ")}, two chords in one beat. That is fine now and then; most beats keep one chord.`,
    why: "In 4:1 the harmony normally changes once a beat. Occasionally it may change once within the beat, if necessary, but never more often.",
    sources: [S(`${K} p.64`)],
  },
  "TN2.LINE.ARPEGGIO": {
    title: "Too many chord tones",
    message: (v) =>
      `Beats ${Math.max(1, v.bars[1] - 2)}–${v.bars[1]}: three beats in a row of chord tones alone. Mix in passing and neighbour tones.`,
    why: "Too much outlining of chords, to the exclusion of stepwise motion, becomes tiresome.",
    sources: [S(`${K} p.46`), S(`${K} p.64`), I("Punctus: three beats")],
  },
  "TN.SPACING.WIDE": {
    title: "Voices too far apart",
    message: (v) =>
      `${at(v)}: the voices are ${spoken(v.detail)} apart on the beat. Keep them within two octaves; wider gaps only briefly.`,
    why: "In most cases the two voices stay within two octaves of each other.",
    sources: [S(`${K} p.38`)],
  },
  // 1:1 rules whose 1:1 message reads one note per beat
  "TN.MEL.REPEAT": {
    title: "Repeated note",
    message: (v) =>
      `${across(v)}: the counterpoint repeats ${v.detail}. Repeated notes are ruled out, even from the last note of one beat to the first of the next.`,
    why: "A repeated note changes the rhythm of the exercise and weakens the second note.",
    sources: [S(`${K} p.38`), S(`${K} p.61`), Sex(`${K} p.64 Ex.8c-d`)],
  },
  "TN.MEL.INTERVAL": {
    title: "Awkward leap",
    message: (v) =>
      v.case === "forbidden"
        ? `${across(v)}: the counterpoint moves ${spoken(v.detail)}. Augmented intervals and leaps wider than an octave are not used.`
        : `${across(v)}: the counterpoint moves ${spoken(v.detail)}, which is hard to sing. Use it rarely.`,
    why: "Augmented intervals are awkward and unvocal; sevenths, and diminished intervals upward, are possible but rare.",
    sources: [S(`${K} pp.14-15`), S(`${G} p.42`)],
  },
  "TN.MINOR.SIX_SEVEN": {
    title: "Sixth or seventh against its tendency",
    message: (v) =>
      `${at(v)}: the ${v.detail}. In minor the raised sixth and seventh tend upward, the lowered ones downward.`,
    why: "The melodic minor raises the sixth and seventh going up to the tonic and lowers them coming down.",
    sources: [S(`${K} p.14`)],
  },
};
