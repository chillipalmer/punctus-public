/**
 * The cases of Bach practice that depend on where a finding falls (docs/rulebook-bach-practice.md
 * §5): a crossing that lasts one beat (`TN.CROSSING` case "brief", `T3.CROSSING` by the
 * three-voice `crossing_brief` setting), and the leading tone of a mid-phrase dominant in an upper
 * voice (`TN.LT.RESOLUTION` case "inner"); and its harmony settings (§3b, HARMONY_CASES). Every stage's engine reports these at Kennan's
 * severity; this pass then judges them again, so the implied harmony is read the same way under
 * every tonal profile (Q132). A profile without the cases (Kennan's) keeps every severity.
 */
import type { Severity } from "../types";
import type { SeverityOf } from "./rules";

interface Raw {
  rule: string;
  severity: Severity;
  beat: number;
  detail: string;
}

/** Added to a 6/4's detail when its bass is held on one side (the reference's tn.HELD_SIDE). */
export const HELD_SIDE = ", bass held on one side";

/** The harmony rules Bach practice judges its own way: the case a finding falls under. */
const HARMONY_CASES: Readonly<Record<string, (detail: string) => string>> = {
  "TN.HARM.MEDIANT_SIX": () => "not_passing",
  "TN.HARM.SIX_FOUR": (d) => (d.endsWith(HELD_SIDE) ? "held" : "other"),
  "TN.CHROM.TARGET": () => "elsewhere",
  "TN2.HARM.SPLIT": () => "beat",
};

/**
 * The harmony findings at their case's severity, after the reading (so a looser setting never
 * changes which chords are heard). A profile without the cases keeps the rule's severity.
 */
export function harmonyCases<T extends { rule: string; severity: string; detail: string }>(
  findings: readonly T[],
  sev: SeverityOf,
): T[] {
  return findings.flatMap((f): T[] => {
    const kase = HARMONY_CASES[f.rule]?.(f.detail);
    if (kase === undefined) return [f];
    const s = sev(f.rule, kase);
    return s === null ? [] : s === f.severity ? [f] : [{ ...f, severity: s }];
  });
}

/**
 * Two voices: `n` is the number of beats; `inLower(beat, name)` says whether the pitch named
 * (as in the finding's detail, "B4 to G4") is the lower voice's note on that beat.
 */
export function practiceCases<T extends Raw>(
  findings: T[],
  sev: SeverityOf,
  n: number,
  inLower: (beat: number, name: string) => boolean,
): T[] {
  // a case set to "off" (a student's rule change) reads as null while its rule is on
  const brief = sev("TN.CROSSING", "brief");
  const briefOff = brief === null && sev("TN.CROSSING") !== null;
  const inner = sev("TN.LT.RESOLUTION", "inner");
  const innerOff = inner === null && sev("TN.LT.RESOLUTION") !== null;
  const crossed = new Set(findings.filter((f) => f.rule === "TN.CROSSING").map((f) => f.beat));
  return harmonyCases(findings, sev).flatMap((f): T[] => {
    if (f.rule === "TN.CROSSING" && !crossed.has(f.beat - 1) && !crossed.has(f.beat + 1)) {
      if (briefOff) return [];
      if (brief) return [{ ...f, severity: brief }];
    }
    if (f.rule === "TN.LT.RESOLUTION" && freeLeadingTone(f.beat, f.detail, n, inLower)) {
      if (innerOff) return [];
      if (inner) return [{ ...f, severity: inner }];
    }
    return [f];
  });
}

/** A leading tone away from the final cadence (the penultimate beat) and not in the lowest voice. */
export function freeLeadingTone(
  beat: number,
  detail: string,
  n: number,
  inLower: (beat: number, name: string) => boolean,
): boolean {
  const name = detail.split(" to ")[0]?.trim() ?? "";
  return beat !== n - 1 && !inLower(beat, name);
}
