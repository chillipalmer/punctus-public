/**
 * Feedback for fifth species (rulebook-fifth-species.md). The fifth-species rules have their own
 * explanations (name, why, sources, from the rulebook chapter); the rules fifth species borrows
 * from third and fourth species keep their explanations there. Every rule the florid analysis
 * reports has a message, and each note is named by bar and place: "C5, bar 3, second quarter".
 */
import { classify, interval } from "../music/intervals";
import type { Finding } from "../counterpoint/types";
import type { MusicEvent, Score, Voice } from "../model/types";
import type { Explanation, Source } from "./explanations";
import {
  articled,
  at,
  first,
  fromTo,
  move,
  span,
  vertical,
  type Note2,
  type View2,
} from "./second";
import { MESSAGES3 } from "./third";
import { MESSAGES4 } from "./fourth";

const S = (cite: string): Source => ({ cite, claim: "S" });
const Sex = (cite: string): Source => ({ cite, claim: "S-ex" });
const I = (cite: string): Source => ({ cite, claim: "I" });
const P = (cite: string): Source => ({ cite, claim: "P" });
const FUX = "Fux, trans. Mann (1965)";

const dissonant = (v: View2): Note2 | undefined => {
  const d = v.notes.filter((n) => n.cf && classify(interval(n.pitch, n.cf)) === "dissonant");
  return d.find((n) => n.bar === v.bars[0]) ?? d[0];
};
const last = (v: View2) => v.notes[v.notes.length - 1];

