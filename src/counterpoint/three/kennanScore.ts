/**
 * Kennan's later three-voice exercises on the score model (rulebook-three-voice-kennan.md): a key
 * frame, three voices, species "mixed" with `context.kennan3`, every voice on the pulse grid of
 * `context.ratio`. Only the Kennan profile judges them (kennan.ts).
 */
import { add, mul, rat, sub, type Rational } from "../../music/rational";
import { applyLicence, sequenceBeats } from "../tonal/sequenceScore";
import { midi, parsePitch } from "../../music/pitch";
import { pulseGrid } from "../../model/dividedLoader";
import type { MusicEvent, NoteRef, Score, Voice } from "../../model/types";
import type { ResolvedProfile } from "../profiles";
import type { Finding, Severity } from "../types";
import type { PulseNote } from "../tonal/divided";
import { keyOf } from "../tonal/key";
import { severityOf } from "../tonal/score";
import type { Strength } from "../tonal/rules";
import { VOICES, type Reading3 } from "./engine";
import { analyseKennan3, type KennanInput } from "./kennan";
import { judgesThree, type Voice3 } from "./params";
import { params3Of, THREE_RULE_VERSION, VOICE_ORDER, type ThreeAnalysis } from "./score";

/** Is this one of Kennan's later three-voice exercises? */
export const isKennan3 = (score: Score): boolean =>
  score.voices.length === 3 &&
  score.frame.kind === "key" &&
  score.context?.species === "mixed" &&
  score.context.kennan3 !== undefined;

const toNum = (r: Rational) => r.n / r.d;

export interface Kennan3Parts {
  voices: Record<Voice3, Voice>;
  n: number;
  pulse: number;
  notes: Record<Voice3, { note: PulseNote; events: MusicEvent[] }[]>;
  opening: Record<Voice3, number>;
  /** Beats that hold an empty slot in a voice. */
  unfinished: Set<number>;
  beatOnset: (i: number) => Rational;
}

