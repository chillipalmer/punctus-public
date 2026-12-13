/**
 * The analysis layer (architecture.md §3–4): builds the context once, runs the enabled rules,
 * adds severity from the profile, and sorts findings deterministically.
 */
import { add, rat } from "../music/rational";
import type { NoteRef, Score } from "../model/types";
import { buildContext, type AnalysisContext } from "./context";
import { resolveProfile, type ResolvedProfile } from "./profiles";
import { RULES } from "./rules";
import { analyseSecond } from "./second/score";
import { analyseThird } from "./third/score";
import { analyseFourth } from "./fourth/score";
import { analyseFifth } from "./fifth/score";
import { analyseTonalScore, isTonal, numerals } from "./tonal/score";
import { analyseFloridScore, isFlorid } from "./tonal/floridScore";
import { analyseSyncScore, isSync } from "./tonal/fourthScore";
import { analyseDividedScore, isDivided } from "./tonal/dividedScore";
import { analyseRhythmScore, isRhythm } from "./tonal/rhythmScore";
import { analyseMelodyScore, isMelody } from "./tonal/melodyScore";
import { sequenceFindings } from "./tonal/sequenceScore";
import { taskFindings } from "./tonal/taskVariety";
import { checkBasis, parseLine, readBasis } from "./tonal/basis";
import { analyseThreeScore, isThree, numerals3 } from "./three/score";
import { analyseFourScore, isFour } from "./four/score";
import { analyseKennan3Score, isKennan3 } from "./three/kennanScore";
import {
  checkElaboration,
  checkReduction,
  linkOf,
  LINK_VERSION,
  REDUCTION_NOTES,
  type LinkFinding,
} from "./link";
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
  /**
   * A tonal exercise: the implied harmony per beat as Roman numerals (rulebook-tonal.md §2),
   * "?" where a filled beat has no reading, null where it is not filled.
   */
  harmony?: (string | null)[];
}

