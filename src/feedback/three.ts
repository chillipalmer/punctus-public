/**
 * Explanations of the three-voice rules (docs/rulebook-three-voice.md §4). Citations and claim
 * types are copied from the rulebook; the "why" texts paraphrase Fux and Kennan rather than quote
 * them. A finding names the voices it is about; explain() puts them after the bar or beat.
 */
import type { Explanation, Source, View } from "./explanations";

const FUX = "Fux, trans. Mann (1965)";
const K = "Kennan, Counterpoint (4th ed.)";
const S = (cite: string): Source => ({ cite, claim: "S" });
const Sed = (cite: string): Source => ({ cite, claim: "S-ed" });
const Sex = (cite: string): Source => ({ cite, claim: "S-ex" });
const I = (cite: string): Source => ({ cite, claim: "I" });
const P = (cite: string): Source => ({ cite, claim: "P" });

const at = (v: View) => `Bar ${v.bars[0]}`;
const into = (v: View) =>
  v.bars[1] === v.bars[0] ? `Bar ${v.bars[0]}` : `Bars ${v.bars[0]}–${v.bars[1] ?? v.bars[0] + 1}`;

const SHORT: Record<string, string> = {
  P1: "unison",
  P5: "perfect fifth",
  P8: "octave",
  P12: "twelfth",
  P15: "double octave",
  P4: "perfect fourth",
  d5: "diminished fifth",
  A4: "augmented fourth",
};
/** "P8" → "octave"; other names are kept. */
const said = (name: string) => SHORT[name] ?? name;
const QUALITY: Record<string, string> = {
  m: "minor",
  M: "major",
  P: "perfect",
  A: "augmented",
  d: "diminished",
};
const ORDINAL = [
  "",
  "unison",
  "second",
  "third",
  "fourth",
  "fifth",
  "sixth",
  "seventh",
  "octave",
  "ninth",
  "tenth",
  "eleventh",
  "twelfth",
  "thirteenth",
  "fourteenth",
  "double octave",
];
/** "m9" → "minor ninth". */
const spelled = (name: string) => {
  const m = /^([mMPAd])(\d+)$/.exec(name);
  const ord = m ? ORDINAL[Number(m[2])] : undefined;
  return SHORT[name] ?? (m && ord ? `${QUALITY[m[1] as string] as string} ${ord}` : name);
};
/** "P5->P5" → "fifths". */
const kinds = (detail: string) => {
  const [a] = detail.replace(/^\S+ (?=\S+->)/, "").split("->");
  const s = said(a ?? "");
  return s.endsWith("unison") ? "unisons" : s.includes("octave") ? "octaves" : "fifths";
};

