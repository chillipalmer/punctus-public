/**
 * Kennan's later three-voice exercises (docs/rulebook-three-voice-kennan.md §12): each is built
 * on a clean three-voice 1:1 setting that Punctus keeps (THREE_ANSWERS, on the metred cantus of
 * the tonal stage). Four kinds:
 * - suspension: the setting at two notes a beat; add a suspension in the middle voice (p.160);
 * - convert: rewrite the whole setting in 2, 3 or 4 notes a beat, motion shared (pp.160-161);
 * - middle: the outer voices and the chords given, write the middle voice (p.161);
 * - below: the top voice given, write the two voices below it (p.162).
 * Every offered exercise has an answer Punctus keeps (threeKennanAnswers.ts), found offline.
 */
import { analyse } from "../counterpoint/analysis";
import type { Voice3 } from "../counterpoint/three/params";
import { kennan3FixtureToScore, type Kennan3Fixture } from "../model/kennan3Loader";
import { pulseEvents } from "../model/dividedLoader";
import { pulseGrid } from "../model/dividedLoader";
import { add, mul, rat } from "../music/rational";
import type { Score } from "../model/types";
import { PROFILES } from "../counterpoint/profiles";
import { findCantus, type CantusEntry } from "./cantus";
import { KENNAN_PROFILE } from "./kennan";
import { THREE_ANSWERS, threeAnswer, threeVoiceExercise, PART_RANGES } from "./three";
import { KENNAN3_ANSWERS } from "./threeKennanAnswers";
import { parsePitch } from "../music/pitch";

export type K3Stage = "susp" | "chain" | "conv2" | "conv3" | "conv4" | "middle" | "below";
export const K3_STAGES: readonly K3Stage[] = [
  "susp",
  "chain",
  "conv2",
  "conv3",
  "conv4",
  "middle",
  "below",
];

/** The chain exercise's task (Workbook p.49 B; rulebook-tonal-suspensions.md §5). */
export const CHAIN_TASK = { count: 2, chain: true, tiesOnly: true } as const;

/** For the picker. */
export const K3_STAGE_LABEL: Record<K3Stage, string> = {
  susp: "Add a suspension",
  chain: "A chain of suspensions",
  conv2: "Two notes a beat, all voices",
  conv3: "Three notes a beat, all voices",
  conv4: "Four notes a beat, all voices",
  middle: "Write the middle voice",
  below: "Two voices below a melody",
};

export interface K3Setting {
  cantus: CantusEntry;
  /** The voice the cantus is in. */
  part: Voice3;
  /** The 1:1 setting, one pitch name a beat in each voice. */
  beats: Record<Voice3, string[]>;
  /** Its harmony, one numeral a beat. */
  harmony: string[];
}

export interface K3Spec {
  id: string;
  stage: K3Stage;
  setting: K3Setting;
  fixture: Kennan3Fixture;
  /** The 1:1 notes the answer decorates. */
  beats: Record<Voice3, string[]>;
}

const VS: Voice3[] = ["upper", "middle", "lower"];

/** The Kennan three-voice 1:1 settings Punctus keeps. */
export function kennan3Settings(): K3Setting[] {
  const out: K3Setting[] = [];
  for (const [id, kept] of Object.entries(THREE_ANSWERS)) {
    const m = /^(kennan-k\d+)-3v-(upper|middle|lower)$/.exec(id);
    if (!m) continue;
    const cantus = findCantus(m[1] as string);
    const part = m[2] as Voice3;
    if (!cantus?.metre || !cantus.key) continue;
    const cf = cantus.cf.split(/[\s|]+/).filter(Boolean);
    const beats = Object.fromEntries(
      VS.map((v) => [v, v === part ? cf : (kept[v] ?? "").split(" ")]),
    ) as Record<Voice3, string[]>;
    const one = threeAnswer(threeVoiceExercise(cantus, part, KENNAN_PROFILE));
    const harmony = one ? (analyse(one).harmony ?? []).map((h) => h ?? "?") : [];
    out.push({ cantus, part, beats, harmony });
  }
  return out;
}

