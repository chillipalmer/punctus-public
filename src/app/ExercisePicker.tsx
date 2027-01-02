import { mixedOffered } from "../library/kennanMixed";
import {
  labelExercise,
  labelsOffered,
  passageExercise,
  passageOffered,
} from "../library/kennanSuspensions";
import { useState } from "react";
import { findCantus, libraryFor, type CantusEntry } from "../library/cantus";
import { cantusExercise } from "../library/drills";
import {
  findMelody,
  MELODY_MODELS,
  melodyDrill,
  melodyExercise,
  melodyLabel,
} from "../library/melodies";
import {
  answerExercise,
  findPattern,
  findSequenceCantus,
  patternLabel,
  SEQUENCE_CANTUS,
  SEQUENCE_PATTERNS,
  sequenceExercise,
} from "../library/sequences";
import { counterpointExercise, speciesExercise } from "../library/exercises";
import {
  baseSide,
  dividedOffered,
  dividedOwnExercise,
  type DividedStage,
  elaborateOffered,
  elaborateTonalExercise,
  KENNAN_BASES,
  tiesExercise,
  tiesOffered,
  floridRatios,
  oneToOneOffered,
  isTonalProfile,
  kennanExercise,
  syncOffered,
  type FloridRatio,
  type KennanStage,
} from "../library/kennan";
import { BANDS, FINALS, type Band } from "../library/generator";
import {
  fuxFrame,
  REDUCIBLE,
  reduceExercise,
  reduceLineExercise,
  reducibleName,
  type FloridSpecies,
  type Frame,
  type FrameOrigin,
  type PassageOrigin,
} from "../library/linking";
import type { Position } from "../library/exercises";
import {
  drillOffered,
  keptLine,
  lineOf,
  tonalReduceExercise,
  tonalSide,
  type DrillStage,
  type TonalPassageOrigin,
} from "../library/tonalDrills";
import type { Pitch } from "../music/pitch";
import type { ProfileRef, Score } from "../model/types";
import { passageText } from "../counterpoint/link";
import { counterpointLine, withLine } from "../counterpoint/solver";
import { analyse } from "../counterpoint/analysis";
import { parsePitch } from "../music/pitch";
import { elaborateSource, ORDINAL_NAME, parseElaborate, prepareElaborate } from "./elaborate";
import type { Step } from "../music/pitch";
import type { Finding } from "../counterpoint/types";
import { Cancelled, run } from "../solver/client";

import type { Kind } from "../persistence/records";
import { judgesThree, type Voice3 } from "../counterpoint/three/params";
import { CANTUS_AT, threeOffered, threeVoiceExercise } from "../library/three";
import { threeDrillOffered, type ThreeDrillStage } from "../library/threeDrills";
import { judgesFour, type Voice4 } from "../counterpoint/four/params";
import { CANTUS_AT4, fourOffered, fourVoiceExercise } from "../library/four";
import { fourCombinedExercise, fourCombinedOffered } from "../library/fourCombined";
import { threeSpeciesExercise, threeSpeciesOffered } from "../library/threeSpecies";
import { threeMixedExercise, threeMixedOffered } from "../library/threeMixed";
import {
  K3_STAGE_LABEL,
  K3_STAGES,
  kennan3Exercise,
  kennan3Stages,
  type K3Stage,
} from "../library/threeKennan";

export type { Kind };
const GENERATE = "generate";

export interface Loaded {
  score: Score;
  /** How the picker was set, so that reopening the exercise can set it again. */
  kind: Kind;
  source: string;
  /** Spot the error: the finding the student is looking for. */
  answer?: Finding;
  /** A line for the status of a generated exercise. */
  note?: string;
}

/** What the student does; "counterpoint" is the above and below kinds, with the side chosen apart. */
type Task = "counterpoint" | Exclude<Kind, "above" | "below">;
const TASKS: readonly [Task, string][] = [
  ["counterpoint", "Counterpoint"],
  ["spot", "Spot the error"],
  ["cantus", "Compose a cantus"],
  ["elaborate", "Elaborate a frame"],
  ["reduce", "Reduce to the frame"],
];

const ROMAN = ["", "I", "II", "III", "IV", "V"] as const;

/** The tonal stage's steps (Kennan pp.35-77): [ratio, stage, name, built yet]. */
// stage II and III exercises are on the metred cantus only (rulebook-tonal-florid.md F.SHAPE)
const STAGES: readonly [string, string, string, boolean][] = [
  ["1:1", "I", "Stage I, note against note", true],
  ["2:1", "II", "Stage II, two notes against one", true],
  ["3:1", "II", "Stage II, three notes against one", true],
  ["4:1", "III", "Stage III, four notes against one", true],
  ["sync", "IV", "Stage IV, syncopation", true],
  ["div", "V", "Stage V, divided activity between the voices", true],
  ["florid", "VI", "Stage VI, florid: the figure changes from beat to beat", true],
];
/** A tonal stage as the picker's species and 3:1 switch: 2:1 and 3:1 are second species. */
const STAGE_SPECIES: Record<string, [Species, boolean]> = {
  "1:1": [1, false],
  "2:1": [2, false],
  "3:1": [2, true],
  "4:1": [3, false],
  sync: [4, false],
  div: [5, false],
  // the florid stage rides on species 5 with the 3:1 switch on (rulebook-tonal-mixed.md)
  florid: [5, true],
};
/** Notes a beat in divided activity (stage V). */
type Pulse = 2 | 3 | 4;
/**
 * The suspension exercises (rulebook-tonal-suspensions.md): label the ties of a delayed voice
 * (stage IV), make suspensions with ties (stage V), a florid line with suspensions (stage VI).
 */
export type Susp = "off" | "labels-upper" | "labels-lower" | "ties" | "passage";
const SUSP_CHOICES: Record<string, readonly [Susp, string, string][]> = {
  sync: [
    ["off", "Write", "Write a syncopated line"],
    ["labels-upper", "Label ↑", "Label the ties: the upper voice of a 1:1 setting delayed"],
    ["labels-lower", "Label ↓", "Label the ties: the lower voice of a 1:1 setting delayed"],
  ],
  div: [
    ["off", "Divide", "Divide the setting freely"],
    ["ties", "Ties", "Make suspensions by tying notes of the setting over"],
  ],
  florid: [
    ["off", "Free", "A florid line"],
    ["passage", "Suspensions", "A florid line with several suspensions"],
  ],
};
const PULSE_NAME: Record<Pulse, string> = {
  2: "Two notes a beat (eighths in 2/4, quarters in 2/2)",
  3: "Three notes a beat (triplets)",
  4: "Four notes a beat (sixteenths in 2/4, eighths in 2/2)",
};
const stageOf = (sp: Species, tern: boolean): string =>
  sp === 5
    ? tern
      ? "florid"
      : "div"
    : sp === 4
      ? "sync"
      : sp === 3
        ? "4:1"
        : sp === 2
          ? tern
            ? "3:1"
            : "2:1"
          : "1:1";
/** The tonal stage as a drill's stage (rulebook-tonal-drills.md): null where none is offered. */
const drillStageOf = (sp: Species, tern: boolean): DrillStage | null =>
  sp === 1 ? 1 : sp === 2 ? (tern ? 3 : 2) : sp === 3 ? 4 : sp === 4 ? "sync" : null;
/** The tonal stages a drill is offered in: spot the error from 1:1, reduce from 2:1. */
const drillStageOk = (k: Kind, id: string): boolean =>
  k === "spot"
    ? ["1:1", "2:1", "3:1", "4:1", "sync"].includes(id)
    : k === "reduce"
      ? ["2:1", "3:1", "4:1", "sync"].includes(id)
      : true;
const TONAL_PASSAGE_LABEL: Record<TonalPassageOrigin, string> = {
  punctus: "Punctus's own answer",
  own: "My finished work",
};
/** A tonal reduce exercise's picker settings: "tonal|origin|cantus|stage". */
const tonalReduceSource = (from: TonalPassageOrigin, cantusId: string, stage: DrillStage) =>
  `tonal|${from}|${cantusId}|${stage}`;
function parseTonalReduce(
  src: string,
): { origin: TonalPassageOrigin; cantusId: string; stage: DrillStage } | null {
  const [tag, origin, cantusId = "", stage] = src.split("|");
  if (tag !== "tonal") return null;
  const st: DrillStage = stage === "sync" ? "sync" : stage === "3" ? 3 : stage === "4" ? 4 : 2;
  return { origin: origin === "own" ? "own" : "punctus", cantusId, stage: st };
}
const ratioOf = (sp: Species, tern: boolean, pulse: Pulse = 2): KennanStage =>
  sp === 5
    ? tern
      ? "mixed"
      : `div${pulse}`
    : sp === 4
      ? "sync"
      : sp === 3
        ? 4
        : sp === 2
          ? tern
            ? 3
            : 2
          : 1;

