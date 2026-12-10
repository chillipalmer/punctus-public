/**
 * Feedback for fourth species (rulebook-fourth-species.md). The fourth-species rules have their
 * own explanations (name, why, sources, from the rulebook chapter). Every rule the syncopation
 * analysis reports has a message; the first-species rules it reuses keep their second-species
 * wording, which names each note by bar and half ("C5, bar 3, second half"). A tied-over note is
 * named where it sounds against the new cantus note ("C5, bar 4, first half").
 */
import { classify, interval } from "../music/intervals";
import type { Finding } from "../counterpoint/types";
import type { Score } from "../model/types";
import type { Explanation, Source } from "./explanations";
import {
  articled,
  at,
  first,
  fromTo,
  MESSAGES2,
  shown,
  span,
  vertical,
  viewOf2,
  type Note2,
  type View2,
} from "./second";

const S = (cite: string): Source => ({ cite, claim: "S" });
const Sed = (cite: string): Source => ({ cite, claim: "S-ed" });
const Sex = (cite: string): Source => ({ cite, claim: "S-ex" });
const I = (cite: string): Source => ({ cite, claim: "I" });
const P = (cite: string): Source => ({ cite, claim: "P" });
const FUX = "Fux, trans. Mann (1965)";

/** The note of a finding that is dissonant against the cantus, in its first bar if possible. */
const dissonant = (v: View2): Note2 | undefined => {
  const d = v.notes.filter((n) => n.cf && classify(interval(n.pitch, n.cf)) === "dissonant");
  return d.find((n) => n.bar === v.bars[0]) ?? d[0];
};
/** The tied first half of a suspension finding (prep, suspension, resolution). */
const suspended = (v: View2): Note2 | undefined =>
  v.notes.find((n) => n.bar === v.bars[0] && n.where.endsWith("first half")) ?? dissonant(v);
const last = (v: View2) => v.notes[v.notes.length - 1];

