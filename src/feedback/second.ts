/**
 * Feedback for second species (rulebook-second-species.md). The second-species rules have their
 * own explanations (name, why, sources, copied from the rulebook chapter); every rule the 2:1
 * analysis reports, including the first-species rules it reuses, has a message written for half
 * notes, which names each note by bar and half ("C5, bar 3, second half").
 */
import { interval, melodic } from "../music/intervals";
import type { Pitch } from "../music/pitch";
import type { Finding, Severity } from "../counterpoint/types";
import type { MusicEvent, Score, Voice } from "../model/types";
import { spokenInterval } from "../editor/describe";
import { CADENTIAL_RAISE } from "../counterpoint/rules/util";
import type { Explanation, Source } from "./explanations";

const S = (cite: string): Source => ({ cite, claim: "S" });
const Sex = (cite: string): Source => ({ cite, claim: "S-ex" });
const I = (cite: string): Source => ({ cite, claim: "I" });
const P = (cite: string): Source => ({ cite, claim: "P" });
const FUX = "Fux, trans. Mann (1965)";

const ACC: Record<number, string> = { [-2]: "𝄫", [-1]: "♭", 0: "", 1: "♯", 2: "𝄪" };
export const shown = (p: Pitch) => `${p.step}${ACC[p.alter] ?? ""}${p.octave}`;
export const articled = (s: string) => (/^[aeiou]/.test(s) ? `an ${s}` : `a ${s}`);

/** A counterpoint note a finding is about. */
export interface Note2 {
  pitch: Pitch;
  /** The cantus note it sounds against. */
  cf: Pitch | null;
  bar: number;
  /** "bar 3, second half", or "bar 10" for a whole note. */
  where: string;
}

export interface View2 {
  readonly bars: readonly [number, number];
  readonly detail: string;
  readonly severity: Severity;
  readonly position: "above" | "below";
  readonly final: string;
  /** The finding's counterpoint notes, in time order. */
  readonly notes: readonly Note2[];
}

export const at = (n: Note2 | undefined) => (n ? `${shown(n.pitch)} (${n.where})` : "this note");
export const vertical = (n: Note2 | undefined) =>
  n && n.cf ? spokenInterval(interval(n.pitch, n.cf)) : "interval";
export const move = (a: Note2 | undefined, b: Note2 | undefined) => {
  if (!a || !b) return "by an interval";
  const m = melodic(a.pitch, b.pitch);
  if (m.direction === 0) return "nowhere (a repeated note)";
  return `${articled(spokenInterval(m))} ${m.direction > 0 ? "up" : "down"}`;
};
export const span = (v: View2) =>
  v.bars[0] === v.bars[1] ? `Bar ${v.bars[0]}` : `Bars ${v.bars[0]}–${v.bars[1]}`;
export const fromTo = (v: View2) => {
  const a = v.notes[0];
  const b = v.notes[v.notes.length - 1];
  return a && b && a !== b ? `From ${at(a)} to ${at(b)}` : span(v);
};
export const first = (v: View2) => v.notes[0];
export const second = (v: View2) => v.notes[1];

