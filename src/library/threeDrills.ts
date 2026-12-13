/**
 * Three-voice error detection (docs/rulebook-tonal-drills.md §6; Kennan's Workbook pp.45-46):
 * a kept three-voice setting with one note changed, kept only if the three-voice checker then
 * finds exactly one error or warning. 1:1 on the kept settings (THREE_ANSWERS, Kennan cantus):
 * any voice but the cantus. 2:1 on the kept conversions (KENNAN3_ANSWERS, "conv2"): any voice.
 * Never a voice's first or last note. The rule is picked first, then a change (Q209).
 */
import { analyse } from "../counterpoint/analysis";
import { seeded } from "../counterpoint/solver";
import type { Finding } from "../counterpoint/types";
import type { MusicEvent, Score } from "../model/types";
import { pitchName } from "../music/pitch";
import type { CantusEntry } from "./cantus";
import type { Drill } from "./drills";
import { GENERATOR_VERSION } from "./generator";
import { KENNAN_PROFILE } from "./kennan";
import { THREE_ANSWERS, threeAnswer, threeId, threeVoiceExercise } from "./three";
import { kennan3Answer, kennan3Exercise, kennan3Stages } from "./threeKennan";
import { nearby } from "./tonalDrills";
import type { Voice3 } from "../counterpoint/three/params";

/** The three-voice drill stages: 1:1 and 2:1 (Kennan sets no others, Q278). */
export type ThreeDrillStage = 1 | 2;

const PARTS: readonly Voice3[] = ["upper", "middle", "lower"];

/** The part the cantus is in, for a Kennan cantus with a kept three-voice 1:1 setting. */
function keptPart(e: CantusEntry): Voice3 | null {
  return PARTS.find((p) => THREE_ANSWERS[threeId(e.id, p)] !== undefined) ?? null;
}

/** Is a cantus offered for three-voice drills at this stage (it has a kept answer there)? */
export function threeDrillOffered(e: CantusEntry, stage: ThreeDrillStage): boolean {
  if (!e.id.startsWith("kennan-k") || !e.metre) return false;
  if (keptPart(e) === null) return false;
  return stage === 1 || kennan3Stages(e.id).includes("conv2");
}

/** The clean setting a drill starts from, or null. */
export function threeDrillBase(e: CantusEntry, stage: ThreeDrillStage): Score | null {
  if (stage === 1) {
    const part = keptPart(e);
    return part ? threeAnswer(threeVoiceExercise(e, part, KENNAN_PROFILE)) : null;
  }
  const ex = kennan3Exercise(e.id, "conv2");
  return ex ? kennan3Answer(ex) : null;
}

const verdict = (s: Score): Finding[] =>
  analyse(s).findings.filter((f) => f.severity === "error" || f.severity === "warning");

interface Candidate {
  score: Score;
  answer: Finding;
}

/** Every one-note change of the clean setting that leaves exactly one error or warning. */
export function threeDrillCandidates(e: CantusEntry, stage: ThreeDrillStage): Candidate[] | null {
  const base = threeDrillBase(e, stage);
  if (!base || verdict(base).length) return null;
  const span = stage === 1 ? 7 : 5;
  const out: Candidate[] = [];
  base.voices.forEach((v, vi) => {
    if (stage === 1 && v.role === "cantus") return;
    const notes = v.events.flatMap((x, i) => (x.kind === "note" ? [i] : []));
    for (const i of notes.slice(1, -1)) {
      const ev = v.events[i] as Extract<MusicEvent, { kind: "note" }>;
      for (const q of nearby(base, ev.pitch, span)) {
        const events = v.events.slice();
        events[i] = { ...ev, pitch: q };
        const voices = base.voices.slice();
        voices[vi] = { ...v, events };
        const score = { ...base, voices };
        const found = verdict(score);
        if (found.length === 1) out.push({ score, answer: found[0] as Finding });
      }
    }
  });
  return out;
}

/** A three-voice spot-the-error drill, or null if there is none. */
export function threeErrorDrill(
  e: CantusEntry,
  stage: ThreeDrillStage,
  seed: number,
): Drill | null {
  const cands = threeDrillCandidates(e, stage);
  if (!cands?.length) return null;
  const rand = seeded(seed);
  const rules = [...new Set(cands.map((c) => c.answer.ruleId))].sort();
  const rule = rules[Math.floor(rand() * rules.length)] as string;
  const pool = cands.filter((c) => c.answer.ruleId === rule);
  const pick = pool[Math.floor(rand() * pool.length)] as Candidate;
  const s = pick.score;
  const ctx = s.context as NonNullable<Score["context"]>;
  const weakness = pick.answer.severity === "warning";
  const where =
    stage === 1
      ? "This three-voice setting"
      : "This three-voice setting, two notes a beat with the motion shared,";
  return {
    answer: pick.answer,
    score: {
      ...s,
      voices: s.voices.map((v) => ({
        ...v,
        // the student may fix any voice but the cantus of a 1:1 setting
        events: v.events.map((x) =>
          stage === 1 && v.role === "cantus" ? x : { ...x, locked: false },
        ),
      })),
      id: `drill3-${e.id}-${stage}-${seed}`,
      title: `Spot the ${weakness ? "weakness" : "error"}: ${e.name}, three voices ${stage}:1`,
      context: {
        ...ctx,
        // the type stays: the three-voice checkers judge only a counterpoint exercise
        practiceMode: "traditional",
        instructions: {
          text: weakness
            ? `${where} has one weakness: nothing in it is forbidden, but one place is weaker than it should be (Kennan's word). Find the beat, then improve it.`
            : `${where} breaks one rule. Find the beat where it goes wrong, then fix it.`,
        },
        provenance: {
          origin: "generated",
          generator: {
            id: "punctus-three-drill",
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

/** The changed note of a drill, for tests: voice and pitch name. */
export function changedNote(a: Score, b: Score): string[] {
  const out: string[] = [];
  a.voices.forEach((v, vi) =>
    v.events.forEach((x, i) => {
      const y = b.voices[vi]?.events[i];
      if (x.kind === "note" && y?.kind === "note" && pitchName(x.pitch) !== pitchName(y.pitch))
        out.push(`${v.id} ${pitchName(y.pitch)}`);
    }),
  );
  return out;
}
