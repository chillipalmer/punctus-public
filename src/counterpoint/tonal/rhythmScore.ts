/**
 * Freer rhythm on the score model (rulebook-tonal-rhythm.md): a key frame, species "mixed" with
 * `context.rhythm`, its ratio in `context.ratio`. The cantus is locked in its own values; the
 * counterpoint is written on the pulse grid. Only Kennan's rules run (rhythm.ts); each beat's
 * reading is shown as a Roman numeral.
 */
import { add, mul, rat, sub, type Rational } from "../../music/rational";
import { midi } from "../../music/pitch";
import { pulseGrid } from "../../model/dividedLoader";
import type { MusicEvent, NoteRef, Score, Voice } from "../../model/types";
import type { ResolvedProfile } from "../profiles";
import type { Finding } from "../types";
import type { Reading } from "./harmony";
import { keyOf } from "./key";
import type { PulseNote } from "./divided";
import { analyseRhythm, rhythmStrengths, type RhythmInput } from "./rhythm";
import { severityOf, TONAL_RULE_VERSION } from "./score";

/** Is this a freer-rhythm exercise? */
export const isRhythm = (score: Score): boolean =>
  score.voices.length === 2 &&
  score.frame.kind === "key" &&
  score.context?.species === "mixed" &&
  score.context.rhythm === true;

/** Is this a mixed-figure exercise (rulebook-tonal-mixed.md), a kind of freer-rhythm one? */
export const isFigures = (score: Score): boolean =>
  isRhythm(score) && score.context?.figures === true;

const toNum = (r: Rational) => r.n / r.d;

export interface RhythmParts {
  cf: Voice;
  cp: Voice;
  n: number;
  pulse: number;
  /** Each voice's notes on the pulse grid (ties joined), and each note's events. */
  notes: {
    cf: { note: PulseNote; events: MusicEvent[] }[];
    cp: { note: PulseNote; events: MusicEvent[] }[];
  };
  /** The pulse the counterpoint may start at, after an opening rest. */
  opening: number;
  /** Beats that hold an empty pulse. */
  unfinished: Set<number>;
  beatOnset: (i: number) => Rational;
}

export function rhythmParts(score: Score): RhythmParts | null {
  const n = score.context?.basis?.upper.length ?? 0;
  const cf = score.voices.find((v) => v.role === "cantus");
  const cp = score.voices.find((v) => v.role !== "cantus");
  if (!cf || !cp || n === 0) return null;
  const g = pulseGrid(score);
  const beatUnit = mul(g.unit, rat(g.pulse));
  const pulseAt = (o: Rational) => Math.round(toNum(sub(o, g.start)) / toNum(g.unit));
  const beatOfPulse = (t: number) => Math.min(Math.floor(t / g.pulse), n - 1);
  const unfinished = new Set<number>();
  const notes: RhythmParts["notes"] = { cf: [], cp: [] };
  let opening = 0;
  (["cf", "cp"] as const).forEach((name) => {
    const v = name === "cf" ? cf : cp;
    let prevTied = false;
    for (const e of v.events) {
      const start = pulseAt(e.onset);
      const isFinal = beatOfPulse(start) === n - 1;
      const end = isFinal ? start + 1 : pulseAt(add(e.onset, e.duration));
      if (e.kind === "slot") {
        unfinished.add(beatOfPulse(start));
        prevTied = false;
        continue;
      }
      if (e.kind === "rest") {
        if (name === "cp" && notes.cp.length === 0 && start < g.pulse) opening = end;
        prevTied = false;
        continue;
      }
      const last = notes[name][notes[name].length - 1];
      if (prevTied && last && midi(last.note.pitch) === midi(e.pitch) && last.note.end === start) {
        last.note = { ...last.note, end };
        last.events.push(e);
      } else notes[name].push({ note: { pitch: e.pitch, start, end }, events: [e] });
      prevTied = e.tieToNext;
    }
  });
  return {
    cf,
    cp,
    n,
    pulse: g.pulse,
    notes,
    opening,
    unfinished,
    beatOnset: (i) => add(g.start, mul(beatUnit, rat(i))),
  };
}

