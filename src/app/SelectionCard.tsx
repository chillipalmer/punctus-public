import { locate } from "../editor/editor";
import { spokenInterval } from "../editor/describe";
import { barCount, barOf, eventAt } from "../engraving/layout";
import { classify, interval } from "../music/intervals";
import type { Pitch } from "../music/pitch";
import type { NoteRef, Score } from "../model/types";

const ACC: Record<number, string> = { [-2]: "𝄫", [-1]: "♭", 0: "", 1: "♯", 2: "𝄪" };
const written = (p: Pitch) => `${p.step}${ACC[p.alter] ?? ""}${p.octave}`;

const CLASS_TEXT = {
  perfect: "Perfect consonance",
  imperfect: "Imperfect consonance",
  dissonant: "Dissonance",
} as const;

/**
 * The inspector's view of the selected bar: where it is, the note, the cantus against it, and
 * the interval between them. Read from the score only; the rules' verdict stays in Feedback.
 */
export function SelectionCard({ score, selection }: { score: Score; selection: NoteRef | null }) {
  const at = selection ? locate(score, selection) : null;
  if (!at) return null;
  const { voice, event } = at;
  const time = event.onset.n / event.onset.d + 1e-6;
  const other = score.voices.find((v) => v.id !== voice.id);
  const against = other ? eventAt(other.events, time) : undefined;
  const iv =
    event.kind === "note" && against?.kind === "note" ? interval(event.pitch, against.pitch) : null;
  const cls = iv ? classify(iv) : null;
  // the tonal stage counts beats: one note on each
  const tonal = score.frame.kind === "key";
  // in florid counterpoint a beat holds several notes: count the cantus's
  const cantus = score.voices.find((v) => v.role === "cantus") ?? voice;
  const index = tonal
    ? Math.max(0, cantus.events.indexOf(eventAt(cantus.events, time) ?? event))
    : voice.events.indexOf(event);
  return (
    <section className="selection-card" aria-label="Selected bar">
      <h2>Selected</h2>
      <dl>
        <div>
          <dt>{tonal ? "Beat" : "Bar"}</dt>
          <dd>
            {tonal ? index + 1 : barOf(event) + 1}
            <span className="of"> of {tonal ? cantus.events.length : barCount(score)}</span>
          </dd>
        </div>
        <div>
          <dt>{voice.name}</dt>
          <dd>
            {event.kind === "note" ? written(event.pitch) : event.kind === "rest" ? "rest" : "—"}
          </dd>
        </div>
        {other && (
          <div>
            <dt>{other.name}</dt>
            <dd>{against?.kind === "note" ? written(against.pitch) : against ? "rest" : "—"}</dd>
          </div>
        )}
        <div className="wide">
          <dt>Interval</dt>
          <dd>
            {iv && cls ? (
              <>
                <span className="iv">{spokenInterval(iv)}</span>
                <span className={`class class-${cls}`}>{CLASS_TEXT[cls]}</span>
              </>
            ) : (
              "—"
            )}
          </dd>
        </div>
      </dl>
    </section>
  );
}