const SPECIES_NAME: Record<Species, string> = {
  1: "First species, note against note",
  2: "Second species, two notes against one",
  3: "Third species, four notes against one",
  4: "Fourth species, syncopation",
  5: "Fifth species, florid",
};

/** Two short lines: the student's voice (burgundy, moving) above or below the cantus. */
function SideIcon({ side }: { side: Position }) {
  const high = "M2 6 L9 3 L16 7 L23 2 L30 5";
  const low = "M2 13 L9 16 L16 12 L23 15 L30 13";
  return (
    <svg className="side-icon" viewBox="0 0 32 18" aria-hidden="true">
      <path className={side === "above" ? "mine" : "cantus"} d={high} />
      <path className={side === "above" ? "cantus" : "mine"} d={low} />
    </svg>
  );
}

const FRAME_LABEL: Record<FrameOrigin, string> = {
  fux: "Fux's own first species",
  own: "My finished first species",
  punctus: "A first species Punctus writes",
};

const TONAL_FRAME_LABEL: Record<FrameOrigin, string> = {
  fux: "",
  own: "My finished Stage I (1:1)",
  punctus: "The given 1:1",
};

const PASSAGE_LABEL: Record<PassageOrigin, string> = {
  fux: "Fux's figures",
  punctus: "A line Punctus writes",
  own: "My finished florid work",
};

/** A reduce exercise's picker settings: a Fux figure's id, or "punctus|cantus|side|species". */
export function reduceSource(
  origin: Exclude<PassageOrigin, "fux">,
  cantusId: string,
  position: Position,
  species: FloridSpecies,
) {
  return `${origin}|${cantusId}|${position}|${species}`;
}
function parseReduce(src: string): {
  origin: PassageOrigin;
  cantusId?: string;
  position?: Position;
  species?: FloridSpecies;
  figure?: string;
} {
  if (!src.includes("|")) return { origin: "fux", figure: src };
  const t = parseTonalReduce(src);
  if (t)
    return {
      origin: t.origin,
      cantusId: t.cantusId,
      species: t.stage === "sync" ? 4 : t.stage === 4 ? 3 : 2,
    };
  const [origin, cantusId = "", position, species] = src.split("|");
  const sp = Number(species);
  return {
    origin: origin === "own" ? "own" : "punctus",
    cantusId,
    position: position === "below" ? "below" : "above",
    species: sp === 3 || sp === 4 || sp === 5 ? sp : 2,
  };
}

const BAND_LABEL: Record<Band, string> = {
  introductory: "Introductory",
  standard: "Standard",
  challenging: "Challenging",
};

/** The species the picker offers. */
export type Species = 1 | 2 | 3 | 4 | 5;

const newSeed = () => Math.floor(Math.random() * 1_000_000);
/** The melody task's source for a find-the-error melody (library/melodies.ts). */
const MELODY_SPOT = "melody-spot";
/** The melody task's sources for the sequence exercises (library/sequences.ts). */
const SEQ_PREFIX = "seq:";
const isSequenceSource = (s: string) =>
  (s.startsWith(SEQ_PREFIX) && findPattern(s.slice(SEQ_PREFIX.length)) !== undefined) ||
  findSequenceCantus(s) !== undefined;

