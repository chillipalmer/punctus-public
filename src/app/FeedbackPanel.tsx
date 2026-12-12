import { scrollBehavior } from "./motion";
import { useEffect, useRef, type ReactNode } from "react";
import type { Analysis } from "../counterpoint/analysis";
import type { Finding } from "../counterpoint/types";
import { CLAIM_LABEL, explain } from "../feedback/explanations";
import { countsText, MARK, type Mode, type PendingGroup, type Summary } from "../feedback/feedback";
import type { Score } from "../model/types";

interface Props {
  mode: Mode;
  score: Score;
  /** The analysis to show, or null when traditional mode has nothing submitted for this score. */
  analysis: Analysis | null;
  summary: Summary | null;
  listed: readonly Finding[];
  notes: readonly Finding[];
  pending: readonly PendingGroup[];
  numbers: ReadonlyMap<string, number>;
  focused: string | null;
  onFocus: (f: Finding) => void;
  /** Traditional mode: true when the score changed after the last submission. */
  stale: boolean;
  /** 1-based bar from which no ending works, though nothing breaks a rule yet; or null. */
  /** Where completion became impossible, as "bar 4" or "bar 4, second half". */
  deadEnd: string | null;
  /** Shown instead of the usual message when there is no analysis to show. */
  emptyText?: string | undefined;
  /** The repair controls for an open finding. */
  fixFor: (f: Finding) => ReactNode;
  /** "Change this rule": shown with the explanation when the rule selector has a setting for it. */
  ruleFor?: (f: Finding) => ReactNode;
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** The feedback list (Brief §15), linked both ways with the markers on the score. */
export function FeedbackPanel({
  mode,
  score,
  analysis,
  summary,
  listed,
  notes,
  pending,
  numbers,
  focused,
  onFocus,
  stale,
  deadEnd,
  fixFor,
  ruleFor,
  emptyText,
}: Props) {
  const list = useRef<HTMLOListElement>(null);
  // the tonal stage counts beats: one cantus note on each
  // a single melodic line counts its struck notes
  const unit = score.context?.melody ? "note" : score.frame.kind === "key" ? "beat" : "bar";

  // a marker picked on the score brings its entry into view
  useEffect(() => {
    if (!focused) return;
    const el = list.current?.querySelector<HTMLElement>(`[data-finding="${CSS.escape(focused)}"]`);
    el?.scrollIntoView({ block: "nearest", behavior: scrollBehavior() });
  }, [focused]);

  if (!analysis || !summary) {
    return (
      <section className="feedback" aria-labelledby="feedback-title" data-testid="feedback">
        <h2 id="feedback-title">Feedback</h2>
        <p className="feedback-empty">
          {emptyText ??
            (stale
              ? "You have changed the score since you submitted it. Submit again to check it."
              : "In traditional mode, feedback appears when you submit your counterpoint.")}
        </p>
      </section>
    );
  }

  const headline = summary.correct
    ? summary.counts.warning + summary.counts.suggestion > 0
      ? "Correct: no errors. See the remarks below."
      : "Correct: no errors, warnings or suggestions."
    : summary.complete
      ? countsText(summary.counts)
      : [2, 3, 4, 5].includes(Number(score.context?.species)) || score.context?.melody
        ? `${countsText(summary.counts)} so far. ${summary.emptyBars} ${summary.emptyBars === 1 ? "note" : "notes"} still to write.`
        : `${countsText(summary.counts)} so far. ${summary.emptyBars} ${summary.emptyBars === 1 ? `${unit} is` : `${unit}s are`} still empty.`;

  return (
    <section className="feedback" aria-labelledby="feedback-title" data-testid="feedback">
      <h2 id="feedback-title">
        Feedback <span className="mode-tag">{mode === "guided" ? "live" : "submitted"}</span>
      </h2>
      <p
        className={`feedback-headline${summary.correct ? " correct" : ""}`}
        data-testid="feedback-headline"
        aria-live="polite"
      >
        {headline}
      </p>

      {listed.length > 0 && (
        <ol className="findings" ref={list}>
          {listed.map((f) => {
            const { title, text, ex } = explain(score, f);
            const open = f.id === focused;
            return (
              <li
                key={f.id}
                className={`finding sev-${f.severity}${open ? " focused" : ""}`}
                data-finding={f.id}
                data-rule={f.ruleId}
                data-severity={f.severity}
              >
                <button
                  type="button"
                  className="finding-head"
                  aria-expanded={open}
                  onClick={() => onFocus(f)}
                >
                  <span className="finding-mark" aria-hidden="true">
                    {MARK[f.severity].glyph}
                    <span className="finding-n">{numbers.get(f.id)}</span>
                  </span>
                  <span className="finding-sev">{MARK[f.severity].word}</span>
                  <span className="finding-title">{title}</span>
                  <span className="finding-bars">
                    {f.bars[0] === f.bars[1]
                      ? `${unit} ${f.bars[0]}`
                      : `${unit}s ${f.bars[0]}–${f.bars[1]}`}
                  </span>
                </button>
                <p className="finding-text">{text}</p>
                {open && (
                  <div className="finding-more">
                    <p>{ex.why}</p>
                    <ul className="sources" aria-label="Sources">
                      {ex.sources.map((s) => (
                        <li key={s.cite}>
                          {s.cite} <span className="claim">({CLAIM_LABEL[s.claim]})</span>
                        </li>
                      ))}
                    </ul>
                    <p className="rule-id">
                      Rule {f.ruleId}
                      {f.origin === "lesson" ? " (set by this exercise)" : ""}
                    </p>
                    {fixFor(f)}
                    {ruleFor?.(f)}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}

      {mode === "guided" && deadEnd !== null && (
        <p className="finding sev-warning dead-end" data-testid="dead-end" role="status">
          <span className="finding-sev">Warning</span> The notes up to {deadEnd} break no rule, but
          no counterpoint can be finished from them: every way of filling the remaining bars breaks
          a rule. Change the note in {deadEnd} or an earlier note.
        </p>
      )}

      {mode === "guided" && pending.length > 0 && (
        <div className="pending" data-testid="pending">
          <h3>Checked later</h3>
          <ul>
            {pending.map((g) => (
              <li key={g.needs} title={g.titles.join(", ")}>
                <span className="pending-what">{cap(g.what)}</span> {g.when}.
              </li>
            ))}
          </ul>
        </div>
      )}

      {notes.length > 0 && (
        <details className="notes">
          <summary>
            {notes.length} {notes.length === 1 ? "note" : "notes"} (not mistakes)
          </summary>
          <ul>
            {notes.map((f) => {
              const { title, text } = explain(score, f);
              return (
                <li key={f.id} data-finding={f.id} data-rule={f.ruleId}>
                  <strong>{title}.</strong> {text}
                </li>
              );
            })}
          </ul>
        </details>
      )}
    </section>
  );
}
