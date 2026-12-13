import { Fragment, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { ruleTitle } from "../feedback/explanations";
import { recommend, type Recommendation } from "../learn/recommend";
import { progress } from "../persistence/progress";
import type { Store } from "../persistence/store";
import { layoutScore } from "../engraving/layout";
import type { Score } from "../model/types";
import { pitchName } from "../music/pitch";
import {
  UNITS,
  findLesson,
  LESSONS,
  type DrillSpec,
  type Example,
  type Lesson,
} from "../learn/content";
import { makeQuestions, makeSpotQuestions, type Question } from "../learn/drills";
import { exampleScore, scoreOfExample } from "../learn/examples";
import { judgeTonal } from "../learn/lines";
import { pinsOf } from "../counterpoint/tonal/score";
import { eventsInBeat, isDivided } from "../counterpoint/tonal/dividedScore";
import { eventsInBeatRhythm, isRhythm } from "../counterpoint/tonal/rhythmScore";
import { eventsInBeatMelody, isMelody } from "../counterpoint/tonal/melodyScore";
import { eventsInBeat3, isKennan3 } from "../counterpoint/three/kennanScore";
import { makeFrameQuestions } from "../learn/frameDrill";
import { makeModeQuestions } from "../learn/modeDrill";
import { makeQuizQuestions } from "../learn/selfTests";
import { glossOf, parseParagraph } from "../learn/margin";
import { ScoreView } from "./ScoreView";
import { SoundPicker } from "./SoundPicker";
import { usePlayback, type Playback } from "./usePlayback";

const noop = () => undefined;

const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const roman = (n: number) => ROMAN[n] ?? String(n);

/**
 * A paragraph of a lesson with its margin notes (learn/margin.ts): `**term**` is bold in the text
 * and glossed in the left margin; a reference moves to the right margin beside its line. On a
 * narrow page the gloss is left out (the bold term says the same) and references stay in the text.
 */
function Prose({ text }: { text: string }) {
  const runs = parseParagraph(text);
  const gloss = glossOf(runs);
  return (
    <p className={gloss.length ? "prose glossed" : "prose"}>
      {gloss.length > 0 && (
        // the terms are read in the sentence itself, so the gloss is for the eye only
        <span className="gloss" aria-hidden="true" data-testid="gloss">
          {gloss.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </span>
      )}
      {runs.map((r, i): ReactNode =>
        r.kind === "term" ? (
          <strong key={i}>{r.text}</strong>
        ) : r.kind === "ref" ? (
          <span
            key={i}
            className={r.margin ? "ref" : "ref in-text"}
            data-testid={r.margin ? "margin-ref" : undefined}
          >
            <span className="ref-paren">{r.lead}(</span>
            {r.text}
            <span className="ref-paren">)</span>
          </span>
        ) : (
          r.text
        ),
      )}
    </p>
  );
}

interface Props {
  lessonId: string | null;
  onOpen: (lessonId: string | null) => void;
  onPractice: () => void;
  /** Where the learner's work is kept, to suggest lessons from their errors. */
  store?: Store | null;
}

/** The Learn section (Brief §4): Course A's units, each lesson with examples to hear and drills. */
export function Learn({ lessonId, onOpen, onPractice, store = null }: Props) {
  const lesson = lessonId ? findLesson(lessonId) : undefined;
  return (
    <main className="learn">
      {lesson ? (
        <LessonView key={lesson.id} lesson={lesson} onOpen={onOpen} onPractice={onPractice} />
      ) : (
        <LearnHome onOpen={onOpen} store={store} />
      )}
    </main>
  );
}

/** The lessons for the learner's most frequent errors, read from the saved work (Brief §20). */
function useSuggestions(store: Store | null): Recommendation[] {
  const [recs, setRecs] = useState<Recommendation[]>([]);
  useEffect(() => {
    if (!store) return;
    let live = true;
    void Promise.all([store.listWork(), store.listAttempts(), store.listSubmissions()]).then(
      ([work, attempts, submissions]) => {
        if (live) setRecs(recommend(progress(work, attempts, submissions)));
      },
    );
    return () => {
      live = false;
    };
  }, [store]);
  return recs;
}

const ruleName = ruleTitle;
const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);

function LearnHome({ onOpen, store }: { onOpen: (id: string) => void; store: Store | null }) {
  const suggestions = useSuggestions(store);
  return (
    <>
      <header className="learn-head book-head">
        <p className="eyebrow">Punctus · A course in species counterpoint</p>
        <h1>Learn</h1>
        <p className="lede">Short lessons that explain each idea before the exercises test it.</p>
      </header>
      {suggestions.length > 0 && (
        <section className="suggestions" data-testid="suggestions" aria-labelledby="suggest-h">
          <h2 id="suggest-h">Suggested for you</h2>
          <p className="unit-blurb">From the errors that came up most in your exercises.</p>
          <ul>
            {suggestions.map((r) => (
              <li key={r.lessonId} data-lesson={r.lessonId}>
                <button type="button" className="link" onClick={() => onOpen(r.lessonId)}>
                  {r.lessonId} {r.title}
                </button>
                <span className="suggest-why">
                  {r.rules.map((x) => `${ruleName(x.ruleId)} (${times(x.count)})`).join(", ")}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <ol className="units">
        {UNITS.map((u, k) => (
          <Fragment key={u.id}>
            {u.course === "B" && UNITS[k - 1]?.course !== "B" && (
              <li className="course-head" data-testid="course-b">
                <p className="eyebrow">Course B</p>
                <h2>Tonal counterpoint</h2>
                <p className="unit-blurb">
                  Counterpoint in major and minor keys after Kennan, judged by the harmony the
                  voices imply. Choose the Tonal (Kennan) rules in Settings for its exercises.
                </p>
              </li>
            )}
            <li key={u.id} className="unit" data-testid={`unit-${u.id}`}>
              <h2>
                <span className="unit-num" aria-hidden="true">
                  {roman(u.id)}
                </span>
                <span className="visually-hidden">Unit {u.id}. </span>
                {u.title}
              </h2>
              <p className="unit-blurb">{u.blurb}</p>
              {u.lessons.length ? (
                <ol className="lesson-list">
                  {u.lessons.map((l) => (
                    <li key={l.id}>
                      <button type="button" className="link" onClick={() => onOpen(l.id)}>
                        <span className="lesson-num">{l.id}</span> {l.title}
                      </button>
                      {l.status === "draft" && <span className="badge">draft</span>}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="unit-soon">Lessons in preparation.</p>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </>
  );
}

function LessonView({
  lesson,
  onOpen,
  onPractice,
}: {
  lesson: Lesson;
  onOpen: (id: string | null) => void;
  onPractice: () => void;
}) {
  const [active, setActive] = useState<{ id: string; score: Score } | null>(null);
  const player = usePlayback(active?.score ?? EMPTY);
  const play = (id: string, score: Score) => {
    if (active?.id === id && player.playing) {
      player.stop();
      return;
    }
    setActive({ id, score });
    player.playScore(score);
  };
  const isPlaying = (id: string) => player.playing && active?.id === id;
  const at = LESSONS.indexOf(lesson);
  const unit = UNITS.find((u) => u.lessons.includes(lesson));
  const prev = LESSONS[at - 1];
  const next = LESSONS[at + 1];

  return (
    <article className="lesson" aria-labelledby="lesson-title">
      <nav className="crumbs" aria-label="Learn">
        <button type="button" className="link" onClick={() => onOpen(null)}>
          All lessons
        </button>
      </nav>
      <header className="learn-head lesson-head">
        {unit && (
          <p className="eyebrow">
            Unit {roman(unit.id)} · {unit.title}
          </p>
        )}
        <h1 id="lesson-title">
          <span className="lesson-num">{lesson.id}</span> {lesson.title}
        </h1>
        {lesson.status === "draft" && (
          <p className="draft-note" data-testid="draft-note">
            Draft lesson: not yet reviewed.
          </p>
        )}
        <SoundPicker />
      </header>

      {lesson.sections.map((s, i) => (
        <section key={i} className="lesson-section">
          {s.heading && <h2>{s.heading}</h2>}
          {s.body.map((b, k) =>
            typeof b === "string" ? (
              <Prose key={k} text={b} />
            ) : (
              <ExampleCard
                key={b.example.id}
                example={b.example}
                playing={isPlaying(b.example.id)}
                playhead={active?.id === b.example.id ? player.playhead : null}
                onPlay={(score) => play(b.example.id, score)}
              />
            ),
          )}
        </section>
      ))}

      <section className="lesson-section summary">
        <h2>In short</h2>
        <ol className="principles">
          {lesson.summary.map((s, i) => (
            <li key={s}>
              <span className="principle-n" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
      </section>

      {lesson.drills.map((d, i) =>
        d.kind === "frame" ? (
          <ChoiceDrillCard
            key={i}
            id={`${lesson.id}-${i}`}
            spec={d}
            make={makeFrameQuestions}
            prompt="Which note carries the frame of the second bar?"
            player={player}
            play={play}
            isPlaying={isPlaying}
          />
        ) : d.kind === "mode" ? (
          <ChoiceDrillCard
            key={i}
            id={`${lesson.id}-${i}`}
            spec={d}
            make={makeModeQuestions}
            prompt="Which mode is it?"
            player={player}
            play={play}
            isPlaying={isPlaying}
          />
        ) : d.kind === "quiz" ? (
          <ChoiceDrillCard
            key={i}
            id={`${lesson.id}-${i}`}
            spec={d}
            make={makeQuizQuestions}
            prompt=""
            player={player}
            play={play}
            isPlaying={isPlaying}
          />
        ) : d.kind === "spot" ? (
          <SpotDrillCard
            key={i}
            id={`${lesson.id}-${i}`}
            spec={d}
            player={player}
            play={play}
            isPlaying={isPlaying}
          />
        ) : (
          <DrillCard
            key={i}
            id={`${lesson.id}-${i}`}
            spec={d}
            player={player}
            play={play}
            isPlaying={isPlaying}
          />
        ),
      )}

      <section className="lesson-section sources">
        <h2>Sources</h2>
        <ul>
          {lesson.sources.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </section>

      <nav className="lesson-nav" aria-label="Lessons">
        {prev ? (
          <button type="button" onClick={() => onOpen(prev.id)}>
            ← {prev.id} {prev.title}
          </button>
        ) : (
          <span />
        )}
        {next ? (
          <button type="button" onClick={() => onOpen(next.id)}>
            {next.id} {next.title} →
          </button>
        ) : (
          <button type="button" onClick={onPractice}>
            Go to the exercises →
          </button>
        )}
      </nav>
    </article>
  );
}

const EMPTY = exampleScore("empty", [{ notes: "C4" }]);

function MiniScore({
  score,
  showIntervals = false,
  showMotion = false,
  playhead,
  harmony,
}: {
  score: Score;
  showIntervals?: boolean | undefined;
  showMotion?: boolean | undefined;
  playhead: number | null;
  /** A Course B example: the numerals Punctus reads, shown read-only under the staves. */
  harmony?: readonly (string | null)[] | undefined;
}) {
  // a bar of two half notes needs more room than a whole note, four quarters more still
  const shortest = Math.max(
    1,
    ...score.voices.flatMap((v) => v.events.map((e) => Math.round(e.duration.d / e.duration.n))),
  );
  // a Course B example: room per beat, more when the counterpoint has several notes a beat
  // a florid line's figures (twelve pulses a beat) take the room of four sixteenths
  const ratio = score.context?.figures ? 4 : (score.context?.ratio?.[0] ?? 1);
  const barWidth = harmony
    ? 40 + (ratio > 1 ? 30 * ratio + 10 : 70) * score.metre.beats
    : shortest >= 8
      ? 250
      : shortest >= 4
        ? 210
        : shortest >= 2
          ? 130
          : 90;
  const tonal = harmony !== undefined;
  const layout = useMemo(
    () => layoutScore(score, { barWidth, harmony: tonal }),
    [score, barWidth, tonal],
  );
  const row = useMemo(
    () =>
      harmony
        ? {
            labels: harmony,
            pins: (() => {
              const cantus = score.voices.find((v) => v.role === "cantus");
              return cantus && !isDivided(score) && !isKennan3(score) && !isRhythm(score)
                ? pinsOf(cantus)
                : harmony.map(() => null);
            })(),
            options: () => [],
            onPin: noop,
            ...(isMelody(score)
              ? {
                  fixed: true,
                  beats: harmony
                    .map((_, i) => eventsInBeatMelody(score, i)[0])
                    .filter((e) => e !== undefined),
                }
              : isDivided(score) || isKennan3(score) || isRhythm(score)
                ? {
                    fixed: true,
                    beats: harmony
                      .map((_, i) => {
                        const cantus = score.voices.find((v) => v.role === "cantus");
                        if (!cantus) return undefined;
                        return isKennan3(score)
                          ? eventsInBeat3(score, cantus, i)[0]
                          : isRhythm(score)
                            ? eventsInBeatRhythm(score, cantus, i)[0]
                            : eventsInBeat(score, cantus, i)[0];
                      })
                      .filter((e) => e !== undefined),
                  }
                : {}),
          }
        : undefined,
    [harmony, score],
  );
  // eighths stay readable: a long florid example keeps a minimum size and scrolls sideways
  const style: CSSProperties & Record<"--mini-min", string> = {
    maxWidth: `${Math.round(layout.width * 1.35)}px`,
    "--mini-min": shortest >= 8 ? `${Math.round(layout.width * 0.6)}px` : "0px",
  };
  return (
    <div className="mini-score" style={style}>
      <ScoreView
        score={score}
        layout={layout}
        selection={null}
        preview={null}
        onSelect={noop}
        onPreview={noop}
        onCommit={noop}
        showIntervals={showIntervals}
        showMotion={showMotion}
        playhead={playhead}
        readOnly
        {...(row ? { harmony: row } : {})}
      />
    </div>
  );
}

function ExampleCard({
  example,
  playing,
  playhead,
  onPlay,
}: {
  example: Example;
  playing: boolean;
  playhead: number | null;
  onPlay: (score: Score) => void;
}) {
  const score = useMemo(() => scoreOfExample(example), [example]);
  const harmony = useMemo(
    () => (example.tonal || example.three?.key ? judgeTonal(example).harmony : undefined),
    [example],
  );
  return (
    <figure className="example" data-testid={example.id}>
      <MiniScore
        score={score}
        harmony={harmony}
        showIntervals={example.showIntervals}
        showMotion={example.showMotion}
        playhead={playhead}
      />
      <figcaption>
        <button type="button" className="play" aria-pressed={playing} onClick={() => onPlay(score)}>
          {playing ? "Stop" : "Play"}
        </button>{" "}
        {example.verdict && (
          <span className={`verdict ${example.verdict}`}>
            {example.verdict === "good" ? "✓ Good" : "✗ Weak"}
          </span>
        )}{" "}
        {example.caption}
      </figcaption>
    </figure>
  );
}

function questionScore(q: Question, id: string): Score {
  if (q.pair) {
    const [u, l] = [q.pair.upper, q.pair.lower];
    return exampleScore(id, [
      { notes: `${pitchName(u[0])} ${pitchName(u[1])}` },
      { notes: `${pitchName(l[0])} ${pitchName(l[1])}` },
    ]);
  }
  if (q.melodic) {
    const [a, b] = q.descending ? [q.upper, q.lower] : [q.lower, q.upper];
    return exampleScore(id, [{ notes: `${pitchName(a)} ${pitchName(b)}` }]);
  }
  return exampleScore(id, [{ notes: pitchName(q.upper) }, { notes: pitchName(q.lower) }]);
}

function DrillCard({
  id,
  spec,
  player,
  play,
  isPlaying,
}: {
  id: string;
  spec: DrillSpec;
  player: Playback;
  play: (id: string, score: Score) => void;
  isPlaying: (id: string) => boolean;
}) {
  const [seed, setSeed] = useState(() => (Date.now() ^ (id.length * 7919)) >>> 0);
  const questions = useMemo(() => makeQuestions(spec, seed), [spec, seed]);
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [right, setRight] = useState(0);
  const done = index >= questions.length;
  const q = questions[index];
  const qid = `${id}-q${index}`;
  const score = useMemo(() => (q ? questionScore(q, qid) : null), [q, qid]);
  const reveal = spec.sense === "score" || chosen !== null;

  const answer = (o: string) => {
    if (chosen !== null || !q) return;
    setChosen(o);
    if (o === q.answer) setRight((r) => r + 1);
  };
  const nextQuestion = () => {
    setChosen(null);
    setIndex((i) => i + 1);
  };
  const restart = () => {
    setSeed((s) => (s * 1103515245 + 12345) >>> 0);
    setIndex(0);
    setChosen(null);
    setRight(0);
  };

  return (
    <section
      className="lesson-section drill"
      data-testid={`drill-${id}`}
      aria-labelledby={`${id}-title`}
    >
      <h2 id={`${id}-title`}>
        Drill: {spec.title}
        {spec.sense === "ear" && <span className="badge">by ear</span>}
      </h2>
      {done ? (
        <div className="drill-done" role="status">
          <p>
            You answered {right} of {questions.length} correctly.
          </p>
          <button type="button" onClick={restart}>
            Try another set
          </button>
        </div>
      ) : (
        q &&
        score && (
          <>
            <p className="drill-progress">
              Question {index + 1} of {questions.length}
              {q.pair
                ? " (two voices, two bars)"
                : q.melodic
                  ? " (one note after the other)"
                  : " (both notes together)"}
            </p>
            {reveal ? (
              <MiniScore score={score} playhead={isPlaying(qid) ? player.playhead : null} />
            ) : (
              <p className="ear-hint">Listen, then choose. The notes appear after you answer.</p>
            )}
            <p>
              <button
                type="button"
                className="play"
                aria-pressed={isPlaying(qid)}
                onClick={() => play(qid, score)}
              >
                {isPlaying(qid) ? "Stop" : "Play"}
              </button>
            </p>
            <div className="options" role="group" aria-label="Answers">
              {q.options.map((o) => (
                <button
                  key={o}
                  type="button"
                  className={
                    chosen === null ? "" : o === q.answer ? "correct" : o === chosen ? "wrong" : ""
                  }
                  aria-pressed={chosen === o}
                  disabled={chosen !== null}
                  onClick={() => answer(o)}
                >
                  {o}
                </button>
              ))}
            </div>
            {chosen !== null && (
              <div className="drill-feedback" role="status">
                <p>
                  {chosen === q.answer ? "Correct. " : `Not quite: it is ${article(q.answer)}. `}
                  {q.explanation}
                </p>
                <button type="button" onClick={nextQuestion}>
                  {index + 1 < questions.length ? "Next question" : "See your result"}
                </button>
              </div>
            )}
          </>
        )
      )}
    </section>
  );
}

const article = (s: string): string => {
  const lower = s.toLowerCase();
  if (lower.endsWith(" motion")) return lower;
  return `${/^[aeiou]/.test(lower) ? "an" : "a"} ${lower}`;
};

function SpotDrillCard({
  id,
  spec,
  player,
  play,
  isPlaying,
}: {
  id: string;
  spec: DrillSpec;
  player: Playback;
  play: (id: string, score: Score) => void;
  isPlaying: (id: string) => boolean;
}) {
  const [seed, setSeed] = useState(() => (Date.now() ^ (id.length * 7919)) >>> 0);
  const questions = useMemo(() => makeSpotQuestions(spec, seed), [spec, seed]);
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [right, setRight] = useState(0);
  const q = questions[index];
  const qid = `${id}-q${index}`;
  const score = useMemo(() => (q ? exampleScore(qid, [{ notes: q.line.notes }]) : null), [q, qid]);

  const answer = (o: string) => {
    if (chosen !== null || !q) return;
    setChosen(o);
    if (o === q.answer) setRight((r) => r + 1);
  };
  const restart = () => {
    setSeed((s) => (s * 1103515245 + 12345) >>> 0);
    setIndex(0);
    setChosen(null);
    setRight(0);
  };

  return (
    <section
      className="lesson-section drill"
      data-testid={`drill-${id}`}
      aria-labelledby={`${id}-title`}
    >
      <h2 id={`${id}-title`}>Drill: {spec.title}</h2>
      {!q || !score ? (
        <div className="drill-done" role="status">
          <p>
            You found {right} of {questions.length}.
          </p>
          <button type="button" onClick={restart}>
            Try again
          </button>
        </div>
      ) : (
        <>
          <p className="drill-progress">
            Line {index + 1} of {questions.length}. Where is the weak spot?
          </p>
          <MiniScore score={score} playhead={isPlaying(qid) ? player.playhead : null} />
          <p>
            <button
              type="button"
              className="play"
              aria-pressed={isPlaying(qid)}
              onClick={() => play(qid, score)}
            >
              {isPlaying(qid) ? "Stop" : "Play"}
            </button>
          </p>
          <div className="options" role="group" aria-label="Answers">
            {q.options.map((o) => (
              <button
                key={o}
                type="button"
                className={
                  chosen === null ? "" : o === q.answer ? "correct" : o === chosen ? "wrong" : ""
                }
                aria-pressed={chosen === o}
                disabled={chosen !== null}
                onClick={() => answer(o)}
              >
                {o}
              </button>
            ))}
          </div>
          {chosen !== null && (
            <div className="drill-feedback" role="status">
              <p>
                {chosen === q.answer ? "Correct. " : `Not quite: look at ${q.answer}. `}
                {q.explanation}
              </p>
              <button
                type="button"
                onClick={() => {
                  setChosen(null);
                  setIndex((i) => i + 1);
                }}
              >
                {index + 1 < questions.length ? "Next line" : "See your result"}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

/**
 * The fields a multiple-choice drill question needs ("Find the frame", "Name the mode", the
 * self-tests). A question with no score is text only; one with a prompt asks that instead of
 * the drill's.
 */
interface ChoiceQuestion {
  score?: Score;
  prompt?: string;
  source: string;
  options: string[];
  accepted: string[];
  explanation: string;
  why: Record<string, string>;
}

function ChoiceDrillCard({
  id,
  spec,
  make,
  prompt,
  player,
  play,
  isPlaying,
}: {
  id: string;
  spec: DrillSpec;
  make: (spec: DrillSpec, seed: number) => ChoiceQuestion[];
  prompt: string;
  player: Playback;
  play: (id: string, score: Score) => void;
  isPlaying: (id: string) => boolean;
}) {
  const [seed, setSeed] = useState(() => (Date.now() ^ (id.length * 7919)) >>> 0);
  const questions = useMemo(() => make(spec, seed), [make, spec, seed]);
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [right, setRight] = useState(0);
  const q = questions[index];
  const qid = `${id}-q${index}`;
  const correct = q !== undefined && chosen !== null && q.accepted.includes(chosen);

  const answer = (o: string) => {
    if (chosen !== null || !q) return;
    setChosen(o);
    if (q.accepted.includes(o)) setRight((r) => r + 1);
  };
  const restart = () => {
    setSeed((s) => (s * 1103515245 + 12345) >>> 0);
    setIndex(0);
    setChosen(null);
    setRight(0);
  };

  return (
    <section
      className="lesson-section drill"
      data-testid={`drill-${id}`}
      aria-labelledby={`${id}-title`}
    >
      <h2 id={`${id}-title`}>Drill: {spec.title}</h2>
      {!q ? (
        <div className="drill-done" role="status">
          <p>
            You got {right} of {questions.length} right.
          </p>
          <button type="button" onClick={restart}>
            Try another set
          </button>
        </div>
      ) : (
        <>
          <p className="drill-progress">
            Question {index + 1} of {questions.length}: {q.source}. {q.prompt ?? prompt}
          </p>
          {q.score && (
            <>
              <MiniScore score={q.score} playhead={isPlaying(qid) ? player.playhead : null} />
              <p>
                <button
                  type="button"
                  className="play"
                  aria-pressed={isPlaying(qid)}
                  onClick={() => q.score && play(qid, q.score)}
                >
                  {isPlaying(qid) ? "Stop" : "Play"}
                </button>
              </p>
            </>
          )}
          <div className="options" role="group" aria-label="Answers">
            {q.options.map((o) => (
              <button
                key={o}
                type="button"
                className={
                  chosen === null
                    ? ""
                    : q.accepted.includes(o)
                      ? "correct"
                      : o === chosen
                        ? "wrong"
                        : ""
                }
                aria-pressed={chosen === o}
                disabled={chosen !== null}
                onClick={() => answer(o)}
              >
                {o}
              </button>
            ))}
          </div>
          {chosen !== null && (
            <div className="drill-feedback" role="status">
              <p>
                {correct ? "Correct. " : `Not quite: ${q.why[chosen] ?? ""} `}
                {q.explanation}
              </p>
              <button
                type="button"
                onClick={() => {
                  setChosen(null);
                  setIndex((i) => i + 1);
                }}
              >
                {index + 1 < questions.length ? "Next question" : "See your result"}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