/** Beat notes barred as the cantus is. */
function barred(e: CantusEntry, line: readonly string[], each: (x: string, i: number) => string) {
  let k = 0;
  return e.cf
    .split("|")
    .map((bar) =>
      bar
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map(() => {
          const i = k++;
          return each(line[i] as string, i);
        })
        .join(" "),
    )
    .join(" | ");
}

export const k3Id = (cantusId: string, stage: K3Stage) => `${cantusId}-k3-${stage}`;

/** Every exercise of a setting, offered or not (the generator writes answers for these). */
export function kennan3Exercises(settings: readonly K3Setting[]): K3Spec[] {
  const out: K3Spec[] = [];
  for (const s of settings) {
    const n = s.beats.upper.length;
    const heldIn = (v: Voice3, p: number) =>
      barred(s.cantus, s.beats[v], (x, i) =>
        i === n - 1 ? x : [x, ...Array(p - 1).fill("-")].join(" "),
      );
    const basis = Object.fromEntries(
      VS.map((v) => [v, barred(s.cantus, s.beats[v], (x) => x)]),
    ) as Record<Voice3, string>;
    const common = {
      key: s.cantus.key as string,
      metre: s.cantus.metre as string,
      cf: s.part,
    };
    for (const stage of K3_STAGES) {
      const id = k3Id(s.cantus.id, stage);
      const description = `${K3_STAGE_LABEL[stage]}, ${s.cantus.name}`;
      let fixture: Kennan3Fixture;
      if (stage === "susp" || stage === "chain")
        fixture = {
          id,
          description,
          ...common,
          kind: "suspension",
          pulse: 2,
          basis,
          basis_cf: s.part,
          edit: stage === "chain" ? [...VS] : ["middle"],
          voices: Object.fromEntries(VS.map((v) => [v, heldIn(v, 2)])),
        };
      else if (stage === "middle")
        fixture = {
          id,
          description,
          ...common,
          kind: "middle",
          pulse: 2,
          harmony: barred(s.cantus, s.harmony, (x) => x),
          edit: ["middle"],
          voices: { upper: heldIn("upper", 2), lower: heldIn("lower", 2) },
        };
      else if (stage === "below") {
        if (s.part !== "upper") continue;
        fixture = {
          id,
          description,
          ...common,
          kind: "below",
          pulse: 2,
          edit: ["middle", "lower"],
          voices: { upper: heldIn("upper", 2) },
        };
      } else {
        const pulse = Number(stage.slice(4));
        fixture = {
          id,
          description,
          ...common,
          kind: "convert",
          pulse,
          basis,
          basis_cf: s.part,
          edit: [...VS],
        };
      }
      out.push({ id, stage, setting: s, fixture, beats: s.beats });
    }
  }
  return out;
}

let cache: K3Spec[] | null = null;
const specs = () => (cache ??= kennan3Exercises(kennan3Settings()));

/** The stages offered on a cantus: those with a kept answer. */
export function kennan3Stages(cantusId: string): K3Stage[] {
  return K3_STAGES.filter((st) => KENNAN3_ANSWERS[k3Id(cantusId, st)] !== undefined);
}

/** The cantus with at least one Kennan three-voice exercise. */
export function kennan3Cantus(): CantusEntry[] {
  return specs()
    .map((s) => s.setting.cantus)
    .filter((c, i, all) => all.indexOf(c) === i && kennan3Stages(c.id).length > 0);
}

const NOTES = ["", "", "two", "three", "four"];

