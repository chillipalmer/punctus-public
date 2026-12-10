/**
 * Fifth species on the score model: reads a florid exercise into the bar tokens the
 * fifth-species analysis takes ("x/d"), and turns its findings into the engine's Finding format,
 * pointing at the exact notes. Cantus: one whole note per bar. Counterpoint: any mix of whole,
 * dotted half, half, quarter and eighth notes that fills each bar. A note tied over from the
 * previous note (`tieToNext` on that note) reads as "~"; slots are notes not yet entered.
 */
import { add as addR, rat, type Rational } from "../../music/rational";
import { pitchName, type Pitch } from "../../music/pitch";
import type { MusicEvent, NoteRef, Score, Voice } from "../../model/types";
import type { ResolvedProfile } from "../profiles";
import { SEVERITIES, type AnalysisResult, type Finding } from "../types";
import { NEEDS5 } from "../../feedback/fifth";
import { analyse5, type Ev5 } from "./analyse5";
import { PROFILES5, params5, type Params5 } from "./params";

export interface FifthInput {
  cantus: Voice;
  cpt: Voice;
  cf: (Pitch | null)[];
  /** Tokens "x/d" per bar. */
  bars: string[][];
  cfPosition: "lower" | "upper";
  /** The counterpoint event that starts at this position of the bar (in eighths). */
  eventAt: (bar: number, pos: number) => MusicEvent | undefined;
}

/** Value token of a duration in whole notes, or undefined for one fifth species has not. */
export function valueToken(r: Rational): string | undefined {
  const eighths = (r.n * 8) / r.d;
  return ({ 8: "1", 6: "2.", 4: "2", 2: "4", 1: "8" } as Record<number, string>)[eighths];
}

const floorOf = (r: Rational) => Math.floor(r.n / r.d);
/** Position of an onset within its bar, in eighths (fractional if off the grid). */
export const posOf = (r: Rational) => ((r.n % r.d) / r.d) * 8;

/** Reads a florid exercise, or says why it is not one. */
export function fifthInput(
  score: Score,
): { ok: true; input: FifthInput } | { ok: false; problem: string } {
  const ex = score.context;
  if (!ex) return { ok: false, problem: "free studio work is not analysed" };
  if (score.frame.kind !== "mode")
    return { ok: false, problem: "fifth species needs a modal frame" };
  if (score.voices.length !== 2)
    return { ok: false, problem: "fifth species has exactly two voices" };
  const ci = score.voices.findIndex(
    (v) => v.id === ex.cantusVoiceId || (!ex.cantusVoiceId && v.role === "cantus"),
  );
  const cantus = score.voices[ci];
  const cpt = score.voices[1 - ci];
  if (!cantus || !cpt) return { ok: false, problem: "no cantus voice" };
  const cf = cantus.events.map((e) => (e.kind === "note" ? e.pitch : null));
  const byBar: MusicEvent[][] = Array.from({ length: cf.length }, () => []);
  for (const e of cpt.events) {
    const slot = byBar[floorOf(e.onset)];
    if (!slot) return { ok: false, problem: "the counterpoint is longer than the cantus" };
    const pos = posOf(e.onset);
    if (
      !Number.isInteger(pos) ||
      !valueToken(e.duration) ||
      pos + (e.duration.n * 8) / e.duration.d > 8
    )
      return {
        ok: false,
        problem:
          "each note of the counterpoint is a whole, dotted half, half, quarter or eighth note within its bar",
      };
    slot.push(e);
  }
  const tiedInto = new Set<string>();
  cpt.events.forEach((e, i) => {
    const next = cpt.events[i + 1];
    if (e.kind === "note" && e.tieToNext && next) tiedInto.add(next.id);
  });
  const bars = byBar.map((evs) =>
    evs.map((e) => {
      const x = tiedInto.has(e.id)
        ? "~"
        : e.kind === "note"
          ? pitchName(e.pitch)
          : e.kind === "rest"
            ? "r"
            : "_";
      return `${x}/${valueToken(e.duration) as string}`;
    }),
  );
  return {
    ok: true,
    input: {
      cantus,
      cpt,
      cf,
      bars,
      cfPosition: ci === 1 ? "lower" : "upper",
      eventAt: (bar, pos) => byBar[bar]?.find((e) => posOf(e.onset) === pos),
    },
  };
}

const rank = (s: string) => SEVERITIES.indexOf(s as never);

/** Fifth-species analysis of a score, in the engine's result format. */
export function analyseFifth(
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
  if (!PROFILES5[profile.id])
    return { ...base, unsupported: `the ${profile.id} profile has no fifth-species settings yet` };
  const read = fifthInput(score);
  if (!read.ok) return { ...base, unsupported: read.problem };
  const { cantus, cpt, cf, bars, cfPosition, eventAt } = read.input;
  if (score.frame.kind !== "mode")
    return { ...base, unsupported: "fifth species needs a modal frame" };
  const fragment = score.context?.fragment ?? false;
  const r = analyse5(
    score.frame.final,
    cf,
    bars,
    cfPosition,
    fragment,
    params5(profile.id, profile.species["5"] as Partial<Params5> | undefined),
  );

  const refOf = (e: Ev5): NoteRef | null => {
    const m = eventAt(e.bar, e.pos);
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
      f.rule.startsWith("CP5.MEL.") ||
      f.rule.startsWith("CP5.RHYTHM.") ||
      f.rule.startsWith("CP5.TIE.") ||
      f.rule.startsWith("CP5.EIGHTH.");
    const notes = melodicOnly ? cptRefs : [...cfRefs, ...cptRefs];
    const first = cantus.events[b0 - 1];
    const last = cantus.events[b1 - 1];
    return {
      id: "",
      ruleId: f.rule,
      ruleVersion: "5.4.0",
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
    .map((ruleId) => ({ ruleId, needs: NEEDS5[ruleId] ?? "the complete counterpoint" }));
  return { ...base, findings, deferred };
}

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