export function rhythmInput(score: Score, parts: RhythmParts): RhythmInput | null {
  if (score.frame.kind !== "key") return null;
  const { n, pulse } = parts;
  const pick = score.metre.pickup;
  const beats = score.metre.beats;
  const firstBarBeats = pick ? Math.round(toNum(pick) * beats) : beats;
  return {
    key: keyOf(score.frame),
    strength: rhythmStrengths(beats, n, firstBarBeats),
    pulse,
    total: (n - 1) * pulse + 1,
    cf: parts.notes.cf.map((x) => x.note),
    cp: parts.notes.cp.map((x) => x.note),
    opening: parts.opening,
    cfPosition: score.voices[0]?.role === "cantus" ? "upper" : "lower",
    fragment: score.context?.fragment ?? false,
    pins: Array.from({ length: n }, () => null),
    unfinished: parts.unfinished,
    ...(score.context?.figures ? { mixed: true } : {}),
    ...(score.context?.suspensionTask ? { task: score.context.suspensionTask } : {}),
    ...(score.context?.fermatas?.length
      ? { fermatas: score.context.fermatas.map((b) => b - 1) }
      : {}),
  };
}

export interface RhythmAnalysis {
  findings: Finding[];
  deferred: { ruleId: string; needs: string }[];
  reading: (Reading | null)[];
  have: boolean[];
  unsupported?: string;
}

/** Findings about the move into a beat also mark the beat before it. */
const INTO = /PARALLEL|DIRECT|REPEAT|INTERVAL|RETARDATION|TIE\./;

/** Kennan's freer-rhythm rules on a score. */
export function analyseRhythmScore(score: Score, profile: ResolvedProfile): RhythmAnalysis {
  const none = { findings: [], deferred: [], reading: [], have: [] };
  if (!profile.rules["TND.PULSE.GAP"])
    return {
      ...none,
      unsupported: "this exercise is in a key: choose the Tonal (Kennan) rules to check it",
    };
  const parts = rhythmParts(score);
  const inp = parts && rhythmInput(score, parts);
  if (!parts || !inp) return { ...none, unsupported: "not a freer-rhythm exercise" };
  const r = analyseRhythm(inp, severityOf(profile));
  const { n } = parts;
  const spanOf = (b0: number, b1: number, only?: Voice): Finding["span"] => {
    const lo = parts.beatOnset(b0 - 1);
    const hi =
      b1 >= n ? add(parts.beatOnset(n - 1), rat(1, score.metre.beats)) : parts.beatOnset(b1);
    const refs: NoteRef[] = [];
    for (const v of only ? [only] : [parts.cf, parts.cp]) {
      for (const e of v.events) {
        const end = add(e.onset, e.duration);
        if (e.kind === "note" && toNum(e.onset) < toNum(hi) && toNum(end) > toNum(lo))
          refs.push({ voiceId: v.id, eventId: e.id });
      }
    }
    return {
      start: lo,
      end: hi,
      notes: refs,
      voices: (only ? [only] : score.voices).map((v) => v.id),
    };
  };
  const findings: Finding[] = r.findings
    // an empty pulse in a beat still being written is not a stop in the motion
    .filter((f) => !(f.rule === "TND.PULSE.GAP" && parts.unfinished.has(f.beat - 1)))
    .map((f) => {
      const b0 = INTO.test(f.rule) ? Math.max(1, f.beat - 1) : f.beat;
      const b1 = Math.min(f.beat, n);
      return {
        id: "",
        ruleId: f.rule,
        ruleVersion: TONAL_RULE_VERSION,
        severity: f.severity,
        origin: "style",
        status: "confirmed",
        bars: [b0, b1],
        span: spanOf(b0, b1, f.voice === "cf" ? parts.cf : undefined),
        ...(f.case === undefined ? {} : { case: f.case }),
        message: { key: f.rule, args: { detail: f.detail, start: b0, end: b1 } },
      };
    });
  const reading = r.reading ? r.reading.map((x) => (x ? x.reading : null)) : [];
  return {
    findings,
    deferred: [],
    reading,
    have: reading.map(() => r.reading !== null),
  };
}

/** The events of a voice in beat i (0-based), in order. */
export function eventsInBeatRhythm(score: Score, voice: Voice, i: number): MusicEvent[] {
  const parts = rhythmParts(score);
  if (!parts) return [];
  const lo = parts.beatOnset(i);
  const hi = parts.beatOnset(i + 1);
  return voice.events.filter(
    (e) => toNum(e.onset) >= toNum(lo) && (i === parts.n - 1 || toNum(e.onset) < toNum(hi)),
  );
}
