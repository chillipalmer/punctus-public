/**
 * Explanations of Kennan's rules for a single melodic line (docs/rulebook-tonal-melody.md).
 * Findings point at struck notes: `bars` holds the note's number. The line rules shared with the
 * two-voice checkers (TN.MEL.INTERVAL, TN.MINOR.SIX_SEVEN, TN2.MEL.*) have their own wording here,
 * about the melody rather than a counterpoint.
 */
import type { Explanation, Source, View } from "./explanations";

const K = "Kennan, Counterpoint (4th ed.)";
const G = "Gauldin, 18th-century counterpoint";
const S = (cite: string): Source => ({ cite, claim: "S" });
const Sex = (cite: string): Source => ({ cite, claim: "S-ex" });
const I = (cite: string): Source => ({ cite, claim: "I" });

const at = (v: View) => `Note ${v.bars[0]}`;
const into = (v: View) => `Notes ${v.bars[0] - 1}–${v.bars[0]}`;
const pitch = (s: string) => s.replace(/#/g, "♯").replace(/(?<=[A-G])b/g, "♭");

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
  2: "second",
  3: "third",
  4: "fourth",
  5: "fifth",
  6: "sixth",
  7: "seventh",
  8: "octave",
};
/** "A2 up" → "an augmented second up". */
function spoken(detail: string): string {
  const m = /^(AA|dd|[PMmAd])(\d+) (up|down)$/.exec(detail);
  if (!m) return detail;
  const size = Number(m[2]);
  const name = SIZE[size] ?? (size === 9 ? "ninth" : size === 10 ? "tenth" : `${size}th`);
  return `${QUALITY[m[1] as string] ?? m[1]} ${name} ${m[3]}`;
}

