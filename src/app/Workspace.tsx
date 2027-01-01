import {
  Fragment,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { layoutScore } from "../engraving/layout";
import { describeScore, describeSelection } from "../editor/describe";
import { initialState, previewScore, reduce, type Command } from "../editor/editor";
import type { NoteRef, ProfileRef, Score } from "../model/types";
import type { Pitch, Step } from "../music/pitch";
import { findCantus, LIBRARY, libraryFor } from "../library/cantus";
import { isTonalProfile, kennanExercise } from "../library/kennan";
import { counterpointExercise, type Starter } from "../library/exercises";
import { ExercisePicker, type Loaded } from "./ExercisePicker";
import { MARKER_ROW, ScoreView } from "./ScoreView";
import { FeedbackPanel } from "./FeedbackPanel";
import { QualityPanel } from "./QualityPanel";
import { PlaybackBar } from "./PlaybackBar";
import { Icon, type IconName } from "./icons";
import { SelectionCard } from "./SelectionCard";
import { Sheet, type SheetName } from "./Sheet";
import { usePlayback, useSound } from "./usePlayback";
import { setSound } from "../audio/sound";
import { analyse } from "../counterpoint/analysis";
import type { Finding } from "../counterpoint/types";
import { LISTED, markerRows, pending, summarise, type Mode } from "../feedback/feedback";
import { SEVERITIES } from "../counterpoint/types";
import { counterpointLine, lineBars, withLine } from "../counterpoint/solver";
import { placeText } from "../feedback/hints";
import type { CorrectionResult } from "../solver/protocol";
import { Fixes, HintCard, ModelSolution, Solutions } from "./HelpPanel";
import { HintPopover } from "./HintPopover";
import { authorOf, modelScore, modelsFor } from "../library/models";
import { useDeadEnd, useFixes, useSolutions } from "./useHelp";
import type { Boot } from "./boot";
import { PROFILES } from "../counterpoint/profiles";
import { compile, settingsForRule, type Changes, type Scope } from "../counterpoint/settings";
import { RuleSelector, shortName } from "./RuleSelector";
import { deserialise, serialise } from "../model/serialise";
import { Autosave } from "../persistence/autosave";
import { readClassHash } from "../persistence/classLink";
import {
  noteSeen,
  RECORD_VERSION,
  touched,
  type Kind,
  type Settings,
  type WorkRecord,
} from "../persistence/records";
import { ProgressPanel } from "./ProgressPanel";
import { ChainBar, LinkReference, ReductionAnswer, type StepState } from "./LinkPanel";
import {
  frameBars,
  frameScore,
  frameText,
  linkOf,
  parseFrame,
  passageScore,
} from "../counterpoint/link";
import { CHAIN, chainStepId, type FloridSpecies, type FrameOrigin } from "../library/linking";
import { ORDINAL_NAME, parseElaborate, prepareElaborate } from "./elaborate";
import { Cancelled } from "../solver/client";
import { shownPitch } from "../feedback/explanations";
import type { Position } from "../library/exercises";
import { SettingsPanel } from "./SettingsPanel";
import { isTernary } from "../model/ternary";
import { isTonal, pinOptions } from "../counterpoint/tonal/score";
import { parseLine, readBasis } from "../counterpoint/tonal/basis";
import { resolveProfile } from "../counterpoint/profiles";
import { tonalPassageScore } from "../library/tonalDrills";
import { floridPinOptions, floridRatio, isFlorid } from "../counterpoint/tonal/floridScore";
import { isSync, syncPinOptions } from "../counterpoint/tonal/fourthScore";
import { LABEL_OPTIONS } from "../counterpoint/tonal/suspensionLabels";
import type { Susp } from "./ExercisePicker";

/** The suspension exercise an exercise id names, for the picker (library/kennanSuspensions.ts). */
const suspOfId = (id: string): Susp =>
  id.endsWith("-labels-upper")
    ? "labels-upper"
    : id.endsWith("-labels-lower")
      ? "labels-lower"
      : id.endsWith("-ties")
        ? "ties"
        : id.endsWith("-mixed-susp")
          ? "passage"
          : "off";
import { eventsInBeat, isDivided } from "../counterpoint/tonal/dividedScore";
import { eventsInBeatRhythm, isFigures, isRhythm } from "../counterpoint/tonal/rhythmScore";
import { eventsInBeatMelody, isMelody, melodyParts } from "../counterpoint/tonal/melodyScore";
import { isThree, movingPart, partOf } from "../counterpoint/three/score";
import { combinedParts4, isFour, movingPart4, partOf4 } from "../counterpoint/four/score";
import { fourModelFor } from "../library/four";
import { fourCombinedModelFor } from "../library/fourCombined";
import { eventsInBeat3, isKennan3 } from "../counterpoint/three/kennanScore";
import type { K3Stage } from "../library/threeKennan";
import { pinOptions3 } from "../counterpoint/three/pins";
import { threeModelFor } from "../library/models";
import { threeSpeciesModelFor } from "../library/threeSpecies";
import { threeMixedModelFor } from "../library/threeMixed";
import type { MovingSpecies } from "../counterpoint/three/species";
import { pinOf } from "../model/operations";
import { keyName, keyOf } from "../counterpoint/tonal/key";

const FIRST = LIBRARY[0] as Starter;

const LETTERS = new Set(["A", "B", "C", "D", "E", "F", "G"]);

/** Maps a key press on the score to an editor command (architecture.md §6). */
export function commandForKey(
  e: Pick<KeyboardEvent, "key" | "shiftKey" | "ctrlKey" | "metaKey" | "altKey">,
  /** Divided activity: digits choose a note's length in pulses, V the other voice. */
  divided = false,
  /** Three voices: V moves to the other voice being written. */
  three = false,
): Command | null {
  const mod = e.ctrlKey || e.metaKey;
  const key = e.key.length === 1 ? e.key.toUpperCase() : e.key;
  if (mod && key === "Z") return { type: e.shiftKey ? "redo" : "undo" };
  if (mod && key === "Y") return { type: "redo" };
  if (mod || e.altKey) return null;
  if (LETTERS.has(key)) return { type: "letter", step: key as Step };
  if ((divided || three) && key === "V") return { type: "switch-voice" };
  if (divided && /^[1-4]$/.test(key)) return { type: "set-pulses", pulses: Number(key) };
  switch (key) {
    case "ArrowUp":
      return e.shiftKey ? { type: "chromatic", delta: 1 } : { type: "step", delta: 1 };
    case "ArrowDown":
      return e.shiftKey ? { type: "chromatic", delta: -1 } : { type: "step", delta: -1 };
    case "ArrowLeft":
      return { type: "move-selection", delta: -1 };
    case "ArrowRight":
      return { type: "move-selection", delta: 1 };
    case "Delete":
    case "Backspace":
      return { type: "clear" };
    case "#":
      return { type: "chromatic", delta: 1 };
    case "R":
      return { type: "toggle-rest" };
    case "T":
      return { type: "toggle-tie" };
    // fifth species: note values (the editor refuses them elsewhere)
    case "1":
      return { type: "set-duration", eighths: 8 };
    case "2":
      return { type: "set-duration", eighths: 4 };
    case ".":
      return { type: "set-duration", eighths: 6 };
    case "4":
      return { type: "set-duration", eighths: 2 };
    case "8":
      return { type: "set-duration", eighths: 1 };
    default:
      return null;
  }
}

const now = () => new Date().toISOString();

/** Room per bar: two half notes need room for an accidental each, four quarters more. */
function barWidthFor(
  species: unknown,
  space: number,
  ternary = false,
  beats = 0,
  ratio = 1,
): number {
  // the tonal stage: one note per beat, each with room for an accidental; in florid
  // counterpoint `ratio` notes a beat, packed a little closer
  if (beats > 0 && ratio > 1) return space * (4 + beats * ratio * (ratio === 4 ? 2.6 : 3));
  if (beats > 0) return space * (4 + 4 * beats);
  if (species === 2 && ternary) return space * 16; // 3:1: three half notes
  if (species === 2 || species === 4) return space * 12;
  if (species === 3) return space * 20;
  if (species === 5) return space * 28;
  return space * 8; // layoutScore's default
}

/** The profile a score is checked with: Settings' (with the student's rule changes) or the class's. */
function profileRef(id: string, changes: Changes | undefined): ProfileRef | null {
  const p = PROFILES[id];
  if (!p) return null;
  const overrides = changes ? compile(changes) : undefined;
  return overrides
    ? { id: p.id, version: p.version, overrides: overrides as Record<string, unknown> }
    : { id: p.id, version: p.version };
}

const sameRef = (a: ProfileRef, b: ProfileRef) =>
  a.id === b.id &&
  a.version === b.version &&
  JSON.stringify(a.overrides ?? null) === JSON.stringify(b.overrides ?? null);

/** The score checked with this profile. */
function withProfile(score: Score, ref: ProfileRef | null): Score {
  if (!ref || sameRef(score.profile, ref)) return score;
  return { ...score, profile: ref };
}

function newWork(score: Score, kind: Kind, source: string, extra: Partial<WorkRecord> = {}) {
  const t = now();
  const w: WorkRecord = {
    schemaVersion: RECORD_VERSION,
    key: score.id,
    kind,
    source,
    title: score.title,
    score: serialise(score),
    answer: null,
    spotted: false,
    note: null,
    hints: 0,
    seen: {},
    seenIds: [],
    errors: {},
    startedAt: t,
    updatedAt: t,
    completedAt: null,
    ...extra,
  };
  return w;
}

/** The exercise to open: the one saved last time if it can be read, else the first one. */
function opening(boot: Boot): { score: Score; work: WorkRecord; restored: boolean } {
  const w = boot.work;
  const r = w ? deserialise(w.score) : null;
  if (w && r?.ok) return { score: r.score, work: w, restored: true };
  const score = counterpointExercise(FIRST, "above");
  return { score, work: newWork(score, "above", FIRST.id), restored: false };
}

/**
 * The florid stage's figures (rulebook-tonal-mixed.md §2): [button, weights, title]. The titles
 * name the values in a quarter-note beat.
 */
const FIGURES: readonly [string, readonly number[], string][] = [
  ["1", [1], "One note on the beat (1)"],
  ["2", [1, 1], "Two notes: eighths in a quarter beat (2)"],
  ["3", [1, 1, 1], "Three notes: a triplet (3)"],
  ["4", [1, 1, 1, 1], "Four notes: sixteenths in a quarter beat (4)"],
  ["2·1·1", [2, 1, 1], "An eighth and two sixteenths"],
  ["1·1·2", [1, 1, 2], "Two sixteenths and an eighth"],
  ["3·1", [3, 1], "A dotted eighth and a sixteenth"],
  ["2·1", [2, 1], "A triplet quarter and eighth"],
  ["1·2", [1, 2], "A triplet eighth and quarter"],
  ["1·3", [1, 3], "A sixteenth and a dotted eighth (short-long: Kennan avoids it)"],
  ["1·2·1", [1, 2, 1], "Sixteenth, eighth, sixteenth (generally avoided)"],
];

export function Workspace({
  boot,
  sheet = null,
  onSheet = () => undefined,
}: {
  boot: Boot;
  /** Progress or Settings, opened from the top bar. */
  sheet?: SheetName | null;
  onSheet?: (s: SheetName | null) => void;
}) {
  const { store } = boot;
  const [start] = useState(() => opening(boot));
  const work = useRef<WorkRecord>(start.work);
  const saver = useMemo(() => new Autosave<WorkRecord>((w) => store.putWork(w)), [store]);
  const touch = (patch: Partial<WorkRecord>) => {
    work.current = { ...work.current, ...patch, updatedAt: now() };
    saver.schedule(work.current);
  };

  const [settings, setSettings] = useState<Settings>(() => {
    setSound(boot.settings.sound);
    return boot.settings;
  });
  /** The student's own finished work on an exercise: a frame to elaborate, a line to reduce. */
  const ownFinished = async (exerciseId: string): Promise<Score | null> => {
    await saver.flush();
    const w = await store.getWork(exerciseId);
    if (!w?.completedAt) return null;
    const r = deserialise(w.score);
    return r.ok ? r.score : null;
  };
  const updateSettings = (patch: Partial<Settings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    void store.putSettings(next);
  };
  // the sound is chosen wherever music plays (audio/sound.ts); keep it with the settings
  const sound = useSound();
  useEffect(() => {
    if (sound !== settings.sound) updateSettings({ sound });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sound]);
  const cls = settings.class;
  const profileId = cls?.profileId ?? settings.profileId;
  // a class's rules are the teacher's: the student's own changes apply outside a class only
  const ruleChanges = cls ? undefined : settings.ruleChanges[profileId];
  const wantedRef = useMemo(() => profileRef(profileId, ruleChanges), [profileId, ruleChanges]);
  const mode: Mode = cls?.mode ?? settings.mode;
  // the settings "Change this rule" opens the rule selector at
  const [ruleFocus, setRuleFocus] = useState<readonly string[]>([]);
  const ruleCount = ruleChanges ? Object.keys(ruleChanges).length : 0;
  const setRuleChanges = (c: Changes) =>
    updateSettings({
      ruleChanges: { ...settings.ruleChanges, [settings.profileId]: { ...c } },
    });
  const showIntervals = settings.overlays.intervals;
  const showMotion = settings.overlays.motion;
  const [joined, setJoined] = useState(boot.joined);
  const [restoredNote, setRestoredNote] = useState(boot.restoredNote);
  // a notice when saved work is put back: on opening the app, or on reopening an exercise
  const [restored, setRestored] = useState<{ fresh: Loaded | null } | null>(
    start.restored ? { fresh: null } : null,
  );

  // spot the error: the finding the student is looking for, and whether they have found it
  const [answer, setAnswer] = useState<Finding | null>(start.work.answer);
  const [spotted, setSpotted] = useState(start.work.spotted);
  const [guess, setGuess] = useState<number | null>(null);
  const [note, setNote] = useState<string | null>(start.work.note);
  const [state, dispatch] = useReducer(reduce, undefined, () =>
    initialState(withProfile(start.score, wantedRef)),
  );
  const [preview, setPreview] = useState<{ ref: NoteRef; pitch: Pitch } | null>(null);
  const [submitted, setSubmitted] = useState<Score | null>(null);
  const [showKeys, setShowKeys] = useState(false);
  // the tonal stage: Roman numerals under the score (they can be hidden to work them out first)
  const [showNumerals, setShowNumerals] = useState(true);
  // full screen (docs/interface-design.md): only the score, its toolbar and playback
  const [focusMode, setFocusMode] = useState(false);
  const toggleFocusMode = () => {
    const on = !focusMode;
    setFocusMode(on);
    if (on) void document.documentElement.requestFullscreen?.().catch(() => undefined);
    else if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  };
  useEffect(() => {
    const root = document.documentElement;
    if (focusMode) root.dataset.focus = "true";
    else delete root.dataset.focus;
    if (!focusMode) return;
    // leaving the browser's full screen (Esc) leaves the mode too
    const onChange = () => {
      if (!document.fullscreenElement) setFocusMode(false);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setFocusMode(false);
    };
    document.addEventListener("fullscreenchange", onChange);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      window.removeEventListener("keydown", onKey);
    };
  }, [focusMode]);
  const [focused, setFocused] = useState<string | null>(null);

  // A/B comparison (Brief §18): B is a version kept for listening, heard at the same tempo
  const [kept, setKept] = useState<Score | null>(null);
  const [hear, setHear] = useState<"A" | "B">("A");
  const onB = hear === "B" && kept !== null;

  // help from the solver (M6): hints, repairs, the dead-end check and other solutions
  const [hint, setHint] = useState<{ findingId: string | null; level: number } | null>(null);
  const [fixTarget, setFixTarget] = useState<string | null>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const hintButton = useRef<HTMLButtonElement>(null);
  const [solutionsFor, setSolutionsFor] = useState<Score | null>(null);
  const [viewing, setViewing] = useState<number | null>(null);
  // Fux's own counterpoint for this exercise, when he wrote one (library/models.ts)
  const exerciseKind = work.current.kind;
  // (an elaborate exercise keeps its cantus and side in its source: "fux-d|above|fux")
  const [elabCantus, elabSide] = work.current.source.split("|");
  // the historical settings follow the strict clausula, so they are not Kennan models
  // (rulebook-tonal.md §5.1): a tonal exercise shows none
  const threeCantus = isThree(state.score)
    ? partOf(state.score, state.score.context?.cantusVoiceId ?? "")
    : null;
  const threeMoving = threeCantus ? movingPart(state.score) : null;
  const fourCantus = isFour(state.score)
    ? partOf4(state.score, state.score.context?.cantusVoiceId ?? "")
    : null;
  const fourMoving = fourCantus ? movingPart4(state.score) : null;
  const combined4 = combinedParts4(state.score);
  const model =
    state.score.frame.kind === "key"
      ? null
      : combined4
        ? fourCombinedModelFor(work.current.source, {
            part: combined4.cf,
            halves: combined4.halves,
            quarters: combined4.quarters,
          })
        : fourCantus
          ? fourModelFor(
              work.current.source,
              fourCantus,
              (state.score.context?.species ?? 1) as 1 | MovingSpecies,
              fourMoving,
            )
          : threeCantus
            ? state.score.context?.halvesVoiceId && threeMoving
              ? threeMixedModelFor(work.current.source, threeCantus, threeMoving)
              : threeMoving &&
                  typeof state.score.context?.species === "number" &&
                  state.score.context.species > 1
                ? threeSpeciesModelFor(
                    work.current.source,
                    threeCantus,
                    state.score.context.species as MovingSpecies,
                    threeMoving,
                  )
                : threeModelFor(work.current.source, threeCantus)
            : exerciseKind === "above" || exerciseKind === "below"
              ? (modelsFor(
                  work.current.source,
                  Number(state.score.context?.species ?? 1),
                  exerciseKind,
                  isTernary(state.score),
                )[0] ?? null)
              : exerciseKind === "elaborate" &&
                  elabCantus &&
                  (elabSide === "above" || elabSide === "below")
                ? (modelsFor(elabCantus, Number(state.score.context?.species ?? 2), elabSide)[0] ??
                  null)
                : null;
  const [viewingModel, setViewingModel] = useState(false);
  // an exercise that links the species: the frame or passage it works from (link.ts)
  const link = useMemo(() => linkOf(state.score), [state.score]);
  // a tonal reduce (rulebook-tonal-drills.md §2): the Kennan line, and its basis beat by beat
  const tonalLink = link?.id === "link.passage" ? link.params.tonal : undefined;
  const reference = useMemo(
    () =>
      link?.id === "link.frame"
        ? frameScore(state.score, link)
        : link?.id === "link.passage"
          ? link.params.tonal
            ? tonalPassageScore(link)
            : passageScore(state.score, link)
          : null,
    // the reference depends only on the exercise, not on what the student has written
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.score.id, link?.id, link?.params.origin],
  );
  const [viewingRef, setViewingRef] = useState<"reference" | "reduction" | null>(null);
  // step by step through the species: which steps are finished, and the one before this
  const [chainSteps, setChainSteps] = useState<{ species: number; state: StepState }[]>([]);
  const [previousStep, setPreviousStep] = useState<Score | null>(null);
  const [chainBusy, setChainBusy] = useState(false);
  const [chainMessage, setChainMessage] = useState<string | null>(null);
  const [pickerKey, setPickerKey] = useState(0);
  const basisRows = useMemo(
    () =>
      link?.id === "link.passage" && link.params.tonal
        ? readBasis(
            state.score,
            link.params.tonal.stage,
            parseLine(link.params.cpt),
            resolveProfile(state.score.profile),
          )
        : null,
    // the basis depends only on the exercise, not on what the student has written
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.score.id, link?.id, link?.params.origin],
  );
  const reductionScore = useMemo(() => {
    if (viewingRef !== "reduction" || !reference || link?.id !== "link.passage") return null;
    if (basisRows)
      return {
        ...withLine(
          state.score,
          basisRows.map((b) => b.shown),
        ),
        title: "The basis Punctus reads",
      };
    const frame = frameBars(reference).map((b) => b.canonical);
    return { ...withLine(state.score, frame), title: "The frame Punctus reads" };
  }, [viewingRef, reference, link, state.score, basisRows]);
  const shownModel = useMemo(
    () =>
      viewingRef === "reference"
        ? reference
        : viewingRef === "reduction"
          ? reductionScore
          : viewingModel && model
            ? modelScore(model)
            : null,
    [viewingModel, model, viewingRef, reference, reductionScore],
  );
  const fixes = useFixes(state.score, fixTarget);
  const solutions = useSolutions(state.score, solutionsFor === state.score);
  const solutionList = solutions !== "idle" && solutions ? solutions : null;
  const viewed = viewing !== null ? solutionList?.[viewing] : undefined;
  const solutionScore = useMemo(
    () => shownModel ?? (viewed ? (viewed.score ?? withLine(state.score, viewed.line)) : null),
    [state.score, viewed, shownModel],
  );
  const readOnly = onB || solutionScore !== null;
  // the score the musical-shape panel reads, and the bars of the observation shown on it
  const shapeScore = solutionScore && viewingRef === null ? solutionScore : state.score;
  const [shapeShown, setShapeShown] = useState<{
    id: string;
    bars: readonly number[];
    score: Score;
  } | null>(null);
  const player = usePlayback(solutionScore ?? (onB ? kept : state.score));

  const open = (l: Loaded, score: Score, w: WorkRecord) => {
    void saver.flush();
    work.current = w;
    saver.schedule(w);
    void store.setCurrent(w.key);
    setPreview(null);
    setSubmitted(null);
    setFocused(null);
    setKept(null);
    setHear("A");
    setHint(null);
    setFixTarget(null);
    setSolutionsFor(null);
    setViewing(null);
    setViewingModel(false);
    setViewingRef(null);
    setChainMessage(null);
    setAnswer(w.answer);
    setSpotted(w.spotted);
    setGuess(null);
    setNote(w.note);
    dispatch({ type: "load", score: withProfile(score, wantedRef) });
  };

  /** Keeps an attempt that a fresh start replaces, so the history shows every try. */
  const archive = async (w: WorkRecord | null) => {
    if (w && touched(w)) await store.archive({ ...w, archivedAt: now() });
  };

  const fresh = (l: Loaded) =>
    newWork(l.score, l.kind, l.source, { answer: l.answer ?? null, note: l.note ?? null });

  // set while an exercise is being opened, so nothing is typed into the one it replaces
  const [loading, setLoading] = useState(0);
  const busy = async (job: () => Promise<void>) => {
    setLoading((n) => n + 1);
    try {
      await job();
    } finally {
      setLoading((n) => n - 1);
    }
  };

  const load = (l: Loaded) => busy(() => loadNow(l));
  const loadNow = async (l: Loaded) => {
    // an unfinished exercise opened again comes back as it was left (AC7)
    await saver.flush();
    const saved = await store.getWork(l.score.id);
    const back = saved && !saved.completedAt ? deserialise(saved.score) : null;
    if (saved && back?.ok) {
      open(l, back.score, { ...saved, kind: l.kind, source: l.source });
      setRestored({ fresh: l });
      return;
    }
    // a finished exercise opened again is a new attempt; the finished one goes to the history
    await archive(saved);
    setRestored(null);
    open(l, l.score, fresh(l));
  };

  const startAgain = (l: Loaded) => busy(() => startAgainNow(l));
  const startAgainNow = async (l: Loaded) => {
    await saver.flush();
    await archive(work.current);
    setRestored(null);
    open(l, l.score, fresh(l));
  };

  // the exercise open now is the one to reopen next time (AC7)
  useEffect(() => {
    void store.setCurrent(work.current.key);
  }, [store]);

  // a class link opened while Punctus is already open in this tab
  useEffect(() => {
    const onHash = () => {
      const c = readClassHash(location.hash);
      if (!c) return;
      history.replaceState(null, "", location.pathname + location.search);
      setJoined(c);
      setSettings((s) => {
        const next = { ...s, class: c };
        void store.putSettings(next);
        return next;
      });
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [store]);

  // theme, motion and text size apply to the whole page
  useEffect(() => {
    const d = document.documentElement.dataset;
    d.theme = settings.theme;
    d.motion = settings.motion;
    d.textSize = settings.textSize;
  }, [settings.theme, settings.motion, settings.textSize]);

  // the rules the score is checked with follow Settings, or the class
  useEffect(() => {
    if (wantedRef && !sameRef(state.score.profile, wantedRef))
      dispatch({ type: "set-profile", profile: wantedRef });
    if (state.score.profile.id !== profileId) {
      const p = PROFILES[profileId];
      // the tonal stage and the modal species have exercises of their own: open the first one
      // of the other kind when the rules change between them; likewise a cantus that the new
      // rules do not offer (Bach practice's own key plans)
      const only = findCantus(work.current.source)?.profiles;
      if (
        p &&
        (isTonalProfile(profileId) !== (state.score.frame.kind === "key") ||
          (only && !only.includes(profileId)))
      ) {
        const first = libraryFor(profileId)[0];
        if (first) {
          const side = first.kennan?.[0] ?? "above";
          const score = isTonalProfile(profileId)
            ? kennanExercise(first, side)
            : counterpointExercise(first, "above");
          void load({ score, kind: isTonalProfile(profileId) ? side : "above", source: first.id });
          setPickerKey((k) => k + 1);
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId, wantedRef, state.score.profile]);

  // autosave after each committed edit (architecture §7)
  useEffect(() => {
    const json = serialise(state.score);
    const w = work.current;
    if (json !== w.score || answer !== w.answer || spotted !== w.spotted || note !== w.note)
      touch({ score: json, answer, spotted, note, title: state.score.title });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.score, answer, spotted, note]);

  // anything pending is written at once when the page is hidden or closed
  useEffect(() => {
    const flush = () => void saver.flush();
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onHide);
      flush();
    };
  }, [saver]);

  const shown = useMemo(
    () => (preview ? previewScore(state.score, preview.ref, preview.pitch) : state.score),
    [state.score, preview],
  );
  // analysis on every committed edit (architecture.md §4): the whole score, every time
  const analysis = useMemo(() => analyse(state.score), [state.score]);
  const isCantus = state.score.context?.type === "compose-cantus";
  const species = state.score.context?.species;
  const second = species === 2;
  const third = species === 3;
  const fourth = species === 4;
  const fifth = species === 5;
  const florid = isFlorid(state.score);
  const sync = isSync(state.score);
  // Kennan's later three-voice exercises are on the same pulse grid as divided activity
  const kennan3 = state.score.context?.kennan3;
  // freer rhythm too: the counterpoint on the pulse grid, against a cantus in mixed values
  const rhythm = isRhythm(state.score);
  // the florid stage: a figure per beat on a grid of twelve pulses (rulebook-tonal-mixed.md)
  const figures = isFigures(state.score);
  // a single melodic line (rulebook-tonal-melody.md): one voice on the same pulse grid
  const melody = isMelody(state.score);
  const divided = isDivided(state.score) || isKennan3(state.score) || rhythm || melody;
  const pulse = divided ? (state.score.context?.ratio?.[0] ?? 2) : 1;
  const four = isFour(state.score);
  // four voices work like three: several lines written, V moves between them
  const three = isThree(state.score) || four;
  const tonal =
    isTonal(state.score) ||
    florid ||
    sync ||
    divided ||
    (three && state.score.frame.kind === "key");
  const hidden = answer !== null && !spotted; // spot the error: no feedback until found
  const visible = !hidden && (mode === "guided" || submitted === state.score) ? analysis : null;
  const summary = useMemo(
    () => (visible ? summarise(state.score, visible) : null),
    [state.score, visible],
  );
  const listed = useMemo(
    () => (visible?.findings ?? []).filter((f) => LISTED.includes(f.severity)),
    [visible],
  );

  // progress (mvp-plan M8): rules met while working, and when the exercise was first correct
  useEffect(() => {
    if (!visible || state.score.id !== work.current.key) return;
    const w = noteSeen(work.current, visible.findings);
    const done = summary?.correct && !w.completedAt;
    if (w !== work.current || done) touch({ ...w, ...(done ? { completedAt: now() } : {}) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, summary]);
  const notes = useMemo(
    () => (visible?.findings ?? []).filter((f) => !LISTED.includes(f.severity)),
    [visible],
  );
  const numbers = useMemo(() => new Map(listed.map((f, i) => [f.id, i + 1])), [listed]);
  const rows = useMemo(() => markerRows(listed), [listed]);
  const rowCount = listed.length ? Math.max(...rows.values()) + 1 : 0;
  const focus = focused && numbers.has(focused) ? focused : null;
  const deadEnd = useDeadEnd(state.score, analysis, mode === "guided");
  const complete =
    three || melody
      ? state.score.voices.every((v) => v.events.every((e) => e.kind !== "slot"))
      : counterpointLine(state.score).every((p) => p !== null);

  // step by step through the species (docs/linking-species.md §5): an elaborate exercise, or a
  // finished first-species exercise on a library cantus, whose line becomes the frame
  const finishedNow = useMemo(
    () => complete && !isCantus && answer === null && summarise(state.score, analysis).correct,
    [complete, isCantus, answer, state.score, analysis],
  );
  const chain = useMemo((): {
    cantus: Starter;
    position: Position;
    origin: FrameOrigin;
    label: string;
    frame: Pitch[] | null;
    current: number;
  } | null => {
    const sp = Number(state.score.context?.species ?? 0);
    if (exerciseKind === "elaborate" && link?.id === "link.frame") {
      const e = parseElaborate(work.current.source);
      const c = findCantus(e.cantusId);
      return c && sp >= 2
        ? {
            cantus: c,
            position: e.position,
            origin: e.origin,
            label: link.params.origin,
            frame: parseFrame(link.params.frame),
            current: sp,
          }
        : null;
    }
    if ((exerciseKind === "above" || exerciseKind === "below") && sp === 1 && !link) {
      const c = findCantus(work.current.source);
      // the tonal stage has no chain through the species yet
      if (!c || c.metre || tonal || state.score.id !== counterpointExercise(c, exerciseKind).id)
        return null;
      const line = counterpointLine(state.score);
      return {
        cantus: c,
        position: exerciseKind,
        origin: "own",
        label: "your own first species",
        frame: finishedNow && line.every((p): p is Pitch => p !== null) ? line : null,
        current: 1,
      };
    }
    return null;
  }, [state.score, link, finishedNow, exerciseKind, tonal]);
  const chainKey = chain
    ? `${chain.cantus.id}|${chain.position}|${chain.origin}|${chain.frame ? frameText(chain.frame) : ""}|${chain.current}|${finishedNow}`
    : "";
  useEffect(() => {
    if (!chain) {
      setChainSteps([]);
      setPreviousStep(null);
      return;
    }
    let live = true;
    // the step left last is written when it is left (open() flushes): wait for that write, but
    // leave this exercise's own save to its usual schedule
    void (async () => {
      await saver.settled();
      const want = chain.frame ? frameText(chain.frame) : null;
      const steps: { species: number; state: StepState }[] = [];
      let prev: Score | null = null;
      for (const sp of CHAIN) {
        if (sp === chain.current) {
          steps.push({ species: sp, state: finishedNow ? "done" : "current" });
          continue;
        }
        const id = chainStepId(chain.cantus.id, chain.position, chain.origin, sp);
        if (!id) {
          steps.push({ species: sp, state: "given" });
          continue;
        }
        const w = await store.getWork(id);
        const r = w?.completedAt ? deserialise(w.score) : null;
        let same = false;
        if (r?.ok && want) {
          if (sp === 1) {
            const line = counterpointLine(r.score);
            same = line.every((p): p is Pitch => p !== null) && frameText(line) === want;
          } else {
            const l = linkOf(r.score);
            same = l?.id === "link.frame" && l.params.frame === want;
          }
        }
        steps.push({ species: sp, state: same ? "done" : "todo" });
        if (same && r?.ok && sp >= 2 && sp === chain.current - 1) prev = r.score;
      }
      if (live) {
        setChainSteps(steps);
        setPreviousStep(prev);
      }
    })();
    return () => {
      live = false;
    };
    // the chain depends only on the exercise, its frame and whether it is finished
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chainKey]);

  /** Opens a step of the chain: the first-species exercise, or the frame elaborated. */
  const openStep = async (sp: number) => {
    if (!chain) return;
    setChainMessage(null);
    if (sp === 1) {
      if (chain.origin !== "own") return;
      await load({
        score: counterpointExercise(chain.cantus, chain.position),
        kind: chain.position,
        source: chain.cantus.id,
      });
      setPickerKey((k) => k + 1);
      return;
    }
    if (!chain.frame) return;
    setChainBusy(true);
    try {
      const r = await prepareElaborate(
        chain.cantus,
        chain.position,
        sp as FloridSpecies,
        { origin: chain.origin, pitches: chain.frame, label: chain.label },
        state.score.profile,
      );
      if ("message" in r) setChainMessage(r.message);
      else {
        await load(r.loaded);
        setPickerKey((k) => k + 1);
      }
    } catch (err) {
      if (!(err instanceof Cancelled)) setChainMessage("Something went wrong checking the frame.");
    } finally {
      setChainBusy(false);
    }
  };

  const askHint = () => {
    if (hint) {
      setHint(null);
      return;
    }
    // the focused finding, else the most serious one, earliest first
    const candidates = analysis.findings.filter((f) => LISTED.includes(f.severity));
    const best =
      candidates.find((f) => f.id === focused) ??
      candidates
        .slice()
        .sort(
          (a, b) =>
            SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity) ||
            a.bars[0] - b.bars[0],
        )[0];
    setHint({ findingId: best?.id ?? null, level: 1 });
    // mark the bars the hint is about, as a click on its marker would
    if (best && numbers.has(best.id)) setFocused(best.id);
    touch({ hints: work.current.hints + 1 });
  };
  const hintFinding = hint?.findingId
    ? (analysis.findings.find((f) => f.id === hint.findingId) ?? null)
    : null;
  /** Closes the hint from inside it, giving focus back to the Hint button. */
  const closeHint = () => {
    setHint(null);
    hintButton.current?.focus();
  };

  const applyFix = (c: CorrectionResult) => {
    const voice = state.score.voices.find((v) => v.role === "counterpoint");
    if (!voice) return;
    const changes = c.changes.map((ch) => ({
      ref: { voiceId: voice.id, eventId: ch.eventId },
      pitch: ch.to,
    }));
    dispatch({ type: "set-pitches", changes });
    setFixTarget(null);
    setHint(null);
  };

  // the layout follows the committed score so the staves do not jump while dragging
  // a reduce exercise is laid out at the passage's width, so its bars line up with the passage
  // the species combined is laid out for its quarters
  const layoutSpecies =
    link?.id === "link.passage"
      ? link.params.species
      : combined4
        ? 3
        : state.score.context?.species;
  const layout = useMemo(() => {
    const space = 10;
    return layoutScore(state.score, {
      space,
      barWidth: barWidthFor(
        layoutSpecies,
        space,
        isTernary(state.score),
        tonal ? state.score.metre.beats : 0,
        // a florid line's figures need the room of four sixteenths, not twelve pulses
        tonalLink
          ? tonalLink.stage === "sync"
            ? 2
            : tonalLink.stage
          : figures
            ? 4
            : divided
              ? pulse
              : florid
                ? floridRatio(state.score)
                : sync
                  ? 2
                  : 1,
      ),
      footer: rowCount ? space * (MARKER_ROW * rowCount + 0.6) : 0,
      harmony: tonal && showNumerals,
    });
  }, [
    state.score,
    rowCount,
    layoutSpecies,
    tonal,
    florid,
    sync,
    divided,
    pulse,
    figures,
    showNumerals,
    tonalLink,
  ]);
  const referenceLayout = useMemo(
    () =>
      reference
        ? layoutScore(reference, {
            space: 10,
            barWidth: tonalLink
              ? barWidthFor(
                  layoutSpecies,
                  10,
                  false,
                  reference.metre.beats,
                  tonalLink.stage === "sync" ? 2 : tonalLink.stage,
                )
              : barWidthFor(layoutSpecies, 10, isTernary(reference)),
          })
        : null,
    [reference, layoutSpecies, tonalLink],
  );

  const previousLayout = useMemo(
    () =>
      previousStep
        ? layoutScore(previousStep, {
            space: 10,
            barWidth: barWidthFor(layoutSpecies, 10, isTernary(previousStep)),
          })
        : null,
    [previousStep, layoutSpecies],
  );

  // the tonal stage: the implied harmony of the score on show, and the student's pins
  const displayed = solutionScore ?? (onB ? kept : shown) ?? state.score;
  const harmonyRow = useMemo(() => {
    if (!tonal || hidden) return undefined;
    const a = displayed === state.score ? analysis : analyse(displayed);
    if (isMelody(displayed))
      return {
        labels: a.harmony ?? [],
        pins: [],
        options: () => [],
        onPin: () => {},
        beats: (a.harmony ?? [])
          .map((_, i) => eventsInBeatMelody(displayed, i)[0])
          .filter((e) => e !== undefined),
        fixed: true,
      };
    const cantus = displayed.voices.find((v) => v.role === "cantus");
    if (!cantus) return undefined;
    if (isDivided(displayed) || isKennan3(displayed) || isRhythm(displayed))
      return {
        labels: a.harmony ?? [],
        pins: [],
        options: () => [],
        onPin: () => {},
        beats: (a.harmony ?? [])
          .map((_, i) =>
            isKennan3(displayed)
              ? eventsInBeat3(displayed, cantus, i)[0]
              : isRhythm(displayed)
                ? eventsInBeatRhythm(displayed, cantus, i)[0]
                : eventsInBeat(displayed, cantus, i)[0],
          )
          .filter((e) => e !== undefined),
        fixed: true,
      };
    // labelling the ties (Workbook p.31 A): the row holds the student's labels, one a tied note
    if (isSync(displayed) && displayed.context?.suspensionLabels) {
      const n = cantus.events.length;
      return {
        labels: cantus.events.map((_, i) => (i > 0 && i < n - 1 ? "" : null)),
        pins: cantus.events.map(pinOf),
        options: () => [...LABEL_OPTIONS],
        tieLabels: true,
        onPin: (beat: number, label: string | null) => {
          const live = state.score.voices.find((v) => v.role === "cantus");
          const e = live?.events[beat];
          if (live && e) dispatch({ type: "pin", ref: { voiceId: live.id, eventId: e.id }, label });
        },
      };
    }
    // a tonal reduce: the student names the chords (Workbook p.35), so Punctus's are shown only
    // with its answer
    const ownReduce = tonalLink !== undefined && displayed === state.score;
    return {
      labels: ownReduce ? cantus.events.map(() => "") : (a.harmony ?? []),
      pins: cantus.events.map(pinOf),
      options: (beat: number) =>
        isThree(displayed)
          ? pinOptions3(displayed, beat)
          : isFlorid(displayed)
            ? floridPinOptions(displayed, beat)
            : isSync(displayed)
              ? syncPinOptions(displayed, beat)
              : pinOptions(displayed, beat),
      onPin: (beat: number, label: string | null) => {
        const live = state.score.voices.find((v) => v.role === "cantus");
        const e = live?.events[beat];
        if (live && e) dispatch({ type: "pin", ref: { voiceId: live.id, eventId: e.id }, label });
      },
    };
  }, [tonal, hidden, displayed, state.score, analysis, tonalLink]);

  const focusFinding = (f: Finding) => {
    if (f.id === focus) {
      setFocused(null);
      return;
    }
    setFocused(f.id);
    // the voice the finding is about, where it names one being written
    const cptVoice =
      state.score.voices.find((v) => v.editable && f.span.voices.includes(v.id)) ??
      state.score.voices.find((v) => v.role === "counterpoint");
    const note = f.span.notes.find((n) => n.voiceId === cptVoice?.id);
    const ev = cptVoice?.events[f.bars[0] - 1];
    const ref = note ?? (cptVoice && ev ? { voiceId: cptVoice.id, eventId: ev.id } : null);
    if (ref) dispatch({ type: "select", ref });
  };
  const focusById = (id: string) => {
    const f = listed.find((x) => x.id === id);
    if (f) focusFinding(f);
  };

  const submit = () => {
    setSubmitted(state.score);
    setFocused(null);
    const findings: Record<string, number> = {};
    for (const f of analysis.findings)
      if (f.severity !== "info") findings[f.ruleId] = (findings[f.ruleId] ?? 0) + 1;
    void store.addSubmission({
      schemaVersion: RECORD_VERSION,
      key: work.current.key,
      at: now(),
      correct: summarise(state.score, analysis).correct,
      findings,
      hints: work.current.hints,
    });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === " ") {
      e.preventDefault();
      player.toggle();
      return;
    }
    if (readOnly) return;
    const cmd = commandForKey(e, divided, three);
    if (!cmd) return;
    e.preventDefault();
    dispatch(cmd);
  };

  const status = [describeSelection(state.score, state.selection), state.notice]
    .filter(Boolean)
    .join(" ");
  const instructions = state.score.context?.instructions.text;
  const citation = state.score.context?.provenance.sourceCitation;

  const iconButton = (icon: IconName, cmd: Command, title: string) => (
    <button
      type="button"
      className="icon"
      onClick={() => dispatch(cmd)}
      title={title}
      aria-label={title}
    >
      <Icon name={icon} />
    </button>
  );

  // the exercise heading: where it sits, its name, and what it asks
  const heading = ((): { eyebrow: string; title: string; sub: string } => {
    const sp = typeof species === "number" ? species : 1;
    const n = ["", "I", "II", "III", "IV", "V"][sp] ?? "I";
    if (link?.id === "link.frame")
      return {
        eyebrow: "Linking the species",
        title: "Elaborate a frame",
        sub: "From first species to " + (ORDINAL_NAME[sp] ?? "a later") + " species",
      };
    if (link?.id === "link.passage" && link.params.tonal)
      return {
        eyebrow: "Tonal drills (Kennan)",
        title: "Reduce to the basis",
        sub: "A florid line back to its note-against-note basis, then its chords",
      };
    if (link?.id === "link.passage")
      return {
        eyebrow: "Linking the species",
        title: "Reduce to the frame",
        sub: "A florid passage back to its first-species frame",
      };
    const elab = state.score.context?.elaborate;
    if (elab && state.score.frame.kind === "key") {
      const w = state.score.metre.written;
      return {
        eyebrow: "Tonal counterpoint (Kennan) · Stage II",
        title: "Elaborate into 2:1",
        sub: `${keyName(keyOf(state.score.frame))}${w ? `, ${w.top}/${w.bottom}` : ""}: ${elab.origin === "own" ? "your own" : "the given"} 1:1 stands on the beats; fill the notes between`,
      };
    }
    const seq = state.score.context?.sequence;
    if (seq && state.score.frame.kind === "key") {
      const w = state.score.metre.written;
      const where = `${keyName(keyOf(state.score.frame))}${w ? `, ${w.top}/${w.bottom}` : ""}`;
      return seq.kind === "complete"
        ? {
            eyebrow: "Tonal counterpoint (Kennan) · Sequence",
            title: "Complete the sequence",
            sub: `${where}, ${state.score.voices.length === 3 ? "three" : "two"} voices: continue the given statement ${seq.step === 1 ? "a step higher" : seq.step === -1 ? "a step lower" : `${seq.step} steps away`} each time`,
          }
        : {
            eyebrow: "Tonal counterpoint (Kennan) · Sequence",
            title: "Answer the sequence",
            sub: `${where}, two notes a beat against a cantus that moves in sequence: answer it with a sequence`,
          };
    }
    if (melody && state.score.frame.kind === "key") {
      const w = state.score.metre.written;
      return {
        eyebrow: "Tonal counterpoint (Kennan) · The single line",
        title: answer ? "Find the error in a melody" : "Write a melody",
        sub: `${keyName(keyOf(state.score.frame))}${w ? `, ${w.top}/${w.bottom}` : ""}, judged by Kennan's rules for a single line and the harmony it implies`,
      };
    }
    if (isCantus)
      return {
        eyebrow: "Cantus firmus",
        title: "Compose a cantus",
        sub: "A single line for counterpoint to be written against",
      };
    if (three && kennan3 && state.score.frame.kind === "key") {
      const k = keyOf(state.score.frame);
      const w = state.score.metre.written;
      const where = `${keyName(k)}${w ? `, ${w.top}/${w.bottom}` : ""}`;
      const notes = ["", "", "two", "three", "four"][pulse] ?? String(pulse);
      const [title, sub] =
        kennan3.kind === "suspension"
          ? [
              "Add a suspension",
              `${where}, a given note-against-note setting: tie a note over in the ${kennan3.edit[0] === "lower" ? "bass" : "middle voice"} and resolve it`,
            ]
          : kennan3.kind === "convert"
            ? [
                `${notes[0]?.toUpperCase()}${notes.slice(1)} notes a beat in three voices`,
                `${where}, on the chords of a given note-against-note setting, the motion shared among the voices`,
              ]
            : kennan3.kind === "middle"
              ? [
                  "Write the middle voice",
                  `${where}, between given outer voices, spelling the given chords, ${notes} notes a beat between the voices`,
                ]
              : [
                  "Two voices below a melody",
                  `${where}, ${notes} notes a beat between the voices, judged by the chord each beat implies`,
                ];
      return { eyebrow: "Tonal counterpoint (Kennan) · Three voices", title, sub };
    }
    if (four) {
      const at = `in the ${fourCantus ?? "bass"}`;
      const sp = state.score.context?.species;
      if (combined4)
        return {
          eyebrow: "Species counterpoint · Four voices",
          title: "The species combined in four voices",
          sub: `The cantus ${at}, half notes in the ${combined4.halves}, quarters in the ${combined4.quarters}, ligatures in the ${combined4.ligatures} (Fux, Fig.204)`,
        };
      if (fourMoving && (sp === 2 || sp === 3 || sp === 4 || sp === 5)) {
        const name = ["", "", "Second", "Third", "Fourth", "Fifth"][sp];
        const what = ["", "", "half notes", "quarters", "ligatures", "a florid line"][sp];
        return {
          eyebrow: "Species counterpoint · Four voices",
          title: `${name} species in four voices`,
          sub: `The cantus ${at}, ${what} in the ${fourMoving}, whole notes in the other voices`,
        };
      }
      return {
        eyebrow: "Species counterpoint · Four voices",
        title: "First species in four voices",
        sub: `Note against note, the cantus ${at}`,
      };
    }
    if (three) {
      const at =
        threeCantus === "upper"
          ? "on top"
          : threeCantus === "lower"
            ? "at the bottom"
            : "in the middle";
      if (state.score.frame.kind === "key") {
        const k = keyOf(state.score.frame);
        const w = state.score.metre.written;
        return {
          eyebrow: "Tonal counterpoint (Kennan) · Three voices",
          title: "Note against note in three voices",
          sub: `${keyName(k)}${w ? `, ${w.top}/${w.bottom}` : ""}, the cantus ${at}, judged by the chord the three voices make`,
        };
      }
      const sp = state.score.context?.species;
      const halves = state.score.context?.halvesVoiceId;
      if (threeMoving && halves)
        return {
          eyebrow: "Species counterpoint · Three voices",
          title: "Mixed values in three voices",
          sub: `The cantus ${at}, quarters in the ${threeMoving} voice, half notes in the ${partOf(state.score, halves) ?? "other"} voice (Fux, Fig.134)`,
        };
      if (threeMoving && (sp === 2 || sp === 3 || sp === 4 || sp === 5)) {
        const name = ["", "", "Second", "Third", "Fourth", "Fifth"][sp];
        const what = ["", "", "half notes", "quarters", "ligatures", "a florid line"][sp];
        return {
          eyebrow: "Species counterpoint · Three voices",
          title: `${name} species in three voices`,
          sub: `The cantus ${at}, ${what} in the ${threeMoving} voice, whole notes in the other`,
        };
      }
      return {
        eyebrow: "Species counterpoint · Three voices",
        title: "First species in three voices",
        sub: `Note against note, the cantus ${at}`,
      };
    }
    if (tonal && state.score.frame.kind === "key") {
      const k = keyOf(state.score.frame);
      const w = state.score.metre.written;
      const r = florid ? floridRatio(state.score) : 1;
      const notes = ["", "", "Two", "Three", "Four"][pulse] ?? String(pulse);
      const su = suspOfId(state.score.context?.exerciseId ?? "");
      const [stage, title] = su.startsWith("labels")
        ? ["IV", "Label the ties"]
        : su === "ties"
          ? ["V", "Suspensions made with ties"]
          : su === "passage"
            ? ["VI", "Florid, with suspensions"]
            : figures
              ? ["VI", "Florid: the figure changes from beat to beat"]
              : rhythm
                ? [pulse === 4 ? "III" : "II", `${notes} notes against one, freer rhythm`]
                : divided
                  ? [
                      "V",
                      `Divided activity, ${["", "", "two", "three", "four"][pulse] ?? pulse} notes a beat`,
                    ]
                  : sync
                    ? ["IV", "Syncopation"]
                    : r === 1
                      ? ["I", "Note against note"]
                      : r === 4
                        ? ["III", "Four notes against one"]
                        : ["II", r === 3 ? "Three notes against one" : "Two notes against one"];
      return {
        eyebrow: `Tonal counterpoint (Kennan) · Stage ${stage}`,
        title,
        sub: `${keyName(k)}${w ? `, ${w.top}/${w.bottom}` : ", whole notes"}, ${figures ? "judged by the harmony each beat implies and Kennan's rhythms" : rhythm ? "against a cantus in mixed values, judged by the harmony each beat implies" : divided ? "on the chords of a given note-against-note setting" : `judged by the harmony ${r === 1 && !sync ? "the voices imply" : "each beat implies"}`}`,
      };
    }
    const name = ["", "First", "Second", "Third", "Fourth", "Fifth"][sp] ?? "First";
    const sub = fifth
      ? "Florid counterpoint, the earlier species combined"
      : fourth
        ? "Syncopation and suspensions"
        : third
          ? "Four notes against one"
          : second
            ? isTernary(state.score)
              ? "Three notes against one (3:1)"
              : "Two notes against one"
            : "Note against note";
    return { eyebrow: `Species counterpoint · ${n}`, title: `${name} species`, sub };
  })();

  // the footer's one line about where the exercise stands (no findings before they are shown)
  const stageState = (() => {
    const left = summarise(state.score, analysis).emptyBars;
    // empty notes are counted: in three voices and the tonal stages a bar holds several
    const unit = tonal || three ? (left === 1 ? "note" : "notes") : left === 1 ? "bar" : "bars";
    const toWrite = left === 0 ? "" : `${left} ${unit} still to write`;
    if (summary?.correct) return "Complete, with no errors.";
    if (summary && summary.counts.error > 0) {
      const n = summary.counts.error;
      return [`${n} ${n === 1 ? "error" : "errors"} to look at`, toWrite]
        .filter(Boolean)
        .join(" · ");
    }
    if (mode === "traditional" && !visible && left === 0) return "Finished. Submit it to check.";
    return toWrite || (tonal ? "Every beat is written." : "Every bar is written.");
  })();

  const button = (label: string, cmd: Command, title: string) => (
    <button type="button" onClick={() => dispatch(cmd)} title={title} aria-label={title}>
      {label}
    </button>
  );

  // a hint about a place in the score opens beside those bars; otherwise it stays in the inspector
  const hintBeside = hintFinding !== null && !readOnly;
  const hintCard = hint && (
    <HintCard
      score={state.score}
      finding={hintFinding}
      gone={hint.findingId !== null && hintFinding === null}
      level={hint.level}
      fixes={fixTarget === hint.findingId ? fixes : "idle"}
      onMore={() => {
        const level = hint.level + 1;
        setHint({ ...hint, level });
        touch({ hints: work.current.hints + 1 });
        if (level >= 5) setFixTarget(hint.findingId);
      }}
      onApply={applyFix}
      onClose={closeHint}
      maxLevel={isCantus ? 4 : 5}
    />
  );
  return (
    <main className="workspace" aria-busy={loading > 0 ? true : undefined}>
      <header className="workspace-head">
        <h1 className="visually-hidden">Punctus</h1>
        <p className="eyebrow">{heading.eyebrow}</p>
        <p className="lede" data-testid="exercise-heading">
          <span className="lede-title">{heading.title}</span>
          <span className="lede-sub">{heading.sub}</span>
        </p>
      </header>

      {restoredNote && (
        <p className="class-joined" role="status" data-testid="backup-restored">
          {restoredNote}{" "}
          <button type="button" onClick={() => setRestoredNote(null)}>
            OK
          </button>
        </p>
      )}
      {joined && (
        <p className="class-joined" role="status" data-testid="class-joined">
          You have joined {joined.title ? `the class “${joined.title}”` : "a class"}. Your teacher
          has set the rules and the feedback mode; you can see them in Settings.{" "}
          <button type="button" onClick={() => setJoined(null)}>
            OK
          </button>
        </p>
      )}

      <ExercisePicker
        key={`${pickerKey}-${four ? 4 : three ? 3 : 2}`}
        onLoad={(l) => void load(l)}
        initial={{
          kind: work.current.kind,
          source: work.current.source,
          species:
            state.score.context?.species === 5 || figures
              ? 5
              : state.score.context?.species === 4
                ? 4
                : state.score.context?.species === 3
                  ? 3
                  : state.score.context?.species === 2
                    ? 2
                    : 1,
          ternary: isTernary(state.score) || figures || (florid && floridRatio(state.score) === 3),
          pulse: pulse === 3 || pulse === 4 ? pulse : 2,
          susp: suspOfId(state.score.context?.exerciseId ?? ""),
          voices: four ? 4 : three ? 3 : 2,
          ...(threeCantus ? { part: threeCantus } : {}),
          ...(threeMoving ? { moving: threeMoving } : {}),
          ...(fourCantus ? { part4: fourCantus } : {}),
          ...(fourMoving ? { moving4: fourMoving } : {}),
          ...(combined4
            ? { combined4: { halves: combined4.halves, quarters: combined4.quarters } }
            : {}),
          ...(state.score.context?.halvesVoiceId && !combined4 ? { mixed: true } : {}),
          ...(kennan3
            ? {
                k3: (/-k3-(\w+)$/.exec(state.score.context?.exerciseId ?? "")?.[1] ??
                  "conv2") as K3Stage,
              }
            : {}),
        }}
        classExercises={cls?.exercises ?? []}
        ownFinished={ownFinished}
        profile={state.score.profile}
      />

      {instructions && <p className="instructions">{instructions}</p>}
      {citation && <p className="citation">Cantus: {citation}</p>}
      {restored && (
        <p className="restored" role="status" data-testid="restored">
          Your saved work on this exercise is back, as you left it.{" "}
          {restored.fresh && (
            <button type="button" onClick={() => restored.fresh && void startAgain(restored.fresh)}>
              Start again
            </button>
          )}
        </p>
      )}
      {note && (
        <p className="citation" data-testid="generated-note">
          {note}
        </p>
      )}
      {answer && (
        <div className="spot" data-testid="spot">
          {spotted ? (
            <p className="feedback-headline correct" role="status">
              Found it:{" "}
              {melody
                ? `note ${answer.bars[0]}`
                : answer.bars[0] === answer.bars[1]
                  ? `${tonal ? "beat" : "bar"} ${answer.bars[0]}`
                  : `${tonal ? "beats" : "bars"} ${answer.bars[0]}–${answer.bars[1]}`}
              . The feedback below explains it; now fix it.
            </p>
          ) : (
            <>
              <p>
                Which {melody ? "note" : tonal ? "beat" : "bar"} has the{" "}
                {answer.severity === "warning" ? "weakness" : "mistake"}?
              </p>
              <div className="spot-bars">
                {(melody
                  ? (melodyParts(state.score)?.notes ?? [])
                  : state.score.context?.basis
                    ? state.score.context.basis.upper
                    : (
                        (tonal ? state.score.voices.find((v) => v.role === "cantus") : null) ??
                        state.score.voices[0]
                      )?.events
                )?.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    data-testid="spot-bar"
                    aria-pressed={guess === i + 1}
                    onClick={() => {
                      setGuess(i + 1);
                      if (i + 1 >= answer.bars[0] && i + 1 <= answer.bars[1]) setSpotted(true);
                    }}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
              {guess !== null && (
                <p className="hint" role="status" data-testid="spot-miss">
                  {melody
                    ? `Note ${guess} is not it.`
                    : tonal
                      ? `Beat ${guess} is not it.`
                      : `Bar ${guess} breaks no rule.`}{" "}
                  Look again.
                </p>
              )}
            </>
          )}
        </div>
      )}

      <div className="studio">
        <section className="stage" aria-label="Score and playback">
          <div className="score-bar">
            <div className="toolbar" role="toolbar" aria-label="Edit the selected bar">
              {iconButton("prev", { type: "move-selection", delta: -1 }, "Previous bar")}
              {iconButton("next", { type: "move-selection", delta: 1 }, "Next bar")}
              {iconButton("up", { type: "step", delta: 1 }, "Step up")}
              {iconButton("down", { type: "step", delta: -1 }, "Step down")}
              {button("♯", { type: "accidental", alter: 1 }, "Sharp (press again for natural)")}
              {button("♭", { type: "accidental", alter: -1 }, "Flat (press again for natural)")}
              {iconButton("erase", { type: "clear" }, "Clear the note")}
              {second &&
                button("Rest", { type: "toggle-rest" }, "Rest or note on the first half (R)")}
              {third &&
                button("Rest", { type: "toggle-rest" }, "Rest or note on an opening quarter (R)")}
              {fourth &&
                button("Rest", { type: "toggle-rest" }, "Rest or note on the first half (R)")}
              {fourth &&
                button("Tie", { type: "toggle-tie" }, "Tie over the bar line, or strike again (T)")}
              {fifth &&
                button("Rest", { type: "toggle-rest" }, "Rest or note at the start of bar 1 (R)")}
              {fifth &&
                button("Tie", { type: "toggle-tie" }, "Tie to the next note, or strike again (T)")}
              {fifth && button("Whole", { type: "set-duration", eighths: 8 }, "Whole note (1)")}
              {fifth &&
                button("Dotted half", { type: "set-duration", eighths: 6 }, "Dotted half (.)")}
              {fifth && button("Half", { type: "set-duration", eighths: 4 }, "Half note (2)")}
              {fifth && button("Quarter", { type: "set-duration", eighths: 2 }, "Quarter note (4)")}
              {fifth && button("Eighth", { type: "set-duration", eighths: 1 }, "Eighth note (8)")}
              {four &&
                fourth &&
                !combined4 &&
                button(
                  "Divide",
                  { type: "set-duration", eighths: 4 },
                  "Divide a whole note of a whole-note voice into two halves (2)",
                )}
              {four &&
                fourth &&
                !combined4 &&
                button(
                  "Join",
                  { type: "set-duration", eighths: 8 },
                  "Join the two halves of a bar into one whole note (1)",
                )}
              {divided &&
                !melody &&
                button("Rest", { type: "toggle-rest" }, "Rest or note at the start of bar 1 (R)")}
              {divided &&
                button(
                  "Tie",
                  { type: "toggle-tie" },
                  "Hold the note over the beat, or strike again (T)",
                )}
              {figures &&
                FIGURES.map(([label, weights, title]) => (
                  <Fragment key={label}>
                    {button(label, { type: "set-figure", weights }, title)}
                  </Fragment>
                ))}
              {divided &&
                !figures &&
                Array.from({ length: pulse }, (_, i) => i + 1).map((n) => (
                  <Fragment key={n}>
                    {button(
                      `${n}/${pulse}`,
                      { type: "set-pulses", pulses: n },
                      `The note lasts ${n} of the ${pulse} notes a beat (${n})`,
                    )}
                  </Fragment>
                ))}
              {((divided && !rhythm && !melody) || three) &&
                button("Other voice", { type: "switch-voice" }, "Edit the other voice (V)")}
              {iconButton("undo", { type: "undo" }, "Undo")}
              {iconButton("redo", { type: "redo" }, "Redo")}
              <span className="toolbar-gap" aria-hidden="true" />
              <button
                type="button"
                className="icon"
                aria-pressed={showKeys}
                onClick={() => setShowKeys(!showKeys)}
                title="Keyboard and touch"
                aria-label="Keyboard and touch"
              >
                <Icon name="keyboard" />
              </button>
              <button
                type="button"
                className="icon"
                aria-pressed={focusMode}
                onClick={() => toggleFocusMode()}
                title={focusMode ? "Leave full screen (Esc)" : "Full screen"}
                aria-label="Full screen"
                data-testid="full-screen"
              >
                <Icon name={focusMode ? "collapse" : "expand"} />
              </button>
            </div>
            <div className="controls">
              <fieldset className="mode seg" aria-label="Feedback">
                <legend className="visually-hidden">Feedback mode</legend>
                {(
                  [
                    ["guided", "Guided (live feedback)"],
                    ["traditional", "Traditional (feedback on submit)"],
                  ] as const
                ).map(([m, label]) => (
                  <label key={m}>
                    <input
                      type="radio"
                      name="mode"
                      value={m}
                      checked={mode === m}
                      disabled={cls !== null}
                      onChange={() => {
                        updateSettings({ mode: m });
                        setSubmitted(null);
                        setFocused(null);
                      }}
                    />{" "}
                    {label}
                  </label>
                ))}
              </fieldset>
              <button
                type="button"
                className="chip rules-chip"
                data-testid="rules-chip"
                disabled={cls !== null}
                title={cls ? "Your teacher has set the rules for this class" : "Change the rules"}
                onClick={() => {
                  setRuleFocus([]);
                  onSheet("rules");
                }}
              >
                Rules: {shortName(profileId)}
                {ruleCount > 0 && (
                  <span className="rules-badge">
                    {ruleCount} {ruleCount === 1 ? "change" : "changes"}
                  </span>
                )}
              </button>
              <fieldset className="overlays">
                <legend className="visually-hidden">Show on the score</legend>
                {!melody && (
                  <>
                    <label className="chip">
                      <input
                        type="checkbox"
                        checked={showIntervals}
                        onChange={(e) =>
                          updateSettings({
                            overlays: { ...settings.overlays, intervals: e.target.checked },
                          })
                        }
                      />{" "}
                      Intervals
                    </label>
                    <label className="chip">
                      <input
                        type="checkbox"
                        checked={showMotion}
                        onChange={(e) =>
                          updateSettings({
                            overlays: { ...settings.overlays, motion: e.target.checked },
                          })
                        }
                      />{" "}
                      Motion
                    </label>
                  </>
                )}
                {tonal && (
                  <label
                    className="chip"
                    title={
                      melody
                        ? "The chords your melody implies, one a beat, as Roman numerals."
                        : "The chords your two voices imply, as Roman numerals. Tap one to pin your own reading."
                    }
                  >
                    <input
                      type="checkbox"
                      data-testid="show-numerals"
                      checked={showNumerals}
                      onChange={(e) => setShowNumerals(e.target.checked)}
                    />{" "}
                    Harmony
                  </label>
                )}
              </fieldset>
            </div>
          </div>
          {showKeys && (
            <div className="keys-help" data-testid="keys-help">
              <h2 className="eyebrow">Keyboard and touch</h2>
              <ul>
                <li>
                  Tap or click a bar of the counterpoint to select it; tap an empty bar on the staff
                  to place a note there.
                </li>
                <li>Drag a note up or down to move it.</li>
                <li>
                  Letters A–G enter the nearest note with that name. Up and Down step it; Shift+Up
                  and Shift+Down raise or lower it a semitone.
                </li>
                <li>
                  Left and Right move between bars. Delete clears the note. Ctrl+Z undoes,
                  Ctrl+Shift+Z or Ctrl+Y redoes (Cmd on a Mac).
                </li>
              </ul>
            </div>
          )}

          {chain && (chain.current > 1 || finishedNow) && chainSteps.length > 0 && (
            <ChainBar
              steps={chainSteps}
              current={chain.current}
              finished={finishedNow}
              busy={chainBusy}
              message={chainMessage}
              onOpen={(sp) => void openStep(sp)}
            />
          )}
          {reference && referenceLayout && link && (
            <LinkReference
              kind={link.id === "link.frame" ? "frame" : "passage"}
              score={reference}
              layout={referenceLayout}
              label={link.params.origin}
              playing={viewingRef === "reference"}
              previous={
                previousStep && previousLayout && chain
                  ? {
                      score: previousStep,
                      layout: previousLayout,
                      label: `your ${ORDINAL_NAME[chain.current - 1]} species on this frame (step ${chain.current - 1})`,
                    }
                  : null
              }
              onPlay={(on) => {
                setViewing(null);
                setViewingModel(false);
                setViewingRef(on ? "reference" : null);
              }}
            />
          )}

          <div
            ref={scrollerRef}
            className="score-scroller"
            tabIndex={0}
            role="application"
            aria-label="Score. Letters A to G enter a note; arrow keys move between bars and step the pitch; Shift with an arrow changes the accidental; Space plays or stops."
            aria-describedby="score-status"
            onKeyDown={onKeyDown}
            data-testid="score"
          >
            <ScoreView
              score={solutionScore ?? (onB ? kept : shown)}
              layout={layout}
              selection={readOnly ? null : state.selection}
              preview={preview}
              onSelect={(ref) => dispatch({ type: "select", ref })}
              onPreview={setPreview}
              onCommit={(ref, pitch) => dispatch({ type: "set-pitch", ref, pitch })}
              findings={readOnly ? [] : listed}
              rows={rows}
              numbers={numbers}
              focused={focus}
              onFocusFinding={focusById}
              showIntervals={showIntervals}
              showMotion={showMotion}
              playhead={player.playhead}
              readOnly={readOnly}
              shapeBars={shapeShown?.score === shapeScore ? shapeShown.bars : []}
              {...(harmonyRow && showNumerals ? { harmony: harmonyRow } : {})}
            />
          </div>
          {hint && hintBeside && hintFinding && (
            <HintPopover
              scroller={scrollerRef}
              layout={layout}
              bars={hintFinding.bars}
              score={state.score}
              onClose={closeHint}
            >
              {hintCard}
            </HintPopover>
          )}
          {shownModel && viewingRef !== null && (
            <p className="legend" data-testid="showing-reference">
              Showing {viewingRef === "reduction" ? "the frame Punctus reads" : reference?.title},
              read-only.{" "}
              <button type="button" onClick={() => setViewingRef(null)}>
                Back to your version
              </button>
            </p>
          )}
          {shownModel && viewingRef === null && model && (
            <p className="legend" data-testid="showing-model">
              Showing {authorOf(model)}&rsquo;s {model.figure}, read-only.{" "}
              <button type="button" onClick={() => setViewingModel(false)}>
                Back to your version
              </button>
            </p>
          )}
          {solutionScore && !shownModel && viewing !== null && (
            <p className="legend" data-testid="showing-solution">
              Showing solution {viewing + 1}, read-only.{" "}
              <button type="button" onClick={() => setViewing(null)}>
                Back to your version
              </button>
            </p>
          )}
          {onB && !solutionScore && (
            <p className="legend" data-testid="showing-b">
              Showing version B, the version you kept. Switch to A to edit.
            </p>
          )}
          {showMotion && (
            <p className="legend">
              Motion: con = contrary, obl = oblique, sim = similar, par = parallel.
            </p>
          )}

          <p id="score-status" className="status-line" aria-live="polite" data-testid="status">
            {status}
          </p>

          <PlaybackBar
            player={player}
            beatName={
              // compound metre (6/8, 12/8) counts its dotted beats
              state.score.metre.written && state.score.metre.written.top !== state.score.metre.beats
                ? state.score.metre.written.bottom === 8
                  ? "dotted quarter notes"
                  : "dotted half notes"
                : state.score.metre.written?.bottom === 4
                  ? "quarter notes"
                  : state.score.metre.written?.bottom === 8
                    ? "eighth notes"
                    : "half notes"
            }
            voices={state.score.voices}
            kept={kept !== null}
            hear={hear}
            onKeep={() => {
              setKept(state.score);
            }}
            onHear={setHear}
          />

          <footer className={summary?.correct ? "stage-foot complete" : "stage-foot"}>
            {/* on a phone, playback stays at hand in the pinned footer */}
            <button
              type="button"
              className="icon primary foot-play"
              aria-pressed={player.playing}
              aria-label="Hear the music"
              title={player.playing ? "Stop (Space)" : "Play (Space)"}
              onClick={player.toggle}
            >
              <Icon name={player.playing ? "stop" : "play"} />
            </button>
            <p className="stage-state" data-testid="exercise-state">
              {stageState}
            </p>
            <p className="submit-row">
              {mode === "traditional" && (
                <button type="button" className="submit primary" onClick={submit}>
                  Submit
                </button>
              )}{" "}
              <button
                type="button"
                ref={hintButton}
                className="hint-button"
                aria-expanded={hint !== null}
                onClick={askHint}
                data-testid="hint-button"
              >
                Hint
              </button>
            </p>
          </footer>
        </section>

        <aside className="inspector" aria-label="Inspector">
          {!readOnly && <SelectionCard score={state.score} selection={state.selection} />}
          {hint && !hintBeside && hintCard}

          <FeedbackPanel
            mode={mode}
            score={state.score}
            analysis={visible}
            summary={summary}
            listed={listed}
            notes={notes}
            pending={visible ? pending(visible) : []}
            numbers={numbers}
            focused={focus}
            onFocus={focusFinding}
            stale={mode === "traditional" && submitted !== null && submitted !== state.score}
            emptyText={hidden ? "Feedback appears once you have found the mistake." : undefined}
            ruleFor={(f) => {
              if (cls) return null;
              const sp = state.score.context?.species;
              // a tonal stage's rules are on one page, its three-voice table on another
              const scopes = (
                isTonalProfile(profileId)
                  ? three
                    ? ["t3", "t"]
                    : ["t"]
                  : four
                    ? ["4v"]
                    : three
                      ? ["3v"]
                      : typeof sp === "number" && sp >= 1 && sp <= 5
                        ? [String(sp)]
                        : []
              ) as Scope[];
              const ids = scopes.flatMap((sc) => settingsForRule(f.ruleId, sc).map((x) => x.id));
              if (!ids.length) return null;
              return (
                <button
                  type="button"
                  data-testid="change-rule"
                  onClick={() => {
                    setRuleFocus(ids);
                    onSheet("rules");
                  }}
                >
                  Change this rule
                </button>
              );
            }}
            deadEnd={deadEnd === null ? null : placeText(deadEnd)}
            fixFor={(f) =>
              f.span.notes.some((n) => n.voiceId !== state.score.context?.cantusVoiceId) ? (
                fixTarget === f.id ? (
                  <Fixes fixes={fixes} onApply={applyFix} score={state.score} />
                ) : (
                  <button type="button" data-testid="show-fix" onClick={() => setFixTarget(f.id)}>
                    Show a repair
                  </button>
                )
              ) : null
            }
          />

          {!isCantus && !hidden && !tonal && link?.id !== "link.passage" && (
            <QualityPanel
              shown={shapeShown?.score === shapeScore ? shapeShown.id : null}
              onShow={(o) =>
                setShapeShown(
                  o && shapeScore ? { id: o.id, bars: o.bars, score: shapeScore } : null,
                )
              }
              {...(solutionScore && viewingRef === null
                ? {
                    score: solutionScore,
                    whose:
                      shownModel && model
                        ? `${authorOf(model)}’s ${model.figure}`
                        : `solution ${(viewing ?? 0) + 1}`,
                  }
                : {
                    // Q66: once the line is finished and free of errors
                    score: summary?.correct ? state.score : null,
                    whose: "your counterpoint",
                    waiting: summary?.complete
                      ? "The musical shape is described once the counterpoint has no errors."
                      : "The musical shape is described once the counterpoint is finished and has no errors.",
                  })}
            />
          )}

          {link?.id === "link.passage" && reference && (
            <ReductionAnswer
              {...(basisRows
                ? {
                    tonal: true,
                    bars: basisRows.map((b) => ({
                      note: `${shownPitch(b.shown)} (${b.label})`,
                      why: b.why,
                    })),
                  }
                : {
                    bars: frameBars(reference).map((b) => ({
                      note: shownPitch(b.canonical),
                      why: b.why,
                    })),
                  })}
              viewing={viewingRef === "reduction"}
              onView={(on) => {
                setViewing(null);
                setViewingModel(false);
                setViewingRef(on ? "reduction" : null);
              }}
            />
          )}

          {!isCantus && !hidden && link?.id !== "link.passage" && (
            <Solutions
              complete={complete}
              bars={lineBars(state.score)}
              solutions={solutionsFor === state.score ? solutions : "idle"}
              viewing={viewing}
              onAsk={() => {
                setSolutionsFor(state.score);
                setViewing(null);
              }}
              onView={(i) => {
                setViewingModel(false);
                setViewingRef(null);
                setViewing(i);
              }}
            />
          )}

          {!isCantus && !hidden && model && (
            <ModelSolution
              model={model}
              viewing={viewingModel}
              onView={(on) => {
                setViewing(null);
                setViewingRef(null);
                setViewingModel(on);
              }}
            />
          )}
        </aside>
      </div>

      {sheet === "progress" && (
        <Sheet label="Your progress" onClose={() => onSheet(null)}>
          <ProgressPanel store={store} flush={() => saver.flush()} />
        </Sheet>
      )}
      {sheet === "settings" && (
        <Sheet label="Settings" onClose={() => onSheet(null)}>
          <SettingsPanel
            settings={settings}
            durable={store.durable}
            onChange={updateSettings}
            onLeaveClass={() => updateSettings({ class: null })}
            onRules={() => {
              setRuleFocus([]);
              onSheet("rules");
            }}
          />
        </Sheet>
      )}

      {sheet === "rules" && (
        <Sheet label="Your rules" onClose={() => onSheet(null)}>
          <RuleSelector
            profileId={settings.profileId}
            changes={settings.ruleChanges[settings.profileId] ?? {}}
            focus={ruleFocus}
            onProfile={(id) => updateSettings({ profileId: id })}
            onChanges={setRuleChanges}
            onBack={() => onSheet("settings")}
          />
        </Sheet>
      )}

      <details className="score-text">
        <summary>The score as text</summary>
        <p data-testid="score-text">{describeScore(state.score)}</p>
      </details>
    </main>
  );
}
