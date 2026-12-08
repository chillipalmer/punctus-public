/**
 * "Musical shape" (docs/quality-analysis.md §4): how a finished, correct line sounds, in five
 * aspects. Kept apart from the feedback above it: no colours of error, no counts of problems, and
 * nothing here changes whether the exercise is correct.
 */
import { useMemo } from "react";
import type { Score } from "../model/types";
import { ASPECTS, assessQuality, type Observation } from "../counterpoint/quality";
import { EXPLANATIONS } from "../feedback/explanations";
import { ASPECT_INFO, CLEAR_LEAD, LEVEL_WORD, MEASURE_RULE } from "../feedback/quality";

const RANK = { clear: 0, mixed: 1, look: 2 } as const;

/** The sentence an aspect leads with: its weakest observation, or its first when all read well. */
function lead(obs: Observation[]): Observation | undefined {
  return [...obs].sort((a, b) => RANK[b.level] - RANK[a.level])[0];
}

export function QualityPanel({
  score,
  whose,
  waiting,
  shown = null,
  onShow,
}: {
  /** The finished, error-free score to read; null shows `waiting` instead. */
  score: Score | null;
  /** "your counterpoint", "Fux's Fig.5", "solution 2". */
  whose: string;
  waiting?: string;
  /** The observation whose bars are shaded on the score, and how to change it. */
  shown?: string | null;
  onShow?: (o: Observation | null) => void;
}) {
  const report = useMemo(() => (score ? assessQuality(score) : null), [score]);
  return (
    <section className="quality" aria-labelledby="quality-title" data-testid="quality">
      <h2 id="quality-title">Musical shape</h2>
      {!report ? (
        <p className="feedback-empty" data-testid="quality-waiting">
          {waiting ?? "The musical shape is described once the counterpoint is finished."}
        </p>
      ) : (
        <>
          <p className="hint">
            How {whose} sounds as music, beyond the rules. These are observations, not mistakes: the
            books weigh them against each other case by case.
          </p>
          <ul className="quality-aspects">
            {ASPECTS.filter((a) => report.aspects[a] !== "none").map((a) => {
              const obs = report.observations.filter((o) => o.aspect === a);
              const level = report.aspects[a];
              const info = ASPECT_INFO[a];
              return (
                <li key={a} data-aspect={a} data-level={level}>
                  <p className="quality-head">
                    <strong>{info.title}</strong>{" "}
                    <span className="quality-level">{LEVEL_WORD[level]}</span>
                  </p>
                  <p>{(level === "clear" && CLEAR_LEAD[a]) || lead(obs)?.text}</p>
                  <details>
                    <summary>Show the working</summary>
                    <ul>
                      {obs.map((o) => (
                        <li key={o.id} data-measure={o.id} data-level={o.level}>
                          {o.text}{" "}
                          {onShow && o.bars.length > 0 && (
                            <button
                              type="button"
                              className="link-button"
                              aria-pressed={shown === o.id}
                              data-testid="show-bars"
                              onClick={() => onShow(shown === o.id ? null : o)}
                            >
                              {shown === o.id ? "Hide on the score" : "Show on the score"}
                            </button>
                          )}{" "}
                          <span className="hint">
                            ({LEVEL_WORD[o.level].toLowerCase()}. {MEASURE_RULE[o.id]})
                          </span>
                        </li>
                      ))}
                    </ul>
                    <p>
                      <em>Why it matters.</em> {info.why}
                    </p>
                    <p className="hint citation">{info.sources}</p>
                  </details>
                </li>
              );
            })}
          </ul>
          {report.rulesNoted.length > 0 && (
            <p className="hint" data-testid="quality-rules-noted">
              The rules also remark on:{" "}
              {report.rulesNoted.map((r) => EXPLANATIONS[r]?.title ?? r).join("; ")}.
            </p>
          )}
        </>
      )}
    </section>
  );
}
