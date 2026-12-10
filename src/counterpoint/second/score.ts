/**
 * Second species on the score model: reads a 2:1 exercise into the bar tokens the second-species
 * analysis takes, and turns its findings into the engine's Finding format, pointing at the exact
 * notes. Cantus: one whole note per bar. Counterpoint: per bar two half notes, the opening half
 * rest, or one whole note (the last bar, and where the profile allows it); slots are notes not
 * yet entered.
 */
import { add as addR, rat, type Rational } from "../../music/rational";
import { pitchName, type Pitch } from "../../music/pitch";
import type { MusicEvent, NoteRef, Score, Voice } from "../../model/types";
import type { ResolvedProfile } from "../profiles";
import { SEVERITIES, type AnalysisResult, type Finding } from "../types";
import { analyse2, type Ev2 } from "./analyse2";
import { PROFILES2, params2, type Params2 } from "./params";
import { isTernary, isThird } from "../../model/ternary";

export interface SecondInput {
  cantus: Voice;
  cpt: Voice;
  cf: (Pitch | null)[];
  bars: string[][];
  cfPosition: "lower" | "upper";
  /** The counterpoint event at each (bar, beat); beat 0 also holds a whole note. */
  eventAt: (bar: number, beat: 0 | 1 | 2) => MusicEvent | undefined;
  /** Half notes per bar: 2, or 3 in ternary 3:1 (rulebook §8). */
  beats: 2 | 3;
}

const floorOf = (r: Rational) => Math.floor(r.n / r.d);
const isHalf = (r: Rational) => r.n * 2 === r.d;

/** Reads a 2:1 exercise, or says why it is not one. */
export function secondInput(
  score: Score,
): { ok: true; input: SecondInput } | { ok: false; problem: string } {
  const ex = score.context;
  if (!ex) return { ok: false, problem: "free studio work is not analysed" };
  if (score.frame.kind !== "mode")
    return { ok: false, problem: "second species needs a modal frame" };
  if (score.voices.length !== 2)
    return { ok: false, problem: "second species has exactly two voices" };
  const ci = score.voices.findIndex(
    (v) => v.id === ex.cantusVoiceId || (!ex.cantusVoiceId && v.role === "cantus"),
  );
  const cantus = score.voices[ci];
  const cpt = score.voices[1 - ci];
  if (!cantus || !cpt) return { ok: false, problem: "no cantus voice" };
  const cf = cantus.events.map((e) => (e.kind === "note" ? e.pitch : null));
  const n = cf.length;
  const byBar: MusicEvent[][] = Array.from({ length: n }, () => []);
  for (const e of cpt.events) {
    const b = floorOf(e.onset);
    const slot = byBar[b];
    if (!slot) return { ok: false, problem: "the counterpoint is longer than the cantus" };
    slot.push(e);
  }
  const bars = byBar.map((evs) =>
    evs.map((e) => (e.kind === "note" ? pitchName(e.pitch) : e.kind === "rest" ? "r" : "_")),
  );
  const beats = isTernary(score) ? 3 : 2;
  const fits = beats === 3 ? isThird : isHalf;
  if (
    byBar.some(
      (evs) =>
        evs.length === 0 ||
        evs.length > beats ||
        (evs.length > 1 && !evs.every((e) => fits(e.duration))),
    )
  )
    return {
      ok: false,
      problem:
        beats === 3
          ? "each bar of the counterpoint holds three half notes or one dotted whole note"
          : "each bar of the counterpoint holds two half notes or one whole note",
    };
  return {
    ok: true,
    input: {
      cantus,
      cpt,
      cf,
      bars,
      cfPosition: ci === 1 ? "lower" : "upper",
      eventAt: (bar, beat) => byBar[bar]?.[beat],
      beats,
    },
  };
}

const rank = (s: string) => SEVERITIES.indexOf(s as never);

