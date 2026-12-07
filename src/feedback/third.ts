/**
 * Feedback for third species (rulebook-third-species.md). The third-species rules have their own
 * explanations (name, why, sources, from the rulebook chapter). Every rule the 4:1 analysis
 * reports has a message; the first-species rules it reuses keep their second-species wording,
 * which names each note by bar and position ("C5, bar 3, second quarter").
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
  MESSAGES2,
  move,
  shown,
  vertical,
  type Note2,
  type View2,
} from "./second";

const S = (cite: string): Source => ({ cite, claim: "S" });
const Sed = (cite: string): Source => ({ cite, claim: "S-ed" });
const Sex = (cite: string): Source => ({ cite, claim: "S-ex" });
const I = (cite: string): Source => ({ cite, claim: "I" });
const FUX = "Fux, trans. Mann (1965)";

/** The note of a finding that is dissonant against the cantus, in its first bar if possible. */
const dissonant = (v: View2): Note2 | undefined => {
  const d = v.notes.filter((n) => n.cf && classify(interval(n.pitch, n.cf)) === "dissonant");
  return d.find((n) => n.bar === v.bars[0]) ?? d[0];
};
const last = (v: View2) => v.notes[v.notes.length - 1];

/** Explanations of the rules that only third species has (rulebook-third-species.md §3). */
export const EXPLANATIONS3: Record<string, Explanation> = {
  "CP3.RHYTHM.LAST_BAR": {
    title: "Last bar not a whole note",
    message: () => "",
    why: "The exercise ends on a whole note against the final of the cantus.",
    sources: [Sex(`${FUX} Figs.55–60`), S("Jeppesen p.119"), S("S&S p.56")],
  },
  "CP3.RHYTHM.REST": {
    title: "Rest in the wrong place",
    message: () => "",
    why: "A quarter rest may open the first bar, so the counterpoint enters after the cantus. Jeppesen occasionally allows two or three quarters of rest; no source allows a rest anywhere else.",
    sources: [Sed(`${FUX} Mann n.5 p.53`), S("Jeppesen p.119"), S("S&S p.56"), S("Cherubini p.16")],
  },
  "CP3.RHYTHM.BAR": {
    title: "Not four quarters in the bar",
    message: () => "",
    why: "Third species sets four quarter notes against each cantus note. Jeppesen also allows two half notes or a whole note in the second-last bar; Fux and S&S keep quarters there.",
    sources: [Sex(`${FUX} Figs.53–54`), S("Jeppesen p.119"), S("S&S p.56")],
  },
  "CP3.VERT.DOWNBEAT_DISSONANCE": {
    title: "Dissonance on the downbeat",
    message: () => "",
    why: "The first quarter of every bar must be consonant. Dissonance is allowed only on the other quarters, as a passing or neighbour note.",
    sources: [S(`${FUX} p.50`), S("Jeppesen p.123"), S("S&S p.56"), S("Cherubini p.15")],
  },
  "CP3.VERT.THIRD_BEAT": {
    title: "Dissonance on the third quarter",
    message: () => "",
    why: "The third quarter is relatively strong. Fux allows a dissonance there only when it passes by step between consonant second and fourth quarters, filling in a third. Jeppesen finds no such dissonance in Palestrina and wants the third quarter consonant (your profile decides).",
    sources: [
      S(`${FUX} pp.50–51, Figs.48–49`),
      S("Jeppesen pp.123–124"),
      S("S&S p.57"),
      S("Cherubini p.15"),
    ],
  },
  "CP3.VERT.WEAK_DISSONANCE": {
    title: "Dissonance not approached and left by step",
    message: () => "",
    why: "A dissonance on the second or fourth quarter must be reached by step and left by step. A passing note is always allowed. A neighbour note (step away and back) divides the sources: Fux shows none, Jeppesen allows the lower one, S&S allows both. The cambiata is the one dissonance that may be left by a skip.",
    sources: [
      S(`${FUX} p.50`),
      S("Jeppesen pp.124–125"),
      S("S&S pp.56–58"),
      S("Cherubini pp.15–16"),
    ],
  },
  "CP3.CAMBIATA.UP": {
    title: "Ascending cambiata",
    message: () => "",
    why: "The cambiata steps down to a dissonance, skips a third further down, then rises by step. S&S also accepts the mirror image, rising; Fux and Jeppesen describe only the falling form.",
    sources: [S(`${FUX} p.51, Fig.50`), S("Jeppesen p.125"), S("S&S pp.62–63")],
  },
  "CP3.VERT.UNISON_DOWNBEAT": {
    title: "Unison on a downbeat",
    message: () => "",
    why: "Inside the exercise a unison on the first quarter merges the voices at the strongest point. On the other quarters it is allowed.",
    sources: [S("Jeppesen pp.125–126"), S("S&S p.63"), S("Cherubini p.15")],
  },
  "CP3.PERFECT.NEAR": {
    title: "Fifths or octaves a few notes apart",
    message: () => "",
    why: "One or two quarters between two fifths or two octaves do not hide them. S&S rejects the same perfect consonance from the third quarter to the next downbeat, and from the second quarter when the second is reached by a skip; Cherubini says neither one nor two quarters save them.",
    sources: [S("S&S p.64"), S("Cherubini p.16"), S("Jeppesen p.126")],
  },
  "CP3.PERFECT.DOWNBEAT_RUN": {
    title: "Same perfect consonance on many downbeats",
    message: () => "",
    why: "With three quarters between them, fifths or octaves on successive downbeats are acceptable, but no more than two downbeats in a row should hold the same perfect interval.",
    sources: [S("S&S pp.64–65"), S("Jeppesen p.126")],
  },
  "CP3.OPEN.INTERVAL": {
    title: "Opening interval",
    message: () => "",
    why: "The first sounding note, after the rest if there is one, must be a perfect consonance that establishes the mode: above the cantus a unison, fifth or octave; below it a unison or octave. Jeppesen occasionally allows an imperfect consonance after a rest.",
    sources: [S(`${FUX} pp.28, 31`), S("Jeppesen p.125"), S("Cherubini p.16")],
  },
  "CP3.MEL.REPEAT": {
    title: "Repeated note",
    message: () => "",
    why: "In third species the line moves on every quarter; no example in the sources repeats one.",
    sources: [Sex(`${FUX} Figs.55–60`), S("Jeppesen p.111")],
  },
  "CP3.MEL.SKIP_UP_FROM_ACCENTED": {
    title: "Upward skip from an accented quarter",
    message: () => "",
    why: "In quarters, Jeppesen allows no upward skip from the first or third quarter: the line should rise from a weak quarter, or by step.",
    sources: [S("Jeppesen p.120"), Sed(`${FUX} Mann n.4 p.52`)],
  },
  "CP3.MEL.LOWER_THIRD_RECOVERY": {
    title: "Skip of a third down not recovered",
    message: () => "",
    why: "A skip of a third down from a weak quarter should be followed by a step up, as in the cambiata.",
    sources: [S("Jeppesen p.121 n.")],
  },
  "CP3.MEL.LEAP_AFTER_RUN": {
    title: "Skip after a long run",
    message: () => "",
    why: "After four or more stepwise notes in one direction, a skip the same way unbalances the line.",
    sources: [S("S&S p.65"), I("suggestion only")],
  },
};