function severityFor(rule: Rule, raw: RawFinding, profile: ResolvedProfile): Severity | null {
  const s = profile.rules[rule.id];
  if (!s?.enabled) return null;
  if (raw.severity !== undefined) return raw.severity;
  if (raw.case !== undefined) {
    const c = s.cases?.[raw.case];
    if (!c)
      throw new Error(`Profile ${profile.id} has no severity for ${rule.id} case ${raw.case}`);
    return c === "off" ? null : c;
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

/**
 * The analysis of a score: its species' rules, and for an exercise that links the species
 * (link.ts) the frame checks too. In a reduce exercise the student writes a frame, not a
 * counterpoint of their own, so only what the first-species rules on perfect consonances say
 * about it is shown, as notes (REDUCTION_NOTES), and nothing is pending.
 */
export function analyse(score: Score, options: AnalyseOptions = {}): Analysis {
  const r = analyseSpecies(score, options);
  const link = linkOf(score);
  if (!link || r.unsupported) return r;
  const reduce = link.id === "link.passage";
  // a tonal reduce (rulebook-tonal-drills.md §2): the basis of a Kennan florid line, and the
  // chords it carries; the harmony shown is the passage's
  const tonal = link.id === "link.passage" ? link.params.tonal : undefined;
  const rows =
    tonal && link.id === "link.passage"
      ? readBasis(
          score,
          tonal.stage,
          parseLine(link.params.cpt),
          options.profile ?? resolveProfile(score.profile),
        )
      : null;
  const raw = tonal
    ? rows
      ? checkBasis(score, rows)
      : []
    : reduce
      ? checkReduction(score, link)
      : checkElaboration(score, link);
  const species = reduce
    ? r.findings
        .filter((f) => REDUCTION_NOTES(f.ruleId))
        .map((f) => ({ ...f, severity: "info" as const }))
    : r.findings;
  const findings = [...species, ...raw.map((x) => linkFinding(score, x))];
  sortAndName(findings);
  return {
    ...r,
    findings,
    deferred: reduce ? [] : r.deferred,
    ...(rows ? { harmony: rows.map((b) => b.label) } : {}),
  };
}

function linkFinding(score: Score, x: LinkFinding): Finding {
  const cantus = score.voices.find((v) => v.role === "cantus");
  const cpt = score.voices.find((v) => v.role === "counterpoint");
  const cf = cantus?.events[x.bar - 1];
  return {
    id: "",
    ruleId: x.rule,
    ruleVersion: LINK_VERSION,
    severity: "error",
    origin: "lesson",
    status: "confirmed",
    bars: [x.bar, x.bar],
    case: x.case,
    span: {
      start: cf?.onset ?? rat(x.bar - 1),
      end: cf ? add(cf.onset, cf.duration) : rat(x.bar),
      notes: [
        ...(cantus && cf ? [{ voiceId: cantus.id, eventId: cf.id }] : []),
        ...(cpt ? x.events.map((eventId) => ({ voiceId: cpt.id, eventId })) : []),
      ],
      voices: [cantus?.id, cpt?.id].filter((v): v is string => v !== undefined),
    },
    message: { key: x.rule, args: { detail: x.detail, start: x.bar, end: x.bar } },
  };
}

/** Deterministic order and ids (architecture.md §3): by bar, severity, rule, then detail. */
function sortAndName(findings: Finding[]) {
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
}

function analyseSpecies(score: Score, options: AnalyseOptions): Analysis {
  const profile = options.profile ?? resolveProfile(score.profile);
  const base = {
    engineVersion: ENGINE_VERSION,
    profile: { id: profile.id, version: profile.version },
    findings: [],
    deferred: [],
  };
  if (isFour(score)) {
    const t = analyseFourScore(score, profile);
    if (t.unsupported) return { ...base, unsupported: t.unsupported };
    sortAndName(t.findings);
    return { ...base, findings: t.findings, deferred: t.deferred };
  }
  if (isThree(score)) {
    const t = isKennan3(score)
      ? analyseKennan3Score(score, profile)
      : analyseThreeScore(score, profile);
    if (t.unsupported) return { ...base, unsupported: t.unsupported };
    t.findings.push(...sequenceFindings(score, profile));
    sortAndName(t.findings);
    return {
      ...base,
      findings: t.findings,
      deferred: t.deferred,
      ...(score.frame.kind === "key" ? { harmony: numerals3(t.reading, t.have) } : {}),
    };
  }
  if (isMelody(score)) {
    const t = analyseMelodyScore(score, profile);
    if (t.unsupported) return { ...base, unsupported: t.unsupported };
    sortAndName(t.findings);
    return { ...base, findings: t.findings, deferred: t.deferred, harmony: t.harmony };
  }
  if (isDivided(score) || isRhythm(score)) {
    const t = isRhythm(score)
      ? analyseRhythmScore(score, profile)
      : analyseDividedScore(score, profile);
    if (t.unsupported) return { ...base, unsupported: t.unsupported };
    t.findings.push(...sequenceFindings(score, profile));
    sortAndName(t.findings);
    return {
      ...base,
      findings: t.findings,
      deferred: t.deferred,
      harmony: numerals(t.reading, t.have),
    };
  }
  if (isFlorid(score) || isSync(score)) {
    const t = isSync(score) ? analyseSyncScore(score, profile) : analyseFloridScore(score, profile);
    if (t.unsupported) return { ...base, unsupported: t.unsupported };
    t.findings.push(...sequenceFindings(score, profile));
    const labels = "labels" in t ? t.labels : undefined;
    const harmony = labels ?? numerals(t.reading, t.have);
    t.findings.push(...taskFindings(score, profile, harmony));
    sortAndName(t.findings);
    return { ...base, findings: t.findings, deferred: t.deferred, harmony };
  }
  if (score.context?.species === 2) return analyseSecond(score, profile, ENGINE_VERSION);
  if (score.context?.species === 3) return analyseThird(score, profile, ENGINE_VERSION);
  if (score.context?.species === 4) return analyseFourth(score, profile, ENGINE_VERSION);
  if (score.context?.species === 5) return analyseFifth(score, profile, ENGINE_VERSION);
  if (score.frame.kind === "mode" && profile.rules["TN.VERT.DISSONANT"])
    return {
      ...base,
      unsupported:
        "this exercise is modal, and the Tonal (Kennan) rules judge major and minor keys: choose one of their exercises",
    };
  if (isTonal(score)) {
    const t = analyseTonalScore(score, profile);
    if (t.unsupported) return { ...base, unsupported: t.unsupported };
    const built = buildContext(score);
    const have = built.ok ? built.ctx.have : [];
    // a modulating exercise is read only once complete (rulebook-tonal-modulation.md §8)
    const harmony =
      t.labels ?? (score.context?.keys ? have.map(() => null) : numerals(t.reading, have));
    t.findings.push(...taskFindings(score, profile, harmony));
    sortAndName(t.findings);
    return { ...base, findings: t.findings, deferred: t.deferred, harmony };
  }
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
    for (const raw of rule.evaluate(ctx, profile.params, profile.rules)) {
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
  sortAndName(findings);
  deferred.sort((a, b) => a.ruleId.localeCompare(b.ruleId));
  return { ...base, findings, deferred };
}
