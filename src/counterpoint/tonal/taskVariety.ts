/**
 * Task variety in the tonal stages (docs/rulebook-tonal-task-variety.md): what Kennan's Workbook
 * formats ask on top of a stage checker. TV.ELABORATE.FRAME: a florid line written from a 1:1
 * still carries each 1:1 note as its beat's basis (§2). TV.MARKED.ALTERED: a marked beat is read
 * as an altered chord (§4). The fermata of a chorale tune is handled in rhythm.ts (§5).
 * Executable twin: tools/ttv_reference.py.
 */
import { add, rat, toNumber as toNum } from "../../music/rational";
import { parsePitch, pitchName, type Pitch } from "../../music/pitch";
import type { Score } from "../../model/types";
import type { ResolvedProfile } from "../profiles";
import type { Finding, Severity } from "../types";
import { readBasis, type BasisStage } from "./basis";
import { floridParts, floridRatio, isFlorid } from "./floridScore";
import { severityOf, TONAL_RULE_VERSION } from "./score";

/** The rules this module adds (rulebook-tonal-task-variety.md), for the profile registry. */
export const TASK_RULES: Readonly<Record<string, null>> = {
  "TV.ELABORATE.FRAME": null,
  "TV.MARKED.ALTERED": null,
};

/** An altered harmony (rulebook-tonal-chromatic.md §2): an applied chord or the Neapolitan. */
export const isAltered = (label: string): boolean => label.includes("/") || label.startsWith("N");

const nice = (p: Pitch) =>
  pitchName(p)
    .replace("#", "♯")
    .replace(/b(?=\d)/, "♭");

function finding(
  rule: string,
  severity: Severity,
  beat: number,
  detail: string,
  span: Finding["span"],
  kase?: string,
): Finding {
  return {
    id: "",
    ruleId: rule,
    ruleVersion: TONAL_RULE_VERSION,
    severity,
    origin: "lesson",
    status: "confirmed",
    bars: [beat, beat],
    span,
    ...(kase ? { case: kase } : {}),
    message: { key: rule, args: { detail, start: beat, end: beat } },
  };
}

/** The span of beat `b` (1-based): the cantus note there and the counterpoint notes in it. */
function beatSpan(score: Score, b: number): Finding["span"] {
  const cantus = score.voices.find((v) => v.role === "cantus");
  const cf = cantus?.events.filter((e) => e.kind === "note")[b - 1];
  const start = cf?.onset ?? rat(b - 1);
  const end = cf ? add(cf.onset, cf.duration) : rat(b);
  const notes = score.voices.flatMap((v) =>
    v.events
      .filter(
        (e) =>
          e.kind === "note" &&
          toNum(e.onset) < toNum(end) &&
          toNum(add(e.onset, e.duration)) > toNum(start),
      )
      .map((e) => ({ voiceId: v.id, eventId: e.id })),
  );
  return { start, end, notes, voices: score.voices.map((v) => v.id) };
}

/**
 * The task findings of a tonal exercise, given the stage checker's numerals per beat (null where
 * the beat is not yet read).
 */
export function taskFindings(
  score: Score,
  profile: ResolvedProfile,
  harmony: readonly (string | null)[] | undefined,
): Finding[] {
  const ctx = score.context;
  if (!ctx || score.frame.kind !== "key") return [];
  const of = severityOf(profile);
  const sev = (rule: string): Severity | null => (of(rule) as Severity | null) ?? null;
  const out: Finding[] = [];

  // TV.MARKED.ALTERED (Workbook p.15): the marked beat implies an altered harmony
  const sM = sev("TV.MARKED.ALTERED");
  if (sM && ctx.marks?.length && harmony)
    for (const b of ctx.marks) {
      const lab = harmony[b - 1];
      if (lab && !isAltered(lab))
        out.push(finding("TV.MARKED.ALTERED", sM, b, `read as ${lab}`, beatSpan(score, b)));
    }

  // TV.ELABORATE.FRAME (Kennan p.46): each beat still carries its 1:1 note as the basis
  const sE = sev("TV.ELABORATE.FRAME");
  const frame = ctx.elaborate?.frame;
  if (sE && frame?.length && isFlorid(score)) {
    const parts = floridParts(score);
    const line = parts?.beats.flat();
    if (line && line.every((p): p is Pitch => p !== null)) {
      const rows = readBasis(score, floridRatio(score) as BasisStage, line, profile);
      rows?.forEach((row, i) => {
        const want = frame[i];
        if (!want) return;
        const p = parsePitch(want);
        // on the beat itself, or the beat's basis after an accented non-harmonic tone (Q270)
        if (row.notes[0] && pitchName(row.notes[0]) === pitchName(p)) return;
        if (row.accepted.some((q) => pitchName(q) === pitchName(p))) return;
        const inBeat = row.notes.some((q) => pitchName(q) === pitchName(p));
        const sameClass = row.accepted.find(
          (q) => q.step === p.step && q.alter === p.alter && pitchName(q) !== pitchName(p),
        );
        const [kase, text] = inBeat
          ? [
              "not-essential",
              `${nice(p)} is in this beat, but as a non-harmonic tone or a dissonance, so it no longer carries the beat. Make it a chord tone the beat stands on (here the basis is ${nice(row.shown)}).`,
            ]
          : sameClass
            ? [
                "octave",
                `the 1:1 has ${nice(p)} here; your line has ${nice(sameClass)}, an octave away. Keep the frame's register.`,
              ]
            : ["absent", `the 1:1 has ${nice(p)} here, and your line does not sound it.`];
        out.push(finding("TV.ELABORATE.FRAME", sE, i + 1, text, beatSpan(score, i + 1), kase));
      });
    }
  }
  return out;
}
