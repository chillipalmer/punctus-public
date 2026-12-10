/**
 * Presentation of an analysis (architecture.md §4): which findings are shown in each mode, the
 * summary line, the marker lanes under the score, and pending checks. Pure, so it is unit-tested.
 */
import type { Analysis } from "../counterpoint/analysis";
import type { Finding, Severity } from "../counterpoint/types";
import type { Score } from "../model/types";
import { EXPLANATIONS } from "./explanations";
import { EXPLANATIONS2 } from "./second";
import { EXPLANATIONS3 } from "./third";
import { EXPLANATIONS4 } from "./fourth";
import { EXPLANATIONS5 } from "./fifth";

export type Mode = "guided" | "traditional";

/** Severities listed as feedback; info findings are notes, shown apart (rulebook §2). */
export const LISTED: readonly Severity[] = ["error", "warning", "suggestion"];

/** Shape and word for each severity, so nothing relies on colour alone. */
export const MARK: Record<Severity, { glyph: string; word: string }> = {
  error: { glyph: "■", word: "Error" },
  warning: { glyph: "▲", word: "Warning" },
  suggestion: { glyph: "●", word: "Suggestion" },
  info: { glyph: "◆", word: "Note" },
};

export interface Summary {
  emptyBars: number;
  complete: boolean;
  counts: Record<Severity, number>;
  /** Complete with no errors: warnings and suggestions do not stop an exercise being correct (AC9). */
  correct: boolean;
}

export function summarise(score: Score, analysis: Analysis): Summary {
  // the line being written: the counterpoint, or the cantus in a compose-a-cantus exercise
  const line =
    score.voices.find((v) => v.role === "counterpoint") ?? score.voices.find((v) => v.editable);
  // a rest is part of the line (the opening rest in second species), not a gap; with three
  // voices both added voices count
  const lines = score.voices.length === 3 ? score.voices.filter((v) => v.editable) : [line];
  const emptyBars = lines.reduce(
    (n, v) => n + (v ? v.events.filter((e) => e.kind === "slot").length : 0),
    0,
  );
  const counts: Record<Severity, number> = { error: 0, warning: 0, suggestion: 0, info: 0 };
  for (const f of analysis.findings) counts[f.severity]++;
  const complete = emptyBars === 0;
  return { emptyBars, complete, counts, correct: complete && counts.error === 0 };
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

/** "2 errors, 1 warning" or "No errors or warnings". */
export function countsText(c: Record<Severity, number>): string {
  const parts = LISTED.filter((s) => c[s] > 0).map((s) => plural(c[s], s));
  return parts.length ? parts.join(", ") : "No errors, warnings or suggestions";
}

/** Packs findings into rows so that no two markers in a row share a bar. */
export function markerRows(findings: readonly Finding[]): Map<string, number> {
  const rows = new Map<string, number>();
  // short spans first, so that the whole-score findings take the lower rows
  const order = [...findings].sort(
    (a, b) => a.bars[1] - a.bars[0] - (b.bars[1] - b.bars[0]) || a.bars[0] - b.bars[0],
  );
  const taken: [number, number][][] = [];
  for (const f of order) {
    let r = 0;
    while (taken[r]?.some(([s, e]) => !(f.bars[1] < s || f.bars[0] > e))) r++;
    (taken[r] ??= []).push([f.bars[0], f.bars[1]]);
    rows.set(f.id, r);
  }
  return rows;
}

export interface PendingGroup {
  needs: string;
  /** What kind of checks wait, in words a student knows. */
  what: string;
  /** "once the last bar is filled". */
  when: string;
  /** The rule names, for anyone who wants the detail. */
  titles: string[];
}

const PENDING_ORDER = [
  "the last bar",
  "the last two bars",
  "the complete counterpoint",
  "the complete cantus",
];
const PENDING_WHAT: Record<string, string> = {
  "the last bar": "the closing interval",
  "the last two bars": "the cadence",
  "the complete counterpoint":
    "checks on the whole line (range, high point, balance of steps and skips, motion and consonances)",
  "the complete cantus": "checks on the whole cantus",
  "every beat": "the harmony (chords, six-fours, the leading tone, opening and cadence)",
  "every note": "the harmony (chords, six-fours, the leading tone, opening and cadence)",
  "all three voices":
    "the close, the cadence, the share of full triads and checks on each whole line",
};

/** Deferred checks grouped by what they wait for (AC10). */
export function pending(analysis: Analysis): PendingGroup[] {
  const groups = new Map<string, string[]>();
  for (const d of analysis.deferred) {
    const t =
      EXPLANATIONS[d.ruleId]?.title ??
      EXPLANATIONS2[d.ruleId]?.title ??
      EXPLANATIONS3[d.ruleId]?.title ??
      EXPLANATIONS4[d.ruleId]?.title ??
      EXPLANATIONS5[d.ruleId]?.title ??
      d.ruleId;
    const list = groups.get(d.needs) ?? [];
    if (!list.includes(t)) list.push(t);
    groups.set(d.needs, list);
  }
  const rank = (n: string) => {
    const i = PENDING_ORDER.indexOf(n);
    return i < 0 ? PENDING_ORDER.length : i;
  };
  return [...groups]
    .sort(([a], [b]) => rank(a) - rank(b))
    .map(([needs, titles]) => ({
      needs,
      what: PENDING_WHAT[needs] ?? titles.join(", "),
      when: needs.startsWith("the complete")
        ? `once ${needs.replace("the complete", "the whole")} is written`
        : `once ${needs} ${/bars|voices/.test(needs) ? "are" : "is"} filled`,
      titles,
    }));
}

/** The note ids each listed finding points at, with the most severe finding per note. */
export function noteMarks(findings: readonly Finding[]): Map<string, Severity> {
  const rank = (s: Severity) => LISTED.indexOf(s);
  const out = new Map<string, Severity>();
  for (const f of findings) {
    if (!LISTED.includes(f.severity)) continue;
    // whole-score findings would ring every note; the marker lane shows them instead
    if (f.bars[1] - f.bars[0] > 3) continue;
    for (const n of f.span.notes) {
      const had = out.get(n.eventId);
      if (!had || rank(f.severity) < rank(had)) out.set(n.eventId, f.severity);
    }
  }
  return out;
}
