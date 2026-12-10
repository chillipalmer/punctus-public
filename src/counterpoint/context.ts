/**
 * The analysis context (architecture.md §3): built once per analysis, shared by every rule.
 * First species is one note per bar, so the context works bar by bar; bars are 0-based here
 * and 1-based in findings, as in the reference checker.
 */
import { interval, type Interval } from "../music/intervals";
import { midi, parsePitch, type Pitch, type Step } from "../music/pitch";
import { eq } from "../music/rational";
import type { Score, Voice } from "../model/types";

export interface AnalysisContext {
  readonly score: Score;
  readonly kind: "counterpoint" | "cantus";
  readonly n: number;
  readonly final: Step;
  /** Which staff the cantus is on: "lower" when the counterpoint is written above it. */
  readonly cfPosition: "lower" | "upper";
  readonly fragment: boolean;
  /** Every counterpoint position filled, and not a fragment: global rules can run. */
  readonly complete: boolean;
  readonly cf: readonly (Pitch | null)[];
  readonly cpt: readonly (Pitch | null)[];
  readonly lower: readonly (Pitch | null)[];
  readonly upper: readonly (Pitch | null)[];
  /** Both voices have a note in the bar. */
  readonly have: readonly boolean[];
  /** Vertical interval per bar, where both voices have a note. */
  readonly ivs: readonly (Interval | null)[];
  /** The line the melodic (MEL.*) rules judge: the counterpoint, or the cantus being composed. */
  readonly line: readonly (Pitch | null)[];
  /** Filled positions of `line`, in order. */
  readonly notes: readonly (readonly [number, Pitch])[];
  /** Pitch class of the leading tone (a semitone below the final). */
  readonly ltPc: number;
  readonly cantusVoice: Voice;
  readonly cptVoice: Voice | null;
  readonly lessonConstraints: readonly string[];
}

export type ContextResult = { ok: true; ctx: AnalysisContext } | { ok: false; problem: string };

const pitchesOf = (v: Voice): (Pitch | null)[] =>
  v.events.map((e) => (e.kind === "note" ? e.pitch : null));

/** Builds the context, or explains why the score is not a note-against-note exercise. */
export function buildContext(score: Score): ContextResult {
  const ex = score.context;
  if (!ex) return { ok: false, problem: "free studio work is not analysed in first species" };
  if (score.frame.kind === "none")
    return { ok: false, problem: "first species needs a modal frame or a key" };
  const cantusIdx = score.voices.findIndex(
    (v) => v.id === ex.cantusVoiceId || (!ex.cantusVoiceId && v.role === "cantus"),
  );
  const cantusVoice = score.voices[cantusIdx];
  if (!cantusVoice) return { ok: false, problem: "no cantus voice" };
  // a key frame is read on its tonic letter, as tools/tn_reference.py runs the shared rules
  const final = score.frame.kind === "mode" ? score.frame.final : score.frame.tonic;
  const ltPc = (midi(parsePitch(`${final}4`)) - 1 + 12) % 12;
  const lessonConstraints = ex.instructions.lessonConstraints?.map((c) => c.id) ?? [];

  if (ex.type === "compose-cantus") {
    const line = pitchesOf(cantusVoice);
    return {
      ok: true,
      ctx: {
        score,
        kind: "cantus",
        n: line.length,
        final,
        cfPosition: "lower",
        // the shared melodic rules judge a cantus as a line without anchors (prototype cf_gen.py)
        fragment: true,
        complete: false,
        cf: line,
        cpt: [],
        lower: [],
        upper: [],
        have: [],
        ivs: [],
        line,
        notes: line.flatMap((p, i) => (p ? [[i, p] as const] : [])),
        ltPc,
        cantusVoice,
        cptVoice: null,
        lessonConstraints,
      },
    };
  }

  if (score.voices.length !== 2)
    return { ok: false, problem: "first species has exactly two voices" };
  const cptVoice = score.voices[1 - cantusIdx] as Voice;
  const a = cantusVoice.events;
  const b = cptVoice.events;
  if (
    a.length !== b.length ||
    a.some((e, i) => {
      const o = b[i];
      return !o || !eq(e.onset, o.onset) || !eq(e.duration, o.duration);
    })
  ) {
    return { ok: false, problem: "the counterpoint must have one note for each cantus note" };
  }
  if (
    b.some((e) => e.kind === "rest" || (e.kind === "note" && e.tieToNext)) ||
    a.some((e) => e.kind !== "note")
  ) {
    return { ok: false, problem: "first species has no rests or ties" };
  }
  const cf = pitchesOf(cantusVoice);
  const cpt = pitchesOf(cptVoice);
  const cfPosition = cantusIdx === 1 ? "lower" : "upper";
  const [lower, upper] = cfPosition === "lower" ? [cf, cpt] : [cpt, cf];
  const n = cf.length;
  const have = cf.map((p, i) => p !== null && cpt[i] !== null);
  const ivs = have.map((h, i) => (h ? interval(lower[i] as Pitch, upper[i] as Pitch) : null));
  const fragment = ex.fragment;
  return {
    ok: true,
    ctx: {
      score,
      kind: "counterpoint",
      n,
      final,
      cfPosition,
      fragment,
      complete: cpt.every((p) => p !== null) && !fragment,
      cf,
      cpt,
      lower,
      upper,
      have,
      ivs,
      line: cpt,
      notes: cpt.flatMap((p, i) => (p ? [[i, p] as const] : [])),
      ltPc,
      cantusVoice,
      cptVoice,
      lessonConstraints,
    },
  };
}