/** Second-species analysis of a score, in the engine's result format. */
export function analyseSecond(
  score: Score,
  profile: ResolvedProfile,
  engineVersion: string,
): AnalysisResult & { unsupported?: string } {
  const base = {
    engineVersion,
    profile: { id: profile.id, version: profile.version },
    findings: [] as Finding[],
    deferred: [] as { ruleId: string; needs: string }[],
  };
  if (!PROFILES2[profile.id])
    return { ...base, unsupported: `the ${profile.id} profile has no second-species settings yet` };
  const read = secondInput(score);
  if (!read.ok) return { ...base, unsupported: read.problem };
  const { cantus, cpt, cf, bars, cfPosition, eventAt, beats } = read.input;
  if (score.frame.kind !== "mode")
    return { ...base, unsupported: "second species needs a modal frame" };
  const fragment = score.context?.fragment ?? false;
  const r = analyse2(
    score.frame.final,
    cf,
    bars,
    cfPosition,
    fragment,
    params2(profile.id, profile.species["2"] as Partial<Params2> | undefined),
    beats,
  );

  const refOf = (e: Ev2): NoteRef | null => {
    const m = eventAt(e.bar, e.beat);
    return m ? { voiceId: cpt.id, eventId: m.id } : null;
  };
  const findings: Finding[] = r.findings.map((f) => {
    const [b0, b1] = f.bars;
    const cptRefs = f.events.flatMap((e) => refOf(e) ?? []);
    const cfBars = f.events.length
      ? [...new Set(f.events.map((e) => e.bar))]
      : range(b0 - 1, b1 - 1);
    const cfRefs = cfBars.flatMap((b) => {
      const e = cantus.events[b];
      return e?.kind === "note" ? [{ voiceId: cantus.id, eventId: e.id }] : [];
    });
    const melodicOnly =
      f.rule.startsWith("MEL.") ||
      f.rule.startsWith("CP2.MEL.") ||
      f.rule.startsWith("CP2.RHYTHM.");
    const notes = melodicOnly ? cptRefs : [...cfRefs, ...cptRefs];
    const first = cantus.events[b0 - 1];
    const last = cantus.events[b1 - 1];
    return {
      id: "",
      ruleId: f.rule,
      ruleVersion: "2.5.0",
      severity: f.severity,
      origin: "style",
      status: "confirmed",
      bars: f.bars,
      span: {
        start: first ? first.onset : rat(0),
        end: last ? addR(last.onset, last.duration) : rat(0),
        notes,
        voices: melodicOnly ? [cpt.id] : [cantus.id, cpt.id],
      },
      message: { key: f.rule, args: { detail: f.detail, start: b0, end: b1 } },
    };
  });
  findings.sort(
    (a, b) =>
      a.bars[0] - b.bars[0] ||
      rank(a.severity) - rank(b.severity) ||
      a.ruleId.localeCompare(b.ruleId) ||
      a.bars[1] - b.bars[1] ||
      String(a.message.args.detail).localeCompare(String(b.message.args.detail)),
  );
  const seen = new Map<string, number>();
  for (const f of findings) {
    const key = `${f.ruleId}@${f.bars[0]}-${f.bars[1]}`;
    const k = seen.get(key) ?? 0;
    seen.set(key, k + 1);
    f.id = k === 0 ? key : `${key}#${k + 1}`;
  }
  const deferred = [...r.deferred]
    .sort()
    .map((ruleId) => ({ ruleId, needs: NEEDS[ruleId] ?? "the complete counterpoint" }));
  return { ...base, findings, deferred };
}

/** What each deferred rule waits for, in the words the feedback panel uses. */
const NEEDS: Readonly<Record<string, string>> = {
  "CP2.OPEN.INTERVAL": "the first note",
  "CP1.CLOSE.INTERVAL": "the last bar",
  "CP1.CAD.PENULT_INTERVAL": "the last two bars",
  "CP1.CAD.APPROACH": "the last two bars",
  "CP1.CAD.LEADING_TONE": "the last two bars",
  "CP2.VERT.WEAK_DISSONANCE": "the next note",
  "CP2.UNISON.WEAK_EXIT": "the next note",
  "CP2.PERFECT.ACCENTED": "the next note",
};

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
