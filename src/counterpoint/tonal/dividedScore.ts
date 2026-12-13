/**
 * Divided activity on the score model (rulebook-tonal-divided.md): stage V of the tonal stage.
 * The score is a key frame with species "mixed", its basis in `context.basis` and its pulse in
 * `context.ratio`; both voices are edited on the pulse grid. Only Kennan's rules run (divided.ts);
 * the basis's reading is shown as Roman numerals.
 */
import { add, mul, rat, sub, type Rational } from "../../music/rational";
import { midi, parsePitch } from "../../music/pitch";
import { pulseGrid } from "../../model/dividedLoader";
import type { MusicEvent, NoteRef, Score, Voice } from "../../model/types";
import type { ResolvedProfile } from "../profiles";
import type { Finding, Severity } from "../types";
import type { Reading } from "./harmony";
import { keyOf } from "./key";
import { analyseDivided, type DividedInput, type PulseNote, type VoiceName } from "./divided";
import { severityOf, TONAL_RULE_VERSION } from "./score";
import type { Strength } from "./rules";
import { applyLicence, sequenceBeats } from "./sequenceScore";

/** Is this a divided-activity exercise (a key frame, species "mixed", a basis)? */
export const isDivided = (score: Score): boolean =>
  score.voices.length === 2 &&
  score.frame.kind === "key" &&
  score.context?.species === "mixed" &&
  score.context.basis !== undefined &&
  !score.context.rhythm;

const toNum = (r: Rational) => r.n / r.d;

export interface DividedParts {
  upper: Voice;
  lower: Voice;
  n: number;
  pulse: number;
  /** Each voice's notes on the pulse grid (ties joined), and each note's events. */
  notes: Record<VoiceName, { note: PulseNote; events: MusicEvent[] }[]>;
  opening: Record<VoiceName, number>;
  /** Beats that hold an empty slot in either voice. */
  unfinished: Set<number>;
  /** The onset of each beat, in bars. */
  beatOnset: (i: number) => Rational;
}

/** The pulse an onset falls on (relative to beat 1). */
const pulseAt = (score: Score, onset: Rational): number => {
  const g = pulseGrid(score);
  return Math.round(toNum(sub(onset, g.start)) / toNum(g.unit));
};

