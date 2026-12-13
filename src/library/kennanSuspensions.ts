/**
 * Kennan's suspension exercises in two voices (rulebook-tonal-suspensions.md §2, §5) that are not
 * built on divided activity: labelling the ties of a delayed line (Workbook p.31 A) and a florid
 * passage with several suspensions (p.34 D). Creating suspensions with ties is in kennan.ts
 * (tiesExercise), on the divided-activity score.
 */
import { analyseSync } from "../counterpoint/tonal/fourth";
import { floridParts } from "../counterpoint/tonal/floridScore";
import { severityOf, strengths } from "../counterpoint/tonal/score";
import { keyOf } from "../counterpoint/tonal/key";
import { suspensionLabels } from "../counterpoint/tonal/suspensionLabels";
import { PROFILES, resolveProfile } from "../counterpoint/profiles";
import { tonalFixtureToScore } from "../model/tonalLoader";
import type { Score } from "../model/types";
import type { Pitch } from "../music/pitch";
import type { CantusEntry } from "./cantus";
import type { Position } from "./exercises";
import { KENNAN_BASES, KENNAN_PROFILE } from "./kennan";
import { KENNAN_MIXED_SUSP_ANSWERS, mixedExercise } from "./kennanMixed";

const keyText = (e: CantusEntry) => (e.key ?? "").replace("b ", "♭ ").replace("# ", "♯ ");
const ref = () => ({ id: KENNAN_PROFILE, version: PROFILES[KENNAN_PROFILE]?.version ?? "" });

// ---- labelling the ties (Workbook p.31 A) -----------------------------------------------------

/** The cantus whose 1:1 basis makes at least one clean suspension when delayed (tsu --spots). */
export const LABEL_CANTUS: readonly string[] = [
  "kennan-k1",
  "kennan-k2",
  "kennan-k3",
  "kennan-k4",
  "kennan-k6",
  "kennan-k7",
  "kennan-k8",
  "kennan-k9",
];

export type Delayed = "upper" | "lower";

export const labelsOffered = (e: CantusEntry): boolean =>
  e.metre !== undefined && KENNAN_BASES[e.id] !== undefined && LABEL_CANTUS.includes(e.id);

/**
 * The 1:1 setting of a cantus with one voice delayed by half a beat: every note of that voice
 * enters off the beat and is tied over. The student labels each tied note (S with figures, H, A
 * or U) in the row under the staves.
 */
export function labelExercise(e: CantusEntry, delayed: Delayed): Score {
  const basis = KENNAN_BASES[e.id];
  if (!e.metre || !basis) throw new RangeError(`${e.id}: no basis to label`);
  const side = e.kennan?.[0] ?? "above";
  const cfNotes = e.cf.split(/[\s|]+/).filter(Boolean);
  const basisNotes = basis.split(" ");
  // the cantus's own voice: upper when the basis was written below it
  const cantusUpper = side === "below";
  const upper = cantusUpper ? cfNotes : basisNotes;
  const lower = cantusUpper ? basisNotes : cfNotes;
  const given = delayed === "upper" ? lower : upper;
  const moving = delayed === "upper" ? upper : lower;
  let k = 0;
  const barred = e.cf
    .split("|")
    .map((bar) =>
      bar
        .trim()
        .split(/\s+/)
        .map(() => given[k++] as string)
        .join(" "),
    )
    .join(" | ");
  const id = `${e.id}-labels-${delayed}`;
  const score = tonalFixtureToScore({
    id,
    description: `Label the ties, ${e.name}`,
    key: e.key ?? "C major",
    metre: e.metre,
    cfPosition: delayed === "upper" ? "lower" : "upper",
    cf: barred,
    cpt: moving.join(" "),
    sync: true,
  });
  const text =
    `Here is a note-against-note setting in ${keyText(e)} with the ${delayed} voice delayed by half a beat, so that each of its notes is tied over into the next beat. ` +
    "Label each tied note in the row under the staves: S for a suspension, with its figures (7-6, 4-3, 9-8, 2-3…), H for a harmony tone kept, A for an anticipation arriving, U for a tie that does not work.";
  return {
    ...score,
    title: `Label the ties, ${e.name}`,
    profile: ref(),
    voices: score.voices.map((v) => ({
      ...v,
      editable: false,
      name: v.role === "cantus" ? "Given" : "Delayed",
    })),
    context: {
      ...(score.context as NonNullable<Score["context"]>),
      exerciseId: id,
      suspensionLabels: true,
      instructions: { text },
      provenance: {
        origin: "curated",
        sourceCitation: `${e.source}; exercise after Kennan, Counterpoint Workbook p.31`,
      },
    },
  };
}

/** The labelling exercise with the right labels pinned: Punctus's answer. */
export function labelAnswer(score: Score): Score | null {
  if (!score.context?.suspensionLabels || score.frame.kind !== "key") return null;
  const parts = floridParts(score);
  if (!parts) return null;
  const profile = resolveProfile(ref());
  const cpt = parts.beats.map((b) => b[b.length - 1] ?? null);
  if (cpt.some((p) => p === null)) return null;
  const r = analyseSync(
    {
      key: keyOf(score.frame),
      strength: strengths(score, parts.cantus),
      cf: parts.cf,
      cpt,
      cfPosition: parts.cfPosition,
      fragment: false,
      pins: [],
    },
    severityOf(profile),
  );
  if (!r.reading) return null;
  const rows = suspensionLabels(parts.cf, cpt as Pitch[], parts.cfPosition, r.reading, r.findings);
  const label = new Map(rows.map((x) => [x.beat - 1, x.figure ? `S ${x.figure}` : x.label]));
  return {
    ...score,
    voices: score.voices.map((v) =>
      v.role !== "cantus"
        ? v
        : {
            ...v,
            events: v.events.map((ev, i) => {
              const l = label.get(i);
              if (!l) return ev;
              const rest = (ev.annotations ?? []).filter((a) => a.kind !== "label");
              return {
                ...ev,
                annotations: [
                  ...rest,
                  { kind: "label" as const, value: l, source: "user" as const },
                ],
              };
            }),
          },
    ),
  };
}

// ---- a florid passage with several suspensions (Workbook p.34 D) -------------------------------

/** At least this many suspensions in the passage. */
export const PASSAGE_COUNT = 3;

const passageId = (e: { id: string }, side: Position) => `${e.id}-${side}-mixed-susp`;

export const passageOffered = (e: CantusEntry, side: Position): boolean =>
  passageId(e, side) in KENNAN_MIXED_SUSP_ANSWERS;

/** Stage VI with suspensions: a florid line that ties notes over as suspensions. */
export function passageExercise(e: CantusEntry, side: Position): Score {
  const base = mixedExercise(e, side, ref());
  const id = passageId(e, side);
  return {
    ...base,
    id,
    context: {
      ...(base.context as NonNullable<Score["context"]>),
      exerciseId: id,
      suspensionTask: { count: PASSAGE_COUNT },
      instructions: {
        text:
          `Write a florid line ${side} the cantus, in ${keyText(e)}, with at least ${PASSAGE_COUNT} suspensions. ` +
          "Tie the last note of a beat over into the next, where it clashes with the chord, and resolve it by step down to a chord tone; it may resolve late, after a note between (p.69). " +
          "Vary the figures as in stage VI, and close with an authentic cadence.",
      },
    },
  };
}