/** Explanations of the rules that only fifth species has (rulebook-fifth-species.md §3). */
export const EXPLANATIONS5: Record<string, Explanation> = {
  "CP5.RHYTHM.VALUE": {
    title: "Note value not used",
    message: () => "",
    why: "Fifth species mixes the values of the earlier species, plus the eighth and the dotted half: whole (last bar only), dotted half, half, quarter and eighth.",
    sources: [S(`${FUX} p.64`), S("S&S p.101"), S("Jeppesen p.136"), S("Cherubini p.19")],
  },
  "CP5.RHYTHM.BAR": {
    title: "Bar does not add up",
    message: () => "",
    why: "Each bar of the counterpoint fills exactly one whole note, against one whole note of the cantus.",
    sources: [S("S&S p.101")],
  },
  "CP5.RHYTHM.PLACE": {
    title: "Note value in the wrong place",
    message: () => "",
    why: "Each value has its place in the bar. A dotted half begins a bar; a half begins on the first or third quarter (a half on the second quarter must not occur); a quarter on any quarter; eighths come in a pair on the second or fourth quarter.",
    sources: [S("S&S pp.102–103"), S("Jeppesen p.141"), S("Cherubini p.19")],
  },
  "CP5.RHYTHM.LAST_BAR": {
    title: "Last bar not a struck whole note",
    message: () => "",
    why: "The exercise ends on a whole note struck against the final of the cantus.",
    sources: [Sex(`${FUX} Figs.82–89`), S("S&S p.107")],
  },
  "CP5.RHYTHM.REST": {
    title: "Rest in the wrong place",
    message: () => "",
    why: "A half or quarter rest may open the first bar. No source allows a rest anywhere else in the exercise.",
    sources: [S("S&S p.107"), S("Cherubini p.19")],
  },
  "CP5.RHYTHM.OPEN_REST": {
    title: "No opening rest",
    message: () => "",
    why: "Fux's examples begin after a rest, and S&S finds it preferable: a half rest, or a quarter rest before three quarters. Jeppesen gives no such rule (your profile decides).",
    sources: [Sex(`${FUX} Figs.82–89`), S("S&S p.107"), S("Cherubini p.19")],
  },
  "CP5.RHYTHM.WHOLE": {
    title: "Whole note before the last bar",
    message: () => "",
    why: "Only the whole note of first species is left out of fifth species: inside the exercise it would arrest the motion. Jeppesen has no such rule (your profile decides).",
    sources: [S("S&S p.101"), Sex("Jeppesen p.137")],
  },
  "CP5.RHYTHM.SHORT_LONG": {
    title: "Two quarters, then a half",
    message: () => "",
    why: "A half on the third quarter after two quarters blocks the flow: the line speeds up and then stops short. S&S says the rhythm must not be used unless the half is tied over; Jeppesen and Fux give it as advice. The second-last bar is exempt, because the leading tone pulls on into the final.",
    sources: [S("S&S p.103"), S("S&S p.110"), S("Jeppesen p.140"), S(`${FUX} p.67`)],
  },
  "CP5.RHYTHM.UNIFORM": {
    title: "One note value for too long",
    message: () => "",
    why: "Fifth species lives on a mixture of values. S&S sets the limit at about two bars of one value, and eighths do not count as a change; Jeppesen also limits runs of quarters. Punctus warns after two and a half bars (your profile can change it).",
    sources: [S("S&S pp.102–104"), S("Jeppesen p.136"), S("Jeppesen p.140"), P("20 eighths")],
  },
  "CP5.RHYTHM.REPEAT": {
    title: "Same rhythm two bars running",
    message: () => "",
    why: "Rhythmic patterns must not become motives: the same mixed rhythm in two bars in a row is to be avoided.",
    sources: [S("S&S p.103")],
  },
  "CP5.TIE.VALUE": {
    title: "Tie not allowed here",
    message: () => "",
    why: "Only a half on the third quarter is tied, over the bar line, into a half or a quarter. A shorter note is never tied to a longer one.",
    sources: [S("S&S p.103"), S("Jeppesen p.141")],
  },
  "CP5.EIGHTH.COUNT": {
    title: "Too many eighths in a bar",
    message: () => "",
    why: "Eighths are an ornament: one pair in a bar. Cherubini allows two pairs when they fall on the two weak halves (your profile decides).",
    sources: [S("S&S p.103"), S("Cherubini p.19")],
  },
  "CP5.EIGHTH.MOTION": {
    title: "Eighths not moving by step",
    message: () => "",
    why: "Eighths move by step. A leap from an eighth should never occur; a small leap into the first eighth is possible very occasionally. Jeppesen adds that the second eighth lies above the first only when the line goes on upward.",
    sources: [S("S&S p.103"), S("Jeppesen pp.93–94"), S("Cherubini p.19")],
  },
  "CP5.VERT.DOWNBEAT_DISSONANCE": {
    title: "Dissonance struck on the downbeat",
    message: () => "",
    why: "As in every species, a downbeat is consonant unless it is a suspension: a note tied over from a consonance in the bar before.",
    sources: [S("S&S p.105"), S("Jeppesen p.142")],
  },
  "CP5.SUSP.RESOLUTION": {
    title: "Suspension not resolved",
    message: () => "",
    why: "As in fourth species, a suspension resolves by stepping down to a consonance on the third quarter. A decoration may come between the suspension and its resolution, but the resolution must still arrive.",
    sources: [S("S&S p.104"), S("Jeppesen p.148")],
  },
  "CP5.SUSP.DECORATION": {
    title: "Decoration of a resolution",
    message: () => "",
    why: "The suspension may be shortened to a quarter, with a consonant quarter or a pair of eighths before the resolution. A dissonant quarter there beclouds the resolution; eighths may be dissonant. A leap up from the suspension is less smooth than a step or a leap down.",
    sources: [S("S&S p.104"), S("Jeppesen p.148"), Sex(`${FUX} Figs.82–89`)],
  },
  "CP5.SUSP.EARLY_RESOLUTION": {
    title: "Suspension resolved on the second quarter",
    message: () => "",
    why: "Fux sometimes resolves the suspension on the second quarter. S&S calls this valid in itself but does not recommend it, because it shifts the pulse to the quarter; Jeppesen calls it wrong in the style of Palestrina (your profile decides).",
    sources: [S("S&S p.104"), S("Jeppesen p.143"), S("Jeppesen p.148")],
  },
  "CP5.VERT.WEAK_DISSONANCE": {
    title: "Dissonance off the downbeat",
    message: () => "",
    why: "Each value keeps the dissonance treatment of its own species. A dissonant half passes by step (second species), after a tie or a half but not after a quarter. A dissonant quarter on the second or fourth quarter passes, is a lower neighbour, a cambiata, an upper neighbour before a half or whole note, or an anticipation (third species and Jeppesen). An eighth moves on by step.",
    sources: [S("S&S p.105"), S("Jeppesen p.142"), S("Jeppesen p.144"), S("Jeppesen p.94")],
  },
  "CP5.VERT.THIRD_QUARTER": {
    title: "Dissonant third quarter",
    message: () => "",
    why: "Fux allows a dissonance on the third quarter when it passes by step between consonances. Jeppesen allows one only after an accented half in a stepwise descent (your profile decides).",
    sources: [S(`${FUX} pp.50–51`), S("Jeppesen pp.143–144")],
  },
  "CP5.VERT.UNISON": {
    title: "Unison",
    message: () => "",
    why: "A unison on a downbeat comes only through a suspension. Elsewhere it is fine when tied over or followed by a step.",
    sources: [S("S&S p.106")],
  },
  "CP5.PERFECT.ACCENTED": {
    title: "Perfects on downbeats, a half between",
    message: () => "",
    why: "Separated by three quarters, perfect intervals on successive downbeats are valid, as in third species. With only a half between, octaves should not occur and fifths must not be emphasised. Punctus reads 'emphasised' as reached by a leap.",
    sources: [S("S&S p.106"), I("fifths: only when reached by a leap")],
  },
  "CP5.PERFECT.AFTERBEAT": {
    title: "Afterbeat perfects after a leap",
    message: () => "",
    why: "When a consonant syncopation is shortened to a quarter, perfects on the third quarter of one bar and the second quarter of the next are only one quarter apart. Reached by step they are fine; after a leap they should be avoided.",
    sources: [S("S&S p.106")],
  },
  "CP5.OPEN.INTERVAL": {
    title: "Opening interval",
    message: () => "",
    why: "The first note is a perfect consonance, as in fourth species. After a rest the Renaissance profile also accepts an imperfect consonance, as Jeppesen does in third species.",
    sources: [S("Cherubini p.19"), S("Jeppesen p.125")],
  },
  "CP5.CAD.SUSPENSION": {
    title: "No cadential suspension",
    message: () => "",
    why: "By far the best ending is a suspension into the leading tone in the second-last bar, now with a decorated resolution: a 7-6 above the cantus, a 2-3 below it.",
    sources: [S("S&S p.107"), Sex(`${FUX} Figs.82–89`), S("Cherubini p.19")],
  },
  "CP5.MEL.REPEAT": {
    title: "Note struck again",
    message: () => "",
    why: "Each value follows the rules of its species, and every species after the first forbids striking the same note again: hold it with a tie instead. The anticipation, a quarter struck again as the next note, is the one exception.",
    sources: [S("S&S p.101"), S("Jeppesen p.94")],
  },
  "CP5.MEL.LEAP_FROM_QUARTER": {
    title: "Large leap from a short note",
    message: () => "",
    why: "As a rule, the note before a large leap should be a half rather than a quarter. S&S calls this a guide rather than an ironclad rule.",
    sources: [S("S&S p.107")],
  },
};

