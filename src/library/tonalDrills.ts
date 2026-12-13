/**
 * Tonal drills (docs/rulebook-tonal-drills.md): Kennan's error detection (Workbook pp.2, 9) and
 * reduction to the 1:1 basis (Workbook p.35) on the tonal stages' exercises.
 *
 * Spot the error (DR.SPOT): a clean kept answer with one note changed, kept only if the stage's
 * checker then finds exactly one error or warning; the rule is picked first, then a change that
 * produces it. Reduce (DR.REDUCE): a florid or syncopated line, to be reduced to one note a beat
 * on a 1:1 exercise on the same cantus (counterpoint/tonal/basis.ts checks it).
 */
import { analyse } from "../counterpoint/analysis";
import type { PassageConstraint } from "../counterpoint/link";
import { seeded, withLine } from "../counterpoint/solver";
import type { BasisStage } from "../counterpoint/tonal/basis";
import type { Finding } from "../counterpoint/types";
import { inKey, keyOf } from "../counterpoint/tonal/key";
import type { Score } from "../model/types";
import { midi, parsePitch, pitchName, type Pitch, type Step } from "../music/pitch";
import { findCantus, type CantusEntry } from "./cantus";
import type { Drill } from "./drills";
import type { Position } from "./exercises";
import { GENERATOR_VERSION } from "./generator";
import { floridAnswer, KENNAN_BASES, kennanExercise, type KennanStage } from "./kennan";

/** The stages with drills: 1:1, 2:1, 3:1, 4:1 and syncopation (Q211). */
export type DrillStage = 1 | BasisStage;
export const DRILL_STAGES: readonly DrillStage[] = [1, 2, 3, 4, "sync"];

const STAGE_NAME: Record<string, string> = {
  "1": "1:1",
  "2": "2:1",
  "3": "3:1",
  "4": "4:1",
  sync: "syncopation",
};

/** The side a library cantus is set on in the tonal stage (its kept answers are on it). */
export const tonalSide = (e: CantusEntry): Position => e.kennan?.[0] ?? "above";

/** The clean line Punctus keeps for a cantus in a stage, one pitch per place of the line. */
export function keptLine(e: CantusEntry, stage: DrillStage): Pitch[] | null {
  const side = tonalSide(e);
  if (stage === 1) {
    const b = KENNAN_BASES[e.id];
    return b ? b.split(" ").map(parsePitch) : null;
  }
  return floridAnswer(kennanExercise(e, side, stage as KennanStage));
}

/** The line as the syncopated stage writes it: the entering notes only. */
function entering(stage: DrillStage, line: readonly Pitch[]): Pitch[] {
  if (stage !== "sync") return [...line];
  // floridAnswer lists a tied note twice: where it enters and where it is held over
  return line.filter((_, i) => i % 2 === 0 || i === line.length - 1);
}

/** The place of the line as the syncopated stage stores it (each held note listed twice). */
function placed(stage: DrillStage, notes: readonly Pitch[]): Pitch[] {
  if (stage !== "sync") return [...notes];
  const n = notes.length;
  return notes.flatMap((p, i) => (i === 0 || i === n - 1 ? [p] : [notes[i - 1] as Pitch, p]));
}

/** Is a cantus offered in a drill stage (it has a kept answer there)? */
export const drillOffered = (e: CantusEntry, stage: DrillStage): boolean =>
  !!e.metre && !e.chromatic && !e.keys && !e.rhythm && keptLine(e, stage) !== null;

/** The key's notes, minor with both forms of 6 and 7, within `span` semitones of a pitch. */
export function nearby(score: Score, p: Pitch, span: number): Pitch[] {
  if (score.frame.kind !== "key") return [];
  const key = keyOf(score.frame);
  const out: Pitch[] = [];
  const steps: Step[] = ["C", "D", "E", "F", "G", "A", "B"];
  for (let oct = p.octave - 2; oct <= p.octave + 2; oct++)
    for (const s of steps)
      for (const alter of [-1, 0, 1] as const) {
        const q: Pitch = { step: s, alter, octave: oct };
        const d = Math.abs(midi(q) - midi(p));
        if (d === 0 || d > span || !inKey(key, q)) continue;
        if (!out.some((x) => pitchName(x) === pitchName(q))) out.push(q);
      }
  return out;
}

const verdict = (s: Score): Finding[] =>
  analyse(s).findings.filter((f) => f.severity === "error" || f.severity === "warning");

/** A candidate drill: the changed line and its one finding. */
interface Candidate {
  line: Pitch[];
  answer: Finding;
}

/**
 * Every one-note change of the kept line that leaves exactly one error or warning (DR.SPOT), or
 * null when the kept line is not clean. The first and last notes stay.
 */
export function drillCandidates(e: CantusEntry, stage: DrillStage, span = 7): Candidate[] | null {
  const kept = keptLine(e, stage);
  if (!kept) return null;
  const base = kennanExercise(e, tonalSide(e), stage as KennanStage);
  if (verdict(withLine(base, kept)).length) return null;
  const notes = entering(stage, kept);
  const out: Candidate[] = [];
  for (let k = 1; k < notes.length - 1; k++)
    for (const q of nearby(base, notes[k] as Pitch, span)) {
      const changed = notes.slice();
      changed[k] = q;
      const line = placed(stage, changed);
      const found = verdict(withLine(base, line));
      if (found.length === 1) out.push({ line, answer: found[0] as Finding });
    }
  return out;
}

