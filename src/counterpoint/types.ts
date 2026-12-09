/**
 * The rule contract and the finding format (architecture.md §3, data model §3–4).
 * Rules never choose a severity: they return a case tag, and the profile maps it.
 */
import type { Rational } from "../music/rational";
import type { NoteRef, ProfileRef, VoiceId } from "../model/types";
import type { AnalysisContext } from "./context";
import type { Params } from "./params";

export type Severity = "error" | "warning" | "suggestion" | "info";
export const SEVERITIES: readonly Severity[] = ["error", "warning", "suggestion", "info"];

export type RuleId = string;
export type Window =
  "structure" | "local-vertical" | "local-pair" | "local-melodic" | "anchored" | "global";

/** What a rule returns: bars are 1-based and inclusive. */
export interface RawFinding {
  bars: readonly [number, number];
  /** Selects the severity when the profile maps cases (e.g. "cantus" → info). */
  case?: string;
  /** Set where a profile parameter gives this finding's severity (e.g. major_sixth_up). */
  severity?: Severity;
  detail?: string;
}

export interface Rule {
  id: RuleId;
  version: string;
  window: Window;
  /** Which voice's notes the finding points at. */
  voices: "both" | "counterpoint" | "cantus";
  /** Which analyses run the rule. Shared melodic rules run in both. */
  scope: readonly ("counterpoint" | "cantus")[];
  /** Lesson rules are switched on by the exercise, never by the profile (data model §2.7). */
  origin: "style" | "lesson";
  /** Cases the rule can return; the profile gives each a severity. Omitted: one case. */
  cases?: readonly string[];
  /** False: the rule does not apply to this input at all (e.g. anchored rules in a fragment). */
  applies?: (ctx: AnalysisContext) => boolean;
  /** Non-null: the window is not filled yet; the text says what it waits for. */
  deferred?: (ctx: AnalysisContext) => string | null;
  /** `rules` is the profile's rule settings, for the few rules that defer to another (Gran profile). */
  evaluate: (
    ctx: AnalysisContext,
    params: Params,
    rules?: Readonly<Record<string, { enabled?: boolean; severity?: string }>>,
  ) => RawFinding[];
}

export interface Finding {
  /** Deterministic: rule and span, so the UI can keep focus across re-analysis. */
  id: string;
  ruleId: RuleId;
  ruleVersion: string;
  severity: Severity;
  origin: "style" | "lesson";
  status: "confirmed" | "provisional";
  bars: readonly [number, number];
  span: { start: Rational; end: Rational; notes: NoteRef[]; voices: VoiceId[] };
  case?: string;
  message: { key: string; args: Record<string, string | number> };
}

export interface Deferred {
  ruleId: RuleId;
  needs: string;
}

export interface AnalysisResult {
  engineVersion: string;
  profile: ProfileRef;
  findings: Finding[];
  deferred: Deferred[];
}