/** Messages for every rule the florid analysis can report. */
export const MESSAGES5: Record<string, (v: View2) => string> = {
  ...MESSAGES4,
  "CP3.CAMBIATA.UP": MESSAGES3["CP3.CAMBIATA.UP"] as (v: View2) => string,
  "CP3.PERFECT.NEAR": (v) => {
    const a = first(v);
    const f = last(v);
    return `${at(a)} to ${at(f)}: ${articled(vertical(a))}, and ${articled(vertical(f))} again on the next downbeat, with both voices moving the same way. The quarters between do not hide the parallel.`;
  },

  "CP5.RHYTHM.VALUE": (v) =>
    `Bar ${v.bars[0]}: use whole (last bar only), dotted half, half, quarter and eighth notes.`,
  "CP5.RHYTHM.BAR": (v) =>
    `Bar ${v.bars[0]}: ${v.detail.replace(/^the bar holds (\d+) eighths, not 8$/, "the notes add up to $1 eighths")}. A bar holds eight eighths, one whole note.`,
  "CP5.RHYTHM.PLACE": (v) => {
    const n = first(v);
    const why = v.detail.replace(/^[^:]*: /, "");
    const fix: Record<string, string> = {
      "a dotted half begins a bar": "A dotted half begins a bar.",
      "a half note begins on the first or third quarter":
        "A half note begins on the first or third quarter, never on the second.",
      "a quarter begins on a quarter": "A quarter begins on a quarter, not between them.",
    };
    return `${n ? at(n) : `Bar ${v.bars[0]}`}: ${fix[why] ?? "Eighths come in a pair on the second or fourth quarter."}`;
  },
  "CP5.RHYTHM.LAST_BAR": (v) =>
    v.detail.includes("tied over")
      ? `Bar ${v.bars[0]}: the final is tied over. Strike it afresh: the last bar is a new whole note.`
      : `Bar ${v.bars[0]}: the last bar holds one whole note.`,
  "CP5.RHYTHM.REST": (v) =>
    `Bar ${v.bars[0]}: a rest is allowed only at the start of the first bar, a half or a quarter long.`,
  "CP5.RHYTHM.OPEN_REST": () =>
    "Bar 1: begin after a rest, a half rest or a quarter rest, so the counterpoint enters off the beat.",
  "CP5.RHYTHM.WHOLE": (v) =>
    `${at(first(v))}: a whole note before the last bar stops the motion. Break it into shorter values.`,
  "CP5.RHYTHM.SHORT_LONG": (v) =>
    `${span(v)}: two quarters, then a half that is not tied over. The line stops short; tie the half over, or change the rhythm.`,
  "CP5.RHYTHM.UNIFORM": (v) =>
    `${span(v)}: ${v.detail.replace(/^(\S+) bars of /, "$1 bars of nothing but ")}. Mix the note values.`,
  "CP5.RHYTHM.REPEAT": (v) =>
    `${span(v)}: the same rhythm in two bars in a row. Vary it so the pattern does not become a motive.`,
  "CP5.TIE.VALUE": (v) => {
    const n = first(v);
    if (v.detail === "nothing to tie from")
      return `${n ? at(n) : `Bar ${v.bars[0]}`}: there is no note to tie from.`;
    if (v.detail.startsWith("a half tied to"))
      return `${n ? at(n) : `Bar ${v.bars[0]}`}: ${v.detail.replace(/^a half/, "A half")}.`;
    return `${n ? at(n) : `Bar ${v.bars[0]}`}: only a half on the third quarter is tied, over the bar line.`;
  },
  "CP5.EIGHTH.COUNT": (v) =>
    `Bar ${v.bars[0]}: ${v.detail.replace(/ in one bar$/, "")}. Keep to one pair of eighths in a bar.`,
  "CP5.EIGHTH.MOTION": (v) => {
    const [e, f] = v.notes;
    if (v.detail.startsWith("a leap into"))
      return `${at(last(v))}: the first eighth is reached by a leap. Eighths are best reached and left by step.`;
    if (v.detail.endsWith("the upper eighth turns back"))
      return `${at(f)}: the second eighth goes up and the line turns down. Your settings put the upper eighth second only when the line goes on upward.`;
    return `${at(e)} to ${at(f)}: ${move(e, f)} from an eighth. An eighth moves on by step.`;
  },
  "CP5.VERT.DOWNBEAT_DISSONANCE": (v) =>
    `${at(first(v))}: ${articled(vertical(first(v)))} struck on the downbeat. Tie it over from a consonance in the bar before, so it becomes a suspension.`,
  "CP5.SUSP.RESOLUTION": (v) => {
    const s = dissonant(v) ?? first(v);
    const why = v.detail
      .replace(/^.* resolves /, "")
      .replace(/; it must step down to a consonance$/, "");
    return `${at(s)}: the suspended ${vertical(s)} resolves ${why}. A suspension steps down to a consonance by the third quarter.`;
  },
  "CP5.SUSP.DECORATION": (v) => {
    if (v.detail.includes("must be consonant")) {
      const d = dissonant(v) ?? first(v);
      return `${at(d)}: a decorating quarter makes ${articled(vertical(d))}. Between a suspension and its resolution a quarter must be consonant; only eighths may be dissonant.`;
    }
    const [e, f] = v.notes;
    return `${at(e)} to ${at(f)}: the suspension leaps up to its decoration. A step, or a leap down to a consonance, is smoother.`;
  },
  "CP5.SUSP.EARLY_RESOLUTION": (v) =>
    `${at(first(v))}: the suspension resolves on the second quarter. ${
      v.severity === "error"
        ? "Your settings follow Jeppesen, who finds this outside the style: resolve on the third quarter."
        : "It is valid, but it shifts the pulse to the quarter; resolving on the third quarter is better."
    }`,
  "CP5.VERT.WEAK_DISSONANCE": (v) => {
    const d = dissonant(v) ?? first(v);
    const lead = `${at(d)}: ${articled(vertical(d))}`;
    const det = v.detail;
    if (det.includes("tied over"))
      return `${lead} is tied over. A suspension must be prepared by a consonance.`;
    if (det.includes("on an eighth approached by skip"))
      return `${lead} on an eighth, reached by a skip. A dissonant eighth must be reached by step.`;
    if (det.includes("on a half after a quarter"))
      return `${lead} on a half after a quarter. Your settings allow a dissonant half only after a tie or another half.`;
    if (det.includes("on a half a neighbour"))
      return `${lead} on a half that steps away and comes back (a neighbour note). A dissonant half must pass by step.`;
    if (det.includes("on a half"))
      return `${lead} on a half, ${det.replace(/^.* on a half /, "").replace("by skip", "by a skip")}. A dissonant half must pass by step.`;
    if (det.includes("an upper neighbour"))
      return `${lead} that steps up and comes back (an upper neighbour). Your settings allow a dissonant upper neighbour only before a half or whole note.`;
    if (det.includes("a lower neighbour"))
      return `${lead} that steps down and comes back (a lower neighbour). Your settings do not allow a dissonant neighbour note.`;
    if (det.endsWith("approached by skip"))
      return `${lead} reached by a skip. A dissonance must be reached by step.`;
    return `${lead} reached or left by a skip. A dissonant quarter must move by step on both sides; only the cambiata leaves it by a skip of a third down.`;
  },
  "CP5.VERT.THIRD_QUARTER": (v) => {
    const d = dissonant(v) ?? first(v);
    const lead = `${at(d)}: ${articled(vertical(d))} on the third quarter`;
    return v.detail.includes("after an accented half")
      ? `${lead}. Your settings allow a dissonant third quarter only in a stepwise descent after a half on the downbeat.`
      : `${lead}. Here a dissonance is allowed only as a passing note between consonances.`;
  },
  "CP5.VERT.UNISON": (v) =>
    v.detail.includes("struck")
      ? `${at(first(v))}: a unison struck on the downbeat. Inside the exercise a unison reaches the downbeat only through a tie.`
      : `${at(first(v))}: a unison left by a skip. Leave a unison by step.`,
  "CP5.PERFECT.ACCENTED": (v) => {
    const a = first(v);
    const f = last(v);
    return v.detail.includes("leap")
      ? `${at(a)} to ${at(f)}: fifths on two downbeats with only a half between, the second reached by a leap. Do not emphasise them: approach the second by step, or put three quarters between.`
      : `${at(a)} to ${at(f)}: ${articled(vertical(f))} on two downbeats with only a half between. Octaves should not stand so close; put three quarters between, or change one of them.`;
  },
  "CP5.PERFECT.AFTERBEAT": (v) => {
    const a = first(v);
    const f = last(v);
    return `${at(a)} to ${at(f)}: ${articled(vertical(a))}, then ${articled(vertical(f))} after a leap, with one quarter between. Reach the second by step, or change one of them.`;
  },
  "CP5.OPEN.INTERVAL": (v) =>
    `${at(first(v))}: the first note makes ${articled(vertical(first(v)))}. Begin on a perfect consonance: ${v.position === "above" ? "a unison, fifth or octave" : "a unison or octave"}.`,
  "CP5.CAD.SUSPENSION": (v) => {
    const [found = "", wanted = ""] = v.detail.split("; expected ");
    const head = found.charAt(0).toUpperCase() + found.slice(1);
    return `Bar ${v.bars[0]}: ${head} in the second-last bar. The best ending is a ${wanted.replace(" or ", " or a ")} suspension into the final.`;
  },
  "CP5.MEL.REPEAT": (v) =>
    v.detail.endsWith("tie it over")
      ? `${fromTo(v)}: the same note struck again across the bar line. Tie it over instead.`
      : `${fromTo(v)}: the same note struck twice. Only an anticipation (a quarter reached by step from above) may be struck again.`,
  "CP5.MEL.LEAP_FROM_QUARTER": (v) => {
    const [e, f] = v.notes;
    return `${at(e)} to ${at(f)}: ${move(e, f)} from a short note. As a rule, a large leap comes from a half.`;
  },
};