/**
 * A spot-the-error drill on a tonal cantus and stage, or null if there is none. The seed picks a
 * rule among those the line can produce (Q209), then a change that produces it.
 */
export function tonalErrorDrill(e: CantusEntry, stage: DrillStage, seed: number): Drill | null {
  const cands = drillCandidates(e, stage);
  if (!cands?.length) return null;
  const rand = seeded(seed);
  const rules = [...new Set(cands.map((c) => c.answer.ruleId))].sort();
  const rule = rules[Math.floor(rand() * rules.length)] as string;
  const pool = cands.filter((c) => c.answer.ruleId === rule);
  const pick = pool[Math.floor(rand() * pool.length)] as Candidate;
  const side = tonalSide(e);
  const base = kennanExercise(e, side, stage as KennanStage);
  const s = withLine(base, pick.line);
  const ctx = s.context as NonNullable<Score["context"]>;
  const weakness = pick.answer.severity === "warning";
  return {
    answer: pick.answer,
    score: {
      ...s,
      id: `drill-${e.id}-${side}-${stage}-${seed}`,
      title: `Spot the ${weakness ? "weakness" : "error"}: ${e.name}, ${STAGE_NAME[String(stage)]}`,
      context: {
        ...ctx,
        type: "error-detection",
        practiceMode: "traditional",
        instructions: {
          text: weakness
            ? "This counterpoint has one weakness: nothing in it is forbidden, but one place is weaker than it should be (Kennan's word). Find the beat, then improve it."
            : "This counterpoint breaks one rule. Find the beat where it goes wrong, then fix it.",
        },
        provenance: {
          origin: "generated",
          generator: {
            id: "punctus-tonal-drill",
            version: GENERATOR_VERSION,
            seed: String(seed),
            config: { cantus: e.id, stage: String(stage) },
          },
          ...(e.source ? { sourceCitation: e.source } : {}),
        },
      },
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Reduce to the basis

/** Where a tonal reduce exercise's passage comes from. */
export type TonalPassageOrigin = "punctus" | "own";

const STAGE_SPECIES: Record<string, 2 | 3 | 4> = { "2": 2, "3": 2, "4": 3, sync: 4 };

/**
 * A reduce exercise: the 1:1 exercise on the cantus, whose answer is the passage's basis, with
 * the passage (a line of the stage, `line` one pitch per place as the stage stores it).
 */
export function tonalReduceExercise(
  e: CantusEntry,
  stage: BasisStage,
  line: readonly Pitch[],
  origin: TonalPassageOrigin,
): Score {
  const side = tonalSide(e);
  const base = kennanExercise(e, side, 1);
  const whose = origin === "own" ? "your own" : "Punctus's";
  const c: PassageConstraint = {
    id: "link.passage",
    params: {
      species: STAGE_SPECIES[String(stage)] ?? 2,
      cpt: entering(stage, line).map(pitchName).join(" "),
      origin:
        origin === "own"
          ? `your own ${STAGE_NAME[String(stage)]} ${side} this cantus`
          : `Punctus's ${STAGE_NAME[String(stage)]} ${side} this cantus`,
      tonal: { stage, cantus: e.id, side },
    },
  };
  const ctx = base.context as NonNullable<Score["context"]>;
  return {
    ...base,
    id: `reduce-${origin}-${e.id}-${side}-${stage}`,
    title: `Reduce ${whose} ${STAGE_NAME[String(stage)]} on ${e.name} to its basis`,
    context: {
      ...ctx,
      type: "reduce",
      instructions: {
        text:
          `Reduce ${origin === "own" ? "your" : "Punctus's"} ${STAGE_NAME[String(stage)]} line, shown above the exercise, to its basis: one note a beat, as close as possible to the underlying 1:1 relationship with the cantus. ` +
          "Leave out the non-harmonic tones and put delayed notes back on the beat. Then, if you like, name each beat's chord: tap the space under the staff (Kennan, Workbook p.35).",
        lessonConstraints: [c],
      },
    },
  };
}

/** The passage a tonal reduce exercise works from, as a score of its stage (read-only). */
export function tonalPassageScore(c: PassageConstraint): Score | null {
  const t = c.params.tonal;
  if (!t) return null;
  const e = findCantus(t.cantus);
  if (!e) return null;
  const base = kennanExercise(e, t.side, t.stage as KennanStage);
  const notes = c.params.cpt.split(/\s+/).map(parsePitch);
  const s = withLine(base, placed(t.stage, notes));
  return { ...s, id: `${s.id}-passage`, title: c.params.origin };
}

/** The line of a finished tonal exercise, one pitch per place, or null if a place is empty. */
export function lineOf(score: Score): Pitch[] | null {
  const v = score.voices.find((x) => x.role === "counterpoint");
  if (!v) return null;
  const out: Pitch[] = [];
  for (const ev of v.events) {
    if (ev.kind === "rest") continue;
    if (ev.kind !== "note") return null;
    out.push(ev.pitch);
  }
  return out;
}
