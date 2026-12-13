/**
 * Sequence exercises on the score model (docs/rulebook-tonal-sequence.md §4-5): the findings that
 * the divided, three-voice and florid checkers do not make. "complete": each voice against the
 * given statement moved by the step (TSQ.PATTERN, TSQ.ALTERED); the checkers apply the licence
 * themselves (`sequenceBeats`). "answer": a sequence in the cantus left unanswered (TSQ.ANSWER), and
 * TSQ.LIMIT on the counterpoint.
 */
import { add, mul, rat, sub, type Rational } from "../../music/rational";
import { parsePitch, pitchName, type Pitch } from "../../music/pitch";
import { pulseGrid } from "../../model/dividedLoader";
import type { NoteRef, Score, Voice } from "../../model/types";
import type { ResolvedProfile } from "../profiles";
import type { Finding, Severity } from "../types";
import { keyOf } from "./key";
import {
  findSequences,
  licensed,
  overLimit,
  patternFindings,
  toneOf,
  unanswered,
  type Token,
  type Tone,
} from "./sequence";
import { severityOf, TONAL_RULE_VERSION } from "./score";

const toNum = (r: Rational) => r.n / r.d;

/** The statement length of a "complete" exercise, for the licence (null otherwise). */
export const sequenceBeats = (score: Score): number | null =>
  score.context?.sequence?.kind === "complete"
    ? (score.context.sequence.statementBeats ?? null)
    : null;

/** Marks the findings a sequence justifies as information (§3); `beat` is 1-based. */
export function applyLicence<
  X extends { rule: string; severity: Severity | string; beat: number; detail: string },
>(fs: X[], sb: number | null): (X & { licensed?: boolean })[] {
  if (!sb) return fs;
  const ok = licensed(fs, sb);
  return fs.map((f, i) => (ok.has(i) ? { ...f, severity: "info", licensed: true } : f));
}

/** A voice as pulse tokens: a pitch where a note starts, "-" held, "r" rest, "_" empty. */
export function voiceTokens(score: Score, voice: Voice, n: number): Token[] {
  const g = pulseGrid(score);
  const total = (n - 1) * g.pulse + 1;
  const out: Token[] = new Array<Token>(total).fill("_");
  const pulseAt = (o: Rational) => Math.round(toNum(sub(o, g.start)) / toNum(g.unit));
  let prevTied = false;
  for (const e of voice.events) {
    const a = pulseAt(e.onset);
    const b = Math.min(total, Math.max(a + 1, pulseAt(add(e.onset, e.duration))));
    for (let t = a; t < b && t < total; t++) {
      if (e.kind === "slot") out[t] = "_";
      else if (e.kind === "rest") out[t] = "r";
      else out[t] = t === a && !prevTied ? pitchName(e.pitch) : "-";
    }
    prevTied = e.kind === "note" && e.tieToNext;
  }
  return out;
}

const VOICE_ORDER = { 2: ["upper", "lower"], 3: ["upper", "middle", "lower"] } as const;

function finding(
  rule: string,
  severity: Severity,
  b0: number,
  b1: number,
  detail: string,
  span: Finding["span"],
): Finding {
  return {
    id: "",
    ruleId: rule,
    ruleVersion: TONAL_RULE_VERSION,
    severity,
    origin: "style",
    status: "confirmed",
    bars: [b0, b1],
    span,
    message: { key: rule, args: { detail, start: b0, end: b1 } },
  };
}

/** The extra findings of a sequence exercise. */
export function sequenceFindings(score: Score, profile: ResolvedProfile): Finding[] {
  const seq = score.context?.sequence;
  if (!seq || score.frame.kind !== "key") return [];
  const key = keyOf(score.frame);
  const of = severityOf(profile);
  const sev = (rule: string): Severity | null => (of(rule) as Severity | null) ?? null;
  const g = pulseGrid(score);
  const beatUnit = mul(g.unit, rat(g.pulse));
  const beatOnset = (i: number) => add(g.start, mul(beatUnit, rat(i)));
  const spanOf = (voices: Voice[], b0: number, b1: number): Finding["span"] => {
    const lo = beatOnset(b0 - 1);
    const hi = beatOnset(b1);
    const refs: NoteRef[] = [];
    for (const v of voices)
      for (const e of v.events)
        if (
          e.kind === "note" &&
          toNum(e.onset) < toNum(hi) &&
          toNum(add(e.onset, e.duration)) > toNum(lo)
        )
          refs.push({ voiceId: v.id, eventId: e.id });
    return { start: lo, end: hi, notes: refs, voices: voices.map((v) => v.id) };
  };
  const out: Finding[] = [];
  if (seq.kind === "complete") {
    const n = score.context?.basis?.upper.length ?? 0;
    const names = VOICE_ORDER[score.voices.length as 2 | 3];
    if (!names || !seq.model || seq.step === undefined) return [];
    names.forEach((name, vi) => {
      const v = score.voices[vi];
      const model = seq.model?.[name];
      if (!v || !model) return;
      const got = voiceTokens(score, v, n);
      for (const f of patternFindings(
        key,
        name,
        model,
        got,
        seq.step as number,
        g.pulse,
        parsePitch,
      )) {
        const s = sev(f.rule);
        if (s) out.push(finding(f.rule, s, f.beat, f.beat, f.detail, spanOf([v], f.beat, f.beat)));
      }
    });
    return out;
  }
  // answer: the cantus one note a beat, the counterpoint one note a position
  const cantus = score.voices.find((v) => v.role === "cantus");
  const cpt = score.voices.find((v) => v.role === "counterpoint");
  if (!cantus || !cpt) return [];
  const ratio = score.context?.ratio?.[0] ?? 2;
  const cfNotes = cantus.events.filter((e) => e.kind === "note");
  const cpNotes = cpt.events.filter((e) => e.kind === "note");
  if (cpt.events.some((e) => e.kind === "slot")) return []; // judged once the line is written
  const cf: Tone[] = cfNotes.map((e, i) => toneOf((e as { pitch: Pitch }).pitch, i * ratio));
  const cp: Tone[] = cpNotes.map((e, i) => toneOf((e as { pitch: Pitch }).pitch, i));
  const sA = sev("TSQ.ANSWER");
  if (sA)
    for (const b of unanswered(cf, cp, ratio))
      out.push(
        finding("TSQ.ANSWER", sA, b, b, "the cantus has a sequence", spanOf([cantus], b, b)),
      );
  const sL = sev("TSQ.LIMIT");
  if (sL)
    for (const k of overLimit(findSequences(cp))) {
      const b = Math.floor(k / ratio) + 1;
      out.push(finding("TSQ.LIMIT", sL, b, b, "", spanOf([cpt], b, b)));
    }
  return out;
}
