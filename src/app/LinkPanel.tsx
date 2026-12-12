/**
 * The music an exercise that links the species works from (docs/linking-species.md §5): the
 * first-species frame to elaborate, or Fux's florid passage to reduce. Shown read-only above the
 * exercise, bar for bar with it; "Play" puts it in the main score so the playback bar plays it.
 */
import type { Layout } from "../engraving/layout";
import type { Score } from "../model/types";
import { ScoreView } from "./ScoreView";

const noop = () => undefined;

export function LinkReference({
  kind,
  score,
  layout,
  label,
  playing,
  onPlay,
  previous,
}: {
  kind: "frame" | "passage";
  score: Score;
  layout: Layout;
  /** Where it comes from: "Fux's Fig.5 (Mann 1965, p.29)". */
  label: string;
  playing: boolean;
  onPlay: (on: boolean) => void;
  /** Step by step: the student's own finished previous step on the same frame. */
  previous?: { score: Score; layout: Layout; label: string } | null;
}) {
  return (
    <section className="link-reference" aria-label={kind === "frame" ? "The frame" : "The passage"}>
      <p className="legend">
        {kind === "frame" ? (
          <>
            <strong>The frame</strong>: {label}. Keep its notes as the structural notes of your
            line.
          </>
        ) : (
          <>
            <strong>The passage</strong>: {label}. Write its frame in the exercise below.
          </>
        )}{" "}
        <button
          type="button"
          aria-pressed={playing}
          data-testid="view-reference"
          onClick={() => onPlay(!playing)}
        >
          {playing ? "Back to your version" : "Show it in the score to play it"}
        </button>
      </p>
      <div className="score-scroller reference" data-testid="reference-score">
        <ScoreView
          score={score}
          layout={layout}
          selection={null}
          preview={null}
          onSelect={noop}
          onPreview={noop}
          onCommit={noop}
          readOnly
        />
      </div>
      {previous && (
        <>
          <p className="legend">
            <strong>Your previous step</strong>: {previous.label}.
          </p>
          <div className="score-scroller reference" data-testid="previous-step">
            <ScoreView
              score={previous.score}
              layout={previous.layout}
              selection={null}
              preview={null}
              onSelect={noop}
              onPreview={noop}
              onCommit={noop}
              readOnly
            />
          </div>
        </>
      )}
    </section>
  );
}

const ORDINAL = ["", "First", "Second", "Third", "Fourth", "Fifth"];

export type StepState = "given" | "done" | "current" | "todo";

/**
 * Step by step through the species (docs/linking-species.md §5): the same frame elaborated into
 * second, third, fourth and fifth species in turn. Every step can be opened at any time; "Next
 * step" appears once the current one is finished without errors.
 */
export function ChainBar({
  steps,
  current,
  finished,
  busy,
  message,
  onOpen,
}: {
  steps: readonly { species: number; state: StepState }[];
  current: number;
  /** The current step is complete and has no errors. */
  finished: boolean;
  busy: boolean;
  message: string | null;
  onOpen: (species: number) => void;
}) {
  const next = steps.find((s) => s.species === current + 1);
  return (
    <nav className="chain" aria-label="Step by step through the species" data-testid="chain">
      <p className="legend">
        <strong>Step by step</strong>: one frame through every species. Each step keeps the same
        frame.
      </p>
      <ol className="chain-steps">
        {steps.map((s) => (
          <li key={s.species} className={s.state}>
            <button
              type="button"
              disabled={busy || s.state === "given" || s.species === current}
              aria-current={s.species === current ? "step" : undefined}
              data-testid={`chain-step-${s.species}`}
              onClick={() => onOpen(s.species)}
            >
              {s.species}. {ORDINAL[s.species]} species
              {s.state === "given" ? " (the frame)" : s.state === "done" ? " ✓" : ""}
            </button>
          </li>
        ))}
      </ol>
      {finished && next ? (
        <p>
          <button
            type="button"
            disabled={busy}
            data-testid="chain-next"
            onClick={() => onOpen(next.species)}
          >
            Next step: {ORDINAL[next.species]?.toLowerCase()} species →
          </button>
        </p>
      ) : finished ? (
        <p className="hint" role="status">
          You have taken this frame through every species.
        </p>
      ) : (
        <p className="hint">
          Finish this step without errors to go on to the next, or open any step above.
        </p>
      )}
      {busy && (
        <p className="hint" role="status">
          Checking that the frame can be elaborated…
        </p>
      )}
      {message && (
        <p className="hint" role="status">
          {message}
        </p>
      )}
    </nav>
  );
}

/**
 * Reduce: the frame Punctus reads from the passage (link.ts), shown at any time, like the other
 * solutions. Elaborate exercises keep the usual "Other solutions", which keep the frame.
 */
export function ReductionAnswer({
  bars,
  viewing,
  onView,
  tonal = false,
}: {
  /** Per bar (in a tonal reduce, per beat): the note and why it is the frame. */
  bars: readonly { note: string; why: string }[];
  viewing: boolean;
  onView: (on: boolean) => void;
  /** A tonal reduce (rulebook-tonal-drills.md §2): the basis per beat, with its chord. */
  tonal?: boolean;
}) {
  return (
    <section className="solutions" aria-labelledby="reduction-title" data-testid="reduction">
      <h2 id="reduction-title">{tonal ? "The basis Punctus reads" : "The frame Punctus reads"}</h2>
      <p className="hint">
        {tonal ? (
          <>
            Each beat&rsquo;s basis note is a chord tone of the beat&rsquo;s chord, consonant with
            the cantus. Where a beat sounds more than one, any is accepted; this is the one Punctus
            shows, with the chord it reads.
          </>
        ) : (
          <>
            Each bar&rsquo;s frame note is a consonance with the cantus on the beat the species
            builds on. Where a bar has two such notes, either is accepted; this is the one Punctus
            shows.
          </>
        )}
      </p>
      <p>
        <button
          type="button"
          aria-pressed={viewing}
          data-testid="view-reduction"
          onClick={() => onView(!viewing)}
        >
          {viewing ? "Back to your version" : tonal ? "Show the basis" : "Show the frame"}
        </button>
      </p>
      {viewing && (
        <ol className="reduction-list">
          {bars.map((b, i) => (
            <li key={i}>
              {tonal ? "Beat" : "Bar"} {i + 1}: {b.note}, {b.why}.
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
