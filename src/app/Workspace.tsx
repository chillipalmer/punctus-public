import { useEffect, useMemo, useReducer, useRef, useState, type KeyboardEvent } from "react";
import { layoutScore } from "../engraving/layout";
import { describeScore, describeSelection } from "../editor/describe";
import { initialState, previewScore, reduce, type Command } from "../editor/editor";
import type { NoteRef, Score } from "../model/types";
import type { Pitch, Step } from "../music/pitch";
import { LIBRARY } from "../library/cantus";
import { counterpointExercise, type Starter } from "../library/exercises";
import { ExercisePicker, type Loaded } from "./ExercisePicker";
import { MARKER_ROW, ScoreView } from "./ScoreView";
import { FeedbackPanel } from "./FeedbackPanel";
import { QualityPanel } from "./QualityPanel";
import { PlaybackBar } from "./PlaybackBar";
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
import { modelScore, modelsFor } from "../library/models";
import { useDeadEnd, useFixes, useSolutions } from "./useHelp";
import type { Boot } from "./boot";
import { PROFILES } from "../counterpoint/profiles";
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
import { LinkReference, ReductionAnswer } from "./LinkPanel";
import { frameBars, frameScore, linkOf, passageScore } from "../counterpoint/link";
import { shownPitch } from "../feedback/explanations";
import type { Position } from "../library/exercises";
import { SettingsPanel } from "./SettingsPanel";

const FIRST = LIBRARY[0] as Starter;

const LETTERS = new Set(["A", "B", "C", "D", "E", "F", "G"]);