/** Explanations of the rules that only fourth species has (rulebook-fourth-species.md §3). */
export const EXPLANATIONS4: Record<string, Explanation> = {
  "CP4.RHYTHM.LAST_BAR": {
    title: "Last bar not a struck whole note",
    message: () => "",
    why: "The exercise ends on a whole note, struck against the final of the cantus: the second half of the second-last bar is never tied over.",
    sources: [S("S&S p.78")],
  },
  "CP4.RHYTHM.REST": {
    title: "Rest in the wrong place",
    message: () => "",
    why: "A half rest may open the first bar, so the counterpoint enters on the second half. No source allows a rest anywhere else.",
    sources: [Sex(`${FUX} Figs.74–78`), S("Jeppesen p.133"), S("S&S p.87"), S("Cherubini p.18")],
  },
  "CP4.RHYTHM.OPEN_REST": {
    title: "No opening half rest",
    message: () => "",
    why: "Fux's examples begin after a half rest, and S&S says they must: the rest stresses the second half note from the very start. Jeppesen and Cherubini present the rest as a permission.",
    sources: [Sex(`${FUX} Figs.74–78`), S("S&S p.87"), S("Jeppesen p.133"), S("Cherubini p.18")],
  },
  "CP4.RHYTHM.BAR": {
    title: "Not two half notes in the bar",
    message: () => "",
    why: "Fourth species sets two half notes against each cantus note, the second tied over into the next bar. Jeppesen alone allows a whole note in the second-last bar where the cantus demands it.",
    sources: [S(`${FUX} p.55`), S("S&S p.78"), S("Cherubini p.17"), S("Jeppesen p.134")],
  },
  "CP4.SYNC.BROKEN_RUN": {
    title: "Too many bars without a tie",
    message: () => "",
    why: "Tie the second half over wherever possible. When a tie is impossible the species may be broken for a bar or two, as in second species, but only after every way of keeping it has been tried.",
    sources: [S(`${FUX} p.60`), S("S&S p.86"), S("Cherubini p.18"), S("Jeppesen p.133")],
  },
  "CP4.SYNC.SHARE": {
    title: "Too few ties",
    message: () => "",
    why: "Fourth species is the species of the syncopation; most of its bars should be tied over. The share Punctus asks for is a teaching choice, not a rule from the sources.",
    sources: [S(`${FUX} p.60`), S("S&S p.86"), P("three quarters of the possible ties")],
  },
  "CP4.VERT.WEAK_DISSONANCE": {
    title: "Second half not consonant",
    message: () => "",
    why: "The second half of each bar must be consonant: it prepares the next suspension or resolves this one. Only after a consonant syncopation may it be a passing dissonance, and then it cannot be tied over.",
    sources: [
      S(`${FUX} p.55`),
      S("Jeppesen pp.131, 133"),
      S("S&S pp.80–81, 86"),
      S("Cherubini p.17"),
      S("Prout §255"),
    ],
  },
  "CP4.SUSP.UNPREPARED": {
    title: "Dissonance struck on the downbeat",
    message: () => "",
    why: "A dissonance on the downbeat is allowed only as a suspension: the note is held over from the previous bar, where it was consonant. Struck afresh, it is the dissonance second species forbids.",
    sources: [S(`${FUX} p.55`), S("Jeppesen p.131"), S("S&S pp.80–81"), S("Cherubini p.17")],
  },
  "CP4.SUSP.RESOLUTION": {
    title: "Suspension not resolved down by step",
    message: () => "",
    why: "A suspension resolves by stepping down to a consonance on the second half of the same bar. Fux advises resolving every dissonance downward. Prout lets the leading tone, suspended below the tonic, rise to it; the Prout profile accepts that.",
    sources: [
      S(`${FUX} pp.56, 59–60`),
      S("Jeppesen p.131"),
      S("S&S pp.80–81"),
      S("Cherubini p.17"),
    ],
  },
  "CP4.SUSP.KIND": {
    title: "A weaker suspension",
    message: () => "",
    why: "Every source accepts 7-6 and 4-3 above the cantus, and 2-3 and 9-10 below it. The others divide them: Fux lists 9-8, 2-1 and 4-5 but never uses 7-8; Jeppesen disregards all four; S&S keeps 9-8 for when the line needs it and calls 4-5 less than satisfactory. Your profile sets how strictly each is judged.",
    sources: [S(`${FUX} pp.56–59`), S("Jeppesen p.132"), S("S&S pp.81–82"), S("Cherubini p.18")],
  },
  "CP4.SUSP.ALTERED": {
    title: "Augmented or diminished suspension",
    message: () => "",
    why: "Jeppesen avoids augmented and diminished intervals in suspensions. S&S sees no reason to exclude the augmented 4-3 or the diminished 5-6 when the melody is convincing.",
    sources: [S("Jeppesen p.132 n.12"), S("S&S pp.81–82, Ex.4-8")],
  },
  "CP4.SUSP.CHAIN": {
    title: "Too many of one suspension in a row",
    message: () => "",
    why: "A long series of the same suspension is monotonous. S&S asks for variety, as first species limits parallel thirds and sixths.",
    sources: [S("S&S p.84")],
  },
  "CP4.VERT.UNISON_STRUCK": {
    title: "Unison struck on a downbeat",
    message: () => "",
    why: "Unisons are free in fourth species when tied or on the second half, because the voices never move together. Where the syncopation is broken and a unison is struck on the downbeat, the second-species rule against it returns.",
    sources: [S("Jeppesen p.133"), S("S&S p.85")],
  },
  "CP4.PERFECT.SUSPENDED": {
    title: "Parallels behind a suspension",
    message: () => "",
    why: "In 9-8, 2-1, 4-5 or 7-8 after the same perfect interval, the dissonance does not separate the two perfect intervals: take the tie away and they follow each other directly.",
    sources: [S(`${FUX} p.57, Fig.65`), S("S&S p.84"), S("Cherubini p.18")],
  },
  "CP4.PERFECT.WEAK_RUN": {
    title: "Same perfect interval on many second halves",
    message: () => "",
    why: "Perfect intervals on consecutive second halves, with a consonance between, may occur, but not too many: two in a row when one is reached by a leap, three in a stepwise 5-6 series. Cherubini's test of leaving out the syncopation is stricter still.",
    sources: [S("S&S p.84"), S("Cherubini p.18"), Sed(`${FUX} Mann n.1 p.57, n.4 p.62`)],
  },
  "CP4.OPEN.INTERVAL": {
    title: "First note not a perfect consonance",
    message: () => "",
    why: "The counterpoint enters on a perfect consonance: an octave or fifth above the cantus, a unison or octave below it.",
    sources: [S("S&S p.87"), S("Jeppesen p.133")],
  },
  "CP4.CAD.SUSPENSION": {
    title: "No cadential suspension",
    message: () => "",
    why: "The second-last bar holds the cadential suspension: a 7-6 with the cantus below, a 2-3 with the cantus above. S&S also accepts the 9-10 below.",
    sources: [S(`${FUX} p.60`), S("Jeppesen p.133"), S("Cherubini p.18"), S("S&S p.87")],
  },
  "CP4.MEL.REPEAT": {
    title: "Note struck again instead of tied",
    message: () => "",
    why: "In fourth species a suspension comes only from a tie. Striking the same note again makes a suspension by repetition, which belongs to other styles.",
    sources: [S("S&S p.78, Ex.4-2d"), Sex(`${FUX} Figs.74–78`)],
  },
  "CP4.SYNC.CONSONANT_SHARE": {
    title: "More consonant than dissonant syncopations",
    message: () => "",
    why: "The point of the species is the suspension. Use as many dissonant suspensions as the cantus allows; consonant ties should not predominate.",
    sources: [
      S("S&S p.83"),
      S("Jeppesen p.132"),
      S(`${FUX} p.60`),
      I("counted over the whole exercise"),
    ],
  },
};

