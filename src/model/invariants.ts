/**
 * Structural invariants (data model §6). A violation is a bug or a corrupt file, never a
 * musical finding: the loader refuses the score and operations reject the change.
 */
import { samePitch, spellingConflict, type Pitch } from "../music/pitch";
import { add, eq, isPositive, isReduced, sub, ZERO, type Rational } from "../music/rational";
import { slices } from "../music/timeline";
import type { Score } from "./types";

export interface Violation {
  code: "order" | "length" | "duration" | "tie" | "duplicate-id" | "cantus-gap" | "spelling-order";
  message: string;
  voiceId?: string;
  eventId?: string;
}

const show = (r: Rational): string => (r.d === 1 ? `${r.n}` : `${r.n}/${r.d}`);

export function checkInvariants(score: Score): Violation[] {
  const out: Violation[] = [];
  const ids = new Set<string>();
  let length: Rational | null = null;
  // a cantus being composed has slots like any exercise voice
  const isSpecies =
    score.context !== undefined &&
    typeof score.context.species === "number" &&
    score.context.type !== "compose-cantus";

  for (const v of score.voices) {
    const at = { voiceId: v.id };
    if (ids.has(v.id))
      out.push({ code: "duplicate-id", message: `Voice id ${v.id} is used twice`, ...at });
    ids.add(v.id);
    // an incomplete first bar starts at 1 − pickup (model/types.ts Metre)
    let t = score.metre.pickup ? sub({ n: 1, d: 1 }, score.metre.pickup) : ZERO;
    v.events.forEach((e, i) => {
      const here = { ...at, eventId: e.id };
      if (ids.has(e.id))
        out.push({ code: "duplicate-id", message: `Id ${e.id} is used twice`, ...here });
      ids.add(e.id);
      if (!isReduced(e.onset) || !isReduced(e.duration) || !isPositive(e.duration)) {
        out.push({
          code: "duration",
          message: `Event ${e.id} has a bad onset or duration`,
          ...here,
        });
      }
      if (!eq(e.onset, t)) {
        out.push({
          code: "order",
          message: `Event ${e.id} starts at ${show(e.onset)}, expected ${show(t)}`,
          ...here,
        });
      }
      t = add(e.onset, e.duration);
      if (e.kind === "note" && e.tieToNext) {
        const next = v.events[i + 1];
        if (!next || next.kind !== "note" || !samePitch(next.pitch, e.pitch)) {
          out.push({
            code: "tie",
            message: `Event ${e.id} is tied to something other than the same pitch`,
            ...here,
          });
        }
      }
      if (isSpecies && v.role === "cantus" && e.kind !== "note") {
        out.push({
          code: "cantus-gap",
          message: `The cantus has a ${e.kind} at ${show(e.onset)}`,
          ...here,
        });
      }
      if (e.kind === "note") {
        const prev = v.events[i - 1];
        if (prev?.kind === "note" && spellingConflict(prev.pitch, e.pitch)) {
          out.push({
            code: "spelling-order",
            message: `Event ${e.id} is spelled against its sound`,
            ...here,
          });
        }
      }
    });
    if (length === null) length = t;
    else if (!eq(length, t)) {
      out.push({
        code: "length",
        message: `Voice ${v.id} ends at ${show(t)}, others at ${show(length)}`,
        ...at,
      });
    }
  }

  // Vertical spelling conflicts need well-formed voices to slice, so check them last.
  if (out.length === 0) {
    for (const s of slices(score)) {
      const ps = [...s.voices.values()].flatMap((c) => (c.kind === "note" ? [c.pitch] : []));
      for (let i = 0; i < ps.length; i++)
        for (let j = i + 1; j < ps.length; j++)
          if (spellingConflict(ps[i] as Pitch, ps[j] as Pitch))
            out.push({
              code: "spelling-order",
              message: `Pitches at ${show(s.start)} are spelled against their sound`,
            });
    }
  }
  return out;
}
