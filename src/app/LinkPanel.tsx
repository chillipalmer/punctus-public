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
}: {
  kind: "frame" | "passage";
  score: Score;
  layout: Layout;
  /** Where it comes from: "Fux's Fig.5 (Mann 1965, p.29)". */
  label: string;
  playing: boolean;
  onPlay: (on: boolean) => void;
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
    </section>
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
}: {
  /** Per bar: the note and why it is the frame. */
  bars: readonly { note: string; why: string }[];
  viewing: boolean;
  onView: (on: boolean) => void;
}) {
  return (
    <section className="solutions" aria-labelledby="reduction-title" data-testid="reduction">
      <h2 id="reduction-title">The frame Punctus reads</h2>
      <p className="hint">
        Each bar&rsquo;s frame note is a consonance with the cantus on the beat the species builds
        on. Where a bar has two such notes, either is accepted; this is the one Punctus shows.
      </p>
      <p>
        <button
          type="button"
          aria-pressed={viewing}
          data-testid="view-reduction"
          onClick={() => onView(!viewing)}
        >
          {viewing ? "Back to your version" : "Show the frame"}
        </button>
      </p>
      {viewing && (
        <ol className="reduction-list">
          {bars.map((b, i) => (
            <li key={i}>
              Bar {i + 1}: {b.note}, {b.why}.
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