/** Messages for every rule the syncopation analysis can report. */
export const MESSAGES4: Record<string, (v: View2) => string> = {
  ...Object.fromEntries(Object.entries(MESSAGES2).filter(([id]) => !id.startsWith("CP2."))),

  "CP4.RHYTHM.LAST_BAR": (v) =>
    v.detail.includes("tied over")
      ? `Bar ${v.bars[0]}: the final is tied over. Strike it afresh: the last bar is a new whole note.`
      : `Bar ${v.bars[0]}: the last bar holds one whole note.`,
  "CP4.RHYTHM.REST": (v) =>
    `Bar ${v.bars[0]}: a rest is allowed only in the first half of the first bar.`,
  "CP4.RHYTHM.OPEN_REST": () =>
    "Bar 1: begin with a half rest, so the counterpoint enters on the second half.",
  "CP4.RHYTHM.BAR": (v) =>
    v.detail === "nothing to tie from"
      ? `Bar ${v.bars[0]}: the first note cannot be tied from anything.`
      : `Bar ${v.bars[0]}: write two half notes here.`,
  "CP4.SYNC.BROKEN_RUN": (v) =>
    `${span(v)}: ${v.detail}. Tie the second half over wherever you can; break the syncopation for a bar or two at most.`,
  "CP4.SYNC.SHARE": (v) =>
    `The counterpoint has ${v.detail.replace(" in ", " where ")} were possible. Tie more of the second halves over.`,
  "CP4.VERT.WEAK_DISSONANCE": (v) => {
    const d = dissonant(v);
    const lead = `${at(d)}: ${articled(vertical(d))} on the second half`;
    if (v.detail.includes("tied over"))
      return `${lead} is tied over. A suspension must be prepared by a consonance.`;
    if (v.detail.endsWith("approached by skip"))
      return `${lead}, reached by a skip. A dissonance on the second half must pass by step.`;
    if (v.detail.endsWith("left by skip"))
      return `${lead}, left by a skip. A dissonance on the second half must pass by step.`;
    return `${lead} steps away and comes back (a neighbour note). Here only a passing dissonance is allowed.`;
  },
  "CP4.SUSP.UNPREPARED": (v) =>
    `${at(first(v))}: ${articled(vertical(first(v)))} struck on the downbeat. Tie it over from a consonance in the bar before, so it becomes a suspension.`,
  "CP4.SUSP.RESOLUTION": (v) => {
    const s = suspended(v);
    const r = last(v);
    const lead = `${at(s)}: the suspended ${vertical(s)}`;
    if (v.detail.includes("resolves to a dissonance"))
      return `${lead} steps down to ${r ? shown(r.pitch) : "a note"}, which is itself a dissonance (${vertical(r)}). Resolve to a consonance, or break the syncopation here.`;
    return `${lead} resolves ${v.detail.replace(/^.* resolves /, "").replace(/; it must step down$/, "")}. A suspension resolves by stepping down to a consonance.`;
  },
  "CP4.SUSP.KIND": (v) => {
    const s = suspended(v);
    const form = v.detail.replace(/^an? /, "").replace(/ suspension$/, "");
    return `${at(s)}: ${articled(form)} suspension. ${
      v.severity === "error"
        ? "Your settings do not accept this form."
        : "It is one of the weaker forms; a 7-6 or 4-3 above, or a 2-3 or 9-10 below, is better."
    }`;
  },
  "CP4.SUSP.ALTERED": (v) =>
    `${at(suspended(v))}: the suspension is ${articled(v.detail)}. Your settings avoid augmented and diminished suspensions.`,
  "CP4.SUSP.CHAIN": (v) => `${span(v)}: ${v.detail}. Vary the suspensions.`,
  "CP4.VERT.UNISON_STRUCK": (v) =>
    `${at(first(v))}: a unison struck on the downbeat. A unison is fine tied over or on the second half, but not struck on a downbeat inside the exercise.`,
  "CP4.PERFECT.SUSPENDED": (v) =>
    `${span(v)}: ${v.detail}. Take the tie away and the two perfect intervals follow directly.`,
  "CP4.PERFECT.WEAK_RUN": (v) =>
    `${span(v)}: ${v.detail}. Vary the intervals on the second halves.`,
  "CP4.OPEN.INTERVAL": (v) =>
    v.position === "above"
      ? `${at(first(v))}: the first note makes ${articled(vertical(first(v)))}. Above the cantus, begin on a fifth or octave.`
      : `${at(first(v))}: the first note makes ${articled(vertical(first(v)))}. Below the cantus, begin on a unison or octave.`,
  "CP4.CAD.SUSPENSION": (v) => {
    const [found = "", wanted = ""] = v.detail.split("; expected ");
    const head = found.charAt(0).toUpperCase() + found.slice(1);
    return `Bar ${v.bars[0]}: ${head} in the second-last bar. The cadence wants a ${wanted.replace(" or ", " or a ")} suspension into the final.`;
  },
  "CP4.MEL.REPEAT": (v) =>
    v.detail.includes("within the bar")
      ? `${fromTo(v)}: the same note twice in one bar. Move on to a new note on the second half.`
      : `${fromTo(v)}: the same note struck again across the bar line. Tie it over instead.`,
  "CP4.SYNC.CONSONANT_SHARE": (v) =>
    `The counterpoint has ${v.detail}. Look for places where a tie could make a dissonant suspension.`,
};

/** The view a fourth-species message reads: the second-species view names halves the same way. */
export function viewOf4(score: Score, f: Finding): View2 {
  return viewOf2(score, f);
}

/** What each deferred rule waits for, in the words the feedback panel uses. */
export const NEEDS4: Readonly<Record<string, string>> = {
  "CP4.OPEN.INTERVAL": "the first note",
  "CP1.CLOSE.INTERVAL": "the last bar",
  "CP1.CAD.PENULT_INTERVAL": "the last two bars",
  "CP1.CAD.APPROACH": "the last two bars",
  "CP1.CAD.LEADING_TONE": "the last two bars",
  "CP4.CAD.SUSPENSION": "the last two bars",
  "CP4.SUSP.RESOLUTION": "the resolution",
  "CP4.VERT.WEAK_DISSONANCE": "the next note",
  "CP4.SUSP.UNPREPARED": "the note before it",
};
