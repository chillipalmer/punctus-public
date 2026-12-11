import type { Finding } from "../counterpoint/types";
import type { RankedSolution } from "../counterpoint/solutions";
import { changeText, hintLevels, HINT_LEVELS } from "../feedback/hints";
import { shownPitch } from "../feedback/explanations";
import type { Score } from "../model/types";
import type { CorrectionResult } from "../solver/protocol";
import type { Pending } from "./useHelp";
import { authorOf, modelCitation, type HistoricalModel } from "../library/models";

/** A list of validated repairs with Apply buttons (Brief §16). */
export function Fixes({
  fixes,
  onApply,
  score,
}: {
  fixes: Pending<CorrectionResult[]> | "idle";
  /** The exercise, so a repair names its notes as the exercise counts them (bars or beats). */
  score?: Score;
  onApply: (c: CorrectionResult) => void;
}) {
  if (fixes === "idle") return null;
  if (fixes === undefined)
    return (
      <p className="hint" data-testid="fixes-working">
        Looking for a repair…
      </p>
    );
  if (fixes === null)
    return <p className="hint">The repair search failed. Please try again after your next edit.</p>;
  if (fixes.length === 0)
    return (
      <p className="hint" data-testid="no-fix">
        No change of up to three notes fixes this without breaking another rule. Try rewriting this
        passage.
      </p>
    );
  return (
    <ul className="fixes" data-testid="fixes">
      {fixes.map((c) => {
        const text = changeText(c.changes, score);
        return (
          <li key={text} data-changes={c.changes.length}>
            <span>{text}</span>{" "}
            {c.changes.length > 1 && <span className="hint">({c.changes.length} notes)</span>}{" "}
            <button type="button" data-testid="apply-fix" onClick={() => onApply(c)}>
              Apply
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** The five-level hint ladder for one finding (Brief §15). */
export function HintCard({
  score,
  finding,
  gone,
  level,
  fixes,
  onMore,
  onApply,
  onClose,
  maxLevel = HINT_LEVELS,
}: {
  score: Score;
  finding: Finding | null;
  /** The finding the hint was about has gone since. */
  gone: boolean;
  level: number;
  fixes: Pending<CorrectionResult[]> | "idle";
  onMore: () => void;
  onApply: (c: CorrectionResult) => void;
  onClose: () => void;
  /** 4 where no repair can be computed (composing a cantus). */
  maxLevel?: number;
}) {
  if (!finding)
    return (
      <div className="hint-card" data-testid="hint" role="status">
        <p>{gone ? "That problem is gone." : "Nothing to fix so far."}</p>
        <button type="button" onClick={onClose}>
          Close
        </button>
      </div>
    );
  const first = fixes !== "idle" && fixes ? (fixes[0] ?? null) : fixes === null ? null : undefined;
  const levels = hintLevels(score, finding, Math.min(level, maxLevel), {
    changes: first === undefined ? undefined : first ? first.changes : null,
  });
  return (
    <div className="hint-card" data-testid="hint" role="status">
      <h3>Hint</h3>
      <ol className="hint-levels">
        {levels.map((t, i) => (
          <li key={i} data-level={i + 1}>
            {t}
          </li>
        ))}
      </ol>
      <div className="hint-actions">
        {level < maxLevel && (
          <button type="button" data-testid="hint-more" onClick={onMore}>
            {level === HINT_LEVELS - 1 ? "Show a repair" : "More help"}
          </button>
        )}
        {level >= HINT_LEVELS && first && (
          <button type="button" data-testid="apply-fix" onClick={() => onApply(first)}>
            Apply this repair
          </button>
        )}
        <button type="button" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}

/** "Show other solutions" (Brief §16, §33). */
export function Solutions({
  complete,
  solutions,
  bars,
  viewing,
  onAsk,
  onView,
}: {
  complete: boolean;
  /** The bar of each line position, so that a 2:1 line reads bar by bar. */
  bars: readonly number[];
  solutions: Pending<RankedSolution[]> | "idle";
  viewing: number | null;
  onAsk: () => void;
  onView: (i: number | null) => void;
}) {
  // bar lines only where a bar holds more than one note (second species and later); a
  // fifth-species answer has its own rhythm, so its own bars
  const grouped = (s: RankedSolution) => {
    const bs = s.bars ?? bars;
    return bs.some((b, k) => k > 0 && b === bs[k - 1]);
  };
  return (
    <section className="solutions" aria-labelledby="solutions-title" data-testid="solutions">
      <h2 id="solutions-title">Other solutions</h2>
      {solutions === "idle" ? (
        <>
          <p className="hint">
            {complete
              ? "Every cantus has many correct counterpoints. See a few others, to compare with yours."
              : "Every cantus has many correct counterpoints. You can see a few at any time, though you learn more by trying your own first."}
          </p>
          <button type="button" onClick={onAsk} data-testid="ask-solutions">
            Show other solutions
          </button>
        </>
      ) : solutions === undefined ? (
        <p className="hint" data-testid="solutions-working">
          Searching…
        </p>
      ) : solutions === null || solutions.length === 0 ? (
        <p className="hint">No other solutions were found within the search limit.</p>
      ) : (
        <>
          <p className="hint">
            Each of these breaks no rule. They are ordered by a draft measure of variety and
            independence, not by a teacher's judgement.
          </p>
          <ol className="solution-list">
            {solutions.map((s, i) => (
              <li key={i}>
                <button
                  type="button"
                  aria-pressed={viewing === i}
                  data-testid="view-solution"
                  onClick={() => onView(viewing === i ? null : i)}
                >
                  Solution {i + 1}
                </button>{" "}
                <span className="solution-notes">
                  {s.note
                    ? s.note
                    : s.line.length === 0
                      ? "Punctus's answer, both voices rewritten"
                      : s.line
                          .map((p, k) => {
                            const bs = s.bars ?? bars;
                            return (grouped(s) && bs[k] !== bs[k - 1] ? "| " : "") + shownPitch(p);
                          })
                          .join(" ")}
                </span>
                {s.remarks > 0 && (
                  <span className="hint">
                    {" "}
                    ({s.remarks} {s.remarks === 1 ? "remark" : "remarks"})
                  </span>
                )}
              </li>
            ))}
          </ol>
          {viewing !== null && (
            <button type="button" onClick={() => onView(null)} data-testid="back-to-mine">
              Back to your version
            </button>
          )}
        </>
      )}
    </section>
  );
}

/**
 * Fux's own counterpoint on the same cantus, in the same species and position (library/models.ts),
 * shown read-only at any time, like the other solutions.
 */
export function ModelSolution({
  model,
  viewing,
  onView,
}: {
  model: HistoricalModel;
  viewing: boolean;
  onView: (on: boolean) => void;
}) {
  return (
    <section className="solutions" aria-labelledby="model-title" data-testid="model-solution">
      <h2 id="model-title">{authorOf(model)}&rsquo;s own solution</h2>
      {model.author === "Bach" ? (
        <p className="hint">
          This phrase is from Bach&rsquo;s four-part {model.figure}; his bass is shown note for note
          on each beat (his passing eighths left out). Compare it with yours. Kennan&rsquo;s rules
          may mark a spot in it, such as the distance between the voices.
        </p>
      ) : model.author === "Cherubini" ? (
        <p className="hint">
          Cherubini works this same exercise as a model lesson in his Treatise, on the same subject
          ({model.figure}). Compare it with yours. It is in C major, so it is judged by the major
          and minor rules (Salzer and Schachter), and he allows himself a licence or two.
        </p>
      ) : (
        <p className="hint">
          Fux works this same exercise in his Gradus ad Parnassum, on the same cantus (
          {model.figure}
          ). Compare it with yours. His music follows his own rules, so a profile stricter than
          &ldquo;Fux, literal&rdquo; may mark a spot or two in it.
        </p>
      )}
      {model.note && <p className="hint">{model.note}</p>}
      <p>
        <button
          type="button"
          aria-pressed={viewing}
          data-testid="view-model"
          onClick={() => onView(!viewing)}
        >
          {viewing ? "Back to your version" : `Show ${authorOf(model)}’s ${model.figure}`}
        </button>
      </p>
      <p className="hint citation">{modelCitation(model)}</p>
    </section>
  );
}
