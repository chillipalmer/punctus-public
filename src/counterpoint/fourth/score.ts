/**
 * Fourth species on the score model: reads a syncopated exercise into the bar tokens the
 * fourth-species analysis takes, and turns its findings into the engine's Finding format,
 * pointing at the exact notes. Cantus: one whole note per bar. Counterpoint: two half notes per
 * bar (the first in bar 1 may be a rest), one whole note in the last bar, or, where the profile
 * allows it, a whole note in the second-last bar. A note tied over from the previous note
 * (`tieToNext` on that note) reads as "~"; slots are notes not yet entered.
 */
import { add as addR, rat, type Rational } from "../../music/rational";
import { pitchName, type Pitch } from "../../music/pitch";
import type { MusicEvent, NoteRef, Score, Voice } from "../../model/types";
import type { ResolvedProfile } from "../profiles";
import { SEVERITIES, type AnalysisResult, type Finding } from "../types";
import { NEEDS4 } from "../../feedback/fourth";
import { analyse4, type Ev4 } from "./analyse4";
import { PROFILES4, params4, type Params4 } from "./params";

export interface FourthInput {
  cantus: Voice;
  cpt: Voice;
  cf: (Pitch | null)[];
  bars: string[][];
  cfPosition: "lower" | "upper";
  /** The counterpoint event that starts at this half of the bar (0 or 1). */
  eventAt: (bar: number, beat: number) => MusicEvent | undefined;
}

const floorOf = (r: Rational) => Math.floor(r.n / r.d);
const halfOf = (r: Rational) => Math.round(((r.n % r.d) / r.d) * 2);
const is = (r: Rational, n: number, d: number) => r.n * d === n * r.d;

/** Reads a syncopated exercise, or says why it is not one. */
export function fourthInput(
  score: Score,
): { ok: true; input: FourthInput } | { ok: false; problem: string } {
  const ex = score.context;
  if (!ex) return { ok: false, problem: "free studio work is not analysed" };
  if (score.frame.kind !== "mode")
    return { ok: false, problem: "fourth species needs a modal frame" };
  if (score.voices.length !== 2)
    return { ok: false, problem: "fourth species has exactly two voices" };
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
    (evs.length === 2 && evs.every((e) => is(e.duration, 1, 2))) ||
    (evs.length === 1 && !!evs[0] && is(evs[0].duration, 1, 1));
  if (byBar.some((evs) => !shapeOk(evs)))
    return {
      ok: false,
      problem: "each bar of the counterpoint holds two half notes or one whole note",
    };
  const tiedInto = new Set<string>();
  cpt.events.forEach((e, i) => {
    const next = cpt.events[i + 1];
    if (e.kind === "note" && e.tieToNext && next) tiedInto.add(next.id);
  });
  const bars = byBar.map((evs) =>
    evs.map((e) =>
      tiedInto.has(e.id)
        ? "~"
        : e.kind === "note"
          ? pitchName(e.pitch)
          : e.kind === "rest"
            ? "r"
            : "_",
    ),
  );
  return {
    ok: true,
    input: {
      cantus,
      cpt,
      cf,
      bars,
      cfPosition: ci === 1 ? "lower" : "upper",
      eventAt: (bar, beat) => byBar[bar]?.find((e) => halfOf(e.onset) === beat),
    },
  };
}

const rank = (s: string) => SEVERITIES.indexOf(s as never);

/** Fourth-species analysis of a score, in the engine's result format. */
export function analyseFourth(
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
  if (!PROFILES4[profile.id])
    return { ...base, unsupported: `the ${profile.id} profile has no fourth-species settings yet` };
  const read = fourthInput(score);
  if (!read.ok) return { ...base, unsupported: read.problem };
  const { cantus, cpt, cf, bars, cfPosition, eventAt } = read.input;
  if (score.frame.kind !== "mode")
    return { ...base, unsupported: "fourth species needs a modal frame" };
  const fragment = score.context?.fragment ?? false;
  const r = analyse4(
    score.frame.final,
    cf,
    bars,
    cfPosition,
    fragment,
    params4(profile.id, profile.species["4"] as Partial<Params4> | undefined),
  );

  const refOf = (e: Ev4): NoteRef | null => {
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
      f.rule.startsWith("CP4.MEL.") ||
      f.rule.startsWith("CP4.RHYTHM.") ||
      f.rule.startsWith("CP4.SYNC.");
    const notes = melodicOnly ? cptRefs : [...cfRefs, ...cptRefs];
    const first = cantus.events[b0 - 1];
    const last = cantus.events[b1 - 1];
    return {
      id: "",
      ruleId: f.rule,
      ruleVersion: "4.3.0",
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
    .map((ruleId) => ({ ruleId, needs: NEEDS4[ruleId] ?? "the complete counterpoint" }));
  return { ...base, findings, deferred };
}

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