/** Explanations of the rules that only second species has (rulebook-second-species.md §3). */
export const EXPLANATIONS2: Record<string, Explanation> = {
  "CP2.RHYTHM.LAST_BAR": {
    title: "Last bar not a whole note",
    message: () => "",
    why: "The exercise ends on a whole note against the final of the cantus.",
    sources: [Sex(`${FUX} p.42, Fig.25 and the later figures`)],
  },
  "CP2.RHYTHM.REST": {
    title: "Rest in the wrong place",
    message: () => "",
    why: "A half rest may replace the first note of the counterpoint, so that it enters after the cantus. No source allows a rest anywhere else.",
    sources: [S(`${FUX} p.45`), S("Jeppesen p.114"), S("S&S p.39")],
  },
  "CP2.RHYTHM.WHOLE_NOTE": {
    title: "Whole note inside the line",
    message: () => "",
    why: "Second species sets two half notes against each cantus note. A whole note belongs in the last bar; some teachers also allow one in the second-last bar (S&S) or the two before the last (Jeppesen).",
    sources: [Sex(`${FUX} Figs.25–37`), S("Jeppesen p.114"), S("S&S p.39")],
  },
  "CP2.VERT.DOWNBEAT_DISSONANCE": {
    title: "Dissonance on the downbeat",
    message: () => "",
    why: "The first half of every bar must be consonant. A dissonance is allowed only on the second half, as a passing note.",
    sources: [S(`${FUX} p.41`), S("Jeppesen p.115"), S("S&S p.40"), S("Gauldin 16c p.30")],
  },
  "CP2.VERT.WEAK_DISSONANCE": {
    title: "Dissonance that does not pass",
    message: () => "",
    why: "On the second half of a bar a dissonance is allowed only as a passing note: it is reached by step from a consonance and left by step, in the same direction, to the next consonance. A dissonant neighbour note (step away and back) is kept for third species. Prout allows it here as an auxiliary note, and a passing note left by a third; the Prout profile accepts both.",
    sources: [
      S(`${FUX} p.41`),
      S("Jeppesen p.116"),
      S("S&S p.40"),
      S("Gauldin 16c p.30"),
      S("Prout §§165-171"),
    ],
  },
  "CP2.TERNARY.DISSONANT_BEAT": {
    title: "Dissonance on a beat that must be consonant",
    message: () => "",
    why: 'In 3:1 Fux lets only the middle of the three notes be dissonant, as a passing note: "the middle note may be dissonant because all three of them move stepwise". Schachter also allows it on the third beat; Jeppesen wants all three consonant. Your profile decides which beats are open.',
    sources: [S(`${FUX} p.49, Fig.46`), S("S&S pp.76–77"), S("Jeppesen p.119")],
  },
  "CP2.VERT.UNISON_DOWNBEAT": {
    title: "Unison on a downbeat",
    message: () => "",
    why: "Inside the exercise a unison on the first half of a bar merges the voices at the strongest point. On the second half it is allowed.",
    sources: [S("Jeppesen p.116"), S("S&S p.41")],
  },
  "CP2.UNISON.WEAK_EXIT": {
    title: "How a unison is left",
    message: () => "",
    why: "A unison on the second half of a bar is allowed, but the voices should separate cleanly: leave it by step, in the direction opposite to the way the counterpoint came in.",
    sources: [Sex(`${FUX} p.46, Fig.36`), S("Jeppesen pp.116–117"), S("S&S p.41")],
  },
  "CP2.PERFECT.ACCENTED": {
    title: "Fifths or octaves on successive downbeats",
    message: () => "",
    why: "The same perfect consonance on two downbeats in a row, with both voices moving the same way, is still heard as a parallel: the half note between does not hide it. Fux accepts it only when the counterpoint skips a fourth or more between them; later writers are stricter or more lenient (your profile decides).",
    sources: [
      Sex(`${FUX} p.43, Fig.26`),
      S(`${FUX} pp.43–44, Figs.27–30`),
      S("Jeppesen p.117"),
      S("S&S pp.41–42"),
      S("Cherubini pp.13–14"),
    ],
  },
  "CP2.PERFECT.ACCENTED_DIRECT": {
    title: "Direct fifth or octave between downbeats",
    message: () => "",
    why: "Fux applies the same reasoning when a perfect consonance on a downbeat is reached by similar motion from a different interval on the previous downbeat, and accepts the same saving skip of a fourth or more.",
    sources: [S(`${FUX} p.44, Figs.31–32`), I("Punctus reads Figs.31–32 as a rule")],
  },
  "CP2.PERFECT.AFTERBEAT": {
    title: "Fifths or octaves on successive weak beats",
    message: () => "",
    why: "Cherubini objects to the same perfect consonance on the second halves of two bars in a row; S&S allows it unless it forms a pattern. Off unless your teacher switches it on.",
    sources: [S("Cherubini p.14"), S("S&S p.42")],
  },
  "CP2.DOWNBEAT.SAME_RUN": {
    title: "Same interval on many downbeats",
    message: () => "",
    why: "When bar after bar begins on the same interval, the counterpoint shadows the cantus. No more than three bars in a row should begin alike.",
    sources: [S("S&S p.41")],
  },
  "CP2.OPEN.INTERVAL": {
    title: "Opening interval",
    message: () => "",
    why: "The first sounding note, after the rest if there is one, must be a perfect consonance that establishes the mode: above the cantus a unison, fifth or octave; below it a unison or octave.",
    sources: [S(`${FUX} pp.28, 31, 45`)],
  },
  "CP2.CAD.PENULT_FIFTH": {
    title: "No fifth before the cadence",
    message: () => "",
    why: "Fux's cadence formula puts a fifth on the first half of the second-last bar, then the sixth (counterpoint above) or third (below). Where that fifth would be diminished, a sixth replaces it.",
    sources: [S(`${FUX} p.42, Fig.25`), Sex(`${FUX} p.46, Fig.37`), S("Cherubini p.14")],
  },
  "CP2.MEL.REPEAT": {
    title: "Repeated note",
    message: () => "",
    why: "In second species the line moves on every half note; a repeated note stops it.",
    sources: [S("Jeppesen p.114"), S("S&S p.42")],
  },
  "CP2.MEL.LEAP_ACROSS_BAR": {
    title: "Skip across the bar line not turned",
    message: () => "",
    why: "After a skip from the second half of a bar into the next downbeat, the line should change direction.",
    sources: [S("S&S pp.43, 46"), P("suggestion only")],
  },
};