/** Chooses the exercise: library or generated cantus, and the kind of exercise (Brief §17). */
export function ExercisePicker({
  onLoad,
  initial,
  classExercises = [],
  ownFinished,
  profile,
}: {
  onLoad: (l: Loaded) => void;
  initial?: {
    kind: Kind;
    source: string;
    species?: Species;
    ternary?: boolean;
    pulse?: Pulse;
    /** A suspension exercise (tonal stages IV-VI). */
    susp?: Susp;
    /** Three voices (rulebook-three-voice.md), and the part the cantus is in. */
    voices?: 2 | 3 | 4;
    part?: Voice3;
    /** Four voices (rulebook-four-voice.md): the cantus part and, in species 2-5, the moving one. */
    part4?: Voice4;
    moving4?: Voice4;
    /** Four voices, the species combined (Fux Fig.204): the half-note and quarter parts. */
    combined4?: { halves: Voice4; quarters: Voice4 };
    /** Three voices in species 2-5: the voice that moves (with mixed values, the quarters). */
    moving?: Voice3;
    /** Three voices with mixed values (Fux Fig.134): quarters, half notes and the cantus. */
    mixed?: boolean;
    /** Three voices under Kennan: one of his exercises after note against note. */
    k3?: K3Stage;
  };
  /** Library ids a teacher chose for the class, listed first. */
  classExercises?: readonly string[];
  /** The student's own finished work on an exercise (by its id), if there is one. */
  ownFinished?: (exerciseId: string) => Promise<Score | null>;
  /** The rules the exercise will be checked with, so the check before showing it uses them. */
  profile?: ProfileRef;
}) {
  // the tonal stage (Kennan): note against note in a key, on the side each cantus allows
  const tonal = isTonalProfile(profile?.id);
  const [kind, setKind] = useState<Kind>(initial?.kind ?? "above");
  const [species, setSpecies] = useState<Species>(
    initial?.kind === "reduce" && initial.source.includes("|")
      ? (parseReduce(initial.source).species ?? 2)
      : (initial?.species ?? 1),
  );
  // second species as 3:1 (rulebook-second-species.md §8)
  const [ternary, setTernary] = useState<boolean>(
    initial?.ternary ??
      (initial?.kind === "reduce" && parseTonalReduce(initial.source)?.stage === 3),
  );
  const [pulse, setPulse] = useState<Pulse>(initial?.pulse ?? 2);
  const [susp, setSusp] = useState<Susp>(initial?.susp ?? "off");
  // Stage V: convert the given 1:1, or the student's own finished Stage I (Workbook p.30)
  const [ownBasis, setOwnBasis] = useState(false);
  // three voices, note against note, under the profiles that judge them
  const threeOk = profile !== undefined && judgesThree(profile.id);
  // four voices after Fux (modal only)
  const fourOk = profile !== undefined && judgesFour(profile.id) && !tonal;
  const [voices, setVoices] = useState<2 | 3 | 4>(
    initial?.voices === 4 ? (fourOk ? 4 : 2) : threeOk ? (initial?.voices ?? 2) : 2,
  );
  const [part4, setPart4] = useState<Voice4>(initial?.part4 ?? "soprano");
  const [moving4, setMoving4] = useState<Voice4>(initial?.moving4 ?? "alto");
  const four = fourOk && voices === 4;
  // the species combined (rulebook-four-voice-combined.md): half notes, quarters and ligatures
  const [combined4, setCombined4] = useState<boolean>(initial?.combined4 !== undefined);
  const [halves4, setHalves4] = useState<Voice4>(initial?.combined4?.halves ?? "soprano");
  const [quarters4, setQuarters4] = useState<Voice4>(initial?.combined4?.quarters ?? "alto");
  const [part, setPart] = useState<Voice3>(initial?.part ?? "upper");
  const [moving, setMoving] = useState<Voice3>(initial?.moving ?? "middle");
  const [mixed, setMixed] = useState<boolean>(initial?.mixed ?? false);
  const three = threeOk && voices === 3;
  // Kennan's exercises after note against note (rulebook-three-voice-kennan.md): "1:1" or a kind
  const [k3, setK3] = useState<K3Stage | "1:1">(initial?.k3 ?? "1:1");
  // each profile offers only the cantus that fit its style, modal or major/minor; the tonal
  // florid stages only the metred cantus
  const florid = tonal && species > 1;
  /** The suspension exercise a stage asks for, if the choice fits the stage. */
  const suspFor = (ratio: KennanStage, su: Susp = susp): Susp =>
    su === "off"
      ? "off"
      : ratio === "sync"
        ? su.startsWith("labels")
          ? su
          : "off"
        : ratio === "div2"
          ? su === "ties"
            ? su
            : "off"
          : ratio === "mixed" && su === "passage"
            ? su
            : "off";
  const suspOffered = (e: CantusEntry, su: Susp): boolean =>
    e.metre !== undefined &&
    (su.startsWith("labels")
      ? labelsOffered(e)
      : su === "ties"
        ? tiesOffered(e, e.kennan?.[0] ?? "above")
        : passageOffered(e, e.kennan?.[0] ?? "above"));
  const floridOffered = (e: CantusEntry, ratio: KennanStage, su: Susp = susp) =>
    suspFor(ratio, su) !== "off"
      ? suspOffered(e, suspFor(ratio, su))
      : floridOfferedPlain(e, ratio);
  const floridOfferedPlain = (e: CantusEntry, ratio: KennanStage) =>
    e.metre !== undefined &&
    (ratio === "sync"
      ? syncOffered(e, e.kennan?.[0] ?? "above")
      : ratio === "mixed"
        ? mixedOffered(e, e.kennan?.[0] ?? "above")
        : typeof ratio === "string"
          ? dividedOffered(e, e.kennan?.[0] ?? "above", ratio)
          : floridRatios(e, e.kennan?.[0] ?? "above").includes(ratio as FloridRatio));
  const offered = libraryFor(profile?.id).filter((e) =>
    four
      ? fourOffered(e, profile?.id).length > 0 ||
        (combined4 && fourCombinedOffered(e, profile?.id).length > 0)
      : three
        ? tonal && kind === "spot"
          ? threeDrillOffered(e, drillStageOf(species, ternary) === 2 ? 2 : 1)
          : tonal && k3 !== "1:1"
            ? kennan3Stages(e.id).includes(k3)
            : threeOffered(e, profile?.id).length > 0
        : tonal && kind === "elaborate"
          ? e.metre !== undefined &&
            KENNAN_BASES[e.id] !== undefined &&
            !e.chromatic &&
            !e.marks &&
            !e.rhythm
          : tonal && (kind === "spot" || kind === "reduce")
            ? drillOffered(e, drillStageOf(species, ternary) ?? 1)
            : florid
              ? floridOffered(e, ratioOf(species, ternary, pulse))
              : !tonal || oneToOneOffered(e, e.kennan?.[0] ?? "above"),
  );
  const elab = initial?.kind === "elaborate" ? parseElaborate(initial.source) : null;
  const red = initial?.kind === "reduce" ? parseReduce(initial.source) : null;
  const [chosenSource, setSource] = useState<string>(
    elab?.cantusId ??
      red?.cantusId ??
      (initial?.kind === "reduce" ? undefined : initial?.source) ??
      offered[0]?.id ??
      "",
  );
  const [position, setPosition] = useState<Position>(
    elab?.position ?? red?.position ?? (initial?.kind === "below" ? "below" : "above"),
  );
  const [origin, setOrigin] = useState<FrameOrigin>(elab?.origin ?? (tonal ? "punctus" : "fux"));
  const [figure, setFigure] = useState<string>(red?.figure ?? REDUCIBLE[0]?.id ?? "");
  const [passageFrom, setPassageFrom] = useState<PassageOrigin>(
    red?.origin ?? (tonal ? "punctus" : "fux"),
  );
  const [final, setFinal] = useState<Step>("D");
  const [length, setLength] = useState(10);
  const [band, setBand] = useState<Band>("introductory");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  // a profile of another style (modal or major/minor) does not offer every cantus: fall back
  const source =
    chosenSource === GENERATE ||
    offered.some((e) => e.id === chosenSource) ||
    (tonal &&
      kind === "cantus" &&
      (findMelody(chosenSource) !== undefined ||
        chosenSource === MELODY_SPOT ||
        isSequenceSource(chosenSource)))
      ? chosenSource
      : (offered[0]?.id ?? "");
  const entry = findCantus(source);

  /** The frame to elaborate, from where the student chose; null with a message if there is none. */
  const frameFor = async (
    cantusId: string,
    pos: Position,
    from: FrameOrigin,
  ): Promise<Frame | null> => {
    const e = findCantus(cantusId);
    if (!e) return null;
    if (from === "fux") {
      const f = fuxFrame(cantusId, pos);
      if (!f)
        setMessage(
          `Fux wrote no first-species counterpoint ${pos} this cantus. Choose another frame, or one of his cantus in D, E, F, G or A.`,
        );
      return f;
    }
    if (from === "own") {
      // the student's first-species exercise on this cantus and side, by its own id
      const own = ownFinished ? await ownFinished(counterpointExercise(e, pos).id) : null;
      const raw = own?.context?.species === 1 ? counterpointLine(own) : null;
      const line = raw?.every((p): p is Pitch => p !== null) ? raw : null;
      if (!line)
        setMessage(
          `You have not finished a first-species counterpoint ${pos} this cantus yet. Write one first (Counterpoint ${pos}, first species), or choose another frame.`,
        );
      return line ? { origin: "own", pitches: line, label: "your own first species" } : null;
    }
    setBusy("Writing a first-species frame…");
    try {
      const r = await run({ kind: "solutions", score: counterpointExercise(e, pos), count: 1 });
      const best = r.solutions[0];
      if (!best) setMessage("No first-species frame was found for this cantus.");
      return best
        ? { origin: "punctus", pitches: best.line, label: "a first species Punctus wrote" }
        : null;
    } catch (err) {
      if (!(err instanceof Cancelled)) setMessage("Something went wrong writing the frame.");
      return null;
    } finally {
      setBusy(null);
    }
  };

  /**
   * Elaborate a 1:1 into 2:1 (rulebook-tonal-task-variety.md §2): the given 1:1 where Punctus
   * keeps an answer, or the student's own finished Stage I, which must have no error or warning
   * (TV.CHAIN.FRAME) and must leave a clean 2:1 possible.
   */
  const loadTonalElaborate = async (cantusId: string, pos: Position, from: FrameOrigin) => {
    setMessage(null);
    const e = findCantus(cantusId);
    if (!e) return;
    const o = from === "own" ? "own" : "punctus";
    if (o !== from) setOrigin(o);
    let frame: Pitch[] | null;
    if (o === "punctus") {
      const side = baseSide(e);
      if (!elaborateOffered(e, pos)) {
        setMessage(
          side && side !== pos
            ? `The given 1:1 on this cantus is ${side} it. Choose ${side === "above" ? "Above" : "Below"}, or elaborate your own Stage I.`
            : "Punctus keeps no 2:1 elaboration of the given 1:1 on this cantus yet. Choose another cantus, or elaborate your own Stage I.",
        );
        return;
      }
      frame = (KENNAN_BASES[e.id] ?? "").split(" ").map(parsePitch);
    } else {
      const own = ownFinished ? await ownFinished(kennanExercise(e, pos, 1).id) : null;
      const raw = own ? counterpointLine(own) : null;
      frame = raw?.every((p): p is Pitch => p !== null) ? raw : null;
      if (!own || !frame) {
        setMessage(
          `You have not finished a note-against-note (Stage I) counterpoint ${pos} this cantus yet. Write one first, or choose the given 1:1.`,
        );
        return;
      }
      if (analyse(own).findings.some((f) => f.severity === "error" || f.severity === "warning")) {
        setMessage(
          "Your Stage I counterpoint on this cantus still has an error or a warning. Correct it first: an elaboration keeps the faults of its frame (Kennan p.48).",
        );
        return;
      }
    }
    const score = elaborateTonalExercise(e, pos, frame, o);
    if (o === "own") {
      setBusy("Checking that your 1:1 can be elaborated…");
      try {
        const r = await run({ kind: "solutions", score, count: 1 });
        if (r.solutions.length === 0) {
          setMessage(
            "Punctus found no 2:1 that keeps every note of your 1:1 without an error, so this one is not offered. Try another 1:1, or the given one.",
          );
          return;
        }
      } catch (err) {
        if (!(err instanceof Cancelled)) setMessage("Something went wrong checking the frame.");
        return;
      } finally {
        setBusy(null);
      }
    }
    onLoad({ score, kind: "elaborate", source: elaborateSource(e.id, pos, o) });
  };

  /** Two-voice tonal spot the error (rulebook-tonal-drills.md §1). */
  const loadTonalDrill = async (src: string, sp: Species, tern: boolean) => {
    setMessage(null);
    const st = drillStageOf(sp, tern);
    const stage = st ?? 1;
    if (st === null) {
      setSpecies(1);
      setTernary(false);
    }
    const fits = libraryFor(profile?.id).filter((x) => drillOffered(x, stage));
    const cantus = fits.find((x) => x.id === src) ?? fits[0];
    if (!cantus) return;
    if (cantus.id !== src) setSource(cantus.id);
    const seed = newSeed();
    setBusy("Preparing an exercise with one mistake…");
    try {
      const r = await run({ kind: "tonal-drill", cantusId: cantus.id, stage, seed });
      if (r.drill)
        onLoad({ score: r.drill.score, answer: r.drill.answer, kind: "spot", source: cantus.id });
      else setMessage("No suitable exercise was found for this cantus. Try again or pick another.");
    } catch (err) {
      if (!(err instanceof Cancelled)) setMessage("Something went wrong preparing the exercise.");
    } finally {
      setBusy(null);
    }
  };

  /** Three-voice spot the error (Workbook pp.45-46): 1:1 or 2:1, made in the solver worker. */
  const loadThreeDrill = async (src: string, st: DrillStage | null) => {
    setMessage(null);
    const stage: ThreeDrillStage = st === 2 ? 2 : 1;
    if (st !== stage) {
      setSpecies(1);
      setTernary(false);
    }
    const fits = libraryFor(profile?.id).filter((x) => threeDrillOffered(x, stage));
    const cantus = fits.find((x) => x.id === src) ?? fits[0];
    if (!cantus) return;
    if (cantus.id !== src) setSource(cantus.id);
    const seed = newSeed();
    setBusy("Preparing a three-voice exercise with one mistake…");
    try {
      const r = await run({ kind: "three-drill", cantusId: cantus.id, stage, seed });
      if (r.drill)
        onLoad({ score: r.drill.score, answer: r.drill.answer, kind: "spot", source: cantus.id });
      else setMessage("No suitable exercise was found for this cantus. Try again or pick another.");
    } catch (err) {
      if (!(err instanceof Cancelled)) setMessage("Something went wrong preparing the exercise.");
    } finally {
      setBusy(null);
    }
  };

  /** Stage V on the student's own finished Stage I (TV.CHAIN.FRAME: it must be clean first). */
  const loadOwnDivided = async (e: CantusEntry, side: Position, stage: DividedStage) => {
    setMessage(null);
    const own = ownFinished ? await ownFinished(kennanExercise(e, side, 1).id) : null;
    const raw = own ? counterpointLine(own) : null;
    const line = raw?.every((p): p is Pitch => p !== null) ? raw : null;
    if (!own || !line) {
      setMessage(
        `You have not finished a note-against-note (Stage I) counterpoint ${side} this cantus yet. Write one first, or convert the given 1:1.`,
      );
      return;
    }
    if (analyse(own).findings.some((f) => f.severity === "error" || f.severity === "warning")) {
      setMessage(
        "Your Stage I counterpoint on this cantus still has an error or a warning. Correct it first: a conversion keeps the faults of its basis (Kennan p.48).",
      );
      return;
    }
    onLoad({ score: dividedOwnExercise(e, side, stage, line), kind: side, source: e.id });
  };

  const loadElaborate = async (cantusId: string, pos: Position, from: FrameOrigin, sp: Species) => {
    if (tonal) return loadTonalElaborate(cantusId, pos, from);
    setMessage(null);
    const e = findCantus(cantusId);
    const target: FloridSpecies = sp === 1 ? 2 : sp;
    if (!e) return;
    const frame = await frameFor(cantusId, pos, from);
    if (!frame) return;
    setBusy("Checking that this frame can be elaborated…");
    try {
      const r = await prepareElaborate(e, pos, target, frame, profile);
      if ("message" in r) setMessage(r.message);
      else onLoad(r.loaded);
    } catch (err) {
      if (!(err instanceof Cancelled)) setMessage("Something went wrong checking the frame.");
    } finally {
      setBusy(null);
    }
  };

  const loadReduce = (id: string) => {
    setMessage(null);
    const m = REDUCIBLE.find((x) => x.id === id);
    if (m) onLoad({ score: reduceExercise(m), kind: "reduce", source: m.id });
  };

  /** Reduce a florid line that is not Fux's: one the solver writes, or the student's own. */
  const loadReduceLine = async (
    from: Exclude<PassageOrigin, "fux">,
    cantusId: string,
    pos: Position,
    sp: FloridSpecies,
  ) => {
    setMessage(null);
    const e = findCantus(cantusId);
    if (!e) return;
    const exercise = speciesExercise(e, pos, sp);
    let line: Score | null = null;
    if (from === "own") {
      line = ownFinished ? await ownFinished(exercise.id) : null;
      if (!line) {
        setMessage(
          `You have not finished a ${ORDINAL_NAME[sp]}-species counterpoint ${pos} this cantus yet. Write one first (Counterpoint ${pos}, ${ORDINAL_NAME[sp]} species), or choose another passage.`,
        );
        return;
      }
    } else {
      setBusy(`Writing a ${ORDINAL_NAME[sp]}-species line…`);
      let replaced = false;
      try {
        const scored = profile ? { ...exercise, profile } : exercise;
        // a few seeds are enough for one good line, and keep the wait short
        const r = await run({ kind: "solutions", score: scored, count: 1, tries: 6 });
        const best = r.solutions[0];
        line = best ? (best.score ?? withLine(scored, best.line)) : null;
        if (!line) setMessage(`No ${ORDINAL_NAME[sp]}-species line was found for this cantus.`);
      } catch (err) {
        // a newer choice replaced this one, and shows its own progress
        if (err instanceof Cancelled) replaced = true;
        else setMessage("Something went wrong writing the line.");
      } finally {
        if (!replaced) setBusy(null);
      }
    }
    const cpt = line ? passageText(line) : null;
    if (!cpt) return;
    onLoad({
      score: reduceLineExercise(e, pos, sp, cpt, from),
      kind: "reduce",
      source: reduceSource(from, cantusId, pos, sp),
    });
  };

  /** Reduce a tonal line to its basis (rulebook-tonal-drills.md §2): the kept answer or the student's. */
  const loadTonalReduce = async (from: TonalPassageOrigin, cantusId: string, stage: DrillStage) => {
    setMessage(null);
    const e = findCantus(cantusId);
    if (!e || stage === 1) return;
    let line: Pitch[] | null;
    const name = stage === "sync" ? "syncopated line" : `${stage}:1 line`;
    if (from === "own") {
      const id = kennanExercise(e, tonalSide(e), stage as KennanStage).id;
      const own = ownFinished ? await ownFinished(id) : null;
      line = own ? lineOf(own) : null;
      if (!line) {
        setMessage(
          `You have not finished a ${name} on this cantus yet. Write one first (Counterpoint, this stage), or reduce Punctus's own answer.`,
        );
        return;
      }
    } else line = keptLine(e, stage);
    if (!line) {
      setMessage(`Punctus keeps no ${name} on this cantus.`);
      return;
    }
    onLoad({
      score: tonalReduceExercise(e, stage, line, from),
      kind: "reduce",
      source: tonalReduceSource(from, cantusId, stage),
    });
  };

  const reduceNow = (
    from: PassageOrigin,
    cantusId: string,
    pos: Position,
    sp: Species,
    fig: string,
  ) =>
    from === "fux"
      ? loadReduce(fig)
      : loadReduceLine(
          from,
          cantusId === GENERATE ? (offered[0]?.id ?? "") : cantusId,
          pos,
          sp === 1 ? 2 : sp,
        );

  /**
   * A three-voice exercise on a cantus, with the cantus in `pt` (or the first part offered); in
   * species 2-5 (modal) one added voice moves, `mv` if offered.
   */
  const loadThree = (
    src: string,
    pt: Voice3 = part,
    sp: Species = species,
    mv: Voice3 = moving,
    kk: K3Stage | "1:1" = k3,
    mx: boolean = mixed,
  ) => {
    setMessage(null);
    const e = findCantus(src);
    if (!e || !profile) return;
    if (tonal && kk !== "1:1") {
      const score = kennan3Stages(e.id).includes(kk) ? kennan3Exercise(e.id, kk) : null;
      if (score) {
        onLoad({ score, kind: "above", source: e.id });
        return;
      }
      setK3("1:1");
    }
    const parts = threeOffered(e, profile.id);
    const p = parts.includes(pt) ? pt : parts[0];
    if (!p) return;
    if (p !== part) setPart(p);
    if (mx && !tonal) {
      const qs = threeMixedOffered(e, p, profile.id);
      const qv = qs.includes(mv) ? mv : qs[0];
      if (qv) {
        if (qv !== moving) setMoving(qv);
        onLoad({ score: threeMixedExercise(e, p, qv, profile.id), kind: "above", source: e.id });
        return;
      }
      setMixed(false);
    }
    if (sp > 1 && !tonal) {
      const combos = threeSpeciesOffered(e, p, profile.id).filter((c) => c.species === sp);
      const c = combos.find((x) => x.moving === mv) ?? combos[0];
      if (c) {
        if (c.moving !== moving) setMoving(c.moving);
        onLoad({
          score: threeSpeciesExercise(e, p, c.species, c.moving, profile.id),
          kind: "above",
          source: e.id,
        });
        return;
      }
      setSpecies(1);
    }
    onLoad({ score: threeVoiceExercise(e, p, profile.id), kind: "above", source: e.id });
  };

  /** A four-voice exercise on a cantus: the cantus in `pt`, species `sp`, `mv` moving, or the
   * nearest arrangement offered. */
  const loadFour = (
    src: string,
    pt: Voice4 = part4,
    sp: Species = species,
    mv: Voice4 = moving4,
    cmb: boolean = combined4,
  ) => {
    setMessage(null);
    const e = findCantus(src);
    if (!e || !profile) return;
    if (cmb && loadCombined4(src, pt)) return;
    if (combined4) setCombined4(false);
    const all = fourOffered(e, profile.id);
    const inPart = all.filter((c) => c.part === pt);
    const pool = inPart.length ? inPart : all;
    const c =
      pool.find((x) => x.species === sp && (sp === 1 || x.moving === mv)) ??
      pool.find((x) => x.species === sp) ??
      pool.find((x) => x.species === 1) ??
      pool[0];
    if (!c) return;
    if (c.part !== part4) setPart4(c.part);
    if (c.species !== species) setSpecies(c.species);
    if (c.moving && c.moving !== moving4) setMoving4(c.moving);
    onLoad({
      score: fourVoiceExercise(e, c.part, profile.id, c.species, c.moving),
      kind: "above",
      source: e.id,
    });
  };

  const loadFourPlain = (src: string, pt: Voice4, sp: Species, mv: Voice4 = moving4) =>
    loadFour(src, pt, sp, mv, false);

  /** A combined exercise on a cantus: the cantus in `pt`, half notes in `h`, quarters in `q`, or
   * the nearest arrangement offered. */
  const loadCombined4 = (
    src: string,
    pt: Voice4 = part4,
    h: Voice4 = halves4,
    q: Voice4 = quarters4,
  ) => {
    setMessage(null);
    const e = findCantus(src);
    if (!e || !profile) return false;
    const all = fourCombinedOffered(e, profile.id);
    const inPart = all.filter((c) => c.part === pt);
    const pool = inPart.length ? inPart : all;
    const c =
      pool.find((x) => x.halves === h && x.quarters === q) ??
      pool.find((x) => x.halves === h) ??
      pool.find((x) => x.quarters === q) ??
      pool[0];
    if (!c) return false;
    if (c.part !== part4) setPart4(c.part);
    if (c.halves !== halves4) setHalves4(c.halves);
    if (c.quarters !== quarters4) setQuarters4(c.quarters);
    setCombined4(true);
    onLoad({ score: fourCombinedExercise(e, c, profile.id), kind: "above", source: e.id });
    return true;
  };

  const load = async (
    k: Kind,
    src: string,
    sp: Species = species,
    tern: boolean = ternary,
    pl: Pulse = pulse,
    suNow: Susp = susp,
  ) => {
    setMessage(null);
    if (four && (k === "above" || k === "below")) return loadFour(src);
    if (three && (k === "above" || k === "below")) return loadThree(src);
    if (k === "elaborate") {
      const s = src === GENERATE ? (offered[0]?.id ?? "") : src;
      if (sp === 1 && !tonal) setSpecies(2);
      return loadElaborate(s, position, origin, sp);
    }
    if (k === "reduce" && tonal) {
      const st = drillStageOf(sp, tern);
      const stage = st === null || st === 1 ? 2 : st;
      if (stage !== st) {
        setSpecies(2);
        setTernary(false);
      }
      const fits = libraryFor(profile?.id).filter((x) => drillOffered(x, stage));
      const id = fits.some((x) => x.id === src) ? src : (fits[0]?.id ?? "");
      if (id !== src) setSource(id);
      return loadTonalReduce(passageFrom === "own" ? "own" : "punctus", id, stage);
    }
    if (k === "reduce") {
      if (sp === 1) setSpecies(2);
      return reduceNow(passageFrom, src, position, sp, figure);
    }
    const e = findCantus(src);
    if (k === "cantus" && tonal) {
      // Kennan's single melodic line: write one, or find the error in one (library/melodies.ts)
      if (src === MELODY_SPOT) {
        const d = melodyDrill(newSeed());
        if (d) onLoad({ score: d.score, answer: d.answer, kind: k, source: src });
        return;
      }
      // sequence (library/sequences.ts): complete a pattern, or answer a cantus's sequence
      const pat = src.startsWith(SEQ_PREFIX)
        ? findPattern(src.slice(SEQ_PREFIX.length))
        : undefined;
      if (pat) {
        onLoad({ score: sequenceExercise(pat), kind: k, source: src });
        return;
      }
      const sc = findSequenceCantus(src);
      if (sc) {
        onLoad({ score: answerExercise(sc), kind: k, source: src });
        return;
      }
      const m = findMelody(src) ?? MELODY_MODELS[0];
      if (!m) return;
      if (m.id !== src) setSource(m.id);
      onLoad({ score: melodyExercise(m), kind: k, source: m.id });
      return;
    }
    if (k === "cantus") {
      onLoad({ score: cantusExercise(final, length), kind: k, source: src });
      return;
    }
    if (k === "spot" && tonal && three) return loadThreeDrill(src, drillStageOf(sp, tern));
    if (k === "spot" && tonal) return loadTonalDrill(src, sp, tern);
    if (k === "spot") {
      const cantus = e ?? offered[0];
      if (!cantus) return;
      const seed = newSeed();
      setBusy("Preparing an exercise with one mistake…");
      try {
        const r = await run({
          kind: "drill",
          cantus,
          position: seed % 2 ? "below" : "above",
          seed,
        });
        if (r.drill)
          onLoad({ score: r.drill.score, answer: r.drill.answer, kind: k, source: cantus.id });
        else
          setMessage("No suitable exercise was found for this cantus. Try again or pick another.");
      } catch (err) {
        if (!(err instanceof Cancelled)) setMessage("Something went wrong preparing the exercise.");
      } finally {
        setBusy(null);
      }
      return;
    }
    if (src === GENERATE) return; // waits for the Generate button
    if (e && tonal) {
      const sides = e.kennan ?? ["above", "below"];
      const side: Position = sides.includes(k as Position)
        ? (k as Position)
        : (sides[0] ?? "above");
      if (side !== k) setKind(side);
      if (side !== position) setPosition(side);
      const ratio = e.metre ? ratioOf(sp, tern, pl) : 1;
      const su = suspFor(ratio, suNow);
      if (su !== "off" && suspOffered(e, su)) {
        const score = su.startsWith("labels")
          ? labelExercise(e, su === "labels-upper" ? "upper" : "lower")
          : su === "ties"
            ? tiesExercise(e, side)
            : passageExercise(e, side);
        onLoad({ score, kind: side, source: src });
        return;
      }
      if (ownBasis && typeof ratio === "string" && ratio.startsWith("div"))
        return loadOwnDivided(e, side, ratio as DividedStage);
      onLoad({ score: kennanExercise(e, side, ratio), kind: side, source: src });
      return;
    }
    if (e)
      onLoad({
        score: speciesExercise(e, k, sp, tern),
        kind: k,
        source: src,
      });
  };

  const generate = async () => {
    if (kind !== "above" && kind !== "below") return;
    const seed = newSeed();
    setBusy("Generating and checking a new cantus…");
    setMessage(null);
    try {
      const r = await run({
        kind: "generate",
        config: {
          final,
          length,
          position: kind,
          band,
          seed,
          species,
          ternary,
          ...(profile ? { profile } : {}),
        },
      });
      if (r.generated) {
        const g = r.generated;
        onLoad({
          score: g.score,
          kind,
          source: GENERATE,
          note:
            species === 1
              ? `Generated cantus in ${final}, ${length} notes, ${BAND_LABEL[g.difficulty.band].toLowerCase()} (seed ${seed}). Checked before it was shown: it has an answer that breaks none of your rules.`
              : `Generated cantus in ${final}, ${length} notes, ${BAND_LABEL[g.difficulty.band].toLowerCase()} (seed ${seed}; level judged on first species). Checked before it was shown: it has an answer in this species that breaks none of your rules.`,
        });
      } else {
        setMessage(
          "No cantus in that band was found this time. Try again, or another length or level.",
        );
      }
    } catch (err) {
      if (!(err instanceof Cancelled)) setMessage("Something went wrong while generating.");
    } finally {
      setBusy(null);
    }
  };

  const generated = source === GENERATE && (kind === "above" || kind === "below");
  const counterpoint = kind === "above" || kind === "below";

  const elaborate = kind === "elaborate";
  const reduce = kind === "reduce";
  const reduceLine = reduce && passageFrom !== "fux";

  return (
    <section className="picker" aria-label="Exercise">
      <fieldset className="field task">
        <legend className="eyebrow">Exercise</legend>
        <div className="seg">
          {TASKS.map(([t, label]) => {
            const k: Kind = t === "counterpoint" ? position : t;
            return (
              <label key={t}>
                <input
                  type="radio"
                  name="kind"
                  value={t}
                  disabled={
                    tonal &&
                    t !== "counterpoint" &&
                    t !== "spot" &&
                    t !== "reduce" &&
                    t !== "cantus" &&
                    t !== "elaborate"
                  }
                  checked={t === "counterpoint" ? counterpoint : kind === t}
                  onChange={() => {
                    setKind(k);
                    const src =
                      (k === "spot" || k === "elaborate") && source === GENERATE
                        ? (offered[0]?.id ?? "")
                        : source;
                    setSource(src);
                    void load(k, src);
                  }}
                />
                {tonal && t === "cantus" ? "Melody and sequence" : label}
              </label>
            );
          })}
        </div>
      </fieldset>
      {tonal && kind === "cantus" && (
        <label className="field">
          <span className="eyebrow">Melody or sequence</span>
          <select
            data-testid="melody"
            value={
              findMelody(source) || source === MELODY_SPOT || isSequenceSource(source)
                ? source
                : (MELODY_MODELS[0]?.id ?? "")
            }
            onChange={(e) => {
              setSource(e.target.value);
              void load("cantus", e.target.value);
            }}
          >
            <optgroup label="Write a melody (Kennan ch. 2)">
              {MELODY_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {melodyLabel(m)}
                </option>
              ))}
            </optgroup>
            <optgroup label="Find the error (Kennan Workbook p. 1)">
              <option value={MELODY_SPOT}>A melody with one mistake</option>
            </optgroup>
            <optgroup label="Complete the sequence (Kennan Workbook pp. 43, 55)">
              {SEQUENCE_PATTERNS.map((p) => (
                <option key={p.id} value={`${SEQ_PREFIX}${p.id}`}>
                  {patternLabel(p)}
                </option>
              ))}
            </optgroup>
            <optgroup label="Answer the sequence (Kennan Workbook p. 11)">
              {SEQUENCE_CANTUS.map((e) => (
                <option key={e.id} value={e.id}>
                  2:1 below a cantus with a sequence, {e.key}, {e.metre}
                </option>
              ))}
            </optgroup>
          </select>
        </label>
      )}
      {tonal && kind === "cantus" && source === MELODY_SPOT && (
        <button
          type="button"
          data-testid="melody-another"
          onClick={() => void load("cantus", MELODY_SPOT)}
        >
          Another melody
        </button>
      )}
      {reduce && tonal && (
        <label className="field">
          <span className="eyebrow">From</span>
          <select
            data-testid="passage-origin"
            value={passageFrom === "own" ? "own" : "punctus"}
            onChange={(e) => {
              const from = e.target.value as TonalPassageOrigin;
              setPassageFrom(from);
              void load("reduce", source);
            }}
          >
            {(Object.keys(TONAL_PASSAGE_LABEL) as TonalPassageOrigin[]).map((o) => (
              <option key={o} value={o}>
                {TONAL_PASSAGE_LABEL[o]}
              </option>
            ))}
          </select>
        </label>
      )}
      {reduce && !tonal && (
        <label className="field">
          <span className="eyebrow">From</span>
          <select
            data-testid="passage-origin"
            value={passageFrom}
            onChange={(e) => {
              const from = e.target.value as PassageOrigin;
              setPassageFrom(from);
              const sp = species === 1 ? 2 : species;
              if (sp !== species) setSpecies(sp);
              void reduceNow(from, source, position, sp, figure);
            }}
          >
            {(Object.keys(PASSAGE_LABEL) as PassageOrigin[]).map((o) => (
              <option key={o} value={o}>
                {PASSAGE_LABEL[o]}
              </option>
            ))}
          </select>
        </label>
      )}
      {tonal && kind === "cantus" ? null : reduce && !reduceLine && !tonal ? (
        <label className="field">
          <span className="eyebrow">Passage</span>
          <select
            data-testid="figure"
            value={figure}
            onChange={(e) => {
              setFigure(e.target.value);
              loadReduce(e.target.value);
            }}
          >
            {([2, 3, 4, 5] as const).map((sp) => (
              <optgroup
                key={sp}
                label={`Fux, ${["", "", "second", "third", "fourth", "fifth"][sp]} species`}
              >
                {REDUCIBLE.filter((m) => m.species === sp).map((m) => (
                  <option key={m.id} value={m.id}>
                    {reducibleName(m)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      ) : (
        <label className="field">
          <span className="eyebrow">Cantus</span>
          <select
            value={source}
            disabled={kind === "cantus"}
            onChange={(e) => {
              setSource(e.target.value);
              void load(kind, e.target.value);
            }}
          >
            {classExercises.length > 0 && (
              <optgroup label="Your class">
                {offered
                  .filter((x) => classExercises.includes(x.id))
                  .map((x) => (
                    <option key={`class-${x.id}`} value={x.id}>
                      {x.name}
                    </option>
                  ))}
              </optgroup>
            )}
            {[
              [
                "Historical",
                offered.filter((x) => x.origin === "historical" && x.style === "modal"),
              ],
              [
                tonal ? "Historical, whole notes" : "Historical, major and minor",
                offered.filter(
                  (x) => x.origin === "historical" && x.style === "tonal" && !x.fermatas,
                ),
              ],
              [
                tonal ? "Punctus originals, in a metre" : "Punctus originals",
                offered.filter(
                  (x) => x.origin === "original" && !x.chromatic && !x.rhythm && !x.phrases,
                ),
              ],
              ["Two phrases (Kennan ch. 3)", offered.filter((x) => x.phrases)],
              [
                "Chromatic (Kennan ch. 5)",
                offered.filter((x) => x.chromatic && !x.keys && !x.marks),
              ],
              ["Imply altered harmonies at * (Kennan Workbook)", offered.filter((x) => x.marks)],
              ["Modulation (Kennan ch. 5)", offered.filter((x) => x.keys && !x.profiles)],
              ["Modulation (Bach's key plans)", offered.filter((x) => x.keys && x.profiles)],
              ["Freer rhythm (Kennan)", offered.filter((x) => x.rhythm && !x.fermatas)],
              ["Chorale tunes (Kennan Workbook)", offered.filter((x) => x.fermatas)],
            ].map(([label, entries]) =>
              (entries as typeof offered).length === 0 ? null : (
                <optgroup key={label as string} label={label as string}>
                  {(entries as typeof offered).map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </optgroup>
              ),
            )}
            {kind !== "spot" &&
              !elaborate &&
              !reduce &&
              !three &&
              !four &&
              offered.some((x) => x.style === "modal") && (
                <option value={GENERATE}>Generate a new cantus…</option>
              )}
          </select>
        </label>
      )}
      {(threeOk || fourOk) && (counterpoint || (tonal && kind === "spot")) && (
        <fieldset className="field ratio" data-testid="voices">
          <legend className="eyebrow">Voices</legend>
          <div className="seg">
            {([2, 3, 4] as const).map((n) => (
              <label
                key={n}
                title={
                  n === 4
                    ? "Four voices, Fux's five species"
                    : n === 3
                      ? "Three voices"
                      : "Two voices, every species"
                }
              >
                <input
                  type="radio"
                  name="voices"
                  value={n}
                  checked={voices === n}
                  disabled={(n === 3 && !threeOk) || (n === 4 && !fourOk)}
                  onChange={() => {
                    setVoices(n);
                    if (kind === "spot") {
                      if (n === 3) void loadThreeDrill(source, drillStageOf(species, ternary));
                      else void loadTonalDrill(source, species, ternary);
                      return;
                    }
                    if (n === 4) {
                      setTernary(false);
                      const fits = libraryFor(profile?.id).filter(
                        (x) => fourOffered(x, profile?.id).length > 0,
                      );
                      const src = fits.some((x) => x.id === source) ? source : (fits[0]?.id ?? "");
                      if (src !== source) setSource(src);
                      loadFourPlain(src, part4, 1, moving4);
                    } else if (n === 3) {
                      if (tonal) setSpecies(1);
                      setTernary(false);
                      const fits = libraryFor(profile?.id).filter(
                        (x) => threeOffered(x, profile?.id).length > 0,
                      );
                      const src = fits.some((x) => x.id === source) ? source : (fits[0]?.id ?? "");
                      if (src !== source) setSource(src);
                      loadThree(src);
                    } else
                      void load(kind === "above" || kind === "below" ? kind : "above", source, 1);
                  }}
                />
                {n}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {three && counterpoint && (
        <fieldset className="field side" data-testid="cantus-part">
          <legend className="eyebrow">Cantus voice</legend>
          <div className="seg">
            {(["upper", "middle", "lower"] as const).map((pt) => (
              <label key={pt} title={CANTUS_AT[pt]}>
                <input
                  type="radio"
                  name="cantus-part"
                  value={pt}
                  checked={part === pt}
                  disabled={!entry || !threeOffered(entry, profile?.id).includes(pt)}
                  onChange={() => {
                    setPart(pt);
                    loadThree(source, pt);
                  }}
                />
                {pt === "upper" ? "On top" : pt === "middle" ? "Middle" : "Bottom"}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {three && counterpoint && tonal && (
        <label className="field" data-testid="kennan3-kind">
          <span className="eyebrow">Exercise</span>
          <select
            value={k3}
            onChange={(ev) => {
              const kk = ev.target.value as K3Stage | "1:1";
              setK3(kk);
              const fits = libraryFor(profile?.id).filter((x) =>
                kk === "1:1"
                  ? threeOffered(x, profile?.id).length > 0
                  : kennan3Stages(x.id).includes(kk),
              );
              const src = fits.some((x) => x.id === source) ? source : (fits[0]?.id ?? "");
              if (src !== source) setSource(src);
              loadThree(src, part, species, moving, kk);
            }}
          >
            <option value="1:1">Note against note</option>
            {K3_STAGES.map((st) => (
              <option
                key={st}
                value={st}
                disabled={!libraryFor(profile?.id).some((x) => kennan3Stages(x.id).includes(st))}
              >
                {K3_STAGE_LABEL[st]}
              </option>
            ))}
          </select>
        </label>
      )}
      {three && counterpoint && !tonal && (
        <fieldset className="field species" data-testid="three-species">
          <legend className="eyebrow">Species</legend>
          <div className="seg">
            {([1, 2, 3, 4, 5] as const).map((sp) => (
              <label key={sp} title={SPECIES_NAME[sp]}>
                <input
                  type="radio"
                  name="three-species"
                  value={sp}
                  checked={species === sp && !mixed}
                  disabled={
                    sp > 1 &&
                    !(
                      entry &&
                      threeSpeciesOffered(entry, part, profile?.id).some((c) => c.species === sp)
                    )
                  }
                  onChange={() => {
                    setSpecies(sp);
                    setMixed(false);
                    loadThree(source, part, sp, moving, k3, false);
                  }}
                />
                <span aria-hidden="true">{ROMAN[sp]}</span>
                <span className="visually-hidden">{SPECIES_NAME[sp]}</span>
              </label>
            ))}
            <label title="Mixed values: quarters, half notes and whole notes (Fux, Fig.134)">
              <input
                type="radio"
                name="three-species"
                value="mixed"
                data-testid="three-mixed"
                checked={mixed}
                disabled={!(entry && threeMixedOffered(entry, part, profile?.id).length)}
                onChange={() => {
                  setMixed(true);
                  setSpecies(3);
                  loadThree(source, part, 3, moving, k3, true);
                }}
              />
              <span aria-hidden="true">Mix</span>
              <span className="visually-hidden">
                Mixed values: quarters, half notes and whole notes
              </span>
            </label>
          </div>
        </fieldset>
      )}
      {three && counterpoint && !tonal && (species > 1 || mixed) && (
        <fieldset className="field side" data-testid="moving-part">
          <legend className="eyebrow">{mixed ? "Quarters in" : "Moving voice"}</legend>
          <div className="seg">
            {(["upper", "middle", "lower"] as const).map((mv) => (
              <label
                key={mv}
                title={mixed ? `Quarters in the ${mv} voice` : `The ${mv} voice moves`}
              >
                <input
                  type="radio"
                  name="moving-part"
                  value={mv}
                  checked={moving === mv}
                  disabled={
                    mv === part ||
                    !(
                      entry &&
                      (mixed
                        ? threeMixedOffered(entry, part, profile?.id).includes(mv)
                        : threeSpeciesOffered(entry, part, profile?.id).some(
                            (c) => c.species === species && c.moving === mv,
                          ))
                    )
                  }
                  onChange={() => {
                    setMoving(mv);
                    loadThree(source, part, species, mv);
                  }}
                />
                {mv === "upper" ? "Top" : mv === "middle" ? "Middle" : "Bottom"}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {four && counterpoint && (
        <fieldset className="field side" data-testid="four-cantus-part">
          <legend className="eyebrow">Cantus voice</legend>
          <div className="seg">
            {(["soprano", "alto", "tenor", "bass"] as const).map((pt) => (
              <label key={pt} title={CANTUS_AT4[pt]}>
                <input
                  type="radio"
                  name="four-cantus-part"
                  value={pt}
                  checked={part4 === pt}
                  disabled={
                    !entry ||
                    !(
                      combined4
                        ? fourCombinedOffered(entry, profile?.id)
                        : fourOffered(entry, profile?.id)
                    ).some((c) => c.part === pt)
                  }
                  onChange={() => {
                    setPart4(pt);
                    loadFour(source, pt);
                  }}
                />
                {pt[0]?.toUpperCase()}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {four && counterpoint && (
        <fieldset className="field species" data-testid="four-species">
          <legend className="eyebrow">Species</legend>
          <div className="seg">
            {([1, 2, 3, 4, 5] as const).map((sp) => (
              <label key={sp} title={SPECIES_NAME[sp]}>
                <input
                  type="radio"
                  name="four-species"
                  value={sp}
                  checked={species === sp && !combined4}
                  disabled={
                    !(
                      entry &&
                      fourOffered(entry, profile?.id).some(
                        (c) => c.part === part4 && c.species === sp,
                      )
                    )
                  }
                  onChange={() => {
                    setSpecies(sp);
                    setCombined4(false);
                    loadFourPlain(source, part4, sp);
                  }}
                />
                <span aria-hidden="true">{ROMAN[sp]}</span>
                <span className="visually-hidden">{SPECIES_NAME[sp]}</span>
              </label>
            ))}
            <label title="The species combined: half notes, quarters and ligatures at once (Fux, Fig.204)">
              <input
                type="radio"
                name="four-species"
                value="combined"
                data-testid="four-combined"
                checked={combined4}
                disabled={
                  !(entry && fourCombinedOffered(entry, profile?.id).some((c) => c.part === part4))
                }
                onChange={() => {
                  setSpecies(4);
                  loadCombined4(source, part4);
                }}
              />
              <span aria-hidden="true">Mix</span>
              <span className="visually-hidden">
                The species combined: half notes, quarters and ligatures
              </span>
            </label>
          </div>
        </fieldset>
      )}
      {four && counterpoint && combined4 && (
        <>
          {(["halves", "quarters"] as const).map((which) => (
            <fieldset key={which} className="field side" data-testid={`four-${which}-part`}>
              <legend className="eyebrow">
                {which === "halves" ? "Half notes in" : "Quarters in"}
              </legend>
              <div className="seg">
                {(["soprano", "alto", "tenor", "bass"] as const).map((v) => {
                  const h = which === "halves" ? v : halves4;
                  const q = which === "quarters" ? v : quarters4;
                  return (
                    <label
                      key={v}
                      title={`${which === "halves" ? "Half notes" : "Quarters"} in the ${v}`}
                    >
                      <input
                        type="radio"
                        name={`four-${which}-part`}
                        value={v}
                        checked={(which === "halves" ? halves4 : quarters4) === v}
                        disabled={
                          !(
                            entry &&
                            fourCombinedOffered(entry, profile?.id).some(
                              (c) => c.part === part4 && c.halves === h && c.quarters === q,
                            )
                          )
                        }
                        onChange={() => loadCombined4(source, part4, h, q)}
                      />
                      {v[0]?.toUpperCase()}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </>
      )}
      {four && counterpoint && species > 1 && !combined4 && (
        <fieldset className="field side" data-testid="four-moving-part">
          <legend className="eyebrow">Moving voice</legend>
          <div className="seg">
            {(["soprano", "alto", "tenor", "bass"] as const).map((mv) => (
              <label key={mv} title={`The ${mv} moves`}>
                <input
                  type="radio"
                  name="four-moving-part"
                  value={mv}
                  checked={moving4 === mv}
                  disabled={
                    mv === part4 ||
                    !(
                      entry &&
                      fourOffered(entry, profile?.id).some(
                        (c) => c.part === part4 && c.species === species && c.moving === mv,
                      )
                    )
                  }
                  onChange={() => {
                    setMoving4(mv);
                    loadFourPlain(source, part4, species, mv);
                  }}
                />
                {mv[0]?.toUpperCase()}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {tonal && (counterpoint || kind === "spot" || reduce) && !(three && counterpoint) && (
        <fieldset className="field species" data-testid="stage">
          <legend className="eyebrow">Stage</legend>
          <div className="seg">
            {STAGES.map(([id, numeral, label, ready]) => (
              <label
                key={id}
                title={ready ? label : `${label}: in a later part of the tonal stage`}
              >
                <input
                  type="radio"
                  name="stage"
                  value={id}
                  checked={id === stageOf(species, ternary)}
                  disabled={
                    !ready ||
                    !drillStageOk(kind, id) ||
                    (three && kind === "spot" && id !== "1:1" && id !== "2:1")
                  }
                  onChange={() => {
                    const [sp, tern] = STAGE_SPECIES[id] ?? [1, false];
                    setSpecies(sp);
                    setTernary(tern);
                    // the florid stages are written on the metred cantus
                    const ratio = ratioOf(sp, tern, pulse);
                    const fits = libraryFor(profile?.id).filter((x) => floridOffered(x, ratio));
                    const here = findCantus(source);
                    const src =
                      sp > 1 && !(here && floridOffered(here, ratio))
                        ? (fits[0]?.id ?? source)
                        : source;
                    if (src !== source) setSource(src);
                    void load(kind, src, sp, tern);
                  }}
                />
                <span aria-hidden="true">
                  {numeral} <small>{id}</small>
                </span>
                <span className="visually-hidden">{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {tonal && counterpoint && !three && species === 5 && !ternary && (
        <fieldset className="field ratio" data-testid="pulse">
          <legend className="eyebrow">Notes per beat</legend>
          <div className="seg">
            {([2, 3, 4] as const).map((p) => (
              <label key={p} title={PULSE_NAME[p]}>
                <input
                  type="radio"
                  name="pulse"
                  value={p}
                  checked={pulse === p}
                  onChange={() => {
                    setPulse(p);
                    const fits = libraryFor(profile?.id).filter((x) =>
                      floridOffered(x, ratioOf(5, false, p)),
                    );
                    const here = findCantus(source);
                    const src =
                      here && floridOffered(here, ratioOf(5, false, p))
                        ? source
                        : (fits[0]?.id ?? source);
                    if (src !== source) setSource(src);
                    void load(kind, src, 5, false, p);
                  }}
                />
                {p}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {tonal && counterpoint && !three && species === 5 && !ternary && (
        <fieldset className="field ratio" data-testid="basis">
          <legend className="eyebrow">Basis</legend>
          <div className="seg">
            {(
              [
                [false, "Given", "The given 1:1"],
                [true, "Mine", "My finished Stage I (1:1)"],
              ] as const
            ).map(([own, short, label]) => (
              <label key={short} title={label}>
                <input
                  type="radio"
                  name="basis"
                  value={short}
                  checked={ownBasis === own}
                  onChange={() => {
                    setOwnBasis(own);
                    const e = findCantus(source);
                    const side = (e?.kennan?.[0] ?? position) as Position;
                    if (!e) return;
                    if (own) void loadOwnDivided(e, side, `div${pulse}` as DividedStage);
                    else
                      onLoad({
                        score: kennanExercise(e, side, `div${pulse}`),
                        kind: side,
                        source: e.id,
                      });
                  }}
                />
                {short}
                <span className="visually-hidden">{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {tonal && counterpoint && !three && SUSP_CHOICES[stageOf(species, ternary)] && (
        <fieldset className="field ratio" data-testid="suspensions">
          <legend className="eyebrow">Suspensions</legend>
          <div className="seg">
            {(SUSP_CHOICES[stageOf(species, ternary)] ?? []).map(([id, short, label]) => {
              const ratio = ratioOf(species, ternary, id === "ties" ? 2 : pulse);
              const fits = libraryFor(profile?.id).filter((x) => floridOffered(x, ratio, id));
              const current = suspFor(ratioOf(species, ternary, pulse));
              return (
                <label key={id} title={label}>
                  <input
                    type="radio"
                    name="suspensions"
                    value={id}
                    checked={current === id}
                    disabled={fits.length === 0}
                    onChange={() => {
                      setSusp(id);
                      const pl: Pulse = id === "ties" ? 2 : pulse;
                      if (pl !== pulse) setPulse(pl);
                      const here = findCantus(source);
                      const src =
                        here && floridOffered(here, ratio, id) ? source : (fits[0]?.id ?? source);
                      if (src !== source) setSource(src);
                      void load(kind, src, species, ternary, pl, id);
                    }}
                  />
                  {short}
                  <span className="visually-hidden">{label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}
      {!tonal &&
        !((three || four) && counterpoint) &&
        (counterpoint || elaborate || reduceLine) && (
          <fieldset className="field species" data-testid="species">
            <legend className="eyebrow">{elaborate ? "Into species" : "Species"}</legend>
            <div className="seg">
              {([1, 2, 3, 4, 5] as const).map((sp) => {
                const off = (elaborate || reduceLine) && sp === 1;
                const shown = (elaborate || reduceLine) && species === 1 ? 2 : species;
                return (
                  <label key={sp} title={SPECIES_NAME[sp]}>
                    <input
                      type="radio"
                      name="species"
                      value={sp}
                      checked={shown === sp}
                      disabled={off}
                      onChange={() => {
                        setSpecies(sp);
                        // a generated cantus waits for the Generate button in every species
                        void load(kind, source, sp);
                      }}
                    />
                    <span aria-hidden="true">{ROMAN[sp]}</span>
                    <span className="visually-hidden">{SPECIES_NAME[sp]}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}
      {!tonal && !three && !four && counterpoint && species === 2 && (
        <fieldset className="field ratio" data-testid="ratio">
          <legend className="eyebrow">Notes per bar</legend>
          <div className="seg">
            {([false, true] as const).map((t) => (
              <label
                key={String(t)}
                title={
                  t
                    ? "Three half notes against one (Fux's ternary time)"
                    : "Two half notes against one"
                }
              >
                <input
                  type="radio"
                  name="ratio"
                  value={t ? "3:1" : "2:1"}
                  checked={ternary === t}
                  onChange={() => {
                    setTernary(t);
                    void load(kind, source, species, t);
                  }}
                />
                {t ? "3:1" : "2:1"}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {!((three || four) && counterpoint) &&
        (counterpoint || elaborate || (reduceLine && !tonal)) && (
          <fieldset className="field side" data-testid="position">
            <legend className="eyebrow">Your voice</legend>
            <div className="seg">
              {(["above", "below"] as const).map((pos) => (
                <label key={pos}>
                  <input
                    type="radio"
                    name="side"
                    value={pos}
                    disabled={tonal && entry?.kennan !== undefined && !entry.kennan.includes(pos)}
                    checked={(counterpoint ? kind : position) === pos}
                    onChange={() => {
                      setPosition(pos);
                      if (counterpoint) {
                        setKind(pos);
                        void load(pos, source);
                      } else
                        void (elaborate
                          ? loadElaborate(source, pos, origin, species)
                          : reduceNow(passageFrom, source, pos, species, figure));
                    }}
                  />
                  <SideIcon side={pos} />
                  {pos === "above" ? "Above" : "Below"}
                </label>
              ))}
            </div>
          </fieldset>
        )}
      {elaborate && (
        <>
          <label className="field">
            <span className="eyebrow">Frame</span>
            <select
              data-testid="frame-origin"
              value={origin}
              onChange={(e) => {
                const o = e.target.value as FrameOrigin;
                setOrigin(o);
                void loadElaborate(source, position, o, species);
              }}
            >
              {(Object.keys(FRAME_LABEL) as FrameOrigin[])
                .filter((o) => !tonal || o !== "fux")
                .map((o) => (
                  <option key={o} value={o}>
                    {tonal ? TONAL_FRAME_LABEL[o] : FRAME_LABEL[o]}
                  </option>
                ))}
            </select>
          </label>
        </>
      )}

      {(generated || (kind === "cantus" && !tonal)) && (
        <div className="generator" data-testid="generator">
          <label className="field">
            <span className="eyebrow">Mode</span>
            <select value={final} onChange={(e) => setFinal(e.target.value as Step)}>
              {FINALS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="eyebrow">Notes</span>
            <select value={length} onChange={(e) => setLength(Number(e.target.value))}>
              {Array.from({ length: 9 }, (_, i) => i + 8).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          {generated && (
            <label className="field">
              <span className="eyebrow">Level</span>
              <select value={band} onChange={(e) => setBand(e.target.value as Band)}>
                {BANDS.map((b) => (
                  <option key={b} value={b}>
                    {BAND_LABEL[b]}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            type="button"
            disabled={busy !== null}
            data-testid="generate"
            onClick={() => (generated ? void generate() : void load("cantus", source))}
          >
            {generated ? "Generate" : "Start"}
          </button>
        </div>
      )}
      {busy && (
        <p className="hint" role="status" data-testid="picker-busy">
          {busy}
        </p>
      )}
      {message && (
        <p className="hint" role="status">
          {message}
        </p>
      )}
      {entry && kind !== "cantus" && !(reduce && !reduceLine) && entry.origin === "original" && (
        <p className="hint">This cantus is Punctus's own; a teacher has not reviewed it yet.</p>
      )}
    </section>
  );
}
