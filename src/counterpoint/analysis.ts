/**
 * The analysis layer (architecture.md §3–4): builds the context once, runs the enabled rules,
 * adds severity from the profile, and sorts findings deterministically.
 */
import { add } from "../music/rational";
import type { NoteRef, Score } from "../model/types";
import { buildContext, type AnalysisContext } from "./context";
import { resolveProfile, type ResolvedProfile } from "./profiles";
import { RULES } from "./rules";
import { analyseSecond } from "./second/score";
import { analyseThird } from "./third/score";
import { analyseFourth } from "./fourth/score";
import { analyseFifth } from "./fifth/score";
import {
  SEVERITIES,
  type AnalysisResult,
  type Deferred,
  type Finding,
  type RawFinding,
  type Rule,
  type Severity,
} from "./types";

export const ENGINE_VERSION = "0.1.0";

export interface AnalyseOptions {
  /** Use this resolved profile instead of the score's own reference. */
  profile?: ResolvedProfile;
  rules?: readonly Rule[];
}

export interface Analysis extends AnalysisResult {
  /** Set when the score is not something this engine analyses yet; nothing else is reported. */
  unsupported?: string;
}

function severityFor(rule: Rule, raw: RawFinding, profile: ResolvedProfile): Severity | null {
  const s = profile.rules[rule.id];
  if (!s?.enabled) return null;
  if (raw.case !== undefined) {
    const c = s.cases?.[raw.case];
    if (!c)
      throw new Error(`Profile ${profile.id} has no severity for ${rule.id} case ${raw.case}`);
    return c;
  }
  if (!s.severity) throw new Error(`Profile ${profile.id} has no severity for ${rule.id}`);
  return s.severity;
}

function span(
  ctx: AnalysisContext,
  rule: Rule,
  [b0, b1]: readonly [number, number],
): Finding["span"] {
  const voices = [
    ...(rule.voices !== "counterpoint" ? [ctx.cantusVoice] : []),
    ...(rule.voices !== "cantus" && ctx.cptVoice ? [ctx.cptVoice] : []),
  ];
  const ref = voices[0] ?? ctx.cantusVoice;
  const first = ref.events[b0 - 1];
  const last = ref.events[b1 - 1];
  if (!first || !last) throw new Error(`${rule.id} reported bars ${b0}-${b1} outside the score`);
  const notes: NoteRef[] = [];
  for (const v of voices)
    for (let b = b0; b <= b1; b++) {
      const e = v.events[b - 1];
      if (e?.kind === "note") notes.push({ voiceId: v.id, eventId: e.id });
    }
  return {
    start: first.onset,
    end: add(last.onset, last.duration),
    notes,
    voices: voices.map((v) => v.id),
  };
}

const rank = (s: Severity) => SEVERITIES.indexOf(s);

export function analyse(score: Score, options: AnalyseOptions = {}): Analysis {
  const profile = options.profile ?? resolveProfile(score.profile);
  const base = {
    engineVersion: ENGINE_VERSION,
    profile: { id: profile.id, version: profile.version },
    findings: [],
    deferred: [],
  };
  if (score.context?.species === 2) return analyseSecond(score, profile, ENGINE_VERSION);
  if (score.context?.species === 3) return analyseThird(score, profile, ENGINE_VERSION);
  if (score.context?.species === 4) return analyseFourth(score, profile, ENGINE_VERSION);
  if (score.context?.species === 5) return analyseFifth(score, profile, ENGINE_VERSION);
  const built = buildContext(score);
  if (!built.ok) return { ...base, unsupported: built.problem };
  const ctx = built.ctx;
  const findings: Finding[] = [];
  const deferred: Deferred[] = [];
  for (const rule of options.rules ?? RULES) {
    if (!rule.scope.includes(ctx.kind)) continue;
    const isLesson = rule.origin === "lesson";
    // lesson rules are switched on by the exercise; the profile still gives their severity
    if (!isLesson && !profile.rules[rule.id]?.enabled) continue;
    if (rule.applies && !rule.applies(ctx)) continue;
    const waits = rule.deferred?.(ctx) ?? null;
    if (waits !== null) {
      deferred.push({ ruleId: rule.id, needs: waits });
      continue;
    }
    for (const raw of rule.evaluate(ctx, profile.params)) {
      const severity = isLesson
        ? (profile.rules[rule.id]?.severity ?? "error")
        : severityFor(rule, raw, profile);
      if (!severity) continue;
      findings.push({
        id: "",
        ruleId: rule.id,
        ruleVersion: rule.version,
        severity,
        origin: rule.origin,
        status: "confirmed",
        bars: raw.bars,
        span: span(ctx, rule, raw.bars),
        ...(raw.case === undefined ? {} : { case: raw.case }),
        message: {
          key: rule.id,
          args: { detail: raw.detail ?? "", start: raw.bars[0], end: raw.bars[1] },
        },
      });
    }
  }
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
  deferred.sort((a, b) => a.ruleId.localeCompare(b.ruleId));
  return { ...base, findings, deferred };
}