export const EXPLANATIONS_3V: Record<string, Explanation> = {
  "T3M.VERT.STRUCK": {
    title: "Quarters and half notes clash together",
    message: (v) =>
      `${at(v)}: the quarters and the half notes strike a ${spelled(v.detail)} together. Where the two moving voices strike at the same moment they must agree, as on a downbeat.`,
    why: "In Fux's exercise with quarters, half notes and whole notes (Fig.134), every note struck by both moving voices is consonant; only a quarter passing against a held half note may clash.",
    sources: [Sex(`${FUX} p.93 Fig.134`), I("rulebook-three-voice-mixed.md §4.2")],
  },
  "T3M.VERT.HELD": {
    title: "Quarter clashes with a held half note",
    message: (v) =>
      `${at(v)}: this quarter makes a ${spelled(v.detail)} against the half note still sounding, and it is not a passing note, a lower neighbour or the cambiata.`,
    why: "A held half note is treated like a cantus note: a quarter may clash with it only by step, passing on in the same direction, or in the third species' cambiata, as Fux's quarters do in Fig.134 bars 8-9.",
    sources: [Sex(`${FUX} p.93 Fig.134`), S(`${FUX} pp.50-53`)],
  },
  "T3M.PERFECT.STRUCK": {
    title: "Perfects on successive shared beats",
    message: (v) =>
      `${at(v)}: the quarters and the half notes make ${kinds(v.detail.replace(" -> ", "->"))} on two shared beats in a row, by similar motion, with only steps between.`,
    why: "As fifths or octaves on successive downbeats of the second species, the two beats where both voices strike are heard together; a skip of a third or more in the quarters between them saves them, as in Fux's Fig.120.",
    sources: [I("rulebook-three-voice-mixed.md §4.2"), Sex(`${FUX} p.86 Fig.120`)],
  },
  "T3S.LIGATURE.PLACE": {
    title: "Tie away from the cadence",
    message: (v) =>
      `${at(v)}: the half notes are tied into this bar. In the second species a tie belongs only to the bar before the last, at the cadence.`,
    why: "Fux allows a ligature in the half notes of three voices only near the end, to avoid a bad unison or an empty octave at the cadence.",
    sources: [S(`${FUX} pp.87-88`), Sex(`${FUX} Figs.121-123, 126-128`)],
  },
  "T3S.LIGATURE.RESOLUTION": {
    title: "Tied dissonance does not resolve down",
    message: (v) =>
      `${at(v)}: the tied note is dissonant on the downbeat and must then step down to a consonance.`,
    why: "A ligature that clashes on the downbeat is a suspension, and a suspension resolves down by step, as in the fourth species.",
    sources: [S(`${FUX} p.94`)],
  },
  "T3S.SYNC.REST": {
    title: "Rest in the chain of ties",
    message: (v) =>
      `${at(v)}: a rest breaks the chain of tied notes. Fux allows it where a tie is not possible; try to keep the syncopation going.`,
    why: "Fux keeps a ligature in every bar only where it is possible, and sometimes breaks the chain with a rest.",
    sources: [S(`${FUX} p.103`), Sex(`${FUX} Figs.151, 153`)],
  },
  "T3S.SYNC.OPEN_BAR_REST": {
    title: "A whole bar of rest at the start",
    message: () =>
      "Bar 1: the moving voice rests for a whole bar. Fux accepts it, but shows a better way: let another voice take the bass for that bar.",
    why: "When the syncopated voice is the bass, a whole bar of rest leaves the opening without its foundation.",
    sources: [S(`${FUX} p.100`), Sex(`${FUX} Figs.144-145`)],
  },
  "T3S.CAD.DIM_FIFTH": {
    title: "Leading tone in the bass under a diminished fifth",
    message: (v) =>
      `${at(v)}: the moving bass resolves onto the leading tone, a diminished fifth below the voice above. Fux writes this at the cadence; your rules mark it.`,
    why: "At the cadence Fux lets the syncopated bass resolve onto the raised leading tone, even though it stands a diminished fifth below another voice.",
    sources: [Sex(`${FUX} Figs.123, 144, 151, 156`)],
  },
  "T3S.WHOLE.PEDAL_PASSING": {
    title: "Passing dissonance over a held bass",
    message: (v) =>
      `${at(v)}: over the held bass the other whole note passes by step through a dissonance. Fux allows it over a pedal; your rules mark it.`,
    why: "Over a held bass Fux lets the other voices move as in the third species, passing through dissonances by step (Fig.142).",
    sources: [S(`${FUX} pp.98-99`), Sex(`${FUX} Fig.142`)],
  },
  "T3S.WHOLE.FOURTH": {
    title: "Whole notes a fourth apart",
    message: (v) =>
      `${at(v)}: the two whole-note voices are a fourth apart. That fourth is consonant only while the moving voice is below them both.`,
    why: "Mann notes that the whole-note part should, if possible, contain only notes consonant with the cantus, since the moving voice cannot always stay below.",
    sources: [Sed("Mann n.4 p.92")],
  },
  "T3.PERFECT.PARALLEL": {
    title: "Parallel fifths or octaves",
    message: (v) =>
      `${into(v)}: parallel ${kinds(v.detail)}. In three voices every pair of voices is checked, the middle voice included.`,
    why: "Consecutive perfect consonances are forbidden between any two voices, however many voices there are.",
    sources: [S(`${FUX} p.76`), S(`${K} p.158`)],
  },
  "T3.PERFECT.DIRECT": {
    title: "Hidden fifth or octave",
    message: (v) => {
      const where = v.detail.split(" ")[0];
      const pair =
        where === "outer"
          ? "the outer voices"
          : where === "upper"
            ? "the two upper voices"
            : "the bass and middle voice";
      const to = said(v.detail.split("->")[1] ?? "");
      return `${into(v)}: ${pair} move the same way into ${/^[aeiou]/.test(to) ? "an" : "a"} ${to}.`;
    },
    why: "Similar motion into a perfect interval is felt most between the outer voices. Fux tolerates it there when nothing else is possible and in the inner pair freely; between the upper voices he also faults the hidden diminished fifth. Kennan judges the outer voices as in two voices.",
    sources: [
      S(`${FUX} pp.76-77`),
      Sex(`${FUX} Figs.99-101`),
      Sed("Mann n.7 p.103"),
      S(`${K} p.21`),
      I("Punctus: which pairs count (Q105)"),
    ],
  },
  "T3.PERFECT.CONTRARY": {
    title: "Fifths or octaves by contrary motion",
    message: (v) => `${into(v)}: ${kinds(v.detail)} in a row, by contrary motion.`,
    why: "Contrary motion does not hide consecutive perfect consonances of the same kind.",
    sources: [S(`${K} p.158`), I("as in two voices (Q2)")],
  },
  "T3.CROSS_RELATION": {
    title: "Cross relation",
    message: (v) =>
      `${into(v)}: ${v.detail.replace("/", " and ")} sound in different voices, one after the other. Keep the chromatic change in one voice.`,
    why: "A note and its chromatic alteration in two different voices make a false relation, which Fux forbids.",
    sources: [S(`${FUX} p.39`)],
  },
  "T3.OVERLAP": {
    title: "Voices overlap",
    message: (v) =>
      `${into(v)}: a voice moves past the note its neighbour has just left, so the two lines are hard to follow.`,
    why: "When a voice leaps beyond where the next voice just was, the ear can lose which line is which.",
    sources: [I("S&S p.19 (two voices)")],
  },
  "T3.CROSSING": {
    title: "Voices cross",
    message: (v) => `${at(v)}: the voices cross.`,
    why: "Kennan keeps each voice on its own side, so the written lowest voice is the bass. Fux lets voices cross (Fig.113), so in his settings intervals are reckoned from the sounding bass.",
    sources: [
      S(`${K} p.38`),
      Sex(`${FUX} Fig.113`),
      I("Punctus: carried over to three voices (Q110)"),
    ],
  },
  "T3.SPACING.UPPER": {
    title: "Upper voices far apart",
    message: (v) =>
      `${at(v)}: the two upper voices are more than an octave apart ${v.detail.replace(/^(\d+) in a row$/, "on $1 beats in a row")}.`,
    why: "The upper voices normally stay within an octave of each other; the bass may lie further below.",
    sources: [S(`${K} p.159`), P("two beats in a row")],
  },
  "T3.VERT.DISSONANT": {
    title: "Dissonance",
    message: (v) =>
      `${at(v)}: a ${v.vertical(v.bars[0])}. Against the bass use only thirds, fifths, sixths and octaves; between the upper voices a fourth is consonant too, but not a second or seventh.`,
    why: "First species uses consonances only. The fourth is a dissonance against the bass but is allowed between the upper voices, where it is part of a 6/3 chord.",
    sources: [S(`${FUX} p.71`), S(`${FUX} p.76`)],
  },
  "T3.VERT.UPPER_TRITONE": {
    title: "Tritone between the upper voices",
    message: (v) => `${at(v)}: the upper voices form a ${v.vertical(v.bars[0])}.`,
    why: "A tritone between the upper voices over a consonant bass (as in a 6/3 chord on mi) sounds harsh; Fux's figures have it once.",
    sources: [I("Punctus: Q103"), Sex(`${FUX} Fig.110`)],
  },
  "T3.VERT.UNISON": {
    title: "Unison inside the exercise",
    message: (v) => `${at(v)}: two voices meet on a unison, and the texture thins to two parts.`,
    why: "A unison inside the exercise loses a voice for a moment; it belongs at the beginning or end.",
    sources: [S(`${FUX} p.79`), I("as in two voices (Q7)")],
  },
  "T3.TRIAD.SHARE": {
    title: "Too few full triads",
    message: (v) =>
      `Only ${v.detail.replace(/^(\d+)\/(\d+) bars with the full triad$/, "$1 of the $2")} bars inside the exercise sound the full triad, fewer than your rules ask for. Where you can, give each bar a third and a fifth (or sixth) above the bass.`,
    why: "Fux asks for the harmonic triad wherever possible: three voices should sound three different notes. His own settings have it in a half to four fifths of their bars.",
    sources: [S(`${FUX} p.71`), S(`${FUX} p.78`), P("half the interior bars (Q106)")],
  },
  "T3.OPEN.BASS": {
    title: "Bass does not open on the final",
    message: (v) => `Bar 1: the lowest voice opens on ${v.detail}. Begin on the final of the mode.`,
    why: "The opening establishes the mode; the lowest voice sounds the final, as in every one of Fux's settings.",
    sources: [Sex(`${FUX} Figs.101-119`)],
  },
  "T3.OPEN.INTERVAL": {
    title: "Opening interval",
    message: (v) =>
      `Bar 1: a ${v.vertical(1)} above the bass. Open with unisons, thirds, fifths or octaves above the final, not a sixth.`,
    why: "A sixth over the final does not establish the mode at the outset.",
    sources: [Sex(`${FUX} Figs.101-119`)],
  },
  "T3.CLOSE.BASS": {
    title: "Bass does not end on the final",
    message: (v) => `${at(v)}: the lowest voice ends on ${v.detail}. End on the final of the mode.`,
    why: "The last chord rests on the final.",
    sources: [S(`${FUX} p.77`), S(`${FUX} pp.80-82`)],
  },
  "T3.CLOSE.MINOR_THIRD": {
    title: "Minor third in the final chord",
    message: (v) =>
      `${at(v)}: the last chord has a minor third. Leave the third out, or make it major.`,
    why: "Fux: a minor third is not capable of giving a sense of conclusion.",
    sources: [S(`${FUX} p.80`)],
  },
  "T3.CLOSE.MAJOR_THIRD": {
    title: "Major third in the final chord",
    message: (v) =>
      `${at(v)}: the last chord has a major third. Fux allows it where a fifth would make consecutive fifths; otherwise prefer octaves and fifths.`,
    why: "The perfect consonances close most firmly; the major third is Fux's way out when the fifth would make parallels (Figs.106, 108).",
    sources: [S(`${FUX} pp.81-82`), I("Punctus: shown as a note (Q107)")],
  },
  "T3.CLOSE.INTERVAL": {
    title: "Final interval",
    message: (v) =>
      `${at(v)}: a ${v.vertical(v.bars[0])} above the bass in the last chord. End on unisons, octaves or fifths.`,
    why: "The final chord is made of perfect consonances (with Fux's major third the one exception).",
    sources: [S(`${FUX} p.77`), S(`${FUX} pp.80-82`)],
  },
  "T3.CAD.CLAUSULA": {
    title: "No cadence",
    message: (v) =>
      `Bars ${v.bars[0]}–${v.bars[0] + 1}: no two voices close by contrary steps onto the final (a sixth to an octave, or a third to a unison).`,
    why: "As in two voices, one pair closes 2–1 against 7–1; the third voice is free, usually the bass leaping 5–1.",
    sources: [Sex(`${FUX} Figs.101-119`)],
  },
  "T3.CAD.LEADING_TONE": {
    title: "Leading tone not raised",
    message: (v) =>
      `${at(v)}: ${v.detail.replace(" should be raised", "")} rises to the final and should be raised.`,
    why: "In the D, G and A modes the note before the final is raised by a half step at the cadence.",
    sources: [Sed("Mann n.2 p.28")],
  },
  "TN3.RANGE": {
    title: "Outside the voice's range",
    message: (v) =>
      `${at(v)}: ${v.detail.replace(/ outside (\S+)-(\S+)$/, " is outside this voice's range, $1 to $2")}.`,
    why: "Kennan's ranges for three voices: top C4–A5, middle F3–E5, bottom E2–C4.",
    sources: [Sex(`${K} Ex.22`)],
  },
  "TN3.MEL.REPEAT_MIDDLE": {
    title: "Repeated note in the middle voice",
    message: (v) =>
      `Beats ${v.bars[0]}–${v.bars[0] + 1}: the middle voice repeats its note. That is fine where a change is awkward; otherwise move.`,
    why: "Kennan relaxes the rule against repeated notes for the middle voice, which often has fewer good choices.",
    sources: [S(`${K} p.159`)],
  },
  "TN3.CHORD.NO_THIRD": {
    title: "Chord without its third",
    message: (v) =>
      `${at(v)}: ${v.detail || "the chord"} has no third. A tripled root is acceptable only on the first or last beat.`,
    why: "The third says whether the chord is major or minor; with three voices it should be present.",
    sources: [Sex(`${K} Ex.18a`), Sex(`${K} Ex.18h`)],
  },
  "TN3.CHORD.DOUBLED_FIFTH": {
    title: "Root left out",
    message: (v) =>
      `${at(v)}: ${v.detail || "the chord"} doubles its fifth and leaves out its root.`,
    why: "Without its root a triad is weak and may be heard as a different chord.",
    sources: [Sex(`${K} Ex.18c`), P("suggestion only with stepwise contrary outer voices")],
  },
  "TN3.CHORD.DOUBLED_THIRD": {
    title: "Doubled third",
    message: (v) =>
      `${at(v)}: ${v.detail || "the chord"} doubles its third. In a primary triad double the root instead, unless the outer voices move by contrary steps.`,
    why: "The root is the strongest note to double; a doubled third in I, IV or V gives that note too much weight.",
    sources: [Sex(`${K} Ex.18b`), S(`${K} p.24`)],
  },
  "TN3.SEVENTH.NO_THIRD": {
    title: "Seventh chord without its third",
    message: (v) => `${at(v)}: ${v.detail || "the seventh chord"} has no third.`,
    why: "In three voices a seventh chord usually leaves out its fifth; leaving out the third is rare.",
    sources: [Sex(`${K} Ex.19b`)],
  },
  "TN3.SEVENTH.BARE": {
    title: "Seventh chord too thin",
    message: (v) => `${at(v)}: ${v.detail || "the seventh chord"} has neither third nor fifth.`,
    why: "Root and seventh alone do not define the chord.",
    sources: [Sex(`${K} Ex.19c`)],
  },
  "TN3.SEVENTH.DOUBLED": {
    title: "Seventh doubled",
    message: (v) => `${at(v)}: ${v.detail || "the seventh chord"} doubles its seventh.`,
    why: "The seventh must fall by step; doubled, it either resolves in octaves or one of them fails to resolve.",
    sources: [Sex(`${K} Ex.19c`)],
  },
  "TN3.LT.INNER": {
    title: "Leading tone falls in the middle voice",
    message: (v) =>
      `${at(v)}: the leading tone in the middle voice falls ${v.detail.replace(/^\S+ to /, "to ")} instead of rising to the tonic. That is allowed so the last chord is complete, but rising is the norm.`,
    why: "In an inner voice the leading tone may fall to the fifth of the tonic so the final chord keeps its fifth; in the outer voices it must rise.",
    sources: [I("Punctus: Q108")],
  },
  // Kennan's two-voice texts that speak of two notes
  "TN.HARM.NO_CHORD": {
    title: "No chord of the key",
    message: (v) =>
      `${at(v)}: ${v.detail.split(" ").join(", ")} are consonant, but together they imply no chord of the key. In minor, the dominant needs the raised leading tone.`,
    why: "Every beat in 1:1 should imply a chord of the key. In minor, Kennan takes the harmony from the harmonic minor, so the dominant is major.",
    sources: [S(`${K} p.14`), S(`${K} p.22`), I("Punctus: Q79, decided by the project owner")],
  },
  "TN.HARM.PIN": {
    title: "Your chord does not fit",
    message: (v) =>
      `${at(v)}: ${v.detail}. Unpin it, or pin a chord that contains all three notes.`,
    why: "A pinned chord must contain every sounding note; otherwise Punctus reads the beat on its own.",
    sources: [I("Punctus: the student's reading (rulebook-tonal.md T.PIN)")],
  },
  "TN.VERT.DOUBLED_LT": {
    title: "Doubled leading tone",
    message: (v) => `${at(v)}: two voices sound the leading tone.`,
    why: "The leading tone must rise to the tonic. Doubled, either one voice fails to resolve or both rise in parallel octaves.",
    sources: [S(`${K} p.24`)],
  },
  "TN.VERT.DISSONANT": {
    title: "Dissonance no chord explains",
    message: (v) =>
      `${at(v)}: a ${v.vertical(v.bars[0])} that no chord of the key explains. In three voices a dissonance is allowed only as the seventh of a seventh chord or the tritone of a diminished triad or V7, and a fourth above the bass never.`,
    why: "Every note in 1:1 belongs to the implied chord; a dissonant pair needs a chord that contains it.",
    sources: [S(`${K} p.157`), S(`${K} p.31`), Sex(`${K} Ex.19d`)],
  },
};
