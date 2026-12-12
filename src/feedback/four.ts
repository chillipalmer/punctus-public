/**
 * Explanations of the four-voice rules (docs/rulebook-four-voice.md §4). Most follow the
 * three-voice texts (three.ts), with Fux's four-voice pages as their sources; the "why" texts
 * paraphrase Fux rather than quote him. A finding names the voices it is about; explain() puts
 * them after the bar.
 */
import type { Explanation, Source, View } from "./explanations";
import { EXPLANATIONS_3V } from "./three";

const FUX = "Fux, trans. Mann (1965)";
const S = (cite: string): Source => ({ cite, claim: "S" });
const Sex = (cite: string): Source => ({ cite, claim: "S-ex" });
const I = (cite: string): Source => ({ cite, claim: "I" });
const P = (cite: string): Source => ({ cite, claim: "P" });

const at = (v: View) => `Bar ${v.bars[0]}`;
const into = (v: View) =>
  v.bars[1] === v.bars[0] ? `Bar ${v.bars[0]}` : `Bars ${v.bars[0]}–${v.bars[1] ?? v.bars[0] + 1}`;

const three = (id: string): Explanation => EXPLANATIONS_3V[id] as Explanation;
/** A three-voice explanation with Fux's four-voice pages as its sources. */
const as4 = (id: string, sources: Source[], why?: string): Explanation => ({
  ...three(id),
  message: (v) =>
    three(id)
      .message(v)
      .replaceAll("three voices", "four voices")
      .replaceAll("the middle voice included", "the inner voices included"),
  ...(why ? { why } : {}),
  sources,
});

const SAID: Record<string, string> = {
  P1: "unison",
  P5: "fifth",
  P8: "octave",
  P12: "twelfth",
  P15: "double octave",
};