const ORD = ["first", "second", "third", "fourth"];

/** "bar 3, second quarter", "bar 4, first half", "bar 2, second eighth of the fourth quarter". */
export const where5 = (e: MusicEvent): string => {
  const bar = Math.floor(e.onset.n / e.onset.d) + 1;
  const pos = Math.round(((e.onset.n % e.onset.d) / e.onset.d) * 8);
  const len = Math.round((e.duration.n / e.duration.d) * 8);
  if (len === 8) return `bar ${bar}`;
  if (len === 6) return `bar ${bar}, dotted half`;
  if (len === 4) return `bar ${bar}, ${pos === 0 ? "first" : pos === 4 ? "second" : "middle"} half`;
  if (len === 1)
    return `bar ${bar}, ${pos % 2 ? "second" : "first"} eighth of the ${ORD[Math.floor(pos / 2)] ?? "first"} quarter`;
  return `bar ${bar}, ${ORD[Math.floor(pos / 2)] ?? "first"} quarter`;
};

/** The view a fifth-species message reads. */
export function viewOf5(score: Score, f: Finding): View2 {
  const cantus = score.voices.find((v) => v.role === "cantus") as Voice | undefined;
  const cpt = score.voices.find((v) => v.role === "counterpoint");
  const notes: Note2[] = [];
  for (const ref of f.span.notes) {
    if (ref.voiceId !== cpt?.id) continue;
    const e = cpt.events.find((x) => x.id === ref.eventId);
    if (e?.kind !== "note") continue;
    const bar = Math.floor(e.onset.n / e.onset.d) + 1;
    const c = cantus?.events[bar - 1];
    notes.push({ pitch: e.pitch, cf: c?.kind === "note" ? c.pitch : null, bar, where: where5(e) });
  }
  return {
    bars: f.bars,
    detail: String(f.message.args.detail ?? ""),
    severity: f.severity,
    position: score.voices[0]?.role === "counterpoint" ? "above" : "below",
    final: score.frame.kind === "mode" ? score.frame.final : "",
    notes,
  };
}

/** What each deferred rule waits for, in the words the feedback panel uses. */
export const NEEDS5: Readonly<Record<string, string>> = {
  "CP5.OPEN.INTERVAL": "the first note",
  "CP1.CLOSE.INTERVAL": "the last bar",
  "CP1.CAD.PENULT_INTERVAL": "the last two bars",
  "CP1.CAD.APPROACH": "the last two bars",
  "CP1.CAD.LEADING_TONE": "the last two bars",
  "CP5.CAD.SUSPENSION": "the last two bars",
  "CP5.SUSP.RESOLUTION": "the resolution",
  "CP5.VERT.WEAK_DISSONANCE": "the next note",
  "CP5.RHYTHM.SHORT_LONG": "the next note",
  "CP5.RHYTHM.UNIFORM": "the next note",
};