export const EXPLANATIONS_TML: Record<string, Explanation> = {
  "TN.KEY.CHROMATIC": {
    title: "Note outside the key",
    message: (v) =>
      `${at(v)}: ${pitch(v.detail)} is not in the key. A melody of this chapter keeps to the notes of the key; in minor the sixth and seventh may be raised.`,
    why: "The single line of Kennan's second chapter is diatonic; chromatic notes come with the harmony of his fifth chapter.",
    sources: [S(`${K} pp.12-14`)],
  },
  "TN.MEL.INTERVAL": {
    title: "Awkward leap",
    message: (v) =>
      v.case === "forbidden"
        ? `${into(v)}: the melody moves ${spoken(v.detail)}. Augmented intervals and leaps wider than an octave are not used.`
        : `${into(v)}: the melody moves ${spoken(v.detail)}, which is hard to sing. Use it rarely, and only where the line makes sense of it.`,
    why: "Augmented intervals are awkward and unvocal; sevenths, and diminished intervals upward, are possible but rare. An augmented second is used chiefly where the line outlines a diminished seventh chord.",
    sources: [S(`${K} pp.13-15`), Sex(`${K} p.13 Ex.18`), S(`${G} p.42`)],
  },
  "TN.MINOR.SIX_SEVEN": {
    title: "Sixth or seventh against its tendency",
    message: (v) =>
      `${at(v)}: the ${pitch(v.detail)} by step. In a minor melody the raised sixth and seventh go up to the tonic, and the lowered ones come down to the fifth.`,
    why: "Ascending lines use the ascending form of the melodic minor and descending lines the descending form. A raised sixth may fall straight after the raised seventh (7–6–5 over V), and a lowered seventh may rise after the lowered sixth (6–7–8 over iv).",
    sources: [S(`${K} p.13`), Sex(`${K} pp.12-14 Ex.17`)],
  },
  "TML.ACTIVE.LT": {
    title: "Leading tone not resolved",
    message: (v) =>
      v.detail.includes("…")
        ? `${at(v)}: the leading tone leaps on through the dominant (${pitch(v.detail)}), but the last of those notes does not resolve. The last active tone in such a series must follow its own tendency.`
        : `${at(v)}: the leading tone goes ${pitch(v.detail).replace(/^\S+ /, "")}. Let it rise to the tonic, or fall in a descending scale, or leap to another note of the dominant seventh that then resolves.`,
    why: "The seventh degree pulls up to the tonic. It may go the other way in a descending scale, and it may leap to another active tone, which then resolves by its own tendency.",
    sources: [S(`${K} pp.11-12`), Sex(`${K} pp.11-12 Ex.14a-b`)],
  },
  "TML.ACTIVE.TENDENCY": {
    title: "Active tone against its tendency",
    message: (v) =>
      `${at(v)}: the ${pitch(v.detail)}. The fourth degree tends down to the third, and the sixth down to the fifth. Rising is fine when a scale brings the line up to it.`,
    why: "Some scale degrees are active: 4 tends to 3, 6 to 5 and 7 to 8. Approached by a rising scale, 4 and 6 may continue upward convincingly.",
    sources: [S(`${K} pp.11-12`), Sex(`${K} pp.11-12 Ex.13-14`)],
  },
  "TN2.MEL.STEP_LEAP": {
    title: "Step then leap the same way",
    message: (v) =>
      v.case === "into-beat"
        ? `${at(v)}: ${pitch(v.detail)} steps quickly and then leaps the same way onto the beat. A leap followed by a step is better than a step followed by a leap.`
        : v.case === "over-bar"
          ? `${at(v)}: ${pitch(v.detail)} steps and then leaps the same way over the bar line. In slower values this is weak rather than poor; leaping first and stepping after is better.`
          : `${at(v)}: ${pitch(v.detail)} steps quickly and then leaps the same way. Try leaping first and stepping after.`,
    why: "A leap followed by stepwise motion is preferable to stepwise motion followed by a leap. The faster and wider it is, the worse, most of all from the last fraction of a beat to the next beat; in slower values it is better, and from a strong beat to a weak one it is usable.",
    sources: [S(`${K} p.15`), Sex(`${K} p.15 Ex.22-23`)],
  },
  "TN2.MEL.LEAPS": {
    title: "Leaps in one direction",
    message: (v) =>
      v.case === "large"
        ? `${at(v)}: two large leaps in the same direction. After a sixth or more, turn back.`
        : `${at(v)}: ${pitch(v.detail.replace(" outline no chord", ""))} leap twice the same way without outlining a chord. Consecutive leaps should spell a harmony, unless the last note then resolves by step.`,
    why: "Consecutive leaps in one direction should involve only notes of an acceptable harmony; if the last note is heard as non-harmonic and resolves, most such successions become usable. Two large leaps in one direction are avoided.",
    sources: [S(`${K} pp.14-15`), Sex(`${K} pp.14-15 Ex.20-21`)],
  },
  "TN2.MEL.LEAP_TURN": {
    title: "Large leap not followed by a turn",
    message: (v) =>
      `${at(v)}: after the large leap in ${pitch(v.detail)}, the melody goes on the same way. It is usually best to turn back.`,
    why: "A leap of a sixth or more leaves a gap that the line normally fills by turning back.",
    sources: [S(`${K} p.15`)],
  },
  "TML.RANGE": {
    title: "Range wider than a twelfth",
    message: (v) =>
      `The melody spans ${v.detail}, more than a twelfth. Melodies of the period mostly stay within a twelfth.`,
    why: "Melodies of the seventeenth and eighteenth centuries tend to stay within the range of a twelfth, fugue subjects mostly within an octave.",
    sources: [S(`${K} p.11`)],
  },
  "TML.CONTOUR": {
    title: "The melody's shape",
    message: (v) => `The contour: ${v.detail}.`,
    why: "A melody needs a sense of direction and, usually, a climax point. The common shapes are an arch with its high point early, in the middle or (most usually) late; a dip and return; a dip and a climb above the start; a line rising or falling throughout; and the pivotal line around one note. Vary them from melody to melody.",
    sources: [S(`${K} pp.5-7`), Sex(`${K} pp.5-7 Ex.1-5`), I("the classification")],
  },
  "TML.CLIMAX.REPEATED": {
    title: "High point reached more than once",
    message: (v) =>
      `${at(v)}: the melody comes back to its highest note, ${pitch(v.detail)}. If the line is to have a climax, reach it once.`,
    why: "In case a pitch climax is desired, it is best not to move to the same high point more than once.",
    sources: [S(`${K} p.7`)],
  },
  "TML.OPEN.TONIC": {
    title: "Key not clear at the start",
    message: (v) =>
      `${at(v)}: neither the first note nor ${pitch(v.detail)} belongs to the tonic chord. Establish the key at or near the beginning.`,
    why: "The tonality is invariably established at or near the beginning of a melody.",
    sources: [S(`${K} p.10`)],
  },
  "TML.OPEN.DEGREE": {
    title: "Subject does not begin on 1 or 5",
    message: (v) =>
      `The subject begins on ${pitch(v.detail)}. Subjects and motives nearly always begin on the tonic or the dominant, occasionally on the leading tone or the supertonic as an anacrusis.`,
    why: "Fugue subjects and invention motives nearly always begin on the tonic or the dominant note.",
    sources: [S(`${K} p.10`)],
  },
  "TML.END.TONIC": {
    title: "Does not end on the tonic chord",
    message: (v) =>
      `${at(v)}: the melody ends on ${pitch(v.detail)}, which is not in the tonic chord. End with tonic harmony.`,
    why: "A melody, a subject or a phrase normally ends with tonic harmony.",
    sources: [S(`${K} p.10`)],
  },
  "TML.END.STRONG": {
    title: "Final on a weak beat",
    message: (v) =>
      `${at(v)}: the final arrives ${v.detail === "o" ? "off the beat" : "on a weak beat"}. Tonic harmony at the end normally falls on a strong beat.`,
    why: "Tonic harmony at the end of a subject or phrase normally falls on a strong beat: the first or third of four, the first of two or three.",
    sources: [S(`${K} p.10`)],
  },
  "TML.RHYTHM.HALT": {
    title: "Motion stops on the weak beat",
    message: (v) =>
      `${at(v)}: the quicker notes come on the strong beat and the melody halts on the weak one. Motion on the weak beat, with the longer note on the strong beat, is usually better.`,
    why: "Abrupt halts in the rhythmic motion are avoided. Where there is a choice, motion on the weak beat is preferable, so that the length of the note and the strength of the beat support each other. The principle is not to be taken too literally.",
    sources: [S(`${K} pp.17-18`)],
  },
  "TML.RHYTHM.WEAK_LONG": {
    title: "Long note off the strong beat",
    message: (v) =>
      `${at(v)}: a note struck on a weak beat or off the beat is held through the next strong beat. Let longer notes fall on strong beats.`,
    why: "The length of a note and the strength of its beat should be mutually supportive.",
    sources: [S(`${K} p.18`)],
  },
  "TML.RHYTHM.VALUES": {
    title: "Too many different values",
    message: (v) =>
      v.case === "ratio"
        ? `The melody uses ${v.detail}: too widely divergent values for one line.`
        : `The melody uses ${v.detail}. Fewer rhythmic values make a more unified line.`,
    why: "There must not be too many different rhythmic patterns nor too widely divergent values in the melody itself.",
    sources: [S(`${K} p.17`), I("the thresholds")],
  },
  "TML.CORROBORATION": {
    title: "Nothing comes back",
    message: () =>
      "No figure or rhythm of the melody comes back. Repeat a figure, perhaps in sequence at another pitch, or keep a characteristic rhythm.",
    why: "There should be some corroboration of musical elements, melodic or rhythmic or both: repetition, sequence, or a characteristic rhythmic pattern.",
    sources: [S(`${K} p.16`), I("the test for a returning figure")],
  },
  "TML.NHT.UNRESOLVED": {
    title: "Note outside the implied harmony",
    message: (v) =>
      `${at(v)}: ${pitch(v.detail)} fits no chord the melody implies here, and is not a passing tone, neighbour, appoggiatura, escape tone, anticipation or suspension. Resolve it by step to a chord tone.`,
    why: "Even in a single melodic line, certain tones are heard as non-harmonic to implied harmonies and should be resolved.",
    sources: [
      S(`${K} p.14`),
      S(`${K} pp.39-43`),
      I("one chord a beat, read as charitably as possible"),
    ],
  },
};