export function kennan3Parts(score: Score): Kennan3Parts | null {
  const basis = score.context?.basis;
  if (!basis || score.voices.length !== 3) return null;
  const n = basis.upper.length;
  const g = pulseGrid(score);
  const beatUnit = mul(g.unit, rat(g.pulse));
  const at = (onset: Rational) => Math.round(toNum(sub(onset, g.start)) / toNum(g.unit));
  const beatOfPulse = (t: number) => Math.min(Math.floor(t / g.pulse), n - 1);
  const unfinished = new Set<number>();
  const notes = { upper: [], middle: [], lower: [] } as Kennan3Parts["notes"];
  const opening = { upper: 0, middle: 0, lower: 0 };
  const voices = Object.fromEntries(
    VOICE_ORDER.map((v, i) => [v, score.voices[i] as Voice]),
  ) as Record<Voice3, Voice>;
  for (const name of VOICES) {
    let prevTied = false;
    for (const e of voices[name].events) {
      const start = at(e.onset);
      const isFinal = beatOfPulse(start) === n - 1;
      const end = isFinal ? start + 1 : at(add(e.onset, e.duration));
      if (e.kind === "slot") {
        for (let b = beatOfPulse(start); b <= beatOfPulse(Math.max(start, end - 1)); b++)
          unfinished.add(b);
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
  }
  return {
    voices,
    n,
    pulse: g.pulse,
    notes,
    opening,
    unfinished,
    beatOnset: (i) => add(g.start, mul(beatUnit, rat(i))),
  };
}

function strengthOf(score: Score, parts: Kennan3Parts): Strength[] {
  const beats = score.metre.beats;
  return Array.from({ length: parts.n }, (_, i) => {
    const o = toNum(parts.beatOnset(i));
    const pos = Math.round((o - Math.floor(o)) * beats);
    return pos === 0 ? "S" : beats === 4 && pos === 2 ? "s" : "w";
  });
}

/** The engine's input from a score. */
export function kennan3Input(score: Score, parts: Kennan3Parts): KennanInput | null {
  const ex = score.context;
  const k = ex?.kennan3;
  if (score.frame.kind !== "key" || !ex || !k || !ex.basis) return null;
  const cfIdx = score.voices.findIndex((v) => v.id === ex.cantusVoiceId);
  const cf = VOICE_ORDER[cfIdx] ?? "upper";
  const b = ex.basis;
  const withBasis = k.kind === "suspension" || k.kind === "convert";
  return {
    key: keyOf(score.frame),
    kind: k.kind,
    strength: strengthOf(score, parts),
    pulse: parts.pulse,
    n: parts.n,
    voices: {
      upper: parts.notes.upper.map((x) => x.note),
      middle: parts.notes.middle.map((x) => x.note),
      lower: parts.notes.lower.map((x) => x.note),
    },
    opening: parts.opening,
    ...(withBasis
      ? {
          basis: {
            upper: b.upper.map(parsePitch),
            middle: (b.middle ?? []).map(parsePitch),
            lower: b.lower.map(parsePitch),
          },
          basisCf: cf,
        }
      : {}),
    ...(k.harmony ? { harmony: k.harmony } : {}),
    cf,
    edit: k.edit,
    fragment: ex.fragment,
    ...(ex.suspensionTask ? { task: ex.suspensionTask } : {}),
  };
}

/** Findings about the move into a beat also mark the beat before it. */
const INTO = /PARALLEL|DIRECT|REPEAT|INTERVAL|RETARDATION|TIE\.|RESOLUTION|SIX_SEVEN/;

/** Kennan's later three-voice rules on a score. */
export function analyseKennan3Score(score: Score, profile: ResolvedProfile): ThreeAnalysis {
  const none = { findings: [], deferred: [], reading: [], have: [] };
  if (!judgesThree(profile.id) || !profile.rules["TND.BASIS"])
    return {
      ...none,
      unsupported: "this exercise is in a key: choose the Tonal (Kennan) rules to check it",
    };
  const parts = kennan3Parts(score);
  const inp = parts && kennan3Input(score, parts);
  if (!parts || !inp) return { ...none, unsupported: "not one of Kennan's three-voice exercises" };
  const { n } = parts;
  const have = Array.from({ length: n }, (_, i) => !parts.unfinished.has(i));
  const complete = have.every(Boolean);
  // the engine reads a beat's chord from all its notes: run it on the beats written so far
  const upto = complete ? n : have.indexOf(false);
  const kind = inp.kind;
  const harmonyGiven = kind !== "below";
  const r = analyseKennan3(
    complete ? inp : { ...inp, fragment: true },
    params3Of(profile),
    profile,
    severityOf(profile),
  );
  const spanOf = (b0: number, b1: number, only: Voice3[]): Finding["span"] => {
    const lo = parts.beatOnset(b0 - 1);
    const hi =
      b1 >= n ? add(parts.beatOnset(n - 1), rat(1, score.metre.beats)) : parts.beatOnset(b1);
    const refs: NoteRef[] = [];
    for (const name of only) {
      const v = parts.voices[name];
      for (const e of v.events) {
        const end = add(e.onset, e.duration);
        if (e.kind === "note" && toNum(e.onset) < toNum(hi) && toNum(end) > toNum(lo))
          refs.push({ voiceId: v.id, eventId: e.id });
      }
    }
    return { start: lo, end: hi, notes: refs, voices: only.map((v) => parts.voices[v].id) };
  };
  const findings: Finding[] = applyLicence(
    r.findings.map((f) => ({ ...f, beat: f.at })),
    sequenceBeats(score),
  )
    // an empty pulse in a beat still being written is not a stop in the motion
    .filter((f) => !(f.rule === "TND.PULSE.GAP" && parts.unfinished.has(f.at - 1)))
    .filter((f) => complete || f.at <= upto)
    .map((f) => {
      const b0 =
        INTO.test(f.rule) || f.rule.startsWith("T3.PERFECT") ? Math.max(1, f.at - 1) : f.at;
      const b1 =
        f.rule.startsWith("T3.PERFECT") || f.rule === "TN.PERFECT.DIM_TO_PERFECT"
          ? Math.min(f.at + 1, n)
          : Math.min(f.at, n);
      const from =
        f.rule.startsWith("T3.PERFECT") || f.rule === "TN.PERFECT.DIM_TO_PERFECT" ? f.at : b0;
      const only = f.voices ? (f.voices.split("-") as Voice3[]) : [...VOICES];
      return {
        id: "",
        ruleId: f.rule,
        ruleVersion: THREE_RULE_VERSION,
        severity: f.severity as Severity,
        origin: "style",
        status: "confirmed",
        bars: [from, b1],
        span: spanOf(from, b1, only),
        ...(f.case === undefined ? {} : { case: f.case }),
        message: {
          key: f.rule,
          args: { detail: f.detail, start: from, end: b1, ...(f.licensed ? { licensed: 1 } : {}) },
        },
      };
    });
  const reading: (Reading3 | null)[] = r.reading ?? Array.from({ length: n }, () => null);
  return {
    findings,
    deferred: complete ? [] : [{ ruleId: "TN.HARM", needs: "every beat" }],
    reading,
    have: harmonyGiven ? reading.map(() => true) : have,
  };
}

/** The events of a voice in beat i (0-based), in order. */
export function eventsInBeat3(score: Score, voice: Voice, i: number): MusicEvent[] {
  const parts = kennan3Parts(score);
  if (!parts) return [];
  const lo = parts.beatOnset(i);
  const hi = parts.beatOnset(i + 1);
  return voice.events.filter(
    (e) => toNum(e.onset) >= toNum(lo) && (i === parts.n - 1 || toNum(e.onset) < toNum(hi)),
  );
}
