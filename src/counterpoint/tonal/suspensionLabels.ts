/**
 * Labelling the tied notes of a syncopated line (Workbook p.31 A; rulebook-tonal-suspensions.md
 * §2): each tied note is a suspension (S, with its figure), a harmony tone kept (H), an
 * anticipation arriving (A), or unusable (U). The TypeScript twin of tsu_reference.labels and
 * check_labels, on top of the Stage IV checker.
 */
import { dia, midi, type Pitch } from "../../music/pitch";
import { syncBeats, type SyncFinding } from "./fourth";
import type { BeatReading } from "./florid";
import { figure } from "./suspension";

export type TieLabel = "S" | "H" | "A" | "U";

export interface LabelRow {
  /** 1-based beat (cantus note) the tie crosses into. */
  beat: number;
  /** The label shown as the answer. */
  label: TieLabel;
  /** The labels accepted: U too where the tie draws a warning. */
  accept: TieLabel[];
  /** A suspension's figure ("7-6"), else "". */
  figure: string;
  up: boolean;
  /** The Stage IV rules (errors and warnings) at the beat: why U. */
  why: string[];
}

const step = (a: Pitch, b: Pitch): boolean =>
  Math.abs(dia(a) - dia(b)) === 1 && midi(a) !== midi(b);

/** The label of each tied note (beats 2 .. n-1), from the Stage IV reading and findings. */
export function suspensionLabels(
  cf: readonly Pitch[],
  cpt: readonly Pitch[],
  cfPosition: "lower" | "upper",
  reading: readonly (BeatReading | null)[],
  findings: readonly SyncFinding[],
): LabelRow[] {
  const n = cf.length;
  const beats = syncBeats(cpt, n);
  const rows: LabelRow[] = [];
  for (let i = 1; i < n - 1; i++) {
    const [t, a] = beats[i] as [Pitch, Pitch];
    const here = findings.filter(
      (f) => f.beat === i + 1 && (f.severity === "error" || f.severity === "warning"),
    );
    const cur = reading[i] ?? null;
    const prev = reading[i - 1] ?? null;
    const c = cf[i] as Pitch;
    let fig = "";
    let base: TieLabel | null = null;
    if (cur !== null) {
      if (cur.tones[0] !== null) {
        const pb = beats[i - 1] as Pitch[];
        const arriving =
          prev !== null &&
          prev.tones[prev.tones.length - 1] === null &&
          midi(pb[pb.length - 1] as Pitch) === midi(t);
        base = arriving ? "A" : "H";
      } else if (step(t, a) && cur.tones[1] !== null) {
        base = "S";
        fig = cfPosition === "lower" ? figure(c, t, c, a) : figure(t, c, a, c);
      }
    }
    const error = here.some((f) => f.severity === "error");
    const accept: TieLabel[] =
      base === null || error ? ["U"] : here.length ? ([base, "U"] as TieLabel[]).sort() : [base];
    rows.push({
      beat: i + 1,
      label: base === null || error ? "U" : base,
      accept,
      figure: base === "S" ? fig : "",
      up: base === "S" && midi(a) > midi(t),
      why: [...new Set(here.map((f) => f.rule))].sort(),
    });
  }
  return rows;
}

export interface LabelFinding {
  rule: "SU.LABEL" | "SU.FIGURE";
  beat: number;
  detail: string;
}

/** SU.LABEL and SU.FIGURE: the student's labels ("S 7-6", "H", ...) against the rows. */
export function checkLabels(
  rows: readonly LabelRow[],
  student: ReadonlyMap<number, string> | Readonly<Record<number, string>>,
  fragment = false,
): LabelFinding[] {
  const get = (b: number): string =>
    (student instanceof Map ? student.get(b) : (student as Record<number, string>)[b]) ?? "";
  const out: LabelFinding[] = [];
  for (const row of rows) {
    const parts = normaliseLabel(get(row.beat)).split(" ").filter(Boolean);
    const lab = parts[0] ?? "";
    if (lab === "" && fragment) continue;
    if (!(row.accept as string[]).includes(lab))
      out.push({ rule: "SU.LABEL", beat: row.beat, detail: `${lab || "none"} for ${row.label}` });
    else if (lab === "S" && row.figure && parts[1] !== row.figure)
      out.push({
        rule: "SU.FIGURE",
        beat: row.beat,
        detail: `${parts[1] ?? "none"} for ${row.figure}`,
      });
  }
  return out;
}

/** "s7-6", "S 7 6", "S7–6" all read as "S 7-6". */
export function normaliseLabel(s: string): string {
  const m = /^\s*([SHAUshau])\s*(\d+)?\s*[-–\s]?\s*(\d+)?\s*$/.exec(s);
  if (!m) return s.trim();
  const lab = (m[1] as string).toUpperCase();
  return m[2] && m[3] ? `${lab} ${m[2]}-${m[3]}` : lab;
}

/** The label menu of the labelling exercise: the common figures first (p.67), then H, A, U. */
export const LABEL_OPTIONS: readonly { label: string; note?: string }[] = [
  { label: "S 7-6", note: "suspension" },
  { label: "S 4-3", note: "suspension" },
  { label: "S 9-8", note: "suspension" },
  { label: "S 2-3", note: "suspension in the lower voice" },
  { label: "S 4-5", note: "suspension in the lower voice" },
  { label: "S 7-8", note: "rising: a retardation" },
  { label: "S 9-10", note: "rising: a retardation" },
  { label: "S 2-1", note: "suspension" },
  { label: "H", note: "a harmony tone, kept" },
  { label: "A", note: "an anticipation arriving" },
  { label: "U", note: "unusable" },
];
