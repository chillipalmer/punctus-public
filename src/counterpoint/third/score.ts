/**
 * Third species on the score model: reads a 4:1 exercise into the bar tokens the third-species
 * analysis takes, and turns its findings into the engine's Finding format, pointing at the exact
 * notes. Cantus: one whole note per bar. Counterpoint: per bar four quarters (the first ones in
 * bar 1 may be rests), or one whole note in the last bar, or, where the profile allows it, two
 * half notes or a whole note in the second-last bar; slots are notes not yet entered.
 */
import { add as addR, rat, type Rational } from "../../music/rational";
import { pitchName, type Pitch } from "../../music/pitch";
import type { MusicEvent, NoteRef, Score, Voice } from "../../model/types";
import type { ResolvedProfile } from "../profiles";
import { SEVERITIES, type AnalysisResult, type Finding } from "../types";
import { analyse3, type Ev3 } from "./analyse3";
import { PROFILES3, params3, type Params3 } from "./params";

export interface ThirdInput {
  cantus: Voice;
  cpt: Voice;
  cf: (Pitch | null)[];
  bars: string[][];
  cfPosition: "lower" | "upper";
  /** The counterpoint event that starts at this quarter of the bar. */
  eventAt: (bar: number, beat: number) => MusicEvent | undefined;
}

const floorOf = (r: Rational) => Math.floor(r.n / r.d);
/** The quarter of its bar an onset falls on (0–3). */
const quarterOf = (r: Rational) => Math.round(((r.n % r.d) / r.d) * 4);
const is = (r: Rational, n: number, d: number) => r.n * d === n * r.d;

/** Reads a 4:1 exercise, or says why it is not one. */
export function thirdInput(
  score: Score,
): { ok: true; input: ThirdInput } | { ok: false; problem: string } {
  const ex = score.context;
  if (!ex) return { ok: false, problem: "free studio work is not analysed" };
  if (score.frame.kind !== "mode")
    return { ok: false, problem: "third species needs a modal frame" };
  if (score.voices.length !== 2)
    return { ok: false, problem: "third species has exactly two voices" };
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
    const slot = byBar[floorOf(e.onset)];
    if (!slot) return { ok: false, problem: "the counterpoint is longer than the cantus" };
    slot.push(e);
  }
  const shapeOk = (evs: MusicEvent[]) =>
    (evs.length === 4 && evs.every((e) => is(e.duration, 1, 4))) ||
    (evs.length === 2 && evs.every((e) => is(e.duration, 1, 2))) ||
    (evs.length === 1 && !!evs[0] && is(evs[0].duration, 1, 1));
  if (byBar.some((evs) => !shapeOk(evs)))
    return {
      ok: false,
      problem: "each bar of the counterpoint holds four quarters, two half notes or one whole note",
    };
  const bars = byBar.map((evs) =>
    evs.map((e) => (e.kind === "note" ? pitchName(e.pitch) : e.kind === "rest" ? "r" : "_")),
  );
  return {
    ok: true,
    input: {
      cantus,
      cpt,
      cf,
      bars,
      cfPosition: ci === 1 ? "lower" : "upper",
      eventAt: (bar, beat) => byBar[bar]?.find((e) => quarterOf(e.onset) === beat),
    },
  };
}

const rank = (s: string) => SEVERITIES.indexOf(s as never);

/** Third-species analysis of a score, in the engine's result format. */
export function analyseThird(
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
  if (!PROFILES3[profile.id])
    return { ...base, unsupported: `the ${profile.id} profile has no third-species settings yet` };
  const read = thirdInput(score);
  if (!read.ok) return { ...base, unsupported: read.problem };
  const { cantus, cpt, cf, bars, cfPosition, eventAt } = read.input;
  if (score.frame.kind !== "mode")
    return { ...base, unsupported: "third species needs a modal frame" };
  const fragment = score.context?.fragment ?? false;
  const r = analyse3(
    score.frame.final,
    cf,
    bars,
    cfPosition,
    fragment,
    params3(profile.id, profile.species["3"] as Partial<Params3> | undefined),
  );

  const refOf = (e: Ev3): NoteRef | null => {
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
      f.rule.startsWith("CP3.MEL.") ||
      f.rule.startsWith("CP3.RHYTHM.");
    const notes = melodicOnly ? cptRefs : [...cfRefs, ...cptRefs];
    const first = cantus.events[b0 - 1];
    const last = cantus.events[b1 - 1];
    return {
      id: "",
      ruleId: f.rule,
      ruleVersion: "3.4.0",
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
  "CP3.OPEN.INTERVAL": "the first note",
  "CP1.CLOSE.INTERVAL": "the last bar",
  "CP1.CAD.PENULT_INTERVAL": "the last two bars",
  "CP1.CAD.APPROACH": "the last two bars",
  "CP1.CAD.LEADING_TONE": "the last two bars",
  "CP3.VERT.WEAK_DISSONANCE": "the next note",
  "CP3.VERT.THIRD_BEAT": "the next note",
  "CP3.PERFECT.NEAR": "the next note",
  "CP3.MEL.LOWER_THIRD_RECOVERY": "the next note",
};

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