export function dividedParts(score: Score): DividedParts | null {
  const basis = score.context?.basis;
  const [upper, lower] = score.voices;
  if (!basis || !upper || !lower) return null;
  const n = basis.upper.length;
  const g = pulseGrid(score);
  const beatUnit = mul(g.unit, rat(g.pulse));
  const unfinished = new Set<number>();
  const notes = { upper: [], lower: [] } as DividedParts["notes"];
  const opening = { upper: 0, lower: 0 };
  const beatOfPulse = (t: number) => Math.min(Math.floor(t / g.pulse), n - 1);
  (["upper", "lower"] as const).forEach((name) => {
    const v = name === "upper" ? upper : lower;
    let prevTied = false;
    for (const e of v.events) {
      const start = pulseAt(score, e.onset);
      const isFinal = beatOfPulse(start) === n - 1;
      const end = isFinal ? start + 1 : pulseAt(score, add(e.onset, e.duration));
      if (e.kind === "slot") {
        unfinished.add(beatOfPulse(start));
        prevTied = false;
        continue;
      }
      if (e.kind === "rest") {
        if (notes[name].length === 0 && start < g.pulse) opening[name] = end;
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
    upper,
    lower,
    n,
    pulse: g.pulse,
    notes,
    opening,
    unfinished,
    beatOnset: (i) => add(g.start, mul(beatUnit, rat(i))),
  };
}

/** Strong and weak beats of the basis (T.METRE). */
function basisStrength(score: Score, parts: DividedParts): Strength[] {
  const beats = score.metre.beats;
  return Array.from({ length: parts.n }, (_, i) => {
    const o = toNum(parts.beatOnset(i));
    const pos = Math.round((o - Math.floor(o)) * beats);
    return pos === 0 ? "S" : beats === 4 && pos === 2 ? "s" : "w";
  });
}

export function dividedInput(score: Score, parts: DividedParts): DividedInput | null {
  const basis = score.context?.basis;
  if (score.frame.kind !== "key" || !basis) return null;
  return {
    key: keyOf(score.frame),
    strength: basisStrength(score, parts),
    pulse: parts.pulse,
    basisUpper: basis.upper.map(parsePitch),
    basisLower: basis.lower.map(parsePitch),
    upper: parts.notes.upper.map((x) => x.note),
    lower: parts.notes.lower.map((x) => x.note),
    cantus: score.voices[1]?.role === "cantus" ? "lower" : "upper",
    opening: parts.opening,
    fragment: score.context?.fragment ?? false,
    ...(score.context?.suspensionTask ? { task: score.context.suspensionTask } : {}),
  };
}

export interface DividedAnalysis {
  findings: Finding[];
  deferred: { ruleId: string; needs: string }[];
  reading: (Reading | null)[];
  have: boolean[];
  unsupported?: string;
}

/** Findings about the move into a beat also mark the beat before it. */
const INTO = /PARALLEL|DIRECT|REPEAT|INTERVAL|RETARDATION|TIE\./;

/** Kennan's divided-activity rules on a score. */
export function analyseDividedScore(score: Score, profile: ResolvedProfile): DividedAnalysis {
  const none = { findings: [], deferred: [], reading: [], have: [] };
  if (!profile.rules["TND.BASIS"])
    return {
      ...none,
      unsupported: "this exercise is in a key: choose the Tonal (Kennan) rules to check it",
    };
  const parts = dividedParts(score);
  const inp = parts && dividedInput(score, parts);
  if (!parts || !inp) return { ...none, unsupported: "not a divided-activity exercise" };
  const r = analyseDivided(inp, severityOf(profile));
  const { n } = parts;
  const voiceOf = (v: VoiceName) => (v === "upper" ? parts.upper : parts.lower);
  const spanOf = (b0: number, b1: number, only?: VoiceName): Finding["span"] => {
    const lo = parts.beatOnset(b0 - 1);
    const hi =
      b1 >= n ? add(parts.beatOnset(n - 1), rat(1, score.metre.beats)) : parts.beatOnset(b1);
    const refs: NoteRef[] = [];
    for (const name of only ? [only] : (["upper", "lower"] as const)) {
      const v = voiceOf(name);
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
      voices: only ? [voiceOf(only).id] : [parts.upper.id, parts.lower.id],
    };
  };
  const firstOpen = parts.unfinished.size ? Math.min(...parts.unfinished) : n;
  const findings: Finding[] = applyLicence(r.findings, sequenceBeats(score))
    // an empty pulse in a beat still being written is not a stop in the motion
    .filter((f) => !(f.rule === "TND.PULSE.GAP" && parts.unfinished.has(f.beat - 1)))
    // a sequence being completed is judged up to the first beat not yet written
    .filter((f) => !sequenceBeats(score) || f.beat <= firstOpen)
    .map((f) => {
      const b0 = INTO.test(f.rule) ? Math.max(1, f.beat - 1) : f.beat;
      const b1 = Math.min(f.beat, n);
      return {
        id: "",
        ruleId: f.rule,
        ruleVersion: TONAL_RULE_VERSION,
        severity: f.severity as Severity,
        origin: "style",
        status: "confirmed",
        bars: [b0, b1],
        span: spanOf(b0, b1, f.voice),
        ...(f.case === undefined ? {} : { case: f.case }),
        message: {
          key: f.rule,
          args: { detail: f.detail, start: b0, end: b1, ...(f.licensed ? { licensed: 1 } : {}) },
        },
      };
    });
  return {
    findings,
    deferred: [],
    reading: r.reading,
    have: r.reading.map(() => true),
  };
}

/** The events of a voice in beat i (0-based), in order. */
export function eventsInBeat(score: Score, voice: Voice, i: number): MusicEvent[] {
  const parts = dividedParts(score);
  if (!parts) return [];
  const lo = parts.beatOnset(i);
  const hi = parts.beatOnset(i + 1);
  return voice.events.filter(
    (e) => toNum(e.onset) >= toNum(lo) && (i === parts.n - 1 || toNum(e.onset) < toNum(hi)),
  );
}