/** Maps a key press on the score to an editor command (architecture.md §6). */
export function commandForKey(
  e: Pick<KeyboardEvent, "key" | "shiftKey" | "ctrlKey" | "metaKey" | "altKey">,
): Command | null {
  const mod = e.ctrlKey || e.metaKey;
  const key = e.key.length === 1 ? e.key.toUpperCase() : e.key;
  if (mod && key === "Z") return { type: e.shiftKey ? "redo" : "undo" };
  if (mod && key === "Y") return { type: "redo" };
  if (mod || e.altKey) return null;
  if (LETTERS.has(key)) return { type: "letter", step: key as Step };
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
function barWidthFor(species: unknown, space: number): number {
  if (species === 2 || species === 4) return space * 12;
  if (species === 3) return space * 20;
  if (species === 5) return space * 28;
  return space * 8; // layoutScore's default
}

/** The score checked with this profile (Settings, or the class's). */
function withProfile(score: Score, id: string): Score {
  const p = PROFILES[id];
  if (!p || score.profile.id === id) return score;
  return { ...score, profile: { id: p.id, version: p.version } };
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

export function Workspace({ boot }: { boot: Boot }) {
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
  /** The student's own finished first-species line on a cantus, as a frame to elaborate. */
  const ownFrame = async (cantusId: string, position: Position): Promise<Pitch[] | null> => {
    await saver.flush();
    const w = await store.getWork(`${cantusId}-${position}`);
    if (!w?.completedAt) return null;
    const r = deserialise(w.score);
    if (!r.ok || r.score.context?.species !== 1) return null;
    const line = counterpointLine(r.score);
    return line.every((p): p is Pitch => p !== null) ? line : null;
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
  const mode: Mode = cls?.mode ?? settings.mode;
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
    initialState(withProfile(start.score, profileId)),
  );
  const [preview, setPreview] = useState<{ ref: NoteRef; pitch: Pitch } | null>(null);
  const [submitted, setSubmitted] = useState<Score | null>(null);
  const [focused, setFocused] = useState<string | null>(null);

  // A/B comparison (Brief §18): B is a version kept for listening, heard at the same tempo
  const [kept, setKept] = useState<Score | null>(null);
  const [hear, setHear] = useState<"A" | "B">("A");
  const onB = hear === "B" && kept !== null;

  // help from the solver (M6): hints, repairs, the dead-end check and other solutions
  const [hint, setHint] = useState<{ findingId: string | null; level: number } | null>(null);
  const [fixTarget, setFixTarget] = useState<string | null>(null);
  const [solutionsFor, setSolutionsFor] = useState<Score | null>(null);
  const [viewing, setViewing] = useState<number | null>(null);
  // Fux's own counterpoint for this exercise, when he wrote one (library/models.ts)
  const exerciseKind = work.current.kind;
  // (an elaborate exercise keeps its cantus and side in its source: "fux-d|above|fux")
  const [elabCantus, elabSide] = work.current.source.split("|");
  const model =
    exerciseKind === "above" || exerciseKind === "below"
      ? (modelsFor(
          work.current.source,
          Number(state.score.context?.species ?? 1),
          exerciseKind,
        )[0] ?? null)
      : exerciseKind === "elaborate" && elabCantus && (elabSide === "above" || elabSide === "below")
        ? (modelsFor(elabCantus, Number(state.score.context?.species ?? 2), elabSide)[0] ?? null)
        : null;
  const [viewingModel, setViewingModel] = useState(false);
  // an exercise that links the species: the frame or passage it works from (link.ts)
  const link = useMemo(() => linkOf(state.score), [state.score]);
  const reference = useMemo(
    () =>
      link?.id === "link.frame"
        ? frameScore(state.score, link)
        : link?.id === "link.passage"
          ? passageScore(state.score, link)
          : null,
    // the reference depends only on the exercise, not on what the student has written
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.score.id, link?.id, link?.params.origin],
  );
  const [viewingRef, setViewingRef] = useState<"reference" | "reduction" | null>(null);
  const reductionScore = useMemo(() => {
    if (viewingRef !== "reduction" || !reference || link?.id !== "link.passage") return null;
    const frame = frameBars(reference).map((b) => b.canonical);
    return { ...withLine(state.score, frame), title: "The frame Punctus reads" };
  }, [viewingRef, reference, link, state.score]);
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
    setAnswer(w.answer);
    setSpotted(w.spotted);
    setGuess(null);
    setNote(w.note);
    dispatch({ type: "load", score: withProfile(score, profileId) });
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
    if (state.score.profile.id !== profileId) {
      const p = PROFILES[profileId];
      if (p) dispatch({ type: "set-profile", profile: { id: p.id, version: p.version } });
    }
  }, [profileId, state.score.profile.id]);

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
  const complete = counterpointLine(state.score).every((p) => p !== null);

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
    touch({ hints: work.current.hints + 1 });
  };
  const hintFinding = hint?.findingId
    ? (analysis.findings.find((f) => f.id === hint.findingId) ?? null)
    : null;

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
  const layoutSpecies =
    link?.id === "link.passage" ? link.params.species : state.score.context?.species;
  const layout = useMemo(() => {
    const space = 10;
    return layoutScore(state.score, {
      space,
      barWidth: barWidthFor(layoutSpecies, space),
      footer: rowCount ? space * (MARKER_ROW * rowCount + 0.6) : 0,
    });
  }, [state.score, rowCount, layoutSpecies]);
  const referenceLayout = useMemo(
    () =>
      reference
        ? layoutScore(reference, { space: 10, barWidth: barWidthFor(layoutSpecies, 10) })
        : null,
    [reference, layoutSpecies],
  );

  const focusFinding = (f: Finding) => {
    if (f.id === focus) {
      setFocused(null);
      return;
    }
    setFocused(f.id);
    const cptVoice = state.score.voices.find((v) => v.role === "counterpoint");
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
    const cmd = commandForKey(e);
    if (!cmd) return;
    e.preventDefault();
    dispatch(cmd);
  };

  const status = [describeSelection(state.score, state.selection), state.notice]
    .filter(Boolean)
    .join(" ");
  const instructions = state.score.context?.instructions.text;
  const citation = state.score.context?.provenance.sourceCitation;

  const button = (label: string, cmd: Command, title: string) => (
    <button type="button" onClick={() => dispatch(cmd)} title={title} aria-label={title}>
      {label}
    </button>
  );

  return (
    <main className="workspace" aria-busy={loading > 0 ? true : undefined}>
      <header className="workspace-head">
        <h1>Punctus</h1>
        <p className="lede">
          {link?.id === "link.frame"
            ? "Linking the species: elaborate a first-species frame."
            : link?.id === "link.passage"
              ? "Linking the species: reduce a florid passage to its frame."
              : fifth
                ? "Fifth species: florid counterpoint, the earlier species combined."
                : fourth
                  ? "Fourth species: syncopation and suspensions."
                  : third
                    ? "Third species: four notes against one."
                    : second
                      ? "Second species: two notes against one."
                      : "First species: note against note."}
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
        onLoad={(l) => void load(l)}
        initial={{
          kind: start.work.kind,
          source: start.work.source,
          species:
            start.score.context?.species === 5
              ? 5
              : start.score.context?.species === 4
                ? 4
                : start.score.context?.species === 3
                  ? 3
                  : start.score.context?.species === 2
                    ? 2
                    : 1,
        }}
        classExercises={cls?.exercises ?? []}
        ownFrame={ownFrame}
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
              {answer.bars[0] === answer.bars[1]
                ? `bar ${answer.bars[0]}`
                : `bars ${answer.bars[0]}–${answer.bars[1]}`}
              . The feedback below explains it; now fix it.
            </p>
          ) : (
            <>
              <p>Which bar goes wrong?</p>
              <div className="spot-bars">
                {(state.score.voices[0]?.events ?? []).map((_, i) => (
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
                  Bar {guess} breaks no rule. Look again.
                </p>
              )}
            </>
          )}
        </div>
      )}

      <div className="controls">
        <fieldset className="mode" aria-label="Feedback">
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
        <fieldset className="overlays">
          <legend className="visually-hidden">Show on the score</legend>
          <label>
            <input
              type="checkbox"
              checked={showIntervals}
              onChange={(e) =>
                updateSettings({ overlays: { ...settings.overlays, intervals: e.target.checked } })
              }
            />{" "}
            Intervals
          </label>
          <label>
            <input
              type="checkbox"
              checked={showMotion}
              onChange={(e) =>
                updateSettings({ overlays: { ...settings.overlays, motion: e.target.checked } })
              }
            />{" "}
            Motion
          </label>
        </fieldset>
      </div>

      <PlaybackBar
        player={player}
        voices={state.score.voices}
        kept={kept !== null}
        hear={hear}
        onKeep={() => {
          setKept(state.score);
        }}
        onHear={setHear}
      />

      <div className="toolbar" role="toolbar" aria-label="Edit the selected bar">
        {button("◀", { type: "move-selection", delta: -1 }, "Previous bar")}
        {button("▶", { type: "move-selection", delta: 1 }, "Next bar")}
        {button("▲", { type: "step", delta: 1 }, "Step up")}
        {button("▼", { type: "step", delta: -1 }, "Step down")}
        {button("♯", { type: "accidental", alter: 1 }, "Sharp (press again for natural)")}
        {button("♭", { type: "accidental", alter: -1 }, "Flat (press again for natural)")}
        {button("✕", { type: "clear" }, "Clear the note")}
        {second && button("Rest", { type: "toggle-rest" }, "Rest or note on the first half (R)")}
        {third && button("Rest", { type: "toggle-rest" }, "Rest or note on an opening quarter (R)")}
        {fourth && button("Rest", { type: "toggle-rest" }, "Rest or note on the first half (R)")}
        {fourth &&
          button("Tie", { type: "toggle-tie" }, "Tie over the bar line, or strike again (T)")}
        {fifth && button("Rest", { type: "toggle-rest" }, "Rest or note at the start of bar 1 (R)")}
        {fifth &&
          button("Tie", { type: "toggle-tie" }, "Tie to the next note, or strike again (T)")}
        {fifth && button("Whole", { type: "set-duration", eighths: 8 }, "Whole note (1)")}
        {fifth && button("Dotted half", { type: "set-duration", eighths: 6 }, "Dotted half (.)")}
        {fifth && button("Half", { type: "set-duration", eighths: 4 }, "Half note (2)")}
        {fifth && button("Quarter", { type: "set-duration", eighths: 2 }, "Quarter note (4)")}
        {fifth && button("Eighth", { type: "set-duration", eighths: 1 }, "Eighth note (8)")}
        {button("↶", { type: "undo" }, "Undo")}
        {button("↷", { type: "redo" }, "Redo")}
      </div>

      {reference && referenceLayout && link && (
        <LinkReference
          kind={link.id === "link.frame" ? "frame" : "passage"}
          score={reference}
          layout={referenceLayout}
          label={link.params.origin}
          playing={viewingRef === "reference"}
          onPlay={(on) => {
            setViewing(null);
            setViewingModel(false);
            setViewingRef(on ? "reference" : null);
          }}
        />
      )}

      <div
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
        />
      </div>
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
          Showing Fux&rsquo;s {model.figure}, read-only.{" "}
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

      <p className="submit-row">
        {mode === "traditional" && (
          <button type="button" className="submit" onClick={submit}>
            Submit
          </button>
        )}{" "}
        <button
          type="button"
          className="hint-button"
          aria-expanded={hint !== null}
          onClick={askHint}
          data-testid="hint-button"
        >
          Hint
        </button>
      </p>

      {hint && (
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
          onClose={() => setHint(null)}
          maxLevel={isCantus ? 4 : 5}
        />
      )}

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
        deadEnd={deadEnd === null ? null : placeText(deadEnd)}
        fixFor={(f) =>
          f.span.notes.some((n) => n.voiceId !== state.score.context?.cantusVoiceId) ? (
            fixTarget === f.id ? (
              <Fixes fixes={fixes} onApply={applyFix} />
            ) : (
              <button type="button" data-testid="show-fix" onClick={() => setFixTarget(f.id)}>
                Show a repair
              </button>
            )
          ) : null
        }
      />

      {!isCantus && !hidden && link?.id !== "link.passage" && (
        <QualityPanel
          shown={shapeShown?.score === shapeScore ? shapeShown.id : null}
          onShow={(o) =>
            setShapeShown(o && shapeScore ? { id: o.id, bars: o.bars, score: shapeScore } : null)
          }
          {...(solutionScore && viewingRef === null
            ? {
                score: solutionScore,
                whose:
                  shownModel && model ? `Fux’s ${model.figure}` : `solution ${(viewing ?? 0) + 1}`,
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
          bars={frameBars(reference).map((b) => ({
            note: shownPitch(b.canonical),
            why: b.why,
          }))}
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

      <ProgressPanel store={store} flush={() => saver.flush()} />

      <SettingsPanel
        settings={settings}
        durable={store.durable}
        onChange={updateSettings}
        onLeaveClass={() => updateSettings({ class: null })}
      />

      <details className="score-text">
        <summary>The score as text</summary>
        <p data-testid="score-text">{describeScore(state.score)}</p>
      </details>

      <details className="help">
        <summary>Keyboard and touch</summary>
        <ul>
          <li>
            Tap or click a bar of the counterpoint to select it; tap an empty bar on the staff to
            place a note there.
          </li>
          <li>Drag a note up or down to move it.</li>
          <li>
            Letters A–G enter the nearest note with that name. Up and Down step it; Shift+Up and
            Shift+Down raise or lower it a semitone.
          </li>
          <li>
            Left and Right move between bars. Delete clears the note. Ctrl+Z undoes, Ctrl+Shift+Z or
            Ctrl+Y redoes (Cmd on a Mac).
          </li>
        </ul>
      </details>
    </main>
  );
}