function instructions(spec: K3Spec): string {
  const p = spec.fixture.pulse;
  switch (spec.fixture.kind) {
    case "suspension":
      if (spec.stage === "chain")
        return (
          "Here is a note-against-note setting in three voices. Make a chain of suspensions in any voice: " +
          "tie a note over into the next beat so that it steps down to a chord tone, and let that resolution be tied over again as the next suspension (7-6 7-6, or 4-3 9-8). " +
          "Change the setting only by tying notes over: keep each beat's notes. Use T to tie; switch voices with V."
        );
      return (
        "Here is a note-against-note setting in three voices. Create a suspension in the middle voice: " +
        "tie one of its notes over into the next beat, where the chord does not contain it, and resolve it down by step to a chord tone within the beat. " +
        "Use T to tie, the value buttons to split a beat; keep the other beats' notes."
      );
    case "convert":
      return (
        `Here is a note-against-note setting in three voices. Rewrite it in ${NOTES[p]} notes a beat, with the motion shared among the voices: ` +
        "keep each beat's notes (the bass on the beat), decorate them with chord tones, passing and neighbour tones and suspensions, and do not let all three voices run together for long. " +
        "Choose a note's value with the value buttons; switch voices with V."
      );
    case "middle":
      return (
        "The outer voices and the chords are given. Write a middle voice in eighth-note motion (two notes a beat) that spells each chord clearly, " +
        "sings well as a line, and keeps the rhythm flowing with the outer voices. Choose a note's value with the value buttons."
      );
    default:
      return (
        "The top voice is given. Write the middle voice and the bass, two notes a beat between them, the motion shared between the two (or now and then all three). " +
        "Each beat implies one chord: start it on chord tones, and close with an authentic cadence. Switch voices with V."
      );
  }
}

/** An exercise as a score, with the voices the student writes empty or at their 1:1 notes. */
export function kennan3Exercise(cantusId: string, stage: K3Stage): Score | null {
  const spec = specs().find((s) => s.id === k3Id(cantusId, stage));
  if (!spec) return null;
  const ref = { id: KENNAN_PROFILE, version: PROFILES[KENNAN_PROFILE]?.version ?? "" };
  const f = spec.fixture;
  // the voices the student writes start as their 1:1 notes (suspension, convert) or empty
  const voices = Object.fromEntries(
    Object.entries(f.voices ?? {}).filter(
      ([v]) => stage === "chain" || !(f.edit ?? []).includes(v as Voice3),
    ),
  );
  const score = kennan3FixtureToScore({ ...f, voices }, ref.version);
  return {
    ...score,
    id: spec.id,
    title: f.description,
    voices: score.voices.map((v) => {
      const part = v.id as Voice3;
      const r = PART_RANGES[part];
      const given = !(f.edit ?? []).includes(part);
      return {
        ...v,
        name: given && part === spec.setting.part ? "Cantus" : v.name,
        ...(given ? {} : { range: { low: parsePitch(r.low), high: parsePitch(r.high) } }),
        clef: part === "upper" ? "treble" : part === "lower" ? "bass" : "treble-8vb",
      };
    }),
    profile: ref,
    context: {
      ...(score.context as NonNullable<Score["context"]>),
      exerciseId: spec.id,
      ...(stage === "chain" ? { suspensionTask: { ...CHAIN_TASK } } : {}),
      instructions: { text: instructions(spec) },
      provenance: {
        origin: "curated",
        sourceCitation: `${spec.setting.cantus.source}; exercise after Kennan, Counterpoint pp.160-162`,
      },
    },
  };
}

/** The answer Punctus keeps, written into the exercise. */
export function kennan3Answer(score: Score): Score | null {
  const id = score.context?.exerciseId;
  const kept = id ? KENNAN3_ANSWERS[id] : undefined;
  const basis = score.context?.basis;
  if (!kept || !basis) return null;
  const pulse = score.context?.ratio?.[0] ?? 2;
  const g = pulseGrid(score);
  const n = basis.upper.length;
  const beat = mul(g.unit, rat(pulse));
  const lastOf = score.voices[0]?.events.at(-1);
  const times = Array.from({ length: n }, (_, i) => ({
    onset: add(g.start, mul(beat, rat(i))),
    duration: i === n - 1 && lastOf ? lastOf.duration : beat,
  }));
  const tokens = (s: string) => s.split(/\s+/).filter((t) => t !== "" && t !== "|");
  return {
    ...score,
    voices: score.voices.map((v) => {
      const line = kept[v.id as Voice3];
      return line
        ? { ...v, events: pulseEvents(tokens(line), times, pulse, v.id[0] as string) }
        : v;
    }),
  };
}