/** Messages for every rule the 2:1 analysis can report. */
export const MESSAGES2: Record<string, (v: View2) => string> = {
  "CP2.RHYTHM.LAST_BAR": (v) => `Bar ${v.bars[0]}: the last bar holds one whole note.`,
  "CP2.RHYTHM.REST": (v) =>
    `Bar ${v.bars[0]}: a rest is allowed only as the first half of the first bar.`,
  "CP2.RHYTHM.WHOLE_NOTE": (v) =>
    `Bar ${v.bars[0]}: write ${v.detail.startsWith("three") ? "three" : "two"} half notes here. A whole note belongs in the last bar, and in the bars just before it only where your settings allow.`,
  "CP2.VERT.DOWNBEAT_DISSONANCE": (v) =>
    `${at(first(v))}: ${articled(vertical(first(v)))} on the ${first(v)?.where.endsWith("beat") ? "first beat" : "first half"} of the bar is a dissonance. Every downbeat must be consonant.`,
  "CP2.TERNARY.DISSONANT_BEAT": (v) =>
    v.detail.includes("middle")
      ? `${at(first(v))}: ${articled(vertical(first(v)))} is a dissonance. With your settings every note of a 3:1 bar must be consonant.`
      : `${at(first(v))}: ${articled(vertical(first(v)))} on the last note of the bar is a dissonance. In 3:1 only the middle note may be dissonant, as a passing note.`,
  "CP2.VERT.WEAK_DISSONANCE": (v) => {
    // the dissonant note is the second of [before, it, after] or the last of [before, it]
    const d = v.notes.length === 3 ? v.notes[1] : v.notes[v.notes.length - 1];
    const how = v.detail.includes("neighbour")
      ? "steps away and comes back (a neighbour note)"
      : "is reached or left by a skip";
    return `${at(d)}: ${articled(vertical(d))} is a dissonance that ${how}. A dissonance on a weak beat must pass by step from one consonance to the next, in one direction.`;
  },
  "CP2.VERT.UNISON_DOWNBEAT": (v) =>
    `${at(first(v))}: a unison on the first half of the bar. Inside the exercise a unison belongs only on the second half.`,
  "CP2.UNISON.WEAK_EXIT": (v) => {
    const u = v.notes.find((n) => n.cf && interval(n.pitch, n.cf).size === 1);
    return v.detail.includes("skip")
      ? `${at(u)}: the counterpoint leaves this unison by a skip. Leave it by step, in the direction opposite to the way you came in.`
      : `${at(u)}: the counterpoint leaves this unison by step in the same direction it came from. Turn back instead, so the voices separate cleanly.`;
  },
  "CP2.PERFECT.ACCENTED": (v) => {
    const [e, w, f] = v.notes;
    const both =
      vertical(e) === vertical(f)
        ? `the downbeats of both bars make ${articled(vertical(e))}`
        : `the downbeats make ${articled(vertical(e))} and then ${articled(vertical(f))}`;
    return `Bars ${v.bars[0]}–${v.bars[1]}: ${both}, with both voices moving the same way. The half note between them (${w ? shown(w.pitch) : "the weak beat"}) does not hide the parallel.`;
  },
  "CP2.PERFECT.ACCENTED_DIRECT": (v) => {
    const [e, , f] = v.notes;
    return `Bars ${v.bars[0]}–${v.bars[1]}: from ${articled(vertical(e))} on one downbeat, both voices move the same way into ${articled(vertical(f))} on the next. The half note between does not hide it.`;
  },
  "CP2.PERFECT.AFTERBEAT": (v) =>
    `Bars ${v.bars[0]}–${v.bars[1]}: the second halves of both bars make ${articled(vertical(first(v)))}, with both voices moving the same way.`,
  "CP2.DOWNBEAT.SAME_RUN": (v) =>
    `Bars ${v.bars[0]}–${v.bars[1]}: ${v.notes.length} bars in a row begin on ${articled(vertical(first(v)))}. Vary the intervals on the downbeats.`,
  "CP2.OPEN.INTERVAL": (v) =>
    v.position === "above"
      ? `${at(first(v))}: the first note makes ${articled(vertical(first(v)))}. Above the cantus, begin on a unison, fifth or octave.`
      : `${at(first(v))}: the first note makes ${articled(vertical(first(v)))}. Below the cantus, begin on a unison or octave; a fifth below would put the music in another mode.`,
  "CP2.CAD.PENULT_FIFTH": (v) =>
    `${at(first(v))}: ${articled(vertical(first(v)))}. Fux's cadence puts a fifth on the first half of the second-last bar, then moves to the ${v.position === "above" ? "major sixth" : "minor third"}.`,
  "CP2.MEL.REPEAT": (v) =>
    `${fromTo(v)}: the same note twice. In second species the line never repeats a note.`,
  "CP2.MEL.LEAP_ACROSS_BAR": (v) => {
    const [e, f, g] = v.notes;
    return `${at(e)} to ${at(f)}: a skip of ${move(e, f)} across the bar line, and the line goes on the same way to ${g ? shown(g.pitch) : "the next note"}. After a skip into a downbeat, turn back.`;
  },

  // first-species rules applied to the half notes
  "CP1.SPACING.WIDE": (v) =>
    `${at(first(v))}: the voices are ${articled(vertical(first(v)))} apart, more than two octaves.`,
  "CP1.SPACING.TWELFTH": (v) =>
    `${at(first(v))}: the voices are ${articled(vertical(first(v)))} apart, more than a twelfth.`,
  "CP1.PERFECT.SIMILAR": (v) => {
    const [e, f] = v.notes;
    return v.detail.startsWith("parallel")
      ? `${at(e)} to ${at(f)}: both voices move the same way and keep ${vertical(e) === vertical(f) ? articled(vertical(e)) : `${articled(vertical(e))} and ${articled(vertical(f))}`} between them. Parallel perfect consonances make the two lines sound like one.`
      : `${at(e)} to ${at(f)}: both voices move the same way into ${articled(vertical(f))}. A perfect consonance must be reached by contrary or oblique motion.`;
  },
  "CP1.PERFECT.CONSECUTIVE_CONTRARY": (v) => {
    const [e, f] = v.notes;
    return `${at(e)} to ${at(f)}: ${articled(vertical(e))} followed by ${articled(vertical(f))}, by contrary motion.`;
  },
  "CP1.LEAP.SIMULTANEOUS": (v) =>
    `${fromTo(v)}: both voices skip in the same direction, and one skip is larger than a fourth.`,
  "CP1.PERFECT.LEAP_INTO_OCTAVE": (v) => {
    const [, f] = v.notes;
    return v.detail === "cantus"
      ? `${at(f)}: only the cantus skips into ${articled(vertical(f))}; this is tolerated.`
      : `${at(f)}: the counterpoint skips into ${articled(vertical(f))}. Reach an octave or unison by step.`;
  },
  "CP1.BATTUTA": (v) =>
    `${fromTo(v)}: a beaten octave: the upper voice steps down and the lower voice steps up into an octave.`,
  "CP1.CROSS_RELATION.CHROMATIC": (v) =>
    `${fromTo(v)}: a cross-relation (${v.detail.replace("/", " against ")}): the same letter with different accidentals in the two voices.`,
  "CP1.CROSS_RELATION.TRITONE": (v) =>
    `${fromTo(v)}: ${v.detail.replace("/", " and ")}, in different voices, form a tritone across the bar line. For information only.`,
  "CP1.OVERLAP": (v) =>
    `${fromTo(v)}: one voice moves past the note the other voice has just left, so the parts overlap.`,
  "CP1.MOTION.SIMILAR_SHARE": () =>
    "More than half of the moves across the bar lines are similar or parallel. Prefer contrary and oblique motion.",
  "CP1.CLIMAX.COINCIDENT": (v) =>
    `${at(first(v))}: the counterpoint's high point falls in the same bar as the cantus's.`,
  "CP1.CROSSING.EXTENDED": (v) =>
    `Bars ${v.bars[0]}–${v.bars[1]}: the voices stay crossed for a long stretch.`,
  "CP1.MODE.FICTA_NONCADENTIAL": (v) =>
    `${at(first(v))}: a sharp outside the cadence. Keep sharps for the second-last bar's last note, which leads to the final.`,
  "CP1.MODE.CHROMATIC": (v) => `${at(first(v))}: a chromatic note, outside the mode.`,
  "CP1.CLOSE.INTERVAL": (v) =>
    `${at(first(v))}: the last note makes ${articled(vertical(first(v)))}. End on an octave or unison (or the perfect consonances your teacher allows).`,
  "CP1.CAD.PENULT_INTERVAL": (v) =>
    v.position === "above"
      ? `${at(first(v))}: the note before the final makes ${articled(vertical(first(v)))}. Above the cantus it should be a major sixth.`
      : `${at(first(v))}: the note before the final makes ${articled(vertical(first(v)))}. Below the cantus it should be a minor third (or tenth).`,
  "CP1.CAD.APPROACH": (v) =>
    `${fromTo(v)}: the counterpoint moves ${move(first(v), second(v))} into the final. Approach the final by step.`,
  "CP1.CAD.LEADING_TONE": (v) => {
    const n = first(v);
    const step = CADENTIAL_RAISE[v.final] ?? "";
    return `${at(n)}: raise it to ${step}♯ so that it leads up to the final.`;
  },
  "MEL.LEADING_TONE.SKIP_UP": (v) =>
    `${fromTo(v)}: the line skips up to the leading tone. Reach it by step.`,
  "MEL.CLIMAX.LEADING_TONE": (v) =>
    `${at(first(v))}: the high point is the leading tone, which pulls up to the final instead of standing as a peak.`,
  "MEL.INTERVAL.FORBIDDEN": (v) =>
    `${fromTo(v)}: the counterpoint moves ${move(first(v), second(v))}, which is not a singable leap in this style.`,
  "MEL.LEAP.RECOVERY": (v) =>
    `${fromTo(v)}: after a skip of ${move(first(v), second(v))}, the line does not turn back.`,
  "MEL.LEAP.CONSECUTIVE_SAME_DIR": (v) =>
    `${fromTo(v)}: two skips in the same direction that do not outline a major or minor triad.`,
  "MEL.LEAP.OUTLINE_NO_TURN": (v) =>
    `${fromTo(v)}: two skips outline a chord, and the line carries on in the same direction.`,
  "MEL.LEAP.CONSECUTIVE_STRICT": (v) =>
    `${fromTo(v)}: two skips in a row, together larger than two thirds.`,
  "MEL.LEAP.RUN": (v) => `${fromTo(v)}: three skips in a row.`,
  "MEL.STEPWISE.SHARE": () =>
    "More than half of the counterpoint's moves are skips. Move mostly by step.",
  "MEL.OUTLINE.TRITONE": (v) => `${fromTo(v)}: the stepwise run outlines a tritone.`,
  "MEL.FLAT.MIXED": (v) => `${fromTo(v)}: B-flat and B-natural within a few notes of each other.`,
  "MEL.OUTLINE.DISSONANT": (v) => {
    const a = first(v);
    const b = v.notes[v.notes.length - 1];
    const ov = a && b ? spokenInterval(interval(a.pitch, b.pitch)) : "dissonant interval";
    return `${fromTo(v)}: the run between these turning points outlines ${articled(ov)}.`;
  },
  "MEL.RANGE.AMBITUS": (v) =>
    `The counterpoint spans more than ${v.severity === "error" ? "a twelfth" : "an eleventh"}.`,
  "MEL.CLIMAX.REPEATED": () => "The counterpoint reaches its highest note more than once.",
  "MEL.REPEAT.TRIPLE": (v) => `${fromTo(v)}: the same note three times in a row.`,
  "MEL.REPEAT.COUNT": () => "The counterpoint repeats notes too often.",
};