export const EXPLANATIONS_4V: Record<string, Explanation> = {
  "T4.VERT.DISSONANT": {
    title: "Dissonance",
    message: (v) =>
      `${at(v)}: a ${v.vertical(v.bars[0])}. Against the lowest voice use only thirds, fifths, sixths and octaves; between two voices above it a fourth is consonant too, but not a second or seventh.`,
    why: "The fourth voice can only double a consonance of the three-voice chord. Consonance is reckoned from the bass, so a fourth between upper voices is allowed, a second or seventh never.",
    sources: [S(`${FUX} p.109`), S(`${FUX} p.112`)],
  },
  "T4.PERFECT.PARALLEL": as4(
    "T3.PERFECT.PARALLEL",
    [S(`${FUX} pp.109-110`)],
    "Consecutive fifths and octaves are forbidden between any two of the four voices, inner voices included.",
  ),
  "T4.PERFECT.DIRECT": {
    title: "Hidden fifth or octave",
    message: (v) => {
      const where = v.detail.split(" ")[0];
      const pair =
        where === "outer"
          ? "the outer voices"
          : where === "upper"
            ? "the two upper voices"
            : "two voices";
      const to = SAID[v.detail.split("->")[1] ?? ""] ?? "perfect interval";
      return `${into(v)}: ${pair} move the same way into ${/^[aeiou]/.test(to) ? "an" : "a"} ${to}.`;
    },
    why: "In four voices Fux accepts a hidden fifth or octave when the cantus and the whole notes leave no other way, more readily in the inner voices than in the outer ones.",
    sources: [
      S(`${FUX} p.110`),
      S(`${FUX} pp.121-125`),
      Sex(`${FUX} Figs.177, 181, 182, 186`),
      I("Punctus: which pairs count (Q155)"),
    ],
  },
  "T4.PERFECT.CONTRARY": as4("T3.PERFECT.CONTRARY", [I("as in two and three voices (Q2)")]),
  "T4.CROSS_RELATION": {
    title: "Cross relation",
    message: (v) =>
      `${into(v)}: ${v.detail.replace("/", " and ")} sound in different voices, one after the other. Keep the chromatic change in one voice.`,
    why: "A note and its chromatic alteration in two different voices make a false relation. Fux lets it pass once, into the raised leading tone of his last cadence (Fig.203).",
    sources: [S(`${FUX} p.39`), Sex(`${FUX} Fig.203`), I("Punctus: Q160")],
  },
  "T4.OVERLAP": as4("T3.OVERLAP", [I("S&S p.19 (two voices)")]),
  "T4.CROSSING": {
    title: "Voices cross",
    message: (v) => `${at(v)}: neighbouring voices cross.`,
    why: "Fux lets voices cross in four parts, as in three; intervals are then reckoned from the sounding bass.",
    sources: [Sex(`${FUX} Figs.164-171`)],
  },
  "T4.VERT.UPPER_TRITONE": {
    title: "Tritone between upper voices",
    message: (v) => `${at(v)}: two voices above the bass form a ${v.vertical(v.bars[0])}.`,
    why: "Above a consonant bass a tritone between two upper voices sounds harsh, though reckoned from the bass it is not a dissonance; Fux's four-voice figures have it now and then.",
    sources: [S(`${FUX} p.112`), I("Punctus: as in three voices (Q103)")],
  },
  "T4.VERT.UNISON": {
    title: "Unison inside the exercise",
    message: (v) =>
      `${at(v)}: two voices meet on a unison. Fux prefers a doubled third to a unison on the downbeat.`,
    why: "A unison on the downbeat takes a voice out of the harmony; Fux would rather double the third (Fig.178).",
    sources: [S(`${FUX} p.121`), Sex(`${FUX} Fig.178`)],
  },
  "T4.TRIAD.SHARE": {
    title: "Too few full triads",
    message: (v) =>
      `Only ${v.detail.replace(/^(\d+)\/(\d+) bars with the full triad$/, "$1 of the $2")} bars inside the exercise sound the full triad, fewer than your rules ask for. Give each bar a third and a fifth (or sixth) above the bass, and let the fourth voice double one of them.`,
    why: "Fux: a four-part chord is, as a rule, a third, a fifth and an octave; where the octave would make faults, double the third, or more rarely the sixth. His own settings have the full triad in at least seven bars in nine.",
    sources: [S(`${FUX} p.109`), S(`${FUX} p.132`), P("Fux's lowest shares (Q162)")],
  },
  "T4.CHORD.LOW_THIRD": {
    title: "Third low and close to the bass",
    message: (v) =>
      `${at(v)}: a plain third above a low bass. Put the fifth low and the third higher up, as a tenth.`,
    why: "Fux's natural order of the consonances puts the fifth low and the third high; a third low and close to the bass sounds dull and indistinct.",
    sources: [S(`${FUX} pp.111-112`), Sex(`${FUX} Fig.163`), I("Punctus: Q161")],
  },
  "T4.OPEN.BASS": as4("T3.OPEN.BASS", [Sex(`${FUX} Figs.160-203`)]),
  "T4.OPEN.INTERVAL": as4("T3.OPEN.INTERVAL", [Sex(`${FUX} Figs.160-203`)]),
  "T4.CLOSE.BASS": as4("T3.CLOSE.BASS", [Sex(`${FUX} Figs.160-203`)]),
  "T4.CLOSE.MINOR_THIRD": as4("T3.CLOSE.MINOR_THIRD", [S(`${FUX} p.80`)]),
  "T4.CLOSE.MAJOR_THIRD": {
    title: "Major third in the final chord",
    message: (v) =>
      `${at(v)}: the last chord has a major third. In four voices Fux often closes this way.`,
    why: "With four voices the final chord easily holds the octave, the fifth and the major third; most of Fux's four-voice settings end with it.",
    sources: [Sex(`${FUX} Figs.165-172`)],
  },
  "T4.CLOSE.INTERVAL": as4("T3.CLOSE.INTERVAL", [Sex(`${FUX} Figs.160-203`)]),
  "T4.CAD.CLAUSULA": as4("T3.CAD.CLAUSULA", [Sex(`${FUX} Figs.160-203`)]),
  "T4.CAD.LEADING_TONE": three("T3.CAD.LEADING_TONE"),
  "T4.WHOLE.DIVIDED": {
    title: "Whole note divided",
    message: (v) =>
      `${at(v)}: this voice has two half notes instead of a whole note. Fux does it in the ligature and florid species where a whole note would not fit; keep whole notes where you can.`,
    why: "With a moving voice and three whole notes, a ligature sometimes cannot sound well for the whole bar; then Fux divides the whole note, 'wherever this is possible' keeping it whole.",
    sources: [S(`${FUX} pp.129-130`), S(`${FUX} p.136`), Sex(`${FUX} Figs.191, 193, 195`)],
  },
  "T4S.PENULT.WHOLE": {
    title: "Whole note before the last bar",
    message: (v) =>
      `${at(v)}: the moving voice has a whole note in the bar before the last. Fux does this where the species cannot be kept up at the cadence.`,
    why: "Joseph finds the next-to-last bar sometimes impossible to write in the species with three whole notes against it; Fux's own settings then use a whole note.",
    sources: [S(`${FUX} p.118`), Sex(`${FUX} Figs.173, 174, 181`)],
  },
  "T4S.QUARTER.RUN": {
    title: "Two dissonant quarters in a row",
    message: (v) =>
      `${at(v)}: the quarters run by step through two dissonances in a row against a whole note. Fux writes it once; prefer a consonance between them.`,
    why: "In two voices the third quarter may be dissonant only between consonant neighbours. In a stepwise run of four quarters Fux lets the second and third both pass (Fig.186 bar 1).",
    sources: [Sex(`${FUX} Fig.186`), I("Punctus: Q159")],
  },
  "T4C.VERT.STRUCK": {
    title: "Moving voices clash",
    message: (v) =>
      `${at(v)}: two moving voices strike a ${v.detail || "dissonance"} together. Where they sound at the same moment they must agree, reckoned from the lowest voice, as the whole notes do.`,
    why: "In the species combined each voice keeps its own species against the cantus, and where two of them strike together they make a chord like any other. Fux's Fig.204 has no dissonance struck by two moving voices at once.",
    sources: [S(`${FUX} p.137`), Sex(`${FUX} Fig.204`)],
  },
  "T4C.VERT.HELD": {
    title: "Dissonance against a held note",
    message: (v) =>
      `${at(v)}: ${v.detail ? `${v.detail}, a dissonance` : "a note dissonant against another moving voice's held note"}. A note may clash with a held note only as a passing or neighbour note of its own species, or against a tie that resolves down by step.`,
    why: "The rule of each species holds against every voice, not only the cantus: a dissonance on a weak beat passes by step, and the tied note's dissonance resolves down. Anything else sounds as a plain clash.",
    sources: [S(`${FUX} p.137`), Sex(`${FUX} Fig.204`), I("Punctus: Q168, Q169")],
  },
  "T4C.SUSP.RESOLUTION": {
    title: "Ligature does not resolve",
    message: (v) =>
      `${at(v)}: ${v.detail || "a tied note is dissonant against a voice struck under it"}. A ligature that is dissonant on the downbeat, against any voice, must fall a step.`,
    why: "Fux asks for each species to be written as it was taught on its own, so the ligature's dissonance must resolve down by step against every voice it clashes with, not only the cantus.",
    sources: [S(`${FUX} p.137`), I("Punctus: the fourth species against every voice")],
  },
  "T4C.PERFECT.STRUCK": {
    title: "Fifths or octaves half a bar apart",
    message: (v) =>
      `${at(v)}: two moving voices make the same perfect interval (${v.detail}) on attacks half a bar apart, moving the same way. A skip of a third or more in the faster voice between them hides it; otherwise change one of the notes.`,
    why: "As in second species, perfect consonances on successive strong points sound as parallels unless a skip breaks them. Fux's combined setting avoids them between every pair of moving voices.",
    sources: [Sex(`${FUX} Fig.204`), I("Punctus: Q170")],
  },
  "T3S.LIGATURE.PLACE": three("T3S.LIGATURE.PLACE"),
  "T3S.LIGATURE.RESOLUTION": three("T3S.LIGATURE.RESOLUTION"),
  "T3S.SYNC.REST": three("T3S.SYNC.REST"),
  "T3S.SYNC.OPEN_BAR_REST": three("T3S.SYNC.OPEN_BAR_REST"),
  "T3S.CAD.DIM_FIFTH": three("T3S.CAD.DIM_FIFTH"),
};