/** Messages for every rule the 4:1 analysis can report. */
export const MESSAGES3: Record<string, (v: View2) => string> = {
  ...Object.fromEntries(Object.entries(MESSAGES2).filter(([id]) => !id.startsWith("CP2."))),

  "CP3.RHYTHM.LAST_BAR": (v) => `Bar ${v.bars[0]}: the last bar holds one whole note.`,
  "CP3.RHYTHM.REST": (v) =>
    v.detail.startsWith("an opening rest")
      ? `Bar ${v.bars[0]}: the opening rest is too long for your settings (${v.detail.replace("an opening rest of ", "")}).`
      : `Bar ${v.bars[0]}: a rest is allowed only at the start of the first bar.`,
  "CP3.RHYTHM.BAR": (v) =>
    `Bar ${v.bars[0]}: write four quarter notes here. Only the last bar, and the second-last where your settings allow, may hold longer notes.`,
  "CP3.VERT.DOWNBEAT_DISSONANCE": (v) =>
    `${at(first(v))}: ${articled(vertical(first(v)))} on the first quarter is a dissonance. Every downbeat must be consonant.`,
  "CP3.VERT.THIRD_BEAT": (v) => {
    const d = dissonant(v);
    const lead = `${at(d)}: ${articled(vertical(d))} on the third quarter`;
    if (v.detail.endsWith("on the third quarter"))
      return `${lead}. Your settings want the third quarter consonant.`;
    if (v.detail.includes("skip"))
      return `${lead}, reached by a skip. A dissonance must be reached by step.`;
    if (v.detail.includes("not a passing"))
      return `${lead} does not pass by step in one direction. Here a dissonance is allowed only as a passing note.`;
    return `${lead} passes by step, but the quarters on either side are not both consonant. Fux allows it only between two consonances.`;
  },
  "CP3.VERT.WEAK_DISSONANCE": (v) => {
    const d = dissonant(v);
    const lead = `${at(d)}: ${articled(vertical(d))} is a dissonance`;
    if (v.detail.includes("upper neighbour"))
      return `${lead} that steps up and comes back (an upper neighbour). Your settings do not allow a dissonant upper neighbour.`;
    if (v.detail.includes("lower neighbour"))
      return `${lead} that steps down and comes back (a lower neighbour). Your settings do not allow a dissonant lower neighbour.`;
    if (v.detail.endsWith("approached by skip"))
      return `${lead} reached by a skip. A dissonance must be reached by step.`;
    return `${lead} reached or left by a skip. On a weak quarter a dissonance must move by step on both sides; only the cambiata may leave it by a skip of a third down.`;
  },
  "CP3.CAMBIATA.UP": (v) => {
    const d = dissonant(v);
    return `${at(d)}: an ascending cambiata (a step up to the dissonance, then a skip of a third up). Your settings accept the cambiata only in its falling form.`;
  },
  "CP3.VERT.UNISON_DOWNBEAT": (v) =>
    `${at(first(v))}: a unison on the first quarter. Inside the exercise a unison belongs only on the other quarters.`,
  "CP3.PERFECT.NEAR": (v) => {
    const a = first(v);
    const f = last(v);
    return `${at(a)} to ${at(f)}: ${articled(vertical(a))}, and ${articled(vertical(f))} again on the next downbeat, with both voices moving the same way. ${v.notes.length > 3 ? "Two quarters between them do not hide the parallel when the second is reached by a skip." : "One quarter between them does not hide the parallel."}`;
  },
  "CP3.PERFECT.DOWNBEAT_RUN": (v) =>
    `Bars ${v.bars[0]}–${v.bars[1]}: three downbeats in a row on ${articled(vertical(first(v)))}. Vary the intervals on the downbeats.`,
  "CP3.OPEN.INTERVAL": (v) =>
    v.position === "above"
      ? `${at(first(v))}: the first note makes ${articled(vertical(first(v)))}. Above the cantus, begin on a unison, fifth or octave.`
      : `${at(first(v))}: the first note makes ${articled(vertical(first(v)))}. Below the cantus, begin on a unison or octave; a fifth below would put the music in another mode.`,
  "CP3.MEL.REPEAT": (v) =>
    `${fromTo(v)}: the same note twice. In third species the line never repeats a note.`,
  "CP3.MEL.SKIP_UP_FROM_ACCENTED": (v) => {
    const [e, f] = v.notes;
    return `${at(e)} to ${at(f)}: a skip of ${move(e, f)} from an accented quarter. In quarters, rise by skip only from a weak quarter.`;
  },
  "CP3.MEL.LOWER_THIRD_RECOVERY": (v) => {
    const [e, f, g] = v.notes;
    return `${at(e)} to ${at(f)}: a skip of a third down from a weak quarter, then ${move(f, g)} to ${g ? shown(g.pitch) : "the next note"}. After it, step up.`;
  },
  "CP3.MEL.LEAP_AFTER_RUN": (v) => {
    const f = last(v);
    return `${fromTo(v)}: after four stepwise notes in one direction, the line skips on the same way to ${f ? shown(f.pitch) : "the next note"}. Turn back after a long run.`;
  },

  // first-species rules whose second-species wording does not fit quarters
  "CP1.MODE.FICTA_NONCADENTIAL": (v) =>
    `${at(first(v))}: a sharp outside the cadence. Raise this note only in the second-last bar, where the line leads to the final.`,
  "MEL.LEAP.CONSECUTIVE_STRICT": (v) =>
    `${fromTo(v)}: two skips in a row in the same direction. In quarters, take at most one skip in a direction before turning or stepping.`,
};

const ORD = ["first", "second", "third", "fourth"];

const whereOf = (e: MusicEvent): string => {
  const bar = Math.floor(e.onset.n / e.onset.d) + 1;
  if (e.duration.n === e.duration.d) return `bar ${bar}`;
  const quarter = Math.round(((e.onset.n % e.onset.d) / e.onset.d) * 4);
  if (e.duration.n * 2 === e.duration.d)
    return `bar ${bar}, ${quarter === 0 ? "first" : "second"} half`;
  return `bar ${bar}, ${ORD[quarter] ?? "first"} quarter`;
};

/** The view a third-species message reads. */
export function viewOf3(score: Score, f: Finding): View2 {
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