const whereOf = (e: MusicEvent): string => {
  const bar = Math.floor(e.onset.n / e.onset.d) + 1;
  if (e.duration.n === e.duration.d) return `bar ${bar}`;
  // 3:1: a bar of three half notes (the score counts time in bars, model/ternary.ts)
  if (e.duration.n * 3 === e.duration.d)
    return `bar ${bar}, ${["first", "second", "third"][Math.round(((e.onset.n % e.onset.d) / e.onset.d) * 3)] ?? "first"} beat`;
  return `bar ${bar}, ${e.onset.n % e.onset.d === 0 ? "first" : "second"} half`;
};

/** The view a second-species message reads. */
export function viewOf2(score: Score, f: Finding): View2 {
  const cantus = score.voices.find((v) => v.role === "cantus") as Voice | undefined;
  const cpt = score.voices.find((v) => v.role === "counterpoint");
  const notes: Note2[] = [];
  for (const ref of f.span.notes) {
    if (ref.voiceId !== cpt?.id) continue;
    const e = cpt.events.find((x) => x.id === ref.eventId);
    if (e?.kind !== "note") continue;
    const bar = Math.floor(e.onset.n / e.onset.d) + 1;
    const c = cantus?.events[bar - 1];
    notes.push({ pitch: e.pitch, cf: c?.kind === "note" ? c.pitch : null, bar, where: whereOf(e) });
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
